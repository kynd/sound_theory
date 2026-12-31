import { normalize } from './vibration.js';

/**
 * Two models of a plucked string: the wave equation worked out step by step along the
 * string (`StringModel`), and Karplus and Strong's shortcut, a burst of noise going around
 * a loop (`karplusStrong`); and a section of plucked strings added up from partials
 * (`pizzicato`). Numbers only: play a rendered signal with `BufferPlayer`.
 */

/**
 * The fundamental of an ideal string, in Hz: `length` in meters, `density` (mass per unit
 * length) in kg/m, `tension` in newtons.
 */
export const stringFrequency = ({ length, density, tension }) => Math.sqrt(tension / density) / (2 * length);

// Extra loss for the high harmonics.
const SOFTNESS = 0.004;

/**
 * A plucked string worked out from its harmonics, for a picture: pulled into a corner at `position`
 * (0-1) and `height`, it moves and fades as a `StringModel` does. `at(x, turns, seconds)` is its height
 * at a place along it (0-1) after `turns` periods of the fundamental and `seconds` of fading, and
 * `harmonics(seconds)` how far each harmonic swings by then.
 */
export function pluckedString({ position, height, decay = 4, softness = SOFTNESS, count = 40 }) {
    const strengths = Array.from({ length: count }, (_, i) =>
        2 * height * Math.sin(Math.PI * (i + 1) * position) / ((Math.PI * (i + 1)) ** 2 * position * (1 - position)));
    const harmonics = seconds => strengths.map((strength, i) =>
        strength * Math.exp(-(6.9 / decay + softness * (Math.PI * (i + 1)) ** 2) * seconds));
    return {
        harmonics,
        at: (x, turns, seconds) => harmonics(seconds).reduce((sum, strength, i) =>
            sum + strength * Math.sin(Math.PI * (i + 1) * x) * Math.cos(2 * Math.PI * (i + 1) * turns), 0),
    };
}

/**
 * A string of length 1 held at both ends, as a row of points. Each step moves every point
 * according to its two neighbors (the 1D wave equation by finite differences), with a loss
 * for the whole string and a stronger one for its short wiggles.
 */
export class StringModel {
    /**
     * @param {object} opts
     * @param {number} [opts.frequency]  of the open string, in Hz.
     * @param {number} [opts.sampleRate] steps per second of string time.
     * @param {number} [opts.decay]      seconds for the lowest harmonic to fall by 60 dB.
     * @param {number} [opts.softness]   extra loss for the high harmonics.
     */
    constructor({ frequency = 110, sampleRate = 48000, decay = 4, softness = SOFTNESS } = {}) {
        const k = 1 / sampleRate, speed = 2 * frequency;
        const loss = 6.9 / decay;
        // The spacing of the points must be no finer than the wave moves in one step.
        this.points = Math.floor(1 / Math.sqrt(speed * speed * k * k + 4 * softness * k));
        const h = 1 / this.points;
        this.frequency = frequency;
        this.sampleRate = sampleRate;
        this._spring = (speed * k / h) ** 2;
        this._smooth = (2 * softness * k) / (h * h);
        this._keep = 1 - loss * k;
        this._scale = 1 / (1 + loss * k);
        this.u = new Float64Array(this.points + 1);
        this._before = new Float64Array(this.points + 1);
        this._next = new Float64Array(this.points + 1);
    }

    /** Holds the string at `height` at `position` (0–1), at rest, ready to be let go. */
    pluck(position, height = 1) {
        for (let i = 0; i <= this.points; i++) {
            const x = i / this.points;
            this.u[i] = height * (x < position ? x / position : (1 - x) / (1 - position));
        }
        this.u[0] = this.u[this.points] = 0;
        this._before.set(this.u);
    }

    /** One step of 1 / sampleRate seconds. */
    step() {
        const { u, _before: b, _next: next, _spring: s, _smooth: m, _keep: keep, _scale: scale } = this;
        for (let i = 1; i < this.points; i++) {
            const bend = u[i + 1] - 2 * u[i] + u[i - 1];
            const bendBefore = b[i + 1] - 2 * b[i] + b[i - 1];
            next[i] = scale * (2 * u[i] - keep * b[i] + s * bend + m * (bend - bendBefore));
        }
        this._before = u; this.u = next; this._next = b;
    }

