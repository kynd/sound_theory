import * as Tone from 'tone';

/**
 * Two pulses in one cycle, from a rhythm to an interval: `high` and `low` clicks to a cycle that
 * comes `rate` times a second. At 0.5 it is a polyrhythm; past some 20 clicks a second the ear
 * stops counting, and the pulses are two tones whose frequencies have the same ratio (3 against 2
 * is a perfect fifth). Same start/stop/playing contract as a continuous source.
 */
export class PulsePair {
    constructor({ rate = 0.5, high = 3, low = 2 } = {}) {
        this.output = new Tone.Gain();
        this._state = { rate, counts: [high, low], on: false };
        this._cycle = 0;
        this._heard = 0;
        const context = Tone.getContext();
        this.ready = context.addAudioWorkletModule(new URL('./worklets/pulses.js', import.meta.url).href).then(() => {
            this._node = context.createAudioWorkletNode('pulses', { numberOfInputs: 0, outputChannelCount: [1] });
            this._node.port.onmessage = ({ data }) => { this._cycle = data.cycle; this._heard = performance.now(); };
            this._node.port.postMessage(this._state);
            Tone.connect(this._node, this.output);
        });
    }

    connect(destination) { this.output.connect(destination); return this; }

    get playing() { return this._state.on; }
    get rate() { return this._state.rate; }
    get counts() { return this._state.counts; }

    /** Cycles since the start, for a picture that follows. */
    get cycle() { return this.playing && this._heard ? this._cycle + this.rate * (performance.now() - this._heard) / 1000 : 0; }

    set(change) {
        Object.assign(this._state, change);
        this._node?.port.postMessage(change);
    }

    start() { this._cycle = this._heard = 0; this.set({ on: true }); }
    stop() { this.set({ on: false }); }
}
