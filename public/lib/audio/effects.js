import * as Tone from 'tone';

/**
 * Effects described as data: a factory for the Tone node and the parameters a demo
 * can expose. Panels are generated from `params`, so a new parameter appears in every
 * demo that shows the effect.
 *
 * A parameter has `key`, `label`, `min`, `max`, `value` (its default), and `apply`,
 * which writes a value to the node. Optional: `step`, `unit` ('Hz', 's'),
 * `scale: 'log'` for a slider that moves evenly in octaves or decades, and
 * `live: false` for a parameter that is expensive to change and should only apply
 * when the slider is released.
 *
 * Every effect with a dry/wet mix starts at Mix 0, so a chain is transparent until
 * the user turns an effect up.
 */
const MIX = {
    key: 'mix', label: 'Mix', min: 0, max: 1, step: 0.01, value: 0,
    apply: (node, v) => node.wet.rampTo(v, 0.05),
};

/** Any node with a dry/wet mix (`wet`, 0-1) around it, as Tone's own effects have. */
class Blend extends Tone.ToneAudioNode {
    constructor(node) {
        super();
        this.name = 'Blend';
        this.node = node;
        this.input = new Tone.Gain();
        this.output = new Tone.CrossFade(0);
        this.wet = this.output.fade;
        this.input.connect(this.output.a);
        this.input.chain(node, this.output.b);
    }

    dispose() {
        super.dispose();
        this.node.dispose();
        return this;
    }
}

/** A tube stage's curve: it flattens the peaks smoothly, the lower half sooner than the upper if `lean` is above 0. */
const tube = lean => Float32Array.from({ length: 2049 }, (_, i) => {
    const x = 6 * (i / 1024 - 1);
    return Math.tanh(x < 0 ? x * (1 + lean) : x) / (x < 0 ? 1 + 0.4 * lean : 1);
});

/**
 * A guitar amplifier and its speaker. The low end is cut and the middle raised before the
 * distortion, so that chords stay clear; two tube stages follow, with the fizz of the first
 * filtered out ahead of the second; and the speaker, which cannot play much above 5 kHz, thumps
 * around 110 Hz and barks around 2.5 kHz. A guitar is usually recorded twice for a wide sound: a
 * second amp, set a little apart and a few milliseconds late, stands on the other side (`width`).
 */
class GuitarAmp extends Tone.ToneAudioNode {
    constructor() {
        super();
        this.name = 'GuitarAmp';
        this.input = new Tone.Gain();
        this.output = new Tone.Gain();
        const { rawContext } = Tone.getContext(), made = this._nodes = [];
        const filter = (type, frequency, { Q = 0.7, gain = 0 } = {}) => { const node = rawContext.createBiquadFilter(); Object.assign(node, { type }); node.frequency.value = frequency; node.Q.value = Q; node.gain.value = gain; made.push(node); return node; };
        const gain = value => { const node = rawContext.createGain(); node.gain.value = value; made.push(node); return node; };
        const shaper = lean => { const node = rawContext.createWaveShaper(); node.curve = tube(lean); node.oversample = '4x'; made.push(node); return node; };
        this._sides = [{ mid: 720, bark: 2500, late: 0 }, { mid: 860, bark: 2900, late: 0.013 }].map(({ mid, bark, late }) => {
            const drive = gain(1), second = gain(1), makeup = gain(1), top = [0.55, 1.3].map(Q => filter('lowpass', 4800, { Q: 20 * Math.log10(Q) }));
            const panner = rawContext.createStereoPanner(), delay = rawContext.createDelay(0.05);
            delay.delayTime.value = late;
            made.push(panner, delay);
            const line = [delay, filter('highpass', 120), filter('peaking', mid, { gain: 7 }), drive, shaper(0.35),
                filter('highpass', 40), filter('lowpass', 6500), second, shaper(0),
                filter('highpass', 75, { Q: 2 }), filter('peaking', 110, { gain: 4, Q: 1.2 }), filter('peaking', 420, { gain: -4, Q: 0.9 }), filter('peaking', bark, { gain: 5, Q: 1 }),
                ...top, makeup, panner];
            Tone.connect(this.input, line[0]);
            line.reduce((from, to) => { from.connect(to); return to; });
            Tone.connect(panner, this.output);
            return { drive, second, makeup, top, panner };
        });
        this.width = 0.6;
    }

