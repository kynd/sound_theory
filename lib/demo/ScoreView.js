import { CanvasView, GRID, INSET, FONT } from './CanvasView.js';
import { COLORS } from './colors.js';
import { parseNote } from '../audio/scales.js';

const MUSIC_FONT = "'Noto Music'";
const HEAD = 0.62;          // half the width of a notehead, in staff spaces
const STEM = 3.2;           // the shortest a stem should be, in staff spaces
const ABOVE = 2, BELOW = 2.6;   // room for stems over and under the staff, in staff spaces
const ROOMY = 1.3;          // the narrowest an eighth note may be, in staff spaces
const SPACES = [12, 11, 10, 9, 8];   // staff spaces to choose from, in pixels
const LABEL = GRID + 4;     // a line of text and its distance from the music

/** Where a spelled note ("C♯5") sits: staff steps from C4, and its accidental. */
function place(name) {
    const { accidental, step } = parseNote(name.slice(0, -1));
    return { accidental, position: step + 7 * (Number(name.at(-1)) - 4) };
}

/**
 * A melody as a score: a treble staff with the chord symbols over it, wrapped onto as many
 * lines as its bars need, as large as fits. `update(progression)` draws its `evenMelody` (or `melody`), whose
 * notes carry their spelling (`name`, "C♯5"); eighths are beamed four at a time and an
 * accidental lasts for its bar. `setNote(i)` marks note `i` as sounding, lit.
 *
 * Notes with a `role` are marked. A 'chord' tone is in the secondary color, with its `label` (its place in the
 * chord) under the staff. An enclosure has its target in the same color, the notes leading to it ('above',
 * 'below') in the third, with a pale band at the target's height running between them, so
 * one sits over it and one under. Under the staff, arrows point the way each one leads. Where a line ends between them, the band runs to its end and
 * a pale notehead there shows the target to come.
 */
export class ScoreView extends CanvasView {
    /** @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap`. */
    constructor(canvas) {
        super(canvas);
        this.bars = [];
        this.note = this.chord = -1;
        this.inset = INSET;   // space around the music
        // The clef and accidentals come from a web font; draw again once it is ready.
        document.fonts?.load(`48px ${MUSIC_FONT}`, '𝄞♯♭♮').then(() => this.invalidate());
    }

    /** Reads a progression in bars of `bar` beats (4 by default), one chord to a bar. */
    update(progression) {
        const { chords, bar = 4 } = progression;
        this.bars = chords.map(c => ({ symbol: c.symbol, notes: [] }));
        let at = 0;
        (progression.evenMelody ?? progression.melody).forEach((note, index) => {
            this.bars[Math.floor(at / bar + 1e-6)].notes.push({ ...note, ...place(note.name), index, at: at % bar });
            at += note.beats;
        });
        for (const { notes } of this.bars) {
            const written = new Map();
            for (const n of notes) {
                const before = written.get(n.position) ?? '';
                n.sign = n.accidental === before ? '' : n.accidental || '♮';
                written.set(n.position, n.accidental);
            }
        }
        this.note = -1;
        this.invalidate();
    }

    /** Marks note `i` as sounding, or none with -1. */
    setNote(i) { this.note = i; this.invalidate(); }

    /** Marks the chord symbol of bar `i` as sounding, in a view whose `colors` have a `chord`. */
    setChord(i) { this.chord = i; this.invalidate(); }

    /** The colors of the marks, by what they mean. */
    get colors() { return { ink: COLORS.ink, sounding: COLORS.primaryLit, target: COLORS.secondaryLit, approach: COLORS.thirdLit }; }

    /** The room a run of bars takes besides its notes, and how many eighths wide those are. */
    _measure(bars, space) {
        const notes = bars.flatMap(b => b.notes);
        return {
            fixed: 3.6 * space + bars.length * 1.3 * space + notes.filter(n => n.sign).length * 0.8 * space,
            units: notes.reduce((sum, n) => sum + (n.beats > 0.5 ? 2.2 : 1), 0),
        };
    }

