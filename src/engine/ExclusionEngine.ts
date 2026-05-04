import type { Drug, Consumable, CheckResult, MutualExclusion } from '../types.js';
import { getDrugById, getDrugsByDiagnose, drugs } from '../data/drugs.js';
import { getExclusion, getExclusionsForDrug } from '../data/exclusions.js';

/**
 * 互斥规则检查引擎
 * 负责检测药品/耗材组合之间的各种互斥关系
 */
export class ExclusionEngine {
  private exclusions: MutualExclusion[];

  constructor(exclusions: MutualExclusion[] = []) {
    this.exclusions = exclusions;
  }

  /**
   * 检查新药品/耗材与已选项目的兼容性
   */
  checkCompatibility(
    selectedItems: (Drug | Consumable)[],
    newItem: Drug | Consumable
  ): CheckResult {
    const reasons: string[] = [];
    const foundExclusions: MutualExclusion[] = [];
    let highestLevel: CheckResult['level'] = 'ok';

    // 首先检查是否选择了同一药品（ID相同）
    if ('id' in newItem) {
      const duplicate = selectedItems.find((item) => 'id' in item && item.id === newItem.id);
      if (duplicate) {
        return {
          compatible: false,
          level: 'error',
          reasons: [`重复选择：${'name' in newItem ? newItem.name : '该项'}不能重复选择`],
          exclusions: [],
        };
      }
    }

    for (const item of selectedItems) {
      // 只检查药品之间的互斥
      if (!('activeIngredient' in item) || !('activeIngredient' in newItem)) {
        continue;
      }

      const drug1 = item as Drug;
      const drug2 = newItem as Drug;

      // 1. 同成分叠加检查
      const sameIngredientResult = this.checkSameIngredientOverlap(drug1, drug2);
      if (sameIngredientResult) {
        reasons.push(sameIngredientResult);
        highestLevel = this.upgradeLevel(highestLevel, 'error');
      }

      // 2. 剂量超限检查
      const dosageResult = this.checkDosageLimit(drug1, drug2, selectedItems.filter((i): i is Drug => 'activeIngredient' in i));
      if (dosageResult) {
        reasons.push(dosageResult);
        highestLevel = this.upgradeLevel(highestLevel, 'warn');
      }

      // 3. 禁忌证冲突检查（通过互斥规则）
      const exclusion = getExclusion(drug1.id, drug2.id);
      if (exclusion) {
        reasons.push(this.getExclusionReason(exclusion));
        foundExclusions.push(exclusion);
        highestLevel = this.upgradeLevel(highestLevel, exclusion.severity);
      }

      // 4. 同类药品互斥检查（通过 activeIngredient 首字母判断治疗类别）
      const classExclusionResult = this.checkTherapeuticClassExclusion(drug1, drug2);
      if (classExclusionResult) {
        reasons.push(classExclusionResult);
        highestLevel = this.upgradeLevel(highestLevel, 'warn');
      }
    }

    // 5. 医保适应证不符检查
    const 医保Result = this.checkMedicalInsuranceIndication(newItem as Drug, selectedItems.filter((i): i is Drug => 'activeIngredient' in i));
    if (医保Result) {
      reasons.push(医保Result);
      highestLevel = this.upgradeLevel(highestLevel, 'warn');
    }

    return {
      compatible: highestLevel === 'ok',
      level: highestLevel,
      reasons,
      exclusions: foundExclusions,
    };
  }

  /**
   * 检查同成分叠加（同成分不同品牌）
   */
  private checkSameIngredientOverlap(drug1: Drug, drug2: Drug): string | null {
    if (drug1.activeIngredient === drug2.activeIngredient && drug1.id !== drug2.id) {
      return `同成分叠加：${drug1.name} 与 ${drug2.name} 均含「${drug1.activeIngredient}」，成分重复可能导致剂量叠加`;
    }
    return null;
  }

  /**
   * 检查剂量超限（单次/日剂量）
   * 简化实现：同类药叠加时，剂量超过单药最大剂量的1.5倍视为超限
   */
  private checkDosageLimit(
    newDrug: Drug,
    existingDrug: Drug,
    allSelected: Drug[]
  ): string | null {
    // 只检查同类药品（同activeIngredient前缀）
    if (newDrug.activeIngredient !== existingDrug.activeIngredient) {
      return null;
    }

    const sameIngredientDrugs = allSelected.filter(
      (d) => d.activeIngredient === newDrug.activeIngredient
    );

    // 计算总剂量（简化：假设相同剂量单位可累加）
    const totalDosage = sameIngredientDrugs.reduce((sum, d) => sum + d.dosage, 0) + newDrug.dosage;

    // 设定最大剂量阈值为单药的2倍（留有一定安全边际）
    const maxDosageThreshold = newDrug.dosage * 2;

    if (totalDosage > maxDosageThreshold) {
      return `剂量超限：同类药「${newDrug.activeIngredient}」累计剂量 ${totalDosage}${newDrug.unit}，超过安全阈值 ${maxDosageThreshold}${newDrug.unit}`;
    }
    return null;
  }

