import { h } from '../dom';
import { caseInfo } from '../data';
import { getMark, rowKey } from '../lib/progress';
import { allRows } from '../lib/stats';
import type { DrillRow } from '../lib/rows';
import { settingsMenu } from './settings';
import { MASK_KEY, concealAll, drillTable, flagToggle } from './shared';

/** «Трудные»: все строки с отметкой «не знаю» из всех падежей — колода для повторения. */
export function renderHard(): HTMLElement {
  document.title = 'Трудные строки — дриллы';

  const root = h('main', { class: 'page case hard-page' });
  const hardRows: DrillRow[] = allRows().filter((r) => getMark(rowKey(r)) === 'hard');

  const maskToggle = flagToggle(root, {
    key: MASK_KEY,
    className: 'masked',
    on: 'Режим проверки: вкл',
    off: 'Режим проверки: выкл',
    title: 'Размыть формы падежа: вспомните и нажмите на форму, чтобы открыть',
    onChange: () => concealAll(root),
  });
  const resetBtn = h('button', { class: 'btn ghost reset-mask', type: 'button' }, 'Закрыть снова');
  resetBtn.addEventListener('click', () => concealAll(root));

  const counter = h('span', { class: 'count' }, String(hardRows.length));
  const empty = h('p', { class: 'empty-hard' }, 'Трудных строк нет. Нажимайте «✗ не знаю» на страницах падежей — строки попадут сюда.');
  const holder = h('div', { class: 'table-wrap' });

  const stillHard = () => hardRows.filter((r) => getMark(rowKey(r)) === 'hard').length;
  const refresh = () => {
    const n = stillHard();
    counter.textContent = String(n);
    root.classList.toggle('no-hard', n === 0);
  };

  const render = (rows: DrillRow[]) => {
    holder.replaceChildren(
      drillTable({ rows, root, showCase: true, leftHead: 'Именительный', rightHead: 'Форма падежа', onMark: refresh }),
    );
    refresh();
  };

  const shuffleBtn = h('button', { class: 'btn', type: 'button', title: 'Перемешать порядок строк' }, 'Перемешать');
  shuffleBtn.addEventListener('click', () => {
    const copy = [...hardRows];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    }
    render(copy);
  });

  root.append(
    h('nav', { class: 'topbar' }, h('a', { class: 'back', href: '#/' }, '← Таблица'), h('div', { class: 'pills' }), h('div', { class: 'tools' }, resetBtn, shuffleBtn, maskToggle), settingsMenu()),
    h(
      'header',
      { class: 'hero' },
      h('h1', null, h('span', { class: 'lt' }, 'Трудные'), h('span', { class: 'ru' }, 'строки с отметкой «не знаю» изо всех падежей')),
      h('p', { class: 'intro' }, 'Это колода для повторения. Нажмите ✓, когда строка наконец запомнилась, — она уйдёт отсюда. Падежи: ', [...new Set(hardRows.map((r) => r.caseId))].map((id) => caseInfo(id).lt).join(', ') || '—', '.'),
    ),
    h('section', { class: 'block' }, h('h2', null, 'К повторению', counter), holder, empty),
  );
  render(hardRows);
  return root;
}
