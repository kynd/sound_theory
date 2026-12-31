import * as Tone from 'tone';
import { DRUM_NOTES, HeldNote, createInstrument } from './instruments.js';
import { EffectChain } from './effects.js';
import { NoteLoop } from './sequence.js';

/**
 * Short phrases that go around while an effect on them is changed, as data.
 *
 * - `sounds`: what plays, one at a time: a phrase (`instrument`, `tempo`, `beats`, `notes` as in
 *   NoteLoop), or, without notes, the instrument held as a drone. `level` in dB goes on top of the
 *   instrument's own.
 * - `modes`: the ways to treat it, one at a time: `effects` in signal order, `settings` by effect
 *   and parameter, `level` in dB, which makes the treated sound about as loud as the plain one,
 *   and `show`, the parameters a demo offers. A `level` that depends on the settings is a function
 *   of the chain.
 */
const D = DRUM_NOTES;
const sixteenths = (cells, midis, gate = 1) => cells.flatMap((velocity, i) => (velocity ? midis.map(midi => ({ at: i / 4, beats: gate / 4, midi, velocity })) : []));

// Two bars of drums, with a loud backbeat and quiet strokes between.
const DRUMS = [
    ...[0, 1.75, 2.5, 4, 5.5, 6.5, 6.75].map(at => ({ at, beats: 0.25, midi: D.kick, velocity: at % 4 ? 0.65 : 0.9 })),
    ...[1, 3, 5, 7].map(at => ({ at, beats: 0.25, midi: D.snare, velocity: 1 })),
    ...[1.75, 2.25, 3.75, 4.75, 5.75, 6.25, 7.5, 7.75].map(at => ({ at, beats: 0.25, midi: D.snare, velocity: 0.12 })),
    ...Array.from({ length: 16 }, (_, i) => ({ at: i / 2, beats: 0.25, midi: D.hat, velocity: i % 2 ? 0.3 : 0.6 })),
];

// Strummed E9 chords, hard and soft.
const STRUM = [
    ...sixteenths([1, 0, 0, 0.3, 0, 0.35, 0.9, 0, 0.3, 0, 0.9, 0.3, 0, 0.3, 0.6, 0.3], [56, 62, 66, 71], 0.9),
    ...sixteenths([1, 0, 0, 0.3, 0, 0.35, 0.9, 0, 0.3, 0.5, 0, 0.5, 1, 0, 0, 0], [56, 62, 66, 71], 0.9).map(n => ({ ...n, at: n.at + 4 })),
];

// Am9 and Fmaj9, a string at a time, left to ring for the bar.
const ARPEGGIO = [[45, 52, 59, 60, 64, 67, 64, 60], [41, 52, 57, 60, 64, 67, 64, 60]].flatMap((chord, bar) =>
    chord.map((midi, i) => ({ at: 4 * bar + i / 2, beats: i < 4 ? 4 - i / 2 : 1, midi, velocity: i ? 0.6 : 0.8 })));

// Power chords with silence after them.
const STABS = [[0, 40, 0.5], [0.75, 40, 0.5], [1.5, 43, 0.75], [4, 45, 0.5], [4.75, 43, 0.5], [5.5, 40, 0.75]].flatMap(([at, root, beats]) =>
    [root, root + 7, root + 12].map(midi => ({ at, beats, midi, velocity: 0.8 })));

// The browser's compressor makes up for only a part of what it takes away: this is the rest, so the
// drums stay about as loud however hard they are pressed.
const madeUp = chain => -1 - 0.2 * chain.get('compressor', 'threshold') * (1 - 1 / chain.get('compressor', 'ratio'));

const guitar = (tempo, notes, { instrument = 'guitar-electric', level = 0 } = {}) => ({ id: 'guitar', label: 'Guitar', instrument, level, tempo, beats: 8, notes });
const DIRTY = { distortion: { drive: 0.6, mix: 1 }, reverb: { decay: 3, mix: 0.45 } };
const DIRTY_SHOW = [['distortion', 'drive'], ['reverb', 'decay'], ['reverb', 'mix']];

