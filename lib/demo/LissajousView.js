import { CanvasView, dot, strokePath, INSET } from './CanvasView.js';
import { COLORS } from './colors.js';

const GHOSTS = 14;       // earlier figures shown behind the current one
const GHOST_GAP = 0.05;  // seconds between them

/** The square at the top of the stage, as its center and half its side. */
function square(viewport) {
    const { width: w, height: h } = viewport;
    const r = Math.max(32, Math.min(w, h) / 2 - INSET);
    return { cx: w / 2, cy: INSET + r, r };
}

/**
 * A Lissajous figure: a point that swings `p` times across while it swings `q` times up
 * and down, drawn in black. `phase` (0–1 of a vertical swing) sets where the vertical swing
 * starts. `drift` turns the phase by that many vertical swings per second, as when the two
 * tones are not quite in tune, and the figures it has just passed through follow in the secondary color.
 */
export class LissajousView extends CanvasView {
    constructor(canvas, { p = 2, q = 3, phase = 0.25, drift = 0 } = {}) {
        super(canvas, { animated: true });
        Object.assign(this, { p, q, phase, drift });
        this._turned = 0;
    }

    /** Goes back to the figure at `phase`. */
    reset() { this._turned = 0; }

    draw(ctx, w, h, seconds) {
        this._turned = (this._turned + seconds * this.drift) % 1;
        const { cx, cy, r } = square(this.viewport);
        const { p, q } = this;
        const steps = 60 * Math.max(p, q) + 60;
        const figure = phase => Array.from({ length: steps + 1 }, (_, i) => {
            const t = (2 * Math.PI * i) / steps;
            return [cx + r * Math.sin(p * t), cy - r * Math.sin(q * t + 2 * Math.PI * phase)];
        });
        const now = this.phase + this._turned;
        if (this.drift) {
            for (let k = GHOSTS; k >= 1; k--) {
                ctx.globalAlpha = (1 - k / (GHOSTS + 1)) * 0.8;
                strokePath(ctx, figure(now - k * GHOST_GAP * this.drift), COLORS.secondaryLit, 1.5);
            }
            ctx.globalAlpha = 1;
        }
        strokePath(ctx, figure(now), COLORS.ink, 2.5);
    }
}

/**
 * A harmonograph's drawing: a pen moved across and up and down by pendulums that slow to
 * a stop. `across` and `along` are lists of pendulums `{ frequency, amplitude, phase }` (in
 * swings per second of the picture, amplitudes adding up to 1 at most, phase 0–1), and
 * `fade` is the time in seconds for a swing to shrink to a third. `begin()` starts a new
 * sheet; the pen then draws for `length` seconds.
 */
export class HarmonographView extends CanvasView {
    constructor(canvas, { across, along, fade = 12, length = 40 }) {
        super(canvas, { animated: true });
        Object.assign(this, { across, along, fade, length });
        this.time = 0;
        this.running = false;
        this._points = [];
    }

    begin() { this.time = 0; this.running = true; this._points = []; }

    /** Shows the whole drawing at once, for the current settings. */
    complete() { this.time = this.length; this._points = this._trace(0, this.length); }

    /** How far the swing has shrunk, from 1 at the start. */
    get size() { return Math.exp(-this.time / this.fade); }

    _at(t) {
        const swing = list => list.reduce((sum, { frequency, amplitude, phase }) =>
            sum + amplitude * Math.sin(2 * Math.PI * (frequency * t + phase)), 0);
        const size = Math.exp(-t / this.fade);
        return [size * swing(this.across), size * swing(this.along)];
    }

    _trace(from, to) {
        const fastest = Math.max(...[...this.across, ...this.along].map(p => p.frequency));
        const step = 1 / (48 * fastest), points = [];
        for (let t = from; t < to; t += step) points.push(this._at(t));
        return points;
    }

    draw(ctx, w, h, seconds) {
        if (this.running) {
            const to = Math.min(this.length, this.time + seconds);
            for (const point of this._trace(this.time, to)) this._points.push(point);
            this.time = to;
            if (to >= this.length) this.running = false;
        }
        const { cx, cy, r } = square(this.viewport);
        const points = this._points.map(([x, y]) => [cx + r * x, cy - r * y]);
        if (points.length < 2) return;
        // The line itself is thin, since a drawing crosses itself hundreds of times.
        strokePath(ctx, points, COLORS.ink, 0.8);
        if (this.running) dot(ctx, ...points[points.length - 1], COLORS.primaryLit, 7);
    }
}
