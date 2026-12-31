// Sound models from kynd/sound_maker, as pure DSP: no Web Audio, no DOM. The demos of
// Synthesizers and Instruments and of Transforming Sound and their AudioWorklets use them, and
// instruments.js renders some of them note by note (MODELED_INSTRUMENTS).

export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalize(x, peak = 0.9) {
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= peak / m;
  return x;
}

export function fadeEdges(x, sr, a = 0.002, r = 0.02) {
  const n = x.length, na = a * sr, nr = r * sr;
  for (let i = 0; i < na && i < n; i++) x[i] *= i / na;
  for (let i = 0; i < nr && i < n; i++) x[n - 1 - i] *= i / nr;
  return x;
}

// Two-pole resonator / state variable filter
export class SVF {
  constructor(sr, f = 1000, q = 1) { this.sr = sr; this.a = 0; this.b = 0; this.set(f, q); }
  set(f, q) {
    this.g = Math.tan(Math.PI * clamp(f, 5, this.sr * 0.47) / this.sr);
    this.k = 1 / Math.max(0.05, q);
    this.a1 = 1 / (1 + this.g * (this.g + this.k));
  }
  run(x) {
    const v3 = x - this.b;
    const v1 = this.a1 * (this.a + this.g * v3);
    const v2 = this.b + this.g * v1;
    this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b;
    this.low = v2; this.band = v1 * this.k; this.high = x - this.k * v1 - v2;
    return v2;
  }
}

// In-place radix-2 FFT
export class FFT {
  constructor(n) {
    this.n = n; this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos(TAU * i / n); this.sin[i] = Math.sin(TAU * i / n); }
    this.rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); this.rev[i] = r; }
  }
  run(re, im, inverse = false) {
    const { n, rev, cos, sin } = this;
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= n; size *= 2) {
      const h = size / 2, step = n / size;
      for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < h; j++, k += step) {
        const c = cos[k], s = inverse ? sin[k] : -sin[k];
        const p = i + j, q = p + h;
        const tr = re[q] * c - im[q] * s, ti = re[q] * s + im[q] * c;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
      }
    }
    if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
}

// Resonant body made of independent modes, rubbed by a bow.
// Friction sticks at low sliding speed and lets go at high sliding speed.
export class Friction {
  constructor(sr, modes) { this.sr = sr; this.force = 0; this.speed = 0.2; this.rough = 0; this.setModes(modes); }
  setModes(modes) { // [{f, d (seconds to -60 dB), a}]
    this.m = modes.filter((m) => m.f < this.sr * 0.45).map((m) => {
      const w = TAU * m.f / this.sr, r = Math.exp(-6.91 / (m.d * this.sr));
      return { c: r * Math.cos(w), s: r * Math.sin(w), x: 0, v: 0, a: m.a ?? 1 };
    });
    this.vel = 0;
  }
  run() {
    const n = this.rough ? (Math.random() * 2 - 1) * this.rough : 0;
    const dv = this.speed * (1 + n) - this.vel; // sliding speed
    const k = 40;
    const phi = Math.sqrt(2 * k) * dv * Math.exp(-k * dv * dv + 0.5);
    const F = this.force * phi;
    this.slip = dv; this.f = F;
    let vel = 0, out = 0;
    for (const m of this.m) {
      const v = m.v * m.c - m.x * m.s + F * m.a, x = m.v * m.s + m.x * m.c;
      m.v = v; m.x = x; vel += v * m.a; out += x;
    }
    this.vel = vel;
    return out;
  }
}

/* ── Instruments: each returns a Float32Array ─────────────────────────── */

export function pluck(sr, f, { dur = 3, damp = 0.4, pos = 0.18, bright = 0.6, seed = 1 } = {}) {
  const r = rng(seed + Math.round(f * 7)), n = Math.floor(dur * sr), out = new Float32Array(n);
  const s = clamp(damp, 0.02, 0.98) * 0.5, period = sr / f - s;
  const L = Math.max(2, Math.floor(period - 0.2)), frac = period - L, ap = (1 - frac) / (1 + frac);
  const line = new Float32Array(L);
  let lp = 0;
  for (let i = 0; i < L; i++) { lp += (r() * 2 - 1 - lp) * clamp(bright, 0.03, 1); line[i] = lp; }
  const raw = line.slice(), cut = Math.max(1, Math.floor(L * pos));
  for (let i = 0; i < L; i++) line[i] = raw[i] - raw[(i - cut + L) % L];
  let mean = 0; for (const v of line) mean += v / L; for (let i = 0; i < L; i++) line[i] -= mean;
  const g = Math.exp(-6.91 / (f * lerp(9, 2.5, damp)));
  let p = 0, prev = 0, ax = 0, ay = 0;
  for (let i = 0; i < n; i++) {
    const x = line[p]; out[i] = x;
    const y = g * ((1 - s) * x + s * prev); prev = x;
    ay = ap * y + ax - ap * ay; ax = y;
    line[p] = ay; p = (p + 1) % L;
  }
  return fadeEdges(normalize(out), sr, 0.0005, 0.05);
}

