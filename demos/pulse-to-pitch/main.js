import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { PulsePair } from '../../lib/audio/pulses.js';
import { PulseTrainView } from '../../lib/demo/PulseTrainView.js';
import { addRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// The polyrhythm of the circle demos, High and Low clicks to a cycle, with a Speed (cycles a
// second) that goes on past the point where clicks turn into tones. ?high=3&low=2 sets where the
// sliders start.
const params = new URLSearchParams(location.search);
const counts = [Number(params.get('high') ?? 3), Number(params.get('low') ?? 2)];

const master = new MasterBus();
const pulses = new PulsePair({ rate: 0.5, high: counts[0], low: counts[1] }).connect(master.input);
const view = new PulseTrainView(document.getElementById('canvas'), pulses);
const change = to => { pulses.set(to); view.invalidate(); };

const controls = document.getElementById('controls'), play = document.getElementById('play');
addRange(controls, { label: 'Speed', min: 0.5, max: 150, step: 0.1, value: 0.5, scale: 'log', onChange: v => change({ rate: v }) });
['High', 'Low'].forEach((label, k) => addRange(controls, {
    label, min: 1, max: 9, step: 1, value: counts[k], voice: k ? 'secondary' : null,
    onChange: v => { counts[k] = v; change({ counts: [...counts] }); },
}));
unwrap(controls);
wirePlayButton(play, pulses, startAudio);
play.addEventListener('click', () => view.invalidate());
