import type { GameState, Level, LevelResult, Hint, Drug, Consumable, CheckResult } from '../types.js';
import { ExclusionEngine } from '../engine/ExclusionEngine.js';
import { getExclusion } from '../data/exclusions.js';

/**
 * 游戏状态管理器
 * 负责管理游戏进度、积分、已选组件追踪
 */
export class GameStateManager {
  private state: GameState;
  private exclusionEngine: ExclusionEngine;
  private levelStartTime: number = 0;
  private hintsUsedInLevel: number = 0;

  constructor(difficulty: 'easy' | 'medium' | 'hard' = 'easy') {
    this.state = this.createInitialState(difficulty);
    this.exclusionEngine = new ExclusionEngine();
  }

  /**
   * 创建初始游戏状态
   */
  private createInitialState(difficulty: 'easy' | 'medium' | 'hard'): GameState {
    return {
      currentLevel: 1,
      selectedItems: [],
      score: 0,
      lives: 3,
      levelHistory: [],
      difficulty,
      startedAt: new Date(),
    };
  }

  /**
   * 获取当前游戏状态
   */
  getState(): GameState {
    return { ...this.state };
  }

  /**
   * 选择药品/耗材组件
   */
  selectItem(item: Drug | Consumable): CheckResult {
    // 检查是否已选择
    const existingIndex = this.state.selectedItems.findIndex(
      (i) => 'id' in i && 'id' in item && i.id === item.id
    );

    if (existingIndex !== -1) {
      return {
        compatible: false,
        level: 'error',
        reasons: ['该项目已被选择'],
        exclusions: [],
      };
    }

    // 检查与已选项目的兼容性
    const checkResult = this.exclusionEngine.checkCompatibility(
      this.state.selectedItems,
      item
    );

    if (checkResult.compatible || checkResult.level === 'warn') {
      // warn 级别允许选择但给出警告
      this.state.selectedItems.push(item);
    } else if (checkResult.level === 'error' || checkResult.level === 'forbidden') {
      // error 和 forbidden 级别不允许选择
      // 但仍然返回检查结果供UI显示
    }

    return checkResult;
  }

  /**
   * 撤销选择
   */
  deselectItem(item: Drug | Consumable): boolean {
    const index = this.state.selectedItems.findIndex(
      (i) => 'id' in i && 'id' in item && i.id === item.id
    );

    if (index !== -1) {
      this.state.selectedItems.splice(index, 1);
      return true;
    }
    return false;
  }

  /**
   * 撤销上一项选择
   */
  deselectLastItem(): Drug | Consumable | undefined {
    if (this.state.selectedItems.length > 0) {
      return this.state.selectedItems.pop();
    }
    return undefined;
  }

  /**
   * 获取提示
   */
  getHint(level: Level): Hint {
    this.hintsUsedInLevel++;

    // 查找当前已选项目中的互斥情况
    const selectedDrugs = this.state.selectedItems.filter(
      (i): i is Drug => 'activeIngredient' in i
    );

    if (selectedDrugs.length === 0) {
      return {
        level: 'free',
        message: '当前未选择任何项目，请先选择药品/耗材组件',
      };
    }

    // 检查与已选项目相关的互斥
    const exclusions: { drug1: Drug; drug2: Drug; severity: string }[] = [];

    for (let i = 0; i < selectedDrugs.length; i++) {
      for (let j = i + 1; j < selectedDrugs.length; j++) {
        const excl = getExclusion(selectedDrugs[i].id, selectedDrugs[j].id);
        if (excl) {
          exclusions.push({
            drug1: selectedDrugs[i],
            drug2: selectedDrugs[j],
            severity: excl.severity,
          });
        }
      }
    }

    // 第一层提示：指出存在互斥
    if (exclusions.length > 0) {
      const exclusionCount = exclusions.length;
      const hasForbidden = exclusions.some((e) => e.severity === 'forbidden');
      const hasError = exclusions.some((e) => e.severity === 'error');

      if (hasForbidden) {
        return {
          level: 'free',
          message: `当前已选组合存在 ${exclusionCount} 个互斥关系，其中包含【禁止级】互斥，请检查！`,
          relatedItems: exclusions.flatMap((e) => [e.drug1.id, e.drug2.id]),
        };
      }

      if (hasError) {
        return {
          level: 'free',
          message: `当前已选组合存在 ${exclusionCount} 个互斥关系，其中包含【错误级】互斥，请检查！`,
          relatedItems: exclusions.flatMap((e) => [e.drug1.id, e.drug2.id]),
        };
      }

      return {
        level: 'free',
        message: `当前已选组合存在 ${exclusionCount} 个互斥关系，请检查`,
        relatedItems: exclusions.flatMap((e) => [e.drug1.id, e.drug2.id]),
      };
    }

    // 检查是否有遗漏的正确答案
    const correctIds = new Set(level.correctItems.map((d) => d.id));
    const selectedIds = new Set(selectedDrugs.map((d) => d.id));
    const missedCorrect = level.correctItems.filter((d) => !selectedIds.has(d.id));

    if (missedCorrect.length > 0) {
      return {
        level: 'free',
        message: `还缺少 ${missedCorrect.length} 个正确答案，请考虑补充：${missedCorrect.map((d) => d.name).join('、')}`,
      };
    }

    // 检查是否有陷阱项被选中
    const trapIds = new Set(level.trapItems.map((d) => d.id));
    const selectedTraps = selectedDrugs.filter((d) => trapIds.has(d.id));

    if (selectedTraps.length > 0) {
      return {
        level: 'free',
        message: `已选中 ${selectedTraps.length} 个陷阱项，请撤销：${selectedTraps.map((d) => d.name).join('、')}`,
        relatedItems: selectedTraps.map((d) => d.id),
      };
    }

    return {
      level: 'free',
      message: '当前选择暂未发现明显互斥问题',
    };
  }

