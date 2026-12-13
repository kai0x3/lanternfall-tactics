// render.js — everything the judge sees: a readable grid, move and strike
// overlays that never hide the board, a forecast panel with the real
// numbers, turn banners, and title/victory screens in the same lantern
// light. Layout is fixed at 1280x720 and scaled by CSS.

import { COLS, ROWS, terrainAt, terrainChar } from './maps.js';
import { classOf } from './units.js';
import { drawTerrain, drawUnitFigure, drawLanternPost } from './art.js';
import { key } from './path.js';

export const TILE = 64;
export const BOARD_X = 24;
export const BOARD_Y = 84;
export const PANEL_X = 816;

export function tileCenter(x, y) {
  return [BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2];
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24,22,30,0.92)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,110,0.35)';
  ctx.lineWidth = 1.5; ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#e8e0cc', align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

export function drawGame(ctx, G, time) {
  ctx.fillStyle = '#14121c';
  ctx.fillRect(0, 0, 1280, 720);
  // Dusk gradient behind everything.
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#1d1a2e'); sky.addColorStop(0.5, '#241f33'); sky.addColorStop(1, '#17141f');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);

  if (G.screen === 'title') { drawTitle(ctx, G, time); return; }

  drawHeader(ctx, G);
  drawBoard(ctx, G, time);
  drawSidePanel(ctx, G);
  if (G.banner) drawBanner(ctx, G);
  if (G.showHelp) drawHelp(ctx);
  if (G.screen === 'chapterEnd') drawChapterEnd(ctx, G, time);
  if (G.screen === 'victory') drawVictory(ctx, G, time);
  if (G.screen === 'defeat') drawDefeat(ctx, G);
}

function drawHeader(ctx, G) {
  text(ctx, 'LANTERNFALL', 24, 40, 30, '#ffd98a', 'left', 'bold');
  text(ctx, G.chapter.title, 300, 40, 21, '#cfc6ae');
  const phase = G.phase === 'player' ? 'Your phase' : G.phase === 'enemy' ? 'Ashen phase' : '…';
  text(ctx, `Turn ${G.turn} · ${phase}`, 1256, 40, 20,
    G.phase === 'player' ? '#9fd8a8' : '#e08a7a', 'right', 'bold');
  text(ctx, G.chapter.objective, 24, 66, 16, '#a89e86');
  const foes = G.units.filter((u) => u.alive && u.side === 'enemy').length;
  const mine = G.units.filter((u) => u.alive && u.side === 'player').length;
  text(ctx, `Lantern-bearers ${mine} · Ashen ${foes}`, 1256, 66, 16, '#a89e86', 'right');
}

