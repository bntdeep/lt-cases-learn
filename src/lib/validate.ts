import type { Category, CaseId, DrillFile, DrillWord, TableData } from '../types';
import { CASE_IDS } from '../types';
import { derive, parseCell, rawCell, stemOf } from './endings';
import { NUMBERS } from './rows';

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

/**
 * Проверка данных дриллов. Ошибка = приложение научит неправильному литовскому или клетка пуста.
 * Предупреждение = допустимое отступление (повтор слова в «бедном» типе, ручная форма).
 *
 * Правило: на тип в каждом падеже ровно одно слово (оно стоит и в ед., и во мн. числе);
 * между падежами слова одного типа не повторяются, кроме типов из limitedPool.
 */
export function validateDrills(
  table: TableData,
  drills: Partial<Record<CaseId, DrillFile>>,
  limitedPool: Record<string, string>,
): Issue[] {
  const issues: Issue[] = [];
  const err = (where: string, message: string) => issues.push({ level: 'error', where, message });
  const warn = (where: string, message: string) => issues.push({ level: 'warn', where, message });

  const used = new Map<string, { caseId: CaseId; w: string }[]>();

  for (const caseId of CASE_IDS) {
    const file = drills[caseId];
    if (!file) {
      err(`drills/${caseId}`, 'нет файла дриллов');
      continue;
    }
    const caseInfo = table.cases.find((c) => c.id === caseId);
    if (!caseInfo) {
      err(`drills/${caseId}`, 'падежа нет в table.json');
      continue;
    }
    if (!file.intro?.trim()) err(`drills/${caseId}`, 'пустое intro');

    for (const category of ['noun', 'adj'] as Category[]) {
      const cat = table[category];
      const expected = category === 'noun' || caseInfo.adjQuestions !== null;
      const cells = category === 'noun' ? file.noun : file.adj;

      if (!expected) {
        if (cells && Object.keys(cells).length > 0) {
          err(`drills/${caseId}.${category}`, 'у прилагательных нет такого падежа в таблице');
        }
        continue;
      }
      if (!cells) {
        err(`drills/${caseId}.${category}`, 'нет раздела');
        continue;
      }

      for (const typeId of Object.keys(cells)) {
        if (!cat.types.some((t) => t.id === typeId)) {
          err(`drills/${caseId}.${category}.${typeId}`, 'неизвестный тип');
        }
      }

      for (const type of cat.types) {
        const typeId = type.id;
        const w: DrillWord | undefined = cells[typeId];
        const where = `drills/${caseId}.${category}.${typeId}${w ? ` («${w.w}»)` : ''}`;
        if (!w) {
          err(where, 'тип не покрыт словом');
          continue;
        }
        if (!LT_WORD.test(w.w)) err(where, 'слово должно быть строчными литовскими буквами');
        if (!w.ru?.trim()) err(where, 'нет перевода ru');

        try {
          for (const num of NUMBERS) derive(cat, typeId, caseId, num, w);
          if (caseId === 'nom') {
            const d = derive(cat, typeId, 'nom', 'sg', w);
            if (d.form !== w.w) err(where, `именительный ед. выводится как «${d.form}», а слово — «${w.w}»`);
          }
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
            const hasChoice = NUMBERS.some((n) => parseCell(rawCell(cat, w.pl && n === 'pl' ? w.pl.type : typeId, caseId, n)).length > 1);
            if (!hasChoice) err(where, 'pick задан, а в клетках этого падежа нет вариантов окончания');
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

        const key = `${category}:${typeId}`;
        used.set(key, [...(used.get(key) ?? []), { caseId, w: w.w }]);
      }
    }
  }

  // Слово одного типа не повторяется между падежами (кроме «бедных» типов).
  for (const [key, list] of used) {
    const byWord = new Map<string, CaseId[]>();
    for (const { caseId, w } of list) byWord.set(w, [...(byWord.get(w) ?? []), caseId]);
    for (const [w, cases] of byWord) {
      if (cases.length < 2) continue;
      const msg = `слово «${w}» повторяется в падежах: ${cases.join(', ')}`;
      const reason = limitedPool[key];
      if (reason) warn(key, `${msg} (допустимо: ${reason})`);
      else err(key, msg);
    }
  }

  return issues;
}
