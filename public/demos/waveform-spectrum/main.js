import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { INSTRUMENTS, MODELED_INSTRUMENTS, createInstrument } from '../../lib/audio/instruments.js';
import { Keyboard } from '../../lib/demo/Keyboard.js';
import { Scope } from '../../lib/demo/Scope.js';
import { addSelect, addRange, unwrap } from '../../lib/demo/controls.js';

const master = new MasterBus();
const bus = master.input;
new Scope(document.getElementById('canvas'), bus, { mode: 'both' });

// Empty unless something is loading or failed; the page text explains how to play.
const status = document.getElementById('status');
let instrument = null;

const keyboard = new Keyboard(document.getElementById('keyboard'), {
    low: 48, octaves: 2,
    // Not awaited: the note must be scheduled before its noteOff can arrive.
    onNoteOn: midi => { startAudio(); instrument.noteOn(midi); },
    onNoteOff: midi => instrument.noteOff(midi),
});

async function useInstrument(id) {
    keyboard.releaseAll();
    instrument?.dispose();
    const next = createInstrument(id).connect(bus);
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

// A few sounds whose spectra are worth comparing: recorded instruments, a voice and a
// bell from the sound models, drums, and noise. The plain waveforms have their own demos.
const IDS = ['piano', 'guitar', 'violin', 'trumpet', 'flute', 'clarinet', 'voice', 'bell', 'drums', 'white-noise', 'pink-noise'];
const PRESETS = IDS.map(id => [...INSTRUMENTS, ...MODELED_INSTRUMENTS].find(d => d.id === id));
const soundControls = document.getElementById('sound-controls');
addSelect(soundControls, {
    label: 'Preset',
    options: PRESETS.map(({ id, label }) => ({ value: id, label })),
    value: IDS[0],
    onChange: useInstrument,
});
addRange(soundControls, {
    label: 'Volume', min: -40, max: 0, step: 1, value: master.volume, unit: 'dB',
    onChange: v => { master.volume = v; },
});

unwrap(soundControls);

useInstrument(IDS[0]);
