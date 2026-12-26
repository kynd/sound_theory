import { CanvasView, INSET } from './CanvasView.js';
import { COLORS } from './colors.js';

const BEAT_GAP = 4;     // px between groups of `group` columns; 1 between other cells

/**
 * A small grid to write a phrase on, one note at a time: `steps` columns by `rows` steps of a
 * scale, wells, with the notes as bars in the primary color across them. Pressing an empty
 * cell adds a note, and dragging it, or a note already there, up or down changes its pitch
 * and sideways its length, up to the next note. Pressing a note without dragging removes it.
 *
 * `onChange(notes)` gets the new list (`[{ at, len, step }]`) after every change, and
 * `onNote(step)` runs when a note is added or changes pitch, to let it be heard.
 */
export class PhraseEditor extends CanvasView {
    constructor(canvas, { steps, rows, group = 4, onChange = () => {}, onNote = () => {} }) {
        super(canvas);
        Object.assign(this, { steps, rows, group, onChange, onNote });
        this.notes = [];
        let note = null, from = null, fresh = false, moved = false;
        this.onDrag((x, y, first) => {
            const { col, row } = this._cell(x, y);
            if (first) {
                note = this.notes.find(n => col >= n.at && col < n.at + n.len) ?? null;
                fresh = !note;
                moved = false;
                if (fresh) {
                    note = { at: col, len: 1, step: row };
                    this._set([...this.notes, note].sort((a, b) => a.at - b.at));
                    this.onNote(row);
                }
                from = { col, row, len: note.len, step: note.step };
                return;
            }
            if (!note) return;
            const next = this.notes.find(n => n.at > note.at)?.at ?? this.steps;
            const len = Math.max(1, Math.min(next - note.at, from.len + col - from.col));
            const step = Math.max(0, Math.min(this.rows - 1, from.step + row - from.row));
            if (len === note.len && step === note.step) return;
            const changed = { ...note, len, step }, heard = step !== note.step;
            moved = true;
            this._set(this.notes.map(n => (n === note ? changed : n)));
            note = changed;
            if (heard) this.onNote(step);
        }, () => {
            if (note && !fresh && !moved) this._set(this.notes.filter(n => n !== note));
            note = null;
        });
    }

    /** Shows a phrase without calling onChange. */
    setNotes(notes) { this.notes = notes; this.invalidate(); }

    _set(notes) { this.setNotes(notes); this.onChange(notes); }

    _grid() {
        const { width, height } = this.viewport;
        const gaps = this.steps / this.group - 1;
        return { cell: (width - 2 * INSET - gaps * (BEAT_GAP - 1) + 1) / this.steps, row: (height - 2 * INSET + 1) / this.rows };
    }

    _left(col) { return INSET + col * this._grid().cell + Math.floor(col / this.group) * (BEAT_GAP - 1); }

    /** The cell at a point, the nearest one outside the grid. */
    _cell(x, y) {
        let col = this.steps - 1;
        while (col > 0 && x < this._left(col)) col--;
        const row = this.rows - 1 - Math.floor((y - INSET) / this._grid().row);
        return { col, row: Math.max(0, Math.min(this.rows - 1, row)) };
    }

    draw(ctx) {
        const { cell, row } = this._grid();
        const top = step => INSET + (this.rows - 1 - step) * row;
        ctx.fillStyle = COLORS.well;
        for (let c = 0; c < this.steps; c++) for (let r = 0; r < this.rows; r++) ctx.fillRect(this._left(c), top(r), cell - 1, row - 1);
        ctx.fillStyle = COLORS.primaryLit;
        for (const { at, len, step } of this.notes) {
            const x = this._left(at), end = this._left(at + len - 1) + cell - 1;
            ctx.beginPath();
            ctx.roundRect(x, top(step), end - x, row - 1, (row - 1) / 2);
            ctx.fill();
        }
    }
}
