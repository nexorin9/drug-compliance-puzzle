import type { GameState } from '../types.js';
import fs from 'fs/promises';
import path from 'path';

const DATA_DIR = './data';

/**
 * 游戏存档管理器
 */
export class SaveManager {
  private savePath: string;

  constructor() {
    this.savePath = path.join(DATA_DIR, 'savegame.json');
  }

  /**
   * 获取存档文件路径
   */
  getSavePath(): string {
    return this.savePath;
  }

  /**
   * 保存游戏状态
   */
  async save(state: GameState): Promise<void> {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const data = JSON.stringify(state, null, 2);
      await fs.writeFile(this.savePath, data, 'utf-8');
    } catch (error) {
      console.error('保存存档失败:', error);
      throw error;
    }
  }

  /**
   * 加载游戏状态
   */
  async load(): Promise<GameState | null> {
    try {
      const data = await fs.readFile(this.savePath, 'utf-8');
      const state = JSON.parse(data) as GameState;
      // 转换 startedAt 字符串回 Date
      state.startedAt = new Date(state.startedAt);
      return state;
    } catch (error) {
      // 文件不存在或解析失败
      return null;
    }
  }

  /**
   * 检查是否存在存档
   */
  async hasSave(): Promise<boolean> {
    try {
      await fs.access(this.savePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 删除存档
   */
  async deleteSave(): Promise<void> {
    try {
      await fs.unlink(this.savePath);
    } catch {
      // 文件不存在，忽略
    }
  }
}

export default SaveManager;