// LAYANGAN WARS — input (one job: keyboard + mouse, nothing else).
// Arrows / WASD steer the kite, Space dives (the cut move), Enter confirms,
// P pauses, M mutes. Mouse: drag steers the kite toward the pointer, click
// confirms on the title / game-over screens.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let click = null;
  let pointer = null;

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
  }
  function onKeyUp(e) { keys.delete(e.code); }
  function onPointerDown(e) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    const y = (e.clientY - r.top) * (canvas.height / r.height);
    click = { x, y };
    pointer = { x, y, down: true };
  }
  function onPointerMove(e) {
    if (!pointer || !pointer.down) return;
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) * (canvas.width / r.width);
    pointer.y = (e.clientY - r.top) * (canvas.height / r.height);
  }
  function onPointerUp() { if (pointer) pointer.down = false; }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  // Steering: -1..1 on each axis (keyboard), or toward the pointer drag.
  function direction() {
    let x = 0;
    let y = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
    return { x, y, pointer: pointer && pointer.down ? { x: pointer.x, y: pointer.y } : null };
  }

  function diving() { return keys.has('Space'); }

  function takeActions() {
    let actions = 0;
    if (pressed.has('Enter') || pressed.has('Space')) actions |= ACTION_CONFIRM;
    if (pressed.has('KeyP') || pressed.has('Escape')) actions |= ACTION_PAUSE;
    if (pressed.has('KeyM')) actions |= ACTION_MUTE;
    pressed.clear();
    return actions;
  }

  function poll() {
    const c = click;
    click = null;
    return { click: c };
  }

  function consumePressed(code) {
    if (pressed.has(code)) { pressed.delete(code); return true; }
    return false;
  }

  return { direction, diving, takeActions, poll, consumePressed };
}
