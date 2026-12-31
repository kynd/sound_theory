import * as Tone from 'tone';
import { midiToNote, midiToFrequency } from './AudioEngine.js';
import { pizzicato } from './strings.js';
import { PERCUSSION, PERCUSSION_GROUPS, findPercussion, renderPercussion } from './percussion.js';
import { struck, pluck, sing, choir, bronzePair, gong, spoken, HAND_DRUMS, QUIET_DRUMS, MOUTH_DRUMS, FOUND_OBJECTS, KITCHEN_OBJECTS, SYLLABLES, piano, reedPiano, digitalPiano, VOWELS } from './models.js';

/**
 * What Tone is given for a MIDI note: its name for a whole number, its frequency for a
 * fractional one (64.5 is a quarter tone above E4), so every instrument can play
 * pitches between the keys. The same MIDI number always gives the same value, so a
 * noteOff finds its noteOn.
 */
const pitch = midi => (Number.isInteger(midi) ? midiToNote(midi) : midiToFrequency(midi));

/**
 * Sound sources behind one contract, so a demo can swap a sine wave for a piano or a
 * drum kit without changing how it plays notes.
 *
 * Every instrument:
 *   - takes notes as MIDI numbers (60 = C4), never as names or frequencies;
 *   - plays through its own `output` node, which the caller connects onward;
 *   - exposes `ready`, a promise that resolves once any samples have loaded;
 *   - may expose `pads`, a list of `{ label, midi }`, when it has no pitch and should
 *     be played from pads instead of piano keys (one pad per sound). Null otherwise.
 *
 * `noteOn` and `noteOff` take an optional `time` on the audio clock (Tone's seconds),
 * for sequencers that schedule notes ahead. Live playing leaves it out: now.
 */
export class Instrument {
    constructor() {
        this.output = new Tone.Gain();
        this.ready = Promise.resolve();
        this.pads = null;
    }

    connect(destination) { this.output.connect(destination); return this; }

    /** Starts a note. `velocity` is 0–1. */
    noteOn(midi, velocity = 0.8, time = Tone.now()) {}

    /** Releases a note started with noteOn. One-shot sounds ignore it. */
    noteOff(midi, time = Tone.now()) {}

    /** Releases a note at `time` even if it was already due to end later, for a player that stops or changes key. */
    cut(midi, time = Tone.now()) { this.noteOff(midi, time); }

    /** Releases every sounding note. */
    releaseAll() {}

    /**
     * Bends the sounding note `midi` to `toMidi` (fractional for a quarter tone), from
     * `time` over `seconds`. Only instruments that can glide a sounding note do it
     * (BendSynth, SlidingSampler); the others ignore it and keep the note at its pitch.
     */
    bend(midi, toMidi, time = Tone.now(), seconds = 0.1) {}

    dispose() { this.output.dispose(); }
}

/**
 * One note in three octaves at once: three of the same instrument, playing a note, the one an
 * octave below, and the one an octave above. `setHeight(y)` mixes them, from the low one alone
 * at 0, through the note itself at 0.5, to the high one alone at 1, for every note that sounds.
 */
export class OctaveBlend extends Instrument {
    /** @param {() => Instrument} create  makes one of the three. */
    constructor(create) {
        super();
        this.voices = OctaveBlend.OCTAVES.map(semitones => {
            const voice = create();
            const gain = new Tone.Gain(0).connect(this.output);
            voice.connect(gain);
            return { voice, gain, semitones };
        });
        this.ready = Promise.all(this.voices.map(({ voice }) => voice.ready));
        this.setHeight(0.5);
    }

    static OCTAVES = [-12, 0, 12];

    /** The level of each octave at `y`, equal in power all the way; the ends are level for a little, so they are easy to reach. */
    static levels(y) {
        const at = Math.max(0, Math.min(2, ((y - 0.08) / 0.84) * 2));
        return [0, 1, 2].map(k => Math.cos(Math.min(1, Math.abs(at - k)) * Math.PI / 2));
    }

    setHeight(y, time = Tone.now()) {
        OctaveBlend.levels(y).forEach((level, k) => {
            const { gain } = this.voices[k].gain;
            gain.cancelScheduledValues(time);
            gain.setTargetAtTime(level, time, 0.012);
        });
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) { this.voices.forEach(({ voice, semitones }) => voice.noteOn(midi + semitones, velocity, time)); }
    noteOff(midi, time = Tone.now()) { this.voices.forEach(({ voice, semitones }) => voice.noteOff(midi + semitones, time)); }
    cut(midi, time = Tone.now()) { this.voices.forEach(({ voice, semitones }) => voice.cut(midi + semitones, time)); }
    releaseAll() { this.voices.forEach(({ voice }) => voice.releaseAll()); }
    bend(midi, toMidi, time = Tone.now(), seconds = 0.1) {
        this.voices.forEach(({ voice, semitones }) => voice.bend(midi + semitones, toMidi + semitones, time, seconds));
    }
    dispose() { this.voices.forEach(({ voice, gain }) => { voice.dispose(); gain.dispose(); }); super.dispose(); }
}

/** Several players on every note, each a few cents out of tune with the others, as in a section of strings. */
export class Ensemble extends Instrument {
    /** @param {{ player: Instrument, cents?: number }[]} players */
    constructor(players) {
        super();
        this.players = players.map(({ player, cents = 0 }) => ({ player: player.connect(this.output), off: cents / 100 }));
        this.ready = Promise.all(players.map(({ player }) => player.ready));
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) { this.players.forEach(({ player, off }) => player.noteOn(midi + off, velocity, time)); }
    noteOff(midi, time = Tone.now()) { this.players.forEach(({ player, off }) => player.noteOff(midi + off, time)); }
    cut(midi, time = Tone.now()) { this.players.forEach(({ player, off }) => player.cut(midi + off, time)); }
    releaseAll() { this.players.forEach(({ player }) => player.releaseAll()); }
    dispose() { this.players.forEach(({ player }) => player.dispose()); super.dispose(); }
}

/** Seconds before its time that a scheduled note is handed to a PolySynth voice. */
const EARLY = 0.1;

/**
 * Tone's PolySynth, handing a note scheduled ahead to its voice up to EARLY seconds
 * before the note's time. Tone's own PolySynth holds such a note until the clock
 * reaches it, less the context's lookAhead; with lookAhead 0 (see AudioEngine.js) that
 * is a few milliseconds after the note's time, and a note started in the past on a
 * voice that has played before can come out silent (about one note in four, in a busy
 * pattern). Notes played live (now) are not affected. Every instrument built on a
 * PolySynth uses this one.
 */
export class PolySynth extends Tone.PolySynth {
    _scheduleEvent(type, notes, time, velocity) {
        if (this.disposed) return;
        const wait = time - EARLY - this.now();
        if (wait > 0) {
            this.context.setTimeout(() => this._scheduleEvent(type, notes, time, velocity), wait);
        } else if (type === 'attack') {
            this._triggerAttack(notes, time, velocity);
        } else {
            this._triggerRelease(notes, time);
        }
    }
}

/** A polyphonic synthesizer built from one of Tone's monophonic voices. */
export class PolyInstrument extends Instrument {
    /**
     * @param {Function} voice    a Tone voice class (Tone.Synth, Tone.FMSynth, …).
     * @param {object}   options  options for each voice.
     * @param {object}   [opts]
     * @param {number}   [opts.volume]  in dB, to level instruments against each other.
     */
    constructor(voice, options = {}, { volume = 0 } = {}) {
        super();
        this.synth = new PolySynth(voice, options).connect(this.output);
        this.synth.maxPolyphony = 32;
        this.synth.volume.value = volume;
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) { this.synth.triggerAttack(pitch(midi), time, velocity); }
    noteOff(midi, time = Tone.now()) { this.synth.triggerRelease(pitch(midi), time); }
    releaseAll() { this.synth.releaseAll(); }
    dispose() { this.synth.dispose(); super.dispose(); }
}

/**
 * A short, struck synth tone, like a mallet on a bar: every note decays by itself, so
 * it can be played by something that only sends noteOn (a step sequencer).
 */
export class MalletSynth extends Instrument {
    constructor({ volume = -8 } = {}) {
        super();
        this.synth = new PolySynth(Tone.Synth, {
            oscillator: { type: 'triangle' },
            envelope: { attack: 0.002, decay: 0.5, sustain: 0, release: 0.4 },
        }).connect(this.output);
        this.synth.maxPolyphony = 32;
        this.synth.volume.value = volume;
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) { this.synth.triggerAttackRelease(pitch(midi), 0.3, time, velocity); }
    releaseAll() { this.synth.releaseAll(); }
    dispose() { this.synth.dispose(); super.dispose(); }
}

/**
 * A monophonic synth whose sounding note can bend: one voice, so its pitch can glide
 * after the note starts, as a guitarist bends a string. Samplers and the polyphonic
 * synths cannot. A new note replaces the one sounding; a noteOff releases only the
 * note that is sounding, so a late noteOff never cuts off the next note.
 */
export class BendSynth extends Instrument {
    constructor(options = {}, { volume = 0 } = {}) {
        super();
        this.synth = new Tone.MonoSynth(options).connect(this.output);
        this.synth.volume.value = volume;
        this._midi = null;
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        // One voice: a note earlier than one already scheduled waits for it (see DrumKit).
        time = Math.max(time, this._lastOn ?? 0);
        this._lastOn = time;
        this._midi = midi;
        this.synth.triggerAttack(midiToFrequency(midi), time, velocity);
    }
    noteOff(midi, time = Tone.now()) {
        if (midi === this._midi) this.synth.triggerRelease(time);
    }
    releaseAll() { this.synth.triggerRelease(); this._midi = null; }

    bend(midi, toMidi, time = Tone.now(), seconds = 0.1) {
        const frequency = this.synth.frequency;
        frequency.setValueAtTime(midiToFrequency(midi), time);
        frequency.exponentialRampToValueAtTime(midiToFrequency(toMidi), time + seconds);
    }

    dispose() { this.synth.dispose(); super.dispose(); }
}

/**
 * An instrument played from recorded samples. Tone's Sampler repitches the nearest
 * sample, so a few notes per octave cover the whole range.
 */
export class SampledInstrument extends Instrument {
    /**
     * @param {object} urls     map from note name to file name, e.g. { C4: 'C4.mp3' }.
     * @param {string} baseUrl  prefix for every file name.
     * @param {object} [opts]
     * @param {number} [opts.release]  release time in seconds.
     * @param {number} [opts.volume]   in dB.
     */
    constructor(urls, baseUrl, { release = 1, volume = 0 } = {}) {
        super();
        this.loaded = false;
        this._struck = [];      // { midi, source, start, end }, for cut()
        this.ready = new Promise((resolve, reject) => {
            this.sampler = new Tone.Sampler({
                urls, baseUrl, release,
                onload: () => { this.loaded = true; resolve(); },
                onerror: reject,
            }).connect(this.output);
        });
        this.sampler.volume.value = volume;
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        if (!this.loaded) return;
        this.sampler.triggerAttack(pitch(midi), time, velocity);
        // Tone's Sampler forgets a note once its release is scheduled, so what it plays is kept here.
        const now = Tone.now(), known = new Set(this._struck.map(n => n.source));
        const source = [0, -1, 1].map(k => this.sampler._activeSources.get(Math.round(midi) + k)?.at(-1)).find(s => s && !known.has(s));
        this._struck = this._struck.filter(n => n.end > now && n.source.state !== 'stopped' || n.start > now);
        if (source) this._struck.push({ midi, source, start: time, end: Infinity });
    }
    noteOff(midi, time = Tone.now()) {
        if (!this.loaded) return;
        this.sampler.triggerRelease(pitch(midi), time);
        for (const note of this._struck) if (note.midi === midi && note.end === Infinity) note.end = time;
    }
    cut(midi, time = Tone.now()) {
        this.noteOff(midi, time);
        for (const note of this._struck) {
            if (note.midi !== midi || note.end <= time) continue;
            // One that has not started yet never sounds.
            if (note.start >= time) note.source.disconnect();
            note.source.stop(Math.max(time, note.start));
            note.end = time;
        }
    }
    releaseAll() { this.sampler.releaseAll(); }
    dispose() { this.sampler.dispose(); super.dispose(); }
}

