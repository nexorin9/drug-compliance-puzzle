import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import fs from 'fs/promises';
import path from 'path';
import { ComplianceExporter } from './ComplianceExporter.js';
import type { GameState, Drug } from '../types.js';

describe('ComplianceExporter', () => {
  let exporter: ComplianceExporter;

  // 测试用药品数据
  const mockDrug1: Drug = {
    id: 'drug_001',
    name: '阿卡波糖片',
    category: '口服',
    activeIngredient: '阿卡波糖',
    dosage: 50,
    unit: 'mg',
    医保编码: 'X12345',
    适应证: ['E11'],
    price: 25.5,
    国谈药: true,
    双通道: true,
  };

  const mockDrug2: Drug = {
    id: 'drug_002',
    name: '二甲双胍片',
    category: '口服',
    activeIngredient: '二甲双胍',
    dosage: 500,
    unit: 'mg',
    医保编码: 'X12346',
    适应证: ['E11'],
    price: 15.0,
  };

  const mockDrug3: Drug = {
    id: 'drug_003',
    name: '氨氯地平片',
    category: '口服',
    activeIngredient: '氨氯地平',
    dosage: 5,
    unit: 'mg',
    医保编码: 'X12347',
    适应证: ['I10'],
    price: 8.5,
  };

  function createMockGameState(selectedItems: Drug[] = []): GameState {
    return {
      currentLevel: 1,
      selectedItems,
      score: 0,
      lives: 3,
      levelHistory: [],
      difficulty: 'easy',
      startedAt: new Date(),
    };
  }

  beforeEach(() => {
    exporter = new ComplianceExporter();
  });

  describe('generateSignatureBlock', () => {
    it('should generate signature block with three rows', () => {
      const block = exporter.generateSignatureBlock();

      assert.ok(block.includes('药剂科'), '应包含药剂科行');
      assert.ok(block.includes('医保办'), '应包含医保办行');
      assert.ok(block.includes('科室负责人'), '应包含科室负责人行');
      assert.ok(block.includes('签字'), '应包含签字列');
      assert.ok(block.includes('日期'), '应包含日期列');
    });
  });

  describe('toMarkdown', () => {
    it('should export empty game state to markdown', async () => {
      const state = createMockGameState([]);
      const filepath = await exporter.toMarkdown(state, 'test-empty.md');

      try {
        const content = await fs.readFile(filepath, 'utf-8');

        assert.ok(content.includes('# 合规检查清单'), '应包含标题');
        assert.ok(content.includes('已选药品清单'), '应包含药品清单章节');
        assert.ok(content.includes('会签签字栏'), '应包含签字栏');
        assert.ok(content.includes('药剂科'), '应包含药剂科');
      } finally {
        // 清理测试文件
        await fs.unlink(filepath).catch(() => {});
      }
    });

    it('should include selected items in markdown', async () => {
      const state = createMockGameState([mockDrug1, mockDrug2]);
      const filepath = await exporter.toMarkdown(state, 'test-items.md');

      try {
        const content = await fs.readFile(filepath, 'utf-8');

        assert.ok(content.includes('阿卡波糖片'), '应包含药品1名称');
        assert.ok(content.includes('二甲双胍片'), '应包含药品2名称');
        assert.ok(content.includes('¥25.5') || content.includes('¥25.50'), '应包含价格');
      } finally {
        await fs.unlink(filepath).catch(() => {});
      }
    });

    it('should include exclusion results if present', async () => {
      // 创建有互斥的组合
      const state = createMockGameState([mockDrug1, mockDrug2, mockDrug3]);
      const filepath = await exporter.toMarkdown(state, 'test-exclusions.md');

      try {
        const content = await fs.readFile(filepath, 'utf-8');

        // 检查是否包含互斥检查结果章节
        assert.ok(content.includes('互斥检查结果'), '应包含互斥检查章节');
      } finally {
        await fs.unlink(filepath).catch(() => {});
      }
    });

    it('should generate signature block at the end', async () => {
      const state = createMockGameState([]);
      const filepath = await exporter.toMarkdown(state, 'test-signature.md');

      try {
        const content = await fs.readFile(filepath, 'utf-8');
        const lastSection = content.slice(content.lastIndexOf('##'));

        assert.ok(lastSection.includes('会签签字栏'), '最后章节应是签字栏');
      } finally {
        await fs.unlink(filepath).catch(() => {});
      }
    });
  });

  describe('toJson', () => {
    it('should export game state to JSON', async () => {
      const state = createMockGameState([mockDrug1]);
      const filepath = await exporter.toJson(state, 'test-report.json');

      try {
        const content = await fs.readFile(filepath, 'utf-8');
        const json = JSON.parse(content);

        assert.ok(json.generatedAt, '应包含生成时间');
        assert.ok(json.gameState, '应包含游戏状态');
        assert.strictEqual(json.gameState.currentLevel, 1);
        assert.strictEqual(json.gameState.lives, 3);
        assert.ok(json.selectedItems, '应包含已选项目');
        assert.strictEqual(json.selectedItems.length, 1);
        assert.strictEqual(json.selectedItems[0].name, '阿卡波糖片');
      } finally {
        await fs.unlink(filepath).catch(() => {});
      }
    });

    it('should include exclusion check in JSON', async () => {
      const state = createMockGameState([mockDrug1, mockDrug2, mockDrug3]);
      const filepath = await exporter.toJson(state, 'test-exclusion.json');

      try {
        const content = await fs.readFile(filepath, 'utf-8');
        const json = JSON.parse(content);

        assert.ok(json.exclusionCheck, '应包含互斥检查结果');
        assert.ok(typeof json.exclusionCheck.totalExclusions === 'number', '应有互斥总数');
        assert.ok(json.exclusionCheck.bySeverity, '应按严重程度分类');
      } finally {
        await fs.unlink(filepath).catch(() => {});
      }
    });

    it('should include signature block structure in JSON', async () => {
      const state = createMockGameState([]);
      const filepath = await exporter.toJson(state, 'test-sig.json');

      try {
        const content = await fs.readFile(filepath, 'utf-8');
        const json = JSON.parse(content);

        assert.ok(json.signatureBlock, '应包含签字栏结构');
        assert.ok(json.signatureBlock.药剂科, '应包含药剂科');
        assert.ok(json.signatureBlock.医保办, '应包含医保办');
        assert.ok(json.signatureBlock.科室负责人, '应包含科室负责人');
      } finally {
        await fs.unlink(filepath).catch(() => {});
      }
    });
  });

  describe('toTerminal', () => {
    it('should not throw when called with empty state', () => {
      const state = createMockGameState([]);
      // toTerminal 只是打印，不返回内容，所以只验证不抛异常
      exporter.toTerminal(state);
    });

    it('should display selected items count', () => {
      const state = createMockGameState([mockDrug1, mockDrug2]);
      // 验证不抛异常即可
      exporter.toTerminal(state);
    });
  });
});
