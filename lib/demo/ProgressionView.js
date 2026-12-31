import { Viewport } from './viewport.js';
import { COLORS, voiceColor } from './colors.js';
import { playhead } from './CanvasView.js';
import { retune } from '../audio/tuning.js';
import { compHits, riffNotes, noteContour, chordKeys, outsideKey, keyName } from '../audio/chords.js';

const GRID = 16;           // the demos' base grid
const INSET = 2 * GRID;    // space around the drawing
const LINE = GRID;         // one line of text
const GAP = 4;             // background showing between chords
const FONT = "13px 'Google Sans Code', ui-monospace, monospace";

/**
 * A chord progression as a piano roll: time runs left to right
 * (each chord as wide as its beats), pitch bottom to top, and each note of a chord's
 * voicing is a bar (secondary color) across the chord's width, so the way voices move from chord
 * to chord shows as bars that stay level or step a little. A melody is drawn over the
 * chords in the primary color, each note as long as it sounds and as thick as it is loud, and moved
 * by its `offset` (beats; negative is early) where it has one. A chord
 * with a `comp` is drawn as its hits (the bass alone, the
 * notes above it) at the beats they fall on. A bass riff is drawn as its own line in
 * the third color, and the chords above it without their bass; so is a bass on its own
 * instrument (`sounds.bass`) that the comp's hits leave out, held through each chord. Sounding notes are
 * lit, and a black line marks the moment that sounds.
 *
 * While the music plays, what is lit comes from where playback is (`position()`, beats
 * from the start of the pass, as GrooveView uses): a hit, riff note, or melody note is
 * lit from where it starts for as long as it lasts, and none is lit in a rest. The
 * player's callbacks (`setChord`, `setHit`, `setNote`, `setBass`) start the redrawing
 * and turn the page; their indices only decide what is lit when a chord is pressed by
 * hand, with nothing playing. (Indices from separate callbacks went stale: the last
 * hit of one chord lit the next chord's hit of the same number until its first hit.)
 *
 * The chord symbols sit on a line above the roll (on two lines, alternating, when a
 * symbol is wider than its chord, and the same for the Roman numerals); the Roman
 * numerals and functions
 * (T, SD, D, SDm), where the progression has them, on lines below. Pressing a chord
 * plays it through `onPress(i)` / `onRelease(i)`.
 *
 * With `pageBeats`, the roll shows that many beats at a time (16: four bars of 4/4)
 * and turns the page when playback reaches the next page (a chord held across the
 * boundary included) or as the sounding chord or melody note moves on; a chord or note
 * that comes up to half a beat early (an anticipation) counts with the page it leads
 * into. Only chords that show for more than half a beat are labeled.
 *
 * With `plain`, only the chord names label the roll: no Roman numerals or functions, and a
 * name stands over the first bar of its stretch, the unnamed chords that follow it included.
 *
 * A progression with `bar` (beats per bar) gets a thin, pale, see-through line at every
 * bar line, behind the notes, so a note held across one shows it.
 */
export class ProgressionView {
    /** @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap`. */
    constructor(canvas, { onPress = () => {}, onRelease = () => {}, pageBeats = null, position = () => null, showKeys = false, plain = false } = {}) {
        this.canvas = canvas;
        this.showKeys = showKeys;
        this.plain = plain;
        this.keys = null;
        this.outside = [];
        this.position = position;
        this._running = false;
        this.ctx = canvas.getContext('2d');
        this.viewport = new Viewport(canvas);
        this.onPress = onPress;
        this.onRelease = onRelease;
        this.pageBeats = pageBeats;
        this.page = 0;
        this.progression = null;
        this.voicings = [];
        this.hits = [];
        this.riff = [];
        this.bass = -1;
        this.chord = -1;
        this.note = -1;
        this.hit = -1;
        this._columns = [];
        this.viewport.onResize(() => this._resize());
        this._wirePointer();
        this._resize();
    }

