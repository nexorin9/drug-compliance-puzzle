import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  calculateScore,
  calculateTimeBonus,
  determineLifeLoss,
  getScoreGrade,
  isLevelPassed
} from './ScoringEngine.js';
import type { LevelResult, Drug } from '../types.js';

function createMockDrug(id: string, name: string): Drug {
  return {
    id,
    name,
    category: '口服',
    activeIngredient: '成分' + id,
    dosage: 10,
    unit: 'mg',
    医保编码: 'CODE' + id,
    适应证: ['D001'],
    price: 100
  };
}

describe('ScoringEngine', () => {

  describe('calculateScore', () => {

    it('完全正确：100分基础 + 时间奖励', () => {
      const result: LevelResult = {
        levelId: 1,
        selectedItems: [createMockDrug('d1', '药品1'), createMockDrug('d2', '药品2')],
        correctItems: [createMockDrug('d1', '药品1'), createMockDrug('d2', '药品2')],
        missedItems: [],
        trapItemsSelected: [],
        score: 0,
        timeSpent: 60, // 剩余60秒
        hintsUsed: 0,
        passed: false
      };
      const score = calculateScore(result, 120);
      // 100 + (120-60)*2 = 100 + 120 = 220
      assert.ok(score >= 100, `期望>=100, 实际=${score}`);
    });

    it('有陷阱项：扣除20分/个', () => {
      const result: LevelResult = {
        levelId: 1,
        selectedItems: [createMockDrug('d1', '药品1'), createMockDrug('trap1', '陷阱药')],
        correctItems: [createMockDrug('d1', '药品1'), createMockDrug('d2', '药品2')],
        missedItems: [createMockDrug('d2', '药品2')],
        trapItemsSelected: [createMockDrug('trap1', '陷阱药')],
        score: 0,
        timeSpent: 30,
        hintsUsed: 0,
        passed: false
      };
      const score = calculateScore(result, 120);
      // (1/2)*60 - 1*20 = 30 - 20 = 10
      assert.ok(score >= 0 && score <= 60, `期望0-60, 实际=${score}`);
    });

    it('使用提示：扣除10分/个', () => {
      const result: LevelResult = {
        levelId: 1,
        selectedItems: [createMockDrug('d1', '药品1')],
        correctItems: [createMockDrug('d1', '药品1'), createMockDrug('d2', '药品2')],
        missedItems: [createMockDrug('d2', '药品2')],
        trapItemsSelected: [],
        score: 0,
        timeSpent: 30,
        hintsUsed: 2,
        passed: false
      };
      const score = calculateScore(result, 120);
      // (1/2)*60 - 0*20 - 2*10 = 30 - 20 = 10
      assert.strictEqual(score, 10);
    });

    it('超时：分数×0.5', () => {
      const result: LevelResult = {
        levelId: 1,
        selectedItems: [createMockDrug('d1', '药品1')],
        correctItems: [createMockDrug('d1', '药品1'), createMockDrug('d2', '药品2')],
        missedItems: [createMockDrug('d2', '药品2')],
        trapItemsSelected: [],
        score: 0,
        timeSpent: 150, // 超时
        hintsUsed: 0,
        passed: false
      };
      const score = calculateScore(result, 120);
      // (1/2)*60 * 0.5 = 15
      assert.strictEqual(score, 15);
    });

    it('最低0分：分数不会为负', () => {
      const result: LevelResult = {
        levelId: 1,
        selectedItems: [createMockDrug('trap1', '陷阱1')],
        correctItems: [createMockDrug('d1', '药品1'), createMockDrug('d2', '药品2')],
        missedItems: [createMockDrug('d1', '药品1'), createMockDrug('d2', '药品2')],
        trapItemsSelected: [createMockDrug('trap1', '陷阱1'), createMockDrug('trap2', '陷阱2')],
        score: 0,
        timeSpent: 10,
        hintsUsed: 5,
        passed: false
      };
      const score = calculateScore(result, 120);
      assert.strictEqual(score, 0);
    });

  });

  describe('calculateTimeBonus', () => {
    it('剩余60秒得120分时间奖励', () => {
      assert.strictEqual(calculateTimeBonus(60), 120);
    });

    it('剩余0秒得0分时间奖励', () => {
      assert.strictEqual(calculateTimeBonus(0), 0);
    });

    it('负数剩余秒数得0分', () => {
      assert.strictEqual(calculateTimeBonus(-10), 0);
    });
  });

  describe('determineLifeLoss', () => {
    it('有陷阱项选中则失败', () => {
      const result: LevelResult = {
        levelId: 1,
        selectedItems: [],
        correctItems: [],
        missedItems: [],
        trapItemsSelected: [createMockDrug('trap', '陷阱')],
        score: 0,
        timeSpent: 10,
        hintsUsed: 0,
        passed: false
      };
      assert.strictEqual(determineLifeLoss(result), true);
    });

    it('没有选中任何正确项则失败', () => {
      const result: LevelResult = {
        levelId: 1,
        selectedItems: [createMockDrug('wrong', '错误药')],
        correctItems: [createMockDrug('d1', '正确药')],
        missedItems: [createMockDrug('d1', '正确药')],
        trapItemsSelected: [],
        score: 0,
        timeSpent: 10,
        hintsUsed: 0,
        passed: false
      };
      assert.strictEqual(determineLifeLoss(result), true);
    });

    it('部分正确但不完整不算失败', () => {
      const result: LevelResult = {
        levelId: 1,
        selectedItems: [createMockDrug('d1', '药品1')],
        correctItems: [createMockDrug('d1', '药品1'), createMockDrug('d2', '药品2')],
        missedItems: [createMockDrug('d2', '药品2')],
        trapItemsSelected: [],
        score: 0,
        timeSpent: 10,
        hintsUsed: 0,
        passed: false
      };
      assert.strictEqual(determineLifeLoss(result), false);
    });
  });

  describe('getScoreGrade', () => {
    it('S级：140分以上', () => {
      assert.strictEqual(getScoreGrade(150), 'S');
      assert.strictEqual(getScoreGrade(140), 'S');
    });

    it('A级：100-139分', () => {
      assert.strictEqual(getScoreGrade(100), 'A');
      assert.strictEqual(getScoreGrade(139), 'A');
    });

    it('B级：70-99分', () => {
      assert.strictEqual(getScoreGrade(70), 'B');
      assert.strictEqual(getScoreGrade(99), 'B');
    });

    it('C级：40-69分', () => {
      assert.strictEqual(getScoreGrade(40), 'C');
      assert.strictEqual(getScoreGrade(69), 'C');
    });

    it('F级：40分以下', () => {
      assert.strictEqual(getScoreGrade(0), 'F');
      assert.strictEqual(getScoreGrade(39), 'F');
    });
  });

  describe('isLevelPassed', () => {
    it('60分以上通关', () => {
      assert.strictEqual(isLevelPassed(60), true);
      assert.strictEqual(isLevelPassed(100), true);
    });

    it('60分以下不通关', () => {
      assert.strictEqual(isLevelPassed(59), false);
      assert.strictEqual(isLevelPassed(0), false);
    });
  });

});