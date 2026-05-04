import type { ScoreRecord } from '../types.js';
import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = './data';

/**
 * 积分排行榜管理器
 */
export class LeaderboardManager {
  private leaderboardPath: string;

  constructor() {
    this.leaderboardPath = path.join(DATA_DIR, 'leaderboard.json');
  }

  /**
   * 获取排行榜文件路径
   */
  getLeaderboardPath(): string {
    return this.leaderboardPath;
  }

  /**
   * 添加新分数
   */
  async addScore(playerName: string, score: number, levelsCompleted: number): Promise<void> {
    const records = await this.getTopScores();

    const newRecord: ScoreRecord = {
      playerName,
      score,
      levelsCompleted,
      date: new Date(),
    };

    records.push(newRecord);

    // 按分数排序并保留 Top 10
    records.sort((a, b) => b.score - a.score);
    const topRecords = records.slice(0, 10);

    await this.saveLeaderboard(topRecords);
  }

  /**
   * 获取 Top 10 分数
   */
  async getTopScores(): Promise<ScoreRecord[]> {
    try {
      const data = await fs.readFile(this.leaderboardPath, 'utf-8');
      const records = JSON.parse(data) as ScoreRecord[];
      // 转换日期字符串
      return records.map(r => ({
        ...r,
        date: new Date(r.date)
      }));
    } catch {
      return [];
    }
  }

  /**
   * 清空排行榜
   */
  async clear(): Promise<void> {
    await this.saveLeaderboard([]);
  }

  /**
   * 保存排行榜数据
   */
  private async saveLeaderboard(records: ScoreRecord[]): Promise<void> {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const data = JSON.stringify(records, null, 2);
      await fs.writeFile(this.leaderboardPath, data, 'utf-8');
    } catch (error) {
      console.error('保存排行榜失败:', error);
      throw error;
    }
  }
}

export default LeaderboardManager;