import { describe, expect, it } from 'vitest';
import { draftFilm, footnoteAuthors, hourOf, level, lintFilm, mechanismValues, normalize, numbersIn, parseFilm, publishedFilm, withFootnotes, type Film } from './film';
import { TIP_LANGUAGES } from './tips';

const all = (s: string) => Object.fromEntries(TIP_LANGUAGES.map((l) => [l, s]));
const article = 'Caffeine has a half-life of **5 hours** [1]. A 200 mg pre-workout at 6 pm still leaves about 100 mg at 11 pm [1]. Muscle protein synthesis plateaus at **20–40 g** of protein per meal [2].';

const goodMechanism = (): Film => ({
  v: 2,
  vorm: 'mechanisme',
  categorie: 'cafeine',
  haak: all('Your 6 pm pre-workout is *still up* at bedtime.'),
  payoff: all('Stop *13.2 hours* before bed.'),
  sub: all('By then, most of it is gone.'),
  prop: 'coffee-cup',
  zinnen: {
    werkt: all('Your cup goes *into your blood.*'),
    halveert: all('After *5 hours,* half is gone.'),
    moment: all('Bedtime: still *{moment} mg* in you.'),
    draai: all('Drink it earlier? Then *{draai} mg.*'),
  },
  vakjes: {
    start: { waarde: 200, eenheid: 'mg', ref: 1, bron: 'A 200 mg pre-workout at 6 pm still leaves about 100 mg at 11 pm' },
    curve: { soort: 'halfwaarde', uur: 5, ref: 1, bron: 'Caffeine has a half-life of 5 hours' },
    van: '18:00',
    moment: { om: '23:00', label: all('bedtime') },
    draai: { van: '09:48' },
  },
});

const goodShort = (): Film => ({
  v: 2,
  vorm: 'kort',
  categorie: 'eiwit',
  haak: all('How much protein *at once?*'),
  payoff: all('Aim for *20–40 g* per meal.'),
  vakjes: { bewijs: { ref: 2, bron: 'plateaus at 20–40 g of protein per meal' } },
});

const lint = (f: Film, kind: 'fact' | 'myth' = 'fact') => lintFilm(f, kind, article, 2);
const has = (errors: string[], part: string) => errors.some((e) => e.includes(part));

describe('rekensom van het mechanisme (gedeelde tabel met Carve AITests/TipStoryTests.swift)', () => {
  const caffeine = {
    start: { waarde: 95, eenheid: 'mg' },
    curve: { soort: 'halfwaarde', uur: 5 },
    van: '16:00',
    moment: { om: '23:00' },
    draai: { van: '14:00' },
  };

  it('geeft 36, 27 en 9 voor 95 mg, halfwaarde 5 u, van 16:00, moment 23:00, draai 14:00', () => {
    const v = mechanismValues(caffeine)!;
    expect(v.atMoment).toBeCloseTo(36.0, 1);
    expect(v.atMomentAfterTwist).toBeCloseTo(27.3, 1);
    expect(v.hoursBeforeMoment).toBe(9);
    expect(v.placeholders).toEqual({ moment: '36', draai: '27' });
  });

  it('halveert na één halfwaardetijd: 47,5 op 21:00 vanaf 16:00', () => {
    expect(level(95, 5, 21, 16)).toBeCloseTo(47.5, 3);
  });

  it('leest kloktijden als de app', () => {
    expect(hourOf('16:00')).toBe(16);
    expect(hourOf('16:30')).toBe(16.5);
    expect(hourOf('16')).toBeUndefined();
    expect(hourOf('25:00')).toBeUndefined();
  });

  it('geeft niets terug als het moment niet na van of draai ligt', () => {
    expect(mechanismValues({ ...caffeine, moment: { om: '15:00' } })).toBeUndefined();
    expect(mechanismValues({ ...caffeine, draai: { van: '23:00' } })).toBeUndefined();
  });
});

describe('lintFilm: geldige films', () => {
  it('keurt een geldig mechanisme goed', () => {
    expect(lint(goodMechanism())).toEqual([]);
  });

  it('keurt een geldige korte film goed', () => {
    expect(lint(goodShort())).toEqual([]);
  });

  it('keurt een korte film zonder getal en zonder bewijs goed', () => {
    const film = goodShort();
    film.payoff = all('Spread your *protein.*');
    delete film.vakjes;
    expect(lint(film)).toEqual([]);
  });
});