    /** Redraws for a progression and its voicings (from `voiceProgression`). */
    update(progression, voicings) {
        this.progression = progression;
        this.voicings = voicings;
        this.hits = compHits(progression, voicings);
        // With `showKeys`, the key of each chord and whether it steps outside that key.
        this.keys = this.showKeys ? chordKeys(progression) : null;
        this.outside = this.keys ? progression.chords.map((c, i) => outsideKey(voicings[i]?.notes ?? [], this.keys[i])) : [];
        // A progression may keep its bass riff off the roll (`hideBass`); it still plays.
        this.riff = progression.hideBass ? [] : riffNotes(progression, voicings);
        // A bass on its own instrument (`sounds.bass`, no riff) is struck once and held
        // through the chord; when the comp's hits leave it out, it gets its own line.
        this.heldBass = [];
        if (progression.sounds?.bass && !this.riff.length && !progression.hideBass) {
            let at = 0;
            progression.chords.forEach((chord, i) => {
                const v = voicings[i], last = this.heldBass.at(-1);
                if (chord.tied && last) last.beats += chord.beats;
                else if (v?.notes.length && !this.hits[i].some(hit => hit.notes.includes(v.bass))) {
                    this.heldBass.push({ at, beats: chord.beats, midi: v.bass });
                }
                at += chord.beats;
            });
        }
        this.chord = this.note = this.hit = this.bass = -1;
        this.page = 0;
        this.draw();
    }

    /** Turns to the page holding an event that starts at `beat` (see `pageBeats`). */
    _turnTo(beat) {
        if (this.pageBeats) this.page = Math.floor((beat + 0.5) / this.pageBeats);
    }

    _start(list, i) {
        let at = 0;
        for (let k = 0; k < i; k++) at += list[k].beats;
        return at;
    }

    /** Marks chord `i` as sounding, or none with -1. */
    setChord(i) {
        // A new chord starts with none of its hits sounding: its first hit may come after
        // a rest, and the last hit's index from the chord before must not light this one.
        if (i !== this.chord) this.hit = -1;
        this.chord = i;
        if (i >= 0 && this.progression) this._turnTo(this._start(this.progression.chords, i));
        this._follow();
    }

    /** Marks melody note `i` as sounding, or none with -1. */
    setNote(i) {
        this.note = i;
        const melody = this.progression?.melody;
        if (i >= 0 && melody) this._turnTo(this._start(melody, i) + (melody[i].offset ?? 0));
        this._follow();
    }

    /** Marks riff note `i` as sounding, or none with a negative index. */
    setBass(i) { this.bass = i; this._follow(); }

    /** Marks hit `k` of the sounding chord's comp as sounding, or none with -1. */
    setHit(k) { this.hit = k; this._follow(); }

