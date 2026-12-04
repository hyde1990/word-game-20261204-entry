// All drawing: one canvas, one fixed 1280x720 logical field, scaled to the
// window. Every screen is built to read at a glance when shrunk: huge type,
// high contrast, and the rules, the player's word and the feedback on screen.

import { FIELD, PALETTE, TILE, TRAY_MAX, WIN_SCORE } from './config.js';
import { letterValue } from './words.js';
import { BUTTONS } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TRAY = { x: 150, y: 616, slot: 76, gap: 8 };
const FLOOR_LABEL_Y = 588;

/** Fixed stars, so the backdrop never flickers between frames. */
const STARS = [];
{
  let seed = 1234567;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 80; i += 1) {
    STARS.push({ x: next() * FIELD.width, y: next() * 560, r: 0.8 + next() * 1.8, a: 0.25 + next() * 0.55 });
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 700, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${'system-ui, -apple-system, "Segoe UI", sans-serif'}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function pill(ctx, x, y, w, h, fill, edge) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBackdrop() {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of STARS) {
      ctx.globalAlpha = star.a;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Column guides: letters fall in seven lanes.
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let col = 0; col <= 7; col += 1) {
      const x = 10 + col * 180;
      ctx.beginPath();
      ctx.moveTo(x, 140);
      ctx.lineTo(x, FIELD.floorY);
      ctx.stroke();
    }
  }

  function drawTile(tile, highlight) {
    const x = tile.x;
    const y = tile.y;
    ctx.save();
    ctx.shadowColor = highlight ? PALETTE.gold : 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = highlight ? 18 : 8;
    ctx.shadowOffsetY = 4;
    roundRect(ctx, x, y, TILE.size, TILE.size, TILE.radius);
    ctx.fillStyle = PALETTE.tileFace;
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = highlight ? 5 : 2;
    ctx.strokeStyle = highlight ? PALETTE.gold : PALETTE.tileEdge;
    roundRect(ctx, x, y, TILE.size, TILE.size, TILE.radius);
    ctx.stroke();
    text(ctx, tile.letter, x + TILE.size / 2, y + 45, 38, PALETTE.tileText, 800, 'center');
    text(ctx, String(letterValue(tile.letter)), x + TILE.size - 10, y + 18, 15, PALETTE.goldDark, 800, 'right');
    if (highlight) text(ctx, '★', x + 12, y + 20, 16, PALETTE.goldDark, 800, 'left');
  }

  function drawHud(state, best) {
    roundRect(ctx, 0, 0, FIELD.width, 84, 0);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 82, FIELD.width, 2);
    text(ctx, 'SCORE', 24, 30, 18, PALETTE.muted, 800);
    text(ctx, String(state.score), 24, 68, 42, PALETTE.gold, 800);
    ctx.font = '800 42px system-ui, -apple-system, "Segoe UI", sans-serif';
    const scoreW = ctx.measureText(String(state.score)).width;
    text(ctx, `/ ${WIN_SCORE}`, 24 + scoreW + 12, 68, 24, PALETTE.muted, 800);
    text(ctx, `BEST ${Math.max(best, state.score)}`, 300, 68, 22, PALETTE.muted, 700);
    // Progress to the 500-point win, as a gold bar along the HUD's foot.
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 78, FIELD.width, 6);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(0, 78, FIELD.width * Math.min(1, state.score / WIN_SCORE), 6);
    text(ctx, formatTime(state.timeLeft), FIELD.width / 2, 66, 44, PALETTE.text, 800, 'center');
    text(ctx, 'TIME LEFT', FIELD.width / 2, 28, 16, PALETTE.muted, 800, 'center');
    text(ctx, `LEVEL ${state.level}`, FIELD.width / 2 + 130, 62, 22, PALETTE.teal, 800);
    const hearts = '♥'.repeat(state.lives) + '♡'.repeat(Math.max(0, 3 - state.lives));
    text(ctx, hearts, FIELD.width - 24, 62, 36, PALETTE.coral, 800, 'right');
    text(ctx, `WORDS ${state.wordsFound}`, FIELD.width - 24, 28, 16, PALETTE.muted, 800, 'right');
  }

  function drawChainBar(state) {
    const chainText = state.chainLetter === ''
      ? 'CHAIN: any letter starts the chain!'
      : `CHAIN: next word starts with  ${state.chainLetter}`;
    pill(ctx, 24, 96, 760, 44, 'rgba(255,197,61,0.14)', PALETTE.gold);
    text(ctx, chainText, 44, 128, 30, PALETTE.gold, 800);
    const rainIn = Math.max(0, Math.ceil(state.rainTimer ?? 0));
    const right = state.lastWord === ''
      ? `RAIN ${rainIn}s`
      : `LAST ${state.lastWord}  ·  x${state.streak}  ·  RAIN ${rainIn}s`;
    text(ctx, right, FIELD.width - 24, 128, 24, PALETTE.text, 800, 'right');
  }

  function drawFeedback(state) {
    if (!state.feedback) return;
    const color = state.feedbackKind === 'good' ? PALETTE.good
      : state.feedbackKind === 'bad' ? PALETTE.bad : PALETTE.teal;
    ctx.save();
    ctx.font = `800 34px system-ui, -apple-system, "Segoe UI", sans-serif`;
    const w = Math.min(1160, ctx.measureText(state.feedback).width + 56);
    pill(ctx, (FIELD.width - w) / 2, 150, w, 58, 'rgba(13,16,48,0.92)', color);
    text(ctx, state.feedback, FIELD.width / 2, 189, 34, color, 800, 'center');
    ctx.restore();
  }

  function drawLevelFlash(state) {
    if (!state.levelUpAt || state.elapsed - state.levelUpAt > 1.8) return;
    const label = `★  LEVEL UP — LEVEL ${state.level}  ★`;
    ctx.save();
    ctx.font = '900 32px system-ui, -apple-system, "Segoe UI", sans-serif';
    const w = ctx.measureText(label).width + 56;
    pill(ctx, (FIELD.width - w) / 2, 218, w, 54, 'rgba(255,197,61,0.95)', null);
    text(ctx, label, FIELD.width / 2, 255, 32, '#231a05', 900, 'center');
    ctx.restore();
  }

  function drawFloor() {
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(0, FIELD.floorY);
    ctx.lineTo(FIELD.width, FIELD.floorY);
    ctx.stroke();
    ctx.setLineDash([]);
    // Dark pills behind the floor labels so the dashed floor line never
    // strikes through the text.
    pill(ctx, 16, FLOOR_LABEL_Y - 26, 430, 32, 'rgba(13,16,48,0.85)', null);
    text(ctx, 'FLOOR — a letter here costs a life!', 28, FLOOR_LABEL_Y, 20, PALETTE.coral, 800);
    pill(ctx, FIELD.width - 316, FLOOR_LABEL_Y - 26, 300, 32, 'rgba(13,16,48,0.85)', null);
    text(ctx, `GOAL: ${WIN_SCORE} points to win`, FIELD.width - 28, FLOOR_LABEL_Y, 20, PALETTE.gold, 800, 'right');
  }

  function drawTray(state) {
    roundRect(ctx, 0, 600, FIELD.width, 120, 0);
    ctx.fillStyle = PALETTE.panel;
    ctx.fill();
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 600, FIELD.width, 2);
    text(ctx, 'YOUR WORD', 24, 640, 18, PALETTE.muted, 800);
    if (state.tray.length === 0) text(ctx, 'click a falling letter — or type it', 482, 682, 22, PALETTE.muted, 600, 'center');
    for (let i = 0; i < TRAY_MAX; i += 1) {
      const x = TRAY.x + i * (TRAY.slot + TRAY.gap);
      roundRect(ctx, x, TRAY.y, TRAY.slot, TRAY.slot, 10);
      ctx.fillStyle = PALETTE.trayFace;
      ctx.fill();
      ctx.strokeStyle = PALETTE.trayEdge;
      ctx.lineWidth = 2;
      ctx.stroke();
      const tile = state.tray[i];
      if (tile) {
        text(ctx, tile.letter, x + TRAY.slot / 2, TRAY.y + 52, 40, PALETTE.text, 800, 'center');
      }
    }
    const submit = BUTTONS.submit;
    pill(ctx, submit.x, submit.y, submit.w, submit.h, state.tray.length >= 3 ? '#16a34a' : '#3f4a6b', null);
    text(ctx, 'SUBMIT', submit.x + submit.w / 2, submit.y + 37, 22, '#ffffff', 800, 'center');
    const clear = BUTTONS.clear;
    pill(ctx, clear.x, clear.y, clear.w, clear.h, '#3f4a6b', null);
    text(ctx, 'CLEAR', clear.x + clear.w / 2, clear.y + 37, 22, PALETTE.text, 800, 'center');
    text(ctx, 'ENTER = submit · BACKSPACE = undo · P = pause', 24, 712, 18, PALETTE.muted, 600);
  }

  function drawPlay(state) {
    for (const tile of state.tiles) {
      if (tile.state !== 'fall') continue;
      drawTile(tile, state.chainLetter !== '' && tile.letter === state.chainLetter);
    }
  }

  function drawTitle(state) {
    drawPlay(state);
    ctx.fillStyle = 'rgba(10,12,40,0.87)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'LETTER CASCADE', FIELD.width / 2, 148, 84, PALETTE.gold, 900, 'center');
    text(ctx, 'CHAIN WORDS — catch letters, spell words, chain them!', FIELD.width / 2, 198, 32, PALETTE.text, 700, 'center');
    const rules = [
      '1.  CLICK letters — or TYPE them — to fill your tray.',
      '2.  ENTER submits a real word (3+ letters).',
      '3.  TWIST: next word starts with the LAST letter.',
      '      A chained word scores x1.5!',
    ];
    rules.forEach((line, i) => {
      text(ctx, line, FIELD.width / 2, 266 + i * 44, 31, i >= 2 ? PALETTE.gold : PALETTE.text, i >= 2 ? 800 : 600, 'center');
    });
    text(ctx, 'GOAL: 500 points in 3:00  ·  3 lives  ·  word rains drop', FIELD.width / 2, 474, 28, PALETTE.text, 700, 'center');
    text(ctx, 'whole words to catch!  A letter on the floor costs a life.', FIELD.width / 2, 510, 28, PALETTE.text, 700, 'center');
    pill(ctx, BUTTONS.start.x, BUTTONS.start.y, BUTTONS.start.w, BUTTONS.start.h, PALETTE.gold, null);
    text(ctx, '▶  PLAY', BUTTONS.start.x + BUTTONS.start.w / 2, BUTTONS.start.y + 48, 30, '#231a05', 900, 'center');
    text(ctx, 'SPACE or CLICK to start  ·  P pause  ·  R restart', FIELD.width / 2, 676, 24, PALETTE.muted, 600, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10,12,40,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'PAUSED', FIELD.width / 2, 330, 72, PALETTE.text, 900, 'center');
    text(ctx, 'Press P or click to keep playing', FIELD.width / 2, 390, 28, PALETTE.text, 600, 'center');
    text(ctx, 'SPACE / P resume  ·  R restart  ·  ENTER submit', FIELD.width / 2, 440, 24, PALETTE.muted, 600, 'center');
  }

  function drawOver(state, best) {
    drawPlay(state);
    ctx.fillStyle = 'rgba(10,12,40,0.86)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    if (state.won) {
      text(ctx, '★  WORD MASTER!  ★', FIELD.width / 2, 170, 76, PALETTE.gold, 900, 'center');
      text(ctx, `You reached ${WIN_SCORE} points — the cascade is yours!`, FIELD.width / 2, 224, 30, PALETTE.text, 700, 'center');
    } else {
      text(ctx, 'ROUND OVER', FIELD.width / 2, 170, 76, PALETTE.text, 900, 'center');
      text(ctx, state.lives <= 0 ? 'Out of lives — the letters hit the floor.' : 'Time is up — the letters stop falling.', FIELD.width / 2, 224, 30, PALETTE.muted, 700, 'center');
    }
    const finalBest = Math.max(best, state.score);
    const stats = [
      `SCORE  ${state.score}      BEST  ${finalBest}`,
      `WORDS FOUND  ${state.wordsFound}      LONGEST CHAIN  ${state.longestChain}`,
      `BEST WORD  ${state.bestWord || '—'}  (+${state.bestWordScore})`,
      `LEVEL ${state.level}      TIME LEFT ${formatTime(state.timeLeft)}      LIVES ${state.lives}`,
    ];
    stats.forEach((line, i) => {
      text(ctx, line, FIELD.width / 2, 292 + i * 46, 30, i === 0 ? PALETTE.gold : PALETTE.text, 800, 'center');
    });
    pill(ctx, BUTTONS.again.x, BUTTONS.again.y, BUTTONS.again.w, BUTTONS.again.h, PALETTE.gold, null);
    text(ctx, '↻  PLAY AGAIN', BUTTONS.again.x + BUTTONS.again.w / 2, BUTTONS.again.y + 48, 28, '#231a05', 900, 'center');
    text(ctx, 'Press R or click to play again', FIELD.width / 2, 672, 20, PALETTE.muted, 600, 'center');
  }

  function draw(state, screen, best) {
    resize();
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawBackdrop();
    if (screen === SCREEN_TITLE) {
      drawTitle(state);
      return;
    }
    drawFloor();
    drawPlay(state);
    drawHud(state, best);
    drawChainBar(state);
    drawFeedback(state);
    if (screen === SCREEN_PLAY) drawLevelFlash(state);
    drawTray(state);
    if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, BUTTONS };
}