// Sum of decaying sines. modes: [{f, a, d}]
export function modal(sr, modes, { dur = 3, attack = 0.0008, noise = 0, seed = 3 } = {}) {
  const n = Math.floor(dur * sr), out = new Float32Array(n), r = rng(seed);
  for (const { f, a, d } of modes) {
    if (f > sr * 0.45 || f < 10) continue;
    const w = TAU * f / sr, c = 2 * Math.cos(w), g = Math.exp(-6.91 / (d * sr));
    let y1 = Math.sin(-w + r() * 0.4), y2 = Math.sin(-2 * w), e = a;
    for (let i = 0; i < n; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; out[i] += y * e; e *= g; if (e < 1e-6) break; }
  }
  if (noise) { let e = noise; const g = Math.exp(-6.91 / (0.03 * sr)); for (let i = 0; i < n && e > 1e-5; i++) { out[i] += (r() * 2 - 1) * e; e *= g; } }
  return fadeEdges(normalize(out), sr, attack, 0.05);
}

export const RATIOS = {
  bar: [1, 2.756, 5.404, 8.933, 13.34, 18.64],
  marimba: [1, 3.98, 9.4, 15.8],
  vibraphone: [1, 4, 10.1, 17.4],
  membrane: [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.5, 3.6, 4.06],
  bell: [0.5, 1, 1.2, 1.5, 2, 2.51, 2.66, 3.01, 4.1, 5.43, 6.8],
  glass: [1, 2.32, 4.25, 6.63, 9.38, 12.2],
};

export function struck(sr, kind, f, { decay = 1, hard = 0.5, dur, damp = 0 } = {}) {
  const base = { bar: 3, marimba: 0.9, vibraphone: 5, membrane: 0.7, bell: 8, glass: 1.6 }[kind] * decay;
  const modes = RATIOS[kind].map((r, i) => ({
    f: f * r, a: Math.exp(-i * lerp(1.7, 0.18, hard)), d: Math.max(0.03, base / (1 + i * (0.7 + damp * 4))),
  }));
  return modal(sr, modes, { dur: dur ?? Math.min(6, base * 1.1 + 0.2), noise: hard * 0.12 });
}

// A dense, irregular plate: tam-tam, sheet metal
export function plateModes(f = 60, n = 60, seed = 5, decay = 6) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const fr = f * (1 + i * 0.83 + r() * 1.3); out.push({ f: fr, a: 0.3 + r() * 0.7, d: decay / (1 + fr / 1400) }); }
  return out;
}

export function piano(sr, f, { dur = 5, vel = 0.6, muted = 0 } = {}) {
  const B = 0.00025 * (f / 220) ** 1.2, modes = [], T = clamp(9 * (220 / f) ** 0.6, 0.8, 14) * (1 - muted * 0.93);
  for (let n = 1; n < 34; n++) {
    const fr = n * f * Math.sqrt(1 + B * n * n);
    if (fr > 12000) break;
    const a = Math.abs(Math.sin(n * Math.PI / 7.6)) / n ** lerp(1.7, 0.85, vel);
    for (const [c, k] of [[-0.35, 0.5], [0.3, 0.35], [0, 0.15]]) modes.push({ f: fr * 2 ** (c / 1200), a: a * k, d: T / (1 + 0.22 * n) * (k < 0.2 ? 2.2 : 1) });
  }
  return modal(sr, modes, { dur, attack: 0.0015, noise: 0.05 * vel, seed: Math.round(f) });
}

