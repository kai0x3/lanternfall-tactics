// combat.js — the forecast the player reads before committing, and the
// resolution that follows it. Every number in the preview is the number
// the dice roll against: hit, damage, crit, and whether a counter comes.

import { terrainAt } from './maps.js';
import { manhattan } from './path.js';
import { classOf } from './units.js';

function effectiveDef(chapter, defender, attacker) {
  let def = defender.def + (terrainAt(chapter, defender.x, defender.y)?.def || 0);
  // Ember fire eats through half of any armour.
  if (attacker.cls === 'mage' || attacker.cls === 'cultist') def = Math.floor(def / 2);
  return def;
}

export function strikeDamage(chapter, attacker, defender, movedTiles = 0) {
  let atk = attacker.atk;
  if (attacker.ability === 'charge') atk += Math.floor(movedTiles / 2);
  let dmg = Math.max(0, atk - effectiveDef(chapter, defender, attacker));
  if (attacker.ability === 'antiflyer' && defender.ability === 'fly') {
    dmg = Math.floor(dmg * 1.5);
  }
  return dmg;
}

export function hitChance(chapter, attacker, defender) {
  const avoid = (terrainAt(chapter, defender.x, defender.y)?.avoid || 0)
    + Math.max(0, defender.spd - attacker.spd) * 2;
  const hillBonus = terrainAt(chapter, attacker.x, attacker.y)?.hill ? 10 : 0;
  return Math.max(5, Math.min(100, 85 + attacker.skl * 2 + hillBonus - avoid));
}

export function critChance(attacker, defender) {
  return Math.max(0, Math.min(40, (attacker.skl - defender.spd) * 2));
}

export function canCounter(chapter, defender, attacker) {
  const d = manhattan(defender.x, defender.y, attacker.x, attacker.y);
  const [lo, hi] = defender.range;
  const bonus = hi > 1 && terrainAt(chapter, defender.x, defender.y)?.hill ? 1 : 0;
  return d >= lo && d <= hi + bonus;
}

// The full preview panel: what you deal, what comes back, who falls.
export function forecast(chapter, attacker, defender, movedTiles = 0) {
  const dmg = strikeDamage(chapter, attacker, defender, movedTiles);
  const hit = hitChance(chapter, attacker, defender);
  const crit = critChance(attacker, defender);
  const counter = canCounter(chapter, defender, attacker) && defender.hp > dmg;
  return {
    dmg, hit, crit,
    lethal: dmg >= defender.hp,
    counter: counter ? {
      dmg: strikeDamage(chapter, defender, attacker, 0),
      hit: hitChance(chapter, defender, attacker),
      crit: critChance(defender, attacker),
    } : null,
  };
}

// Resolve one strike. Returns an event the renderer animates and the log
// records — including WHY a shot missed, so feedback teaches the terrain.
export function resolveStrike(chapter, rng, attacker, defender, movedTiles = 0) {
  const hit = hitChance(chapter, attacker, defender);
  const roll = rng.int(1, 100);
  if (roll > hit) {
    const t = terrainAt(chapter, defender.x, defender.y);
    const why = t && t.avoid >= 15 ? `the ${t.name.toLowerCase()} swallowed the blow`
      : defender.spd > attacker.spd ? `${defender.name} slipped aside`
      : 'the blow went wide';
    return { type: 'miss', attacker, defender, why, hit };
  }
  const crit = rng.chance(critChance(attacker, defender));
  let dmg = strikeDamage(chapter, attacker, defender, movedTiles);
  if (crit) dmg = Math.floor(dmg * 1.5);
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.flash = 1;
  const died = defender.hp <= 0;
  if (died) { defender.alive = false; defender.deathFade = 1; }
  return { type: crit ? 'crit' : 'hit', attacker, defender, dmg, died, hit };
}

export function healAmount() { return 12; }

export function describeUnit(unit) {
  const c = classOf(unit);
  return `${unit.name} · ${c.name} Lv${unit.level}`;
}
