import { audioNow, midiToFrequency } from '../audio/AudioEngine.js';
import { synthEnvelopeLevel } from '../audio/instruments.js';
import { CanvasView, INSET, dot, strokePath } from './CanvasView.js';
import { COLORS } from './colors.js';

/**
 * Two small pictures of a `subtractive` SynthEngine at work, after those of the Subtractive
 * Synthesis and Envelopes pages: `follow(engine)`, and they move with its latest note and with
 * its sliders.
 */
class SynthView extends CanvasView {
    constructor(canvas) {
        super(canvas, { animated: true });
        this.engine = null;
    }

    follow(engine) { this.engine = engine; }

    /** Fills a shape above the bottom edge with a pale primary. */
    _fill(ctx, points, bottom) {
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = COLORS.primary;
        ctx.beginPath();
        ctx.moveTo(points[0][0], bottom);
        for (const [x, y] of points) ctx.lineTo(x, y);
        ctx.lineTo(points[points.length - 1][0], bottom);
        ctx.fill();
        ctx.restore();
    }
}

const LOW = 80, HIGH = 10000;           // Hz across the filter's picture
const QUIET = -48, LOUD = 24;           // dB from its bottom to its top
const REST = 48;                        // the note drawn before any is played

/** The strength of harmonic `n` in each wave. */
const HARMONICS = {
    sawtooth: n => 1 / n,
    square: n => (n % 2 ? 1 / n : 0),
    triangle: n => (n % 2 ? 1 / n ** 2 : 0),
    sine: n => (n === 1 ? 1 : 0),
};

/** What two low-pass filters in a row (24 dB per octave) let through at a frequency, in dB. */
function lowpassLevel(hz, cutoff, resonance) {
    const r = (hz / cutoff) ** 2, q = 10 ** (resonance / 20);
    return -20 * Math.log10((1 - r) ** 2 + r / q ** 2);
}

/** The harmonics of the note, faint as the oscillator makes them and black as the filter leaves them, under the filter's curve. */
export class FilterView extends SynthView {
    draw(ctx, w, h) {
        const { engine } = this;
        if (!engine) return;
        const width = w - 2 * INSET, top = INSET, bottom = h - INSET;
        const xOf = hz => INSET + Math.log(hz / LOW) / Math.log(HIGH / LOW) * width;
        const yOf = db => bottom - Math.max(0, Math.min(1, (db - QUIET) / (LOUD - QUIET))) * (bottom - top);
        const cutoff = engine.cutoffAt(audioNow()), resonance = engine.get('resonance');
        const level = hz => lowpassLevel(hz, cutoff, resonance);

        const curve = [];
        for (let x = 0; x <= width; x++) curve.push([INSET + x, yOf(level(LOW * (HIGH / LOW) ** (x / width)))]);
        this._fill(ctx, curve, bottom);

        const base = midiToFrequency(engine.played?.midi ?? REST), strength = HARMONICS[engine.get('wave')];
        ctx.fillStyle = COLORS.ink;
        for (let n = 1; n * base < HIGH; n++) {
            if (!strength(n)) continue;
            const hz = n * base, x = xOf(hz), db = 20 * Math.log10(strength(n));
            // Thinner where they crowd together, so they stay apart.
            const thick = Math.min(2, (xOf(hz + base) - x) / 2);
            for (const [alpha, y] of [[0.3, yOf(db)], [1, yOf(db + level(hz))]]) {
                ctx.globalAlpha = alpha;
                ctx.fillRect(x - thick / 2, y, thick, bottom - y);
            }
        }
        ctx.globalAlpha = 1;
        strokePath(ctx, curve, COLORS.primaryLit, 2);
    }
}

/**
 * The loudness of a note from the moment its key is pressed. The place the note has reached moves
 * along it, waits while the key is held, and goes on when it is let go.
 */
export class NoteEnvelopeView extends SynthView {
    draw(ctx, w, h) {
        const { engine } = this;
        if (!engine) return;
        const { envelope, played } = engine, { attack, decay, release } = envelope;
        // The key is drawn as held a little past the decay.
        const hold = attack + decay + 0.3 * (attack + decay + release), span = hold + release;
        const width = w - 2 * INSET, bottom = h - INSET, height = h - 2 * INSET;
        const xOf = t => INSET + t / span * width, yOf = level => bottom - level * height;

        // The peak is a point of its own, or a short attack would fall between two others.
        const times = [attack, hold, ...Array.from({ length: Math.round(width) + 1 }, (_, i) => i / Math.round(width) * span)].sort((a, b) => a - b);
        const curve = times.map(t => [xOf(t), yOf(synthEnvelopeLevel(t, envelope, hold))]);
        this._fill(ctx, curve, bottom);
        strokePath(ctx, curve, COLORS.ink, 2);

        if (!played) return;
        const now = audioNow(), t = now - played.on, held = (played.off ?? Infinity) - played.on;
        if (t < 0 || t >= held + release) return;
        const x = xOf(t < held ? Math.min(t, hold) : hold + t - held);
        ctx.fillStyle = COLORS.primaryLit;
        ctx.fillRect(x - 0.5, INSET, 1, height);
        dot(ctx, x, yOf(synthEnvelopeLevel(t, envelope, held)), COLORS.primaryLit, 5);
    }
}
