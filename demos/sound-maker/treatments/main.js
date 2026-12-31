import { demo, BLUE, RED, blue, ink, red, clamp, mtof } from '../lib/demo.js';

// One recording, treated in the ways the section Transforming Sound looks at one by one.
// Each treatment is at one fixed setting; the pages of the section have the controls.
const OPTIONS = {
  none: 'Original', slow: 'Half speed', back: 'Reversed', chop: 'Chopped', grains: 'Grains', echo: 'Echoes',
  hall: 'Large hall', dist: 'Distorted', ring: 'Ring modulated', tuned: 'Resonators',
};
const LEVEL = { none: 0.75, slow: 0.8, back: 0.8, chop: 0.7, grains: 1.2, echo: 0.9, hall: 0.65, dist: 0.16, ring: 1, tuned: 1 }; // about equally loud
const NOTES = [36, 43, 50, 57, 64, 71]; // of the resonators, a stack of fifths
const S = (x) => (Math.random() * 2 - 1) * x;

// The recording from start to end, again and again.
function through(a, dest, { rate = 1, reverse = false } = {}) {
  a.clock((t) => { const L = a.sample.duration, d = L / rate; a.play(a.sample, { t, rate, reverse, dest }); a.mark(t, { at: 0, L, d, rev: reverse }); return d + 0.2; });
}
function piece(a, dest, t, at, L, options = {}) {
  a.play(a.sample, { t, offset: at, dur: L, dest, attack: 0.002, release: 0.02, ...options }); a.mark(t, { at, L, d: L, rev: false });
}
const TREAT = {
  none: through,
  slow: (a, out) => through(a, out, { rate: 0.5 }),
  back: (a, out) => through(a, out, { reverse: true }),
  chop(a, out) { // sixteen slices in a random order, some of them repeated
    let i = 0, again = 0;
    a.clock((t) => { if (again > 0) again--; else { i = Math.floor(Math.random() * 16); if (Math.random() < 0.2) again = 1 + Math.floor(Math.random() * 3); } const L = a.sample.duration / 16; piece(a, out, t, i * L, Math.min(L, 0.2)); return 0.2; });
  },
  grains(a, out) { // a cloud that crosses the recording at a tenth of its speed
    const g = a.gain(1, a.reverb(1.8, { wet: 0.25, dest: out })); g.connect(out); let pos = 0.05, last = a.now;
    a.clock((t) => {
      const D = a.sample.duration, d = 0.09 + Math.random() * 0.06; pos = (pos + (t - last) * 0.1 / D) % 1; last = t;
      piece(a, g, t, clamp(pos + S(0.02)) * (D - d), d, { attack: d * 0.45, release: d * 0.45, gain: 0.5, pan: S(0.8) }); return -Math.log(1 - Math.random() * 0.98) / 45;
    });
  },
  echo(a, out) { // short pieces into a loop that darkens them
    const d = a.delay(0.36, out), f = a.filter('lowpass', 2600, 0.3, null), inp = a.gain(1, out); inp.connect(d); d.connect(f); f.connect(a.gain(0.7, d));
    a.clock((t) => { const L = 0.2 + Math.random() * 0.3; piece(a, inp, t, Math.random() * Math.max(0, a.sample.duration - L - 0.6), L, { release: 0.04 }); return 2 + Math.random() * 1.6; });
  },
  hall(a, out) { const g = a.gain(1, a.reverb(4, { wet: 0.8, dest: out })); g.connect(a.gain(0.3, out)); through(a, g); },
  dist(a, out) { through(a, a.gain(4, a.shaper((x) => Math.tanh(x * 3), a.filter('lowpass', 5000, 0.5, out)))); },
  ring(a, out) { const m = a.gain(0, out); a.osc('sine', 310, m.gain); through(a, m); },
  tuned(a, out) { // how much a recording rings differs widely, so a limiter evens it out
    const sum = a.gain(3, a.limit(-36, out)), inp = a.gain(1, a.gain(0.05, sum));
    NOTES.forEach((note, n) => { const pan = a.pan((n - 2.5) / 4, sum); for (let h = 1; h <= 5; h++) { const F = mtof(note) * h, Q = Math.PI * F * 1.6 / h ** 0.6 / 6.9; inp.connect(a.filter('bandpass', F, Q, a.gain(0.12 * 0.5 ** (h - 1) * (1 + Q) ** 0.42, pan))); } });
    through(a, inp);
  },
};

demo({
  sample: 'guitar', height: 320,
  controls: { treat: { label: 'Treatment', options: OPTIONS, value: 'none' } },
  restart: ['treat'],
  start(a, p) { TREAT[p.treat](a, a.gain(LEVEL[p.treat])); },
  // The recording, and the places in it that are being read
  draw(v, p, a) {
    const L = 0, W = v.w, y = 32, h = v.h - 48, D = a?.sample?.duration ?? 1;
    v.wave(a?.sample, L, y, W, h, ink(0.7));
    if (!v.playing) return;
    for (const m of v.recent(60)) {
      if (m.age > m.d) continue;
      const x = L + m.at / D * W, w = m.L / D * W, u = m.age / m.d, head = x + (m.rev ? 1 - u : u) * w;
      if (m.L < D) v.rect(x, y, w, h, blue(p.treat === 'grains' ? 0.08 : 0.2)); if (p.treat !== 'grains') v.line([[head, y], [head, y + h]], { color: m.rev ? RED : BLUE, width: 2 });
    }
  },
});
