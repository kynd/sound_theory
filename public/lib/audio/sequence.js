import { audioNow } from './AudioEngine.js';

/**
 * Plays a list of notes one after another on an instrument, at a fixed pace, once or
 * in a loop (a repeated bass note is a one-note loop). An item may also be an array of
 * MIDI numbers, a chord, whose notes start and stop together. Same start/stop/playing
 * contract as a continuous source, so it works with wirePlayButton; played once, it
 * also stops by itself at the end.
 *
 * Timing uses browser timers rather than Tone's Transport: steps are a few hundred
 * milliseconds apart, so timer jitter of a few milliseconds is not heard, and every
 * note goes through the instrument's ordinary noteOn and noteOff.
 */
export class Sequence {
    /**
     * @param {object}   instrument  anything with noteOn(midi) and noteOff(midi).
     * @param {object}   [opts]
     * @param {number}   [opts.step]     seconds from one note to the next.
     * @param {number}   [opts.gate]     share of the step a note is held, 0–1.
     * @param {Function} [opts.onStep]   called with (index, midi) as each note starts,
     *                                   and with (-1, null) when the sequence ends.
     * @param {Function} [opts.onEnd]    called when the sequence ends or is stopped.
     * @param {boolean}  [opts.loop]     start over at the end until stopped.
     * @param {number}   [opts.velocity] 0–1, for every note.
     */
    constructor(instrument, { step = 0.35, gate = 0.9, onStep = () => {}, onEnd = () => {}, loop = false, velocity = 0.8 } = {}) {
        this.instrument = instrument;
        this.notes = [];
        this.step = step;
        this.gate = gate;
        this.loop = loop;
        this.velocity = velocity;
        this.onStep = onStep;
        this.onEnd = onEnd;
        this._timers = [];
        this._sounding = null;
    }

    get playing() { return this._timers.length > 0; }

    /** Plays `this.notes` (MIDI numbers, or arrays of them for chords) from the start. */
    start() {
        this._timers.forEach(clearTimeout);
        this._timers = [];
        this._release();
        const ms = this.step * 1000;
        this.notes.forEach((midi, i) => {
            this._timers.push(setTimeout(() => {
                this._release();
                for (const m of [].concat(midi)) this.instrument.noteOn(m, this.velocity);
                this._sounding = midi;
                this.onStep(i, midi);
            }, i * ms));
            this._timers.push(setTimeout(() => this._release(), (i + this.gate) * ms));
        });
        this._timers.push(setTimeout(() => {
            if (this.loop) this.start(); else this._finish();
        }, this.notes.length * ms));
    }

    stop() {
        if (!this._timers.length) return;
        this._finish();
    }

    _release() {
        if (this._sounding === null) return;
        for (const m of [].concat(this._sounding)) this.instrument.noteOff(m);
        this._sounding = null;
    }

    _finish() {
        this._timers.forEach(clearTimeout);
        this._timers = [];
        this._release();
        this.onStep(-1, null);
        this.onEnd();
    }
}

const AHEAD = 0.1;      // seconds notes are scheduled ahead of their time
const TICK_MS = 25;

/**
 * Plays notes that overlap freely (`[{ at, beats, midi, velocity?, wrapped? }]`, in beats) in a
 * loop of `beats`, on one instrument, or each on its own (`instrument` on a note). `notes`, `beats`, and `tempo` can change while it plays:
 * the loop goes on from where it is. A `wrapped` note, the end of a line that began before the
 * loop's end, is left out of the first pass, which it would open in the middle of a phrase. Two
 * lines that meet on the same key strike it again, and it sounds until the later one lets go.
 * Same start/stop/playing contract as a continuous source, so it works with wirePlayButton.
 */
export class NoteLoop {
    constructor(instrument, { notes = [], beats = 16, tempo = 100, gate = 0.95 } = {}) {
        Object.assign(this, { instrument, notes, beats, gate });
        this._tempo = tempo;
        this._timer = null;
        this._held = new Map();     // instrument → midi → when it ends, on the audio clock
    }

    get playing() { return this._timer !== null; }

    get tempo() { return this._tempo; }
    set tempo(bpm) {
        // The beat being played stays where it is.
        if (this.playing) this._origin = audioNow() - this._beat() * 60 / bpm;
        this._tempo = bpm;
    }

