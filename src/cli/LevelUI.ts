import inquirer from 'inquirer';
import { colors } from '../theme/colors.js';
import {
  levelTitle,
  instructionText,
  selectionPrompt,
  diagnoseLabel,
  actionPrompt,
  currentSelection,
  selectItemsToAdd,
  levelResultTitle,
  correctItemsLabel,
  trapItemsLabel,
  missedItemsLabel,
  levelPassedLabel,
  levelFailedLabel,
  noMoreChoices,
  hintPrefix,
  currentCombinationOk,
} from '../i18n/messages.js';
import type { Level, Drug, Consumable, CheckResult, Hint } from '../types.js';
import { GameStateManager } from '../game/GameStateManager.js';
import { ExclusionEngine } from '../engine/ExclusionEngine.js';

/**
 * 关卡交互界面
 * 负责展示题目、接收选择、即时反馈
 */
export class LevelUI {
  private gameStateManager: GameStateManager;
  private exclusionEngine: ExclusionEngine;

  constructor(gameStateManager: GameStateManager) {
    this.gameStateManager = gameStateManager;
    this.exclusionEngine = new ExclusionEngine();
  }

  /**
   * 运行关卡交互
   */
  async runLevel(level: Level): Promise<any> {
    console.clear();
    this.displayLevel(level);

    const availableChoices = this.buildAvailableChoices(level);
    const selected: number[] = [];

    while (true) {
      this.displayCurrentSelection(level, selected);

      const action = await this.promptAction(selected);

      if (action === 'confirm') {
        break;
      } else if (action === 'undo' && selected.length > 0) {
        selected.pop();
      } else if (action === 'hint') {
        const hint = this.gameStateManager.getHint(level);
        this.displayHint(hint);
      } else if (action === 'giveUp') {
        // 放弃本关，当作失败处理
        return this.gameStateManager.confirmSelection(level);
      } else if (action === 'continueSelect') {
        const addIndices = await this.promptAddSelections(availableChoices, selected);
        selected.push(...addIndices.filter(idx => !selected.includes(idx)));
      }
    }

    // 确认选择后，创建选中的项目列表
    const selectedItems = selected.map((idx) => level.availableItems[idx]);

    // 调用 GameStateManager 的选择方法
    for (const item of selectedItems) {
      this.gameStateManager.selectItem(item);
    }

    // 确认并计算结果
    return this.gameStateManager.confirmSelection(level);
  }

  /**
   * 展示关卡信息
   */
  displayLevel(level: Level): void {
    const state = this.gameStateManager.getState();
    console.log(colors.title(`📦 第 ${state.currentLevel} 关 · ${state.difficulty}`));
    console.log(colors.diagnose(`${diagnoseLabel}：${level.diagnose.name} (${level.diagnose.code})`));
    console.log(colors.info(instructionText));
    console.log('');
  }

  /**
   * 展示当前选择
   */
  private displayCurrentSelection(level: Level, selected: number[]): void {
    console.log(colors.info(`\n${currentSelection}：`));
    if (selected.length === 0) {
      console.log('  (未选择任何项目)');
    } else {
      selected.forEach((idx) => {
        const item = level.availableItems[idx];
        console.log(`  - ${item.name}`);
      });
    }
    console.log('');

    // 如果已有选择，实时检查互斥
    if (selected.length > 0) {
      const selectedItems = selected.map(idx => level.availableItems[idx]);
      const checkResult = this.checkRealtimeExclusions(selectedItems);
      if (checkResult) {
        this.displayRealtimeFeedback(checkResult);
      }
    }
  }

  /**
   * 实时互斥反馈
   */
  private checkRealtimeExclusions(selectedItems: (Drug | Consumable)[]): CheckResult | null {
    if (selectedItems.length < 1) return null;

    // 检查最后添加的项目与之前项目的互斥
    const lastItem = selectedItems[selectedItems.length - 1];
    const previousItems = selectedItems.slice(0, -1);

    if ('activeIngredient' in lastItem) {
      return this.exclusionEngine.checkCompatibility(previousItems, lastItem);
    }
    return null;
  }

  /**
   * 展示实时反馈
   */
  private displayRealtimeFeedback(result: CheckResult): void {
    if (result.level === 'ok') {
      console.log(colors.correct(currentCombinationOk));
    } else if (result.level === 'warn') {
      console.log(colors.warn(`  ⚠️ 警告：${result.reasons.join('；')}`));
    } else if (result.level === 'error') {
      console.log(colors.error(`  ❌ 错误：${result.reasons.join('；')}`));
    } else if (result.level === 'forbidden') {
      console.log(colors.error(`  🚫 禁止：${result.reasons.join('；')}`));
    }
  }

