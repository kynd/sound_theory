import { CanvasView, CellImage, colorRamp, strokePath, INSET } from './CanvasView.js';
import { COLORS } from './colors.js';
import { grainWidth } from '../audio/grains.js';

const SIDE = 96;     // height of the wave above a grain, and width of its spectrum beside it

/**
 * One grain in time (across) and frequency (up): an oval as long as the grain lasts
 * and as tall as the band it takes up, its wave above it, and its spectrum on the
 * right. The frame spans `seconds` and 0 to `maxFrequency` Hz, both to scale.
 */
export class GrainView extends CanvasView {
    constructor(canvas, { frequency, length, seconds = 0.1, maxFrequency = 1000 }) {
        super(canvas);
        Object.assign(this, { frequency, length, seconds, maxFrequency });
    }

    set(frequency, length) { Object.assign(this, { frequency, length }); this.invalidate(); }

    draw(ctx, w, h) {
        const { frequency, length, seconds, maxFrequency } = this;
        const width = w - 3 * INSET - SIDE, height = h - 3 * INSET - SIDE;
        const x0 = INSET, y0 = 2 * INSET + SIDE;
        const cx = x0 + width / 2, cy = y0 + height - (frequency / maxFrequency) * height;
        ctx.fillStyle = COLORS.well;
        ctx.fillRect(x0, y0, width, height);
        ctx.save();
        ctx.beginPath(); ctx.rect(x0, y0, width, height); ctx.clip();
        ctx.fillStyle = COLORS.primary;
        ctx.beginPath();
        ctx.ellipse(cx, cy, ((length / seconds) * width) / 2, ((grainWidth(length) / maxFrequency) * height) / 2, 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();

        const spread = (Math.SQRT2 * length) / 4, steps = Math.round(width * 2);
        strokePath(ctx, Array.from({ length: steps + 1 }, (_, i) => {
            const t = (i / steps - 0.5) * seconds;
            const v = Math.exp(-0.5 * (t / spread) ** 2) * Math.cos(2 * Math.PI * frequency * t);
            return [x0 + (i / steps) * width, INSET + SIDE / 2 - (v * SIDE) / 2];
        }), COLORS.ink, 2);

        const band = (Math.SQRT2 * grainWidth(length)) / 4, side = x0 + width + INSET;
        ctx.fillStyle = COLORS.secondary;
        ctx.beginPath();
        ctx.moveTo(side, y0 + height);
        for (let y = 0; y <= height; y += 0.5) {
            const f = (y / height) * maxFrequency;
            ctx.lineTo(side + SIDE * Math.exp(-0.5 * ((f - frequency) / band) ** 2), y0 + height - y);
        }
        ctx.lineTo(side, y0);
        ctx.fill();
    }
}

/**
 * A field of time (across) by frequency (up, evenly in Hz) to paint grains on, each
 * an oval as long and as tall as it is in the sound. A drag leaves a trail of grains
 * `grainLength` seconds long and calls `onChange()`; `setTime(seconds)` moves the playhead,
 * and grains it crosses are lit.
 */
export class GrainField extends CanvasView {
    constructor(canvas, { grains, seconds, low = 100, high = 1100, grainLength = 0.03, onChange = () => {} }) {
        super(canvas);
        Object.assign(this, { grains, seconds, low, high, grainLength });
        this.time = -1;
        let last = null;
        this.onDrag((px, py, first) => {
            const { x, y, w, h } = this._box();
            const s = (px - x) / w, t = 1 - (py - y) / h;
            if (s < 0 || s >= 1 || t < 0 || t > 1) return;
            if (!first && last && Math.hypot(px - last[0], py - last[1]) < 9) return;
            last = [px, py];
            this.grains.push({ time: s * seconds, frequency: low + t * (high - low), length: this.grainLength });
            this.invalidate();
            onChange();
        });
    }

    setTime(seconds) { this.time = seconds; this.invalidate(); }

    _box() {
        const { width: w, height: h } = this.viewport;
        return { x: INSET, y: INSET, w: w - 2 * INSET, h: h - 2 * INSET };
    }

    draw(ctx) {
        const { x, y, w, h } = this._box();
        ctx.fillStyle = COLORS.well;
        ctx.fillRect(x, y, w, h);
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        for (const { time, frequency, length } of this.grains) {
            const sounding = this.time >= 0 && Math.abs(this.time - time) < Math.max(0.02, length / 2);
            ctx.fillStyle = sounding ? COLORS.primaryLit : COLORS.primary;
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            ctx.ellipse(x + (time / this.seconds) * w, y + h - ((frequency - this.low) / (this.high - this.low)) * h,
                ((length / this.seconds) * w) / 2, ((grainWidth(length) / (this.high - this.low)) * h) / 2, 0, 0, 2 * Math.PI);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (this.time >= 0) {
            ctx.fillStyle = COLORS.ink;
            ctx.fillRect(x + (this.time / this.seconds) * w - 1, y, 2, h);
        }
        ctx.restore();
    }
}

const SOUND_RAMP = colorRamp([[0, COLORS.well], [0.35, COLORS.secondary], [0.6, COLORS.secondaryLit], [1, COLORS.ink]]);
const FLOOR = 40;    // decibels below the loudest that still show

/**
 * A spectrogram: time across, frequency up, darker the louder, from the well through the
 * secondary color to black. `setValues` takes a `spectrogram` of `columns` × `rows`; `setTime(at)` puts the
 * playhead at 0–1 of the way across, or hides it (−1).
 */
export class SpectrogramView extends CanvasView {
    constructor(canvas, { columns, rows }) {
        super(canvas);
        this.columns = columns;
        this.rows = rows;
        this.at = -1;
        this._image = new CellImage(columns, rows);
    }

    setValues(values) {
        this._image.paint((c, r) => {
            const db = 20 * Math.log10(Math.max(1e-9, values[c * this.rows + (this.rows - 1 - r)]));
            return SOUND_RAMP[Math.round(255 * Math.max(0, 1 + db / FLOOR))];
        });
        this.invalidate();
    }

    setTime(at) { this.at = at; this.invalidate(); }

    draw(ctx, w, h) {
        const width = w - 2 * INSET, height = h - 2 * INSET;
        this._image.drawTo(ctx, INSET, INSET, width, height);
        if (this.at < 0) return;
        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(INSET + this.at * width - 1, INSET, 2, height);
    }
}