/**
 * One recorded voice whose pitch can glide, for an instrument that slides between notes
 * (a trumpet's scoops, falls, and vibrato), which a Sampler cannot do. Each note plays
 * the nearest recording at the speed that gives its pitch, and `bend` moves that speed.
 * A new note replaces the one sounding with a short crossfade. The silence before each
 * recording speaks is skipped, so a note sounds at its time.
 */
export class SlidingSampler extends Instrument {
    /**
     * @param {object} urls     map from note name to file name, e.g. { C4: 'C4.mp3' }.
     * @param {string} baseUrl  prefix for every file name.
     * @param {object} [opts]
     * @param {number} [opts.release]  release time in seconds.
     * @param {number} [opts.volume]   in dB.
     */
    constructor(urls, baseUrl, { release = 0.2, volume = 0 } = {}) {
        super();
        this.release = release;
        this._level = 10 ** (volume / 20);
        this._samples = [];
        this._voices = new Set();   // { midi, base, source, gain, level, start, end }
        this._voice = null;         // the newest, the one that bends
        const use = bufferOf => {
            this._samples = Object.keys(urls).map(note => {
                const buffer = bufferOf(note).get();
                return { midi: Tone.Frequency(note).toMidi(), buffer, from: speaksAt(buffer) };
            });
        };
        // Sounds worked out rather than loaded come as buffers in place of file names.
        if (Object.values(urls).every(url => url instanceof Tone.ToneAudioBuffer)) { use(note => urls[note]); return; }
        this.ready = new Promise((resolve, reject) => {
            this._buffers = new Tone.ToneAudioBuffers({
                urls, baseUrl, onerror: reject,
                onload: () => { use(note => this._buffers.get(note)); resolve(); },
            });
        });
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        if (!this._samples.length) return;
        for (const voice of this._voices) this._fade(voice, time, 0.04);
        const sample = this._samples.reduce((best, s) => Math.abs(s.midi - midi) < Math.abs(best.midi - midi) ? s : best);
        const context = Tone.getContext();
        const source = context.createBufferSource(), gain = context.createGain();
        source.buffer = sample.buffer;
        source.connect(gain);
        Tone.connect(gain, this.output);
        const voice = { midi, base: sample.midi, source, gain, level: velocity * this._level, start: time, end: Infinity };
        source.playbackRate.setValueAtTime(rate(voice, midi), time);
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(voice.level, time + 0.008);
        source.onended = () => { this._voices.delete(voice); gain.disconnect(); };
        source.start(time, sample.from);
        this._voices.add(voice);
        this._voice = voice;
    }

    noteOff(midi, time = Tone.now()) {
        for (const voice of this._voices) if (voice.midi === midi) this._fade(voice, time, this.release);
    }

    releaseAll() { for (const voice of this._voices) this._fade(voice, Tone.now(), this.release); }

    bend(midi, toMidi, time = Tone.now(), seconds = 0.1) {
        const voice = this._voice;
        if (!voice) return;
        const speed = voice.source.playbackRate;
        speed.setValueAtTime(rate(voice, midi), time);
        speed.exponentialRampToValueAtTime(rate(voice, toMidi), time + seconds);
    }

    /** Fades a voice out from `time`, unless it already ends sooner. */
    _fade(voice, time, seconds) {
        if (voice.end <= time) return;
        voice.end = time;
        // Not started yet: it never sounds.
        if (time <= voice.start) { voice.source.stop(time); return; }
        const { gain } = voice.gain;
        gain.cancelScheduledValues(time);
        gain.setValueAtTime(voice.level, time);
        gain.linearRampToValueAtTime(0, time + seconds);
        voice.source.stop(time + seconds);
    }

    dispose() { this.releaseAll(); this._buffers?.dispose(); super.dispose(); }
}

/**
 * Recordings that sound for as long as a note is held, for drones: the steady part of each is
 * evened out in loudness and looped with a crossfade (`loopSteady`). A note struck again before
 * it has faded carries on without a new attack, so a drone can run on from bar to bar.
 */
export class DroneSampler extends Instrument {
    /** The same arguments as SlidingSampler. */
    constructor(urls, baseUrl, { release = 0.6, volume = 0 } = {}) {
        super();
        this.release = release;
        this._level = 10 ** (volume / 20);
        this._samples = [];
        this._voices = new Map();   // midi → { source, gain, level, end }
        this.ready = new Promise((resolve, reject) => {
            this._buffers = new Tone.ToneAudioBuffers({
                urls, baseUrl, onerror: reject,
                onload: () => {
                    this._samples = Object.keys(urls).map(note => ({ midi: Tone.Frequency(note).toMidi(), ...loopSteady(this._buffers.get(note).get()) }));
                    resolve();
                },
            });
        });
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        if (!this._samples.length) return;
        const level = velocity * this._level, sounding = this._voices.get(midi);
        if (sounding && time <= sounding.end + 0.05) {
            const { gain } = sounding.gain;
            gain.cancelScheduledValues(Math.min(time, sounding.end));
            gain.setTargetAtTime(level, time, 0.05);
            // Far enough away to be never, until the next noteOff.
            sounding.source.stop(time + 3600);
            Object.assign(sounding, { level, end: Infinity });
            return;
        }
        const sample = this._samples.reduce((best, s) => Math.abs(s.midi - midi) < Math.abs(best.midi - midi) ? s : best);
        const context = Tone.getContext(), source = context.createBufferSource(), gain = context.createGain();
        Object.assign(source, { buffer: sample.buffer, loop: true, loopStart: sample.loopStart, loopEnd: sample.loopEnd });
        source.playbackRate.value = rate({ base: sample.midi }, midi);
        source.connect(gain);
        Tone.connect(gain, this.output);
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(level, time + 0.03);
        const voice = { source, gain, level, end: Infinity };
        source.onended = () => { if (this._voices.get(midi) === voice) this._voices.delete(midi); gain.disconnect(); };
        source.start(time, sample.from);
        this._voices.set(midi, voice);
    }

    noteOff(midi, time = Tone.now()) {
        const voice = this._voices.get(midi);
        if (!voice || voice.end <= time) return;
        const { gain } = voice.gain;
        voice.end = time;
        gain.cancelScheduledValues(time);
        gain.setTargetAtTime(0, time, this.release / 4);
        voice.source.stop(time + 1.5 * this.release);
    }

    releaseAll() { for (const midi of this._voices.keys()) this.noteOff(midi); }
    dispose() { this.releaseAll(); this._buffers.dispose(); super.dispose(); }
}

/**
 * A recording made ready to loop: `{ buffer, from, loopStart, loopEnd }` (seconds), `from` where it
 * starts to sound. From the attack on, its loudness is held level. The end of the steady part fades into
 * what comes just before the loop's start, the length chosen so that the two waves line up.
 */
function loopSteady(recording) {
    const x = recording.getChannelData(0), sr = recording.sampleRate, hop = Math.round(sr / 20), half = 2 * hop;
    const loud = Array.from({ length: Math.floor(x.length / hop) }, (_, i) => {
        let sum = 0, n = 0;
        for (let k = Math.max(0, i * hop - half); k < Math.min(x.length, i * hop + half); k++, n++) sum += x[k] * x[k];
        return Math.sqrt(sum / n);
    });
    // The steady part: from the first moment to the last that is at least 0.7 of the loudest.
    const most = Math.max(...loud), steady = v => v >= 0.7 * most;
    const s0 = loud.findIndex(steady), s1 = loud.length - 1 - [...loud].reverse().findIndex(steady);
    const mean = loud.slice(s0, s1 + 1).reduce((a, b) => a + b, 0) / (s1 - s0 + 1);
    const y = Float32Array.from(x, (v, i) => {
        const at = Math.max(s0, Math.min(s1, i / hop)), k = Math.floor(at), t = at - k;
        return v * mean / (loud[k] * (1 - t) + loud[Math.min(k + 1, s1)] * t);
    });
    const start = s0 * hop, fade = Math.round(Math.min(sr, (s1 - s0) * hop / 3)), a = start + fade;
    const alike = b => {
        let ab = 0, aa = 0, bb = 0;
        for (let i = 0; i < fade; i += 7) { const p = y[a - fade + i], q = y[b - fade + i]; ab += p * q; aa += p * p; bb += q * q; }
        return ab / Math.sqrt(aa * bb);
    };
    // Within a little more than one period of the lowest notes.
    let b = s1 * hop, best = -1;
    for (let k = 0; k < sr / 40; k += 3) { const r = alike(s1 * hop - k); if (r > best) { best = r; b = s1 * hop - k; } }
    for (let i = 0; i < fade; i++) {
        const into = i / fade, out = 1 - into;
        y[b - fade + i] = (y[b - fade + i] * out + y[a - fade + i] * into) / Math.sqrt(out * out + into * into + 2 * Math.max(0, best) * out * into);
    }
    return { buffer: Tone.ToneAudioBuffer.fromArray(y.subarray(0, b)).get(), from: speaksAt(recording), loopStart: a / sr, loopEnd: b / sr };
}

/** The playback speed that sounds `midi` on a voice recorded at `base`. */
const rate = ({ base }, midi) => 2 ** ((midi - base) / 12);

/** Where a recording starts to sound (a tenth of its peak), in seconds. */
function speaksAt(buffer) {
    const data = buffer.getChannelData(0);
    let peak = 0;
    for (const x of data) peak = Math.max(peak, Math.abs(x));
    return Math.max(0, data.findIndex(x => Math.abs(x) > peak * 0.1) / buffer.sampleRate - 0.005);
}

/**
 * A synthesized drum kit: kick, snare, clap, hat, open hat, tom, and crash. It is
 * played from pads, one per piece (`pads`). Each piece also sits on a white key, the
 * same in every octave (C to B in that order). A rim click (a stick on the snare's
 * rim, the side stick) sits on C♯, as in General MIDI, for rhythm patterns and the
 * pulse; it has no pad, and the other black keys are silent. Every piece is a
 * one-shot, so noteOff does nothing. `DRUM_NOTES` names each piece's note.
 */
