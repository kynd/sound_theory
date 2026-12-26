import { CanvasView, dot, strokePath, INSET, GRID } from './CanvasView.js';
import { COLORS } from './colors.js';

const HARMONICS = 16;
const BARS = 96;    // height of the harmonic bars

/**
 * A plucked string in slow motion, and under it how strongly each of its first 16
 * harmonics moves, as bars, the fundamental on the left. The motion is that of a
 * `StringModel`, `slowness` times slower than it sounds. Pulling the string with the
 * pointer and letting go calls `onPluck(position, height)`.
 */
export class StringView extends CanvasView {
    constructor(canvas, { model, slowness = 200, onPluck = () => {} }) {
        super(canvas, { animated: true });
        this.model = model;
        this.slowness = slowness;
        this._pull = null;
        this._owed = 0;
        this.onDrag((x, y) => {
            const { x0, width, middle, reach } = this._box();
            const position = Math.max(0.03, Math.min(0.97, (x - x0) / width));
            const height = Math.max(-1, Math.min(1, (middle - y) / reach));
            this._pull = { position, height };
            this.model.pluck(position, height);
        }, () => {
            const { position, height } = this._pull;
            this._pull = null;
            onPluck(position, height);
        });
    }

    /** Whether the string is being held. */
    get held() { return this._pull !== null; }

    _box() {
        const { width: w, height: h } = this.viewport;
        const top = INSET, bottom = h - INSET - BARS - INSET;
        return { x0: INSET, width: w - 2 * INSET, middle: (top + bottom) / 2, reach: (bottom - top) / 2 };
    }

    draw(ctx, w, h, seconds) {
        const { model } = this;
        const { x0, width, middle, reach } = this._box();
        if (!this.held) {
            this._owed += (seconds * model.sampleRate) / this.slowness;
            for (; this._owed >= 1; this._owed--) model.step();
        }
        const bar = width / HARMONICS;
        // Scaled to the fundamental of a string pulled fully at its middle.
        ctx.fillStyle = COLORS.secondary;
        model.harmonics(HARMONICS).forEach((a, i) => {
            const height = Math.min(1, Math.sqrt(a / 0.81)) * BARS;
            ctx.fillRect(x0 + i * bar + 1, h - INSET - height, bar - 2, height);
        });
        strokePath(ctx, Array.from(model.u, (u, i) => [x0 + (i / model.points) * width, middle - u * reach]), COLORS.ink, 2.5);
        dot(ctx, x0, middle, COLORS.ink, GRID / 4);
        dot(ctx, x0 + width, middle, COLORS.ink, GRID / 4);
        if (this._pull) dot(ctx, x0 + this._pull.position * width, middle - this._pull.height * reach, COLORS.primaryLit);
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
