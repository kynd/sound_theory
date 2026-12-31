// The small band of the jazz demos, with an instrument, a volume, and an on/off switch
// for each part (melody, backing, bass), over a few of the jazz examples.
import * as Tone from 'tone';
import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { INSTRUMENTS, createInstrument } from '../../lib/audio/instruments.js';
import { PROGRESSION_SETS, ProgressionPlayer, BAND_SOUNDS } from '../../lib/audio/chords.js';
import { Keyboard } from '../../lib/demo/Keyboard.js';
import { ProgressionView } from '../../lib/demo/ProgressionView.js';
import { addSelect, addRange, addCheckbox, addDivider, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

const EXAMPLES = [
    ['two-five-line', 'mixolydian', 'ii–V–I phrase'],
    ['chord-tones', 'enclosures', 'Turnaround, enclosures'],
    ['blues', 'twelve-bar', 'Twelve-bar blues'],
    ['modal', 'so-what', 'So What'],
    ['walking-bass', 'chord-tones', 'Walking bass'],
].map(([set, id, label]) => {
    const progression = PROGRESSION_SETS[set].find(p => p.id === id);
    // The turnaround is voiced for a pianist's left hand, bass included; a band with a bassist voices it itself.
    const chords = set === 'chord-tones' ? progression.chords.map(({ notes, ...chord }) => chord) : progression.chords;
    return { ...progression, chords, label, key: id + set };
});

const PITCHED = INSTRUMENTS.filter(d => !['Drums', 'Noise'].includes(d.group));
const master = new MasterBus();
const status = document.getElementById('status');

// One part: an instrument through its own volume, which can be muted.
function part(name, id, db = 0) {
    const volume = new Tone.Volume(db).connect(master.input);
    const p = { name, id, db, volume, instrument: null, on: true };
    p.use = next => {
        p.instrument?.dispose();
        p.id = next;
        p.instrument = createInstrument(next).connect(volume);
        status.textContent = 'Loading samples…';
        p.instrument.ready.then(() => { status.textContent = ''; }, () => { status.textContent = 'Could not load.'; });
        return p.instrument;
    };
    p.use(id);
    return p;
}
const levels = BAND_SOUNDS.levels ?? {};
const parts = {
    melody: part('Melody', BAND_SOUNDS.melody, levels.melody),
    backing: part('Backing', BAND_SOUNDS.chords, levels.chords),
    bass: part('Bass', BAND_SOUNDS.bass, levels.bass),
};
const drums = createInstrument('drums').connect(master.input);

let chordNotes = [], melodyNote = null, bassNote = null;
const light = () => keyboard.setLit([...chordNotes, melodyNote, bassNote].filter(n => n !== null));
// What is lit follows the playback position, once the player below exists.
let following = null;
const view = new ProgressionView(document.getElementById('canvas'), { position: () => following?.position() ?? null });
const player = new ProgressionPlayer(parts.backing.instrument, {
    melodyInstrument: parts.melody.instrument, bassInstrument: parts.bass.instrument, drums,
    onChord: i => { view.setChord(i); chordNotes = i < 0 ? [] : player.chordNotes(i); light(); },
    onHit: k => { view.setHit(k); light(); },
    onMelody: i => { view.setNote(i); melodyNote = i < 0 ? null : player.progression.melody[i].midi; light(); },
    onBass: (i, notes) => { bassNote = i === -1 ? null : notes[0]; view.setBass(i); light(); },
});
following = player;
const keyboard = new Keyboard(document.getElementById('keyboard'), {
    low: 36, octaves: 4,
    onNoteOn: midi => { startAudio(); parts.melody.instrument.noteOn(midi); },
    onNoteOff: midi => parts.melody.instrument.noteOff(midi),
});

let example = EXAMPLES[0];
/** Gives the player the parts' instruments, as the example uses them. */
function useInstruments() {
    player.instrument = parts.backing.instrument;
    // The walking bass example plays its line on the bass part.
    const bassLine = example.sounds?.melody === BAND_SOUNDS.bass;
    player.melodyInstrument = bassLine ? parts.bass.instrument : parts.melody.instrument;
    player.bassInstrument = bassLine ? null : parts.bass.instrument;
}

function refresh() {
    const wasPlaying = player.playing;
    useInstruments();
    player.setProgression(example);
    view.update(player.progression, player.voicings);
    if (wasPlaying) player.start();
}

const controls = document.getElementById('controls');
addSelect(controls, {
    label: 'Example', value: example.key,
    options: EXAMPLES.map(e => ({ value: e.key, label: e.label })),
    onChange: k => { example = EXAMPLES.find(e => e.key === k); refresh(); },
});
for (const p of Object.values(parts)) {
    addDivider(controls);
    addSelect(controls, {
        label: p.name, value: p.id,
        options: PITCHED.map(({ id, label, group }) => ({ value: id, label, group })),
        // While playing, the new instrument goes on from the same place, with its next note.
        onChange: id => { p.use(id); useInstruments(); player.swap(example); },
    });
    addRange(controls, {
        label: 'Volume', min: -24, max: 12, step: 1, value: p.db, unit: 'dB',
        onChange: v => { p.volume.volume.value = v; },
    });
    addCheckbox(controls, { label: 'On', checked: true, onChange: on => { p.volume.mute = !on; } });
}
unwrap(controls);

refresh();
wirePlayButton(document.getElementById('play'), player, startAudio);
