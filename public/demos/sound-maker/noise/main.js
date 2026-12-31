import { demo, INK, LINE, BLUE, blue } from '../lib/demo.js';

let src, f, dust, g, dry, bus;
const DRY = { white: 0.18, pink: 0.27, brown: 0.3, dust: 0.25 };   // the level of each noise without the filter
const hist = [];
demo({
  controls: {
    color: { label: 'Source', options: { white: 'White', pink: 'Pink', brown: 'Brown', dust: 'Dust' }, value: 'pink' },
    filter: { label: 'Filter', toggle: true, first: true, value: false },
    density: { label: 'Dust density', min: 1, max: 3000, value: 40, log: true, unit: '/s', when: (p) => p.color === 'dust' },
    f: { label: 'Band center', min: 60, max: 9000, value: 900, log: true, unit: 'Hz', when: (p) => p.filter },
    q: { label: 'Band narrowness', min: 0.1, max: 60, value: 0.6, log: true, when: (p) => p.filter },
  },
  restart: ['color'],
  start(a, p) {
    g = a.gain(0); f = a.filter('bandpass', p.f, p.q, g); dry = a.gain(0); bus = a.gain(1, f); bus.connect(dry); hist.length = 0;
    if (p.color === 'dust') { const x = new Float32Array(32); x[0] = 1; const b = a.buffer(x); a.clock((t) => { a.play(b, { t, dest: bus, gain: 0.4 + Math.random() * 1.4, attack: 0 }); a.mark(t, { y: Math.random() }); return -Math.log(1 - Math.random()) / p.density; }); }
    else src = a.noise(p.color, bus);
  },
  live(a, p) { a.set(f.frequency, p.f); a.set(f.Q, p.q); a.set(dry.gain, p.filter ? 0 : DRY[p.color]); a.set(g.gain, !p.filter ? 0 : 0.5 * (1 + p.q) ** 0.42 * (p.color === 'dust' ? 2 : 1)); },
  draw(v, p, a) {
    const L = 30, W = v.w - 60, d = v.timeData();
    
    const h = v.h * 0.34, y0 = 40 + h / 2; v.line([[L, y0], [L + W, y0]], { color: LINE });
    const n = Math.min(400, W / 2 | 0); for (let i = 0; i < n; i++) { const y = v.playing && d ? d[i * 2] * 1.6 : Math.sin(i * 91.7) * Math.cos(i * 37.1) * 0.7; v.dot(L + i / n * W, y0 - Math.max(-1, Math.min(1, y)) * h / 2, 1.6, INK); }
    v.text('Average spectrum', L, y0 + h / 2 + 26);
    const y = y0 + h / 2 + 34; v.spectrum(L, y, W, v.h - y - 14, { color: BLUE, fill: blue(0.08) });
  },
});
