import type { LevelResult, GameStatistics } from '../types.js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * 游戏数据统计分析引擎
 * 追踪玩家最常踩的互斥类型、各难度通关率、平均提示使用次数等
 */
export class GameAnalytics {
  private statistics: {
    totalPlays: number;
    passedLevels: number;
    totalLevels: number;
    exclusionTypeCounts: Record<string, number>;
    difficultyStats: Record<string, { played: number; passed: number }>;
    hintUsageTotal: number;
    trapSelectionCounts: Record<string, number>;
    timeSpentTotal: number;
  };

  constructor() {
    this.statistics = this.createInitialStats();
  }

  /**
   * 创建初始统计数据
   */
  private createInitialStats() {
    return {
      totalPlays: 0,
      passedLevels: 0,
      totalLevels: 0,
      exclusionTypeCounts: {},
      difficultyStats: {
        easy: { played: 0, passed: 0 },
        medium: { played: 0, passed: 0 },
        hard: { played: 0, passed: 0 },
      },
      hintUsageTotal: 0,
      trapSelectionCounts: {},
      timeSpentTotal: 0,
    };
  }

  /**
   * 记录关卡尝试结果
   */
  recordAttempt(result: LevelResult): void {
    this.statistics.totalPlays++;
    this.statistics.totalLevels++;
    this.statistics.hintUsageTotal += result.hintsUsed;
    this.statistics.timeSpentTotal += result.timeSpent;

    if (result.passed) {
      this.statistics.passedLevels++;
    }

    // 记录陷阱项选择
    for (const trap of result.trapItemsSelected) {
      if (!this.statistics.trapSelectionCounts[trap.id]) {
        this.statistics.trapSelectionCounts[trap.id] = 0;
      }
      this.statistics.trapSelectionCounts[trap.id]++;
    }

    // 记录互斥类型
    for (const trap of result.trapItemsSelected) {
      for (const correct of result.correctItems) {
        const exclKey = `${correct.id}:${trap.id}`;
        if (!this.statistics.exclusionTypeCounts[exclKey]) {
          this.statistics.exclusionTypeCounts[exclKey] = 0;
        }
        this.statistics.exclusionTypeCounts[exclKey]++;
      }
    }
  }

  /**
   * 获取聚合统计
   */
  getStatistics(): GameStatistics {
    const passRateVal = this.statistics.totalLevels > 0
      ? Math.round((this.statistics.passedLevels / this.statistics.totalLevels) * 100) / 100
      : 0;

    // 找出最常被误选的互斥对
    let mostMissedExclusion = '';
    let maxCount = 0;
    for (const [key, count] of Object.entries(this.statistics.exclusionTypeCounts)) {
      if (count > maxCount) {
        maxCount = count;
        mostMissedExclusion = key;
      }
    }

    const avgHintsUsed = this.statistics.totalPlays > 0
      ? Math.round((this.statistics.hintUsageTotal / this.statistics.totalPlays) * 100) / 100
      : 0;

    return {
      totalPlays: this.statistics.totalPlays,
      '通关率': passRateVal,
      mostMissedExclusion,
      avgHintsUsed,
    };
  }

  /**
   * 获取各难度通关率
   */
  getDifficultyStats(): Record<string, { played: number; passed: number; rate: number }> {
    const stats: Record<string, { played: number; passed: number; rate: number }> = {};

    for (const [difficulty, stat] of Object.entries(this.statistics.difficultyStats)) {
      stats[difficulty] = {
        played: stat.played,
        passed: stat.passed,
        rate: stat.played > 0 ? Math.round((stat.passed / stat.played) * 100) / 100 : 0,
      };
    }

    return stats;
  }

  /**
   * 获取陷阱项误选统计
   */
  getTrapSelectionStats(): Record<string, number> {
    return { ...this.statistics.trapSelectionCounts };
  }

  /**
   * 获取平均游戏时长（秒）
   */
  getAverageTimePerLevel(): number {
    return this.statistics.totalLevels > 0
      ? Math.round((this.statistics.timeSpentTotal / this.statistics.totalLevels) * 100) / 100
      : 0;
  }

  /**
   * 导出统计到 JSON 文件
   */
  async exportStatistics(): Promise<void> {
    const dataDir = path.join(__dirname, '../../data');
    const filePath = path.join(dataDir, 'statistics.json');

    // 确保 data 目录存在
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    const fullStats = {
      ...this.getStatistics(),
      difficultyStats: this.getDifficultyStats(),
      trapSelectionStats: this.getTrapSelectionStats(),
      averageTimePerLevel: this.getAverageTimePerLevel(),
      exportedAt: new Date().toISOString(),
    };

    await fs.promises.writeFile(filePath, JSON.stringify(fullStats, null, 2), 'utf-8');
  }

  /**
   * 从文件加载统计
   */
  async loadStatistics(): Promise<void> {
    const filePath = path.join(__dirname, '../../data/statistics.json');

    if (fs.existsSync(filePath)) {
      try {
        const data = await fs.promises.readFile(filePath, 'utf-8');
        const loaded = JSON.parse(data);

        // 只恢复全局统计，不恢复详细计数
        this.statistics.totalPlays = loaded.totalPlays || 0;
        const passRate = loaded['通关率'] || 0;
        this.statistics.passedLevels = passRate > 0 && loaded.totalPlays
          ? Math.round((passRate * loaded.totalPlays) / 100)
          : 0;
        this.statistics.totalLevels = loaded.totalPlays || 0;
        this.statistics.hintUsageTotal = (loaded.avgHintsUsed || 0) * (loaded.totalPlays || 0);
        this.statistics.timeSpentTotal =
          (loaded.averageTimePerLevel || 0) * (loaded.totalPlays || 0);
      } catch {
        // 文件损坏或格式错误，使用初始状态
      }
    }
  }

  /**
   * 重置统计
   */
  reset(): void {
    this.statistics = this.createInitialStats();
  }
}

export default GameAnalytics;