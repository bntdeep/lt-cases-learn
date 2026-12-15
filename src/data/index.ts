import type { CaseId, DrillFile, StressData, TableData, WordSet } from '../types';
import { CASE_IDS } from '../types';
import tableJson from './table.json';
import wordsJson from './words.json';
import stressJson from './stress.json';

export const table = tableJson as unknown as TableData;

/** Сквозные слова: по одному на тип, во всех падежах одни и те же. */
export const words = wordsJson as unknown as WordSet;

/** Ударения форм (kirtis.info). */
export const stress = stressJson as unknown as StressData;

// Новый файл src/data/drills/<падеж>.json подхватывается автоматически.
const modules = import.meta.glob<DrillFile>('./drills/*.json', { eager: true, import: 'default' });

export const drills: Partial<Record<CaseId, DrillFile>> = {};
for (const file of Object.values(modules)) {
  drills[file.case] = file;
}

export function caseInfo(id: CaseId) {
  const info = table.cases.find((c) => c.id === id);
  if (!info) throw new Error(`Неизвестный падеж «${id}»`);
  return info;
}

export const caseOrder: CaseId[] = [...CASE_IDS];