export class DrumKit extends Instrument {
    constructor() {
        super();
        const out = this.output;
        this.kick = new Tone.MembraneSynth({
            pitchDecay: 0.05, octaves: 6,
            envelope: { attack: 0.001, decay: 0.4, sustain: 0, release: 0.1 },
        }).connect(out);
        this.snareNoise = new Tone.NoiseSynth({
            noise: { type: 'white' },
            envelope: { attack: 0.001, decay: 0.18, sustain: 0 },
            volume: -8,
        }).connect(out);
        this.snareBody = new Tone.MembraneSynth({
            pitchDecay: 0.02, octaves: 2,
            envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.05 },
            volume: -10,
        }).connect(out);
        this.clap = new Tone.NoiseSynth({
            noise: { type: 'pink' },
            envelope: { attack: 0.004, decay: 0.12, sustain: 0 },
            volume: -6,
        }).connect(out);
        this.toms = new PolySynth(Tone.MembraneSynth, {
            pitchDecay: 0.08, octaves: 2,
            envelope: { attack: 0.001, decay: 0.5, sustain: 0, release: 0.2 },
        }).connect(out);
        this.toms.volume.value = -4;
        // One synth for both hats, so a closed hat cuts off an open one (a choke).
        this.hat = new Tone.MetalSynth({
            harmonicity: 5.1, modulationIndex: 32, resonance: 4000, octaves: 1.5,
            envelope: { attack: 0.001, decay: 0.05, release: 0.01 },
            volume: -20,
        }).connect(out);
        this.crash = new Tone.MetalSynth({
            harmonicity: 5.1, modulationIndex: 40, resonance: 5000, octaves: 1.5,
            envelope: { attack: 0.001, decay: 1.4, release: 0.6 },
            volume: -22,
        }).connect(out);
        // A short, high, woody click.
        this.rim = new Tone.MembraneSynth({
            pitchDecay: 0.008, octaves: 2,
            envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 },
            volume: -4,
        }).connect(out);

        const hit = (synth, note, dur) => (t, v) => synth.triggerAttackRelease(note, dur, t, v);
        const hat = decay => (t, v) => {
            this.hat.envelope.decay = decay;
            this.hat.triggerAttackRelease(300, decay, t, v);
        };
        this._pieces = {
            0:  { label: 'Kick',  play: hit(this.kick, 'C1', 0.4) },
            2:  { label: 'Snare', play: (t, v) => {
                      this.snareNoise.triggerAttackRelease(0.18, t, v);
                      this.snareBody.triggerAttackRelease('G2', 0.12, t, v);
                  } },
            4:  { label: 'Clap',  play: (t, v) => this.clap.triggerAttackRelease(0.12, t, v) },
            5:  { label: 'Hat',   play: hat(0.05) },
            7:  { label: 'Open',  play: hat(0.4) },
            9:  { label: 'Tom',   play: hit(this.toms, 'C2', 0.5) },
            11: { label: 'Crash', play: hit(this.crash, 300, 1.4) },
            1:  { label: 'Rim',   play: hit(this.rim, 'A4', 0.05), padless: true },
        };
        // One pad per piece on a white key, in kit order. Each plays the piece's note in octave 4.
        this.pads = Object.entries(this._pieces)
            .filter(([, piece]) => !piece.padless)
            .map(([pc, piece]) => ({ label: piece.label, midi: 60 + Number(pc) }));
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        const pc = ((midi % 12) + 12) % 12;
        if (!this._pieces[pc]) return;
        // Each piece is one voice (both hats share one), and Tone refuses a hit that is not
        // later than one already scheduled (a sequence stopped and started again within its
        // look-ahead), which would stop the sequencer; such a hit comes just after the
        // scheduled one instead. Tone moves a late hit to the present, so what is kept is no earlier
        // than that: two late ones would otherwise land on the same instant.
        const voice = pc === 7 ? 5 : pc;
        this._last ??= {};
        time = Math.max(time, (this._last[voice] ?? -1) + 0.001);
        this._pieces[pc].play(time, velocity);
        this._last[voice] = Math.max(time, Tone.getContext().currentTime);
    }

    dispose() {
        [this.kick, this.snareNoise, this.snareBody, this.clap, this.toms, this.hat, this.crash, this.rim]
            .forEach(node => node.dispose());
        super.dispose();
    }
}

/** The note of each drum kit piece, in octave 4 (any octave plays the same piece). */
export const DRUM_NOTES = { kick: 60, rim: 61, snare: 62, ride: 63, clap: 64, hat: 65, open: 67, tom: 69, crash: 71 };

/**
 * A held noise source. Noise has no pitch, so it is played from a single pad; any
 * note plays the same sound, which lasts while any is held.
 */
export class NoiseInstrument extends Instrument {
    /** @param {'white'|'pink'|'brown'} [type] */
    constructor(type = 'white', { volume = -10 } = {}) {
        super();
        this.synth = new Tone.NoiseSynth({
            noise: { type },
            envelope: { attack: 0.005, decay: 0.1, sustain: 1, release: 0.3 },
            volume,
        }).connect(this.output);
        this._held = new Set();
        this.pads = [{ label: 'Play', midi: 60 }];
    }

    noteOn(midi, velocity = 0.8) {
        if (this._held.size === 0) this.synth.triggerAttack(Tone.now(), velocity);
        this._held.add(midi);
    }
    noteOff(midi) {
        this._held.delete(midi);
        if (this._held.size === 0) this.synth.triggerRelease(Tone.now());
    }
    releaseAll() { this._held.clear(); this.synth.triggerRelease(Tone.now()); }
    dispose() { this.synth.dispose(); super.dispose(); }
}

/**
 * One impact built from layers, the way a film or game sound is: a low thump (a sine
 * whose pitch drops fast, felt more than heard), a crack (a very short burst of bright
 * noise, the attack that says "hard"), a ring (a short metallic clang, the body), and a
 * tail (dark noise fading slowly into a long reverb, the space). Each layer in
 * `layers` (`{ id, label, gain }`) has its own level; 0 silences it. Played from one
 * pad.
 */
export class LayeredHit extends Instrument {
    constructor() {
        super();
        const layer = (id, label) => ({ id, label, gain: new Tone.Gain(1).connect(this.output) });
        this.layers = [layer('thump', 'Thump'), layer('crack', 'Crack'), layer('ring', 'Ring'), layer('tail', 'Tail')];
        const [thump, crack, ring, tail] = this.layers;
        this._thump = new Tone.MembraneSynth({ pitchDecay: 0.08, octaves: 6,
            envelope: { attack: 0.001, decay: 0.7, sustain: 0, release: 0.2 }, volume: 0 }).connect(thump.gain);
        this._crackFilter = new Tone.Filter(2500, 'highpass').connect(crack.gain);
        this._crack = new Tone.NoiseSynth({ noise: { type: 'white' },
            envelope: { attack: 0.001, decay: 0.06, sustain: 0, release: 0.02 }, volume: -2 }).connect(this._crackFilter);
        this._ring = new Tone.MetalSynth({ harmonicity: 3.1, modulationIndex: 16, resonance: 3000, octaves: 1,
            envelope: { attack: 0.001, decay: 0.5, release: 0.3 }, volume: -16 }).connect(ring.gain);
        this._reverb = new Tone.Reverb({ decay: 5, wet: 1 }).connect(tail.gain);
        this._tailFilter = new Tone.Filter(700, 'lowpass').connect(this._reverb);
        this._tail = new Tone.NoiseSynth({ noise: { type: 'pink' },
            envelope: { attack: 0.005, decay: 1.5, sustain: 0, release: 0.5 }, volume: -4 }).connect(this._tailFilter);
        this.ready = this._reverb.ready;
        // The Mix pad plays every layer; the pads after it play one layer each.
        this.pads = [{ label: 'Mix', midi: 60 }, ...this.layers.map((l, i) => ({ label: l.label, midi: 61 + i }))];
        this._triggers = [
            (time, velocity) => this._thump.triggerAttackRelease('G1', 0.5, time, velocity),
            (time, velocity) => this._crack.triggerAttackRelease(0.06, time, velocity),
            (time, velocity) => this._ring.triggerAttackRelease(200, 0.4, time, velocity),
            (time, velocity) => this._tail.triggerAttackRelease(1.5, time, velocity),
        ];
    }

    /** MIDI 60 (the Mix pad) plays all four layers; 61 to 64 play one layer alone. */
    noteOn(midi, velocity = 0.9, time = Tone.now()) {
        const solo = this._triggers[midi - 61];
        if (solo) solo(time, velocity);
        else this._triggers.forEach(trigger => trigger(time, velocity));
    }

    dispose() {
        [this._thump, this._crack, this._crackFilter, this._ring, this._reverb, this._tailFilter, this._tail]
            .forEach(node => node.dispose());
        this.layers.forEach(l => l.gain.dispose());
        super.dispose();
    }
}

/** Salamander Grand Piano samples, recorded every minor third, hosted by Tone.js. */
/**
 * Orchestral and guitar samples from the tonejs-instruments library by Nicholas
 * Brosowsky (samples from VSCO 2 Community Edition, the University of Iowa
 * Electronic Music Studios, and Freesound; CC BY 3.0). Each list is a subset of the
 * recorded notes, at least three semitones apart; the Sampler repitches in between.
 * File names spell sharps with "s" (F#3 → Fs3.mp3).
 */
const TONEJS_INSTRUMENTS_BASE = 'https://nbrosowsky.github.io/tonejs-instruments/samples/';
const TONEJS_INSTRUMENTS = {
    'violin':          ['A3', 'C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'],
    'cello':           ['C2', 'D#2', 'G2', 'A#2', 'C#3', 'E3', 'G3', 'A#3', 'C#4', 'E4', 'G4', 'B4'],
    'flute':           ['C4', 'E4', 'A4', 'C5', 'E5', 'A5', 'C6', 'E6', 'A6', 'C7'],
    'clarinet':        ['D3', 'F3', 'A#3', 'D4', 'F4', 'A#4', 'D5', 'F5', 'A#5', 'D6', 'F#6'],
    'trumpet':         ['F3', 'A3', 'C4', 'D#4', 'G4', 'A#4', 'D5', 'F5', 'A5', 'C6'],
    'guitar-acoustic': ['D2', 'F2', 'G#2', 'B2', 'D3', 'F3', 'G#3', 'B3', 'D4', 'F4', 'G#4', 'B4', 'D5'],
    'bass-electric':   ['E1', 'G1', 'A#1', 'C#2', 'E2', 'G2', 'A#2', 'C#3', 'E3', 'G3', 'A#3', 'C#4', 'E4', 'G4'],
    'organ':           ['C1', 'D#1', 'F#1', 'A1', 'C2', 'D#2', 'F#2', 'A2', 'C3', 'D#3', 'F#3', 'A3', 'C4', 'D#4', 'F#4', 'A4', 'C5', 'D#5', 'F#5', 'A5', 'C6'],
    'harmonium':       ['C2', 'D#2', 'F#2', 'A2', 'C3', 'D#3', 'F#3', 'A3', 'C4', 'D#4', 'G4', 'A#4', 'C#5'],
    'guitar-electric': ['C#2', 'E2', 'A2', 'C3', 'D#3', 'F#3', 'A3', 'C4', 'D#4', 'F#4', 'A4', 'C5', 'D#5', 'F#5', 'A5', 'C6'],
    'guitar-nylon':    ['B1', 'D2', 'F#2', 'A2', 'C#3', 'E3', 'G3', 'B3', 'D#4', 'F#4', 'A4', 'C#5', 'E5', 'G5', 'A#5'],
    'harp':            ['E1', 'G1', 'B1', 'D2', 'F2', 'A2', 'C3', 'E3', 'G3', 'B3', 'D4', 'F4', 'A4', 'C5', 'E5', 'G5', 'B5', 'D6', 'F6', 'A6', 'D7', 'F7'],
    'xylophone':       ['G4', 'C5', 'G5', 'C6', 'G6', 'C7', 'G7', 'C8'],
    'saxophone':       ['C#3', 'E3', 'G3', 'A#3', 'C#4', 'E4', 'G4', 'A#4', 'C#5', 'E5', 'G5'],
    'french-horn':     ['A1', 'C2', 'D#2', 'G2', 'D3', 'F3', 'A3', 'C4', 'D5', 'F5'],
    'trombone':        ['A#1', 'C#2', 'F2', 'G#2', 'C3', 'D#3', 'G#3', 'C4', 'D#4'],
    'tuba':            ['F1', 'A#1', 'D#2', 'A#2', 'D3', 'F3', 'A#3', 'D4'],
    'bassoon':         ['G2', 'C3', 'G3', 'C4', 'E4', 'G4', 'C5'],
    'contrabass':      ['F#1', 'A#1', 'D2', 'F#2', 'A2', 'C#3', 'E3', 'G#3', 'B3'],
};
function tonejsInstrument(name, opts, Kind = SampledInstrument, notes = TONEJS_INSTRUMENTS[name]) {
    const urls = Object.fromEntries(
        notes.map(note => [note, `${note.replace('#', 's')}.mp3`]));
    return new Kind(urls, `${TONEJS_INSTRUMENTS_BASE}${name}/`, opts);
}