    /** Beats since playback started, before the loop is counted out. */
    _beat() { return (audioNow() - this._origin) * this._tempo / 60; }

    /** Where playback is, in beats from the start of the loop, or null when stopped. */
    position() { return this.playing ? Math.max(0, this._beat()) % this.beats : null; }

    /** Whether the first pass is still playing, when `wrapped` notes are silent. */
    get firstPass() { return this.playing && this._beat() < this.beats; }

    start() {
        this.stop();
        this._origin = audioNow() + 0.05;
        this._until = 0;            // the beat up to which notes have been scheduled
        this._timer = setInterval(() => this._schedule(), TICK_MS);
        this._schedule();
    }

    stop() {
        if (!this.playing) return;
        clearInterval(this._timer);
        this._timer = null;
        const now = audioNow();
        for (const [instrument, keys] of this._held) for (const midi of keys.keys()) instrument.noteOff(midi, now);
        this._held.clear();
    }

    _schedule() {
        const second = this._tempo / 60, to = this._beat() + AHEAD * second;
        const timeOf = beat => this._origin + beat / second;
        const due = [];
        for (let pass = Math.floor(this._until / this.beats); pass * this.beats < to; pass++) {
            for (const note of this.notes) {
                const beat = pass * this.beats + note.at;
                if (beat >= this._until && beat < to && !(note.wrapped && pass === 0)) due.push({ note, beat });
            }
        }
        due.sort((a, b) => a.beat - b.beat);
        for (const { note: { midi, beats, velocity = 0.7, instrument = this.instrument }, beat } of due) {
            if (!this._held.has(instrument)) this._held.set(instrument, new Map());
            const held = this._held.get(instrument);
            const time = timeOf(beat), end = timeOf(beat + beats * this.gate), before = held.get(midi);
            // A key still down is let go just before it is struck again.
            if (before !== undefined) instrument.noteOff(midi, Math.min(before, time));
            instrument.noteOn(midi, velocity, time);
            held.set(midi, Math.max(end, before ?? 0));
        }
        this._until = Math.max(this._until, to);
        // Keys are let go as their time comes, not when they are struck, so a later note can hold them.
        const soon = audioNow() + AHEAD;
        for (const [instrument, keys] of this._held) {
            for (const [midi, end] of keys) {
                if (end > soon) continue;
                instrument.noteOff(midi, end);
                keys.delete(midi);
            }
        }
    }
}

/**
 * Strikes notes at random, as wind does a set of chimes: `notes` (MIDI numbers) are struck one
 * near another, in gusts that come and go, more often the stronger the `wind` (0-1). The notes
 * are left to ring. `onStrike(i, velocity)` runs as note `i` sounds. Same start/stop/playing
 * contract as a continuous source.
 */
export class WindStrikes {
    constructor(instrument, { notes = [], wind = 0.4, onStrike = () => {} } = {}) {
        Object.assign(this, { instrument, notes, wind, onStrike });
        this._timer = null;
    }

    get playing() { return this._timer !== null; }

    start() {
        this.stop();
        this._at = Math.floor(this.notes.length / 2);
        this._began = audioNow();
        this._next();
    }

    stop() {
        clearTimeout(this._timer);
        this._timer = null;
    }

    strike(i, velocity = 0.6) {
        this.instrument.noteOn(this.notes[i], velocity);
        this.onStrike(i, velocity);
    }

    _next() {
        // The clapper swings to a neighbor, sometimes across.
        const far = 1 + Math.floor(Math.random() * Math.random() * 5), n = this.notes.length;
        this._at = Math.abs(this._at + (Math.random() < 0.5 ? far : -far)) % n;
        const t = audioNow() - this._began;
        const gust = 0.5 + 0.5 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1);
        this.strike(this._at, 0.25 + 0.5 * gust * Math.random() + 0.2 * this.wind);
        const seconds = -Math.log(1 - 0.95 * Math.random()) / (0.6 + 9 * this.wind * gust);
        this._timer = setTimeout(() => this._next(), 1000 * Math.min(2.5, 0.07 + seconds));
    }
}