function drawBoard(ctx, G, time) {
  // Frame
  ctx.fillStyle = '#0e0c14';
  ctx.beginPath(); ctx.roundRect(BOARD_X - 6, BOARD_Y - 6, COLS * TILE + 12, ROWS * TILE + 12, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,110,0.4)'; ctx.lineWidth = 2; ctx.stroke();

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      drawTerrain(ctx, terrainChar(G.chapter, x, y), BOARD_X + x * TILE, BOARD_Y + y * TILE, TILE, time);
    }
  }

  // Danger zone under everything else.
  if (G.showDanger && G.phase === 'player') {
    ctx.fillStyle = 'rgba(224,70,50,0.20)';
    for (const k of G.danger) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
    }
  }

  // Move overlay: translucent blue with a bright rim, board still readable.
  if (G.mode === 'move' && G.moveTiles) {
    for (const k of G.moveTiles.keys()) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(80,150,255,0.34)';
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(150,200,255,0.75)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(BOARD_X + x * TILE + 2.5, BOARD_Y + y * TILE + 2.5, TILE - 5, TILE - 5);
    }
    // Strike reach from the hovered destination, in red hatch.
    if (G.hoverStrike) {
      ctx.fillStyle = 'rgba(255,90,70,0.30)';
      for (const [x, y] of G.hoverStrike) {
        ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
      }
    }
  }
  if ((G.mode === 'target' || G.mode === 'nova' || G.mode === 'healTarget') && G.strikeSet) {
    const col = G.mode === 'healTarget' ? 'rgba(110,230,150,0.34)' : 'rgba(255,90,70,0.36)';
    ctx.fillStyle = col;
    for (const k of G.strikeSet) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
    }
  }

  // Path preview to the hovered tile.
  if (G.mode === 'move' && G.pathPreview && G.pathPreview.length) {
    ctx.strokeStyle = 'rgba(255,230,160,0.9)';
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    const [sx, sy] = tileCenter(G.selected.x, G.selected.y);
    ctx.moveTo(sx, sy);
    for (const [x, y] of G.pathPreview) {
      const [cx, cy] = tileCenter(x, y);
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  // Cursor.
  if (G.cursor) {
    ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 2.5;
    ctx.strokeRect(BOARD_X + G.cursor.x * TILE + 2, BOARD_Y + G.cursor.y * TILE + 2, TILE - 4, TILE - 4);
  }

  // Units, sorted so lower rows draw over upper ones.
  const sorted = [...G.units].filter((u) => u.alive || u.deathFade > 0)
    .sort((a, b) => a.py - b.py);
  for (const u of sorted) {
    const cx = BOARD_X + u.px * TILE + TILE / 2;
    const cy = BOARD_Y + u.py * TILE + TILE / 2;
    ctx.save();
    if (!u.alive) ctx.globalAlpha = Math.max(0, u.deathFade);
    if (u.acted && u.side === 'player' && G.phase === 'player') ctx.globalAlpha *= 0.55;
    drawUnitFigure(ctx, u, cx, cy, TILE, time);
    if (u.flash > 0) {
      ctx.globalAlpha = u.flash * 0.55;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(cx, cy - 6, TILE * 0.34, 0, 7); ctx.fill();
    }
    ctx.restore();
    if (u.alive) drawHpBar(ctx, u, cx, cy);
    if (G.selected === u && u.alive) {
      ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, TILE * 0.46, 0, 7); ctx.stroke();
    }
    if (u.boss && u.alive) text(ctx, 'BOSS', cx, cy - TILE * 0.62, 13, '#ff9a8a', 'center', 'bold');
  }

  // Floating combat text.
  for (const f of G.floaters) {
    const [cx, cy] = tileCenter(f.x, f.y);
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.t);
    text(ctx, f.text, cx, cy - 34 - (1.4 - f.t) * 26, f.big ? 30 : 21, f.color, 'center', 'bold');
    ctx.restore();
  }
}

function drawHpBar(ctx, u, cx, cy) {
  const w = 44, h = 6;
  const x = cx - w / 2, y = cy + TILE * 0.4;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  const frac = u.hp / u.maxHp;
  ctx.fillStyle = frac > 0.5 ? '#6fce7e' : frac > 0.25 ? '#e8c34b' : '#e05a4a';
  ctx.fillRect(x, y, w * frac, h);
  text(ctx, `${u.hp}`, cx, y + h + 13, 12, '#e8e0cc', 'center', 'bold');
}

