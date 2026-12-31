import { Viewport } from './viewport.js';
import { COLORS } from './colors.js';

const GRID = 16;           // the demos' base grid
const INSET = 2 * GRID;    // space around the drawing
const LINE = GRID;         // one line of text
const CELL = 2 * GRID;     // height of a chord
const BAR_GAP = GRID;      // space between bars
const GAP = 4;             // space between chords within a bar
const BEATS_PER_BAR = 4;
const BARS_PER_LINE = 4;
const GROUP_GAP = 2 * GRID;   // extra space after every four bars of a plain chart
const FONT = "13px 'Google Sans Code', ui-monospace, monospace";

/**
 * A progression as a chord chart, the way a lead sheet writes a form: four bars to a
 * line, each chord a well as wide as its share of the bar with its symbol inside,
 * and its Roman numeral (where the progression has them) on a line below. The sounding
 * chord takes the secondary color. A chord longer than a bar fills each of its bars, with
 * the symbol in the first. Pressing a chord plays it through `onPress(i)` /
 * `onRelease(i)`. With `plain` it shows the chord names alone, with no wells and
 * all on one line, with extra space after every four bars, the sounding one on a small
 * patch of the same color (a chord without a name counts as the named one before it, struck again); where the names don't fit (a phone), four bars at a time, turning the page as
 * it plays.
 *
 * Same interface as ProgressionView (`update`, `setChord`, `setNote`, `setHit`), so a demo can
 * use either; the melody is not drawn.
 */
export class ChordChart {
    /** @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap`. */
    constructor(canvas, { plain = false, onPress = () => {}, onRelease = () => {} } = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.viewport = new Viewport(canvas);
        this.plain = plain;
        this.onPress = onPress;
        this.onRelease = onRelease;
        this.progression = null;
        this.chord = -1;
        this._page = 0;   // of a plain chart too long for its line
        this._cells = [];
        this.viewport.onResize(() => this._resize());
        this._wirePointer();
        this._resize();
    }

    /** Redraws for a progression (the voicings are not needed). */
    update(progression) {
        this.progression = progression;
        this.chord = -1;
        this._page = 0;
        this.draw();
    }

    /** Marks chord `i` as sounding, or none with -1. */
    setChord(i) { this.chord = i; this.draw(); }

    /** The melody and a comp's hits are not drawn. */
    setNote() {}
    setHit() {}

    _resize() {
        this.canvas.width = this.viewport.pixelWidth;
        this.canvas.height = this.viewport.pixelHeight;
        this.draw();
    }

    _wirePointer() {
        let held = -1;
        const release = () => {
            if (held < 0) return;
            this.onRelease(held);
            held = -1;
        };
        this.canvas.addEventListener('pointerdown', e => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left, y = e.clientY - rect.top;
            const cell = this._cells.find(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + CELL);
            if (!cell) return;
            e.preventDefault();
            this.canvas.setPointerCapture(e.pointerId);
            held = cell.index;
            this.onPress(held);
        });
        this.canvas.addEventListener('pointerup', release);
        this.canvas.addEventListener('pointercancel', release);
    }

    draw() {
        const { ctx, viewport, progression } = this;
        const w = viewport.width, h = viewport.height;
        const pr = viewport.pixelRatio;
        ctx.setTransform(pr, 0, 0, pr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        this._cells = [];
        if (!progression) return;

        const { chords } = progression;
        const hasRoman = !this.plain && chords.some(c => c.roman);
        // A line: the chords, then a grid unit and the Roman numerals; lines are two
        // grid units apart. A plain chart is a single line of every bar, or of four where
        // the names would run into each other.
        const lineHeight = CELL + (hasRoman ? GRID + LINE : 0) + 2 * GRID;
        const bars = Math.ceil(chords.reduce((sum, c) => sum + c.beats, 0) / BEATS_PER_BAR - 1e-6);
        const groupGap = this.plain ? GROUP_GAP : 0;
        let perLine = this.plain ? Math.max(1, bars) : BARS_PER_LINE;
        const groupsBefore = bar => Math.floor((bar % perLine) / BARS_PER_LINE);
        const widthOfBar = () => (w - 2 * INSET - (perLine - 1) * BAR_GAP - groupsBefore(perLine - 1) * groupGap) / perLine;
        ctx.font = FONT;
        const paged = this.plain && bars > BARS_PER_LINE &&
            Math.max(...chords.map(c => ctx.measureText(c.symbol).width)) > widthOfBar() + BAR_GAP - GAP;
        if (paged) {
            perLine = BARS_PER_LINE;
            // Stays on the last page when nothing sounds.
            if (this.chord >= 0) {
                const beat = chords.slice(0, this.chord).reduce((sum, c) => sum + c.beats, 0);
                this._page = Math.floor(beat / BEATS_PER_BAR / perLine + 1e-6);
            }
        }
        const barWidth = widthOfBar();
        const xOf = beat => {
            const bar = Math.floor(beat / BEATS_PER_BAR + 1e-6);
            return INSET + (bar % perLine) * (barWidth + BAR_GAP) + groupsBefore(bar) * groupGap + ((beat - bar * BEATS_PER_BAR) / BEATS_PER_BAR) * barWidth;
        };

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let at = 0;
        // In a plain chart, an unnamed chord belongs to the last named one.
        let current = this.chord;
        while (this.plain && current > 0 && !chords[current].symbol) current--;
        chords.forEach((chord, i) => {
            const sounding = i === current;
            // One piece per bar the chord covers.
            for (let start = at, first = true; start < at + chord.beats - 1e-6; first = false) {
                const bar = Math.floor(start / BEATS_PER_BAR + 1e-6);
                const end = Math.min(at + chord.beats, (bar + 1) * BEATS_PER_BAR);
                const x1 = xOf(start) + (start > bar * BEATS_PER_BAR + 1e-6 ? GAP / 2 : 0);
                const x2 = end >= (bar + 1) * BEATS_PER_BAR - 1e-6 ? xOf(bar * BEATS_PER_BAR) + barWidth : xOf(end) - GAP / 2;
                const line = Math.floor(bar / perLine);
                start = end;
                if (paged && line !== this._page) continue;
                const y = INSET + (paged ? 0 : line) * lineHeight;
                if (!this.plain) {
                    ctx.fillStyle = sounding ? COLORS.secondary : COLORS.well;
                    ctx.beginPath();
                    ctx.roundRect(x1, y, x2 - x1, CELL, 6);
                    ctx.fill();
                }
                if (first) {
                    let cx = (x1 + x2) / 2;
                    if (this.plain && chords[i + 1] && !chords[i + 1].symbol) {
                        // The name sits over the whole bar, whatever rhythm it is struck in.
                        cx = (x1 + xOf(bar * BEATS_PER_BAR) + barWidth) / 2;
                    }
                    if (this.plain && sounding && chord.symbol) {
                        const wide = ctx.measureText(chord.symbol).width + 12;
                        ctx.fillStyle = COLORS.secondary;
                        ctx.beginPath();
                        ctx.roundRect(cx - wide / 2, y + CELL / 2 - 12, wide, 24, 4);
                        ctx.fill();
                    }
                    ctx.fillStyle = COLORS.ink;
                    ctx.fillText(chord.symbol, cx, y + CELL / 2);
                    if (hasRoman) ctx.fillText(chord.roman ?? '', cx, y + CELL + GRID + LINE / 2);
                }
                this._cells.push({ x: x1, y, w: x2 - x1, index: i });
            }
            at += chord.beats;
        });
    }
}
