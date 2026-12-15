import { h } from '../dom';
import { table, words } from '../data';
import { buildRow } from '../lib/rows';
import type { TableView } from '../lib/tableView';
import { caseStats } from '../lib/stats';
import { orderedCases, setCaseOrder } from '../lib/caseOrder';
import { caseHref } from '../router';
import { enableReorder } from './dragReorder';
import type { Category, CaseInfo, NumberId, TypeInfo } from '../types';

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

/** Словарная форма слова типа — с ударением, как в строках дрилла. */
function lemmaOf(category: Category, typeId: string): string | undefined {
  const w = words[category][typeId];
  if (!w) return undefined;
  const p = buildRow(table, category, 'nom', typeId, 'sg', w).right;
  return p.stem + p.end;
}

function colClass(col: Col): string {
  return `${col.groupStart ? 'gs ' : ''}${col.catStart ? 'cs ' : ''}g-${col.type.gender}`;
}

function endingCells(info: CaseInfo, num: NumberId, cols: Col[], view: TableView) {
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
    const word = words[col.category][col.type.id];
    if (view === 'words' && word) {
      const f = buildRow(table, col.category, info.id, col.type.id, num, word).right;
      cells.push(h('td', { class: `${colClass(col)} wordcell`, 'data-col': col.key }, f.stem, h('b', { class: 'end' }, f.end)));
    } else {
      cells.push(h('td', { class: colClass(col), 'data-col': col.key }, cell));
    }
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
  /** full — все падежи, только окончания (главный экран); single — только строки одного падежа. */
  mode: 'full' | 'single';
  caseId?: CaseInfo['id'];
  /** full: окончания или слова целиком. */
  view?: TableView;
  /** full: элемент в левом верхнем углу шапки (переключатель режима). */
  corner?: Node;
  /** full: вызывается, когда пользователь переставил падежи (новый порядок id). */
  onReorder?: (ids: string[]) => void;
}

export function renderRefTable({ mode, caseId, view = 'endings', corner, onReorder }: RefTableOptions): HTMLElement {
  const cols = columns();
  const full = mode === 'full';
  const showWords = full && view === 'words';

  const head = h(
    'thead',
    null,
    h(
      'tr',
      null,
      h(
        'th',
        { class: 'corner', rowspan: 3, colspan: full ? 2 : 1 },
        full && corner,
        full ? ['Linksnis', h('br'), h('span', { class: 'ru-sub' }, 'Падеж')] : 'Число',
      ),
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
          showWords
            ? h('span', { class: 'ex word', title: words[col.category][col.type.id]?.ru }, lemmaOf(col.category, col.type.id))
            : col.type.example && h('span', { class: 'ex' }, col.type.example.lt),
        ),
      ),
    ),
  );

  const numberCell = (num: NumberId) => {
    const n = table.numbers.find((x) => x.id === num);
    return h('td', { class: 'num', title: n ? `${n.ru} ${n.lt}` : undefined }, n?.short ?? num);
  };

  const bodies = (full ? orderedCases() : table.cases)
    .filter((c) => full || c.id === caseId)
    .map((info) => {
      const href = caseHref(info.id);
      const rowAttrs = (num?: NumberId) => (full ? { 'data-href': caseHref(info.id, num) } : {});
      const rows: HTMLElement[] = [];

      const casecell = () =>
        h(
          'td',
          { class: 'casecell', rowspan: 2, title: 'Потяните вверх или вниз, чтобы переставить падеж' },
          h('span', { class: 'grip', role: 'button', tabindex: 0, 'aria-label': `Переставить падеж ${info.lt} (Alt + стрелки вверх/вниз)` }, '⋮⋮'),
          h('a', { class: 'case-link', href }, h('span', { class: 'lt-name' }, info.lt), h('span', { class: 'ru-sub' }, info.ru)),
          progressChip(info.id),
        );
      for (const num of ['sg', 'pl'] as NumberId[]) {
        rows.push(
          h(
            'tr',
            { class: `ending-row ${num}`, ...rowAttrs(num) },
            full && num === 'sg' && casecell(),
            numberCell(num),
            endingCells(info, num, cols, full ? view : 'endings'),
          ),
        );
      }
      return h('tbody', { class: 'case', 'data-case': info.id, 'data-id': info.id }, rows);
    });

  const el = h('table', { class: `ref ${full ? 'ref-full' : 'ref-single'}${showWords ? ' ref-words' : ''}` }, head, bodies);

  if (full) {
    el.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('a, .grip')) return; // у ссылки свой переход, ручка только для перетаскивания
      const href = target.closest<HTMLElement>('tr[data-href]')?.dataset.href;
      if (href) location.hash = href;
    });
    // Наведение мышью на ячейку/заголовок подсвечивает весь столбец типа (как строка подсвечивается целиком).
    let hlKey: string | null = null;
    const setHl = (key: string | null) => {
      if (key === hlKey) return;
      hlKey = key;
      highlightColumn(el, key);
    };
    el.addEventListener('mouseover', (e) => setHl((e.target as HTMLElement).closest<HTMLElement>('[data-col]')?.dataset.col ?? null));
    el.addEventListener('mouseleave', () => setHl(null));
    // Колонка «ед./мн.» закреплена справа от колонки падежей: её отступ = реальная ширина колонки падежей.
    const caseCell = el.querySelector<HTMLElement>('.casecell');
    if (caseCell && typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => el.style.setProperty('--case-col', `${caseCell.offsetWidth}px`)).observe(caseCell);
    }
    enableReorder({
      root: el,
      item: 'tbody.case',
      handle: '.casecell',
      touchHandle: '.grip',
      onChange: (ids) => {
        setCaseOrder(ids);
        onReorder?.(ids);
      },
    });
  }
  return el;
}

/** Подсветить колонку типа (для связи строки дрилла с эталонной таблицей). */
export function highlightColumn(root: HTMLElement, key: string | null): void {
  root.querySelectorAll('.hl').forEach((el) => el.classList.remove('hl'));
  if (key) root.querySelectorAll(`[data-col="${key}"]`).forEach((el) => el.classList.add('hl'));
}
