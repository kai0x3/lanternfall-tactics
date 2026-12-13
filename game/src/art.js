// art.js — the board is painted, not tiled from images: ash-dusted plains,
// a lantern road with lit posts, gloamwood pines, watch hills, a black
// river, and figures whose silhouettes name their class at a glance.

import { classOf } from './units.js';

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

export function drawTerrain(ctx, ch, px, py, ts, time) {
  const alt = (Math.floor(px / ts) + Math.floor(py / ts)) % 2 === 0;
  ctx.fillStyle = alt ? '#4a4a42' : '#43433c';
  ctx.fillRect(px, py, ts, ts);
  const r = hash(Math.floor(px / ts), Math.floor(py / ts));
  ctx.fillStyle = 'rgba(200,190,170,0.10)';
  ctx.beginPath();
  ctx.ellipse(px + ts * (0.25 + r * 0.5), py + ts * (0.3 + r * 0.4), ts * 0.16, ts * 0.07, r, 0, 7);
  ctx.fill();

  if (ch === '=') {
    ctx.fillStyle = '#6d5b40';
    ctx.fillRect(px, py + ts * 0.18, ts, ts * 0.64);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 3; i++) ctx.fillRect(px + ts * (0.12 + i * 0.32), py + ts * 0.3, ts * 0.16, ts * 0.4);
    // A lit lantern post on some road tiles — the road is the story.
    if (r > 0.62) drawLanternPost(ctx, px + ts * 0.82, py + ts * 0.3, ts, time);
  } else if (ch === 'F') {
    drawPine(ctx, px + ts * 0.32, py + ts * 0.78, ts * 0.62, '#22382a');
    drawPine(ctx, px + ts * 0.66, py + ts * 0.86, ts * 0.78, '#2b4a35');
    drawPine(ctx, px + ts * 0.5, py + ts * 0.62, ts * 0.5, '#1c2f22');
  } else if (ch === '^') {
    ctx.fillStyle = '#5d5a4c';
    ctx.beginPath();
    ctx.moveTo(px + ts * 0.08, py + ts * 0.86);
    ctx.lineTo(px + ts * 0.5, py + ts * 0.18);
    ctx.lineTo(px + ts * 0.92, py + ts * 0.86);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a8672';
    ctx.beginPath();
    ctx.moveTo(px + ts * 0.38, py + ts * 0.4);
    ctx.lineTo(px + ts * 0.5, py + ts * 0.18);
    ctx.lineTo(px + ts * 0.62, py + ts * 0.4);
    ctx.lineTo(px + ts * 0.5, py + ts * 0.34);
    ctx.closePath(); ctx.fill();
  } else if (ch === '~') {
    ctx.fillStyle = '#1d2c3d';
    ctx.fillRect(px, py, ts, ts);
    ctx.strokeStyle = 'rgba(140,180,220,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const yy = py + ts * (0.32 + i * 0.36) + Math.sin(time / 700 + px / 40 + i) * 2;
      ctx.beginPath();
      ctx.moveTo(px + ts * 0.12, yy);
      ctx.quadraticCurveTo(px + ts * 0.5, yy - ts * 0.1, px + ts * 0.88, yy);
      ctx.stroke();
    }
  } else if (ch === 'B') {
    ctx.fillStyle = '#1d2c3d';
    ctx.fillRect(px, py, ts, ts);
    ctx.fillStyle = '#7a6a52';
    ctx.fillRect(px, py + ts * 0.16, ts, ts * 0.68);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + ts * (0.08 + i * 0.25), py + ts * 0.16, 3, ts * 0.68);
    ctx.fillStyle = '#5c4f3a';
    ctx.fillRect(px, py + ts * 0.1, ts, ts * 0.08);
    ctx.fillRect(px, py + ts * 0.82, ts, ts * 0.08);
  } else if (ch === '+') {
    ctx.fillStyle = '#5a5148';
    ctx.fillRect(px + ts * 0.1, py + ts * 0.22, ts * 0.8, ts * 0.68);
    ctx.fillStyle = '#6e6357';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + ts * (0.1 + i * 0.21), py + ts * 0.12, ts * 0.13, ts * 0.14);
    ctx.fillStyle = '#3a342c';
    ctx.fillRect(px + ts * 0.42, py + ts * 0.55, ts * 0.16, ts * 0.35);
    drawLanternPost(ctx, px + ts * 0.5, py + ts * 0.42, ts * 1.15, time);
  } else if (ch === '#') {
    ctx.fillStyle = '#3d3a36';
    ctx.fillRect(px + ts * 0.06, py + ts * 0.3, ts * 0.88, ts * 0.62);
    ctx.fillStyle = '#4c4842';
    ctx.fillRect(px + ts * 0.06, py + ts * 0.3, ts * 0.4, ts * 0.2);
    ctx.fillRect(px + ts * 0.52, py + ts * 0.52, ts * 0.42, ts * 0.2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(px + ts * 0.3, py + ts * 0.5, ts * 0.2, ts * 0.42);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
}

function drawPine(ctx, cx, baseY, h, color) {
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(cx - 2, baseY - h * 0.14, 4, h * 0.14);
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const w = h * (0.52 - i * 0.13);
    const y = baseY - h * (0.12 + i * 0.28);
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, y);
    ctx.lineTo(cx, y - h * 0.42);
    ctx.lineTo(cx + w / 2, y);
    ctx.closePath(); ctx.fill();
  }
}

