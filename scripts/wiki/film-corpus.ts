#!/usr/bin/env tsx
/**
 * Schrijft alle films uit `content/tips/` naar het testcorpus van de app (Carve-AI ADR-121,
 * aanvulling 2026-11-08: "de basis goed hebben").
 *
 *   pnpm wiki:film-corpus
 *
 * @ai-why: Elke film zoals de app hem krijgt (`publishedFilm`, met voetnoten), ook de ongekeurde.
 *   `TipFilmCorpusTests` speelt ze allemaal: decoderen, terug-encoderen zonder verlies, script en
 *   tijdlijn. Verander je de engine of het formaat, dan zie je bij Cmd+U of er een film breekt,
 *   in plaats van op het toestel van een gebruiker.
 * @ai-sync: ../Carve-AI/Carve AITests/Fixtures/tip-films.json (het corpus)
 * @ai-sync: ../Carve-AI/Carve AITests/TipFilmCorpusTests.swift (speelt het corpus)
 */
import fs from 'node:fs';
import path from 'node:path';
import { lintFilm, publishedFilm } from '../../lib/wiki/film';
import { tipId } from '../../lib/wiki/tips';
import { readArticleFiles, readTipFiles } from './files';

const OUT = path.join(process.cwd(), '..', 'Carve-AI', 'Carve AITests', 'Fixtures', 'tip-films.json');

const articles = new Map(readArticleFiles().map(({ file }) => [file.slug, file]));
const corpus: { id: string; kind: string; film: unknown }[] = [];
let skipped = 0;
for (const { file } of readTipFiles()) {
  const article = articles.get(file.article);
  for (const tip of file.tips) {
    if (!tip.film || !article) continue;
    if (lintFilm(tip.film, tip.kind, `${article.summary}\n${article.body}`, article.sources.length).length) {
      skipped++;
      continue;
    }
    corpus.push({ id: tipId(file.article, tip.key), kind: tip.kind, film: publishedFilm(tip.film, article.sources) });
  }
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(corpus, null, 1) + '\n');
console.log(`${corpus.length} films naar het corpus${skipped ? `, ${skipped} met fouten overgeslagen (pnpm wiki:films)` : ''}.`);
