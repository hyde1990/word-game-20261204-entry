// Letter Cascade — Chain Words: make.fun word-game entry point.
// Runs under Node 22 with only the standard library. The playable game
// lives in game/ as plain static files, and the screenshots live in
// screenshots/. This script stages both into the grader output folder
// and asks the vendored make.fun helper to summarise them into a
// dossier file the judge reads. No network, no build step, no extra
// packages: just copy the two folders and write dossier.json.
// Local test: MAKEFUN_OUTPUT_DIR=out node main.ts
// (outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output).

import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const destRoot = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const gameSrc = path.join(repoRoot, "game");
const shotsSrc = path.join(repoRoot, "screenshots");
const gameDest = path.join(destRoot, "game");
const shotsDest = path.join(destRoot, "screenshots");
const dossierDest = path.join(destRoot, "dossier.json");

const textCap = 163840;
const shotCap = 262144;
const gameFileCap = 993;
const gameByteCap = 50331648;
const gamePathCap = 1000;

fs.mkdirSync(destRoot, { recursive: true });
fs.cpSync(gameSrc, gameDest, { recursive: true });
fs.mkdirSync(shotsDest, { recursive: true });
if (fs.existsSync(shotsSrc)) {
  fs.cpSync(shotsSrc, shotsDest, { recursive: true });
}

const dossierCaps = {
  text_max_bytes: textCap,
  screenshots: { max: 4, max_bytes: shotCap },
  game_max_files: gameFileCap,
  game_max_bytes: gameByteCap,
  game_path_max_bytes: gamePathCap,
};

try {
  const dossierBytes = buildDossier(destRoot, dossierCaps);
  fs.writeFileSync(dossierDest, dossierBytes);
} catch (problem) {
  const detail = problem instanceof Error ? problem.message : String(problem);
  console.error(`Letter Cascade: no dossier.json written: ${detail}`);
  process.exitCode = 1;
}
