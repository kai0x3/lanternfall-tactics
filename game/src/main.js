// main.js — the conductor: campaign state, the turn machine, animation
// timelines, and every intent the player can express. Rules live in
// combat.js/path.js/ai.js; this file only sequences them and keeps the
// lantern lit between chapters.

import { CHAPTERS, terrainAt } from './maps.js';
import { makeUnit, classOf } from './units.js';
import { reachableTiles, pathTo, strikeTiles, dangerTiles, unitAt, key, manhattan } from './path.js';
import { forecast, resolveStrike, healAmount } from './combat.js';
import { planEnemyTurn } from './ai.js';
import { drawGame } from './render.js';
import { stagePoint, tileAtPoint, buttonAt, keyIntent } from './input.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { makeRng } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;

const DIFFICULTY_SCALE = { story: 0.75, standard: 0.88, deluge: 1.1 };

const G = {
  screen: 'title', difficulty: 'standard',
  chapterIdx: 0, chapter: CHAPTERS[0], units: [],
  turn: 1, phase: 'player', mode: 'idle',
  selected: null, moveTiles: null, movePrev: null,
  strikeSet: null, targets: [], actionMenu: [],
  cursor: { x: 1, y: 4 }, hover: null, hoverUnit: null,
  hoverStrike: null, pathPreview: null, forecast: null,
  log: [], banner: null, floaters: [], buttons: [],
  showDanger: false, showHelp: false, danger: new Set(),
  stats: { turns: 0, kills: 0, lost: 0, rank: '—' },
  rng: makeRng(seed), timeline: [], busy: false,
  survivors: null, nextChapterTitle: '',
};

function log(line) {
  G.log.push(line);
  if (G.log.length > 40) G.log.shift();
  if (statusEl) statusEl.textContent = line;
}

function banner(text, sub, color) {
  G.banner = { text, sub, color, t: 1.6 };
}

// ---- timeline: tiny sequential animation steps --------------------------
function step(dur, fn, done) { G.timeline.push({ dur, t: 0, fn, done }); }
function wait(dur, done) { step(dur, null, done); }

function animateMove(unit, path, done) {
  if (!path.length) { done && done(); return; }
  sfx.move();
  let i = 0;
  const nextLeg = () => {
    if (i >= path.length) { done && done(); return; }
    const [tx, ty] = path[i++];
    const sx = unit.px, sy = unit.py;
    step(0.16, (t) => { unit.px = sx + (tx - sx) * t; unit.py = sy + (ty - sy) * t; },
      () => { unit.px = tx; unit.py = ty; nextLeg(); });
  };
  nextLeg();
}

function animateStrike(attacker, defender, event, done) {
  const dx = Math.sign(defender.x - attacker.x) * 0.32;
  const dy = Math.sign(defender.y - attacker.y) * 0.32;
  const sx = attacker.px, sy = attacker.py;
  const weaponSfx = attacker.cls === 'archer' || attacker.cls === 'husk' ? sfx.bow
    : attacker.cls === 'mage' || attacker.cls === 'cultist' ? sfx.fire : sfx.sword;
  step(0.14, (t) => { attacker.px = sx + dx * t; attacker.py = sy + dy * t; }, () => {
    weaponSfx();
    if (event.type === 'miss') {
      sfx.miss();
      addFloater(defender, 'MISS', '#b8c4d8');
      log(`${attacker.name} missed ${defender.name} — ${event.why}.`);
    } else {
      if (event.type === 'crit') sfx.crit();
      addFloater(defender, event.type === 'crit' ? `${event.dmg} CRIT!` : `${event.dmg}`,
        event.type === 'crit' ? '#ffd24b' : '#ffffff', event.type === 'crit');
      log(`${attacker.name} hit ${defender.name} for ${event.dmg}${event.type === 'crit' ? ' — critical!' : ''}` +
        (event.died ? ` ${defender.name} falls.` : ` (${defender.hp} HP left)`));
      if (event.died) {
        sfx.death();
        if (defender.side === 'enemy') G.stats.kills++;
        else G.stats.lost++;
      }
    }
    step(0.16, (t) => { attacker.px = sx + dx * (1 - t); attacker.py = sy + dy * (1 - t); },
      () => { attacker.px = sx; attacker.py = sy; wait(0.22, done); });
  });
}