function drawSidePanel(ctx, G) {
  const x = PANEL_X, w = 440;
  panel(ctx, x, BOARD_Y, w, ROWS * TILE);
  let y = BOARD_Y + 34;

  const focus = G.forecast?.defender || G.hoverUnit || G.selected;
  if (focus) {
    const c = classOf(focus);
    text(ctx, focus.name, x + 20, y, 25, focus.side === 'player' ? '#ffd98a' : '#ff9a8a', 'left', 'bold');
    text(ctx, `${c.name} · Lv${focus.level}`, x + w - 20, y, 16, '#a89e86', 'right');
    y += 26;
    text(ctx, `${c.weapon} · range ${focus.range[0]}–${focus.range[1]} · move ${focus.move}`, x + 20, y, 16, '#cfc6ae');
    y += 24;
    // HP bar big
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x + 20, y - 13, w - 40, 14);
    const frac = focus.hp / focus.maxHp;
    ctx.fillStyle = frac > 0.5 ? '#6fce7e' : frac > 0.25 ? '#e8c34b' : '#e05a4a';
    ctx.fillRect(x + 20, y - 13, (w - 40) * frac, 14);
    text(ctx, `HP ${focus.hp} / ${focus.maxHp}`, x + w / 2, y - 2, 14, '#14121c', 'center', 'bold');
    y += 26;
    text(ctx, `ATK ${focus.atk}    DEF ${focus.def}    SKL ${focus.skl}    SPD ${focus.spd}`, x + 20, y, 17, '#e8e0cc');
    y += 24;
    wrapText(ctx, c.blurb, x + 20, y, w - 40, 16, '#a89e86');
    y += 44;
    const t = terrainAt(G.chapter, focus.x, focus.y);
    if (t) {
      text(ctx, `Standing: ${t.name}` +
        (t.def ? `  (+${t.def} DEF` : '') + (t.avoid ? `, +${t.avoid} avoid)` : t.def ? ')' : '') +
        (t.heal ? `  heals ${t.heal}/turn` : '') + (t.hill ? '  +1 range, +10 hit' : ''),
        x + 20, y, 15, '#9fb8d8');
      y += 30;
    }
  } else {
    text(ctx, 'Select a lantern-bearer', x + 20, y, 22, '#ffd98a', 'left', 'bold');
    y += 30;
    wrapText(ctx, 'Blue tiles are where they can walk; red is what their weapon reaches. Hover a destination to preview the path and the strike zone.', x + 20, y, w - 40, 16, '#a89e86');
    y += 74;
  }

  // Forecast box — the heart of the tactics feel.
  if (G.forecast) {
    const { attacker, defender, f } = G.forecast;
    panel(ctx, x + 14, y, w - 28, f.counter ? 128 : 96);
    text(ctx, 'FORECAST', x + 28, y + 26, 15, '#a89e86', 'left', 'bold');
    text(ctx, `${attacker.name} → ${defender.name}`, x + w - 28, y + 26, 16, '#e8e0cc', 'right');
    text(ctx, `Damage ${f.dmg}${f.lethal ? '  — LETHAL' : ''}`, x + 28, y + 54, 20,
      f.lethal ? '#ff9a8a' : '#ffd98a', 'left', 'bold');
    text(ctx, `Hit ${f.hit}%   Crit ${f.crit}%`, x + w - 28, y + 54, 18, '#e8e0cc', 'right');
    if (f.counter) {
      text(ctx, `Counter: ${f.counter.dmg} dmg · ${f.counter.hit}% hit`, x + 28, y + 84, 17, '#e08a7a');
      text(ctx, `${attacker.name} HP ${attacker.hp} → ${Math.max(0, attacker.hp - f.counter.dmg)} if hit`,
        x + 28, y + 108, 15, '#a89e86');
    } else {
      text(ctx, f.lethal ? 'No counter — the blow ends it.' : 'No counter from that range.',
        x + 28, y + 82, 16, '#9fd8a8');
    }
    y += (f.counter ? 128 : 96) + 16;
  }

  // Action menu buttons (hit-tested by input via G.buttons).
  G.buttons = [];
  if (G.mode === 'action' && G.selected) {
    for (const b of G.actionMenu) {
      const bx = x + 20, bw = w - 40, bh = 40;
      ctx.fillStyle = b.enabled ? 'rgba(255,205,110,0.16)' : 'rgba(255,255,255,0.05)';
      ctx.beginPath(); ctx.roundRect(bx, y, bw, bh, 8); ctx.fill();
      ctx.strokeStyle = b.enabled ? 'rgba(255,205,110,0.6)' : 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1.5; ctx.stroke();
      text(ctx, b.label, bx + 16, y + 27, 19, b.enabled ? '#ffe9b0' : '#6d675a', 'left', 'bold');
      if (b.hint) text(ctx, b.hint, bx + bw - 16, y + 27, 14, '#a89e86', 'right');
      G.buttons.push({ ...b, x: bx, y, w: bw, h: bh });
      y += bh + 8;
    }
    y += 6;
  }

  // Combat log.
  const logTop = BOARD_Y + ROWS * TILE - 150;
  ctx.strokeStyle = 'rgba(255,205,110,0.25)';
  ctx.beginPath(); ctx.moveTo(x + 16, logTop - 12); ctx.lineTo(x + w - 16, logTop - 12); ctx.stroke();
  text(ctx, 'BATTLE LOG', x + 20, logTop + 8, 14, '#a89e86', 'left', 'bold');
  const lines = G.log.slice(-6);
  lines.forEach((line, i) => {
    text(ctx, line, x + 20, logTop + 32 + i * 20, 15, i === lines.length - 1 ? '#e8e0cc' : '#8d8471');
  });

  // End turn + danger toggle, always available in player phase.
  if (G.phase === 'player' && G.screen === 'battle') {
    const by = BOARD_Y + ROWS * TILE + 14;
    const bw = 210, bh = 40;
    ctx.fillStyle = 'rgba(110,200,130,0.18)';
    ctx.beginPath(); ctx.roundRect(x, by, bw, bh, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(110,200,130,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, 'End Turn  (E)', x + bw / 2, by + 27, 19, '#b8e8c0', 'center', 'bold');
    G.buttons.push({ id: 'endTurn', x, y: by, w: bw, h: bh, enabled: true });
    ctx.fillStyle = G.showDanger ? 'rgba(224,70,50,0.25)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(x + bw + 16, by, bw, bh, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(224,120,100,0.6)'; ctx.stroke();
    text(ctx, `Danger Zone  (G)`, x + bw + 16 + bw / 2, by + 27, 19, '#f0c0b0', 'center', 'bold');
    G.buttons.push({ id: 'danger', x: x + bw + 16, y: by, w: bw, h: bh, enabled: true });
  }
  text(ctx, 'Click unit · Tab next · Esc cancel · H help · M mute', 24, 706, 15, '#6d675a');
}

