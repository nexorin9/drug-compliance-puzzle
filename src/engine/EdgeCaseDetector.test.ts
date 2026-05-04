import { describe, it } from 'node:test';
import assert from 'node:assert';
import { EdgeCaseDetector } from './EdgeCaseDetector.js';
import type { ConsumableSet, Drug, Consumable } from '../types.js';

describe('EdgeCaseDetector', () => {
  const detector = new EdgeCaseDetector();

  // 创建测试用药品
  const createDrug = (id: string, name: string, activeIngredient: string): Drug => ({
    id,
    name,
    category: '口服',
    activeIngredient,
    dosage: 10,
    unit: 'mg',
    医保编码: 'YC' + id,
    适应证: ['D001'],
    price: 100,
  });

  // 创建测试用耗材
  const createConsumable = (id: string, name: string): Consumable => ({
    id,
    name,
    category: '敷料',
    unit: '片',
    医保编码: 'YC' + id,
    price: 50,
  });

  // 创建测试用套餐
  const createPackage = (drugs: Drug[], consumables: Consumable[]): ConsumableSet => ({
    id: 'PKG001',
    name: '测试套餐',
    items: drugs,
    consumables,
    totalPrice: drugs.reduce((sum, d) => sum + d.price, 0) + consumables.reduce((sum, c) => sum + c.price, 0),
    医保分类: '甲类',
  });

  it('应返回空数组当套餐无边缘案例', () => {
    const pkg = createPackage(
      [createDrug('D001', '二甲双胍', '二甲双胍')],
      [createConsumable('C001', '纱布')]
    );
    const cases = detector.detectEdgeCases(pkg);
    assert.strictEqual(cases.length, 0);
  });

  it('应检测到缺货药品', () => {
    const pkg = createPackage(
      [createDrug('D004', '阿卡波糖', '阿卡波糖')],
      []
    );
    const cases = detector.detectEdgeCases(pkg);
    assert.strictEqual(cases.length, 1);
    assert.strictEqual(cases[0].blockingType, 'stock');
    assert.ok(cases[0].reason.includes('缺货'));
  });

  it('应检测到未维护医保编码的耗材', () => {
    const pkg = createPackage(
      [],
      [createConsumable('C002', '弹性绷带')]
    );
    const cases = detector.detectEdgeCases(pkg);
    assert.strictEqual(cases.length, 1);
    assert.strictEqual(cases[0].blockingType, 'code');
    assert.ok(cases[0].reason.includes('医保编码'));
  });

  it('应检测到需要冷链但无冰箱的药品', () => {
    const pkg = createPackage(
      [createDrug('D003', '胰岛素', '胰岛素')],
      []
    );
    const cases = detector.detectEdgeCases(pkg);
    assert.strictEqual(cases.length, 1);
    assert.strictEqual(cases[0].blockingType, 'coldchain');
    assert.ok(cases[0].reason.includes('冷链'));
  });

  it('应同时检测到多种类型的边缘案例', () => {
    const pkg = createPackage(
      [createDrug('D004', '阿卡波糖', '阿卡波糖'), createDrug('D003', '胰岛素', '胰岛素')],
      [createConsumable('C002', '弹性绷带')]
    );
    const cases = detector.detectEdgeCases(pkg);
    assert.strictEqual(cases.length, 3);

    const summary = detector.getEdgeCaseSummary(cases);
    assert.strictEqual(summary.stock, 1);
    assert.strictEqual(summary.code, 1);
    assert.strictEqual(summary.coldchain, 1);
  });

  it('应正确生成边缘案例报告', () => {
    const pkg = createPackage(
      [createDrug('D004', '阿卡波糖', '阿卡波糖')],
      []
    );
    const cases = detector.detectEdgeCases(pkg);
    const report = detector.getEdgeCaseReport(cases);

    assert.ok(report.includes('边缘阻塞案例'));
    assert.ok(report.includes('缺货'));
    assert.ok(report.includes('药剂科主任'));
  });

  it('无边缘案例时应返回正向报告', () => {
    const pkg = createPackage(
      [createDrug('D001', '二甲双胍', '二甲双胍')],
      []
    );
    const cases = detector.detectEdgeCases(pkg);
    const report = detector.getEdgeCaseReport(cases);

    assert.ok(report.includes('✅'));
    assert.ok(report.includes('未发现'));
  });

  it('hasBlockingIssues 应正确判断', () => {
    const pkgWithIssue = createPackage(
      [createDrug('D004', '阿卡波糖', '阿卡波糖')],
      []
    );
    const pkgWithoutIssue = createPackage(
      [createDrug('D001', '二甲双胍', '二甲双胍')],
      []
    );

    assert.strictEqual(detector.hasBlockingIssues(pkgWithIssue), true);
    assert.strictEqual(detector.hasBlockingIssues(pkgWithoutIssue), false);
  });

  it('应能更新缺货药品列表', () => {
    // 先检测一个原本不缺货的药
    const drug = createDrug('D001', '二甲双胍', '二甲双胍');
    const pkg1 = createPackage([drug], []);

    let cases = detector.detectEdgeCases(pkg1);
    assert.strictEqual(cases.filter(c => c.blockingType === 'stock').length, 0);

    // 添加 D001 到缺货列表
    detector.updateStockOutDrugs(['D001'], true);

    cases = detector.detectEdgeCases(pkg1);
    assert.strictEqual(cases.filter(c => c.blockingType === 'stock').length, 1);

    // 移除 D001 从缺货列表
    detector.updateStockOutDrugs(['D001'], false);

    cases = detector.detectEdgeCases(pkg1);
    assert.strictEqual(cases.filter(c => c.blockingType === 'stock').length, 0);
  });
});