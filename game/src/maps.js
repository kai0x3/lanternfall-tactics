// maps.js — three chapters of the last lit road. Terrain is the tactics:
// forest hides, hills reach further, forts mend, and the river decides
// where a battle can happen at all.

export const TERRAIN = {
  '.': { name: 'Ashen Plain', cost: 1, def: 0, avoid: 0 },
  '=': { name: 'Lantern Road', cost: 1, def: 0, avoid: 0 },
  'F': { name: 'Gloamwood', cost: 2, def: 2, avoid: 15 },
  '^': { name: 'Watch Hill', cost: 2, def: 1, avoid: 10, hill: true },
  '~': { name: 'Black River', cost: 99, def: 0, avoid: 0, water: true },
  'B': { name: 'Stone Bridge', cost: 1, def: 0, avoid: 0 },
  '+': { name: 'Lantern Fort', cost: 1, def: 3, avoid: 10, heal: 6 },
  '#': { name: 'Ruined Wall', cost: 99, def: 0, avoid: 0, wall: true },
};

export const COLS = 12;
export const ROWS = 9;

export const CHAPTERS = [
  {
    title: 'Chapter I — The Ford at Dusk',
    objective: 'Defeat every Ashen on the road.',
    intro: 'The river took the bridge toll-house first. Hold the ford, keep the lanterns lit.',
    grid: [
      '....F...F...',
      '.==.....==F.',
      '.==..~~...=.',
      'F.=..~~.^=.F',
      '..===BB===..',
      '.F=..~~..=..',
      '.==..~~..=F.',
      '.==.....==..',
      '....F...+...',
    ],
    player: [
      ['knight', 1, 4, 'Serah'], ['rider', 1, 6, 'Bram'],
      ['archer', 0, 3, 'Wren'], ['mage', 0, 5, 'Odile'], ['cleric', 1, 5, 'Miren'],
    ],
    enemy: [
      ['thrall', 9, 3, 'Thrall'], ['thrall', 10, 5, 'Thrall'],
      ['husk', 11, 4, 'Husk Archer'], ['thrall', 8, 4, 'Thrall'],
      ['cultist', 10, 2, 'Cultist'], ['wraith', 7, 7, 'Gloam Wraith'],
    ],
  },
  {
    title: 'Chapter II — Gloamwood Ambush',
    objective: 'Defeat every Ashen in the wood.',
    intro: 'Something put out the road-lanterns one by one. The trees remember why.',
    grid: [
      'FF...F....FF',
      'F..==....F..',
      '..F.==..F...',
      '...F==.^..F.',
      '.+..===...F.',
      '...F==..F...',
      '..F.==....#.',
      '.F..==..F.#.',
      'FF...F...+FF',
    ],
    player: [
      ['knight', 3, 4, 'Serah'], ['rider', 2, 6, 'Bram'],
      ['archer', 2, 3, 'Wren'], ['mage', 1, 5, 'Odile'], ['cleric', 2, 5, 'Miren'],
    ],
    enemy: [
      ['thrall', 8, 2, 'Thrall'], ['thrall', 9, 6, 'Thrall'],
      ['husk', 10, 4, 'Husk Archer'], ['cultist', 9, 3, 'Cultist'],
      ['wraith', 7, 1, 'Gloam Wraith'], ['wraith', 8, 7, 'Gloam Wraith'],
      ['cultist', 11, 5, 'Cultist'],
    ],
  },
  {
    title: 'Chapter III — The Dread Keeper',
    objective: 'Defeat the Dread Keeper and his host.',
    intro: 'At the road\u2019s end he waits with the Extinguisher, patient as winter.',
    grid: [
      '..F..==..F..',
      '....F==.....',
      '.^...==...^.',
      '....F==F....',
      '..+..==..+..',
      '....F==F....',
      '.F...==...F.',
      '....F==.....',
      '..F..==..F..',
    ],
    player: [
      ['knight', 5, 7, 'Serah'], ['rider', 4, 8, 'Bram'],
      ['archer', 6, 8, 'Wren'], ['mage', 5, 8, 'Odile'], ['cleric', 6, 7, 'Miren'],
    ],
    enemy: [
      ['dread', 5, 1, 'The Dread Keeper'], ['thrall', 4, 2, 'Thrall'],
      ['thrall', 7, 2, 'Thrall'], ['cultist', 3, 1, 'Cultist'],
      ['cultist', 8, 1, 'Cultist'], ['wraith', 9, 4, 'Gloam Wraith'],
    ],
  },
];

export function terrainAt(chapter, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[chapter.grid[y][x]];
}

export function terrainChar(chapter, x, y) {
  return chapter.grid[y][x];
}
