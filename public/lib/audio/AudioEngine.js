import * as Tone from 'tone';

// Tone schedules everything 0.1 s ahead by default, which is heard as lag when a
// key is pressed. The demos are played live, so events happen at once. A demo that
// schedules sequences on the Transport can raise this again.
Tone.getContext().lookAhead = 0;

// An engine works all the time it runs, even in silence, and a page may hold a dozen demos: together
// they take more than the computer can give, and the sound breaks up. So an engine sleeps from the
// start until startAudio, and again after restAudio.
let asleep = true, resting = null;
const engine = () => Tone.getContext().rawContext;
engine().suspend();

/**
 * Puts the engine to sleep once nothing sounds, echoes and reverberation included. For a demo
 * that has been left for another (panel.js calls it); startAudio wakes it.
 */
export function restAudio() {
    if (asleep || resting) return;
    let quiet = 0;
    resting = setInterval(() => {
        quiet = [...buses].every(bus => bus.silent) ? quiet + 1 : 0;
        if (quiet < 3) return;
        stayAwake();
        asleep = true;
        engine().suspend();
    }, 250);
}

function stayAwake() {
    clearInterval(resting);
    resting = null;
}

/**
 * Browsers keep audio suspended until the page receives a user gesture. Call this
 * from inside a pointer or key handler before the first note; later calls return
 * immediately.
 *
 * Do not await it before playing. Schedule the note right after calling it: while
 * the context is suspended its clock stands still, so the note starts as soon as audio
 * resumes. Awaiting lets a quick tap's noteOff run before its noteOn, which leaves a
 * sustained sound (noise, a synth) playing forever.
 */
export async function startAudio() {
    stayAwake();
    // The state still says `running` for a moment after the engine is sent to sleep.
    const wake = asleep || Tone.getContext().state !== 'running';
    asleep = false;
    if (wake) await engine().resume();
}

/** The audio clock, in seconds: the time notes are scheduled against. */
export function audioNow() {
    return Tone.immediate();
}

/** Converts a MIDI note number to Tone's scientific pitch name (60 → "C4"). */
export function midiToNote(midi) {
    return Tone.Frequency(midi, 'midi').toNote();
}

/** Converts a MIDI note number to frequency in Hz, at A4 = 440 Hz. */
export function midiToFrequency(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Converts a frequency in Hz to a fractional MIDI number, at A4 = 440 Hz. */
export function frequencyToMidi(hz) {
    return 69 + 12 * Math.log2(hz / 440);
}

/** The nearest note to a frequency and how far off it is, in cents (1/100 semitone). */
export function nearestNote(hz) {
    const midi = frequencyToMidi(hz);
    const nearest = Math.round(midi);
    return { midi: nearest, name: midiToNote(nearest), cents: Math.round((midi - nearest) * 100) };
}

/** Every MasterBus, for restAudio to listen to. */
const buses = new Set();

/**
 * The last stage before the speakers: a volume control and a limiter. Every demo
 * routes its sound through one MasterBus, so distortion or runaway delay feedback
 * cannot exceed full scale.
 */
export class MasterBus {
    /** @param {object} [opts] @param {number} [opts.volume] in dB. */
    constructor({ volume = -6 } = {}) {
        this.input = new Tone.Gain();
        this._volume = new Tone.Volume(volume);
        this._limiter = new Tone.Limiter(-1);
        this.input.chain(this._volume, this._limiter, Tone.getDestination());
        this._meter = new Tone.Analyser('waveform', 1024);
        this.input.connect(this._meter);
        buses.add(this);
    }

    /** Whether nothing can be heard at the moment (under -66 dB). */
    get silent() { return this._meter.getValue().every(x => Math.abs(x) < 0.0005); }

    /** Output level in dB. */
    get volume() { return this._volume.volume.value; }
    set volume(db) { this._volume.volume.rampTo(db, 0.05); }
}
