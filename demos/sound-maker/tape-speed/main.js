import { demo, BLUE, ink, TAU } from '../lib/demo.js';

let src, sat, wow, flut, pos = 0, last = 0, held = 1;
// The tape from `pos`, the share of it that has gone by, in the direction it runs.
const reel = (a, p) => { src = a.play(p.back ? a.reversed(a.sample) : a.sample, { loop: true, dest: sat, gain: 0.7, rate: p.speed, offset: pos * a.sample.duration }); wow.connect(src.playbackRate); flut.connect(src.playbackRate); };
demo({
  sample: 'piano', height: 320,
  controls: {
    speed: { label: 'Speed', min: 0.12, max: 4, value: 0.5, log: true, unit: '×' }, wow: { label: 'Wow, 0.6 Hz', min: 0, max: 1, value: 0.3 }, flut: { label: 'Flutter, 9 Hz', min: 0, max: 1, value: 0.15 },
    back: { label: 'Play backwards', toggle: true, value: false }, hold: { label: 'Hand on the reel', toggle: true, value: false },
  },
  start(a, p) {
    pos = 0; last = a.now; const hiss = a.gain(0.012); a.noise('white', a.filter('highshelf', 5000, 0.7, hiss));
    sat = a.filter('lowpass', 9000, 0.5, a.shaper((x) => Math.tanh(x * 1.6) / 1.6));
    wow = a.gain(0, null); flut = a.gain(0, null); reel(a, p); a.osc('sine', 0.6, wow); a.osc('sine', 9.1, flut);
  },
  live(a, p, k) {
    // Turned around, it goes on from where it is.
    if (k === 'back') { pos = 1 - pos; const old = src; a.set(old.gain, 0, 0.01); old.stop(a.now + 0.06); reel(a, p); }
    a.set(src.playbackRate, p.hold ? 0 : p.speed, p.hold ? 0.35 : 0.18); a.set(wow.gain, p.wow * 0.05 * p.speed); a.set(flut.gain, p.flut * 0.03 * p.speed);
  },
  draw(v, p, a) {
    if (v.playing) { const dt = Math.min(0.1, v.t - last), w = p.wow * 0.05 * Math.sin(v.time * TAU * 0.6) * 4; held += ((p.hold ? 0 : 1) - held) * dt * 4; pos = (pos + dt * p.speed * held * (1 + w) / a.sample.duration) % 1; last = v.t; }
    const y = 32, h = v.h - 48; v.wave(a?.sample, 0, y, v.w, h, ink(0.7));
    const x = (p.back ? 1 - pos : pos) * v.w; v.line([[x, y], [x, y + h]], { color: BLUE, width: 2 });
  },
});