describe('lintFilm: vorm, versie en velden', () => {
  it('weigert v1 met de melding dat hij herschreven moet worden', () => {
    const errors = lint({ v: 1, scenes: [] } as unknown as Film);
    expect(errors).toHaveLength(1);
    expect(has(errors, 'v1 bestaat niet meer')).toBe(true);
    expect(has(errors, 'ADR-128')).toBe(true);
  });

  it('weigert scènes, ook als er v: 2 boven staat', () => {
    expect(has(lint({ ...goodShort(), scenes: [] } as Film), 'v1 bestaat niet meer')).toBe(true);
  });

  it('weigert een vorm die de app nog niet kent', () => {
    expect(has(lint({ ...goodShort(), vorm: 'experiment' }), 'bestaat nog niet in de app')).toBe(true);
  });

  it('weigert een onbekende categorie', () => {
    expect(has(lint({ ...goodShort(), categorie: 'yoga' }), 'categorie "yoga" onbekend')).toBe(true);
  });

  it('weigert een veld dat de app niet kent', () => {
    const film = { ...goodShort(), kleur: 'rood' } as Film;
    expect(has(lint(film), 'onbekend veld kleur')).toBe(true);
  });

  it('weigert vakjes van een andere vorm', () => {
    const film = goodShort();
    film.vakjes = { ...film.vakjes, van: '16:00' };
    expect(has(lint(film), 'horen niet bij vorm kort')).toBe(true);
  });

  it('accepteert een volgnummer en weigert een nummer dat geen heel getal boven 0 is', () => {
    expect(lint({ ...goodShort(), nr: 12 })).toEqual([]);
    expect(has(lint({ ...goodShort(), nr: 0 }), 'nr 0 moet een heel getal boven 0 zijn')).toBe(true);
    expect(has(lint({ ...goodShort(), nr: 2.5 }), 'nr 2.5 moet')).toBe(true);
  });

  it('wil bij een mythe-tip mythe: true', () => {
    expect(has(lint(goodShort(), 'myth'), 'mythe: true')).toBe(true);
    expect(lint({ ...goodShort(), mythe: true }, 'myth')).toEqual([]);
  });
});

describe('lintFilm: talen en woorden', () => {
  it('weigert een ontbrekende taal in haak, payoff, sub, zinnen en moment.label', () => {
    const film = goodMechanism();
    film.haak!.tr = '';
    delete film.payoff!.de;
    film.sub!.fr = ' ';
    film.zinnen!.moment.es = '';
    film.vakjes!.moment!.label!.pt = '';
    const errors = lint(film);
    expect(has(errors, 'haak tr: ontbreekt')).toBe(true);
    expect(has(errors, 'payoff de: ontbreekt')).toBe(true);
    expect(has(errors, 'sub fr: ontbreekt')).toBe(true);
    expect(has(errors, 'zin moment es: ontbreekt')).toBe(true);
    expect(has(errors, 'moment.label pt: ontbreekt')).toBe(true);
  });

  it('weigert te veel woorden in haak, payoff, sub, zin en label', () => {
    const film = goodMechanism();
    film.haak!.en = 'een twee drie vier vijf zes zeven acht negen tien elf';
    film.payoff!.en = 'een twee drie vier vijf zes zeven acht negen';
    film.sub!.en = 'een twee drie vier vijf zes zeven acht negen tien elf';
    film.zinnen!.werkt.en = 'een twee drie vier vijf zes zeven acht negen';
    film.vakjes!.moment!.label!.en = 'een twee drie';
    const errors = lint(film);
    for (const what of ['haak en:', 'payoff en:', 'sub en:', 'zin werkt en:', 'moment.label en:']) {
      expect(errors.some((e) => e.startsWith(what) && e.includes('woorden'))).toBe(true);
    }
  });

  it('telt woorden na het invullen van de plekhouders', () => {
    const film = goodMechanism();
    film.zinnen!.moment.en = 'Een twee drie vier vijf zes zeven {moment}';
    expect(has(lint(film), 'woorden')).toBe(false);
    film.zinnen!.moment.en = 'Een twee drie vier vijf zes zeven acht {moment}';
    expect(has(lint(film), 'zin moment en: 9 woorden')).toBe(true);
  });

  it('weigert meer dan één kernwoord, een los sterretje en een em-dash', () => {
    const film = goodShort();
    film.haak!.en = 'A *big* and *small* thing';
    film.payoff!.nl = 'Een *los woord';
    film.payoff!.de = 'Zwei — Teile';
    const errors = lint(film);
    expect(has(errors, 'meer dan één kernwoord')).toBe(true);
    expect(has(errors, 'zonder partner')).toBe(true);
    expect(has(errors, 'em-dash')).toBe(true);
  });
});

