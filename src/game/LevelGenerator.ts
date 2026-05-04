import type { Level, Drug, Consumable, Diagnose, MutualExclusion } from '../types.js';
import { diagnoses, getDiagnoseByCode } from '../data/diagnoses.js';
import { drugs, getDrugsByDiagnose } from '../data/drugs.js';
import { getExclusion, getExclusionsForDrug } from '../data/exclusions.js';

/**
 * 关卡生成器
 * 负责根据难度生成谜题关卡
 */
export class LevelGenerator {
  private levelCounter: number = 0;

  constructor() {
    this.levelCounter = 0;
  }

  /**
   * 生成指定难度的关卡
   */
  generateLevel(difficulty: 'easy' | 'medium' | 'hard'): Level {
    this.levelCounter++;

    // 根据难度确定关卡参数
    const config = this.getDifficultyConfig(difficulty);

    // 随机选择一个诊断
    const diagnose = this.selectRandomDiagnose();

    // 选择可用项目（干扰项 + 正确答案 + 陷阱项）
    const { availableItems, correctItems, trapItems } = this.selectItemsForLevel(
      diagnose,
      difficulty,
      config
    );

    // 构建互斥关系图
    const exclusionMap = this.buildExclusionMap(availableItems);

    return {
      id: this.levelCounter,
      diagnose,
      availableItems,
      correctItems,
      trapItems,
      exclusionMap,
      difficulty,
    };
  }

  /**
   * 根据难度获取关卡配置
   */
  private getDifficultyConfig(difficulty: 'easy' | 'medium' | 'hard'): {
    totalItems: number;
    correctCount: number;
    trapCount: number;
    warnCount: number;
    errorCount: number;
    forbiddenCount: number;
  } {
    switch (difficulty) {
      case 'easy':
        return {
          totalItems: 3,
          correctCount: 2,
          trapCount: 1,
          warnCount: 1,
          errorCount: 0,
          forbiddenCount: 0,
        };
      case 'medium':
        return {
          totalItems: 5,
          correctCount: 3,
          trapCount: 2,
          warnCount: 0,
          errorCount: 2,
          forbiddenCount: 0,
        };
      case 'hard':
        return {
          totalItems: 7,
          correctCount: 4,
          trapCount: 3,
          warnCount: 1,
          errorCount: 0,
          forbiddenCount: 1,
        };
    }
  }

  /**
   * 随机选择一个诊断
   */
  private selectRandomDiagnose(): Diagnose {
    const index = Math.floor(Math.random() * diagnoses.length);
    return diagnoses[index];
  }

  /**
   * 为关卡选择项目
   */
  private selectItemsForLevel(
    diagnose: Diagnose,
    difficulty: 'easy' | 'medium' | 'hard',
    config: ReturnType<typeof this.getDifficultyConfig>
  ): {
    availableItems: (Drug | Consumable)[];
    correctItems: Drug[];
    trapItems: Drug[];
  } {
    // 获取该诊断对应的可用药品
    const applicableDrugs = getDrugsByDiagnose(diagnose.code);
    const allDrugs = drugs;

    // 如果适用药品不足，扩充到所有药品
    const drugPool = applicableDrugs.length >= 2 ? applicableDrugs : allDrugs;

    // 分离出正确答案和陷阱项
    // 正确答案：该诊断对应用药品中互斥较少的
    // 陷阱项：会触发互斥警告/错误的

    const { correctItems, trapItems } = this.selectCorrectAndTrapItems(
      drugPool,
      difficulty,
      config
    );

    // 确保有足够数量的项目
    const selectedItems = [...correctItems, ...trapItems];
    const neededDistractors = config.totalItems - selectedItems.length;

    // 选择干扰项（不会触发严重互斥的药品）
    // 使用已选中的正确项和陷阱项作为互斥检查的参考
    const distractorItems = neededDistractors > 0
      ? this.selectDistractorItems(allDrugs, selectedItems, neededDistractors)
      : [];

    // 合并所有可用项并打乱顺序
    const availableItems = this.shuffleArray([...correctItems, ...trapItems, ...distractorItems]);

    return {
      availableItems,
      correctItems,
      trapItems,
    };
  }

  /**
   * 选择正确答案和陷阱项
   */
  private selectCorrectAndTrapItems(
    applicableDrugs: Drug[],
    difficulty: 'easy' | 'medium' | 'hard',
    config: ReturnType<typeof this.getDifficultyConfig>
  ): { correctItems: Drug[]; trapItems: Drug[] } {
    // 按互斥数量排序药品（互斥越少越适合作为正确答案）
    const sortedByExclusionCount = [...applicableDrugs].sort((a, b) => {
      const aExcl = getExclusionsForDrug(a.id).length;
      const bExcl = getExclusionsForDrug(b.id).length;
      return aExcl - bExcl;
    });

    // 选择正确答案（互斥最少的）
    const correctItems = sortedByExclusionCount.slice(0, config.correctCount);

    // 选择陷阱项（会触发指定级别互斥的药品）
    const trapItems = this.selectTrapItems(applicableDrugs, correctItems, difficulty, config);

    return { correctItems, trapItems };
  }

