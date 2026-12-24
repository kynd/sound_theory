import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { pairRoughness } from '../../lib/audio/roughness.js';
import { SineBank } from '../../lib/audio/player.js';
import { CurveView } from '../../lib/demo/RoughnessView.js';
import { addRange, setRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Two sine waves, the upper one 0 to 300 Hz above the lower, over the curve of how rough
// they sound together.
const SPAN = 300, POINTS = 300;
let low = 440, gap = 15;

const pair = () => [{ frequency: low, amplitude: 0.5 }, { frequency: low + gap, amplitude: 0.5 }];
const master = new MasterBus();
const tones = new SineBank(pair()).connect(master.input);
const view = new CurveView(document.getElementById('canvas'), {
    at: gap / SPAN,
    marks: [0, 50, 100, 150, 200, 250].map(hz => ({ at: hz / SPAN, label: `${hz}` })).concat({ at: 1, label: 'Hz' }),
    onChange: at => { gap = Math.round(at * SPAN); setRange(slider, gap); tones.set(pair()); },
});

const drawCurve = () => view.setCurve(Array.from({ length: POINTS + 1 }, (_, i) => pairRoughness(low, 1, low + (i / POINTS) * SPAN, 1)));

const controls = document.getElementById('controls');
const slider = addRange(controls, {
    label: 'Gap', min: 0, max: SPAN, step: 1, value: gap, unit: 'Hz',
    onChange: v => { gap = v; view.setAt(gap / SPAN); tones.set(pair()); },
});
addRange(controls, {
    label: 'Lower', min: 110, max: 1760, step: 1, value: low, unit: 'Hz', scale: 'log',
    onChange: v => { low = v; drawCurve(); tones.set(pair()); },
});
unwrap(controls);

drawCurve();
wirePlayButton(document.getElementById('play'), tones, startAudio);
