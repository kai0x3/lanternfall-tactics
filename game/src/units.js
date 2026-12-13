// units.js — the two armies of Lanternfall. Five lantern-bearers hold the
// last lit road against the Ashen Host. Every class has a silhouette, a
// weapon with its own range band, and one trick the others cannot do.

export const CLASSES = {
  knight: {
    name: 'Lantern Knight', weapon: 'Dawnblade', move: 4, hp: 32, atk: 11, def: 7,
    skl: 8, spd: 5, range: [1, 1], color: '#e8b34b', dark: '#8a5a1d',
    blurb: 'Armoured anchor. Holds a bridge alone.',
    ability: null,
  },
  rider: {
    name: 'Ember Rider', weapon: 'Charge Lance', move: 6, hp: 26, atk: 10, def: 5,
    skl: 7, spd: 9, range: [1, 1], color: '#e0643a', dark: '#7e2f16',
    blurb: 'Charge: +1 damage per 2 tiles ridden before striking.',
    ability: 'charge',
  },
  archer: {
    name: 'Shoal Archer', weapon: 'Longbow', move: 4, hp: 22, atk: 10, def: 3,
    skl: 11, spd: 8, range: [2, 3], color: '#5fae6e', dark: '#26532f',
    blurb: 'Deadly at range, helpless up close. +50% vs flyers.',
    ability: 'antiflyer',
  },
  mage: {
    name: 'Cinder Mage', weapon: 'Ember Tome', move: 4, hp: 20, atk: 12, def: 2,
    skl: 9, spd: 6, range: [1, 2], color: '#9a6ee0', dark: '#4a2b7d',
    blurb: 'Fire ignores half of defence. Nova burns a cross of tiles.',
    ability: 'nova',
  },
  cleric: {
    name: 'Tide Cleric', weapon: 'Lantern Staff', move: 4, hp: 22, atk: 7, def: 4,
    skl: 8, spd: 7, range: [1, 2], color: '#e8e3d5', dark: '#8d8471',
    blurb: 'Mends allies for 12. Her light still stings the Ashen.',
    ability: 'heal',
  },
  thrall: {
    name: 'Ashen Thrall', weapon: 'Rust Hook', move: 4, hp: 22, atk: 9, def: 4,
    skl: 5, spd: 4, range: [1, 1], color: '#7d7f8a', dark: '#3c3e47',
    blurb: 'What is left of a road-warden, still walking its patrol.',
    ability: null,
  },
  husk: {
    name: 'Husk Archer', weapon: 'Bone Bow', move: 4, hp: 17, atk: 9, def: 2,
    skl: 8, spd: 6, range: [2, 3], color: '#a89a7d', dark: '#5c5138',
    blurb: 'It remembers the draw. Nothing else.',
    ability: 'antiflyer',
  },
  cultist: {
    name: 'Cinder Cultist', weapon: 'Ash Brand', move: 4, hp: 18, atk: 11, def: 2,
    skl: 8, spd: 6, range: [1, 2], color: '#c04a4a', dark: '#5f1d1d',
    blurb: 'Burned the lanterns it once tended.',
    ability: 'nova',
  },
  wraith: {
    name: 'Gloam Wraith', weapon: 'Cold Talons', move: 5, hp: 19, atk: 10, def: 3,
    skl: 10, spd: 11, range: [1, 1], color: '#5e7ea6', dark: '#26394f',
    blurb: 'Flies over river and wall alike. Arrows find it easily.',
    ability: 'fly',
  },
  dread: {
    name: 'The Dread Keeper', weapon: 'Extinguisher', move: 4, hp: 34, atk: 12, def: 8,
    skl: 10, spd: 6, range: [1, 1], color: '#3a3f52', dark: '#14161f',
    blurb: 'He put out the first lantern. He means to finish the road.',
    ability: null, boss: true,
  },
};

let nextId = 1;

export function makeUnit(cls, side, x, y, name, level = 1, scale = 1) {
  const c = CLASSES[cls];
  const hp = Math.round(c.hp * scale) + (level - 1) * 3;
  return {
    id: nextId++, cls, side, x, y, name, level,
    maxHp: hp, hp,
    atk: Math.round(c.atk * scale) + (level - 1),
    def: c.def + Math.floor((level - 1) / 2),
    skl: c.skl, spd: c.spd, move: c.move,
    range: c.range, ability: c.ability, boss: !!c.boss,
    acted: false, movedTiles: 0, alive: true,
    px: x, py: y, // pixel-space position for animation, in tile units
    flash: 0, deathFade: 0,
  };
}

export function classOf(unit) { return CLASSES[unit.cls]; }

export function canFly(unit) { return unit.ability === 'fly'; }
