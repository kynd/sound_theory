import { demo, blue, rng } from '../lib/demo.js';

// One noise, left as it is or shaped by one of two envelopes. `every`: seconds between hits, `tau`: how slowly a hit dies away.
const BAR = 2, ATTACK = 0.001, CHOKE = 0.008;
const SHAPES = {
  none: null,
  short: { every: 0.25, tau: 0.022, gain: 1 },
  long: { every: 0.5, tau: 0.12, gain: 0.8 },
};
const STEADY = 0.3;   // the level without an envelope
const level = (s, t) => { if (!s) return STEADY; const u = t % s.every; return s.gain * (u < ATTACK ? u / ATTACK : Math.exp(-(u - ATTACK) / s.tau)); };

demo({
  height: 176, strip: false,
  controls: {
    env: { label: 'Envelope', choice: true, options: { none: 'None', short: 'Short', long: 'Long' }, value: 'none' },
  },
  restart: ['env'],
  start(a, p) {
    const s = SHAPES[p.env], f = a.filter('highpass', 6500, 0.7), white = a.noiseBuffer('white');
    if (!s) { a.play(white, { loop: true, dest: f, gain: STEADY }); a.mark(a.now); return; }
    a.clock((t, i) => {
      const g = a.gain(0, f);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(s.gain, t + ATTACK); g.gain.setTargetAtTime(0, t + ATTACK, s.tau);
      a.play(white, { t, dur: s.every, dest: g, attack: 0, release: CHOKE, offset: Math.random() * 1.9 });
      if (i === 0) a.mark(t);
      return s.every;
    });
  },
  draw(v, p) {
    const L = 30, W = v.w - 60, y = v.h / 2, H = v.h / 2 - 24, s = SHAPES[p.env], n = Math.floor(W), random = rng(5), top = [], wave = [];
    for (let i = 0; i <= n; i++) {
      // A hit begins between two pixels: take its highest level within this one.
      const t = i / n * BAR, u = s && t % s.every < BAR / n ? ATTACK : t, h = (i === n && s ? level(s, BAR - 1e-6) : level(s, u)) * H;
      top.push([L + i, h]); wave.push([L + i, y + h * (random() * 2 - 1)]);
    }
    v.line([...top.map(([x, h]) => [x, y - h]), ...top.map(([x, h]) => [x, y + h]).reverse()], { fill: blue(0.2), width: 0, close: true });
    v.line(wave, { width: 1 });
    const from = v.recent(1e9).at(-1);
    if (v.playing && from) { const x = L + from.age % BAR / BAR * W; v.line([[x, 8], [x, v.h - 8]], { width: 2 }); }
  },
});
