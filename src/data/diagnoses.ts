import type { Diagnose } from '../types.js';

export const diagnoses: Diagnose[] = [
  {
    code: 'E11',
    name: '2型糖尿病',
    对应可用药品分类: ['口服', '注射'],
  },
  {
    code: 'I10',
    name: '原发性高血压',
    对应可用药品分类: ['口服'],
  },
  {
    code: 'Z40',
    name: '手术预防性用药',
    对应可用药品分类: ['注射', '输液'],
  },
  {
    code: 'C34',
    name: '非小细胞肺癌术后辅助治疗',
    对应可用药品分类: ['注射'],
  },
  {
    code: 'R50',
    name: '儿童发热',
    对应可用药品分类: ['口服', '注射'],
  },
  {
    code: 'E14',
    name: '糖尿病伴有多并发症',
    对应可用药品分类: ['口服', '注射', '输液'],
  },
];

export function getDiagnoseByCode(code: string): Diagnose | undefined {
  return diagnoses.find((d) => d.code === code);
}