    /** Splits the bars onto the fewest lines with room for them, as evenly as it can. */
    _lines(width, space) {
        const fits = lines => lines.every(l => { const m = this._measure(l, space); return (width - m.fixed) / m.units >= ROOMY * space; });
        const longest = lines => Math.max(...lines.map(l => this._measure(l, space).units));
        const split = (bars, count) => count === 1 ? [[bars]]
            : bars.slice(0, bars.length - count + 1).flatMap((_, i) => split(bars.slice(i + 1), count - 1).map(rest => [bars.slice(0, i + 1), ...rest]));
        let best = null;
        for (let count = 1; count <= this.bars.length; count++) {
            best = split(this.bars, count).reduce((a, b) => (longest(b) < longest(a) ? b : a));
            if (fits(best)) break;
        }
        return best;
    }

    draw(ctx, w, h) {
        if (!this.bars.length) return;
        const width = w - 2 * this.inset;
        // The largest staff that takes the fewest lines.
        const fits = SPACES.map(space => ({ space, lines: this._lines(width, space) }));
        const { space, lines } = fits.reduce((a, b) => (b.lines.length < a.lines.length ? b : a));
        const tall = 2 * LABEL + (ABOVE + 4 + BELOW) * space;
        const gap = lines.length > 1 ? Math.max(tall, Math.min(1.35 * tall, (h - 2 * this.inset - tall) / (lines.length - 1))) : 0;
        lines.forEach((bars, i) => {
            const next = lines[i + 1]?.[0].notes[0];
            this._drawLine(ctx, this.inset, this.inset + LABEL + ABOVE * space + i * gap, width, space, bars, next, i === lines.length - 1);
        });
    }

    _drawLine(ctx, x0, top, width, space, bars, next, last) {
        const { colors } = this;
        const bottom = top + 4 * space;                                   // the E4 line
        const yOf = position => bottom - (position - 2) * space / 2;      // position: C4 = 0
        const { fixed, units } = this._measure(bars, space);
        const unit = (width - fixed) / units;

        // Where everything goes.
        let x = x0 + 3.6 * space;
        const barLines = [], heads = [];
        for (const bar of bars) {
            x += 0.9 * space;
            bar.x = x;
            for (const n of bar.notes) {
                if (n.sign) x += 0.8 * space;
                heads.push(Object.assign(n, { x: x + HEAD * space, y: yOf(n.position) }));
                x += unit * (n.beats > 0.5 ? 2.2 : 1);
            }
            x += 0.4 * space;
            barLines.push(x);
        }

        // The bands between approach notes and target, under everything else.
        ctx.fillStyle = colors.target;
        ctx.globalAlpha = 0.3;
        const band = (from, to, position) => {
            ctx.beginPath();
            ctx.roundRect(from, yOf(position) - space / 2, to - from, space, space / 2);
            ctx.fill();
        };
        heads.forEach((n, i) => {
            if (n.role !== 'above' && n.role !== 'below') return;
            if (heads[i - 1]?.role === 'above' || heads[i - 1]?.role === 'below') return;
            const target = heads.slice(i).find(m => m.role === 'target');
            if (target) band(n.x - space, target.x + space, target.position);
            else if (next?.role === 'target') {
                band(n.x - space, x0 + width, next.position);
                this._head(ctx, x0 + width - space, yOf(next.position), space, colors.target);
            }
        });
        ctx.globalAlpha = 1;

        // Staff, bar lines, and clef.
        ctx.fillStyle = colors.ink;
        for (let i = 0; i < 5; i++) ctx.fillRect(x0, Math.round(top + i * space), width, 1);
        barLines.forEach((bx, i) => {
            const end = i === barLines.length - 1;
            if (end) bx = x0 + width - 1;
            ctx.fillRect(Math.round(bx), Math.round(top), 1, 4 * space + 1);
            if (end && last) { ctx.fillRect(Math.round(bx) - 2, Math.round(top), 3, 4 * space + 1); ctx.fillRect(Math.round(bx) - 6, Math.round(top), 1, 4 * space + 1); }
        });
        this._clef(ctx, x0, bottom - space, space);

        // Stems and beams, then the heads over them.
        for (const bar of bars) {
            for (let from = 0; from < 4; from += 2) this._beam(ctx, bar.notes.filter(n => n.beats <= 0.5 && n.at >= from && n.at < from + 2), space);
        }
        for (const n of heads) {
            ctx.fillStyle = colors.ink;
            for (let p = 0; p >= n.position; p -= 2) ctx.fillRect(n.x - space, Math.round(yOf(p)), 2 * space, 1);
            for (let p = 12; p <= n.position; p += 2) ctx.fillRect(n.x - space, Math.round(yOf(p)), 2 * space, 1);
            if (n.sign) {
                ctx.font = `${2 * space}px ${MUSIC_FONT}`;
                ctx.textAlign = 'right';
                ctx.textBaseline = 'middle';
                ctx.fillText(n.sign, n.x - 0.8 * space, n.y);
            }
            const color = n.index === this.note ? colors.sounding : n.role === 'target' || n.role === 'chord' ? colors.target : n.role ? colors.approach : colors.ink;
            this._head(ctx, n.x, n.y, space, color, n.beats >= 4);
        }

        // Chord symbols over the staff; arrows and the targets' names under it.
        ctx.font = FONT;
        ctx.fillStyle = colors.ink;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        for (const bar of bars) {
            const wide = ctx.measureText(bar.symbol).width, x = Math.min(bar.x, x0 + width - wide), y = top - ABOVE * space - LABEL + GRID / 2;
            if (colors.chord && bar === this.bars[this.chord]) {
                ctx.fillStyle = colors.chord;
                ctx.beginPath();
                ctx.roundRect(x - 6, y - 12, wide + 12, 24, 4);
                ctx.fill();
                ctx.fillStyle = colors.ink;
            }
            ctx.fillText(bar.symbol, x, y);
        }
        ctx.textAlign = 'center';
        const under = bottom + BELOW * space + LABEL - GRID / 2;
        for (const n of heads) {
            const text = { above: '↓', below: '↑', target: n.label, chord: n.label }[n.role];
            if (text) ctx.fillText(text, n.x, under);
        }
    }

