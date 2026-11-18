import { describe, expect, it } from 'vitest';
import { applyScores, groupByArticle, type ScoreEntry } from './tip-scores';
import { lintTipFileFull, parseTipFile } from '../../lib/wiki/tips';

const bestand = `# commentaar bovenaan
article: creatine
emoji: "💊"
tips:
  - key: eerste
    kind: fact
    en:
      title: "3 to 5 g"
      body: 'Single quotes blijven staan.'

  - key: tweede
    kind: myth
    film:
      version: 1
      scenes:
        - type: number
    en:
      title: "Water"
`;

const e = (key: string, over: Partial<ScoreEntry> = {}) =>
  new Map([[key, { id: `creatine/${key}`, score: 4, voor: 'iedereen', doel: [], ...over }]]);

describe('applyScores', () => {
  it('voegt score en voor in direct na kind, zonder doel-regel bij een lege lijst', () => {
    const r = applyScores(bestand, e('eerste'));
    expect(r.changed).toBe(1);
    expect(r.text).toContain('    kind: fact\n    score: 4\n    voor: iedereen\n    en:');
    expect(r.text).not.toContain('doel:');
  });

  it('schrijft doel als lijst op één regel', () => {
    const r = applyScores(bestand, e('eerste', { doel: ['afvallen', 'kracht'] }));
    expect(r.text).toContain('    voor: iedereen\n    doel: [afvallen, kracht]\n');
  });

  it('vervangt bestaande regels, ook een doel in blokstijl', () => {
    const eerst = applyScores(bestand, e('eerste', { doel: ['afvallen'] })).text;
    const oud = eerst.replace('    doel: [afvallen]', '    doel:\n      - afvallen\n      - kracht');
    const r = applyScores(oud, e('eerste', { score: 5, voor: 'vrouw', doel: ['duur'] }));
    expect(r.changed).toBe(1);
    expect(r.text).toContain('    score: 5\n    voor: vrouw\n    doel: [duur]\n    en:');
    expect(r.text.match(/score:/g)).toHaveLength(1);
    expect(r.text).not.toContain('kracht');
  });

  it('is idempotent', () => {
    const entries = e('eerste', { doel: ['afvallen'] });
    const een = applyScores(bestand, entries);
    const twee = applyScores(een.text, entries);
    expect(twee.text).toBe(een.text);
    expect(twee.changed).toBe(0);
  });

  it('laat een tip met een film en de rest van het bestand byte-voor-byte gelijk', () => {
    const r = applyScores(bestand, e('tweede'));
    const verwijderd = r.text.replace('    score: 4\n    voor: iedereen\n', '');
    expect(verwijderd).toBe(bestand);
    expect(r.text).toContain('    kind: myth\n    score: 4\n    voor: iedereen\n    film:');
  });

  it('meldt onbekende sleutels en tips die niet in de JSON staan', () => {
    const r = applyScores(bestand, e('bestaat-niet'));
    expect(r.missing).toEqual(['bestaat-niet']);
    expect(r.untouched).toEqual(['eerste', 'tweede']);
    expect(r.text).toBe(bestand);
  });

  it('geeft een uitkomst die parseTipFile en de controle goedkeuren', () => {
    const tekst = applyScores(bestand, e('eerste', { voor: 'man', doel: ['kracht'] })).text;
    const tip = parseTipFile(tekst).tips[0];
    expect([tip.score, tip.voor, tip.doel]).toEqual([4, 'man', ['kracht']]);
  });
});

describe('groupByArticle', () => {
  it('weigert een id zonder artikel/sleutel en dubbele ids', () => {
    expect(() => groupByArticle([{ id: 'kaal', score: 3, voor: 'iedereen', doel: [] }])).toThrow(/artikel\/sleutel/);
    const dubbel = { id: 'a/b', score: 3, voor: 'iedereen', doel: [] };
    expect(() => groupByArticle([dubbel, dubbel])).toThrow(/twee keer/);
  });
});

describe('lintTipFileFull score, voor en doel', () => {
  const basis = (extra: string) => {
    const talen = ['en', 'nl', 'de', 'es', 'fr', 'pt', 'tr']
      .map((l) => `    ${l}:\n      title: "T"\n      body: "Een tekst die lang genoeg is (${l})."`)
      .join('\n');
    return parseTipFile(`article: creatine\nemoji: "💊"\ntips:\n  - key: x\n    kind: fact\n${extra}${talen}\n`);
  };
  const lint = (extra: string) => lintTipFileFull(basis(extra), 'creatine', new Set(['creatine']));

  it('waarschuwt bij een ontbrekende score maar geeft geen fout', () => {
    const r = lint('');
    expect(r.errors).toEqual([]);
    expect(r.warnings.join()).toMatch(/score ontbreekt/);
  });
  it('keurt goede waarden goed', () => {
    expect(lint('    score: 5\n    voor: vrouw\n    doel: [afvallen, 50plus]\n')).toEqual({ errors: [], warnings: [] });
  });
  it('geeft fouten voor score, voor en doel', () => {
    for (const extra of ['    score: 6\n', '    score: 0\n', '    score: 3.5\n', '    score: "4"\n', '    score: 4\n    voor: kind\n', '    score: 4\n    doel: [zwemmen]\n', '    score: 4\n    doel: [kracht, kracht]\n']) {
      expect(lint(extra).errors.length, extra).toBeGreaterThan(0);
    }
  });
});
