import type { Part } from './rows';

/** Знаки ударения в литовском: ´ (tvirtapradis), ` (trumpasis), ~ (tvirtagalis). */
const MARKS = /[̀́̃]/g;

/** Форма без знаков ударения: «bánkas» → «bankas». */
export function plainOf(accented: string): string {
  return accented.normalize('NFD').replace(MARKS, '').normalize('NFC');
}

/** Сколько знаков ударения в форме. */
export function markCount(accented: string): number {
  return accented.normalize('NFD').match(MARKS)?.length ?? 0;
}

/**
 * Ставит знак ударения в слово, разбитое на основу и окончание, не меняя саму разбивку:
 * part = {stem: 'bank', end: 'as'}, accented = 'bánkas' → {stem: 'bánk', end: 'as'}.
 * Если accented не та же форма (или null) — возвращает part как есть.
 */
export function applyStress(part: Part, accented: string | null | undefined): Part {
  if (!accented || plainOf(accented) !== part.stem + part.end) return part;
  const marked = accented.normalize('NFD');
  const stemLen = part.stem.normalize('NFD').length;
  // Позиция знака в форме без знаков (в NFD): всё, что левее знака, минус сами знаки.
  let plainPos = 0;
  let mark = '';
  for (const ch of marked) {
    if (/[̀́̃]/.test(ch)) {
      mark = ch;
      break;
    }
    plainPos++;
  }
  if (!mark) return part;
  const plain = (part.stem + part.end).normalize('NFD');
  const withMark = plain.slice(0, plainPos) + mark + plain.slice(plainPos);
  // Знак относится к букве левее себя: если он сразу за основой, он остаётся в основе.
  const cut = plainPos <= stemLen ? stemLen + 1 : stemLen;
  return { stem: withMark.slice(0, cut).normalize('NFC'), end: withMark.slice(cut).normalize('NFC') };
}
