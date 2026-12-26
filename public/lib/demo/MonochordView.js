import { CanvasView, dot, strokePath, INSET, GRID } from './CanvasView.js';
import { COLORS } from './colors.js';

const RING = 1.6;   // seconds a plucked string is drawn moving

/**
 * Two strings of one kind, the lower one whole and the upper one cut short by a bridge to drag:
 * `onMove(length)` gives its sounding length as a share of the whole (0.5 to 1), which settles on
 * one of `stops` near it. Small marks on the string show the stops. A string touched elsewhere is
 * plucked (`onPluck(0)` the lower, `onPluck(1)` the upper). `pluck(i)` draws string `i` moving:
 * the blur a string leaves between its fixed ends.
 */
export class MonochordView extends CanvasView {
    constructor(canvas, { length = 2 / 3, stops = [], onMove = () => {}, onPluck = () => {} } = {}) {
        super(canvas);
        Object.assign(this, { length, stops });
        this._plucked = [-Infinity, -Infinity];
        let dragging = false;
        this.onDrag((x, y, first) => {
            const { width, ys } = this._box(), at = (x - INSET) / width;
            if (first) {
                const upper = y < (ys[0] + ys[1]) / 2;
                dragging = upper && Math.abs(x - INSET - this.length * width) < 1.5 * GRID;
                if (!dragging) onPluck(upper ? 1 : 0);
                return;
            }
            if (!dragging) return;
            const near = this.stops.find(s => Math.abs(s - at) * width < 6);
            this.setLength(near ?? Math.max(0.5, Math.min(1, at)));
            onMove(this.length);
        });
    }

    setLength(length) { this.length = length; this.invalidate(); }

    pluck(i) { this._plucked[i] = performance.now(); this.animated = true; }

    _box() {
        const { width: w, height: h } = this.viewport;
        return { width: w - 2 * INSET, ys: [h / 2 + h / 5, h / 2 - h / 5], reach: Math.min(20, h / 9) };
    }

    draw(ctx) {
        const { width, ys, reach } = this._box(), now = performance.now();
        this.animated = this._plucked.some(t => now - t < 1000 * RING);
        [1, this.length].forEach((length, i) => {
            const y = ys[i], end = INSET + length * width, t = (now - this._plucked[i]) / 1000;
            // What the bridge cuts off is still there, silent.
            if (length < 1) strokePath(ctx, [[end, y], [INSET + width, y]], COLORS.well, 2.5);
            if (i) for (const stop of this.stops) dot(ctx, INSET + stop * width, y + 1.75 * GRID, COLORS.ink, 2);
            if (t < RING) {
                const a = reach * Math.sqrt(length) * Math.exp(-2.6 * t), curve = side =>
                    Array.from({ length: 41 }, (_, k) => [INSET + (k / 40) * length * width, y + side * a * Math.sin(Math.PI * k / 40)]);
                ctx.fillStyle = i ? COLORS.primary : COLORS.secondary;
                ctx.beginPath();
                [...curve(-1), ...curve(1).reverse()].forEach(([x, v], k) => (k ? ctx.lineTo(x, v) : ctx.moveTo(x, v)));
                ctx.fill();
            }
            strokePath(ctx, [[INSET, y], [end, y]], COLORS.ink, 2.5);
            dot(ctx, INSET, y, COLORS.ink, 4);
            if (!i) dot(ctx, end, y, COLORS.ink, 4);
        });
        // The bridge, a wedge under the upper string.
        const x = INSET + this.length * width, y = ys[1];
        ctx.fillStyle = COLORS.ink;
        ctx.beginPath();
        ctx.moveTo(x, y - 2);
        ctx.lineTo(x + 9, y + GRID + 2);
        ctx.lineTo(x - 9, y + GRID + 2);
        ctx.fill();
    }
}
