import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCaseOrder, isDefaultOrder, normalizeOrder, resetCaseOrder, setCaseOrder } from '../src/lib/caseOrder';

function fakeStorage(initial: Record<string, string> = {}) {
  const store = { ...initial };
  return {
    store,
    getItem: (k: string) => (k in store ? store[k]! : null),
    setItem: (k: string, v: string) => void (store[k] = v),
    removeItem: (k: string) => void delete store[k],
  };
}

const canon = ['nom', 'gen', 'dat', 'acc', 'ins', 'loc', 'voc'];

describe('normalizeOrder', () => {
  it('мусор и дубли отбрасываются, недостающие падежи — в конец по порядку', () => {
    expect(normalizeOrder(['loc', 'xxx', 'loc', 'gen', 5], canon)).toEqual(['loc', 'gen', 'nom', 'dat', 'acc', 'ins', 'voc']);
  });
  it('не массив — исходный порядок', () => {
    expect(normalizeOrder({ a: 1 }, canon)).toEqual(canon);
    expect(normalizeOrder(null, canon)).toEqual(canon);
  });
});

describe('порядок падежей в localStorage', () => {
  beforeEach(() => vi.stubGlobal('localStorage', fakeStorage()));
  afterEach(() => {
    resetCaseOrder();
    vi.unstubAllGlobals();
  });

  it('по умолчанию — порядок таблицы', () => {
    expect(getCaseOrder()).toEqual(canon);
    expect(isDefaultOrder()).toBe(true);
  });

  it('сохраняется и читается обратно', () => {
    setCaseOrder(['loc', 'voc', 'nom', 'gen', 'dat', 'acc', 'ins']);
    expect(getCaseOrder().slice(0, 2)).toEqual(['loc', 'voc']);
    expect(isDefaultOrder()).toBe(false);
    resetCaseOrder();
    expect(getCaseOrder()).toEqual(canon);
  });

  it('битый JSON не ломает страницу', () => {
    vi.stubGlobal('localStorage', fakeStorage({ 'lt-cases:case-order:v1': '{oops' }));
    expect(getCaseOrder()).toEqual(canon);
  });

  it('без localStorage порядок держится в памяти', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
      removeItem: () => { throw new Error('denied'); },
    });
    setCaseOrder(['voc', ...canon.filter((c) => c !== 'voc')]);
    expect(getCaseOrder()[0]).toBe('voc');
  });
});
