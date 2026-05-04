import inquirer from 'inquirer';
import { colors } from '../theme/colors.js';
import {
  menuTitle,
  menuSubtitle,
  mainMenuOptions,
  difficultyOptions,
  newGamePrompt,
  exitPrompt,
  leaderboardTitle,
  noScores,
  savePrompt,
  selectPrompt,
  nextActionSelectPrompt,
  selectItemsToAdd,
  selectExportLevel,
  currentSelection,
  selectDiagnoseItems,
  diagnoseLabel,
  actionPrompt,
  levelResultTitle,
  correctItemsLabel,
  trapItemsLabel,
  missedItemsLabel,
  levelPassedLabel,
  levelFailedLabel,
  gameOverTitle,
  finalScoreLabel,
  levelsCompletedLabel,
  scoreRecorded,
  exportSuccess,
  noHistory,
  scoreUnit,
  levelUnit,
  resultMessages,
  exportInProgress,
  errorMessages,
} from '../i18n/messages.js';
import { GameStateManager } from '../game/GameStateManager.js';
import { LevelGenerator } from '../game/LevelGenerator.js';
import { SaveManager } from '../persistence/SaveManager.js';
import { LeaderboardManager } from '../persistence/LeaderboardManager.js';
import { ComplianceExporter } from '../export/ComplianceExporter.js';
import { collectionSystem } from '../game/CollectionSystem.js';
import { PracticeMode } from './PracticeMode.js';

/**
 * CLI 主菜单
 */
export class MainMenu {
  private gameStateManager: GameStateManager | null = null;
  private levelGenerator: LevelGenerator;
  private saveManager: SaveManager;
  private leaderboardManager: LeaderboardManager;
  private complianceExporter: ComplianceExporter;
  private practiceMode: PracticeMode;

  constructor() {
    this.levelGenerator = new LevelGenerator();
    this.saveManager = new SaveManager();
    this.leaderboardManager = new LeaderboardManager();
    this.complianceExporter = new ComplianceExporter();
    this.practiceMode = new PracticeMode();
  }

  /**
   * 显示主菜单
   */
  async show(): Promise<void> {
    console.clear();
    console.log(colors.title(menuTitle));
    console.log(colors.info(menuSubtitle));
    console.log('');

    const { choice } = await inquirer.prompt({
      type: 'list',
      name: 'choice',
      message: selectPrompt,
      choices: [
        mainMenuOptions.newGame,
        mainMenuOptions.continueGame,
        mainMenuOptions.practiceMode,
        mainMenuOptions.exportCompliance,
        mainMenuOptions.leaderboard,
        mainMenuOptions.collection,
        mainMenuOptions.exit,
      ],
    });

    switch (choice) {
      case mainMenuOptions.newGame:
        await this.startNewGame();
        break;
      case mainMenuOptions.continueGame:
        await this.loadGame();
        break;
      case mainMenuOptions.practiceMode:
        await this.startPracticeMode();
        break;
      case mainMenuOptions.exportCompliance:
        await this.exportMenu();
        break;
      case mainMenuOptions.leaderboard:
        await this.showLeaderboard();
        break;
      case mainMenuOptions.collection:
        await this.showCollection();
        break;
      case mainMenuOptions.exit:
        console.log(colors.info(exitPrompt));
        process.exit(0);
    }
  }

  /**
   * 开始新游戏
   */
  async startNewGame(): Promise<void> {
    const { difficulty } = await inquirer.prompt({
      type: 'list',
      name: 'difficulty',
      message: newGamePrompt,
      choices: [
        difficultyOptions.easy,
        difficultyOptions.medium,
        difficultyOptions.hard,
      ],
    });

    // 解析难度
    const diffMap: Record<string, 'easy' | 'medium' | 'hard'> = {
      [difficultyOptions.easy]: 'easy',
      [difficultyOptions.medium]: 'medium',
      [difficultyOptions.hard]: 'hard',
    };
    const actualDifficulty = diffMap[difficulty];

    this.gameStateManager = new GameStateManager(actualDifficulty);
    await this.runGameLoop();
  }

  /**
   * 加载游戏
   */
  async loadGame(): Promise<void> {
    const state = await this.saveManager.load();
    if (!state) {
      console.log(colors.error(errorMessages.noSaveFile));
      await this.show();
      return;
    }

    this.gameStateManager = new GameStateManager(state.difficulty);
    this.gameStateManager.loadState(state);
    await this.runGameLoop();
  }

  /**
   * 开始练习模式
   */
  async startPracticeMode(): Promise<void> {
    await this.practiceMode.show();
    await this.show();
  }

