import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { createInstrument } from '../../lib/audio/instruments.js';
import { EffectChain } from '../../lib/audio/effects.js';
import { WindStrikes } from '../../lib/audio/sequence.js';
import { findScale, scaleLadder } from '../../lib/audio/scales.js';
import { ChimesView } from '../../lib/demo/ChimesView.js';
import { addRange, addSelect, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Twelve tubes tuned to a scale going up from C5, struck at random and left to ring together.
const TUBES = 12;
const SCALES = ['major-pentatonic', 'minor-pentatonic', 'major', 'natural-minor'].map(findScale);
const notesOf = scale => scaleLadder(scale, TUBES, 5).map(n => n.midi);

const master = new MasterBus();
const effects = new EffectChain(['reverb']).connect(master.input);
effects.set('reverb', 'mix', 0.25);
const chimes = createInstrument('chimes').connect(effects.input);
const status = document.getElementById('status');
status.textContent = 'Working out the tubes…';
chimes.ready.then(() => { status.textContent = ''; });

const wind = new WindStrikes(chimes, { notes: notesOf(SCALES[0]), onStrike: (i, velocity) => view.strike(i, velocity) });
const view = new ChimesView(document.getElementById('canvas'), { onStrike: i => { startAudio(); wind.strike(i); } });
view.setNotes(wind.notes);

const controls = document.getElementById('controls');
addSelect(controls, {
    label: 'Scale', value: SCALES[0].id,
    options: SCALES.map(({ id, label }) => ({ value: id, label })),
    onChange: id => { wind.notes = notesOf(findScale(id)); view.setNotes(wind.notes); },
});
addRange(controls, { label: 'Wind', min: 0, max: 1, step: 0.01, value: wind.wind, onChange: v => { wind.wind = v; } });
unwrap(controls);
wirePlayButton(document.getElementById('play'), wind, startAudio);
