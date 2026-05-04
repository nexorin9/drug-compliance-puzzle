import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Badge } from '../types.js';
import { diagnoses } from '../data/diagnoses.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 默认数据目录
const DEFAULT_DATA_DIR = path.resolve(__dirname, '../../data');

// 诊断图标映射
const DIAGNOSE_ICONS: Record<string, string> = {
  'E11': '🍬',  // 糖尿病 - 糖果/糖
  'I10': '❤️',  // 高血压 - 心脏
  'Z40': '💉',  // 手术预防 - 注射器
  'C34': '🫁',  // 肺癌 - 肺
  'R50': '🌡️',  // 儿童发热 - 温度计
  'E14': '🍬',  // 糖尿病并发症 - 糖果（复用）
};

// 难度图标
const DIFFICULTY_ICONS: Record<string, string> = {
  'easy': '⭐',
  'medium': '⭐⭐',
  'hard': '⭐⭐⭐',
};

/**
 * 集换式收集系统
 * 玩家每通过一个诊断的所有难度关卡，解锁该诊断对应的「合规徽章」
 */
export class CollectionSystem {
  private badges: Badge[] = [];
  private dataDir: string;

  constructor(dataDir: string = DEFAULT_DATA_DIR) {
    this.dataDir = dataDir;
    this.loadCollection();
  }

  /**
   * 从文件加载已收集的徽章
   */
  private loadCollection(): void {
    const collectionFile = path.join(this.dataDir, 'collection.json');
    try {
      if (fs.existsSync(collectionFile)) {
        const data = fs.readFileSync(collectionFile, 'utf-8');
        const parsed = JSON.parse(data);
        this.badges = parsed.badges.map((b: Badge) => ({
          ...b,
          unlockedAt: new Date(b.unlockedAt),
        }));
      }
    } catch (error) {
      console.error('加载徽章收藏失败:', error);
      this.badges = [];
    }
  }

  /**
   * 保存徽章到文件
   */
  private saveCollection(): void {
    const collectionFile = path.join(this.dataDir, 'collection.json');
    try {
      // 确保data目录存在
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      fs.writeFileSync(collectionFile, JSON.stringify({ badges: this.badges }, null, 2));
    } catch (error) {
      console.error('保存徽章收藏失败:', error);
    }
  }

  /**
   * 解锁徽章
   * @param diagnoseId 诊断代码
   * @param difficulty 难度级别
   * @returns 解锁的徽章，若已存在则返回现有徽章
   */
  unlockBadge(diagnoseId: string, difficulty: 'easy' | 'medium' | 'hard'): Badge {
    // 检查是否已存在相同的徽章
    const existing = this.badges.find(
      (b) => b.diagnoseId === diagnoseId && b.difficulty === difficulty
    );

    if (existing) {
      return existing;
    }

    // 创建新徽章
    const diagnose = diagnoses.find((d) => d.code === diagnoseId);
    const icon = DIAGNOSE_ICONS[diagnoseId] || '🏅';
    const diffIcon = DIFFICULTY_ICONS[difficulty] || '⭐';

    const newBadge: Badge = {
      diagnoseId,
      difficulty,
      unlockedAt: new Date(),
      icon: `${icon}${diffIcon}`,
    };

    this.badges.push(newBadge);
    this.saveCollection();

    return newBadge;
  }

  /**
   * 获取所有已收集徽章
   */
  getCollection(): Badge[] {
    return [...this.badges].sort((a, b) => {
      // 按诊断代码排序，再按难度排序
      if (a.diagnoseId !== b.diagnoseId) {
        return a.diagnoseId.localeCompare(b.diagnoseId);
      }
      const diffOrder = { easy: 0, medium: 1, hard: 2 };
      return diffOrder[a.difficulty] - diffOrder[b.difficulty];
    });
  }

  /**
   * 获取下一个未解锁的徽章
   */
  getNextLockedBadge(): Badge | null {
    // 遍历所有诊断和难度组合
    for (const diagnose of diagnoses) {
      for (const difficulty of ['easy', 'medium', 'hard'] as const) {
        const exists = this.badges.some(
          (b) => b.diagnoseId === diagnose.code && b.difficulty === difficulty
        );
        if (!exists) {
          const icon = DIAGNOSE_ICONS[diagnose.code] || '🏅';
          const diffIcon = DIFFICULTY_ICONS[difficulty];
          return {
            diagnoseId: diagnose.code,
            difficulty,
            unlockedAt: new Date(0), // 特殊日期表示未解锁
            icon: `${icon}${diffIcon}🔒`,
          };
        }
      }
    }
    return null;
  }

