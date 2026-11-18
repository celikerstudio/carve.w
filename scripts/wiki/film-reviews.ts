#!/usr/bin/env tsx
/**
 * Haalt de oordelen uit de keuring in de app (`tip_film_reviews`) en zet ze terug in de YAML
 * (Carve-AI ADR-121 §7, stap 4).
 *
 *   pnpm wiki:film-reviews            laat zien wat er zou veranderen
 *   pnpm wiki:film-reviews --write    past het toe en markeert de oordelen als verwerkt
 *
 * Goed      → `reviewed: <hash>` op de film; de volgende sync zet hem live.
 * Aanpassen → `review_note: "..."` op de film; de skill `tip-film` herschrijft hem daarmee.
 * Weg       → de film verdwijnt uit de YAML; de tip blijft.
 *
 * @ai-why: Een oordeel geldt alleen voor de film die gekeurd werd. Is de film in de YAML sinds de
 *   keuring veranderd, dan slaat dit script hem over: anders zou een goedkeuring op een andere film
 *   belanden dan je zag.
 * @ai-why: Tekstueel ingrijpen in de YAML in plaats van het bestand opnieuw te serialiseren. Een
 *   YAML-dump zou de opmaak van alle 98 bestanden omgooien (aanhalingstekens, volgorde, witregels)
 *   en elke keuring een diff van honderden regels geven.
 * @ai-sync: ../Carve-AI/supabase/migrations/20261107200000_tip_film.sql (tip_film_reviews)
 */
import fs from 'node:fs';
import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { tipId } from '../../lib/wiki/tips';
import { filmHash, stableJson } from './film-hash';
import { draftFilm } from '../../lib/wiki/film';
import { readArticleFiles, readTipFiles } from './files';

config({ path: '.env.local' });

type Review = { id: number; tip_id: string; verdict: 'approved' | 'revise' | 'rejected'; note: string | null; draft: unknown };

async function main() {
  const write = process.argv.includes('--write');
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL en SUPABASE_SERVICE_ROLE_KEY nodig (.env.local)');
  const sb = createClient(url, key, { auth: { persistSession: false } });

  const { data, error } = await sb
    .from('tip_film_reviews')
    .select('id, tip_id, verdict, note, draft')
    .is('applied_at', null)
    .order('reviewed_at');
  if (error) throw error;
  const reviews = data as Review[];
  if (!reviews.length) return console.log('Geen nieuwe oordelen.');

  const files = readTipFiles();
  // De draft in de database draagt de voetnoten (bronnen uit het artikel); vergelijk dezelfde vorm.
  const sourcesOf = new Map(readArticleFiles().map(({ file }) => [file.slug, file.sources]));
  const applied: number[] = [];
  const edits = new Map<string, string>();

  for (const review of reviews) {
    const [article, tipKey] = review.tip_id.split('/');
    const entry = files.find((f) => f.file.article === article);
    const tip = entry?.file.tips.find((t) => t.key === tipKey);
    if (!entry || !tip?.film) {
      console.log(`? ${review.tip_id}: geen film meer in de YAML, oordeel overgeslagen`);
      applied.push(review.id);
      continue;
    }
    if (stableJson(draftFilm(tip.film, sourcesOf.get(article) ?? [])) !== stableJson(review.draft)) {
      console.log(`! ${review.tip_id}: film is veranderd sinds de keuring, oordeel overgeslagen`);
      applied.push(review.id);
      continue;
    }
    const text = edits.get(entry.path) ?? fs.readFileSync(entry.path, 'utf8');
    const next = applyVerdict(text, tipKey, review.verdict, review.verdict === 'approved' ? filmHash(tip.film) : review.note ?? '');
    if (next === null) {
      console.log(`! ${review.tip_id}: film niet gevonden in ${entry.path}`);
      continue;
    }
    edits.set(entry.path, next);
    applied.push(review.id);
    console.log(`${{ approved: '✓', revise: '✎', rejected: '✗' }[review.verdict]} ${tipId(article, tipKey)}${review.note ? `: ${review.note}` : ''}`);
  }

  if (!write) return console.log(`\n${edits.size} bestanden zouden veranderen (proefrun; --write om toe te passen).`);
  for (const [path, text] of edits) fs.writeFileSync(path, text);
  if (applied.length) {
    const { error: e } = await sb.from('tip_film_reviews').update({ applied_at: new Date().toISOString() }).in('id', applied);
    if (e) throw e;
  }
  console.log(`\n${edits.size} bestanden bijgewerkt. Draai daarna pnpm sync-wiki --tips --write.`);
}

/**
 * Past één oordeel toe op de tekst van een tipbestand. Null als de film niet te vinden is.
 * Verwacht de vorm die de skill schrijft: `  - key: x` en daaronder `    film:` met de inhoud op
 * zes spaties of dieper.
 */
export function applyVerdict(text: string, tipKey: string, verdict: Review['verdict'], value: string): string | null {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.trimEnd() === `  - key: ${tipKey}`);
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && /^ {2}- key:/.test(l));
  if (end < 0) end = lines.length;
  const filmAt = lines.findIndex((l, i) => i > start && i < end && l.trimEnd() === '    film:');
  if (filmAt < 0) return null;
  let filmEnd = filmAt + 1;
  while (filmEnd < end && (lines[filmEnd].startsWith('      ') || lines[filmEnd].trim() === '')) filmEnd++;
  // Witregels aan het eind horen bij de tip, niet bij de film.
  while (filmEnd > filmAt + 1 && lines[filmEnd - 1].trim() === '') filmEnd--;

  const body = lines.slice(filmAt + 1, filmEnd).filter((l) => !/^ {6}(reviewed|review_note):/.test(l));
  let film: string[];
  if (verdict === 'rejected') film = [];
  else if (verdict === 'approved') film = ['    film:', `      reviewed: "${value}"`, ...body];
  else film = ['    film:', `      review_note: ${JSON.stringify(value)}`, ...body];
  return [...lines.slice(0, filmAt), ...film, ...lines.slice(filmEnd)].join('\n');
}

// Alleen draaien als script, zodat de test `applyVerdict` kan importeren.
if (process.argv[1]?.endsWith('film-reviews.ts')) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
