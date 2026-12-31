import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { renderGrains } from '../../lib/audio/grains.js';
import { BufferPlayer, sampleRate } from '../../lib/audio/player.js';
import { GrainField } from '../../lib/demo/GrainView.js';
import { addButtons, addRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Grains painted on a loop of a second and a half, from 100 to 1100 Hz.
const SECONDS = 1.5;
const grains = [];

// A starting picture: a rising line of short grains, a held chord of long ones, and a
// falling cloud between the two lengths.
for (let i = 0; i < 22; i++) grains.push({ time: 0.05 + i * 0.02, frequency: 220 + i * 32, length: 0.012 });
for (const f of [262, 392, 523, 659]) for (let i = 0; i < 4; i++) grains.push({ time: 0.62 + i * 0.09, frequency: f, length: 0.14 });
for (let i = 0; i < 26; i++) grains.push({ time: 1.02 + i * 0.017, frequency: 980 - i * 26 + 90 * Math.sin(i * 2.4), length: 0.03 });

const signal = () => renderGrains(grains, { seconds: SECONDS, sampleRate: sampleRate() });
const master = new MasterBus();
const player = new BufferPlayer({ render: signal, loop: true }).connect(master.input);

// Painting makes many changes in a row, so the loop is worked out again after a pause.
let pending = null;
const change = () => {
    clearTimeout(pending);
    pending = setTimeout(() => { if (player.playing) player.setSignal(signal()); }, 80);
};
const view = new GrainField(document.getElementById('canvas'), { grains, seconds: SECONDS, grainLength: 0.04, onChange: change });

const controls = document.getElementById('controls');
addButtons(controls, { label: 'Clear', onClick: () => { grains.length = 0; view.invalidate(); change(); } });
addRange(controls, { label: 'Length', min: 0.008, max: 0.2, step: 0.001, value: view.grainLength, unit: 's', scale: 'log', onChange: v => { view.grainLength = v; } });
unwrap(controls);

wirePlayButton(document.getElementById('play'), player, startAudio);
const frame = () => {
    if (player.playing || view.time >= 0) view.setTime(player.position);
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