function addFloater(unit, text, color, big = false) {
  G.floaters.push({ x: unit.x, y: unit.y, text, color, big, t: 1.4 });
}

// ---- campaign setup ------------------------------------------------------
function startCampaign() {
  G.stats = { turns: 0, kills: 0, lost: 0, rank: '—' };
  G.survivors = null;
  G.rng = makeRng(seed);
  startChapter(0);
}

function startChapter(idx) {
  G.chapterIdx = idx;
  G.chapter = CHAPTERS[idx];
  G.turn = 1;
  G.phase = 'player';
  G.mode = 'idle';
  G.selected = null;
  G.forecast = null;
  G.log = [];
  G.floaters = [];
  G.showDanger = false;
  const scale = DIFFICULTY_SCALE[G.difficulty];
  const level = idx + 1;
  G.units = [];
  for (const [cls, x, y, name] of G.chapter.player) {
    if (G.survivors && !G.survivors.has(name)) continue; // the fallen stay fallen
    G.units.push(makeUnit(cls, 'player', x, y, name, level));
  }
  for (const [cls, x, y, name] of G.chapter.enemy) {
    G.units.push(makeUnit(cls, 'enemy', x, y, name, level, scale));
  }
  G.screen = 'battle';
  refreshDanger();
  banner(G.chapter.title, G.chapter.intro, '#ffd98a');
  log(G.chapter.objective);
  sfx.turnPlayer();
}

function refreshDanger() {
  G.danger = dangerTiles(G.chapter, G.units);
}

function alive(side) { return G.units.filter((u) => u.alive && u.side === side); }

// ---- player intents ------------------------------------------------------
function selectUnit(unit) {
  G.selected = unit;
  G.forecast = null;
  const { stops, prev } = reachableTiles(G.chapter, G.units, unit);
  G.moveTiles = stops;
  G.movePrev = prev;
  G.mode = 'move';
  G.pathPreview = null;
  G.hoverStrike = null;
  sfx.select();
}

function deselect() {
  G.selected = null;
  G.mode = 'idle';
  G.moveTiles = null;
  G.strikeSet = null;
  G.forecast = null;
  G.pathPreview = null;
  G.hoverStrike = null;
}

function moveSelectedTo(tx, ty) {
  const unit = G.selected;
  const path = pathTo(G.movePrev, unit, tx, ty);
  unit.movedTiles = path.length;
  unit.originX = unit.x; unit.originY = unit.y;
  G.mode = 'anim';
  G.moveTiles = null;
  G.pathPreview = null;
  G.hoverStrike = null;
  animateMove(unit, path, () => {
    unit.x = tx; unit.y = ty;
    openActionMenu();
  });
}

function targetsFrom(unit, side) {
  const tiles = strikeTiles(G.chapter, unit, unit.x, unit.y);
  const set = new Set(tiles.map(([x, y]) => key(x, y)));
  return G.units.filter((u) => u.alive && u.side === side && set.has(key(u.x, u.y)));
}

function openActionMenu() {
  const unit = G.selected;
  const foes = targetsFrom(unit, 'enemy');
  const hurtAllies = unit.ability === 'heal'
    ? targetsFrom(unit, 'player').filter((u) => u.hp < u.maxHp) : [];
  G.actionMenu = [
    { id: 'attack', label: '⚔ Attack', hint: foes.length ? `${foes.length} in range` : 'none in range', enabled: foes.length > 0 },
  ];
  if (unit.ability === 'nova') {
    G.actionMenu.push({ id: 'nova', label: '✦ Ember Nova', hint: 'burns a cross', enabled: foes.length > 0 });
  }
  if (unit.ability === 'heal') {
    G.actionMenu.push({ id: 'heal', label: '✚ Mend', hint: hurtAllies.length ? `heal ${healAmount()}` : 'no one hurt', enabled: hurtAllies.length > 0 });
  }
  G.actionMenu.push({ id: 'wait', label: 'Wait', hint: '', enabled: true });
  G.actionMenu.push({ id: 'back', label: '↩ Back', hint: 'undo move', enabled: true });
  G.mode = 'action';
}

