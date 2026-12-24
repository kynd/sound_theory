import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { FMTone } from '../../lib/audio/player.js';
import { PhasorView } from '../../lib/demo/PhasorView.js';
import { addCheckbox, addRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// A sine wave at 220 Hz bent by another, as spinning arrows turning about once in seven
// seconds. ?trail leaves out most of the sidebands and keeps the path the arrows draw.
const CARRIER = 220;
const trail = new URLSearchParams(location.search).has('trail');
let ratio = trail ? 5 : 2, index = trail ? 2.4 : 1.5;

const master = new MasterBus();
const tone = new FMTone({ frequency: CARRIER, ratio, index }).connect(master.input);
const view = new PhasorView(document.getElementById('canvas'), trail
    ? { ratio, index, pairs: 2, carrierTurns: 0.06, trail: 16 }
    : { ratio, index, carrier: CARRIER, spectrum: true, held: true });

const controls = document.getElementById('controls');
const change = () => { Object.assign(view, { ratio, index }); tone.set(ratio, index); };
addRange(controls, { label: 'Index', min: 0, max: trail ? 6 : 8, step: 0.05, value: index, onChange: v => { index = v; change(); } });
addRange(controls, { label: 'Ratio', min: 0.5, max: 8, step: trail ? 0.01 : 0.5, value: ratio, onChange: v => { ratio = v; change(); } });
if (trail) addRange(controls, { label: 'Sidebands', min: 1, max: 8, step: 1, value: view.pairs, onChange: v => { view.pairs = v; } });
else addCheckbox(controls, { label: 'Hold the carrier', checked: true, onChange: on => { view.held = on; } });
unwrap(controls);

wirePlayButton(document.getElementById('play'), tone, startAudio);