describe('lintFilm: mechanisme', () => {
  it('eist alle vier de zin-plekken, ook de draai', () => {
    for (const slot of ['werkt', 'halveert', 'moment', 'draai']) {
      const film = goodMechanism();
      delete film.zinnen![slot];
      expect(has(lint(film), `zin ${slot} ontbreekt`)).toBe(true);
    }
  });

  it('eist het vakje draai (ADR-128 §5b)', () => {
    const film = goodMechanism();
    delete film.vakjes!.draai;
    expect(has(lint(film), 'vakje draai ontbreekt')).toBe(true);
  });

  it('eist start, curve, van en moment', () => {
    const film = goodMechanism();
    film.vakjes = { draai: { van: '09:48' } };
    const errors = lint(film);
    for (const part of ['vakje start ontbreekt', 'vakje curve ontbreekt', 'vakje van ontbreekt', 'vakje moment ontbreekt']) {
      expect(has(errors, part)).toBe(true);
    }
  });

  it('weigert een curve die geen halfwaarde is of geen uur heeft', () => {
    const film = goodMechanism();
    film.vakjes!.curve = { soort: 'lineair', uur: 0, ref: 1, bron: 'half-life of 5 hours' };
    const errors = lint(film);
    expect(has(errors, 'alleen halfwaarde')).toBe(true);
    expect(has(errors, 'curve.uur moet een getal boven 0 zijn')).toBe(true);
  });

  it('weigert een eenheid die geen maat is', () => {
    const film = goodMechanism();
    film.vakjes!.start!.eenheid = 'studies';
    expect(has(lint(film), 'geen maat')).toBe(true);
  });

  it('weigert tijden die geen HH:MM zijn', () => {
    const film = goodMechanism();
    film.vakjes!.van = '6 pm';
    film.vakjes!.moment!.om = '25:00';
    film.vakjes!.draai!.van = '9.48';
    const errors = lint(film);
    expect(has(errors, 'van "6 pm" is geen tijd')).toBe(true);
    expect(has(errors, 'moment.om "25:00" is geen tijd')).toBe(true);
    expect(has(errors, 'draai.van "9.48" is geen tijd')).toBe(true);
  });

  it('wil het moment na van en na de draai', () => {
    const film = goodMechanism();
    film.vakjes!.moment!.om = '17:00';
    expect(has(lint(film), 'moment.om moet na van liggen')).toBe(true);
    const other = goodMechanism();
    other.vakjes!.draai!.van = '23:30';
    expect(has(lint(other), 'moment.om moet na draai.van liggen')).toBe(true);
  });

  it('weigert een plekhouder die niet bestaat', () => {
    const film = goodMechanism();
    film.zinnen!.werkt.en = 'Nog *{rest} mg* over.';
    expect(has(lint(film), 'plekhouder {rest} bestaat niet')).toBe(true);
  });

  it('weigert een zin-plek die de vorm niet heeft', () => {
    const film = goodMechanism();
    film.zinnen!.extra = all('Nog een zin');
    expect(has(lint(film), 'zinnen extra horen niet bij vorm mechanisme')).toBe(true);
  });
});

