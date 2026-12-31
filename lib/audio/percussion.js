import {
    TAU, SVF, rng, clamp, normalize, fadeEdges, modal, struck, plateModes, noiseHit, kick, mixDown, rideCymbal, syllable,
    HAND_DRUMS, QUIET_DRUMS, MOUTH_DRUMS, FOUND_OBJECTS, KITCHEN_OBJECTS,
} from './models.js';

/**
 * A large set of drum and percussion sounds, each worked out from the models of models.js. No Web
 * Audio and no DOM: `render(sampleRate, hard)` gives a Float32Array, `hard` (0-1) being how hard
 * the thing is struck. DrumRack (instruments.js) plays them.
 */

/** `x` through a filter that keeps `mode` ('low', 'band', 'high') around `f`. */
function filtered(sr, x, f, mode = 'low', q = 0.7) {
    const s = new SVF(sr, f, q);
    return x.map(v => { s.run(v); return s[mode]; });
}

/** Six square waves that fit no scale, as drum machines make their metal, dying away in `decay` seconds. */
function squareMetal(sr, { decay = 0.05, high = 7000, tune = 1, waves = [205, 304, 370, 523, 540, 800] } = {}) {
    const n = Math.floor(decay * 1.4 * sr), out = new Float32Array(n);
    for (const f of waves) for (let i = 0; i < n; i++) out[i] += (f * tune * i / sr) % 1 < 0.5 ? 1 : -1;
    const x = filtered(sr, filtered(sr, out, high, 'high'), high, 'high');
    return fadeEdges(normalize(x.map((v, i) => v * Math.exp(-6.9 * i / sr / decay))), sr, 0.0003, 0.01);
}

/** A sine whose pitch slides from `from` to `to` Hz (`rate`: how fast), dying away in `decay` seconds. */
function slide(sr, { from, to, rate = 30, decay = 0.2, attack = 0.001 }) {
    const n = Math.floor(decay * 1.2 * sr), out = new Float32Array(n);
    let turn = 0;
    for (let i = 0; i < n; i++) {
        turn += (to + (from - to) * Math.exp(-rate * i / sr)) / sr;
        out[i] = Math.sin(TAU * turn) * Math.exp(-6.9 * i / sr / decay);
    }
    return fadeEdges(normalize(out), sr, attack, 0.01);
}

/** Many small things shaken together: grains of band-passed noise, their number rising and falling over `dur` seconds. */
function shaken(sr, { f = 6000, q = 1.2, dur = 0.09, grains = 60, peak = 0.35, seed = 5 }) {
    const n = Math.floor((dur + 0.03) * sr), out = new Float32Array(n), r = rng(seed);
    for (let g = 0; g < grains; g++) {
        // The sum of two random numbers gathers the grains around the middle, `peak` moves it.
        const t = ((r() + r()) / 2) ** (Math.log(peak) / Math.log(0.5)) * dur, at = Math.floor(t * sr), gain = 0.3 + 0.7 * r();
        for (let i = 0; i < 0.012 * sr && at + i < n; i++) out[at + i] += gain * (r() * 2 - 1) * Math.exp(-i / sr / 0.0022);
    }
    return fadeEdges(normalize(filtered(sr, out, f, 'band', q)), sr, 0.001, 0.01);
}

/** A stick drawn over notches: `strokes` clicks, one every `every` seconds. */
function scraped(sr, { strokes, every, f = 3200 }) {
    const click = seed => modal(sr, [{ f, a: 1, d: 0.02 }, { f: f * 1.63, a: 0.6, d: 0.014 }, { f: f * 0.52, a: 0.4, d: 0.018 }], { dur: 0.03, noise: 0.5, seed });
    return mixDown(sr, Array.from({ length: strokes }, (_, i) => [click(i + 1), 0.55 + 0.45 * Math.sin(Math.PI * (i + 1) / (strokes + 1)), i * every]));
}

/** Small metal discs that rattle after a stroke. */
const jingles = (sr, { decay = 0.18, f = 6400, seed = 11 } = {}) => mixDown(sr, [0, 0.011, 0.026].map((late, i) => [
    modal(sr, plateModes(f, 14, seed + i, decay * 3), { dur: decay * 1.6 }), [1, 0.6, 0.35][i], late]));

/** A drumhead: its first modes, a little pitch drop, and the hand or stick that strikes it. */
function drum(sr, f, { hard = 0.6, decay = 0.3, drop = 0.12, ring = 0.35, tap = 0.15, tapAt = 1800, seed = 3 } = {}) {
    return mixDown(sr, [
        [slide(sr, { from: f * (1 + drop * (0.5 + hard)), to: f, rate: 45, decay }), 1],
        [modal(sr, [1.594, 2.136, 2.296, 2.653, 2.918].map((r, i) => ({ f: f * r, a: ring * (0.4 + 0.8 * hard) / (i + 1), d: decay / (1.6 + 0.6 * i) })), { dur: decay, seed }), ring],
        [noiseHit(sr, { f: tapAt, q: 0.8, decay: 0.025, mode: 'band', seed }), tap * (0.5 + hard)],
    ]);
}

