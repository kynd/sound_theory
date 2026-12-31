import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { DrivenPlate } from '../../lib/audio/vibration.js';
import { FollowTone } from '../../lib/audio/player.js';
import { PlateView } from '../../lib/demo/PlateView.js';
import { addRange, addCheckbox, addButtons, setRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// A square plate with free edges, its lowest mode at 100 Hz, driven at the colored dot by a
// steady tone. The tone sounds as loud as the plate moves.
const LOW = 90, HIGH = 3000;
const SWEEP = 0.035;    // octaves per second

const plate = new DrivenPlate({ lowest: 100, grid: 161 });
let hz = plate.resonances[4], sweeping = false, upward = 1;

const master = new MasterBus();
const tone = new FollowTone({ frequency: hz }).connect(master.input);
const view = new PlateView(document.getElementById('canvas'), { grid: plate.grid, driver: { x: 0.04, y: 0.04 }, onDrive: update });

function update() {
    view.setAmplitude(plate.drive(hz, view.driver.x, view.driver.y));
    // The waves on a plate shorten with the square root of the frequency.
    view.reach = 0.03 * Math.sqrt(400 / hz);
    tone.set(hz, 0.12 + 0.88 * plate.level, 0.05);
}

function setFrequency(value) {
    hz = Math.max(LOW, Math.min(HIGH, value));
    setRange(slider, hz);
    update();
}

/** The next resonance up (1) or down (-1) that the driver can set moving. */
function step(direction) {
    const list = direction > 0 ? plate.resonances : [...plate.resonances].reverse();
    const next = list.find(f => f <= HIGH && direction * (f - hz) > 1
        && (plate.drive(f, view.driver.x, view.driver.y), plate.level > 0.4));
    if (next) setFrequency(next); else update();
}

const controls = document.getElementById('controls');
const slider = addRange(controls, {
    label: 'Frequency', min: LOW, max: HIGH, step: 1, value: hz, scale: 'log', unit: 'Hz',
    onChange: v => { hz = v; update(); },
});
addButtons(controls, { label: 'Previous', onClick: () => step(-1) }, { label: 'Next', onClick: () => step(1) });
addCheckbox(controls, { label: 'Sweep', onChange: on => { sweeping = on; } });
unwrap(controls);

let last = performance.now();
setInterval(() => {
    const now = performance.now(), seconds = Math.min(0.2, (now - last) / 1000);
    last = now;
    view.moving = tone.playing;
    if (!sweeping || !tone.playing) return;
    if (hz >= HIGH) upward = -1;
    if (hz <= LOW) upward = 1;
    setFrequency(hz * 2 ** (upward * SWEEP * seconds));
}, 50);

update();
wirePlayButton(document.getElementById('play'), tone, startAudio);
