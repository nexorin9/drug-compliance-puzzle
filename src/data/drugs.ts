import type { Drug } from '../types.js';

// 糖尿病相关药品
const diabetesDrugs: Drug[] = [
  {
    id: 'D001',
    name: '盐酸二甲双胍片',
    category: '口服',
    activeIngredient: '二甲双胍',
    dosage: 500,
    unit: 'mg',
    医保编码: 'X123401',
    适应证: ['E11', 'E14'],
    price: 0.35,
    国谈药: true,
    双通道: true,
  },
  {
    id: 'D002',
    name: '阿卡波糖片',
    category: '口服',
    activeIngredient: '阿卡波糖',
    dosage: 50,
    unit: 'mg',
    医保编码: 'X123402',
    适应证: ['E11'],
    price: 1.85,
    国谈药: true,
    双通道: true,
  },
  {
    id: 'D003',
    name: '格列齐特缓释片',
    category: '口服',
    activeIngredient: '格列齐特',
    dosage: 30,
    unit: 'mg',
    医保编码: 'X123403',
    适应证: ['E11'],
    price: 0.92,
  },
  {
    id: 'D004',
    name: '甘精胰岛素注射液',
    category: '注射',
    activeIngredient: '甘精胰岛素',
    dosage: 300,
    unit: 'IU',
    医保编码: 'X123404',
    适应证: ['E11', 'E14'],
    price: 145.5,
    国谈药: true,
    双通道: true,
  },
  {
    id: 'D005',
    name: '利拉鲁肽注射液',
    category: '注射',
    activeIngredient: '利拉鲁肽',
    dosage: 18,
    unit: 'mg',
    医保编码: 'X123405',
    适应证: ['E11'],
    price: 298.0,
    国谈药: true,
    双通道: true,
  },
];

// 高血压相关药品
const hypertensionDrugs: Drug[] = [
  {
    id: 'H001',
    name: '苯磺酸氨氯地平片',
    category: '口服',
    activeIngredient: '氨氯地平',
    dosage: 5,
    unit: 'mg',
    医保编码: 'X223401',
    适应证: ['I10', 'I11'],
    price: 0.64,
    国谈药: true,
    双通道: true,
  },
  {
    id: 'H002',
    name: '硝苯地平控释片',
    category: '口服',
    activeIngredient: '硝苯地平',
    dosage: 30,
    unit: 'mg',
    医保编码: 'X223402',
    适应证: ['I10', 'I15'],
    price: 2.85,
  },
  {
    id: 'H003',
    name: '厄贝沙坦片',
    category: '口服',
    activeIngredient: '厄贝沙坦',
    dosage: 150,
    unit: 'mg',
    医保编码: 'X223403',
    适应证: ['I10', 'I11', 'E11'],
    price: 1.75,
    国谈药: true,
    双通道: true,
  },
  {
    id: 'H004',
    name: '坎地沙坦酯片',
    category: '口服',
    activeIngredient: '坎地沙坦',
    dosage: 8,
    unit: 'mg',
    医保编码: 'X223404',
    适应证: ['I10', 'E11'],
    price: 2.12,
  },
];

// 手术预防用药
const surgeryDrugs: Drug[] = [
  {
    id: 'S001',
    name: '注射用头孢呋辛钠',
    category: '注射',
    activeIngredient: '头孢呋辛',
    dosage: 1500,
    unit: 'mg',
    医保编码: 'X323401',
    适应证: ['Z40', 'J06'],
    price: 22.5,
  },
  {
    id: 'S002',
    name: '注射用头孢曲松钠',
    category: '注射',
    activeIngredient: '头孢曲松',
    dosage: 1000,
    unit: 'mg',
    医保编码: 'X323402',
    适应证: ['Z40', 'J06'],
    price: 18.3,
  },
  {
    id: 'S003',
    name: '青霉素钠注射液',
    category: '注射',
    activeIngredient: '青霉素钠',
    dosage: 400,
    unit: '万IU',
    医保编码: 'X323403',
    适应证: ['Z40', 'A41'],
    price: 3.5,
  },
];

