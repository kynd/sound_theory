import { Viewport } from './viewport.js';
import { COLORS, voiceColor } from './colors.js';
import { FULL } from '../audio/rhythm.js';
import { formatValue } from './controls.js';

const GRID = 16;           // the demos' base grid
const PHONE = matchMedia('(max-width: 600px)');
const GAP = 4;             // background showing between cells
const GROUP_GAP = 12;      // between beat groups
const DRUM_VOICES = { hat: 'third', open: 'third', rim: 'third', snare: 'secondary', clap: 'secondary', tom: 'secondary' };
const COUNT = 24;          // height of the beat count
const FONT = "13px 'Google Sans Code', ui-monospace, monospace";
const DRAG_RATE = 0.00025; // seconds a hit moves per pixel dragged sideways
const VOLUME_RATE = 0.01;  // velocity a hit gains per pixel dragged up
const MIN_VELOCITY = 0.05; // the softest a hit can be dragged down to
const DRAG_START = 4;      // pixels a press moves before it becomes a drag

/**
 * A rhythm pattern (see rhythm.js) as an editable grid, one row per track (labeled on
 * the left, in a column as wide as the longest label, rounded up to the grid) and
 * one cell per step, with extra space between beat groups. Cells are
 * wells; a hit fills its cell from the bottom, as high as its velocity, in the color of its
 * drum (a row of notes is in the primary). The column that is sounding is darker, and its hits are lit. Clicking
 * a cell turns it on (a full hit) or off, and dragging a hit up or down makes it
 * louder or softer (a hundredth of a full hit per pixel), with its velocity shown on
 * its cell as a percentage while dragging; each change is reported to `onEdit`. A
 * track moved off the grid (`offset`) has its hits drawn moved by the same share of a
 * step, and so does a hit with its own `offsets` entry.
 *
 * With `shift` (seconds), a hit can also be dragged left or right to move it off the
 * grid, by up to `shift` either way. The hit moves far less than the pointer (a
 * quarter of a millisecond per pixel, drawn at the step's scale), and its offset is
 * shown on its cell while dragging. A drag goes the way it starts, sideways or up and
 * down. The grid leaves room on the right for the last hit moved as late as it can go.
 *
 * With `paint`, cells can be toggled by dragging across them. A press on an empty cell
 * turns it on at once, and the drag turns on every cell it passes; a press on a hit
 * that moves sideways turns off the hits it passes (up or down still changes the
 * volume). It cannot be combined with `shift`, which uses sideways drags.
 *
 * With `count`, a row above the tracks counts the beats: a number over each beat
 * group, from 1 and starting again each bar (`pattern.beatsPerBar`, or every group being one
 * bar's beats). The sounding beat takes the primary color across its whole width.
 *
 * The canvas sits in a `.canvas-wrap.dp-strip`; the grid sets the strip's height to
 * fit its rows.
 */
export class StepGrid {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {object}   [opts]
     * @param {Function} [opts.onEdit]  called with (trackIndex, step, velocity).
     * @param {boolean}  [opts.count]   show the beat count above the tracks.
     * @param {number}   [opts.shift]   let hits be dragged off the grid, up to this
     *                                  many seconds either way.
     * @param {boolean}  [opts.paint]   toggle cells by dragging across them.
     * @param {number}   [opts.row]     height of a row and the gap under it, where the
     *                                  usual one would leave a short grid too small.
     */
    constructor(canvas, { onEdit = () => {}, count = false, shift = 0, paint = false, row = null } = {}) {
        this.canvas = canvas;
        this.count = count;
        this.shift = shift;
        this.row = row;
        this.paint = paint && !shift;
        this._drag = null;
        this.ctx = canvas.getContext('2d');
        this.viewport = new Viewport(canvas);
        this.onEdit = onEdit;
        this.pattern = null;
        this.stepDuration = 1;
        this.step = -1;
        this._cells = [];
        this.viewport.onResize(() => this._resize());
        // A finger moving up or down scrolls the page, except from a hit, where it changes
        // the volume; sideways it edits the grid.
        canvas.style.touchAction = 'pan-y';
        canvas.addEventListener('touchstart', e => {
            const cell = this._cellAt(e.touches[0]);
            if (cell && this.pattern.tracks[cell.track].steps[cell.step] > 0) e.preventDefault();
        }, { passive: false });
        canvas.addEventListener('pointerdown', e => this._press(e));
        canvas.addEventListener('pointermove', e => this._move(e));
        canvas.addEventListener('pointerup', () => this._release());
        canvas.addEventListener('pointercancel', () => this._cancel());
        this._resize();
        // Labels are measured to size their column; measure again once the font is in.
        document.fonts?.ready.then(() => this.draw());
    }

