import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { renderGrains } from '../../lib/audio/grains.js';
import { BufferPlayer, sampleRate } from '../../lib/audio/player.js';
import { GrainView } from '../../lib/demo/GrainView.js';
import { addRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// One grain, repeated twice a second.
let frequency = 440, length = 0.02;
const signal = () => renderGrains([{ time: 0.1, frequency, length }], { seconds: 0.5, sampleRate: sampleRate(), amplitude: 0.7 });

const master = new MasterBus();
const player = new BufferPlayer({ render: signal, loop: true }).connect(master.input);
const view = new GrainView(document.getElementById('canvas'), { frequency, length });
const change = () => { view.set(frequency, length); if (player.playing) player.setSignal(signal()); };

const controls = document.getElementById('controls');
addRange(controls, { label: 'Length', min: 0.003, max: 0.08, step: 0.001, value: length, unit: 's', scale: 'log', onChange: v => { length = v; change(); } });
addRange(controls, { label: 'Frequency', min: 200, max: 800, step: 1, value: frequency, unit: 'Hz', scale: 'log', onChange: v => { frequency = v; change(); } });
unwrap(controls);

wirePlayButton(document.getElementById('play'), player, startAudio);
