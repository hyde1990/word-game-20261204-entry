// The rules of Letter Cascade: letters rain down in columns, the player
// catches them into a tray and submits real words. The twist is the chain:
// each new word must start with the last letter of the previous word, and a
// chained word scores 1.5x. A letter that reaches the floor costs a life;
// 500 points in 3 minutes wins.

import {
  COLUMNS, FIELD, LETTER_BAG, LEVEL, LIVES, MIN_WORD,
  ROUND_SECONDS, SCORE, SPAWN, TILE, TRAY_MAX, WIN_SCORE,
} from './config.js';
import { RAIN_WORDS, isWord, letterValue } from './words.js';

export const EVENT_MISS = 1;
export const EVENT_OVER = 2;
export const EVENT_WIN = 4;

const COLUMN_X = [90, 270, 450, 630, 810, 990, 1170];

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      tiles: [],
      tray: [],
      score: 0,
      lives: LIVES,
      level: 1,
      timeLeft: ROUND_SECONDS,
      elapsed: 0,
      wordsFound: 0,
      bestWord: '',
      bestWordScore: 0,
      lastWord: '',
      chainLetter: '',
      streak: 0,
      longestChain: 0,
      chainRun: 0,
      feedback: '',
      feedbackKind: '',
      feedbackAt: 0,
      levelUpAt: 0,
      won: false,
      over: false,
      spawnTimer: 0.4,
      rainTimer: SPAWN.wordRainEvery,
      rainQueue: [],
      rainTimer2: 0,
      nextId: 1,
    };
  }

  function levelFor(score) {
    return Math.min(LEVEL.max, 1 + Math.floor(score / LEVEL.points));
  }

  function fallSpeed() {
    return Math.min(SPAWN.maxSpeed, SPAWN.speed + (state.level - 1) * SPAWN.speedPerLevel);
  }

  function spawnInterval() {
    return Math.max(SPAWN.minInterval, SPAWN.interval - (state.level - 1) * SPAWN.intervalPerLevel);
  }

  function addTile(letter, col, y) {
    const tile = {
      id: state.nextId,
      letter,
      col,
      x: COLUMN_X[col] - TILE.size / 2,
      y,
      speed: fallSpeed() * (0.9 + random.next() * 0.2),
      value: letterValue(letter),
      state: 'fall',
    };
    state.nextId += 1;
    state.tiles.push(tile);
    return tile;
  }

  function spawnLetter() {
    const col = random.int(COLUMNS);
    const letter = state.rainQueue.length > 0
      ? state.rainQueue.shift()
      : LETTER_BAG[random.int(LETTER_BAG.length)];
    addTile(letter, col, -TILE.size - random.next() * 40);
  }

  function startRain() {
    const word = random.pick(RAIN_WORDS);
    state.rainQueue = word.split('');
    state.feedback = `WORD RAIN: ${word} is falling — catch its letters!`;
    state.feedbackKind = 'info';
    state.feedbackAt = state.elapsed;
  }

  function setFeedback(text, kind) {
    state.feedback = text;
    state.feedbackKind = kind;
    state.feedbackAt = state.elapsed;
  }

  function trayWord() {
    return state.tray.map((t) => t.letter).join('');
  }

  function clearTrayToFall() {
    for (const tile of state.tray) tile.state = 'fall';
    state.tray = [];
  }

  function submitWord() {
    const word = trayWord();
    if (word.length < MIN_WORD) {
      setFeedback(`Too short — a word needs ${MIN_WORD}+ letters.`, 'bad');
      return { ok: false, word, reason: 'short' };
    }
    if (!isWord(word)) {
      state.score = Math.max(0, state.score - SCORE.invalidPenalty);
      state.streak = 0;
      state.chainRun = 0;
      setFeedback(`"${word}" is not a real word. -${SCORE.invalidPenalty} pts — try a real word!`, 'bad');
      clearTrayToFall();
      return { ok: false, word, reason: 'not-word' };
    }
    const letters = state.tray.reduce((sum, t) => sum + t.value, 0);
    const chained = state.chainLetter !== '' && word[0] === state.chainLetter;
    let points = letters * word.length + state.streak * SCORE.streakPerWord;
    if (chained) points = Math.round(points * SCORE.chainMultiplier);
    state.score += points;
    state.wordsFound += 1;
    state.streak += 1;
    if (chained) {
      state.chainRun += 1;
      state.longestChain = Math.max(state.longestChain, state.chainRun);
    } else {
      state.chainRun = 1;
      state.longestChain = Math.max(state.longestChain, 1);
    }
    if (points > state.bestWordScore) {
      state.bestWord = word;
      state.bestWordScore = points;
    }
    state.lastWord = word;
    state.chainLetter = word[word.length - 1];
    const oldLevel = state.level;
    state.level = levelFor(state.score);
    if (state.level > oldLevel) state.levelUpAt = state.elapsed;
    for (const tile of state.tray) {
      const index = state.tiles.indexOf(tile);
      if (index !== -1) state.tiles.splice(index, 1);
    }
    state.tray = [];
    setFeedback(
      chained ? `CHAIN! ${word} +${points} (x1.5)` : `${word} +${points}`,
      'good',
    );
    if (state.score >= WIN_SCORE) {
      state.won = true;
      state.over = true;
    }
    return { ok: true, word, points, chained };
  }

  /** Catch a falling tile into the tray; returns the tile or null. */
  function catchTile(tile) {
    if (tile.state !== 'fall' || state.tray.length >= TRAY_MAX) return null;
    tile.state = 'tray';
    state.tray.push(tile);
    return tile;
  }

  function clickAt(x, y) {
    let best = null;
    let bestY = -Infinity;
    for (const tile of state.tiles) {
      if (tile.state !== 'fall') continue;
      if (x >= tile.x && x <= tile.x + TILE.size && y >= tile.y && y <= tile.y + TILE.size) {
        if (tile.y > bestY) {
          bestY = tile.y;
          best = tile;
        }
      }
    }
    return best ? catchTile(best) : null;
  }

  function pickLetter(letter) {
    let best = null;
    for (const tile of state.tiles) {
      if (tile.state === 'fall' && tile.letter === letter) {
        if (best === null || tile.y > best.y) best = tile;
      }
    }
    return best ? catchTile(best) : null;
  }

  function removeLastTray() {
    const tile = state.tray.pop();
    if (tile) tile.state = 'fall';
    return tile ?? null;
  }

  function clearTray() {
    clearTrayToFall();
  }

  /** Advance the world one fixed step. In demo mode tiles fall but nothing
   *  is lost and the clock does not run (the title screen backdrop). */
  function step(dt, demo) {
    state.elapsed += dt;
    if (!demo) state.timeLeft = Math.max(0, state.timeLeft - dt);
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnLetter();
      state.spawnTimer = spawnInterval() * (0.7 + random.next() * 0.6);
    }
    if (!demo) {
      state.rainTimer -= dt;
      if (state.rainTimer <= 0) {
        startRain();
        state.rainTimer = SPAWN.wordRainEvery;
      }
    }
    let events = 0;
    for (let i = state.tiles.length - 1; i >= 0; i -= 1) {
      const tile = state.tiles[i];
      if (tile.state !== 'fall') continue;
      tile.y += tile.speed * dt;
      if (tile.y + TILE.size > FIELD.floorY) {
        state.tiles.splice(i, 1);
        if (!demo) {
          state.lives -= 1;
          state.streak = 0;
          setFeedback(`A "${tile.letter}" hit the floor! -1 life.`, 'bad');
          events |= EVENT_MISS;
          if (state.lives <= 0) {
            state.over = true;
            events |= EVENT_OVER;
          }
        }
      }
    }
    if (!demo && !state.over && state.timeLeft <= 0) {
      state.over = true;
      if (state.score >= WIN_SCORE) state.won = true;
      events |= EVENT_OVER;
    }
    if (state.won) events |= EVENT_WIN;
    return events;
  }

  function reset() {
    const next = freshState();
    for (const key of Object.keys(next)) state[key] = next[key];
  }

  // ---- staging helpers: screenshots build their scene from real state ----
  function addFallingTile(letter, col, y) {
    return addTile(letter, col, y);
  }

  function setTrayWord(word) {
    state.tray = [];
    for (const letter of word) {
      const tile = {
        id: state.nextId,
        letter,
        col: 0,
        x: 0,
        y: 0,
        speed: 0,
        value: letterValue(letter),
        state: 'tray',
      };
      state.nextId += 1;
      state.tray.push(tile);
    }
  }

  return {
    state,
    reset,
    step,
    submitWord,
    clickAt,
    pickLetter,
    removeLastTray,
    clearTray,
    trayWord,
    addFallingTile,
    setTrayWord,
    setFeedback,
  };
}
