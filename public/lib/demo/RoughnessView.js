import { CanvasView, CellImage, colorRamp, dot, drawLabels, strokePath, INSET, GRID } from './CanvasView.js';
import { COLORS } from './colors.js';

/**
 * A filled curve with a black marker to drag along it: `setCurve(values)` gives
 * evenly spaced heights (0 and up, scaled to the tallest unless `top` is set), and `marks`
 * (`{ at, label }`, 0–1 across) name places under it; a mark with a `row` (0 or 1) stays
 * on that line, for two scales under one curve. Dragging calls `onChange(at)`.
 */
export class CurveView extends CanvasView {
    constructor(canvas, { marks = [], at = 0, onChange = () => {} } = {}) {
        super(canvas);
        this.marks = marks;
        this.at = at;
        this.values = [0, 0];
        this.top = null;
        this.onDrag(x => {
            this.at = Math.max(0, Math.min(1, (x - INSET) / (this.viewport.width - 2 * INSET)));
            this.invalidate();
            onChange(this.at);
        }, undefined, { keepScroll: true });
    }

    setCurve(values) { this.values = values; this.invalidate(); }
    setAt(at) { this.at = at; this.invalidate(); }

    draw(ctx, w, h) {
        const { values } = this;
        const x0 = INSET, width = w - 2 * INSET, top = INSET;
        const bottom = h - INSET - (this.marks.length ? 2 * GRID : 0);
        const most = this.top ?? Math.max(1e-9, ...values);
        const yOf = v => bottom - Math.min(1, v / most) * (bottom - top);
        ctx.fillStyle = COLORS.secondary;
        ctx.beginPath();
        ctx.moveTo(x0, bottom);
        values.forEach((v, i) => ctx.lineTo(x0 + (i / (values.length - 1)) * width, yOf(v)));
        ctx.lineTo(x0 + width, bottom);
        ctx.fill();

        // Without a row, a name too close to the one before it drops to a second line.
        const line = h - INSET - GRID / 2;
        drawLabels(ctx, this.marks.map(({ at, label, row }) => ({
            text: label, x: x0 + at * width, places: row === undefined ? [line, line + GRID] : [line + row * GRID],
        })), 4);
        const x = x0 + this.at * width, place = this.at * (values.length - 1), k = Math.min(values.length - 2, Math.floor(place));
        const v = values[k] + (place - k) * (values[k + 1] - values[k]);
        strokePath(ctx, [[x, top], [x, bottom]], COLORS.ink, 2);
        dot(ctx, x, yOf(v), COLORS.ink, 7);
    }
}

const MAP_RAMP = colorRamp([
    [0, COLORS.ground], [0.45, COLORS.secondary], [1, COLORS.primary],
]);

/**
 * A square map of a quantity over two others: `setMap(values, size)` gives a `size` ×
 * `size` lattice, the first row at the bottom, white where it is least, through the
 * secondary color to the primary. `places` (`{ x, y, label }`, 0–1) are named on it, each over its dot (on a
 * small map, only those with room; the first come first), and
 * dragging the marker calls `onChange(x, y)`. It snaps to a multiple of 1 / `steps` near
 * one, when `steps` is given.
 */
export class MapView extends CanvasView {
    constructor(canvas, { places = [], at = { x: 0, y: 0 }, steps = 0, onChange = () => {} } = {}) {
        super(canvas);
        this.places = places;
        this.at = at;
        this.onDrag((px, py) => {
            const { x, y, size } = this._box();
            const snap = v => {
                const c = Math.max(0, Math.min(1, v));
                if (!steps) return c;
                const near = Math.round(c * steps) / steps;
                return Math.abs(near - c) * steps < 0.3 ? near : c;
            };
            this.at = { x: snap((px - x) / size), y: snap(1 - (py - y) / size) };
            this.invalidate();
            onChange(this.at.x, this.at.y);
        });
    }

    setMap(values, size) {
        // The colors run over all but the lowest and highest few percent, which are the
        // unisons at the corner and the clusters beside it.
        const sorted = Float32Array.from(values).sort();
        const low = sorted[Math.floor(0.015 * sorted.length)], high = sorted[Math.floor(0.97 * sorted.length)];
        this._image = new CellImage(size, size);
        this._image.paint((c, r) => MAP_RAMP[Math.round(255 * Math.max(0, Math.min(1, (values[(size - 1 - r) * size + c] - low) / (high - low))))]);
        this.invalidate();
    }

    setAt(x, y) { this.at = { x, y }; this.invalidate(); }

    _box() {
        const { width: w, height: h } = this.viewport;
        const size = Math.max(64, Math.min(w, h) - 2 * INSET);
        return { x: Math.round((w - size) / 2), y: INSET, size };
    }

    draw(ctx) {
        const { x, y, size } = this._box();
        this._image?.drawTo(ctx, x, y, size, size);
        const spots = this.places.map(p => ({ text: p.label, x: x + p.x * size, y: y + (1 - p.y) * size }));
        const named = drawLabels(ctx, spots.map(s => ({ ...s, places: [s.y - 14] })), 4);
        for (const spot of named) dot(ctx, spot.x, spot.y, COLORS.ink, 3);
        dot(ctx, x + this.at.x * size, y + (1 - this.at.y) * size, COLORS.thirdLit);
    }
}
