import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { triadRoughness, tonePartials } from '../../lib/audio/roughness.js';
import { SineBank } from '../../lib/audio/player.js';
import { MapView } from '../../lib/demo/RoughnessView.js';
import { addRange, setRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Every three-note chord on C4: the lower interval across, the upper one up, 0 to 12
// semitones each, colored by roughness.
const BASE = 261.63, SPAN = 12, SIZE = 181;
const PLACES = [
    { x: 4, y: 3, label: 'C' }, { x: 3, y: 4, label: 'Cm' },
    { x: 3, y: 3, label: 'Cdim' }, { x: 4, y: 4, label: 'Caug' },
    { x: 2, y: 5, label: 'Csus2' }, { x: 5, y: 2, label: 'Csus4' },
    { x: 5, y: 4, label: 'F/C' }, { x: 5, y: 5, label: 'C–F–B♭' },
    { x: 7, y: 9, label: 'C–G–E' }, { x: 7, y: 7, label: 'C–G–D' },
];
let lower = 4, upper = 3;

const chord = () => [0, lower, lower + upper].flatMap(s =>
    tonePartials(BASE * 2 ** (s / 12)).map(p => ({ ...p, amplitude: 0.14 * p.amplitude })));

const master = new MasterBus();
const tones = new SineBank(chord()).connect(master.input);
const view = new MapView(document.getElementById('canvas'), {
    steps: SPAN,
    at: { x: lower / SPAN, y: upper / SPAN },
    places: PLACES.map(p => ({ ...p, x: p.x / SPAN, y: p.y / SPAN })),
    onChange: (x, y) => {
        lower = x * SPAN; upper = y * SPAN;
        setRange(sliders[0], lower); setRange(sliders[1], upper);
        tones.set(chord());
    },
});
view.setMap(triadRoughness(BASE, { size: SIZE, span: SPAN }), SIZE);

const controls = document.getElementById('controls');
const moved = () => { view.setAt(lower / SPAN, upper / SPAN); tones.set(chord()); };
const sliders = [
    addRange(controls, { label: 'Lower', min: 0, max: SPAN, step: 0.01, value: lower, onChange: v => { lower = v; moved(); } }),
    addRange(controls, { label: 'Upper', min: 0, max: SPAN, step: 0.01, value: upper, onChange: v => { upper = v; moved(); } }),
];
unwrap(controls);

wirePlayButton(document.getElementById('play'), tones, startAudio);
