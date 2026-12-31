import { demo, LINE, blue, TAU, mtof, clamp, lerp } from '../lib/demo.js';
import { COLORS } from '../../../lib/demo/colors.js';

const STR = [40, 47, 52, 55, 59, 64], SLOWNESS = 100, HARM = Array.from({ length: 20 }, (_, i) => i + 1);
const BENDS = Array.from({ length: 101 }, (_, i) => HARM.map((n) => Math.sin(n * Math.PI * i / 100))); // the shape of each harmonic along the string
const PAT = [0, 3, 4, 2, 5, 3, 1, 4, 2, 0, 5, 4];
const hit = (a, p, s, t, pos, g = 0.5) => { const f = mtof(STR[s] + p.tune); a.play(a.tone('pluck', Math.round(f * 10) / 10, { damp: +p.damp.toFixed(2), pos: +pos.toFixed(2), bright: +p.bright.toFixed(2), dur: 4 }), { t, gain: g, pan: (s - 2.5) / 5 }); a.mark(t, { s, pos, g }); };
demo({
  controls: {
    tune: { label: 'Tuning', min: -12, max: 12, value: 0, step: 1, unit: 'semitones' }, damp: { label: 'Damping', min: 0.02, max: 0.98, value: 0.3 },
    pos: { label: 'Pluck position', min: 0.02, max: 0.5, value: 0.18 }, bright: { label: 'Pick hardness', min: 0.05, max: 1, value: 0.6 }, auto: { label: 'Play a pattern', toggle: true, value: true },
  },
  start(a, p) { a.clock((t, i) => { if (p.auto) hit(a, p, PAT[i % 12], t, clamp(p.pos + (Math.random() - 0.5) * 0.05, 0.02, 0.5), 0.36 + (i % 3 ? 0 : 0.14)); return 0.21; }); },
  pointer(t, x, y, a, v) { const s = Math.floor((y - 44) / ((v.h - 66) / 6)), pos = clamp((x - 40) / (v.w - 80), 0.02, 0.98); if (s < 0 || s > 5) return; if (t === 'down' || s !== v.ls) hit(a, v.p, s, a.now, pos > 0.5 ? 1 - pos : pos); v.ls = s; },
  // Each string moves SLOWNESS times slower than it sounds, over the arc it swings in, which narrows
  // as the note fades (as `StringView` in lib/demo draws one string).
  draw(v, p, a) {
    const L = 40, W = v.w - 80, gap = (v.h - 66) / 6, rec = v.playing ? v.recent(6) : [], sr = a?.sr ?? 48000;
    v.line([[L + p.pos * W, 40], [L + p.pos * W, v.h - 16]], { color: LINE, width: 1 });
    STR.forEach((m, s) => {
      const y = 44 + gap * (s + 0.5), h = rec.filter((q) => q.s === s).at(-1), width = 2.4 - s * 0.28;
      if (!h) v.line([[L, y], [L + W, y]], { width });
      else {
        // `size` is the height of the arc, the smallest one that holds a string pulled at `h.pos`.
        const f = mtof(m + p.tune), size = h.g / 0.5 * gap * 0.44, corner = Math.sin(Math.PI * h.pos);
        const fade = (n) => Math.exp(-n * (1 - p.bright) * 0.12 - h.age * loss(p.damp, f, n, sr));
        const now = HARM.map((n) => size * corner * 2 * Math.sin(n * Math.PI * h.pos) / (n * n * Math.PI ** 2 * h.pos * (1 - h.pos)) * fade(n) * Math.cos(TAU * n * f * h.age / SLOWNESS));
        const along = (height) => BENDS.map((bend, i) => [L + i / (BENDS.length - 1) * W, y - height(bend)]), arc = size * fade(1);
        v.line([...along((bend) => arc * bend[0]), ...along((bend) => -arc * bend[0]).reverse()], { width: 0, fill: COLORS.primary, close: true });
        v.line(along((bend) => bend.reduce((sum, b, n) => sum + b * now[n], 0)), { width });
        if (h.age < 0.4) v.ring(L + h.pos * W, y, 5 + h.age * 30, blue(1 - h.age * 2.5));
      }
      v.dot(L, y, 3); v.dot(L + W, y, 3);
    });
  },
});
// How fast harmonic n fades, per second, from the losses `pluck` puts in its loop.
function loss(damp, f, n, sr) { const s = damp * 0.5, w = TAU * f * n / sr; return 6.91 / lerp(9, 2.5, damp) - f * 0.5 * Math.log(1 - 2 * s * (1 - s) * (1 - Math.cos(w))); }
