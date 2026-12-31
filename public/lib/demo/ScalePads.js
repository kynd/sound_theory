import { parseNote } from '../audio/scales.js';

// One row of computer keys per row of pads, from the bottom: Z X C V B … plays the
// lowest row, A S D F G … the next, then Q W E R T … and 1 2 3 4 5 …, so the keys sit
// in the same grid as the pads.
const KEY_ROWS = ['zxcvbnm,./', 'asdfghjkl;', 'qwertyuiop', '1234567890'];

const pcOf = name => ((parseNote(name).semitones % 12) + 12) % 12;

/**
 * Square pads for improvising on a scale: one octave of the scale per row, low to high
 * from the bottom row, so every pad is a note of the scale and the root starts each row,
 * under the scale's name. Several scales are stacked, the first on top. Played pads take
 * the primary color, pads of the sounding chord the secondary, and its root the third
 * (`setLit`); a scale with a `mark` has that note and its root in the same two colors all the time. Played with a pointer (several at once; a drag in any direction glides from pad
 * to pad, across the gaps and from one scale to another) or the computer keyboard (see
 * KEY_ROWS). It only reports notes as MIDI numbers through `onNoteOn` and `onNoteOff`; a
 * note held on two pads sounds once and stops when the last lets go.
 *
 * With `tall`, a scale is one row of tall pads, and where a pad is held counts too: `onHeight(y)`
 * reports it, 0 at the bottom to 1 at the top, before the note starts and as the pointer moves, and a
 * black line on the pad shows it. A drag past the top or the bottom stays on the pad. Three rows of
 * computer keys play the same pads, at the bottom, the middle, and the top.
 */
export class ScalePads {
    /**
     * @param {HTMLElement} container  emptied and given the `.dp-pads` class.
     * @param {object} [opts]
     * @param {number} [opts.rows]  octaves of each scale, one row each.
     * @param {number} [opts.low]   the lowest root falls in the octave from this MIDI note.
     */
    constructor(container, { rows = 2, low = 55, tall = false, onNoteOn = () => {}, onNoteOff = () => {}, onHeight = () => {} } = {}) {
        this.el = container;
        this.el.className = `dp-pads${tall ? ' tall' : ''}`;
        this.tall = tall;
        this.rows = tall ? 1 : rows;
        this.onHeight = onHeight;
        this.low = low;
        this.onNoteOn = onNoteOn;
        this.onNoteOff = onNoteOff;
        this._held = new Map();    // source id → pad element
        this._midi = new Map();    // pad element → MIDI note
        this._shape = null;        // the sizes of the scales laid out, and their elements (_layout)
        this._layout = [];
        this._keyRows = [];        // rows of pad elements from the bottom, for the computer keys
        this._wirePointer();
        this._wireKeys();
    }

    /**
     * Lays out scales, stacked in order, each `{ label, notes, mark? }`: the kind of scale
     * ("major pentatonic"), its note names with the root first (['C', 'D', …]), and a note to
     * set apart (null to color the root alone). With `keep`, scales of the same sizes as the last take over their pads while
     * they are played: a held note sounds on until its pad is let go.
     */
    setScales(scales, { keep = false } = {}) {
        const shape = scales.map(({ notes }) => notes.length).join();
        if (keep && shape === this._shape) {
            this._place(scales);
            return;
        }
        this._shape = shape;
        this.releaseAll();
        this.el.replaceChildren();
        this._midi = new Map();
        const rows = [];   // from the top
        this._layout = scales.map(({ notes }) => {
            const name = document.createElement('div'), grid = document.createElement('div');
            name.className = 'dp-pads-name';
            grid.className = 'dp-pads-grid';
            grid.style.setProperty('--columns', notes.length);
            const lines = Array.from({ length: this.rows }, () => notes.map(() => {
                const pad = document.createElement('div');
                pad.className = 'dp-pad';
                grid.append(pad);
                return pad;
            }));
            rows.push(...lines);
            this.el.append(name, grid);
            return { name, lines };
        });
        this._keyRows = this.tall ? [rows[0], rows[0], rows[0]] : rows.reverse();
        this._place(scales);
    }

    /** Gives the pads laid out by setScales their names, notes, and marks. */
    _place(scales) {
        scales.forEach(({ label, notes, mark }, i) => {
            const { name, lines } = this._layout[i];
            name.textContent = `${notes[0]} ${label}`;
            lines.forEach((pads, line) => pads.forEach((pad, k) => {
                const midi = ScalePads.midiOf(notes, k, this.low) + 12 * (this.rows - 1 - line);
                pad.textContent = notes[k];
                pad.dataset.midi = midi;
                this._midi.set(pad, midi);
                pad.classList.toggle('lit', mark !== undefined && notes[k] === mark);
                pad.classList.toggle('root', mark !== undefined && k === 0);
            }));
        });
    }

