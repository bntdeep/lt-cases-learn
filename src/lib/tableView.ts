/** Что показывает главная таблица: только окончания или сквозные слова целиком (с выделенным окончанием). */
export type TableView = 'endings' | 'words';

const KEY = 'lt-cases:table-view:v1';

// Если localStorage недоступен (приватное окно), режим живёт до перезагрузки страницы.
let memory: TableView = 'endings';

export function getTableView(): TableView {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'words' || v === 'endings' ? v : memory;
  } catch {
    return memory;
  }
}

export function setTableView(view: TableView): void {
  memory = view;
  try {
    localStorage.setItem(KEY, view);
  } catch {
    /* без сохранения */
  }
}
