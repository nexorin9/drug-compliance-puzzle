import type { Consumable } from '../types.js';

export const consumables: Consumable[] = [
  {
    id: 'C001',
    name: '一次性胰岛素注射笔针头',
    category: '注射耗材',
    unit: '支',
    医保编码: 'C123401',
    price: 2.5,
  },
  {
    id: 'C002',
    name: '血糖试纸',
    category: '检测耗材',
    unit: '片',
    医保编码: 'C123402',
    price: 3.8,
  },
  {
    id: 'C003',
    name: '胰岛素泵耗材包',
    category: '输液耗材',
    unit: '套',
    医保编码: 'C123403',
    price: 128.0,
    需要冷链: true,
  },
  {
    id: 'C004',
    name: '一次性静脉输液器',
    category: '输液耗材',
    unit: '套',
    医保编码: 'C123404',
    price: 4.5,
  },
  {
    id: 'C005',
    name: '无菌注射器 5ml',
    category: '注射耗材',
    unit: '支',
    医保编码: 'C123405',
    price: 0.8,
  },
  {
    id: 'C006',
    name: '冷链运输箱',
    category: '辅助耗材',
    unit: '个',
    医保编码: 'C123406',
    price: 45.0,
    需要冷链: true,
  },
  {
    id: 'C007',
    name: '医用纱布',
    category: '伤口护理',
    unit: '包',
    医保编码: 'C123407',
    price: 6.0,
  },
];

export function getConsumableById(id: string): Consumable | undefined {
  return consumables.find((c) => c.id === id);
}