export function epiano(sr, f, { dur = 2.5, bright = 0.5 } = {}) {
  const n = Math.floor(dur * sr), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr, e = Math.exp(-t * 1.7), b = Math.exp(-t * 6);
    out[i] = e * Math.sin(TAU * f * t + bright * 1.6 * b * Math.sin(TAU * f * t)) + 0.13 * bright * Math.exp(-t * 14) * Math.sin(TAU * f * 13.98 * t);
  }
  return fadeEdges(normalize(out), sr, 0.002, 0.08);
}

export const VOWELS = {
  a: [[800, 1], [1150, 0.5], [2900, 0.12], [3900, 0.06]],
  e: [[400, 1], [2000, 0.3], [2800, 0.16], [3600, 0.06]],
  i: [[290, 1], [2300, 0.24], [3100, 0.2], [3800, 0.06]],
  o: [[450, 1], [800, 0.42], [2830, 0.05], [3800, 0.03]],
  u: [[325, 1], [700, 0.22], [2700, 0.03], [3800, 0.02]],
};

// path: [{t, f, v, amp, breath}] with linear interpolation between points
// `vibrato` is its depth (a share of the pitch); 0 leaves the pitch level, for a caller that bends it.
export function voice(sr, path, { seed = 9, vibrato = 0.012 } = {}) {
  const dur = path[path.length - 1].t, n = Math.floor(dur * sr), out = new Float32Array(n), r = rng(seed);
  const fl = [0, 1, 2, 3].map(() => new SVF(sr, 500, 8));
  let ph = 0, k = 0, prev = 0, drift = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    while (k < path.length - 2 && t > path[k + 1].t) k++;
    const A = path[k], B = path[k + 1], u = clamp((t - A.t) / (B.t - A.t));
    if (i % 32 === 0) {
      drift += (r() - 0.5) * 0.004 - drift * 0.01;
      const va = VOWELS[A.v], vb = VOWELS[B.v];
      fl.forEach((s, j) => { const f = lerp(va[j][0], vb[j][0], u); s.set(f, f / (60 + j * 35)); s.amp = lerp(va[j][1], vb[j][1], u); });
    }
    const f = lerp(A.f, B.f, u) * (1 + vibrato * Math.sin(TAU * 5.3 * t) + drift);
    ph += f / sr; if (ph >= 1) ph -= 1;
    const g = ph < 0.6 ? 0.5 - 0.5 * Math.cos(Math.PI * ph / 0.4 * (ph < 0.4 ? 1 : 1)) : 0; // glottal opening
    const src = (g - prev) * 9 + (r() * 2 - 1) * lerp(A.breath ?? 0.02, B.breath ?? 0.02, u); prev = g;
    let y = 0; for (const s of fl) { s.run(src); y += s.band * s.amp; }
    out[i] = y * lerp(A.amp ?? 1, B.amp ?? 1, u);
  }
  return fadeEdges(normalize(out), sr, 0.01, 0.03);
}

// Consonants, each made in one narrow place in the mouth. `locus`: where the second and third
// resonances start before they glide to the vowel's, over `glide` seconds. `hiss`: a steady noise
// [low Hz, high Hz, seconds, level]. `burst`: a puff [center Hz, Q, seconds, level]. `hum`: seconds
// of voice behind closed lips or tongue. `air`: seconds of breath before the voice begins.
export const CONSONANTS = {
  sh: { locus: [1900, 2600], glide: 0.06, hiss: [2300, 6500, 0.17, 0.5] },
  s: { locus: [1700, 2600], glide: 0.05, hiss: [4600, 11000, 0.17, 0.42] },
  p: { locus: [750, 2200], glide: 0.045, burst: [800, 1, 0.01, 1.2], air: 0.06 },
  b: { locus: [750, 2200], glide: 0.045, burst: [600, 1.2, 0.007, 0.7], hum: 0.08 },
  d: { locus: [1800, 2800], glide: 0.055, burst: [4200, 1, 0.012, 0.9], hum: 0.08 },
  g: { locus: [2200, 2400], glide: 0.07, burst: [1900, 2.5, 0.025, 1.3], hum: 0.08 },
  m: { locus: [750, 2200], glide: 0.045, hum: 0.12, nose: true },
};

