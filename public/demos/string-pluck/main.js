import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { StringModel } from '../../lib/audio/strings.js';
import { BufferPlayer, sampleRate } from '../../lib/audio/player.js';
import { StringView } from '../../lib/demo/StringView.js';
import { addRange, unwrap } from '../../lib/demo/controls.js';
import { stopOtherDemos, wirePlayButton } from '../../lib/demo/panel.js';

// One string worked out twice from the same pluck: once at full speed, to hear, and once
// slowed down, to see.
let pluck = { position: 0.2, height: 0.8 }, decay = 4;

const model = () => {
    const string = new StringModel({ frequency: 110, sampleRate: sampleRate(), decay });
    string.pluck(pluck.position, pluck.height);
    return string;
};

const master = new MasterBus();
const player = new BufferPlayer({ render: () => model().render(decay), onStop: () => sync() }).connect(master.input);
const start = player.start.bind(player);
player.start = () => { view.model = model(); start(); };

const view = new StringView(document.getElementById('canvas'), {
    model: model(), slowness: 200,
    onPluck: (position, height) => {
        // Let go near its resting place, the string stays silent.
        if (Math.abs(height) < 0.03) return;
        pluck = { position, height };
        stopOtherDemos(); startAudio(); player.start(); sync();
    },
});

const controls = document.getElementById('controls');
addRange(controls, { label: 'Decay', min: 0.5, max: 8, step: 0.1, value: decay, unit: 's', scale: 'log', live: false, onChange: v => { decay = v; } });
addRange(controls, { label: 'Slowed', min: 20, max: 1000, step: 10, value: view.slowness, scale: 'log', onChange: v => { view.slowness = v; } });
unwrap(controls);

const sync = wirePlayButton(document.getElementById('play'), player, startAudio);
