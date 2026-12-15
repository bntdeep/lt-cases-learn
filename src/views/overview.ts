import { h } from '../dom';
import { table } from '../data';
import { statsOf } from '../lib/progress';
import { allRows } from '../lib/stats';
import { getTableView, setTableView, type TableView } from '../lib/tableView';
import { renderRefTable } from './refTable';
import { settingsMenu } from './settings';

export function renderOverview(): HTMLElement {
  document.title = 'Литовские падежи — таблица и дриллы';
  const total = statsOf(allRows());

  const wrap = h('div', { class: 'table-wrap fit' });
  const viewBtns = new Map<TableView, HTMLElement>();
  const seg = h('div', { class: 'segmented', role: 'group', 'aria-label': 'Что показывать в таблице' });
  // Всё, что раньше стояло строкой над таблицей, живёт теперь в пустой левой верхней части шапки.
  const hardLink = total.hard > 0 && h('a', { class: 'btn hard-link', href: '#/hard', title: 'Повторить трудные' }, `Трудные: ${total.hard} →`);
  const cornerTools = h('div', { class: 'corner-tools' }, seg, hardLink);
  const draw = () => {
    const view = getTableView();
    wrap.replaceChildren(renderRefTable({ mode: 'full', view, corner: cornerTools }));
    for (const [v, btn] of viewBtns) btn.setAttribute('aria-pressed', String(v === view));
  };
  for (const [v, label, title] of [
    ['endings', 'Окончания', 'Только окончания, как на скане'],
    ['words', 'Слова', 'Сквозные слова целиком: окончание выделено'],
  ] as [TableView, string, string][]) {
    const btn = h('button', { class: 'btn toggle', type: 'button', title }, label);
    // Режимов два, поэтому клик по любому пункту — в том числе по активному — переключает на другой.
    btn.addEventListener('click', () => {
      const refocus = document.activeElement === btn;
      setTableView(getTableView() === 'endings' ? 'words' : 'endings');
      draw(); // таблица перерисована целиком — переключатель переехал в новую шапку и потерял фокус
      if (refocus) btn.focus();
    });
    viewBtns.set(v, btn);
    seg.append(btn);
  }
  draw();

  const pct = (n: number) => `${total.total === 0 ? 0 : (n / total.total) * 100}%`;
  const bar = h('span', { class: 'bar', 'aria-hidden': 'true' }, h('span', { class: 'seg known', style: `width:${pct(total.known)}` }), h('span', { class: 'seg hard', style: `width:${pct(total.hard)}` }));

  return h(
    'main',
    { class: 'page overview' },
    h('h1', { class: 'visually-hidden' }, 'Литовские падежи'),
    // Шестерёнка — вне прокручиваемой обёртки: иначе её выпадающую панель обрежет overflow таблицы.
    h(
      'div',
      { class: 'table-holder' },
      wrap,
      settingsMenu([], () => [
        h('p', null, table.meta.intro),
        h('span', { class: 'overview-stat' }, h('span', null, 'Знаю ', h('b', null, String(total.known)), ` из ${total.total}`), bar),
      ]),
    ),
    h(
      'footer',
      { class: 'page-foot about' },
      h(
        'p',
        { class: 'hint' },
        'Нажмите на строку падежа — откроется страница дрилла: одно и то же слово на каждый тип во всех падежах, вопросы падежа и предлоги. Переключатель «Окончания / Слова» в левом верхнем углу таблицы показывает либо только окончания, либо слова целиком (клик по любому пункту переключает режим). ',
        'Падежи можно переставлять: потяните за название падежа вверх или вниз (с клавиатуры — Alt + ↑/↓ на значке ⋮⋮), порядок запомнится; вернуть исходный можно в настройках ⚙. ',
        'На страницах дриллов отмечайте строки «знаю / не знаю» — трудные соберутся в отдельную колоду. ',
        'Подсвеченные ',
        h('span', { class: 'hw-demo' }, 'предлоги'),
        ' — то, что дописано от руки на скане. ',
        'Знак над буквой — ударение, как в литовских словарях: ´ ` ~ (вид знака — тон слога; главное — где он стоит). Ударения взяты с kirtis.info; если у формы два допустимых ударения, знак не ставится.',
      ),
    ),
  );
}
