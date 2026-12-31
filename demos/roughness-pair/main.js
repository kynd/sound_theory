import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { pairRoughness } from '../../lib/audio/roughness.js';
import { SineBank } from '../../lib/audio/player.js';
import { CurveView } from '../../lib/demo/RoughnessView.js';
import { addChoice, addRange, setRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Two sine waves, the lower fixed at A4, the upper from a unison to a fifth above it, over
// the curve of how rough they sound together. Under it, the piano's notes and, below them,
// the simple ratios.
const BASE = 440, MOST = 1.5, STEP = 0.001, POINTS = 500;
const NOTES = ['A', 'A♯', 'B', 'C', 'C♯', 'D', 'D♯', 'E'];   // a semitone apart
const RATIOS = [[1, 1], [6, 5], [5, 4], [4, 3], [3, 2]];
let ratio = 1.01, heard = 'both';

const atOf = r => (r - 1) / (MOST - 1);
const ratioAt = at => 1 + at * (MOST - 1);
const pair = () => [['lower', BASE], ['upper', BASE * ratio]].map(([note, frequency]) =>
    ({ frequency, amplitude: heard === 'both' || heard === note ? 0.5 : 0 }));
const master = new MasterBus();
const tones = new SineBank(pair()).connect(master.input);
const view = new CurveView(document.getElementById('canvas'), {
    at: atOf(ratio),
    marks: [
        ...NOTES.map((label, i) => ({ at: atOf(2 ** (i / 12)), label, row: 0 })),
        ...RATIOS.map(([p, q]) => ({ at: atOf(p / q), label: `${p}:${q}`, row: 1 })),
    ],
    onChange: at => { ratio = Math.round(ratioAt(at) / STEP) * STEP; setRange(slider, ratio); tones.set(pair()); },
});
view.setCurve(Array.from({ length: POINTS + 1 }, (_, i) => pairRoughness(BASE, 1, BASE * ratioAt(i / POINTS), 1)));

const controls = document.getElementById('controls'), play = document.getElementById('play');
// One note alone, or both.
addChoice(controls, {
    options: [{ value: 'lower', label: 'Lower' }, { value: 'both', label: 'Both' }, { value: 'upper', label: 'Upper' }],
    value: heard,
    onChange: v => { heard = v; tones.set(pair()); },
});
const slider = addRange(controls, {
    label: 'Ratio', min: 1, max: MOST, step: STEP, value: ratio,
    // Three decimals: near the unison, a thousandth is half a beat per second.
    format: v => `×${v.toFixed(3)}`,
    onChange: v => { ratio = v; view.setAt(atOf(ratio)); tones.set(pair()); },
});
unwrap(controls);

wirePlayButton(play, tones, startAudio);
