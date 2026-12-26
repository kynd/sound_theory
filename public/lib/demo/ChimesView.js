import { CanvasView, strokePath, INSET, GRID } from './CanvasView.js';
import { COLORS } from './colors.js';

/**
 * A row of hanging tubes, one to a note, the lower the longer (a bar's pitch falls with the
 * square of its length). `setNotes(midi)` hangs them; `strike(i, velocity)` lights tube `i` and
 * sets it swinging. Touching one calls `onStrike(i)`, and dragging across strikes each in turn.
 */
export class ChimesView extends CanvasView {
    constructor(canvas, { onStrike = () => {} } = {}) {
        super(canvas);
        this.tubes = [];
        let last = -1;
        this.onDrag((x, _, first) => {
            const i = Math.floor((x - INSET) / this._pitch());
            if ((first || i !== last) && this.tubes[i]) onStrike(i);
            last = i;
        }, undefined, { keepScroll: true });
    }

    setNotes(midi) {
        this.tubes = midi.map(m => ({ length: 2 ** (-(m - Math.min(...midi)) / 24), at: -Infinity, swing: 0 }));
        this.invalidate();
    }

    strike(i, velocity) {
        Object.assign(this.tubes[i], { at: performance.now(), swing: velocity * (Math.random() < 0.5 ? -1 : 1) });
        this.animated = true;
    }

    _pitch() { return (this.viewport.width - 2 * INSET) / Math.max(1, this.tubes.length); }

    draw(ctx, w, h) {
        const pitch = this._pitch(), thick = Math.min(14, pitch * 0.45), now = performance.now();
        const cord = GRID, longest = h - 2 * INSET - cord;
        strokePath(ctx, [[INSET, INSET], [w - INSET, INSET]], COLORS.ink, 2);
        this.animated = this.tubes.some(t => now - t.at < 4000);
        this.tubes.forEach(({ length, at, swing }, i) => {
            const t = (now - at) / 1000, angle = t < 4 ? 0.09 * swing * Math.exp(-1.1 * t) * Math.sin(5.5 * t) : 0;
            ctx.save();
            ctx.translate(INSET + (i + 0.5) * pitch, INSET);
            ctx.rotate(angle);
            strokePath(ctx, [[0, 0], [0, cord]], COLORS.ink, 1);
            ctx.fillStyle = t < 0.35 ? COLORS.primaryLit : COLORS.primary;
            ctx.beginPath();
            ctx.roundRect(-thick / 2, cord, thick, length * longest, 6);
            ctx.fill();
            ctx.restore();
        });
    }
}
