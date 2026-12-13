// input.js — mouse and keyboard, translated into board tiles and intents.
// The canvas is a fixed 1280x720 stage scaled by CSS; every click is
// mapped back into stage coordinates before it means anything.

import { BOARD_X, BOARD_Y, TILE } from './render.js';
import { COLS, ROWS } from './maps.js';

export function stagePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return [
    (event.clientX - rect.left) * (1280 / rect.width),
    (event.clientY - rect.top) * (720 / rect.height),
  ];
}

export function tileAtPoint(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

export function buttonAt(buttons, px, py) {
  return (buttons || []).find((b) => b.enabled
    && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null;
}

export const KEY_INTENTS = {
  Tab: 'nextUnit',
  e: 'endTurn', E: 'endTurn',
  g: 'danger', G: 'danger',
  h: 'help', H: 'help',
  m: 'mute', M: 'mute',
  Escape: 'cancel',
  Enter: 'confirm', ' ': 'confirm',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
  ArrowUp: 'up', w: 'up', W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
};

export function keyIntent(event) {
  return KEY_INTENTS[event.key] || null;
}
