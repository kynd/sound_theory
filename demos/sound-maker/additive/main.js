import { demo, FAINT, LINE, BLUE, blue, clamp } from '../lib/demo.js';

const N = 32, amps = Float32Array.from({ length: N }, (_, i) => [0.9, 0.5, 0.65, 0.2, 0.42, 0.1, 0.3, 0.06, 0.2, 0.25, 0.04, 0.12][i] ?? 0); let gs, os;
const PRE = { organ: [1, 0.8, 0.5, 0.6, 0, 0.35, 0, 0.45, 0, 0, 0, 0, 0, 0, 0, 0.25], hollow: Array.from({ length: N }, (_, i) => i % 2 ? 0 : 0.9 / (i + 1) ** 0.8), cluster: Array.from({ length: N }, (_, i) => i > 9 && i < 19 ? 0.4 : 0), glass: Array.from({ length: N }, (_, i) => [0, 3, 8, 15, 24].includes(i) ? 0.8 / (1 + i * 0.05) : 0) };
demo({
  controls: {
    f: { label: 'Fundamental', min: 30, max: 500, value: 98, log: true, unit: 'Hz' },
    drift: { label: 'Level drift', min: 0, max: 1, value: 0.35 },
    organ: { label: 'Organ', button: true, setting: true }, hollow: { label: 'Odd only', button: true, setting: true }, cluster: { label: 'High cluster', button: true, setting: true }, glass: { label: 'Squares', button: true, setting: true }, clear: { label: 'Clear', button: true, setting: true },
  },
  start(a, p) {
    const out = a.gain(0.16); gs = []; os = []; for (let i = 0; i < N; i++) { gs[i] = a.gain(0, out); os[i] = a.osc('sine', p.f * (i + 1), gs[i]); }
    a.clock((t) => { for (let i = 0; i < N; i++) gs[i].gain.setTargetAtTime(cur(i, t, p), t, 0.05); return 0.05; });
  },
  live(a, p) { os.forEach((o, i) => { a.set(o.frequency, p.f * (i + 1), 0.05); }); },
  press(k) { amps.fill(0); (PRE[k] ?? []).forEach((x, i) => { amps[i] = x; }); },
  pointer(t, x, y, a, v) { const i = Math.floor((x - 30) / (v.w - 60) * N); if (i >= 0 && i < N) amps[i] = clamp((v.h - 30 - y) / (v.h - 74)); },
  draw(v, p) {
    const L = 30, W = v.w - 60, bw = W / N, y0 = v.h - 30, H = v.h - 74;
    v.line([[L, y0], [L + W, y0]], { color: LINE });
    for (let i = 0; i < N; i++) { const h = amps[i] * H, c = cur(i, v.t, p) * H; v.rect(L + i * bw + 1, y0 - h, bw - 3, h, blue(0.16)); v.rect(L + i * bw + 1, y0 - c, bw - 3, Math.max(1, c), amps[i] ? BLUE : FAINT); if (i % (v.unit > 1.1 ? 8 : 4) === 0 || i === N - 1 && v.unit < 1.1) v.text(String(Math.round(p.f * (i + 1))), L + i * bw + bw / 2, y0 + 16, { align: 'center' }); }
  },
});
const cur = (i, t, p) => amps[i] * (1 - p.drift * (0.5 + 0.5 * Math.sin(t * (0.31 + (i * 0.618 % 1) * 0.7) + i * 2.4)));
