export const CASE_IDS = ['nom', 'gen', 'dat', 'acc', 'ins', 'loc', 'voc'] as const;
export type CaseId = (typeof CASE_IDS)[number];
export type NumberId = 'sg' | 'pl';
export type Category = 'noun' | 'adj';
export type Gender = 'm' | 'f';

export interface Preposition {
  lt: string;
  ru: string;
  /** Дописано от руки на скане. */
  handwritten?: boolean;
}

export interface Question {
  ru: string;
  lt: string;
}

export interface CaseInfo {
  id: CaseId;
  lt: string;
  ru: string;
  question: Question;
  prepositions: Preposition[];
  /** null — у прилагательных падеж не представлен (звательный). */
  adjQuestions: Record<Gender, Question> | null;
}

export interface TypeInfo {
  id: string;
  gender: Gender;
  /** Окончание как на скане, например «-(i)a». */
  label: string;
  hint?: string;
  example?: { lt: string; ru: string };
}

export interface CategoryTable {
  title: { ru: string; lt: string };
  genders: { id: Gender; ru: string; lt: string }[];
  types: TypeInfo[];
  /** endings[падеж][число][индекс типа] — сырая клетка таблицы, например «-(i)os» или «-ių/-ų». */
  endings: Partial<Record<CaseId, Record<NumberId, string[]>>>;
}

export interface TableData {
  meta: { intro: string; note: string };
  numbers: { id: NumberId; lt: string; ru: string; short: string }[];
  cases: CaseInfo[];
  noun: CategoryTable;
  adj: CategoryTable;
}

/**
 * Слово дрилла: одно на тип (колонку таблицы) — сквозное для всех падежей, стоит и в строке ед., и в строке мн. числа.
 * Всё, кроме w и ru, — редкие исключения.
 */
export interface DrillWord {
  /** Словарная форма (именительный ед. ч.). */
  w: string;
  /** Перевод (словарная форма). */
  ru: string;
  /** Перевод в каждом падеже: [ед., мн.]. У прилагательных нет звательного. */
  ruCases?: Partial<Record<CaseId, [string, string]>>;
  /** Основа, если её нельзя вывести отрезанием окончания (duktė → dukt). */
  stem?: string;
  /** Какой из вариантов окончания взять в клетке «-ių/-ų» или «-i, -y» (с нуля); в клетках с одним вариантом игнорируется. */
  pick?: number;
  /** Во мн. числе слово склоняется по другому типу: vaisius → vaisiai (как -ias, основа vais). */
  pl?: { type: string; stem: string };
  /** Ручная форма падежа (только при чередованиях согласных: dantis → dančiui). */
  form?: Partial<Record<NumberId, string>>;
  /** Ручной именительный мн. числа для левой колонки. */
  nomPl?: string;
}

/** Тип (колонка таблицы) → слово. */
export type DrillCells = Record<string, DrillWord>;

export interface DrillFile {
  case: CaseId;
  /** Короткое пояснение падежа — показывается в шапке страницы. */
  intro: string;
}

/**
 * Ударения из kirtis.info (src/data/stress.json, собирает `npm run stress`):
 * категория → тип → падеж → [ед., мн.]; форма со знаком ударения (´ ` ~) или null, если ударение не найдено.
 */
export type StressData = Record<Category, Record<string, Partial<Record<CaseId, [string | null, string | null]>>>>;

/** Сквозные слова: по одному на тип, одни и те же во всех падежах (src/data/words.json). */
export interface WordSet {
  noun: DrillCells;
  adj: DrillCells;
}
