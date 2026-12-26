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
 * the primary color, and pads of the sounding chord the secondary (`setLit`). Played with a pointer (several at once; a drag in any direction glides from pad
 * to pad, across the gaps and from one scale to another) or the computer keyboard (see
 * KEY_ROWS). It only reports notes as MIDI numbers through `onNoteOn` and `onNoteOff`; a
 * note held on two pads sounds once and stops when the last lets go.
 */
export class ScalePads {
    /**
     * @param {HTMLElement} container  emptied and given the `.dp-pads` class.
     * @param {object} [opts]
     * @param {number} [opts.rows]  octaves of each scale, one row each.
     * @param {number} [opts.low]   the lowest root falls in the octave from this MIDI note.
     */
    constructor(container, { rows = 2, low = 55, onNoteOn = () => {}, onNoteOff = () => {} } = {}) {
        this.el = container;
        this.el.className = 'dp-pads';
        this.rows = rows;
        this.low = low;
        this.onNoteOn = onNoteOn;
        this.onNoteOff = onNoteOff;
        this._held = new Map();    // source id → pad element
        this._midi = new Map();    // pad element → MIDI note
        this._keyRows = [];        // rows of pad elements from the bottom, for the computer keys
        this._wirePointer();
        this._wireKeys();
    }

    /**
     * Lays out scales, stacked in order, each `{ label, notes }`: the kind of scale
     * ("major pentatonic") and its note names with the root first (['C', 'D', …]).
     */
    setScales(scales) {
        this.releaseAll();
        this.el.replaceChildren();
        this._midi = new Map();
        const rows = [];   // from the top
        for (const { label, notes } of scales) {
            const name = document.createElement('div'), grid = document.createElement('div');
            name.className = 'dp-pads-name';
            name.textContent = `${notes[0]} ${label}`;
            grid.className = 'dp-pads-grid';
            grid.style.setProperty('--columns', notes.length);
            const rootPc = pcOf(notes[0]);
            const root = this.low + ((rootPc - this.low) % 12 + 12) % 12;
            for (let r = this.rows - 1; r >= 0; r--) {
                rows.push(notes.map(note => {
                    const pad = document.createElement('div');
                    pad.className = 'dp-pad';
                    pad.textContent = note;
                    this._midi.set(pad, root + 12 * r + (pcOf(note) - rootPc + 12) % 12);
                    pad.dataset.midi = this._midi.get(pad);
                    grid.append(pad);
                    return pad;
                }));
            }
            this.el.append(name, grid);
        }
        this._keyRows = rows.reverse();
    }

    /** Lights every pad with one of these MIDI notes' names, in any octave ([] for none). */
    setLit(notes) {
        const pcs = new Set(notes.map(midi => midi % 12));
        for (const [pad, midi] of this._midi) pad.classList.toggle('lit', pcs.has(midi % 12));
    }

    releaseAll() {
        for (const source of [...this._held.keys()]) this._release(source);
    }

    /** Whether any source holds a pad that matches. */
    _isHeld(match) { return [...this._held.values()].some(match); }

    _press(source, pad) {
        if (this._held.get(source) === pad) return;
        this._release(source);
        const midi = this._midi.get(pad);
        const sounding = this._isHeld(p => this._midi.get(p) === midi);
        this._held.set(source, pad);
        pad.classList.add('active');
        if (!sounding) this.onNoteOn(midi);
    }

    _release(source) {
        const pad = this._held.get(source);
        if (!pad) return;
        this._held.delete(source);
        const midi = this._midi.get(pad);
        if (!this._isHeld(p => p === pad)) pad.classList.remove('active');
        if (!this._isHeld(p => this._midi.get(p) === midi)) this.onNoteOff(midi);
    }

    _padAt(x, y) {
        const pad = document.elementFromPoint(x, y)?.closest('.dp-pad');
        return pad && this.el.contains(pad) ? pad : null;
    }

    _wirePointer() {
        // Pointers held down, so a drag keeps playing after crossing the gap between pads.
        const down = new Set();
        this.el.addEventListener('pointerdown', e => {
            const pad = this._padAt(e.clientX, e.clientY);
            e.preventDefault();
            this.el.setPointerCapture(e.pointerId);
            down.add(e.pointerId);
            if (pad) this._press(`pointer:${e.pointerId}`, pad);
        });
        this.el.addEventListener('pointermove', e => {
            if (!down.has(e.pointerId)) return;
            const source = `pointer:${e.pointerId}`;
            const pad = this._padAt(e.clientX, e.clientY);
            if (pad) this._press(source, pad);
            else this._release(source);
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
            this._press(`key:${k}`, pad);
        });
        window.addEventListener('keyup', e => this._release(`key:${e.key.toLowerCase()}`));
        window.addEventListener('blur', () => this.releaseAll());
    }
}
