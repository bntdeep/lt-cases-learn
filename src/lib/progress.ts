import type { DrillRow } from './rows';

/** known — «знаю», hard — «не знаю / повторить». Нет отметки — строка новая. */
export type Mark = 'known' | 'hard';

const KEY = 'lt-cases:progress:v1';

// Если localStorage недоступен (приватное окно), прогресс живёт до перезагрузки страницы.
let memory: Record<string, Mark> = {};

/**
 * Ключ строки: клетка + слово. Если слово в клетке заменили, старая отметка к новому слову
 * не прилипает — оно снова «новое».
 */
export function rowKey(r: Pick<DrillRow, 'caseId' | 'category' | 'typeId' | 'num' | 'word'>): string {
  return `${r.caseId}.${r.category}.${r.typeId}.${r.num}:${r.word}`;
}

function read(): Record<string, Mark> {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return memory;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const clean: Record<string, Mark> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'known' || v === 'hard') clean[k] = v;
    }
    return clean;
  } catch {
    return memory;
  }
}

function write(data: Record<string, Mark>): void {
  memory = data;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* остаётся в памяти */
  }
}

export function getMark(key: string): Mark | undefined {
  return read()[key];
}

export function setMark(key: string, mark: Mark | null): void {
  const data = { ...read() };
  if (mark === null) delete data[key];
  else data[key] = mark;
  write(data);
}

/** Сбросить отметки одного падежа (ключи начинаются с «<падеж>.»). */
export function clearCase(caseId: string): void {
  const data = { ...read() };
  for (const k of Object.keys(data)) if (k.startsWith(`${caseId}.`)) delete data[k];
  write(data);
}

/** Сбросить все отметки «знаю / не знаю» во всех падежах. */
export function clearAll(): void {
  write({});
}

export interface Stats {
  known: number;
  hard: number;
  fresh: number;
  total: number;
}

export function statsOf(rows: Parameters<typeof rowKey>[0][]): Stats {
  const marks = read();
  let known = 0;
  let hard = 0;
  for (const r of rows) {
    const m = marks[rowKey(r)];
    if (m === 'known') known++;
    else if (m === 'hard') hard++;
  }
  return { known, hard, fresh: rows.length - known - hard, total: rows.length };
}