    /** Both stages are driven harder together: 0 only warms the sound, 1 squares it off. */
    set drive(v) {
        this._drive = v;
        for (const { drive, second } of this._sides) {
            drive.gain.setTargetAtTime(0.1 * 150 ** v, Tone.now(), 0.02);
            second.gain.setTargetAtTime(0.25 * 10 ** v, Tone.now(), 0.02);
        }
        this._level();
    }
    set tone(hz) { for (const { top } of this._sides) for (const { frequency } of top) frequency.setTargetAtTime(hz, Tone.now(), 0.02); }
    /** At 0, the first amp alone in the middle. */
    set width(v) {
        this._width = v;
        this._sides.forEach(({ panner }, i) => panner.pan.setTargetAtTime(i ? v : -v, Tone.now(), 0.02));
        this._level();
    }
    // The second amp comes in with the width, and a softer drive is turned up to be as loud as a hard one (measured).
    _level() {
        const second = Math.min(1, 3 * this._width), driven = 0.025 * 1500 ** (this._drive ?? 0.6), loud = 0.08 * (1 + 0.37 / driven);
        this._sides.forEach(({ makeup }, i) => makeup.gain.setTargetAtTime(loud * (i ? second : 1), Tone.now(), 0.02));
    }

    dispose() {
        super.dispose();
        for (const node of this._nodes) node.disconnect();
        this.input.dispose();
        this.output.dispose();
        return this;
    }
}

