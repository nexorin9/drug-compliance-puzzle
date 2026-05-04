import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { collectionSystem } from './CollectionSystem.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('CollectionSystem', () => {
  // 使用模块导出的单例，每次测试前清理
  let cs: typeof collectionSystem;

  beforeEach(() => {
    // 清除单例中的数据，确保干净状态
    cs = collectionSystem;
    cs.clearCollection();
  });

  afterEach(() => {
    // 清理单例数据
    cs.clearCollection();
  });

  describe('unlockBadge', () => {
    it('should create a new badge when unlocking for the first time', () => {
      const badge = cs.unlockBadge('E11', 'easy');
      assert.strictEqual(badge.diagnoseId, 'E11');
      assert.strictEqual(badge.difficulty, 'easy');
      assert.ok(badge.icon.includes('🍬'));
    });

    it('should return existing badge if already unlocked', () => {
      const badge1 = cs.unlockBadge('E11', 'easy');
      const badge2 = cs.unlockBadge('E11', 'easy');
      assert.strictEqual(badge1, badge2);
    });

    it('should create badges for different diagnoses', () => {
      const badge1 = cs.unlockBadge('E11', 'easy');
      const badge2 = cs.unlockBadge('I10', 'easy');
      assert.notStrictEqual(badge1, badge2);
      assert.strictEqual(badge1.diagnoseId, 'E11');
      assert.strictEqual(badge2.diagnoseId, 'I10');
    });

    it('should create badges for different difficulties', () => {
      const easyBadge = cs.unlockBadge('E11', 'easy');
      const mediumBadge = cs.unlockBadge('E11', 'medium');
      const hardBadge = cs.unlockBadge('E11', 'hard');

      assert.strictEqual(easyBadge.difficulty, 'easy');
      assert.strictEqual(mediumBadge.difficulty, 'medium');
      assert.strictEqual(hardBadge.difficulty, 'hard');
    });
  });

  describe('getCollection', () => {
    it('should return empty array when no badges collected', () => {
      const collection = cs.getCollection();
      assert.strictEqual(collection.length, 0);
    });

    it('should return all unlocked badges sorted by diagnoseId and difficulty', () => {
      cs.unlockBadge('I10', 'medium');
      cs.unlockBadge('E11', 'easy');
      cs.unlockBadge('E11', 'hard');

      const collection = cs.getCollection();
      assert.strictEqual(collection.length, 3);
      // E11 should come before I10 alphabetically
      assert.strictEqual(collection[0].diagnoseId, 'E11');
      assert.strictEqual(collection[1].diagnoseId, 'E11');
      assert.strictEqual(collection[2].diagnoseId, 'I10');
    });
  });

  describe('isBadgeUnlocked', () => {
    it('should return false for locked badges', () => {
      assert.strictEqual(cs.isBadgeUnlocked('E11', 'easy'), false);
    });

    it('should return true for unlocked badges', () => {
      cs.unlockBadge('E11', 'easy');
      assert.strictEqual(cs.isBadgeUnlocked('E11', 'easy'), true);
    });

    it('should return false for unlocked badge of different difficulty', () => {
      cs.unlockBadge('E11', 'easy');
      assert.strictEqual(cs.isBadgeUnlocked('E11', 'medium'), false);
    });
  });

  describe('getUnlockedCountForDiagnose', () => {
    it('should return 0 for diagnose with no badges', () => {
      assert.strictEqual(cs.getUnlockedCountForDiagnose('E11'), 0);
    });

    it('should return correct count for diagnose with some badges', () => {
      cs.unlockBadge('E11', 'easy');
      cs.unlockBadge('E11', 'hard');
      assert.strictEqual(cs.getUnlockedCountForDiagnose('E11'), 2);
    });
  });

  describe('getNextLockedBadge', () => {
    it('should return first locked badge when none unlocked', () => {
      const nextBadge = cs.getNextLockedBadge();
      assert.ok(nextBadge !== null);
      assert.ok(nextBadge!.icon.includes('🔒'));
    });

    it('should return null when all badges unlocked', () => {
      // 解锁所有徽章
      const diagnoseIds = ['E11', 'I10', 'Z40', 'C34', 'R50', 'E14'];
      for (const diagnoseId of diagnoseIds) {
        cs.unlockBadge(diagnoseId, 'easy');
        cs.unlockBadge(diagnoseId, 'medium');
        cs.unlockBadge(diagnoseId, 'hard');
      }

      const nextBadge = cs.getNextLockedBadge();
      assert.strictEqual(nextBadge, null);
    });
  });

  describe('displayCollection', () => {
    it('should show empty state when no badges collected', () => {
      const display = cs.displayCollection();
      assert.ok(display.includes('还没有收集任何徽章'));
    });

    it('should show all unlocked badges', () => {
      cs.unlockBadge('E11', 'easy');
      cs.unlockBadge('I10', 'medium');

      const display = cs.displayCollection();
      assert.ok(display.includes('2型糖尿病'));
      assert.ok(display.includes('原发性高血压'));
    });
  });

  describe('getProgressStats', () => {
    it('should return correct progress when partially completed', () => {
      cs.unlockBadge('E11', 'easy');
      cs.unlockBadge('E11', 'medium');

      const stats = cs.getProgressStats();
      assert.strictEqual(stats.collected, 2);
      assert.strictEqual(stats.total, 18); // 6 diagnoses × 3 difficulties
      assert.strictEqual(stats.percentage, 11); // 2/18 ≈ 11%
    });

    it('should return 100% when all badges collected', () => {
      const diagnoseIds = ['E11', 'I10', 'Z40', 'C34', 'R50', 'E14'];
      for (const diagnoseId of diagnoseIds) {
        cs.unlockBadge(diagnoseId, 'easy');
        cs.unlockBadge(diagnoseId, 'medium');
        cs.unlockBadge(diagnoseId, 'hard');
      }

      const stats = cs.getProgressStats();
      assert.strictEqual(stats.percentage, 100);
    });
  });
});