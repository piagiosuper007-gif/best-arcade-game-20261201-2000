// LAYANGAN WARS — sound (one job: tiny WebAudio synth, no assets).
// Cut = noise burst + descending tone; whoosh = filtered noise sweep;
// click = short blip. Everything is synthesized on user gesture only.
export function createSound() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }
  function tone(freq, dur, type, vol, slide) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  }
  function noise(dur, vol) {
    if (!ctx || muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(g).connect(ctx.destination);
    src.start();
  }
  return {
    ensure,
    cut() { noise(0.18, 0.16); tone(720, 0.22, 'sawtooth', 0.07, 120); },
    tipis() { tone(880, 0.08, 'sine', 0.06, 1320); },
    hit() { noise(0.25, 0.18); tone(160, 0.3, 'sawtooth', 0.09, 50); },
    round() { tone(523, 0.12, 'square', 0.06); setTimeout(() => tone(784, 0.18, 'square', 0.06), 120); },
    click() { tone(660, 0.05, 'sine', 0.05); },
    toggleMute() { muted = !muted; return muted; },
  };
}
