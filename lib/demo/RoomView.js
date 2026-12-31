import { CanvasView, dot, strokePath, INSET } from './CanvasView.js';
import { COLORS } from './colors.js';

const PLOT = 96;     // height of the plot under the room

/**
 * A rectangular room from above, with the paths sound takes from a source (black) to a
 * listener (the third color), and under it each path's arrival, at its time and strength. `setPaths`
 * takes `imagePaths`; the direct path is in the primary color, the reflections in the secondary. `size` is the room's
 * `{ width, height }` in meters. Dragging either dot moves it (`onMove()`), and `pulse()` sends a
 * clap along the paths, `slowness` times slower than sound.
 */
export class RoomView extends CanvasView {
    constructor(canvas, { source, listener, onMove = () => {}, slowness = 60 }) {
        super(canvas);
        Object.assign(this, { source, listener, slowness });
        this.paths = [];
        this.size = { width: 12, height: 8 };
        this._pulse = null;
        let held = null;
        this.onDrag((px, py, first) => {
            const b = this._box();
            const x = (px - b.x) / b.w, y = (py - b.y) / b.h;
            const far = d => Math.hypot((d.x - x) * b.w, (d.y - y) * b.h);
            if (first) held = far(source) < far(listener) ? source : listener;
            held.x = Math.max(0.03, Math.min(0.97, x));
            held.y = Math.max(0.03, Math.min(0.97, y));
            onMove();
        });
    }

    setPaths(paths, size) { this.paths = paths; this.size = size; this.invalidate(); }

    pulse() { this._pulse = 0; this.animated = true; }

    _box() {
        const { width: w, height: h } = this.viewport;
        const most = { w: w - 2 * INSET, h: h - 3 * INSET - PLOT };
        const scale = Math.min(most.w / this.size.width, most.h / this.size.height);
        const bw = this.size.width * scale, bh = this.size.height * scale;
        return { x: (w - bw) / 2, y: INSET + (most.h - bh) / 2, w: bw, h: bh, scale };
    }

    draw(ctx, w, h, seconds) {
        const box = this._box(), { paths } = this;
        const last = Math.max(...paths.map(p => p.distance), 1);
        if (this._pulse !== null) {
            this._pulse += (seconds * 343) / this.slowness;
            if (this._pulse > last + 2) { this._pulse = null; this.animated = false; }
        }
        ctx.fillStyle = COLORS.well;
        ctx.fillRect(box.x, box.y, box.w, box.h);
        const at = ({ x, y }) => [box.x + x * box.scale, box.y + y * box.scale];
        const loudest = Math.max(...paths.map(p => p.gain), 1e-9);
        // Longest first, so the direct path is on top.
        for (const path of [...paths].reverse()) {
            strokePath(ctx, path.points.map(at), path.order ? COLORS.secondaryLit : COLORS.primaryLit, path.order ? 1 + 2.5 * Math.min(1, path.gain / loudest) : 3);
        }
        if (this._pulse !== null) {
            for (const path of paths) {
                if (this._pulse > path.distance) continue;
                let left = this._pulse, k = 1;
                const leg = i => Math.hypot(path.points[i].x - path.points[i - 1].x, path.points[i].y - path.points[i - 1].y);
                while (k < path.points.length - 1 && left > leg(k)) left -= leg(k++);
                const t = left / Math.max(1e-6, leg(k)), a = path.points[k - 1], b = path.points[k];
                dot(ctx, ...at({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }), COLORS.ink, 3);
            }
        }
        dot(ctx, box.x + this.source.x * box.w, box.y + this.source.y * box.h, COLORS.ink);
        dot(ctx, box.x + this.listener.x * box.w, box.y + this.listener.y * box.h, COLORS.thirdLit);

        // Arrivals: time from the clap across, strength up. The span fits the room.
        const bottom = h - INSET, width = w - 2 * INSET;
        for (const path of paths) {
            const x = INSET + (path.distance / (last * 1.02)) * (width - 3), height = Math.max(2, (path.gain / loudest) * PLOT);
            const arrived = this._pulse === null || this._pulse >= path.distance;
            if (!arrived) continue;
            ctx.fillStyle = path.order ? COLORS.secondaryLit : COLORS.primaryLit;
            ctx.fillRect(x, bottom - height, 3, height);
        }
    }
}

