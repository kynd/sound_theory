import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { createInstrument } from '../../lib/audio/instruments.js';
import { ROOTS, transposeNote } from '../../lib/audio/scales.js';
import { parseChord } from '../../lib/audio/chords.js';
import { ChordCircle } from '../../lib/demo/ChordCircle.js';
import { Keyboard } from '../../lib/demo/Keyboard.js';
import { addButtons, addDivider, addSelect, unwrap } from '../../lib/demo/controls.js';
import { stopOtherDemos } from '../../lib/demo/panel.js';

// A button for each type of chord plays it on the chosen root for as long as it is held, like a
// key, and its notes stay lit on the circle and the keyboard until the next one. The notes are spelled on C; other roots follow.
const TYPES = [
    { label: 'Major', suffix: '', notes: ['C', 'E', 'G'] }, { label: 'Minor', suffix: 'm', notes: ['C', 'E♭', 'G'] },
    { label: 'Diminished', suffix: 'dim', notes: ['C', 'E♭', 'G♭'] }, { label: 'Augmented', suffix: 'aug', notes: ['C', 'E', 'G♯'] },
    { label: 'Sus2', suffix: 'sus2', notes: ['C', 'D', 'G'] }, { label: 'Sus4', suffix: 'sus4', notes: ['C', 'F', 'G'] },
    { label: 'Sixth', suffix: '6', notes: ['C', 'E', 'G', 'A'] }, { label: 'Power', suffix: '5', notes: ['C', 'G'], intervals: [0, 7] },
];
const LOW = 60;                   // the lowest root
const CHORDS = 1;                 // the voice of chords, secondary

const master = new MasterBus();
const piano = createInstrument('piano').connect(master.input);
const status = document.getElementById('status');
status.textContent = 'Loading samples…';
piano.ready.then(() => { status.textContent = ''; }, () => { status.textContent = 'The samples could not be loaded.'; });

const circle = new ChordCircle(document.getElementById('canvas'), { discs: true });
const keyboard = new Keyboard(document.getElementById('keyboard'), {
    low: LOW, octaves: 2,
    onNoteOn: midi => { startAudio(); piano.noteOn(midi); },
    onNoteOff: midi => piano.noteOff(midi),
});

let root = 'C', held = [];

function letGo() {
    held.forEach(midi => piano.noteOff(midi));
    held = [];
}

function play(type) {
    stopOtherDemos();
    startAudio();
    letGo();
    const intervals = type.intervals ?? parseChord(`C${type.suffix}`).intervals;
    const notes = intervals.map(i => LOW + ROOTS.indexOf(root) + i);
    // A note that would need a double flat or sharp keeps its plain name.
    const names = type.notes.map(name => transposeNote(name, 'C', root)).map(name => (/𝄪|𝄫/.test(name) ? undefined : name));
    circle.update({ notes, names, quality: CHORDS, symbol: root + type.suffix });
    keyboard.setLit(notes);
    notes.forEach(midi => piano.noteOn(midi, 0.7));
    held = notes;
}

const controls = document.getElementById('controls');
addSelect(controls, {
    label: 'Root', options: ROOTS.map(name => ({ value: name, label: name })), value: root,
    onChange: name => { root = name; },
});
addDivider(controls);
for (let i = 0; i < TYPES.length; i += 2) {
    addButtons(controls, ...TYPES.slice(i, i + 2).map(type => ({ label: type.label, onPress: () => play(type), onRelease: letGo })));
}
unwrap(controls);
