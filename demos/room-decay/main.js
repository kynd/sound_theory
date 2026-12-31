import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { RayRoom, sabineTime, shoebox, renderDecay } from '../../lib/audio/rooms.js';
import { BufferPlayer, sampleRate } from '../../lib/audio/player.js';
import { DecayView } from '../../lib/demo/RoomView.js';
import { addRange, addReadout, unwrap } from '../../lib/demo/controls.js';
import { replayOnRelease, wirePlayButton } from '../../lib/demo/panel.js';

// A clap in a room of any size, followed as 1500 rays, against Sabine's formula.
const STEPS = 160;
let volume = 1000, absorption = 0.15, decay;

const master = new MasterBus();
const player = new BufferPlayer({
    render: () => renderDecay(decay.levels, decay.step, { sampleRate: sampleRate() }),
    onStop: () => sync(),
}).connect(master.input);
const start = player.start.bind(player);
player.start = () => { start(); view.play(() => player.position); };

const rays = new RayRoom(shoebox(volume), { absorption });
const view = new DecayView(document.getElementById('canvas'), { rays });

function update() {
    rays.room = shoebox(volume);
    rays.absorption = absorption;
    const time = sabineTime(volume, rays.room.surface, absorption);
    // The plot spans a little more than the formula's time.
    const step = (1.15 * time) / STEPS;
    decay = { levels: rays.decay(STEPS, step), step };
    view.setDecay(decay.levels, step, time);
    readout(`${time.toFixed(time < 1 ? 2 : 1)} s`);
}

const controls = document.getElementById('controls');
const sliders = [
    addRange(controls, { label: 'Volume', min: 30, max: 20000, step: 10, value: volume, scale: 'log', onChange: v => { volume = v; update(); } }),
    addRange(controls, { label: 'Absorb', min: 0.02, max: 0.9, step: 0.01, value: absorption, scale: 'log', onChange: v => { absorption = v; update(); } }),
];
const readout = addReadout(controls, { label: 'Sabine' });
unwrap(controls);

update();
const sync = wirePlayButton(document.getElementById('play'), player, startAudio);
replayOnRelease(player, sync, ...sliders);
