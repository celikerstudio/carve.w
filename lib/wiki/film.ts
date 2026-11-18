import { TIP_LANGUAGES, type TipKind } from './tips';

/**
 * De film bij een tip van de dag (Carve-AI ADR-128): één vertelvorm met ingevulde vakjes, onder
 * `film:` bij de tip in `content/tips/<slug>.yaml`. De app maakt er met één engine beeld en
 * beweging van.
 *
 * @ai-why: De data zegt wát er uitgelegd wordt, nooit hoe het eruitziet (ADR-121 §1). Hier staan dus
 *   geen kleuren, seconden of overgangen. Zo maakt elke verbetering aan de engine alle films beter.
 * @ai-why: De grenzen (woorden per zin, verplichte zin-plekken) staan hier en niet alleen in de
 *   skill `tip-film`, omdat een grens die alleen in een prompt staat bij de eerste haast wordt overschreden.
 * @ai-why: Geen v1-pad naast v2. Er is nooit een v1-film gepubliceerd (ADR-128 Context), dus een
 *   v1-film is een lintfout met de opdracht hem te herschrijven, in plaats van een tweede lint.
 * @ai-gotcha: Velden en vormen worden alleen toegevoegd, nooit hernoemd of weggehaald (ADR-121 §5).
 * @ai-sync: ../Carve-AI/Carve AI/App/Models/Wiki/TipStory.swift (TipFilm2, Vakjes en Mechanism: zelfde veldnamen en zelfde rekensom)
 * @ai-sync: ../Carve-AI/Carve AITests/TipStoryTests.swift (de gedeelde testtabel van de rekensom)
 * @ai-sync: ../Carve-AI/docs/decisions/ADR-128-tipfilm-vertelvormen-en-props.md (§2 de vormen, §5b de draai, §6 het formaat)
 */

export const FILM_VERSION = 2;

/**
 * De vormen die de app tekent; alles anders speelt daar als `kort` en is hier een fout (ADR-128 §2).
 * @ai-context: `verhaal` (aanvulling 2026-11-18) kent de app pas na de update met de nieuwe speler.
 *   Tot die live staat speelt een `verhaal`-film in de app als `kort` (haak en payoff). Dat is geen
 *   probleem zolang hij niet gekeurd wordt: keuren gebeurt op het toestel, en daar zie je het verschil.
 */
export const FORMS = ['mechanisme', 'kort', 'verhaal'] as const;
export type Form = (typeof FORMS)[number];

export const CATEGORIES = ['cafeine', 'slaap', 'eiwit', 'training', 'stappen'] as const;

export type Localized = Record<string, string>;

export interface Amount {
  waarde: number;
  eenheid?: string;
  /** Het nummer van de bron in de frontmatter van het artikel (vanaf 1). */
  ref?: number;
  /** Letterlijk citaat uit het artikel waar het getal in staat (ADR-121 §6). */
  bron?: string;
}

export interface Curve {
  soort: string;
  uur?: number;
  ref?: number;
  bron?: string;
}

export interface Evidence {
  ref?: number;
  bron?: string;
}

export interface Vakjes {
  start?: Amount;
  curve?: Curve;
  van?: string;
  moment?: { om: string; label?: Localized; prop?: string };
  draai?: { van: string };
  bewijs?: Evidence;
}

/** Een plek op de as: een getal in de eenheid van de as, of een kloktijd "HH:MM". */
export type Pos = number | string;
/** Bij welke regel een beweging hoort (vanaf 1), of `payoff`. Het beeld start na die regel (ADR-128 §2a). */
export type RegelRef = number | 'payoff';

/**
 * De scène van een `verhaal`-film: één sjabloon met een paar invulvelden (ADR-128, aanvulling
 * 2026-11-18 §5). Geen kleuren, seconden of posities in punten: dat beslist de app.
 * @ai-sync: ../Carve-AI/Scripts/film_props/prototype/tip1.html (de referentie van tijdlijn)
 */
export interface Scene {
  sjabloon: string;
  as?: { label?: Localized; van: Pos; tot: Pos; streepjes?: { op: Pos; label?: string }[] };
  lijn?: { soort?: string; uur?: number; begin?: Pos; knik?: Pos; label?: Localized; regel?: RegelRef };
  moment?: { op: Pos; label: Localized; regel: RegelRef };
  stip?: { label: Localized; regel: RegelRef; na?: Localized };
  verschuif?: { naar: Pos; regel: RegelRef };
  punt?: { op: Pos; label: Localized; regel: RegelRef };
  banden?: { van: Pos; tot: Pos; label?: Localized; regel: RegelRef }[];
  puls?: RegelRef;
  voorwerp?: string;
  aantal?: number;
  stuk?: Localized;
  som?: Localized;
  regel?: RegelRef;
  /** Vergelijken: de linker en de rechter balk. De hoogte volgt `waarde`, relatief aan de grootste. */
  links?: CompareSide;
  rechts?: CompareSide;
  /** Lijstje: 2 tot 4 woorden die zich naast het voorwerp schrijven, bij `regel`. */
  woorden?: Localized[];
  /** Lijstje: de woorden worden geel. */
  nadruk?: RegelRef;
  /** Lijstje: een vinkje. */
  vink?: RegelRef;
}

/** Een balk van `vergelijken`: tekst eronder, optioneel een tekst erboven. */
export interface CompareSide {
  label: Localized;
  waarde: number;
  boven?: Localized;
  regel: RegelRef;
}

