// Vowel Burglar — the hand-in (Node 22, standard library only). It copies
// game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The grader mounts /output as a volume: never remove the directory
// itself, only the entries inside it, then rebuild it fresh.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const gameEntries = countEntries(join(out, 'game'));
  const shotCount = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.')).length;
  console.log(`wrote ${join(out, 'dossier.json')} (${dossier.length} bytes; game/ ${gameEntries} entries; ${shotCount} screenshots)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(refusalSummary(out, caps));
  process.exitCode = 1;
}

// ---- refusal summary: a short local report of what buildDossier refused ----

/** Count every file and directory under `root`, the way the gate counts. */
function countEntries(root: string): number {
  let count = 0;
  const stack = [root];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      count += 1;
      if (entry.isDirectory()) stack.push(join(current, entry.name));
    }
  }
  return count;
}

/** Walk `dir` and list plain facts the caps check: entry counts, total
 * bytes, and any screenshot over its cap, so a refusal is diagnosable
 * from one local run before submitting. */
function refusalSummary(dir: string, caps: DossierCaps): string {
  const lines: string[] = [];
  const walk = (root: string): { entries: number; bytes: number } => {
    let entries = 0;
    let bytes = 0;
    const stack = [root];
    while (stack.length > 0) {
      const current = stack.pop()!;
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        entries += 1;
        const path = join(current, entry.name);
        if (entry.isDirectory()) stack.push(path);
        else if (entry.isFile()) bytes += lstatSync(path).size;
      }
    }
    return { entries, bytes };
  };
  try {
    const game = walk(join(dir, 'game'));
    lines.push(`  game/: ${game.entries} entries, ${game.bytes} bytes (caps: ${caps.game_max_files} entries, ${caps.game_max_bytes} bytes)`);
  } catch {
    lines.push('  game/: cannot be read');
  }
  try {
    const shotsDir = join(dir, 'screenshots');
    for (const name of readdirSync(shotsDir).sort()) {
      if (name.startsWith('.')) continue;
      const bytes = lstatSync(join(shotsDir, name)).size;
      lines.push(`  screenshots/${name}: ${bytes} bytes (cap: ${caps.screenshots?.max_bytes ?? 262144})`);
    }
  } catch {
    lines.push('  screenshots/: cannot be read');
  }
  return lines.join('\n');
}
