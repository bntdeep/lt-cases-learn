import type { CaseId, CategoryTable, DrillWord, NumberId } from '../types';

/**
 * Клетка таблицы → варианты окончания: «-ių/-ų» и «-i, -y» дают по два.
 */
export function parseCell(cell: string): string[] {
  return cell
    .split(/\s*[,/]\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** «(i)» в окончании: -(i)os = -os у твёрдой основы и -ios у мягкой. */
export function hasSoftVariant(option: string): boolean {
  return option.includes('(i)');
}

/** «-en-ys» → «enys», «-(i)os» → «ios»/«os», «-uo*» → «uo». */
export function resolveEnding(option: string, soft: boolean): string {
  return option
    .replace(/^-/, '')
    .replace(/\*$/, '')
    .replace('(i)', soft ? 'i' : '')
    .replace(/-/g, '');
}

export interface StemInfo {
  stem: string;
  /** Мягкий вариант «(i)»: viešnia, žalias. */
  soft: boolean;
}

/** Основа слова: отрезаем окончание именительного ед. числа его типа. null — не подошло. */
export function inferStem(word: string, nomSgCell: string): StemInfo | null {
  const candidates: { ending: string; soft: boolean }[] = [];
  for (const opt of parseCell(nomSgCell)) {
    if (hasSoftVariant(opt)) {
      candidates.push({ ending: resolveEnding(opt, true), soft: true });
    }
    candidates.push({ ending: resolveEnding(opt, false), soft: false });
  }
  candidates.sort((a, b) => b.ending.length - a.ending.length);
  for (const c of candidates) {
    if (word.length > c.ending.length && word.endsWith(c.ending)) {
      return { stem: word.slice(0, word.length - c.ending.length), soft: c.soft };
    }
  }
  return null;
}

export interface Derived {
  stem: string;
  ending: string;
  form: string;
  soft: boolean;
}

export function typeIndex(cat: CategoryTable, typeId: string): number {
  const idx = cat.types.findIndex((t) => t.id === typeId);
  if (idx < 0) throw new Error(`Неизвестный тип «${typeId}»`);
  return idx;
}

export function rawCell(cat: CategoryTable, typeId: string, caseId: CaseId, num: NumberId): string {
  const cell = cat.endings[caseId]?.[num]?.[typeIndex(cat, typeId)];
  if (cell === undefined) throw new Error(`В таблице нет окончания: ${typeId} ${caseId}.${num}`);
  return cell;
}

export function stemOf(cat: CategoryTable, typeId: string, w: DrillWord): StemInfo {
  const nomCell = rawCell(cat, typeId, 'nom', 'sg');
  if (w.stem !== undefined) {
    const soft = parseCell(nomCell).some(hasSoftVariant) && w.w.startsWith(`${w.stem}i`);
    return { stem: w.stem, soft };
  }
  const inferred = inferStem(w.w, nomCell);
  if (!inferred) {
    throw new Error(`«${w.w}» не оканчивается на окончание типа ${typeId} (${nomCell}) — задайте stem`);
  }
  return inferred;
}

/** Форма слова в клетке (падеж × число): основа + окончание из таблицы. */
export function derive(
  cat: CategoryTable,
  typeId: string,
  caseId: CaseId,
  num: NumberId,
  w: DrillWord,
): Derived {
  // vaisius: ед. по типу -us, мн. по типу -ias с основой vais.
  const plural = num === 'pl' && w.pl !== undefined;
  const endType = plural ? w.pl!.type : typeId;
  const { stem, soft } = plural ? { stem: w.pl!.stem, soft: false } : stemOf(cat, typeId, w);

  const options = parseCell(rawCell(cat, endType, caseId, num));
  const opt = options[options.length > 1 ? (w.pick ?? 0) : 0];
  if (opt === undefined) {
    throw new Error(`«${w.w}»: pick=${w.pick} вне диапазона для клетки «${options.join(', ')}»`);
  }
  const ending = resolveEnding(opt, soft);
  return { stem, ending, form: w.form?.[num] ?? stem + ending, soft };
}

/** Разбить форму на неизменяемую часть и «хвост» для подсветки. */
export function splitForm(stem: string, form: string): { stem: string; end: string } {
  let i = 0;
  const max = Math.min(stem.length, form.length);
  while (i < max && stem[i] === form[i]) i++;
  return { stem: form.slice(0, i), end: form.slice(i) };
}