function beginTargeting(kind) {
  const unit = G.selected;
  const tiles = strikeTiles(G.chapter, unit, unit.x, unit.y);
  G.strikeSet = new Set(tiles.map(([x, y]) => key(x, y)));
  G.mode = kind === 'attack' ? 'target' : kind === 'nova' ? 'nova' : 'healTarget';
  G.forecast = null;
}

function finishUnitTurn(unit) {
  unit.acted = true;
  deselect();
  refreshDanger();
  if (checkChapterEnd()) return;
  if (alive('player').every((u) => u.acted)) {
    wait(0.5, () => endPlayerPhase());
  }
}

function playerAttack(defender) {
  const attacker = G.selected;
  G.mode = 'anim';
  G.strikeSet = null;
  G.forecast = null;
  const event = resolveStrike(G.chapter, G.rng, attacker, defender, attacker.movedTiles);
  animateStrike(attacker, defender, event, () => {
    if (defender.alive && forecast(G.chapter, attacker, defender, 0).counter) {
      const counter = resolveStrike(G.chapter, G.rng, defender, attacker, 0);
      animateStrike(defender, attacker, counter, () => finishUnitTurn(attacker));
    } else {
      finishUnitTurn(attacker);
    }
  });
}

function playerNova(tx, ty) {
  const caster = G.selected;
  G.mode = 'anim';
  G.strikeSet = null;
  sfx.fire();
  const cells = [[tx, ty], [tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]];
  let hitAny = false;
  for (const [x, y] of cells) {
    const victim = unitAt(G.units, x, y);
    if (victim && victim.side === 'enemy') {
      hitAny = true;
      const event = resolveStrike(G.chapter, G.rng, caster, victim, 0);
      animateStrike(caster, victim, event, null);
    } else {
      G.floaters.push({ x, y, text: '✦', color: '#ff9a4b', big: false, t: 0.9 });
    }
  }
  if (!hitAny) log(`${caster.name}\u2019s nova scorched empty ash.`);
  wait(0.7, () => finishUnitTurn(caster));
}

function playerHeal(ally) {
  const cleric = G.selected;
  G.mode = 'anim';
  G.strikeSet = null;
  sfx.heal();
  const amount = Math.min(healAmount(), ally.maxHp - ally.hp);
  ally.hp += amount;
  addFloater(ally, `+${amount}`, '#8fe8a8');
  log(`${cleric.name} mended ${ally.name} for ${amount} HP.`);
  wait(0.55, () => finishUnitTurn(cleric));
}

// ---- phases ---------------------------------------------------------------
function endPlayerPhase() {
  if (G.screen !== 'battle' || G.phase !== 'player') return;
  deselect();
  G.phase = 'enemy';
  banner('Ashen Phase', 'The host moves in the dark.', '#e08a7a');
  sfx.turnEnemy();
  wait(1.0, () => runEnemyPhase(alive('enemy')));
}

function runEnemyPhase(queue) {
  if (checkChapterEnd()) return;
  const enemy = queue.find((u) => u.alive);
  if (!enemy) { startPlayerPhase(); return; }
  const rest = queue.filter((u) => u !== enemy);
  const plan = planEnemyTurn(G.chapter, G.units, enemy);
  const { prev } = reachableTiles(G.chapter, G.units, enemy);
  const path = pathTo(prev, enemy, plan.moveTo[0], plan.moveTo[1]);
  enemy.movedTiles = path.length;
  animateMove(enemy, path, () => {
    enemy.x = plan.moveTo[0]; enemy.y = plan.moveTo[1];
    if (plan.target && plan.target.alive) {
      const event = resolveStrike(G.chapter, G.rng, enemy, plan.target, enemy.movedTiles);
      animateStrike(enemy, plan.target, event, () => {
        if (plan.target.alive && forecast(G.chapter, enemy, plan.target, 0).counter) {
          const counter = resolveStrike(G.chapter, G.rng, plan.target, enemy, 0);
          animateStrike(plan.target, enemy, counter, () => runEnemyPhase(rest));
        } else runEnemyPhase(rest);
      });
    } else {
      wait(0.18, () => runEnemyPhase(rest));
    }
  });
}

