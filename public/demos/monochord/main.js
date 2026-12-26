import { startAudio, frequencyToMidi, MasterBus } from '../../lib/audio/AudioEngine.js';
import { createInstrument } from '../../lib/audio/instruments.js';
import { Sequence } from '../../lib/audio/sequence.js';
import { SIMPLE_RATIOS } from '../../lib/audio/tuning.js';
import { MonochordView } from '../../lib/demo/MonochordView.js';
import { addSelect, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// A whole string (A3, 220 Hz) and one like it cut short by a bridge, which raises its frequency
// by the inverse of its length: two thirds sounds 3:2. Play plucks the lower, the upper, and both.
const BASE = 220, OTHER = 'other';
const key = ([p, q]) => `${p}:${q}`;
let length = 2 / 3;

const master = new MasterBus();
const string = createInstrument('string').connect(master.input);
const status = document.getElementById('status');
status.textContent = 'Working out the strings…';
string.ready.then(() => { status.textContent = ''; });

const midiOf = i => frequencyToMidi(BASE / (i ? length : 1));
const view = new MonochordView(document.getElementById('canvas'), {
    length, stops: SIMPLE_RATIOS.map(([p, q]) => q / p).filter(l => l < 1),
    onMove: l => { length = l; apply(); },
    onPluck: i => { startAudio(); string.noteOn(midiOf(i), 0.8); view.pluck(i); },
});

const ORDER = [[0], [1], [0, 1], []];
const sequence = new Sequence(string, {
    step: 0.8, gate: 0.98, loop: true,
    onStep: i => { if (i >= 0) ORDER[i].forEach(k => view.pluck(k)); },
});

const controls = document.getElementById('controls');
const select = addSelect(controls, {
    label: 'Ratio',
    options: [...SIMPLE_RATIOS.map(r => ({ value: key(r), label: key(r) })), { value: OTHER, label: 'Other' }],
    value: '3:2',
    onChange: value => {
        if (value === OTHER) return;
        const [p, q] = value.split(':').map(Number);
        length = q / p;
        view.setLength(length);
        apply();
    },
});
unwrap(controls);

function apply() {
    sequence.notes = ORDER.map(strings => strings.map(midiOf));
    const exact = SIMPLE_RATIOS.find(([p, q]) => Math.abs(q / p - length) < 1e-6);
    select.value = exact ? key(exact) : OTHER;
}

apply();
wirePlayButton(document.getElementById('play'), sequence, startAudio);
