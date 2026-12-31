import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { createInstrument } from '../../lib/audio/instruments.js';
import { NoteLoop } from '../../lib/audio/sequence.js';
import { findScale } from '../../lib/audio/scales.js';
import { CANONS, PHRASE, PHRASE_STEPS, PHRASE_ROWS, MAX_SHIFT, makeCopy, phraseParts, scaleStepMidi } from '../../lib/audio/counterpoint.js';
import { CounterpointView } from '../../lib/demo/CounterpointView.js';
import { PhraseEditor } from '../../lib/demo/PhraseEditor.js';
import { addSelect, addButtons, addToggles, addChoice, addRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// The phrase is written on the grid on top; its copies lie in a loop of four bars below.
const BEATS = 16, STEPS = 2 * BEATS, MOST = 8;
const SCALES = ['major', 'natural-minor', 'major-pentatonic', 'minor-pentatonic'].map(findScale);
const PRESETS = [{ id: 'one', label: 'One phrase', copies: [makeCopy()] }, ...CANONS];

let phrase = PHRASE, scale = SCALES[0];
let copies = [], selected = 0;

const master = new MasterBus();
const piano = createInstrument('piano').connect(master.input);
const status = document.getElementById('status');
status.textContent = 'Loading samples…';
piano.ready.then(() => { status.textContent = ''; }, () => { status.textContent = 'The samples could not be loaded.'; });
const loop = new NoteLoop(piano, { beats: BEATS, tempo: 100 });

// A note is heard as it is written, unless the loop is playing.
let heard = null;
const editor = new PhraseEditor(document.getElementById('phrase'), {
    steps: PHRASE_STEPS, rows: PHRASE_ROWS,
    onChange: notes => { phrase = notes; refresh(); },
    onNote: step => {
        if (loop.playing) return;
        startAudio();
        const midi = scaleStepMidi(scale, step);
        clearTimeout(heard?.timer);
        if (heard) piano.noteOff(heard.midi);
        piano.noteOn(midi, 0.7);
        heard = { midi, timer: setTimeout(() => { piano.noteOff(midi); heard = null; }, 300) };
    },
});

let origin = null;      // where the dragged copy was
const view = new CounterpointView(document.getElementById('loop'), {
    top: 0, position: () => loop.position(), firstPass: () => loop.firstPass,
    onSelect: select,
    onMove: (i, beats, rows, first) => {
        if (first) origin = copies[i];
        const start = (((origin.start + Math.round(2 * beats)) % STEPS) + STEPS) % STEPS;
        const shift = Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, origin.shift + Math.round(rows)));
        if (start !== copies[i].start || shift !== copies[i].shift) change({ start, shift });
    },
});

function refresh() {
    const parts = phraseParts(phrase, copies, BEATS, scale);
    loop.notes = parts.flatMap(p => p.notes);
    view.update(parts, { beats: BEATS, bar: 4, rows: [-MAX_SHIFT, PHRASE_ROWS - 1 + MAX_SHIFT] });
}

/** Puts other copies in the loop, no longer those of the example. */
function setCopies(list) {
    copies = list;
    example.value = 'custom';
    refresh();
}

/** Changes the selected copy. */
function change(fields) {
    setCopies(copies.map((copy, i) => (i === selected ? { ...copy, ...fields } : copy)));
}

/** Selects a copy, and shows its settings in the panel. */
function select(i) {
    selected = i;
    view.select(i);
    const { invert, reverse, stretch } = copies[i];
    flips.set({ invert, reverse });
    length.set(stretch);
    copyButton.disabled = copies.length >= MOST;
    removeButton.disabled = copies.length < 2;
}

const controls = document.getElementById('controls');
const example = addSelect(controls, {
    label: 'Example', value: 'canon', // Custom once a copy has been changed.
    options: [...PRESETS.map(({ id, label }) => ({ value: id, label })), { value: 'custom', label: 'Custom' }],
    onChange: load,
});
const [copyButton, removeButton] = addButtons(controls,
    { label: 'Copy', onClick: () => {
        // The same again, right after the selected one, in the first color no other copy has.
        const from = copies[selected], used = copies.map(c => c.color);
        const color = [...copies.keys(), copies.length].find(c => !used.includes(c));
        setCopies([...copies, { ...from, color, start: (from.start + PHRASE_STEPS * from.stretch) % STEPS }]);
        select(copies.length - 1);
    } },
    { label: 'Remove', onClick: () => {
        setCopies(copies.filter((_, i) => i !== selected));
        select(Math.max(0, selected - 1));
    } });
const flips = addToggles(controls, {
    options: [{ value: 'invert', label: 'Invert' }, { value: 'reverse', label: 'Reverse' }],
    onChange: (key, on) => change({ [key]: on }),
});
const length = addChoice(controls, {
    options: [{ value: 0.5, label: '½×' }, { value: 1, label: '1×' }, { value: 2, label: '2×' }], value: 1,
    onChange: stretch => change({ stretch }),
});
addSelect(controls, {
    label: 'Scale', value: scale.id, options: SCALES.map(({ id, label }) => ({ value: id, label })),
    onChange: id => { scale = findScale(id); refresh(); },
});
addRange(controls, { label: 'Tempo', min: 50, max: 160, step: 1, value: 100, onChange: v => { loop.tempo = v; } });
unwrap(controls);

/** Lays out an example's copies, of the phrase as it is; an empty grid gets the first phrase back. */
function load(id) {
    if (id === 'custom') return;
    copies = PRESETS.find(p => p.id === id).copies;
    if (!phrase.length) { phrase = PHRASE; editor.setNotes(phrase); }
    refresh();
    select(0);
    if (loop.playing) loop.start();
}

const button = document.getElementById('play');
wirePlayButton(button, loop, startAudio);
button.addEventListener('click', () => view.invalidate());
document.getElementById('clear').addEventListener('click', () => { phrase = []; editor.setNotes(phrase); refresh(); });
editor.setNotes(phrase);
load(example.value);