  /**
   * 游戏主循环
   */
  private async runGameLoop(): Promise<void> {
    while (!this.gameStateManager!.isGameOver()) {
      const currentLevel = this.gameStateManager!.getCurrentLevel();
      const difficulty = this.gameStateManager!.getDifficulty();

      // 生成新关卡
      const level = this.levelGenerator.generateLevel(difficulty);
      this.gameStateManager!.startLevel(level);

      // 运行关卡交互
      const result = await this.runLevelUI(level);

      // 显示结果
      await this.showResultUI(result);

      // 检查游戏是否结束
      if (this.gameStateManager!.isGameOver()) {
        await this.showGameOver();
        break;
      }

      // 询问下一步
      const { action } = await inquirer.prompt({
        type: 'list',
        name: 'action',
        message: nextActionSelectPrompt,
        choices: ['进入下一关', '导出合规清单', '结束游戏'],
      });

      if (action === '导出合规清单') {
        await this.exportSingleLevel(level, result);
      } else if (action === '结束游戏') {
        await this.endGame();
        break;
      }
    }

    // 自动保存
    await this.saveCurrentGame();
    await this.show();
  }

  /**
   * 运行关卡交互
   */
  private async runLevelUI(level: any): Promise<any> {
    const state = this.gameStateManager!.getState();
    console.clear();
    console.log(colors.title(`📦 第 ${state.currentLevel} 关 · ${state.difficulty}`));
    console.log(colors.diagnose(`${diagnoseLabel}：${level.diagnose.name} (${level.diagnose.code})`));
    console.log(colors.info(selectDiagnoseItems));
    console.log('');

    const availableChoices = level.availableItems.map((item: any, index: number) => ({
      name: `${item.name} ${item.price > 0 ? `[¥${item.price}]` : ''}`,
      value: index,
    }));

    const selected: number[] = [];

    while (true) {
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

      const { action } = await inquirer.prompt({
        type: 'list',
        name: 'action',
        message: actionPrompt,
        choices: selected.length > 0
          ? ['确认选择', '继续选择', '撤销上一项', '提示', '放弃本关']
          : ['继续选择', '提示'],
      });

      if (action === '确认选择') {
        break;
      } else if (action === '撤销上一项' && selected.length > 0) {
        selected.pop();
      } else if (action === '提示') {
        const hint = this.gameStateManager!.getHint(level);
        console.log(colors.warn(`💡 提示：${hint.message}`));
      } else if (action === '放弃本关') {
        // 放弃本关，当作失败处理
        return this.gameStateManager!.confirmSelection(level);
      } else if (action === '继续选择') {
        const remainingChoices = availableChoices.filter((c: any) => !selected.includes(c.value));
        const { addChoice } = await inquirer.prompt({
          type: 'checkbox',
          name: 'addChoice',
          message: selectItemsToAdd,
          choices: remainingChoices.map((c: any) => c.name),
        });

        // 将选择的名称转换回索引
        for (const name of addChoice) {
          const choice = availableChoices.find((c: any) => c.name === name);
          if (choice && !selected.includes(choice.value)) {
            selected.push(choice.value);
          }
        }
      }
    }

    // 确认选择后，创建选中的项目列表
    const selectedItems = selected.map((idx) => level.availableItems[idx]);

    // 调用 GameStateManager 的选择方法
    for (const item of selectedItems) {
      this.gameStateManager!.selectItem(item);
    }

    // 确认并计算结果
    return this.gameStateManager!.confirmSelection(level);
  }

  /**
   * 显示关卡结果
   */
  private async showResultUI(result: any): Promise<void> {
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

    console.log(`剩余生命：${colors.lives('❤️'.repeat(this.gameStateManager!.getLives()))}`);

    // 显示正确项 vs 选中项
    console.log('\n' + colors.info(correctItemsLabel));
    result.correctItems.forEach((item: any) => {
      console.log(`  ✅ ${item.name}`);
    });

    if (result.trapItemsSelected.length > 0) {
      console.log('\n' + colors.error(trapItemsLabel));
      result.trapItemsSelected.forEach((item: any) => {
        console.log(`  ❌ ${item.name}`);
      });
    }

    if (result.missedItems.length > 0) {
      console.log('\n' + colors.warn(missedItemsLabel));
      result.missedItems.forEach((item: any) => {
        console.log(`  ⚠️ ${item.name}`);
      });
    }

    console.log('');

    // 检查是否解锁新徽章（仅当通关时）
    if (result.passed) {
      const diagnoseId = result.levelId ? this.getDiagnoseCodeForLevel(result.levelId) : null;
      if (diagnoseId) {
        const difficulty = this.gameStateManager!.getDifficulty();
        const wasAlreadyUnlocked = collectionSystem.isBadgeUnlocked(diagnoseId, difficulty);
        if (!wasAlreadyUnlocked) {
          const badge = collectionSystem.unlockBadge(diagnoseId, difficulty);
          console.log(colors.correct(`\n🎖️ 新徽章解锁：${badge.icon}`));
        }
      }
    }
  }

