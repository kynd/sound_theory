import { CanvasView, CellImage, HEIGHT_RAMP, INSET } from './CanvasView.js';
import { COLORS } from './colors.js';

const CELLS = 150;

/**
 * A round drumhead from above, its height drawn in color (`HEIGHT_RAMP`), moving as a sum
 * of modes: `setModes([{ mode, amplitude, decay }, …])` starts them together from rest, each
 * a `drumModes` mode, with `decay` in seconds of the picture. The lowest mode swings once
 * every `period` seconds. `steady` keeps them going at full size, each mode at the top of
 * its swing first. Pressing the skin calls `onStrike(x, y)`, from −1 to 1.
 */
export class DrumheadView extends CanvasView {
    constructor(canvas, { modes, period = 1.6, onStrike = () => {} }) {
        super(canvas, { animated: true });
        this.period = period;
        this.steady = false;
        this.time = 0;
        this._active = [];
        this._image = new CellImage(CELLS, CELLS);
        // Every mode's shape over the cells inside the rim, worked out once.
        this._inside = [];
        for (let r = 0; r < CELLS; r++) for (let c = 0; c < CELLS; c++) {
            const x = (2 * (c + 0.5)) / CELLS - 1, y = (2 * (r + 0.5)) / CELLS - 1;
            if (x * x + y * y < 1.03) this._inside.push({ i: r * CELLS + c, r: Math.min(1, Math.hypot(x, y)), angle: Math.atan2(y, x) });
        }
        const table = 400;
        this._shapes = new Map(modes.map(mode => {
            const along = Float32Array.from({ length: table + 1 }, (_, k) => mode.shape(k / table, mode.sine ? Math.PI / (2 * mode.m) : 0));
            const values = Float32Array.from(this._inside, ({ r, angle }) =>
                along[Math.round(r * table)] * (mode.sine ? Math.sin(mode.m * angle) : Math.cos(mode.m * angle)));
            return [mode, values];
        }));
        this._height = new Float32Array(this._inside.length);
        this._colors = new Uint32Array(CELLS * CELLS);
        this.onDrag((px, py, first) => {
            const { cx, cy, radius } = this._head();
            const x = (px - cx) / radius, y = (py - cy) / radius;
            if (first && x * x + y * y < 0.95) onStrike(x, y);
        });
    }

    setModes(list) {
        this._active = list.filter(m => Math.abs(m.amplitude) > 1e-4);
        this.time = 0;
    }

    _head() {
        const { width: w, height: h } = this.viewport;
        const radius = Math.max(32, Math.min(w, h) / 2 - INSET);
        return { cx: w / 2, cy: INSET + radius, radius };
    }

    draw(ctx, w, h, seconds) {
        this.time += seconds;
        const { _height: z, _inside: inside, _colors: colors } = this;
        z.fill(0);
        for (const { mode, amplitude, decay } of this._active) {
            const turn = (2 * Math.PI * mode.ratio * this.time) / this.period;
            const now = this.steady ? amplitude * Math.cos(turn) : amplitude * Math.sin(turn) * Math.pow(0.001, this.time / decay);
            if (Math.abs(now) < 1e-3) continue;
            const shape = this._shapes.get(mode);
            for (let i = 0; i < z.length; i++) z[i] += now * shape[i];
        }
        for (let i = 0; i < z.length; i++) {
            // Tanh keeps the strongest crests from flattening into one color.
            colors[inside[i].i] = HEIGHT_RAMP[Math.round(127.5 + 127.5 * Math.tanh(z[i]))];
        }
        this._image.paint((c, r) => colors[r * CELLS + c]);

        const { cx, cy, radius } = this._head();
        // The rim: a disk a little larger than the skin.
        ctx.fillStyle = COLORS.ink;
        ctx.beginPath(); ctx.arc(cx, cy, radius + 4, 0, 2 * Math.PI); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, radius, 0, 2 * Math.PI); ctx.clip();
        this._image.drawTo(ctx, cx - radius, cy - radius, 2 * radius, 2 * radius);
        ctx.restore();
    }
}
