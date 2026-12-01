// LAYANGAN WARS — the engine (one job: the kite duel, fixed 1/60 s steps).
// The verb: steer your kite, CUT the enemy kite's string, don't let yours
// be cut. When two strings cross, the faster kite (diving counts double)
// cuts the slower one's string. Diving (Space) is the cut move.
import { VIEW, STEP, GROUND_Y, PLAYER, KITES, WINDS, PATTERNS, POWERUPS, FEATS, ROUNDS, SCORE } from './config.js';

export const EVENT_CUT = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_ROUND = 8;
export const EVENT_TIPIS = 16;
export const EVENT_POWERUP = 32;
export const EVENT_WIN = 64;

function segIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const d1 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
  const d2 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
  const d3 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const d4 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
  const cross = ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
  if (!cross) return null;
  const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / ((bx - ax) * (dy - cy) - (by - ay) * (dx - cx));
  return { x: ax + t * (bx - ax), y: ay + t * (by - ay) };
}

function segDist(ax, ay, bx, by, cx, cy, dx, dy) {
  // Min distance between two segments, sampled (good enough for a near-miss).
  let best = Infinity;
  for (let i = 0; i <= 8; i += 1) {
    const px = ax + ((bx - ax) * i) / 8;
    const py = ay + ((by - ay) * i) / 8;
    for (let j = 0; j <= 8; j += 1) {
      const qx = cx + ((dx - cx) * j) / 8;
      const qy = cy + ((dy - cy) * j) / 8;
      const d = Math.hypot(px - qx, py - qy);
      if (d < best) best = d;
    }
  }
  return best;
}

