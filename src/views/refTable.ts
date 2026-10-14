import { h } from '../dom';
import { table } from '../data';
import { caseStats } from '../lib/stats';
import { caseHref } from '../router';
import type { Category, CaseInfo, NumberId, Question, TypeInfo } from '../types';

interface Col {
  category: Category;
  type: TypeInfo;
  key: string;
  /** Первая колонка группы (род) — рисуем разделитель. */
  groupStart: boolean;
  /** Первая колонка категории (существительные/прилагательные) — разделитель потолще. */
  catStart: boolean;
}

const CATEGORIES: Category[] = ['noun', 'adj'];

function columns(): Col[] {
  const cols: Col[] = [];
  for (const category of CATEGORIES) {
    const types = table[category].types;
    types.forEach((type, i) => {
      cols.push({
        category,
        type,
        key: `${category}:${type.id}`,
        groupStart: i === 0 || types[i - 1]?.gender !== type.gender,
        catStart: i === 0,
      });
    });
  }
  return cols;
}

const q = (x: Question) => [h('b', null, x.ru), ' ', h('span', { class: 'lt' }, x.lt)];

function colClass(col: Col): string {
  return `${col.groupStart ? 'gs ' : ''}${col.catStart ? 'cs ' : ''}g-${col.type.gender}`;
}

function bandCells(info: CaseInfo) {
  const prepositions = info.prepositions.map((p) =>
    h(
      'span',
      { class: `prep${p.handwritten ? ' hw' : ''}`, title: p.handwritten ? 'Дописано от руки на скане' : undefined },
      h('b', null, p.lt),
      ' ',
      p.ru,
    ),
  );
  const noun = h(
    'td',
    { class: 'band', colspan: 11 },
    h('div', { class: 'band-q' }, q(info.question)),
    prepositions.length > 0 && h('div', { class: 'preps' }, prepositions),
  );
  if (!info.adjQuestions) return [noun, h('td', { class: 'band none', colspan: 6 }, '—')];
  return [
    noun,
    h('td', { class: 'band cs g-m', colspan: 3 }, q(info.adjQuestions.m)),
    h('td', { class: 'band gs g-f', colspan: 3 }, q(info.adjQuestions.f)),
  ];
}

function endingCells(info: CaseInfo, num: NumberId, cols: Col[]) {
  const cells: HTMLElement[] = [];
  for (const col of cols) {
    const cell = table[col.category].endings[info.id]?.[num]?.[table[col.category].types.indexOf(col.type)];
    if (cell === undefined) {
      // У прилагательных нет звательного падежа — на скане область пустая.
      if (col.type.id === table.adj.types[0]?.id && col.category === 'adj') {
        cells.push(h('td', { class: 'none cs', colspan: 6 }, '—'));
      }
      continue;
    }
    cells.push(h('td', { class: colClass(col), 'data-col': col.key }, cell));
  }
  return cells;
}

/** «знаю 5/32» под названием падежа на главной; пусто, пока ничего не отмечено. */
function progressChip(id: CaseInfo['id']) {
  const s = caseStats(id);
  if (s.total === 0 || s.known + s.hard === 0) return null;
  return h(
    'span',
    { class: 'prog', title: `Знаю ${s.known}, повторить ${s.hard}, новые ${s.fresh}` },
    h('span', { class: 'k' }, `✓ ${s.known}`),
    s.hard > 0 && h('span', { class: 'hd' }, `✗ ${s.hard}`),
    h('span', { class: 'of' }, `/ ${s.total}`),
  );
}

export interface RefTableOptions {
  /** full — все падежи с вопросами и предлогами (главный экран); single — только строки одного падежа. */
  mode: 'full' | 'single';
  caseId?: CaseInfo['id'];
}

export function renderRefTable({ mode, caseId }: RefTableOptions): HTMLElement {
  const cols = columns();
  const full = mode === 'full';

  const head = h(
    'thead',
    null,
    h(
      'tr',
      null,
      h('th', { class: 'corner', rowspan: 3, colspan: full ? 2 : 1 }, full ? ['Падеж', h('br'), h('span', { class: 'lt' }, 'Linksnis')] : 'Число'),
      CATEGORIES.map((c) =>
        h(
          'th',
          { class: `cat${c === 'adj' ? ' cs' : ''}`, colspan: table[c].types.length },
          table[c].title.ru,
          ' ',
          h('span', { class: 'lt' }, table[c].title.lt),
        ),
      ),
    ),
    h(
      'tr',
      null,
      CATEGORIES.flatMap((c) =>
        table[c].genders.map((g) =>
          h(
            'th',
            {
              class: `gender g-${g.id}${g.id === 'm' && c === 'adj' ? ' cs' : ''}${g.id === 'f' ? ' gs' : ''}`,
              colspan: table[c].types.filter((t) => t.gender === g.id).length,
            },
            g.ru,
            ' ',
            h('span', { class: 'lt' }, g.lt),
          ),
        ),
      ),
    ),
    h(
      'tr',
      null,
      cols.map((col) =>
        h(
          'th',
          {
            class: `type ${colClass(col)}`,
            'data-col': col.key,
            title: [col.type.example && `${col.type.example.lt} — ${col.type.example.ru}`, col.type.hint]
              .filter(Boolean)
              .join('; ') || undefined,
          },
          h('span', { class: 'lbl' }, col.type.label),
          col.type.example && h('span', { class: 'ex' }, col.type.example.lt),
        ),
      ),
    ),
  );

  const numberCell = (num: NumberId) => {
    const n = table.numbers.find((x) => x.id === num);
    return h('td', { class: 'num', title: n ? `${n.ru} ${n.lt}` : undefined }, n?.short ?? num);
  };

  const bodies = table.cases
    .filter((c) => full || c.id === caseId)
    .map((info) => {
      const href = caseHref(info.id);
      const rowAttrs = (num?: NumberId) => (full ? { 'data-href': caseHref(info.id, num) } : {});
      const rows: HTMLElement[] = [];

      if (full) {
        rows.push(
          h(
            'tr',
            { class: 'band-row', ...rowAttrs() },
            h(
              'td',
              { class: 'casecell', rowspan: 3 },
              h('a', { class: 'case-link', href }, h('span', { class: 'ru' }, info.ru), h('span', { class: 'lt' }, info.lt)),
              h('span', { class: 'go' }, 'дрилл →'),
              progressChip(info.id),
            ),
            bandCells(info),
          ),
        );
      }
      for (const num of ['sg', 'pl'] as NumberId[]) {
        rows.push(h('tr', { class: `ending-row ${num}`, ...rowAttrs(num) }, numberCell(num), endingCells(info, num, cols)));
      }
      return h('tbody', { class: 'case', 'data-case': info.id }, rows);
    });

  const el = h('table', { class: `ref ${full ? 'ref-full' : 'ref-single'}` }, head, bodies);

  if (full) {
    el.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('a')) return; // у ссылки свой переход
      const href = target.closest<HTMLElement>('tr[data-href]')?.dataset.href;
      if (href) location.hash = href;
    });
  }
  return el;
}

/** Подсветить колонку типа (для связи строки дрилла с эталонной таблицей). */
export function highlightColumn(root: HTMLElement, key: string | null): void {
  root.querySelectorAll('.hl').forEach((el) => el.classList.remove('hl'));
  if (key) root.querySelectorAll(`[data-col="${key}"]`).forEach((el) => el.classList.add('hl'));
}
