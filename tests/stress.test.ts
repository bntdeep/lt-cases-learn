import { describe, expect, it } from 'vitest';
import { stress, table, words } from '../src/data';
import { derive } from '../src/lib/endings';
import { CATEGORIES, NUMBERS, buildRows, hasCase } from '../src/lib/rows';
import { applyStress, markCount, plainOf } from '../src/lib/stress';
import { CASE_IDS } from '../src/types';

describe('applyStress', () => {
  it('знак в основе', () => {
    expect(applyStress({ stem: 'bank', end: 'as' }, 'bánkas')).toEqual({ stem: 'bánk', end: 'as' });
  });
  it('знак в окончании', () => {
    expect(applyStress({ stem: 'mork', end: 'a' }, 'morkà')).toEqual({ stem: 'mork', end: 'à' });
  });
  it('знак на последней букве основы', () => {
    expect(applyStress({ stem: 'pil', end: 'ys' }, 'pìlys')).toEqual({ stem: 'pìl', end: 'ys' });
  });
  it('буква с огонэком и тильдой: ų̃', () => {
    const p = applyStress({ stem: 'ger', end: 'ų' }, 'gerų̃');
    expect(p.stem).toBe('ger');
    expect(p.end.normalize('NFD')).toBe('ų̃');
  });
  it('знак на согласной (смешанный дифтонг): seser̃s', () => {
    expect(applyStress({ stem: 'seser', end: 's' }, 'seser̃s')).toEqual({ stem: 'seser̃', end: 's' });
  });
  it('другая форма или null — без изменений', () => {
    expect(applyStress({ stem: 'bank', end: 'ai' }, 'bánkas')).toEqual({ stem: 'bank', end: 'ai' });
    expect(applyStress({ stem: 'bank', end: 'ai' }, null)).toEqual({ stem: 'bank', end: 'ai' });
  });
});

describe('stress.json', () => {
  it('каждая форма с ударением — это та же выведенная форма и ровно один знак', () => {
    const bad: string[] = [];
    for (const category of CATEGORIES) {
      for (const type of table[category].types) {
        const w = words[category][type.id]!;
        for (const caseId of CASE_IDS) {
          if (!hasCase(table, category, caseId)) continue;
          NUMBERS.forEach((num, i) => {
            const acc = stress[category][type.id]?.[caseId]?.[i];
            if (acc == null) return;
            const form = derive(table[category], type.id, caseId, num, w).form;
            if (plainOf(acc) !== form || markCount(acc) !== 1) bad.push(`${category} ${type.id} ${caseId} ${num}: ${acc} ≠ ${form}`);
          });
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('ударения доходят до строк дрилла', () => {
    const row = buildRows(table, words, 'gen').find((r) => r.typeId === 'f-a' && r.num === 'sg' && r.category === 'noun')!;
    expect(row.left!.stem + row.left!.end).toBe('morkà');
    expect(row.right.stem + row.right.end).toBe('mõrkos');
    expect(row.ru).toBe('морковки');
  });
});
