import { demo, WELL, BLUE, blue, mtof } from '../lib/demo.js';

// One note of twelve partials, the nth at n ** stretch times the fundamental. The pale columns
// mark the whole multiples, where the harmonics of an unstretched note stand.
const N = 12, TOP = 23, amp = (n) => 1 / n ** 0.7, NOTES = [45, 52, 57, 60, 64, 57, 67, 62];
const decay = (p, n) => p.dec / (1 + (n - 1) * 0.25); // the higher a partial, the sooner it fades
let os;
demo({
  strip: false, height: 240,
  controls: {
    mode: { label: 'Playing', options: { drone: 'Drone', notes: 'Notes' }, value: 'drone' },
    stretch: { label: 'Stretch', min: 0.8, max: 1.25, value: 1, step: 0.01 },
    f: { label: 'Fundamental', min: 55, max: 660, value: 165, log: true, unit: 'Hz' },
    dec: { label: 'Note decay', min: 0.2, max: 5, value: 2.5, log: true, unit: 's', when: (p) => p.mode === 'notes' },
  },
  restart: ['mode'],
  start(a, p) {
    const out = a.gain(0.13); os = null;
    if (p.mode === 'drone') { os = Array.from({ length: N }, (_, i) => a.osc('sine', at(p, i + 1), a.gain(amp(i + 1), out))); return; }
    a.clock((t, i) => {
      const k = mtof(NOTES[i % 8]) / mtof(57);
      for (let n = 1; n <= N; n++) { const g = a.gain(0, out), d = decay(p, n), o = a.osc('sine', at(p, n, k), g, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp(n) * 1.4, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, d / 4); o.stop(t + d * 1.6 + 0.1); }
      a.mark(t, { dec: p.dec }); return [0.4, 0.4, 0.2, 0.6][i % 4];
    });
  },
  live(a, p) { os?.forEach((o, i) => a.set(o.frequency, at(p, i + 1))); },
  draw(v, p) {
    const L = 20 * v.unit, u = (v.w - 2 * L) / TOP, y0 = v.h - 20 - 20 * v.unit, H = y0 - 32, X = (m) => L + (m - 0.5) * u, last = v.recent(8).at(-1), every = v.unit > 1.1 ? 2 : 1;
    for (let m = 1; m <= TOP; m++) { v.rect(X(m) - u * 0.32, 32, u * 0.64, H, WELL); if ((m - 1) % every === 0) v.text(String(m), X(m), y0 + 18 * v.unit, { align: 'center' }); }
    for (let n = 1; n <= N; n++) {
      const x = X(n ** p.stretch), h = amp(n) * H, now = p.mode === 'drone' || !v.playing ? 1 : last ? Math.exp(-last.age * 4 / decay(p, n)) : 0;
      v.rect(x - 3, y0 - h, 6, h, blue(0.25)); v.rect(x - 3, y0 - h * now, 6, h * now, BLUE);
    }
  },
});
function at(p, n, k = 1) { return Math.min(18000, p.f * k * n ** p.stretch); }
