import { Viewport } from './viewport.js';
import { COLORS, voiceColor } from './colors.js';

const GRID = 16;           // the demos' base grid
const INSET = 2 * GRID;    // space around the drawing
const RING = 16;           // thickness of a track's ring, at most
const DOT = 7;             // radius of a full hit

/**
 * Draws a rhythm pattern (see rhythm.js) as a cycle: the pattern's steps run clockwise
 * from the top around a ring, so the end of the cycle meets its start. Each track is a
 * ring, the first track outermost. A hit is a dot in the color of its track (primary,
 * secondary, third) whose size follows its velocity; the hits of the step that is sounding
 * are lit. A track moved off the grid
 * (`offset`) is drawn moved by the same share of a step. Every ring is spread over its
 * own track's steps, so a shorter track (a polymeter) has fewer, wider-spaced dots and
 * goes round faster: step `i` lights its step `i` modulo its length.
 *
 * With `oneRing`, all tracks share a single ring and are told apart by color alone (for a
 * pulse whose first beat is a different sound).
 *
 * With `shapes`, the hits of a track are the corners of a filled shape on one disk, smaller
 * for each track, so that evenly spaced hits show as a regular polygon. The corners are
 * black dots, lit while they sound, and a black hand goes round while it plays.
 */
export class CycleView {
    /** @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap`. */
    constructor(canvas, { oneRing = false, shapes = false } = {}) {
        this.canvas = canvas;
        this.oneRing = oneRing;
        this.shapes = shapes;
        this._since = 0;
        this.ctx = canvas.getContext('2d');
        this.viewport = new Viewport(canvas);
        this.pattern = null;
        this.stepDuration = 1;
        this.step = -1;
        this.viewport.onResize(() => this._resize());
        this._resize();
    }

    /** Redraws for a pattern; `stepDuration` (seconds) converts track offsets to steps. */
    update(pattern, stepDuration = this.stepDuration) {
        this.pattern = pattern;
        this.stepDuration = stepDuration;
        this.draw();
    }

    /**
     * Marks step `i` as sounding, or none with -1. An array gives each track its own
     * step (for voices that drift apart).
     */
    setStep(i) {
        this.step = i;
        this._since = performance.now();
        this.draw();
        if (this.shapes && i >= 0 && !this._turning) {
            this._turning = true;
            const turn = () => {
                this.draw();
                this._turning = this.step >= 0;
                if (this._turning) requestAnimationFrame(turn);
            };
            requestAnimationFrame(turn);
        }
    }

    _resize() {
        this.canvas.width = this.viewport.pixelWidth;
        this.canvas.height = this.viewport.pixelHeight;
        this.draw();
    }

    draw() {
        const { ctx, viewport, pattern } = this;
        const w = viewport.width, h = viewport.height;
        const pr = viewport.pixelRatio;
        ctx.setTransform(pr, 0, 0, pr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        if (!pattern) return;
        if (this.shapes) { this._drawShapes(w, h); return; }

        const cx = w / 2, cy = h / 2;
        const outer = Math.min(w, h) / 2 - INSET;
        const tracks = pattern.tracks;
        const rings = this.oneRing ? 1 : tracks.length;
        // Rings share the radius evenly, leaving the middle as wide as one ring's share.
        const share = outer / (rings + 1);
        const thickness = Math.min(RING, share * 0.75);
        // A lone ring has room for larger dots, so accents stand out.
        const dot = rings === 1 ? 2 * DOT : Math.min(DOT, thickness / 2 + 1);

        for (let ring = 0; ring < rings; ring++) {
            const r = outer - Math.max(thickness / 2, dot) - ring * share;
            ctx.fillStyle = COLORS.well;
            ctx.beginPath();
            ctx.arc(cx, cy, r + thickness / 2, 0, 2 * Math.PI);
            ctx.arc(cx, cy, r - thickness / 2, 0, 2 * Math.PI, true);
            ctx.fill();
        }

        tracks.forEach((track, t) => {
            const r = outer - Math.max(thickness / 2, dot) - (this.oneRing ? 0 : t) * share;

            const n = track.steps.length;
            const shift = (track.offset ?? 0) / this.stepDuration;
            track.steps.forEach((velocity, i) => {
                if (velocity <= 0) return;
                const a = ((i + shift) / n) * 2 * Math.PI - Math.PI / 2;
                const v = Math.min(1, velocity * (track.gain ?? 1));
                const step = Array.isArray(this.step) ? this.step[t] : this.step;
                ctx.fillStyle = voiceColor(t, step >= 0 && i === step % n);
                ctx.beginPath();
                ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, dot * (0.4 + 0.6 * v), 0, 2 * Math.PI);
                ctx.fill();
            });
        });
    }

    _drawShapes(w, h) {
        const { ctx, pattern, step } = this;
        const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - INSET - GRID;
        const at = (share, r) => [cx + r * Math.sin(2 * Math.PI * share), cy - r * Math.cos(2 * Math.PI * share)];
        const disk = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill(); };
        ctx.fillStyle = COLORS.well;
        disk(cx, cy, R);
        const shapes = pattern.tracks.map((track, t) => ({
            r: R * (1 - 0.36 * t),
            hits: track.steps.flatMap((velocity, i) => (velocity > 0 ? [{ share: i / track.steps.length, i }] : [])),
            n: track.steps.length,
        }));
        shapes.forEach(({ r, hits }, t) => {
            ctx.fillStyle = voiceColor(t);
            ctx.beginPath();
            for (const { share } of hits) ctx.lineTo(...at(share, r));
            ctx.closePath();
            ctx.fill();
            // The outline gives two hits, a shape with no inside, a bar between them.
            ctx.strokeStyle = voiceColor(t);
            ctx.lineWidth = GRID;
            ctx.lineJoin = 'round';
            ctx.stroke();
        });
        if (step >= 0) {
            const { n } = shapes[0], into = Math.min(1, (performance.now() - this._since) / 1000 / this.stepDuration);
            ctx.strokeStyle = COLORS.ink;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(...at(((step % n) + into) / n, R));
            ctx.stroke();
        }
        shapes.forEach(({ r, hits, n }, t) => hits.forEach(({ share, i }) => {
            const lit = step >= 0 && i === step % n;
            ctx.fillStyle = lit ? voiceColor(t, true) : COLORS.ink;
            disk(...at(share, r), lit ? 14 : 5);
        }));
    }
}
