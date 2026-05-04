import type { ConsumableSet, Drug, Consumable, CheckResult, MutualExclusion } from '../types.js';
import { ExclusionEngine } from './ExclusionEngine.js';
import { getExclusion } from '../data/exclusions.js';

/**
 * 套餐/临床包引擎
 * 负责检测套餐内各组件之间的互斥关系，以及套餐整体的合法性验证
 */
export class PackageEngine {
  private exclusionEngine: ExclusionEngine;

  constructor(exclusionEngine?: ExclusionEngine) {
    this.exclusionEngine = exclusionEngine || new ExclusionEngine();
  }

  /**
   * 检查套餐是否有效（包内是否有互斥）
   */
  isPackageValid(pkg: ConsumableSet): boolean {
    const exclusions = this.getPackageExclusions(pkg);
    return exclusions.length === 0;
  }

  /**
   * 获取套餐内所有的互斥对
   */
  getPackageExclusions(pkg: ConsumableSet): MutualExclusion[] {
    const exclusions: MutualExclusion[] = [];
    const drugs = pkg.items;

    // 检查所有药品对之间的互斥关系
    for (let i = 0; i < drugs.length; i++) {
      for (let j = i + 1; j < drugs.length; j++) {
        const exclusion = getExclusion(drugs[i].id, drugs[j].id);
        if (exclusion) {
          exclusions.push(exclusion);
        }

        // 也检查同类成分叠加（同成分不同品牌）
        if (drugs[i].activeIngredient === drugs[j].activeIngredient && drugs[i].id !== drugs[j].id) {
          exclusions.push({
            drugId1: drugs[i].id,
            drugId2: drugs[j].id,
            reason: `同成分叠加：${drugs[i].name} 与 ${drugs[j].name} 均含「${drugs[i].activeIngredient}」`,
            severity: 'error',
          });
        }
      }
    }

    return exclusions;
  }

  /**
   * 计算套餐总价（药品 + 耗材）
   */
  calculatePackagePrice(pkg: ConsumableSet): number {
    const drugTotal = pkg.items.reduce((sum, drug) => sum + drug.price, 0);
    const consumableTotal = pkg.consumables.reduce((sum, c) => sum + c.price, 0);
    return drugTotal + consumableTotal;
  }

  /**
   * 检查某个药品/耗材能否加入当前套餐
   */
  canAddToPackage(pkg: ConsumableSet, item: Drug | Consumable): CheckResult {
    // 如果是耗材，直接放行（耗材之间暂不检查互斥）
    if (!('activeIngredient' in item)) {
      return {
        compatible: true,
        level: 'ok',
        reasons: [],
        exclusions: [],
      };
    }

    // 使用 ExclusionEngine 检查与包内已有药品的兼容性
    return this.exclusionEngine.checkCompatibility(pkg.items, item as Drug);
  }

  /**
   * 获取套餐的互斥报告（人类可读）
   */
  getPackageExclusionReport(pkg: ConsumableSet): string {
    const exclusions = this.getPackageExclusions(pkg);
    if (exclusions.length === 0) {
      return '✅ 套餐内无互斥冲突';
    }

    const lines = [`⚠️ 发现 ${exclusions.length} 个互斥关系：`];
    exclusions.forEach((ex, idx) => {
      const severityIcon = ex.severity === 'forbidden' ? '🚫' : ex.severity === 'error' ? '❌' : '⚠️';
      lines.push(`  ${idx + 1}. ${severityIcon} ${ex.reason}`);
    });

    return lines.join('\n');
  }

  /**
   * 尝试将药品加入套餐，返回处理后的套餐（不修改原套餐）
   */
  tryAddToPackage(pkg: ConsumableSet, item: Drug): { success: boolean; package: ConsumableSet; result: CheckResult } {
    const result = this.canAddToPackage(pkg, item);

    if (result.compatible) {
      const newPackage: ConsumableSet = {
        ...pkg,
        items: [...pkg.items, item],
        totalPrice: this.calculatePackagePrice({ ...pkg, items: [...pkg.items, item] }),
      };
      return { success: true, package: newPackage, result };
    }

    return { success: false, package: pkg, result };
  }

  /**
   * 计算套餐内各分类药品的数量
   */
  getPackageItemSummary(pkg: ConsumableSet): { oralCount: number; injectionCount: number;输液Count: number; consumableCount: number } {
    return {
      oralCount: pkg.items.filter((d) => d.category === '口服').length,
      injectionCount: pkg.items.filter((d) => d.category === '注射').length,
     输液Count: pkg.items.filter((d) => d.category === '输液').length,
      consumableCount: pkg.consumables.length,
    };
  }
}

export default PackageEngine;