const buffer = signal => Tone.ToneAudioBuffer.fromArray(signal);
/** Lets the page draw between notes that take a moment to work out. */
const breathe = () => new Promise(resolve => setTimeout(resolve, 0));
/** Rendered notes by preset, so two instruments of one kind work them out once. */
const rendered = new Map();

/**
 * An instrument whose notes are worked out from a model (models.js) when it is created, one
 * every few semitones, and then played like samples: `render(sampleRate, frequency)` gives a
 * note as a Float32Array. With `slides`, it has one voice whose pitch can move (SlidingSampler).
 */
export class ModeledInstrument extends Instrument {
    constructor(id, render, { low = 48, high = 84, every = 4, slides = false, ...opts } = {}) {
        super();
        if (!rendered.has(id)) {
            rendered.set(id, (async () => {
                const { sampleRate } = Tone.getContext(), notes = {};
                for (let midi = low; midi <= high; midi += every) {
                    await breathe();
                    notes[midiToNote(midi)] = buffer(render(sampleRate, midiToFrequency(midi)));
                }
                return notes;
            })());
        }
        this.ready = rendered.get(id).then(async notes => {
            const player = new (slides ? SlidingSampler : SampledInstrument)(notes, '', opts).connect(this.output);
            await player.ready;
            this._player = player;
        });
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) { this._player?.noteOn(midi, velocity, time); }
    noteOff(midi, time = Tone.now()) { this._player?.noteOff(midi, time); }
    releaseAll() { this._player?.releaseAll(); }
    bend(...args) { this._player?.bend(...args); }
    dispose() { this._player?.dispose(); super.dispose(); }
}

/**
 * A kit of one-shot sounds worked out from models, on the notes of DrumKit (or any others), so
 * it can take the kit's place in a pattern. `pieces` maps a pitch class to
 * `render(sampleRate, hard)`; with `layers`, each is worked out at several strengths, and a hit
 * plays the one nearest its velocity, so a harder hit is brighter as well as louder.
 */
export class ModeledKit extends Instrument {
    constructor(id, pieces, { layers = [0.6], volume = 0 } = {}) {
        super();
        this._level = 10 ** (volume / 20);
        this._layers = layers;
        this._playing = new Set();
        if (!rendered.has(id)) {
            rendered.set(id, (async () => {
                const { sampleRate } = Tone.getContext(), out = {};
                for (const [pc, render] of Object.entries(pieces)) {
                    await breathe();
                    out[pc] = layers.map(hard => buffer(render(sampleRate, hard)).get());
                }
                return out;
            })());
        }
        this.ready = rendered.get(id).then(out => { this._pieces = out; });
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        const piece = this._pieces?.[((midi % 12) + 12) % 12];
        if (!piece) return;
        const nearest = this._layers.reduce((best, hard, i) => (Math.abs(hard - velocity) < Math.abs(this._layers[best] - velocity) ? i : best), 0);
        const context = Tone.getContext(), source = context.createBufferSource(), gain = context.createGain();
        source.buffer = piece[nearest];
        gain.gain.value = velocity * this._level;
        source.connect(gain);
        Tone.connect(gain, this.output);
        source.onended = () => { this._playing.delete(source); gain.disconnect(); };
        source.start(Math.max(time, context.currentTime));
        this._playing.add(source);
    }

    releaseAll() { for (const source of this._playing) source.stop(); }
}

/** Percussion worked out so far, by context rate, sound, and strength: DrumRacks share it. */
const percussion = new Map();

/**
 * Plays the sounds of percussion.js, each on a note of its own (`findPercussion(id).midi`), and
 * works each out when it is first needed, which takes a few milliseconds (`prepare(ids)` does it
 * ahead). A sound that changes with the stroke has three strengths, and a hit plays the nearest.
 * Sounds with the same `choke` cut each other off. With `groups` (names from PERCUSSION_GROUPS),
 * it has a pad for each sound in them.
 */
export class DrumRack extends Instrument {
    constructor({ groups = [], volume = 3 } = {}) {
        super();
        this._level = 10 ** (volume / 20);
        this._playing = new Set();
        this.pads = PERCUSSION.filter(sound => groups.includes(sound.group)).map(({ label, midi }) => ({ label, midi }));
        this.prepare(this.pads.map(({ midi }) => PERCUSSION[midi].id));
    }

    prepare(ids) { for (const id of ids) for (const hard of STRENGTHS) this._buffer(findPercussion(id), hard); }

    _buffer(sound, velocity) {
        // A stroke that changes nothing but the loudness needs working out once.
        const hard = sound.render.length < 2 ? STRENGTHS[1] : STRENGTHS.reduce((a, b) => (Math.abs(b - velocity) < Math.abs(a - velocity) ? b : a));
        const { sampleRate } = Tone.getContext(), key = `${sampleRate} ${sound.id} ${hard}`;
        if (!percussion.has(key)) percussion.set(key, buffer(renderPercussion(sound, sampleRate, hard)).get());
        return percussion.get(key);
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        const sound = PERCUSSION[midi];
        if (!sound || velocity <= 0) return;
        const context = Tone.getContext(), source = context.createBufferSource(), gain = context.createGain();
        const at = Math.max(time, context.currentTime);
        if (sound.choke) for (const hit of this._playing) if (hit.choke === sound.choke && hit.at < at) this._end(hit, at);
        source.buffer = this._buffer(sound, velocity);
        gain.gain.value = velocity * this._level;
        source.connect(gain);
        Tone.connect(gain, this.output);
        const hit = { midi, choke: sound.choke, at, source, gain, level: gain.gain.value };
        source.onended = () => { this._playing.delete(hit); gain.disconnect(); };
        source.start(at);
        this._playing.add(hit);
    }

    /** Fades a hit out in a hundredth of a second from `time`; one that has not begun stays silent. */
    _end(hit, time) {
        const at = Math.max(time, hit.at);
        hit.gain.gain.setValueAtTime(hit.level, at);
        hit.gain.gain.linearRampToValueAtTime(0, at + 0.01);
        hit.source.stop(at + 0.012);
    }

    /** Takes back the hits of a sound that are still to come at `time`; the others ring out. */
    cut(midi, time = Tone.now()) { for (const hit of this._playing) if (hit.midi === midi && hit.at >= time) this._drop(hit); }
    _drop(hit) { hit.gain.disconnect(); hit.source.stop(); this._playing.delete(hit); }
    releaseAll() { for (const hit of this._playing) this._end(hit, Tone.now()); }
    dispose() { for (const hit of [...this._playing]) this._drop(hit); super.dispose(); }
}
const STRENGTHS = [0.3, 0.65, 1];

/** Recordings the demos of Transforming Sound work on, as files of the site and of Tone.js's examples. */
const RECORDINGS_BASE = new URL('../../demos/sound-maker/samples/', import.meta.url).href;
export const RECORDINGS = [
    ...Object.entries({
        guitar: 'Bossa nova guitar', eguitar: 'Guitar chord', strings: 'String quartet', choir: 'Choir', voice: 'Voice', nightingale: 'Nightingale',
        djembe: 'Djembe', gong: 'Gong', glass: 'Glass', bowed: 'Piano strings', bottle: 'Blown bottle', drops: 'Water drops', gravel: 'Gravel', vinyl: 'Vinyl noise',
    }).map(([file, label]) => ({ label, url: `${RECORDINGS_BASE}${file}.mp3` })),
    ...Object.entries({
        'loop/chords': 'Chords', 'drum-samples/breakbeat': 'Drum break', 'berklee/femalevoices_aa2_A3': 'Sung note', 'berklee/guitar_chord1': 'Strummed guitar', 'berklee/gong_1': 'Small gong',
    }).map(([file, label]) => ({ label, url: `https://tonejs.github.io/audio/${file}.mp3` })),
];

/** The RECORDINGS on pads, one each: a recording plays while its pad is held. */
export class RecordingPads extends Instrument {
    constructor({ volume = -6 } = {}) {
        super();
        this.pads = RECORDINGS.map(({ label }, i) => ({ label, midi: i }));
        this.players = RECORDINGS.map(({ url }) => new Tone.Player({ url, volume, fadeOut: 0.08 }).connect(this.output));
        this.ready = Tone.loaded();
    }

    noteOn(midi) { const player = this.players[midi]; if (player?.loaded) player.stop().start(); }
    noteOff(midi) { this.players[midi]?.stop(); }
    releaseAll() { for (const player of this.players) player.stop(); }
    dispose() { for (const player of this.players) player.dispose(); super.dispose(); }
}

/** A kit's sounds by name, on the notes of DrumKit. */
const onDrumNotes = sounds => Object.fromEntries(Object.entries(sounds).map(([name, render]) => [DRUM_NOTES[name] % 12, render]));

/** Plucked strings, worked out (`pizzicato`) every three semitones from C3 to C6 instead of recorded. */
function pizzicatoStrings(opts) {
    const { sampleRate } = Tone.getContext();
    const buffers = {};
    for (let midi = 48; midi <= 84; midi += 3) {
        buffers[midiToNote(midi)] = Tone.ToneAudioBuffer.fromArray(pizzicato({ frequency: midiToFrequency(midi), sampleRate }));
    }
    return new SampledInstrument(buffers, '', opts);
}

const SALAMANDER_BASE = 'https://tonejs.github.io/audio/salamander/';
function salamanderUrls() {
    const urls = { A0: 'A0.mp3', C8: 'C8.mp3' };
    for (let octave = 1; octave <= 7; octave++) {
        for (const [note, file] of [['C', 'C'], ['D#', 'Ds'], ['F#', 'Fs'], ['A', 'A']]) {
            urls[note + octave] = `${file}${octave}.mp3`;
        }
    }
    return urls;
}

/**
 * The URL of one recorded note: `instrument` is 'piano' (Salamander) or a name in the
 * tonejs-instruments set ('cello', 'flute' …), `file` a file name such as 'C4.mp3'.
 * For sources that play a recording directly (granular synthesis).
 */
export function sampleUrl(instrument, file) {
    return instrument === 'piano' ? `${SALAMANDER_BASE}${file}` : `${TONEJS_INSTRUMENTS_BASE}${instrument}/${file}`;
}

const ENVELOPE = { attack: 0.005, decay: 0.1, sustain: 0.8, release: 0.4 };
const waveform = (type, volume) =>
    new PolyInstrument(Tone.Synth, { oscillator: { type }, envelope: ENVELOPE }, { volume });

/**
 * Every preset a demo can offer, in menu order. `group` becomes the optgroup in an
 * instrument menu. Add a preset here, never in a demo.
 */
