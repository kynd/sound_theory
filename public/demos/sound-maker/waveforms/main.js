import { demo, LINE, WELL, BLUE, blue, TAU } from '../lib/demo.js';

// The classic waveforms, built from their harmonics. With ?exact, the finished shapes instead:
// straight lines and jumps, over a fixed stretch of time, so a higher pitch shows more cycles.
const exact = new URLSearchParams(location.search).has('exact');
const DUTY = 1 / 8; // of a cycle that the pulse stays high
const amp = { // strength of harmonic n (the minus makes the sawtooth rise)
  sine: (n) => (n === 1 ? 1 : 0), sawtooth: (n) => -1 / n, square: (n) => (n % 2 ? 1 / n : 0),
  triangle: (n) => (n % 2 ? ((n - 1) / 2 % 2 ? -1 : 1) / n ** 2 : 0), pulse: (n) => Math.sin(n * Math.PI * DUTY) / n,
};
const phase = (shape, n) => (shape === 'pulse' ? TAU / 4 - n * Math.PI * DUTY : 0); // every other shape is all sines
const SHAPES = { // one cycle as corners, [place in the cycle, height]
  sine: Array.from({ length: 65 }, (_, i) => [i / 64, Math.sin(i / 64 * TAU)]), triangle: [[0, 0], [0.25, 1], [0.75, -1], [1, 0]],
  square: [[0, 1], [0.5, 1], [0.5, -1], [1, -1]], sawtooth: [[0, -1], [1, 1]], pulse: [[0, 1], [DUTY, 1], [DUTY, -1], [1, -1]],
};
const SPAN = 3 / 110; // seconds across the exact picture
const ALL = 1024;     // harmonics of an exact wave; the browser leaves out those too high to play
let osc, g;
demo({
  ...(exact ? { strip: false, height: 224 } : {}),
  controls: {
    shape: { label: 'Waveform', options: exact ? ['sine', 'triangle', 'square', 'sawtooth', 'pulse'] : ['sawtooth', 'square', 'triangle', 'pulse'], value: 'sawtooth' },
    ...(exact ? {} : { n: { label: 'Harmonics', min: 1, max: 60, step: 1, value: 8, log: true } }),
    f: { label: 'Frequency', min: exact ? 55 : 30, max: exact ? 880 : 1200, value: 110, log: true, unit: 'Hz' },
  },
  start(a, p) { g = a.gain(0.22); osc = a.osc('sine', p.f, g); },
  live(a, p, k) {
    if (k !== 'f') {
      const n = exact ? ALL : Math.round(p.n), re = new Float32Array(n + 1), im = new Float32Array(n + 1);
      for (let i = 1; i <= n; i++) { re[i] = amp[p.shape](i) * Math.sin(phase(p.shape, i)); im[i] = amp[p.shape](i) * Math.cos(phase(p.shape, i)); }
      osc.setPeriodicWave(a.ctx.createPeriodicWave(re, im, { disableNormalization: true }));
    }
    a.set(osc.frequency, p.f);
  },
  draw(v, p) {
    if (exact) {
      const L = 20 * v.unit, W = v.w - 2 * L, mid = v.h / 2 + 6, H = v.h / 2 - 34, cycles = SPAN * p.f, pts = [];
      for (let c = 0; c < cycles; c++) for (const [u, y] of SHAPES[p.shape]) pts.push([L + (c + u) / cycles * W, mid - y * H]);
      v.line([[L, mid], [L + W, mid]], { color: LINE });
      v.g.beginPath(); v.g.rect(L, 0, W, v.h); v.g.clip(); v.line(pts, { width: 2.2 }); return;
    }
    const n = Math.round(p.n), L = 40, W = v.w - 80, mid = v.h * 0.36, H = v.h * 0.27, sum = [], part = (k, x) => amp[p.shape](k) * Math.sin(k * x / W * TAU * 2 + phase(p.shape, k));
    for (let k = 1; k <= Math.min(n, 12); k++) { const pts = []; for (let x = 0; x <= W; x += 2) pts.push([L + x, mid + 14 - part(k, x) * 0.6 * H]); v.line(pts, { color: blue(0.55 / k ** 0.4), width: 1 }); }
    for (let x = 0; x <= W; x++) { let y = 0; for (let k = 1; k <= n; k++) y += part(k, x); sum.push([L + x, mid + 14 - y * H * 0.52]); }
    v.line([[L, mid + 14], [L + W, mid + 14]], { color: LINE }); v.line(sum, { width: 2.2 });
    const by = v.h - 26, bw = W / 60; v.line([[L, by], [L + W, by]], { color: LINE });
    for (let k = 1; k <= 60; k++) { const h = Math.abs(amp[p.shape](k)) * v.h * 0.24; v.rect(L + (k - 1) * bw + 1, by - Math.max(h, 1), Math.max(2, bw - 3), Math.max(h, 1), k <= n ? BLUE : WELL); }
    v.text('Harmonic 1', L, by + 16); v.text('60', L + W, by + 16, { align: 'right' });
  },
});
