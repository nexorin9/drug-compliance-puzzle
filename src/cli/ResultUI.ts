import inquirer from 'inquirer';
import { colors } from '../theme/colors.js';
import {
  resultMessages,
  nextActionPrompt,
  gameOverText,
  nextActionSelectPrompt,
  levelResultTitle,
  correctItemsLabel,
  trapItemsLabel,
  missedItemsLabel,
  levelPassedLabel,
  levelFailedLabel,
  gameOverTitle,
  finalScoreLabel,
  levelsCompletedLabel,
} from '../i18n/messages.js';
import type { LevelResult, Drug, Consumable } from '../types.js';

/**
 * 回合结算界面
 * 负责展示关卡结果、得分差异，以及下一关/导出/结束选项
 */
export class ResultUI {
  /**
   * 展示关卡结果
   */
  displayLevelResult(result: LevelResult): void {
    console.clear();
    console.log(colors.title('='.repeat(40)));
    console.log(colors.title(levelResultTitle));
    console.log(colors.title('='.repeat(40)));

    const grade = this.getScoreGrade(result.score);
    const gradeColor = this.getGradeColor(grade);

    console.log(`\n${result.passed ? colors.correct(`✅ ${levelPassedLabel}`) : colors.error(`❌ ${levelFailedLabel}`)}`);
    console.log(`得分：${colors.score(result.score.toString())}`);
    console.log(`评级：${gradeColor(grade)}`);
    console.log(`耗时：${result.timeSpent} 秒`);

    if (result.hintsUsed > 0) {
      console.log(`提示使用：${result.hintsUsed} 次`);
    }
  }

  /**
   * 展示正确项 vs 选中项的差异
   */
  displayDiff(
    correct: (Drug | Consumable)[],
    selected: (Drug | Consumable)[],
    trapItemsSelected: Drug[] = [],
    missedItems: Drug[] = []
  ): void {
    const correctIds = new Set(correct.map((c) => c.id));
    const selectedIds = new Set(selected.map((s) => s.id));

    // 展示正确答案
    console.log('\n' + colors.info(correctItemsLabel));
    if (correct.length === 0) {
      console.log('  （无）');
    } else {
      correct.forEach((item) => {
        const isSelected = selectedIds.has(item.id);
        const icon = isSelected ? '✅' : '  ';
        console.log(`  ${icon} ${item.name}`);
      });
    }

    // 展示选错的陷阱项
    if (trapItemsSelected.length > 0) {
      console.log('\n' + colors.error(trapItemsLabel));
      trapItemsSelected.forEach((item) => {
        console.log(`  ❌ ${item.name}`);
      });
    }

    // 展示遗漏的正确项
    if (missedItems.length > 0) {
      console.log('\n' + colors.warn(missedItemsLabel));
      missedItems.forEach((item) => {
        console.log(`  ⚠️ ${item.name}`);
      });
    }

    console.log('');
  }

  /**
   * 提示用户选择下一步操作
   */
  async promptNextAction(): Promise<'next' | 'export' | 'quit'> {
    const { action } = await inquirer.prompt({
      type: 'list',
      name: 'action',
      message: nextActionSelectPrompt,
      choices: [
        nextActionPrompt.next,
        nextActionPrompt.export,
        nextActionPrompt.quit,
      ],
    });

    switch (action) {
      case nextActionPrompt.next:
        return 'next';
      case nextActionPrompt.export:
        return 'export';
      case nextActionPrompt.quit:
        return 'quit';
      default:
        return 'next';
    }
  }

  /**
   * 展示游戏结束
   */
  displayGameOver(totalScore: number, levelsCompleted: number): void {
    console.clear();
    console.log(colors.error('💀'.repeat(20)));
    console.log(colors.error(gameOverTitle));
    console.log(colors.error('💀'.repeat(20)));

    console.log(`\n${finalScoreLabel}${colors.score(totalScore.toString())}`);
    console.log(`${levelsCompletedLabel}${colors.info(levelsCompleted.toString())}`);
  }

  /**
   * 获取分数等级
   */
  private getScoreGrade(score: number): 'S' | 'A' | 'B' | 'C' | 'F' {
    if (score >= 90) return 'S';
    if (score >= 75) return 'A';
    if (score >= 60) return 'B';
    if (score >= 40) return 'C';
    return 'F';
  }

  /**
   * 获取等级对应的颜色
   */
  private getGradeColor(grade: 'S' | 'A' | 'B' | 'C' | 'F'): (str: string) => string {
    switch (grade) {
      case 'S':
      case 'A':
        return colors.correct;
      case 'B':
        return colors.warn;
      case 'C':
      case 'F':
        return colors.error;
      default:
        return colors.info;
    }
  }
}

export default ResultUI;