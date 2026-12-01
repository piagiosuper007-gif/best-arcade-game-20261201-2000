// LAYANGAN WARS — main loop (one job: screens, the 60fps loop, wiring).
// Screens: title → play → (paused) → over. The engine is the duel; this
// file only feeds it inputs, plays sounds for its events, and draws it.
// ?shot=cover|wave|gameover stages a frozen real moment for screenshots;
// ?shot=title shows the title screen; ?seed=N sets the engine seed.
// Staged shots set window.__shotReady once painted, for the screenshot tool.
import { createRandom } from './random.js';
import { createWorld, EVENT_CUT, EVENT_HIT, EVENT_OVER, EVENT_ROUND, EVENT_TIPIS, EVENT_POWERUP, EVENT_WIN } from './world.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_PAUSED } from './render.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE } from './input.js';
import { createSound } from './audio.js';
import { applyShot } from './shots.js';
import { STEP, BEST_KEY } from './config.js';

const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot') || '';

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const sound = createSound();
const world = createWorld(createRandom(seed));

let screen = SCREEN_TITLE;
let best = readBest();
let frozen = false;
let stagedSparks = [];
let shotTick = 0;
let shotFrames = 0;
let lastTime = 0;
let acc = 0;
let lastEventFrame = 0;

function readBest() {
  try {
    return parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best lasts this visit only.
  }
}

if (shot === 'title') {
  screen = SCREEN_TITLE;
} else if (shot) {
  const staged = applyShot(world, shot);
  frozen = !!staged.frozen;
  stagedSparks = staged.sparks || [];
  screen = staged.screen || SCREEN_PLAY;
}

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  frozen = false;
  stagedSparks = [];
  sound.ensure();
  sound.round();
}

function endGame() {
  screen = SCREEN_OVER;
  if (world.state.score > best) {
    best = world.state.score;
    saveBest(best);
  }
}

function playEventSounds(events) {
  if (events & EVENT_CUT) sound.cut();
  else if (events & EVENT_HIT) sound.hit();
  else if (events & EVENT_TIPIS) sound.tipis();
  else if (events & EVENT_ROUND) sound.round();
  else if (events & EVENT_POWERUP) sound.click();
}

function stepOnce() {
  if (frozen) return;
  const polled = input.poll();
  if (input.consumePressed('KeyM')) sound.toggleMute();
  if (screen === SCREEN_TITLE) {
    if (input.consumePressed('Enter') || polled.click) startGame();
    world.step(STEP, { direction: () => ({ x: 0, y: 0, pointer: null }), diving: () => false }, true);
    return;
  }
  if (screen === SCREEN_OVER) {
    if (input.consumePressed('Enter') || polled.click) startGame();
    if (input.consumePressed('Escape')) screen = SCREEN_TITLE;
    return;
  }
  if (screen === SCREEN_PAUSED) {
    if (input.consumePressed('KeyP') || input.consumePressed('Enter')) screen = SCREEN_PLAY;
    return;
  }
  // SCREEN_PLAY
  if (input.consumePressed('KeyP') || input.consumePressed('Escape')) {
    screen = SCREEN_PAUSED;
    return;
  }
  const events = world.step(STEP, input, false);
  if (events) playEventSounds(events);
  if (events & (EVENT_OVER | EVENT_WIN)) endGame();
}

function frame(t) {
  requestAnimationFrame(frame);
  if (!lastTime) lastTime = t;
  let dt = t - lastTime;
  lastTime = t;
  if (dt > 250) dt = 250;
  acc += dt;
  const STEP_MS = 1000 / 60;
  let stepped = false;
  while (acc >= STEP_MS) {
    acc -= STEP_MS;
    stepOnce();
    stepped = true;
  }
  if (!stepped && frozen) {
    // Frozen staged shot: keep rendering so sparks stay lit and the
    // banner holds at full opacity for the screenshot.
    shotTick += 1;
    if (shotTick % 20 === 0) {
      for (const s of stagedSparks) world.addSparks(s.x, s.y, s.color, s.n, s.speed);
    }
    world.tickSparks();
    if (world.state.banner) world.state.banner.life = 9999;
  }
  renderer.draw(world.state, screen, best);
  if (shot) {
    shotFrames += 1;
    if (shotFrames >= 4 && !window.__shotReady) window.__shotReady = true;
  }
}

// Leaving the tab pauses a running game rather than letting kites fly unseen.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
});

requestAnimationFrame(frame);
