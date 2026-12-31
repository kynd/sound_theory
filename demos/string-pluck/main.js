import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { StringModel } from '../../lib/audio/strings.js';
import { BufferPlayer, sampleRate } from '../../lib/audio/player.js';
import { StringView } from '../../lib/demo/StringView.js';
import { addRange, unwrap } from '../../lib/demo/controls.js';
import { replayOnRelease, stopOtherDemos, wirePlayButton } from '../../lib/demo/panel.js';

// One string, simulated at full speed to hear and drawn slowed down to see.
const FREQUENCY = 110;
let pluck = { position: 0.2, height: 0.5 }, decay = 6;

const render = () => {
    const string = new StringModel({ frequency: FREQUENCY, sampleRate: sampleRate(), decay });
    string.pluck(pluck.position, pluck.height);
    return string.render(decay);
};

const master = new MasterBus();
const player = new BufferPlayer({ render, onStop: () => sync() }).connect(master.input);
const start = player.start.bind(player), stop = player.stop.bind(player);
player.start = () => { view.set({ ring: decay }); view.pluck(pluck.position, pluck.height); start(); };
player.stop = () => { view.still(); stop(); };

const view = new StringView(document.getElementById('canvas'), {
    frequency: FREQUENCY, bars: true,
    onPluck: (position, height) => {
        // Let go near its resting place, the string stays silent.
        if (Math.abs(height) < 0.03) return;
        pluck = { position, height };
        stopOtherDemos(); startAudio(); player.start(); sync();
    },
});

const controls = document.getElementById('controls');
const ring = addRange(controls, { label: 'Decay', min: 0.5, max: 12, step: 0.1, value: decay, unit: 's', scale: 'log', live: false, onChange: v => { decay = v; } });
addRange(controls, { label: 'Slowed', min: 20, max: 500, step: 10, value: view.slowness, scale: 'log', onChange: v => { view.slowness = v; } });
unwrap(controls);

const sync = wirePlayButton(document.getElementById('play'), player, startAudio);
replayOnRelease(player, sync, ring);
