import * as Tone from 'tone';

/**
 * Sources for the demos that work a sound out as numbers, with the start/stop/playing
 * contract of a continuous source, so `wirePlayButton` drives them all.
 */

/** Samples per second of the audio output: render signals at this rate. */
export function sampleRate() {
    return Tone.getContext().sampleRate;
}

/**
 * Plays a rendered signal (a Float32Array, or a list of them, one per channel), once or
 * in a loop. `render` is called for it at every start when given, so a signal is worked
 * out only when needed; `setSignal` replaces it, going on from the same place when it
 * plays. `onStop` runs when it ends by itself.
 */
export class BufferPlayer {
    constructor({ signal = null, render = null, loop = false, onStop = () => {} } = {}) {
        Object.assign(this, { render, loop, onStop });
        this.output = new Tone.Gain();
        this._source = null;
        if (signal) this.setSignal(signal);
    }

    connect(destination) { this.output.connect(destination); return this; }

    get playing() { return this._source !== null; }

    /** Seconds since the start, or into the loop; -1 when stopped. */
    get position() {
        if (!this.playing) return -1;
        const t = Math.max(0, Tone.immediate() - this._from);
        return this.loop ? t % this._buffer.duration : t;
    }

    setSignal(signal) {
        const at = this.position;
        this._buffer = Tone.ToneAudioBuffer.fromArray(signal);
        if (at >= 0) this._play(this.loop ? at % this._buffer.duration : 0);
    }

    /** Plays what sounds now `rate` times as fast, and so as high, until the next start. */
    setRate(rate, glide = 0.02) { this._source?.playbackRate.rampTo(rate, glide); }

    start() {
        if (this.render) this._buffer = Tone.ToneAudioBuffer.fromArray(this.render());
        this._play(0);
    }

    stop() {
        this._source?.stop(Tone.immediate());
        this._source = null;
    }

    _play(offset) {
        // The old signal fades out under the new one, so a change never clicks.
        this._source?.stop(Tone.immediate());
        const source = new Tone.ToneBufferSource({
            url: this._buffer, loop: this.loop, fadeIn: offset > 0 ? 0.02 : 0, fadeOut: 0.03,
            onended: () => {
                source.dispose();
                if (this._source === source) { this._source = null; this.onStop(); }
            },
        }).connect(this.output);
        this._source = source;
        this._from = Tone.immediate() - offset;
        source.start(Tone.immediate(), offset);
    }
}

/**
 * Sine waves at any frequencies, set all at once: `set([{ frequency, amplitude }, …])`
 * glides each to its new place. The number of them stays as first given.
 */
export class SineBank {
    constructor(partials, { level = 0.5 } = {}) {
        this.level = level;
        this.output = new Tone.Gain(0);
        this._playing = false;
        this._voices = partials.map(({ frequency, amplitude }) => {
            const gain = new Tone.Gain(amplitude).connect(this.output);
            return { gain, osc: new Tone.Oscillator(frequency, 'sine').connect(gain) };
        });
    }

    connect(destination) { this.output.connect(destination); return this; }

    set(partials, glide = 0.03) {
        partials.forEach(({ frequency, amplitude }, i) => {
            this._voices[i].osc.frequency.rampTo(frequency, glide);
            this._voices[i].gain.gain.rampTo(amplitude, glide);
        });
    }

    get playing() { return this._playing; }

    start() {
        this._voices.forEach(v => { if (v.osc.state !== 'started') v.osc.start(); });
        this._playing = true;
        this.output.gain.rampTo(this.level, 0.03);
    }

    stop() {
        this._playing = false;
        this.output.gain.rampTo(0, 0.03);
    }
}

/**
 * One tone heard in different places: its pitch and level follow whatever a picture works
 * out for a listener, frame by frame (`set`). `type` is the oscillator's wave.
 */
export class FollowTone {
    constructor({ frequency = 330, type = 'sine', level = 0.5 } = {}) {
        this.level = level;
        this.osc = new Tone.Oscillator(frequency, type);
        this._loudness = new Tone.Gain(0);
        this.output = new Tone.Gain(0);
        this.osc.chain(this._loudness, this.output);
        this._playing = false;
    }

    connect(destination) { this.output.connect(destination); return this; }

    /** Glides to a frequency (Hz) and a loudness (0–1) in `glide` seconds. */
    set(frequency, loudness, glide = 0.03) {
        this.osc.frequency.rampTo(Math.min(frequency, 12000), glide);
        this._loudness.gain.rampTo(loudness, glide);
    }

    get playing() { return this._playing; }

    start() {
        if (this.osc.state !== 'started') this.osc.start();
        this._playing = true;
        this.output.gain.rampTo(this.level, 0.03);
    }

    stop() {
        this._playing = false;
        this.output.gain.rampTo(0, 0.05);
    }
}

/**
 * Two tones in two ears: the left channel is a picture's x, the right its y, as on an
 * oscilloscope in X-Y mode. Each side is a list of `{ frequency, amplitude }`. `fade(to)`
 * sets the level of both.
 */
export class StereoPair {
    constructor(left, right, { level = 0.4 } = {}) {
        this.output = new Tone.Gain();
        this._merge = new Tone.Merge().connect(this.output);
        this.left = new SineBank(left, { level });
        this.right = new SineBank(right, { level });
        this.left.output.connect(this._merge, 0, 0);
        this.right.output.connect(this._merge, 0, 1);
    }

    connect(destination) { this.output.connect(destination); return this; }
    fade(to, glide = 0.05) { this.output.gain.rampTo(to, glide); }
    get playing() { return this.left.playing; }
    start() { this.left.start(); this.right.start(); }
    stop() { this.left.stop(); this.right.stop(); }
}

/** A sine wave (the carrier) whose frequency another sine wave (the modulator) bends. */
export class FMTone {
    constructor({ frequency = 220, ratio = 1, index = 1, level = 0.5 } = {}) {
        this.output = new Tone.Gain(0);
        this.level = level;
        this._carrier = new Tone.Oscillator(frequency, 'sine').connect(this.output);
        this._bend = new Tone.Gain(0).connect(this._carrier.frequency);
        this._modulator = new Tone.Oscillator(frequency * ratio, 'sine').connect(this._bend);
        this._frequency = frequency;
        this._playing = false;
        this.set(ratio, index);
    }

    connect(destination) { this.output.connect(destination); return this; }

    /** The modulator's frequency over the carrier's, and the modulation index. */
    set(ratio, index) {
        this._modulator.frequency.rampTo(this._frequency * ratio, 0.03);
        // The index is the swing in frequency over the modulator's own frequency.
        this._bend.gain.rampTo(index * this._frequency * ratio, 0.03);
    }

    get playing() { return this._playing; }

    start() {
        if (this._carrier.state !== 'started') { this._carrier.start(); this._modulator.start(); }
        this._playing = true;
        this.output.gain.rampTo(this.level, 0.03);
    }

    stop() {
        this._playing = false;
        this.output.gain.rampTo(0, 0.05);
    }
}
