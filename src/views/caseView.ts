import { h } from '../dom';
import { caseInfo, caseOrder, drills, table } from '../data';
import { getMark, clearCase, rowKey } from '../lib/progress';
import type { DrillRow } from '../lib/rows';
import { rowsOfCase } from '../lib/stats';
import { caseHref, type Route } from '../router';
import type { Category, CaseId, NumberId } from '../types';
import { highlightColumn, renderRefTable } from './refTable';
import { rerender, settingsMenu } from './settings';
import { HIDE_KNOWN_KEY, MASK_KEY, concealAll, drillTable, flagToggle, progressSummary, statsFor } from './shared';

const SHORT_RU: Record<CaseId, string> = {
  nom: 'Им.',
  gen: 'Род.',
  dat: 'Дат.',
  acc: 'Вин.',
  ins: 'Тв.',
  loc: 'Пр.',
  voc: 'Зв.',
};

const SECTION_TITLE: Record<Category, string> = { noun: 'Существительные', adj: 'Прилагательные' };
const NUMBER_TITLE: Record<NumberId, string> = { sg: 'единственное число', pl: 'множественное число' };

const firstQuestion = (lt: string) => lt.split(/\s+/)[0]?.toLowerCase() ?? lt;

export function renderCase(route: Extract<Route, { name: 'case' }>): HTMLElement {
  const info = caseInfo(route.id);
  const rows = rowsOfCase(route.id);
  const nomInfo = caseInfo('nom');
  const isNom = route.id === 'nom';

  document.title = `${info.lt} — дриллы`;

  const root = h('main', { class: 'page case' });

  // ── верхняя панель ────────────────────────────────────────────
  const maskToggle = flagToggle(root, {
    key: MASK_KEY,
    className: 'masked',
    on: 'Режим проверки: вкл',
    off: 'Режим проверки: выкл',
    title: 'Размыть формы падежа: вспомните и нажмите на форму, чтобы открыть',
    onChange: () => concealAll(root),
  });
  const resetBtn = h('button', { class: 'btn ghost reset-mask', type: 'button', title: 'Снова закрыть все формы' }, 'Закрыть снова');
  resetBtn.addEventListener('click', () => concealAll(root));
  const hideKnownToggle = flagToggle(root, {
    key: HIDE_KNOWN_KEY,
    className: 'hide-known',
    on: 'Выученные скрыты',
    off: 'Скрыть выученные',
    title: 'Показывать только новые и трудные строки',
    onChange: () => refresh(),
  });

  const pills = caseOrder.map((id) =>
    h(
      'a',
      { class: `pill${id === route.id ? ' active' : ''}`, href: caseHref(id), 'aria-current': id === route.id ? 'page' : null },
      h('span', { class: 'lt' }, caseInfo(id).lt),
      h('span', { class: 'ru' }, SHORT_RU[id]),
    ),
  );

  const gear = settingsMenu([
    {
      label: `Сбросить отметки: ${info.lt}`,
      hint: 'Снять «знаю / не знаю» только в этом падеже',
      danger: true,
      disabled: () => {
        const s = statsFor(rows);
        return s.known + s.hard === 0;
      },
      run: () => {
        if (!confirm(`Сбросить все отметки «знаю / не знаю» для падежа ${info.lt}?`)) return;
        clearCase(route.id);
        rerender();
      },
    },
  ]);

  const topbar = h(
    'nav',
    { class: 'topbar' },
    h('a', { class: 'back', href: '#/' }, '← Таблица'),
    h('div', { class: 'pills' }, pills),
    h('div', { class: 'tools' }, resetBtn, hideKnownToggle, maskToggle),
    gear,
  );

  // ── шапка падежа ──────────────────────────────────────────────
  const adjQ = info.adjQuestions;
  const intro = drills[route.id]?.intro ?? null;
  const hero = h(
    'header',
    { class: 'hero' },
    h('h1', null, h('span', { class: 'lt' }, info.lt), h('span', { class: 'ru' }, info.ru)),
    intro && h('p', { class: 'intro' }, intro),
    h(
      'div',
      { class: 'qline' },
      h('span', { class: 'chip q' }, h('b', null, info.question.ru), ' ', info.question.lt),
      adjQ && h('span', { class: 'chip g-m' }, 'прил. муж.: ', h('b', null, adjQ.m.ru), ' ', adjQ.m.lt),
      adjQ && h('span', { class: 'chip g-f' }, 'прил. жен.: ', h('b', null, adjQ.f.ru), ' ', adjQ.f.lt),
    ),
    info.prepositions.length > 0 &&
      h(
        'div',
        { class: 'preps big' },
        h('span', { class: 'preps-label' }, 'Предлоги с этим падежом:'),
        info.prepositions.map((p) =>
          h('span', { class: `prep${p.handwritten ? ' hw' : ''}`, title: p.handwritten ? 'Дописано от руки на скане' : undefined }, h('b', null, p.lt), ' ', p.ru),
        ),
      ),
    h('p', { class: 'stress-note' }, 'Знак над буквой — ударение, как в литовских словарях: ´ ` ~ (вид знака — тон слога; главное — где он стоит). Ударения взяты с kirtis.info; если у формы два допустимых ударения, знак не ставится.'),
  );

  // ── прогресс ──────────────────────────────────────────────────
  const summary = progressSummary();
  const progressBlock = h('div', { class: 'progress-row' }, summary.el);

  // ── эталонные окончания этого падежа ──────────────────────────
  const refTable = renderRefTable({ mode: 'single', caseId: route.id });
  const reference = h('section', { class: 'block' }, h('h2', null, 'Эталонные окончания'), h('div', { class: 'table-wrap' }, refTable));

  // ── таблицы дрилла ────────────────────────────────────────────
  const leftHead = isNom ? 'Словарная форма (ед.)' : `${nomInfo.lt} (${firstQuestion(nomInfo.question.lt)})`;
  const rightHead = `${info.lt} (${firstQuestion(info.question.lt)})`;

  const sections: { id: string; category: Category; num: NumberId; list: DrillRow[] }[] = [];
  for (const category of ['noun', 'adj'] as Category[]) {
    for (const num of ['sg', 'pl'] as NumberId[]) {
      const list = rows.filter((r) => r.category === category && r.num === num);
      if (list.length > 0) sections.push({ id: `${category}-${num}`, category, num, list });
    }
  }

  const sectionEls = sections.map(({ id, category, num, list }) =>
    h(
      'section',
      { class: 'block drill-block', id, 'data-keys': list.map(rowKey).join('|') },
      h('h2', null, `${SECTION_TITLE[category]} · ${NUMBER_TITLE[num]}`, h('span', { class: 'count' }, `${list.length}`)),
      h(
        'div',
        { class: 'table-wrap' },
        drillTable({
          rows: list,
          root,
          leftHead,
          rightHead,
          onMark: () => refresh(),
          onHover: (r) => highlightColumn(refTable, r ? `${r.category}:${r.typeId}` : null),
        }),
        h('p', { class: 'all-done' }, 'Все строки этого блока выучены ✓ Нажмите «Выученные скрыты», чтобы показать их снова.'),
      ),
    ),
  );

  const jump = h(
    'div',
    { class: 'jump' },
    sections.map(({ id, category, num }) =>
      h(
        'button',
        { class: 'chip btn-chip', type: 'button', onclick: () => root.querySelector(`#${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) },
        `${category === 'noun' ? 'Сущ.' : 'Прил.'} ${table.numbers.find((n) => n.id === num)?.short}`,
      ),
    ),
  );

  /** Пересчитать сводку и пустые блоки (когда все строки блока скрыты как выученные). */
  function refresh(): void {
    summary.update(statsFor(rows));
    const hideKnown = root.classList.contains('hide-known');
    for (const el of sectionEls) {
      const keys = (el.dataset.keys ?? '').split('|');
      const allKnown = keys.length > 0 && keys.every((k) => getMark(k) === 'known');
      el.classList.toggle('done', hideKnown && allKnown);
    }
  }

  // ── соседние падежи ───────────────────────────────────────────
  const idx = caseOrder.indexOf(route.id);
  const prev = idx > 0 ? caseOrder[idx - 1] : undefined;
  const next = idx < caseOrder.length - 1 ? caseOrder[idx + 1] : undefined;
  const pager = h(
    'footer',
    { class: 'pager' },
    prev ? h('a', { href: caseHref(prev) }, `← ${caseInfo(prev).lt}`) : h('span'),
    next ? h('a', { href: caseHref(next) }, `${caseInfo(next).lt} →`) : h('span'),
  );

  root.append(
    topbar,
    hero,
    rows.length > 0 ? progressBlock : '',
    reference,
    sections.length > 0 ? jump : h('p', { class: 'empty' }, 'Для этого падежа ещё нет дриллов.'),
    ...sectionEls,
    pager,
  );
  refresh();
  return root;
}