  /**
   * 选择陷阱项
   */
  private selectTrapItems(
    allApplicableDrugs: Drug[],
    correctItems: Drug[],
    difficulty: 'easy' | 'medium' | 'hard',
    config: ReturnType<typeof this.getDifficultyConfig>
  ): Drug[] {
    const trapItems: Drug[] = [];
    const usedDrugIds = new Set(correctItems.map((d) => d.id));

    // 按严重程度选择陷阱项
    const severityTargets = [
      { severity: 'forbidden' as const, count: config.forbiddenCount },
      { severity: 'error' as const, count: config.errorCount },
      { severity: 'warn' as const, count: config.warnCount },
    ];

    for (const target of severityTargets) {
      if (target.count === 0) continue;

      // 找到能与正确答案产生指定严重程度互斥的药品
      for (const correctDrug of correctItems) {
        if (trapItems.length >= config.trapCount) break;

        for (const candidate of allApplicableDrugs) {
          if (usedDrugIds.has(candidate.id)) continue;

          const exclusion = getExclusion(correctDrug.id, candidate.id);
          if (exclusion && exclusion.severity === target.severity) {
            trapItems.push(candidate);
            usedDrugIds.add(candidate.id);
            break;
          }
        }
      }

      // 如果找不到足够的高严重性陷阱，降低要求
    // 确保至少找到 config.trapCount 个陷阱项（任意严重程度）
    if (trapItems.length < config.trapCount) {
      for (const candidate of allApplicableDrugs) {
        if (trapItems.length >= config.trapCount) break;
        if (usedDrugIds.has(candidate.id)) continue;
        // 只要与正确答案有任意互斥关系，即可作为陷阱项
        const hasAnyExclusion = correctItems.some(
          (c) => getExclusion(c.id, candidate.id) !== undefined
        );
        if (hasAnyExclusion) {
          trapItems.push(candidate);
          usedDrugIds.add(candidate.id);
        }
      }
    }
    // 如果仍然找不到足够陷阱项，从剩余药品中随机选择
    if (trapItems.length < config.trapCount) {
      for (const candidate of allApplicableDrugs) {
        if (trapItems.length >= config.trapCount) break;
        if (usedDrugIds.has(candidate.id)) continue;
        trapItems.push(candidate);
        usedDrugIds.add(candidate.id);
      }
    }
    }

    return trapItems.slice(0, config.trapCount);
  }

  /**
   * 选择干扰项（不会触发严重互斥的药品）
   */
  private selectDistractorItems(
    allDrugs: Drug[],
    selectedItems: Drug[],
    count: number
  ): Drug[] {
    const selectedIds = new Set(selectedItems.map((d) => d.id));
    const distractors: Drug[] = [];

    // 优先选择不在已选项目中的药品
    const otherDrugs = allDrugs.filter((d) => !selectedIds.has(d.id));

    for (const drug of otherDrugs) {
      if (distractors.length >= count) break;

      // 检查是否与任何已选项目有严重互斥
      const hasSeriousExclusion = selectedItems.some((a) => {
        const excl = getExclusion(a.id, drug.id);
        return excl && excl.severity === 'forbidden';
      });

      if (!hasSeriousExclusion) {
        distractors.push(drug);
      }
    }

    // 如果还不够，随机选择不严重的
    if (distractors.length < count) {
      for (const drug of otherDrugs) {
        if (distractors.length >= count) break;
        if (distractors.find((d) => d.id === drug.id)) continue;
        distractors.push(drug);
      }
    }

    return distractors.slice(0, count);
  }

  /**
   * 构建关卡互斥关系图
   */
  buildExclusionMap(items: (Drug | Consumable)[]): Map<string, MutualExclusion> {
    const exclusionMap = new Map<string, MutualExclusion>();
    const drugItems = items.filter((i): i is Drug => 'activeIngredient' in i);

    for (let i = 0; i < drugItems.length; i++) {
      for (let j = i + 1; j < drugItems.length; j++) {
        const exclusion = getExclusion(drugItems[i].id, drugItems[j].id);
        if (exclusion) {
          const key = `${exclusion.drugId1}:${exclusion.drugId2}`;
          exclusionMap.set(key, exclusion);
        }
      }
    }

    return exclusionMap;
  }

  /**
   * Fisher-Yates shuffle
   */
  private shuffleArray<T>(array: T[]): T[] {
    const result = [...array];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /**
   * 重置关卡计数器
   */
  reset(): void {
    this.levelCounter = 0;
  }

  /**
   * 获取当前关卡号
   */
  getCurrentLevelCount(): number {
    return this.levelCounter;
  }
}

export default LevelGenerator;