    /** Draws now, and every frame while playback has a position; once more when it stops. */
    _follow() {
        this.draw();
        if (this._running || this.position() === null) return;
        this._running = true;
        const frame = () => {
            this._turnWithPosition();
            this.draw();
            if (this.position() === null) { this._running = false; return; }
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }

    /**
     * With pages, moves on to the page playback has reached, so a chord held across a page
     * boundary still turns it there. Only forward: an anticipation may already have turned
     * it, and the loop back to the start turns it with the first chord.
     */
    _turnWithPosition() {
        const pos = this.position();
        if (!this.pageBeats || pos === null || !this.progression) return;
        const total = this.progression.chords.reduce((s, c) => s + c.beats, 0);
        const last = Math.max(0, Math.ceil(total / this.pageBeats) - 1);
        const page = Math.min(last, Math.floor(pos / this.pageBeats + 1e-9));
        if (page > this.page) this.page = page;
    }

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
            const x = e.clientX - rect.left;
            const column = this._columns.find(c => x >= c.x && x <= c.x + c.w);
            if (!column) return;
            e.preventDefault();
            this.canvas.setPointerCapture(e.pointerId);
            held = column.index;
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
        this._columns = [];
        if (!progression) return;

        // A progression may keep its melody off the roll (`hideMelody`, for a bass line
        // written as the melody); it still plays.
        const { chords } = progression;
        const melody = progression.hideMelody ? [] : progression.melody ?? [];
        const hasRoman = !this.plain && chords.some(c => c.roman);
        const hasFn = !this.plain && chords.some(c => c.fn);

        // Time: the whole progression (or melody, if longer) across the width.
        const chordBeats = chords.reduce((s, c) => s + c.beats, 0);
        const melodyBeats = melody.reduce((s, n) => s + n.beats, 0);
        // Where playback is, and whether a span (beats) is sounding there; across the loop
        // point too, for a note moved ahead of the start. Null when nothing plays.
        // While a progression rests past its end, nothing sounds and there is no playhead.
        const now = this.position(), pos = now !== null && now < Math.max(chordBeats, melodyBeats) ? now : null;
        const sounding = (start, beats) => pos !== null && [pos, pos + chordBeats, pos - chordBeats]
            .some(p => p >= start - 1e-6 && p < start + beats - 1e-6);
        // With pages, only `pageBeats` from the current page's start.
        const beats = this.pageBeats ?? Math.max(chordBeats, melodyBeats);
        const p0 = this.pageBeats ? this.page * this.pageBeats : 0, p1 = p0 + beats;
        const x0 = INSET, rollWidth = w - 2 * INSET;
        const xOf = beat => x0 + ((beat - p0) / beats) * rollWidth;

        // Pitch: every note shown, with a semitone of room above and below.
        // In a tuning of its own, a progression's notes lie between the lines of the keys.
        const tune = midi => retune(midi, progression.tuning);
        const all = [...this.voicings.flatMap(v => v.notes), ...melody.filter(n => n.midi !== null).map(n => n.midi),
            ...this.riff.map(n => n.midi)].map(tune);
        const low = Math.min(...all) - 1, high = Math.max(...all) + 1;
        // Symbols, and Roman numerals, alternate between two lines when one would run
        // into the next.
        ctx.font = FONT;
        // The beats a chord's name covers.
        const named = i => {
            let covers = chords[i].beats;
            for (let k = i + 1; this.plain && k < chords.length && !chords[k].symbol; k++) covers += chords[k].beats;
            return this.plain ? Math.min(covers, Math.max(chords[i].beats, progression.bar ?? 4)) : covers;
        };
        const crowded = key => chords.some((c, i) => {
            const room = ((key === 'symbol' ? named(i) : c.beats) / beats) * rollWidth - GAP;
            return c[key] && ctx.measureText(c[key]).width > room;
        });
        const stagger = crowded('symbol'), romanStagger = hasRoman && crowded('roman');
        const romanLines = hasRoman ? (romanStagger ? 2 : 1) : 0;
        const top = INSET + (stagger ? 2 : 1) * LINE + GRID;
        // The key line, only for a progression that changes key.
        const hasKeys = !!this.keys && new Set(this.keys).size > 1;
        const bottom = h - INSET - romanLines * LINE - (hasFn ? LINE : 0) - (hasKeys ? GRID + LINE : 0) - (hasRoman || hasFn || hasKeys ? GRID : 0);
        const row = (bottom - top) / (high - low + 1);
        const yOf = midi => top + (high - midi) * row;
        const barH = Math.max(2, Math.min(row - 1, 8));

        const bar = (x1, x2, midi, color, height = barH) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(x1, yOf(tune(midi)) + (row - height) / 2, Math.max(1, x2 - x1), height, height / 2);
            ctx.fill();
        };

        // A bar that follows a pitch contour (`points` as [x, midi]), level before its
        // first point and after its last: a band as thick as a bar, with round ends.
        const bentBar = (x1, x2, points, color, height) => {
            const yAt = m => yOf(m) + row / 2;
            ctx.strokeStyle = color;
            ctx.lineWidth = height;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            const left = x1 + height / 2, last = points.at(-1);
            ctx.moveTo(left, yAt(points[0][1]));
            for (const [x, midi] of points) ctx.lineTo(Math.max(left, x), yAt(midi));
            ctx.lineTo(Math.max(last[0], x2 - height / 2), yAt(last[1]));
            ctx.stroke();
        };