function startPlayerPhase() {
  G.turn++;
  G.stats.turns++;
  G.phase = 'player';
  for (const u of alive('player')) {
    u.acted = false;
    const t = terrainAt(G.chapter, u.x, u.y);
    if (t && t.heal && u.hp < u.maxHp) {
      const amount = Math.min(t.heal, u.maxHp - u.hp);
      u.hp += amount;
      addFloater(u, `+${amount}`, '#8fe8a8');
      log(`The lantern fort mended ${u.name} for ${amount} HP.`);
    }
  }
  refreshDanger();
  banner('Your Phase', `Turn ${G.turn} — hold the road.`, '#9fd8a8');
  sfx.turnPlayer();
}

function checkChapterEnd() {
  if (G.screen !== 'battle') return true;
  if (alive('player').length === 0) {
    G.screen = 'defeat';
    G.phase = 'anim';
    sfx.defeat();
    return true;
  }
  if (alive('enemy').length === 0) {
    G.stats.turns++;
    G.survivors = new Set(alive('player').map((u) => u.name));
    if (G.chapterIdx >= CHAPTERS.length - 1) {
      const s = G.stats;
      s.rank = s.lost === 0 && s.turns <= 18 ? 'S — Keeper of the Road'
        : s.lost === 0 ? 'A — Lanterns Unbroken'
        : s.lost === 1 ? 'B — A Light Remembered'
        : s.lost === 2 ? 'C — Embers in the Ash' : 'D — Barely Lit';
      G.screen = 'victory';
      sfx.victory();
    } else {
      G.nextChapterTitle = CHAPTERS[G.chapterIdx + 1].title;
      G.screen = 'chapterEnd';
      sfx.victory();
    }
    G.phase = 'anim';
    deselect();
    return true;
  }
  return false;
}

// ---- pointer --------------------------------------------------------------
canvas.addEventListener('pointermove', (event) => {
  const [px, py] = stagePoint(canvas, event);
  const tile = tileAtPoint(px, py);
  G.hover = tile;
  if (tile) {
    G.cursor = tile;
    G.hoverUnit = unitAt(G.units, tile.x, tile.y);
  } else G.hoverUnit = null;
  updateHoverPreview();
});

function updateHoverPreview() {
  G.pathPreview = null;
  G.hoverStrike = null;
  if (G.phase !== 'player' || !G.hover) { if (G.mode !== 'target') G.forecast = null; return; }
  if (G.mode === 'move' && G.selected && G.moveTiles?.has(key(G.hover.x, G.hover.y))) {
    G.pathPreview = pathTo(G.movePrev, G.selected, G.hover.x, G.hover.y);
    G.hoverStrike = strikeTiles(G.chapter, G.selected, G.hover.x, G.hover.y)
      .filter(([x, y]) => {
        const u = unitAt(G.units, x, y);
        return u && u.side === 'enemy';
      });
    // Forecast against the first enemy reachable from the hovered tile.
    const foe = G.hoverStrike.length
      ? unitAt(G.units, G.hoverStrike[0][0], G.hoverStrike[0][1]) : null;
    G.forecast = foe
      ? { attacker: { ...G.selected, x: G.hover.x, y: G.hover.y }, defender: foe,
          f: forecast(G.chapter, { ...G.selected, x: G.hover.x, y: G.hover.y }, foe, G.pathPreview.length) }
      : null;
  } else if (G.mode === 'target' && G.selected) {
    const foe = G.hoverUnit;
    G.forecast = foe && foe.side === 'enemy' && G.strikeSet.has(key(foe.x, foe.y))
      ? { attacker: G.selected, defender: foe, f: forecast(G.chapter, G.selected, foe, G.selected.movedTiles) }
      : null;
  } else if (G.mode !== 'target') {
    G.forecast = null;
  }
}

