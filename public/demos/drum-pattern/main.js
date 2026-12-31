import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { createInstrument } from '../../lib/audio/instruments.js';
import { StepSequencer, PATTERN_SETS, clonePattern } from '../../lib/audio/rhythm.js';
import { StepGrid } from '../../lib/demo/StepGrid.js';
import { addRange, addSelect, setRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Which patterns to offer: ?set=meters (default) or feels. ?kit= plays them on another kit
// (an id from MODELED_INSTRUMENTS).
const params = new URLSearchParams(location.search);
const PATTERNS = PATTERN_SETS[params.get('set')] ?? PATTERN_SETS.meters;

const master = new MasterBus();
const drums = createInstrument(params.get('kit') ?? 'drums').connect(master.input);
// The grid, with the beats counted above it.
const grid = new StepGrid(document.getElementById('grid'), { count: true });
const sequencer = new StepSequencer(drums, { onStep: i => grid.setStep(i) });

const controls = document.getElementById('controls');
addSelect(controls, {
    label: 'Pattern',
    options: PATTERNS.map(({ id, label }) => ({ value: id, label })),
    value: PATTERNS[0].id,
    onChange: usePattern,
});
const tempo = addRange(controls, {
    label: 'Tempo', min: 40, max: 240, step: 1, value: PATTERNS[0].tempo,
    onChange: v => { sequencer.tempo = v; },
});
unwrap(controls);

// Each choice starts from a fresh copy, so edits are kept only until the next choice.
function usePattern(id) {
    const pattern = clonePattern(PATTERNS.find(p => p.id === id));
    sequencer.pattern = pattern;
    sequencer.tempo = pattern.tempo;
    setRange(tempo, pattern.tempo);
    grid.update(pattern);
    if (sequencer.playing) sequencer.start();
}

usePattern(PATTERNS[0].id);
wirePlayButton(document.getElementById('play'), sequencer, startAudio);