export const EFFECT_LOOPS = {
    compressor: {
        sounds: [{ id: 'drums', label: 'Drums', instrument: 'drums', tempo: 92, beats: 8, notes: DRUMS }],
        modes: [{ id: 'compressor', label: 'Compressor', effects: ['compressor'], level: madeUp,
                  settings: { compressor: { threshold: -30, ratio: 6, attack: 0.005, knee: 6 } },
                  show: [['compressor', 'threshold'], ['compressor', 'ratio'], ['compressor', 'attack']] }],
    },
    wah: {
        sounds: [guitar(96, STRUM, { level: 4 })],
        modes: [
            { id: 'pedal', label: 'Pedal', effects: ['wah'], level: 8, settings: { wah: { pedal: 0.5, mix: 1 } }, show: [['wah', 'pedal']] },
            { id: 'auto', label: 'Auto', effects: ['autowah'], level: -6, settings: { autowah: { base: 200, octaves: 4, mix: 1 } },
              show: [['autowah', 'base'], ['autowah', 'octaves']] },
        ],
    },
    modulation: {
        sounds: [guitar(84, ARPEGGIO, { instrument: 'guitar', level: 6 }), { id: 'noise', label: 'Noise', instrument: 'white-noise' }],
        modes: [
            { id: 'chorus', label: 'Chorus', effects: ['chorus'], level: 0, settings: { chorus: { delay: 20, mix: 0.5 } }, show: [['chorus', 'rate'], ['chorus', 'depth']] },
            { id: 'flanger', label: 'Flanger', effects: ['flanger'], level: 0, settings: { flanger: { mix: 0.5 } }, show: [['flanger', 'rate'], ['flanger', 'depth'], ['flanger', 'feedback']] },
            { id: 'phaser', label: 'Phaser', effects: ['phaser'], level: 0, settings: { phaser: { mix: 0.5 } }, show: [['phaser', 'rate'], ['phaser', 'octaves']] },
        ],
    },
    order: {
        sounds: [guitar(104, STABS, { level: 3 })],
        modes: [
            { id: 'reverb-last', label: 'Reverb last', effects: ['distortion', 'reverb'], level: -1, settings: DIRTY, show: DIRTY_SHOW },
            { id: 'reverb-first', label: 'Reverb first', effects: ['reverb', 'distortion'], level: -1, settings: DIRTY, show: DIRTY_SHOW },
        ],
    },
};

/**
 * One of EFFECT_LOOPS, playing. Every mode runs all the time and only the chosen one is let
 * through, so a change of `mode`, or to the plain sound (`on = false`), is heard at once. `input`
 * is the plain sound and `output` what is heard. `left` is the left side of the output alone, for
 * a picture of an effect that differs from side to side. `set(effect, key, value)` changes a
 * parameter in every mode that has it. Same start/stop/playing contract as a continuous source.
 */
export class EffectLoop {
    constructor({ sounds, modes }) {
        this.sounds = sounds;
        this.modes = modes;
        this.input = new Tone.Gain();
        this.output = new Tone.Gain();
        const split = new Tone.Split(2);
        this.output.connect(split);
        this.left = new Tone.Gain();
        split.connect(this.left, 0, 0);
        this._dry = new Tone.Gain(0).connect(this.output);
        this.input.connect(this._dry);
        this._ways = modes.map(({ effects, settings, level }) => {
            const chain = new EffectChain(effects), gate = new Tone.Gain(0).connect(this.output);
            for (const id of effects) for (const [key, value] of Object.entries(settings[id])) chain.set(id, key, value);
            this.input.connect(chain.input);
            chain.connect(gate);
            return { chain, gate, level: typeof level === 'function' ? level : () => level };
        });
        this._sources = sounds.map(({ instrument: id, notes, beats, tempo, level = 0 }) => {
            const instrument = createInstrument(id).connect(new Tone.Gain(Tone.dbToGain(level)).connect(this.input));
            return { ready: instrument.ready, player: notes ? new NoteLoop(instrument, { notes, beats, tempo }) : new HeldNote(instrument, 60) };
        });
        this.ready = Promise.all(this._sources.map(s => s.ready));
        this._sound = this._mode = 0;
        this._on = true;
        this._route();
    }

    connect(destination) { this.output.connect(destination); return this; }

    get mode() { return this.modes[this._mode].id; }
    set mode(id) { this._mode = this.modes.findIndex(m => m.id === id); this._route(); }

    get sound() { return this.sounds[this._sound].id; }
    set sound(id) {
        const { playing } = this;
        this.stop();
        this._sound = this.sounds.findIndex(s => s.id === id);
        if (playing) this.start();
    }

    get on() { return this._on; }
    set on(value) { this._on = value; this._route(); }

    /** A parameter's value in the chosen mode. */
    get(effect, key) { return this._ways[this._mode].chain.get(effect, key); }

    set(effect, key, value) {
        this.modes.forEach(({ effects }, i) => { if (effects.includes(effect)) this._ways[i].chain.set(effect, key, value); });
        this._route();
    }

    get playing() { return this._sources[this._sound].player.playing; }
    start() { this._sources[this._sound].player.start(); }
    stop() { this._sources[this._sound].player.stop(); }

    /** How far through the phrase it is, 0-1, or null when stopped or a drone. */
    progress() {
        const { player } = this._sources[this._sound], at = player.position?.();
        return at == null ? null : at / player.beats;
    }

    _route() {
        this._dry.gain.rampTo(this._on ? 0 : 1, 0.03);
        this._ways.forEach(({ chain, gate, level }, i) => gate.gain.rampTo(this._on && i === this._mode ? Tone.dbToGain(level(chain)) : 0, 0.03));
    }
}