canvas.addEventListener('pointerdown', (event) => {
  const [px, py] = stagePoint(canvas, event);
  const button = buttonAt(G.buttons, px, py);
  if (button) { pressButton(button.id); return; }
  if (G.screen !== 'battle' || G.phase !== 'player' || G.timeline.length) return;
  const tile = tileAtPoint(px, py);
  if (!tile) return;
  G.cursor = tile;
  const clicked = unitAt(G.units, tile.x, tile.y);

  if (G.mode === 'idle') {
    if (clicked && clicked.side === 'player' && !clicked.acted) selectUnit(clicked);
  } else if (G.mode === 'move') {
    if (clicked === G.selected) { moveSelectedTo(tile.x, tile.y); }
    else if (clicked && clicked.side === 'player' && !clicked.acted) selectUnit(clicked);
    else if (G.moveTiles.has(key(tile.x, tile.y))) moveSelectedTo(tile.x, tile.y);
    else deselect();
  } else if (G.mode === 'target') {
    if (clicked && clicked.side === 'enemy' && G.strikeSet.has(key(tile.x, tile.y))) {
      playerAttack(clicked);
    } else openActionMenu();
  } else if (G.mode === 'nova') {
    if (G.strikeSet.has(key(tile.x, tile.y))) playerNova(tile.x, tile.y);
    else openActionMenu();
  } else if (G.mode === 'healTarget') {
    if (clicked && clicked.side === 'player' && clicked.hp < clicked.maxHp
        && G.strikeSet.has(key(tile.x, tile.y))) playerHeal(clicked);
    else openActionMenu();
  }
});

canvas.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  cancelIntent();
});

function cancelIntent() {
  if (G.showHelp) { G.showHelp = false; return; }
  if (G.mode === 'target' || G.mode === 'nova' || G.mode === 'healTarget') openActionMenu();
  else if (G.mode === 'action') undoMove();
  else if (G.mode === 'move') deselect();
}

function undoMove() {
  const unit = G.selected;
  if (!unit) return;
  unit.x = unit.originX ?? unit.x;
  unit.y = unit.originY ?? unit.y;
  unit.px = unit.x; unit.py = unit.y;
  selectUnit(unit);
}

function pressButton(id) {
  if (id.startsWith('diff:')) { G.difficulty = id.slice(5); sfx.select(); return; }
  if (id === 'start') { startCampaign(); return; }
  if (id === 'nextChapter') { startChapter(G.chapterIdx + 1); return; }
  if (id === 'restart') { G.screen = 'title'; G.survivors = null; return; }
  if (G.screen !== 'battle' || G.phase !== 'player' || G.timeline.length) return;
  if (id === 'endTurn') endPlayerPhase();
  else if (id === 'danger') { G.showDanger = !G.showDanger; sfx.select(); }
  else if (id === 'attack') beginTargeting('attack');
  else if (id === 'nova') beginTargeting('nova');
  else if (id === 'heal') beginTargeting('heal');
  else if (id === 'wait') finishUnitTurn(G.selected);
  else if (id === 'back') undoMove();
}

window.addEventListener('keydown', (event) => {
  const intent = keyIntent(event);
  if (!intent) return;
  if (intent === 'help') { G.showHelp = !G.showHelp; return; }
  if (intent === 'mute') { setMuted(!isMuted()); log(isMuted() ? 'Sound off.' : 'Sound on.'); return; }
  if (G.screen === 'title' && intent === 'confirm') { startCampaign(); return; }
  if (G.screen !== 'battle') return;
  event.preventDefault();
  if (intent === 'cancel') { cancelIntent(); return; }
  if (G.phase !== 'player' || G.timeline.length) return;
  if (intent === 'endTurn') endPlayerPhase();
  else if (intent === 'danger') G.showDanger = !G.showDanger;
  else if (intent === 'nextUnit') {
    const ready = alive('player').filter((u) => !u.acted);
    if (ready.length) {
      const idx = G.selected ? ready.indexOf(G.selected) : -1;
      const next = ready[(idx + 1) % ready.length];
      G.cursor = { x: next.x, y: next.y };
      selectUnit(next);
    }
  } else if (['left', 'right', 'up', 'down'].includes(intent)) {
    const d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[intent];
    G.cursor = {
      x: Math.max(0, Math.min(11, G.cursor.x + d[0])),
      y: Math.max(0, Math.min(8, G.cursor.y + d[1])),
    };
    G.hover = G.cursor;
    G.hoverUnit = unitAt(G.units, G.cursor.x, G.cursor.y);
    updateHoverPreview();
  } else if (intent === 'confirm') {
    const tile = G.cursor;
    const clicked = unitAt(G.units, tile.x, tile.y);
    if (G.mode === 'idle' && clicked?.side === 'player' && !clicked.acted) selectUnit(clicked);
    else if (G.mode === 'move' && G.moveTiles.has(key(tile.x, tile.y))) moveSelectedTo(tile.x, tile.y);
    else if (G.mode === 'target' && clicked?.side === 'enemy' && G.strikeSet.has(key(tile.x, tile.y))) playerAttack(clicked);
    else if (G.mode === 'nova' && G.strikeSet.has(key(tile.x, tile.y))) playerNova(tile.x, tile.y);
    else if (G.mode === 'healTarget' && clicked?.side === 'player' && G.strikeSet.has(key(tile.x, tile.y))) playerHeal(clicked);
  }
});

