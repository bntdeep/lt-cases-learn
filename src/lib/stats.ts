import { drills, table } from '../data';
import type { CaseId } from '../types';
import { caseOrder } from '../data';
import { statsOf, type Stats } from './progress';
import { buildRows, type DrillRow } from './rows';

export function rowsOfCase(id: CaseId): DrillRow[] {
  const file = drills[id];
  return file ? buildRows(table, file) : [];
}

export function allRows(): DrillRow[] {
  return caseOrder.flatMap(rowsOfCase);
}

export function caseStats(id: CaseId): Stats {
  return statsOf(rowsOfCase(id));
}
