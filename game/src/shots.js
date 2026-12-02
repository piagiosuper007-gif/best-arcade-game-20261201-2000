// LAYANGAN WARS — staged screenshot states (one job: freeze a real duel moment).
// ?shot=cover|wave|gameover stages the engine into a moment a real match
// produces, then the main loop renders it frozen: every number on screen
// (score, round, wind, combo, feats, log) is the engine's real state, not a
// mock. ?shot=title shows the title screen. The cover is the mid-duel cut:
// the player kite + 2 enemy kites, all >=40% of frame height, strings
// crossing with cut lightning + "SABET! +300" banner.
// Returns {frozen, sparks, screen}: sparks are re-spawned by the main loop
// so the burst is still lit when the screenshot is taken.
import { WINDS, KITES, ROUNDS } from './config.js';

function enemyAt(pattern, name, kite, x, y, anchorX, size) {
  return {
    id: `shot_${pattern}_${x}`,
    pattern,
    name,
    x,
    y,
    vx: 0,
    vy: 0,
    size: size || 1,
    kite,
    anchorX,
    alive: true,
    fallT: 0,
    phase: 0,
    cx: x,
    cy: y,
    orbitR: 100,
    angle: 0,
    diveT: 0,
    diving: false,
    state: 'cruise',
    stateT: 2,
    tipisCd: 0,
  };
}

export function applyShot(world, name) {
  const s = world.state;
  s.shotZoom = 1;
  if (name === 'cover') {
    // Mid-duel cut: player kite + Darter + Circler, strings crossing with
    // lightning at (607, 552). Kites 50-60% of frame height (zoom 1.5x):
    // player 375px = 52%, Darter 356px = 49%, Circler 375px = 52%.
    // The bolt is long + thick now (545,455)-(665,640) so the cut is the
    // visual anchor of the lower centre, not a scratch behind the tails.
    s.shotZoom = 1.5;
    s.round = 2; // RONDE 3 — ANGIN BADAI
    s.roundKills = 2;
    s.wind = WINDS.find((w) => w.id === 'badai');
    s.score = 12450;
    s.chain = 2;
    s.chainTimer = 4;
    s.strings = 3;
    s.tipisCount = 3;
    s.powerupsCollected = 2;
    s.feats = new Set(['sabet1', 'chain3', 'tipis5']);
    s.log = [
      { round: 3, text: 'SABET! Darter dipotong +300 — RENDAH ×3' },
      { round: 3, text: 'TIPIS! near-miss +50 (ke-3)' },
      { round: 2, text: 'RONDE 2 SELESAI +200' },
      { round: 2, text: 'POWER-UP: BENANG BAJA' },
    ];
    s.player.x = 700;
    s.player.y = 300;
    s.player.vx = 120;
    s.player.vy = 60;
    s.player.anchorX = 500;
    s.player.diving = true;
    s.player.invuln = 0;
    s.enemies = [
      enemyAt('darter', 'DARTER', KITES[1], 500, 320, 750, 0.95),
      enemyAt('circler', 'CIRCLER', KITES[3], 950, 350, 1000, 1.0),
    ];
    s.enemies[0].vx = 160;
    s.enemies[0].vy = 120;
    s.enemies[0].diving = true;
    s.enemies[1].vx = -60;
    s.enemies[1].vy = 40;
    s.banner = { text: 'SABET! +300', sub: 'CHAIN x2 — potongan rendah ×3', kind: 'cut', life: 9999, maxLife: 9999 };
    s.lightning = { x1: 545, y1: 455, x2: 665, y2: 640, life: 9999 };
    s.shake = 0;
    return {
      frozen: true,
      screen: 'play',
      sparks: [
        { x: 607, y: 552, color: '#ffd23f', n: 40, speed: 7 },
        { x: 607, y: 552, color: '#ff8c1a', n: 24, speed: 5 },
      ],
    };
  }
  if (name === 'wave') {
    // Round 3 cleared: two enemies falling, "RONDE SELESAI +200" banner.
    s.round = 2;
    s.roundKills = 3;
    s.wind = WINDS.find((w) => w.id === 'badai');
    s.score = 15600;
    s.chain = 3;
    s.strings = 3;
    s.tipisCount = 4;
    s.powerupsCollected = 2;
    s.feats = new Set(['sabet1', 'chain3', 'tipis5', 'rendah']);
    s.log = [
      { round: 3, text: 'RONDE 3 SELESAI +200' },
      { round: 3, text: 'SABET! Circler dipotong +300 (RONDE 3)' },
      { round: 3, text: 'SABET! Darter dipotong +100 (RONDE 3)' },
      { round: 2, text: 'RONDE 2 SELESAI +200' },
    ];
    s.player.x = 640;
    s.player.y = 280;
    s.player.vx = 40;
    s.player.vy = -20;
    s.player.anchorX = 620;
    s.player.diving = false;
    const e1 = enemyAt('darter', 'DARTER', KITES[1], 420, 420, 480, 0.95);
    e1.alive = false;
    e1.fallT = 1.2;
    const e2 = enemyAt('circler', 'CIRCLER', KITES[3], 900, 460, 960, 1.0);
    e2.alive = false;
    e2.fallT = 1.0;
    s.enemies = [e1, e2];
    s.banner = { text: 'RONDE SELESAI +200', sub: 'RONDE 4 — PUSARAN: potong 1 Circler + 2 Darter', kind: 'round', life: 9999, maxLife: 9999 };
    s.lightning = null;
    s.shake = 0;
    return {
      frozen: true,
      screen: 'play',
      sparks: [
        { x: 420, y: 420, color: '#ffd23f', n: 18, speed: 5 },
        { x: 900, y: 460, color: '#ff8c1a', n: 18, speed: 5 },
      ],
    };
  }
  if (name === 'gameover') {
    // Game over: "BENANG PUTUS!" + KENAPA PUTUS panel with the real reason.
    s.round = 4; // RONDE 5 — SENJA MERAH
    s.wind = WINDS.find((w) => w.id === 'kencang');
    s.score = 18750;
    s.chain = 0;
    s.strings = 0;
    s.tipisCount = 5;
    s.powerupsCollected = 3;
    s.feats = new Set(['sabet1', 'chain3', 'tipis5', 'rendah', 'tanpa']);
    s.log = [
      { round: 5, text: 'BENANG PUTUS! Darter memotong benangmu (RONDE 5)' },
      { round: 5, text: 'SABET! Circler dipotong +300 (RONDE 5)' },
      { round: 4, text: 'RONDE 4 SELESAI +200' },
      { round: 4, text: 'TIPIS! near-miss +50' },
    ];
    s.player.x = 640;
    s.player.y = 520;
    s.player.vx = 0;
    s.player.vy = 0;
    s.player.anchorX = 640;
    s.player.diving = false;
    s.enemies = [enemyAt('darter', 'DARTER', KITES[1], 820, 300, 880, 0.95)];
    s.enemies[0].vx = -120;
    s.enemies[0].vy = 80;
    s.banner = null;
    s.lightning = null;
    s.shake = 0;
    s.over = true;
    s.won = false;
    s.overReason = {
      by: 'DARTER',
      where: '120 m',
      pattern: 'darter',
      wind: 'KENCANG',
      tip: 'Darter menukik lurus: menghindar ke samping, lalu sabet saat ia lewat.',
    };
    return { frozen: true, screen: 'over', sparks: [] };
  }
  return { frozen: false, screen: 'play', sparks: [] };
}