describe('lintFilm: bronnen', () => {
  it('weigert een ref die niet bestaat of ontbreekt', () => {
    const film = goodMechanism();
    film.vakjes!.start!.ref = 5;
    delete film.vakjes!.curve!.ref;
    const errors = lint(film);
    expect(has(errors, 'start: ref 5 bestaat niet')).toBe(true);
    expect(has(errors, 'curve: ref ontbreekt bestaat niet')).toBe(true);
  });

  it('eist een bron bij start en curve', () => {
    const film = goodMechanism();
    delete film.vakjes!.start!.bron;
    expect(has(lint(film), 'start: bron ontbreekt')).toBe(true);
  });

  it('eist een citaat dat letterlijk in het artikel staat', () => {
    const film = goodMechanism();
    film.vakjes!.start!.bron = 'A 200 mg pre-workout at 9 pm leaves nothing';
    expect(has(lint(film), 'start: bron staat niet letterlijk in het artikel')).toBe(true);
  });

  it('eist dat het getal van het vakje in zijn eigen citaat staat', () => {
    const film = goodMechanism();
    film.vakjes!.start!.waarde = 300;
    expect(has(lint(film), 'start: getal 300 staat niet in de bron')).toBe(true);
    const other = goodMechanism();
    other.vakjes!.curve!.uur = 6;
    expect(has(lint(other), 'curve: getal 6 staat niet in de bron')).toBe(true);
  });

  it('staat twee citaten toe, mits elk letterlijk in het artikel', () => {
    const film = goodMechanism();
    film.vakjes!.start!.bron = 'A 200 mg pre-workout … half-life of 5 hours';
    expect(lint(film)).toEqual([]);
    film.vakjes!.start!.bron = 'A 200 mg pre-workout … verzonnen zin';
    expect(has(lint(film), 'verzonnen zin')).toBe(true);
  });

  it('controleert het bewijs van een korte film', () => {
    const film = goodShort();
    film.vakjes!.bewijs = { ref: 9, bron: 'plateaus at 30 g' };
    const errors = lint(film);
    expect(has(errors, 'bewijs: ref 9 bestaat niet')).toBe(true);
    expect(has(errors, 'bewijs: bron staat niet letterlijk')).toBe(true);
  });
});

describe('lintFilm: verzonnen getallen', () => {
  it('weigert een getal in de haak dat nergens vandaan komt', () => {
    const film = goodMechanism();
    film.haak!.en = 'Your 7 pm pre-workout is *still up.*';
    expect(has(lint(film), 'verzonnen getal 7 (en)')).toBe(true);
  });

  it('weigert een getal in de payoff dat niet het verschil moment min draai is', () => {
    const film = goodMechanism();
    film.payoff!.en = 'Stop *7 hours* before bed.';
    expect(has(lint(film), 'verzonnen getal 7 (en)')).toBe(true);
  });

  it('weigert een getal in een zin dat niet klopt', () => {
    const film = goodMechanism();
    film.zinnen!.halveert.nl = 'Na *4 uur* is de helft eruit.';
    expect(has(lint(film), 'verzonnen getal 4 (nl)')).toBe(true);
  });

  it('staat afgeleide waarden, kloktijden en het verschil moment min draai toe', () => {
    const film = goodMechanism();
    film.sub!.en = '100 mg at 11 pm, 32 mg, 13.2 hours.';
    film.sub!.nl = '100 mg om 23:00, 32 mg, 13,2 uur.';
    expect(lint(film)).toEqual([]);
  });

  it('staat een getal toe dat in een citaat van de film staat', () => {
    const film = goodMechanism();
    film.sub!.en = 'Half-life of 5 hours, 200 mg.';
    expect(lint(film)).toEqual([]);
  });

  it('weigert in een korte film een getal zonder bewijs', () => {
    const film = goodShort();
    delete film.vakjes;
    expect(has(lint(film), 'verzonnen getal 20')).toBe(true);
    expect(has(lint(film), 'verzonnen getal 40')).toBe(true);
  });

  it('weigert in een korte film een getal dat niet in het bewijs staat', () => {
    const film = goodShort();
    film.payoff!.en = 'Aim for *25 g* per meal.';
    expect(has(lint(film), 'verzonnen getal 25 (en)')).toBe(true);
  });
});

