import { demo, syllable, FFT, RED, INK, clamp, TAU } from '../lib/demo.js';

// A syllable over and over, and its spectrum through time: noise as clouds, silence as a gap,
// and the resonances as bands that glide into the vowel.
const SR = 32000, SIZE = 1024, WINDOW = 224, TOP = 8000, SPAN = 0.72, LEVEL = 0.32, pictures = new Map();
const picture = (c, v) => {
  const key = c + v; if (pictures.has(key)) return pictures.get(key);
  const x = syllable(SR, c, v), fft = new FFT(SIZE), cols = Math.round(SPAN * 400), rows = Math.floor(TOP / SR * SIZE), g = new OffscreenCanvas(cols, rows), ctx = g.getContext('2d');
  ctx.fillStyle = RED;
  for (let i = 0; i < cols; i++) {
    const re = new Float32Array(SIZE), im = new Float32Array(SIZE), at = Math.round(i / 400 * SR) - WINDOW / 2;
    for (let j = 0; j < WINDOW; j++) re[j] = ((x[at + j] ?? 0) - 0.9 * (x[at + j - 1] ?? 0)) * (0.5 - 0.5 * Math.cos(TAU * j / WINDOW));
    fft.run(re, im);
    for (let k = 0; k < rows; k++) { ctx.globalAlpha = clamp((20 * Math.log10(Math.hypot(re[k], im[k]) + 1e-6) + 24) / 44); ctx.fillRect(i, rows - 1 - k, 1, 1); }
  }
  pictures.set(key, g); return g;
};
demo({
  strip: false, height: 288,
  controls: {
    c: { label: 'Consonant', choice: true, options: { sh: 'Sh', s: 'S', p: 'P', b: 'B', d: 'D', g: 'G', m: 'M' }, value: 'sh' },
    v: { label: 'Vowel', choice: true, options: { none: 'Alone', a: 'A', i: 'I', u: 'U', e: 'E', o: 'O' }, value: 'a' },
  },
  restart: ['c', 'v'],
  start(a, p) { a.clock((t) => { a.play(a.tone('syllable', p.c, p.v), { t, gain: LEVEL, attack: 0 }); a.mark(t); return 1.1; }); },
  draw(v, p) {
    const L = 76 * v.unit, W = v.w - L - 20 * v.unit, H = v.h - 40, g = v.g, m = v.playing ? v.recent(SPAN).at(-1) : null;
    g.imageSmoothingEnabled = true; g.drawImage(picture(p.c, p.v), L, 32, W, H);
    for (const f of [2000, 4000, 6000]) v.text(f / 1000 + ' kHz', 20 * v.unit, 32 + H * (1 - f / TOP) + 4 * v.unit);
    if (m) v.line([[L + m.age / SPAN * W, 32], [L + m.age / SPAN * W, 32 + H]], { color: INK });
  },
});
