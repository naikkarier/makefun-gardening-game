// Sunpatch Acres hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file into the output
// directory and writes dossier.json there with buildDossier from the
// vendored make.fun library. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer caps from the bounty gate: only text_max_bytes shapes the
// dossier bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// When buildDossier refuses, name the likely caps so a local run shows
// what to fix: screenshot count and sizes, game file count and bytes.
function refusalHints(dir: string): string[] {
  const hints: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length > 4) hints.push(`screenshots/ holds ${shots.length} files (max 4): ${shots.join(', ')}`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > 262144) hints.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) hints.push(`screenshots/${name}: name must be letters, digits and . _ -`);
    }
  } else {
    hints.push('screenshots/ is missing');
  }
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) hints.push('game/index.html is missing');
  return hints;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const hints = refusalHints(out);
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const hint of hints) console.error(`  ${hint}`);
  process.exitCode = 1;
}