        ctx.font = FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        // Bars are clipped to the page; labels go only on chords that show on it.
        ctx.save();
        ctx.beginPath();
        // With pages, exactly the page, so no bar from the page before or after peeks in
        // (on the first page, a little room on the left for a note moved ahead of the start).
        if (this.pageBeats) {
            const left = p0 === 0 ? x0 - GAP : x0;
            ctx.rect(left, 0, x0 + rollWidth - left, h);
        } else {
            ctx.rect(x0 - GAP, 0, rollWidth + 2 * GAP, h);
        }
        ctx.clip();
        // Bar lines, thin, pale, and see-through, behind everything: at every bar,
        // the start and end of the progression included.
        if (progression.bar) {
            ctx.save();
            ctx.globalAlpha = 0.15;
            ctx.fillStyle = COLORS.ink;
            const end = Math.max(chordBeats, melodyBeats);
            for (let b = 0; b <= end + 1e-6; b += progression.bar) {
                if (b < p0 - 1e-6 || b > p1 + 1e-6) continue;
                ctx.fillRect(Math.round(xOf(b)) - 0.5, top, 1, bottom - top);
            }
            ctx.restore();
        }
        let at = 0;
        chords.forEach((chord, i) => {
            const x1 = xOf(at) + GAP / 2, x2 = xOf(at + chord.beats) - GAP / 2;
            const pressed = pos === null && i === this.chord;
            (this.hits[i] ?? []).forEach((hit, k) => {
                const lit = pos === null ? pressed && (!progression.comp || k === this.hit) : sounding(at + hit.at, hit.beats);
                const h1 = hit.at ? xOf(at + hit.at) + GAP / 2 : x1;
                const h2 = hit.at + hit.beats < chord.beats - 1e-6 ? xOf(at + hit.at + hit.beats) - GAP / 2 : x2;
                for (const midi of hit.notes) bar(h1, h2, midi, voiceColor(this.outside[i] ? 'third' : 'secondary', lit));
            });
            const shown = Math.min(at + chord.beats, p1) - Math.max(at, p0);
            if (shown <= 0.5) { at += chord.beats; return; }
            const cx = (Math.max(x1, xOf(p0)) + Math.min(x2, xOf(p1))) / 2;
            ctx.fillStyle = COLORS.ink;
            if (chord.symbol && this.voicings[i]?.notes.length) ctx.fillText(chord.symbol, this.plain ? (x1 + xOf(at + named(i)) - GAP / 2) / 2 : cx, INSET + LINE / 2 + (stagger && i % 2 ? LINE : 0));
            let y = bottom + GRID + LINE / 2;
            if (hasRoman) {
                ctx.fillText(chord.roman ?? '', cx, y + (romanStagger && i % 2 ? LINE : 0));
                y += romanLines * LINE;
            }
            if (hasFn) ctx.fillText(chord.fn ?? '', cx, y);
            this._columns.push({ x: x1, w: x2 - x1, index: i });
            at += chord.beats;
        });

        // The key, on a line below the numerals ("Current key: C major"): one label per
        // stretch of chords in a key.
        if (hasKeys) {
            // One grid unit below the numerals, set apart from them.
            const yKey = bottom + GRID + romanLines * LINE + (hasFn ? LINE : 0) + GRID + LINE / 2;
            ctx.fillStyle = COLORS.ink;
            let areaStart = 0, end = 0;
            chords.forEach((chord, i) => {
                if (i && this.keys[i] !== this.keys[i - 1]) areaStart = end;
                end += chord.beats;
                if (i < chords.length - 1 && this.keys[i + 1] === this.keys[i]) return;
                const a = Math.max(areaStart, p0), b = Math.min(end, p1);
                if (b - a > 0.5) ctx.fillText(`Current key: ${keyName(this.keys[i])}`, (xOf(a) + xOf(b)) / 2, yKey);
            });
        }

        this.heldBass.forEach(note => {
            bar(xOf(note.at) + GAP / 2, xOf(note.at + note.beats) - GAP / 2, note.midi,
                voiceColor('third', sounding(note.at, note.beats)));
        });

        this.riff.forEach((note, i) => {
            bar(xOf(note.at) + GAP / 2, xOf(note.at + note.beats) - GAP / 2, note.midi,
                voiceColor('third', pos === null ? i === this.bass : sounding(note.at, note.beats)));
        });

        at = 0;
        melody.forEach((note, i) => {
            // A note's sounding length (`gate`) sets the bar's length, and its loudness
            // (`velocity`) the bar's thickness.
            // A marked note (`mark`, the blue third of a blues phrase) is the third color, and a
            // one whose pitch moves (`bend`, `contour`) follows it.
            if (note.midi !== null) {
                const height = Math.max(2, barH * (0.4 + 0.6 * (note.velocity ?? 0.8)) / 0.88);
                const start = at + (note.offset ?? 0);
                const x1 = xOf(start) + GAP / 2, x2 = xOf(start + note.beats * (note.gate ?? 1)) - GAP / 2;
                const lit = pos === null ? i === this.note : sounding(start, note.beats * (note.gate ?? 1));
                const color = voiceColor(note.mark ? 'third' : 'primary', lit);
                const contour = noteContour(note);
                if (contour) {
                    bentBar(x1, x2, contour.map(([t, semitones]) => [xOf(start + t), tune(note.midi) + semitones]), color, height);
                } else {
                    bar(x1, x2, note.midi, color, height);
                }
            }
            at += note.beats;
        });
        if (pos !== null) playhead(ctx, xOf(pos), top, bottom - top);
        ctx.restore();
    }
}
