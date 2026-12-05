import { h } from '../dom';
import { isDefaultOrder, resetCaseOrder } from '../lib/caseOrder';
import { clearAll, statsOf } from '../lib/progress';
import { allRows } from '../lib/stats';

export interface SettingsItem {
  label: string;
  hint?: string;
  /** Опасное действие — красным. */
  danger?: boolean;
  /** Нечего делать — пункт серый и не нажимается. */
  disabled?: boolean | (() => boolean);
  run: () => void;
}

/** Перерисовать текущий экран: каждый экран строится из хранилищ заново при hashchange. */
export const rerender = (): void => void window.dispatchEvent(new HashChangeEvent('hashchange'));

/** Пункты, общие для всех экранов. */
export function globalItems(): SettingsItem[] {
  const s = statsOf(allRows());
  return [
    {
      label: 'Вернуть порядок падежей',
      hint: 'Расставить строки главной таблицы как на скане',
      disabled: isDefaultOrder(),
      run: () => {
        resetCaseOrder();
        rerender();
      },
    },
    {
      label: 'Сбросить весь прогресс',
      hint: `Снять отметки «знаю / не знаю» во всех падежах (сейчас: ✓ ${s.known}, ✗ ${s.hard})`,
      danger: true,
      disabled: s.known + s.hard === 0,
      run: () => {
        if (!confirm('Сбросить все отметки «знаю / не знаю» во всех падежах? Это нельзя отменить.')) return;
        clearAll();
        rerender();
      },
    },
  ];
}

/** Шестерёнка с выпадающей панелью. `extra` — пункты конкретного экрана, они идут сверху. */
export function settingsMenu(extra: SettingsItem[] = [], info?: () => (Node | string | false | null)[]): HTMLElement {
  const panel = h('div', { class: 'settings-panel', role: 'menu', id: 'settings-panel', hidden: true });
  const gear = h(
    'button',
    { class: 'btn gear', type: 'button', 'aria-label': 'Настройки', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-controls': 'settings-panel', title: 'Настройки' },
    '⚙',
  );
  const wrap = h('div', { class: 'settings' }, gear, panel);

  const close = () => {
    panel.hidden = true;
    gear.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', onOutside, true);
    document.removeEventListener('keydown', onKey, true);
  };
  const onOutside = (e: Event) => {
    if (!wrap.contains(e.target as Node)) close();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      close();
      gear.focus();
    }
  };

  const open = () => {
    // Состояние пунктов («нечего сбрасывать») считаем в момент открытия, а не при построении страницы.
    panel.replaceChildren(
      ...(info ? [h('div', { class: 'settings-info' }, ...info())] : []),
      h('div', { class: 'settings-title' }, 'Настройки'),
      ...[...extra, ...globalItems()].map((item) =>
        h(
          'button',
          {
            class: `settings-item${item.danger ? ' danger' : ''}`,
            type: 'button',
            role: 'menuitem',
            disabled: typeof item.disabled === 'function' ? item.disabled() : item.disabled,
            onclick: () => {
              close();
              item.run();
            },
          },
          h('span', { class: 'si-label' }, item.label),
          item.hint && h('span', { class: 'si-hint' }, item.hint),
        ),
      ),
    );
    panel.hidden = false;
    gear.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('keydown', onKey, true);
  };

  gear.addEventListener('click', () => (panel.hidden ? open() : close()));
  return wrap;
}