/**
 * Synthesizers with their parameters as data, like the effects in effects.js: each
 * engine is a Tone voice with starting options and a list of parameters a demo can
 * expose. A parameter has `key`, `label`, and `apply(synth, value)`, plus either a
 * range (`min`, `max`, `step`, `unit`, `scale`) or `options` (a list of values, for a
 * select), and its default `value`.
 *
 *   - subtractive: a bright oscillator through a resonant low-pass filter, the filter
 *     opened by its own envelope, then shaped by the amplitude envelope (ADSR).
 *   - filter: the subtractive engine's first half alone, an oscillator through a
 *     resonant low-pass filter that stays where it is set, with no envelope to speak
 *     of (the sound starts and stops at once and holds at full level).
 *   - envelope: the second half alone, a plain oscillator shaped by an ADSR envelope.
 *     Its stages are straight lines, so they can be drawn exactly (EnvelopeView).
 *   - fm: frequency modulation, one sine (the modulator) bending the pitch of another
 *     (the carrier); the ratio of their frequencies sets which partials appear and
 *     the index how strong they are.
 *   - am: amplitude modulation, one wave changing the loudness of another, which adds
 *     sidebands around each partial.
 */
const bothEnvelopes = (stage, v) => ({ envelope: { [stage]: v }, filterEnvelope: { [stage]: v } });
const SECONDS = { min: 0.005, max: 2, step: 0.005, unit: 's' };
export const SYNTH_ENGINES = [
    { id: 'subtractive', label: 'Subtractive', voice: Tone.MonoSynth, volume: -14, options: {
        oscillator: { type: 'sawtooth' },
        filter: { type: 'lowpass', rolloff: -24 },
        envelope: { attack: 0.01, decay: 0.3, sustain: 0.6, release: 0.5 },
        filterEnvelope: { attack: 0.01, decay: 0.3, sustain: 0.3, release: 0.5, baseFrequency: 2000, octaves: 3 },
    }, params: [
        { key: 'wave', label: 'Wave', options: ['sawtooth', 'square', 'triangle', 'sine'], value: 'sawtooth',
          apply: (s, v) => s.set({ oscillator: { type: v } }) },
        { key: 'cutoff', label: 'Cutoff', min: 40, max: 5000, step: 1, scale: 'log', unit: 'Hz', value: 2000,
          apply: (s, v) => s.set({ filterEnvelope: { baseFrequency: v } }) },
        { key: 'resonance', label: 'Resonance', min: 0.1, max: 15, step: 0.1, value: 2,
          apply: (s, v) => s.set({ filter: { Q: v } }) },
        { key: 'amount', label: 'Env amt', min: 0, max: 6, step: 0.1, value: 3,
          apply: (s, v) => s.set({ filterEnvelope: { octaves: v } }) },
        { key: 'attack', label: 'Attack', ...SECONDS, value: 0.01, apply: (s, v) => s.set(bothEnvelopes('attack', v)) },
        { key: 'decay', label: 'Decay', ...SECONDS, value: 0.3, apply: (s, v) => s.set(bothEnvelopes('decay', v)) },
        { key: 'sustain', label: 'Sustain', min: 0, max: 1, step: 0.01, value: 0.6,
          apply: (s, v) => s.set({ envelope: { sustain: v } }) },
        { key: 'release', label: 'Release', ...SECONDS, max: 4, value: 0.5, apply: (s, v) => s.set(bothEnvelopes('release', v)) },
    ] },
    { id: 'filter', label: 'Filter', voice: Tone.MonoSynth, volume: -14, options: {
        oscillator: { type: 'sawtooth' },
        filter: { type: 'lowpass', rolloff: -24 },
        envelope: { attack: 0.02, decay: 0, sustain: 1, release: 0.05 },
        // Zero octaves: the envelope never moves the cutoff.
        filterEnvelope: { attack: 0, decay: 0, sustain: 1, release: 0, baseFrequency: 10000, octaves: 0 },
    }, params: [
        { key: 'wave', label: 'Wave', options: ['sawtooth', 'square', 'triangle', 'sine'], value: 'sawtooth',
          apply: (s, v) => s.set({ oscillator: { type: v } }) },
        { key: 'cutoff', label: 'Cutoff', min: 40, max: 10000, step: 1, scale: 'log', unit: 'Hz', value: 10000,
          apply: (s, v) => s.set({ filterEnvelope: { baseFrequency: v } }) },
        { key: 'resonance', label: 'Resonance', min: 0.1, max: 15, step: 0.1, value: 1,
          apply: (s, v) => s.set({ filter: { Q: v } }) },
    ] },
    { id: 'envelope', label: 'Envelope', voice: Tone.Synth, volume: -12, options: {
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.01, decay: 0.3, sustain: 0.6, release: 0.5,
            attackCurve: 'linear', decayCurve: 'linear', releaseCurve: 'linear' },
    }, params: [
        { key: 'wave', label: 'Wave', options: ['sawtooth', 'square', 'triangle', 'sine'], value: 'sawtooth',
          apply: (s, v) => s.set({ oscillator: { type: v } }) },
        { key: 'attack', label: 'Attack', ...SECONDS, value: 0.01, apply: (s, v) => s.set({ envelope: { attack: v } }) },
        { key: 'decay', label: 'Decay', ...SECONDS, value: 0.3, apply: (s, v) => s.set({ envelope: { decay: v } }) },
        { key: 'sustain', label: 'Sustain', min: 0, max: 1, step: 0.01, value: 0.6,
          apply: (s, v) => s.set({ envelope: { sustain: v } }) },
        { key: 'release', label: 'Release', ...SECONDS, value: 0.5, apply: (s, v) => s.set({ envelope: { release: v } }) },
    ] },
    { id: 'fm', label: 'FM', voice: Tone.FMSynth, volume: -12, options: {
        harmonicity: 2, modulationIndex: 10,
        envelope: { attack: 0.01, decay: 0.3, sustain: 0.5, release: 0.8 },
        modulationEnvelope: { attack: 0.01, decay: 0.3, sustain: 0.3, release: 0.8 },
    }, params: [
        { key: 'ratio', label: 'Ratio', min: 0.5, max: 8, step: 0.5, value: 2, apply: (s, v) => s.set({ harmonicity: v }) },
        { key: 'index', label: 'Index', min: 0, max: 40, step: 0.5, value: 10, apply: (s, v) => s.set({ modulationIndex: v }) },
        { key: 'modDecay', label: 'Mod decay', ...SECONDS, value: 0.3, apply: (s, v) => s.set({ modulationEnvelope: { decay: v } }) },
        { key: 'attack', label: 'Attack', ...SECONDS, value: 0.01, apply: (s, v) => s.set({ envelope: { attack: v } }) },
        { key: 'release', label: 'Release', ...SECONDS, max: 4, value: 0.8, apply: (s, v) => s.set({ envelope: { release: v } }) },
    ] },
    { id: 'am', label: 'AM', voice: Tone.AMSynth, volume: -10, options: {
        harmonicity: 2,
        envelope: { attack: 0.01, decay: 0.3, sustain: 0.6, release: 0.8 },
    }, params: [
        { key: 'ratio', label: 'Ratio', min: 0.25, max: 8, step: 0.25, value: 2, apply: (s, v) => s.set({ harmonicity: v }) },
        { key: 'attack', label: 'Attack', ...SECONDS, value: 0.01, apply: (s, v) => s.set({ envelope: { attack: v } }) },
        { key: 'release', label: 'Release', ...SECONDS, max: 4, value: 0.8, apply: (s, v) => s.set({ envelope: { release: v } }) },
    ] },
];

/** A level on its way from `from` to `to`, `t` seconds in, as Tone's exponential stages move. */
function approach(from, to, t, seconds) {
    const at = s => to + (from - to) * Math.exp(-s * Math.log(200) / Math.log(seconds + 1));
    const bend = 0.9 * seconds;     // the last tenth is a straight line
    if (t >= seconds) return to;
    return t < bend ? at(t) : at(bend) + (to - at(bend)) * (t - bend) / (seconds - bend);
}

/**
 * The level (0-1) of an envelope as Tone's synths play it, `t` seconds after the note starts: a
 * straight attack, then a decay and a release that slow down. The note is let go after `hold`
 * seconds, from whatever level it has reached.
 */
export function synthEnvelopeLevel(t, { attack, decay, sustain, release }, hold = Infinity) {
    const held = s => (s < attack ? s / attack : approach(1, sustain, s - attack, decay));
    if (t < 0) return 0;
    return t < hold ? held(t) : approach(held(hold), 0, t - hold, release);
}

/**
 * A synth from SYNTH_ENGINES, with `set(key, value)` and `get(key)` for its parameters. `played`
 * is the latest note (`{ midi, on, off }`, times on the audio clock, `off` null while it is held),
 * or null, for a view to follow.
 */
export class SynthEngine extends PolyInstrument {
    constructor(id) {
        const def = SYNTH_ENGINES.find(d => d.id === id);
        if (!def) throw new Error(`Unknown synth engine: ${id}`);
        super(def.voice, def.options, { volume: def.volume });
        this.def = def;
        this.values = {};
        this.played = null;
        for (const param of def.params) this.set(param.key, param.value);
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        super.noteOn(midi, velocity, time);
        this.played = { midi, on: time, off: null };
    }

    noteOff(midi, time = Tone.now()) {
        super.noteOff(midi, time);
        if (this.played?.midi === midi) this.played.off ??= time;
    }

    releaseAll() {
        super.releaseAll();
        if (this.played) this.played.off ??= Tone.now();
    }

    /** The four stages of the amplitude envelope. */
    get envelope() { return { attack: this.get('attack'), decay: this.get('decay'), sustain: this.get('sustain'), release: this.get('release') }; }

    /** Where the envelope has moved the `subtractive` engine's filter at `time`, in Hz. */
    cutoffAt(time) {
        const base = this.get('cutoff'), { played } = this;
        if (!played) return base;
        const { sustain } = this.def.options.filterEnvelope;
        const level = synthEnvelopeLevel(time - played.on, { ...this.envelope, sustain }, (played.off ?? Infinity) - played.on);
        // Tone squares the level, so the filter falls faster than the sound does.
        return base * (1 + (2 ** this.get('amount') - 1) * level ** 2);
    }

    get(key) { return this.values[key]; }

    set(key, value) {
        const param = this.def.params.find(p => p.key === key);
        if (!param) throw new Error(`Unknown parameter: ${this.def.id}.${key}`);
        this.values[key] = value;
        param.apply(this.synth, value);
    }
}

/**
 * One note of an instrument held for as long as it plays, with the start/stop/playing
 * contract of a continuous source, so wirePlayButton can sound a steady tone.
 */
export class HeldNote {
    constructor(instrument, midi) {
        this.instrument = instrument;
        this.midi = midi;
        this._playing = false;
    }

    get playing() { return this._playing; }
    start() { if (!this._playing) this.instrument.noteOn(this.midi); this._playing = true; }
    stop() { if (this._playing) this.instrument.noteOff(this.midi); this._playing = false; }
}

