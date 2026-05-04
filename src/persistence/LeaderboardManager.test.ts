import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { LeaderboardManager } from './LeaderboardManager.js';
import type { ScoreRecord } from '../types.js';

describe('LeaderboardManager', () => {
  let leaderboardManager: LeaderboardManager;

  beforeEach(() => {
    leaderboardManager = new LeaderboardManager();
  });

  // 测试1：添加分数并获取 Top 10
  it('addScore 后 getTopScores 应返回正确分数', async () => {
    await leaderboardManager.addScore('玩家A', 500, 5);
    await leaderboardManager.addScore('玩家B', 800, 8);
    await leaderboardManager.addScore('玩家C', 300, 3);

    const topScores = await leaderboardManager.getTopScores();

    assert.ok(topScores.length >= 3, '应有至少 3 条记录');
    // 第一名应该是玩家B（800分）
    assert.strictEqual(topScores[0].playerName, '玩家B', '第一名应是玩家B');
    assert.strictEqual(topScores[0].score, 800, '最高分应为 800');
  });

  // 测试2：分数排序（降序）
  it('getTopScores 应按分数降序排列', async () => {
    await leaderboardManager.clear(); // 先清空
    await leaderboardManager.addScore('低分', 100, 1);
    await leaderboardManager.addScore('中分', 500, 5);
    await leaderboardManager.addScore('高分', 1000, 10);

    const topScores = await leaderboardManager.getTopScores();

    assert.strictEqual(topScores[0].playerName, '高分', '第一名应是高分');
    assert.strictEqual(topScores[1].playerName, '中分', '第二名应是中分');
    assert.strictEqual(topScores[2].playerName, '低分', '第三名应是低分');
  });

  // 测试3：只保留 Top 10
  it('getTopScores 应只保留 Top 10 条记录', async () => {
    await leaderboardManager.clear(); // 先清空

    // 添加 15 个玩家
    for (let i = 1; i <= 15; i++) {
      await leaderboardManager.addScore(`玩家${i}`, i * 100, i);
    }

    const topScores = await leaderboardManager.getTopScores();
    assert.ok(topScores.length <= 10, `记录数应为 10，实际为 ${topScores.length}`);
  });

  // 测试4：清空排行榜
  it('clear 应清空所有排行榜数据', async () => {
    await leaderboardManager.addScore('测试', 500, 5);
    await leaderboardManager.clear();

    const topScores = await leaderboardManager.getTopScores();
    assert.strictEqual(topScores.length, 0, '清空后应无记录');
  });

  // 测试5：空排行榜应返回空数组
  it('空排行榜 getTopScores 应返回空数组', async () => {
    await leaderboardManager.clear();

    const topScores = await leaderboardManager.getTopScores();
    assert.strictEqual(topScores.length, 0, '空排行榜应返回空数组');
  });

  // 测试6：验证 ScoreRecord 结构
  it('添加的分数记录应包含正确字段', async () => {
    await leaderboardManager.clear();
    await leaderboardManager.addScore('结构测试', 666, 6);

    const topScores = await leaderboardManager.getTopScores();
    const record = topScores.find(r => r.playerName === '结构测试');

    assert.ok(record, '应找到测试记录');
    assert.strictEqual(record!.score, 666, '分数应为 666');
    assert.strictEqual(record!.levelsCompleted, 6, '关卡数应为 6');
    assert.ok(record!.date instanceof Date, 'date 应为 Date 对象');
  });
});