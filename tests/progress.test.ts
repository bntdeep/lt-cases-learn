import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAll, clearCase, getMark, rowKey, setMark, statsOf } from '../src/lib/progress';

function fakeStorage(initial: Record<string, string> = {}) {
  const store = { ...initial };
  return {
    store,
    getItem: (k: string) => (k in store ? store[k]! : null),
    setItem: (k: string, v: string) => void (store[k] = v),
  };
}

const row = (caseId: string, typeId: string, num: string, word: string) =>
  ({ caseId, category: 'noun', typeId, num, word }) as Parameters<typeof rowKey>[0];

describe('прогресс «знаю / не знаю»', () => {
  beforeEach(() => vi.stubGlobal('localStorage', fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('ключ привязан к слову: после замены слова отметка не действует', () => {
    const a = rowKey(row('gen', 'm-as', 'sg', 'namas'));
    const b = rowKey(row('gen', 'm-as', 'sg', 'stalas'));
    setMark(a, 'hard');
    expect(getMark(a)).toBe('hard');
    expect(getMark(b)).toBeUndefined();
  });

  it('отметку можно снять', () => {
    setMark('k', 'known');
    setMark('k', null);
    expect(getMark('k')).toBeUndefined();
  });

  it('считает знаю / повторить / новые', () => {
    const rows = [row('gen', 'm-as', 'sg', 'namas'), row('gen', 'm-is', 'sg', 'brolis'), row('gen', 'f-a', 'sg', 'knyga')];
    setMark(rowKey(rows[0]!), 'known');
    setMark(rowKey(rows[1]!), 'hard');
    expect(statsOf(rows)).toEqual({ known: 1, hard: 1, fresh: 1, total: 3 });
  });

  it('сбрасывает только один падеж', () => {
    const g = rowKey(row('gen', 'm-as', 'sg', 'namas'));
    const l = rowKey(row('loc', 'm-as', 'sg', 'parkas'));
    setMark(g, 'hard');
    setMark(l, 'hard');
    clearCase('gen');
    expect(getMark(g)).toBeUndefined();
    expect(getMark(l)).toBe('hard');
  });

  it('сбрасывает все отметки сразу', () => {
    setMark('gen.a', 'hard');
    setMark('loc.b', 'known');
    clearAll();
    expect(getMark('gen.a')).toBeUndefined();
    expect(getMark('loc.b')).toBeUndefined();
  });

  it('переживает повреждённые данные в хранилище', () => {
    vi.stubGlobal('localStorage', fakeStorage({ 'lt-cases:progress:v1': '{нет' }));
    expect(getMark('k')).toBeUndefined();
    vi.stubGlobal('localStorage', fakeStorage({ 'lt-cases:progress:v1': '{"a":"known","b":"мусор"}' }));
    expect(getMark('a')).toBe('known');
    expect(getMark('b')).toBeUndefined();
  });

  it('работает без localStorage (прогресс живёт в памяти)', () => {
    vi.unstubAllGlobals();
    setMark('mem', 'hard');
    expect(getMark('mem')).toBe('hard');
  });
});