  /**
   * 获取关卡对应的诊断代码（简化实现）
   */
  private getDiagnoseCodeForLevel(levelId: number): string {
    // 根据关卡ID映射到诊断代码
    // 实际实现应该从关卡数据中获取
    const diagnoseCodes = ['E11', 'I10', 'Z40', 'C34', 'R50', 'E14'];
    const index = (levelId - 1) % diagnoseCodes.length;
    return diagnoseCodes[index];
  }

  /**
   * 游戏结束
   */
  private async showGameOver(): Promise<void> {
    console.clear();
    console.log(colors.error('💀'.repeat(20)));
    console.log(colors.error(gameOverTitle));
    console.log(colors.error('💀'.repeat(20)));

    console.log(`\n${finalScoreLabel}${colors.score(this.gameStateManager!.getScore().toString())}`);
    console.log(`${levelsCompletedLabel}${colors.info((this.gameStateManager!.getCurrentLevel() - 1).toString())}`);

    // 询问是否记录分数
    const { recordScore } = await inquirer.prompt({
      type: 'confirm',
      name: 'recordScore',
      message: '是否记录到排行榜？',
      default: true,
    });

    if (recordScore) {
      const { playerName } = await inquirer.prompt({
        type: 'input',
        name: 'playerName',
        message: '请输入您的名字：',
        default: '匿名玩家',
      });

      await this.leaderboardManager.addScore(
        playerName,
        this.gameStateManager!.getScore(),
        this.gameStateManager!.getCurrentLevel() - 1
      );
      console.log(colors.correct(scoreRecorded));
    }
  }

  /**
   * 导出合规清单
   */
  private async exportSingleLevel(level: any, result: any): Promise<void> {
    await this.complianceExporter.toMarkdown({
      ...this.gameStateManager!.getState(),
      currentLevel: level,
    }, `compliance-checklist-level-${level.id}`);

    console.log(colors.correct(exportSuccess));
  }

  /**
   * 导出菜单
   */
  private async exportMenu(): Promise<void> {
    const history = this.gameStateManager?.getState().levelHistory || [];

    if (history.length === 0) {
      console.log(colors.warn(noHistory));
      await this.show();
      return;
    }

    const choices = history.map((r: any, idx: number) =>
      `第${r.levelId}关 · 得分${r.score} · ${r.passed ? resultMessages.passed : resultMessages.failed}`
    );

    const { selectedLevel } = await inquirer.prompt({
      type: 'list',
      name: 'selectedLevel',
      message: selectExportLevel,
      choices,
    });

    const idx = choices.indexOf(selectedLevel);
    const result = history[idx];

    console.log(colors.info(exportInProgress));
    await this.show();
  }

  /**
   * 显示积分榜
   */
  async showLeaderboard(): Promise<void> {
    console.clear();
    console.log(colors.title(leaderboardTitle));
    console.log('');

    const scores = await this.leaderboardManager.getTopScores();

    if (scores.length === 0) {
      console.log(colors.warn(noScores));
    } else {
      scores.forEach((record, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
        console.log(`${medal} ${record.playerName} - ${colors.score(record.score.toString())} 分 (${record.levelsCompleted}关)`);
      });
    }

    console.log('');
    await inquirer.prompt({
      type: 'input',
      name: 'confirm',
      message: '按回车返回主菜单',
    });

    await this.show();
  }

  /**
   * 显示徽章收藏
   */
  async showCollection(): Promise<void> {
    console.clear();
    console.log(colors.title('🎖️ 合规徽章收藏'));
    console.log('');

    const display = collectionSystem.displayCollection();
    console.log(display);

    // 显示进度统计
    const stats = collectionSystem.getProgressStats();
    console.log(`\n收集进度：${stats.collected}/${stats.total} (${stats.percentage}%)`);

    console.log('');
    await inquirer.prompt({
      type: 'input',
      name: 'confirm',
      message: '按回车返回主菜单',
    });

    await this.show();
  }

  /**
   * 保存当前游戏
   */
  private async saveCurrentGame(): Promise<void> {
    if (this.gameStateManager) {
      await this.saveManager.save(this.gameStateManager.getState());
    }
  }

  /**
   * 结束游戏
   */
  private async endGame(): Promise<void> {
    await this.saveCurrentGame();
    console.log(colors.correct(savePrompt.saved));
    await this.show();
  }
}

export default MainMenu;