/** Snare wires against the bottom head. */
const wires = (sr, { decay = 0.18, f = 3600, seed = 4 } = {}) => mixDown(sr, [
    [noiseHit(sr, { f, q: 0.6, decay, mode: 'band', seed }), 1], [noiseHit(sr, { f: 7000, q: 0.7, decay: decay * 0.7, mode: 'high', seed: seed + 1 }), 0.35]]);
const snare = (sr, { f = 188, hard = 0.7, body = 0.75, decay = 0.2 } = {}) => mixDown(sr, [
    [modal(sr, [{ f, a: 1, d: 0.13 }, { f: f * 1.72, a: 0.55, d: 0.09 }, { f: f * 2.4, a: 0.25, d: 0.06 }], { dur: 0.2 }), body],
    [wires(sr, { decay: decay * (0.75 + 0.35 * hard) }), 0.55 + 0.45 * hard, 0.001],
    [noiseHit(sr, { f: 2400, q: 0.8, decay: 0.012, mode: 'band', seed: 9 }), 0.5 * hard],
]);

/** Two cymbals of one kind differ in where their partials start, how many ring, and for how long. */
const cymbal = (sr, { f, decay, dur, bright = 5200, hiss = 0.6, seed = 21 }) => mixDown(sr, [
    [modal(sr, plateModes(f, 70, seed, decay).map(m => ({ ...m, a: m.a * Math.exp(-((Math.log2(m.f / bright)) ** 2) / 3.2) })), { dur }), 1],
    [noiseHit(sr, { f: bright, q: 0.5, decay: dur * 0.55, mode: 'band', seed }), hiss],
    [noiseHit(sr, { f: 8000, q: 0.6, decay: dur * 0.3, mode: 'high', seed: seed + 1 }), hiss * 0.5],
]);
const hat = (sr, decay, seed = 6) => mixDown(sr, [
    [filtered(sr, modal(sr, plateModes(1900, 46, seed, decay * 6), { dur: decay * 1.3 }), 4200, 'high'), 1],
    [noiseHit(sr, { f: 7800, q: 0.7, decay, mode: 'high', seed }), 0.75]]);

/** A wooden bar or block, struck: a pitch and a short knock. */
const wood = (sr, f, { decay = 0.07, hard = 0.6 } = {}) => modal(sr, [{ f, a: 1, d: decay }, { f: f * 2.57, a: 0.45 * hard, d: decay * 0.6 }, { f: f * 4.9, a: 0.2 * hard, d: decay * 0.4 }], { dur: decay * 1.4, noise: 0.08 + 0.12 * hard });
/** A small bell without a clapper, struck with a stick. */
const bell = (sr, f, { decay = 0.35, hard = 0.6 } = {}) => modal(sr, [{ f, a: 1, d: decay }, { f: f * 1.51, a: 0.75, d: decay * 0.8 }, { f: f * 2.62, a: 0.5 * hard, d: decay * 0.5 }, { f: f * 3.9, a: 0.35 * hard, d: decay * 0.35 }], { dur: decay * 1.2, noise: 0.1 });

const claps = (sr, { lates = [0, 0.011, 0.021, 0.03], f = 1300, tail = 0.16 } = {}) => mixDown(sr, lates.map((late, i) => [
    noiseHit(sr, { f: f + 90 * i, q: 1.3, decay: i === lates.length - 1 ? tail : 0.02, mode: 'band', seed: 31 + i }), 1, late]));

/** `x` for its first `dur` seconds, damped. */
const muted = (sr, x, dur) => fadeEdges(x.slice(0, Math.floor(dur * sr)), sr, 0.0003, dur * 0.6);

const [LOW, BACK, HIGH] = ['low', 'back', 'high'];

/**
 * The sounds by group. Each is `[id, label, part, level, render, choke?]`: `part` is what the sound
 * usually does in a pattern ('low' for bass drums, 'back' for snares and other middle drums, 'high'
 * for cymbals, bells, and shakers), `level` how loud it is in dB beside the others, and `choke` a
 * name shared by sounds that cut each other off, such as an open and a closed hi-hat.
 */
