import { CanvasView, playhead, GRID, INSET, FONT } from './CanvasView.js';
import { COLORS, voiceColor } from './colors.js';

const LABEL = 2 * GRID;     // a line of labels under the roll, and the space over it

/**
 * Several lines at once as a piano roll of one loop: a color to a
 * part, so each can be followed by eye, and the sounding notes lit. `update(parts, options)`
 * takes parts as counterpoint.js makes them (`{ color, notes: [{ at, beats, row, wrapped }] }`,
 * the color a voice's name or a number, see `voiceColor`). A `row` is a line of the roll: a
 * semitone, or a step of a scale. Notes that run past the end of the loop go on from its start.
 *
 * With `labels` (`[{ at, beats, text, dissonant? }]`) a line of text runs under the notes: chord
 * symbols, names of sections, or intervals, a dissonant one on a dot in the third color.
 *
 * With `onMove`, parts are blocks to drag: each lies on a pale band of its color, the
 * `selected` one on a stronger band. Pressing a block selects it (`onSelect(i)`), and dragging
 * it calls `onMove(i, beats, rows)`, how far it is from where the drag began.
 */
export class CounterpointView extends CanvasView {
    /**
     * @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap`.
     * @param {object}   [opts]
     * @param {Function} [opts.position]  beats from the start of the loop, or null when stopped.
     * @param {Function} [opts.firstPass] whether the first pass is playing, without `wrapped` notes.
     * @param {number}   [opts.top]       space over the roll, less under another picture.
     */
    constructor(canvas, { position = () => null, firstPass = () => false, onSelect = null, onMove = null, top = INSET } = {}) {
        super(canvas);
        Object.assign(this, { position, firstPass, onSelect, onMove, top });
        this.parts = [];
        this.selected = -1;
        if (onMove) this._wireDrag();
    }

    /** `beats` in the loop and in a `bar`, `rows` as `[low, high]` (the range of the notes by default), and the `labels`. */
    update(parts, { beats = 16, bar = 4, rows = null, labels = [] } = {}) {
        const all = parts.flatMap(p => p.notes.map(n => n.row));
        this.rows = rows ?? [Math.min(...all) - 1, Math.max(...all) + 1];
        Object.assign(this, { parts, beats, bar, labels });
        this.invalidate();
    }

    select(i) { this.selected = i; this.invalidate(); }

    _roll() {
        const width = this.viewport.width - 2 * INSET;
        const height = this.viewport.height - this.top - INSET - (this.labels?.length ? LABEL : 0);
        const [low, high] = this.rows, row = height / (high - low + 1);
        return { x: INSET, y: this.top, width, height, row, beat: width / this.beats, yOf: r => this.top + (high - r) * row };
    }

    /** The boxes around a part: its span in time by the rows its notes reach, in two when it runs past the end. */
    _boxes({ start, beats, notes }) {
        if (!notes.length) return [];
        const { x, beat, row, yOf, width } = this._roll();
        const rows = notes.map(n => n.row), top = yOf(Math.max(...rows)), height = yOf(Math.min(...rows)) + row - top;
        const pad = GRID / 4;
        return [0, 1].map(k => {
            const from = Math.max(0, start - k * this.beats), to = Math.min(this.beats, start + beats - k * this.beats);
            return { x: x + from * beat, y: top - pad, width: Math.min(width, (to - from) * beat), height: height + 2 * pad };
        }).filter(box => box.width > 0);
    }

    _wireDrag() {
        let held = -1, from = null, moved = null;
        this.onDrag((x, y, first) => {
            const { beat, row } = this._roll();
            if (first) {
                held = this._partAt(x, y);
                from = [x, y];
                moved = [0, 0];
                if (held >= 0) this.onSelect?.(held);
                return;
            }
            if (held < 0) return;
            const now = [(x - from[0]) / beat, (from[1] - y) / row];
            if (now[0] === moved[0] && now[1] === moved[1]) return;
            // A drag begins with its first movement, so a press alone moves nothing.
            this.onMove(held, ...now, moved[0] === 0 && moved[1] === 0);
            moved = now;
        });
    }

    /** The part under a point: of those whose box it is in, the one with the nearest note; the selected one wins a tie. */
    _partAt(x, y) {
        const { x: left, beat, row, yOf } = this._roll();
        const distance = part => Math.min(...part.notes.flatMap(n => [0, this.beats].map(wrap => {
            const a = left + (n.at - wrap) * beat, b = a + n.beats * beat, middle = yOf(n.row) + row / 2;
            return Math.hypot(Math.max(a - x, 0, x - b), Math.max(Math.abs(y - middle) - row / 2, 0));
        })));
        const under = this.parts.map((part, i) => ({ i, part }))
            .filter(({ part }) => this._boxes(part).some(b => x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height))
            .map(({ i, part }) => ({ i, far: distance(part) - (i === this.selected ? 0.5 : 0) }));
        return under.sort((a, b) => a.far - b.far)[0]?.i ?? -1;
    }

    draw(ctx) {
        if (!this.rows) return;
        const now = this.position();
        // It keeps redrawing while the loop plays, and once more after it stops.
        this.animated = now !== null;
        const { x, y, width, height, row, beat, yOf } = this._roll();

        if (this.onMove) {
            const order = [...this.parts.keys()].sort((a, b) => (a === this.selected) - (b === this.selected));
            for (const i of order) {
                ctx.globalAlpha = i === this.selected ? 0.45 : 0.2;
                ctx.fillStyle = voiceColor(this.parts[i].color);
                for (const box of this._boxes(this.parts[i])) {
                    ctx.beginPath();
                    // A pixel on each side keeps neighbors apart.
                    ctx.roundRect(box.x + 1, box.y, box.width - 2, box.height, GRID / 2);
                    ctx.fill();
                }
            }
        }
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = COLORS.ink;
        for (let b = 0; b <= this.beats + 1e-6; b += this.bar) ctx.fillRect(Math.round(x + b * beat) - 0.5, y, 1, height);
        ctx.globalAlpha = 1;

        const thick = Math.max(3, Math.min(row - 1, GRID / 2 + 2));
        const first = this.firstPass();
        for (const part of this.parts) {
            for (const n of part.notes) {
                const into = now === null ? -1 : (now - n.at + this.beats) % this.beats;
                const sounding = into >= 0 && into < n.beats && !(first && (n.wrapped || now < n.at));
                ctx.fillStyle = voiceColor(part.color, sounding);
                // Past the end of the loop, the rest of the note is at its start.
                for (const wrap of n.at + n.beats > this.beats + 1e-6 ? [0, this.beats] : [0]) {
                    const a = Math.max(0, n.at - wrap), b = Math.min(this.beats, n.at + n.beats - wrap);
                    ctx.beginPath();
                    ctx.roundRect(x + a * beat + 1, yOf(n.row) + (row - thick) / 2, Math.max(2, (b - a) * beat - 2), thick, thick / 2);
                    ctx.fill();
                }
            }
        }
        if (now !== null) playhead(ctx, x + (now % this.beats) * beat, y, height);

        ctx.font = FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const middle = y + height + LABEL - GRID / 2;
        for (const { at, beats, text, dissonant } of this.labels) {
            const cx = x + (at + beats / 2) * beat;
            if (dissonant) {
                ctx.fillStyle = COLORS.third;
                ctx.beginPath();
                ctx.arc(cx, middle, GRID / 2 + 2, 0, 2 * Math.PI);
                ctx.fill();
            }
            ctx.fillStyle = COLORS.ink;
            ctx.fillText(text, cx, middle);
        }
    }
}