export const INSTRUMENTS = [
    { id: 'sine',     label: 'Sine',     group: 'Waveforms', create: () => waveform('sine', 0) },
    { id: 'triangle', label: 'Triangle', group: 'Waveforms', create: () => waveform('triangle', -2) },
    { id: 'square',   label: 'Square',   group: 'Waveforms', create: () => waveform('square', -12) },
    { id: 'sawtooth', label: 'Sawtooth', group: 'Waveforms', create: () => waveform('sawtooth', -10) },
    { id: 'fm', label: 'FM synth', group: 'Synths', create: () => new PolyInstrument(Tone.FMSynth, {
        harmonicity: 3, modulationIndex: 10,
        envelope: { attack: 0.01, decay: 0.3, sustain: 0.3, release: 1 },
        modulationEnvelope: { attack: 0.01, decay: 0.5, sustain: 0.2, release: 1 },
    }, { volume: -6 }) },
    { id: 'am', label: 'AM synth', group: 'Synths', create: () => new PolyInstrument(Tone.AMSynth, {
        harmonicity: 2,
        envelope: { attack: 0.01, decay: 0.2, sustain: 0.6, release: 0.8 },
    }, { volume: -4 }) },
    // An electric piano in the manner of FM tine pianos: a sine modulating a sine at the
    // same frequency, the modulation fading fast so each note starts with a bell-like
    // bite and settles into a warm tone. Used for the backing in the jazz demos.
    { id: 'epiano', label: 'Electric piano', group: 'Synths', create: () => new PolyInstrument(Tone.FMSynth, {
        harmonicity: 1, modulationIndex: 4,
        oscillator: { type: 'sine' }, modulation: { type: 'sine' },
        envelope: { attack: 0.002, decay: 1.6, sustain: 0.25, release: 0.8 },
        modulationEnvelope: { attack: 0.002, decay: 0.35, sustain: 0.05, release: 0.5 },
    }, { volume: -8 }) },
    // The same tine piano with a stronger, longer bite, louder for backing a band.
    { id: 'epiano-bright', label: 'Electric piano (bright)', group: 'Synths', create: () => new PolyInstrument(Tone.FMSynth, {
        harmonicity: 1, modulationIndex: 9,
        oscillator: { type: 'sine' }, modulation: { type: 'sine' },
        envelope: { attack: 0.002, decay: 2, sustain: 0.35, release: 0.8 },
        modulationEnvelope: { attack: 0.002, decay: 0.6, sustain: 0.1, release: 0.5 },
    }, { volume: -4 }) },
    // A drawbar organ: the fundamental and a few harmonics at fixed levels, sounding at
    // full level for as long as the key is held and stopping at once.
    { id: 'organ-synth', label: 'Drawbar organ', group: 'Synths', create: () => new PolyInstrument(Tone.Synth, {
        oscillator: { type: 'custom', partials: [1, 0.8, 0.6, 0.5, 0, 0.3, 0, 0.3] },
        envelope: { attack: 0.005, decay: 0, sustain: 1, release: 0.06 },
    }, { volume: -16 }) },
    // A soft pad: detuned saws with a slow attack and release.
    { id: 'pad', label: 'Synth pad', group: 'Synths', create: () => new PolyInstrument(Tone.Synth, {
        oscillator: { type: 'fatsawtooth', count: 3, spread: 20 },
        envelope: { attack: 0.3, decay: 0.5, sustain: 0.8, release: 1.2 },
    }, { volume: -20 }) },
    // A synth bass: a saw through a low-pass filter that snaps open on each note.
    { id: 'synth-bass', label: 'Synth bass', group: 'Synths', create: () => new PolyInstrument(Tone.MonoSynth, {
        oscillator: { type: 'sawtooth' },
        filter: { type: 'lowpass', Q: 2 },
        envelope: { attack: 0.005, decay: 0.3, sustain: 0.6, release: 0.15 },
        filterEnvelope: { attack: 0.005, decay: 0.2, sustain: 0.2, release: 0.2, baseFrequency: 100, octaves: 3 },
    }, { volume: -10 }) },
    // The squelch of acid house, after the Roland TB-303: a sawtooth on one voice, so it can
    // slide, through a resonant filter that snaps shut on each note.
    { id: 'acid-bass', label: 'Acid bass', group: 'Synths', create: () => new BendSynth({
        oscillator: { type: 'sawtooth' },
        filter: { type: 'lowpass', Q: 9, rolloff: -24 },
        envelope: { attack: 0.003, decay: 0.2, sustain: 0.6, release: 0.05 },
        filterEnvelope: { attack: 0.003, decay: 0.16, sustain: 0.08, release: 0.05, baseFrequency: 160, octaves: 3.6 },
    }, { volume: -14 }) },
    // One voice, so its notes can bend (BendSynth): a sawtooth through a low-pass
    // filter that opens at the start of each note, like a lead guitar.
    { id: 'synth-lead', label: 'Synth lead', group: 'Synths', create: () => new BendSynth({
        oscillator: { type: 'sawtooth' },
        filter: { type: 'lowpass', Q: 1 },
        envelope: { attack: 0.005, decay: 0.4, sustain: 0.7, release: 0.25 },
        filterEnvelope: { attack: 0.005, decay: 0.5, sustain: 0.5, release: 0.3, baseFrequency: 400, octaves: 3 },
    }, { volume: -12 }) },
    // A music box: a sine modulated by a sine seven times its frequency, the modulation
    // gone within a fraction of a second, so each note starts with a small metallic
    // ping and rings out without sustaining, like a plucked steel tine.
    { id: 'music-box', label: 'Music box', group: 'Synths', create: () => new PolyInstrument(Tone.FMSynth, {
        harmonicity: 7, modulationIndex: 3,
        oscillator: { type: 'sine' }, modulation: { type: 'sine' },
        envelope: { attack: 0.001, decay: 1.4, sustain: 0, release: 1.4 },
        modulationEnvelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.2 },
    }, { volume: -6 }) },
    // A section of plucked strings, calculated rather than recorded.
    { id: 'pizzicato', label: 'Pizzicato strings', group: 'Synths', create: () => pizzicatoStrings({ release: 0.3, volume: -10 }) },
    // The 808 of trap: a deep sine on one voice, so it can glide (bend) between notes.
    { id: 'sub-808', label: '808 bass', group: 'Synths', create: () => new BendSynth({
        oscillator: { type: 'sine' },
        filter: { type: 'lowpass', Q: 0 },
        envelope: { attack: 0.003, decay: 1.2, sustain: 0.5, release: 0.4 },
        filterEnvelope: { attack: 0.001, decay: 0.1, sustain: 1, release: 0.1, baseFrequency: 4000, octaves: 0 },
    }, { volume: -6 }) },
    { id: 'piano', label: 'Piano', group: 'Sampled', create: () =>
        new SampledInstrument(salamanderUrls(), SALAMANDER_BASE, { release: 1, volume: -2 }) },
    { id: 'violin',   label: 'Violin',   group: 'Sampled', create: () => tonejsInstrument('violin',   { release: 0.6, volume: -10 }) },
    { id: 'cello',    label: 'Cello',    group: 'Sampled', create: () => tonejsInstrument('cello',    { release: 0.6, volume: -8 }) },
    // Two violins, playing different recordings so that they do not move together, and a cello under them.
    { id: 'string-section', label: 'String section', group: 'Sampled', create: () => new Ensemble([
        { player: tonejsInstrument('violin', { release: 0.7, volume: -13 }, SampledInstrument, ['A3', 'E4', 'C5', 'G5', 'E6', 'C7']), cents: -5 },
        { player: tonejsInstrument('violin', { release: 0.7, volume: -13 }, SampledInstrument, ['C4', 'G4', 'E5', 'C6', 'G6']), cents: 6 },
        { player: tonejsInstrument('cello', { release: 0.7, volume: -13 }) },
    ]) },
    { id: 'flute',    label: 'Flute',    group: 'Sampled', create: () => tonejsInstrument('flute',    { release: 0.4, volume: -7 }) },
    { id: 'clarinet', label: 'Clarinet', group: 'Sampled', create: () => tonejsInstrument('clarinet', { release: 0.4, volume: -11 }) },
    { id: 'trumpet',  label: 'Trumpet',  group: 'Sampled', create: () => tonejsInstrument('trumpet',  { release: 0.4, volume: -8 }) },
    // The same trumpet on one voice, so it can slide: scoops, falls, vibrato.
    { id: 'trumpet-slide', label: 'Trumpet (slides)', group: 'Sampled', create: () => tonejsInstrument('trumpet', { release: 0.2, volume: -8 }, SlidingSampler) },
    { id: 'guitar',   label: 'Acoustic guitar', group: 'Sampled', create: () => tonejsInstrument('guitar-acoustic', { release: 1, volume: -11 }) },
    { id: 'bass',     label: 'Electric bass', group: 'Sampled', create: () => tonejsInstrument('bass-electric', { release: 0.3, volume: -4 }) },
    { id: 'organ',    label: 'Organ',    group: 'Sampled', create: () => tonejsInstrument('organ',    { release: 0.3, volume: -10 }) },
    { id: 'harmonium', label: 'Harmonium', group: 'Sampled', create: () => tonejsInstrument('harmonium', { release: 0.4, volume: -10 }) },
    { id: 'guitar-electric', label: 'Electric guitar', group: 'Sampled', create: () => tonejsInstrument('guitar-electric', { release: 0.8, volume: -8 }) },
    { id: 'guitar-nylon', label: 'Nylon guitar', group: 'Sampled', create: () => tonejsInstrument('guitar-nylon', { release: 1, volume: -8 }) },
    { id: 'harp',     label: 'Harp',     group: 'Sampled', create: () => tonejsInstrument('harp',     { release: 1.5, volume: -6 }) },
    { id: 'xylophone', label: 'Xylophone', group: 'Sampled', create: () => tonejsInstrument('xylophone', { release: 0.6, volume: -8 }) },
    { id: 'saxophone', label: 'Saxophone', group: 'Sampled', create: () => tonejsInstrument('saxophone', { release: 0.3, volume: -8 }) },
    { id: 'french-horn', label: 'French horn', group: 'Sampled', create: () => tonejsInstrument('french-horn', { release: 0.5, volume: -6 }) },
    { id: 'trombone', label: 'Trombone', group: 'Sampled', create: () => tonejsInstrument('trombone', { release: 0.4, volume: -6 }) },
    { id: 'tuba',     label: 'Tuba',     group: 'Sampled', create: () => tonejsInstrument('tuba',     { release: 0.4, volume: -4 }) },
    { id: 'bassoon',  label: 'Bassoon',  group: 'Sampled', create: () => tonejsInstrument('bassoon',  { release: 0.4, volume: -6 }) },
    { id: 'contrabass', label: 'Contrabass', group: 'Sampled', create: () => tonejsInstrument('contrabass', { release: 0.5, volume: -4 }) },
    { id: 'drums', label: 'Drum kit', group: 'Drums', create: () => new DrumKit() },
    { id: 'white-noise', label: 'White noise', group: 'Noise', create: () => new NoiseInstrument('white', { volume: -14 }) },
    { id: 'pink-noise',  label: 'Pink noise',  group: 'Noise', create: () => new NoiseInstrument('pink', { volume: -8 }) },
];

/**
 * One voice after the Minimoog: `oscillators` (`{ type?, ratio?, detune?, level? }`) added
 * together through a steep low-pass filter that opens and closes on every note. The filter rests
 * at `cutoff` times the note's frequency and opens `octaves` above that at the strike, closing
 * over about `decay` seconds; `resonance` makes it speak. A note played right after another
 * slides to its pitch over `glide` seconds.
 */
