import type { LevelResult } from '../types.js';

/**
 * 计算关卡得分
 * 完全正确（所有正确项被选中，无陷阱项）= 100分 + 时间奖励（剩余秒数×2）
 * 部分正确 = (正确项数/总应选数)×60 - (陷阱项数×20) - (提示使用数×10)，最低0分
 * 超时（>120秒）= 上述分数×0.5
 */
export function calculateScore(result: LevelResult, timeLimit: number = 120): number {
  const { correctItems, trapItemsSelected, hintsUsed, timeSpent, selectedItems } = result;

  const totalRequired = correctItems.length;
  const correctSelected = correctItems.filter(c => selectedItems.some(s => s.id === c.id)).length;
  const trapsSelected = trapItemsSelected.length;

  let baseScore: number;

  if (trapsSelected === 0 && correctSelected === totalRequired) {
    // 完全正确
    const timeBonus = Math.max(0, (timeLimit - timeSpent) * 2);
    baseScore = 100 + timeBonus;
  } else {
    // 部分正确或有陷阱
    const correctRatio = totalRequired > 0 ? correctSelected / totalRequired : 0;
    baseScore = correctRatio * 60 - (trapsSelected * 20) - (hintsUsed * 10);
    baseScore = Math.max(0, baseScore);

    // 超时惩罚
    if (timeSpent > timeLimit) {
      baseScore = Math.floor(baseScore * 0.5);
    }
  }

  return Math.round(baseScore);
}

/**
 * 计算时间奖励
 */
export function calculateTimeBonus(remainingSeconds: number): number {
  return Math.max(0, remainingSeconds * 2);
}

/**
 * 判断是否扣除生命值
 */
export function determineLifeLoss(result: LevelResult): boolean {
  // 有陷阱项被选中或者完全选错则失败
  if (result.trapItemsSelected.length > 0) return true;
  // 正确项一个都没选则失败
  if (result.correctItems.filter(c => result.selectedItems.some(s => s.id === c.id)).length === 0) {
    return true;
  }
  // 部分正确但不完整不算失败
  return false;
}

/**
 * 根据分数返回评级
 */
export function getScoreGrade(score: number): 'S' | 'A' | 'B' | 'C' | 'F' {
  if (score >= 140) return 'S';
  if (score >= 100) return 'A';
  if (score >= 70) return 'B';
  if (score >= 40) return 'C';
  return 'F';
}

/**
 * 判断是否通关（可用于进入下一关）
 */
export function isLevelPassed(score: number, minPassScore: number = 60): boolean {
  return score >= minPassScore;
}