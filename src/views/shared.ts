import { caseInfo } from '../data';
import { h } from '../dom';
import { getMark, rowKey, setMark, statsOf, type Mark, type Stats } from '../lib/progress';
import type { DrillRow, Part } from '../lib/rows';
import { readFlag, writeFlag } from '../lib/storage';

export const MASK_KEY = 'lt-cases:masked';
export const HIDE_KNOWN_KEY = 'lt-cases:hide-known';

export function part(p: Part) {
  return h('span', { class: 'word' }, p.stem, h('b', { class: 'end' }, p.end));
}

/**
 * Кнопка-переключатель: состояние хранится в localStorage, на root вешается класс.
 * Возвращает кнопку и функцию, которая применяет сохранённое состояние.
 */
export function flagToggle(
  root: HTMLElement,
  opts: { key: string; className: string; on: string; off: string; title?: string; onChange?: (value: boolean) => void },
): HTMLButtonElement {
  let value = readFlag(opts.key, false);
  const btn = h('button', { class: 'btn toggle', type: 'button', title: opts.title });
  const sync = () => {
    btn.textContent = value ? opts.on : opts.off;
    btn.setAttribute('aria-pressed', String(value));
    root.classList.toggle(opts.className, value);
  };
  btn.addEventListener('click', () => {
    value = !value;
    writeFlag(opts.key, value);
    sync();
    opts.onChange?.(value);
  });
  sync();
  return btn;
}

export function concealAll(root: HTMLElement): void {
  root.querySelectorAll('.revealed').forEach((el) => el.classList.remove('revealed'));
}

/** Сводка «знаю / повторить / новые» с полосой прогресса. */
export function progressSummary(): { el: HTMLElement; update: (s: Stats) => void } {
  const known = h('b', null, '0');
  const hard = h('b', null, '0');
  const fresh = h('b', null, '0');
  const barKnown = h('span', { class: 'seg known' });
  const barHard = h('span', { class: 'seg hard' });
  const el = h(
    'div',
    { class: 'progress' },
    h('span', { class: 'stat known' }, 'Знаю ', known),
    h('span', { class: 'stat hard' }, 'Повторить ', hard),
    h('span', { class: 'stat new' }, 'Новые ', fresh),
    h('span', { class: 'bar', 'aria-hidden': 'true' }, barKnown, barHard),
  );
  const update = (s: Stats) => {
    known.textContent = String(s.known);
    hard.textContent = String(s.hard);
    fresh.textContent = String(s.fresh);
    const pct = (n: number) => `${s.total === 0 ? 0 : (n / s.total) * 100}%`;
    barKnown.style.width = pct(s.known);
    barHard.style.width = pct(s.hard);
  };
  return { el, update };
}

export interface DrillTableOptions {
  rows: DrillRow[];
  root: HTMLElement;
  leftHead: string;
  rightHead: string;
  /** Добавить колонку «Падеж» (страница трудных строк). */
  showCase?: boolean;
  /** Вызывается после каждой отметки «знаю / не знаю». */
  onMark: () => void;
  onHover?: (row: DrillRow | null) => void;
}

/** Таблица дрилла: слово → форма падежа → тип → перевод → отметки. Нумерация — CSS-счётчиком, чтобы скрытые строки не оставляли дыр. */
export function drillTable(opts: DrillTableOptions): HTMLElement {
  const { rows, root } = opts;

  const body = h(
    'tbody',
    null,
    rows.map((r) => {
      const key = rowKey(r);

      const formBtn = h('button', { class: 'reveal', type: 'button' }, part(r.right));
      const formCell = h('td', { class: 'form' }, formBtn);
      formBtn.addEventListener('click', () => {
        if (root.classList.contains('masked')) formCell.classList.toggle('revealed');
      });

      const markBtn = (mark: Mark, symbol: string, label: string) =>
        h('button', { class: `mark-btn ${mark}`, type: 'button', title: label, 'aria-label': label, 'aria-pressed': 'false' }, symbol, h('span', { class: 'lbl' }, ` ${label}`));
      const knownBtn = markBtn('known', '✓', 'знаю');
      const hardBtn = markBtn('hard', '✗', 'не знаю');

      const tr = h(
        'tr',
        { class: `drill g-${r.gender}`, 'data-col': `${r.category}:${r.typeId}` },
        h('td', { class: 'idx' }),
        opts.showCase && h('td', { class: 'casecol' }, caseInfo(r.caseId).lt),
        h('td', { class: 'nomcell' }, r.left ? part(r.left) : h('span', { class: 'dash' }, '—')),
        formCell,
        h('td', { class: 'type' }, h('span', { class: `tag g-${r.gender}`, title: r.typeLabel }, h('span', { class: 'gw' }, `${r.genderRu} `), r.endingLabel)),
        h('td', { class: 'tr' }, r.ru),
        h('td', { class: 'marks' }, knownBtn, hardBtn),
      );

      const apply = () => {
        const m = getMark(key);
        tr.classList.toggle('known', m === 'known');
        tr.classList.toggle('hard', m === 'hard');
        knownBtn.setAttribute('aria-pressed', String(m === 'known'));
        hardBtn.setAttribute('aria-pressed', String(m === 'hard'));
      };
      const toggleMark = (mark: Mark) => () => {
        setMark(key, getMark(key) === mark ? null : mark);
        apply();
        opts.onMark();
      };
      knownBtn.addEventListener('click', toggleMark('known'));
      hardBtn.addEventListener('click', toggleMark('hard'));
      apply();

      if (opts.onHover) {
        const hover = opts.onHover;
        tr.addEventListener('mouseenter', () => hover(r));
        tr.addEventListener('mouseleave', () => hover(null));
        tr.addEventListener('focusin', () => hover(r));
        tr.addEventListener('focusout', () => hover(null));
      }
      return tr;
    }),
  );

  return h(
    'table',
    { class: 'drill-table' },
    h(
      'thead',
      null,
      h(
        'tr',
        null,
        h('th', { class: 'idx' }, '#'),
        opts.showCase && h('th', null, 'Падеж'),
        h('th', null, opts.leftHead),
        h('th', null, opts.rightHead),
        h('th', null, 'Тип'),
        h('th', null, 'Перевод'),
        h('th', { class: 'marks-head' }, 'Знаю?'),
      ),
    ),
    body,
  );
}

/** Статистика по строкам, которые сейчас показаны на странице. */
export function statsFor(rows: DrillRow[]): Stats {
  return statsOf(rows);
}