describe('lintFilm: kort met voor en na (ADR-128, aanvulling 2026-11-09)', () => {
  const goodContrast = (): Film => ({
    ...goodShort(),
    mythe: true,
    dacht: all('any amount at once'),
    klopt: all('20–40 g per meal'),
    zinnen: {
      aanloop: all('*One review* looked at meals.'),
      uitkomst: all('Muscle use *plateaus* at 40 g.'),
    },
  });

  it('keurt een korte film met dacht, klopt, aanloop en uitkomst goed', () => {
    expect(lint(goodContrast(), 'myth')).toEqual([]);
  });

  it('laat de aanloop weg als die er niet is', () => {
    const film = goodContrast();
    delete film.zinnen!.aanloop;
    expect(lint(film, 'myth')).toEqual([]);
  });

  it('wil dacht, klopt en uitkomst samen: alle drie of geen', () => {
    const noTruth = goodContrast();
    delete noTruth.klopt;
    expect(has(lint(noTruth, 'myth'), 'klopt ontbreekt')).toBe(true);
    const noOutcome = goodContrast();
    delete noOutcome.zinnen!.uitkomst;
    expect(has(lint(noOutcome, 'myth'), 'zin uitkomst ontbreekt')).toBe(true);
    const onlyLead = goodShort();
    onlyLead.zinnen = { aanloop: all('*One review* looked at meals.') };
    expect(has(lint(onlyLead), 'dacht ontbreekt')).toBe(true);
  });

  it('weigert een zin-plek die kort niet heeft', () => {
    const film = goodContrast();
    film.zinnen!.werkt = all('Your cup goes *into your blood.*');
    expect(has(lint(film, 'myth'), 'zinnen werkt horen niet bij vorm kort')).toBe(true);
  });

  it('wil dacht en klopt als platte tekst van hooguit 5 woorden', () => {
    const film = goodContrast();
    film.dacht!.en = 'any *amount* at once';
    film.klopt!.en = 'een twee drie vier vijf zes';
    const errors = lint(film, 'myth');
    expect(has(errors, 'dacht en: geen kernwoord')).toBe(true);
    expect(has(errors, 'klopt en: 6 woorden (max 5)')).toBe(true);
  });

  it('weigert in dacht, klopt en uitkomst een getal zonder bewijs', () => {
    const film = goodContrast();
    film.dacht!.en = '10 g at once';
    film.zinnen!.uitkomst.en = 'Muscle use *plateaus* at 35 g.';
    const errors = lint(film, 'myth');
    expect(has(errors, 'verzonnen getal 10 (en)')).toBe(true);
    expect(has(errors, 'verzonnen getal 35 (en)')).toBe(true);
  });

  it('weigert dacht en klopt bij een mechanisme', () => {
    const film = goodMechanism();
    film.dacht = all('later');
    film.klopt = all('earlier');
    expect(has(lint(film), 'dacht en klopt horen alleen bij vorm kort')).toBe(true);
  });
});

describe('voetnoten en publiceren', () => {
  const sources = [
    { authors: ['Guest NS', 'Nelson MT'], year: 2021, journal: 'J Int Soc Sports Nutr' },
    { authors: ['Morton RW'], year: 2018, journal: 'Br J Sports Med' },
  ];

  it('nummert de gebruikte bronnen in volgorde van verschijnen', () => {
    const film = goodMechanism();
    film.vakjes!.start!.ref = 2;
    film.vakjes!.curve!.ref = 1;
    const out = withFootnotes(film, sources);
    expect(out.sources?.map((s) => s.authors)).toEqual(['Morton', 'Guest e.a.']);
    expect(out.vakjes?.start?.ref).toBe(1);
    expect(out.vakjes?.curve?.ref).toBe(2);
  });

  it('haalt keuringsvelden en alle bron-citaten weg voor de app', () => {
    const film = parseFilm({ ...goodMechanism(), reviewed: 'abc', review_note: 'x' })!;
    const out = publishedFilm(film, sources);
    expect(out).not.toHaveProperty('reviewed');
    expect(out).not.toHaveProperty('review_note');
    expect(JSON.stringify(out)).not.toContain('"bron"');
    expect(out.sources).toEqual([{ authors: 'Guest e.a.', year: 2021, journal: 'J Int Soc Sports Nutr' }]);
    expect(out.vakjes?.start).toEqual({ waarde: 200, eenheid: 'mg', ref: 1 });
  });

  it('houdt de citaten in de draft voor de keuring', () => {
    const film = parseFilm({ ...goodShort(), reviewed: 'abc' })!;
    const out = draftFilm(film, sources);
    expect(out).not.toHaveProperty('reviewed');
    expect(out.vakjes?.bewijs?.bron).toContain('20–40 g');
    expect(out.vakjes?.bewijs?.ref).toBe(1);
    expect(out.sources?.[0].authors).toBe('Morton');
  });

  it('maakt een korte auteursnaam, ook zonder auteurs', () => {
    expect(footnoteAuthors({ authors: ['Okamoto-Mizuno K', 'Mizuno K'] })).toBe('Okamoto-Mizuno e.a.');
    expect(footnoteAuthors({ title: 'BfR risk assessment: ashwagandha' })).toBe('BfR risk assessment');
  });
});