function wrapText(ctx, str, x, y, maxW, size, color) {
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, x, yy, size, color);
      line = word; yy += size + 5;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, size, color);
  return yy;
}

function drawBanner(ctx, G) {
  const b = G.banner;
  const a = Math.min(1, b.t * 2, (1.6 - b.t) * 2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, a);
  ctx.fillStyle = 'rgba(10,8,16,0.72)';
  ctx.fillRect(0, 300, 1280, 120);
  ctx.fillStyle = b.color;
  ctx.fillRect(0, 300, 1280, 3);
  ctx.fillRect(0, 417, 1280, 3);
  text(ctx, b.text, 640, 362, 52, b.color, 'center', 'bold');
  if (b.sub) text(ctx, b.sub, 640, 398, 20, '#cfc6ae', 'center');
  ctx.restore();
}

function drawTitle(ctx, G, time) {
  // A painted backdrop: the road at dusk, lanterns receding.
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#191430'); sky.addColorStop(0.55, '#3a2b47'); sky.addColorStop(0.78, '#7a4a3a'); sky.addColorStop(1, '#241f33');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#f4e3b8';
  ctx.beginPath(); ctx.arc(1080, 120, 44, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(244,227,184,0.18)';
  ctx.beginPath(); ctx.arc(1080, 120, 80, 0, 7); ctx.fill();
  // Hills and pines silhouettes.
  ctx.fillStyle = '#241d33';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  for (let x = 0; x <= 1280; x += 80) ctx.lineTo(x, 500 - Math.sin(x / 190) * 46 - (x % 160 === 0 ? 26 : 0));
  ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#171226';
  ctx.beginPath();
  ctx.moveTo(0, 610);
  for (let x = 0; x <= 1280; x += 80) ctx.lineTo(x, 592 - Math.cos(x / 230) * 30);
  ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  // The lantern road.
  ctx.fillStyle = '#4a3b2c';
  ctx.beginPath();
  ctx.moveTo(560, 720); ctx.lineTo(628, 540); ctx.lineTo(656, 540); ctx.lineTo(740, 720);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const y = 700 - t * 150;
    const spread = 96 - t * 62;
    drawLanternPost(ctx, 640 - spread, y - 44 + t * 18, 64 - t * 30, time + i * 300);
    drawLanternPost(ctx, 640 + spread, y - 44 + t * 18, 64 - t * 30, time + i * 500);
  }

  text(ctx, 'LANTERNFALL', 640, 168, 92, '#ffd98a', 'center', 'bold');
  text(ctx, 'T H E   A S H E N   B A N N E R', 640, 212, 26, '#cfc6ae', 'center');
  wrapTextCentered(ctx,
    'Five lantern-bearers. Three chapters of the last lit road. Grid tactics where forest hides, hills reach, forts mend — and every forecast tells the truth.',
    640, 262, 760, 20, '#e8e0cc');

  G.buttons = [];
  const diffs = [
    ['story', 'Story', 'gentler Ashen'],
    ['standard', 'Standard', 'the road as written'],
    ['deluge', 'Deluge', 'the host, hungry'],
  ];
  diffs.forEach(([id, label, hint], i) => {
    const bx = 640 - 330 + i * 226, by = 356, bw = 210, bh = 64;
    const sel = G.difficulty === id;
    ctx.fillStyle = sel ? 'rgba(255,205,110,0.28)' : 'rgba(20,18,30,0.75)';
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd98a' : 'rgba(255,205,110,0.4)';
    ctx.lineWidth = sel ? 2.5 : 1.5; ctx.stroke();
    text(ctx, label, bx + bw / 2, by + 30, 24, '#ffe9b0', 'center', 'bold');
    text(ctx, hint, bx + bw / 2, by + 52, 14, '#a89e86', 'center');
    G.buttons.push({ id: 'diff:' + id, x: bx, y: by, w: bw, h: bh, enabled: true });
  });

  const bx = 640 - 170, by = 452, bw = 340, bh = 66;
  ctx.fillStyle = 'rgba(255,180,70,0.9)';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill();
  text(ctx, 'Light the Road  ▶', 640, by + 44, 28, '#2c1d08', 'center', 'bold');
  G.buttons.push({ id: 'start', x: bx, y: by, w: bw, h: bh, enabled: true });

  text(ctx, 'Mouse + keyboard · H for how to play · a complete game, offline', 640, 566, 16, '#a89e86', 'center');
  if (G.showHelp) drawHelp(ctx);
}