/**
 * Rays let go in a room (a `RayRoom`), from above, and under them the level of the sound
 * over time in decibels, 0 at the top to −60 at the bottom: the rays' filled, and as a
 * black line the steady fall that `time` (seconds to −60 dB) predicts. `play(clock)`
 * lets the rays go; `setDecay(levels, step, time)` sets the curves.
 */
export class DecayView extends CanvasView {
    constructor(canvas, { rays }) {
        super(canvas);
        this.rays = rays;
        this.levels = [1, 1];
        this.step = 1;
        this.time = 1;
        this.elapsed = null;
    }

    setDecay(levels, step, time) { Object.assign(this, { levels, step, time }); this.invalidate(); }

    /** Lets the rays go together with a sound that has just started; `clock()` gives its seconds, −1 when over. */
    play(clock) { this.rays.reset(); this._clock = clock; this.elapsed = 0; this.animated = true; }

    draw(ctx, w, h) {
        const { rays, levels, step, time } = this;
        const plot = 128, bottom = h - INSET;
        const most = { w: w - 2 * INSET, h: h - 3 * INSET - plot };
        const scale = Math.min(most.w / rays.room.x, most.h / rays.room.y);
        const bw = rays.room.x * scale, bh = rays.room.y * scale;
        const x0 = (w - bw) / 2, y0 = INSET + (most.h - bh) / 2;
        if (this.elapsed !== null) {
            const now = this._clock();
            if (now < 0) { this.elapsed = null; this.animated = false; rays.reset(); }
            else { rays.advance(Math.max(0, now - this.elapsed)); this.elapsed = Math.max(this.elapsed, now); }
        }
        ctx.fillStyle = COLORS.well;
        ctx.fillRect(x0, y0, bw, bh);
        if (this.elapsed !== null) {
            for (let i = 0; i < rays.count; i++) {
                // Fading with the energy, by ear: gone at −40 dB.
                const loud = 1 + Math.log10(Math.max(1e-9, rays.energy[i])) / 4;
                if (loud <= 0) continue;
                ctx.globalAlpha = loud;
                ctx.fillStyle = COLORS.primaryLit;
                ctx.fillRect(x0 + rays.position[3 * i] * scale - 1.5, y0 + rays.position[3 * i + 1] * scale - 1.5, 3, 3);
            }
            ctx.globalAlpha = 1;
        }
        dot(ctx, x0 + rays.source[0] * bw, y0 + rays.source[1] * bh, COLORS.ink);

        const width = w - 2 * INSET, span = (levels.length - 1) * step;
        const yOf = db => bottom - plot + (Math.min(60, -db) / 60) * plot;
        ctx.fillStyle = COLORS.secondary;
        ctx.beginPath();
        ctx.moveTo(INSET, bottom);
        levels.forEach((v, i) => ctx.lineTo(INSET + (i / (levels.length - 1)) * width, yOf(10 * Math.log10(Math.max(1e-7, v)))));
        ctx.lineTo(INSET + width, bottom);
        ctx.fill();
        const end = Math.min(1, time / span);
        strokePath(ctx, [[INSET, bottom - plot], [INSET + end * width, yOf((-60 * end * span) / time)]], COLORS.ink, 2);
        if (this.elapsed !== null) {
            const x = INSET + Math.min(1, this.elapsed / span) * width;
            ctx.fillStyle = COLORS.ink;
            ctx.fillRect(x - 1, bottom - plot, 2, plot);
        }
    }
}
