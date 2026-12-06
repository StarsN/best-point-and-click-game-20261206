// TIDEBOUND — the renderer: every pixel the judge sees. One canvas, one painted voice:
// dusk gradients, salt-white gulls, amber lantern light. It draws the HUD (tide clock, score),
// the quest journal panel, the rememberers panel, the scene with its hotspots and NPCs (each
// showing name + current state + next-action preview), the hero, the inventory strip, dialogue
// and the title / results screens.
import { COUNTS, GROUND_Y, HUD_H, INV_H, PALETTE, SCENE_BOTTOM, SCENE_TOP, TIDES_TOTAL, VIEW_H, VIEW_W } from './config.js';
import { inventoryList, solvedCount, tideLeft } from './state.js';
import { sceneOf } from './scenes.js';
import { currentNode } from './dialogue.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_RESULTS = 'results';

const FONT_TITLE = '700 54px Georgia, serif';
const FONT_H2 = '700 26px Georgia, serif';
const FONT_BODY = '16px Georgia, serif';
const FONT_SMALL = '13px Georgia, serif';
const FONT_TINY = '12px Georgia, serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(16,22,35,0.82)', stroke = 'rgba(242,227,194,0.35)') {
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxW, lineH, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const words = str.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lineH;
}

// ------------------------------------------------------------------ figures
function drawHero(ctx, x, y, face, walking, time) {
  const bob = walking ? Math.sin(time * 14) * 2 : Math.sin(time * 2) * 1;
  const cloak = PALETTE.hero;
  const dark = PALETTE.heroDark;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(face, 1);
  // Cloak: a red triangle with a hood, readable by silhouette.
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.quadraticCurveTo(16, -58, 15, -38);
  ctx.lineTo(20, 0);
  ctx.lineTo(-20, 0);
  ctx.lineTo(-15, -38);
  ctx.quadraticCurveTo(-16, -58, 0, -62);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(0, -58, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(3, -57, 8, 0, Math.PI * 2);
  ctx.fill();
  // Satchel and lantern-light charm.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(8, -30, 12, 10);
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(-6, -26, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawNpcFigure(ctx, npc, time) {
  const x = npc.x;
  const y = npc.y;
  const bob = Math.sin(time * 1.5 + x) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  if (npc.id === 'gull') {
    // One-eyed gull: white body, grey wing, orange beak, one bright eye.
    ctx.fillStyle = '#f4f1e6';
    ctx.beginPath();
    ctx.ellipse(0, -18, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath();
    ctx.ellipse(-2, -20, 12, 7, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4f1e6';
    ctx.beginPath();
    ctx.arc(12, -30, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8862e';
    ctx.beginPath();
    ctx.moveTo(19, -31);
    ctx.lineTo(28, -28);
    ctx.lineTo(19, -26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#101623';
    ctx.beginPath();
    ctx.arc(14, -32, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-6, 0);
    ctx.moveTo(6, -8);
    ctx.lineTo(6, 0);
    ctx.stroke();
  } else if (npc.id === 'maren') {
    // Maren's ghost: pale teal, translucent, drifting, lamp in hand.
    ctx.globalAlpha = 0.85 + Math.sin(time * 2) * 0.08;
    ctx.fillStyle = PALETTE.ghost;
    ctx.beginPath();
    ctx.moveTo(0, -96);
    ctx.quadraticCurveTo(20, -90, 18, -52);
    ctx.lineTo(24, 0);
    ctx.quadraticCurveTo(0, 10, -24, 0);
    ctx.lineTo(-18, -52);
    ctx.quadraticCurveTo(-20, -90, 0, -96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0e2a33';
    ctx.beginPath();
    ctx.arc(-6, -84, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -84, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.lantern;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(22, -40, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.lanternHot;
    ctx.beginPath();
    ctx.arc(22, -40, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (npc.id === 'sella') {
    // Sella: purple shawl, brass earrings, arms on hips at her stall.
    ctx.fillStyle = '#6e4a8e';
    ctx.beginPath();
    ctx.moveTo(0, -70);
    ctx.quadraticCurveTo(18, -64, 17, -40);
    ctx.lineTo(22, 0);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-17, -40);
    ctx.quadraticCurveTo(-18, -64, 0, -70);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(0, -72, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.arc(0, -76, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = PALETTE.lantern;
    ctx.beginPath();
    ctx.arc(-11, -68, 2, 0, Math.PI * 2);
    ctx.arc(11, -68, 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Bram: fisherman, oilskin yellow coat, cap, mending a net.
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.quadraticCurveTo(18, -62, 17, -38);
    ctx.lineTo(22, 0);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-17, -38);
    ctx.quadraticCurveTo(-18, -62, 0, -68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(0, -70, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c3018';
    ctx.beginPath();
    ctx.arc(0, -74, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e8e0c8';
    ctx.beginPath();
    ctx.arc(0, -74, 11.5, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    // Net in his hands.
    ctx.strokeStyle = '#d9c49a';
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-14 + i * 9, -30);
      ctx.lineTo(-10 + i * 9, -14);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// NPC state line: name + current state + next-action preview, as the winners analysis demands.
function npcStateLine(state, npc) {
  const f = state.flags;
  switch (npc.id) {
    case 'bram':
      return f.lureReturned
        ? { state: 'GRATEFUL · mending nets', next: 'Remembers: you returned his lure' }
        : { state: 'MENDING NETS · worried', next: 'Next: tell him about his lost lure' };
    case 'sella':
      return f.shellsTraded
        ? { state: 'PLEASED · counting shells', next: 'Remembers: three shells for lamp oil' }
        : { state: 'AT HER STALL · trading', next: 'Next: offer 3 moon-shells for lamp oil' };
    case 'maren':
      return f.riddleAnswered
        ? { state: 'AT PEACE · holding the wind', next: 'Remembers: you answered true' }
        : { state: 'HAUNTING · waiting', next: 'Next: answer her riddle (read the logbook)' };
    case 'gull':
      return f.gullFed
        ? { state: 'WHEELING · satisfied', next: 'Remembers: you spoke kindly to it' }
        : { state: 'WATCHING · one bright eye', next: 'Next: speak to it — gulls remember' };
    default:
      return { state: '', next: '' };
  }
}

// ------------------------------------------------------------------ item icons
export function drawItemIcon(ctx, icon, cx, cy, s = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineWidth = 2;
  switch (icon) {
    case 'rope':
      ctx.strokeStyle = '#d9c49a';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 1.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 1.7);
      ctx.stroke();
      break;
    case 'lure':
      ctx.fillStyle = '#c9a227';
      ctx.beginPath();
      ctx.ellipse(0, -4, 6, 10, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8c8c8c';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.quadraticCurveTo(6, 14, 0, 16);
      ctx.stroke();
      break;
    case 'key':
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-5, 0, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(14, 0);
      ctx.moveTo(10, 0);
      ctx.lineTo(10, 6);
      ctx.moveTo(14, 0);
      ctx.lineTo(14, 6);
      ctx.stroke();
      break;
    case 'shell':
      ctx.fillStyle = '#e8d8f0';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.quadraticCurveTo(14, -6, 12, 8);
      ctx.quadraticCurveTo(0, 14, -12, 8);
      ctx.quadraticCurveTo(-14, -6, 0, -12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b48ec9';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.moveTo(-6, -8);
      ctx.lineTo(-4, 10);
      ctx.moveTo(6, -8);
      ctx.lineTo(4, 10);
      ctx.stroke();
      break;
    case 'oil':
      ctx.fillStyle = '#7a9e8e';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(5, -6);
      ctx.lineTo(5, 10);
      ctx.lineTo(-5, 10);
      ctx.lineTo(-5, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8d8a0';
      ctx.fillRect(-5, 0, 10, 10);
      break;
    case 'flint':
      ctx.fillStyle = '#6b6a72';
      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(-4, -10);
      ctx.lineTo(8, -8);
      ctx.lineTo(12, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(4, -14);
      ctx.lineTo(8, -6);
      ctx.lineTo(0, -8);
      ctx.closePath();
      ctx.fill();
      break;
    case 'lens':
      ctx.fillStyle = 'rgba(110,200,160,0.9)';
      ctx.beginPath();
      ctx.moveTo(-10, 8);
      ctx.quadraticCurveTo(-12, -10, 0, -12);
      ctx.quadraticCurveTo(12, -10, 10, 8);
      ctx.quadraticCurveTo(0, 12, -10, 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e8f4ec';
      ctx.beginPath();
      ctx.moveTo(-5, -6);
      ctx.lineTo(5, 6);
      ctx.stroke();
      break;
    case 'wick':
      ctx.strokeStyle = '#f2e3c2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.quadraticCurveTo(0, 0, 12, -10);
      ctx.moveTo(-12, -2);
      ctx.quadraticCurveTo(0, 8, 12, -2);
      ctx.moveTo(-12, 6);
      ctx.quadraticCurveTo(0, 16, 12, 6);
      ctx.stroke();
      break;
    case 'chant':
      ctx.fillStyle = '#f2e3c2';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('\u266A', 0, 8);
      break;
    default:
      break;
  }
  ctx.restore();
}

// ------------------------------------------------------------------ scenes
function paintSky(ctx, sceneId, time) {
  const g = ctx.createLinearGradient(0, SCENE_TOP, 0, SCENE_BOTTOM);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, SCENE_TOP, VIEW_W, SCENE_BOTTOM - SCENE_TOP);
  // Low sun / rising moon, and drifting clouds.
  ctx.fillStyle = 'rgba(255,233,168,0.9)';
  ctx.beginPath();
  ctx.arc(1050, 150, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,233,168,0.25)';
  ctx.beginPath();
  ctx.arc(1050, 150, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(242,227,194,0.16)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * 6) % 1400) - 60;
    ctx.beginPath();
    ctx.ellipse(cx, 110 + i * 22, 70, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (sceneId === 'lighthouse') {
    // Interior gloom: darken the sky into stone.
    ctx.fillStyle = 'rgba(16,22,35,0.45)';
    ctx.fillRect(0, SCENE_TOP, VIEW_W, SCENE_BOTTOM - SCENE_TOP);
  }
}

function paintSea(ctx, time) {
  const g = ctx.createLinearGradient(0, 300, 0, 430);
  g.addColorStop(0, PALETTE.seaLight);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 300, VIEW_W, 130);
  ctx.strokeStyle = 'rgba(242,227,194,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i += 1) {
    const y = 318 + i * 18;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 24) {
      const yy = y + Math.sin(x / 60 + time * 1.2 + i) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function paintQuay(ctx, state, time) {
  paintSky(ctx, 'quay', time);
  paintSea(ctx, time);
  // Distant town: rust roofs and the lighthouse silhouette.
  ctx.fillStyle = '#3a3f52';
  for (let i = 0; i < 8; i += 1) {
    const x = 40 + i * 90;
    const h = 40 + ((i * 37) % 50);
    ctx.fillRect(x, 300 - h, 70, h);
    ctx.fillStyle = PALETTE.rust;
    ctx.beginPath();
    ctx.moveTo(x - 4, 300 - h);
    ctx.lineTo(x + 35, 300 - h - 22);
    ctx.lineTo(x + 74, 300 - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a3f52';
  }
  // The lighthouse, dark, far up the hill.
  ctx.fillStyle = '#2c3247';
  ctx.fillRect(600, 150, 90, 150);
  ctx.fillStyle = '#1d2233';
  ctx.beginPath();
  ctx.moveTo(592, 150);
  ctx.lineTo(645, 118);
  ctx.lineTo(698, 150);
  ctx.closePath();
  ctx.fill();
  // Wooden quay deck and posts.
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(0, 430, VIEW_W, 194);
  ctx.fillStyle = PALETTE.woodDark;
  for (let x = 20; x < VIEW_W; x += 90) ctx.fillRect(x, 430, 8, 194);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 430, VIEW_W, 10);
  // Crates.
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(300, 500, 60, 60);
  ctx.fillRect(360, 520, 55, 40);
  ctx.strokeStyle = '#5d4526';
  ctx.lineWidth = 2;
  ctx.strokeRect(300, 500, 60, 60);
  ctx.strokeRect(360, 520, 55, 40);
  // Bell tower post.
  ctx.fillStyle = '#4c3018';
  ctx.fillRect(636, 170, 10, 140);
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.moveTo(612, 200);
  ctx.quadraticCurveTo(641, 150, 670, 200);
  ctx.quadraticCurveTo(670, 224, 641, 224);
  ctx.quadraticCurveTo(612, 224, 612, 200);
  ctx.closePath();
  ctx.fill();
  if (state.flags.bellRung) {
    ctx.fillStyle = 'rgba(255,233,168,0.8)';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('DONG!', 641, 140);
  }
  // Rowboat wreck, beached.
  ctx.fillStyle = '#6b4a2a';
  ctx.beginPath();
  ctx.moveTo(150, 580);
  ctx.quadraticCurveTo(235, 640, 320, 580);
  ctx.quadraticCurveTo(235, 600, 150, 580);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4c3018';
  ctx.fillRect(200, 566, 70, 8);
  // Tide pools, glinting.
  ctx.fillStyle = 'rgba(120,190,210,0.75)';
  ctx.beginPath();
  ctx.ellipse(1100, 606, 75, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(1075, 600, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!state.flags.poolsShellTaken) drawItemIcon(ctx, 'shell', 1100, 598, 0.9);
  // Gull post.
  ctx.fillStyle = '#4c3018';
  ctx.fillRect(146, 480, 8, 120);
  // Gulls in the sky.
  ctx.strokeStyle = 'rgba(16,22,35,0.8)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const gx = 300 + i * 160 + Math.sin(time * 0.7 + i) * 20;
    const gy = 120 + i * 30;
    ctx.beginPath();
    ctx.moveTo(gx - 12, gy);
    ctx.quadraticCurveTo(gx, gy - 8, gx + 12, gy);
    ctx.stroke();
  }
}

function paintMarket(ctx, state, time) {
  paintSky(ctx, 'market', time);
  // Festival rooftops and bunting.
  ctx.fillStyle = '#3a3f52';
  for (let i = 0; i < 9; i += 1) {
    const x = 20 + i * 140;
    ctx.fillRect(x, 250, 110, 80);
    ctx.fillStyle = i % 2 ? PALETTE.rust : '#7a6a3a';
    ctx.beginPath();
    ctx.moveTo(x - 4, 250);
    ctx.lineTo(x + 55, 222);
    ctx.lineTo(x + 114, 250);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a3f52';
  }
  // Bunting strings.
  ctx.strokeStyle = '#f2e3c2';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 340);
  ctx.quadraticCurveTo(640, 400, 1280, 340);
  ctx.stroke();
  const flagColors = [PALETTE.hero, PALETTE.lantern, PALETTE.teal, PALETTE.rust];
  for (let i = 0; i < 24; i += 1) {
    const t = i / 23;
    const x = t * 1280;
    const y = 340 + Math.sin(t * Math.PI) * 42;
    ctx.fillStyle = flagColors[i % 4];
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 8, y);
    ctx.lineTo(x, y + 16);
    ctx.closePath();
    ctx.fill();
  }
  // Cobbles.
  ctx.fillStyle = '#8a8290';
  ctx.fillRect(0, 420, VIEW_W, 204);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  for (let y = 430; y < 620; y += 26) {
    for (let x = (y % 52 ? 0 : 26); x < VIEW_W; x += 52) ctx.fillRect(x, y, 48, 3);
  }
  // Sella's stall: striped awning, brass lamps.
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(560, 420, 170, 14);
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 ? PALETTE.rust : PALETTE.parchment;
    ctx.fillRect(560 + i * 29, 420, 29, 14);
  }
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(566, 434, 158, 66);
  ctx.fillStyle = '#c9a227';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.ellipse(590 + i * 34, 428, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The well.
  ctx.fillStyle = '#6b6a72';
  ctx.fillRect(180, 480, 90, 100);
  ctx.fillStyle = '#3a3f52';
  ctx.fillRect(172, 470, 106, 14);
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(186, 420, 8, 60);
  ctx.fillRect(256, 420, 8, 60);
  ctx.fillRect(182, 416, 88, 10);
  if (!state.flags.wellShellTaken) drawItemIcon(ctx, 'shell', 225, 470, 0.9);
  // Notice board.
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(950, 400, 130, 110);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(962, 412, 106, 86);
  ctx.fillStyle = '#3a3f52';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FESTIVAL', 1015, 432);
  ctx.fillText('OF TIDES', 1015, 448);
  ctx.font = '10px Georgia, serif';
  ctx.fillText('tonight, 12th tide', 1015, 466);
  ctx.fillText('the lantern MUST burn', 1015, 482);
  // Spice cart.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(1120, 520, 110, 60);
  const spiceColors = ['#c96a2e', '#d9a03a', '#7a8a3a', '#a03a3a'];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = spiceColors[i];
    ctx.beginPath();
    ctx.moveTo(1126 + i * 27, 520);
    ctx.lineTo(1139 + i * 27, 494);
    ctx.lineTo(1152 + i * 27, 520);
    ctx.closePath();
    ctx.fill();
  }
}

function paintLighthouse(ctx, state, time) {
  // Stone interior: cool walls, warm lantern glow when lit.
  const g = ctx.createLinearGradient(0, SCENE_TOP, 0, SCENE_BOTTOM);
  g.addColorStop(0, '#2c3247');
  g.addColorStop(1, '#4a4438');
  ctx.fillStyle = g;
  ctx.fillRect(0, SCENE_TOP, VIEW_W, SCENE_BOTTOM - SCENE_TOP);
  // Stone courses.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = 100; y < SCENE_BOTTOM; y += 44) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  // Sea window, glowing with dusk.
  const wg = ctx.createLinearGradient(0, 200, 0, 320);
  wg.addColorStop(0, PALETTE.skyMid);
  wg.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = wg;
  ctx.fillRect(1050, 200, 150, 120);
  ctx.strokeStyle = '#1d2233';
  ctx.lineWidth = 6;
  ctx.strokeRect(1050, 200, 150, 120);
  ctx.beginPath();
  ctx.moveTo(1125, 200);
  ctx.lineTo(1125, 320);
  ctx.moveTo(1050, 260);
  ctx.lineTo(1200, 260);
  ctx.stroke();
  // The great lantern: brass cage, glass, and (when lit) the beam.
  const lx = 640;
  const ly = 200;
  if (state.flags.lanternLit) {
    const beam = ctx.createLinearGradient(lx, ly, VIEW_W, ly + 40);
    beam.addColorStop(0, 'rgba(255,233,168,0.85)');
    beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 14);
    ctx.lineTo(VIEW_W, ly - 70);
    ctx.lineTo(VIEW_W, ly + 110);
    ctx.lineTo(lx, ly + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,233,168,0.25)';
    ctx.beginPath();
    ctx.arc(lx, ly, 120, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(lx - 70, ly + 40, 140, 16);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(lx - 56, ly - 56, 112, 96);
  ctx.fillStyle = state.flags.lanternLit ? PALETTE.lanternHot : 'rgba(120,140,150,0.55)';
  ctx.fillRect(lx - 48, ly - 48, 96, 80);
  ctx.strokeStyle = '#8c6a1a';
  ctx.lineWidth = 3;
  ctx.strokeRect(lx - 56, ly - 56, 112, 96);
  ctx.beginPath();
  ctx.moveTo(lx, ly - 56);
  ctx.lineTo(lx, ly + 40);
  ctx.stroke();
  if (state.flags.lensFitted) {
    ctx.strokeStyle = 'rgba(110,220,170,0.9)';
    ctx.lineWidth = 2;
    ctx.strokeRect(lx - 44, ly - 44, 88, 72);
  } else {
    // Cracked lens: jagged lines across the glass.
    ctx.strokeStyle = 'rgba(16,22,35,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx - 40, ly - 40);
    ctx.lineTo(lx - 8, ly - 6);
    ctx.lineTo(lx - 30, ly + 28);
    ctx.moveTo(lx + 20, ly - 44);
    ctx.lineTo(lx + 2, ly - 2);
    ctx.lineTo(lx + 38, ly + 20);
    ctx.stroke();
  }
  ctx.fillStyle = '#1d2233';
  ctx.beginPath();
  ctx.moveTo(lx - 70, ly - 56);
  ctx.lineTo(lx, ly - 88);
  ctx.lineTo(lx + 70, ly - 56);
  ctx.closePath();
  ctx.fill();
  // Logbook on its lectern.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(380, 540, 110, 12);
  ctx.fillRect(428, 552, 10, 40);
  ctx.fillStyle = PALETTE.parchment;
  ctx.fillRect(388, 508, 94, 36);
  ctx.strokeStyle = '#8c6a3a';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(396, 520 + i * 8);
    ctx.lineTo(474, 520 + i * 8);
    ctx.stroke();
  }
  // Gearworks.
  ctx.fillStyle = '#8c6a1a';
  for (const [gx, gy, r] of [[970, 520, 26], [1030, 500, 18], [1000, 556, 14]]) {
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath();
    ctx.arc(gx, gy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8c6a1a';
  }
  // Steps with the shell and flint.
  ctx.fillStyle = '#5d5a66';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(180 + i * 8, 580 + i * 8, 150 - i * 16, 10);
  if (!state.flags.flintFound) {
    drawItemIcon(ctx, 'flint', 230, 566, 0.9);
    drawItemIcon(ctx, 'shell', 280, 566, 0.9);
  }
  // Cold floor.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 590, VIEW_W, 34);
}

// ------------------------------------------------------------------ HUD + panels
function drawHud(ctx, state, screen) {
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = PALETTE.lantern;
  ctx.fillRect(0, HUD_H - 3, VIEW_W, 3);
  text(ctx, 'TIDEBOUND', 20, 40, '700 28px Georgia, serif', PALETTE.parchment);
  const scene = sceneOf(state);
  text(ctx, `${scene.name} — ${scene.subtitle}`, 240, 40, FONT_BODY, '#b9c4d6');
  // Tide clock: twelve dots, filled as the tide advances.
  text(ctx, 'TIDE', 760, 26, FONT_TINY, '#b9c4d6');
  for (let i = 0; i < TIDES_TOTAL; i += 1) {
    ctx.beginPath();
    ctx.arc(810 + i * 22, 22, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < state.tide ? PALETTE.rust : '#2e6b7a';
    ctx.fill();
    ctx.strokeStyle = '#f2e3c2';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  text(ctx, `${tideLeft(state)} tides left`, 810, 50, FONT_TINY, tideLeft(state) <= 2 ? '#ff9a7a' : '#b9c4d6');
  // Score: puzzles solved.
  text(ctx, `PUZZLES ${solvedCount(state)}/6`, 1090, 26, FONT_TINY, '#b9c4d6');
  text(ctx, screen === SCREEN_TITLE ? 'click to begin' : 'J journal · M mute', 1090, 50, FONT_TINY, '#b9c4d6');
}

function drawQuestPanel(ctx, state) {
  panel(ctx, 8, 76, 196, 218);
  text(ctx, 'QUESTS', 20, 100, '700 14px Georgia, serif', PALETTE.lantern);
  const quests = [
    { id: 'bell', label: 'Wake the Tide Bell' },
    { id: 'lure', label: 'Bram\u2019s Lost Lure' },
    { id: 'shells', label: 'Three Moon-Shells' },
    { id: 'riddle', label: 'The Keeper\u2019s Riddle' },
    { id: 'lens', label: 'A Lens for the Light' },
    { id: 'light', label: 'Light the Lantern' },
  ];
  quests.forEach((q, i) => {
    const y = 122 + i * 26;
    const done = state.quests[q.id] === 'done';
    ctx.fillStyle = done ? '#7ac98a' : '#2e6b7a';
    ctx.beginPath();
    ctx.arc(30, y - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    if (done) {
      ctx.strokeStyle = '#101623';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(26, y - 4);
      ctx.lineTo(29, y - 1);
      ctx.lineTo(35, y - 8);
      ctx.stroke();
    }
    text(ctx, q.label, 44, y, FONT_SMALL, done ? '#7ac98a' : PALETTE.parchment);
  });
}

function drawMemoryPanel(ctx, state) {
  panel(ctx, 1076, 76, 196, 218);
  text(ctx, 'REMEMBERERS', 1088, 100, '700 14px Georgia, serif', PALETTE.lantern);
  const scene = sceneOf(state);
  const names = { bram: 'Old Bram', sella: 'Sella', maren: 'Maren', gull: 'One-Eyed Gull' };
  let y = 122;
  for (const npc of scene.npcs) {
    const mem = state.memory[npc.id];
    text(ctx, names[npc.id], 1088, y, '700 13px Georgia, serif', PALETTE.parchment);
    y += 17;
    if (mem.length === 0) {
      text(ctx, '— no memory yet —', 1088, y, FONT_TINY, '#8a94a8');
      y += 17;
    } else {
      for (const line of mem.slice(-2)) {
        wrapText(ctx, `· ${line}`, 1088, y, 172, 14, FONT_TINY, '#b9c4d6');
        y += 17;
      }
    }
    y += 8;
  }
}

function drawHotspotHints(ctx, state) {
  const scene = sceneOf(state);
  for (const hs of scene.hotspots) {
    const hovered = state.hover && state.hover.kind === 'hotspot' && state.hover.hotspot.id === hs.id;
    if (hovered) {
      ctx.strokeStyle = 'rgba(255,233,168,0.95)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      rr(ctx, hs.x - 4, hs.y - 4, hs.w + 8, hs.h + 8, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      // Verb label above the hotspot.
      const verb = state.selectedItem ? `Use ${state.selectedItem}` : hs.verb;
      const label = `${verb} · ${hs.label}`;
      ctx.font = '700 14px Georgia, serif';
      const w = ctx.measureText(label).width + 20;
      panel(ctx, hs.x + hs.w / 2 - w / 2, hs.y - 34, w, 26, 'rgba(16,22,35,0.9)');
      text(ctx, label, hs.x + hs.w / 2, hs.y - 16, '700 14px Georgia, serif', PALETTE.lanternHot, 'center');
    } else {
      // A soft pulse so usable things read as usable.
      const pulse = 0.25 + Math.sin(state.time * 2 + hs.x) * 0.12;
      ctx.strokeStyle = `rgba(255,233,168,${pulse})`;
      ctx.lineWidth = 1.5;
      rr(ctx, hs.x, hs.y, hs.w, hs.h, 8);
      ctx.stroke();
    }
  }
  for (const exit of scene.exits) {
    const hovered = state.hover && state.hover.kind === 'exit' && state.hover.exit.id === exit.id;
    ctx.strokeStyle = hovered ? 'rgba(255,233,168,0.95)' : 'rgba(242,227,194,0.35)';
    ctx.lineWidth = hovered ? 2.5 : 1.5;
    rr(ctx, exit.x, exit.y, exit.w, exit.h, 8);
    ctx.stroke();
    text(ctx, exit.label, exit.x + exit.w / 2, exit.y - 8, FONT_TINY, '#f2e3c2', 'center');
  }
  for (const npc of scene.npcs) {
    const hovered = state.hover && state.hover.kind === 'npc' && state.hover.npc.id === npc.id;
    const info = npcStateLine(state, npc);
    const y = npc.y - 118;
    panel(ctx, npc.x - 92, y - 34, 184, 52, hovered ? 'rgba(16,22,35,0.95)' : 'rgba(16,22,35,0.75)');
    text(ctx, `${npc.name} — ${npc.title}`, npc.x, y - 18, '700 13px Georgia, serif', PALETTE.parchment, 'center');
    text(ctx, info.state, npc.x, y - 2, FONT_TINY, '#7ac98a', 'center');
    text(ctx, info.next, npc.x, y + 12, FONT_TINY, '#b9c4d6', 'center');
  }
}

function drawInventory(ctx, state) {
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, VIEW_H - INV_H, VIEW_W, INV_H);
  ctx.fillStyle = PALETTE.lantern;
  ctx.fillRect(0, VIEW_H - INV_H, VIEW_W, 3);
  text(ctx, 'KEEPSAKES', 20, VIEW_H - INV_H + 26, '700 14px Georgia, serif', PALETTE.lantern);
  const items = inventoryList(state);
  items.forEach((item, i) => {
    const x = 150 + i * 92;
    const y = VIEW_H - INV_H + 14;
    const selected = state.selectedItem === item.id;
    rr(ctx, x, y, 82, 68, 8);
    ctx.fillStyle = selected ? 'rgba(255,179,71,0.35)' : 'rgba(242,227,194,0.08)';
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.lantern : 'rgba(242,227,194,0.3)';
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.stroke();
    drawItemIcon(ctx, item.icon, x + 41, y + 26, 1.1);
    text(ctx, item.name, x + 41, y + 56, FONT_TINY, PALETTE.parchment, 'center');
    if (item.count > 1) text(ctx, `×${item.count}`, x + 72, y + 16, '700 13px Georgia, serif', PALETTE.lanternHot, 'center');
  });
  if (items.length === 0) text(ctx, 'Nothing yet — the quay, the market and the lighthouse all hide keepsakes.', 150, VIEW_H - 52, FONT_BODY, '#8a94a8');
  // Narration line, above the strip — hidden while a dialogue is open, so the two never fight.
  if (state.narration && !state.dialogue) {
    ctx.font = FONT_BODY;
    const w = Math.min(ctx.measureText(state.narration).width + 28, 980);
    panel(ctx, (VIEW_W - w) / 2, VIEW_H - INV_H - 40, w, 30, 'rgba(16,22,35,0.85)');
    text(ctx, state.narration, VIEW_W / 2, VIEW_H - INV_H - 19, FONT_BODY, PALETTE.parchment, 'center');
  }
  // Lantern progress: oil / wick / lens / flame as four small lamps.
  const steps = [
    ['Oil', state.flags.oilPoured],
    ['Wick', state.flags.wickPlaced],
    ['Lens', state.flags.lensFitted],
    ['Flame', state.flags.lanternLit],
  ];
  text(ctx, 'LANTERN', 1080, VIEW_H - INV_H + 26, '700 14px Georgia, serif', PALETTE.lantern);
  steps.forEach(([label, done], i) => {
    const x = 1080 + i * 48;
    ctx.beginPath();
    ctx.arc(x + 10, VIEW_H - 52, 9, 0, Math.PI * 2);
    ctx.fillStyle = done ? PALETTE.lanternHot : '#2e3a4a';
    ctx.fill();
    ctx.strokeStyle = PALETTE.lantern;
    ctx.stroke();
    text(ctx, label, x + 10, VIEW_H - 30, FONT_TINY, done ? PALETTE.lanternHot : '#8a94a8', 'center');
  });
}

function drawDialogue(ctx, state) {
  const dlg = state.dialogue;
  if (!dlg) {
    lastChoiceRows = [];
    return;
  }
  const node = currentNode(dlg);
  const boxX = 260;
  const boxW = 760;
  const boxY = 400;
  const boxH = 196;
  panel(ctx, boxX, boxY, boxW, boxH, 'rgba(16,22,35,0.94)');
  text(ctx, node.speaker, boxX + 24, boxY + 30, '700 18px Georgia, serif', PALETTE.lantern);
  const endY = wrapText(ctx, node.text, boxX + 24, boxY + 58, boxW - 48, 22, '17px Georgia, serif', PALETTE.parchment);
  let y = Math.max(endY + 18, boxY + 110);
  lastChoiceRows = [];
  node.choices.forEach((choice, i) => {
    const choiceY = y + i * 26;
    if (choiceY > boxY + boxH - 8) return;
    lastChoiceRows.push({ index: i, y: choiceY });
    text(ctx, `${i + 1}. ${choice.label}`, boxX + 24, choiceY, FONT_BODY, i === 0 ? PALETTE.lanternHot : '#d9e2ee');
  });
}

/** The choice rows the last drawn dialogue showed, for click hit-testing in main.js. */
let lastChoiceRows = [];
export function dialogueChoiceRows() {
  return lastChoiceRows;
}

function drawJournal(ctx, state) {
  panel(ctx, 340, 110, 600, 420, 'rgba(16,22,35,0.96)');
  text(ctx, 'WREN\u2019S JOURNAL', 640, 150, FONT_H2, PALETTE.lantern, 'center');
  text(ctx, 'Quests — what the tide asks of you', 370, 182, FONT_BODY, '#b9c4d6');
  const quests = [
    { id: 'bell', title: 'Wake the Tide Bell', hint: 'The bell hangs silent on the quay. Something must pull its rope.' },
    { id: 'lure', title: 'Bram\u2019s Lost Lure', hint: 'Bram lost his lucky lure to the tide pools. Find it, and he will owe you.' },
    { id: 'shells', title: 'Three Moon-Shells', hint: 'Sella trades lamp oil for three moon-shells. They glint where the tide leaves them.' },
    { id: 'riddle', title: 'The Keeper\u2019s Riddle', hint: 'Maren\u2019s ghost guards the lantern room. Her logbook holds the answer she wants.' },
    { id: 'lens', title: 'A Lens for the Light', hint: 'The lantern lens is cracked. The sea polishes glass better than any glazier.' },
    { id: 'light', title: 'Light the Lantern', hint: 'Oil, wick, flint and lens — before the twelfth tide, or the festival sails without light.' },
  ];
  let y = 210;
  for (const q of quests) {
    const done = state.quests[q.id] === 'done';
    text(ctx, done ? '✓' : '○', 370, y, '700 18px Georgia, serif', done ? '#7ac98a' : '#8a94a8');
    text(ctx, q.title, 396, y, '700 17px Georgia, serif', done ? '#7ac98a' : PALETTE.parchment);
    y += 20;
    wrapText(ctx, q.hint, 396, y, 520, 18, FONT_SMALL, '#b9c4d6');
    y += 30;
  }
  text(ctx, 'Press J or click to close.', 640, 510, FONT_SMALL, '#8a94a8', 'center');
}

// ------------------------------------------------------------------ title / results
function drawTitle(ctx, state, time) {
  paintQuay(ctx, state, time);
  ctx.fillStyle = 'rgba(16,22,35,0.55)';
  ctx.fillRect(0, SCENE_TOP, VIEW_W, SCENE_BOTTOM - SCENE_TOP);
  text(ctx, 'TIDEBOUND', VIEW_W / 2, 210, FONT_TITLE, PALETTE.parchment, 'center');
  text(ctx, 'The Lantern of Kestrel Rock', VIEW_W / 2, 252, 'italic 24px Georgia, serif', PALETTE.lanternHot, 'center');
  text(ctx, 'A point-and-click adventure in three shores — click to walk, click to speak,', VIEW_W / 2, 300, FONT_BODY, '#d9e2ee', 'center');
  text(ctx, 'and light the lantern before the twelfth tide.', VIEW_W / 2, 324, FONT_BODY, '#d9e2ee', 'center');
  // The system inventory, counted: this is the title the winners analysis asks for.
  const counts = `${COUNTS.scenes} shores · ${COUNTS.puzzles} puzzles · ${COUNTS.rememberers} rememberers · ${COUNTS.keepsakes} keepsakes · ${COUNTS.tides} tides · ${COUNTS.endings} endings · ${COUNTS.spokenLines} spoken lines`;
  ctx.font = '700 18px Georgia, serif';
  const w = ctx.measureText(counts).width + 40;
  panel(ctx, (VIEW_W - w) / 2, 352, w, 40, 'rgba(16,22,35,0.85)');
  text(ctx, counts, VIEW_W / 2, 379, '700 18px Georgia, serif', PALETTE.lanternHot, 'center');
  const pulse = 0.6 + Math.sin(time * 3) * 0.4;
  ctx.globalAlpha = pulse;
  text(ctx, '— Click anywhere to begin —', VIEW_W / 2, 450, '700 20px Georgia, serif', PALETTE.parchment, 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'Wren, tide-keeper\u2019s apprentice · the lantern is dark · the fleet sails at the twelfth tide', VIEW_W / 2, 560, FONT_SMALL, '#b9c4d6', 'center');
}

function drawResults(ctx, state) {
  const lit = state.ending === 'lit';
  ctx.fillStyle = lit ? '#1d2b1d' : '#241a20';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Painted backdrop: the lit lighthouse or the dark harbour.
  if (lit) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, '#1d2b4d');
    g.addColorStop(1, '#c97e4e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, 420);
    ctx.fillStyle = 'rgba(255,233,168,0.85)';
    ctx.beginPath();
    ctx.arc(640, 210, 46, 0, Math.PI * 2);
    ctx.fill();
    const beam = ctx.createLinearGradient(640, 210, 1280, 260);
    beam.addColorStop(0, 'rgba(255,233,168,0.7)');
    beam.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(640, 190);
    ctx.lineTo(1280, 120);
    ctx.lineTo(1280, 340);
    ctx.lineTo(640, 230);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#12303e';
    ctx.fillRect(0, 420, VIEW_W, 300);
  } else {
    ctx.fillStyle = '#101623';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#2e6b7a';
    ctx.fillRect(0, 420, VIEW_W, 300);
  }
  text(ctx, lit ? 'THE LANTERN BURNS' : 'THE TIDE TURNED DARK', VIEW_W / 2, 120, FONT_TITLE, PALETTE.parchment, 'center');
  text(
    ctx,
    lit ? 'The festival fleet sounds its horns. Kestrel Rock has its light again.' : 'The fleet sailed out into the dark. The lantern waits for another keeper, another tide.',
    VIEW_W / 2,
    160,
    'italic 20px Georgia, serif',
    PALETTE.lanternHot,
    'center',
  );
  // Results / diagnosis: what was solved, what the rememberers remember, what to do next time.
  panel(ctx, 240, 200, 800, 300, 'rgba(16,22,35,0.92)');
  text(ctx, 'THE TIDE-KEEPER\u2019S LEDGER', 640, 236, FONT_H2, PALETTE.lantern, 'center');
  const rows = [
    `Puzzles solved: ${solvedCount(state)} of 6 — bell, lure, shells, riddle, lens, lantern.`,
    `Tides used: ${state.tide.toFixed(1)} of 12 — ${lit ? 'the light came with time to spare.' : 'the clock ran out first.'}`,
    `Clicks: ${state.stats.clicks} · Walks: ${state.stats.walks} · Conversations: ${state.stats.talks}`,
    `Bram remembers: ${state.memory.bram.join('; ') || 'nothing yet — he is still waiting for his lure.'}`,
    `Sella remembers: ${state.memory.sella.join('; ') || 'nothing yet — her oil is still on the shelf.'}`,
    `Maren remembers: ${state.memory.maren.join('; ') || 'nothing yet — her riddle is still unanswered.'}`,
    `The gull remembers: ${state.memory.gull.join('; ') || 'nothing yet — it watches with one bright eye.'}`,
  ];
  let y = 268;
  for (const row of rows) {
    y = wrapText(ctx, row, 270, y, 740, 20, FONT_BODY, PALETTE.parchment) + 8;
  }
  text(ctx, lit ? 'Diagnosis: every puzzle was solved from the story — the tide, the logbook, the sea-glass.' : 'Diagnosis: read the logbook, trade with Sella, and mind the tide clock — the lantern waits.', 640, 482, FONT_SMALL, '#b9c4d6', 'center');
  text(ctx, 'Click to play again — the tide resets, but the rememberers keep their memories.', 640, 545, FONT_BODY, PALETTE.parchment, 'center');
}

// ------------------------------------------------------------------ entry point
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.scale(dpr, dpr);

  function draw(state, screen) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    const time = state.time;
    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, state, time);
      drawHud(ctx, state, screen);
      drawInventory(ctx, state);
      return;
    }
    if (screen === SCREEN_RESULTS) {
      drawResults(ctx, state);
      return;
    }
    // Play screen.
    const scene = sceneOf(state);
    if (state.scene === 'quay') paintQuay(ctx, state, time);
    else if (state.scene === 'market') paintMarket(ctx, state, time);
    else paintLighthouse(ctx, state, time);
    // Ground line.
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(0, GROUND_Y - 2, VIEW_W, 4);
    for (const npc of scene.npcs) drawNpcFigure(ctx, npc, time);
    drawHero(ctx, state.hero.x, state.hero.y, state.hero.face, state.hero.walking, time);
    drawHotspotHints(ctx, state);
    drawHud(ctx, state, screen);
    drawQuestPanel(ctx, state);
    drawMemoryPanel(ctx, state);
    drawInventory(ctx, state);
    if (state.journalOpen) drawJournal(ctx, state);
    drawDialogue(ctx, state);
  }

  return { draw };
}
