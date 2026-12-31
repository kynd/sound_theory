import { Viewport } from './viewport.js';
import { COLORS, voiceColor } from './colors.js';

const GRID = 16;           // the demos' base grid
const INSET = 2 * GRID;    // space around the drawing
const ROW_GAP = GRID;      // between rows
const GAP = 4;             // background showing between steps, as in StepGrid
const FONT = "13px 'Google Sans Code', ui-monospace, monospace";

/**
 * Draws each track of a rhythm pattern (see rhythm.js) as a row of equal blocks, one
 * per step of the track's own loop, numbered from 1 (or labeled with the track's
 * `names`, such as note names), for polymeters: every step lasts
 * the same time, so every block is the same size, and a shorter loop is a shorter
 * row. Rows start on the same left edge, the first track on top.
 *
 * Blocks are wells; a hit fills its block from the bottom, as high as its velocity (as
 * in StepGrid), in the color of its row (primary, then secondary). The whole block of the
 * step that is sounding is lit. `setStep(i)` lights step `i` modulo each track's length, so the rows
 * wrap at their own lengths and their first blocks light up together only when the
 * loops meet again.
 *
 * The blocks fill the picture: the longest loop runs across its whole width, and the
 * rows share its height.
 */
export class LoopView {
    /**
     * @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap`.
     */
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.viewport = new Viewport(canvas);
        this.pattern = null;
        this.step = -1;
        this.viewport.onResize(() => this._resize());
        this._resize();
        document.fonts?.ready.then(() => this.draw());
    }

    /** Redraws for a pattern. */
    update(pattern) {
        this.pattern = pattern;
        this.draw();
    }

    /** Marks step `i` of the pattern as sounding, or none with -1. */
    setStep(i) {
        this.step = i;
        this.draw();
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

        const longest = Math.max(...pattern.tracks.map(track => track.steps.length));
        const width = (w - 2 * INSET + GAP) / longest - GAP;
        const rows = pattern.tracks.length;
        const height = (h - 2 * INSET + ROW_GAP) / rows - ROW_GAP;
        ctx.font = FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        pattern.tracks.forEach((track, t) => {
            const n = track.steps.length;
            const y = INSET + t * (height + ROW_GAP);
            const sounding = this.step >= 0 ? this.step % n : -1;
            track.steps.forEach((velocity, i) => {
                const x = INSET + i * (width + GAP);
                const on = i === sounding;
                ctx.fillStyle = on ? voiceColor(t, true) : COLORS.well;
                ctx.beginPath();
                ctx.roundRect(x, y, width, height, 6);
                ctx.fill();
                const v = Math.min(1, velocity * (track.gain ?? 1));
                if (!on && v > 0) {
                    ctx.fillStyle = voiceColor(t);
                    ctx.beginPath();
                    ctx.roundRect(x, y + height * (1 - v), width, height * v, 6);
                    ctx.fill();
                }
                ctx.fillStyle = COLORS.ink;
                ctx.fillText(track.names?.[i] ?? String(i + 1), x + width / 2, y + height / 2);
            });
        });
    }
}
