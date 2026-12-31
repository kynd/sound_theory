// Demo scaffolding: audio graph helpers, scheduler, controls, and drawing.
// Every demo is one call to demo({...}). See documentation.md for the options.
import * as D from './dsp.js';
import { COLORS } from '../../../lib/demo/colors.js';
import { el, addSelect, addChoice, addRange, addCheckbox, addButtons, setRange, unwrap } from '../../../lib/demo/controls.js';
import { stopOtherDemos, wirePlayButton } from '../../../lib/demo/panel.js';
export * from './dsp.js';

// Colors, by role (see lib/demo/colors.js): INK for waves and text, BLUE for what one controls, RED for what comes of it.
const alpha = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))},${a})`;
export const blue = (a) => alpha(COLORS.primaryLit, a), ink = (a) => alpha(COLORS.ink, a), red = (a) => alpha(COLORS.secondaryLit, a);
export const INK = COLORS.ink, FAINT = ink(0.3), LINE = COLORS.well, WELL = COLORS.well, GROUND = COLORS.ground, BLUE = COLORS.primaryLit, RED = COLORS.secondaryLit;
// A wide piece takes the resting color; lines, dots, and thin bars keep the lit one.
const calm = (color, w) => (w > 6 ? { [BLUE]: COLORS.primary, [RED]: COLORS.secondary }[color] : null) ?? color;
const ROOT = new URL('../', import.meta.url).href;
const VOLUME = 0.7;

// Recordings from Wikimedia Commons, cut to short clips. The Credits page (/sound-credits) lists where each comes from.
export const SAMPLES = {
  guitar: 'Bossa nova guitar', eguitar: 'Guitar chord', piano: 'Piano chord', strings: 'String quartet', choir: 'Choir', voice: 'Voice', nightingale: 'Nightingale',
  djembe: 'Djembe', gong: 'Gong', glass: 'Glass', bowed: 'Piano strings', bottle: 'Blown bottle', drops: 'Water drops', gravel: 'Gravel', vinyl: 'Vinyl noise',
};

// The piano chord is struck on the recorded grand piano of the site's other demos (Salamander, see
// instruments.js), which has a file every three semitones: [file, MIDI note of the file, note to play].
const GRAND = 'https://tonejs.github.io/audio/salamander/';
const CHORD = [['Ds2', 39, 38], ['A3', 57, 57], ['C4', 60, 60], ['Ds4', 63, 64], ['C5', 72, 71]];
async function pianoChord(a, secs = 4) {
  const o = new OfflineAudioContext(1, Math.ceil(secs * a.sr), a.sr);
  await Promise.all(CHORD.map(async ([file, from, to]) => {
    const r = await fetch(`${GRAND}${file}.mp3`); if (!r.ok) throw new Error('sample ' + file);
    const b = await o.decodeAudioData(await r.arrayBuffer()), x = b.getChannelData(0), m = x.reduce((q, y) => Math.max(q, Math.abs(y)), 0), s = o.createBufferSource();
    s.buffer = b; s.playbackRate.value = 2 ** ((to - from) / 12); s.connect(o.destination);
    s.start(0, Math.max(0, x.findIndex((y) => Math.abs(y) > m * 0.03) / b.sampleRate - 0.004)); // all together, without the silence before each note
  }));
  return a.buffer(D.fadeEdges(D.normalize((await o.startRendering()).getChannelData(0)), a.sr, 0.001, 0.8));
}

/* ── Audio helpers, passed to demos as `a` ────────────────────────────── */
class Audio {
  constructor() {
    const c = this.ctx = new AudioContext({ latencyHint: 'interactive' });
    this.sr = c.sampleRate; this.cache = new Map(); this.rev = new WeakMap(); this.marks = []; this.clocks = new Set(); this.live = new Set();
    // Soft ceiling: linear up to 0.6, then bends towards 1
    const shape = c.createWaveShaper(), n = 4097, cv = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 8, m = Math.abs(x); cv[i] = Math.sign(x) * (m < 0.6 ? m : 0.6 + 0.38 * Math.tanh((m - 0.6) / 0.38)); }
    shape.curve = cv; this.pre = c.createGain(); this.pre.gain.value = 1 / 8;
    this.volume = c.createGain(); this.analyser = c.createAnalyser(); this.analyser.fftSize = 4096; this.analyser.smoothingTimeConstant = 0;
    this.analyser.minDecibels = -100; this.analyser.maxDecibels = -20;
    this.pre.connect(shape).connect(this.analyser); shape.connect(this.volume).connect(c.destination);
  }
  get now() { return this.ctx.currentTime; }
  begin() { this.out = this.ctx.createGain(); this.out.gain.setValueAtTime(0, this.now); this.out.gain.linearRampToValueAtTime(1, this.now + 0.03); this.out.connect(this.pre); this.marks = []; this.t0 = this.now; }
  end() {
    const o = this.out, live = [...this.live]; this.clocks.clear(); this.live.clear();
    o.gain.cancelScheduledValues(this.now); o.gain.setTargetAtTime(0, this.now, 0.02);
    setTimeout(() => { o.disconnect(); for (const s of live) { try { s.port ? s.port.postMessage('end') : s.stop(); } catch {} s.disconnect(); } }, 140);
  }
  to(node, dest = this.out) { if (dest) node.connect(dest); return node; } // dest null: leave unconnected
  gain(v = 1, dest) { const g = this.ctx.createGain(); g.gain.value = v; return this.to(g, dest); }
  pan(v = 0, dest) { const g = this.ctx.createStereoPanner(); g.pan.value = v; return this.to(g, dest); }
  limit(db = -14, dest) { const g = this.ctx.createDynamicsCompressor(); g.threshold.value = db; g.ratio.value = 14; g.knee.value = 8; g.attack.value = 0.002; g.release.value = 0.12; return this.to(g, dest); }
  filter(type, f, q = 0.7, dest) { const g = this.ctx.createBiquadFilter(); g.type = type; g.frequency.value = f; g.Q.value = q; return this.to(g, dest); }
  delay(t, dest, max = 4) { const g = this.ctx.createDelay(max); g.delayTime.value = t; return this.to(g, dest); }
  shaper(fn, dest) { const g = this.ctx.createWaveShaper(), n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = fn(i / (n - 1) * 2 - 1); g.curve = c; g.oversample = '4x'; return this.to(g, dest); }
  osc(type, f, dest, t) { const o = this.ctx.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; this.to(o, dest); o.start(t); return this.keep(o); }
  keep(s) { this.live.add(s); s.onended = () => { this.live.delete(s); s.disconnect(); }; return s; }
  set(param, v, tc = 0.03) { param.setTargetAtTime(v, this.now, tc); }
  buffer(data) { const chans = Array.isArray(data) ? data : [data]; const b = this.ctx.createBuffer(chans.length, chans[0].length, this.sr); chans.forEach((x, i) => b.copyToChannel(x, i)); return b; }
  // Cached instrument tone: a.tone('pluck', 220, {damp: .3})
  tone(name, ...args) { const k = name + JSON.stringify(args); if (!this.cache.has(k)) { if (this.cache.size > 400) this.cache.delete(this.cache.keys().next().value); this.cache.set(k, this.buffer(D[name](this.sr, ...args))); } return this.cache.get(k); }
  noiseBuffer(color = 'white', secs = 4) {
    const k = 'noise' + color + secs; if (this.cache.has(k)) return this.cache.get(k);
    const x = new Float32Array(secs * this.sr); let b = 0, p = [0, 0, 0];
    for (let i = 0; i < x.length; i++) { const w = Math.random() * 2 - 1;
      if (color === 'white') x[i] = w * 0.5;
      else if (color === 'brown') { b = (b + 0.02 * w) / 1.02; x[i] = b * 3; }
      else { p[0] = 0.99765 * p[0] + w * 0.099; p[1] = 0.963 * p[1] + w * 0.2965; p[2] = 0.57 * p[2] + w * 1.0527; x[i] = (p[0] + p[1] + p[2] + w * 0.1848) * 0.12; } }
    const B = this.buffer(x); this.cache.set(k, B); return B;
  }
  noise(color, dest) { return this.play(this.noiseBuffer(color), { loop: true, dest, attack: 0 }); }
  reversed(b) { if (!this.rev.has(b)) { const r = this.ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) r.copyToChannel(b.getChannelData(c).slice().reverse(), c); this.rev.set(b, r); } return this.rev.get(b); }
  // Play a buffer or a slice of it. `offset` is always measured in the forward buffer; `dur` is heard time.
  play(b, { t = this.now, offset = 0, dur, rate = 1, gain = 1, pan, dest = this.out, loop = false, loopStart, loopEnd, attack = 0.003, release = 0.01, reverse = false } = {}) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); t = Math.max(t, this.now);
    s.buffer = reverse ? this.reversed(b) : b; s.playbackRate.value = rate; s.loop = loop;
    if (loopStart != null) { s.loopStart = loopStart; s.loopEnd = loopEnd; }
    const natural = (b.duration - offset) / rate, d = loop ? dur : Math.min(dur ?? natural, natural);
    const at = reverse ? Math.max(0, b.duration - offset - (d ?? 0) * rate) : offset;
    if (attack) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); } else g.gain.setValueAtTime(gain, t);
    if (d != null) { const r = Math.min(release, d / 2); g.gain.setValueAtTime(gain, Math.max(t + attack, t + d - r)); g.gain.linearRampToValueAtTime(0, Math.max(t + attack, t + d - r) + r); }
    s.connect(g); if (pan != null) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(dest); } else g.connect(dest);
    s.start(t, at); if (d != null) s.stop(t + d + 0.03);
    this.keep(s); s.gain = g.gain; return s;
  }
  // Shaped sine/triangle/... tone
  blip(f, { t = this.now, dur = 0.2, gain = 0.3, attack = 0.005, type = 'sine', dest = this.out, pan, to } = {}) {
    const g = this.ctx.createGain(); g.connect(pan != null ? this.pan(pan, dest) : dest);
    const o = this.osc(type, f, g, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(1e-4, t + Math.max(attack + 0.002, dur)); o.stop(t + dur + 0.02); return o;
  }
  // Convolution reverb with a synthetic decaying noise response
  reverb(secs = 2, { bright = 0.5, dest = this.out, wet = 1 } = {}) {
    const n = Math.floor(secs * this.sr), ch = [0, 1].map(() => { const x = new Float32Array(n); let lp = 0, e = 0; for (let i = 0; i < n; i++) { const u = i / n, c = D.lerp(bright, bright * 0.12, u); lp += ((Math.random() * 2 - 1) - lp) * c; x[i] = lp * Math.exp(-6.9 * u); e += x[i] ** 2; } const k = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) x[i] *= k; return x; });
    const c = this.ctx.createConvolver(); c.normalize = false; c.buffer = this.buffer(ch); const g = this.gain(wet, dest); c.connect(g); c.wet = g.gain; return c;
  }
  // AudioWorklet node. node.p({..}) sets params, node.view holds the latest data from the processor.
  node(name, params = {}, dest, inputs = 1) {
    const w = new AudioWorkletNode(this.ctx, name, { numberOfInputs: inputs, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: params });
    w.view = {}; w.port.onmessage = (e) => { w.view = e.data; }; w.p = (o) => w.port.postMessage(o); this.live.add(w); return this.to(w, dest);
  }
  // clock(fn): fn(time, i) schedules sound at `time` and returns seconds until the next call (null ends it)
  clock(fn, start = 0.05) { const c = { fn, next: this.now + start, i: 0 }; this.clocks.add(c); return c; }
  pump() { for (const c of [...this.clocks]) { if (c.next < this.now - 0.4) c.next = this.now; let guard = 0; while (this.clocks.has(c) && c.next < this.now + 0.14 && guard++ < 400) { const d = c.fn(c.next, c.i++); if (d == null) { this.clocks.delete(c); break; } c.next += Math.max(d, 0.0005); } } }
  mark(t, data = {}) { this.marks.push({ t, ...data }); if (this.marks.length > 4000) this.marks.splice(0, 1000); }
}

/* ── Your own recording, kept in this browser only ────────────────────── */
const db = () => new Promise((ok, no) => { const r = indexedDB.open('sound-maker', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const dbPut = async (v) => { const d = await db(); d.transaction('s', 'readwrite').objectStore('s').put(v, 'mine'); };
const dbGet = async () => { const d = await db(); return new Promise((ok) => { const r = d.transaction('s').objectStore('s').get('mine'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); };

/* ── Demo ─────────────────────────────────────────────────────────────── */
export function demo(spec) {
  const canvas = document.getElementById('canvas'), mount = document.getElementById('controls'), status = document.getElementById('status');
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', spec.alt ?? document.title + ' visualization');
  const g = canvas.getContext('2d');
  const p = {}, ctl = {}; let a = null, playing = false, busy = false, stopFn = null, raf = 0, timer = 0;
  const controls = { ...(spec.sample ? { sample: { label: 'Sound', options: { ...SAMPLES }, value: spec.sample } } : {}), ...spec.controls };
  const v = { p, w: 960, h: 440, unit: 1, playing: false, t: 0, px: 0.5, py: 0.5 };

  // Controls, a row to each kind: menus and recording, sliders, switches, buttons
  const row = () => { const r = el('div', 'dp-run'); mount.append(r); return r; };
  const entries = Object.entries(controls), menus = row();
  for (const [k, c] of entries) {
    if (!c.button) p[k] = c.value;
    if (!c.options) continue;
    if (c.choice) { // all of a few options side by side, across the whole width
      const choice = addChoice(mount, { value: c.value, options: Object.entries(c.options).map(([value, label]) => ({ value, label })), onChange: (x) => set(k, x) });
      mount.lastElementChild.setAttribute('aria-label', c.label); ctl[k] = { ...choice, options: Object.keys(c.options) }; continue;
    }
    const options = Array.isArray(c.options) ? c.options.map((o) => [o, o[0].toUpperCase() + o.slice(1)]) : Object.entries(c.options);
    const select = addSelect(menus, { label: c.label, value: c.value, options: options.map(([value, label]) => ({ value, label })), onChange: (x) => set(k, x) });
    ctl[k] = { el: select, set: (x) => { select.value = x; }, options: options.map(([value]) => value) };
  }
  if (spec.sample) recording();
  // Switches come after the sliders, those with `first` before them.
  const switches = (first) => { for (const [k, c] of entries) if ('toggle' in c && !!c.first === first) ctl[k] = { ...addCheckbox(mount, { label: c.label, checked: c.value, onChange: (x) => set(k, x) }), toggle: true }; };
  switches(true);
  for (const [k, c] of entries) {
    if (c.options || c.button || 'toggle' in c) continue;
    c.step ??= (c.max - c.min) / 200;
    const fine = Math.min(1, 10 ** Math.floor(Math.log10(c.min || 1)));
    const input = addRange(mount, { label: c.label, min: c.min, max: c.max, value: c.value, scale: c.log ? 'log' : 'linear', step: c.log ? fine : c.step >= 1 ? c.step : 0.01, format: (x) => shown(c, x), onChange: (x) => set(k, x) });
    ctl[k] = { set: (x) => setRange(input, x), min: c.min, max: c.max, node: input.closest('.dp-slider') };
  }
  switches(false);
  const presses = entries.filter(([, c]) => c.button);
  if (presses.length) { const r = row(); for (const [k, c] of presses) { const press = async () => { if (!playing && !c.setting) await start(); if (playing || c.setting) spec.press?.(k, a, p); draw(); }; addButtons(r, { label: c.label, onClick: press }); ctl[k] = { set() {}, press }; } }
  // A slider with `when` shows only while the other controls make it matter.
  const relevant = () => { for (const [k, c] of entries) if (c.when) ctl[k].node.hidden = !c.when(p); };
  relevant();
  if (!menus.children.length) menus.remove();
  unwrap(mount);

  function shown(c, x) {
    if (c.fmt) return c.fmt(x);
    const s = Math.abs(x) >= 100 ? Math.round(x) : Math.abs(x) >= 10 ? x.toFixed(c.step >= 1 ? 0 : 1) : x.toFixed(c.step >= 1 ? 0 : c.step >= 0.1 ? 1 : 2);
    return s + (c.unit ? ' ' + ({ semitones: 'st' }[c.unit] ?? c.unit) : '');
  }
  function recording() {
    const file = el('input'); file.type = 'file'; file.accept = 'audio/*'; file.onchange = () => file.files[0] && mine(file.files[0]);
    let mr = null;
    const [rec] = addButtons(menus, { label: 'Record', onClick: async () => {
      if (mr) { mr.stop(); return; }
      if (playing) stop();
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        const parts = []; mr = new MediaRecorder(st); mr.ondataavailable = (e) => parts.push(e.data);
        mr.onstop = () => { st.getTracks().forEach((t) => t.stop()); const type = mr.mimeType; mr = null; rec.textContent = 'Record'; mine(new Blob(parts, { type })); };
        mr.start(); rec.textContent = 'Stop'; const cur = mr; setTimeout(() => { if (mr === cur && mr) mr.stop(); }, 12000);
      } catch { say('The microphone is not available.'); }
    } }, { label: 'Open file', onClick: () => file.click() });
    rec.classList.add('dp-record');
    addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) mine(f); });
    dbGet().then((b) => b && addMine()).catch(() => {});
  }
  function addMine() { const s = ctl.sample.el; if (!s.querySelector('[value=mine]')) { const o = el('option', '', 'Your recording'); o.value = 'mine'; s.append(o); } }
  let mineData = null;
  async function mine(blob) { const ab = await blob.arrayBuffer(); await dbPut(ab).catch(() => {}); mineData = ab; addMine(); a?.cache.delete('smp:mine'); try { await set('sample', 'mine'); if (!playing) await start(); } catch { say('This file could not be decoded.'); } }
  let sayT; function say(t) { status.textContent = t; clearTimeout(sayT); sayT = setTimeout(() => { status.textContent = ''; }, 4000); }

  async function getSample(name) {
    const k = 'smp:' + name; if (a.cache.has(k)) return a.cache.get(k);
    if (name === 'piano') { const b = await pianoChord(a); a.cache.set(k, b); return b; }
    let raw; if (name === 'mine') raw = (mineData ?? await dbGet()).slice(0); else { const r = await fetch(`${ROOT}samples/${name}.mp3`); if (!r.ok) throw new Error('sample ' + name); raw = await r.arrayBuffer(); }
    let b = await a.ctx.decodeAudioData(raw);
    if (name === 'mine') { // trim silence, keep at most 12 s, normalize
      const x = b.getChannelData(0); let i = 0, j = x.length - 1, m = 0; for (const s of x) m = Math.max(m, Math.abs(s)); while (i < j && Math.abs(x[i]) < m * 0.03) i++; while (j > i && Math.abs(x[j]) < m * 0.01) j--;
      j = Math.max(j, Math.min(x.length - 1, i + a.sr * 0.3)); b = a.buffer(D.fadeEdges(D.normalize(x.slice(i, Math.min(j, i + 12 * a.sr)), 0.9), a.sr)); }
    a.cache.set(k, b); return b;
  }

  async function set(k, x) {
    p[k] = x; ctl[k]?.set(x); relevant();
    if (k === 'sample' && a) { try { a.sample = await getSample(x); } catch (e) { say('This sound could not be loaded.'); throw e; } }
    if (playing) { if ((spec.restart ?? []).includes(k) || (k === 'sample' && spec.restartOnSample !== false)) { a.end(); stopFn?.(); launch(); } else spec.live?.(a, p, k); }
    draw();
  }
  function launch() { a.begin(); stopFn = spec.start(a, p) ?? null; spec.live?.(a, p, null); }
  async function start() {
    if (playing || busy) return; busy = true;
    try {
      if (!a) { a = new Audio(); v.a = a; a.volume.gain.value = VOLUME; await a.ctx.audioWorklet.addModule(new URL('./worklets.js', import.meta.url)); a.samples = {}; }
      await a.ctx.resume();
      if (spec.sample) a.sample = await getSample(p.sample);
      for (const s of spec.samples ?? []) a.samples[s] = await getSample(s);
      stopOtherDemos();
      playing = v.playing = true; launch();
      sync();
      timer = setInterval(() => a.pump(), 25); raf = requestAnimationFrame(loop);
    } catch (e) { console.error(e); say('The sound could not start.'); }
    busy = false;
  }
  function stop() { if (!playing) return; playing = v.playing = false; clearInterval(timer); cancelAnimationFrame(raf); stopFn?.(); a.end(); a.held = a.now; sync(); draw();
    // The engine sleeps until the next start, once the last sound is gone.
    setTimeout(() => { if (!playing && !busy) a.ctx.suspend(); }, 300);
  }
  // `start` takes a moment, and pressing a picture or a button also starts the sound, so both report back through `sync`.
  const playBtn = document.getElementById('play'), sync = wirePlayButton(playBtn, { get playing() { return playing; }, start, stop }, () => {});
  addEventListener('keydown', (e) => { if (e.code === 'Space' && !/BUTTON|INPUT|SELECT/.test(e.target.tagName)) { e.preventDefault(); playBtn.click(); } });

  // Drawing
  const STRIP = spec.strip === false ? 0 : 92, sg = document.createElement('canvas'), sgx = sg.getContext('2d', { willReadFrequently: true }); let fd, td;
  Object.assign(v, {
    g, INK, BLUE, RED,
    // One size on the screen, whatever the drawing is scaled by, and black.
    text(s, x, y, { align = 'left' } = {}) { g.font = `400 ${13 * v.unit}px 'Google Sans Code', monospace`; g.fillStyle = INK; g.textAlign = align; g.fillText(s, x, y); },
    line(pts, { color = INK, width = 1.5, close = false, fill } = {}) { g.beginPath(); for (let i = 0; i < pts.length; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]); if (close) g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (width) { g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.stroke(); } },
    dot(x, y, r = 3, color = INK) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fillStyle = color; g.fill(); },
    ring(x, y, r, color = INK, width = 1.5) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.strokeStyle = color; g.lineWidth = width; g.stroke(); },
    rect(x, y, w, h, fill) { g.fillStyle = calm(fill, w); g.fillRect(x, y, w, h); },
    // An area to draw in or on. It leaves what is already drawn there as it is.
    well(x, y, w, h) { g.save(); g.globalCompositeOperation = 'multiply'; v.rect(x, y, w, h, WELL); g.restore(); },
    // Array of -1..1 as a curve
    curve(d, x, y, w, h, o = {}) { const n = d.length, m = Math.min(n, Math.floor(w)), pts = []; for (let i = 0; i < m; i++) pts.push([x + i / (m - 1) * w, y + h / 2 - d[Math.floor(i / (m - 1) * (n - 1))] * h / 2 * (o.amp ?? 1)]); v.line(pts, o); },
    bars(d, x, y, w, h, color = INK, max = 1) { const bw = w / d.length; g.fillStyle = calm(color, bw); for (let i = 0; i < d.length; i++) { const b = D.clamp(d[i] / max) * h; g.fillRect(x + i * bw, y + h - b, Math.max(1, bw - 1), b); } },
    // Min/max outline of an AudioBuffer (or a gentle placeholder before loading)
    wave(b, x, y, w, h, color = ink(0.75), from = 0, to = 1) { const n = Math.floor(w); g.fillStyle = color; if (!b) { for (let i = 0; i < n; i += 3) { const u = i / n, e = (Math.sin(u * 40) * 0.3 + 0.5) * Math.exp(-((u * 4) % 1) * 2.2) * h * 0.4; g.fillRect(x + i, y + h / 2 - e, 1, e * 2 + 1); } return; }
      b._pk ??= {}; const key = n + ':' + from + ':' + to; let pk = b._pk[key]; if (!pk) { const d = b.getChannelData(0), s0 = from * d.length, st = (to - from) * d.length / n, inc = Math.max(1, Math.floor(st / 40)); pk = new Float32Array(n * 2); for (let i = 0; i < n; i++) { let lo = 0, hi = 0; for (let j = Math.floor(s0 + i * st); j < s0 + (i + 1) * st; j += inc) { const q = d[j] || 0; if (q < lo) lo = q; if (q > hi) hi = q; } pk[i * 2] = lo; pk[i * 2 + 1] = hi; } if (Object.keys(b._pk).length > 12) b._pk = {}; b._pk[key] = pk; }
      for (let i = 0; i < n; i++) g.fillRect(x + i, y + h / 2 - pk[i * 2 + 1] * h / 2, 1, Math.max(1, (pk[i * 2 + 1] - pk[i * 2]) * h / 2)); },
    // Marks from the last `secs` seconds, each with .age
    recent(secs) { if (!a) return []; const t = v.t; return a.marks.filter((m) => m.t <= t && t - m.t < secs).map((m) => ({ ...m, age: t - m.t })); },
    // Scrolling score. y: 0 (bottom) to 1 (top)
    score(secs, x, y, w, h, fn) { v.well(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (const m of v.recent(secs + 6)) { const px = x + w - m.age / secs * w; fn(m, px, (q) => y + h - 8 - q * (h - 16), w / secs); } g.restore(); },
    timeData() { if (!a) return null; td ??= new Float32Array(4096); a.analyser.getFloatTimeDomainData(td); return td; },
    freqData() { if (!a) return null; fd ??= new Float32Array(2048); a.analyser.getFloatFrequencyData(fd); return fd; },
    level() { const d = v.timeData(); if (!d) return 0; let s = 0; for (const x of d) s += x * x; return Math.sqrt(s / d.length); },
    fx: (f, x, w, lo = 40, hi = 16000) => x + Math.log(f / lo) / Math.log(hi / lo) * w,
    // The name of a frequency at the right of its line at x, or at the left where there is no room.
    hz(f, x, y, right) { const flip = x + 52 * v.unit > right; v.text(f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz', x + (flip ? -4 : 4), y, { align: flip ? 'right' : 'left' }); },
    spectrum(x, y, w, h, o = {}) { const { lo = 40, hi = 16000, color = INK, fill } = o; for (const f of [100, 1000, 10000]) if (f > lo && f < hi) { const q = v.fx(f, x, w, lo, hi); v.line([[q, y], [q, y + h]], { color: LINE, width: 1 }); v.hz(f, q, y + 10, x + w); }
      const d = v.freqData(); if (!d) return v.line([[x, y + h], [x + w, y + h]], { color: FAINT, width: 1 }); const pts = [], n = Math.floor(w); for (let i = 0; i < n; i++) { const f0 = lo * (hi / lo) ** (i / n) / a.sr * 4096, f1 = lo * (hi / lo) ** ((i + 1) / n) / a.sr * 4096; let m = -120; if (f1 - f0 < 1) { const k = Math.floor(f0), u = f0 - k; m = d[k] * (1 - u) + d[k + 1] * u; } else for (let k = Math.floor(f0); k < f1; k++) m = Math.max(m, d[k]); pts.push([x + i, y + h - D.clamp((m + 100) / 80) * h]); }
      if (fill) v.line([[x, y + h], ...pts, [x + w, y + h]], { width: 0, fill, close: true }); v.line(pts, { color, width: 1.2 }); },
  });
  function spectrogram(x, y, w, h) {
    const W = Math.floor(w), H = Math.floor(h); if (sg.width !== W || sg.height !== H) { sg.width = W; sg.height = H; sgx.fillStyle = GROUND; sgx.fillRect(0, 0, W, H); }
    const d = playing && v.freqData();
    if (d) { sgx.drawImage(sg, -2, 0); const im = sgx.createImageData(2, H); for (let j = 0; j < H; j++) { const f0 = 50 * 300 ** (1 - (j + 1) / H) / a.sr * 4096, f1 = 50 * 300 ** (1 - j / H) / a.sr * 4096; let m = -120; for (let k = Math.floor(f0); k <= f1; k++) m = Math.max(m, d[k]); const u = D.clamp((m + 92) / 62) ** 1.4; for (let i = 0; i < 2; i++) { const q = (j * 2 + i) * 4; im.data[q] = 255 - u * 203; im.data[q + 1] = 255 - u * 203; im.data[q + 2] = 255 - u * 203; im.data[q + 3] = 255; } } sgx.putImageData(im, W - 2, 0); }
    g.drawImage(sg, x, y, w, h); v.well(x, y, w, h);
  }
  function strip() {
    const y = v.H - STRIP + 6, h = STRIP - 20, w1 = Math.floor(v.w * 0.28), x2 = 20 + w1 + 14, w2 = v.w - x2 - 20;
    v.well(20, y, w1, h); const d = v.timeData();
    if (d) { let s = 0; for (let i = 1; i < 2000; i++) if (d[i - 1] <= 0 && d[i] > 0) { s = i; break; } v.curve(d.subarray(s, s + 1400), 21, y, w1 - 2, h, { width: 1.2, amp: 1 }); } else v.line([[20, y + h / 2], [20 + w1, y + h / 2]], { color: FAINT, width: 1 });
    spectrogram(x2, y, w2, h);
  }
  function draw() { v.t = playing ? a.now : a?.held ?? 0; v.time = a ? v.t - a.t0 : 0; g.setTransform(v.s, 0, 0, v.s, 0, 0); g.clearRect(0, 0, v.w, v.H); g.save(); spec.draw(v, p, a); g.restore(); if (STRIP) strip(); }
  function loop() { if (!playing) return; draw(); raf = requestAnimationFrame(loop); }
  function size() {
    const cw = canvas.clientWidth || 960; v.w = Math.max(520, Math.min(cw, 960)); const css = v.unit = v.w / cw; canvas.style.marginTop = `${Math.round(-32 + 44 * (css - 1))}px`;   // units of the drawing to a pixel of the screen
    v.H = spec.height ?? Math.round(D.clamp(v.w * 0.5, 400, 470));
    v.h = v.H - STRIP; const cssH = v.H / css; canvas.style.height = cssH + 'px'; const r = Math.min(3, devicePixelRatio || 1); canvas.width = Math.round(cw * r); canvas.height = Math.round(cssH * r); v.s = r / css; draw();
  }
  if (spec.pointer) {
    canvas.style.touchAction = 'none'; canvas.style.cursor = 'crosshair'; let down = false;
    const at = (e) => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * v.w, y = (e.clientY - r.top) / r.height * v.H; return [x, y]; };
    canvas.addEventListener('pointerdown', async (e) => { const [x, y] = at(e); if (y > v.h) return; down = true; canvas.setPointerCapture(e.pointerId); if (!playing) await start(); v.down = down; spec.pointer('down', x, y, a, v); draw(); });
    canvas.addEventListener('pointermove', (e) => { const [x, y] = at(e); if (a && (down || spec.hover)) { spec.pointer(down ? 'drag' : 'move', x, y, a, v); if (!playing) draw(); } });
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { if (!down) return; down = v.down = false; const [x, y] = at(e); if (a) spec.pointer('up', x, y, a, v); draw(); });
  }
  new ResizeObserver(size).observe(canvas.parentElement); queueMicrotask(size); document.fonts?.ready.then(draw);
  window.__demo = { get a() { return a; }, p, ctl, controls, set, start, stop, get playing() { return playing; }, v };
  return { set, start, stop, p };
}
