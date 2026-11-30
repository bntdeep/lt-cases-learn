import { table, words } from '../data';
import type { CaseId } from '../types';
import { caseOrder } from '../data';
import { statsOf, type Stats } from './progress';
import { buildRows, type DrillRow } from './rows';

export function rowsOfCase(id: CaseId): DrillRow[] {
  return buildRows(table, words, id);
}

export function allRows(): DrillRow[] {
  return caseOrder.flatMap(rowsOfCase);
}

export function caseStats(id: CaseId): Stats {
  return statsOf(rowsOfCase(id));
}
