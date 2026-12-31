import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { DRUM_NOTES, createInstrument } from '../../lib/audio/instruments.js';
import { EffectChain } from '../../lib/audio/effects.js';
import { NoteLoop } from '../../lib/audio/sequence.js';
import { BANDS, COUNTERPOINT_EXAMPLES, JAZZ_HOOKS, bandParts, exampleParts } from '../../lib/audio/counterpoint.js';
import { CounterpointView } from '../../lib/demo/CounterpointView.js';
import { addSelect, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// ?example= picks one example (with no menu) or several (comma-separated, in that order).
// ?voices= gives the parts instruments of their own, in order (ids, comma-separated, repeating).
// ?band= has one of the BANDS play the JAZZ_HOOKS instead, its drums heard but not drawn.
const params = new URLSearchParams(location.search);
const ids = params.get('example')?.split(',') ?? [];
const band = BANDS[params.get('band')];
const ALL = band ? JAZZ_HOOKS : COUNTERPOINT_EXAMPLES;
const only = ids.map(id => ALL.find(e => e.id === id)).filter(Boolean);
const EXAMPLES = only.length ? only : ALL;

const master = new MasterBus();
const room = band && new EffectChain(['reverb']).connect(master.input);
room?.set('reverb', 'decay', 1.8);
room?.set('reverb', 'mix', band.reverb);
const voiceIds = band ? Object.values(band.sounds).map(([id]) => id) : params.get('voices')?.split(',') ?? ['piano'];
// The drums and the bass stay out of the room.
const dry = band ? [band.sounds.drums[0], band.sounds.bass[0]] : voiceIds;
const voices = voiceIds.map(id => createInstrument(id).connect(dry.includes(id) ? master.input : room.input));
const status = document.getElementById('status');
status.textContent = 'Loading samples…';
Promise.all(voices.map(v => v.ready)).then(() => { status.textContent = ''; }, () => { status.textContent = 'The samples could not be loaded.'; });

const loop = new NoteLoop(voices[0]);
const view = new CounterpointView(document.getElementById('canvas'), { position: () => loop.position(), firstPass: () => loop.firstPass });

function show(example) {
    const parts = band ? bandParts(example, band, DRUM_NOTES) : exampleParts(example);
    const voiceOf = (part, i) => voices[band ? voiceIds.indexOf(part.instrument) : i % voices.length];
    const wasPlaying = loop.playing;
    loop.stop();
    Object.assign(loop, { notes: parts.flatMap((p, i) => (voices.length > 1 ? p.notes.map(n => ({ ...n, instrument: voiceOf(p, i) })) : p.notes)), beats: example.beats, tempo: band?.tempo ?? example.tempo });
    view.update(parts.filter(p => p.drawn !== false), example);
    if (wasPlaying) loop.start();
}
show(EXAMPLES[0]);

const button = document.getElementById('play');
wirePlayButton(button, loop, startAudio);
button.addEventListener('click', () => view.invalidate());

const controls = document.getElementById('controls');
if (EXAMPLES.length > 1) {
    addSelect(controls, {
        label: 'Example', value: EXAMPLES[0].id,
        options: EXAMPLES.map(({ id, label }) => ({ value: id, label })),
        onChange: id => show(EXAMPLES.find(e => e.id === id)),
    });
}
unwrap(controls);
