import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { createInstrument, OctaveBlend } from '../../lib/audio/instruments.js';
import { EffectChain, EFFECTS } from '../../lib/audio/effects.js';
import { PROGRESSION_SETS, ProgressionPlayer, progressionSounds, transposeProgression, transposeSymbol, chordPitchClasses, parseChord, withMotifs, withSevenths, withoutTensions, withSwing } from '../../lib/audio/chords.js';
import { withPalette } from '../../lib/audio/palettes.js';
import { ROOTS, MINOR_ROOTS } from '../../lib/audio/scales.js';
import { Keyboard } from '../../lib/demo/Keyboard.js';
import { ScalePads } from '../../lib/demo/ScalePads.js';
import { ProgressionView } from '../../lib/demo/ProgressionView.js';
import { ChordChart } from '../../lib/demo/ChordChart.js';
import { GrooveView } from '../../lib/demo/GrooveView.js';
import { addButtons, addSelect, addChoice, addDivider, addReadout, addBeatSplit, addRange, setRange, addCheckbox, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// Which progressions to offer: ?set= names a set in PROGRESSION_SETS, and ?example= picks
// one progression from it (with no menu) or several (comma-separated, in that order). ?view=chart shows them as a chord chart
// instead of a piano roll, and ?view=groove the timing of every part (chords, bass, and
// each drum) as short strokes. ?key adds a Key select that moves the progressions to
// another key (?key=minor spells the keys as minor keys), and ?roots the same select
// labeled Root, for chords built on a root rather than progressions in a key. A set
// whose progressions have seventh chords gets a 7th checkbox that switches to them, and
// one whose chords name their chord scales shows the scale over the sounding chord.
// A progression with `generate` (a function returning a new melody) gets a New line
// button that replaces its melody; one with `vary` changes on every pass. One with
// `phrases` (fields that replace its own) gets a pair of buttons, Scales and Phrases, to
// choose between its scales and improvised phrases, or one switch named by its `phrasesSwitch`. A set whose progressions are written in even eighths (`swing`) gets
// a Timing control for where each pair falls. ?tempo adds a Tempo slider (BPM), which also changes the tempo while
// playing and keeps its value when another example is chosen.
// ?backing adds a Backing checkbox, on by default, that leaves the melody alone when off.
// ?motifs plays a solo of repeated motifs and free phrases over the chords, new on every pass
// (withMotifs), instead of the progression's own melody.
// ?palette= plays the same progressions with other sounds (PALETTES in palettes.js).
// ?wide gives the picture the whole width, with the panel below the keyboard, for notes too short
// to see beside a panel.
// ?pads is for improvising over a
// backing track, in a layout of its own: the chord names across the top, a full-width
// keyboard showing the sounding chord (without its bass) in the secondary color and the notes being
// played in the primary, and square pads (ScalePads) with the panel beside them. The pads hold
// every scale of the progression's `playScales`, stacked; with `chordTones`, the pads of
// the notes in the sounding chord have the chord's color too, and its root the third. Where the chords
// have `playScales` of their own, the pads change with them. ?pads=roll has a piano roll of the chords and
// the bass across the top in place of the names alone. ?tall makes them one row of tall pads,
// each a note in three octaves, mixed by where it is held: low at the bottom, high at the top.
const params = new URLSearchParams(location.search);
const SOURCE = PROGRESSION_SETS[params.get('set')] ?? PROGRESSION_SETS.diatonic;
const ONLY = (params.get('example')?.split(',') ?? []).map(id => SOURCE.find(p => p.id === id)).filter(Boolean);
const CHOSEN = ONLY.length ? ONLY : SOURCE;
const PROGRESSIONS = withPalette(params.has('motifs') ? withMotifs(CHOSEN) : CHOSEN, params.get('palette'));
const movable = params.has('roots') || params.has('key');
const keyNames = params.get('key') === 'minor' ? MINOR_ROOTS : ROOTS;
let progressionId = PROGRESSIONS[0].id, root = PROGRESSIONS[0].key ?? 'C', sevenths = false, tensions = true, phrases = false, ownTuning = true;
// Where each pair of eighth notes falls, for a progression written in even eighths
// (`swing`, see withSwing); the Timing control moves it, and choosing an example resets it.
let swing = PROGRESSIONS[0].swing ?? null;
// The Tempo slider's value (?tempo), or null to play each progression at its own tempo.
let tempo = params.has('tempo') ? PROGRESSIONS[0].tempo : null;
const usePads = params.has('pads');
const padRoll = params.get('pads') === 'roll', tall = usePads && params.has('tall');
if (padRoll) document.querySelector('.demo-layout').classList.add('roll');
const View = padRoll ? ProgressionView : usePads ? ChordChart : { chart: ChordChart, groove: GrooveView }[params.get('view')] ?? ProgressionView;

// On a phone, a chart of three lines needs more height than a piano roll.
if (params.get('view') === 'chart') document.querySelector('.demo-layout').style.setProperty('--stage', '320px');

if (params.has('wide')) {
    const layout = document.querySelector('.demo-layout'), panel = document.querySelector('.dp-panel');
    layout.classList.replace('stacked', 'under');
    document.querySelector('.stage-row').replaceWith(document.querySelector('.canvas-wrap'));
    layout.append(panel);
}

const master = new MasterBus();

// A progression with `effects` ({ id: { key: value } }) plays through a lo-fi chain
// (bit crusher, filter, vibrato), set from it; the others leave the chain transparent.
// The chain exists only when one of the progressions on offer asks for it.
// Each chain has only the effects its progressions use, since every effect takes work even at Mix 0.
const used = (ids, key) => ids.filter(id => PROGRESSIONS.some(p => p[key]?.[id] || p.phrases?.[key]?.[id]));
const FX_IDS = used(['bitcrush', 'filter', 'vibrato'], 'effects');
const fx = FX_IDS.length ? new EffectChain(FX_IDS) : null;
fx?.output.connect(master.input);
const destination = fx ? fx.input : master.input;
// Likewise `drumEffects` for the drums alone, before they join the rest: compressed,
// saturated, crushed, filtered, and put in a small room, so they sound less raw.
const DRUM_FX_IDS = used(['compressor', 'distortion', 'bitcrush', 'filter', 'reverb'], 'drumEffects');
const drumFx = DRUM_FX_IDS.length ? new EffectChain(DRUM_FX_IDS) : null;
drumFx?.output.connect(destination);
const setChain = (chain, ids, settings = {}) => {
    if (!chain) return;
    for (const id of ids) {
        for (const param of EFFECTS.find(d => d.id === id).params) {
            chain.set(id, param.key, settings[id]?.[param.key] ?? param.value);
        }
    }
};
// And `chordEffects` for the chord instrument alone: wah-wahed, distorted (an overdriven
// guitar amp), crushed, filtered, widened, wobbled like worn tape, echoed, and given some
// room, as the progression sets them. The bass stays clean.
const CHORD_FX_IDS = used(['autowah', 'distortion', 'amp', 'bitcrush', 'filter', 'chorus', 'vibrato', 'delay', 'reverb'], 'chordEffects');
const chordFx = CHORD_FX_IDS.length ? new EffectChain(CHORD_FX_IDS) : null;
chordFx?.output.connect(destination);
// And `melodyEffects` for the melody instrument alone: distorted, crushed, filtered,
// widened, wobbled, echoed, and given some room.
const MELODY_FX_IDS = used(['distortion', 'bitcrush', 'filter', 'chorus', 'vibrato', 'delay', 'reverb'], 'melodyEffects');
const melodyFx = MELODY_FX_IDS.length ? new EffectChain(MELODY_FX_IDS) : null;
melodyFx?.output.connect(destination);
function useEffects(progression) {
    setChain(fx, FX_IDS, progression.effects);
    setChain(drumFx, DRUM_FX_IDS, progression.drumEffects);
    setChain(chordFx, CHORD_FX_IDS, progression.chordEffects);
    setChain(melodyFx, MELODY_FX_IDS, progression.melodyEffects);
}

// Instruments by id, level, and part, created when a progression first asks for them
// (`sounds`). The chord and melody parts each get their own instance when there is a
// chain for them, so they can go through it; the drums go through the drum chain.
const instruments = new Map();
const partChains = { chords: chordFx, melody: melodyFx };
const instrument = ({ id, level = 0, part = '' }) => {
    const chain = partChains[part] ?? null;
    const key = `${id}@${level}${chain || (part === 'drums' && drumFx) ? '@' + part : ''}`;
    if (!instruments.has(key)) {
        const to = chain ? chain.input : part === 'drums' && drumFx ? drumFx.input : destination;
        const created = (tall && part === 'melody' ? new OctaveBlend(() => createInstrument(id)) : createInstrument(id)).connect(to);
        created.output.gain.value = 10 ** (level / 20);
        instruments.set(key, created);
    }
    return instruments.get(key);
};
const sounds = PROGRESSIONS.flatMap(p => (p.phrases ? [p, p.phrases] : [p])).flatMap(p => Object.entries(progressionSounds(p))
    .filter(([, sound]) => sound).map(([part, sound]) => ({ ...sound, part })));
const kit = { id: PROGRESSIONS.find(p => p.sounds?.drums)?.sounds.drums ?? 'drums', part: 'drums' };
if (PROGRESSIONS.some(p => p.drums)) sounds.push(kit);
// Kits that single tracks of the drums ask for (a cymbal of another set), past the drum chain if `kitDry`.
const otherKits = [...new Map(PROGRESSIONS.flatMap(p => p.drums?.tracks ?? []).filter(t => t.kit).map(t => [t.kit, { id: t.kit, level: t.kitLevel ?? 0, part: t.kitDry ? '' : 'drums' }])).values()];
sounds.push(...otherKits);

// Empty unless something is loading or failed.
const status = document.getElementById('status');
status.textContent = 'Loading samples…';
Promise.all(sounds.map(sound => instrument(sound).ready)).then(
    () => { status.textContent = ''; },
    () => { status.textContent = 'The samples could not be loaded.'; });

// What the keyboard shows: the sounding chord, melody note, and riff note.
let chordNotes = [], melodyNote = null, bassNote = null, chord = -1;
const light = () => keyboard.setLit(usePads ? chordNotes : [...chordNotes, melodyNote, bassNote].filter(n => n !== null));

// The piano stands in until useProgression, unless another palette makes it needless to load.
const player = new ProgressionPlayer(params.has('palette') ? instrument({ ...sounds[0] }) : instrument({ id: 'piano' }), {
    drums: PROGRESSIONS.some(p => p.drums) ? instrument(kit) : null,
    kits: Object.fromEntries(otherKits.map(k => [k.id, instrument(k)])),
    onChord: i => {
        chord = i;
        showScale(i);
        view.setChord(i);
        // With pads the keyboard shows the chord for as long as it lasts, whatever its rhythm.
        chordNotes = i < 0 ? [] : usePads ? heldNotes(i) : shown.held[i] ?? [];
        lightPads(i);
        light();
    },
    // The notes come with each event, so they stay right across a swap (`vary`).
    onMelody: (i, notes) => {
        view.setNote(i);
        melodyNote = i < 0 ? null : notes[0];
        light();
    },
    onHit: (k, notes) => {
        view.setHit(k);
        if (usePads) return;
        chordNotes = k < 0 || chord < 0 ? [] : notes;
        light();
    },
    // i is the riff note (drawn in the view), or -2 for a chord's held bass.
    onBass: (i, notes) => {
        bassNote = i === -1 ? null : notes[0];
        view.setBass?.(i);
        light();
    },
    // A progression with `vary` (a function returning new fields, such as chords and a
    // melody) changes on every pass: the next pass is swapped in as it is scheduled, and
    // the view follows when it starts.
    onLoop: seconds => {
        const base = PROGRESSIONS.find(p => p.id === progressionId);
        const now = phrases && base.phrases ? base.phrases : base;
        if (!now.vary) return;
        // A new object, not the old one changed in place: the view still draws the old
        // one (it may be the very same object) until the new pass starts.
        const next = { ...now, ...now.vary() };
        PROGRESSIONS[PROGRESSIONS.indexOf(base)] = now === base ? next : { ...base, phrases: next };
        player.swap(currentProgression());
        // What the player has by then, in case another example or key was chosen meanwhile.
        setTimeout(() => showProgression(), seconds * 1000);
    },
});

// Pressing a chord in the view plays it while held.
let pressed = [];
// ?bars=4 shows four bars (of 4/4) at a time in the piano roll, turning the page as it plays.
const view = new View(document.getElementById('canvas'), {
    // A phone shows half as many where the notes are short (?wide).
    pageBeats: params.has('bars') ? 4 * Number(params.get('bars')) / (params.has('wide') && innerWidth <= 600 ? 2 : 1) : null,
    showKeys: params.has('keys'),
    plain: usePads,
    // For a view that follows playback itself (?view=groove).
    position: () => player.position(),
    onPress: i => {
        startAudio();
        const { notes } = player.voicings[i];
        chordNotes = usePads ? heldNotes(i) : notes;
        pressed = notes.map(midi => player.tune(midi));
        pressed.forEach(midi => player.instrument.noteOn(midi, 0.5));
        showScale(i);
        view.setChord(i);
        lightPads(i);
        light();
    },
    onRelease: () => {
        pressed.forEach(midi => player.instrument.noteOff(midi));
        chordNotes = [];
        view.setChord(-1);
        lightPads(-1);
        showScale(-1);
        light();
    },
});

/**
 * The pass on screen: its progression, voicings, and the notes each chord holds. While the player
 * already has the next pass (`vary`), the last chords of this one are still to be shown.
 */
let shown = null;
function showProgression() {
    const { progression, voicings, hits } = player;
    shown = { progression, voicings, hits, held: progression.chords.map((_, i) => player.chordNotes(i)) };
    view.update(progression, voicings);
}

const keyEl = document.getElementById('keyboard');
/** Handlers for one input (keyboard or pads); with pads, the keyboard shows both's notes. */
const held = [];
// Where a tall pad is held; the keyboard shows the octaves that are heard there.
let height = 0.5;
const octaves = midi => (tall ? OctaveBlend.OCTAVES.filter((_, k) => OctaveBlend.levels(height)[k] > 0.2).map(n => midi + n) : [midi]);
const input = ({ keys = false } = {}) => {
    const notes = new Set();
    // What each key sounds, in the progression's tuning.
    const sounding = new Map();
    held.push(notes);
    const show = () => { if (usePads) keyboard.setPlayed(held.flatMap(set => [...set].flatMap(octaves))); };
    const onHeight = y => { height = y; player.melodyInstrument.setHeight(y); show(); };
    return {
        onHeight,
        onNoteOn: midi => { startAudio(); if (tall && keys) onHeight(0.5); sounding.set(midi, player.tune(midi)); player.melodyInstrument.noteOn(sounding.get(midi)); notes.add(midi); show(); },
        onNoteOff: midi => { player.melodyInstrument.noteOff(sounding.get(midi) ?? midi); notes.delete(midi); show(); },
    };
};
// Three octaves with pads, or four where a scale's highest pad (two rows up) is above them.
const padScales = PROGRESSIONS.flatMap(p => [p, ...p.chords]).flatMap(({ playScales = [] }) => playScales);
const highest = Math.max(...padScales.map(({ notes }) => ScalePads.midiOf(notes, notes.length - 1) + 12));
const keyboard = new Keyboard(keyEl, {
    low: usePads ? 48 : 36, octaves: usePads && highest <= 84 ? 3 : 4, computerKeys: !usePads,
    octaveNames: !PROGRESSIONS.every(p => p.tuning?.step), ...input({ keys: true }),
});
let pads = null;
if (usePads) {
    // Chords (their names or a roll), keyboard, then the pads with the panel beside them.
    const row = document.createElement('div'), padEl = document.createElement('div');
    row.className = 'dp-pad-row';
    row.append(padEl, document.querySelector('.dp-panel'));
    document.querySelector('.stage-row').replaceWith(document.querySelector('.canvas-wrap'));
    keyEl.after(row);
    pads = new ScalePads(padEl, { tall, ...input() });
}
/** What the keyboard shows for chord `i` beside pads: its notes without the bass, or all of them where the bass has a part of its own and the comp strikes the whole chord. */
const heldNotes = i => {
    if (!shown.voicings[i]) return [];
    const { notes, upper } = shown.voicings[i];
    const { riff } = shown.progression.chords[i];
    return riff && shown.hits[i]?.some(hit => hit.part === 'all') ? notes : upper;
};
/** The scales to play over chord `i` (over the first with -1). */
const scalesOver = i => shown.progression.chords[Math.max(i, 0)]?.playScales ?? shown.progression.playScales ?? [];
/** Lights the pads of every note chord `i` names, its root in another color, even one its voicing leaves out (-1 for none), for a progression with `chordTones`. */
const lightPads = i => {
    if (shown.progression.chords.some(c => c.playScales)) pads?.setScales(scalesOver(i), { keep: true });
    if (!shown.progression.chordTones) return;
    if (i < 0) return pads?.setLit([]);
    const { symbol } = shown.progression.chords[i];
    pads?.setLit(chordPitchClasses(symbol), parseChord(symbol).root);
};
/** The chosen progression, in the chosen key, with sevenths as toggled. */
function currentProgression() {
    const chosen = PROGRESSIONS.find(p => p.id === progressionId);
    const base = phrases && chosen.phrases ? { ...chosen, ...chosen.phrases } : chosen;
    // The Key select names the first example's key; others written in another key (A
    // minor beside C major) move by the same interval.
    const firstKey = PROGRESSIONS[0].key ?? 'C';
    const target = transposeSymbol(base.key ?? 'C', firstKey, root);
    const swung = base.swing ? withSwing(base, swing ?? base.swing) : base;
    const colored = tensions ? swung : withoutTensions(swung);
    const moved = transposeProgression(sevenths ? withSevenths(colored) : colored, target);
    // A scale of its own steps has no written notes to go back to, only the nearest ones.
    const tuned = ownTuning ? moved : { ...moved, tuning: moved.tuning?.step ? { ...moved.tuning, nearest: true } : undefined };
    return tempo ? { ...tuned, tempo } : tuned;
}

function useProgression() {
    const progression = currentProgression();
    const parts = progressionSounds(progression);
    player.instrument = instrument({ ...parts.chords, part: 'chords' });
    player.melodyInstrument = instrument({ ...parts.melody, part: 'melody' });
    player.bassInstrument = parts.bass ? instrument(parts.bass) : null;
    player.lowInstrument = parts.low ? instrument(parts.low) : null;
    useEffects(progression);
    player.setProgression(progression);
    showProgression();
    pads?.setScales(scalesOver(-1));
    chordNotes = []; melodyNote = null; bassNote = null;
    light();
}

/** Makes a change that asks for something else to play: while playing, it plays from the top. */
function playAnew(change) {
    const wasPlaying = player.playing;
    change();
    useProgression();
    if (wasPlaying) player.start();
}

/** After a change in how the progression sounds: while playing, it goes on from the same place. */
function playOn() {
    if (!player.playing) { useProgression(); return; }
    player.swap(currentProgression());
    showProgression();
}

/** The chosen key, heard at once: what is sounding is struck again in it. */
function useKey(name) {
    root = name;
    playOn();
    if (!player.playing) return;
    chordNotes = []; melodyNote = null; bassNote = null;
    light();
    player.restrike();
}

const controls = document.getElementById('controls');
const phrasesSwitch = PROGRESSIONS.find(p => p.phrasesSwitch)?.phrasesSwitch;
const usePhrases = on => playAnew(() => { phrases = on; });
if (PROGRESSIONS.some(p => p.phrases) && !phrasesSwitch) {
    addChoice(controls, {
        options: [{ value: 'scales', label: 'Scales' }, { value: 'phrases', label: 'Phrases' }],
        value: 'scales',
        onChange: value => usePhrases(value === 'phrases'),
    });
}
// With a Timing control, the menu also has Custom, which it shows once a handle is
// dragged: the chosen example keeps playing, at the dragged timing.
const hasSwing = PROGRESSIONS.some(p => p.swing);
let exampleSelect = null;
if (PROGRESSIONS.length > 1) {
    exampleSelect = addSelect(controls, {
        label: 'Example',
        options: [...PROGRESSIONS.map(({ id, label }) => ({ value: id, label })),
            ...(hasSwing ? [{ value: 'custom', label: 'Custom' }] : [])],
        value: progressionId,
        onChange: id => {
            if (id === 'custom') return;
            playAnew(() => {
                progressionId = id;
                const { swing: timing } = PROGRESSIONS.find(p => p.id === id);
                if (!timing) return;
                swing = { ...timing };
                swingSplit?.set(swing.first, swing.second);
                swingVolumes.forEach((slider, i) => setRange(slider, Math.round(swing.loud[i] * 100)));
            });
        },
    });
}
if (movable) {
    addSelect(controls, {
        label: params.has('key') ? 'Key' : 'Root',
        options: keyNames.map(name => ({ value: name, label: name })),
        value: root,
        onChange: useKey,
    });
}
// The Timing control: one beat, with handles for where the two eighth notes of each pair
// fall (the first as much as a tenth of a beat ahead of it). Moving them while playing changes the timing at
// once, without restarting, and turns the Example menu to Custom. Where the examples set the
// loudness of the pair (`loud`), a slider for each note changes it the same way.
let swingSplit = null, swingVolumes = [];
function changeSwing(change) {
    swing = { ...swing, ...change };
    if (exampleSelect) exampleSelect.value = 'custom';
    playOn();
}
if (hasSwing) {
    swingSplit = addBeatSplit(controls, {
        label: 'Timing', first: swing.first, second: swing.second, early: 0.1,
        onChange: (first, second) => changeSwing({ first, second }),
    });
    if (swing.loud) {
        swingVolumes = ['Volume 1', 'Volume 2'].map((label, i) => addRange(controls, {
            label, min: 0, max: 100, step: 1, value: Math.round(swing.loud[i] * 100),
            onChange: v => changeSwing({ loud: swing.loud.map((x, k) => (k === i ? v / 100 : x)) }),
        }));
    }
}
if (tempo) {
    addRange(controls, {
        label: 'Tempo', min: 60, max: 280, step: 1, value: tempo,
        onChange: v => { tempo = v; player.setTempo(v); },
    });
}
if (params.has('backing')) {
    addCheckbox(controls, { label: 'Backing', checked: true, onChange: on => player.setBacking(on) });
}
if (phrasesSwitch) addCheckbox(controls, { label: phrasesSwitch, onChange: usePhrases });
// The chord scale over the sounding chord, named from the chord's root ("G altered").
let showScale = () => {};
if (PROGRESSIONS.some(p => p.chords.some(c => c.scale))) {
    const setScale = addReadout(controls, { label: 'Scale' });
    showScale = i => {
        const c = i >= 0 ? shown.progression.chords[i] : null;
        setScale(c?.scale ? `${c.scaleRoot ?? c.symbol.match(/^[A-G][♭♯]?/)[0]} ${c.scale}` : '');
    };
}
if (PROGRESSIONS.some(p => p.sevenths)) {
    addCheckbox(controls, {
        label: '7th',
        onChange: on => { sevenths = on; playOn(); },
    });
}
// A progression with `plain` chords (its chords without tensions) gets a Tensions
// checkbox, on by default; off, it plays the plain seventh chords.
if (PROGRESSIONS.some(p => p.plain)) {
    addCheckbox(controls, {
        label: 'Tensions', checked: true,
        onChange: on => { tensions = on; playOn(); },
    });
}
// A progression in a tuning of its own gets a switch for it, on by default; off, it plays the
// written notes in twelve-tone equal temperament.
if (PROGRESSIONS.some(p => p.tuning)) {
    addCheckbox(controls, {
        label: 'Own tuning', checked: true,
        onChange: on => { ownTuning = on; playOn(); },
    });
}
if (PROGRESSIONS.some(p => p.generate)) {
    addDivider(controls);
    addButtons(controls, { label: 'New line', onClick: () => {
        const base = PROGRESSIONS.find(p => p.id === progressionId);
        if (base.generate) playAnew(() => { base.melody = base.generate(); });
    } });
}
unwrap(controls);

useProgression();
wirePlayButton(document.getElementById('play'), player, startAudio);