export function drawLanternPost(ctx, cx, topY, ts, time) {
  const flicker = 0.85 + Math.sin(time / 130 + cx) * 0.15;
  const glow = ctx.createRadialGradient(cx, topY, 2, cx, topY, ts * 0.55);
  glow.addColorStop(0, `rgba(255,196,86,${0.5 * flicker})`);
  glow.addColorStop(1, 'rgba(255,196,86,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, topY, ts * 0.55, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2c2419';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, topY + ts * 0.5); ctx.lineTo(cx, topY); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(cx - 4, topY - 5, 8, 10);
  ctx.strokeStyle = '#2c2419'; ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 4, topY - 5, 8, 10);
}

// One figure per class, drawn from shapes: plume, lance, bow, tome, staff,
// hook, brand, wings, and the Dread Keeper's horned helm.
export function drawUnitFigure(ctx, unit, cx, cy, ts, time) {
  const c = classOf(unit);
  const s = ts / 64;
  const bob = Math.sin(time / 480 + unit.id * 1.7) * 1.6 * s;
  const fly = unit.ability === 'fly';
  const y = cy + bob - (fly ? ts * 0.14 : 0);

  // Ground shadow and side ring.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + ts * 0.34, ts * 0.26, ts * 0.09, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? '#ffd98a' : '#e05a4a';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(cx, cy + ts * 0.34, ts * 0.3, ts * 0.11, 0, 0, 7); ctx.stroke();

  ctx.save();
  ctx.translate(cx, y);
  ctx.scale(s, s);
  const body = c.color, dark = c.dark;

  if (unit.cls === 'rider') {
    // Horse first, rider above.
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath(); ctx.ellipse(0, 12, 17, 8, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(15, 4, 7, 5, -0.6, 0, 7); ctx.fill();
    ctx.fillRect(-14, 16, 4, 12); ctx.fillRect(9, 16, 4, 12);
    ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-16, 8); ctx.quadraticCurveTo(-23, 16, -20, 26); ctx.stroke();
  }
  if (fly) {
    ctx.fillStyle = 'rgba(120,160,210,0.55)';
    const flap = Math.sin(time / 160 + unit.id) * 6;
    ctx.beginPath(); ctx.moveTo(-4, -6); ctx.quadraticCurveTo(-26, -22 - flap, -30, -4); ctx.quadraticCurveTo(-16, 2, -4, 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, -6); ctx.quadraticCurveTo(26, -22 - flap, 30, -4); ctx.quadraticCurveTo(16, 2, 4, 2); ctx.fill();
  }

  // Cloak / robe body.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-11, 26); ctx.quadraticCurveTo(-13, -2, -6, -12);
  ctx.lineTo(6, -12); ctx.quadraticCurveTo(13, -2, 11, 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-8, 26); ctx.quadraticCurveTo(-10, 0, -5, -12);
  ctx.lineTo(5, -12); ctx.quadraticCurveTo(10, 0, 8, 26);
  ctx.closePath(); ctx.fill();

  // Head.
  ctx.fillStyle = unit.side === 'enemy' ? '#b8b0a0' : '#e8c39a';
  ctx.beginPath(); ctx.arc(0, -18, 7.5, 0, 7); ctx.fill();

  // Class headgear and weapon.
  ctx.strokeStyle = '#d8d8e0'; ctx.fillStyle = dark; ctx.lineWidth = 3;
  if (unit.cls === 'knight' || unit.cls === 'dread') {
    ctx.fillStyle = unit.cls === 'dread' ? '#23262f' : '#c9ccd6';
    ctx.beginPath(); ctx.arc(0, -19, 8.5, Math.PI, 0); ctx.fill();
    ctx.fillRect(-8.5, -19, 17, 4);
    if (unit.cls === 'dread') {
      ctx.strokeStyle = '#8a8fa3'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-7, -24); ctx.quadraticCurveTo(-16, -30, -15, -38); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(7, -24); ctx.quadraticCurveTo(16, -30, 15, -38); ctx.stroke();
    } else {
      ctx.fillStyle = '#e8b34b';
      ctx.beginPath(); ctx.moveTo(0, -27); ctx.quadraticCurveTo(9, -34, 12, -26); ctx.quadraticCurveTo(5, -24, 0, -23); ctx.fill();
    }
    ctx.strokeStyle = '#e8ecf4'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(11, 8); ctx.lineTo(20, -16); ctx.stroke();
    ctx.strokeStyle = '#8a5a1d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(14, 10); ctx.stroke();
    ctx.fillStyle = unit.cls === 'dread' ? '#3a3f52' : '#aab2c4';
    ctx.beginPath(); ctx.moveTo(-17, -4); ctx.lineTo(-8, -4); ctx.lineTo(-8, 10); ctx.lineTo(-12.5, 16); ctx.lineTo(-17, 10); ctx.closePath(); ctx.fill();
  } else if (unit.cls === 'rider') {
    ctx.fillStyle = '#e0643a';
    ctx.beginPath(); ctx.arc(0, -19, 8, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#d8c9a8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(6, 12); ctx.lineTo(24, -22); ctx.stroke();
    ctx.fillStyle = '#e8ecf4';
    ctx.beginPath(); ctx.moveTo(24, -22); ctx.lineTo(20, -14); ctx.lineTo(27, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.moveTo(18, -12); ctx.lineTo(26, -8); ctx.lineTo(17, -4); ctx.closePath(); ctx.fill();
  } else if (unit.cls === 'archer' || unit.cls === 'husk') {
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-8, -16); ctx.quadraticCurveTo(0, -30, 8, -16); ctx.lineTo(5, -13); ctx.lineTo(-5, -13); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(13, -2, 15, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,240,240,0.8)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(13 + 15 * Math.cos(-1.25), -2 + 15 * Math.sin(-1.25));
    ctx.lineTo(13 + 15 * Math.cos(1.25), -2 + 15 * Math.sin(1.25));
    ctx.stroke();
  } else if (unit.cls === 'mage' || unit.cls === 'cultist') {
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-9, -20); ctx.lineTo(2, -38); ctx.lineTo(9, -20); ctx.closePath(); ctx.fill();
    ctx.fillRect(-11, -21, 22, 3.5);
    ctx.fillStyle = unit.cls === 'mage' ? '#7d4fc9' : '#8a2f2f';
    ctx.fillRect(9, 2, 11, 14);
    ctx.fillStyle = '#f2e6c8'; ctx.fillRect(11, 4, 7, 10);
    const fl = 0.8 + Math.sin(time / 120 + unit.id * 3) * 0.25;
    ctx.fillStyle = `rgba(255,140,60,${fl})`;
    ctx.beginPath(); ctx.arc(-13, -8, 5 * fl + 2, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(-13, -8, 2.4, 0, 7); ctx.fill();
  } else if (unit.cls === 'cleric') {
    ctx.strokeStyle = '#e8e3d5'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -19, 8, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(13, 24); ctx.lineTo(13, -20); ctx.stroke();
    drawLanternPost(ctx, 13, -24, 40, time);
  } else if (unit.cls === 'thrall') {
    ctx.fillStyle = '#4a4c55';
    ctx.beginPath(); ctx.moveTo(-8, -15); ctx.quadraticCurveTo(0, -28, 8, -15); ctx.lineTo(5, -12); ctx.lineTo(-5, -12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9a9daa'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(11, 10); ctx.lineTo(17, -10); ctx.quadraticCurveTo(22, -14, 19, -19); ctx.stroke();
  } else if (unit.cls === 'wraith') {
    ctx.fillStyle = 'rgba(38,57,79,0.9)';
    ctx.beginPath(); ctx.moveTo(-8, -14); ctx.quadraticCurveTo(0, -30, 8, -14); ctx.lineTo(4, -11); ctx.lineTo(-4, -11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#bfe0ff';
    ctx.beginPath(); ctx.arc(-3, -17, 1.8, 0, 7); ctx.arc(3, -17, 1.8, 0, 7); ctx.fill();
    ctx.strokeStyle = '#cfe6ff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(18, -4); ctx.moveTo(10, 9); ctx.lineTo(19, 3); ctx.stroke();
  }
  ctx.restore();

  // Lantern glow for the bearers — the light is the point.
  if (unit.side === 'player') {
    const glow = ctx.createRadialGradient(cx, cy - ts * 0.1, 2, cx, cy - ts * 0.1, ts * 0.62);
    glow.addColorStop(0, 'rgba(255,205,110,0.20)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy - ts * 0.1, ts * 0.62, 0, 7); ctx.fill();
  }
}
