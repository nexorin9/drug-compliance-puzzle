import type { Level } from '../types.js';
import { LevelGenerator } from './LevelGenerator.js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type Difficulty = 'easy' | 'medium' | 'hard';

interface ProgressionData {
  completedPerDifficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
  unlockedDifficulties: Difficulty[];
  endlessModeUnlocked: boolean;
  endlessModeLevelCount: number;
}

interface UnlockRequirement {
  completedLevels: number;
  requiredScore: number;
}

const PROGRESSION_FILE = path.resolve(__dirname, '../../data/progression.json');
const LEVELS_PER_DIFFICULTY = 10;
const UNLOCK_THRESHOLD = 0.5; // 50% completion to unlock next difficulty

/**
 * 难度曲线与关卡渐进解锁系统
 * 负责管理难度解锁、无尽模式生成
 */
export class ProgressionSystem {
  private data: ProgressionData;
  private levelGenerator: LevelGenerator;

  constructor() {
    this.levelGenerator = new LevelGenerator();
    this.data = this.loadData();
  }

  /**
   * 加载进度数据
   */
  private loadData(): ProgressionData {
    const defaultData: ProgressionData = {
      completedPerDifficulty: { easy: 0, medium: 0, hard: 0 },
      unlockedDifficulties: ['easy'], // 初始仅简单难度解锁
      endlessModeUnlocked: false,
      endlessModeLevelCount: 0,
    };

    try {
      if (fs.existsSync(PROGRESSION_FILE)) {
        const content = fs.readFileSync(PROGRESSION_FILE, 'utf-8');
        const parsed = JSON.parse(content);
        return { ...defaultData, ...parsed };
      }
    } catch (e) {
      console.warn('加载进度数据失败，使用默认值');
    }

    return defaultData;
  }

  /**
   * 保存进度数据
   */
  private saveData(): void {
    try {
      const dir = path.dirname(PROGRESSION_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(PROGRESSION_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.warn('保存进度数据失败');
    }
  }

  /**
   * 获取已解锁的难度列表
   */
  getUnlockedDifficulties(): Difficulty[] {
    return [...this.data.unlockedDifficulties];
  }

  /**
   * 检查下一个难度是否已解锁
   * @param current 当前难度
   */
  isNextDifficultyUnlocked(current: Difficulty): boolean {
    if (current === 'easy') {
      return this.data.unlockedDifficulties.includes('medium');
    } else if (current === 'medium') {
      return this.data.unlockedDifficulties.includes('hard');
    }
    return false;
  }

  /**
   * 检查无尽模式是否已解锁
   */
  getEndlessModeUnlocked(): boolean {
    return this.data.endlessModeUnlocked;
  }

  /**
   * 获取解锁要求
   */
  getUnlockRequirement(difficulty: Difficulty): UnlockRequirement {
    switch (difficulty) {
      case 'easy':
        return { completedLevels: 5, requiredScore: 0 };
      case 'medium':
        return { completedLevels: 5, requiredScore: 0 };
      case 'hard':
        return { completedLevels: 10, requiredScore: 0 };
    }
  }

  /**
   * 获取当前难度已完成的关卡数
   */
  getCompletedCount(difficulty: Difficulty): number {
    return this.data.completedPerDifficulty[difficulty];
  }

  /**
   * 获取当前难度总关卡数
   */
  getTotalLevels(difficulty: Difficulty): number {
    return LEVELS_PER_DIFFICULTY;
  }

  /**
   * 获取解锁进度百分比
   */
  getUnlockProgress(difficulty: Difficulty): number {
    if (difficulty === 'hard') {
      // 困难难度需要100%通关才算解锁无尽模式
      return this.data.completedPerDifficulty.hard / LEVELS_PER_DIFFICULTY;
    }
    const req = this.getUnlockRequirement(difficulty);
    return Math.min(1, this.data.completedPerDifficulty[difficulty] / req.completedLevels);
  }

  /**
   * 记录关卡完成（通关时调用）
   * @param difficulty 难度
   * @param passed 是否通关
   */
  recordLevelComplete(difficulty: Difficulty, passed: boolean): void {
    if (!passed) return;

    // 增加完成计数
    this.data.completedPerDifficulty[difficulty]++;

    // 检查是否解锁下一个难度
    if (difficulty === 'easy') {
      const req = this.getUnlockRequirement('easy');
      if (this.data.completedPerDifficulty.easy >= req.completedLevels) {
        if (!this.data.unlockedDifficulties.includes('medium')) {
          this.data.unlockedDifficulties.push('medium');
        }
      }
    } else if (difficulty === 'medium') {
      const req = this.getUnlockRequirement('medium');
      if (this.data.completedPerDifficulty.medium >= req.completedLevels) {
        if (!this.data.unlockedDifficulties.includes('hard')) {
          this.data.unlockedDifficulties.push('hard');
        }
      }
    } else if (difficulty === 'hard') {
      // 检查是否解锁无尽模式
      if (this.data.completedPerDifficulty.hard >= LEVELS_PER_DIFFICULTY) {
        this.data.endlessModeUnlocked = true;
      }
    }

    this.saveData();
  }

  /**
   * 获取无尽模式的下一关
   * @param currentLevel 当前关卡号
   * @param difficulty 当前难度
   */
  getNextLevel(currentLevel: number, difficulty: Difficulty): Level | null {
    if (!this.data.endlessModeUnlocked) {
      return null;
    }

    this.data.endlessModeLevelCount++;
    const level = this.levelGenerator.generateLevel(difficulty);
    return level;
  }

  /**
   * 获取无尽模式已完成的关卡数
   */
  getEndlessModeLevelCount(): number {
    return this.data.endlessModeLevelCount;
  }

  /**
   * 检查难度是否已完成（全部10关通关）
   */
  isDifficultyCompleted(difficulty: Difficulty): boolean {
    return this.data.completedPerDifficulty[difficulty] >= LEVELS_PER_DIFFICULTY;
  }

  /**
   * 重置进度（用于新游戏）
   */
  resetProgress(): void {
    this.data = {
      completedPerDifficulty: { easy: 0, medium: 0, hard: 0 },
      unlockedDifficulties: ['easy'],
      endlessModeUnlocked: false,
      endlessModeLevelCount: 0,
    };
    this.saveData();
  }

  /**
   * 获取完整的难度列表
   */
  static getAllDifficulties(): Difficulty[] {
    return ['easy', 'medium', 'hard'];
  }
}

// 导出单例实例
export const progressionSystem = new ProgressionSystem();

export default ProgressionSystem;