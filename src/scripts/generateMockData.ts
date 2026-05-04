/**
 * 示例数据生成器
 * 批量生成测试用互斥关系和耗材套餐数据
 * 所有数据均为脱敏模拟数据，无真实患者信息
 */

import { drugs, getDrugById } from '../data/drugs.js';
import { consumables } from '../data/consumables.js';
import type { Drug, Consumable, ConsumableSet, MutualExclusion } from '../types.js';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = join(__dirname, '../../data');

// 确保 data 目录存在
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

// 互斥原因模板库（脱敏）
const REASON_TEMPLATES = {
  sameIngredient: [
    '同成分叠加：两药均含「{ingredient}」，成分重复可能导致剂量叠加',
    '活性成分相同：{name1}与{name2}成分重叠，增加不良反应风险',
  ],
  sameClass: [
    '同类药物联合：两种{className}类药物联用，疗效不叠加且增加副作用风险',
    '同治疗类别：{class1}与{class2}属于同类，同时使用需谨慎评估',
  ],
  dosageOverload: [
    '剂量超限：{ingredient}类药物累计剂量{dosage}{unit}，超过安全阈值',
    '日剂量超标：同类药叠加使用，{ingredient}总剂量超过最大安全剂量',
  ],
  contraindication: [
    '配伍禁忌：{name1}与{name2}存在药理学配伍禁忌',
    '用药禁忌：两药联用可能引发{reaction}，禁止同时使用',
  ],
  indicationMismatch: [
    '医保适应证不符：所选药品与当前诊断适应证不匹配',
    '超适应证用药：该药品医保支付适应证不包含当前诊断',
  ],
  interaction: [
    '药物相互作用：{name1}影响{name2}的代谢，导致血药浓度变化',
    '药代动力学相互作用：两药合用可能影响吸收/分布/代谢/排泄',
  ],
};

// 治疗类别映射
const THERAPEUTIC_CLASSES: Record<string, string> = {
  'D': '降糖药',
  'H': '降压药',
  'S': '抗菌药',
  'O': '肿瘤免疫',
  'P': '儿科用药',
  'G': '消化系统',
};