// One syllable: a consonant and a vowel, or the consonant by itself when `v` is not a vowel.
export function syllable(sr, c, v, { f = 125, seed = 4 } = {}) {
  const C = CONSONANTS[c], vowel = VOWELS[v], r = rng(seed), lead = 0.03;
  const open = lead + (C.hiss?.[2] ?? 0) + (C.hum ?? 0), voiced = open + (C.air ?? 0), end = vowel ? voiced + 0.36 : open + 0.1; // the mouth opens, the voice starts, all is over
  const n = Math.floor((end + 0.05) * sr), out = new Float32Array(n), spoken = new Float32Array(n), to = vowel ?? VOWELS.a;
  const from = [220, ...C.locus.map((x, i) => lerp(x, to[i + 1][0], 0.35)), to[3][0]];
  const mouth = to.map(() => new SVF(sr, 500, 8)), nose = [[270, 1], [1000, 0.12], [2200, 0.07]].map(([x, amp]) => Object.assign(new SVF(sr, x, 4), { amp }));
  const wall = new SVF(sr, 200, 0.8), puff = new SVF(sr, C.burst?.[0] ?? 1000, C.burst?.[1] ?? 1);
  const cut = C.hiss ? [0, 1].map(() => new SVF(sr, C.hiss[0], 0.8)) : [], top = C.hiss ? new SVF(sr, C.hiss[1], 0.7) : null;
  const near = (t, t0, t1, a, b) => clamp((t - t0) / a) * clamp((t1 - t) / b); // rises over a, falls over b
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, w = r() * 2 - 1; let y = 0;
    if (i % 16 === 0) mouth.forEach((s, j) => { const x = lerp(from[j], to[j][0], 1 - Math.exp(-3 * Math.max(0, t - open) / C.glide)); s.set(x, x / (60 + j * 35)); });
    ph += f * (1 - 0.18 * clamp((t - lead) / end)) / sr; if (ph >= 1) ph -= 1;
    const buzz = ph * 2 - 1; // the vocal cords
    if (C.hum) { const e = near(t, lead, open + 0.005, 0.02, 0.01); if (C.nose) for (const s of nose) { s.run(buzz * e); y += s.band * s.amp * 0.7; } else { wall.run(buzz * e); y += wall.low * 0.12; } }
    if (C.hiss) { let x = w; for (const s of cut) { s.run(x); x = s.high; } top.run(x); y += top.low * C.hiss[3] * near(t, lead, open + 0.02, 0.05, 0.04); }
    if (C.burst) { puff.run(w); if (t >= open) y += puff.band * C.burst[3] * Math.exp(-(t - open) / C.burst[2]); }
    if (vowel) { const src = buzz * near(t, voiced, end, 0.012, 0.12) + (C.air ? w * 0.35 * near(t, open, voiced + 0.02, 0.005, 0.03) : 0) + w * 0.01 * near(t, voiced, end, 0.01, 0.1); mouth.forEach((s, j) => { s.run(src); spoken[i] += s.band * to[j][1]; }); }
    out[i] = y;
  }
  normalize(spoken, vowel ? 0.8 : 0); // every vowel as loud as the others
  for (let i = 0; i < n; i++) out[i] += spoken[i];
  return fadeEdges(out, sr, 0.002, 0.03);
}

export function kick(sr, { f = 48, sweep = 180, decay = 0.35, click = 0.3 } = {}) {
  const n = Math.floor((decay * 1.6 + 0.05) * sr), out = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / sr; ph += (f + sweep * Math.exp(-t * 38)) / sr; out[i] = Math.sin(TAU * ph) * Math.exp(-t * 4.6 / decay) + click * (Math.random() * 2 - 1) * Math.exp(-t * 900); }
  return fadeEdges(normalize(out), sr, 0.0003, 0.02);
}

export function noiseHit(sr, { f = 7000, q = 0.8, decay = 0.05, mode = 'high', seed = 2 } = {}) {
  const n = Math.floor(decay * 2 * sr), out = new Float32Array(n), r = rng(seed), s = new SVF(sr, f, q);
  for (let i = 0; i < n; i++) { s.run(r() * 2 - 1); out[i] = s[mode] * Math.exp(-i / sr * 6.9 / decay); }
  return fadeEdges(normalize(out), sr, 0.0002, 0.003);
}

/* ── Sounds for the library's instruments ──────────────────────────────── */

/** Adds `parts` (Float32Arrays, each `[signal, gain, seconds late]`) into one signal. */
export function mixDown(sr, parts, peak = 0.9) {
  const at = parts.map(([, , late = 0]) => Math.floor(late * sr));
  const out = new Float32Array(Math.max(...parts.map(([x], i) => x.length + at[i])));
  parts.forEach(([x, gain = 1], k) => { for (let i = 0; i < x.length; i++) out[at[k] + i] += gain * x[i]; });
  return normalize(out, peak);
}