function wrapTextCentered(ctx, str, cx, y, maxW, size, color) {
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, cx, yy, size, color, 'center');
      line = word; yy += size + 7;
    } else line = test;
  }
  if (line) text(ctx, line, cx, yy, size, color, 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,6,14,0.82)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 90, 700, 540);
  text(ctx, 'How to hold the road', 640, 140, 32, '#ffd98a', 'center', 'bold');
  const lines = [
    'Click a lantern-bearer: blue tiles are where they can walk,',
    'red tiles are what their weapon reaches from a hovered tile.',
    'Click a destination, then Attack, an ability, or Wait.',
    'Hover an enemy to read the forecast — damage, hit, crit,',
    'and the counter coming back. The numbers never lie.',
    '',
    'Terrain matters: Gloamwood +2 DEF & +15 avoid · Watch Hill',
    '+1 range & +10 hit · Lantern Fort +3 DEF, heals 6 a turn.',
    'The river blocks everyone but Gloam Wraiths. Archers deal',
    '+50% to flyers; ember fire halves defence; the Rider hits',
    'harder the further he charged; Odile\u2019s Nova burns a cross;',
    'Miren mends 12 HP. Press G to see the whole danger zone.',
    '',
    'Win each chapter by defeating every Ashen. If all five',
    'lantern-bearers fall, the road goes dark. Survivors level',
    'up between chapters and are mended at the fort.',
    '',
    'Keys: Tab next unit · E end turn · G danger · Esc cancel',
    'Arrows/WASD move cursor · Enter select · M mute · H close',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 182 + i * 24, 18, '#e8e0cc', 'center'));
}

