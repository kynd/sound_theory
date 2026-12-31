import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { SIMPLE_RATIOS } from '../../lib/audio/tuning.js';
import { StereoPair } from '../../lib/audio/player.js';
import { HarmonographView } from '../../lib/demo/LissajousView.js';
import { addButtons, addRange, addSelect, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Two swinging motions, each turning the pen in an oval, at a ratio to each other. The
// lower swings 1.5 times a second in the picture and sounds at 220 Hz; the sound fades as
// the swings shrink.
const SWINGS = 1.5, HZ = 220;
const key = ([p, q]) => `${p}:${q}`;
let ratio = [3, 2], detune = 0.4, fade = 18;
// How the two motions share the pen, and where in its swing each one starts.
let shape = { share: 0.55, a: 0, b: 0.25, c: 0, d: 0.75 };

const second = () => (ratio[0] / ratio[1]) * (1 + detune / 100);
const pendulums = scale => {
    const { share, a, b, c, d } = shape;
    const one = phase => ({ frequency: scale, amplitude: share, phase });
    const two = phase => ({ frequency: scale * second(), amplitude: 1 - share, phase });
    return { across: [one(a), two(c)], along: [one(b), two(d)] };
};

const master = new MasterBus();
const sound = pendulums(HZ);
const tones = new StereoPair(sound.across, sound.along).connect(master.input);
const view = new HarmonographView(document.getElementById('canvas'), { ...pendulums(SWINGS), fade, length: 3.2 * fade });

const drawing = {
    get playing() { return view.running; },
    start() { view.begin(); tones.fade(1, 0.01); tones.start(); },
    stop() { view.running = false; tones.stop(); },
};

/** After a change: a new sheet while drawing, the finished drawing otherwise. */
function apply() {
    Object.assign(view, pendulums(SWINGS), { fade, length: 3.2 * fade });
    const { across, along } = pendulums(HZ);
    tones.left.set(across);
    tones.right.set(along);
    if (view.running) view.begin();
    else view.complete();
}

const controls = document.getElementById('controls');
addButtons(controls, {
    label: 'New drawing',
    onClick: () => {
        const r = Math.random;
        // Up and down about a quarter swing from across, so that each motion is an open
        // oval, turning either way.
        const quarter = () => (r() < 0.5 ? 1 : -1) * (0.13 + 0.24 * r());
        const a = r(), c = r();
        shape = { share: 0.35 + 0.35 * r(), a, b: a + quarter(), c, d: c + quarter() };
        apply();
    },
});
addSelect(controls, {
    label: 'Ratio', value: key(ratio), options: SIMPLE_RATIOS.map(r => ({ value: key(r), label: key(r) })),
    onChange: value => { ratio = value.split(':').map(Number); apply(); },
});
addRange(controls, { label: 'Detune', min: -2, max: 2, step: 0.01, value: detune, onChange: v => { detune = v; apply(); } });
addRange(controls, { label: 'Fade', min: 4, max: 30, step: 1, value: fade, unit: 's', onChange: v => { fade = v; apply(); } });
unwrap(controls);

view.complete();
const sync = wirePlayButton(document.getElementById('play'), drawing, startAudio);
setInterval(() => {
    if (view.running) tones.fade(view.size);
    else if (tones.playing) { tones.stop(); sync(); }
}, 50);