    /** Runs the string for `seconds` and returns the motion at `pickup` (0–1) as a signal. */
    render(seconds, { pickup = 0.13, peak = 0.8 } = {}) {
        const out = new Float32Array(Math.round(seconds * this.sampleRate));
        const at = Math.round(pickup * this.points);
        for (let i = 0; i < out.length; i++) {
            // The speed of the string there, as a magnetic pickup senses it.
            out[i] = this.u[at] - this._before[at];
            this.step();
        }
        return normalize(out, peak);
    }
}

/**
 * Karplus and Strong's plucked string (1983): a burst of noise one period long goes around
 * a loop, and on every pass each sample is averaged with its neighbor. `damping` (0–0.5) is
 * the neighbor's share, `feedback` how much of the level a pass keeps, and `blend` the
 * chance that a sample keeps its sign: 1 is a string, 0.5 a drum. `random` can be replaced
 * to repeat a pluck.
 */
export function karplusStrong({ frequency = 220, seconds = 2, sampleRate = 48000, damping = 0.5, feedback = 0.998, blend = 1, peak = 0.8, random = Math.random } = {}) {
    // The averaging holds the wave back by `damping` samples; the rest of the period is
    // the loop, with a fraction of a sample made up by interpolation.
    const delay = sampleRate / frequency - damping;
    const whole = Math.floor(delay), part = delay - whole;
    const out = new Float32Array(Math.round(seconds * sampleRate));
    for (let i = 0; i < out.length; i++) {
        if (i < whole + 2) { out[i] = i < Math.round(sampleRate / frequency) ? 2 * random() - 1 : 0; continue; }
        const a = out[i - whole], b = out[i - whole - 1], c = out[i - whole - 2] ?? 0;
        const now = a * (1 - part) + b * part, then = b * (1 - part) + c * part;
        const sign = blend >= 1 || random() < blend ? 1 : -1;
        out[i] = sign * feedback * ((1 - damping) * now + damping * then);
    }
    return normalize(out, peak);
}

/** The violin family's strongest body resonances: [Hz, width in Hz, gain]. */
const BODY = [[280, 60, 1.6], [470, 90, 1.8], [750, 180, 0.9], [1200, 400, 0.6]];

/**
 * A chord section's plucked note (pizzicato), added up from its partials: a string pulled
 * aside by a soft fingertip a quarter of the way along, which mutes every fourth partial
 * and rounds off the high ones, sounding through a wooden body. With no bow and a finger
 * for a nut, it dies away fast, the high partials and the high notes fastest. A few
 * `players`, a little apart in tune and time, make it a section.
 */
export function pizzicato({ frequency = 220, seconds = 1.2, sampleRate = 48000, players = 3, peak = 0.8 } = {}) {
    const out = new Float32Array(Math.round(seconds * sampleRate));
    // Seconds for the first partial to fall by 60 dB: about 1 at A3, less higher up.
    const ring = 1.0 * (220 / frequency) ** 0.4;
    for (let p = 0; p < players; p++) {
        const cents = players > 1 ? 10 * (p / (players - 1) - 0.5) : 0;
        const from = Math.round(p * 0.004 * sampleRate);
        const f0 = frequency * 2 ** (cents / 1200);
        for (let n = 1; n * f0 < Math.min(6000, sampleRate / 2); n++) {
            const f = n * f0 * Math.sqrt(1 + 0.0001 * n * n);   // a real string is a little stiff
            const body = BODY.reduce((sum, [at, width, gain]) => sum + gain / (1 + ((f - at) / width) ** 2), 0.5);
            const level = body * Math.sin(n * Math.PI * 0.27) / n * Math.exp(-((f / 2600) ** 1.5));
            const keep = 10 ** (-3 / (ring / (1 + 0.35 * (n - 1)) * sampleRate));
            // Each partial by recursion: x(t) = 2 cos(w) x(t-1) - x(t-2), shrinking as it goes.
            const w = 2 * Math.PI * f / sampleRate, turn = 2 * Math.cos(w) * keep, back = keep * keep;
            let before = 0, now = level * Math.sin(w);
            for (let i = from; i < out.length; i++) {
                out[i] += now;
                const next = turn * now - back * before;
                before = now; now = next;
            }
        }
    }
    // No click at either end.
    const fadeIn = Math.round(0.002 * sampleRate), fadeOut = Math.round(0.03 * sampleRate);
    for (let i = 0; i < fadeIn; i++) out[i] *= i / fadeIn;
    for (let i = 0; i < fadeOut; i++) out[out.length - 1 - i] *= i / fadeOut;
    return normalize(out, peak);
}
