import { describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert';
import { SaveManager } from './SaveManager.js';
import type { GameState } from '../types.js';

// Mock game state for testing
const createMockGameState = (overrides = {}): GameState => ({
  currentLevel: 1,
  selectedItems: [],
  score: 0,
  lives: 3,
  levelHistory: [],
  difficulty: 'easy',
  startedAt: new Date(),
  ...overrides,
});

describe('SaveManager', () => {
  let saveManager: SaveManager;
  let mockFs: any;

  beforeEach(() => {
    saveManager = new SaveManager();
  });

  // 测试1：保存和加载游戏状态
  it('应正确保存和加载游戏状态', async () => {
    const state = createMockGameState({
      currentLevel: 5,
      score: 500,
      lives: 2,
    });

    await saveManager.save(state);
    const loaded = await saveManager.load();

    assert.ok(loaded !== null, '加载结果不应为空');
    assert.strictEqual(loaded!.currentLevel, 5, 'currentLevel 应为 5');
    assert.strictEqual(loaded!.score, 500, 'score 应为 500');
    assert.strictEqual(loaded!.lives, 2, 'lives 应为 2');
    assert.strictEqual(loaded!.difficulty, 'easy', 'difficulty 应为 easy');
  });

  // 测试2：hasSave 检测存档存在
  it('hasSave 应正确检测存档是否存在', async () => {
    // 先清除可能存在的存档
    await saveManager.deleteSave();

    const existsBefore = await saveManager.hasSave();
    assert.strictEqual(existsBefore, false, '无存档时应返回 false');

    // 创建存档
    const state = createMockGameState();
    await saveManager.save(state);

    const existsAfter = await saveManager.hasSave();
    assert.strictEqual(existsAfter, true, '有存档时应返回 true');
  });

  // 测试3：加载不存在的存档返回 null
  it('加载不存在的存档应返回 null', async () => {
    await saveManager.deleteSave();
    const result = await saveManager.load();
    assert.strictEqual(result, null, '不存在的存档应返回 null');
  });

  // 测试4：删除存档
  it('deleteSave 应正确删除存档文件', async () => {
    // 先创建存档
    const state = createMockGameState();
    await saveManager.save(state);
    assert.ok(await saveManager.hasSave(), '存档应存在');

    // 删除存档
    await saveManager.deleteSave();
    assert.strictEqual(await saveManager.hasSave(), false, '存档应已删除');
  });

  // 测试5：多次保存覆盖旧数据
  it('多次保存应覆盖旧数据', async () => {
    const state1 = createMockGameState({ currentLevel: 1, score: 100 });
    await saveManager.save(state1);

    const state2 = createMockGameState({ currentLevel: 10, score: 1000 });
    await saveManager.save(state2);

    const loaded = await saveManager.load();
    assert.strictEqual(loaded!.currentLevel, 10, 'currentLevel 应为 10');
    assert.strictEqual(loaded!.score, 1000, 'score 应为 1000');
  });
});