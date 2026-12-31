import { Viewport } from './viewport.js';
import { COLORS, voiceColor } from './colors.js';

const GRID = 16;           // the demos' base grid
const INSET = 2 * GRID;    // space around the drawing
const LINE = GRID;         // one line of text
const FONT = "13px 'Google Sans Code', ui-monospace, monospace";
const RING = 16;           // ring thickness
const DOT = 8;             // a chord note's radius
const DISC = 18;           // the radius of a note drawn as a disc

/** The twelve notes from C, spelled the common way. */
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

/**
 * The twelve notes of the octave on a circle, C at the top and
 * each semitone a twelfth of the way round clockwise, on a ring with the names
 * outside it. A chord is a filled shape joining its notes, the color of its quality
 * (a voice, by its index), with a black dot
 * at every note and the chord's `symbol` in the middle of the shape. Chords of the same quality are the same shape, turned.
 *
 * `update({ notes, quality, symbol })` takes the chord's notes (MIDI numbers or pitch classes;
 * only the pitch class counts), its quality's index, and its name; `update(null)` clears it.
 *
 * With `discs`, each note is a disc with its name inside, in place of the ring, and the chord's discs are
 * lit, with the names in `names` (one for each of `notes`), if given.
 */
export class ChordCircle {
    /** @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap`. */
    constructor(canvas, { discs = false } = {}) {
        this.canvas = canvas;
        this.discs = discs;
        this.ctx = canvas.getContext('2d');
        this.viewport = new Viewport(canvas);
        this.chord = null;
        this.viewport.onResize(() => this._resize());
        this._resize();
        document.fonts?.ready.then(() => this.draw());
    }

    update(chord) {
        this.chord = chord;
        this.draw();
    }

    _resize() {
        this.canvas.width = this.viewport.pixelWidth;
        this.canvas.height = this.viewport.pixelHeight;
        this.draw();
    }

    draw() {
        const { ctx, viewport } = this;
        const w = viewport.width, h = viewport.height;
        const pr = viewport.pixelRatio;
        ctx.setTransform(pr, 0, 0, pr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // The ring centered in the space left by the margins and a line of names around it.
        const r = Math.max(0, Math.min(w, h) / 2 - INSET - (this.discs ? DISC : LINE + RING / 2));
        const cx = w / 2, cy = h / 2;
        const at = (pc, radius) => {
            const angle = -Math.PI / 2 + (pc / 12) * 2 * Math.PI;
            return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
        };

        if (!this.discs) {
            ctx.strokeStyle = COLORS.well;
            ctx.lineWidth = RING;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, 2 * Math.PI);
            ctx.stroke();
        }

        ctx.font = FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = COLORS.ink;
        if (!this.discs) NAMES.forEach((name, pc) => ctx.fillText(name, ...at(pc, r + RING / 2 + LINE)));

        if (!this.chord) {
            if (this.discs) this._drawDiscs(at, r);
            return;
        }
        const pcs = [...new Set(this.chord.notes.map(n => ((n % 12) + 12) % 12))].sort((a, b) => a - b);
        const points = pcs.map(pc => at(pc, r));

        ctx.fillStyle = voiceColor(this.chord.quality ?? 0);
        ctx.beginPath();
        points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.fill();
        // Two notes have no shape between them, only a line.
        if (points.length === 2) {
            ctx.strokeStyle = ctx.fillStyle;
            ctx.lineWidth = RING;
            ctx.stroke();
        }
        if (this.discs) this._drawDiscs(at, r);
        ctx.fillStyle = COLORS.ink;
        if (!this.discs) for (const [x, y] of points) {
            ctx.beginPath();
            ctx.arc(x, y, DOT / 2 + 1, 0, 2 * Math.PI);
            ctx.fill();
        }

        // The chord's name in the middle of its shape (at the centroid, always inside).
        if (!this.chord.symbol) return;
        const mx = points.reduce((t, [x]) => t + x, 0) / points.length;
        const my = points.reduce((t, [, y]) => t + y, 0) / points.length;
        ctx.fillStyle = COLORS.ink;
        ctx.fillText(this.chord.symbol, mx, my);
    }

    /** The twelve notes as discs, the chord's lit. */
    _drawDiscs(at, r) {
        const { ctx, chord } = this, named = new Map();
        chord?.notes.forEach((note, i) => named.set(((note % 12) + 12) % 12, chord.names?.[i]));
        NAMES.forEach((name, pc) => {
            const [x, y] = at(pc, r), lit = named.has(pc);
            ctx.fillStyle = lit ? voiceColor(chord.quality ?? 0, true) : COLORS.well;
            ctx.beginPath();
            ctx.arc(x, y, DISC, 0, 2 * Math.PI);
            ctx.fill();
            ctx.fillStyle = COLORS.ink;
            ctx.fillText(named.get(pc) ?? name, x, y);
        });
    }
}
