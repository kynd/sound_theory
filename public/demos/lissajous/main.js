import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { SIMPLE_RATIOS } from '../../lib/audio/tuning.js';
import { StereoPair } from '../../lib/audio/player.js';
import { LissajousView } from '../../lib/demo/LissajousView.js';
import { addRange, addSelect, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Two sine waves, one in each ear: the left moves the point across, the right up and down.
// The left stays at 220 Hz. Detune, in hertz, turns the figure as fast as it does in sound.
const LEFT = 220;
const key = ([p, q]) => `${p}:${q}`;
let ratio = [3, 2], detune = 0.1;

const right = () => [{ frequency: (LEFT * ratio[0]) / ratio[1] + detune, amplitude: 0.7 }];
const master = new MasterBus();
const tones = new StereoPair([{ frequency: LEFT, amplitude: 0.7 }], right()).connect(master.input);
const view = new LissajousView(document.getElementById('canvas'), { p: ratio[1], q: ratio[0], drift: detune });

const controls = document.getElementById('controls');
addSelect(controls, {
    label: 'Ratio', value: key(ratio), options: SIMPLE_RATIOS.map(r => ({ value: key(r), label: key(r) })),
    onChange: value => {
        ratio = value.split(':').map(Number);
        [view.q, view.p] = ratio;
        tones.right.set(right());
    },
});
addRange(controls, {
    label: 'Detune', min: -1, max: 1, step: 0.01, value: detune,
    onChange: v => { detune = v; view.drift = v; if (v === 0) view.reset(); tones.right.set(right()); },
});
addRange(controls, { label: 'Phase', min: 0, max: 1, step: 0.01, value: view.phase, onChange: v => { view.phase = v; view.reset(); } });
unwrap(controls);

wirePlayButton(document.getElementById('play'), tones, startAudio);
