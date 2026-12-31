import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { imagePaths, renderPaths } from '../../lib/audio/rooms.js';
import { BufferPlayer, sampleRate } from '../../lib/audio/player.js';
import { RoomView } from '../../lib/demo/RoomView.js';
import { addRange, unwrap } from '../../lib/demo/controls.js';
import { replayOnRelease, wirePlayButton } from '../../lib/demo/panel.js';

// A clap in a room three wide to two deep, heard by the colored dot along its direct path and
// every path with up to a few reflections.
const settings = { width: 12, order: 1, absorption: 0.2 };
const source = { x: 0.2, y: 0.35 }, listener = { x: 0.72, y: 0.68 };

function paths() {
    const { width } = settings, height = (width * 2) / 3;
    const place = d => ({ x: d.x * width, y: d.y * height });
    return imagePaths({ ...settings, height, source: place(source), listener: place(listener) });
}

const master = new MasterBus();
const player = new BufferPlayer({ render: () => renderPaths(paths(), { sampleRate: sampleRate() }), onStop: () => sync() }).connect(master.input);
const start = player.start.bind(player);
player.start = () => { start(); view.pulse(); };

const show = () => view.setPaths(paths(), { width: settings.width, height: (settings.width * 2) / 3 });
const view = new RoomView(document.getElementById('canvas'), { source, listener, onMove: show });

const controls = document.getElementById('controls');
const sliders = [
    addRange(controls, { label: 'Bounces', min: 0, max: 8, step: 1, value: settings.order, onChange: v => { settings.order = v; show(); } }),
    addRange(controls, { label: 'Width', min: 3, max: 60, step: 1, value: settings.width, scale: 'log', onChange: v => { settings.width = v; show(); } }),
    addRange(controls, { label: 'Absorb', min: 0, max: 0.9, step: 0.01, value: settings.absorption, onChange: v => { settings.absorption = v; show(); } }),
];
unwrap(controls);

show();
const sync = wirePlayButton(document.getElementById('play'), player, startAudio);
replayOnRelease(player, sync, ...sliders);
