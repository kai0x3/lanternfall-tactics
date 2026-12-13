// path.js — where a unit can walk, and what it can reach from there.
// Movement is Dijkstra over terrain costs; enemies block the road, allies
// let you pass but not stop. The overlays the player reads come from here.

import { COLS, ROWS, terrainAt } from './maps.js';
import { canFly } from './units.js';

export const key = (x, y) => x + ',' + y;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Every tile the unit can end its move on, with the path cost to reach it.
export function reachableTiles(chapter, units, unit) {
  const dist = new Map();
  const prev = new Map();
  const start = key(unit.x, unit.y);
  dist.set(start, 0);
  const queue = [[0, unit.x, unit.y]];
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, x, y] = queue.shift();
    if (d > dist.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const t = terrainAt(chapter, nx, ny);
      let cost = t.cost;
      if (canFly(unit)) cost = 1;
      if (cost >= 99) continue;
      const blocker = unitAt(units, nx, ny);
      if (blocker && blocker.side !== unit.side) continue;
      const nd = d + cost;
      if (nd > unit.move) continue;
      if (nd < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nd);
        prev.set(key(nx, ny), key(x, y));
        queue.push([nd, nx, ny]);
      }
    }
  }
  // Cannot stop on an ally's tile (except its own start).
  const stops = new Map();
  for (const [k, d] of dist) {
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(units, x, y);
    if (occ && occ !== unit) continue;
    stops.set(k, d);
  }
  return { stops, prev };
}

export function pathTo(prev, unit, tx, ty) {
  const path = [];
  let k = key(tx, ty);
  const start = key(unit.x, unit.y);
  while (k && k !== start) {
    const [x, y] = k.split(',').map(Number);
    path.unshift([x, y]);
    k = prev.get(k);
  }
  return path;
}

// Tiles a weapon can strike from (x, y): a Manhattan ring, widened by one
// for ranged weapons standing on a watch hill.
export function strikeTiles(chapter, unit, x, y) {
  const [lo, hi] = unit.range;
  const bonus = hi > 1 && terrainAt(chapter, x, y)?.hill ? 1 : 0;
  const tiles = [];
  for (let ty = 0; ty < ROWS; ty++) {
    for (let tx = 0; tx < COLS; tx++) {
      const d = manhattan(x, y, tx, ty);
      if (d >= lo && d <= hi + bonus) tiles.push([tx, ty]);
    }
  }
  return tiles;
}

// The full danger zone: everywhere any enemy could strike next phase.
// Shown when the player asks — the single most useful overlay in tactics.
export function dangerTiles(chapter, units) {
  const danger = new Set();
  for (const e of units) {
    if (!e.alive || e.side !== 'enemy') continue;
    const { stops } = reachableTiles(chapter, units, e);
    for (const k of stops.keys()) {
      const [x, y] = k.split(',').map(Number);
      for (const [tx, ty] of strikeTiles(chapter, e, x, y)) danger.add(key(tx, ty));
    }
  }
  return danger;
}
