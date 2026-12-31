import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { createInstrument } from '../../lib/audio/instruments.js';
import { PERCUSSION, findPercussion } from '../../lib/audio/percussion.js';
import { GROOVES, cloneGroove, earliest, grooveNotes, nearestLine } from '../../lib/audio/grooves.js';
import { NoteLoop } from '../../lib/audio/sequence.js';
import { HitRoll } from '../../lib/demo/HitRoll.js';
import { addButtons, addCheckbox, addRange, addSelect, setRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Rhythm patterns whose hits can be moved anywhere. ?pattern= opens another one first.
const FIRST = new URLSearchParams(location.search).get('pattern') ?? 'funk';
const TIMING = 125;         // the most a hit or a row is moved by its slider, in ms either way
const LOUDEST = 1.5;

const master = new MasterBus();
const drums = createInstrument('percussion').connect(master.input);
const loop = new NoteLoop(drums);
let groove = null;

const roll = new HitRoll(document.getElementById('roll'), {
    position: () => loop.position(),
    onChange: refresh,
    onSelect: showSelection,
    // A hit is heard as it is placed, unless the pattern is playing.
    onStrike: (row, velocity) => {
        if (loop.playing) return;
        startAudio();
        drums.noteOn(findPercussion(row.sound).midi, velocity * row.gain);
    },
    onKey: (key, big) => {
        if (key === 'remove') remove();
        else if (key === 'left' || key === 'right') setTiming(timing() + (key === 'left' ? -1 : 1) * (big ? 10 : 1));
        else setVolume(volume() + (key === 'down' ? -0.05 : 0.05));
        showSelection();
    },
});

function refresh() {
    loop.notes = grooveNotes(groove, loop.tempo);
    roll.invalidate();
}

const milliseconds = beats => beats * 60000 / loop.tempo;

/** The line a hit is measured from: the nearest one on the grid, or on a finer one where its steps are long. */
function lineOf(hit) {
    let { grid } = roll;
    while (milliseconds(1 / grid) > 2 * TIMING) grid *= 2;
    return nearestLine(hit.at, grid, groove.beats);
}
// Kept while its slider moves, so that the hit does not pass to the next line.
let line = 0;

/** How far the selected hit is from its line, or the selected row from its place, in ms. */
function timing() {
    const { row, hit } = roll.selection;
    return Math.round(hit ? milliseconds(hit.at - line) : 1000 * row.offset);
}
function setTiming(ms) {
    const { row, hit } = roll.selection, moved = Math.max(-TIMING, Math.min(TIMING, ms));
    if (hit) hit.at = Math.max(earliest(groove), Math.min(groove.beats - 0.01, line + moved * loop.tempo / 60000));
    else row.offset = moved / 1000;
    refresh();
}
const volume = () => (roll.selection.hit ? roll.selection.hit.v : roll.selection.row.gain);
function setVolume(v) {
    const { row, hit } = roll.selection, loud = Math.max(0, Math.min(LOUDEST, Math.round(v * 100) / 100));
    if (hit) hit.v = Math.max(0.05, loud);
    else row.gain = loud;
    refresh();
}

/** Removes the selected hit, or the selected row unless it is the last. */
function remove() {
    const { row, hit } = roll.selection;
    if (hit) {
        row.hits.splice(row.hits.indexOf(hit), 1);
        roll.select(row, null);
    } else if (groove.rows.length > 1) {
        const i = groove.rows.indexOf(row);
        groove.rows.splice(i, 1);
        roll.select(groove.rows[Math.min(i, groove.rows.length - 1)], null);
        roll.fit();
    }
    refresh();
}

const controls = document.getElementById('controls');
const menuOf = list => list.map(({ id, label, group }) => ({ value: id, label, group }));
addSelect(controls, { label: 'Pattern', options: menuOf(GROOVES), value: FIRST, onChange: load });
const sound = addSelect(controls, {
    label: 'Sound', options: menuOf(PERCUSSION), value: PERCUSSION[0].id,
    onChange: id => {
        drums.prepare([id]);
        roll.selection.row.sound = id;
        refresh();
    },
});
const grid = addSelect(controls, {
    label: 'Grid', options: [1, 2, 3, 4, 5, 6, 8].map(n => ({ value: n, label: `${n} per beat` })), value: 4,
    onChange: n => { roll.grid = Number(n); showSelection(); roll.invalidate(); },
});
const tempo = addRange(controls, {
    label: 'Tempo', min: 40, max: 260, step: 1, value: 100,
    onChange: v => { loop.tempo = roll.tempo = v; refresh(); showSelection(); },
});
const time = addRange(controls, {
    label: 'Timing', min: -TIMING, max: TIMING, step: 1, value: 0, format: v => `${v > 0 ? '+' : ''}${Math.round(v)}ms`,
    onChange: setTiming,
});
const zoom = addRange(controls, { label: 'Zoom', min: 1, max: 8, step: 0.1, value: 1, scale: 'log', format: v => `${v.toFixed(1)}×`, onChange: v => { roll.zoom = v; } });
const [, removeButton] = addButtons(controls,
    { label: 'Add row', onClick: () => {
        // The next sound that has no row yet, after the selected one.
        const used = groove.rows.map(r => r.sound), from = PERCUSSION.findIndex(({ id }) => id === roll.selection.row.sound);
        const next = PERCUSSION.map((_, i) => PERCUSSION[(from + 1 + i) % PERCUSSION.length]).find(({ id }) => !used.includes(id));
        const row = { sound: next.id, gain: 1, offset: 0, hits: [] };
        groove.rows.splice(groove.rows.indexOf(roll.selection.row) + 1, 0, row);
        roll.fit();
        roll.select(row, null);
    } },
    { label: 'Remove', onClick: remove });
const loudness = addRange(controls, { label: 'Volume', min: 0, max: LOUDEST, value: 1, format: v => `${Math.round(100 * v)}%`, onChange: setVolume });
addCheckbox(controls, { label: 'Snap', onChange: on => { roll.snap = on; } });
unwrap(controls);

/** Shows what is selected in the panel. */
function showSelection() {
    const { row, hit } = roll.selection;
    if (hit) line = lineOf(hit);
    sound.value = row.sound;
    setRange(time, Math.max(-TIMING, Math.min(TIMING, timing())));
    setRange(loudness, volume());
    removeButton.disabled = !hit && groove.rows.length < 2;
}

function load(id) {
    groove = cloneGroove(GROOVES.find(g => g.id === id));
    drums.prepare(groove.rows.map(r => r.sound));
    loop.beats = groove.beats;
    loop.tempo = roll.tempo = groove.tempo;
    roll.grid = groove.grid;
    grid.value = String(groove.grid);
    setRange(tempo, groove.tempo);
    roll.setGroove(groove);
    refresh();
    if (loop.playing) loop.start();
}

load(FIRST);
const button = document.getElementById('play');
wirePlayButton(button, loop, startAudio);
button.addEventListener('click', () => roll.invalidate());
