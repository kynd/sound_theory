import { CanvasView, dot, strokePath, FONT, INSET, GRID } from './CanvasView.js';
import { COLORS } from './colors.js';
import { sidebands, fmSpectrum } from '../audio/fm.js';

const BARS = 96;            // height of the spectrum under the arrows
const TOP_HZ = 3000;        // where the spectrum ends

/** A filled arrow from one point to another, thinner when short. */
function arrow(ctx, x1, y1, x2, y2, color) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    if (length < 0.5) return;
    const ux = (x2 - x1) / length, uy = (y2 - y1) / length;
    const head = Math.min(14, 0.45 * length), half = Math.min(1.75, 0.08 * length + 0.4), wide = Math.min(6, 0.22 * length);
    const at = (a, b) => [x1 + a * ux - b * uy, y1 + a * uy + b * ux];
    ctx.fillStyle = color;
    ctx.beginPath();
    [[0, half], [length - head, half], [length - head, wide], [length, 0], [length - head, -wide], [length - head, -half], [0, -half]]
        .forEach(([a, b], i) => (i ? ctx.lineTo(...at(a, b)) : ctx.moveTo(...at(a, b))));
    ctx.fill();
}

/**
 * A frequency-modulated tone as spinning arrows, laid tip to tail: the carrier's, then a
 * pair for each sideband, each as long as its partial is strong and turning at its
 * frequency. The black dot is the end of the last arrow; its height is the wave itself.
 *
 * `carrierTurns` is how often the carrier's arrow turns per second in the picture. With
 * `held`, the picture turns along with the carrier, so only the modulation shows. `pairs`
 * leaves out the sidebands past that many. `spectrum` draws under the arrows how strong each
 * partial is at its frequency (for a `carrier` in Hz), and `trail` keeps the path of the
 * dot for that many seconds.
 */
export class PhasorView extends CanvasView {
    constructor(canvas, { ratio = 1, index = 1, pairs = 14, carrier = 220, carrierTurns = 0.15, held = false, spectrum = false, trail = 0.8 } = {}) {
        super(canvas, { animated: true });
        Object.assign(this, { ratio, index, pairs, carrier, carrierTurns, held, spectrum, trail });
        this.time = 0;
    }

    /** The ends of the arrows at a moment, from the center out, on a unit circle. */
    _chain(bands, t) {
        const base = this.held ? 0 : this.carrierTurns * t, step = this.ratio * this.carrierTurns * t;
        const ends = [[0, 0]];
        for (const { n, amplitude } of bands) {
            const [x, y] = ends[ends.length - 1], a = 2 * Math.PI * (base + n * step);
            ends.push([x + amplitude * Math.cos(a), y + amplitude * Math.sin(a)]);
        }
        return ends;
    }

    draw(ctx, w, h, seconds) {
        this.time += seconds;
        const bands = sidebands(this.index, this.pairs);
        const room = h - (this.spectrum ? BARS + 2 * INSET + GRID : 0);
        const cx = w / 2, cy = room / 2 + (this.spectrum ? GRID / 2 : 0);
        const full = Math.min(w, room) / 2 - INSET;
        // With every sideband the end stays on the circle; with some left out it strays.
        const radius = this.pairs >= 12 ? full : full / 1.35;
        const place = ([x, y]) => [cx + radius * x, cy - radius * y];

        ctx.fillStyle = COLORS.well;
        ctx.beginPath(); ctx.arc(cx, cy, radius, 0, 2 * Math.PI); ctx.fill();

        const steps = Math.min(4000, Math.ceil(this.trail * 60 * Math.max(1, this.ratio) * (this.trail > 2 ? 2 : 1)));
        const path = Array.from({ length: steps + 1 }, (_, i) => {
            const ends = this._chain(bands, this.time - (1 - i / steps) * this.trail);
            return place(ends[ends.length - 1]);
        });
        // The path in pieces, fading toward its older end.
        const pieces = 24, size = Math.ceil(steps / pieces);
        for (let k = 0; k * size < steps; k++) {
            ctx.globalAlpha = Math.min(1, 0.1 + ((k + 1) * size) / steps);
            strokePath(ctx, path.slice(k * size, (k + 1) * size + 1), COLORS.ink, 2);
        }
        ctx.globalAlpha = 1;

        const ends = this._chain(bands, this.time).map(place);
        // The carrier's arrow is the longest and comes first.
        for (let i = 1; i < ends.length; i++) arrow(ctx, ...ends[i - 1], ...ends[i], i === 1 ? COLORS.primaryLit : COLORS.secondaryLit);
        dot(ctx, ...ends[ends.length - 1], COLORS.ink, 6);
        if (this.spectrum) this._spectrum(ctx, w, h);
    }

    _spectrum(ctx, w, h) {
        const width = w - 2 * INSET, bottom = h - INSET - 2 * GRID;
        const xOf = f => INSET + (f / TOP_HZ) * width;
        ctx.font = FONT;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillStyle = COLORS.ink;
        for (const f of [500, 1000, 1500, 2000, 2500]) ctx.fillText(f >= 1000 ? `${f / 1000}k` : `${f}`, xOf(f), h - INSET - GRID / 2);
        ctx.textAlign = 'right';
        ctx.fillText('Hz', INSET + width, h - INSET - GRID / 2);
        ctx.fillStyle = COLORS.secondary;
        for (const { frequency, amplitude } of fmSpectrum(this.carrier, this.carrier * this.ratio, this.index)) {
            if (frequency < TOP_HZ) ctx.fillRect(xOf(frequency) - 3, bottom - amplitude * BARS, 6, amplitude * BARS);
        }
    }
}
