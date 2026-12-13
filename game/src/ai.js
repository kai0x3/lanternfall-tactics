// ai.js — the Ashen Host thinks in one greedy breath: take the kill if
// it is offered, otherwise wound the frailest lantern-bearer in reach,
// otherwise walk the road toward the nearest light. Terrain defence
// breaks ties, so thralls end their turns in forests like players do.

import { terrainAt } from './maps.js';
import { manhattan, reachableTiles, strikeTiles, unitAt } from './path.js';
import { forecast } from './combat.js';

// Choose one enemy's whole turn: where to stand and whom to strike.
export function planEnemyTurn(chapter, units, enemy) {
  const foes = units.filter((u) => u.alive && u.side === 'player');
  if (!foes.length) return { moveTo: [enemy.x, enemy.y], target: null };
  const { stops } = reachableTiles(chapter, units, enemy);

  let best = null;
  for (const k of stops.keys()) {
    const [x, y] = k.split(',').map(Number);
    const moved = manhattan(enemy.x, enemy.y, x, y);
    const reach = new Set(strikeTiles(chapter, enemy, x, y).map(([tx, ty]) => tx + ',' + ty));
    for (const foe of foes) {
      if (!reach.has(foe.x + ',' + foe.y)) continue;
      const ghost = { ...enemy, x, y };
      const f = forecast(chapter, ghost, foe, moved);
      const expected = f.dmg * (f.hit / 100);
      const counterRisk = f.counter ? f.counter.dmg * (f.counter.hit / 100) : 0;
      let score = expected * 10 - counterRisk * 4;
      if (f.lethal && f.hit >= 60) score += 500;          // take the kill
      if (foe.cls === 'cleric') score += 25;               // silence the mender
      if (foe.cls === 'mage') score += 12;
      score += (terrainAt(chapter, x, y)?.def || 0) * 3;   // end somewhere safe
      if (!best || score > best.score) best = { score, moveTo: [x, y], target: foe, moved };
    }
  }
  if (best) return best;

  // Nobody in reach: advance on the nearest lantern-bearer, preferring
  // covered ground and a tile that threatens them next turn.
  let bestAdvance = null;
  for (const k of stops.keys()) {
    const [x, y] = k.split(',').map(Number);
    const nearest = Math.min(...foes.map((f) => manhattan(x, y, f.x, f.y)));
    const cover = (terrainAt(chapter, x, y)?.def || 0) * 2
      + (terrainAt(chapter, x, y)?.avoid || 0) / 10;
    const score = -nearest * 10 + cover;
    if (!bestAdvance || score > bestAdvance.score) {
      bestAdvance = { score, moveTo: [x, y], target: null, moved: manhattan(enemy.x, enemy.y, x, y) };
    }
  }
  return bestAdvance || { moveTo: [enemy.x, enemy.y], target: null, moved: 0 };
}

export function tileOccupied(units, x, y) {
  return !!unitAt(units, x, y);
}
