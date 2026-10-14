import { describe, expect, it } from 'vitest';
import { drills, limitedPool, table } from '../src/data';
import { buildRows } from '../src/lib/rows';
import { validateDrills, validateTable } from '../src/lib/validate';
import { CASE_IDS } from '../src/types';

function format(issues: { level: string; where: string; message: string }[]): string {
  return issues.map((i) => `  [${i.level}] ${i.where}: ${i.message}`).join('\n');
}

describe('таблица окончаний', () => {
  it('структурно целая', () => {
    const errors = validateTable(table).filter((i) => i.level === 'error');
    expect(errors, format(errors)).toEqual([]);
  });

  it('содержит 7 падежей и 10 + 6 типов', () => {
    expect(table.cases.map((c) => c.id)).toEqual([...CASE_IDS]);
    expect(table.noun.types).toHaveLength(10);
    expect(table.adj.types).toHaveLength(6);
  });
});

describe('дриллы', () => {
  const issues = validateDrills(table, drills, limitedPool);

  it('все клетки покрыты, формы выводятся, слова не повторяются (кроме бедных типов)', () => {
    const errors = issues.filter((i) => i.level === 'error');
    expect(errors, `\n${format(errors)}`).toEqual([]);
  });

  it('предупреждения — только повторы в типах из policy.json и явно известные ручные формы', () => {
    const warns = issues.filter((i) => i.level === 'warn');
    const repeats = warns.filter((w) => /допустимо/.test(w.message));
    const manual = warns.filter((w) => /ручная форма|ручной/.test(w.message));
    const other = warns.filter((w) => !repeats.includes(w) && !manual.includes(w));
    expect(other, `\n${format(other)}`).toEqual([]);
    // Каждая ручная форма — осознанное решение: добавляя новую, обновите этот список.
    expect(manual.map((w) => w.where)).toEqual([]);
    // Повторяются слова только в типах из policy.json.
    for (const w of repeats) expect(Object.keys(limitedPool)).toContain(w.where);
  });

  it('число строк: 20 сущ. на падеж + 12 прил. (кроме звательного)', () => {
    for (const id of CASE_IDS) {
      const file = drills[id];
      expect(file, id).toBeDefined();
      const rows = buildRows(table, file!);
      const nouns = rows.filter((r) => r.category === 'noun').length;
      const adjs = rows.filter((r) => r.category === 'adj').length;
      expect(nouns, `${id} сущ.`).toBe(20);
      expect(adjs, `${id} прил.`).toBe(id === 'voc' ? 0 : 12);
    }
  });
});