export class LadderSynth extends Instrument {
    constructor({ oscillators, cutoff = 3, octaves = 2, decay = 0.15, resonance = 2, sustain = 0.8, glide = 0.04, release = 0.08,
        vibrato = { rate: 5.4, cents: 0, delay: 0.3 } } = {}, { volume = 0 } = {}) {
        super();
        Object.assign(this, { cutoff, octaves, decay, glide, vibrato });
        this.level = new Tone.Volume(volume).connect(this.output);
        this.envelope = new Tone.AmplitudeEnvelope({ attack: 0.003, decay: 0.3, sustain, release }).connect(this.level);
        this.filter = new Tone.Filter({ type: 'lowpass', frequency: 400, rolloff: -24, Q: resonance }).connect(this.envelope);
        this.sway = new Tone.LFO({ frequency: vibrato.rate, min: -1, max: 1 }).start();
        this.depth = new Tone.Gain(0);
        this.sway.connect(this.depth);
        this.oscillators = oscillators.map(({ type = 'sawtooth', ratio = 1, detune = 0, level = 1 }) => {
            const gain = new Tone.Gain(level).connect(this.filter), source = new Tone.Oscillator({ type }).connect(gain).start();
            this.depth.connect(source.detune);
            return { gain, source, ratio: ratio * 2 ** (detune / 1200) };
        });
        this._midi = null;
        this._off = -1;
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        // One voice: a note earlier than one already scheduled waits for it (see DrumKit).
        time = Math.max(time, this._lastOn ?? 0);
        this._lastOn = time;
        const to = midiToFrequency(midi), from = midiToFrequency(this._midi ?? midi), joined = this._midi !== null && time - this._off < 0.08;
        for (const { source: { frequency }, ratio } of this.oscillators) {
            frequency.setValueAtTime((joined ? from : to) * ratio, time);
            if (joined) frequency.exponentialRampToValueAtTime(to * ratio, time + this.glide);
        }
        const rest = Math.min(9000, to * this.cutoff), { frequency } = this.filter;
        frequency.cancelScheduledValues(time);
        frequency.setTargetAtTime(Math.min(14000, rest * 2 ** (this.octaves * (0.4 + 0.75 * velocity))), time, 0.004);
        frequency.setTargetAtTime(rest, time + 0.02, this.decay);
        this.envelope.triggerAttack(time, velocity);
        const { cents, delay } = this.vibrato, depth = this.depth.gain;
        depth.cancelScheduledValues(time);
        depth.setTargetAtTime(0, time, 0.02);
        depth.setTargetAtTime(cents, time + delay, 0.15);
        this._midi = midi;
        this._off = Infinity;
    }
    noteOff(midi, time = Tone.now()) {
        if (midi !== this._midi) return;
        this._off = time;
        this.envelope.triggerRelease(time);
    }
    releaseAll() { this.envelope.triggerRelease(); this._midi = null; }
    dispose() {
        for (const { gain, source } of this.oscillators) { source.dispose(); gain.dispose(); }
        [this.sway, this.depth, this.filter, this.envelope, this.level].forEach(node => node.dispose());
        super.dispose();
    }
}

/** What the vocoder says, one after another: from one vowel (VOWELS) to the next, some with a hiss ahead. */
const SPOKEN = [['u', 'a'], ['i', 'o'], ['e', 'i', true], ['o', 'a'], ['a', 'e'], ['i', 'u', true], ['a', 'o'], ['u', 'i'], ['o', 'e', true], ['i', 'a']];

/**
 * A vocoder: a keyboard's sawtooth waves through a bank of filters whose levels follow a voice,
 * so the synthesizer seems to speak the notes. There is no singer here: the levels are those of
 * vowels, which change on every note or chord. Plays chords as well as single notes.
 */
export class Vocoder extends Instrument {
    constructor({ bands = 16, voices = 5, release = 0.05 } = {}, { volume = 0 } = {}) {
        super();
        this.release = release;
        this.level = new Tone.Volume(volume).connect(this.output);
        this.carrier = new Tone.Gain(1);
        this.bands = Array.from({ length: bands }, (_, i) => {
            const frequency = 180 * (7000 / 180) ** (i / (bands - 1)), gain = new Tone.Gain(0).connect(this.level);
            return { frequency, gain, filter: new Tone.Filter({ type: 'bandpass', frequency, rolloff: -24, Q: 4.5 }).connect(gain) };
        });
        this.bands.forEach(({ filter }) => this.carrier.connect(filter));
        this.hiss = new Tone.Gain(0).connect(this.level);
        this.noise = new Tone.Noise('white').start();
        this.sibilance = new Tone.Filter({ type: 'bandpass', frequency: 5600, Q: 1 }).connect(this.hiss);
        this.noise.connect(this.sibilance);
        this.voices = Array.from({ length: voices }, () => {
            const gate = new Tone.Gain(0).connect(this.carrier);
            const parts = [[1, 'sawtooth', 0.5], [1.005, 'sawtooth', 0.4], [0.5, 'square', 0.18]].map(([ratio, type, level]) => {
                const gain = new Tone.Gain(level).connect(gate);
                return { ratio, gain, source: new Tone.Oscillator({ type }).connect(gain).start() };
            });
            return { gate, parts, midi: null, on: -1 };
        });
        this._said = 0;
        this._spokeAt = -1;
    }

    /** How strongly a vowel sounds at `frequency`, from its resonances. */
    static strength(vowel, frequency) {
        return VOWELS[vowel].reduce((sum, [f, level]) => sum + Math.sqrt(level) / (1 + ((frequency - f) / (70 + 0.09 * f)) ** 2), 0);
    }

    _speak(time) {
        // The notes of one chord share a syllable.
        if (time - this._spokeAt < 0.03) return;
        this._spokeAt = time;
        const [from, to, hiss] = SPOKEN[this._said++ % SPOKEN.length];
        for (const { frequency, gain: { gain } } of this.bands) {
            gain.cancelScheduledValues(time);
            gain.setTargetAtTime(Vocoder.strength(from, frequency), time, 0.006);
            gain.setTargetAtTime(Vocoder.strength(to, frequency), time + 0.05, 0.05);
        }
        if (!hiss) return;
        this.hiss.gain.setTargetAtTime(0.12, time, 0.004);
        this.hiss.gain.setTargetAtTime(0, time + 0.03, 0.012);
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        this._speak(time);
        // The same key's voice, or else the one struck longest ago.
        const voice = this.voices.find(v => v.midi === midi) ?? this.voices.reduce((a, b) => (b.on < a.on ? b : a));
        Object.assign(voice, { midi, on: time });
        voice.parts.forEach(({ source, ratio }) => source.frequency.setValueAtTime(midiToFrequency(midi) * ratio, time));
        voice.gate.gain.cancelScheduledValues(time);
        voice.gate.gain.setTargetAtTime(velocity, time, 0.006);
    }
    noteOff(midi, time = Tone.now()) {
        const voice = this.voices.find(v => v.midi === midi);
        if (voice) voice.gate.gain.setTargetAtTime(0, time, this.release);
    }
    releaseAll() {
        for (const { gate } of this.voices) { gate.gain.cancelScheduledValues(Tone.now()); gate.gain.setTargetAtTime(0, Tone.now(), this.release); }
    }
    dispose() {
        this.voices.forEach(({ gate, parts }) => { parts.forEach(({ source, gain }) => { source.dispose(); gain.dispose(); }); gate.dispose(); });
        this.bands.forEach(({ filter, gain }) => { filter.dispose(); gain.dispose(); });
        [this.noise, this.sibilance, this.hiss, this.carrier, this.level].forEach(node => node.dispose());
        super.dispose();
    }
}

/**
 * One voice made of layers that fade in at their own speeds, so a held note keeps changing: a
 * lead with the softness of a wind instrument that is not meant to sound like one. A layer is a
 * wave (`type`, at `ratio` times the pitch, `detune` in cents) or, with `breath`, noise in a
 * narrow band around the pitch (`breath` is the filter's Q); `level` is its loudness.
 * A louder note is also brighter (`bright`, the filter's cutoff as a multiple of the pitch). Notes
 * that follow one another without a gap slide over `glide` seconds, and a held note
 * begins to sway after a moment (`vibrato`: `{ rate, cents, delay }`).
 */
export class LayeredLead extends Instrument {
    constructor({ layers, bright = 6, glide = 0.03, release = 0.25, vibrato = { rate: 4.6, cents: 9, delay: 0.35 } }, { volume = 0 } = {}) {
        super();
        Object.assign(this, { bright, glide, vibrato });
        this.level = new Tone.Volume(volume).connect(this.output);
        this.filter = new Tone.Filter({ type: 'lowpass', frequency: 2000, rolloff: -12, Q: 0.3 }).connect(this.level);
        this.sway = new Tone.LFO({ frequency: vibrato.rate, min: -1, max: 1 }).start();
        this.depth = new Tone.Gain(0);
        this.sway.connect(this.depth);
        this.layers = layers.map(({ type = 'sine', ratio = 1, detune = 0, level = 1, breath = 0, attack = 0.05, decay = 0.1, sustain = 1 }) => {
            const envelope = new Tone.AmplitudeEnvelope({ attack, decay, sustain, release });
            const gain = new Tone.Gain(level).connect(this.filter);
            envelope.connect(gain);
            if (breath) {
                const source = new Tone.Noise('pink').start(), band = new Tone.Filter({ type: 'bandpass', Q: breath });
                source.chain(band, envelope);
                return { envelope, gain, source, band, ratio, pitch: band.frequency };
            }
            // The fixed detuning is in the pitch, since the vibrato drives `detune`.
            const source = new Tone.Oscillator({ type }).start();
            this.depth.connect(source.detune);
            source.connect(envelope);
            return { envelope, gain, source, ratio: ratio * 2 ** (detune / 1200), pitch: source.frequency };
        });
        this._midi = null;
        this._off = -1;
    }

    noteOn(midi, velocity = 0.8, time = Tone.now()) {
        // One voice: a note earlier than one already scheduled waits for it (see DrumKit).
        time = Math.max(time, this._lastOn ?? 0);
        this._lastOn = time;
        const to = midiToFrequency(midi), from = midiToFrequency(this._midi ?? midi);
        const joined = this._midi !== null && time - this._off < 0.08;
        for (const { envelope, pitch: frequency, ratio } of this.layers) {
            frequency.setValueAtTime((joined ? from : to) * ratio, time);
            if (joined) frequency.exponentialRampToValueAtTime(to * ratio, time + this.glide);
            envelope.triggerAttack(time, velocity);
        }
        this.filter.frequency.setTargetAtTime(Math.min(12000, to * this.bright * (0.4 + 0.8 * velocity)), time, 0.03);
        const { cents, delay } = this.vibrato, depth = this.depth.gain;
        depth.cancelScheduledValues(time);
        depth.setTargetAtTime(0, time, 0.02);
        depth.setTargetAtTime(cents, time + delay, 0.25);
        this._midi = midi;
        this._off = Infinity;
    }
    noteOff(midi, time = Tone.now()) {
        if (midi !== this._midi) return;
        this._off = time;
        for (const { envelope } of this.layers) envelope.triggerRelease(time);
    }
    releaseAll() {
        for (const { envelope } of this.layers) envelope.triggerRelease();
        this._midi = null;
    }
    dispose() {
        for (const { envelope, gain, source, band } of this.layers) [source, band, envelope, gain].forEach(node => node?.dispose());
        [this.sway, this.depth, this.filter, this.level].forEach(node => node.dispose());
        super.dispose();
    }
}

/**
 * Instruments and kits worked out from the sound models of the synthesizer pages (models.js),
 * created by id like the others. They are apart from INSTRUMENTS, so that they are not in the
 * menus that list every preset.
 */