/**
 * An electric piano whose hammers strike steel reeds. The pickup hears a reed more strongly the
 * closer it swings, which bends the wave: a hard bark at the strike that clears as the note fades.
 */
export function reedPiano(sr, f, { dur = 2.5, bark = 0.72 } = {}) {
  const n = Math.floor(dur * sr), out = new Float32Array(n);
  let before = 0, level = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, e = 0.75 * Math.exp(-t * 1.5) + 0.25 * Math.exp(-t * 9);
    const x = e * Math.sin(TAU * f * t) + 0.12 * Math.exp(-t * 30) * Math.sin(TAU * f * 6.27 * t), y = x / (1 - bark * x);
    // The bend also shifts the wave off center; a pickup passes no such steady part.
    level = 0.996 * level + y - before;
    before = y;
    out[i] = level;
  }
  return mixDown(sr, [[fadeEdges(normalize(out), sr, 0.001, 0.08)], [noiseHit(sr, { f: 480, q: 0.9, decay: 0.03, mode: 'band' }), 0.12]]);
}

/** The electric piano of digital synthesizers: two soft pairs of sines a little apart, one fainter, and a glassy ping at the strike. */
export function digitalPiano(sr, f, { dur = 2.8 } = {}) {
  const n = Math.floor(dur * sr), out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sr, e = Math.exp(-t * 1.6), body = Math.exp(-t * 3);
    for (const [g, a] of [[f, 0.75], [f * 1.003, 0.25]]) out[i] += a * e * Math.sin(TAU * g * t + 0.9 * body * Math.sin(TAU * g * t));
    out[i] += 0.32 * Math.exp(-t * 7) * Math.sin(TAU * f * t + 1.1 * Math.exp(-t * 9) * Math.sin(TAU * f * 14 * t));
  }
  return fadeEdges(normalize(out), sr, 0.001, 0.08);
}

/** One sung vowel, held. `vibrato` as in `voice`. */
export function sing(sr, f, { vowel = 'a', dur = 4, vibrato = 0, seed = 9, rise = 0.06 } = {}) {
  const out = voice(sr, [
    { t: 0, f, v: vowel, amp: 0, breath: 0.05 }, { t: rise, f, v: vowel, amp: 1, breath: 0.015 },
    { t: dur - 0.1, f, v: vowel, amp: 0.8, breath: 0.015 }, { t: dur, f, v: vowel, amp: 0 },
  ], { seed, vibrato });
  // Every pitch as loud as the others, whichever partials the vowel brings out.
  let sum = 0; for (const x of out) sum += x * x;
  return normalize(out, Math.min(0.95, 0.9 * 0.2 / Math.sqrt(sum / out.length)));
}

/** A few singers on one note, a little apart in pitch and time. */
export function choir(sr, f, { vowel = 'a', dur = 5, singers = 3 } = {}) {
  return mixDown(sr, Array.from({ length: singers }, (_, i) =>
    [sing(sr, f * 2 ** ((i - (singers - 1) / 2) * 7 / 1200), { vowel, dur, vibrato: 0.006, seed: 11 + 7 * i, rise: 0.14 }), 1, i * 0.012]));
}

/** Two bronze bars tuned a few hertz apart, as the paired metallophones of Bali are, so every note shimmers. */
export function bronzePair(sr, f, { apart = 6 } = {}) {
  const bar = (at, seed) => modal(sr, RATIOS.bar.slice(0, 4).map((r, i) => ({ f: at * r, a: [1, 0.35, 0.16, 0.06][i], d: 3 / (1 + 1.6 * i) })), { dur: 3, noise: 0.05, seed });
  return mixDown(sr, [[bar(f, 3)], [bar(f + apart, 5)]]);
}

/** A large hanging gong: low partials near whole multiples, swelling after the strike and beating slowly. */
export function gong(sr, f, { dur = 6 } = {}) {
  const list = [[1, 1, 7], [1.012, 0.7, 7], [2, 0.6, 5], [2.017, 0.4, 5], [2.98, 0.2, 3], [4.1, 0.12, 2], [5.3, 0.06, 1.4]];
  return modal(sr, list.map(([r, a, d]) => ({ f: f * r, a, d })), { dur, attack: 0.03, noise: 0.02 });
}