  /**
   * 提示操作
   */
  private async promptAction(selected: number[]): Promise<string> {
    const choices = selected.length > 0
      ? [selectionPrompt.confirm, selectionPrompt.continueSelect, selectionPrompt.undo, selectionPrompt.hint, selectionPrompt.giveUp]
      : [selectionPrompt.continueSelect, selectionPrompt.hint];

    const { action } = await inquirer.prompt({
      type: 'list',
      name: 'action',
      message: actionPrompt,
      choices,
    });

    const actionMap: Record<string, string> = {
      [selectionPrompt.confirm]: 'confirm',
      [selectionPrompt.continueSelect]: 'continueSelect',
      [selectionPrompt.undo]: 'undo',
      [selectionPrompt.hint]: 'hint',
      [selectionPrompt.giveUp]: 'giveUp',
    };

    return actionMap[action] || 'confirm';
  }

  /**
   * 继续选择
   */
  private async promptAddSelections(
    availableChoices: Array<{ name: string; value: number }>,
    selected: number[]
  ): Promise<number[]> {
    const remainingChoices = availableChoices.filter((c) => !selected.includes(c.value));

    if (remainingChoices.length === 0) {
      console.log(colors.warn(noMoreChoices));
      return [];
    }

    const { addChoice } = await inquirer.prompt({
      type: 'checkbox',
      name: 'addChoice',
      message: selectItemsToAdd,
      choices: remainingChoices.map((c) => c.name),
    });

    // 将选择的名称转换回索引
    const addedIndices: number[] = [];
    for (const name of addChoice) {
      const choice = availableChoices.find((c) => c.name === name);
      if (choice && !selected.includes(choice.value)) {
        addedIndices.push(choice.value);
      }
    }

    return addedIndices;
  }

  /**
   * 构建可用选择列表
   */
  private buildAvailableChoices(level: Level): Array<{ name: string; value: number }> {
    return level.availableItems.map((item, index) => ({
      name: `${item.name} ${'price' in item && item.price > 0 ? `[¥${item.price}]` : ''}`,
      value: index,
    }));
  }

  /**
   * 展示提示
   */
  displayHint(hint: Hint): void {
    console.log(colors.warn(`${hintPrefix}${hint.message}`));
  }

  /**
   * 展示关卡结果
   */
  displayResult(result: any): void {
    console.clear();
    console.log(colors.title('='.repeat(40)));
    console.log(colors.title(levelResultTitle));
    console.log(colors.title('='.repeat(40)));

    const grade = result.score >= 90 ? 'S' : result.score >= 75 ? 'A' : result.score >= 60 ? 'B' : result.score >= 40 ? 'C' : 'F';
    const gradeColor = grade === 'S' || grade === 'A' ? colors.correct : grade === 'B' ? colors.warn : colors.error;

    console.log(`\n${result.passed ? colors.correct(`✅ ${levelPassedLabel}`) : colors.error(`❌ ${levelFailedLabel}`)}`);
    console.log(`得分：${colors.score(result.score.toString())}`);
    console.log(`评级：${gradeColor(grade)}`);
    console.log(`耗时：${result.timeSpent} 秒`);

    if (result.hintsUsed > 0) {
      console.log(`提示使用：${result.hintsUsed} 次`);
    }

    console.log(`剩余生命：${colors.lives('❤️'.repeat(this.gameStateManager.getLives()))}`);

    // 显示正确项 vs 选中项
    console.log('\n' + colors.info(correctItemsLabel));
    result.correctItems.forEach((item: any) => {
      console.log(`  ✅ ${item.name}`);
    });

    if (result.trapItemsSelected && result.trapItemsSelected.length > 0) {
      console.log('\n' + colors.error(trapItemsLabel));
      result.trapItemsSelected.forEach((item: any) => {
        console.log(`  ❌ ${item.name}`);
      });
    }

    if (result.missedItems && result.missedItems.length > 0) {
      console.log('\n' + colors.warn(missedItemsLabel));
      result.missedItems.forEach((item: any) => {
        console.log(`  ⚠️ ${item.name}`);
      });
    }

    console.log('');
  }
}

export default LevelUI;