export const EFFECTS = [
    {
        // Starts transparent: no reduction until the threshold comes down and the ratio up.
        id: 'compressor', label: 'Compressor',
        create: () => new Tone.Compressor({ threshold: 0, ratio: 1, attack: 0.005, release: 0.15 }),
        params: [
            { key: 'threshold', label: 'Threshold', min: -60, max: 0, step: 1, value: 0, unit: 'dB',
              apply: (node, v) => { node.threshold.value = v; } },
            { key: 'ratio', label: 'Ratio', min: 1, max: 20, step: 0.5, value: 1,
              apply: (node, v) => { node.ratio.value = v; } },
            { key: 'attack', label: 'Attack', min: 0.001, max: 0.1, step: 0.001, value: 0.005, scale: 'log', unit: 's',
              apply: (node, v) => { node.attack.value = v; } },
            // How gradually it sets in around the threshold.
            { key: 'knee', label: 'Knee', min: 0, max: 40, step: 1, value: 30, unit: 'dB',
              apply: (node, v) => { node.knee.value = v; } },
        ],
    },
    {
        // A narrow band of the sound, moved up and down by a pedal: heel (0) to toe (1).
        id: 'wah', label: 'Wah',
        create: () => new Blend(new Tone.Filter({ type: 'bandpass', Q: 3 })),
        params: [
            { key: 'pedal', label: 'Pedal', min: 0, max: 1, step: 0.01, value: 0.5,
              apply: ({ node }, v) => node.frequency.rampTo(350 * 6 ** v, 0.02) },
            MIX,
        ],
    },
    {
        // A filter that opens as the sound gets louder, the "wah" of an envelope follower.
        id: 'autowah', label: 'Auto-wah',
        create: () => new Tone.AutoWah({ baseFrequency: 150, octaves: 5, sensitivity: -30, Q: 4 }),
        params: [
            { key: 'base', label: 'Base', min: 50, max: 1000, step: 1, value: 150, scale: 'log', unit: 'Hz',
              apply: (node, v) => { node.baseFrequency = v; } },
            { key: 'octaves', label: 'Octaves', min: 1, max: 8, step: 0.5, value: 5,
              apply: (node, v) => { node.octaves = v; } },
            MIX,
        ],
    },
    {
        // A copy a few milliseconds late, whose delay wavers by up to 3.5 ms, and its pitch with it.
        id: 'chorus', label: 'Chorus',
        create: () => new Tone.Chorus({ frequency: 1.5, delayTime: 3.5 }).start(),
        params: [
            { key: 'rate', label: 'Rate', min: 0.1, max: 8, step: 0.1, value: 1.5,
              apply: (node, v) => node.frequency.rampTo(v, 0.05) },
            { key: 'depth', label: 'Depth', min: 0, max: 1, step: 0.01, value: 0.7,
              apply: (node, v) => { node.depth = 3.5 * v / node.delayTime; } },
            // The depth, a share of the delay, is set again so that the copy wavers as much as before.
            { key: 'delay', label: 'Delay', min: 3.5, max: 30, step: 0.5, value: 3.5,
              apply: (node, v) => { const wavers = node.depth * node.delayTime; node.delayTime = v; node.depth = wavers / v; } },
            MIX,
        ],
    },
    {
        // The same with a much shorter delay, sweeping up to 3 ms, and part of the result fed back in:
        // the copy cancels a row of evenly spaced frequencies, which move as the delay does.
        id: 'flanger', label: 'Flanger',
        create: () => new Tone.Chorus({ frequency: 0.2, delayTime: 1.5, spread: 0 }).start(),
        params: [
            { key: 'rate', label: 'Rate', min: 0.05, max: 5, step: 0.05, value: 0.2,
              apply: (node, v) => node.frequency.rampTo(v, 0.05) },
            { key: 'depth', label: 'Depth', min: 0, max: 1, step: 0.01, value: 0.8,
              apply: (node, v) => { node.depth = v; } },
            { key: 'feedback', label: 'Feedback', min: 0, max: 0.9, step: 0.01, value: 0.5,
              apply: (node, v) => node.feedback.rampTo(v, 0.05) },
            MIX,
        ],
    },
    {
        // Two filters that shift the phase and leave the level alone: mixed with the dry sound, they
        // cancel two frequencies, which sweep up and down.
        id: 'phaser', label: 'Phaser',
        create: () => new Tone.Phaser({ frequency: 0.5, octaves: 3, baseFrequency: 350, stages: 2, Q: 0.5 }),
        params: [
            { key: 'rate', label: 'Rate', min: 0.05, max: 8, step: 0.05, value: 0.5,
              apply: (node, v) => node.frequency.rampTo(v, 0.05) },
            { key: 'octaves', label: 'Octaves', min: 1, max: 6, step: 0.5, value: 3,
              apply: (node, v) => { node.octaves = v; } },
            MIX,
        ],
    },
    {
        // Fewer bits per sample: the grainy, crunchy sound of early samplers.
        id: 'bitcrush', label: 'Bit crusher',
        create: () => new Tone.BitCrusher({ bits: 8 }),
        params: [
            { key: 'bits', label: 'Bits', min: 2, max: 16, step: 1, value: 8,
              apply: (node, v) => { node.bits.value = v; } },
            MIX,
        ],
    },
    {
        // A slow pitch wobble, like worn tape or a warped record.
        id: 'vibrato', label: 'Vibrato',
        create: () => new Tone.Vibrato({ frequency: 0.6, depth: 0.1 }),
        params: [
            { key: 'rate', label: 'Rate', min: 0.1, max: 10, step: 0.1, value: 0.6,
              apply: (node, v) => node.frequency.rampTo(v, 0.05) },
            { key: 'depth', label: 'Depth', min: 0, max: 1, step: 0.01, value: 0.1,
              apply: (node, v) => node.depth.rampTo(v, 0.05) },
            MIX,
        ],
    },
    {
        id: 'distortion', label: 'Distortion',
        create: () => new Tone.Distortion({ oversample: '4x' }),
        params: [
            { key: 'drive', label: 'Drive', min: 0, max: 1, step: 0.01, value: 0.4,
              apply: (node, v) => { node.distortion = v; } },
            MIX,
        ],
    },
    {
        // A guitar amplifier and its speaker, from a little warmth to a wall of sound.
        id: 'amp', label: 'Guitar amp',
        create: () => new Blend(new GuitarAmp()),
        params: [
            { key: 'drive', label: 'Drive', min: 0, max: 1, step: 0.01, value: 0.6,
              apply: ({ node }, v) => { node.drive = v; } },
            { key: 'tone', label: 'Tone', min: 1500, max: 8000, step: 1, value: 4800, scale: 'log', unit: 'Hz',
              apply: ({ node }, v) => { node.tone = v; } },
            { key: 'width', label: 'Width', min: 0, max: 1, step: 0.01, value: 0.6,
              apply: ({ node }, v) => { node.width = v; } },
            // How loud it comes out, however hard it is driven.
            { key: 'level', label: 'Level', min: -24, max: 6, step: 1, value: 0, unit: 'dB',
              apply: ({ node }, v) => { node.output.gain.rampTo(10 ** (v / 20), 0.02); } },
            MIX,
        ],
    },
    {
        id: 'filter', label: 'Filter',
        create: () => new Tone.Filter({ type: 'lowpass', rolloff: -12 }),
        params: [
            { key: 'cutoff', label: 'Cutoff', min: 40, max: 20000, step: 1, value: 20000, scale: 'log', unit: 'Hz',
              apply: (node, v) => node.frequency.rampTo(v, 0.02) },
            { key: 'resonance', label: 'Resonance', min: 0.1, max: 15, step: 0.1, value: 1,
              apply: (node, v) => node.Q.rampTo(v, 0.02) },
        ],
    },
    {
        id: 'delay', label: 'Delay',
        create: () => new Tone.FeedbackDelay({ maxDelay: 1 }),
        params: [
            { key: 'time', label: 'Time', min: 0.02, max: 1, step: 0.01, value: 0.25, unit: 's',
              apply: (node, v) => node.delayTime.rampTo(v, 0.05) },
            { key: 'feedback', label: 'Feedback', min: 0, max: 0.9, step: 0.01, value: 0.35,
              apply: (node, v) => node.feedback.rampTo(v, 0.05) },
            MIX,
        ],
    },
    {
        id: 'reverb', label: 'Reverb',
        create: () => new Tone.Reverb({ preDelay: 0.01 }),
        params: [
            // Changing the decay renders a new impulse response.
            { key: 'decay', label: 'Decay', min: 0.2, max: 10, step: 0.1, value: 2.5, unit: 's', live: false,
              apply: (node, v) => { node.decay = v; } },
            MIX,
        ],
    },
];

