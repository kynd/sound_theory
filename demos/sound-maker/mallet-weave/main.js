import { demo, INK, LINE, ink, mtof, TAU } from '../lib/demo.js';
import { COLORS } from '../../../lib/demo/colors.js';

// Up to four mallet patterns of different lengths over one pulse (a polymeter), each a ring
// of steps at the left and a line of notes at the right, 32 steps to a page.
const PL = [
  { name: 'Marimba', k: 'marimba', c: 'secondary', n: [45, 0, 52, 57, 0, 52, 59, 0], len: 8 }, { name: 'Vibes 1', k: 'vibraphone', c: 'primary', n: [69, 0, 71, 76, 0, 74, 0], len: 7 },
  { name: 'Vibes 2', k: 'vibraphone', c: 'third', n: [64, 67, 0, 71, 0], len: 5 }, { name: 'High', k: 'marimba', c: 'fourth', n: [76, 0, 0, 81, 79, 0, 0, 76, 0, 0, 74], len: 11 } ];
const PAGE = 32;
demo({
  strip: false,
  controls: { bpm: { label: 'Tempo', min: 50, max: 180, value: 112, step: 1, unit: 'bpm' }, players: { label: 'Players', min: 1, max: 4, value: 3, step: 1 }, shift: { label: 'Key', options: { 0: 'A minor', 1: 'D minor', 2: 'F minor' }, value: '0' }, trem: { label: 'Vibes motor', min: 0, max: 8, value: 4.6, unit: 'Hz' }, room: { label: 'Room', min: 0, max: 1, value: 0.35 }, drums: { label: 'Drums and bass', toggle: true, value: true } },
  start(a, p) {
    const bus = a.gain(0.7), rv = a.reverb(1.6, { wet: 1, bright: 0.45, dest: this.r = a.gain(p.room) }); bus.connect(rv); const vb = a.gain(0.8, bus); this.l = a.osc('sine', p.trem, a.gain(0.22, vb.gain));
    a.clock((t, i) => { const s = 15 / p.bpm, sh = [0, 5, -4][+p.shift]; a.mark(t, { i }); PL.forEach((q, k) => { if (k >= Math.round(p.players)) return; const n = q.n[i % q.len]; if (!n) return; const acc = i % q.len === 0 ? 1 : 0.68, tt = t + Math.random() * 0.007; let m = n + sh; if (sh === -4 && [59, 71].includes(n)) m += 1; a.play(a.tone('struck', q.k, +mtof(m).toFixed(1), { hard: q.k === 'marimba' ? 0.35 : 0.22, decay: q.k === 'marimba' ? 0.9 : 0.55 }), { t: tt, gain: 0.32 * acc, pan: [-0.5, 0.5, -0.15, 0.75][k], dest: q.k === 'marimba' ? bus : vb }); });
      if (p.drums) { const q = i % 16; if ([0, 6, 10].includes(q)) a.play(a.tone('kick', { f: 56, sweep: 90, decay: 0.16, click: 0.15 }), { t, gain: 0.5, dest: bus }); if (q === 4 || q === 12) a.play(a.tone('noiseHit', { f: 1900, q: 0.6, decay: 0.11, mode: 'band' }), { t, gain: 0.24, dest: bus }); a.play(a.tone('noiseHit', { f: 7600, decay: q % 4 === 2 ? 0.09 : 0.03, seed: q }), { t, gain: q % 4 ? 0.05 : 0.09, dest: bus }); if ([0, 3, 6, 10, 13].includes(q)) a.play(a.tone('pluck', +mtof([33, 33, 40, 33, 43][[0, 3, 6, 10, 13].indexOf(q)] + sh).toFixed(1), { damp: 0.75, bright: 0.12, pos: 0.3, dur: 1.4 }), { t, gain: 0.62, dur: s * 2.6, release: 0.05 }); } return s; });
  },
  live(a, p) { a.set(this.r.gain, p.room * 0.5); a.set(this.l.frequency, p.trem); },
  draw(v, p) {
    const u = v.unit, L = 20 * u, right = v.w - 20 * u, top = 32 + 32 * u, bottom = v.h - 20, players = PL.slice(0, Math.round(p.players));
    const now = v.playing ? v.recent(1).at(-1)?.i ?? -1 : -1, step = Math.max(0, now), color = (q, on) => COLORS[on ? q.c + 'Lit' : q.c];
    // The players' names, each after a dot in its color
    PL.reduce((x, q, k) => { if (k >= players.length) return x; v.dot(x + 6 * u, 32 + 8 * u, 6 * u, color(q)); v.text(q.name, x + 18 * u, 32 + 12.5 * u); return x + (18 + q.name.length * 8 + 20) * u; }, L);
    // Each pattern as a ring of steps, a dot for a note, with a hand on the step that sounds
    const R = Math.min((bottom - top) / 2 - 8, v.w * 0.22), cx = L + R + 8, cy = (top + bottom) / 2;
    players.forEach((q, k) => {
      const r = R * (1 - k * 0.21), at = (j) => j / q.len * TAU - TAU / 4, an = at(step % q.len); v.ring(cx, cy, r, LINE, 4);
      v.line([[cx + Math.cos(an) * (r - 14), cy + Math.sin(an) * (r - 14)], [cx + Math.cos(an) * (r + 14), cy + Math.sin(an) * (r + 14)]], { width: 2 });
      q.n.forEach((n, j) => { const on = now >= 0 && now % q.len === j; v.dot(cx + Math.cos(at(j)) * r, cy + Math.sin(at(j)) * r, n ? (on ? 11 : 8) : 2, n ? color(q, on) : ink(0.3)); });
    });
    // The same notes in time, a page at a time; the first note of each round is taller
    const x = cx + R + 40, w = (right - x) / PAGE, from = Math.floor(step / PAGE) * PAGE, h = bottom - top;
    for (let i = from; i < from + PAGE; i++) for (const q of players) { const n = q.n[i % q.len]; if (!n) continue; const tall = i % q.len ? 8 : 16; v.g.fillStyle = color(q, i === now); v.g.beginPath(); v.g.roundRect(x + (i - from) * w, bottom - 8 - (n - 45) / 36 * (h - 16) - tall / 2, w - 2, tall, 2); v.g.fill(); }
    if (now >= 0) v.line([[x + (now - from) * w, top], [x + (now - from) * w, bottom]], { color: INK, width: 1.5 });
  },
});
