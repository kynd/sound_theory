import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { drumModes, renderModes } from '../../lib/audio/vibration.js';
import { BufferPlayer, sampleRate } from '../../lib/audio/player.js';
import { DrumheadView } from '../../lib/demo/DrumheadView.js';
import { addSelect, unwrap } from '../../lib/demo/controls.js';
import { stopOtherDemos, wirePlayButton } from '../../lib/demo/panel.js';

// A drumhead, its lowest mode at 110 Hz, struck where it is pressed, or moving in one mode.
const LOWEST = 110;
const modes = drumModes({ diameters: 9, circles: 5, maxRatio: 6.5 });
const single = modes.filter(m => !m.sine).slice(0, 8);
const PICKUP = { r: 0.62, angle: 1 };   // where the skin's motion is listened to
const MALLET = 0.09;                    // the size of the beater, of the radius

let at = { x: 0.35, y: -0.25 }, chosen = 'strike';

/** How much of each mode a stroke at `at` starts, with seconds to die away. */
function stroke() {
    const r = Math.hypot(at.x, at.y), angle = Math.atan2(at.y, at.x);
    return modes.map(mode => ({
        mode,
        // A soft beater cannot start waves shorter than itself.
        amplitude: (mode.shape(r, angle) / mode.k) * Math.exp(-((MALLET * mode.k) ** 2) / 2) * 1.6,
        decay: 2.2 / (1 + 0.25 * (mode.ratio - 1) ** 1.5),
    }));
}

const mode = () => single.find(m => `${m.m},${m.n}` === chosen);

function render() {
    const ringing = mode() ? [{ mode: mode(), amplitude: 1, decay: 2.2 }] : stroke();
    return renderModes(ringing.map(({ mode: m, amplitude, decay }) => ({
        frequency: LOWEST * m.ratio, decay,
        amplitude: amplitude * (mode() ? 1 : m.shape(PICKUP.r, PICKUP.angle)),
    })), { seconds: 2.2, sampleRate: sampleRate() });
}

function show() {
    view.steady = !!mode();
    // In slow motion the skin rings longer, so the waves can be followed.
    view.setModes(mode() ? [{ mode: mode(), amplitude: 0.75, decay: 1 }] : stroke().map(m => ({ ...m, decay: 14 * m.decay })));
}

const master = new MasterBus();
const player = new BufferPlayer({ render, onStop: () => sync() }).connect(master.input);
const start = player.start.bind(player);
player.start = () => { show(); start(); };

const view = new DrumheadView(document.getElementById('canvas'), {
    modes,
    onStrike: (x, y) => {
        at = { x, y };
        if (mode()) { chosen = 'strike'; select.value = chosen; }
        stopOtherDemos(); startAudio(); player.start(); sync();
    },
});

const controls = document.getElementById('controls');
const select = addSelect(controls, {
    label: 'Mode', value: chosen,
    options: [{ value: 'strike', label: 'All (a stroke)' }, ...single.map(m => ({ value: `${m.m},${m.n}`, label: `${m.m}, ${m.n}` }))],
    onChange: value => { chosen = value; if (player.playing) player.start(); else show(); },
});
unwrap(controls);

show();
const sync = wirePlayButton(document.getElementById('play'), player, startAudio);
