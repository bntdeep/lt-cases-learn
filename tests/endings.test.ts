import { describe, expect, it } from 'vitest';
import { table } from '../src/data';
import { derive, hasSoftVariant, inferStem, parseCell, resolveEnding, splitForm } from '../src/lib/endings';
import type { CaseId, NumberId } from '../src/types';

describe('разбор клетки таблицы', () => {
  it('делит варианты по запятой и слэшу', () => {
    expect(parseCell('-ių/-ų')).toEqual(['-ių', '-ų']);
    expect(parseCell('-i, -y')).toEqual(['-i', '-y']);
    expect(parseCell('-as')).toEqual(['-as']);
  });

  it('приводит окончание к строке', () => {
    expect(resolveEnding('-as', false)).toBe('as');
    expect(resolveEnding('-en-ys', false)).toBe('enys');
    expect(resolveEnding('-er-imi', false)).toBe('erimi');
    expect(resolveEnding('-uo*', false)).toBe('uo');
    expect(resolveEnding('-(i)os', false)).toBe('os');
    expect(resolveEnding('-(i)os', true)).toBe('ios');
    expect(hasSoftVariant('-(i)ą')).toBe(true);
    expect(hasSoftVariant('-ią')).toBe(false);
  });

  it('выводит основу и мягкость', () => {
    expect(inferStem('mokykla', '-(i)a')).toEqual({ stem: 'mokykl', soft: false });
    expect(inferStem('viešnia', '-(i)a')).toEqual({ stem: 'viešn', soft: true });
    expect(inferStem('vanduo', '-uo')).toEqual({ stem: 'vand', soft: false });
    expect(inferStem('duktė', '-uo*')).toBeNull();
  });

  it('подсвечивает общий префикс', () => {
    expect(splitForm('park', 'parke')).toEqual({ stem: 'park', end: 'e' });
    expect(splitForm('dukt', 'duktė')).toEqual({ stem: 'dukt', end: 'ė' });
  });
});

/**
 * Эталонные парадигмы — написаны вручную, независимо от table.json и от кода.
 * Если здесь расходится — ошибка либо в транскрипции таблицы, либо в движке.
 * Порядок: ед. (V K N G Įn Vt Šauks) и мн. (то же). У прилагательных звательного нет.
 */
const CASES: CaseId[] = ['nom', 'gen', 'dat', 'acc', 'ins', 'loc', 'voc'];
const NUMS: NumberId[] = ['sg', 'pl'];

interface Golden {
  w: string;
  type: string;
  stem?: string;
  pl?: { type: string; stem: string };
  pick?: number;
  forms: string[];
}

