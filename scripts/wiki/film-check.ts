#!/usr/bin/env tsx
/**
 * Controleert de films bij de tips van de dag (Carve-AI ADR-121 §7, ADR-128 §7).
 *
 *   pnpm wiki:films            alle films, plus hoeveel er gekeurd zijn
 *   pnpm wiki:films eiwit      alleen dit artikel
 *
 * Stopt met code 1 bij een fout. `pnpm sync-wiki` draait dezelfde controle (`lintFilm`) en laat een
 * film met fouten weg, zonder de tip zelf tegen te houden.
 */
import { lintFilm } from '../../lib/wiki/film';
import { tipId } from '../../lib/wiki/tips';
import { filmHash } from './film-hash';
import { readArticleFiles, readTipFiles } from './files';

function main() {
  const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const articles = readArticleFiles().map(({ file }) => file);
  const text = new Map(articles.map((file) => [file.slug, `${file.summary}\n${file.body}`]));
  const sourceCount = new Map(articles.map((file) => [file.slug, file.sources.length]));
  const files = readTipFiles().filter((f) => !only.length || only.includes(f.slug));

  let films = 0;
  let failed = 0;
  let reviewed = 0;
  let notes = 0;
  // Een nummer hoort bij één film, anders vindt Furkan in admin twee keer "film 12".
  const numbers = new Map<number, string>();
  for (const { file } of readTipFiles()) {
    for (const tip of file.tips) {
      const nr = tip.film?.nr;
      if (nr === undefined) continue;
      const id = tipId(file.article, tip.key);
      if (numbers.has(nr)) {
        console.log(`✗ nr ${nr} staat bij ${numbers.get(nr)} én ${id}`);
        failed++;
      } else numbers.set(nr, id);
    }
  }
  for (const { file } of files) {
    for (const tip of file.tips) {
      if (!tip.film) continue;
      films++;
      const id = tipId(file.article, tip.key);
      const errors = lintFilm(tip.film, tip.kind, text.get(file.article) ?? '', sourceCount.get(file.article) ?? 0);
      if (errors.length) {
        failed++;
        console.log(`✗ ${id}`);
        errors.forEach((e) => console.log(`    ${e}`));
        continue;
      }
      if (tip.film.reviewed === filmHash(tip.film)) reviewed++;
      else if (tip.film.reviewed) console.log(`~ ${id}: veranderd na de keuring, gaat opnieuw naar de keuring`);
      if (tip.film.review_note) {
        notes++;
        console.log(`✎ ${id}: ${tip.film.review_note}`);
      }
      if (only.length) console.log(`✓ ${id}`);
    }
  }
  const tips = files.reduce((n, f) => n + f.file.tips.length, 0);
  console.log(`\n${films} films bij ${tips} tips: ${reviewed} gekeurd, ${films - reviewed - failed} wachten, ${failed} met fouten, ${notes} met een notitie.`);
  process.exit(failed ? 1 : 0);
}

main();
