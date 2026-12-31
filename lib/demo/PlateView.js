import { CanvasView, dot, INSET } from './CanvasView.js';
import { COLORS } from './colors.js';

const GRAINS = 12000;
const REST = 0.09;      // the least a grain moves, so the lines keep some width
const GRAIN = 1.6;      // size of a grain of sand, in CSS pixels

/**
 * Sand on a square plate, seen from above. Each frame every grain jumps as far as
 * the plate moves under it (`setAmplitude`), at random but a little more toward the quieter
 * side, so the sand leaves the moving parts and stays on the lines that keep still. A dot in the primary color marks where the plate
 * is driven; dragging it calls `onDrive(x, y)`, from 0 to 1 across the plate. While
 * `moving` is false the sand lies still. A fine pattern needs a shorter throw (`reach`).
 */
export class PlateView extends CanvasView {
    constructor(canvas, { grid, driver = { x: 0.5, y: 0.5 }, onDrive = () => {} }) {
        super(canvas, { animated: true });
        this.grid = grid;
        this.driver = driver;
        this.moving = false;
        /** How far the strongest motion throws a grain in one frame, of the plate's side. */
        this.reach = 0.03;
        this.amplitude = new Float32Array(grid * grid);
        this.sand = Float32Array.from({ length: 2 * GRAINS }, () => Math.random());
        this.onDrag((px, py) => {
            const { x, y, size } = this._plate();
            const clamp = v => Math.max(0, Math.min(1, v));
            this.driver = { x: clamp((px - x) / size), y: clamp((py - y) / size) };
            onDrive(this.driver.x, this.driver.y);
        });
    }

    setAmplitude(values) { this.amplitude = values; }

    /** Spreads the sand evenly again. */
    scatter() { for (let i = 0; i < this.sand.length; i++) this.sand[i] = Math.random(); }

    _plate() {
        const { width: w, height: h } = this.viewport;
        const size = Math.max(64, Math.min(w, h) - 2 * INSET);
        return { x: Math.round((w - size) / 2), y: INSET, size };
    }

    _shake(frames) {
        const { grid, amplitude: a, sand } = this;
        for (let i = 0; i < sand.length; i += 2) {
            const gx = sand[i] * (grid - 1), gy = sand[i + 1] * (grid - 1);
            const c = Math.min(grid - 2, Math.floor(gx)), r = Math.min(grid - 2, Math.floor(gy));
            const s = gx - c, t = gy - r, k = r * grid + c;
            const motion = (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + grid] * (1 - s) + a[k + grid + 1] * s) * t;
            const jump = this.reach * frames * Math.min(1, REST + 1.5 * motion);
            // The slope of the motion: grains bounce more often toward the quieter side.
            const sx = (a[k + 1] - a[k]) * (1 - t) + (a[k + grid + 1] - a[k + grid]) * t;
            const sy = (a[k + grid] - a[k]) * (1 - s) + (a[k + grid + 1] - a[k + 1]) * s;
            const steep = Math.hypot(sx, sy) || 1;
            for (let j = 0; j < 2; j++) {
                const v = sand[i + j] + jump * (0.8 * (Math.random() + Math.random() - 1) - 0.13 * (j ? sy : sx) / steep);
                sand[i + j] = v < 0 ? -v : v > 1 ? 2 - v : v;   // the rim turns sand back
            }
        }
    }

    draw(ctx, w, h, seconds) {
        if (this.moving) this._shake(Math.min(2, seconds * 60));
        const { x, y, size } = this._plate();
        ctx.fillStyle = COLORS.well;
        ctx.fillRect(x, y, size, size);
        ctx.fillStyle = COLORS.ink;
        const { sand } = this, span = size - GRAIN;
        for (let i = 0; i < sand.length; i += 2) ctx.fillRect(x + sand[i] * span, y + sand[i + 1] * span, GRAIN, GRAIN);
        dot(ctx, x + this.driver.x * size, y + this.driver.y * size, COLORS.primaryLit);
    }
}
