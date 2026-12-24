import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { roughnessCurve, tonePartials } from '../../lib/audio/roughness.js';
import { SineBank } from '../../lib/audio/player.js';
import { CurveView } from '../../lib/demo/RoughnessView.js';
import { addRange, setRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Two tones with several partials each, the lower fixed at C4, the upper 0 to 13 semitones
// above, over the curve of their roughness.
const BASE = 261.63, SPAN = 13, POINTS = 520, MOST = 8;
const RATIOS = [[1, 1], [6, 5], [5, 4], [4, 3], [3, 2], [5, 3], [2, 1]];
const timbre = { count: 6, octave: 2 };
let interval = 7;

const ratioOf = semitones => 2 ** (semitones / 12);
/** Both tones as one list of MOST partials each, the unused ones silent. */
const partials = () => [BASE, BASE * ratioOf(interval)].flatMap(f =>
    tonePartials(f, { ...timbre, count: MOST }).map((p, i) => ({ ...p, amplitude: i < timbre.count ? 0.2 * p.amplitude : 0 })));

const master = new MasterBus();
const tones = new SineBank(partials()).connect(master.input);
const view = new CurveView(document.getElementById('canvas'), {
    at: interval / SPAN,
    marks: RATIOS.map(([p, q]) => ({ at: (12 * Math.log2(p / q)) / SPAN, label: `${p}:${q}` })),
    onChange: at => {
        interval = at * SPAN;
        // Near a whole-number ratio, exactly on it.
        const near = RATIOS.map(([p, q]) => 12 * Math.log2(p / q)).find(s => Math.abs(s - interval) < 0.12);
        if (near !== undefined) { interval = near; view.setAt(near / SPAN); }
        setRange(slider, interval);
        tones.set(partials());
    },
});

const drawCurve = () => view.setCurve(roughnessCurve(BASE,
    Array.from({ length: POINTS + 1 }, (_, i) => ratioOf((i / POINTS) * SPAN)), timbre));

const controls = document.getElementById('controls');
const slider = addRange(controls, {
    label: 'Interval', min: 0, max: SPAN, step: 0.01, value: interval,
    onChange: v => { interval = v; view.setAt(v / SPAN); tones.set(partials()); },
});
addRange(controls, {
    label: 'Partials', min: 1, max: MOST, step: 1, value: timbre.count,
    onChange: v => { timbre.count = v; drawCurve(); tones.set(partials()); },
});
addRange(controls, {
    label: 'Stretch', min: 2, max: 2.1, step: 0.005, value: timbre.octave,
    onChange: v => { timbre.octave = v; drawCurve(); tones.set(partials()); },
});
unwrap(controls);

drawCurve();
wirePlayButton(document.getElementById('play'), tones, startAudio);