// @ai-why: `vergelijken` en `lijstje` kwamen erbij in de ronde van tip 7 t/m 20 (2026-11-18). Met alleen
//   tijdlijn en plafond werd bijna elke tip dezelfde gele lijn (Furkan: "kopieën van elkaar").
// @ai-sync: ../Carve-AI/Carve AI/App/Models/Wiki/TipTalk.swift (TalkScene.init: dezelfde sjablonen)
export const SCENE_TEMPLATES = ['tijdlijn', 'plafond', 'optellen', 'vergelijken', 'lijstje'] as const;
const SCENE_KEYS: Record<(typeof SCENE_TEMPLATES)[number], string[]> = {
  tijdlijn: ['sjabloon', 'as', 'lijn', 'moment', 'stip', 'verschuif', 'puls'],
  plafond: ['sjabloon', 'as', 'lijn', 'punt', 'banden', 'puls'],
  optellen: ['sjabloon', 'voorwerp', 'aantal', 'stuk', 'som', 'regel'],
  vergelijken: ['sjabloon', 'links', 'rechts'],
  lijstje: ['sjabloon', 'voorwerp', 'woorden', 'regel', 'nadruk', 'vink'],
};
const LINE_KINDS = ['stijgt', 'daalt', 'halfwaarde'];

/**
 * De krijtbibliotheek: voorwerpen die een scène mag tekenen.
 * @ai-sync: ../Carve-AI/Scripts/film_props/out/chalk (één PNG per naam; komt een voorwerp erbij, dan hier ook)
 */
export const CHALK_PROPS = ['alarm-clock', 'arm-flex', 'barbell', 'bathroom-scale', 'bed', 'belly', 'bench', 'blood-tube', 'brain', 'bread', 'broccoli', 'calendar', 'clock', 'coffee-cup', 'drumstick', 'dumbbell', 'egg', 'figure', 'figure-back', 'figure-lift', 'figure-plate', 'figure-run', 'figure-sit', 'figure-sleep', 'flame', 'food-scale', 'group', 'heart', 'hourglass', 'ice-cube', 'kettlebell', 'measuring-tape', 'moon', 'notebook', 'oatmeal', 'pill', 'plate', 'price-tag', 'rice-bowl', 'scoop', 'shaker', 'sneaker', 'stopwatch', 'sun', 'water-drop', 'water-glass', 'weight-plate', 'wine-glass'];

export interface Film {
  v: number;
  /**
   * De hash van de film zoals Furkan hem goedkeurde (`scripts/wiki/film-hash.ts`). Alleen als die
   * nog klopt gaat de film naar de app.
   * @ai-why: Een hash en geen `true`. Met een vlag zou een film die na de keuring nog bewerkt werd
   *   ongekeurd live gaan, want de vlag blijft gewoon staan.
   */
  reviewed?: string;
  /** Wat er anders moet, uit de keuring. De volgende schrijfronde leest dit. */
  review_note?: string;
  /**
   * Het volgnummer van de film, zodat Furkan hem in admin terugvindt ("film 12"). Uniek over alle
   * films; de app toont het alleen in de keuring en de lijst live films.
   * @ai-why: In de film zelf en niet in een losse lijst: dan reist het mee naar de keuring en de live
   *   lijst in de app, en kan een film niet zonder nummer in een ronde terechtkomen.
   */
  nr?: number;
  vorm?: string;
  categorie?: string;
  haak?: Localized;
  payoff?: Localized;
  sub?: Localized;
  prop?: string;
  mythe?: boolean;
  zinnen?: Record<string, Localized>;
  vakjes?: Vakjes;
  /**
   * Korte vorm: wat je dacht, platte tekst ("21 dagen"). Hoort bij `klopt` en de zin `uitkomst`:
   * alle drie of geen (Carve-AI ADR-128, aanvulling 2026-11-09). Het label ("Wat je dacht:") zet de app.
   */
  dacht?: Localized;
  /** Korte vorm: wat klopt ("59 tot 66 dagen"). */
  klopt?: Localized;
  /**
   * Vorm verhaal: de regels die Furkan zegt, in volgorde, elk een hele zin (ADR-128 §2b). De payoff
   * komt erna en staat apart, zoals bij elke vorm.
   */
  regels?: Localized[];
  /** Vorm verhaal: het beeld (ADR-128 §5). */
  scene?: Scene;
  /** Alleen om een v1-film te herkennen; v2 heeft geen scènes. */
  scenes?: unknown;
}

/**
 * Eenheden voor een hoeveelheid: echte maten, die in elke taal hetzelfde geschreven worden.
 * @ai-why: De eerste agentronde (2026-11-08) vulde glazen met "99 studies" en "20 experts" om aan
 *   een eis te voldoen. Een aantal onderzoeken is geen hoeveelheid om uit te rekenen of naast een
 *   andere te zetten. Heeft een tip geen echte maat, dan krijgt hij `kort` of geen film.
 */
export const MEASURE_UNITS = ['g', 'mg', 'kg', 'ml', 'l', 'h', 'min', 'd', 'wk', 'kcal', '%', 'mg/dL', 'g/kg', 'mg/kg', 'IU', 'µg', 'sets', 'reps'];

export const LIMITS = {
  hookWords: 10,
  payoffWords: 8,
  subWords: 10,
  sentenceWords: 8,
  momentLabelWords: 2,
  /** "Wat je dacht: 21 dagen" moet op één regel passen, ook in het Duits. */
  contrastWords: 5,
  /** Een label in de scène ("you start cutting") staat naast een lijn en moet kort blijven. */
  sceneLabelWords: 3,
  regelsMin: 2,
  regelsMax: 5,
} as const;

