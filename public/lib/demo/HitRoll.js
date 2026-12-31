import { CanvasView, FONT, GRID, playhead } from './CanvasView.js';
import { COLORS, voiceColor } from './colors.js';
import { findPercussion } from '../audio/percussion.js';
import { earliest, nearestLine } from '../audio/grooves.js';

const PHONE = matchMedia('(max-width: 600px)');
const COUNT = 24;                       // height of the beats' numbers
const TOP = COUNT + GRID / 2;
const ROWS = 8;                         // rows the picture has room for; more make it taller
const GAP = 4;                          // between rows
const HIT = 9;                          // width of a hit, from the moment it sounds
const DRAG_START = 3;                   // pixels a press moves before it becomes a drag
const LIT = 0.12;                       // seconds a hit stays lit
const PART_VOICES = { low: 'primary', back: 'secondary', high: 'third' };
const NEW = 0.8;                        // velocity of a hit added by a press

/**
 * A rhythm pattern of grooves.js as an editable roll: a row for each sound, its name at the left,
 * and time to the right, true to scale. The pale cells are the steps of the grid, with more space
 * between beats; a hit is a bar whose left edge is the moment it sounds, as high as it is loud, in
 * the color of what its sound does (`part`), so one off the grid is seen off the grid.
 *
 * A press on an empty place adds a hit there, and dragging moves a hit freely in time or, up and
 * down, to another row. With `snap`, both keep to the grid. A press on a hit or a name selects it:
 * `selection` is `{ row, hit }`, `hit` null for a whole row. On the canvas, the left and right
 * arrows move what is selected by a millisecond (10 with Shift), up and down change its
 * loudness, and Delete removes it.
 *
 * With `zoom` above 1, or where a step would be too narrow (a phone), only a part of the loop
 * shows. An empty place is then dragged to scroll and tapped to add a hit, and playback turns the page.
 *
 * `onChange()` runs after the pattern has changed, `onSelect()` when something else is selected,
 * `onStrike(row, velocity)` for a hit or a name that was pressed or moved to another row, and
 * `onKey(key, big)` for the keys above.
 */
