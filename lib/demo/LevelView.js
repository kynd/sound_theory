import * as Tone from 'tone';
import { CanvasView, GRID, INSET, playhead, strokePath } from './CanvasView.js';
import { COLORS } from './colors.js';

const SLICES = 320;     // moments of the loop that keep a level
const FULL = 1.25;      // the level that reaches the picture's edges

/**
 * How loud a loop is from its start to its end, before and after an effect: the level that comes
 * out is a filled shape, and the one that goes in a black line over it. The picture is measured
 * as the loop plays, so what one hears is what is drawn, and stays until the next pass draws over it.
 */
export class LevelView extends CanvasView {
    /**
     * @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap`.
     * @param {object} source  `input` and `output` (Tone nodes), and `progress()`, how far through
     *                         the loop it is (0-1), or null when it is stopped.
     */
    constructor(canvas, source) {
        super(canvas, { animated: true });
        this.source = source;
        this._meters = [source.input, source.output].map(node => {
            const meter = new Tone.Waveform(1024);
            node.connect(meter);
            return meter;
        });
        this._levels = this._meters.map(() => new Float32Array(SLICES));
        this._at = null;
    }

    _measure() {
        const progress = this.source.progress();
        if (progress === null) { this._at = null; return null; }
        const now = Math.min(SLICES - 1, Math.floor(progress * SLICES)), from = this._at ?? now;
        const count = (now - from + SLICES) % SLICES;
        this._meters.forEach((meter, m) => {
            const peak = meter.getValue().reduce((most, v) => Math.max(most, Math.abs(v)), 0);
            // Every slice since the last frame, unless the page has been away.
            for (let k = count < SLICES / 8 ? count : 0; k >= 0; k--) this._levels[m][(now - k + SLICES) % SLICES] = peak;
        });
        this._at = now;
        return progress;
    }

    draw(ctx, w, h) {
        const progress = this._measure();
        const x = i => INSET + (i / (SLICES - 1)) * (w - 2 * INSET), mid = h / 2, reach = h / 2 - GRID;
        const [before, after] = this._levels.map(levels => Array.from(levels, v => Math.min(1, v / FULL) * reach));
        ctx.fillStyle = COLORS.well;
        ctx.fillRect(INSET, mid - 1, w - 2 * INSET, 2);
        ctx.fillStyle = COLORS.primary;
        ctx.beginPath();
        after.forEach((y, i) => ctx.lineTo(x(i), mid - y));
        for (let i = SLICES - 1; i >= 0; i--) ctx.lineTo(x(i), mid + after[i]);
        ctx.fill();
        if (before.some(y => y > 0)) for (const side of [-1, 1]) strokePath(ctx, before.map((y, i) => [x(i), mid + side * y]), COLORS.ink, 1.5);
        if (progress !== null) playhead(ctx, INSET + progress * (w - 2 * INSET), GRID / 2, h - GRID);
    }
}