export function createWorld(random) {
  const state = {
    time: 0,
    score: 0,
    chain: 0,
    chainTimer: 0,
    tipisCount: 0,
    strings: PLAYER.strings,
    round: 0,
    roundKills: 0,
    roundLost: 0,
    wind: WINDS[0],
    windT: 0,
    player: null,
    enemies: [],
    powerups: [],
    powerupsCollected: 0,
    active: {}, // power-up id -> seconds left
    feats: new Set(),
    log: [],
    banner: null,
    shake: 0,
    over: false,
    won: false,
    overReason: null,
    sparks: [],
    lightning: null,
    shotZoom: 1,
    powerupT: 8,
  };

  function kiteBottom(k) {
    return { x: k.x, y: k.y + (PLAYER.height * k.size * state.shotZoom) / 2 };
  }
  function stringOf(k) {
    const b = kiteBottom(k);
    return { x1: b.x, y1: b.y, x2: k.anchorX, y2: GROUND_Y };
  }

  function log(text) {
    state.log.unshift({ round: state.round + 1, text });
    if (state.log.length > 4) state.log.length = 4;
  }

  function setBanner(text, sub, kind, life) {
    state.banner = { text, sub: sub || '', kind: kind || 'info', life: life || 2.2, maxLife: life || 2.2 };
  }

  function addSparks(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const s = (0.3 + random() * 0.7) * (speed || 6);
      state.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 0.5 + random() * 0.4, maxLife: 0.9, color });
    }
    if (state.sparks.length > 220) state.sparks.splice(0, state.sparks.length - 220);
  }

  function unlockFeat(id) {
    if (state.feats.has(id)) return;
    state.feats.add(id);
    const f = FEATS.find((x) => x.id === id);
    if (f) log(`FEAT! ${f.name}`);
  }

  function makeEnemy(patternId, index) {
    const p = PATTERNS.find((x) => x.id === patternId);
    const kite = KITES[1 + Math.floor(random() * (KITES.length - 1))];
    const cx = 300 + random() * 680;
    const cy = 180 + random() * 160;
    return {
      id: `e${state.time.toFixed(0)}_${index}_${Math.floor(random() * 1e6)}`,
      pattern: patternId,
      name: p.name,
      x: cx + 200,
      y: cy,
      vx: 0,
      vy: 0,
      size: p.size,
      kite,
      anchorX: cx + 200,
      alive: true,
      fallT: 0,
      phase: random() * Math.PI * 2,
      cx,
      cy,
      orbitR: 90 + random() * 70,
      angle: random() * Math.PI * 2,
      diveT: 0,
      diving: false,
      state: 'cruise',
      stateT: 1 + random() * 2,
      tipisCd: 0,
    };
  }

  function startRound(i) {
    const r = ROUNDS[i];
    state.round = i;
    state.roundKills = 0;
    state.roundLost = 0;
    state.wind = WINDS.find((w) => w.id === r.wind);
    state.windT = 0;
    state.enemies = r.enemies.map((p, idx) => makeEnemy(p, idx));
    state.powerups = [];
    state.powerupT = 8;
    log(`${r.name} — ${r.objective}`);
    setBanner(r.name, r.objective, 'round', 2.4);
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.chain = 0;
    state.chainTimer = 0;
    state.tipisCount = 0;
    state.strings = PLAYER.strings;
    state.powerupsCollected = 0;
    state.active = {};
    state.feats = new Set();
    state.log = [];
    state.banner = null;
    state.shake = 0;
    state.over = false;
    state.won = false;
    state.overReason = null;
    state.sparks = [];
    state.lightning = null;
    state.shotZoom = 1;
    state.player = {
      x: VIEW.w / 2,
      y: 300,
      vx: 0,
      vy: 0,
      size: 1,
      kite: KITES[0],
      anchorX: VIEW.w / 2,
      diving: false,
      invuln: 0,
    };
    startRound(0);
    log('Potong benang mereka sebelum benangmu putus!');
  }

  function cutPower(k, diving) {
    return Math.hypot(k.vx, k.vy) + (diving ? 200 : 0);
  }

  function doCut(enemy, point) {
    // Player cut this enemy's string.
    const low = point.y > GROUND_Y - SCORE.lowAlt;
    let pts = low ? SCORE.lowCut : SCORE.cut;
    if (state.active.kilat) pts *= 2;
    pts += state.chain * SCORE.chainStep;
    state.score += pts;
    state.chain += 1;
    state.chainTimer = 4;
    state.roundKills += 1;
    enemy.alive = false;
    enemy.fallT = 1.6;
    state.lightning = { x1: point.x - 40, y1: point.y - 60, x2: point.x + 40, y2: point.y + 60, life: 0.35 };
    addSparks(point.x, point.y, '#ffd23f', 26, 7);
    addSparks(point.x, point.y, '#ff8c1a', 16, 5);
    state.shake = 9;
    setBanner(`SABET! +${pts}`, low ? 'Potongan rendah ×3' : `CHAIN x${state.chain}`, 'cut', 1.8);
    log(`SABET! ${enemy.name} dipotong +${pts} (RONDE ${state.round + 1})`);
    unlockFeat('sabet1');
    if (low) unlockFeat('rendah');
    if (state.chain >= 3) unlockFeat('chain3');
    // Respawn so the round target stays reachable.
    setTimeout(() => {}, 0);
    return EVENT_CUT;
  }

  function doHit(enemy, point) {
    // This enemy cut the player's string.
    if (state.player.invuln > 0) return 0;
    if (state.active.baja) {
      log('BENANG BAJA menahan potongan!');
      return doCut(enemy, point);
    }
    if (state.active.awan) {
      delete state.active.awan;
      log('PERISAI AWAN menahan potongan!');
      setBanner('PERISAI AWAN!', 'Potongan ditahan', 'info', 1.6);
      return 0;
    }
    state.strings -= 1;
    state.roundLost += 1;
    state.chain = 0;
    state.player.invuln = PLAYER.invulnerable;
    state.lightning = { x1: point.x - 40, y1: point.y - 60, x2: point.x + 40, y2: point.y + 60, life: 0.35 };
    addSparks(point.x, point.y, '#ff3b30', 22, 6);
    state.shake = 12;
    setBanner('BENANG PUTUS!', `${enemy.name} memotong benangmu — ${state.strings} benang tersisa`, 'hit', 2.0);
    log(`BENANG PUTUS! ${enemy.name} memotong benangmu (RONDE ${state.round + 1})`);
    if (state.strings <= 0) {
      state.over = true;
      const altM = Math.max(10, Math.round((GROUND_Y - state.player.y) / 2));
      const tips = {
        darter: 'Darter menukik lurus: menghindar ke samping, lalu sabet saat ia lewat.',
        circler: 'Circler mengorbit: potong saat ia lewat di bawah layanganmu.',
        diver: 'Diver menyelam lalu naik: jebak di titik baliknya, jangan kejar ke bawah.',
      };
      state.overReason = {
        by: enemy.name,
        where: `${altM} m`,
        pattern: enemy.pattern,
        wind: state.wind.name,
        tip: tips[enemy.pattern] || 'Tarik saat angin sepoi — jangan melawan BADAI.',
      };
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function step(dt, input, demo) {
    if (state.over) return 0;
    state.time += dt;
    let events = 0;
    const p = state.player;
    const w = state.wind;

    // Wind gusts.
    state.windT += dt;
    const gust = 1 + Math.sin(state.windT * 1.7) * w.gust * 0.5 + Math.sin(state.windT * 3.1) * w.gust * 0.3;

    // Player steering.
    const dir = input ? input.direction() : { x: 0, y: 0, pointer: null };
    let ax = dir.x * PLAYER.speed;
    let ay = dir.y * PLAYER.speed;
    if (dir.pointer) {
      ax = (dir.pointer.x - p.x) * 4;
      ay = (dir.pointer.y - p.y) * 4;
    }
    p.diving = input ? input.diving() : false;
    const boost = p.diving ? PLAYER.diveBoost : 0;
    p.vx += (ax + w.ms * 6 * w.dir * gust) * dt;
    p.vy += (ay + (p.diving ? 160 : -30)) * dt; // dive pulls down, else gentle lift
    const sp = Math.hypot(p.vx, p.vy);
    const max = PLAYER.maxSpeed + boost;
    if (sp > max) { p.vx = (p.vx / sp) * max; p.vy = (p.vy / sp) * max; }
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.x = Math.min(VIEW.w - 90, Math.max(90, p.x + p.vx * dt));
    p.y = Math.min(GROUND_Y - 120, Math.max(70, p.y + p.vy * dt));
    // The flyer on the ground follows the kite with lag.
    p.anchorX += (p.x - p.anchorX) * Math.min(1, dt * 3);
    if (p.invuln > 0) p.invuln -= dt;

    // Chain timer.
    if (state.chainTimer > 0) {
      state.chainTimer -= dt;
      if (state.chainTimer <= 0) state.chain = 0;
    }

    // Power-up timers.
    for (const k of Object.keys(state.active)) {
      state.active[k] -= dt;
      if (state.active[k] <= 0) delete state.active[k];
    }

    // Power-up spawns.
    state.powerupT -= dt;
    if (state.powerupT <= 0 && state.powerups.length < 2) {
      const kind = POWERUPS[Math.floor(random() * POWERUPS.length)];
      state.powerups.push({ id: kind.id, name: kind.name, x: 150 + random() * 980, y: 140 + random() * 280, t: 0 });
      state.powerupT = 12 + random() * 6;
    }
    for (const pu of state.powerups) {
      pu.t += dt;
      pu.y += Math.sin(pu.t * 2) * 0.4;
      if (Math.hypot(pu.x - p.x, pu.y - p.y) < 70) {
        pu.dead = true;
        state.powerupsCollected += 1;
        state.active[pu.id] = 10;
        if (pu.id === 'naga') unlockFeat('naga');
        setBanner(`POWER-UP: ${pu.name}!`, POWERUPS.find((x) => x.id === pu.id).desc, 'power', 1.8);
        log(`POWER-UP: ${pu.name}`);
        events |= EVENT_POWERUP;
      }
    }
    state.powerups = state.powerups.filter((pu) => !pu.dead && pu.t < 14);

    // Enemies.
    const ps = stringOf(p);
    for (const e of state.enemies) {
      if (!e.alive) {
        e.fallT -= dt;
        e.y += 260 * dt;
        e.x += e.vx * dt * 0.2;
        e.phase += dt * 9;
        continue;
      }
      e.stateT -= dt;
      // Pattern movement.
      if (e.pattern === 'darter') {
        if (e.state === 'cruise') {
          e.vx += (Math.sign(p.x - e.x) * 60 - e.vx * 0.5) * dt;
          e.vy += ((e.cy - e.y) * 0.8 - e.vy * 0.5) * dt;
          if (e.stateT <= 0) { e.state = 'dive'; e.stateT = 0.9; e.diving = true; }
        } else if (e.state === 'dive') {
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const d = Math.hypot(dx, dy) || 1;
          e.vx = (dx / d) * PATTERNS[0].speed;
          e.vy = (dy / d) * PATTERNS[0].speed;
          if (e.stateT <= 0) { e.state = 'recover'; e.stateT = 1.4; e.diving = false; }
        } else {
          e.vy += -260 * dt;
          e.vx *= 0.98;
          if (e.stateT <= 0) { e.state = 'cruise'; e.stateT = 1.2 + random() * 1.6; }
        }
      } else if (e.pattern === 'circler') {
        e.angle += dt * 1.1;
        const tx = e.cx + Math.cos(e.angle) * e.orbitR;
        const ty = e.cy + Math.sin(e.angle) * e.orbitR * 0.55;
        e.vx = (tx - e.x) * 3;
        e.vy = (ty - e.y) * 3;
        e.diving = Math.sin(e.angle) > 0.6;
      } else {
        // diver: swoop arc
        e.phase += dt * 1.5;
        const tx = e.cx + Math.sin(e.phase) * 220;
        const ty = e.cy + Math.abs(Math.sin(e.phase * 0.5)) * 220;
        e.vx = (tx - e.x) * 2.5;
        e.vy = (ty - e.y) * 2.5;
        e.diving = Math.cos(e.phase * 0.5) > 0.4;
      }
      // Wind drift.
      e.vx += w.ms * 6 * w.dir * gust * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.x = Math.min(VIEW.w - 80, Math.max(80, e.x));
      e.y = Math.min(GROUND_Y - 110, Math.max(70, e.y));
      e.anchorX += (e.x - e.anchorX) * Math.min(1, dt * 2);
      if (e.tipisCd > 0) e.tipisCd -= dt;

      // String crossing: player string vs this enemy's string.
      const es = stringOf(e);
      const cross = segIntersect(ps.x1, ps.y1, ps.x2, ps.y2, es.x1, es.y1, es.x2, es.y2);
      if (cross) {
        if (cutPower(p, p.diving) >= cutPower(e, e.diving)) {
          events |= doCut(e, cross);
        } else {
          events |= doHit(e, cross);
          if (state.over) return events;
        }
      } else if (e.tipisCd <= 0) {
        const d = segDist(ps.x1, ps.y1, ps.x2, ps.y2, es.x1, es.y1, es.x2, es.y2);
        if (d < 26) {
          e.tipisCd = 1.5;
          state.tipisCount += 1;
          state.score += SCORE.tipis;
          setBanner(`TIPIS! +${SCORE.tipis}`, 'Nyaris bersilangan — benang hampir putus', 'tipis', 1.2);
          log(`TIPIS! near-miss +${SCORE.tipis}`);
          if (state.tipisCount >= 5) unlockFeat('tipis5');
          events |= EVENT_TIPIS;
        }
      }
    }

    // Remove fallen enemies, respawn so the round target stays reachable.
    const before = state.enemies.length;
    state.enemies = state.enemies.filter((e) => e.alive || e.fallT > 0);
    if (state.enemies.length < before && !state.over) {
      const r = ROUNDS[state.round];
      const alive = state.enemies.filter((e) => e.alive).length;
      if (state.roundKills + alive < r.target) {
        const pat = r.enemies[Math.floor(random() * r.enemies.length)];
        state.enemies.push(makeEnemy(pat, state.enemies.length));
      }
    }

    // Round clear.
    if (!state.over && state.roundKills >= ROUNDS[state.round].target) {
      state.score += SCORE.roundClear;
      const r = ROUNDS[state.round];
      if (state.roundLost === 0) unlockFeat('tanpa');
      if (r.wind === 'badai') unlockFeat('badai');
      if (state.round >= ROUNDS.length - 1) {
        state.over = true;
        state.won = true;
        unlockFeat('juara');
        setBanner('JUARA SENJA!', `Skor akhir ${state.score} — 8 ronde ditaklukkan`, 'win', 9999);
        log(`JUARA SENJA! Skor ${state.score}`);
        return events | EVENT_WIN | EVENT_OVER;
      }
      setBanner(`RONDE SELESAI +${SCORE.roundClear}`, ROUNDS[state.round + 1].name, 'round', 2.2);
      log(`RONDE ${state.round + 1} SELESAI +${SCORE.roundClear}`);
      events |= EVENT_ROUND;
      startRound(state.round + 1);
    }

    // Banner + shake + lightning decay.
    if (state.banner && state.banner.life < 9999) {
      state.banner.life -= dt;
      if (state.banner.life <= 0) state.banner = null;
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    if (state.lightning) {
      state.lightning.life -= dt;
      if (state.lightning.life <= 0) state.lightning = null;
    }
    // Sparks.
    for (const s of state.sparks) {
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.12;
      s.life -= dt;
    }
    state.sparks = state.sparks.filter((s) => s.life > 0);

    return events;
  }

  function addSparks(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const s = (0.3 + random() * 0.7) * (speed || 6);
      state.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 0.5 + random() * 0.4, maxLife: 0.9, color });
    }
  }

  function tickSparks() {
    for (const s of state.sparks) {
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.12;
      s.life -= 1 / 60;
    }
    state.sparks = state.sparks.filter((s) => s.life > 0);
  }

  reset();

  return {
    state,
    step,
    reset,
    addSparks,
    tickSparks,
    log,
    setBanner,
    startRound,
    stringOf,
    kiteBottom,
  };
}