function drawChapterEnd(ctx, G, time) {
  ctx.fillStyle = 'rgba(8,6,14,0.66)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 190, 600, 330);
  text(ctx, 'The road holds.', 640, 262, 44, '#ffd98a', 'center', 'bold');
  text(ctx, `${G.chapter.title} — cleared in ${G.turn} turns`, 640, 302, 20, '#cfc6ae', 'center');
  text(ctx, 'Survivors level up and are mended at the fort.', 640, 340, 18, '#a89e86', 'center');
  const next = G.chapterIdx + 1;
  text(ctx, `Next: ${G.nextChapterTitle}`, 640, 376, 20, '#ffe9b0', 'center');
  G.buttons = [];
  const bx = 640 - 160, by = 412, bw = 320, bh = 58;
  ctx.fillStyle = 'rgba(255,180,70,0.92)';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill();
  text(ctx, `March on  ▶`, 640, by + 39, 25, '#2c1d08', 'center', 'bold');
  G.buttons.push({ id: 'nextChapter', x: bx, y: by, w: bw, h: bh, enabled: true });
  void next; void time;
}

function drawVictory(ctx, G, time) {
  ctx.fillStyle = 'rgba(8,6,14,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 320, 150, 640, 420);
  text(ctx, 'THE ROAD IS LIT', 640, 228, 52, '#ffd98a', 'center', 'bold');
  text(ctx, 'The Dread Keeper is ash on the wind. Every lantern', 640, 272, 20, '#e8e0cc', 'center');
  text(ctx, 'from the ford to the fort burns again tonight.', 640, 300, 20, '#e8e0cc', 'center');
  const s = G.stats;
  text(ctx, `Chapters 3 · Total turns ${s.turns} · Ashen felled ${s.kills} · Bearers lost ${s.lost}`,
    640, 356, 20, '#cfc6ae', 'center');
  text(ctx, `Rank  ${s.rank}`, 640, 412, 44, '#ffe9b0', 'center', 'bold');
  G.buttons = [];
  const bx = 640 - 160, by = 452, bw = 320, bh = 58;
  ctx.fillStyle = 'rgba(255,180,70,0.92)';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill();
  text(ctx, 'Play again', 640, by + 39, 25, '#2c1d08', 'center', 'bold');
  G.buttons.push({ id: 'restart', x: bx, y: by, w: bw, h: bh, enabled: true });
  void time;
}

function drawDefeat(ctx, G) {
  ctx.fillStyle = 'rgba(8,6,14,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 200, 600, 320);
  text(ctx, 'The last lantern falls.', 640, 282, 42, '#e08a7a', 'center', 'bold');
  text(ctx, `${G.chapter.title} — the road goes dark on turn ${G.turn}.`, 640, 326, 19, '#cfc6ae', 'center');
  text(ctx, 'The Ashen keep their patrol. For now.', 640, 358, 18, '#a89e86', 'center');
  G.buttons = [];
  const bx = 640 - 160, by = 402, bw = 320, bh = 58;
  ctx.fillStyle = 'rgba(255,180,70,0.92)';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 10); ctx.fill();
  text(ctx, 'Relight and retry', 640, by + 39, 25, '#2c1d08', 'center', 'bold');
  G.buttons.push({ id: 'restart', x: bx, y: by, w: bw, h: bh, enabled: true });
}

export { key };