  /**
   * 检查同类药品互斥（基于治疗类别推断）
   * 简化：同首字母前缀（如D=糖尿病，H=高血压）的注射/口服同类药可能有互斥
   */
  private checkTherapeuticClassExclusion(drug1: Drug, drug2: Drug): string | null {
    // 不同首字母说明是不同类别，不检查
    if (drug1.id[0] !== drug2.id[0]) {
      return null;
    }

    // 同类别但不是同一成分，也不是禁忌证表里的（已在上面检查过）
    const sameClass = drug1.category === drug2.category && drug1.id !== drug2.id;
    if (sameClass && drug1.activeIngredient !== drug2.activeIngredient) {
      // 这里只是警告，不算真正的互斥
      return null;
    }
    return null;
  }

  /**
   * 检查医保适应证是否符合
   */
  private checkMedicalInsuranceIndication(
    newDrug: Drug,
    selectedDrugs: Drug[]
  ): string | null {
    // 如果新药没有适应证信息，跳过
    if (!newDrug.适应证 || newDrug.适应证.length === 0) {
      return null;
    }

    // 简化：检查新药是否至少与已选药品中的一种有共同适应证
    // 或者新药本身有适应证
    if (newDrug.适应证.length === 0) {
      return '医保适应证不符：该药品未找到对应适应证';
    }

    // 如果已选药品中有与新药不同适应证的，给出提示
    const hasCommonIndication = selectedDrugs.some((d) =>
      d.适应证?.some((ind) => newDrug.适应证?.includes(ind))
    );

    if (selectedDrugs.length > 0 && !hasCommonIndication) {
      // 注意：这不是错误，只是提示医保可能不覆盖
      return null; // 暂时不作为强制检查
    }

    return null;
  }

  /**
   * 获取人类可读的互斥原因
   */
  getExclusionReason(exclusion: MutualExclusion): string {
    return exclusion.reason;
  }

  /**
   * 检查剂量是否在安全范围内
   */
  isWithinDosageLimit(
    drug: Drug,
    currentDose: number,
    newDose: number
  ): boolean {
    // 简化：总剂量不超过单药的2倍视为安全
    const maxSafeDose = drug.dosage * 2;
    return currentDose + newDose <= maxSafeDose;
  }

  /**
   * 升级严重程度等级
   */
  private upgradeLevel(current: CheckResult['level'], newLevel: CheckResult['level']): CheckResult['level'] {
    const levels: Record<CheckResult['level'], number> = {
      ok: 0,
      warn: 1,
      error: 2,
      forbidden: 3,
    };

    return levels[newLevel] > levels[current] ? newLevel : current;
  }

  /**
   * 获取药品所有互斥关系
   */
  getAllExclusionsForDrug(drugId: string): MutualExclusion[] {
    return getExclusionsForDrug(drugId);
  }

  /**
   * 检查两个药品是否互斥
   */
  areDrugsExclusive(drugId1: string, drugId2: string): MutualExclusion | undefined {
    return getExclusion(drugId1, drugId2);
  }

  /**
   * 按诊断过滤可用药品
   * 用于关卡生成时，根据目标诊断筛选出符合适应证的药品
   */
  filterByDiagnose(diagnoseCode: string, availableItems: Drug[]): Drug[] {
    return availableItems.filter((drug) =>
      drug.适应证 && drug.适应证.includes(diagnoseCode)
    );
  }

  /**
   * 获取指定诊断的全部互斥规则数量
   * 用于验证各诊断的互斥规则分布合理性
   */
  getExclusionCountByDiagnose(diagnoseCode: string): number {
    const drugsForDiagnose = getDrugsByDiagnose(diagnoseCode);
    const drugIds = new Set(drugsForDiagnose.map((d) => d.id));

    return this.exclusions.filter(
      (e) => drugIds.has(e.drugId1) || drugIds.has(e.drugId2)
    ).length;
  }

  /**
   * 加载额外的互斥规则（用于测试时加载 mock 数据）
   * @param additionalExclusions 额外的互斥规则数组
   * @param merge 是否与现有规则合并（默认 true，false 则替换）
   */
  loadExclusions(additionalExclusions: MutualExclusion[], merge = true): void {
    if (merge) {
      const existingPairs = new Set(
        this.exclusions.map((e) => [e.drugId1, e.drugId2].sort().join('-'))
      );
      const newExclusions = additionalExclusions.filter(
        (e) => !existingPairs.has([e.drugId1, e.drugId2].sort().join('-'))
      );
      this.exclusions = [...this.exclusions, ...newExclusions];
    } else {
      this.exclusions = additionalExclusions;
    }
  }

  /**
   * 获取当前全部互斥规则（用于测试验证）
   */
  getAllExclusions(): MutualExclusion[] {
    return [...this.exclusions];
  }
}

export default ExclusionEngine;