/** The chain every instrument demo uses unless it asks for others. */
export const DEFAULT_CHAIN = ['distortion', 'filter', 'delay', 'reverb'];

/**
 * A fixed series of effects between `input` and `output`, in the order given.
 * Connect an instrument to `input` and `output` onward to a MasterBus.
 */
export class EffectChain {
    /** @param {string[]} [ids] effect ids, in signal order. Defaults to DEFAULT_CHAIN. */
    constructor(ids = DEFAULT_CHAIN) {
        this.input = new Tone.Gain();
        this.output = new Tone.Gain();
        this.effects = ids.map(id => {
            const def = EFFECTS.find(d => d.id === id);
            if (!def) throw new Error(`Unknown effect: ${id}`);
            const node = def.create();
            const values = {};
            for (const param of def.params) {
                values[param.key] = param.value;
                param.apply(node, param.value);
            }
            return { def, node, values };
        });
        this.input.chain(...this.effects.map(fx => fx.node), this.output);
    }

    connect(destination) { this.output.connect(destination); return this; }

    get(id, key) { return this._effect(id).values[key]; }

    set(id, key, value) {
        const fx = this._effect(id);
        const param = fx.def.params.find(p => p.key === key);
        if (!param) throw new Error(`Unknown parameter: ${id}.${key}`);
        fx.values[key] = value;
        param.apply(fx.node, value);
    }

    dispose() {
        this.effects.forEach(fx => fx.node.dispose());
        this.input.dispose();
        this.output.dispose();
    }

    _effect(id) {
        const fx = this.effects.find(e => e.def.id === id);
        if (!fx) throw new Error(`Effect not in chain: ${id}`);
        return fx;
    }
}

/**
 * A long echo that repeats: a delay of up to `longest` seconds whose output goes back into it,
 * a little duller each time. `set({ time, feedback })`: the first echo is `feedback` as loud as
 * the sound, the next `feedback` as loud as that. Unlike the `delay` effect, it is long enough
 * to hold a whole phrase. `clear()` silences the echoes under way.
 */
export class EchoLine {
    constructor({ longest = 6 } = {}) {
        this.input = new Tone.Gain();
        this.output = new Tone.Gain();
        this._send = new Tone.Gain(0.5);
        this._tone = new Tone.Filter({ type: 'lowpass', frequency: 5000, Q: 0.3 });
        this._delay = new Tone.Delay({ delayTime: 1, maxDelay: longest });
        this.input.connect(this.output);
        this.input.connect(this._delay);
        this._delay.chain(this._tone, this._send);
        this._send.fan(this.output, this._delay);
    }

    connect(destination) { this.output.connect(destination); return this; }

    set({ time, feedback }) {
        if (time !== undefined) this._delay.delayTime.rampTo(time, 0.05);
        if (feedback !== undefined) this._send.gain.rampTo(feedback, 0.05);
        this._level = feedback ?? this._level;
    }

    /** Lets the line run empty: nothing goes round for as long as it is. */
    clear() {
        const { gain } = this._send, now = Tone.now(), end = now + this._delay.delayTime.value + 0.05;
        gain.cancelScheduledValues(now);
        gain.rampTo(0, 0.1, now);
        clearTimeout(this._timer);
        this._timer = setTimeout(() => gain.rampTo(this._level, 0.05), 1000 * (end - now));
    }
}