/** A hand on a drumhead. `hard` (0-1) brings out the high modes, as a harder stroke does. */
const skin = (sr, f, { hard = 0.5, decay = 1, slap = 0 } = {}) => mixDown(sr, [
  [struck(sr, 'membrane', f, { hard, decay }), 1],
  [noiseHit(sr, { f: 1900, q: 0.9, decay: 0.03 + 0.05 * slap, mode: 'band' }), 0.08 + 0.3 * hard * hard + 0.6 * slap],
]);

/** Hand percussion, each piece as a function of how hard it is struck (0-1). */
export const HAND_DRUMS = {
  kick: (sr, hard) => skin(sr, 82, { hard: 0.6 * hard, decay: 0.8 }),
  tom: (sr, hard) => skin(sr, 196, { hard: 0.2 + 0.6 * hard, decay: 0.55 }),
  snare: (sr, hard) => skin(sr, 235, { hard: 0.4 + 0.6 * hard, decay: 0.3, slap: hard }),
  clap: (sr) => mixDown(sr, [0, 0.009, 0.019].map(late => [noiseHit(sr, { f: 1300, q: 1.4, decay: 0.09, mode: 'band', seed: 3 + 900 * late }), 1, late])),
  hat: (sr) => fadeEdges(noiseHit(sr, { f: 5200, q: 1.1, decay: 0.09, mode: 'band' }), sr, 0.014, 0.01),
  open: (sr) => fadeEdges(noiseHit(sr, { f: 5200, q: 1.1, decay: 0.22, mode: 'band' }), sr, 0.03, 0.02),
  rim: (sr, hard) => struck(sr, 'bar', 640, { hard: 0.3 + 0.5 * hard, decay: 0.09, dur: 0.5 }),
  crash: (sr) => modal(sr, plateModes(420, 40, 5, 1.2), { dur: 1.4, noise: 0.1 }),
};

/**
 * A ride cymbal struck on its flat part with the tip of a stick: a short, dry tick, and under it
 * a dense cloud of partials that rings on.
 */
export function rideCymbal(sr, { dur = 2.2, hard = 0.6 } = {}) {
  // The middle partials, around 3 to 6 kHz, are the strongest; the lowest only a little body.
  const modes = plateModes(310, 64, 17, 3.4).map(({ f, a, d }) => ({ f, d, a: a * Math.exp(-((Math.log2(f / 4300)) ** 2) / 2.6) * (f > 6000 ? 0.4 + 0.6 * hard : 1) }));
  return mixDown(sr, [
    [modal(sr, modes, { dur }), 0.6],
    [noiseHit(sr, { f: 7200, q: 0.7, decay: 0.035, mode: 'high' }), 0.3 + 0.35 * hard],
    [noiseHit(sr, { f: 6200, q: 0.6, decay: 0.8, mode: 'band', seed: 8 }), 0.07],
  ]);
}

/** A drum set played quietly: a ride, the hi-hat closed with the foot, a stick across the snare's rim, a soft bass drum. */
export const QUIET_DRUMS = {
  ride: (sr, hard) => rideCymbal(sr, { hard }),
  hat: (sr) => mixDown(sr, [[noiseHit(sr, { f: 5600, q: 0.9, decay: 0.05, mode: 'band' }), 1], [modal(sr, plateModes(900, 24, 6, 0.12), { dur: 0.12 }), 0.35]]),
  rim: (sr) => modal(sr, [{ f: 820, a: 1, d: 0.06 }, { f: 1710, a: 0.6, d: 0.04 }, { f: 2900, a: 0.25, d: 0.025 }], { dur: 0.1, noise: 0.12 }),
  kick: (sr) => kick(sr, { f: 52, sweep: 60, decay: 0.28, click: 0.04 }),
};

