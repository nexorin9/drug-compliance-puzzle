import type { MutualExclusion } from '../types.js';

export const exclusions: MutualExclusion[] = [
  // 糖尿病互斥规则
  {
    drugId1: 'D001',
    drugId2: 'D002',
    reason: '同为降糖药，成分叠加可能导致低血糖风险',
    severity: 'warn',
  },
  {
    drugId1: 'D001',
    drugId2: 'D003',
    reason: '二甲双胍与磺酰脲类联用低血糖风险增加',
    severity: 'error',
  },
  {
    drugId1: 'D004',
    drugId2: 'D005',
    reason: '两种注射降糖药联用，低血糖风险叠加',
    severity: 'forbidden',
  },
  // 高血压互斥规则
  {
    drugId1: 'H002',
    drugId2: 'H001',
    reason: '同类钙通道阻滞剂联合，可能导致血压过度下降',
    severity: 'error',
  },
  {
    drugId1: 'H003',
    drugId2: 'H004',
    reason: '同为ARB类降压药，联用效果不叠加且增加肾负担',
    severity: 'warn',
  },
  // 手术预防用药互斥
  {
    drugId1: 'S001',
    drugId2: 'S003',
    reason: '头孢类与青霉素类同为β-内酰胺类，有交叉过敏风险',
    severity: 'forbidden',
  },
  {
    drugId1: 'S001',
    drugId2: 'S002',
    reason: '同类抗菌药联合，增加耐药风险',
    severity: 'warn',
  },
  // 肿瘤辅助用药互斥
  {
    drugId1: 'O001',
    drugId2: 'O002',
    reason: '免疫检查点抑制剂与激素联用会降低疗效',
    severity: 'forbidden',
  },
  {
    drugId1: 'O001',
    drugId2: 'O003',
    reason: '免疫治疗期间慎用激素，可能影响疗效',
    severity: 'error',
  },
  // 剂量超限相关
  {
    drugId1: 'P001',
    drugId2: 'P002',
    reason: '同为儿童退热药，叠加可能过量',
    severity: 'warn',
  },
  // 成分叠加（不同品牌相同成分）
  {
    drugId1: 'D003',
    drugId2: 'H004',
    reason: '格列齐特与坎地沙坦联合时需监测肾功',
    severity: 'warn',
  },
  // 糖尿病+高血压重叠
  {
    drugId1: 'D001',
    drugId2: 'H003',
    reason: '二甲双胍与ARB联用需定期监测肾功',
    severity: 'warn',
  },
  // 更多互斥规则用于批量生成
  {
    drugId1: 'D002',
    drugId2: 'D004',
    reason: '阿卡波糖与胰岛素联用需调整剂量',
    severity: 'error',
  },
  {
    drugId1: 'H001',
    drugId2: 'H003',
    reason: '氨氯地平与厄贝沙坦联用需监测血压',
    severity: 'warn',
  },
  {
    drugId1: 'S002',
    drugId2: 'S003',
    reason: '头孢曲松与青霉素联用有交叉过敏风险',
    severity: 'forbidden',
  },
  // 国谈药/双通道刁钻场景互斥规则
  {
    drugId1: 'D001',
    drugId2: 'D006',
    reason: '二甲双胍与SGLT-2抑制剂联用需监测肾功和酮症风险',
    severity: 'warn',
  },
  {
    drugId1: 'H003',
    drugId2: 'H005',
    reason: 'ARB与ACEI同类降压药联用，双通道阻断增加肾功损害和高钾风险',
    severity: 'error',
  },
  {
    drugId1: 'O002',
    drugId2: 'O003',
    reason: '两种糖皮质激素联用，副作用叠加（感染、骨质疏松风险）',
    severity: 'warn',
  },
  {
    drugId1: 'S001',
    drugId2: 'G001',
    reason: '头孢类抗菌药与PPI联用可能影响头孢吸收，建议错开服用',
    severity: 'warn',
  },
];

export function getExclusion(drugId1: string, drugId2: string): MutualExclusion | undefined {
  return exclusions.find(
    (e) =>
      (e.drugId1 === drugId1 && e.drugId2 === drugId2) ||
      (e.drugId1 === drugId2 && e.drugId2 === drugId1)
  );
}

export function getExclusionsForDrug(drugId: string): MutualExclusion[] {
  return exclusions.filter((e) => e.drugId1 === drugId || e.drugId2 === drugId);
}

export function getExclusionsBySeverity(severity: 'warn' | 'error' | 'forbidden'): MutualExclusion[] {
  return exclusions.filter((e) => e.severity === severity);
}