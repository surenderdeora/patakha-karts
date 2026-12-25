// config.js: Shared helpers, the SET settings object, the settings SCHEMA, and loading saved settings from localStorage.
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const $ = (i) => document.getElementById(i),
  W = $('g'),
  D = Math.PI / 180,
  rn = (s) => (Math.random() - 0.5) * s,
  cl = (v, a, b) => Math.max(a, Math.min(b, v)),
  mob = matchMedia('(pointer: coarse)').matches;
const SET = {
  music: 0.45,
  sfx: 0.8,
  engine: 0.4,
  mute: 0,
  gfx: mob ? 1 : 2,
  pop: 0.7,
  shake: 1,
  fps: 0,
  cam: 1,
  ctrl: 'auto',
  sens: 1,
  lefty: 0,
  speed: 1,
  bots: 4,
  diff: 1,
  time: 120,
  hp: 1,
};
const SCHEMA = {
  Sound: [
    ['music', 'Music vibes', 'r', 0, 1, 0.05],
    ['sfx', 'SFX boom', 'r', 0, 1, 0.05],
    ['engine', 'Engine roar', 'r', 0, 1, 0.05],
    ['mute', 'Mute all', 't'],
  ],
  Graphics: [
    ['gfx', 'Graphics juice', 's', ['Potato', 'Smooth', 'Ultra'], [0, 1, 2]],
    ['pop', 'Color pop', 'r', 0, 1, 0.05],
    ['shake', 'Screen shake', 't'],
    ['cam', 'Camera distance', 'r', 0.8, 1.4, 0.05],
    ['fps', 'Show FPS', 't'],
  ],
  Controls: [
    ['ctrl', 'Control style', 's', ['Auto drive', 'Buttons', 'Joystick'], ['auto', 'btn', 'joy']],
    ['sens', 'Steering feel', 'r', 0.5, 1.5, 0.05],
    ['lefty', 'Lefty mode', 't'],
  ],
  Game: [
    ['speed', 'Kart speed', 's', ['Chill', 'Normal', 'Fast'], [0.8, 1, 1.2]],
    ['bots', 'Bot squad', 'r', 1, 7, 1],
    ['diff', 'Bot brains', 's', ['Chill', 'Normal', 'Savage'], [0, 1, 2]],
    ['time', 'Match length', 's', ['1 min', '2 min', '3 min'], [60, 120, 180]],
    ['hp', 'Health bars', 't'],
  ],
};
const SK = 'patakha-karts-v1';
let BOOT = 0,
  PRW = 1;
const SAV = (() => {
  try {
    const o = JSON.parse(localStorage.getItem(SK) || '{}');
    return o && typeof o === 'object' ? o : {};
  } catch (e) {
    return {};
  }
})();
function setFrom(o) {
  if (!o || typeof o !== 'object') return;
  for (const t in SCHEMA)
    for (const [k, , ty, a, b, s] of SCHEMA[t]) {
      if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
      const v = o[k];
      if (ty === 'r') {
        if (typeof v === 'number' && isFinite(v)) SET[k] = cl(s >= 1 ? Math.round(v) : v, a, b);
      } else if (ty === 't') {
        if (v === 0 || v === 1) SET[k] = v;
      } else if (b.includes(v)) SET[k] = v;
    }
}
setFrom(SAV.set);
