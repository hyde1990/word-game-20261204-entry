// Keyboard and mouse input. The canvas is drawn at a fixed 1280x720
// logical size and scaled to the window, so clicks are mapped back through
// the same letterbox transform the renderer uses.

import { FIELD, TRAY_MAX } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

/** Logical rects of the on-screen buttons, shared with the renderer. */
export const BUTTONS = {
  submit: { x: 1010, y: 616, w: 120, h: 56 },
  clear: { x: 1140, y: 616, w: 96, h: 56 },
  start: { x: 490, y: 560, w: 300, h: 72 },
  again: { x: 490, y: 560, w: 300, h: 72 },
};

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function createInput(canvas, world) {
  let actions = 0;
  let click = null;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    click = { x: point.x, y: point.y };
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (/^[a-zA-Z]$/.test(key)) {
      world.pickLetter(key.toUpperCase());
    } else if (key === 'Backspace') {
      world.removeLastTray();
      event.preventDefault();
    }
  });

  /** The click since the last call, in logical coordinates, or null. */
  function takeClick() {
    const point = click;
    click = null;
    return point;
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { takeActions, takeClick, inside, BUTTONS, TRAY_MAX };
}