describe('hulpjes', () => {
  it('vindt getallen met komma of punt', () => {
    expect(numbersIn('20–40 g, 1,6 g/kg en 0.8')).toEqual([20, 40, 1.6, 0.8]);
  });

  it('trekt markdown, bronnummers en streepjes gelijk', () => {
    expect(normalize('**20–40 g** per\nmeal [3]')).toBe('20-40 g per meal');
  });
});

// MARK: - Vorm verhaal (Carve-AI ADR-128, aanvulling 2026-11-18)

const storyArticle = 'Strength gains were comparable, deficit or not [1]. A review of 24 studies found that caffeine cut total sleep by 45 minutes on average, and at least 8.8 hours for a cup of coffee [1]. Since 2020 three 5-minute brisk walks count the same as one 15-minute walk [1]. Gains stopped rising above about 1.6 g per kg, so eat 1.6 to 2.2 g per kg; the allowance is 0.8 g [1].';
const lintStory = (f: Film, kind: 'fact' | 'myth' = 'myth') => lintFilm(f, kind, storyArticle, 1);

const goodStory = (): Film => ({
  v: 2,
  vorm: 'verhaal',
  categorie: 'training',
  haak: all('Can you get stronger while cutting?'),
  regels: [all('Short answer: *yes.*'), all('When you cut, your strength *still goes up.*'), all('Your muscle does *grow slower.*')],
  payoff: all('So I\'d *keep lifting heavy* while you cut.'),
  vakjes: { bewijs: { ref: 1, bron: 'Strength gains were comparable, deficit or not' } },
  scene: {
    sjabloon: 'tijdlijn',
    as: { label: all('time'), van: 0, tot: 10 },
    lijn: { soort: 'stijgt' },
    moment: { op: 4, label: all('you start cutting'), regel: 2 },
    stip: { label: all('your strength'), regel: 2 },
    puls: 'payoff',
  },
});