// 肿瘤辅助用药
const oncologyDrugs: Drug[] = [
  {
    id: 'O001',
    name: '帕博利珠单抗注射液',
    category: '注射',
    activeIngredient: '帕博利珠单抗',
    dosage: 100,
    unit: 'mg',
    医保编码: 'X423401',
    适应证: ['C34', 'C18', 'C20'],
    price: 17918.0,
    国谈药: true,
    双通道: true,
  },
  {
    id: 'O002',
    name: '地塞米松磷酸钠注射液',
    category: '注射',
    activeIngredient: '地塞米松',
    dosage: 5,
    unit: 'mg',
    医保编码: 'X423402',
    适应证: ['C00', 'D64'],
    price: 0.85,
  },
  {
    id: 'O003',
    name: '注射用甲泼尼龙琥珀酸钠',
    category: '注射',
    activeIngredient: '甲泼尼龙',
    dosage: 40,
    unit: 'mg',
    医保编码: 'X423403',
    适应证: ['C00', 'D64'],
    price: 12.8,
  },
];

// 儿科用药
const pediatricDrugs: Drug[] = [
  {
    id: 'P001',
    name: '布洛芬混悬液',
    category: '口服',
    activeIngredient: '布洛芬',
    dosage: 100,
    unit: 'ml',
    医保编码: 'X523401',
    适应证: ['R50', 'R51'],
    price: 18.5,
  },
  {
    id: 'P002',
    name: '对乙酰氨基酚滴剂',
    category: '口服',
    activeIngredient: '对乙酰氨基酚',
    dosage: 15,
    unit: 'ml',
    医保编码: 'X523402',
    适应证: ['R50'],
    price: 12.3,
  },
  {
    id: 'P003',
    name: '阿莫西林颗粒',
    category: '口服',
    activeIngredient: '阿莫西林',
    dosage: 125,
    unit: 'mg',
    医保编码: 'X523403',
    适应证: ['J06', 'J18'],
    price: 0.45,
  },
  {
    id: 'P004',
    name: '氯雷他定糖浆',
    category: '口服',
    activeIngredient: '氯雷他定',
    dosage: 10,
    unit: 'ml',
    医保编码: 'X523404',
    适应证: ['R50', 'J30'],
    price: 22.8,
  },
  {
    id: 'P005',
    name: '蒙脱石散',
    category: '口服',
    activeIngredient: '蒙脱石',
    dosage: 3,
    unit: 'g',
    医保编码: 'X523405',
    适应证: ['R50', 'K59'],
    price: 15.6,
  },
];

// 新增：糖尿病 additional drugs (国谈药/双通道)
const additionalDiabetesDrugs: Drug[] = [
  {
    id: 'D006',
    name: '达格列净片',
    category: '口服',
    activeIngredient: '达格列净',
    dosage: 10,
    unit: 'mg',
    医保编码: 'X123406',
    适应证: ['E11', 'E14'],
    price: 46.8,
    国谈药: true,
    双通道: true,
  },
];

// 新增：高血压 additional drugs (国谈药)
const additionalHypertensionDrugs: Drug[] = [
  {
    id: 'H005',
    name: '贝那普利片',
    category: '口服',
    activeIngredient: '贝那普利',
    dosage: 10,
    unit: 'mg',
    医保编码: 'X223405',
    适应证: ['I10', 'E11'],
    price: 3.28,
    国谈药: true,
  },
];

// 新增：消化系统/手术辅助用药
const giDrugs: Drug[] = [
  {
    id: 'G001',
    name: '奥美拉唑肠溶胶囊',
    category: '口服',
    activeIngredient: '奥美拉唑',
    dosage: 20,
    unit: 'mg',
    医保编码: 'X623401',
    适应证: ['Z40', 'K25'],
    price: 1.85,
  },
];

export const drugs: Drug[] = [
  ...diabetesDrugs,
  ...hypertensionDrugs,
  ...surgeryDrugs,
  ...oncologyDrugs,
  ...pediatricDrugs,
  ...additionalDiabetesDrugs,
  ...additionalHypertensionDrugs,
  ...giDrugs,
];

export function getDrugById(id: string): Drug | undefined {
  return drugs.find((d) => d.id === id);
}

export function getDrugsByDiagnose(diagnoseCode: string): Drug[] {
  return drugs.filter((d) => d.适应证.includes(diagnoseCode));
}

export function getDrugsByCategory(category: string): Drug[] {
  return drugs.filter((d) => d.category === category);
}

export function getNational谈判Drugs(): Drug[] {
  return drugs.filter((d) => d.国谈药);
}