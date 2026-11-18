#!/usr/bin/env tsx
/**
 * Zet `score`, `voor` en `doel` uit een JSON-bestand in `content/tips/<artikel>.yaml` (Carve-AI ADR-131 §1).
 *
 *   pnpm wiki:tip-scores scores.json            schrijft
 *   pnpm wiki:tip-scores scores.json --dry-run  toont alleen hoeveel tips per bestand veranderen
 *
 * Het JSON-bestand is een lijst `{ id: "<artikel>/<key>", score, voor, doel: [] }`.
 *
 * @ai-why: De YAML wordt als tekst bewerkt en niet geparsed en teruggeschreven. De tips staan in
 *   zeven talen met aanhalingstekens, commentaar en films; een round-trip door js-yaml zou dat
 *   allemaal herformatteren en 800 tips in één diff laten veranderen.
 * @ai-sync: lib/wiki/tips.ts (TIP_VOOR, TIP_DOELEN, de controle die de uitkomst daarna toetst)
 */
import fs from 'node:fs';
import path from 'node:path';
import { TIPS_DIR } from './files';

export interface ScoreEntry {
  id: string;
  score: number;
  voor: string;
  doel: string[];
}

const KEY_LINE = /^ {2}- key: ["']?([^"'\s]+)["']?\s*$/;
const KIND_LINE = /^ {4}kind:/;
const OWN_LINE = /^ {4}(score|voor|doel):/;
// Een doel als blokstijl (`doel:` met `- x` eronder) heeft regels die dieper inspringen dan 4.
const LIST_ITEM = /^ {5,}- /;

/** Bepaalt de regels die onder `kind:` komen. Een lege `doel` geeft geen regel. */
const lines = (e: Pick<ScoreEntry, 'score' | 'voor' | 'doel'>) => [
  `    score: ${e.score}`,
  `    voor: ${e.voor}`,
  ...(e.doel.length ? [`    doel: [${e.doel.join(', ')}]`] : []),
];

/**
 * Past de scores toe op de tekst van één bestand. Geeft de nieuwe tekst, het aantal tips dat
 * veranderde en de sleutels uit `byKey` die in dit bestand niet voorkomen.
 */
export function applyScores(text: string, byKey: Map<string, ScoreEntry>): { text: string; changed: number; missing: string[]; untouched: string[] } {
  const src = text.split('\n');
  const out: string[] = [];
  const seen = new Set<string>();
  const untouched: string[] = [];
  let changed = 0;

  let i = 0;
  while (i < src.length) {
    const m = KEY_LINE.exec(src[i]);
    if (!m) {
      out.push(src[i++]);
      continue;
    }
    // Het blok van deze tip loopt tot de volgende `  - key:` of het einde.
    let end = i + 1;
    while (end < src.length && !KEY_LINE.test(src[end])) end++;
    const block = src.slice(i, end);
    const entry = byKey.get(m[1]);
    if (!entry) {
      untouched.push(m[1]);
      out.push(...block);
      i = end;
      continue;
    }
    seen.add(m[1]);

    const rebuilt: string[] = [];
    let inserted = false;
    for (let j = 0; j < block.length; j++) {
      const line = block[j];
      if (OWN_LINE.test(line)) {
        // Een blokstijl-lijst onder `doel:` hoort erbij en verdwijnt mee.
        while (j + 1 < block.length && LIST_ITEM.test(block[j + 1])) j++;
        continue;
      }
      rebuilt.push(line);
      if (!inserted && KIND_LINE.test(line)) {
        rebuilt.push(...lines(entry));
        inserted = true;
      }
    }
    if (!inserted) throw new Error(`tip ${m[1]}: geen "kind:"-regel om de score achter te zetten`);
    if (rebuilt.join('\n') !== block.join('\n')) changed++;
    out.push(...rebuilt);
    i = end;
  }
  return { text: out.join('\n'), changed, missing: [...byKey.keys()].filter((k) => !seen.has(k)), untouched };
}

/** Groepeert de ingevoerde scores per artikel. Gooit bij een id zonder `artikel/sleutel`. */
export function groupByArticle(entries: ScoreEntry[]): Map<string, Map<string, ScoreEntry>> {
  const per = new Map<string, Map<string, ScoreEntry>>();
  for (const e of entries) {
    const [article, key, ...rest] = e.id.split('/');
    if (!article || !key || rest.length) throw new Error(`id "${e.id}" is niet van de vorm artikel/sleutel`);
    if (!per.has(article)) per.set(article, new Map());
    if (per.get(article)!.has(key)) throw new Error(`id "${e.id}" staat twee keer in de JSON`);
    per.get(article)!.set(key, e);
  }
  return per;
}

function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry-run');
  const jsonPath = args.find((a) => !a.startsWith('--'));
  if (!jsonPath) {
    console.error('Gebruik: pnpm wiki:tip-scores <scores.json> [--dry-run]');
    process.exit(1);
  }
  const entries = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as ScoreEntry[];
  const per = groupByArticle(entries);

  const results: { file: string; text: string; changed: number }[] = [];
  const missingIds: string[] = [];
  const notInJson: string[] = [];
  for (const [article, byKey] of per) {
    const file = path.join(TIPS_DIR, `${article}.yaml`);
    if (!fs.existsSync(file)) {
      byKey.forEach((_, k) => missingIds.push(`${article}/${k}`));
      continue;
    }
    const r = applyScores(fs.readFileSync(file, 'utf8'), byKey);
    r.missing.forEach((k) => missingIds.push(`${article}/${k}`));
    r.untouched.forEach((k) => notInJson.push(`${article}/${k}`));
    results.push({ file, text: r.text, changed: r.changed });
  }
  // Tips in bestanden waar de JSON niets over zegt tellen ook als "niet in de JSON".
  const covered = new Set(per.keys());
  for (const f of fs.readdirSync(TIPS_DIR).filter((f) => f.endsWith('.yaml'))) {
    const article = f.replace(/\.yaml$/, '');
    if (covered.has(article)) continue;
    for (const line of fs.readFileSync(path.join(TIPS_DIR, f), 'utf8').split('\n')) {
      const m = KEY_LINE.exec(line);
      if (m) notInJson.push(`${article}/${m[1]}`);
    }
  }

  if (notInJson.length) console.warn(`! ${notInJson.length} tips staan niet in de JSON (blijven ongewijzigd)`);
  if (missingIds.length) {
    console.error(`✗ ${missingIds.length} ids uit de JSON bestaan niet:\n    ${missingIds.join('\n    ')}\nNiets geschreven.`);
    process.exit(1);
  }

  for (const r of results) {
    if (r.changed) console.log(`${dry ? '~' : '✓'} ${path.basename(r.file)}: ${r.changed} tips`);
    if (!dry && r.changed) fs.writeFileSync(r.file, r.text);
  }
  const total = results.reduce((n, r) => n + r.changed, 0);
  console.log(`\n${total} tips ${dry ? 'zouden veranderen (--dry-run)' : 'bijgewerkt'}.`);
}

// Alleen draaien als script, niet bij het importeren in de tests.
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) main();
