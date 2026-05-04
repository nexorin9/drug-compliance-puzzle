import type { GameState, Hint, Drug, Consumable, Level, MutualExclusion } from '../types.js';
import { getExclusion } from '../data/exclusions.js';
import { ExclusionEngine } from '../engine/ExclusionEngine.js';

/**
 * 提示层级
 */
export enum HintLevel {
  /** 第一层：免费提示，仅指出存在互斥 */
  FREE_COUNT = 'free',
  /** 第二层：扣10分，指出具体互斥项 */
  SPECIFIC = 'specific',
  /** 第三层：扣20分，给出建议组合 */
  GUIDED = 'guided',
}

/**
 * 提示系统
 * 提供分层提示功能：按互斥严重程度递进
 */
export class HintSystem {
  private freeHintsRemaining: number = 3;
  private hintsUsedInLevel: number = 0;
  private exclusionEngine: ExclusionEngine;

  constructor() {
    this.exclusionEngine = new ExclusionEngine();
  }

  /**
   * 生成提示
   * @param state 当前游戏状态
   * @param level 当前关卡
   * @param requestedLevel  requested hint level
   */
  generateHint(state: GameState, level: Level, requestedLevel: HintLevel = HintLevel.FREE_COUNT): Hint {
    this.hintsUsedInLevel++;
    const selectedItems = state.selectedItems.filter((i): i is Drug => 'activeIngredient' in i);

    switch (requestedLevel) {
      case HintLevel.FREE_COUNT:
        return this.generateFreeHint(selectedItems, level);
      case HintLevel.SPECIFIC:
        return this.generateSpecificHint(selectedItems, level);
      case HintLevel.GUIDED:
        return this.generateGuidedHint(selectedItems, level);
      default:
        return this.generateFreeHint(selectedItems, level);
    }
  }

