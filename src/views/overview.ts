import { h } from '../dom';
import { table } from '../data';
import { statsOf } from '../lib/progress';
import { allRows } from '../lib/stats';
import { renderRefTable } from './refTable';

export function renderOverview(): HTMLElement {
  document.title = 'Литовские падежи — таблица и дриллы';
  const total = statsOf(allRows());

  return h(
    'main',
    { class: 'page overview' },
    h(
      'header',
      { class: 'page-head' },
      h('h1', null, 'Литовские падежи'),
      h('p', { class: 'lead' }, table.meta.intro),
      h(
        'p',
        { class: 'hint' },
        'Нажмите на строку падежа — откроется страница дрилла: по одному слову на каждое окончание. ',
        'Подсвеченные ',
        h('span', { class: 'hw-demo' }, 'предлоги'),
        ' — то, что дописано от руки на скане.',
      ),
    ),
    h(
      'div',
      { class: 'overview-bar' },
      h('span', { class: 'stat known' }, 'Знаю ', h('b', null, String(total.known)), ` из ${total.total}`),
      total.hard > 0
        ? h('a', { class: 'btn toggle hard-link', href: '#/hard' }, `Повторить трудные: ${total.hard} →`)
        : h('span', { class: 'hint' }, 'Отмечайте строки «знаю / не знаю» на страницах дриллов — трудные соберутся в отдельную колоду.'),
    ),
    h('div', { class: 'table-wrap' }, renderRefTable({ mode: 'full' })),
  );
}
