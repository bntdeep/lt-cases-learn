export interface ReorderOptions {
  /** Контейнер, в котором лежат перетаскиваемые элементы (у нас — <table>). */
  root: HTMLElement;
  /** Селектор перетаскиваемых блоков (прямые потомки root). */
  item: string;
  /** Селектор «ручки» внутри блока: за неё можно тянуть мышью. */
  handle: string;
  /** Селектор ручки, за которую можно тянуть пальцем (остальная область блока прокручивает страницу). */
  touchHandle: string;
  /** Вызывается после перестановки с новым порядком значений data-id блоков. */
  onChange: (ids: string[]) => void;
}

const THRESHOLD = 5; // px: меньше — это обычный клик, а не перетаскивание

const idsOf = (root: HTMLElement, item: string): string[] =>
  [...root.querySelectorAll<HTMLElement>(`:scope > ${item}`)].map((el) => el.dataset.id ?? '');

/**
 * Перетаскивание блоков вверх/вниз на pointer events (работает и мышью, и пальцем).
 * Порядок меняется в DOM по ходу движения, блок следует за курсором через transform.
 * Клавиатура: на ручке Alt/Option + ↑/↓.
 */
export function enableReorder({ root, item, handle, touchHandle, onChange }: ReorderOptions): void {
  let suppressClick = false;

  root.addEventListener(
    'click',
    (e) => {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );

  root.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const target = e.target as HTMLElement;
    const grip = target.closest<HTMLElement>(e.pointerType === 'mouse' ? handle : touchHandle);
    const el = grip?.closest<HTMLElement>(item);
    if (!el || !root.contains(el)) return;

    const startY = e.clientY;
    const startTop = el.getBoundingClientRect().top;
    const before = idsOf(root, item);
    let dragging = false;
    let shift = 0;

    const place = (clientY: number) => {
      const visualTop = startTop + (clientY - startY);
      const visualCenter = visualTop + el.getBoundingClientRect().height / 2;
      const others = [...root.querySelectorAll<HTMLElement>(`:scope > ${item}`)].filter((x) => x !== el);
      const next = others.find((x) => {
        const r = x.getBoundingClientRect();
        return r.top + r.height / 2 > visualCenter;
      });
      const wantedNext = next ?? null;
      if (el.nextElementSibling !== wantedNext) root.insertBefore(el, wantedNext);
      // Блок мог сместиться в потоке — компенсируем transform, чтобы он остался под курсором.
      el.style.transform = '';
      const natural = el.getBoundingClientRect().top;
      shift = visualTop - natural;
      el.style.transform = `translateY(${shift}px)`;
    };

    const onMove = (m: PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      if (!dragging) {
        if (Math.abs(m.clientY - startY) < THRESHOLD) return;
        dragging = true;
        el.classList.add('dragging');
        document.body.classList.add('reordering');
      }
      m.preventDefault();
      place(m.clientY);
    };

    const finish = (u: PointerEvent) => {
      if (u.pointerId !== e.pointerId) return;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (!dragging) return;
      el.style.transform = '';
      el.classList.remove('dragging');
      document.body.classList.remove('reordering');
      suppressClick = true; // браузер пошлёт click после pointerup — не даём ему открыть падеж
      setTimeout(() => (suppressClick = false), 0);
      const after = idsOf(root, item);
      if (after.join() !== before.join()) onChange(after);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  });

  root.addEventListener('keydown', (e) => {
    if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    const grip = (e.target as HTMLElement).closest<HTMLElement>(touchHandle);
    const el = grip?.closest<HTMLElement>(item);
    if (!el) return;
    e.preventDefault();
    const sibling = e.key === 'ArrowUp' ? el.previousElementSibling : el.nextElementSibling;
    if (!sibling || !sibling.matches(item)) return;
    if (e.key === 'ArrowUp') root.insertBefore(el, sibling);
    else root.insertBefore(sibling, el);
    grip?.focus();
    onChange(idsOf(root, item));
  });
}