  /**
   * 第一层提示：免费，仅指出互斥数量和严重程度
   */
  private generateFreeHint(selectedItems: Drug[], level: Level): Hint {
    if (selectedItems.length === 0) {
      return {
        level: 'free',
        message: '当前未选择任何项目，请先选择药品/耗材组件',
      };
    }

    const exclusions = this.findExclusions(selectedItems);

    if (exclusions.length > 0) {
      const exclusionCount = exclusions.length;
      const hasForbidden = exclusions.some((e) => e.exclusion.severity === 'forbidden');
      const hasError = exclusions.some((e) => e.exclusion.severity === 'error');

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
    const missedCorrect = level.correctItems.filter(
      (d) => !selectedItems.some((i) => i.id === d.id)
    );

    if (missedCorrect.length > 0) {
      return {
        level: 'free',
        message: `还缺少 ${missedCorrect.length} 个正确答案，请考虑补充：${missedCorrect.map((d) => d.name).join('、')}`,
      };
    }

    // 检查是否有陷阱项被选中
    const trapIds = new Set(level.trapItems.map((d) => d.id));
    const selectedTraps = selectedItems.filter((d) => trapIds.has(d.id));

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
   * 第二层提示：指出具体哪个已选项与哪个选项互斥
   */
  private generateSpecificHint(selectedItems: Drug[], level: Level): Hint {
    if (selectedItems.length === 0) {
      return {
        level: 'specific',
        message: '当前未选择任何项目，无法提供具体提示',
      };
    }

    const exclusions = this.findExclusions(selectedItems);

    if (exclusions.length > 0) {
      const firstExclusion = exclusions[0];
      return {
        level: 'specific',
        message: `【${this.getSeverityLabel(firstExclusion.exclusion.severity)}】「${firstExclusion.drug1.name}」与「${firstExclusion.drug2.name}」存在互斥：${firstExclusion.exclusion.reason}`,
        relatedItems: [firstExclusion.drug1.id, firstExclusion.drug2.id],
      };
    }

    // 无互斥但可能有遗漏
    const missedCorrect = level.correctItems.filter(
      (d) => !selectedItems.some((i) => i.id === d.id)
    );

    if (missedCorrect.length > 0) {
      return {
        level: 'specific',
        message: `提示：还缺少 ${missedCorrect.length} 个正确答案未选择，请注意补充`,
        relatedItems: missedCorrect.map((d) => d.id),
      };
    }

    return {
      level: 'specific',
      message: '当前选择暂未发现互斥问题，选择看起来合理',
    };
  }

  /**
   * 第三层提示：给出建议组合
   */
  private generateGuidedHint(selectedItems: Drug[], level: Level): Hint {
    const correctIds = new Set(level.correctItems.map((d) => d.id));
    const selectedIds = new Set(selectedItems.map((d) => d.id));

    const missedCorrect = level.correctItems.filter((d) => !selectedIds.has(d.id));
    const trapIds = new Set(level.trapItems.map((d) => d.id));
    const selectedTraps = selectedItems.filter((d) => trapIds.has(d.id));
    const selectedCorrect = selectedItems.filter((d) => correctIds.has(d.id));

    let message = '';

    if (selectedTraps.length > 0) {
      message += `应排除：${selectedTraps.map((d) => d.name).join('、')}（陷阱项）。`;
    }

    if (missedCorrect.length > 0) {
      message += `应补充：${missedCorrect.map((d) => d.name).join('、')}（正确答案）。`;
    }

    if (selectedCorrect.length > 0 && missedCorrect.length === 0 && selectedTraps.length === 0) {
      message = '您已选中所有正确答案，且无陷阱项！选择可以确认。';
    }

    if (message === '') {
      message = '当前选择组合暂未发现问题，请根据诊断和互斥规则综合判断';
    }

    return {
      level: 'guided',
      message,
      relatedItems: [
        ...selectedTraps.map((d) => d.id),
        ...missedCorrect.map((d) => d.id),
      ],
    };
  }

  /**
   * 查找已选项目中的所有互斥关系
   */
  private findExclusions(selectedItems: Drug[]): Array<{
    drug1: Drug;
    drug2: Drug;
    exclusion: MutualExclusion;
  }> {
    const results: Array<{
      drug1: Drug;
      drug2: Drug;
      exclusion: MutualExclusion;
    }> = [];

    for (let i = 0; i < selectedItems.length; i++) {
      for (let j = i + 1; j < selectedItems.length; j++) {
        const excl = getExclusion(selectedItems[i].id, selectedItems[j].id);
        if (excl) {
          results.push({
            drug1: selectedItems[i],
            drug2: selectedItems[j],
            exclusion: excl,
          });
        }
      }
    }

    return results;
  }

  /**
   * 获取严重程度标签
   */
  private getSeverityLabel(severity: 'warn' | 'error' | 'forbidden'): string {
    switch (severity) {
      case 'forbidden':
        return '🚫 禁止';
      case 'error':
        return '❌ 错误';
      case 'warn':
        return '⚠️ 警告';
      default:
        return '⚠️ 警告';
    }
  }

  /**
   * 获取剩余免费提示次数
   */
  getFreeHintRemaining(): number {
    return this.freeHintsRemaining;
  }

  /**
   * 记录提示使用
   */
  recordHintUsed(level: HintLevel): void {
    if (level === HintLevel.FREE_COUNT) {
      if (this.freeHintsRemaining > 0) {
        this.freeHintsRemaining--;
      }
    }
    this.hintsUsedInLevel++;
  }

  /**
   * 获取本关已使用的提示次数
   */
  getHintsUsedInLevel(): number {
    return this.hintsUsedInLevel;
  }

  /**
   * 重置本关提示计数
   */
  resetLevelHints(): void {
    this.hintsUsedInLevel = 0;
  }

  /**
   * 重置每日免费提示次数
   */
  resetDailyFreeHints(): void {
    this.freeHintsRemaining = 3;
  }

  /**
   * 计算提示扣分
   */
  calculateHintPenalty(level: HintLevel): number {
    switch (level) {
      case HintLevel.FREE_COUNT:
        return 0;
      case HintLevel.SPECIFIC:
        return 10;
      case HintLevel.GUIDED:
        return 20;
      default:
        return 0;
    }
  }
}

export default HintSystem;