const NOUNS: Golden[] = [
  { w: 'namas', type: 'm-as', forms: ['namas', 'namo', 'namui', 'namą', 'namu', 'name', 'name', 'namai', 'namų', 'namams', 'namus', 'namais', 'namuose', 'namai'] },
  { w: 'kelias', type: 'm-ias', forms: ['kelias', 'kelio', 'keliui', 'kelią', 'keliu', 'kelyje', 'keli', 'keliai', 'kelių', 'keliams', 'kelius', 'keliais', 'keliuose', 'keliai'] },
  { w: 'brolis', type: 'm-is', forms: ['brolis', 'brolio', 'broliui', 'brolį', 'broliu', 'brolyje', 'broli', 'broliai', 'brolių', 'broliams', 'brolius', 'broliais', 'broliuose', 'broliai'] },
  { w: 'mokinys', type: 'm-ys', forms: ['mokinys', 'mokinio', 'mokiniui', 'mokinį', 'mokiniu', 'mokinyje', 'mokiny', 'mokiniai', 'mokinių', 'mokiniams', 'mokinius', 'mokiniais', 'mokiniuose', 'mokiniai'] },
  { w: 'sūnus', type: 'm-us', forms: ['sūnus', 'sūnaus', 'sūnui', 'sūnų', 'sūnumi', 'sūnuje', 'sūnau', 'sūnūs', 'sūnų', 'sūnums', 'sūnus', 'sūnumis', 'sūnuose', 'sūnūs'] },
  { w: 'vanduo', type: 'm-uo', forms: ['vanduo', 'vandens', 'vandeniui', 'vandenį', 'vandeniu', 'vandenyje', 'vandenie', 'vandenys', 'vandenų', 'vandenims', 'vandenis', 'vandenimis', 'vandenyse', 'vandenys'] },
  { w: 'mokykla', type: 'f-a', forms: ['mokykla', 'mokyklos', 'mokyklai', 'mokyklą', 'mokykla', 'mokykloje', 'mokykla', 'mokyklos', 'mokyklų', 'mokykloms', 'mokyklas', 'mokyklomis', 'mokyklose', 'mokyklos'] },
  { w: 'viešnia', type: 'f-a', forms: ['viešnia', 'viešnios', 'viešniai', 'viešnią', 'viešnia', 'viešnioje', 'viešnia', 'viešnios', 'viešnių', 'viešnioms', 'viešnias', 'viešniomis', 'viešniose', 'viešnios'] },
  { w: 'kavinė', type: 'f-e', forms: ['kavinė', 'kavinės', 'kavinei', 'kavinę', 'kavine', 'kavinėje', 'kavine', 'kavinės', 'kavinių', 'kavinėms', 'kavines', 'kavinėmis', 'kavinėse', 'kavinės'] },
  { w: 'pilis', type: 'f-is', forms: ['pilis', 'pilies', 'piliai', 'pilį', 'pilimi', 'pilyje', 'pilie', 'pilys', 'pilių', 'pilims', 'pilis', 'pilimis', 'pilyse', 'pilys'] },
  { w: 'sesuo', type: 'f-uo', forms: ['sesuo', 'sesers', 'seseriai', 'seserį', 'seserimi', 'seseryje', 'seserie', 'seserys', 'seserų', 'seserims', 'seseris', 'seserimis', 'seseryse', 'seserys'] },
  { w: 'duktė', type: 'f-uo', stem: 'dukt', forms: ['duktuo', 'dukters', 'dukteriai', 'dukterį', 'dukterimi', 'dukteryje', 'dukterie', 'dukterys', 'dukterų', 'dukterims', 'dukteris', 'dukterimis', 'dukteryse', 'dukterys'] },
];

// -ius: ед. по типу -us, мн. — как -ias (vaisius → vaisiai) или как -as (muziejus → muziejai).
NOUNS.push(
  { w: 'vaisius', type: 'm-us', pl: { type: 'm-ias', stem: 'vais' }, forms: ['vaisius', 'vaisiaus', 'vaisiui', 'vaisių', 'vaisiumi', 'vaisiuje', 'vaisiau', 'vaisiai', 'vaisių', 'vaisiams', 'vaisius', 'vaisiais', 'vaisiuose', 'vaisiai'] },
  { w: 'muziejus', type: 'm-us', pl: { type: 'm-as', stem: 'muziej' }, forms: ['muziejus', 'muziejaus', 'muziejui', 'muziejų', 'muziejumi', 'muziejuje', 'muziejau', 'muziejai', 'muziejų', 'muziejams', 'muziejus', 'muziejais', 'muziejuose', 'muziejai'] },
  { w: 'kalendorius', type: 'm-us', pl: { type: 'm-ias', stem: 'kalendor' }, forms: ['kalendorius', 'kalendoriaus', 'kalendoriui', 'kalendorių', 'kalendoriumi', 'kalendoriuje', 'kalendoriau', 'kalendoriai', 'kalendorių', 'kalendoriams', 'kalendorius', 'kalendoriais', 'kalendoriuose', 'kalendoriai'] },
  { w: 'kambarys', type: 'm-ys', forms: ['kambarys', 'kambario', 'kambariui', 'kambarį', 'kambariu', 'kambaryje', 'kambary', 'kambariai', 'kambarių', 'kambariams', 'kambarius', 'kambariais', 'kambariuose', 'kambariai'] },
  { w: 'asmuo', type: 'm-uo', forms: ['asmuo', 'asmens', 'asmeniui', 'asmenį', 'asmeniu', 'asmenyje', 'asmenie', 'asmenys', 'asmenų', 'asmenims', 'asmenis', 'asmenimis', 'asmenyse', 'asmenys'] },
);

