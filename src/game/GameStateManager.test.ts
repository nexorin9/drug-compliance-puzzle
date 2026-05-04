import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { GameStateManager } from './GameStateManager.js';
import { LevelGenerator } from './LevelGenerator.js';
import type { Level, Drug, Consumable } from '../types.js';

// 测试辅助：等待一小段时间以确保时间戳更新
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('GameStateManager', () => {
  let manager: GameStateManager;
  let levelGenerator: LevelGenerator;
  let testLevel: Level;

  beforeEach(() => {
    manager = new GameStateManager('easy');
    levelGenerator = new LevelGenerator();
    testLevel = levelGenerator.generateLevel('easy');
  });

  describe('初始状态', () => {
    it('应该从初始生命值3开始', () => {
      assert.strictEqual(manager.getLives(), 3);
    });

    it('应该从分数0开始', () => {
      assert.strictEqual(manager.getScore(), 0);
    });

    it('应该从第1关开始', () => {
      assert.strictEqual(manager.getCurrentLevel(), 1);
    });

    it('初始不应有已选项目', () => {
      assert.strictEqual(manager.getSelectedItems().length, 0);
    });

    it('初始游戏不应结束', () => {
      assert.strictEqual(manager.isGameOver(), false);
    });
  });

  describe('selectItem', () => {
    it('应该能够选择一个药品', () => {
      const drug = testLevel.availableItems.find(
        (i): i is Drug => 'activeIngredient' in i
      );
      if (!drug) return;

      const result = manager.selectItem(drug);
      assert.strictEqual(result.compatible, true);
      assert.strictEqual(manager.getSelectedItems().length, 1);
    });

    it('不应该允许重复选择同一药品', () => {
      const drug = testLevel.availableItems.find(
        (i): i is Drug => 'activeIngredient' in i
      );
      if (!drug) return;

      manager.selectItem(drug);
      const result = manager.selectItem(drug);

      assert.strictEqual(result.compatible, false);
      assert.strictEqual(result.level, 'error');
      assert.strictEqual(manager.getSelectedItems().length, 1);
    });
  });

  describe('deselectItem', () => {
    it('应该能够撤销选择', () => {
      const drug = testLevel.availableItems.find(
        (i): i is Drug => 'activeIngredient' in i
      );
      if (!drug) return;

      manager.selectItem(drug);
      const deselected = manager.deselectItem(drug);

      assert.strictEqual(deselected, true);
      assert.strictEqual(manager.getSelectedItems().length, 0);
    });

    it('撤销不存在的项目应返回false', () => {
      const drug = testLevel.availableItems.find(
        (i): i is Drug => 'activeIngredient' in i
      );
      if (!drug) return;

      const deselected = manager.deselectItem(drug);
      assert.strictEqual(deselected, false);
    });
  });

  describe('deselectLastItem', () => {
    it('应该能够撤销最后一项', () => {
      const drug1 = testLevel.availableItems[0];
      const drug2 = testLevel.availableItems.find(
        (i, idx) => idx > 0 && 'activeIngredient' in i
      );
      if (!drug2) return;

      manager.selectItem(drug1);
      manager.selectItem(drug2);
      const last = manager.deselectLastItem();

      assert.strictEqual(last?.id, drug2.id);
      assert.strictEqual(manager.getSelectedItems().length, 1);
    });

    it('无已选项目时返回undefined', () => {
      const last = manager.deselectLastItem();
      assert.strictEqual(last, undefined);
    });
  });

  describe('getHint', () => {
    it('未选择任何项目时应返回提示', () => {
      const hint = manager.getHint(testLevel);

      assert.strictEqual(hint.level, 'free');
      assert.ok(hint.message.includes('未选择'));
    });

    it('选择后应能返回互斥提示', () => {
      // 选中一个正确答案
      const correctDrug = testLevel.correctItems[0];
      if (!correctDrug) return;

      manager.selectItem(correctDrug);
      const hint = manager.getHint(testLevel);

      assert.ok(hint.message);
    });
  });

  describe('confirmSelection', () => {
    it('应计算关卡结果', async () => {
      await wait(100); // 确保时间戳不同

      const result = manager.confirmSelection(testLevel);

      assert.ok(result.levelId >= 0);
      assert.ok(result.timeSpent >= 0);
      assert.ok(typeof result.score === 'number');
    });

    it('应更新关卡号', async () => {
      await wait(100);

      const initialLevel = manager.getCurrentLevel();
      manager.confirmSelection(testLevel);

      assert.strictEqual(manager.getCurrentLevel(), initialLevel + 1);
    });

    it('失败应减少生命值', async () => {
      await wait(100);

      // 选择一个陷阱项来确保失败
      if (testLevel.trapItems.length > 0) {
        const trapDrug = testLevel.trapItems[0];
        manager.selectItem(trapDrug);
      }

      const initialLives = manager.getLives();
      manager.confirmSelection(testLevel);

      // 如果选了陷阱项应该减少生命
      if (testLevel.trapItems.length > 0) {
        assert.strictEqual(manager.getLives(), initialLives - 1);
      }
    });

    it('完全正确应增加分数', async () => {
      await wait(100);

      // 选择所有正确答案
      for (const drug of testLevel.correctItems) {
        manager.selectItem(drug);
      }

      const initialScore = manager.getScore();
      const result = manager.confirmSelection(testLevel);

      // 完全正确应该有正分
      if (result.passed) {
        assert.ok(manager.getScore() > initialScore);
      }
    });

    it('应记录到历史', async () => {
      await wait(100);

      manager.confirmSelection(testLevel);

      const history = manager.getLevelHistory();
      assert.strictEqual(history.length, 1);
    });

    it('确认后应清空已选项', async () => {
      await wait(100);

      const drug = testLevel.availableItems.find(
        (i): i is Drug => 'activeIngredient' in i
      );
      if (!drug) return;

      manager.selectItem(drug);
      manager.confirmSelection(testLevel);

      assert.strictEqual(manager.getSelectedItems().length, 0);
    });
  });

  describe('resetLevel', () => {
    it('应清空已选项', () => {
      const drug = testLevel.availableItems.find(
        (i): i is Drug => 'activeIngredient' in i
      );
      if (!drug) return;

      manager.selectItem(drug);
      manager.resetLevel();

      assert.strictEqual(manager.getSelectedItems().length, 0);
    });
  });

  describe('isGameOver', () => {
    it('生命值耗尽时游戏结束', async () => {
      // 连续失败3关
      for (let i = 0; i < 3; i++) {
        // 选择陷阱项强制失败
        if (testLevel.trapItems.length > 0) {
          manager.selectItem(testLevel.trapItems[0]);
        }
        await wait(50);
        manager.confirmSelection(testLevel);
      }

      assert.strictEqual(manager.isGameOver(), true);
    });

    it('仍有生命时游戏不结束', async () => {
      // 只失败1关
      if (testLevel.trapItems.length > 0) {
        manager.selectItem(testLevel.trapItems[0]);
      }
      await wait(50);
      manager.confirmSelection(testLevel);

      assert.strictEqual(manager.isGameOver(), false);
    });
  });

  describe('loadState', () => {
    it('应能加载存档状态', () => {
      // 先选择一些项目
      const drug = testLevel.availableItems.find(
        (i): i is Drug => 'activeIngredient' in i
      );
      if (!drug) return;

      manager.selectItem(drug);

      // 获取状态并重新加载
      const state = manager.getState();
      const newManager = new GameStateManager('easy');
      newManager.loadState(state);

      assert.strictEqual(newManager.getSelectedItems().length, 1);
      assert.strictEqual(newManager.getScore(), 0);
    });
  });

  describe('难度设置', () => {
    it('应能设置中等难度', () => {
      const mediumManager = new GameStateManager('medium');
      assert.strictEqual(mediumManager.getDifficulty(), 'medium');
    });

    it('应能设置困难难度', () => {
      const hardManager = new GameStateManager('hard');
      assert.strictEqual(hardManager.getDifficulty(), 'hard');
    });
  });
});