    _head(ctx, x, y, space, color, whole = false) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(x, y, (whole ? 0.8 : HEAD) * space, (whole ? 0.5 : 0.45) * space, whole ? 0 : -0.35, 0, 2 * Math.PI);
        // A whole note is open: the hole is wound the other way.
        if (whole) ctx.ellipse(x, y, 0.42 * space, 0.27 * space, 0.9, 0, 2 * Math.PI, true);
        ctx.fill();
    }

    /** Stems for a group of eighths and the beam that joins them, on the side with room. */
    _beam(ctx, notes, space) {
        const { colors } = this;
        if (!notes.length) return;
        const up = notes.reduce((sum, n) => sum + n.position, 0) / notes.length < 6;
        const side = up ? -1 : 1;
        const xs = notes.map(n => n.x - side * (HEAD * space - 0.6));
        const a = notes[0], b = notes.at(-1);
        const run = xs.at(-1) - xs[0] || 1;
        const slope = Math.max(-space, Math.min(space, (b.y - a.y) / 2)) / run;
        // Far enough out that the shortest stem is still long enough.
        const level = side * Math.max(...notes.map((n, i) => side * (n.y - slope * (xs[i] - xs[0])))) + side * (STEM - 0.6) * space;
        const yAt = x => level + slope * (x - xs[0]);
        ctx.fillStyle = colors.ink;
        notes.forEach((n, i) => {
            const end = yAt(xs[i]);
            ctx.fillRect(xs[i] - 0.6, Math.min(n.y, end), 1.2, Math.abs(end - n.y));
        });
        const thick = -side * 0.5 * space;
        ctx.beginPath();
        ctx.moveTo(xs[0] - 0.6, yAt(xs[0]));
        ctx.lineTo(xs.at(-1) + 0.6, yAt(xs.at(-1)));
        ctx.lineTo(xs.at(-1) + 0.6, yAt(xs.at(-1)) + thick);
        ctx.lineTo(xs[0] - 0.6, yAt(xs[0]) + thick);
        ctx.fill();
    }

    /** The treble clef, about 7 spaces tall, its curl around the G line at `y`. */
    _clef(ctx, x, y, space) {
        ctx.font = `100px ${MUSIC_FONT}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        const m = ctx.measureText('𝄞');
        const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
        if (!(height > 0)) return;
        const scale = 7 * space / height;
        ctx.font = `${100 * scale}px ${MUSIC_FONT}`;
        ctx.fillText('𝄞', x + 2, y - 4.4 * space + m.actualBoundingBoxAscent * scale);
    }
}
