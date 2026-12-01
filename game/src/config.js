// LAYANGAN WARS — shared constants (one job: the numbers every other file reads).
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const VIEW = { w: 1280, h: 720 };
export const STEP = 1 / 60;
export const GROUND_Y = 648; // rooftop / ground line
export const SKY_TOP = 0;

// Player kite: big by design (cover punch). Drawn height ~250px, staged
// cover shot zooms it to ~47% of frame height.
export const PLAYER = {
  width: 190, // kite body width (diamond)
  height: 250, // kite body height
  speed: 420, // px/s steering accel base
  maxSpeed: 520,
  diveBoost: 260, // extra speed while diving (Space) — diving is how you cut
  strings: 3, // lives: BENANG x3
  invulnerable: 1.5, // seconds after losing a string
};

export const KITES = [
  { id: 'elang', name: 'ELANG', color: '#ff5a1f', dark: '#b2320a', size: 1.0, speed: 1.0 },
  { id: 'naga', name: 'NAGA', color: '#ffd23f', dark: '#b8860b', size: 1.1, speed: 0.95 },
  { id: 'garuda', name: 'GARUDA', color: '#e6392e', dark: '#8f1d12', size: 1.05, speed: 1.0 },
  { id: 'kupu', name: 'KUPU-KUPU', color: '#c77dff', dark: '#7b2fbe', size: 0.9, speed: 1.1 },
  { id: 'wau', name: 'WAU BULAN', color: '#4fc3f7', dark: '#1565c0', size: 0.95, speed: 1.05 },
];

// 4 wind patterns, named + numbered (the WIND meter shows name + m/s).
export const WINDS = [
  { id: 'sepoi', name: 'SEPOI', ms: 2, dir: 1, gust: 0.4 },
  { id: 'kencang', name: 'KENCANG', ms: 8, dir: -1, gust: 0.8 },
  { id: 'badai', name: 'BADAI', ms: 14, dir: 1, gust: 1.6 },
  { id: 'pusaran', name: 'PUSARAN', ms: 10, dir: -1, gust: 2.2 },
];

// 3 enemy patterns (readable, named in the title screen + objectives).
export const PATTERNS = [
  { id: 'darter', name: 'DARTER', desc: 'Nyelonong lurus — tebas saat ia menukik', speed: 300, size: 0.95 },
  { id: 'circler', name: 'CIRCLER', desc: 'Mengorbit — potong saat ia lewat bawah', speed: 220, size: 1.0 },
  { id: 'diver', name: 'DIVER', desc: 'Menyelam lalu naik — jebak di titik balik', speed: 340, size: 1.05 },
];

// 6 power-ups (icons + names, shown in HUD as POWER-UP x/6).
export const POWERUPS = [
  { id: 'baja', name: 'BENANG BAJA', desc: 'Benang tak putus 10 detik' },
  { id: 'naga', name: 'LAYANGAN NAGA', desc: 'Layangan +50% jangkauan potong' },
  { id: 'sakti', name: 'ANGIN SAKTI', desc: 'Kendalikan arah angin 10 detik' },
  { id: 'kilat', name: 'KOMBO KILAT', desc: 'Poin ganda 10 detik' },
  { id: 'awan', name: 'PERISAI AWAN', desc: 'Tahan satu potongan musuh' },
  { id: 'elang', name: 'MATA ELANG', desc: 'Pola musuh terlihat 10 detik' },
];

// 8 feats (FEATS x/8 counter).
export const FEATS = [
  { id: 'sabet1', name: 'SABET PERTAMA', desc: 'Potong benang pertama' },
  { id: 'chain3', name: 'CHAIN x3', desc: 'Tiga potongan beruntun' },
  { id: 'tipis5', name: 'TIPIS! x5', desc: 'Lima near-miss' },
  { id: 'rendah', name: 'POTONG RENDAH', desc: 'Sabet di bawah 200 m ×3' },
  { id: 'tanpa', name: 'TANPA PUTUS', desc: 'Satu ronde tanpa kehilangan benang' },
  { id: 'naga', name: 'LAYANGAN NAGA', desc: 'Kumpulkan Layangan Naga' },
  { id: 'badai', name: 'BADAI DITAKLUKKAN', desc: 'Menang ronde BADAI' },
  { id: 'juara', name: 'JUARA SENJA', desc: 'Tamatkan 8 ronde' },
];

// 8 rounds: name + objective + wind + enemy spawns.
export const ROUNDS = [
  { name: 'RONDE 1 — SEPOI PAGI', objective: 'potong 1 Darter', wind: 'sepoi', enemies: ['darter'], target: 1 },
  { name: 'RONDE 2 — ANGIN KENCANG', objective: 'potong 2 Darter', wind: 'kencang', enemies: ['darter', 'darter'], target: 2 },
  { name: 'RONDE 3 — ANGIN BADAI', objective: 'potong 3 Darter', wind: 'badai', enemies: ['darter', 'darter', 'circler'], target: 3 },
  { name: 'RONDE 4 — PUSARAN', objective: 'potong 1 Circler + 2 Darter', wind: 'pusaran', enemies: ['circler', 'darter', 'darter'], target: 3 },
  { name: 'RONDE 5 — SENJA MERAH', objective: 'potong 2 Circler + 2 Darter', wind: 'kencang', enemies: ['circler', 'circler', 'darter', 'darter'], target: 4 },
  { name: 'RONDE 6 — BADAI PETIR', objective: 'potong 1 Diver + 2 Circler', wind: 'badai', enemies: ['diver', 'circler', 'circler'], target: 3 },
  { name: 'RONDE 7 — PUSARAN BESAR', objective: 'potong 2 Diver + 2 Circler', wind: 'pusaran', enemies: ['diver', 'diver', 'circler', 'circler'], target: 4 },
  { name: 'RONDE 8 — FINAL SENJA', objective: 'potong 3 Diver + 2 Circler', wind: 'badai', enemies: ['diver', 'diver', 'diver', 'circler', 'circler'], target: 5 },
];

export const SCORE = {
  cut: 100, // a cut
  lowCut: 300, // a cut below 200 m (low altitude pays x3)
  lowAlt: 200, // px above ground counting as "low"
  tipis: 50, // near-miss
  roundClear: 200,
  chainStep: 50, // extra per chain level
};

export const PALETTE = {
  skyTop: '#2b1055', // deep dusk purple
  skyMid: '#7b2fbe',
  skyLow: '#ff7e3d', // sunset orange
  horizon: '#ffb347',
  sun: '#ffd23f',
  sunGlow: '#ff9e00',
  cloud: '#e8a0bf',
  cloudDark: '#9d4edd',
  roof: '#241530',
  roofLine: '#4a2b5e',
  ground: '#1a0f26',
  kiteLine: '#fff3e0',
  string: '#f5f0e6',
  lightning: '#fff7ae',
  spark: '#ffd23f',
  panel: '#1d1030',
  panelEdge: '#ff7e3d',
  text: '#fff3e0',
  muted: '#c9a7d6',
  gold: '#ffd23f',
  red: '#ff3b30',
  green: '#4ade80',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'layangan-wars.best';