const GROUPS = {
    'Drum set': [
        ['kick', 'Kick', LOW, 0, (sr, h) => mixDown(sr, [[kick(sr, { f: 54, sweep: 95, decay: 0.24, click: 0 }), 1], [modal(sr, [{ f: 108, a: 0.5, d: 0.09 }, { f: 174, a: 0.3, d: 0.06 }], { dur: 0.12 }), 0.3], [noiseHit(sr, { f: 2900, q: 0.8, decay: 0.014, mode: 'band' }), 0.12 + 0.28 * h]])],
        ['kick-soft', 'Soft kick', LOW, -3, sr => kick(sr, { f: 50, sweep: 55, decay: 0.3, click: 0.02 })],
        ['snare', 'Snare', BACK, -2, (sr, h) => snare(sr, { hard: h })],
        ['snare-tight', 'Tight snare', BACK, -2, (sr, h) => snare(sr, { f: 268, hard: h, body: 0.65, decay: 0.11 })],
        ['rimshot', 'Rimshot', BACK, -1, (sr, h) => mixDown(sr, [[snare(sr, { f: 205, hard: h }), 0.7], [modal(sr, [{ f: 610, a: 1, d: 0.09 }, { f: 1480, a: 0.7, d: 0.06 }, { f: 2730, a: 0.4, d: 0.04 }], { dur: 0.14, noise: 0.3 }), 0.75]])],
        ['side-stick', 'Side stick', BACK, -6, (sr, h) => modal(sr, [{ f: 480, a: 0.7, d: 0.04 }, { f: 1650, a: 1, d: 0.045 }, { f: 2580, a: 0.5 * h + 0.2, d: 0.03 }], { dur: 0.09, noise: 0.35 })],
        ['brush-tap', 'Brush tap', BACK, -9, (sr, h) => mixDown(sr, [[shaken(sr, { f: 3400, q: 0.6, dur: 0.05, grains: 90, peak: 0.15 }), 1], [snare(sr, { hard: 0.2 * h, body: 0.5, decay: 0.12 }), 0.35]])],
        ['brush-sweep', 'Brush sweep', BACK, -14, sr => shaken(sr, { f: 3000, q: 0.5, dur: 0.42, grains: 900, peak: 0.42 })],
        ['tom-high', 'High tom', BACK, -3, (sr, h) => drum(sr, 196, { hard: h, decay: 0.34 })],
        ['tom-mid', 'Mid tom', BACK, -3, (sr, h) => drum(sr, 146, { hard: h, decay: 0.42 })],
        ['tom-low', 'Low tom', LOW, -2, (sr, h) => drum(sr, 92, { hard: h, decay: 0.6 })],
        ['hat', 'Hi-hat', HIGH, -11, sr => hat(sr, 0.055), 'hat'],
        ['hat-pedal', 'Foot hi-hat', HIGH, -12, sr => filtered(sr, hat(sr, 0.04, 8), 6500), 'hat'],
        ['hat-half', 'Half-open hat', HIGH, -11, sr => hat(sr, 0.22, 7), 'hat'],
        ['hat-open', 'Open hi-hat', HIGH, -10, sr => hat(sr, 0.5, 7), 'hat'],
        ['ride', 'Ride', HIGH, -10, (sr, h) => rideCymbal(sr, { hard: h })],
        ['ride-bell', 'Ride bell', HIGH, -10, (sr, h) => mixDown(sr, [[bell(sr, 830, { decay: 1.1, hard: h }), 1], [rideCymbal(sr, { hard: h }), 0.4]])],
        ['crash', 'Crash', HIGH, -7, sr => cymbal(sr, { f: 380, decay: 2.6, dur: 1.9 })],
        ['splash', 'Splash', HIGH, -9, sr => cymbal(sr, { f: 720, decay: 0.9, dur: 0.6, bright: 6800, seed: 24 })],
        ['china', 'China', HIGH, -8, sr => cymbal(sr, { f: 290, decay: 1.2, dur: 1, bright: 3300, hiss: 1.1, seed: 27 })],
    ],
    'Drum machine': [
        ['e-kick-long', 'Long kick', LOW, 1, sr => mixDown(sr, [[slide(sr, { from: 130, to: 47, rate: 70, decay: 1.1 }), 1], [noiseHit(sr, { f: 1800, q: 0.7, decay: 0.006, mode: 'low' }), 0.12]])],
        ['e-kick', 'Punchy kick', LOW, 1, sr => mixDown(sr, [[kick(sr, { f: 50, sweep: 260, decay: 0.26, click: 0.1 }), 1], [noiseHit(sr, { f: 3500, q: 0.7, decay: 0.012, mode: 'band' }), 0.25]]).map(v => Math.tanh(1.9 * v))],
        ['e-kick-dusty', 'Dusty kick', LOW, 0, sr => filtered(sr, mixDown(sr, [[kick(sr, { f: 58, sweep: 120, decay: 0.2, click: 0.2 }), 1], [noiseHit(sr, { f: 900, q: 0.6, decay: 0.07, mode: 'band' }), 0.3]]).map(v => Math.round(Math.tanh(2.4 * v) * 22) / 22), 3800)],
        ['e-snare', 'Snappy snare', BACK, -2, sr => mixDown(sr, [[slide(sr, { from: 330, to: 180, rate: 60, decay: 0.12 }), 0.7], [noiseHit(sr, { f: 1900, q: 0.6, decay: 0.2, mode: 'high' }), 0.85]])],
        ['e-snare-thin', 'Thin snare', BACK, -3, sr => mixDown(sr, [[slide(sr, { from: 240, to: 238, decay: 0.09 }), 0.6], [slide(sr, { from: 480, to: 476, decay: 0.06 }), 0.35], [noiseHit(sr, { f: 5200, q: 0.8, decay: 0.13, mode: 'band' }), 0.6]])],
        ['e-snare-dusty', 'Dusty snare', BACK, -2, sr => filtered(sr, mixDown(sr, [[snare(sr, { f: 176, hard: 0.8, decay: 0.24 }), 1], [noiseHit(sr, { f: 1100, q: 0.7, decay: 0.12, mode: 'band' }), 0.5]]).map(v => Math.round(Math.tanh(2 * v) * 26) / 26), 5200)],
        ['e-clap', 'Machine clap', BACK, -3, sr => claps(sr, { f: 1050, tail: 0.24 })],
        ['e-rim', 'Machine rim', BACK, -5, sr => modal(sr, [{ f: 465, a: 0.8, d: 0.02 }, { f: 1705, a: 1, d: 0.028 }], { dur: 0.05, noise: 0.06 })],
        ['e-tom', 'Machine tom', BACK, -3, sr => slide(sr, { from: 210, to: 118, rate: 16, decay: 0.42 })],
        ['e-hat', 'Machine hat', HIGH, -12, sr => squareMetal(sr, { decay: 0.055 }), 'e-hat'],
        ['e-hat-open', 'Machine open hat', HIGH, -11, sr => squareMetal(sr, { decay: 0.42 }), 'e-hat'],
        ['e-cymbal', 'Machine cymbal', HIGH, -11, sr => mixDown(sr, [[squareMetal(sr, { decay: 1.3, high: 4600 }), 1], [squareMetal(sr, { decay: 0.3, high: 8200, tune: 1.4 }), 0.5]])],
        ['e-cowbell', 'Machine cowbell', HIGH, -8, sr => {
            const n = Math.floor(0.4 * sr), out = new Float32Array(n);
            for (let i = 0; i < n; i++) { const t = i / sr; out[i] = (((540 * t) % 1 < 0.5 ? 1 : -1) + ((800 * t) % 1 < 0.5 ? 1 : -1)) * (0.6 * Math.exp(-t * 60) + 0.4 * Math.exp(-t * 13)); }
            return fadeEdges(normalize(filtered(sr, out, 1400, 'band', 1.1)), sr, 0.0004, 0.03);
        }],
        ['e-shaker', 'Machine shaker', HIGH, -13, sr => fadeEdges(noiseHit(sr, { f: 7600, q: 0.9, decay: 0.06, mode: 'band' }), sr, 0.012, 0.01)],
        ['e-zap', 'Zap', BACK, -6, sr => slide(sr, { from: 5200, to: 90, rate: 38, decay: 0.16 })],
        ['e-tick', 'Tick', HIGH, -13, sr => modal(sr, [{ f: 3900, a: 1, d: 0.008 }], { dur: 0.012, noise: 0.5 })],
    ],
    'Latin percussion': [
        ['conga', 'Conga, open', BACK, -3, (sr, h) => drum(sr, 221, { hard: h, decay: 0.32, drop: 0.05, tap: 0.18 })],
        ['conga-low', 'Low conga, open', BACK, -3, (sr, h) => drum(sr, 164, { hard: h, decay: 0.38, drop: 0.05, tap: 0.18 })],
        ['conga-slap', 'Conga, slap', BACK, -3, sr => mixDown(sr, [[modal(sr, [{ f: 420, a: 0.7, d: 0.05 }, { f: 980, a: 1, d: 0.05 }, { f: 1720, a: 0.7, d: 0.035 }], { dur: 0.1 }), 1], [noiseHit(sr, { f: 2700, q: 0.7, decay: 0.05, mode: 'band' }), 0.8]])],
        ['conga-touch', 'Conga, touch', BACK, -12, sr => muted(sr, drum(sr, 205, { hard: 0.2, decay: 0.1, tap: 0.3, tapAt: 900 }), 0.07)],
        ['bongo-high', 'High bongo', BACK, -4, (sr, h) => drum(sr, 440, { hard: h, decay: 0.13, drop: 0.04, tap: 0.3, tapAt: 3000 })],
        ['bongo-low', 'Low bongo', BACK, -4, (sr, h) => drum(sr, 318, { hard: h, decay: 0.19, drop: 0.04, tap: 0.25, tapAt: 2400 })],
        ['timbale-high', 'High timbale', BACK, -4, (sr, h) => mixDown(sr, [[drum(sr, 335, { hard: h, decay: 0.3, ring: 0.7 }), 1], [bell(sr, 1240, { decay: 0.16 }), 0.22]])],
        ['timbale-low', 'Low timbale', BACK, -4, (sr, h) => mixDown(sr, [[drum(sr, 236, { hard: h, decay: 0.36, ring: 0.7 }), 1], [bell(sr, 980, { decay: 0.16 }), 0.2]])],
        ['cascara', 'Timbale shell', HIGH, -8, sr => modal(sr, [{ f: 1130, a: 0.7, d: 0.05 }, { f: 2210, a: 1, d: 0.045 }, { f: 3870, a: 0.6, d: 0.03 }], { dur: 0.08, noise: 0.25 })],
        ['claves', 'Claves', HIGH, -5, sr => wood(sr, 2480, { decay: 0.09, hard: 0.2 })],
        ['cowbell', 'Cowbell', HIGH, -7, (sr, h) => bell(sr, 562, { decay: 0.3, hard: h })],
        ['cowbell-small', 'Small cowbell', HIGH, -8, (sr, h) => bell(sr, 845, { decay: 0.2, hard: h })],
        ['guiro-long', 'Güiro, long', HIGH, -9, sr => scraped(sr, { strokes: 26, every: 0.0115 })],
        ['guiro-short', 'Güiro, short', HIGH, -10, sr => scraped(sr, { strokes: 9, every: 0.0085 })],
        ['maracas', 'Maracas', HIGH, -13, sr => shaken(sr, { f: 7200, dur: 0.05, grains: 60, peak: 0.3 })],
        ['shaker', 'Shaker', HIGH, -13, sr => shaken(sr, { f: 5600, dur: 0.1, grains: 130, peak: 0.5 })],
        ['cabasa', 'Cabasa', HIGH, -12, sr => shaken(sr, { f: 8200, q: 0.9, dur: 0.075, grains: 160, peak: 0.6 })],
    ],
    'Brazilian percussion': [
        ['surdo', 'Surdo, open', LOW, 0, (sr, h) => drum(sr, 66, { hard: h, decay: 0.75, drop: 0.08, ring: 0.3, tap: 0.08, tapAt: 500 })],
        ['surdo-muted', 'Surdo, muted', LOW, -4, sr => muted(sr, drum(sr, 84, { hard: 0.4, decay: 0.2, tap: 0.1, tapAt: 600 }), 0.13)],
        ['tamborim', 'Tamborim', HIGH, -6, sr => mixDown(sr, [[drum(sr, 690, { hard: 0.8, decay: 0.08, ring: 0.6, tap: 0.5, tapAt: 3600 }), 1], [noiseHit(sr, { f: 3600, q: 0.9, decay: 0.02, mode: 'band' }), 0.4]])],
        ['pandeiro-thumb', 'Pandeiro, thumb', BACK, -4, sr => mixDown(sr, [[drum(sr, 118, { hard: 0.4, decay: 0.24, tap: 0.08 }), 1], [jingles(sr, { decay: 0.06 }), 0.1]])],
        ['pandeiro-slap', 'Pandeiro, slap', BACK, -5, sr => mixDown(sr, [[noiseHit(sr, { f: 1500, q: 0.8, decay: 0.06, mode: 'band' }), 1], [jingles(sr, { decay: 0.09 }), 0.5]])],
        ['pandeiro-jingle', 'Pandeiro, jingles', HIGH, -13, sr => jingles(sr, { decay: 0.07 })],
        ['agogo-high', 'High agogô', HIGH, -8, sr => bell(sr, 1180, { decay: 0.32, hard: 0.5 })],
        ['agogo-low', 'Low agogô', HIGH, -8, sr => bell(sr, 885, { decay: 0.36, hard: 0.5 })],
        ['cuica-high', 'High cuíca', BACK, -8, sr => filtered(sr, slide(sr, { from: 520, to: 760, rate: 22, decay: 0.24, attack: 0.02 }).map(v => Math.tanh(3 * v)), 1500, 'band', 0.9)],
        ['cuica-low', 'Low cuíca', BACK, -8, sr => filtered(sr, slide(sr, { from: 470, to: 330, rate: 14, decay: 0.3, attack: 0.02 }).map(v => Math.tanh(3 * v)), 1100, 'band', 0.9)],
        ['zabumba', 'Zabumba, mallet', LOW, 0, (sr, h) => drum(sr, 78, { hard: h, decay: 0.42, drop: 0.1, tap: 0.1, tapAt: 700 })],
        ['zabumba-stick', 'Zabumba, stick', BACK, -6, sr => mixDown(sr, [[noiseHit(sr, { f: 1700, q: 0.7, decay: 0.05, mode: 'band' }), 1], [modal(sr, [{ f: 310, a: 1, d: 0.06 }], { dur: 0.08 }), 0.4]])],
        ['triangle', 'Triangle, open', HIGH, -12, sr => modal(sr, [{ f: 2140, a: 0.35, d: 1.2 }, { f: 4870, a: 1, d: 1.1 }, { f: 6560, a: 0.7, d: 0.8 }, { f: 9120, a: 0.45, d: 0.5 }], { dur: 1.1, noise: 0.05 }), 'triangle'],
        ['triangle-muted', 'Triangle, muted', HIGH, -14, sr => modal(sr, [{ f: 2140, a: 0.35, d: 0.05 }, { f: 4870, a: 1, d: 0.05 }, { f: 6560, a: 0.7, d: 0.04 }], { dur: 0.07, noise: 0.08 }), 'triangle'],
    ],
    'African percussion': [
        ['djembe-bass', 'Djembe, bass', LOW, -1, (sr, h) => drum(sr, 74, { hard: h, decay: 0.36, drop: 0.1, tap: 0.12, tapAt: 700 })],
        ['djembe-tone', 'Djembe, tone', BACK, -3, (sr, h) => drum(sr, 330, { hard: h, decay: 0.2, drop: 0.03, tap: 0.2, tapAt: 1600 })],
        ['djembe-slap', 'Djembe, slap', BACK, -3, sr => mixDown(sr, [[modal(sr, [{ f: 690, a: 0.8, d: 0.08 }, { f: 1310, a: 1, d: 0.07 }, { f: 2240, a: 0.8, d: 0.05 }], { dur: 0.13 }), 1], [noiseHit(sr, { f: 3400, q: 0.7, decay: 0.04, mode: 'band' }), 0.6]])],
        ['talking-drum', 'Talking drum', BACK, -3, sr => mixDown(sr, [[slide(sr, { from: 150, to: 245, rate: 12, decay: 0.32 }), 1], [noiseHit(sr, { f: 1500, q: 0.8, decay: 0.02, mode: 'band' }), 0.2]])],
        ['bell-high', 'High iron bell', HIGH, -8, sr => bell(sr, 1020, { decay: 0.24, hard: 0.8 })],
        ['bell-low', 'Low iron bell', HIGH, -7, sr => bell(sr, 660, { decay: 0.3, hard: 0.7 })],
        ['gourd-rattle', 'Gourd rattle', HIGH, -11, sr => shaken(sr, { f: 3300, q: 0.8, dur: 0.085, grains: 110, peak: 0.3 })],
    ],
    'Middle Eastern drums': [
        ['darbuka-dum', 'Darbuka, dum', LOW, -1, (sr, h) => drum(sr, 98, { hard: h, decay: 0.34, drop: 0.09, ring: 0.45, tap: 0.1, tapAt: 900 })],
        ['darbuka-tek', 'Darbuka, tek', BACK, -4, sr => mixDown(sr, [[modal(sr, [{ f: 790, a: 0.8, d: 0.09 }, { f: 1530, a: 1, d: 0.08 }, { f: 2620, a: 0.7, d: 0.05 }, { f: 3900, a: 0.4, d: 0.035 }], { dur: 0.14 }), 1], [noiseHit(sr, { f: 4600, q: 0.7, decay: 0.025, mode: 'band' }), 0.4]])],
        ['darbuka-ka', 'Darbuka, ka', BACK, -8, sr => modal(sr, [{ f: 700, a: 0.8, d: 0.05 }, { f: 1370, a: 1, d: 0.05 }, { f: 2350, a: 0.5, d: 0.03 }], { dur: 0.08, noise: 0.15 })],
        ['frame-drum', 'Frame drum', LOW, -2, (sr, h) => drum(sr, 88, { hard: h, decay: 0.55, drop: 0.05, ring: 0.6, tap: 0.1, tapAt: 800 })],
        ['tambourine', 'Tambourine', HIGH, -9, sr => mixDown(sr, [[jingles(sr, { decay: 0.16 }), 1], [noiseHit(sr, { f: 1200, q: 0.8, decay: 0.03, mode: 'band' }), 0.4]])],
        ['tambourine-shake', 'Tambourine, shaken', HIGH, -13, sr => fadeEdges(jingles(sr, { decay: 0.08, seed: 15 }), sr, 0.012, 0.02)],
        ['finger-cymbals', 'Finger cymbals', HIGH, -13, sr => modal(sr, [{ f: 3150, a: 1, d: 1.1 }, { f: 3190, a: 0.7, d: 1.1 }, { f: 6890, a: 0.5, d: 0.6 }, { f: 9940, a: 0.25, d: 0.3 }], { dur: 1, noise: 0.06 })],
    ],
    'Tabla': [
        ['tabla-na', 'Na', BACK, -5, sr => modal(sr, [{ f: 294, a: 0.25, d: 0.3 }, { f: 588, a: 0.7, d: 0.4 }, { f: 882, a: 1, d: 0.35 }, { f: 1176, a: 0.5, d: 0.2 }, { f: 1470, a: 0.35, d: 0.15 }], { dur: 0.45, noise: 0.35 })],
        ['tabla-tin', 'Tin', BACK, -5, sr => modal(sr, [{ f: 294, a: 1, d: 0.6 }, { f: 588, a: 0.5, d: 0.4 }, { f: 882, a: 0.2, d: 0.2 }], { dur: 0.6, noise: 0.12 })],
        ['tabla-ti', 'Ti', BACK, -8, sr => muted(sr, mixDown(sr, [[noiseHit(sr, { f: 1100, q: 0.9, decay: 0.05, mode: 'band' }), 1], [modal(sr, [{ f: 520, a: 1, d: 0.04 }], { dur: 0.06 }), 0.6]]), 0.07)],
        ['tabla-ge', 'Ge', LOW, -2, sr => mixDown(sr, [[slide(sr, { from: 78, to: 112, rate: 14, decay: 0.5 }), 1], [slide(sr, { from: 168, to: 236, rate: 14, decay: 0.25 }), 0.3], [noiseHit(sr, { f: 800, q: 0.7, decay: 0.02, mode: 'band' }), 0.15]])],
        ['tabla-ka', 'Ka', LOW, -8, sr => muted(sr, noiseHit(sr, { f: 480, q: 0.8, decay: 0.07, mode: 'band' }), 0.08)],
    ],
    'Other percussion': [
        ['clap', 'Hand clap', BACK, -4, sr => claps(sr, { lates: [0, 0.007], f: 1450, tail: 0.07 })],
        ['claps', 'Several hands', BACK, -4, sr => claps(sr, { lates: [0, 0.006, 0.013, 0.019, 0.028, 0.036], f: 1200, tail: 0.1 })],
        ['snap', 'Finger snap', HIGH, -8, sr => mixDown(sr, [[modal(sr, [{ f: 2150, a: 1, d: 0.03 }, { f: 3480, a: 0.5, d: 0.02 }], { dur: 0.05 }), 1], [noiseHit(sr, { f: 2600, q: 1.2, decay: 0.035, mode: 'band' }), 0.7]])],
        ['stomp', 'Stomp', LOW, -1, sr => mixDown(sr, [[slide(sr, { from: 95, to: 62, rate: 40, decay: 0.2 }), 1], [noiseHit(sr, { f: 260, q: 0.7, decay: 0.09, mode: 'band' }), 0.6]])],
        ['cajon', 'Cajón, bass', LOW, -1, (sr, h) => mixDown(sr, [[drum(sr, 82, { hard: h, decay: 0.24, tap: 0.05 }), 1], [modal(sr, [{ f: 210, a: 1, d: 0.06 }, { f: 390, a: 0.5, d: 0.04 }], { dur: 0.09 }), 0.3]])],
        ['cajon-slap', 'Cajón, slap', BACK, -4, sr => mixDown(sr, [[wood(sr, 430, { decay: 0.05 }), 0.7], [wires(sr, { decay: 0.1, f: 3000 }), 0.8]])],
        ['block-high', 'High woodblock', HIGH, -6, sr => wood(sr, 1190, { decay: 0.07 })],
        ['block-low', 'Low woodblock', HIGH, -6, sr => wood(sr, 790, { decay: 0.08 })],
        ['castanets', 'Castanets', HIGH, -8, sr => mixDown(sr, [[wood(sr, 1720, { decay: 0.03 }), 1], [wood(sr, 1910, { decay: 0.025 }), 0.6, 0.012]])],
        ['taiko', 'Big drum', LOW, 0, (sr, h) => drum(sr, 58, { hard: h, decay: 0.9, drop: 0.12, ring: 0.4, tap: 0.25, tapAt: 1100 })],
        ['anvil', 'Anvil', HIGH, -9, sr => struck(sr, 'bar', 1270, { hard: 0.6, decay: 0.25, dur: 0.9 })],
        ['sleigh-bells', 'Sleigh bells', HIGH, -12, sr => shakenBells(sr)],
    ],
};