  /**
   * 确认选择并计算结果
   */
  confirmSelection(level: Level): LevelResult {
    const timeSpent = Math.floor((Date.now() - this.levelStartTime) / 1000);
    const selectedDrugs = this.state.selectedItems.filter(
      (i): i is Drug => 'activeIngredient' in i
    );

    // 计算正确项、遗漏项和选中的陷阱项
    const correctIds = new Set(level.correctItems.map((d) => d.id));
    const trapIds = new Set(level.trapItems.map((d) => d.id));
    const selectedIds = new Set(selectedDrugs.map((d) => d.id));

    const correctItemsSelected = level.correctItems.filter((d) => selectedIds.has(d.id));
    const missedItems = level.correctItems.filter((d) => !selectedIds.has(d.id));
    const trapItemsSelected = selectedDrugs.filter((d) => trapIds.has(d.id));

    // 判断是否通过（无陷阱项且所有正确项都被选中）
    const passed = trapItemsSelected.length === 0 && missedItems.length === 0;

    // 计算得分
    let score = 0;
    if (passed) {
      // 完全正确：基础分100 + 时间奖励
      const timeBonus = Math.max(0, 120 - timeSpent) * 2;
      score = 100 + timeBonus;
    } else {
      // 部分正确：按比例计算，扣除陷阱项惩罚
      const correctRatio = correctItemsSelected.length / level.correctItems.length;
      score = Math.max(
        0,
        Math.round(correctRatio * 60 - trapItemsSelected.length * 20 - this.hintsUsedInLevel * 10)
      );

      // 超时惩罚
      if (timeSpent > 120) {
        score = Math.round(score * 0.5);
      }
    }

    // 更新游戏状态
    this.state.score += score;
    if (!passed) {
      this.state.lives--;
    }
    this.state.currentLevel++;

    // 生成关卡结果
    const result: LevelResult = {
      levelId: level.id,
      selectedItems: [...this.state.selectedItems],
      correctItems: correctItemsSelected,
      missedItems,
      trapItemsSelected,
      score,
      timeSpent,
      hintsUsed: this.hintsUsedInLevel,
      passed,
    };

    // 记录到历史
    this.state.levelHistory.push(result);

    // 重置本关选择（为下一关做准备）
    this.state.selectedItems = [];
    this.hintsUsedInLevel = 0;

    return result;
  }

  /**
   * 重置当前关卡
   */
  resetLevel(): void {
    this.state.selectedItems = [];
    this.hintsUsedInLevel = 0;
    this.levelStartTime = Date.now();
  }

  /**
   * 开始关卡
   */
  startLevel(level: Level): void {
    this.state.selectedItems = [];
    this.hintsUsedInLevel = 0;
    this.levelStartTime = Date.now();
  }

  /**
   * 获取剩余生命值
   */
  getLives(): number {
    return this.state.lives;
  }

  /**
   * 获取当前分数
   */
  getScore(): number {
    return this.state.score;
  }

  /**
   * 获取当前关卡号
   */
  getCurrentLevel(): number {
    return this.state.currentLevel;
  }

  /**
   * 获取已选项目列表
   */
  getSelectedItems(): (Drug | Consumable)[] {
    return [...this.state.selectedItems];
  }

  /**
   * 获取游戏历史记录
   */
  getLevelHistory(): LevelResult[] {
    return [...this.state.levelHistory];
  }

  /**
   * 检查游戏是否结束
   */
  isGameOver(): boolean {
    return this.state.lives <= 0;
  }

  /**
   * 加载存档状态
   */
  loadState(state: GameState): void {
    this.state = { ...state };
    this.hintsUsedInLevel = 0;
  }

  /**
   * 获取游戏难度
   */
  getDifficulty(): 'easy' | 'medium' | 'hard' {
    return this.state.difficulty;
  }
}

export default GameStateManager;