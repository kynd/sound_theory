import { CanvasView, INSET, GRID } from './CanvasView.js';
import { COLORS } from './colors.js';

const SPAN = 2;     // seconds from edge to edge

/**
 * Two pulses as strokes going by, `SPAN` seconds across, a row to a pulse: the faster they come,
 * the closer the strokes, until they run together into a band, as the ear hears a tone instead of
 * clicks. `source` is a PulsePair. While it plays, each stroke sounds as it reaches the black line.
 */
export class PulseTrainView extends CanvasView {
    constructor(canvas, source) {
        super(canvas);
        this.source = source;
    }

    draw(ctx, w, h) {
        const { source } = this;
        this.animated = source.playing;
        const width = w - 2 * INSET, gap = GRID, row = (h - 2 * INSET - gap) / 2, now = width / 4;
        const second = width / SPAN, cycle = second / source.rate;
        ctx.save();
        ctx.beginPath();
        ctx.rect(INSET, INSET, width, h - 2 * INSET);
        ctx.clip();
        source.counts.forEach((count, k) => {
            const y = INSET + k * (row + gap), step = cycle / count, thick = Math.min(6, Math.max(1, step * 0.6));
            const lit = COLORS[k ? 'secondaryLit' : 'primaryLit'], rest = COLORS[k ? 'secondary' : 'primary'];
            ctx.fillStyle = rest;
            if (step < 2.5) { ctx.fillRect(INSET, y, width, row); return; }
            const at = source.cycle * count, first = Math.max(source.playing ? 0 : -Infinity, Math.ceil(at - now / step));
            for (let n = first; ; n++) {
                const x = INSET + now + (n - at) * step;
                if (x > INSET + width) break;
                ctx.fillStyle = source.playing && x <= INSET + now && INSET + now - x < Math.min(step, 0.12 * second) ? lit : rest;
                ctx.fillRect(x - thick / 2, y, thick, row);
            }
        });
        ctx.restore();
        ctx.fillStyle = COLORS.ink;
        ctx.fillRect(Math.round(INSET + now) - 1, INSET, 2, h - 2 * INSET);
    }
}