// 获取随机元素
function randomPick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// 获取随机整数
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 生成随机ID
function generateId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).substring(2, 5)}`.toUpperCase();
}

// 生成互斥原因
function generateReason(
  type: keyof typeof REASON_TEMPLATES,
  params: Record<string, string>
): string {
  const template = randomPick(REASON_TEMPLATES[type]);
  return template.replace(/\{(\w+)\}/g, (_, key) => params[key] || key);
}

// 生成排除矩阵
export function generateExclusionMatrix(
  drugList: Drug[],
  count: number
): MutualExclusion[] {
  const exclusions: MutualExclusion[] = [];
  const usedPairs = new Set<string>();

  // 已有互斥对
  const existingPairs = new Set<string>();
  drugList.forEach((d1, i) => {
    drugList.forEach((d2, j) => {
      if (i < j) {
        existingPairs.add(`${d1.id}-${d2.id}`);
      }
    });
  });

  const severities: MutualExclusion['severity'][] = ['warn', 'error', 'forbidden'];

  let attempts = 0;
  const maxAttempts = count * 10;

  while (exclusions.length < count && attempts < maxAttempts) {
    attempts++;

    const d1 = randomPick(drugList);
    const d2 = randomPick(drugList);

    if (d1.id === d2.id) continue;

    const pairKey = [d1.id, d2.id].sort().join('-');
    if (usedPairs.has(pairKey)) continue;

    usedPairs.add(pairKey);

    // 判断互斥类型
    let reason: string;
    let severity: MutualExclusion['severity'];

    const rand = Math.random();

    if (d1.activeIngredient === d2.activeIngredient) {
      // 同成分
      reason = generateReason('sameIngredient', {
        ingredient: d1.activeIngredient,
        name1: d1.name,
        name2: d2.name,
      });
      severity = Math.random() < 0.5 ? 'error' : 'forbidden';
    } else if (d1.id[0] === d2.id[0]) {
      // 同类别不同成分
      const className = THERAPEUTIC_CLASSES[d1.id[0]] || '同类药物';
      if (rand < 0.4) {
        reason = generateReason('sameClass', {
          className,
          class1: d1.name,
          class2: d2.name,
        });
        severity = 'warn';
      } else if (rand < 0.7) {
        reason = generateReason('dosageOverload', {
          ingredient: d1.activeIngredient,
          dosage: String(d1.dosage + d2.dosage),
          unit: d1.unit,
        });
        severity = 'error';
      } else {
        reason = generateReason('interaction', {
          name1: d1.name,
          name2: d2.name,
        });
        severity = 'warn';
      }
    } else {
      // 跨类别（较少见）
      if (rand < 0.3) {
        reason = generateReason('indicationMismatch', {});
        severity = 'warn';
      } else if (rand < 0.6) {
        reason = generateReason('interaction', {
          name1: d1.name,
          name2: d2.name,
        });
        severity = 'error';
      } else {
        reason = generateReason('contraindication', {
          name1: d1.name,
          name2: d2.name,
          reaction: randomPick(['胃肠道反应', '肝肾功能异常', '电解质紊乱', '过敏反应']),
        });
        severity = Math.random() < 0.3 ? 'forbidden' : 'error';
      }
    }

    exclusions.push({
      drugId1: d1.id,
      drugId2: d2.id,
      reason,
      severity,
    });
  }

  return exclusions;
}

// 生成耗材套餐
export function generatePackages(
  drugList: Drug[],
  consumableList: Consumable[],
  count: number
): ConsumableSet[] {
  const packages: ConsumableSet[] = [];

  for (let i = 0; i < count; i++) {
    const selectedDrugs: Drug[] = [];
    const selectedConsumables: Consumable[] = [];

    // 随机选择 2-5 个药品
    const drugCount = randomInt(2, 5);
    const shuffledDrugs = [...drugList].sort(() => Math.random() - 0.5);
    selectedDrugs.push(...shuffledDrugs.slice(0, drugCount));

    // 随机选择 1-3 个耗材
    const consumableCount = randomInt(1, 3);
    const shuffledConsumables = [...consumableList].sort(() => Math.random() - 0.5);
    selectedConsumables.push(...shuffledConsumables.slice(0, consumableCount));

    // 计算总价
    const totalPrice = selectedDrugs.reduce((sum, d) => sum + d.price, 0) +
      selectedConsumables.reduce((sum, c) => sum + c.price, 0);

    // 生成诊断代码（从现有诊断中随机选一个）
    const diagnoseCodes = ['E11', 'I10', 'Z40', 'C34', 'R50', 'E14'];
    const primaryDiagnose = randomPick(diagnoseCodes);

    packages.push({
      id: generateId('PKG'),
      name: `${primaryDiagnose}-套餐${i + 1}`,
      items: selectedDrugs,
      consumables: selectedConsumables,
      totalPrice: Math.round(totalPrice * 100) / 100,
      医保分类: randomPick(['甲类', '乙类', '丙类']),
    });
  }

  return packages;
}

// 主函数：生成并保存所有 mock 数据
export function generateAndSaveMockData(): void {
  console.log('开始生成模拟数据...');
  console.log(`药品总数: ${drugs.length}`);
  console.log(`耗材总数: ${consumables.length}`);

  // 生成 50+ 互斥关系
  const mockExclusions = generateExclusionMatrix(drugs, 60);
  console.log(`生成互斥关系: ${mockExclusions.length} 条`);

  // 生成 10 个测试用套餐
  const mockPackages = generatePackages(drugs, consumables, 10);
  console.log(`生成套餐: ${mockPackages.length} 个`);

  // 保存互斥关系
  const exclusionPath = join(OUTPUT_DIR, 'mock-exclusions.json');
  writeFileSync(exclusionPath, JSON.stringify(mockExclusions, null, 2), 'utf-8');
  console.log(`已保存: ${exclusionPath}`);

  // 保存套餐
  const packagePath = join(OUTPUT_DIR, 'mock-packages.json');
  writeFileSync(packagePath, JSON.stringify(mockPackages, null, 2), 'utf-8');
  console.log(`已保存: ${packagePath}`);

  // 生成统计报告
  const stats = {
    generatedAt: new Date().toISOString(),
    totalExclusions: mockExclusions.length,
    totalPackages: mockPackages.length,
    severityDistribution: {
      warn: mockExclusions.filter(e => e.severity === 'warn').length,
      error: mockExclusions.filter(e => e.severity === 'error').length,
      forbidden: mockExclusions.filter(e => e.severity === 'forbidden').length,
    },
    disclaimer: '本数据为脱敏模拟数据，仅用于测试目的，不包含任何真实患者信息。',
  };

  const statsPath = join(OUTPUT_DIR, 'mock-stats.json');
  writeFileSync(statsPath, JSON.stringify(stats, null, 2), 'utf-8');
  console.log(`已保存: ${statsPath}`);

  console.log('\n模拟数据生成完成！');
  console.log(stats.disclaimer);
}

// 直接运行
generateAndSaveMockData();