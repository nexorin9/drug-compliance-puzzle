import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { PackageEngine } from './PackageEngine.js';
import type { ConsumableSet, Drug, Consumable } from '../types.js';

// 测试数据：使用 drugs.ts 中实际存在且有已知互斥关系的药品
// D001 + D002 = warn (exclusions.ts)
// D001 + D003 = error (exclusions.ts)
// D002 + D004 = error (exclusions.ts)
// D004 + D005 = forbidden (exclusions.ts)
// D001 和 D004 无直接互斥

const mockDrug1: Drug = {
  id: 'D001',
  name: '二甲双胍片',
  category: '口服',
  activeIngredient: '二甲双胍',
  dosage: 500,
  unit: 'mg',
  医保编码: 'XY001',
  适应证: ['E11'],
  price: 25.5,
};

const mockDrug2: Drug = {
  id: 'D002',
  name: '阿卡波糖片',
  category: '口服',
  activeIngredient: '阿卡波糖',
  dosage: 50,
  unit: 'mg',
  医保编码: 'XY002',
  适应证: ['E11'],
  price: 45.0,
};

const mockDrug3: Drug = {
  id: 'D003',
  name: '格列齐特片',
  category: '口服',
  activeIngredient: '格列齐特',
  dosage: 30,
  unit: 'mg',
  医保编码: 'XY003',
  适应证: ['E11'],
  price: 38.0,
};

// D004: 甘精胰岛素注射液 - 与 D001 无直接互斥
const mockDrug4: Drug = {
  id: 'D004',
  name: '甘精胰岛素注射液',
  category: '注射',
  activeIngredient: '甘精胰岛素',
  dosage: 300,
  unit: 'IU',
  医保编码: 'XY004',
  适应证: ['E11'],
  price: 145.5,
};

const mockConsumable1: Consumable = {
  id: 'C001',
  name: '胰岛素注射针头',
  category: '注射耗材',
  unit: '支',
  医保编码: 'CX001',
  price: 8.0,
};

