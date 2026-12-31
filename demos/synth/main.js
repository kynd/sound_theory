import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { INSTRUMENTS, SYNTH_ENGINES, SynthEngine, createInstrument } from '../../lib/audio/instruments.js';
import { EffectChain } from '../../lib/audio/effects.js';
import { Keyboard } from '../../lib/demo/Keyboard.js';
import { Scope } from '../../lib/demo/Scope.js';
import { FilterView, NoteEnvelopeView } from '../../lib/demo/SynthViews.js';
import { addChoice, addSelect, addEngineControls, addEffectControls, unwrap } from '../../lib/demo/controls.js';

// What to offer: ?engine= names one synth engine or several (comma-separated, offered
// in a select) with sliders for their parameters; ?presets offers the instrument
// presets instead; ?effects= names the effects in the chain, in signal order. ?pictures adds
// the subtractive engine's filter and envelope, moving with the notes.
const params = new URLSearchParams(location.search);
const engineIds = params.get('engine')?.split(',') ?? [];
const effectIds = params.get('effects')?.split(',') ?? [];

const master = new MasterBus();
const effects = new EffectChain(effectIds).connect(master.input);
const scope = new Scope(document.getElementById('canvas'), effects.output);

const minis = document.getElementById('minis'), pictures = [];
if (params.has('pictures')) {
    for (const View of [FilterView, NoteEnvelopeView]) {
        const wrap = document.createElement('div'), canvas = document.createElement('canvas');
        wrap.className = 'canvas-wrap';
        wrap.append(canvas);
        minis.append(wrap);
        pictures.push(new View(canvas));
    }
} else minis.remove();

// Empty unless something is loading or failed.
const status = document.getElementById('status');
let instrument = null;

const keyboard = new Keyboard(document.getElementById('keyboard'), {
    low: 48, octaves: 2,
    // Not awaited: the note must be scheduled before its noteOff can arrive.
    onNoteOn: midi => { startAudio(); instrument.noteOn(midi); },
    onNoteOff: midi => instrument.noteOff(midi),
});

async function use(next) {
    keyboard.releaseAll();
    instrument?.dispose();
    instrument = next.connect(effects.input);
    keyboard.setPads(next.pads);
    status.textContent = 'Loading samples…';
    try {
        await next.ready;
        if (instrument === next) status.textContent = '';
    } catch {
        if (instrument === next) status.textContent = 'The samples could not be loaded.';
    }
}

// The engine's parameters, rebuilt whenever the engine changes.
const engineControls = document.getElementById('engine-controls');
function useEngine(id) {
    const engine = new SynthEngine(id);
    use(engine);
    engineControls.replaceChildren();
    addEngineControls(engineControls, engine);
    pictures.forEach(view => view.follow(engine));
}

const soundControls = document.getElementById('sound-controls');
if (engineIds.length > 1) {
    addSelect(soundControls, {
        label: 'Engine',
        options: engineIds.map(id => ({ value: id, label: SYNTH_ENGINES.find(d => d.id === id).label })),
        value: engineIds[0],
        onChange: useEngine,
    });
}
if (params.has('presets')) {
    addSelect(soundControls, {
        label: 'Preset',
        options: INSTRUMENTS.filter(d => d.group !== 'Drums' && d.group !== 'Noise')
            .map(({ id, label, group }) => ({ value: id, label, group })),
        value: 'guitar',
        onChange: id => use(createInstrument(id)),
    });
}
unwrap(soundControls);
const effectControls = document.getElementById('effect-controls');
addEffectControls(effectControls, effects, { collapsed: effectIds.length > 2 });
unwrap(effectControls);

const modeControls = document.getElementById('mode-controls');
addChoice(modeControls, {
    options: [{ value: 'wave', label: 'Wave' }, { value: 'spectrum', label: 'Spectrum' }], value: scope.mode,
    onChange: mode => { scope.mode = mode; },
});
unwrap(modeControls);

if (engineIds.length) useEngine(engineIds[0]);
else use(createInstrument('guitar'));
