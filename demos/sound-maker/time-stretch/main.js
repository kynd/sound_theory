import { demo, LINE, BLUE, blue, ink } from '../lib/demo.js';

let n; const SZ = { 2048: '46 ms', 8192: '186 ms', 32768: '743 ms' };
demo({
  sample: 'guitar',
  controls: { factor: { label: 'Stretch', min: 1, max: 400, value: 16, log: true, unit: '×' }, size: { label: 'Window', options: SZ, value: '8192' }, air: { label: 'High cut', min: 300, max: 14000, value: 9000, log: true, unit: 'Hz' } },
  start(a, p) { const f = this.cut = a.filter('lowpass', p.air, 0.5), b = a.sample.getChannelData(0); for (const s of [-0.7, 0.7]) n = a.node('stretch', { data: b.slice(), size: [+p.size], factor: p.factor }, a.pan(s, f), 0), (this.all ??= []).push(n); const all = this.all; return () => { all.length = 0; }; },
  live(a, p, k) { this.all.forEach((x) => x.p(k === 'size' ? { size: [+p.size] } : { factor: p.factor })); a.set(this.cut.frequency, p.air); },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, S = a?.sample, at = v.playing ? n?.view.at ?? 0 : 0.2, win = v.playing ? n?.view.win ?? 0.03 : 0.03, h = v.h * 0.3;
    v.wave(S, L, 38, W, h, ink(0.5)); v.rect(L + at * W, 38, Math.max(2, win * W), h, blue(0.2)); v.line([[L + at * W, 38], [L + at * W, 38 + h]], { color: BLUE });
    const y = 38 + h + 34; v.line([[L + at * W, 38 + h], [L, y]], { color: LINE }); v.line([[L + Math.min(1, at + win) * W, 38 + h], [L + W, y]], { color: LINE }); v.spectrum(L, y, W, v.h - y - 12, { color: BLUE, fill: blue(0.08) });
    const len = (S?.duration ?? 7) * p.factor; 
  },
});
