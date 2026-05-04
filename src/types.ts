// 药品
export interface Drug {
  id: string;
  name: string;
  category: '口服' | '注射' | '外用' | '输液';
  activeIngredient: string; // 成分
  dosage: number;
  unit: string;
  医保编码: string;
  适应证: string[]; // 诊断代码列表
  price: number;
  国谈药?: boolean;
  双通道?: boolean;
}

// 耗材
export interface Consumable {
  id: string;
  name: string;
  category: string;
  unit: string;
  医保编码: string;
  price: number;
  需要冷链?: boolean;
}

// 耗材包/套餐
export interface ConsumableSet {
  id: string;
  name: string;
  items: Drug[];
  consumables: Consumable[];
  totalPrice: number;
  医保分类: string;
}

// 诊断
export interface Diagnose {
  code: string;
  name: string;
  对应可用药品分类: string[];
}

// 互斥关系
export interface MutualExclusion {
  drugId1: string;
  drugId2: string;
  reason: string;
  severity: 'warn' | 'error' | 'forbidden';
}

// 检查结果
export type CheckResult = {
  compatible: boolean;
  level: 'ok' | 'warn' | 'error' | 'forbidden';
  reasons: string[];
  exclusions: MutualExclusion[];
};

// 关卡
export interface Level {
  id: number;
  diagnose: Diagnose;
  availableItems: (Drug | Consumable)[];
  correctItems: Drug[];
  trapItems: Drug[];
  exclusionMap: Map<string, MutualExclusion>;
  difficulty: 'easy' | 'medium' | 'hard';
}

// 提示
export interface Hint {
  level: 'free' | 'specific' | 'guided';
  message: string;
  relatedItems?: string[];
}

// 关卡结果
export interface LevelResult {
  levelId: number;
  selectedItems: (Drug | Consumable)[];
  correctItems: Drug[];
  missedItems: Drug[];
  trapItemsSelected: Drug[];
  score: number;
  timeSpent: number; // 秒
  hintsUsed: number;
  passed: boolean;
}

// 游戏状态
export interface GameState {
  currentLevel: number;
  selectedItems: (Drug | Consumable)[];
  score: number;
  lives: number; // 3条命
  levelHistory: LevelResult[];
  difficulty: 'easy' | 'medium' | 'hard';
  startedAt: Date;
}

// 边缘案例
export interface EdgeCase {
  items: (Drug | Consumable)[];
  reason: string;
  blockingType: 'stock' | 'code' | 'coldchain';
}

// 徽章
export interface Badge {
  diagnoseId: string;
  difficulty: 'easy' | 'medium' | 'hard';
  unlockedAt: Date;
  icon: string;
}

// 积分记录
export interface ScoreRecord {
  playerName: string;
  score: number;
  levelsCompleted: number;
  date: Date;
}

// 游戏统计
export interface GameStatistics {
  totalPlays: number;
  通关率: number;
  mostMissedExclusion: string;
  avgHintsUsed: number;
}