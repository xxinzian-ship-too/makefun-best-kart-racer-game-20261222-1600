// Ember Atoll Grand Prix — hand-written entry packer (Node 22+, stdlib only).
//
// What this program owes the grader, in order:
//   1. copy game/          -> <out>/game          (the playable static page)
//   2. copy screenshots/   -> <out>/screenshots   (3-4 JPEG/PNG stills, first = cover)
//   3. write <out>/dossier.json via the vendored make.fun builder
// <out> is /output in the grader container; locally set MAKEFUN_OUTPUT_DIR
// to a scratch folder and run:  MAKEFUN_OUTPUT_DIR=out node main.ts
//
// I added my own preflight before copying: it is cheaper to fail here with a
// sentence I wrote than to fail inside the dossier builder with a cap name.
// The preflight only reads names, sizes and the first eight bytes of each
// screenshot; it never modifies the entry folder.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const ENTRY_DIR = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const GAME_DIR = join(ENTRY_DIR, 'game');
const SHOTS_DIR = join(ENTRY_DIR, 'screenshots');

// Caps the scorer enforces for this bounty. text_max_bytes shapes the
// dossier; the rest are refusal limits I mirror in the preflight below.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function looksLikeImage(path: string): boolean {
  const head = readFileSync(path).subarray(0, 8);
  if (head.length < 3) return false;
  const isPng = PNG_MAGIC.every((byte, i) => head[i] === byte);
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  return isPng || isJpeg;
}

function listFiles(dir: string, prefix = ''): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) found.push(...listFiles(join(dir, entry.name), rel));
    else if (entry.isFile()) found.push(rel);
    else throw new Error(`kart packer: ${rel} is not a plain file (links are not allowed in game/)`);
  }
  return found;
}

function preflight(): string[] {
  const problems: string[] = [];

  if (!existsSync(join(GAME_DIR, 'index.html'))) {
    problems.push('game/index.html is missing — the browser would have nothing to open');
  } else {
    const files = listFiles(GAME_DIR);
    let totalBytes = 0;
    for (const rel of files) {
      totalBytes += statSync(join(GAME_DIR, rel)).size;
      if (Buffer.byteLength(rel) > (CAPS.game_path_max_bytes ?? 1000)) {
        problems.push(`game/${rel} has an over-long path`);
      }
    }
    if (files.length > (CAPS.game_max_files ?? 993)) {
      problems.push(`game/ holds ${files.length} files, over the ${CAPS.game_max_files} cap`);
    }
    if (totalBytes > (CAPS.game_max_bytes ?? 50331648)) {
      problems.push(`game/ weighs ${totalBytes} bytes, over the ${CAPS.game_max_bytes} cap`);
    }
    const indexBytes = statSync(join(GAME_DIR, 'index.html')).size;
    if (indexBytes > 1024 * 1024) problems.push(`game/index.html is ${indexBytes} bytes, over 1 MiB`);
  }

  if (!existsSync(SHOTS_DIR)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(SHOTS_DIR)
      .filter((name) => !name.startsWith('.'))
      .sort();
    if (shots.length === 0) problems.push('screenshots/ is empty — the cover still is required');
    if (shots.length > 4) problems.push(`screenshots/ holds ${shots.length} files, max is 4: ${shots.join(', ')}`);
    for (const name of shots) {
      const path = join(SHOTS_DIR, name);
      const bytes = statSync(path).size;
      if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes, over the 256 KiB cap`);
      if (!looksLikeImage(path)) problems.push(`screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return problems;
}

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function main(): void {
  const problems = preflight();
  if (problems.length > 0) {
    console.error('kart packer: entry is not shippable yet:');
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exitCode = 1;
    return;
  }

  mkdirSync(OUT_DIR, { recursive: true });
  copyTree(GAME_DIR, join(OUT_DIR, 'game'));
  copyTree(SHOTS_DIR, join(OUT_DIR, 'screenshots'));

  try {
    const dossier = buildDossier(OUT_DIR, CAPS);
    writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);
    console.log(`kart packer: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${OUT_DIR}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`kart packer: dossier builder refused this entry: ${err.message}`);
      console.error('kart packer: fix the item above, re-run locally, then submit.');
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
