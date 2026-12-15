// Ударения для всех форм дриллов из kirtis.info (программа кирчевания).
// Для каждой выведенной формы спрашивает GET https://kirtis.info/api/krc/<форма> и берёт вариант,
// у которого совпадают часть речи, род, число и падеж. Если подходящего варианта нет или их несколько
// с разным ударением — пишет null (слово показывается без ударения).
// Ответы кэшируются в node_modules/.cache/kirtis.json.
// Запуск: npm run stress            (результат → src/data/stress.json)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { table, words } from '../src/data';
import { derive } from '../src/lib/endings';
import { CATEGORIES, NUMBERS, hasCase } from '../src/lib/rows';
import { plainOf } from '../src/lib/stress';
import type { CaseId, Category, NumberId } from '../src/types';
import { CASE_IDS } from '../src/types';

interface KrcHit {
  word: string;
  class: string;
  state: string[];
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cacheFile = resolve(root, 'node_modules/.cache/kirtis.json');
const outFile = resolve(root, 'src/data/stress.json');

const CASE_TAG: Record<CaseId, string> = { nom: 'V.', gen: 'K.', dat: 'N.', acc: 'G.', ins: 'Įn.', loc: 'Vt.', voc: 'Š.' };
const NUM_TAG: Record<NumberId, string> = { sg: 'vnsk.', pl: 'dgsk.' };
const GENDER_TAG = { m: 'vyr.gim.', f: 'mot.gim.' } as const;
const CLASS_TAG: Record<Category, string> = { noun: 'dktv.', adj: 'bdvr.' };

const cache: Record<string, KrcHit[]> = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};

async function lookup(form: string): Promise<KrcHit[]> {
  if (cache[form]) return cache[form];
  const res = await fetch(`https://kirtis.info/api/krc/${encodeURIComponent(form)}`, {
    headers: { 'User-Agent': 'lt-cases-learn (study app)' },
  });
  const hits = res.ok ? ((await res.json()) as KrcHit[]) : [];
  cache[form] = Array.isArray(hits) ? hits : [];
  await new Promise((r) => setTimeout(r, 250)); // бережём сервис
  return cache[form];
}

/** «Bánkas» → «bánkas»: kirtis пишет с заглавной. */
const lower = (s: string) => s.normalize('NFC').toLowerCase();

type Out = Record<Category, Record<string, Partial<Record<CaseId, [string | null, string | null]>>>>;
const out: Out = { noun: {}, adj: {} };
const report: string[] = [];

for (const category of CATEGORIES) {
  const cat = table[category];
  for (const type of cat.types) {
    const w = words[category][type.id];
    if (!w) continue;
    const byCase: Out[Category][string] = {};
    out[category][type.id] = byCase;
    for (const caseId of CASE_IDS) {
      if (!hasCase(table, category, caseId)) continue;
      const pair: [string | null, string | null] = [null, null];
      for (const [i, num] of NUMBERS.entries()) {
        const form = derive(cat, type.id, caseId, num, w).form;
        const hits = await lookup(form);
        const fit = hits.filter(
          (h) =>
            h.class === CLASS_TAG[category] &&
            h.state.includes(NUM_TAG[num]) &&
            h.state.includes(CASE_TAG[caseId]) &&
            h.state.includes(GENDER_TAG[type.gender]),
        );
        const variants = [...new Set(fit.map((h) => lower(h.word)))];
        const ok = variants.filter((v) => plainOf(v) === form);
        if (ok.length === 1) {
          pair[i] = ok[0]!;
        } else {
          report.push(
            `${category} ${type.id} ${caseId} ${num} ${form}: ${ok.length ? 'несколько: ' + ok.join(', ') : 'не найдено'}` +
              (hits.length ? `  (kirtis: ${hits.map((h) => `${h.word} ${h.class} ${h.state.join(' ')}`).join('; ')})` : ''),
          );
        }
      }
      byCase[caseId] = pair;
    }
  }
}

mkdirSync(dirname(cacheFile), { recursive: true });
writeFileSync(cacheFile, JSON.stringify(cache, null, 1));
writeFileSync(outFile, JSON.stringify(out, null, 2) + '\n');
console.log(`Готово: ${outFile}`);
console.log(report.length ? `Без ударения (${report.length}):\n` + report.join('\n') : 'Все формы найдены.');
