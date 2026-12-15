import type { Category, CaseId, DrillFile, DrillWord, TableData, WordSet } from '../types';
import { CASE_IDS } from '../types';
import { derive, parseCell, rawCell, stemOf } from './endings';
import { NUMBERS, hasCase } from './rows';

export interface Issue {
  level: 'error' | 'warn';
  where: string;
  message: string;
}

const LT_WORD = /^[a-ząčęėįšųūž]+$/;

/** Структура таблицы: у каждого типа есть окончание в каждой клетке. */
export function validateTable(table: TableData): Issue[] {
  const issues: Issue[] = [];
  const err = (where: string, message: string) => issues.push({ level: 'error', where, message });

  for (const category of ['noun', 'adj'] as const) {
    const cat = table[category];
    const caseIds = table.cases
      .filter((c) => category === 'noun' || c.adjQuestions !== null)
      .map((c) => c.id);
    for (const caseId of caseIds) {
      for (const num of NUMBERS) {
        const row = cat.endings[caseId]?.[num];
        if (!row) {
          err(`table.${category}.${caseId}.${num}`, 'нет строки окончаний');
        } else if (row.length !== cat.types.length) {
          err(
            `table.${category}.${caseId}.${num}`,
            `окончаний ${row.length}, а типов ${cat.types.length}`,
          );
        }
      }
    }
  }
  return issues;
}

/** Файлы падежей: у каждого из 7 падежей есть файл с пояснением. */
export function validateDrills(table: TableData, drills: Partial<Record<CaseId, DrillFile>>): Issue[] {
  const issues: Issue[] = [];
  for (const caseId of CASE_IDS) {
    const file = drills[caseId];
    if (!file) issues.push({ level: 'error', where: `drills/${caseId}`, message: 'нет файла дриллов' });
    else if (!table.cases.some((c) => c.id === caseId)) {
      issues.push({ level: 'error', where: `drills/${caseId}`, message: 'падежа нет в table.json' });
    } else if (!file.intro?.trim()) issues.push({ level: 'error', where: `drills/${caseId}`, message: 'пустое intro' });
  }
  return issues;
}

/**
 * Проверка сквозных слов. Ошибка = приложение научит неправильному литовскому или клетка пуста.
 * Предупреждение = допустимое отступление (ручная форма).
 *
 * Правило: на каждый тип ровно одно слово; оно должно выводиться без ошибок во всех падежах
 * (у прилагательных — кроме звательного) и в обоих числах.
 */
export function validateWords(table: TableData, words: WordSet): Issue[] {
  const issues: Issue[] = [];
  const err = (where: string, message: string) => issues.push({ level: 'error', where, message });
  const warn = (where: string, message: string) => issues.push({ level: 'warn', where, message });

  for (const category of ['noun', 'adj'] as Category[]) {
    const cat = table[category];
    const cells = words[category];

    for (const typeId of Object.keys(cells)) {
      if (!cat.types.some((t) => t.id === typeId)) err(`words.${category}.${typeId}`, 'неизвестный тип');
    }

    for (const type of cat.types) {
      const typeId = type.id;
      const w: DrillWord | undefined = cells[typeId];
      const where = `words.${category}.${typeId}${w ? ` («${w.w}»)` : ''}`;
      if (!w) {
        err(where, 'тип не покрыт словом');
        continue;
      }
      if (!LT_WORD.test(w.w)) err(where, 'слово должно быть строчными литовскими буквами');
      if (!w.ru?.trim()) err(where, 'нет перевода ru');
      for (const caseId of CASE_IDS) {
        if (!hasCase(table, category, caseId)) continue;
        const pair = w.ruCases?.[caseId];
        if (!pair || pair.length !== 2 || pair.some((s) => !s?.trim())) err(where, `нет перевода ruCases.${caseId} [ед., мн.]`);
      }

      try {
        for (const caseId of CASE_IDS) {
          if (!hasCase(table, category, caseId)) continue;
          for (const num of NUMBERS) derive(cat, typeId, caseId, num, w);
        }
        const d = derive(cat, typeId, 'nom', 'sg', w);
        if (d.form !== w.w) err(where, `именительный ед. выводится как «${d.form}», а слово — «${w.w}»`);
        for (const [num, form] of Object.entries(w.form ?? {})) {
          warn(where, `ручная форма ${num}: «${form}» (чередование?) — проверьте вручную`);
        }
        if (w.nomPl !== undefined) warn(where, `ручной именительный мн.: «${w.nomPl}» — проверьте вручную`);
        if (w.pl && !cat.types.some((t) => t.id === w.pl!.type)) {
          err(where, `pl.type «${w.pl.type}» — неизвестный тип`);
        }
        if (w.stem !== undefined) {
          let inferred: string | null = null;
          try {
            inferred = stemOf(cat, typeId, { w: w.w, ru: w.ru }).stem;
          } catch {
            /* основу действительно нельзя вывести — stem нужен */
          }
          if (inferred === w.stem) warn(where, 'stem можно не указывать — он выводится сам');
        }
        if (w.pick !== undefined) {
          const hasChoice = CASE_IDS.some((caseId) =>
            NUMBERS.some((n) => {
              try {
                return parseCell(rawCell(cat, w.pl && n === 'pl' ? w.pl.type : typeId, caseId, n)).length > 1;
              } catch {
                return false;
              }
            }),
          );
          if (!hasChoice) err(where, 'pick задан, а в клетках этого типа нет вариантов окончания');
        }
      } catch (e) {
        err(where, (e as Error).message);
        continue;
      }

      // Тип слова должен совпадать с его концовкой.
      if (category === 'noun' && typeId === 'm-as' && w.w.endsWith('ias')) {
        err(where, 'слова на -ias относятся к типу m-ias (kelias → kelyje)');
      }
      if (category === 'adj' && typeId === 'm-is' && !w.w.endsWith('inis')) {
        err(where, 'в этой колонке таблицы только прилагательные на -inis (medinis → mediniai)');
      }
      if (category === 'adj' && typeId === 'f-e' && !w.w.endsWith('inė')) {
        err(where, 'в этой колонке таблицы только прилагательные на -inė (medinė → medinės)');
      }
    }
  }

  // Одно слово — один тип: сквозные слова не должны повторяться внутри категории.
  for (const category of ['noun', 'adj'] as Category[]) {
    const seen = new Map<string, string>();
    for (const [typeId, w] of Object.entries(words[category])) {
      const prev = seen.get(w.w);
      if (prev) err(`words.${category}`, `слово «${w.w}» стоит и в типе ${prev}, и в ${typeId}`);
      seen.set(w.w, typeId);
    }
  }

  return issues;
}