    /** The MIDI note of a scale's `k`th pad in its lowest row. */
    static midiOf(notes, k, low = 55) {
        const root = pcOf(notes[0]);
        return low + ((root - low) % 12 + 12) % 12 + (pcOf(notes[k]) - root + 12) % 12;
    }

    /**
     * Lights every pad with one of these MIDI notes' names, in any octave ([] for none), the
     * pads of `root` (one of the notes), when given, in a color of their own.
     */
    setLit(notes, root = null) {
        const pcs = new Set(notes.map(midi => midi % 12));
        for (const [pad, midi] of this._midi) {
            pad.classList.toggle('lit', pcs.has(midi % 12));
            pad.classList.toggle('root', root !== null && midi % 12 === root % 12);
        }
    }

    releaseAll() {
        for (const source of [...this._held.keys()]) this._release(source);
    }

    /** Whether any source holds a pad and note (`{ pad, midi }`) that match. */
    _isHeld(match) { return [...this._held.values()].some(match); }

    _press(source, pad) {
        if (this._held.get(source)?.pad === pad) return;
        this._release(source);
        const midi = this._midi.get(pad);
        const sounding = this._isHeld(held => held.midi === midi);
        this._held.set(source, { pad, midi });
        pad.classList.add('active');
        if (!sounding) this.onNoteOn(midi);
    }

    _release(source) {
        if (!this._held.has(source)) return;
        // The note as it was pressed: the pad may have been given another since (setScales).
        const { pad, midi } = this._held.get(source);
        this._held.delete(source);
        if (!this._isHeld(held => held.pad === pad)) pad.classList.remove('active');
        if (!this._isHeld(held => held.midi === midi)) this.onNoteOff(midi);
    }

    /** With `tall`, where pad `pad` is held, 0 to 1 from the bottom. */
    _setHeight(pad, y) {
        if (!this.tall) return;
        pad.style.setProperty('--at', y);
        this.onHeight(y);
    }

    /** Holds the pad under a pointer, or none in the gaps. */
    _point(e) {
        const source = `pointer:${e.pointerId}`;
        let y = e.clientY, box = null;
        if (this.tall) {
            box = this._layout[0].lines[0][0].getBoundingClientRect();
            if (this._held.has(source)) y = Math.max(box.top + 1, Math.min(box.bottom - 1, y));
        }
        const pad = this._padAt(e.clientX, y);
        if (!pad) return this._release(source);
        if (this.tall) this._setHeight(pad, Math.max(0, Math.min(1, (box.bottom - y) / box.height)));
        this._press(source, pad);
    }

    _padAt(x, y) {
        const pad = document.elementFromPoint(x, y)?.closest('.dp-pad');
        return pad && this.el.contains(pad) ? pad : null;
    }

    _wirePointer() {
        // Pointers held down, so a drag keeps playing after crossing the gap between pads.
        const down = new Set();
        this.el.addEventListener('pointerdown', e => {
            e.preventDefault();
            this.el.setPointerCapture(e.pointerId);
            down.add(e.pointerId);
            this._point(e);
        });
        this.el.addEventListener('pointermove', e => {
            if (down.has(e.pointerId)) this._point(e);
        });
        const up = e => { down.delete(e.pointerId); this._release(`pointer:${e.pointerId}`); };
        this.el.addEventListener('pointerup', up);
        this.el.addEventListener('pointercancel', up);
    }

    _wireKeys() {
        const ignore = e => e.metaKey || e.ctrlKey || e.altKey ||
            e.target.closest?.('input, select, textarea, [contenteditable]');
        window.addEventListener('keydown', e => {
            if (e.repeat || ignore(e)) return;
            const k = e.key.toLowerCase();
            const r = KEY_ROWS.findIndex(row => row.includes(k));
            const pad = this._keyRows[r]?.[KEY_ROWS[r].indexOf(k)];
            if (!pad) return;
            e.preventDefault();
            this._setHeight(pad, r / 2);
            this._press(`key:${k}`, pad);
        });
        window.addEventListener('keyup', e => this._release(`key:${e.key.toLowerCase()}`));
        window.addEventListener('blur', () => this.releaseAll());
    }
}
