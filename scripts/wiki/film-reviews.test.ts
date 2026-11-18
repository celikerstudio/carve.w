import { describe, expect, it } from 'vitest';
import { applyVerdict } from './film-reviews';
import { filmHash, stableJson } from './film-hash';

const file = `article: eiwit
emoji: "🍗"
tips:
  - key: per-maaltijd
    kind: fact
    en:
      title: "20 to 40 grams"
      body: "Protein per meal."
    film:
      v: 2
      vorm: kort
      categorie: eiwit

  - key: andere
    kind: fact
`;

describe('applyVerdict', () => {
  it('zet bij goed de hash bovenaan de film', () => {
    const out = applyVerdict(file, 'per-maaltijd', 'approved', 'abc123')!;
    expect(out).toContain('    film:\n      reviewed: "abc123"\n      v: 2');
    expect(out).toContain('  - key: andere');
  });

  it('vervangt een eerdere notitie bij aanpassen', () => {
    const once = applyVerdict(file, 'per-maaltijd', 'revise', 'te druk')!;
    const twice = applyVerdict(once, 'per-maaltijd', 'revise', 'nog steeds te druk')!;
    expect(twice.match(/review_note/g)).toHaveLength(1);
    expect(twice).toContain('review_note: "nog steeds te druk"');
  });

  it('haalt de film weg bij weg, en laat de tip en de volgende tip staan', () => {
    const out = applyVerdict(file, 'per-maaltijd', 'rejected', '')!;
    expect(out).not.toContain('film:');
    expect(out).toContain('body: "Protein per meal."\n\n  - key: andere');
  });

  it('geeft null als de film er niet is', () => {
    expect(applyVerdict(file, 'andere', 'approved', 'x')).toBeNull();
  });
});

describe('filmHash', () => {
  it('hangt niet af van de volgorde van de sleutels, wel van de inhoud', () => {
    const a = { v: 2, vorm: 'kort', haak: { en: 'Hook' }, payoff: { en: 'Pay *off*' } };
    const b = { payoff: { en: 'Pay *off*' }, haak: { en: 'Hook' }, vorm: 'kort', v: 2 };
    expect(filmHash(a)).toBe(filmHash(b));
    expect(filmHash({ ...a, reviewed: 'x' })).toBe(filmHash(a));
    expect(filmHash({ ...a, payoff: { en: 'Other' } })).not.toBe(filmHash(a));
    // Een nieuw volgnummer is geen nieuwe inhoud: hernummeren mag een keuring niet ongeldig maken.
    expect(filmHash({ ...a, nr: 9 })).toBe(filmHash({ ...a, nr: 1 }));
    expect(stableJson({ b: 1, a: [2] })).toBe('{"a":[2],"b":1}');
  });
});
