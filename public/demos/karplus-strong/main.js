import { startAudio, MasterBus, midiToFrequency } from '../../lib/audio/AudioEngine.js';
import { karplusStrong } from '../../lib/audio/strings.js';
import { BufferPlayer, sampleRate } from '../../lib/audio/player.js';
import { Keyboard } from '../../lib/demo/Keyboard.js';
import { LoopWaveView } from '../../lib/demo/StringView.js';
import { addRange, unwrap } from '../../lib/demo/controls.js';

// Every key plucks a new burst of noise and rings until it dies away. The loop's wave is
// that of the last key.
const settings = { damping: 0.5, blend: 1 };
const master = new MasterBus();
const view = new LoopWaveView(document.getElementById('canvas'));
const strings = new Map();

new Keyboard(document.getElementById('keyboard'), {
    low: 48, octaves: 2,
    onNoteOn: midi => {
        startAudio();
        const frequency = midiToFrequency(midi);
        const signal = karplusStrong({ frequency, seconds: 2.5, sampleRate: sampleRate(), peak: 0.5, ...settings });
        if (!strings.has(midi)) strings.set(midi, new BufferPlayer().connect(master.input));
        const string = strings.get(midi);
        string.stop();
        string.setSignal(signal);
        string.start();
        view.show(signal, sampleRate() / frequency);
    },
});

const controls = document.getElementById('controls');
addRange(controls, { label: 'Damping', min: 0, max: 0.5, step: 0.01, value: settings.damping, onChange: v => { settings.damping = v; } });
addRange(controls, { label: 'Blend', min: 0.5, max: 1, step: 0.01, value: settings.blend, onChange: v => { settings.blend = v; } });
unwrap(controls);
