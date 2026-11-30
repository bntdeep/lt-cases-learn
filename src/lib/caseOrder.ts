import { table } from '../data';
import type { CaseInfo } from '../types';

const KEY = 'lt-cases:case-order:v1';

// Если localStorage недоступен (приватное окно), порядок живёт до перезагрузки страницы.
let memory: string[] | null = null;

/**
 * Сохранённый порядок + текущий список падежей: неизвестные id отбрасываются, дубли тоже,
 * падежи, которых нет в сохранённом списке (добавили позже), встают в конец в исходном порядке.
 */
export function normalizeOrder(saved: unknown, canonical: readonly string[]): string[] {
  const known = new Set(canonical);
  const seen = new Set<string>();
  const out: string[] = [];
  if (Array.isArray(saved)) {
    for (const id of saved) {
      if (typeof id === 'string' && known.has(id) && !seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
  }
  for (const id of canonical) if (!seen.has(id)) out.push(id);
  return out;
}

const canonicalIds = (): string[] => table.cases.map((c) => c.id);

function readSaved(): unknown {
  try {
    const raw = localStorage.getItem(KEY);
    return raw === null ? memory : JSON.parse(raw);
  } catch {
    return memory;
  }
}

export function getCaseOrder(): string[] {
  return normalizeOrder(readSaved(), canonicalIds());
}

export function setCaseOrder(ids: string[]): void {
  const order = normalizeOrder(ids, canonicalIds());
  memory = order;
  try {
    localStorage.setItem(KEY, JSON.stringify(order));
  } catch {
    /* остаётся в памяти */
  }
}

export function resetCaseOrder(): void {
  memory = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* нечего сбрасывать */
  }
}

export function isDefaultOrder(order: readonly string[] = getCaseOrder()): boolean {
  return order.every((id, i) => id === canonicalIds()[i]);
}

/** Падежи в порядке, выбранном пользователем. */
export function orderedCases(): CaseInfo[] {
  const byId = new Map(table.cases.map((c) => [c.id as string, c]));
  return getCaseOrder().map((id) => byId.get(id)!);
}
