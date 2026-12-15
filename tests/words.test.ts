import { describe, expect, it } from 'vitest';
import { table, words } from '../src/data';
import { buildRow } from '../src/lib/rows';
import { plainOf } from '../src/lib/stress';
import { CASE_IDS } from '../src/types';

const form = (typeId: string, caseId: (typeof CASE_IDS)[number], num: 'sg' | 'pl') => {
  const r = buildRow(table, 'noun', caseId, typeId, num, words.noun[typeId]!);
  return plainOf(r.right.stem + r.right.end); // формы сверяем без знаков ударения
};

// Эталон — таблица склонения единственного числа, которую дал пользователь (картинка с готовыми словами),
// независимо от table.json. Расхождение: у pilis в звательном картинка даёт «pily», скан (table.json) — «-ie».
const SG: Record<string, string[]> = {
  'm-as': ['bankas', 'banko', 'bankui', 'banką', 'banku', 'banke', 'banke'],
  'm-is': ['brolis', 'brolio', 'broliui', 'brolį', 'broliu', 'brolyje', 'broli'],
  'm-ys': ['obuolys', 'obuolio', 'obuoliui', 'obuolį', 'obuoliu', 'obuolyje', 'obuoly'],
  'f-a': ['morka', 'morkos', 'morkai', 'morką', 'morka', 'morkoje', 'morka'],
  'f-e': ['kavinė', 'kavinės', 'kavinei', 'kavinę', 'kavine', 'kavinėje', 'kavine'],
  'm-us': ['sūnus', 'sūnaus', 'sūnui', 'sūnų', 'sūnumi', 'sūnuje', 'sūnau'],
  'f-is': ['pilis', 'pilies', 'piliai', 'pilį', 'pilimi', 'pilyje', 'pilie'],
  'f-uo': ['sesuo', 'sesers', 'seseriai', 'seserį', 'seserimi', 'seseryje', 'seserie'],
};

describe('сквозные слова: единственное число', () => {
  for (const [typeId, expected] of Object.entries(SG)) {
    it(`${words.noun[typeId]!.w} (${typeId})`, () => {
      expect(CASE_IDS.map((c) => form(typeId, c, 'sg'))).toEqual(expected);
    });
  }

  it('множественное число: несколько проверенных форм', () => {
    expect(CASE_IDS.map((c) => form('m-as', c, 'pl'))).toEqual(['bankai', 'bankų', 'bankams', 'bankus', 'bankais', 'bankuose', 'bankai']);
    expect(CASE_IDS.map((c) => form('m-us', c, 'pl'))).toEqual(['sūnūs', 'sūnų', 'sūnums', 'sūnus', 'sūnumis', 'sūnuose', 'sūnūs']);
    expect(CASE_IDS.map((c) => form('m-uo', c, 'pl'))).toEqual(['akmenys', 'akmenų', 'akmenims', 'akmenis', 'akmenimis', 'akmenyse', 'akmenys']);
    expect(form('f-is', 'gen', 'pl')).toBe('pilių');
  });
});