    /** Redraws for a pattern; `stepDuration` (seconds) converts track offsets to steps. */
    update(pattern, stepDuration = this.stepDuration) {
        this.pattern = pattern;
        this.stepDuration = stepDuration;
        this.viewport.wrap.style.height = `${this._top() + pattern.tracks.length * this._row() - GAP}px`;
        this.draw();
    }

    /** Height of a row and the gap under it: less in a tall grid, more for a finger. */
    _row() {
        return this.row ? this.row : PHONE.matches ? 44 : this.pattern.tracks.length > 8 ? 32 : 36;
    }

    /** Height of the count row and the space below it, or 0 without a count. */
    _top() {
        return this.count ? COUNT + GRID / 2 : 0;
    }

    /** Marks step `i` as sounding, or none with -1. */
    setStep(i) {
        this.step = i;
        this.draw();
    }

    _resize() {
        this.canvas.width = this.viewport.pixelWidth;
        this.canvas.height = this.viewport.pixelHeight;
        // Turning a phone changes the rows' height.
        if (this.pattern) this.update(this.pattern);
    }

    /** The cell under a pointer event, or undefined. */
    _cellAt(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left, y = e.clientY - rect.top;
        return this._cells.find(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
    }

    /** Sets a cell to `velocity` (0 is off) if it is not already, and reports it. */
    _set(cell, velocity) {
        const track = this.pattern.tracks[cell.track];
        if (track.steps[cell.step] === velocity || (velocity > 0 && track.steps[cell.step] > 0)) return;
        this._drag?.painted?.push({ cell, velocity: track.steps[cell.step] });
        track.steps[cell.step] = velocity;
        this.onEdit(cell.track, cell.step, velocity);
    }

    _press(e) {
        const cell = this._cellAt(e);
        if (!cell) return;
        e.preventDefault();
        const track = this.pattern.tracks[cell.track];
        this.canvas.setPointerCapture(e.pointerId);
        // Painting: an empty cell turns on now, and so does every cell the drag passes.
        if (this.paint && track.steps[cell.step] <= 0) {
            this._drag = { cell, paint: FULL, painted: [] };
            this._set(cell, FULL);
            this.draw();
            return;
        }
        // Otherwise wait to see whether the press becomes a drag (only a hit can be dragged).
        this._drag = {
            cell, x: e.clientX, y: e.clientY, axis: null,
            offset: track.offsets?.[cell.step] ?? 0,
            velocity: track.steps[cell.step],
        };
    }

    _move(e) {
        const drag = this._drag;
        if (drag?.paint !== undefined) {
            const cell = this._cellAt(e);
            if (cell) { this._set(cell, drag.paint); this.draw(); }
            return;
        }
        if (!drag || drag.velocity <= 0) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.axis) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) < DRAG_START) return;
            // Sideways moves hits in time when the grid allows it, or erases when it paints.
            const sideways = Math.abs(dx) > Math.abs(dy);
            if (sideways && this.paint) {
                drag.paint = 0;
                this._set(drag.cell, 0);
                this._move(e);
                return;
            }
            drag.axis = sideways ? (this.shift ? 'time' : 'none') : 'volume';
        }
        const { track: t, step } = drag.cell;
        const track = this.pattern.tracks[t];
        if (drag.axis === 'time') {
            track.offsets ??= track.steps.map(() => 0);
            const offset = Math.round((drag.offset + dx * DRAG_RATE) * 1000) / 1000;
            track.offsets[step] = Math.max(-this.shift, Math.min(this.shift, offset));
        } else if (drag.axis === 'volume') {
            const velocity = Math.round((drag.velocity - dy * VOLUME_RATE) * 100) / 100;
            track.steps[step] = Math.max(MIN_VELOCITY, Math.min(FULL, velocity));
            this.onEdit(t, step, track.steps[step]);
        }
        this.draw();
    }

    _release() {
        const drag = this._drag;
        if (!drag) return;
        this._drag = null;
        if (drag.axis || drag.paint !== undefined) this.draw();
        else this._toggle(drag.cell);
    }

    /** The press became a scroll: puts back the cells it had painted. */
    _cancel() {
        const painted = this._drag?.painted ?? [];
        this._drag = null;
        for (const { cell, velocity } of painted) {
            this.pattern.tracks[cell.track].steps[cell.step] = velocity;
            this.onEdit(cell.track, cell.step, velocity);
        }
        this.draw();
    }

    /** Turns a cell on as a full hit, or off. */
    _toggle(cell) {
        const track = this.pattern.tracks[cell.track];
        const velocity = track.steps[cell.step] > 0 ? 0 : FULL;
        track.steps[cell.step] = velocity;
        this.onEdit(cell.track, cell.step, velocity);
        this.draw();
    }

    draw() {
        const { ctx, viewport, pattern } = this;
        const w = viewport.width, h = viewport.height;
        const pr = viewport.pixelRatio;
        ctx.setTransform(pr, 0, 0, pr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        this._cells = [];
        if (!pattern) return;

        // Step positions: equal cells, with wider gaps where a beat group starts.
        const steps = pattern.tracks[0].steps.length;
        const starts = new Set();
        pattern.groups.reduce((at, size) => { starts.add(at); return at + size; }, 0);
        ctx.font = FONT;
        const labelW = Math.ceil(Math.max(...pattern.tracks.map(t => ctx.measureText(t.label).width)) / GRID) * GRID;
        const left = labelW + GRID;
        const gaps = (steps - 1) * GAP + (pattern.groups.length - 1) * (GROUP_GAP - GAP);
        // Room on the right for the last hit moved late: `late` steps at most.
        const late = (this.shift + Math.max(0, ...pattern.tracks.map(t => t.offset ?? 0))) / this.stepDuration;
        const cellW = (w - left - gaps - late * GAP) / (steps + late);
        const xs = [];
        for (let i = 0, x = left; i < steps; i++) {
            if (i > 0) x += cellW + (starts.has(i) ? GROUP_GAP : GAP);
            xs.push(x);
        }
        const pitch = cellW + GAP;   // one step's width, for offsets

        ctx.font = FONT;
        ctx.textBaseline = 'middle';
        const top = this._top();
        if (this.count) {
            const perBar = pattern.beatsPerBar ?? pattern.groups.length;
            let first = 0;
            pattern.groups.forEach((size, b) => {
                const x1 = xs[first], x2 = xs[first + size - 1] + cellW;
                const sounding = this.step >= first && this.step < first + size;
                if (sounding) {
                    ctx.fillStyle = COLORS.primary;
                    ctx.beginPath();
                    ctx.roundRect(x1, 0, x2 - x1, COUNT, 4);
                    ctx.fill();
                }
                ctx.fillStyle = COLORS.ink;
                ctx.textAlign = 'center';
                ctx.fillText(String(b % perBar + 1), (x1 + x2) / 2, COUNT / 2);
                first += size;
            });
        }
        const row = this._row();
        pattern.tracks.forEach((track, t) => {
            const y = top + t * row, cellH = row - GAP, voice = DRUM_VOICES[track.id] ?? 'primary';
            ctx.fillStyle = COLORS.ink;
            ctx.textAlign = 'left';
            ctx.fillText(track.label, 0, y + cellH / 2);

            track.steps.forEach((velocity, i) => {
                const offset = (track.offset ?? 0) + (track.offsets?.[i] ?? 0);
                const shift = (offset / this.stepDuration) * pitch;
                const x = xs[i], sounding = i === this.step;
                ctx.fillStyle = sounding ? COLORS.wellNow : COLORS.well;
                ctx.beginPath();
                ctx.roundRect(x, y, cellW, cellH, 4);
                ctx.fill();
                this._cells.push({ x, y, w: cellW, h: cellH, track: t, step: i });
                if (velocity <= 0) return;
                const v = Math.min(1, velocity * (track.gain ?? 1));
                const fillH = cellH * v;
                ctx.fillStyle = voiceColor(voice, sounding);
                ctx.beginPath();
                ctx.roundRect(x + shift, y + cellH - fillH, cellW, fillH, 4);
                ctx.fill();
                // The dragged hit's offset or velocity, on its cell.
                const drag = this._drag;
                if ((drag?.axis === 'time' || drag?.axis === 'volume') && drag.cell.track === t && drag.cell.step === i) {
                    const text = drag.axis === 'time' ? formatValue(track.offsets[i], 's') : `${Math.round(velocity * 100)}%`;
                    ctx.fillStyle = COLORS.ink;
                    ctx.textAlign = 'center';
                    ctx.fillText(text, x + shift + cellW / 2, y + cellH / 2);
                }
            });
        });
    }
}