/** A kit made with the mouth: puffs of air for the drums, hisses for the cymbals (see CONSONANTS). */
export const MOUTH_DRUMS = {
  kick: (sr) => mixDown(sr, [[kick(sr, { f: 62, sweep: 130, decay: 0.13, click: 0 }), 1], [noiseHit(sr, { f: 420, q: 0.8, decay: 0.05, mode: 'band' }), 0.5]]),
  snare: (sr) => mixDown(sr, [[noiseHit(sr, { f: 1750, q: 1.3, decay: 0.07, mode: 'band' }), 1], [noiseHit(sr, { f: 3000, q: 0.8, decay: 0.2, mode: 'band', seed: 6 }), 0.55, 0.012]]),
  clap: (sr) => noiseHit(sr, { f: 2000, q: 2.5, decay: 0.08, mode: 'band' }),
  hat: (sr) => noiseHit(sr, { f: 6800, q: 1, decay: 0.05, mode: 'band' }),
  open: (sr) => fadeEdges(noiseHit(sr, { f: 6200, q: 1, decay: 0.28, mode: 'band' }), sr, 0.004, 0.03),
  tom: (sr) => syllable(sr, 'd', 'o', { f: 110 }).slice(Math.floor(0.1 * sr)),
  rim: (sr) => modal(sr, [{ f: 1150, a: 1, d: 0.045 }, { f: 2500, a: 0.35, d: 0.025 }], { dur: 0.08, noise: 0.15 }),
  crash: (sr) => fadeEdges(noiseHit(sr, { f: 4200, q: 0.7, decay: 0.7, mode: 'band' }), sr, 0.01, 0.1),
};

/** Things found around a house: a cardboard box, a tin lid, paper, two glasses, a bottle, a wooden spoon. */
export const FOUND_OBJECTS = {
  kick: (sr) => mixDown(sr, [[struck(sr, 'membrane', 74, { hard: 0.35, decay: 0.35 }), 1], [noiseHit(sr, { f: 500, q: 0.7, decay: 0.06, mode: 'band' }), 0.35]]),
  snare: (sr) => mixDown(sr, [[modal(sr, plateModes(640, 26, 8, 0.28), { dur: 0.4 }), 1], [noiseHit(sr, { f: 3200, q: 0.7, decay: 0.08, mode: 'band' }), 0.6]]),
  clap: (sr) => noiseHit(sr, { f: 3600, q: 0.6, decay: 0.16, mode: 'band' }),
  hat: (sr) => struck(sr, 'glass', 2350, { hard: 0.3, decay: 0.06, dur: 0.2 }),
  open: (sr) => struck(sr, 'glass', 1760, { hard: 0.35, decay: 0.4, dur: 0.8 }),
  tom: (sr) => struck(sr, 'membrane', 150, { hard: 0.15, decay: 0.4 }),
  rim: (sr) => struck(sr, 'marimba', 930, { hard: 0.7, decay: 0.12, dur: 0.2 }),
  crash: (sr) => modal(sr, plateModes(300, 50, 9, 1), { dur: 1.2, noise: 0.1 }),
};

/** A bass drum with something lighter struck along with it, `gain` as loud. */
const withBassDrum = (thing, gain) => (sr) => mixDown(sr, [[kick(sr, { f: 33, sweep: 163, decay: 0.4, click: 0 }), 1], [thing(sr), gain]]);
const bucket = (sr) => modal(sr, [{ f: 88, a: 1, d: 0.2 }, { f: 187, a: 0.45, d: 0.1 }, { f: 312, a: 0.25, d: 0.06 }, { f: 505, a: 0.12, d: 0.04 }], { dur: 0.3, noise: 0.12 });

/**
 * More things from around a house: a glass bottle, and, from the kit above, glasses and a wooden
 * spoon (clap). A bass drum carries the low line, with an upturned bucket or the box (tom) on top.
 */
export const KITCHEN_OBJECTS = {
  ...FOUND_OBJECTS,
  kick: withBassDrum(bucket, 0.35),
  rim: (sr) => struck(sr, 'glass', 1180, { hard: 0.25, decay: 0.12, dur: 0.3 }),
  clap: FOUND_OBJECTS.rim,
  tom: withBassDrum(FOUND_OBJECTS.kick, 0.35),
};

/** Eight spoken syllables with the melody of a phrase, each `[consonant, vowel, voice in Hz]`. */
export const SYLLABLES = [['m', 'a', 132], ['b', 'i', 158], ['g', 'o', 140], ['d', 'a', 118], ['s', 'i', 150], ['b', 'a', 172], ['m', 'u', 128], ['d', 'e', 108]];

/** A syllable from the moment its consonant opens, so its vowel falls on the beat. */
export function spoken(sr, [c, v, f], seconds = 0.4) {
  const C = CONSONANTS[c], from = 0.03 + (C.hiss?.[2] ?? 0) * 0.5 + (C.hum ?? 0) * 0.6, x = syllable(sr, c, v, { f });
  return fadeEdges(x.slice(Math.floor(from * sr), Math.floor((from + seconds) * sr)), sr, 0.006, 0.05);
}