const ADJS: Golden[] = [
  { w: 'geras', type: 'm-as', forms: ['geras', 'gero', 'geram', 'gerą', 'geru', 'gerame', 'geri', 'gerų', 'geriems', 'gerus', 'gerais', 'geruose'] },
  { w: 'žalias', type: 'm-as', forms: ['žalias', 'žalio', 'žaliam', 'žalią', 'žaliu', 'žaliame', 'žali', 'žalių', 'žaliems', 'žalius', 'žaliais', 'žaliuose'] },
  { w: 'medinis', type: 'm-is', forms: ['medinis', 'medinio', 'mediniam', 'medinį', 'mediniu', 'mediniame', 'mediniai', 'medinių', 'mediniams', 'medinius', 'mediniais', 'mediniuose'] },
  { w: 'gražus', type: 'm-us', forms: ['gražus', 'gražaus', 'gražiam', 'gražų', 'gražiu', 'gražiame', 'gražūs', 'gražių', 'gražiems', 'gražius', 'gražiais', 'gražiuose'] },
  { w: 'gera', type: 'f-a', forms: ['gera', 'geros', 'gerai', 'gerą', 'gera', 'geroje', 'geros', 'gerų', 'geroms', 'geras', 'geromis', 'gerose'] },
  { w: 'žalia', type: 'f-a', forms: ['žalia', 'žalios', 'žaliai', 'žalią', 'žalia', 'žalioje', 'žalios', 'žalių', 'žalioms', 'žalias', 'žaliomis', 'žaliose'] },
  { w: 'medinė', type: 'f-e', forms: ['medinė', 'medinės', 'medinei', 'medinę', 'medine', 'medinėje', 'medinės', 'medinių', 'medinėms', 'medines', 'medinėmis', 'medinėse'] },
  { w: 'graži', type: 'f-i', forms: ['graži', 'gražios', 'gražiai', 'gražią', 'gražia', 'gražioje', 'gražios', 'gražių', 'gražioms', 'gražias', 'gražiomis', 'gražiose'] },
];

function expandCells(cases: CaseId[]): [CaseId, NumberId][] {
  return NUMS.flatMap((num) => cases.map((c): [CaseId, NumberId] => [c, num]));
}

describe('вывод форм совпадает с эталонными парадигмами', () => {
  const nounCells = expandCells(CASES);
  for (const g of NOUNS) {
    it(`сущ. ${g.w} (${g.type})`, () => {
      const got = nounCells.map(([c, n]) =>
        derive(table.noun, g.type, c, n, { w: g.w, ru: '', stem: g.stem, pl: g.pl, pick: g.pick }).form,
      );
      expect(got).toEqual(g.forms);
    });
  }

  const adjCells = expandCells(CASES.slice(0, 6));
  for (const g of ADJS) {
    it(`прил. ${g.w} (${g.type})`, () => {
      const got = adjCells.map(([c, n]) => derive(table.adj, g.type, c, n, { w: g.w, ru: '' }).form);
      expect(got).toEqual(g.forms);
    });
  }

  it('варианты «-ių/-ų» выбираются через pick', () => {
    expect(derive(table.noun, 'f-is', 'gen', 'pl', { w: 'naktis', ru: '' }).form).toBe('naktių');
    expect(derive(table.noun, 'f-is', 'gen', 'pl', { w: 'naktis', ru: '', pick: 1 }).form).toBe('naktų');
  });
});
