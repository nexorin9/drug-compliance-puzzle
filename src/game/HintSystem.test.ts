import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { HintSystem, HintLevel } from './HintSystem.js';
import type { GameState, Level, Drug } from '../types.js';

// 创建测试用药品
const createDrug = (id: string, name: string, activeIngredient: string = '成分A'): Drug => ({
  id,
  name,
  category: '口服' as const,
  activeIngredient,
  dosage: 10,
  unit: 'mg',
  医保编码: 'TEST001',
  适应证: ['D001'],
  price: 10,
});

// 创建测试用诊断
const createDiagnose = () => ({
  code: 'D001',
  name: '测试诊断',
  对应可用药品分类: ['口服'],
});

// 创建测试用关卡
const createLevel = (correctItems: Drug[], trapItems: Drug[]): Level => ({
  id: 1,
  diagnose: createDiagnose(),
  availableItems: [...correctItems, ...trapItems],
  correctItems,
  trapItems,
  exclusionMap: new Map(),
  difficulty: 'easy',
});

// 创建测试用游戏状态
const createGameState = (selectedItems: Drug[] = []): GameState => ({
  currentLevel: 1,
  selectedItems,
  score: 0,
  lives: 3,
  levelHistory: [],
  difficulty: 'easy',
  startedAt: new Date(),
});

describe('HintSystem', () => {
  let hintSystem: HintSystem;

  beforeEach(() => {
    hintSystem = new HintSystem();
  });

  describe('generateHint - 第一层免费提示', () => {
    it('应返回空选择提示', () => {
      const state = createGameState([]);
      const level = createLevel([], []);
      const hint = hintSystem.generateHint(state, level);

      assert.strictEqual(hint.level, 'free');
      assert.ok(hint.message.includes('未选择任何项目'));
    });
  });

  describe('generateHint - 互斥检测', () => {
    it('应检测到已选项目间的互斥关系', () => {
      // 注意：这里用简单药物测试，实际互斥需要通过 ExclusionEngine 检查
      const drug1 = createDrug('D001', '药品A', '成分A');
      const drug2 = createDrug('D002', '药品B', '成分B');
      const state = createGameState([drug1, drug2]);
      const level = createLevel([drug1], [drug2]);

      const hint = hintSystem.generateHint(state, level);

      assert.strictEqual(hint.level, 'free');
      // 提示应包含互斥相关信息
      assert.ok(
        hint.message.includes('互斥') ||
        hint.message.includes('正确') ||
        hint.message.includes('陷阱'),
        `提示信息: ${hint.message}`
      );
    });
  });

  describe('HintLevel 枚举', () => {
    it('应正确定义三个提示层级', () => {
      assert.strictEqual(HintLevel.FREE_COUNT, 'free');
      assert.strictEqual(HintLevel.SPECIFIC, 'specific');
      assert.strictEqual(HintLevel.GUIDED, 'guided');
    });
  });

  describe('getFreeHintRemaining', () => {
    it('应返回初始免费提示次数 3', () => {
      assert.strictEqual(hintSystem.getFreeHintRemaining(), 3);
    });

    it('记录提示使用后应减少剩余次数', () => {
      hintSystem.recordHintUsed(HintLevel.FREE_COUNT);
      assert.strictEqual(hintSystem.getFreeHintRemaining(), 2);
    });
  });

  describe('recordHintUsed', () => {
    it('应正确记录提示使用次数', () => {
      hintSystem.recordHintUsed(HintLevel.SPECIFIC);
      hintSystem.recordHintUsed(HintLevel.GUIDED);
      assert.strictEqual(hintSystem.getHintsUsedInLevel(), 2);
    });

    it('FREE_COUNT 级别应同时减少免费提示次数', () => {
      assert.strictEqual(hintSystem.getFreeHintRemaining(), 3);
      hintSystem.recordHintUsed(HintLevel.FREE_COUNT);
      assert.strictEqual(hintSystem.getFreeHintRemaining(), 2);
    });
  });

  describe('resetLevelHints', () => {
    it('应重置本关提示计数', () => {
      hintSystem.recordHintUsed(HintLevel.SPECIFIC);
      hintSystem.recordHintUsed(HintLevel.GUIDED);
      hintSystem.resetLevelHints();
      assert.strictEqual(hintSystem.getHintsUsedInLevel(), 0);
    });
  });

  describe('resetDailyFreeHints', () => {
    it('应重置每日免费提示次数为 3', () => {
      hintSystem.recordHintUsed(HintLevel.FREE_COUNT);
      hintSystem.recordHintUsed(HintLevel.FREE_COUNT);
      hintSystem.resetDailyFreeHints();
      assert.strictEqual(hintSystem.getFreeHintRemaining(), 3);
    });
  });

  describe('calculateHintPenalty', () => {
    it('应返回正确的提示扣分', () => {
      assert.strictEqual(hintSystem.calculateHintPenalty(HintLevel.FREE_COUNT), 0);
      assert.strictEqual(hintSystem.calculateHintPenalty(HintLevel.SPECIFIC), 10);
      assert.strictEqual(hintSystem.calculateHintPenalty(HintLevel.GUIDED), 20);
    });
  });

  describe('generateHint - 第二层具体提示', () => {
    it('应生成具体互斥项提示', () => {
      const drug1 = createDrug('D001', '药品A');
      const drug2 = createDrug('D002', '药品B');
      const state = createGameState([drug1, drug2]);
      const level = createLevel([drug1], [drug2]);

      const hint = hintSystem.generateHint(state, level, HintLevel.SPECIFIC);

      assert.strictEqual(hint.level, 'specific');
    });
  });

  describe('generateHint - 第三层引导提示', () => {
    it('应生成引导建议', () => {
      const drug1 = createDrug('D001', '正确药品A');
      const drug2 = createDrug('D002', '陷阱药品B');
      const state = createGameState([drug2]); // 选择了陷阱项
      const level = createLevel([drug1], [drug2]);

      const hint = hintSystem.generateHint(state, level, HintLevel.GUIDED);

      assert.strictEqual(hint.level, 'guided');
      assert.ok(
        hint.message.includes('应排除') || hint.message.includes('应补充'),
        `引导提示: ${hint.message}`
      );
    });
  });
});