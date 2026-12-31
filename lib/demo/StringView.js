import { CanvasView, dot, strokePath, INSET, GRID } from './CanvasView.js';
import { COLORS } from './colors.js';
import { pluckedString } from '../audio/strings.js';

const HARMONICS = 16;
const BARS = 96;    // height of the harmonics' bars

/**
 * A plucked string in slow motion over the colored arc it swings in.
 * The motion is `slowness` times slower than the string's `frequency`, but it fades as fast as the
 * sound does (`ring`, seconds, for 60 dB). The string is `length` long, a share of the width, and
 * `thickness` pixels thick; `set` changes these and the frequency at any time. Pulling it and letting
 * go calls `onPluck(position, height)`; `pluck(position, height)` sets it swinging, `still()` stops it.
 * `bars` adds, below it, how strongly each of the first 16 harmonics is moving, the fundamental on the left.
 * A height is at most sin(π · position), so near its ends the string can be pulled less far.
 */
export class StringView extends CanvasView {
    constructor(canvas, { length = 1, thickness = 2.5, frequency = 100, slowness = 100, ring = 3, bars = false, onPluck = () => {} } = {}) {
        super(canvas);
        Object.assign(this, { length, thickness, frequency, slowness, ring, bars });
        this._swing = null;
        this._pull = null;
        this.onDrag((x, y) => {
            const { width, middle, reach } = this._box();
            const position = Math.max(0.03, Math.min(0.97, (x - INSET) / width)), most = Math.sin(Math.PI * position);
            this._swing = null;
            this._pull = { position, height: Math.max(-most, Math.min(most, (middle - y) / reach)) };
            this.invalidate();
        }, () => {
            const { position, height } = this._pull;
            this._pull = null;
            this.still();
            onPluck(position, height);
        });
    }

    set(shape) {
        Object.assign(this, shape);
        this.invalidate();
    }

    pluck(position, height) {
        this._swing = {
            string: pluckedString({ position, height, decay: this.ring }),
            // The smallest arc that holds the string all the way: it touches the corner pulled.
            arc: Math.abs(height) / Math.sin(Math.PI * position),
            turns: 0, age: 0,
        };
        this.animated = true;
    }

    still() { this._swing = null; this.animated = false; this.invalidate(); }

    _box() {
        const { width: w, height: h } = this.viewport;
        const middle = (this.bars ? h - BARS - INSET : h) / 2;
        // A shorter string swings less.
        return { width: (w - 2 * INSET) * this.length, middle, reach: Math.min(64, middle - INSET) * Math.sqrt(this.length) };
    }

    draw(ctx, w, h, seconds) {
        const { width, middle, reach } = this._box(), end = INSET + width, swing = this._swing;
        const line = (f, count = 120) => Array.from({ length: count + 1 }, (_, k) => [INSET + (k / count) * width, middle - reach * f(k / count)]);
        if (this.bars && (swing || this._pull)) {
            const bar = (w - 2 * INSET) / HARMONICS;
            // Scaled to the fundamental of a string pulled fully at its middle.
            ctx.fillStyle = COLORS.secondary;
            (swing?.string ?? pluckedString(this._pull)).harmonics(swing?.age ?? 0).slice(0, HARMONICS).forEach((a, i) => {
                const height = Math.min(1, Math.sqrt(Math.abs(a) / 0.81)) * BARS;
                ctx.fillRect(INSET + i * bar + 1, h - INSET - height, bar - 2, height);
            });
        }
        if (this._pull) {
            const at = [INSET + this._pull.position * width, middle - this._pull.height * reach];
            strokePath(ctx, [[INSET, middle], at, [end, middle]], COLORS.ink, this.thickness);
            dot(ctx, ...at, COLORS.primaryLit);
        } else if (swing) {
            const size = swing.arc * Math.exp(-6.9 * swing.age / this.ring), arc = side => line(x => side * size * Math.sin(Math.PI * x));
            ctx.fillStyle = COLORS.primary;
            ctx.beginPath();
            [...arc(1), ...arc(-1).reverse()].forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.fill();
            strokePath(ctx, line(x => swing.string.at(x, swing.turns, swing.age)), COLORS.ink, this.thickness);
            swing.age += seconds;
            swing.turns += seconds * this.frequency / this.slowness;
            if (swing.age > this.ring) this.still();
        } else strokePath(ctx, [[INSET, middle], [end, middle]], COLORS.ink, this.thickness);
        dot(ctx, INSET, middle, COLORS.ink, GRID / 4);
        dot(ctx, end, middle, COLORS.ink, GRID / 4);
    }
}

/**
 * The wave inside a Karplus–Strong loop: one period of a rendered `signal`, then the next,
 * `passesPerSecond` at a time, so the noise can be seen wearing down into a tone.
 */
export class LoopWaveView extends CanvasView {
    constructor(canvas, { passesPerSecond = 12 } = {}) {
        super(canvas);
        canvas.parentElement.classList.add('dp-plot');
        this.passesPerSecond = passesPerSecond;
        this._pass = 0;
    }

    /** Shows a signal from its first period, each `period` samples long (may be a fraction). */
    show(signal, period) {
        Object.assign(this, { signal, period, _pass: 0, animated: true });
        this.invalidate();
    }

    draw(ctx, w, h, seconds) {
        const middle = h / 2;
        if (!this.signal) { strokePath(ctx, [[INSET, middle], [w - INSET, middle]], COLORS.ink, 2); return; }
        const { signal, period } = this;
        this._pass += seconds * this.passesPerSecond;
        const last = Math.floor(signal.length / period) - 2;
        if (this._pass >= last) { this._pass = last; this.animated = false; }
        const start = Math.floor(this._pass) * period, count = Math.floor(period);
        const points = Array.from({ length: count + 1 }, (_, i) => {
            const at = start + i, k = Math.floor(at), t = at - k;
            return [INSET + (i / count) * (w - 2 * INSET), middle - (signal[k] * (1 - t) + signal[k + 1] * t) * (h / 2 - INSET)];
        });
        strokePath(ctx, points, COLORS.ink, 2);
    }
}