/** De zin-plekken van het mechanisme, in beeldvolgorde (ADR-128 §5a). */
export const MECHANISM_SLOTS = ['werkt', 'halveert', 'moment', 'draai'] as const;
const PLACEHOLDERS = ['moment', 'draai'];

/**
 * De zin-plekken van de korte vorm met voor en na: `aanloop` (optioneel) vóór de draai, `uitkomst`
 * erna, als gewone zin met het getal als kernwoord (ADR-128, aanvulling 2026-11-09 §1).
 * @ai-sync: ../Carve-AI/Carve AI/App/Models/Wiki/TipStory.swift (ShortContrast: dezelfde namen)
 */
export const SHORT_SLOTS = ['aanloop', 'uitkomst'] as const;

/**
 * Het velden-contract met de app (`TipFilm2` en `Vakjes`). Een veld dat hier niet staat weigert
 * `lintFilm`, zodat er via de YAML nooit iets over vorm in een film komt en een typefout opvalt.
 */
const FILM_KEYS = ['v', 'reviewed', 'review_note', 'nr', 'vorm', 'categorie', 'haak', 'payoff', 'sub', 'prop', 'mythe', 'zinnen', 'vakjes', 'dacht', 'klopt', 'regels', 'scene'];
const VAKJES_KEYS: Record<Form, string[]> = {
  mechanisme: ['start', 'curve', 'van', 'moment', 'draai'],
  kort: ['bewijs'],
  verhaal: ['bewijs'],
};

/**
 * @ai-why: Turks en Duits plakken woorden aan elkaar of hebben meer lidwoorden. Een paar woorden
 *   speling, zodat de grens over de vorm gaat en niet over de taal.
 */
const SLACK: Partial<Record<string, number>> = { de: 1, fr: 2, es: 1, pt: 1 };

const words = (s: string) => s.replace(/\*/g, '').split(/\s+/).filter(Boolean).length;

/** Alle getallen in een tekst: "20–40 g" → [20, 40], "1,6 g/kg" → [1.6]. */
export function numbersIn(text: string): number[] {
  return [...text.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => Number(m[0].replace(',', '.')));
}

// MARK: - Rekensom van het mechanisme

/** "16:00" → 16, "16:30" → 16,5. Zelfde regels als `Mechanism.hour` in Swift. */
export function hourOf(text: unknown): number | undefined {
  if (typeof text !== 'string') return undefined;
  const parts = text.split(':');
  if (parts.length !== 2 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) return undefined;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  return h >= 0 && h <= 24 && m >= 0 && m < 60 ? h + m / 60 : undefined;
}

/**
 * Hoeveel er nog is op uur `hour` als het om `since` begon: `start * 0.5 ** ((hour - since) / halfLife)`.
 * @ai-sync: ../Carve-AI/Carve AI/App/Models/Wiki/TipStory.swift (Mechanism.level; dezelfde formule, anders rekent de lint iets anders na dan de app toont)
 */
export function level(start: number, halfLife: number, hour: number, since: number): number {
  return start * 0.5 ** ((hour - since) / halfLife);
}

export interface MechanismValues {
  atMoment: number;
  atMomentAfterTwist: number;
  hoursBeforeMoment: number;
  /** De waarden voor `{moment}` en `{draai}`: afgerond zoals de app ze toont. */
  placeholders: Record<string, string>;
}

/** De uitkomsten van een mechanisme, of undefined als een vakje ontbreekt of niet klopt. */
export function mechanismValues(vakjes: Vakjes | undefined): MechanismValues | undefined {
  const v = vakjes;
  const from = hourOf(v?.van);
  const at = hourOf(v?.moment?.om);
  const twist = hourOf(v?.draai?.van);
  if (!v?.start || !v.curve || v.curve.soort !== 'halfwaarde' || !(Number(v.curve.uur) > 0)) return undefined;
  if (from === undefined || at === undefined || twist === undefined || !(at > from) || !(at > twist)) return undefined;
  if (typeof v.start.waarde !== 'number') return undefined;
  const atMoment = level(v.start.waarde, Number(v.curve.uur), at, from);
  const atMomentAfterTwist = level(v.start.waarde, Number(v.curve.uur), at, twist);
  return {
    atMoment,
    atMomentAfterTwist,
    hoursBeforeMoment: at - twist,
    placeholders: { moment: String(Math.round(atMoment)), draai: String(Math.round(atMomentAfterTwist)) },
  };
}

/** Getallen die een kloktijd laat zien: "16:00" is 16 en 0, en op een 12-uursklok ook 4. */
function clockNumbers(text: unknown): number[] {
  if (typeof text !== 'string') return [];
  const out = numbersIn(text);
  const h = out[0];
  if (h !== undefined && h > 12) out.push(h - 12);
  return out;
}

// MARK: - Inlezen

/** Een film uit de YAML, of undefined als de tip er geen heeft. Vormfouten vangt `lintFilm`. */
export function parseFilm(raw: unknown): Film | undefined {
  if (raw === undefined || raw === null) return undefined;
  const f = raw as Record<string, unknown>;
  // Een v1-film (scenes) wordt niet vertaald: lintFilm weigert hem met de opdracht hem te herschrijven.
  return { ...f, v: Number(f.v) } as unknown as Film;
}

// MARK: - Lint

/**
 * Alles wat een film ongeschikt maakt. Leeg = goed.
 *
 * @param articleText de tekst van het artikel waar de tip bij hoort; elk `bron` moet daar letterlijk
 *   in staan, en het getal van het vakje in dat citaat (ADR-121 §6).
 */
