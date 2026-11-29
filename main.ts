// Tumbleforge: a physics sandbox about forging towers, vehicles and forts out of beams, planks,
// wheels, ropes and weights, then setting them loose and watching them stand or tumble.
//
// This program is the entry's hand-in, and it runs on Node 22 with the standard library only:
// it copies game/ and screenshots/ from this repository to the output directory (the grader's
// /output, or MAKEFUN_OUTPUT_DIR outside it), then writes the dossier the judge reads from those
// copies with the kit's buildDossier, so the dossier is always exactly what the gate sees.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The same repository, the same output: the copies are deterministic and the dossier is built
// from the copies, so two runs write byte-identical files.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { DossierError, buildDossier } from './vendor/makefun-game.ts';

// The cap the scorer applies to the dossier's own bytes (the gate's text_max_bytes).
const TEXT_MAX_BYTES = 163840;
// Screenshots: 3 or 4, each a whole PNG or JPEG of at most 256 KiB.
const SCREENSHOT_CAPS = { max: 4, max_bytes: 262144 };
// game/: up to 993 files and directories, 48 MiB together, each path at most 1,000 UTF-8 bytes.
const GAME_CAPS = { game_max_files: 993, game_max_bytes: 48 * 1024 * 1024, game_path_max_bytes: 1000 };

const here = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy a directory into `output` as `name`, replacing an older copy so a second run is clean. */
function handIn(name) {
  const from = join(here, name);
  const to = join(output, name);
  if (!existsSync(from)) {
    mkdirSync(to, { recursive: true });
    return { name, files: 0, bytes: 0, missing: true };
  }
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
  let files = 0;
  let bytes = 0;
  const stack = [to];
  while (stack.length > 0) {
    const path = stack.pop();
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const child = join(path, entry.name);
      if (entry.isDirectory()) stack.push(child);
      else if (entry.isFile()) {
        files += 1;
        bytes += statSync(child).size;
      }
    }
  }
  return { name, files, bytes, missing: false };
}

/** Build the dossier from the handed-in copies; report every refusal buildDossier raises. */
function dossier() {
  try {
    return buildDossier(output, { text_max_bytes: TEXT_MAX_BYTES, screenshots: SCREENSHOT_CAPS, ...GAME_CAPS });
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`main.ts: buildDossier refused the entry: ${error.message}`);
      if (error.limit) console.error(`main.ts:   (cap: ${error.limit})`);
      process.exit(1);
    }
    throw error;
  }
}

mkdirSync(output, { recursive: true });
const game = handIn('game');
const screenshots = handIn('screenshots');
if (!existsSync(join(output, 'game', 'index.html'))) {
  console.error('main.ts: no game/index.html to hand in');
  process.exit(1);
}
const bytes = dossier();
writeFileSync(join(output, 'dossier.json'), bytes);
const shots = existsSync(join(output, 'screenshots'))
  ? readdirSync(join(output, 'screenshots')).filter((name) => !name.startsWith('.')).length
  : 0;
console.log(
  `Tumbleforge: game/ ${game.files} files, ${game.bytes} bytes; screenshots/ ${shots} images; ` +
  `dossier.json ${bytes.byteLength} bytes (last hand-in root ${relative(output, here) || '.'}).`,
);
