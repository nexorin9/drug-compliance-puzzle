import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { ProgressionSystem } from './ProgressionSystem.js';

describe('ProgressionSystem', () => {
  let progressionSystem: ProgressionSystem;

  beforeEach(() => {
    progressionSystem = new ProgressionSystem();
    progressionSystem.resetProgress();
  });

  describe('初始状态', () => {
    it('初始应仅解锁简单难度', () => {
      const unlocked = progressionSystem.getUnlockedDifficulties();
      assert.deepStrictEqual(unlocked, ['easy']);
    });

    it('初始无尽模式应未解锁', () => {
      assert.strictEqual(progressionSystem.getEndlessModeUnlocked(), false);
    });

    it('初始各难度完成数应为0', () => {
      assert.strictEqual(progressionSystem.getCompletedCount('easy'), 0);
      assert.strictEqual(progressionSystem.getCompletedCount('medium'), 0);
      assert.strictEqual(progressionSystem.getCompletedCount('hard'), 0);
    });
  });

  describe('难度解锁逻辑', () => {
    it('简单难度通关5关后应解锁中等难度', () => {
      // 模拟通关5关
      for (let i = 0; i < 5; i++) {
        progressionSystem.recordLevelComplete('easy', true);
      }

      const unlocked = progressionSystem.getUnlockedDifficulties();
      assert.ok(unlocked.includes('medium'));
    });

    it('中等难度通关5关后应解锁困难难度', () => {
      // 先解锁中等难度
      for (let i = 0; i < 5; i++) {
        progressionSystem.recordLevelComplete('easy', true);
      }
      progressionSystem = new ProgressionSystem(); // 重新加载数据

      // 模拟通关5关中等难度
      for (let i = 0; i < 5; i++) {
        progressionSystem.recordLevelComplete('medium', true);
      }

      const unlocked = progressionSystem.getUnlockedDifficulties();
      assert.ok(unlocked.includes('hard'));
    });

    it('困难难度通关10关后应解锁无尽模式', () => {
      // 先解锁困难难度
      for (let i = 0; i < 5; i++) {
        progressionSystem.recordLevelComplete('easy', true);
      }
      progressionSystem = new ProgressionSystem();

      for (let i = 0; i < 5; i++) {
        progressionSystem.recordLevelComplete('medium', true);
      }
      progressionSystem = new ProgressionSystem();

      // 模拟通关10关困难难度
      for (let i = 0; i < 10; i++) {
        progressionSystem.recordLevelComplete('hard', true);
      }

      assert.strictEqual(progressionSystem.getEndlessModeUnlocked(), true);
    });
  });

  describe('解锁进度计算', () => {
    it('应正确计算简单难度解锁进度', () => {
      progressionSystem.recordLevelComplete('easy', true);
      progressionSystem.recordLevelComplete('easy', true);

      const progress = progressionSystem.getUnlockProgress('easy');
      assert.strictEqual(progress, 0.4); // 2/5 = 0.4
    });

    it('困难难度解锁进度应正确计算', () => {
      progressionSystem.recordLevelComplete('easy', true);
      progressionSystem.recordLevelComplete('easy', true);
      progressionSystem.recordLevelComplete('easy', true);
      progressionSystem.recordLevelComplete('easy', true);
      progressionSystem.recordLevelComplete('easy', true);
      progressionSystem = new ProgressionSystem();

      progressionSystem.recordLevelComplete('medium', true);
      progressionSystem.recordLevelComplete('medium', true);
      progressionSystem.recordLevelComplete('medium', true);
      progressionSystem.recordLevelComplete('medium', true);
      progressionSystem.recordLevelComplete('medium', true);
      progressionSystem = new ProgressionSystem();

      progressionSystem.recordLevelComplete('hard', true);
      progressionSystem.recordLevelComplete('hard', true);
      progressionSystem.recordLevelComplete('hard', true);
      progressionSystem.recordLevelComplete('hard', true);

      const progress = progressionSystem.getUnlockProgress('hard');
      assert.strictEqual(progress, 0.4); // 4/10 = 0.4
    });
  });

  describe('无尽模式', () => {
    it('无尽模式未解锁时getNextLevel应返回null', () => {
      const level = progressionSystem.getNextLevel(1, 'hard');
      assert.strictEqual(level, null);
    });

    it('无尽模式解锁后应能生成关卡', () => {
      // 解锁无尽模式
      for (let i = 0; i < 5; i++) {
        progressionSystem.recordLevelComplete('easy', true);
      }
      progressionSystem = new ProgressionSystem();

      for (let i = 0; i < 5; i++) {
        progressionSystem.recordLevelComplete('medium', true);
      }
      progressionSystem = new ProgressionSystem();

      for (let i = 0; i < 10; i++) {
        progressionSystem.recordLevelComplete('hard', true);
      }
      progressionSystem = new ProgressionSystem();

      const level = progressionSystem.getNextLevel(1, 'hard');
      assert.ok(level !== null);
      assert.ok(level.id > 0);
    });
  });

  describe('getUnlockRequirement', () => {
    it('应返回正确的解锁要求', () => {
      const easyReq = progressionSystem.getUnlockRequirement('easy');
      assert.strictEqual(easyReq.completedLevels, 5);

      const mediumReq = progressionSystem.getUnlockRequirement('medium');
      assert.strictEqual(mediumReq.completedLevels, 5);

      const hardReq = progressionSystem.getUnlockRequirement('hard');
      assert.strictEqual(hardReq.completedLevels, 10);
    });
  });

  describe('isDifficultyCompleted', () => {
    it('未完成时应返回false', () => {
      assert.strictEqual(progressionSystem.isDifficultyCompleted('easy'), false);
    });

    it('完成10关后应返回true', () => {
      for (let i = 0; i < 10; i++) {
        progressionSystem.recordLevelComplete('easy', true);
      }
      assert.strictEqual(progressionSystem.isDifficultyCompleted('easy'), true);
    });
  });
});