export function lintFilm(film: Film, kind: TipKind, articleText: string, sourceCount = 0): string[] {
  if (film.v === 1 || film.scenes !== undefined) {
    return ['v1 bestaat niet meer (scènes): schrijf de film opnieuw als v2 volgens Carve-AI ADR-128 (vorm, vakjes, zinnen)'];
  }
  const errors: string[] = [];
  if (film.v !== FILM_VERSION) errors.push(`v moet ${FILM_VERSION} zijn, niet ${film.v}`);
  const extraKeys = Object.keys(film).filter((k) => !FILM_KEYS.includes(k));
  if (extraKeys.length) errors.push(`onbekend veld ${extraKeys.join(', ')}; vorm hoort in de engine, niet in de film`);

  const form = film.vorm as Form;
  const knownForm = (FORMS as readonly string[]).includes(film.vorm ?? '');
  if (!knownForm) errors.push(`vorm "${film.vorm}" bestaat nog niet in de app; kies uit ${FORMS.join(', ')}`);
  if (!(CATEGORIES as readonly string[]).includes(film.categorie ?? '')) errors.push(`categorie "${film.categorie}" onbekend; kies uit ${CATEGORIES.join(', ')}`);
  if (film.mythe !== undefined && typeof film.mythe !== 'boolean') errors.push('mythe moet true of false zijn');
  if (film.nr !== undefined && !(Number.isInteger(film.nr) && film.nr > 0)) errors.push(`nr ${film.nr} moet een heel getal boven 0 zijn`);
  // @ai-why: Bij verhaal is de haak een vraag en nooit de mythe als bewering (ADR-128 aanvulling 2026-11-18 §3).
  if (kind === 'myth' && form !== 'verhaal' && film.mythe !== true) errors.push('een mythe-tip heeft `mythe: true` (de haak is de bewering)');

  const vakjes = film.vakjes ?? {};
  if (knownForm) {
    const extraVakjes = Object.keys(vakjes).filter((k) => !VAKJES_KEYS[form].includes(k));
    if (extraVakjes.length) errors.push(`vakjes ${extraVakjes.join(', ')} horen niet bij vorm ${form}`);
  }

  const plainArticle = normalize(articleText);
  const citations: string[] = [];
  const values = form === 'mechanisme' ? mechanismValues(vakjes) : undefined;

  /** Bron-controle voor één vakje: ref bestaat, citaat staat letterlijk in het artikel, getal staat in het citaat. */
  const checkSource = (at: string, ref: unknown, bron: unknown, number?: number) => {
    if (!Number.isInteger(ref) || (ref as number) < 1 || (ref as number) > sourceCount) {
      errors.push(`${at}: ref ${ref ?? 'ontbreekt'} bestaat niet (het artikel heeft ${sourceCount} bronnen)`);
    }
    const quote = typeof bron === 'string' ? bron.trim() : '';
    if (!quote) {
      errors.push(`${at}: bron ontbreekt (een letterlijk citaat uit het artikel)`);
      return;
    }
    citations.push(quote);
    // Twee citaten mogen, gescheiden door "…": elk deel moet er letterlijk in staan.
    for (const part of quote.split(/\s*(?:…|\.\.\.)\s*/).filter(Boolean)) {
      if (!plainArticle.includes(normalize(part))) errors.push(`${at}: bron staat niet letterlijk in het artikel: "${part}"`);
    }
    if (number !== undefined && !numbersIn(quote).includes(number)) errors.push(`${at}: getal ${number} staat niet in de bron`);
  };

  const localized = (value: unknown, what: string, maxWords: number, fill?: Record<string, string>, optional = false) => {
    if (optional && value === undefined) return;
    const loc = (value ?? {}) as Localized;
    for (const lang of TIP_LANGUAGES) {
      const raw = typeof loc[lang] === 'string' ? loc[lang].trim() : '';
      if (!raw) {
        errors.push(`${what} ${lang}: ontbreekt`);
        continue;
      }
      // Tel na het invullen: "{moment}" wordt "36" en telt als één woord, net als in beeld.
      const s = raw.replace(/\{(\w+)\}/g, (_m, key: string) => fill?.[key] ?? '0');
      const w = words(s);
      if (w > maxWords + (SLACK[lang] ?? 0)) errors.push(`${what} ${lang}: ${w} woorden (max ${maxWords})`);
      if (s.includes('—')) errors.push(`${what} ${lang}: em-dash ("—")`);
      const stars = (s.match(/\*/g) ?? []).length;
      if (stars % 2 !== 0) errors.push(`${what} ${lang}: een * zonder partner`);
      if (stars > 2) errors.push(`${what} ${lang}: meer dan één kernwoord gemarkeerd`);
    }
  };

  localized(film.haak, 'haak', LIMITS.hookWords);
  localized(film.payoff, 'payoff', LIMITS.payoffWords);
  localized(film.sub, 'sub', LIMITS.subWords, undefined, true);
  const textsForNumbers: Localized[] = [film.haak, film.payoff, film.sub].filter(Boolean) as Localized[];

  if (form === 'kort') {
    if (vakjes.bewijs) checkSource('bewijs', vakjes.bewijs.ref, vakjes.bewijs.bron);
    const extraSlots = Object.keys(film.zinnen ?? {}).filter((k) => !(SHORT_SLOTS as readonly string[]).includes(k));
    if (extraSlots.length) errors.push(`zinnen ${extraSlots.join(', ')} horen niet bij vorm kort (zin-plekken: ${SHORT_SLOTS.join(', ')})`);
    // Voor en na: dacht, klopt en de uitkomst samen, of geen van drie (dan speelt de kale korte vorm).
    // @ai-why: Met maar een deel speelt de app de kale vorm; de schrijver denkt dan dat er voor en na in beeld staat.
    if (film.dacht !== undefined || film.klopt !== undefined || film.zinnen !== undefined) {
      const together = 'dacht, klopt en zin uitkomst horen bij elkaar (ADR-128, aanvulling 2026-11-09)';
      if (!film.dacht) errors.push(`dacht ontbreekt: ${together}`);
      if (!film.klopt) errors.push(`klopt ontbreekt: ${together}`);
      if (!film.zinnen?.uitkomst) errors.push(`zin uitkomst ontbreekt: ${together}`);
      for (const [what, loc] of [['dacht', film.dacht], ['klopt', film.klopt]] as const) {
        if (!loc) continue;
        localized(loc, what, LIMITS.contrastWords);
        textsForNumbers.push(loc);
        for (const lang of TIP_LANGUAGES) {
          if ((loc[lang] ?? '').includes('*')) errors.push(`${what} ${lang}: geen kernwoord, dit is platte tekst (het label zet de app)`);
        }
      }
      for (const slot of SHORT_SLOTS) {
        const loc = film.zinnen?.[slot];
        if (!loc) continue;
        localized(loc, `zin ${slot}`, LIMITS.sentenceWords);
        textsForNumbers.push(loc);
      }
    }
  }

  if (form === 'mechanisme') {
    if (film.dacht !== undefined || film.klopt !== undefined) errors.push('dacht en klopt horen alleen bij vorm kort');
    const extraSlots = Object.keys(film.zinnen ?? {}).filter((k) => !(MECHANISM_SLOTS as readonly string[]).includes(k));
    if (extraSlots.length) errors.push(`zinnen ${extraSlots.join(', ')} horen niet bij vorm mechanisme (zin-plekken: ${MECHANISM_SLOTS.join(', ')})`);

    const { start, curve, moment, draai } = vakjes;
    if (!start) errors.push('vakje start ontbreekt');
    else {
      if (typeof start.waarde !== 'number' || !(start.waarde > 0)) errors.push('start.waarde moet een getal boven 0 zijn');
      if (!start.eenheid) errors.push('start.eenheid ontbreekt');
      else if (!MEASURE_UNITS.includes(start.eenheid)) errors.push(`start.eenheid "${start.eenheid}" is geen maat (kies uit ${MEASURE_UNITS.join(', ')})`);
      checkSource('start', start.ref, start.bron, typeof start.waarde === 'number' ? start.waarde : undefined);
    }
    if (!curve) errors.push('vakje curve ontbreekt');
    else {
      if (curve.soort !== 'halfwaarde') errors.push(`curve.soort "${curve.soort}" onbekend; alleen halfwaarde`);
      if (!(Number(curve.uur) > 0)) errors.push('curve.uur moet een getal boven 0 zijn');
      checkSource('curve', curve.ref, curve.bron, Number(curve.uur) > 0 ? Number(curve.uur) : undefined);
    }
    const from = hourOf(vakjes.van);
    if (vakjes.van === undefined) errors.push('vakje van ontbreekt');
    else if (from === undefined) errors.push(`van "${vakjes.van}" is geen tijd (HH:MM)`);
    const at = hourOf(moment?.om);
    if (!moment) errors.push('vakje moment ontbreekt');
    else {
      if (at === undefined) errors.push(`moment.om "${moment.om}" is geen tijd (HH:MM)`);
      localized(moment.label, 'moment.label', LIMITS.momentLabelWords);
    }
    const twist = hourOf(draai?.van);
    // ADR-128 §5b: elke vorm heeft een draai, de ene handeling die de gebruiker verandert.
    if (!draai) errors.push('vakje draai ontbreekt (ADR-128 §5b: elke vorm heeft een draai, de ene handeling die de gebruiker verandert)');
    else if (twist === undefined) errors.push(`draai.van "${draai.van}" is geen tijd (HH:MM)`);
    if (at !== undefined && from !== undefined && !(at > from)) errors.push('moment.om moet na van liggen');
    if (at !== undefined && twist !== undefined && !(at > twist)) errors.push('moment.om moet na draai.van liggen');

    // Zinnen: alle vier de plekken, met alleen {moment} en {draai} als plekhouder.
    for (const slot of MECHANISM_SLOTS) {
      const loc = film.zinnen?.[slot];
      if (!loc) {
        errors.push(`zin ${slot} ontbreekt`);
        continue;
      }
      localized(loc, `zin ${slot}`, LIMITS.sentenceWords, values?.placeholders);
      textsForNumbers.push(loc);
      for (const lang of TIP_LANGUAGES) {
        for (const m of (loc[lang] ?? '').matchAll(/\{(\w*)\}/g)) {
          if (!PLACEHOLDERS.includes(m[1])) errors.push(`zin ${slot} ${lang}: plekhouder {${m[1]}} bestaat niet (alleen ${PLACEHOLDERS.map((p) => `{${p}}`).join(' en ')})`);
        }
      }
    }
  }

  // Kloktijden en labels van de scène, voor de getallencontrole hieronder.
  const sceneClock: number[] = [];
  const sceneTexts: string[] = [];

  if (form === 'verhaal') {
    if (film.dacht !== undefined || film.klopt !== undefined) errors.push('dacht en klopt horen alleen bij vorm kort');
    if (film.zinnen !== undefined) errors.push('zinnen horen niet bij vorm verhaal; de tekst staat in regels');
    if (vakjes.bewijs) checkSource('bewijs', vakjes.bewijs.ref, vakjes.bewijs.bron);

    // De haak is de vraag die de kijker zich stelt (ADR-128 aanvulling 2026-11-18 §3).
    for (const lang of TIP_LANGUAGES) {
      const q = (film.haak?.[lang] ?? '').replace(/\*/g, '').trim();
      if (q && !q.endsWith('?')) errors.push(`haak ${lang}: geen vraag (vorm verhaal opent met de vraag)`);
    }

    const regels = Array.isArray(film.regels) ? film.regels : [];
    if (regels.length < LIMITS.regelsMin || regels.length > LIMITS.regelsMax) {
      errors.push(`vorm verhaal heeft ${LIMITS.regelsMin} tot ${LIMITS.regelsMax} regels, niet ${regels.length}`);
    }
    regels.forEach((loc, i) => {
      localized(loc, `regel ${i + 1}`, LIMITS.sentenceWords);
      textsForNumbers.push(loc);
      // §2b: een regel is een hele zin, zodat het beeld nooit midden in een zin start.
      for (const lang of TIP_LANGUAGES) {
        const t = (loc?.[lang] ?? '').replace(/\*/g, '').trim();
        if (t && !/[.!?…]$/.test(t)) errors.push(`regel ${i + 1} ${lang}: geen hele zin (eindigt niet op . ! of ?; ADR-128 §2b)`);
      }
    });

    lintScene(film.scene, regels.length);
  }

  /** De scène van een verhaal: sjabloon, velden, regels, posities, labels (ADR-128 §5). */
  function lintScene(scene: Scene | undefined, regelCount: number) {
    if (!scene || typeof scene !== 'object') {
      errors.push('scene ontbreekt (vorm verhaal heeft een scène, ADR-128 §5)');
      return;
    }
    const tpl = scene.sjabloon as (typeof SCENE_TEMPLATES)[number];
    if (!(SCENE_TEMPLATES as readonly string[]).includes(tpl)) {
      errors.push(`scene: sjabloon "${scene.sjabloon}" bestaat niet in de app; kies uit ${SCENE_TEMPLATES.join(', ')}`);
      return;
    }
    const extra = Object.keys(scene).filter((k) => !SCENE_KEYS[tpl].includes(k));
    if (extra.length) errors.push(`scene: onbekend veld ${extra.join(', ')} (sjabloon ${tpl} kent ${SCENE_KEYS[tpl].join(', ')})`);

    const regel = (at: string, r: unknown) => {
      if (r === 'payoff') return;
      if (!(Number.isInteger(r) && (r as number) >= 1 && (r as number) <= regelCount)) errors.push(`${at} ${r ?? '(leeg)'} bestaat niet (1 tot ${regelCount}, of payoff)`);
    };
    const label = (at: string, loc: unknown, optional = false) => {
      if (optional && loc === undefined) return;
      localized(loc, at, LIMITS.sceneLabelWords);
      if (loc) textsForNumbers.push(loc as Localized);
    };
    const value = (p: unknown): number | undefined => (typeof p === 'number' ? p : hourOf(p));
    const noteClock = (p: unknown) => {
      if (typeof p === 'string') sceneClock.push(...clockNumbers(p));
    };

    if (tpl === 'optellen') {
      if (!scene.voorwerp || !CHALK_PROPS.includes(scene.voorwerp)) errors.push(`scene: voorwerp "${scene.voorwerp}" staat niet in de krijtbibliotheek`);
      if (!(Number.isInteger(scene.aantal) && scene.aantal! >= 2 && scene.aantal! <= 5)) errors.push('scene.aantal moet een heel getal van 2 tot 5 zijn');
      label('scene.stuk', scene.stuk);
      label('scene.som', scene.som);
      regel('scene.regel', scene.regel);
      return;
    }

    if (tpl === 'vergelijken') {
      for (const side of ['links', 'rechts'] as const) {
        const c = scene[side];
        if (!c) {
          errors.push(`scene.${side} ontbreekt (vergelijken heeft twee balken)`);
          continue;
        }
        if (!(typeof c.waarde === 'number' && c.waarde >= 0)) errors.push(`scene.${side}.waarde moet een getal van 0 of meer zijn`);
        label(`scene.${side}.label`, c.label);
        label(`scene.${side}.boven`, c.boven, true);
        regel(`scene.${side}.regel`, c.regel);
      }
      if (scene.links && scene.rechts && !(scene.links.waarde > 0 || scene.rechts.waarde > 0)) errors.push('scene: vergelijken met twee balken van 0 toont niets');
      return;
    }

    if (tpl === 'lijstje') {
      if (!scene.voorwerp || !CHALK_PROPS.includes(scene.voorwerp)) errors.push(`scene: voorwerp "${scene.voorwerp}" staat niet in de krijtbibliotheek`);
      const words = Array.isArray(scene.woorden) ? scene.woorden : [];
      if (words.length < 2 || words.length > 4) errors.push(`scene.woorden: 2 tot 4, niet ${words.length}`);
      words.forEach((w, i) => label(`scene.woorden ${i + 1}`, w));
      regel('scene.regel', scene.regel);
      if (scene.nadruk !== undefined) regel('scene.nadruk', scene.nadruk);
      if (scene.vink !== undefined) regel('scene.vink', scene.vink);
      return;
    }

    const as = scene.as;
    const lo = value(as?.van);
    const hi = value(as?.tot);
    if (!as || lo === undefined || hi === undefined || !(hi > lo)) {
      errors.push('scene.as wil een van en een tot (getal of HH:MM), met tot na van');
    } else {
      noteClock(as.van);
      noteClock(as.tot);
    }
    if (as) label('scene.as.label', as.label, true);
    const inAxis = (at: string, p: unknown) => {
      const v = value(p);
      if (v === undefined) errors.push(`${at} "${p}" is geen getal of HH:MM`);
      else if (lo !== undefined && hi !== undefined && (v < lo || v > hi)) errors.push(`${at} ${p} valt buiten de as (${as!.van} tot ${as!.tot})`);
      noteClock(p);
    };
    const ticks = as?.streepjes ?? [];
    // @ai-why: Een liniaal (0 2 4 6 8, of 5 4 3 2 1 0) beweert niets; hij geeft de lijn een maat
    //   (Furkan 2026-11-18: "anders betekent het niet zo veel"). Drie of meer streepjes met een vaste
    //   stap tellen daarom niet als getallen die in een citaat moeten staan. Losse streepjes (280 en
    //   560) zijn wél een bewering en blijven getoetst.
    const shown = ticks.map((st) => (st.label === undefined ? (typeof st.op === 'number' ? st.op : NaN) : Number(String(st.label).replace(',', '.'))));
    const step = shown.length > 1 ? shown[1] - shown[0] : 0;
    const isRuler = shown.length >= 3 && step !== 0 && shown.every((n, i) => Number.isFinite(n) && (i === 0 || Math.abs(n - shown[i - 1] - step) < 1e-9));
    for (const [i, st] of ticks.entries()) {
      inAxis(`scene.as.streepjes ${i + 1}`, st.op);
      // Zonder label zet de app het getal of de kloktijd zelf neer, in de notatie van de taal ("0,8").
      if (st.label === undefined) {
        if (typeof st.op === 'number' && !isRuler) sceneTexts.push(String(st.op));
      } else if (typeof st.label !== 'string' || !st.label) errors.push(`scene.as.streepjes ${i + 1}: label moet tekst zijn`);
      else if (!isRuler) sceneTexts.push(st.label);
    }

    if (tpl === 'tijdlijn') {
      const l = scene.lijn ?? {};
      if (!LINE_KINDS.includes(l.soort ?? '')) errors.push(`scene.lijn.soort "${l.soort}" onbekend; kies uit ${LINE_KINDS.join(', ')}`);
      if (l.soort === 'halfwaarde') {
        if (!(Number(l.uur) > 0)) errors.push('scene.lijn.uur moet bij halfwaarde een getal boven 0 zijn');
        if (l.begin === undefined) errors.push('scene.lijn.begin ontbreekt bij halfwaarde');
      }
      if (l.begin !== undefined) inAxis('scene.lijn.begin', l.begin);
      if (scene.moment) {
        inAxis('scene.moment.op', scene.moment.op);
        label('scene.moment.label', scene.moment.label);
        regel('scene.moment.regel', scene.moment.regel);
      }
      if (!scene.stip) errors.push('scene.stip ontbreekt (de stip op de punt van de lijn draagt het label)');
      else {
        label('scene.stip.label', scene.stip.label);
        label('scene.stip.na', scene.stip.na, true);
        regel('scene.stip.regel', scene.stip.regel);
      }
      if (scene.verschuif) {
        inAxis('scene.verschuif.naar', scene.verschuif.naar);
        regel('scene.verschuif.regel', scene.verschuif.regel);
        if (l.begin === undefined) errors.push('scene.verschuif wil een lijn.begin om vanaf te schuiven');
      }
    }

    if (tpl === 'plafond') {
      const l = scene.lijn ?? {};
      if (l.knik === undefined) errors.push('scene.lijn.knik ontbreekt (waar de lijn afvlakt)');
      else inAxis('scene.lijn.knik', l.knik);
      label('scene.lijn.label', l.label, true);
      if (l.regel !== undefined) regel('scene.lijn.regel', l.regel);
      if (scene.punt) {
        inAxis('scene.punt.op', scene.punt.op);
        label('scene.punt.label', scene.punt.label);
        regel('scene.punt.regel', scene.punt.regel);
      }
      for (const [i, b] of (scene.banden ?? []).entries()) {
        inAxis(`scene.banden ${i + 1}.van`, b.van);
        inAxis(`scene.banden ${i + 1}.tot`, b.tot);
        label(`scene.banden ${i + 1}.label`, b.label, true);
        regel(`scene.banden ${i + 1}.regel`, b.regel);
      }
    }
    if (scene.puls !== undefined) regel('scene.puls', scene.puls);
  }

  // ADR-128 §6: een getal in beeld is een vakje, een afgeleide waarde, een kloktijd, of staat in een citaat.
  const allowed: number[] = [...citations.flatMap(numbersIn), ...sceneClock, 0];
  if (form === 'mechanisme') {
    if (typeof vakjes.start?.waarde === 'number') allowed.push(vakjes.start.waarde);
    if (Number(vakjes.curve?.uur) > 0) allowed.push(Number(vakjes.curve!.uur));
    allowed.push(...clockNumbers(vakjes.van), ...clockNumbers(vakjes.moment?.om), ...clockNumbers(vakjes.draai?.van));
    if (values) allowed.push(values.atMoment, values.atMomentAfterTwist, values.hoursBeforeMoment, Math.round(values.atMoment), Math.round(values.atMomentAfterTwist));
  }
  // "About 9 hours" uit een geciteerde 8,8: een heel getal mag de afronding van een geciteerd getal zijn.
  const explained = (n: number) => allowed.some((a) => Math.abs(a - n) < 0.05 || (Number.isInteger(n) && Math.round(a) === n));
  const seen = new Set<string>();
  for (const loc of textsForNumbers) {
    for (const lang of TIP_LANGUAGES) {
      const text = (loc[lang] ?? '').replace(/\{\w*\}/g, '');
      for (const n of numbersIn(text)) {
        const key = `${lang}:${n}`;
        if (seen.has(key) || explained(n)) continue;
        seen.add(key);
        errors.push(`verzonnen getal ${n} (${lang}): niet een vakje, een afgeleide waarde, een kloktijd of te vinden in een citaat`);
      }
    }
  }
  for (const text of sceneTexts) {
    for (const n of numbersIn(text)) {
      if (!explained(n)) errors.push(`verzonnen getal ${n} in een streepje van de as ("${text}")`);
    }
  }
  return errors;
}

