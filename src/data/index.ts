export * from './drugs.js';
export * from './consumables.js';
export * from './diagnoses.js';
export * from './exclusions.js';

import { drugs, getDrugById, getDrugsByDiagnose, getDrugsByCategory, getNational谈判Drugs } from './drugs.js';
import { consumables, getConsumableById } from './consumables.js';
import { diagnoses, getDiagnoseByCode } from './diagnoses.js';
import { exclusions, getExclusion, getExclusionsForDrug, getExclusionsBySeverity } from './exclusions.js';

export const data = {
  drugs,
  consumables,
  diagnoses,
  exclusions,
  getDrugById,
  getConsumableById,
  getDiagnoseByCode,
  getExclusion,
  getExclusionsForDrug,
  getExclusionsBySeverity,
  getDrugsByDiagnose,
  getDrugsByCategory,
  getNational谈判Drugs,
};

export default data;