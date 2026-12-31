import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { INSTRUMENTS, MODELED_INSTRUMENTS, createInstrument } from '../../lib/audio/instruments.js';
import { EFFECTS, EffectChain } from '../../lib/audio/effects.js';
import { Keyboard } from '../../lib/demo/Keyboard.js';
import { Scope } from '../../lib/demo/Scope.js';
import { addChoice, addSelect, addRange, addEffectControls, unwrap } from '../../lib/demo/controls.js';

const master = new MasterBus();
// Every effect of the site, in the order of their list, each off until it is turned up.
const effects = new EffectChain(EFFECTS.map(({ id }) => id)).connect(master.input);
const scope = new Scope(document.getElementById('canvas'), effects.output);

// Empty unless something is loading or failed; the page text explains how to play.
const status = document.getElementById('status');
let instrument = null;

const keyboard = new Keyboard(document.getElementById('keyboard'), {
    low: 60, octaves: 2,
    // Not awaited: the note must be scheduled before its noteOff can arrive.
    onNoteOn: midi => { startAudio(); instrument.noteOn(midi); },
    onNoteOff: midi => instrument.noteOff(midi),
});

async function useInstrument(id) {
    keyboard.releaseAll();
    instrument?.dispose();
    const next = createInstrument(id).connect(effects.input);
    instrument = next;
    keyboard.setPads(next.pads);
    status.textContent = 'Loading samples…';
    try {
        await next.ready;
        if (instrument === next) status.textContent = '';
    } catch {
        if (instrument === next) status.textContent = 'The samples could not be loaded.';
    }
}

// Every instrument of the site by group. The kits that stand in for the drum kit in a pattern are
// left out, as their sounds are in the percussion groups.
const PRESETS = [...INSTRUMENTS, ...MODELED_INSTRUMENTS].filter(({ group }) => !['Kits', 'Racks'].includes(group));
const GROUPS = ['Waveforms', 'Synths', 'Abstract', 'Sampled', 'Drones', 'Modeled', 'Drums', 'Percussion', 'Recordings', 'Noise'];

const soundControls = document.getElementById('sound-controls');
addSelect(soundControls, {
    label: 'Preset',
    options: GROUPS.flatMap(name => PRESETS.filter(({ group }) => group === name)).map(({ id, label, group }) => ({ value: id, label, group })),
    value: 'sine',
    onChange: useInstrument,
});
addRange(soundControls, {
    label: 'Volume', min: -40, max: 0, step: 1, value: master.volume, unit: 'dB',
    onChange: v => { master.volume = v; },
});
const effectControls = document.getElementById('effect-controls');
addEffectControls(effectControls, effects, { collapsed: true });
unwrap(soundControls);
unwrap(effectControls);

const modeControls = document.getElementById('mode-controls');
addChoice(modeControls, {
    options: [{ value: 'wave', label: 'Wave' }, { value: 'spectrum', label: 'Spectrum' }], value: scope.mode,
    onChange: mode => { scope.mode = mode; },
});
unwrap(modeControls);

useInstrument('sine');