describe('PackageEngine', () => {
  let engine: PackageEngine;

  beforeEach(() => {
    engine = new PackageEngine();
  });

  describe('isPackageValid', () => {
    it('应返回 false 当套餐内药品存在互斥（D001+D002有warn互斥）', () => {
      const pkg: ConsumableSet = {
        id: 'PKG001',
        name: '糖尿病冲突包',
        items: [mockDrug1, mockDrug2], // D001+D002 = warn 级别互斥
        consumables: [],
        totalPrice: 70.5,
        医保分类: '口服降糖药',
      };

      // D001 和 D002 有 warn 级别互斥，所以 isPackageValid 应返回 false
      assert.strictEqual(engine.isPackageValid(pkg), false);
    });

    it('应返回 true 当套餐内药品无互斥（D001+D004无直接互斥）', () => {
      const pkg: ConsumableSet = {
        id: 'PKG002',
        name: '糖尿病无冲突包',
        items: [mockDrug1, mockDrug4], // D001+D004 无直接互斥
        consumables: [],
        totalPrice: 170.5,
        医保分类: '降糖药组合',
      };

      assert.strictEqual(engine.isPackageValid(pkg), true);
    });

    it('应返回 false 当套餐内药品有 error 级别互斥（D001+D003）', () => {
      const pkg: ConsumableSet = {
        id: 'PKG003',
        name: '糖尿病错误包',
        items: [mockDrug1, mockDrug3], // D001+D003 = error 级别互斥
        consumables: [],
        totalPrice: 63.5,
        医保分类: '口服降糖药',
      };

      assert.strictEqual(engine.isPackageValid(pkg), false);
    });
  });

  describe('getPackageExclusions', () => {
    it('应返回空数组当套餐内无互斥（D001+D004）', () => {
      const pkg: ConsumableSet = {
        id: 'PKG004',
        name: '无冲突套餐',
        items: [mockDrug1, mockDrug4],
        consumables: [],
        totalPrice: 170.5,
        医保分类: '降糖药组合',
      };

      const exclusions = engine.getPackageExclusions(pkg);
      assert.strictEqual(exclusions.length, 0);
    });

    it('应检测到 warn 级别互斥（D001+D002）', () => {
      const pkg: ConsumableSet = {
        id: 'PKG005',
        name: '警告级别测试包',
        items: [mockDrug1, mockDrug2],
        consumables: [],
        totalPrice: 70.5,
        医保分类: '口服降糖药',
      };

      const exclusions = engine.getPackageExclusions(pkg);
      assert.ok(exclusions.length > 0, '应检测到互斥');
      assert.strictEqual(exclusions[0].severity, 'warn');
    });

    it('应检测到 error 级别互斥（D001+D003）', () => {
      const pkg: ConsumableSet = {
        id: 'PKG006',
        name: '错误级别测试包',
        items: [mockDrug1, mockDrug3],
        consumables: [],
        totalPrice: 63.5,
        医保分类: '口服降糖药',
      };

      const exclusions = engine.getPackageExclusions(pkg);
      assert.ok(exclusions.length > 0, '应检测到互斥');
      assert.strictEqual(exclusions[0].severity, 'error');
    });

    it('应检测同成分叠加（D001 + 同成分不同品牌）', () => {
      // 使用同一成分（都是二甲双胍）但不同品牌
      const sameIngredientDrug: Drug = {
        id: 'D999',
        name: '二甲双胍肠溶片',
        category: '口服',
        activeIngredient: '二甲双胍', // 同成分
        dosage: 500,
        unit: 'mg',
        医保编码: 'XY999',
        适应证: ['E11'],
        price: 28.0,
      };

      const pkg: ConsumableSet = {
        id: 'PKG007',
        name: '同成分测试包',
        items: [mockDrug1, sameIngredientDrug],
        consumables: [],
        totalPrice: 53.5,
        医保分类: '口服降糖药',
      };

      const exclusions = engine.getPackageExclusions(pkg);
      assert.ok(exclusions.some(e => e.reason.includes('同成分叠加')), '应标记为同成分叠加');
    });
  });

  describe('calculatePackagePrice', () => {
    it('应正确计算药品总价', () => {
      const pkg: ConsumableSet = {
        id: 'PKG005',
        name: '价格测试包',
        items: [mockDrug1, mockDrug2],
        consumables: [mockConsumable1],
        totalPrice: 0,
        医保分类: '口服降糖药',
      };

      const price = engine.calculatePackagePrice(pkg);
      assert.strictEqual(price, 25.5 + 45.0 + 8.0);
    });

    it('应正确计算空套餐价格', () => {
      const pkg: ConsumableSet = {
        id: 'PKG006',
        name: '空套餐',
        items: [],
        consumables: [],
        totalPrice: 0,
        医保分类: '口服降糖药',
      };

      const price = engine.calculatePackagePrice(pkg);
      assert.strictEqual(price, 0);
    });
  });

  describe('canAddToPackage', () => {
    it('应允许耗材直接加入套餐', () => {
      const pkg: ConsumableSet = {
        id: 'PKG007',
        name: '耗材测试包',
        items: [mockDrug1],
        consumables: [],
        totalPrice: 25.5,
        医保分类: '口服降糖药',
      };

      const result = engine.canAddToPackage(pkg, mockConsumable1);
      assert.strictEqual(result.compatible, true);
      assert.strictEqual(result.level, 'ok');
    });

    it('应正确检测药品与套餐的兼容性', () => {
      const pkg: ConsumableSet = {
        id: 'PKG008',
        name: '兼容性测试包',
        items: [mockDrug1],
        consumables: [],
        totalPrice: 25.5,
        医保分类: '口服降糖药',
      };

      // 尝试添加同类药（应给出警告）
      const result = engine.canAddToPackage(pkg, mockDrug2);
      // 不冲突但可能有同类检查
      assert.ok(result.level === 'ok' || result.level === 'warn');
    });
  });

  describe('getPackageItemSummary', () => {
    it('应正确统计套餐内各类型数量', () => {
      const pkg: ConsumableSet = {
        id: 'PKG009',
        name: '统计测试包',
        items: [mockDrug1, mockDrug2, mockDrug3],
        consumables: [mockConsumable1],
        totalPrice: 116.5,
        医保分类: '口服降糖药',
      };

      const summary = engine.getPackageItemSummary(pkg);
      assert.strictEqual(summary.oralCount, 3);
      assert.strictEqual(summary.consumableCount, 1);
    });
  });

  describe('tryAddToPackage', () => {
    it('成功时应返回新套餐且不修改原套餐（D001+D004无互斥）', () => {
      // 使用 D001+D004 组合，它们之间无直接互斥
      const pkg: ConsumableSet = {
        id: 'PKG010',
        name: '添加测试包',
        items: [mockDrug1],
        consumables: [],
        totalPrice: 25.5,
        医保分类: '降糖药组合',
      };

      const originalItemCount = pkg.items.length;
      const { success, package: newPkg, result } = engine.tryAddToPackage(pkg, mockDrug4); // D004 与 D001 无互斥

      assert.strictEqual(success, true, 'D001+D004 应可成功添加');
      assert.strictEqual(newPkg.items.length, originalItemCount + 1);
      assert.strictEqual(pkg.items.length, originalItemCount); // 原套餐不变
    });

    it('不兼容时应返回原套餐（D001+D002有warn互斥）', () => {
      const pkg: ConsumableSet = {
        id: 'PKG011',
        name: '互斥测试包',
        items: [mockDrug1],
        consumables: [],
        totalPrice: 25.5,
        医保分类: '口服降糖药',
      };

      // D001+D002 有 warn 级别互斥，所以不能添加成功
      const { success, package: newPkg } = engine.tryAddToPackage(pkg, mockDrug2);
      assert.strictEqual(success, false);
      assert.strictEqual(pkg.items.length, newPkg.items.length); // 原套餐不变
    });
  });
});