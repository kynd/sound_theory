import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { spectrogram, windowTestSignal } from '../../lib/audio/grains.js';
import { BufferPlayer, sampleRate } from '../../lib/audio/player.js';
import { SpectrogramView } from '../../lib/demo/GrainView.js';
import { addRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Two tones 40 Hz apart, then two clicks 40 ms apart, seen through a window of any length.
const COLUMNS = 300, ROWS = 160, RATE = 8000;
const heard = windowTestSignal(RATE);
let length = 0.012;

const master = new MasterBus();
const player = new BufferPlayer({ render: () => windowTestSignal(sampleRate()), onStop: () => sync() }).connect(master.input);
const view = new SpectrogramView(document.getElementById('canvas'), { columns: COLUMNS, rows: ROWS });
const update = () => view.setValues(spectrogram(heard, RATE, { length, columns: COLUMNS, rows: ROWS, maxFrequency: 800 }));

const controls = document.getElementById('controls');
addRange(controls, { label: 'Window', min: 0.006, max: 0.3, step: 0.001, value: length, unit: 's', scale: 'log', onChange: v => { length = v; update(); } });
unwrap(controls);

update();
const sync = wirePlayButton(document.getElementById('play'), player, startAudio);
const frame = () => {
    if (player.playing || view.at >= 0) view.setTime(player.playing ? player.position / 1.2 : -1);
    requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
