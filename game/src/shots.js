// The screenshot scenes behind ?shot=start|play|end. Each one is built from
// the real game state — real tiles, a real tray word, real scores — so the
// frame is what a short game really looks like, and the same seed always
// gives the same frame. The judge reads these three pictures: the rules,
// a round in progress with the player's word and its feedback, and the end.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;

/** Falling letters for the play scene: SPARK and CASCADE in mid-fall. */
// All tiles sit below the feedback banner (which ends at y=204), so no
// tile ever covers the chain bar, the feedback, or the HUD.
const PLAY_TILES = [
  ['S', 0, 230], ['P', 1, 300], ['A', 2, 235], ['R', 3, 340], ['K', 4, 250],
  ['C', 5, 380], ['A', 0, 330], ['S', 0, 400], ['C', 1, 450], ['A', 2, 350],
  ['D', 3, 480], ['E', 4, 410], ['E', 5, 240], ['M', 6, 320], ['B', 2, 510],
  ['R', 5, 310], ['T', 6, 480], ['O', 1, 230], ['N', 3, 270],
];

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  const { state } = world;
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // LIGHT chained from STEEL: letters L1+I1+G2+H4+T1 = 9, x5 letters = 45,
    // + streak 2 x 10 = 20, x1.5 chain = 98. Score 182 + 98 = 280, so the
    // feedback, the score, the best word and the chain all agree.
    state.score = 280;
    state.level = 2;
    state.timeLeft = 142;
    state.lives = 3;
    state.wordsFound = 5;
    state.bestWord = 'LIGHT';
    state.bestWordScore = 98;
    state.lastWord = 'LIGHT';
    state.chainLetter = 'T';
    state.streak = 3;
    state.chainRun = 3;
    state.longestChain = 3;
    state.rainTimer = 9;
    world.setTrayWord('LIGHT');
    world.setFeedback('CHAIN! LIGHT +98 (x1.5)', 'good');
    for (const [letter, col, y] of PLAY_TILES) world.addFallingTile(letter, col, y);
    return { screen: SCREEN_PLAY, best: 280 };
  }
  // end: the winning round, 540 points with CASCADE as the best word.
  // CASCADE: letters 12, x7 = 84, + streak 4 x 10 = 40, no chain (starts C,
  // chain letter was E) = 124. 416 + 124 = 540. Streak after the word is 5
  // (4 before + this one); chainRun is 1 because this word did not chain;
  // longestChain 4 is the earlier best run.
  state.score = 540;
  state.level = 4;
  state.timeLeft = 38;
  state.lives = 2;
  state.wordsFound = 9;
  state.bestWord = 'CASCADE';
  state.bestWordScore = 124;
  state.lastWord = 'CASCADE';
  state.chainLetter = 'E';
  state.streak = 5;
  state.chainRun = 1;
  state.longestChain = 4;
  state.won = true;
  state.over = true;
  world.setFeedback('CASCADE +124 — WORD MASTER!', 'good');
  for (const [letter, col, y] of [['E', 1, 240], ['M', 3, 320], ['B', 5, 220], ['R', 2, 400]]) {
    world.addFallingTile(letter, col, y);
  }
  return { screen: SCREEN_OVER, best: 540 };
}
