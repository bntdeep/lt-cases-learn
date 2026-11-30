import { describe, expect, it } from 'vitest';
import { drills, table, words } from '../src/data';
import { buildRows } from '../src/lib/rows';
import { validateDrills, validateTable, validateWords } from '../src/lib/validate';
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

describe('сквозные слова и дриллы', () => {
  const issues = [...validateDrills(table, drills), ...validateWords(table, words)];

  it('все типы покрыты, формы выводятся во всех падежах', () => {
    const errors = issues.filter((i) => i.level === 'error');
    expect(errors, `\n${format(errors)}`).toEqual([]);
  });

  it('предупреждений нет: ручных форм в данных быть не должно', () => {
    const warns = issues.filter((i) => i.level === 'warn');
    expect(warns, `\n${format(warns)}`).toEqual([]);
  });

  it('число строк: 20 сущ. на падеж + 12 прил. (кроме звательного)', () => {
    for (const id of CASE_IDS) {
      const rows = buildRows(table, words, id);
      const nouns = rows.filter((r) => r.category === 'noun').length;
      const adjs = rows.filter((r) => r.category === 'adj').length;
      expect(nouns, `${id} сущ.`).toBe(20);
      expect(adjs, `${id} прил.`).toBe(id === 'voc' ? 0 : 12);
    }
  });
});