/** A handful of small bells that ring at slightly different moments. */
function shakenBells(sr) {
    const r = rng(41);
    return mixDown(sr, Array.from({ length: 12 }, () => [modal(sr, [{ f: 3600 + 2400 * r(), a: 1, d: 0.25 }, { f: 7200 + 1800 * r(), a: 0.5, d: 0.14 }], { dur: 0.3 }), 0.4 + 0.6 * r(), 0.06 * r()]));
}

// The pieces of the kits in models.js, as sounds too: [label, part, level in dB] by piece.
const PIECES = {
    kick: ['kick', LOW, 0], tom: ['tom', LOW, -2], snare: ['snare', BACK, -3], clap: ['clap', BACK, -5], rim: ['rim', HIGH, -7],
    hat: ['hat', HIGH, -11], open: ['open hat', HIGH, -11], ride: ['ride', HIGH, -10], crash: ['crash', HIGH, -9],
};
const kitGroup = (id, name, pieces) => Object.entries(pieces).map(([piece, render]) => {
    const [label, part, level] = PIECES[piece];
    return [`${id}-${piece}`, `${name} ${label}`, part, level, render];
});
Object.assign(GROUPS, {
    'Hand drums': kitGroup('hand', 'Hand', HAND_DRUMS),
    'Quiet drums': kitGroup('quiet', 'Quiet', QUIET_DRUMS),
    'Mouth': kitGroup('mouth', 'Mouth', MOUTH_DRUMS),
    'Objects': [
        ['box', 'Box', LOW, -1, FOUND_OBJECTS.kick], ['bucket', 'Bucket and bass', LOW, 0, KITCHEN_OBJECTS.kick], ['tub', 'Tub', LOW, -3, FOUND_OBJECTS.tom],
        ['tin', 'Tin lid', BACK, -4, FOUND_OBJECTS.snare], ['paper', 'Paper', BACK, -7, FOUND_OBJECTS.clap], ['spoon', 'Wooden spoon', HIGH, -6, FOUND_OBJECTS.rim],
        ['tumbler', 'Glass', HIGH, -11, FOUND_OBJECTS.hat], ['tumbler-ring', 'Glass, ringing', HIGH, -11, FOUND_OBJECTS.open], ['bottle', 'Bottle', HIGH, -9, KITCHEN_OBJECTS.rim],
        ['sheet', 'Sheet of metal', HIGH, -9, FOUND_OBJECTS.crash],
    ],
    'Voices': [['b', 'a', 'Ba'], ['d', 'i', 'Di'], ['g', 'o', 'Go'], ['m', 'a', 'Ma'], ['s', 'i', 'Si']].map(([c, v, label], i) => [
        `voice-${label.toLowerCase()}`, label, BACK, -5, sr => muted(sr, syllable(sr, c, v, { f: 118 + 11 * i }).slice(Math.floor(0.03 * sr)), 0.34)]),
});