// ---- screenshot staging ---------------------------------------------------
// ?shot=cover|battle|enemy|victory stages a real mid-game state so the
// screenshots are honest renders of the game's own code.
function stageShot(name) {
  if (name === 'title') return;
  startCampaign();
  if (name === 'cover') {
    startChapter(1);
    G.turn = 3;
    const wren = G.units.find((u) => u.name === 'Wren');
    const bram = G.units.find((u) => u.name === 'Bram');
    const thrall = G.units.find((u) => u.side === 'enemy');
    thrall.hp = 13;
    bram.hp = 17;
    G.units.find((u) => u.name === 'Serah').acted = true;
    log('Serah hit Thrall for 9 (13 HP left)');
    log('Gloam Wraith missed Bram — Bram slipped aside.');
    log('Miren mended Bram for 12 HP.');
    wren.x = 4; wren.y = 2; wren.px = 4; wren.py = 2;
    selectUnit(wren);
    G.hover = { x: 6, y: 2 };
    G.cursor = G.hover;
    updateHoverPreview();
    G.banner = null;
  } else if (name === 'battle') {
    const serah = G.units.find((u) => u.name === 'Serah');
    const thrall = G.units.find((u) => u.x === 8 && u.y === 4);
    serah.x = 7; serah.y = 4; serah.px = 7; serah.py = 4;
    serah.originX = 7; serah.originY = 4; serah.movedTiles = 4;
    G.turn = 2;
    log('Bram charged Thrall for 11 — critical!');
    log('Husk Archer missed Wren — the gloamwood swallowed the blow.');
    G.selected = serah;
    beginTargeting('attack');
    G.hover = { x: thrall.x, y: thrall.y };
    G.cursor = G.hover;
    G.hoverUnit = thrall;
    updateHoverPreview();
    G.banner = null;
  } else if (name === 'enemy') {
    startChapter(2);
    G.turn = 4;
    G.phase = 'player';
    G.showDanger = true;
    refreshDanger();
    const dread = G.units.find((u) => u.boss);
    dread.hp = 31;
    G.units.find((u) => u.name === 'Serah').hp = 19;
    log('Odile\u2019s nova burned Cultist for 10.');
    log('The Dread Keeper hit Serah for 7 (19 HP left)');
    G.hoverUnit = dread;
    G.cursor = { x: dread.x, y: dread.y };
    banner('Ashen Phase', 'The host moves in the dark.', '#e08a7a');
    G.banner.t = 1.2;
  } else if (name === 'victory') {
    G.stats = { turns: 16, kills: 22, lost: 0, rank: 'S — Keeper of the Road' };
    G.screen = 'victory';
    G.banner = null;
  }
}

if (params.get('shot')) stageShot(params.get('shot'));

// ---- main loop --------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (G.timeline.length) {
    const current = G.timeline[0];
    current.t += dt;
    const t01 = Math.min(1, current.t / current.dur);
    if (current.fn) current.fn(t01);
    if (t01 >= 1) {
      G.timeline.shift();
      if (current.done) current.done();
    }
  }
  if (G.banner) {
    G.banner.t -= dt;
    if (G.banner.t <= 0) G.banner = null;
  }
  for (const f of G.floaters) f.t -= dt;
  G.floaters = G.floaters.filter((f) => f.t > 0);
  for (const u of G.units) {
    if (u.flash > 0) u.flash = Math.max(0, u.flash - dt * 3);
    if (!u.alive && u.deathFade > 0) u.deathFade = Math.max(0, u.deathFade - dt * 0.7);
  }

  drawGame(ctx, G, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

void classOf; void manhattan;
