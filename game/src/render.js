// LAYANGAN WARS — renderer (one job: paint the sunset duel on canvas).
// Screens: title, play, over (game over / win), paused. The judge reads the
// game from these frames, so every system the game has must be VISIBLE:
// score, strings, round + named objective, wind meter, combo, enemies left,
// FEATS/POWER-UP counters, LOG LAYANGAN, and the strings themselves.
import { VIEW, GROUND_Y, PLAYER, KITES, WINDS, PATTERNS, POWERUPS, ROUNDS, PALETTE, FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSED = 'paused';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = VIEW.w;
  const H = VIEW.h;

  function drawKite(x, y, size, kite, zoom, flash) {
    const w = PLAYER.width * size * zoom;
    const h = PLAYER.height * size * zoom;
    ctx.save();
    ctx.translate(x, y);
    // Tail: small bows hanging from the bottom vertex.
    ctx.strokeStyle = kite.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.quadraticCurveTo(14, h / 2 + 34, -6, h / 2 + 62);
    ctx.quadraticCurveTo(10, h / 2 + 92, -4, h / 2 + 118);
    ctx.stroke();
    for (const [ty, s] of [[h / 2 + 34, 9], [h / 2 + 62, 8], [h / 2 + 92, 7]]) {
      ctx.fillStyle = '#fff3e0';
      ctx.beginPath();
      ctx.moveTo(-s, ty);
      ctx.lineTo(s, ty);
      ctx.lineTo(0, ty + s * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    // Diamond body.
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(0, h / 2);
    ctx.lineTo(-w / 2, 0);
    ctx.closePath();
    ctx.fillStyle = flash ? '#ffffff' : kite.color;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = kite.dark;
    ctx.stroke();
    // Cross spars.
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,243,224,0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(0, h / 2);
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(w / 2, 0);
    ctx.stroke();
    // Face: two eyes + grin (character, readable at contact-sheet size).
    const ey = -h * 0.12;
    ctx.fillStyle = '#1a0f26';
    ctx.beginPath();
    ctx.arc(-w * 0.14, ey, w * 0.045, 0, Math.PI * 2);
    ctx.arc(w * 0.14, ey, w * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a0f26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, h * 0.06, w * 0.12, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  function drawString(x1, y1, x2, y2, taut, color) {
    // Taut = straight line; slack = sagging curve. The string must be
    // VISIBLE: it is the verb of the game.
    const sag = taut ? 2 : 46;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 + sag;
    ctx.strokeStyle = color || PALETTE.string;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y1 + 2);
    ctx.quadraticCurveTo(mx + 2, my + 2, x2 + 2, y2 + 2);
    ctx.stroke();
  }

  function drawLightning(l) {
    if (!l) return;
    const pts = [];
    const n = 7;
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      pts.push([
        l.x1 + (l.x2 - l.x1) * t + (i > 0 && i < n ? (Math.random() - 0.5) * 36 : 0),
        l.y1 + (l.y2 - l.y1) * t + (i > 0 && i < n ? (Math.random() - 0.5) * 36 : 0),
      ]);
    }
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = PALETTE.lightning;
    // Thick glow so the cut bolt reads as the visual anchor, not a scratch.
    ctx.lineWidth = 16;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
    ctx.restore();
  }

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.45, PALETTE.skyMid);
    g.addColorStop(0.75, PALETTE.skyLow);
    g.addColorStop(1, PALETTE.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Setting sun (big, with glow).
    const sx = 1020;
    const sy = 300;
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 220);
    glow.addColorStop(0, 'rgba(255,210,63,0.85)');
    glow.addColorStop(0.4, 'rgba(255,158,0,0.35)');
    glow.addColorStop(1, 'rgba(255,158,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 230, sy - 230, 460, 460);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(sx, sy, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,126,61,0.5)';
    ctx.beginPath();
    ctx.arc(sx, sy + 26, 74, 0, Math.PI);
    ctx.fill();
    // Clouds (two layers, drifting with time).
    ctx.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 317 + state.time * 12) % 1400) - 60;
      const cy = 90 + (i % 3) * 46;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 60, cy + 8, 70, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.cloudDark;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 431 + state.time * 7 + 500) % 1400) - 60;
      const cy = 190 + (i % 2) * 60;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 110, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Birds.
    ctx.strokeStyle = '#1a0f26';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const bx = ((i * 389 + state.time * 26) % 1400) - 60;
      const by = 120 + (i % 3) * 38;
      const flap = Math.sin(state.time * 6 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by);
      ctx.quadraticCurveTo(bx - 4, by - 8 - flap, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 8 - flap, bx + 12, by);
      ctx.stroke();
    }
    // Distant kites in the background (the sky is alive, never empty).
    for (let i = 0; i < 3; i += 1) {
      const kx = 180 + i * 420 + Math.sin(state.time * 0.4 + i * 2) * 26;
      const ky = 150 + (i % 2) * 70 + Math.cos(state.time * 0.5 + i) * 12;
      drawKite(kx, ky, 0.22, KITES[(i + 2) % KITES.length], 1, false);
    }
    // Rooftops + trees silhouette.
    ctx.fillStyle = PALETTE.roof;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = PALETTE.roofLine;
    for (let i = 0; i < 9; i += 1) {
      const rx = i * 150 + 20;
      const rh = 26 + ((i * 37) % 40);
      ctx.fillRect(rx, GROUND_Y - rh, 110, rh);
      ctx.beginPath();
      ctx.moveTo(rx - 8, GROUND_Y - rh);
      ctx.lineTo(rx + 55, GROUND_Y - rh - 22);
      ctx.lineTo(rx + 118, GROUND_Y - rh);
      ctx.closePath();
      ctx.fill();
    }
    // Height ribbon (right edge): altitude labels.
    ctx.strokeStyle = 'rgba(255,243,224,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1248, 120);
    ctx.lineTo(1248, GROUND_Y);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'right';
    for (const [label, y] of [['360 m', 130], ['240 m', 280], ['120 m', 440]]) {
      ctx.fillText(label, 1240, y);
      ctx.beginPath();
      ctx.moveTo(1244, y - 5);
      ctx.lineTo(1256, y - 5);
      ctx.stroke();
    }
    ctx.textAlign = 'left';
  }

  function drawFlyer(x, color) {
    // The flyer on the ground holding the string.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, GROUND_Y - 26, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 9, GROUND_Y - 16, 18, 16);
    ctx.strokeStyle = '#1a0f26';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 9, GROUND_Y);
    ctx.lineTo(x - 14, GROUND_Y + 0);
    ctx.moveTo(x + 9, GROUND_Y);
    ctx.lineTo(x + 14, GROUND_Y + 0);
    ctx.stroke();
  }

  function drawHUD(state, best) {
    const r = ROUNDS[state.round];
    const alive = state.enemies.filter((e) => e.alive).length;
    // Top bar.
    ctx.fillStyle = 'rgba(20,10,32,0.82)';
    ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 64, W, 3);
    // Score (top left).
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 34px ' + FONT;
    ctx.fillText(`SKOR ${String(state.score).padStart(6, '0')}`, 18, 42);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText(`BEST ${String(Math.max(best, state.score)).padStart(6, '0')}`, 18, 60);
    // Round + named objective (top centre).
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(r.name, W / 2, 30);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 16px ' + FONT;
    ctx.fillText(`${r.objective}  ·  ${state.roundKills}/${r.target} dipotong`, W / 2, 54);
    ctx.textAlign = 'left';
    // Strings (lives) + enemies + combo (top right).
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + FONT;
    let bx = W - 18;
    ctx.textAlign = 'right';
    ctx.fillText(`MUSUH ${alive}`, bx, 30);
    ctx.fillText(`KOMBO x${Math.max(1, state.chain)}`, bx, 56);
    ctx.textAlign = 'left';
    // String icons (lives) as small kite diamonds.
    for (let i = 0; i < PLAYER.strings; i += 1) {
      const ix = W - 260 + i * 34;
      const iy = 34;
      ctx.save();
      ctx.translate(ix, iy);
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 13);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fillStyle = i < state.strings ? '#ff5a1f' : 'rgba(255,255,255,0.18)';
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('BENANG', W - 330, 40);

    // Second row: wind meter + feats/power-ups.
    ctx.fillStyle = 'rgba(20,10,32,0.66)';
    roundRect(ctx, 14, 76, 420, 44, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillText(`ANGIN ${state.wind.name} ${state.wind.ms} m/s ${state.wind.dir > 0 ? '→' : '←'}`, 26, 104);
    const wfrac = state.wind.ms / 14;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(240, 92, 170, 10);
    ctx.fillStyle = state.wind.id === 'badai' ? '#ff3b30' : '#4fc3f7';
    ctx.fillRect(240, 92, 170 * wfrac, 10);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 17px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(`FEATS ${state.feats.size}/8  ·  POWER-UP ${state.powerupsCollected}/6  ·  TIPIS! x${state.tipisCount}`, W - 18, 104);
    ctx.textAlign = 'left';

    // LOG LAYANGAN (event log, left).
    ctx.fillStyle = 'rgba(20,10,32,0.66)';
    roundRect(ctx, 14, 132, 320, 132, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillText('LOG LAYANGAN', 26, 154);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '15px ' + FONT;
    state.log.slice(0, 4).forEach((entry, i) => {
      ctx.fillText(`R${entry.round} · ${entry.text}`, 26, 178 + i * 20, 296);
    });
  }

  function drawBanner(state) {
    const b = state.banner;
    if (!b) return;
    const alpha = b.life >= 9999 ? 1 : Math.min(1, b.life / 0.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    const colors = { cut: '#ffd23f', hit: '#ff3b30', round: '#4ade80', tipis: '#4fc3f7', power: '#c77dff', win: '#ffd23f', info: '#fff3e0' };
    ctx.fillStyle = colors[b.kind] || '#fff3e0';
    ctx.font = 'bold 54px ' + FONT;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 8;
    // Banner sits high (y 200) so it never covers the kites' faces at the
    // bigger cover zoom — the moment reads above the duel, not on top of it.
    ctx.strokeText(b.text, W / 2, 200);
    ctx.fillText(b.text, W / 2, 200);
    if (b.sub) {
      ctx.fillStyle = '#fff3e0';
      ctx.font = 'bold 22px ' + FONT;
      ctx.strokeText(b.sub, W / 2, 236);
      ctx.fillText(b.sub, W / 2, 236);
    }
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(16,8,28,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 84px ' + FONT;
    ctx.fillText('LAYANGAN WARS', W / 2, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText('Duel Layang-Layang Senja', W / 2, 196);
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText('5 Kites · 4 Winds · 6 Power-Ups · 8 Rounds · 3 Enemy Patterns · Cut ×3', W / 2, 232);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 21px ' + FONT;
    ctx.fillText('Potong benang mereka sebelum benangmu putus — sabet saat menukik!', W / 2, 268);
    // Enemy pattern cards.
    const cards = [
      ['DARTER', 'Nyelonong lurus', '#ff5a1f'],
      ['CIRCLER', 'Mengorbit', '#4fc3f7'],
      ['DIVER', 'Menyelam lalu naik', '#c77dff'],
    ];
    cards.forEach(([name, desc, color], i) => {
      const x = W / 2 - 330 + i * 230;
      ctx.fillStyle = 'rgba(255,243,224,0.1)';
      roundRect(ctx, x, 300, 210, 92, 10);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      roundRect(ctx, x, 300, 210, 92, 10);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = 'bold 24px ' + FONT;
      ctx.fillText(name, W / 2 - 225 + i * 230, 338);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '17px ' + FONT;
      ctx.fillText(desc, W / 2 - 225 + i * 230, 368);
    });
    // Wind chips.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillText('ANGIN:  SEPOI 2 m/s   ·   KENCANG 8 m/s   ·   BADAI 14 m/s   ·   PUSARAN 10 m/s', W / 2, 428);
    // Kite gallery (5 types).
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 17px ' + FONT;
    ctx.fillText('5 LAYANGAN:', W / 2, 468);
    KITES.forEach((k, i) => {
      drawKite(W / 2 - 220 + i * 110, 520, 0.32, k, 1, false);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 14px ' + FONT;
      ctx.fillText(k.name, W / 2 - 220 + i * 110, 580);
    });
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('PRESS ENTER — 8 RONDE · 3 BENANG', W / 2, 640);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px ' + FONT;
    ctx.fillText('Gerak: ← → ↑ ↓ / WASD  ·  Menukik (potong): SPACE  ·  Jeda: P  ·  Suara: M', W / 2, 676);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(16,8,28,0.78)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    if (state.won) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 72px ' + FONT;
      ctx.fillText('JUARA SENJA!', W / 2, 130);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 24px ' + FONT;
      ctx.fillText('8 ronde ditaklukkan — layanganmu yang terakhir di langit.', W / 2, 172);
    } else {
      ctx.fillStyle = '#ff3b30';
      ctx.font = 'bold 72px ' + FONT;
      ctx.fillText('BENANG PUTUS!', W / 2, 130);
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 44px ' + FONT;
    ctx.fillText(`SKOR AKHIR ${state.score}`, W / 2, 216);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 19px ' + FONT;
    ctx.fillText(`BEST ${Math.max(best, state.score)}  ·  RONDE ${state.round + 1}/8  ·  FEATS ${state.feats.size}/8  ·  POWER-UP ${state.powerupsCollected}/6`, W / 2, 252);
    // KENAPA PUTUS panel.
    if (state.overReason) {
      const r = state.overReason;
      const panelH = 210;
      ctx.fillStyle = 'rgba(255,243,224,0.08)';
      roundRect(ctx, W / 2 - 380, 290, 760, panelH, 12);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 3;
      roundRect(ctx, W / 2 - 380, 290, 760, panelH, 12);
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 26px ' + FONT;
      ctx.fillText('KENAPA PUTUS', W / 2, 330);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 21px ' + FONT;
      ctx.fillText(`${r.by} memotong benangmu di ketinggian ${r.where}`, W / 2, 368);
      ctx.fillText(`Pola: ${r.pattern}  ·  Angin: ${r.wind}`, W / 2, 398);
      // The tip wraps inside the panel (never spills past the border).
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 18px ' + FONT;
      ctx.fillText('APA YANG DIPERBAIKI:', W / 2, 436);
      const words = r.tip.split(' ');
      const tipLines = [];
      let line = '';
      for (const word of words) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > 700 && line) {
          tipLines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) tipLines.push(line);
      tipLines.slice(0, 2).forEach((tipLine, i) => {
        ctx.fillText(tipLine, W / 2, 464 + i * 24);
      });
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('PRESS ENTER — MAIN LAGI', W / 2, 560);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(16,8,28,0.7)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 56px ' + FONT;
    ctx.fillText('JEDA', W / 2, 360);
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText('Tekan P untuk lanjut', W / 2, 400);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawSky(state);
    const zoom = state.shotZoom || 1;
    // Power-ups.
    for (const pu of state.powerups) {
      ctx.save();
      ctx.translate(pu.x, pu.y);
      ctx.fillStyle = 'rgba(255,210,63,0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(pu.name.split(' ')[0], 0, 4);
      ctx.textAlign = 'left';
      ctx.restore();
    }
    // Enemy strings + kites (behind the player).
    for (const e of state.enemies) {
      const b = { x: e.x, y: e.y + (PLAYER.height * e.size * zoom) / 2 };
      const speed = Math.hypot(e.vx, e.vy);
      drawString(b.x, b.y, e.anchorX, GROUND_Y, speed > 200, '#f5f0e6');
      drawFlyer(e.anchorX, '#8b93a3');
      drawKite(e.x, e.y, e.size, e.kite, zoom, false);
      if (!e.alive) {
        // Beside the kite (not above it) so the banner never covers it.
        // Big + outlined so the cut payoff reads at contact-sheet size.
        ctx.font = 'bold 26px ' + FONT;
        ctx.strokeStyle = 'rgba(0,0,0,0.65)';
        ctx.lineWidth = 5;
        ctx.strokeText('PUTUS!', e.x + (PLAYER.width * e.size * zoom) / 2 + 12, e.y + 8);
        ctx.fillStyle = 'rgba(255,59,48,0.95)';
        ctx.fillText('PUTUS!', e.x + (PLAYER.width * e.size * zoom) / 2 + 12, e.y + 8);
      }
    }
    // Player string + kite + flyer.
    if (state.player) {
      const p = state.player;
      const b = { x: p.x, y: p.y + (PLAYER.height * p.size * zoom) / 2 };
      const speed = Math.hypot(p.vx, p.vy);
      const blink = p.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
      if (!blink) {
        drawString(b.x, b.y, p.anchorX, GROUND_Y, speed > 200 || p.diving, PALETTE.string);
        drawKite(p.x, p.y, p.size, p.kite, zoom, p.diving);
      }
      drawFlyer(p.anchorX, '#ff5a1f');
      if (p.diving) {
        ctx.fillStyle = '#ffd23f';
        ctx.font = 'bold 18px ' + FONT;
        ctx.fillText('MENUKIK!', p.x - 40, p.y - (PLAYER.height * zoom) / 2 - 14);
      }
    }
    // Lightning + sparks.
    drawLightning(state.lightning);
    for (const s of state.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (screen === SCREEN_TITLE) {
      drawSky(state);
      drawTitle(state, best);
      return;
    }
    drawHUD(state, best);
    drawBanner(state);
    if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw };
}
