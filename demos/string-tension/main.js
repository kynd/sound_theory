import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { StringModel, stringFrequency } from '../../lib/audio/strings.js';
import { BufferPlayer, sampleRate } from '../../lib/audio/player.js';
import { StringView } from '../../lib/demo/StringView.js';
import { addRange, addReadout, unwrap } from '../../lib/demo/controls.js';
import { replayOnRelease, stopOtherDemos, wirePlayButton } from '../../lib/demo/panel.js';

// A string whose pitch follows from its length (cm), weight (g/m), and tension (N). It starts at
// 100 Hz, and each of the three doubles that at one end of its slider. While a slider moves, the
// ringing string bends to its new pitch; let go, it is plucked again.
const LONGEST = 100, DECAY = 3;
const string = { length: 50, weight: 4, tension: 40 };
let pluck = { position: 0.2, height: 0.5 };
// The frequency the sounding signal was worked out at.
let plucked = 0;

const frequency = () => stringFrequency({ length: string.length / 100, density: string.weight / 1000, tension: string.tension });
const model = () => {
    const made = new StringModel({ frequency: frequency(), sampleRate: sampleRate(), decay: DECAY });
    made.pluck(pluck.position, pluck.height);
    return made;
};

const master = new MasterBus();
const player = new BufferPlayer({ render: () => model().render(DECAY), onStop: () => sync() }).connect(master.input);
const start = player.start.bind(player);
player.start = () => { plucked = frequency(); view.pluck(pluck.position, pluck.height); start(); };
const stop = player.stop.bind(player);
player.stop = () => { view.still(); stop(); };
const play = () => { stopOtherDemos(); startAudio(); player.start(); sync(); };

const view = new StringView(document.getElementById('canvas'), {
    slowness: 100, ring: DECAY,
    onPluck: (position, height) => {
        // Let go near its resting place, the string stays silent.
        if (Math.abs(height) < 0.03) return;
        pluck = { position, height };
        play();
    },
});

const controls = document.getElementById('controls');
const slider = (key, options) => addRange(controls, {
    ...options, value: string[key],
    onChange: v => {
        string[key] = v;
        // A string that is ringing slides to its new pitch, and is plucked again when the slider is let go.
        if (player.playing) player.setRate(frequency() / plucked);
        shape();
    },
});
const sliders = [
    slider('length', { label: 'Length', min: 25, max: LONGEST, step: 1, format: v => `${Math.round(v)}cm` }),
    slider('weight', { label: 'Weight', min: 1, max: 8, step: 1, format: v => `${Math.round(v)}g/m` }),
    slider('tension', { label: 'Tension', min: 20, max: 160, step: 1, format: v => `${Math.round(v)}N` }),
];
const showFrequency = addReadout(controls, { label: 'Frequency' });
unwrap(controls);

/** Draws the string as long and as thick as it is, moving at the speed it now sounds. */
function shape() {
    // At most 6px thick, inside the dots at the ends.
    view.set({ length: string.length / LONGEST, thickness: 0.75 * string.weight, frequency: frequency() });
    showFrequency(`${Math.round(frequency())} Hz`);
}
shape();

const sync = wirePlayButton(document.getElementById('play'), player, startAudio);
replayOnRelease(player, sync, ...sliders);
