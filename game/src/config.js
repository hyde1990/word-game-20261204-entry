// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720, floorY: 592 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A round lasts 3 minutes; reaching the target score ends it in a win. */
export const ROUND_SECONDS = 180;
export const WIN_SCORE = 500;
export const LIVES = 3;

/** A word must be at least this long to score. */
export const MIN_WORD = 3;
/** The tray holds at most this many letters. */
export const TRAY_MAX = 8;

/** Letters fall in 7 columns across the playfield. */
export const COLUMNS = 7;
export const TILE = { size: 64, radius: 10 };

export const SPAWN = {
  /** Seconds between falling letters at level 1; shrinks per level. */
  interval: 1.15,
  intervalPerLevel: 0.09,
  minInterval: 0.45,
  /** Base fall speed (px/s) at level 1; grows per level. */
  speed: 62,
  speedPerLevel: 11,
  maxSpeed: 165,
  /** Every this many seconds a whole target word rains down, letter by letter. */
  wordRainEvery: 14,
};

/** Score for a word: letter values summed, times word length, plus streak. */
export const SCORE = {
  chainMultiplier: 1.5,
  streakPerWord: 10,
  invalidPenalty: 5,
};

/** One level per 150 points; speed and spawn rate stop growing at level 8. */
export const LEVEL = { points: 150, max: 8 };

/** English letter frequency, for filler tiles (weights, not counts). */
export const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export const PALETTE = {
  backdrop: '#0d1030',
  skyTop: '#171b4d',
  skyBottom: '#0d1030',
  floor: '#1d2360',
  floorLine: '#3b4390',
  panel: '#181d4e',
  panelEdge: '#3b4390',
  text: '#f4f1e6',
  muted: '#aab0e8',
  gold: '#ffc53d',
  goldDark: '#b97f10',
  teal: '#2dd4bf',
  coral: '#ff6b6b',
  violet: '#a78bfa',
  tileFace: '#fff7dd',
  tileEdge: '#d9a441',
  tileText: '#231a05',
  trayFace: '#232a66',
  trayEdge: '#4a54a8',
  good: '#4ade80',
  bad: '#ff6b6b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letter-cascade.best';
