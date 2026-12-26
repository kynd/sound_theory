import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { heardFrom } from '../../lib/audio/waves.js';
import { FollowTone } from '../../lib/audio/player.js';
import { RippleTankView } from '../../lib/demo/RippleTankView.js';
import { addRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// ?scene= picks what is in the tank: two sources in step (interference), two sources
// slightly apart in frequency (beats), or a source crossing it (moving). The sound is what
// the colored dot hears, higher than the drawn waves but changing at the same moments.
const scene = new URLSearchParams(location.search).get('scene') ?? 'interference';
const HEARD = 70;       // the pitch heard over the frequency drawn, both in Hz
const NEAR = 30;        // cells from a source where it sounds at full level

const master = new MasterBus();
const tone = new FollowTone().connect(master.input);
const controls = document.getElementById('controls');
const canvas = document.getElementById('canvas');

if (scene === 'moving') {
    const PASS = 1.25;                   // how far a crossing goes, in widths of the tank
    let speed = 0.6;
    // Above the speed of the waves two sounds arrive at once, so there is a second voice.
    const second = new FollowTone().connect(master.input);
    const both = {
        get playing() { return tone.playing; },
        start() { tone.start(); second.start(); },
        stop() { tone.stop(); second.stop(); },
    };
    const source = { x: -0.1, y: 0.42, frequency: 2.6, amplitude: 1.1, moving: 1 };
    new RippleTankView(canvas, {
        sources: [source], listener: { x: 0.5, y: 0.72 }, pace: 120,
        onStep: (view, seconds) => {
            const { tank } = view, velocity = speed * view.speed;
            source.moving = velocity;
            source.x += (velocity * seconds) / tank.width;
            if (source.x > PASS - 0.1) { source.x = -0.1; tank.clear(); }
            const { dx, dy } = view.between(source, view.listener);
            const heard = heardFrom(dx, dy, speed, (source.x + 0.1) * tank.width);
            [tone, second].forEach((voice, i) => {
                const h = heard[i];
                // The pitch jumps when a voice comes in, and glides after that.
                if (h) voice.set(source.frequency * 2 * HEARD * Math.abs(h.shift), Math.min(1, h.level * Math.sqrt(NEAR)), voice.silent ? 0.002 : 0.03);
                else voice.set(voice.osc.frequency.value, 0, 0.02);
                voice.silent = !h;
            });
        },
    });
    addRange(controls, { label: 'Speed', min: 0.1, max: 2, step: 0.01, value: speed, onChange: v => { speed = v; } });
    unwrap(controls);
    wirePlayButton(document.getElementById('play'), both, startAudio);
} else {
    let frequency = 5.5, difference = scene === 'beats' ? 0.5 : 0;
    const sources = [{ x: 0.36, y: 0.35 }, { x: 0.64, y: 0.35 }];
    const retune = () => { sources[0].frequency = frequency; sources[1].frequency = frequency + difference; };
    retune();
    new RippleTankView(canvas, {
        sources, listener: { x: 0.5, y: 0.72 },
        onStep: view => {
            // The two waves at the listener as arrows: each as long as the wave is strong,
            // turned by how far along its swing it arrives. Their sum is the level heard.
            let re = 0, im = 0;
            for (const s of sources) {
                const { distance } = view.between(s, view.listener);
                const size = 0.5 * Math.min(1, Math.sqrt(NEAR / Math.max(1, distance)));
                const turn = 2 * Math.PI * (s.turn - (distance * s.frequency) / view.speed);
                re += size * Math.cos(turn); im += size * Math.sin(turn);
            }
            tone.set((frequency + difference / 2) * HEARD, Math.hypot(re, im));
        },
    });
    if (scene === 'beats') {
        addRange(controls, { label: 'Difference', min: 0, max: 3, step: 0.05, value: difference, onChange: v => { difference = v; retune(); } });
    } else {
        addRange(controls, { label: 'Frequency', min: 3, max: 9, step: 0.1, value: frequency, onChange: v => { frequency = v; retune(); } });
    }
    unwrap(controls);
    wirePlayButton(document.getElementById('play'), tone, startAudio);
}