/** The names of the groups, in menu order. */
export const PERCUSSION_GROUPS = Object.keys(GROUPS);

/** Every sound, in menu order: `{ id, label, group, part, level, render, choke?, midi }`, each on a note of its own. */
export const PERCUSSION = PERCUSSION_GROUPS.flatMap(group => GROUPS[group].map(([id, label, part, level, render, choke]) => ({ id, label, group, part, level, render, choke })))
    .map((sound, i) => ({ ...sound, midi: i }));

const byId = new Map(PERCUSSION.map(sound => [sound.id, sound]));

/** A sound by id. */
export function findPercussion(id) {
    const sound = byId.get(id);
    if (!sound) throw new Error(`Unknown percussion: ${id}`);
    return sound;
}

/**
 * How loud a signal is at its loudest, in dB: the mean square of its loudest tenth of a second
 * after a filter that hears as the ear does (the K weighting of ITU-R BS.1770, made with an SVF:
 * low notes count less, high ones a little more).
 */
export function strikeLoudness(sr, x) {
    const low = new SVF(sr, 60, 0.5), shelf = new SVF(sr, 1700, 0.7), hop = Math.floor(0.025 * sr), sums = [];
    for (let i = 0; i < x.length; i++) {
        low.run(x[i]);
        const v = low.high;
        shelf.run(v);
        const y = v + 0.58 * shelf.high, k = Math.floor(i / hop);
        sums[k] = (sums[k] ?? 0) + y * y;
    }
    let most = 1e-12;
    for (let k = 0; k < sums.length; k++) most = Math.max(most, (sums[k] + (sums[k + 1] ?? 0) + (sums[k + 2] ?? 0) + (sums[k + 3] ?? 0)) / (4 * hop));
    return 10 * Math.log10(most);
}

const REFERENCE = -13;      // the loudness of a sound at level 0, in dB

/** A sound's signal, struck `hard` (0-1), as loud as its `level` says beside the others. */
export function renderPercussion(sound, sr, hard = 0.7) {
    const x = Float32Array.from(sound.render(sr, hard));
    const gain = 10 ** ((REFERENCE + sound.level - strikeLoudness(sr, x)) / 20);
    const peak = x.reduce((most, v) => Math.max(most, Math.abs(v)), 0);
    // A very short click would need a peak far over the others to sound as loud.
    const kept = clamp(gain, 0, 1.1 / Math.max(1e-6, peak));
    return x.map(v => v * kept);
}