  /**
   * 检查特定徽章是否已解锁
   */
  isBadgeUnlocked(diagnoseId: string, difficulty: 'easy' | 'medium' | 'hard'): boolean {
    return this.badges.some(
      (b) => b.diagnoseId === diagnoseId && b.difficulty === difficulty
    );
  }

  /**
   * 获取某个诊断已解锁的难度数量
   */
  getUnlockedCountForDiagnose(diagnoseId: string): number {
    return this.badges.filter((b) => b.diagnoseId === diagnoseId).length;
  }

  /**
   * ASCII/emoji 展示徽章列表
   */
  displayCollection(): string {
    const collection = this.getCollection();

    if (collection.length === 0) {
      return `
╔════════════════════════════════════════╗
║        🎖️ 合规徽章收藏夹 🎖️              ║
╠════════════════════════════════════════╣
║                                        ║
║   还没有收集任何徽章，继续加油！        ║
║   通关关卡即可解锁对应徽章              ║
║                                        ║
╚════════════════════════════════════════╝`;
    }

    // 按诊断分组展示
    const diagnoseGroups = new Map<string, Badge[]>();
    for (const badge of collection) {
      const existing = diagnoseGroups.get(badge.diagnoseId) || [];
      existing.push(badge);
      diagnoseGroups.set(badge.diagnoseId, existing);
    }

    let output = `
╔════════════════════════════════════════╗
║        🎖️ 合规徽章收藏夹 🎖️              ║
╠════════════════════════════════════════╣`;

    for (const [code, badges] of diagnoseGroups) {
      const diagnose = diagnoses.find((d) => d.code === code);
      const diagnoseName = diagnose?.name || code;
      const icon = DIAGNOSE_ICONS[code] || '🏅';

      output += `\n║ ${icon} ${diagnoseName} (${code})`;

      // 显示三个难度槽位
      const easyUnlocked = badges.some((b) => b.difficulty === 'easy');
      const mediumUnlocked = badges.some((b) => b.difficulty === 'medium');
      const hardUnlocked = badges.some((b) => b.difficulty === 'hard');

      const easyStr = easyUnlocked ? '⭐' : '☆';
      const mediumStr = mediumUnlocked ? '⭐⭐' : '☆☆';
      const hardStr = hardUnlocked ? '⭐⭐⭐' : '☆☆☆';

      output += `\n║   简单: ${easyStr}  中等: ${mediumStr}  困难: ${hardStr}`;
      output += `\n║                                        ║`;
    }

    // 显示下一个目标
    const nextBadge = this.getNextLockedBadge();
    if (nextBadge) {
      const diagnose = diagnoses.find((d) => d.code === nextBadge.diagnoseId);
      const diagnoseName = diagnose?.name || nextBadge.diagnoseId;
      output += `\n╠════════════════════════════════════════╣`;
      output += `\n║ 📌 下一个目标: ${diagnoseName} - ${nextBadge.difficulty === 'easy' ? '简单' : nextBadge.difficulty === 'medium' ? '中等' : '困难'}`;
      output += `\n╚════════════════════════════════════════╝`;
    } else {
      output += `\n╠════════════════════════════════════════╣`;
      output += `\n║ 🎉 恭喜！已收集全部徽章！              ║`;
      output += `\n╚════════════════════════════════════════╝`;
    }

    return output;
  }

  /**
   * 获取收集进度统计
   */
  getProgressStats(): { collected: number; total: number; percentage: number } {
    const totalPossible = diagnoses.length * 3; // 3个难度等级
    return {
      collected: this.badges.length,
      total: totalPossible,
      percentage: Math.round((this.badges.length / totalPossible) * 100),
    };
  }

  /**
   * 清除所有收藏数据（用于测试）
   */
  clearCollection(): void {
    this.badges = [];
    const collectionFile = path.join(this.dataDir, 'collection.json');
    if (fs.existsSync(collectionFile)) {
      fs.unlinkSync(collectionFile);
    }
  }
}

// 导出单例
export const collectionSystem = new CollectionSystem();

export default CollectionSystem;