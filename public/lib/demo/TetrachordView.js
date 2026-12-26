import { Viewport } from './viewport.js';
import { COLORS } from './colors.js';

const GRID = 16;          // the demos' base grid
const INSET = 2 * GRID;   // space around the drawing
const FONT = "13px 'Google Sans Code', ui-monospace, monospace";
const GAP = 4;            // background showing around a note, as in StepGrid
const NAMES = 24;         // the line of names below, with its space
const CLOSE = 50;         // cents: notes this near still stand apart (a quarter tone)

/**
 * Shows a tetrachord on a line of pitch, a well from the
 * lowest note to the highest, `span` cents long, with the four notes as tall blocks
 * at their exact pitches, so notes between the keys (quarter tones) sit between the
 * names. Below the well, the names of the twelve-tone notes in that span (`names`, one
 * every 100 cents) mark where the keys are. The note that is sounding is lit.
 *
 * Pressing a block plays it through `onNoteOn(i)` / `onNoteOff(i)`, `i` counting from
 * the lowest note. `update(cents)` takes the notes in cents above the lowest.
 */
export class TetrachordView {
    /**
     * @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap`.
     * @param {object}   opts
     * @param {string[]} opts.names  twelve-tone note names, one every 100 cents from the lowest.
     * @param {number}   [opts.span] cents from the lowest note to the highest.
     */
    constructor(canvas, { names, span = 500, onNoteOn = () => {}, onNoteOff = () => {} }) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.viewport = new Viewport(canvas);
        Object.assign(this, { names, span, onNoteOn, onNoteOff });
        this.cents = [];
        this.sounding = null;
        this._blocks = [];
        this.viewport.onResize(() => this._resize());
        this._wirePointer();
        this._resize();
        document.fonts?.ready.then(() => this.draw());
    }

    /** Shows notes at these pitches, in cents above the lowest. */
    update(cents) {
        this.cents = [...cents];
        this.draw();
    }

    /** Marks note `i` as sounding (lit), or none with null. */
    setSounding(i) {
        this.sounding = i;
        this.draw();
    }

    _resize() {
        this.canvas.width = this.viewport.pixelWidth;
        this.canvas.height = this.viewport.pixelHeight;
        this.draw();
    }

    _wirePointer() {
        let held = null;
        const release = () => {
            if (held === null) return;
            this.onNoteOff(held);
            if (this.sounding === held) this.setSounding(null);
            held = null;
        };
        this.canvas.addEventListener('pointerdown', e => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left, y = e.clientY - rect.top;
            // Where blocks overlap, the one drawn last is in front.
            const block = this._blocks.findLast(b => Math.abs(x - b.x) <= b.w / 2 && y >= b.y && y <= b.y + b.h);
            if (!block) return;
            e.preventDefault();
            this.canvas.setPointerCapture(e.pointerId);
            held = block.i;
            this.onNoteOn(held);
            this.setSounding(held);
        });
        this.canvas.addEventListener('pointerup', release);
        this.canvas.addEventListener('pointercancel', release);
    }

    draw() {
        const { ctx, viewport } = this;
        const w = viewport.width, h = viewport.height;
        const pr = viewport.pixelRatio;
        ctx.setTransform(pr, 0, 0, pr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // Blocks as wide as they can be with two notes a quarter tone apart side by side,
        // and those at either end inside the margins.
        const across = w - 2 * INSET, share = CLOSE / this.span;
        const width = Math.floor((across * share - GAP) / (1 + share));
        const top = INSET, height = h - 2 * INSET - NAMES;
        const left = INSET + width / 2, right = w - INSET - width / 2;
        const xAt = cents => left + (cents / this.span) * (right - left);

        ctx.fillStyle = COLORS.well;
        ctx.beginPath();
        ctx.roundRect(INSET, top, across, height, 6);
        ctx.fill();

        ctx.font = FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = COLORS.ink;
        const namesY = top + height + NAMES - GRID / 2;
        this.names.forEach((name, i) => ctx.fillText(name, xAt(i * 100), namesY));

        this._blocks = this.cents.map((c, i) => ({ i, x: xAt(c), y: top, w: width, h: height }));
        for (const { i, x } of this._blocks) {
            ctx.fillStyle = i === this.sounding ? COLORS.primaryLit : COLORS.primary;
            ctx.beginPath();
            ctx.roundRect(x - width / 2, top, width, height, 6);
            ctx.fill();
        }
    }
}