const modeled = (id, label, render, opts) => ({ id, label, group: 'Modeled', create: () => new ModeledInstrument(id, render, opts) });
const kit = (id, label, pieces, opts) => ({ id, label, group: 'Kits', create: () => new ModeledKit(id, pieces, opts) });
export const MODELED_INSTRUMENTS = [
    modeled('marimba', 'Marimba', (sr, f) => struck(sr, 'marimba', f, { hard: 0.25, decay: 1.2 * (330 / f) ** 0.5 }), { low: 45, high: 93, release: 0.8, volume: -8 }),
    modeled('vibraphone', 'Vibraphone', (sr, f) => struck(sr, 'vibraphone', f, { hard: 0.2, decay: 0.7 }), { low: 53, high: 89, release: 0.5, volume: -12 }),
    modeled('glass', 'Glasses', (sr, f) => struck(sr, 'glass', f, { hard: 0.12, decay: 1.4 }), { low: 60, high: 96, release: 1, volume: -13 }),
    modeled('bell', 'Bell', (sr, f) => struck(sr, 'bell', f, { hard: 0.35, dur: 5 }), { low: 48, high: 84, release: 1.5, volume: -11 }),
    // Metal tubes, whose partials are those of a free bar, left to ring.
    modeled('chimes', 'Chimes', (sr, f) => struck(sr, 'bar', f, { hard: 0.12, decay: 1.5, dur: 4.5 }), { low: 64, high: 96, release: 3, volume: -12 }),
    modeled('string', 'Plucked string', (sr, f) => pluck(sr, f, { damp: 0.25, bright: 0.45, pos: 0.2, dur: 3 }), { low: 36, high: 88, release: 0.6, volume: -7 }),
    // Electric pianos: struck reeds, the digital kind, and strings with a pickup in place of a soundboard.
    modeled('reed-piano', 'Reed electric piano', (sr, f) => reedPiano(sr, f), { low: 36, high: 84, release: 0.25, volume: -9 }),
    modeled('digital-piano', 'Digital electric piano', (sr, f) => digitalPiano(sr, f), { low: 36, high: 84, release: 0.4, volume: -9 }),
    modeled('electric-grand', 'Electric grand', (sr, f) => piano(sr, f, { dur: 3.5, vel: 0.85 }), { low: 36, high: 84, every: 3, release: 0.25, volume: -9 }),
    // Two strings to a note, plucked near the end by a quill: bright, and as loud whatever the touch.
    modeled('harpsichord', 'Harpsichord', (sr, f) => {
        const a = pluck(sr, f, { damp: 0.2, bright: 1, pos: 0.09, dur: 3 }), b = pluck(sr, f * 2, { damp: 0.25, bright: 1, pos: 0.11, dur: 3 });
        return a.map((x, i) => 0.75 * x + 0.3 * b[i]);
    }, { low: 36, high: 84, release: 0.12, volume: -15 }),
    // The strings of a tanpura, left to ring over each other.
    modeled('tanpura', 'Tanpura', (sr, f) => pluck(sr, f, { damp: 0.03, bright: 0.95, pos: 0.38, dur: 6 }), { low: 33, high: 64, release: 5, volume: -10 }),
    modeled('voice', 'Voice', (sr, f) => sing(sr, f, { vowel: 'a' }), { low: 45, high: 84, every: 3, slides: true, release: 0.12, volume: -8 }),
    modeled('choir', 'Choir', (sr, f) => choir(sr, f, { vowel: 'a' }), { low: 36, high: 84, release: 0.35, volume: -15 }),
    modeled('singer-high', 'Singer (ah)', (sr, f) => sing(sr, f, { vowel: 'a', vibrato: 0.007 }), { low: 52, high: 84, release: 0.15, volume: -13 }),
    modeled('singer-low', 'Singer (oh)', (sr, f) => sing(sr, f, { vowel: 'o', vibrato: 0.007, seed: 4 }), { low: 40, high: 72, release: 0.15, volume: -11 }),
    modeled('bronze', 'Paired bronze bars', (sr, f) => bronzePair(sr, f), { low: 60, high: 96, release: 0.18, volume: -11 }),
    modeled('gong', 'Gong', (sr, f) => gong(sr, f), { low: 28, high: 52, release: 4, volume: -3 }),
    // A chord as house and techno keep it in a sampler: detuned saws, a filter that shuts at once.
    { id: 'stab', label: 'Chord stab', group: 'Modeled', create: () => new PolyInstrument(Tone.MonoSynth, {
        oscillator: { type: 'fatsawtooth', count: 3, spread: 24 },
        filter: { type: 'lowpass', Q: 2, rolloff: -24 },
        envelope: { attack: 0.003, decay: 0.35, sustain: 0.12, release: 0.25 },
        filterEnvelope: { attack: 0.003, decay: 0.22, sustain: 0.05, release: 0.2, baseFrequency: 260, octaves: 3.6 },
    }, { volume: -9 }) },
    // A clavinet: strings hit by rubber tips, picked up near their ends, and stopped as the key comes up.
    modeled('clavinet', 'Clavinet', (sr, f) => pluck(sr, f, { damp: 0.3, bright: 1, pos: 0.12, dur: 1.6 }), { low: 36, high: 84, release: 0.03, volume: -6 }),
    // The synthesizers of 1970s jazz-funk.
    { id: 'moog-lead', label: 'Moog lead', group: 'Synths', create: () => new LadderSynth({
        oscillators: [{ level: 0.4 }, { detune: 8, level: 0.35 }, { type: 'square', ratio: 0.5, detune: -4, level: 0.2 }],
        cutoff: 2.2, octaves: 2.4, decay: 0.16, resonance: 2.5, glide: 0.045, vibrato: { rate: 5.6, cents: 16, delay: 0.3 } }, { volume: -7 }) },
    { id: 'moog-bass', label: 'Moog bass', group: 'Synths', create: () => new LadderSynth({
        oscillators: [{ level: 0.5 }, { detune: 7, level: 0.35 }, { type: 'square', ratio: 0.5, detune: -5, level: 0.4 }],
        cutoff: 2.2, octaves: 3, decay: 0.09, resonance: 3, sustain: 0.7, glide: 0.03, release: 0.05 }, { volume: -8 }) },
    { id: 'vocoder', label: 'Vocoder', group: 'Synths', create: () => new Vocoder({}, { volume: 4 }) },
    // Soft leads and chords that do not stand for any instrument.
    // Mist: a sine inside a band of noise tuned to it, more noise at the start of a note.
    { id: 'mist', label: 'Mist', group: 'Abstract', create: () => new LayeredLead({
        layers: [
            { level: 0.8, attack: 0.07 }, { ratio: 2, level: 0.1, attack: 0.12 },
            { breath: 14, level: 15, attack: 0.03, decay: 0.25, sustain: 0.4 }, { breath: 9, ratio: 3, level: 6, attack: 0.02, decay: 0.12, sustain: 0.15 },
        ], glide: 0.04 }, { volume: -9 }) },
    // Halo: sines that beat against each other, with higher ones that appear only as the note is held.
    { id: 'halo', label: 'Halo', group: 'Abstract', create: () => new LayeredLead({
        layers: [
            { detune: -2, level: 0.75, attack: 0.04 }, { detune: 7, level: 0.22, attack: 0.06 },
            { ratio: 2, detune: 4, level: 0.3, attack: 0.45 }, { ratio: 3, detune: -3, level: 0.18, attack: 0.8 }, { ratio: 5, level: 0.07, attack: 1.2 },
        ], bright: 9, release: 0.5, vibrato: { rate: 3.2, cents: 5, delay: 0.5 } }, { volume: -9 }) },
    // Ribbon: a rounded sawtooth and a triangle that slide from note to note.
    { id: 'ribbon', label: 'Ribbon', group: 'Abstract', create: () => new LayeredLead({
        layers: [
            { type: 'triangle', level: 0.6, attack: 0.05 }, { type: 'sawtooth', detune: 5, level: 0.16, attack: 0.12 },
            { type: 'sawtooth', detune: -8, level: 0.13, attack: 0.18 }, { ratio: 0.5, level: 0.15, attack: 0.1 },
        ], bright: 2.4, glide: 0.09, release: 0.3, vibrato: { rate: 5, cents: 11, delay: 0.3 } }, { volume: -9 }) },
    // Haze: detuned sines and a few overtones, struck like a piano's strings: bright for a
    // moment, then rounder as the note fades.
    { id: 'haze', label: 'Haze', group: 'Abstract', create: () => new PolyInstrument(Tone.MonoSynth, {
        oscillator: { type: 'fatcustom', partials: [1, 0.5, 0.32, 0.2, 0.14, 0.08, 0.05], count: 3, spread: 12 },
        filter: { type: 'lowpass', Q: 0.5, rolloff: -12 },
        envelope: { attack: 0.002, decay: 2.4, sustain: 0.04, release: 0.5 },
        filterEnvelope: { attack: 0.001, decay: 0.3, sustain: 0.12, release: 0.5, baseFrequency: 400, octaves: 4 },
    }, { volume: -6 }) },
    // Tide: a dark tone struck the same way, its filter thrown open and closing slowly.
    { id: 'tide', label: 'Tide', group: 'Abstract', create: () => new PolyInstrument(Tone.MonoSynth, {
        oscillator: { type: 'fatsawtooth', count: 2, spread: 14 },
        filter: { type: 'lowpass', Q: 1.2, rolloff: -24 },
        envelope: { attack: 0.002, decay: 2.6, sustain: 0.06, release: 0.5 },
        filterEnvelope: { attack: 0.002, decay: 0.45, sustain: 0.15, release: 0.5, baseFrequency: 220, octaves: 3.8 },
    }, { volume: -9 }) },
    // Recordings that do not run out, for drones.
    { id: 'cello-drone', label: 'Cello (drone)', group: 'Drones', create: () => tonejsInstrument('cello', { release: 0.6, volume: -8 }, DroneSampler) },
    { id: 'harmonium-drone', label: 'Harmonium (drone)', group: 'Drones', create: () => tonejsInstrument('harmonium', { release: 0.4, volume: -10 }, DroneSampler) },
    kit('hand-drums', 'Hand drums', onDrumNotes(HAND_DRUMS), { layers: [0.25, 0.5, 0.75, 1] }),
    // The only kit with a ride cymbal.
    kit('quiet-drums', 'Quiet drums', onDrumNotes(QUIET_DRUMS), { layers: [0.3, 0.6, 0.9] }),
    kit('mouth-drums', 'Mouth', onDrumNotes(MOUTH_DRUMS)),
    kit('found-objects', 'Found objects', onDrumNotes(FOUND_OBJECTS)),
    kit('kitchen-objects', 'Kitchen objects', onDrumNotes(KITCHEN_OBJECTS)),
    { id: 'mallet', label: 'Mallet synth', group: 'Synths', create: () => new MalletSynth() },
    { id: 'layered-hit', label: 'Layered impact', group: 'Drums', create: () => new LayeredHit() },
    // The sounds of percussion.js: all of them, and a kit of pads for each group.
    { id: 'percussion', label: 'Percussion', group: 'Racks', create: () => new DrumRack() },
    ...PERCUSSION_GROUPS.map(group => ({ id: `rack-${group.toLowerCase().replace(/[^a-z]+/g, '-')}`, label: group, group: 'Percussion', create: () => new DrumRack({ groups: [group] }) })),
    { id: 'recordings', label: 'Recordings', group: 'Recordings', create: () => new RecordingPads() },
    // Two syllables in place of the kick and the rim, for counting a cycle aloud.
    kit('counting', 'Counting', { 0: sr => spoken(sr, ['b', 'a', 165], 0.3), 1: sr => spoken(sr, ['d', 'i', 124], 0.22) }),
    // Eight syllables from C upward.
    kit('syllables', 'Syllables', Object.fromEntries(SYLLABLES.map((syllable, i) => [i, sr => spoken(sr, syllable)])), { volume: -9 }),
];

export function createInstrument(id) {
    const def = [...INSTRUMENTS, ...MODELED_INSTRUMENTS].find(d => d.id === id);
    if (!def) throw new Error(`Unknown instrument: ${id}`);
    return def.create();
}
