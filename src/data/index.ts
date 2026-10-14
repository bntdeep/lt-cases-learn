import type { CaseId, DrillFile, TableData } from '../types';
import { CASE_IDS } from '../types';
import tableJson from './table.json';
import policyJson from './policy.json';

export const table = tableJson as unknown as TableData;

/**
 * Типы, где в языке слишком мало слов, чтобы не повторяться (см. .agent-context/decisions.md).
 * Ключ: «категория:тип» или «категория:тип:число». Значение — причина.
 */
export const limitedPool: Record<string, string> = policyJson.limitedPool;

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