describe('lintFilm: vorm verhaal', () => {
  it('keurt tip 1 goed, ook als mythe-tip zonder mythe: true (de haak is een vraag, geen bewering)', () => {
    expect(lintStory(goodStory())).toEqual([]);
  });

  it('wil een vraag als haak, in elke taal', () => {
    const f = goodStory();
    f.haak = { ...all('Can you get stronger while cutting?'), de: 'Im Defizit wirst du stärker.' };
    expect(has(lintStory(f), 'haak de: geen vraag')).toBe(true);
  });

  it('wil 2 tot 5 regels, elk een hele zin binnen 8 woorden', () => {
    const one = goodStory();
    one.regels = [all('Short answer: *yes.*')];
    expect(has(lintStory(one), '2 tot 5 regels')).toBe(true);
    const half = goodStory();
    half.regels = [all('Short answer: *yes.*'), all('Eat less, and your strength *still goes up*')];
    expect(has(lintStory(half), 'regel 2 en: geen hele zin')).toBe(true);
    const long = goodStory();
    long.regels = [all('Short answer: *yes.*'), all('When you cut your strength will *still go up* every week.')];
    expect(has(lintStory(long), 'regel 2 en: 11 woorden')).toBe(true);
  });

  it('weigert dacht, klopt en zinnen bij verhaal', () => {
    const f = goodStory();
    f.dacht = all('no gain');
    f.zinnen = { uitkomst: all('Comparable *gains.*') };
    const e = lintStory(f);
    expect(has(e, 'dacht en klopt horen alleen bij vorm kort')).toBe(true);
    expect(has(e, 'zinnen horen niet bij vorm verhaal')).toBe(true);
  });

  it('eist een scène met een sjabloon dat de app kent', () => {
    const none = goodStory();
    delete none.scene;
    expect(has(lintStory(none), 'scene ontbreekt')).toBe(true);
    const odd = goodStory();
    odd.scene = { sjabloon: 'wip' } as never;
    expect(has(lintStory(odd), 'sjabloon "wip"')).toBe(true);
  });

  it('weigert een scène-veld dat het sjabloon niet heeft', () => {
    const f = goodStory();
    (f.scene as unknown as Record<string, unknown>).kleur = 'geel';
    expect(has(lintStory(f), 'scene: onbekend veld kleur')).toBe(true);
  });

  it('wil dat elke beweging aan een bestaande regel hangt', () => {
    const f = goodStory();
    f.scene!.moment!.regel = 7;
    expect(has(lintStory(f), 'scene.moment.regel 7 bestaat niet')).toBe(true);
  });

  it('wil posities binnen de as', () => {
    const f = goodStory();
    f.scene!.moment!.op = 12;
    expect(has(lintStory(f), 'scene.moment.op 12 valt buiten de as (0 tot 10)')).toBe(true);
  });

  it('telt labels in de scène als korte tekst in alle talen', () => {
    const f = goodStory();
    f.scene!.stip!.label = { ...all('your strength'), nl: '' };
    expect(has(lintStory(f), 'scene.stip.label nl: ontbreekt')).toBe(true);
  });

  it('kent het verschuiven met kloktijden, en die tijden tellen als uitgelegde getallen', () => {
    const f: Film = {
      ...goodStory(),
      categorie: 'slaap',
      haak: all('When should you have your last coffee?'),
      regels: [all('Short answer: *about 9 hours* before bed.'), all('Coffee at 16:00 is *still there at bedtime.*'), all('It costs you about *45 minutes* of sleep.')],
      payoff: all('In bed at 23:00? *Stop by 14:00.*'),
      vakjes: { bewijs: { ref: 1, bron: 'caffeine cut total sleep by 45 minutes on average, and at least 8.8 hours for a cup of coffee' } },
      scene: {
        sjabloon: 'tijdlijn',
        as: { label: all('time'), van: '13:00', tot: '24:00', streepjes: [{ op: '14:00', label: '14:00' }, { op: '16:00', label: '16:00' }, { op: '23:00', label: '23:00' }] },
        lijn: { soort: 'halfwaarde', uur: 5, begin: '16:00' },
        moment: { op: '23:00', label: all('bed'), regel: 2 },
        stip: { label: all('still in you'), regel: 2, na: all('much less') },
        verschuif: { naar: '14:00', regel: 'payoff' },
      },
    };
    expect(lintStory(f, 'fact')).toEqual([]);
  });

  it('staat "about 9" toe als afronding van een geciteerde 8,8, maar geen verzonnen 10', () => {
    const f = goodStory();
    f.vakjes = { bewijs: { ref: 1, bron: 'at least 8.8 hours for a cup of coffee' } };
    f.regels = [all('Short answer: *about 9 hours.*'), all('Not *10 hours* at all.')];
    const e = lintStory(f);
    expect(has(e, 'verzonnen getal 9')).toBe(false);
    expect(has(e, 'verzonnen getal 10')).toBe(true);
  });

  it('kent het plafond met een punt en banden', () => {
    const f: Film = {
      ...goodStory(),
      categorie: 'eiwit',
      haak: all('Is 0.8 g of protein per kg enough?'),
      regels: [all('Short answer: *not if you train.*'), all('Muscle gains keep rising *up to 1.6 grams.*'), all('0.8 grams is *only halfway there.*')],
      payoff: all('I\'d eat *1.6 to 2.2 g* per kilo.'),
      vakjes: { bewijs: { ref: 1, bron: 'Gains stopped rising above about 1.6 g per kg, so eat 1.6 to 2.2 g per kg; the allowance is 0.8 g' } },
      scene: {
        sjabloon: 'plafond',
        as: { label: all('protein per kg'), van: 0, tot: 2.4, streepjes: [{ op: 0.8 }, { op: 1.6 }, { op: 2.2 }] },
        lijn: { knik: 1.6, label: all('muscle gains'), regel: 2 },
        punt: { op: 0.8, label: all('halfway'), regel: 3 },
        banden: [{ van: 1.6, tot: 2.2, regel: 'payoff' }],
      },
    };
    expect(lintStory(f, 'fact')).toEqual([]);
  });

  it('controleert ook het getal van een streepje zonder label', () => {
    const f = goodStory();
    f.scene!.as = { van: 0, tot: 10, streepjes: [{ op: 7 }] };
    expect(has(lintStory(f), 'verzonnen getal 7 in een streepje')).toBe(true);
  });

  it('kent optellen met een voorwerp uit de krijtbibliotheek', () => {
    const f: Film = {
      ...goodStory(),
      categorie: 'stappen',
      haak: all('Do short walks count?'),
      regels: [all('Short answer: *yes.*'), all('Three 5-minute walks *equal one of 15.*')],
      payoff: all('So I\'d take *the stairs* whenever I can.'),
      vakjes: { bewijs: { ref: 1, bron: 'three 5-minute brisk walks count the same as one 15-minute walk' } },
      scene: { sjabloon: 'optellen', voorwerp: 'figure-run', aantal: 3, stuk: all('5 min'), som: all('15 min'), regel: 2 },
    };
    expect(lintStory(f, 'fact')).toEqual([]);
    f.scene!.voorwerp = 'unicorn';
    expect(has(lintStory(f, 'fact'), 'voorwerp "unicorn"')).toBe(true);
  });

  // Aanvulling 2026-11-18, tip 7 t/m 20: twee balken, een lijstje, en een liniaal op de as.
  it('kent vergelijken: twee balken met een label, een waarde en een regel', () => {
    const f: Film = {
      ...goodStory(),
      scene: {
        sjabloon: 'vergelijken',
        links: { label: all('1.6 g'), waarde: 0.1, regel: 2 },
        rechts: { label: all('2.2 g'), waarde: 1.2, boven: all('more'), regel: 3 },
      },
      regels: [all('Short answer: *yes.*'), all('Gains stopped rising above *1.6 g.*'), all('So eat *1.6 to 2.2 g.*')],
      vakjes: { bewijs: { ref: 1, bron: 'Gains stopped rising above about 1.6 g per kg, so eat 1.6 to 2.2 g per kg' } },
    };
    expect(lintStory(f, 'fact')).toEqual([]);
    const half = { ...f, scene: { sjabloon: 'vergelijken', links: f.scene!.links } };
    expect(has(lintStory(half, 'fact'), 'scene.rechts ontbreekt')).toBe(true);
    const below = { ...f, scene: { ...f.scene!, rechts: { ...f.scene!.rechts!, waarde: -1 } } };
    expect(has(lintStory(below, 'fact'), 'scene.rechts.waarde')).toBe(true);
  });

  it('controleert getallen in de labels van vergelijken', () => {
    const f: Film = { ...goodStory(), scene: { sjabloon: 'vergelijken', links: { label: all('7 g'), waarde: 1, regel: 2 }, rechts: { label: all('more'), waarde: 2, regel: 3 } } };
    expect(has(lintStory(f), 'verzonnen getal 7')).toBe(true);
  });

  it('kent lijstje: een voorwerp en 2 tot 4 woorden, met optioneel nadruk en vink', () => {
    const f: Film = {
      ...goodStory(),
      scene: { sjabloon: 'lijstje', voorwerp: 'notebook', woorden: [all('weight'), all('sets'), all('reps')], regel: 2, nadruk: 3, vink: 'payoff' },
    };
    expect(lintStory(f)).toEqual([]);
    expect(has(lintStory({ ...f, scene: { ...f.scene!, woorden: [all('weight')] } }), 'scene.woorden: 2 tot 4')).toBe(true);
    expect(has(lintStory({ ...f, scene: { ...f.scene!, vink: 9 } }), 'scene.vink 9 bestaat niet')).toBe(true);
    expect(has(lintStory({ ...f, scene: { ...f.scene!, voorwerp: 'unicorn' } }), 'voorwerp "unicorn"')).toBe(true);
  });

  it('laat een liniaal op de as door: drie of meer streepjes met een vaste stap', () => {
    const f = goodStory();
    f.scene!.as = { van: 0, tot: 10, streepjes: [0, 2, 4, 6, 8, 10].map((op) => ({ op })) };
    expect(lintStory(f)).toEqual([]);
    // Ook met labels die aftellen (reps left: 5 4 3 2 1 0).
    f.scene!.as = { van: 0, tot: 10, streepjes: ['5', '4', '3', '2', '1', '0'].map((label, i) => ({ op: i * 2, label })) };
    expect(lintStory(f)).toEqual([]);
  });

  it('maar geen streepjes zonder vaste stap: dan is elk getal een bewering', () => {
    const f = goodStory();
    f.scene!.as = { van: 0, tot: 800, streepjes: [0, 280, 560, 800].map((op) => ({ op })) };
    expect(has(lintStory(f), 'verzonnen getal 280 in een streepje')).toBe(true);
  });
});