/**
 * Markdown en witruimte weg, zodat een citaat over een regelafbreking of door `**vet**` heen telt.
 * Streepjes worden gelijkgetrokken: "20-40" en "20–40" zijn hetzelfde citaat.
 */
export function normalize(text: string): string {
  return text
    .replace(/\[(\d+(?:,\s*\d+)*)\]/g, '')
    .replace(/[*_`]/g, '')
    .replace(/[‐-―−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

// MARK: - Voetnoten en publiceren

/** Een bron zoals hij in de voetnoot van de film staat. */
export interface FilmSource {
  authors: string;
  year?: number;
  journal?: string;
}

/** Wat de film van een bron uit de frontmatter nodig heeft. */
export interface ArticleSourceLike {
  authors?: string[];
  year?: number;
  journal?: string;
  title?: string;
}

/**
 * "Jäger R", "Kerksick CM" → "Jäger e.a." bij meer auteurs, anders alleen de achternaam.
 * Zonder auteurs (een rapport met `url`) het begin van de titel.
 */
export function footnoteAuthors(src: ArticleSourceLike): string {
  const first = src.authors?.[0];
  if (!first) return (src.title ?? 'Bron').split(/[:.]/)[0].slice(0, 40);
  const surname = first.replace(/\s+[A-Z]{1,3}$/, '');
  return src.authors!.length > 1 ? `${surname} e.a.` : surname;
}

type Body = Omit<Film, 'reviewed' | 'review_note'> & { sources?: FilmSource[] };

/** De film zonder keuringsvelden; `strip` haalt ook de citaten weg. */
function body(film: Film & { sources?: FilmSource[] }, strip: boolean): Body {
  const { reviewed: _r, review_note: _n, ...rest } = film;
  if (!strip || !rest.vakjes) return rest;
  const noBron = <T extends { bron?: string }>(x: T | undefined): T | undefined => {
    if (!x) return x;
    const { bron: _b, ...r } = x;
    return r as T;
  };
  const v = rest.vakjes;
  return {
    ...rest,
    vakjes: { ...v, ...(v.start ? { start: noBron(v.start) } : {}), ...(v.curve ? { curve: noBron(v.curve) } : {}), ...(v.bewijs ? { bewijs: noBron(v.bewijs) } : {}) },
  };
}

/** De bronnen die de film gebruikt, in volgorde van eerste verschijnen (start, curve, bewijs). */
function usedRefs(film: Film): number[] {
  const refs = [film.vakjes?.start?.ref, film.vakjes?.curve?.ref, film.vakjes?.bewijs?.ref];
  return refs.filter((r, i): r is number => r !== undefined && refs.indexOf(r) === i);
}

/**
 * De film met zijn voetnoten: de `ref`s die de film gebruikt, in volgorde van verschijnen,
 * opnieuw genummerd vanaf 1, en de bronnen erbij (ADR-121 aanvulling 2026-11-08 §4).
 * @ai-why: In de YAML wijst `ref` naar de bron in het artikel, zodat de schrijver het nummer uit
 *   de frontmatter kan overnemen; in de app is het het voetnootcijfer. Dat vertaalt de sync.
 */
export function withFootnotes(film: Film, articleSources: ArticleSourceLike[]): Film & { sources?: FilmSource[] } {
  const order = usedRefs(film).filter((r) => articleSources[r - 1]);
  const sources: FilmSource[] = order.map((r) => {
    const a = articleSources[r - 1];
    return { authors: footnoteAuthors(a), ...(a.year ? { year: a.year } : {}), ...(a.journal ? { journal: a.journal } : {}) };
  });
  const renumber = <X extends { ref?: number }>(x: X): X => {
    if (x.ref === undefined) return x;
    const n = order.indexOf(x.ref) + 1;
    const { ref: _ref, ...rest } = x;
    return (n > 0 ? { ...rest, ref: n } : rest) as X;
  };
  const v = film.vakjes;
  const vakjes = v
    ? { ...v, ...(v.start ? { start: renumber(v.start) } : {}), ...(v.curve ? { curve: renumber(v.curve) } : {}), ...(v.bewijs ? { bewijs: renumber(v.bewijs) } : {}) }
    : undefined;
  const out = { ...film, ...(vakjes ? { vakjes } : {}) };
  // Een film zonder bronnen krijgt geen lege lijst: de app laat die bij terug-encoderen weg.
  return sources.length ? { ...out, sources } : out;
}

/** Wat de app krijgt: met voetnoten, zonder citaten en zonder keuringsvelden. */
export function publishedFilm(film: Film, articleSources: ArticleSourceLike[] = []) {
  return body(withFootnotes(film, articleSources), true);
}

/**
 * Wat de keuring krijgt: met voetnoten én citaten.
 * @ai-gotcha: De hash in `film-hash.ts` gaat over `draftFilm(film)` zonder bronnen, zodat een
 *   wijziging in de frontmatter van het artikel een gekeurde film niet ongekeurd maakt.
 */
export function draftFilm(film: Film, articleSources: ArticleSourceLike[] = []) {
  return body(articleSources.length ? withFootnotes(film, articleSources) : film, false);
}
