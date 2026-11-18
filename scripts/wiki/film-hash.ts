import { createHash } from 'node:crypto';
import { draftFilm, type Film } from '../../lib/wiki/film';

/**
 * Een vingerafdruk van de inhoud van een film (vorm, zinnen, vakjes en citaten), zonder de keuringsvelden.
 * `film-reviews.ts` zet hem bij goedkeuring als `reviewed`, en de sync publiceert alleen een film
 * waarvan hij nog klopt (Carve-AI ADR-121 §7).
 *
 * @ai-why: Hier en niet in `lib/wiki/film.ts`: `lib/` hoort ook in de site te kunnen, en
 *   `node:crypto` hoort niet in een browserbundel.
 * @ai-why: Met gesorteerde sleutels. Postgres (`jsonb`) en YAML geven sleutels in een andere
 *   volgorde terug; zonder sortering zou dezelfde film twee vingerafdrukken hebben.
 * @ai-why: Zonder `nr`. Het volgnummer is een label voor admin en geen inhoud; tot 2026-11-18 telde
 *   het mee, en de hernummering van die dag maakte daardoor alle 51 keuringen ongeldig.
 */
export function filmHash(film: Film): string {
  const { nr: _nr, ...content } = draftFilm(film);
  return createHash('sha256').update(stableJson(content)).digest('hex').slice(0, 16);
}

export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}
