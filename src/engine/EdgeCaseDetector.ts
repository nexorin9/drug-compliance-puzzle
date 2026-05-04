import type { Drug, Consumable, ConsumableSet, EdgeCase } from '../types.js';
import { drugs } from '../data/drugs.js';
import { consumables } from '../data/consumables.js';

/**
 * 边缘案例检测器
 * 检测套餐所有项均「合规」但组合后「无法发药」的场景：
 * - 某药缺货
 * - 某耗材未维护医保编码
 * - 某药需冷链但无冰箱
 */
export class EdgeCaseDetector {
  private stockOutDrugs: Set<string>;
  private codeMissingItems: Set<string>;
  private coldChainRequiredDrugs: Set<string>;

  constructor() {
    // 模拟数据：缺货药品 ID（实际应用中应从库存系统获取）
    this.stockOutDrugs = new Set(['D004', 'D009', 'D015']);
    // 模拟数据：未维护医保编码的耗材 ID
    this.codeMissingItems = new Set(['C002', 'C005']);
    // 模拟数据：需要冷链的药品 ID
    this.coldChainRequiredDrugs = new Set(['D003', 'D007', 'D012']);
  }

  /**
   * 检测套餐中的所有边缘案例
   */
  detectEdgeCases(pkg: ConsumableSet): EdgeCase[] {
    const cases: EdgeCase[] = [];

    // 检测缺货药品
    const stockOutCases = this.detectStockOutCases(pkg);
    cases.push(...stockOutCases);

    // 检测未维护医保编码的耗材
    const codeMissingCases = this.detectCodeMissingCases(pkg);
    cases.push(...codeMissingCases);

    // 检测需要冷链但无冰箱的情况
    const coldChainCases = this.detectColdChainCases(pkg);
    cases.push(...coldChainCases);

    return cases;
  }

  /**
   * 检测缺货药品
   */
  private detectStockOutCases(pkg: ConsumableSet): EdgeCase[] {
    const cases: EdgeCase[] = [];

    for (const drug of pkg.items) {
      if (this.stockOutDrugs.has(drug.id)) {
        cases.push({
          items: [drug],
          reason: `药品「${drug.name}」（${drug.activeIngredient}）当前缺货，无法调剂`,
          blockingType: 'stock',
        });
      }
    }

    return cases;
  }

  /**
   * 检测未维护医保编码的耗材
   */
  private detectCodeMissingCases(pkg: ConsumableSet): EdgeCase[] {
    const cases: EdgeCase[] = [];

    for (const consumable of pkg.consumables) {
      if (this.codeMissingItems.has(consumable.id)) {
        cases.push({
          items: [consumable],
          reason: `耗材「${consumable.name}」未维护医保编码，无法医保结算`,
          blockingType: 'code',
        });
      }
    }

    return cases;
  }

  /**
   * 检测需要冷链但无冰箱的情况
   */
  private detectColdChainCases(pkg: ConsumableSet): EdgeCase[] {
    const cases: EdgeCase[] = [];

    for (const drug of pkg.items) {
      if (this.coldChainRequiredDrugs.has(drug.id)) {
        // 假设当前场景无冰箱设备（实际应用中应检查冰箱设备状态）
        cases.push({
          items: [drug],
          reason: `药品「${drug.name}」需要冷链保存（2-8°C），但当前没有可用冰箱设备`,
          blockingType: 'coldchain',
        });
      }
    }

    return cases;
  }

  /**
   * 生成边缘案例报告（人类可读）
   */
  getEdgeCaseReport(cases: EdgeCase[]): string {
    if (cases.length === 0) {
      return '✅ 未发现边缘阻塞案例';
    }

    const lines: string[] = [`⚠️ 发现 ${cases.length} 个边缘阻塞案例：`];

    const stockCases = cases.filter(c => c.blockingType === 'stock');
    const codeCases = cases.filter(c => c.blockingType === 'code');
    const coldChainCases = cases.filter(c => c.blockingType === 'coldchain');

    if (stockCases.length > 0) {
      lines.push('\n  【缺货】');
      stockCases.forEach((c, idx) => {
        lines.push(`    ${idx + 1}. ${c.reason}`);
      });
    }

    if (codeCases.length > 0) {
      lines.push('\n  【医保编码缺失】');
      codeCases.forEach((c, idx) => {
        lines.push(`    ${idx + 1}. ${c.reason}`);
      });
    }

    if (coldChainCases.length > 0) {
      lines.push('\n  【冷链设备缺失】');
      coldChainCases.forEach((c, idx) => {
        lines.push(`    ${idx + 1}. ${c.reason}`);
      });
    }

    lines.push('\n  提示：请药剂科主任协调解决后再进行调配');

    return lines.join('\n');
  }

  /**
   * 检查套餐是否有任何阻塞性问题
   */
  hasBlockingIssues(pkg: ConsumableSet): boolean {
    return this.detectEdgeCases(pkg).length > 0;
  }

  /**
   * 按阻塞类型统计边缘案例
   */
  getEdgeCaseSummary(cases: EdgeCase[]): Record<EdgeCase['blockingType'], number> {
    return {
      stock: cases.filter(c => c.blockingType === 'stock').length,
      code: cases.filter(c => c.blockingType === 'code').length,
      coldchain: cases.filter(c => c.blockingType === 'coldchain').length,
    };
  }

  /**
   * 更新缺货药品列表（用于模拟库存变化）
   */
  updateStockOutDrugs(drugIds: string[], add: boolean = true): void {
    if (add) {
      drugIds.forEach(id => this.stockOutDrugs.add(id));
    } else {
      drugIds.forEach(id => this.stockOutDrugs.delete(id));
    }
  }

  /**
   * 更新未维护医保编码的耗材列表
   */
  updateCodeMissingItems(itemIds: string[], add: boolean = true): void {
    if (add) {
      itemIds.forEach(id => this.codeMissingItems.add(id));
    } else {
      itemIds.forEach(id => this.codeMissingItems.delete(id));
    }
  }

  /**
   * 更新需要冷链的药品列表
   */
  updateColdChainRequiredDrugs(drugIds: string[], add: boolean = true): void {
    if (add) {
      drugIds.forEach(id => this.coldChainRequiredDrugs.add(id));
    } else {
      drugIds.forEach(id => this.coldChainRequiredDrugs.delete(id));
    }
  }
}

export default EdgeCaseDetector;