export class HitRoll extends CanvasView {
    constructor(canvas, { position = () => null, onChange = () => {}, onSelect = () => {}, onStrike = () => {}, onKey = () => {} } = {}) {
        super(canvas);
        Object.assign(this, { position, onChange, onSelect, onStrike, onKey });
        this.groove = null;
        this.tempo = 100;
        this.grid = 4;
        this.snap = false;
        this.selection = { row: null, hit: null };
        this._zoom = 1;
        this._from = 0;                 // the beat at the left edge
        this._drag = null;
        canvas.tabIndex = 0;
        canvas.style.cursor = 'pointer';
        canvas.style.borderRadius = '6px';
        // A finger moving up or down scrolls the page, except from a hit.
        canvas.style.touchAction = 'pan-y';
        canvas.addEventListener('touchstart', e => { if (this._hitAt(...this._point(e.touches[0]))) e.preventDefault(); }, { passive: false });
        canvas.addEventListener('pointerdown', e => this._press(e));
        canvas.addEventListener('pointermove', e => this._move(e));
        canvas.addEventListener('pointerup', () => this._release(false));
        canvas.addEventListener('pointercancel', () => this._release(true));
        canvas.addEventListener('wheel', e => {
            const by = e.shiftKey ? e.deltaY || e.deltaX : Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
            if (!by || !this._scrolls) return;
            e.preventDefault();
            this._scrollTo(this._from + by / this._scale);
        }, { passive: false });
        canvas.addEventListener('keydown', e => {
            const key = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Delete: 'remove', Backspace: 'remove' }[e.key];
            if (!key) return;
            e.preventDefault();
            this.onKey(key, e.shiftKey);
        });
    }

    /** Shows a pattern, with its first row selected. */
    setGroove(groove) {
        this.groove = groove;
        this._from = earliest(groove);
        this.select(groove.rows[0], null);
        this.fit();
    }

    /** Takes the height the rows need; call it after adding or removing one. */
    fit() {
        this.viewport.wrap.style.height = `${TOP + Math.max(ROWS, this.groove.rows.length) * this._least() - GAP}px`;
        this.invalidate();
    }

    select(row, hit) {
        this.selection = { row, hit };
        this.invalidate();
        this.onSelect();
    }

    get zoom() { return this._zoom; }
    /** Keeps the selected hit, or the middle of the picture, in its place. */
    set zoom(v) {
        const { hit } = this.selection, seen = hit && this._x(hit.at) >= this._left && this._x(hit.at) <= this.viewport.width;
        const x = seen ? this._x(hit.at) : (this._left + this.viewport.width) / 2, beat = seen ? hit.at : this._beat(x);
        this._zoom = v;
        this._scrollTo(beat - (x - this._left) / this._scale);
    }

    resized() { if (this.groove) this.fit(); }

    _least() { return PHONE.matches ? 36 : 32; }
    /** Fewer rows are taller, up to twice as tall. */
    get _row() { return Math.min(2 * this._least(), (this.viewport.height - TOP + GAP) / this.groove.rows.length); }
    get _name() { return PHONE.matches ? 112 : 160; }
    get _left() { return this._name + GRID / 2; }
    get _width() { return this.viewport.width - this._left; }
    get _span() { return this.groove.beats - earliest(this.groove); }
    /** Pixels in a beat: the whole loop fits, unless its steps would be narrower than a finger can hit. */
    get _scale() {
        const whole = (this._width - HIT) / this._span;
        return this._zoom * Math.max(whole, PHONE.matches ? 20 * this.groove.grid : 0);
    }
    get _scrolls() { return this._span * this._scale > this._width + 1; }
    _x(beat) { return this._left + (beat - this._from) * this._scale; }
    _beat(x) { return this._from + (x - this._left) / this._scale; }
    _scrollTo(beat) {
        const first = earliest(this.groove);
        this._from = Math.max(first, Math.min(this.groove.beats - (this._width - HIT) / this._scale, beat));
        this.invalidate();
    }

    /** How far a row's offset moves its hits, in beats. */
    _moved(row) { return row.offset * this.tempo / 60; }

    _point(e) { const box = this.canvas.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top]; }

    _rowAt(y) { return this.groove?.rows[Math.max(0, Math.min(this.groove.rows.length - 1, Math.floor((y - TOP) / this._row)))]; }

    /** The hit under a point: the nearest one, a few pixels around it included. */
    _hitAt(x, y) {
        if (!this.groove || x < this._left - 6 || y < TOP || y > TOP + this.groove.rows.length * this._row) return null;
        const row = this._rowAt(y), moved = this._moved(row), reach = PHONE.matches ? 10 : 5;
        const near = row.hits.map(hit => ({ hit, away: Math.abs(x - this._x(hit.at + moved) - HIT / 2) })).filter(({ away }) => away <= HIT / 2 + reach);
        return near.length ? { row, hit: near.reduce((a, b) => (b.away < a.away ? b : a)).hit } : null;
    }

    /** `at` within the loop, on the nearest line of the grid with `snap`. */
    _place(at) {
        const { groove } = this;
        if (this.snap) return nearestLine(at, this.grid, groove.beats);
        return Math.max(earliest(groove), Math.min(groove.beats - 0.01, at));
    }

    _press(e) {
        if (e.button > 0 || !this.groove) return;
        const [x, y] = this._point(e);
        e.preventDefault();
        this.canvas.focus({ preventScroll: true });
        const { rows } = this.groove;
        if (y < TOP || y > TOP + rows.length * this._row) return;
        this.canvas.setPointerCapture(e.pointerId);
        const row = this._rowAt(y);
        if (x < this._left - 6) { this.select(row, null); this.onStrike(row, NEW); return; }
        const found = this._hitAt(x, y);
        if (found) {
            this._drag = { ...found, x, y, at: found.hit.at, moved: false };
            this.select(found.row, found.hit);
            this.onStrike(found.row, found.hit.v);
        } else if (this._scrolls) this._drag = { x, y, from: this._from, row, moved: false };
        else this._add(row, x, y);
    }

    _add(row, x, y) {
        const hit = { at: this._place(this._beat(x) - this._moved(row)), v: NEW };
        row.hits.push(hit);
        this._drag = { row, hit, x, y, at: hit.at, moved: false };
        this.select(row, hit);
        this.onChange();
        this.onStrike(row, NEW);
    }

    _move(e) {
        const drag = this._drag;
        if (!drag) return;
        const [x, y] = this._point(e);
        if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < DRAG_START) return;
        drag.moved = true;
        if (!drag.hit) { this._scrollTo(drag.from - (x - drag.x) / this._scale); return; }
        const row = this._rowAt(y);
        // Moving to another row keeps the time, whatever that row's offset.
        const at = this._place(drag.at + (x - drag.x) / this._scale + (this.snap ? 0 : this._moved(drag.row) - this._moved(row)));
        drag.hit.at = at;
        const { row: before } = this.selection;
        if (row !== before) {
            before.hits.splice(before.hits.indexOf(drag.hit), 1);
            row.hits.push(drag.hit);
            this.onStrike(row, drag.hit.v);
        }
        this.select(row, drag.hit);
        this.onChange();
    }

    _release(cancelled) {
        const drag = this._drag;
        this._drag = null;
        // A tap on an empty place that could have scrolled.
        if (drag && !drag.hit && !drag.moved && !cancelled) { this._add(drag.row, drag.x, drag.y); this._drag = null; }
    }

    draw(ctx, width) {
        const { groove, selection } = this;
        if (!groove) return;
        const now = this.position(), playing = now !== null, height = this._row, cell = height - GAP;
        // Playback turns the page, unless something is being moved.
        if (playing && this._scrolls && !this._drag) {
            const shown = this._width / this._scale;
            if (now < this._from || now > this._from + shown) this._scrollTo(now - 0.02 * shown);
        }
        ctx.textBaseline = 'middle';
        ctx.font = FONT;
        const left = this._left, right = width, bottom = TOP + groove.rows.length * height - GAP;

        ctx.save();
        ctx.beginPath();
        ctx.rect(left - 1, 0, right - left + 1, this.viewport.height);
        ctx.clip();
        // The beats, or groups of them, numbered in every bar.
        ctx.textAlign = 'left';
        for (let bar = 0; bar < groove.beats; bar += groove.bar) {
            let at = bar;
            groove.groups.forEach((beats, i) => {
                const x = this._x(at), end = this._x(at + beats) - 2;
                if (playing && now >= at && now < at + beats) {
                    ctx.fillStyle = COLORS.primary;
                    ctx.beginPath();
                    ctx.roundRect(x, 0, end - x, COUNT, 4);
                    ctx.fill();
                }
                ctx.fillStyle = COLORS.ink;
                ctx.fillText(String(i + 1), x + 4, COUNT / 2);
                at += beats;
            });
        }
        // The steps of the grid, a little apart, and the beats a little more.
        const starts = new Set(), steps = Math.round(groove.beats * this.grid);
        for (let bar = 0; bar < groove.beats; bar += groove.bar) groove.groups.reduce((at, beats) => { starts.add(Math.round(at * this.grid)); return at + beats; }, bar);
        ctx.fillStyle = COLORS.well;
        groove.rows.forEach((row, r) => {
            for (let k = 0; k < steps; k++) {
                const x = this._x(k / this.grid) + (starts.has(k) ? 0 : 0.5), end = this._x((k + 1) / this.grid) - (starts.has(k + 1) ? 3 : 0.5);
                if (end >= left && x <= right) ctx.fillRect(x, TOP + r * height, end - x, cell);
            }
        });
        groove.rows.forEach((row, r) => {
            const voice = PART_VOICES[findPercussion(row.sound).part], moved = this._moved(row), y = TOP + r * height;
            for (const hit of row.hits) {
                const x = this._x(hit.at + moved);
                if (x + HIT < left || x > right) continue;
                const since = playing ? (now - hit.at - moved + groove.beats) % groove.beats * 60 / this.tempo : Infinity;
                const tall = Math.max(3, cell * Math.min(1, hit.v * row.gain)), chosen = selection.hit === hit;
                ctx.fillStyle = voiceColor(voice, since < LIT);
                ctx.beginPath();
                ctx.roundRect(x, y + cell - tall, HIT, tall, 3);
                ctx.fill();
                if (chosen) {
                    ctx.strokeStyle = COLORS.ink;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.roundRect(x - 1, y + 1, HIT + 2, cell - 2, 4);
                    ctx.stroke();
                }
            }
        });
        if (playing) playhead(ctx, this._x(now), TOP, bottom - TOP);
        ctx.restore();

        // The names, each a small box to press.
        ctx.textAlign = 'left';
        groove.rows.forEach((row, r) => {
            const y = TOP + r * height;
            ctx.fillStyle = selection.row === row && !selection.hit ? COLORS.primary : COLORS.well;
            ctx.beginPath();
            ctx.roundRect(0, y, this._name, cell, 6);
            ctx.fill();
            ctx.fillStyle = COLORS.ink;
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, y, this._name - 4, cell);
            ctx.clip();
            ctx.fillText(findPercussion(row.sound).label, 8, y + cell / 2);
            ctx.restore();
        });
        if (playing) this.invalidate();
    }
}
