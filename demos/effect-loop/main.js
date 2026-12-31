import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { EFFECTS } from '../../lib/audio/effects.js';
import { EFFECT_LOOPS, EffectLoop } from '../../lib/audio/effectLoops.js';
import { LevelView } from '../../lib/demo/LevelView.js';
import { Scope } from '../../lib/demo/Scope.js';
import { addCheckbox, addChoice, addRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// ?loop= names one of EFFECT_LOOPS. Effects that change the level over time are drawn as levels,
// and those that change the frequencies as a spectrum.
const params = new URLSearchParams(location.search);
const name = params.get('loop') ?? 'compressor';
const def = EFFECT_LOOPS[name];

const loop = new EffectLoop(def).connect(new MasterBus().input);
const canvas = document.getElementById('canvas');
if (name === 'compressor' || name === 'order') new LevelView(canvas, loop);
else new Scope(canvas, loop.left, { mode: 'spectrum', levels: [-90, -30] });

const status = document.getElementById('status');
status.textContent = 'Loading samples…';
loop.ready.then(() => { status.textContent = ''; }, () => { status.textContent = 'The samples could not be loaded.'; });

wirePlayButton(document.getElementById('play'), loop, startAudio);

const controls = document.getElementById('controls'), sliders = document.getElementById('sliders');
const choose = (options, onChange) => addChoice(controls, { options: options.map(({ id, label }) => ({ value: id, label })), value: options[0].id, onChange });
if (def.sounds.length > 1) choose(def.sounds, id => { loop.sound = id; });
if (def.modes.length > 1) choose(def.modes, id => { loop.mode = id; showSliders(); });
addCheckbox(controls, { label: 'Effect', checked: true, onChange: on => { loop.on = on; } });
unwrap(controls);
unwrap(sliders);

function showSliders() {
    sliders.replaceChildren();
    for (const [id, key] of def.modes.find(m => m.id === loop.mode).show) {
        const { label, params: all } = EFFECTS.find(e => e.id === id);
        const param = all.find(p => p.key === key);
        // The one Mix a loop offers is named after its effect.
        addRange(sliders, { ...param, label: key === 'mix' ? label : param.label, value: loop.get(id, key), onChange: v => loop.set(id, key, v) });
    }
}
showSliders();
