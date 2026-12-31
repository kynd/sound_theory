import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { createInstrument } from '../../lib/audio/instruments.js';
import { PhasePlayer, PHASE_LOOP } from '../../lib/audio/rhythm.js';
import { CycleView } from '../../lib/demo/CycleView.js';
import { addRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// ?sound=syllables plays a spoken phrase instead, eight syllables on two tapes, as in the
// first phase pieces.
const spoken = new URLSearchParams(location.search).get('sound') === 'syllables';
const NOTES = spoken ? [60, 61, 62, 63, 64, 65, 66, 67] : PHASE_LOOP;

const master = new MasterBus();
// One piano (or tape) per voice, one on each side.
const pianos = [0, 1].map(() => createInstrument(spoken ? 'syllables' : 'piano'));

// Empty unless something is loading or failed.
const status = document.getElementById('status');
status.textContent = 'Loading samples…';
Promise.all(pianos.map(p => p.ready)).then(
    () => { status.textContent = ''; },
    () => { status.textContent = 'The samples could not be loaded.'; });

// Both voices as rings of the same loop: the first outside, the second inside.
const steps = [-1, -1];
const view = new CycleView(document.getElementById('canvas'));
view.update({ tracks: [0, 1].map(() => ({ steps: NOTES.map(() => 1) })) });

const player = new PhasePlayer(pianos, {
    notes: NOTES, step: spoken ? 0.24 : 0.15, drift: 1,
    onStep: (voice, i) => {
        if (voice < 0) steps.fill(-1); else steps[voice] = i;
        view.setStep([...steps]);
    },
});
player.output.connect(master.input);

const controls = document.getElementById('controls');
addRange(controls, {
    label: 'Drift', min: 0, max: 3, step: 0.1, value: player.drift,
    onChange: v => { player.drift = v; },
});
unwrap(controls);

wirePlayButton(document.getElementById('play'), player, startAudio);
