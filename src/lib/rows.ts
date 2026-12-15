import type { Category, CaseId, DrillWord, Gender, NumberId, TableData, WordSet } from '../types';
import { stress } from '../data';
import { derive, splitForm } from './endings';
import { applyStress } from './stress';

/** Слово, разбитое на основу и подсвечиваемое окончание. */
export interface Part {
  stem: string;
  end: string;
}

export interface DrillRow {
  category: Category;
  typeId: string;
  caseId: CaseId;
  num: NumberId;
  gender: Gender;
  /** «мужской -as», «женский -ia» — как в колонке «Тип» прежних дриллов. */
  typeLabel: string;
  /** Части typeLabel по отдельности: на узких экранах слово рода скрывается. */
  genderRu: string;
  endingLabel: string;
  word: string;
  ru: string;
  /** Именительный того же числа (в именительном падеже: для мн. — словарная форма, для ед. — null). */
  left: Part | null;
  right: Part;
  soft: boolean;
}

const GENDER_RU: Record<Gender, string> = { m: 'мужской', f: 'женский' };

export const CATEGORIES: Category[] = ['noun', 'adj'];
export const NUMBERS: NumberId[] = ['sg', 'pl'];

export function buildRow(
  table: TableData,
  category: Category,
  caseId: CaseId,
  typeId: string,
  num: NumberId,
  w: DrillWord,
): DrillRow {
  const cat = table[category];
  const type = cat.types.find((t) => t.id === typeId);
  if (!type) throw new Error(`Неизвестный тип «${typeId}»`);

  const right = derive(cat, typeId, caseId, num, w);
  const accent = (c: CaseId, n: NumberId) => stress[category]?.[typeId]?.[c]?.[n === 'sg' ? 0 : 1];
  const endingLabel = type.label.replace('(i)', right.soft ? 'i' : '');
  const lemma = applyStress(splitForm(right.stem, w.w), accent('nom', 'sg'));

  let left: Part | null;
  if (caseId === 'nom') {
    left = num === 'pl' ? lemma : null;
  } else if (num === 'sg') {
    left = lemma;
  } else {
    const nomPl = derive(cat, typeId, 'nom', 'pl', {
      ...w,
      pick: 0,
      form: w.nomPl !== undefined ? { pl: w.nomPl } : undefined,
    });
    left = applyStress(splitForm(nomPl.stem, nomPl.form), accent('nom', 'pl'));
  }

  return {
    category,
    typeId,
    caseId,
    num,
    gender: type.gender,
    typeLabel: `${GENDER_RU[type.gender]} ${endingLabel}`,
    genderRu: GENDER_RU[type.gender],
    endingLabel,
    word: w.w,
    ru: w.ruCases?.[caseId]?.[num === 'sg' ? 0 : 1] ?? w.ru,
    left,
    right: applyStress(splitForm(right.stem, right.form), accent(caseId, num)),
    soft: right.soft,
  };
}

/** Есть ли у категории этот падеж (у прилагательных нет звательного). */
export function hasCase(table: TableData, category: Category, caseId: CaseId): boolean {
  return category === 'noun' || table.cases.find((c) => c.id === caseId)?.adjQuestions != null;
}

/** Все строки дрилла падежа в порядке показа: существительные → прилагательные, ед. → мн., типы как в таблице. */
export function buildRows(table: TableData, words: WordSet, caseId: CaseId): DrillRow[] {
  const rows: DrillRow[] = [];
  for (const category of CATEGORIES) {
    if (!hasCase(table, category, caseId)) continue;
    const cells = words[category];
    for (const num of NUMBERS) {
      for (const type of table[category].types) {
        const w = cells[type.id];
        if (w) rows.push(buildRow(table, category, caseId, type.id, num, w));
      }
    }
  }
  return rows;
}
