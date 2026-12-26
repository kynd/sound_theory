import { CanvasView, CellImage, HEIGHT_RAMP, dot, GRID, INSET } from './CanvasView.js';
import { COLORS } from './colors.js';
import { RippleTank } from '../audio/waves.js';

const CELL = 2.5;           // CSS pixels to a cell of water

/**
 * A ripple tank filling the stage, seen from above, its height drawn in color
 * (`HEIGHT_RAMP`). `sources` (`{ x, y, frequency, amplitude, moving }`, places from 0 to 1
 * across the tank, frequency in swings per second of the picture) push the water up and down, shown
 * as black dots; `listener` is a dot in the third color. Both can be dragged. `pace` is the
 * steps the water takes per second. `onStep(view, seconds)` runs before each frame, to move
 * a source or follow the listener.
 */
export class RippleTankView extends CanvasView {
    constructor(canvas, { sources, listener = null, pace = 240, onStep = () => {} }) {
        super(canvas, { animated: true });
        Object.assign(this, { sources, listener, pace, onStep });
        sources.forEach(s => { s.turn = 0; });
        this._owed = 0;
        this.resized();
        let held = null;
        this.onDrag((x, y, first) => {
            const { w, h } = this._box();
            x -= INSET; y -= INSET;
            if (first) {
                // The nearest dot within reach.
                held = [...(this.listener ? [this.listener] : []), ...this.sources.filter(s => !s.moving)]
                    .map(d => ({ d, far: Math.hypot(d.x * w - x, d.y * h - y) }))
                    .sort((a, b) => a.far - b.far).find(({ far }) => far < 3 * GRID)?.d ?? this.listener;
            }
            if (!held) return;
            held.x = Math.max(0.02, Math.min(0.98, x / w));
            held.y = Math.max(0.02, Math.min(0.98, y / h));
        });
    }

    resized() {
        const { w, h } = this._box();
        this.tank = new RippleTank(w / CELL, h / CELL);
        this._image = new CellImage(this.tank.width, this.tank.height);
    }

    _box() {
        const { width, height } = this.viewport;
        return { w: Math.max(32, width - 2 * INSET), h: Math.max(32, height - 2 * INSET) };
    }

    /** Cells a wave crosses per second of the picture. */
    get speed() { return this.tank.speed * this.pace; }

    /** From one place to another (each 0–1 across the tank), in cells: `{ dx, dy, distance }`. */
    between(from, to) {
        const dx = (to.x - from.x) * this.tank.width, dy = (to.y - from.y) * this.tank.height;
        return { dx, dy, distance: Math.hypot(dx, dy) };
    }

    draw(ctx, width, height, seconds) {
        const { w, h } = this._box();
        this.onStep(this, seconds);
        const { tank } = this;
        this._owed = Math.min(12, this._owed + seconds * this.pace);
        const steps = Math.floor(this._owed);
        this._owed -= steps;
        for (let i = 0; i < steps; i++) {
            for (const s of this.sources) {
                s.turn = (s.turn + s.frequency / this.pace) % 1;
                // A moving source is spread along the way it came in this frame.
                const back = s.moving ? (1 - (i + 1) / steps) * s.moving * seconds : 0;
                tank.push(s.x * tank.width - back, s.y * tank.height, 0.34 * (s.amplitude ?? 1) * (s.frequency * 40 / this.pace) * Math.sin(2 * Math.PI * s.turn));
            }
            tank.step();
        }
        ctx.save();
        const { u, cols, margin } = tank;
        this._image.paint((c, r) => HEIGHT_RAMP[Math.round(127.5 + 127.5 * Math.tanh(1.6 * u[(r + margin) * cols + c + margin]))]);
        ctx.translate(INSET, INSET);
        ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
        this._image.drawTo(ctx, 0, 0, w, h);
        for (const s of this.sources) dot(ctx, s.x * w, s.y * h, COLORS.ink);
        if (this.listener) dot(ctx, this.listener.x * w, this.listener.y * h, COLORS.thirdLit);
        ctx.restore();
    }
}
