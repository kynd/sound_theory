import { SCALES, parseNote, rootMidi, scalePitchClasses } from './scales.js';

/**
 * Lines that sound together, as data: a short phrase and its transformed copies, and written
 * examples of two voices, rounds, and themes with their variations.
 *
 * Pure arithmetic: no Tone and no DOM. An example becomes a list of parts (`exampleParts`),
 * `{ color, notes: [{ at, beats, midi, row, wrapped }] }`, with times in beats from the start
 * of its loop. NoteLoop (sequence.js) plays the notes, and CounterpointView draws them.
 */

// ── A phrase and its copies ────────────────────────────────────────────────

/**
 * A phrase lies on a grid of `PHRASE_STEPS` eighth notes by `PHRASE_ROWS` steps of a scale
 * (0 is its root): `[{ at, len, step }]`, one note at a time.
 */
export const PHRASE_STEPS = 16;
export const PHRASE_ROWS = 8;
const STEP = 0.5;               // beats in one step of the grid

/** How far up or down a copy may be moved, in scale steps. */
export const MAX_SHIFT = 7;

/**
 * A copy says where a phrase is played again and how it is changed: `start` (grid steps from
 * the start of the loop), `shift` (scale steps up or down), `invert` (upside down, around the
 * middle of the grid, so it stays in the same place), `reverse` (from the end to the start), and
 * `stretch` (2 for twice as long, 0.5 for half).
 */
export function makeCopy(copy = {}) {
    return { start: 0, shift: 0, invert: false, reverse: false, stretch: 1, color: 0, ...copy };
}

/** The notes of a phrase as a copy plays them, in grid steps from the start of the copy. */
export function transformPhrase(phrase, { shift = 0, invert = false, reverse = false, stretch = 1 } = {}) {
    return phrase.map(({ at, len, step }) => ({
        at: (reverse ? PHRASE_STEPS - at - len : at) * stretch,
        len: len * stretch,
        step: (invert ? PHRASE_ROWS - 1 - step : step) + shift,
    })).sort((a, b) => a.at - b.at);
}

/** MIDI number of step `step` of a scale (0 is its root in `octave`), below the root and past the octave too. */
export function scaleStepMidi(scale, step, octave = 4) {
    const root = rootMidi(scale, octave), pcs = scalePitchClasses(scale), n = pcs.length;
    const above = ((pcs[((step % n) + n) % n] - root) % 12 + 12) % 12;
    return root + 12 * Math.floor(step / n) + above;
}

/** A phrase's copies as parts in a loop of `beats`: a copy that runs past the end goes on from the start. */
export function phraseParts(phrase, copies, beats, scale = SCALES[0]) {
    return copies.map(copy => ({
        color: copy.color,
        start: copy.start * STEP,
        beats: PHRASE_STEPS * copy.stretch * STEP,
        notes: transformPhrase(phrase, copy).map(({ at, len, step }) => {
            const time = (copy.start + at) * STEP;
            return { at: time % beats, beats: len * STEP, midi: scaleStepMidi(scale, step), row: step, wrapped: time >= beats };
        }),
    }));
}

// ── Written lines ──────────────────────────────────────────────────────────

/** A line written as "E4:1 F4:0.5 -:1" (a note and its beats, or a rest), from beat `at`. */
function line(text, at = 0) {
    const notes = [];
    for (const word of text.trim().split(/\s+/)) {
        const [name, beats] = [word.slice(0, word.indexOf(':')), Number(word.slice(word.indexOf(':') + 1))];
        if (name !== '-') {
            const { semitones, step } = parseNote(name.slice(0, -1)), octave = Number(name.at(-1));
            const midi = 12 * (octave + 1) + semitones;
            notes.push({ at, beats, midi, row: midi, position: step + 7 * octave });
        }
        at += beats;
    }
    return notes;
}

/** Notes of the same length: `even('C4 D4', 0.5)`. */
const even = (names, beats, at = 0) => line(names.trim().split(/\s+/).map(name => `${name}:${beats}`).join(' '), at);

/** Chords held one after another (`[symbol, notes]`, each for `beats`), and their symbols as labels. */
const chordNotes = (chords, beats) => chords.flatMap(([, notes], i) =>
    notes.map(midi => ({ at: i * beats, beats, midi, row: midi, velocity: 0.4 })));
const chordLabels = (chords, beats) => chords.map(([text], i) => ({ at: i * beats, beats, text }));

/** A chord's symbol and its notes: the bass and the triad over it. */
const C = ['C', [48, 55, 60, 64]], G = ['G', [43, 55, 59, 62]], AM = ['Am', [45, 57, 60, 64]],
    F = ['F', [41, 57, 60, 65]], EM = ['Em', [40, 55, 59, 64]];

const CONSONANT = [0, 3, 4, 7, 8, 9];   // semitones above the lower voice, within an octave

/**
 * The intervals between two lines, one label wherever either of them moves: `{ at, beats, text,
 * dissonant }`, the text a number of scale steps within an octave (3 for a third or a tenth, 8
 * for an octave). A fourth counts as dissonant, as it does over the lowest voice.
 */
export function intervalLabels(upper, lower) {
    const times = [...new Set([...upper, ...lower].map(n => n.at))].sort((a, b) => a - b);
    const sounding = (notes, at) => notes.find(n => at >= n.at - 1e-6 && at < n.at + n.beats - 1e-6);
    const end = Math.max(...upper.map(n => n.at + n.beats));
    return times.flatMap((at, i) => {
        const a = sounding(upper, at), b = sounding(lower, at);
        if (!a || !b) return [];
        const steps = a.position - b.position;
        return [{
            at, beats: (times[i + 1] ?? end) - at,
            text: String(steps === 0 ? 1 : steps % 7 === 0 ? 8 : steps % 7 + 1),
            dissonant: !CONSONANT.includes((a.midi - b.midi) % 12),
        }];
    });
}

/** Two voices, the lower secondary and the upper primary, with the intervals between them. */
function twoVoices(id, label, upper, lower) {
    return { id, label, tempo: 92, bar: 4, parts: [{ color: 'secondary', notes: lower }, { color: 'primary', notes: upper }],
        labels: intervalLabels(upper, lower), beats: Math.max(...lower.map(n => n.at + n.beats)) };
}

/** Six quarter notes and a half note. */
const moves = names => line(names.split(' ').map((name, i) => `${name}:${i < 6 ? 1 : 2}`).join(' '));
/** The lower voice the three ways of writing over a line share. */
const GIVEN_LINE = even('C3 E3 D3 G3 F3 E3 D3 C3', 2);

const TWO_VOICES = [
    twoVoices('parallel', 'Parallel', moves('E4 F4 G4 A4 G4 F4 E4'), moves('C3 D3 E3 F3 E3 D3 C3')),
    twoVoices('similar', 'Similar', moves('G4 B4 D5 F5 D5 B4 G4'), moves('C3 D3 G3 A3 G3 D3 C3')),
    twoVoices('contrary', 'Contrary', moves('E5 D5 C5 A4 C5 D5 E5'), moves('C3 D3 E3 F3 E3 D3 C3')),
    twoVoices('oblique', 'Oblique', moves('G4 A4 C5 A4 G4 F4 E4'), line('C3:8')),
    twoVoices('note-against-note', 'Note against note', even('E4 G4 F4 E4 A4 C5 B4 C5', 2), GIVEN_LINE),
    twoVoices('passing-notes', 'Passing notes', line('E4:1 F4:1 G4:1 E4:1 F4:1 D4:1 E4:1 G4:1 A4:1 B4:1 C5:1 G4:1 B4:2 C5:2'), GIVEN_LINE),
    twoVoices('suspensions', 'Suspensions', line('G4:5 F4:2 E4:2 D4:2 C4:2 B3:1 C4:2'), GIVEN_LINE),
];

/**
 * The round known in Japan as 「かえるの合唱」, a German folk tune, for four voices entering two
 * bars apart. Every other voice is an octave higher, to tell them apart.
 */
const FROG_SONG = `C4:1 D4:1 E4:1 F4:1 E4:1 D4:1 C4:1 -:1 E4:1 F4:1 G4:1 A4:1 G4:1 F4:1 E4:1 -:1
    C4:1 -:1 C4:1 -:1 C4:1 -:1 C4:1 -:1
    C4:0.5 C4:0.5 D4:0.5 D4:0.5 E4:0.5 E4:0.5 F4:0.5 F4:0.5 E4:1 D4:1 C4:1 -:1`;
const ROUND = {
    id: 'round', label: 'Round', tempo: 132, beats: 32, bar: 4,
    parts: ['primary', 'secondary', 'third', 'fourth'].map((color, voice) => ({ color, notes: line(FROG_SONG, voice * 8).map(n => {
        const midi = n.midi + 12 * (voice % 2);
        return { ...n, at: n.at % 32, wrapped: n.at >= 32, midi, row: midi };
    }) })),
};

// The opening of Bach's Invention No. 1 in C (BWV 772), without its ornaments. Pink is the motif,
// secondary the motif upside down, third its first four notes at half speed, fourth the rest.
const INVENTION = {
    id: 'invention', label: 'Invention', tempo: 66, beats: 16, bar: 4,
    parts: [
        { color: 'fourth', notes: [
            ...even('G4 C5 B4 C5', 0.5, 2), ...even('D5', 0.25, 4), ...even('D5 G5 F5 G5', 0.5, 6), ...even('E5', 0.25, 8),
            ...even('G3 G2', 0.5, 4), ...even('C4', 0.5, 8), ...even('C4', 0.5, 12), ...line('B3:0.5 C4:1', 14.5),
            ...even('G5', 0.25, 10), ...even('E5', 0.25, 12), ...even('C5', 0.25, 14),
        ] },
        { color: 'primary', notes: [
            ...even('C4 D4 E4 F4 D4 E4 C4', 0.25, 0.25), ...even('C3 D3 E3 F3 D3 E3 C3', 0.25, 2.25),
            ...even('G4 A4 B4 C5 A4 B4 G4', 0.25, 4.25), ...even('G3 A3 B3 C4 A3 B3 G3', 0.25, 6.25),
        ] },
        { color: 'secondary', notes: [
            ...even('A5 G5 F5 E5 G5 F5 A5', 0.25, 8.25), ...even('F5 E5 D5 C5 E5 D5 F5', 0.25, 10.25),
            ...even('D5 C5 B4 A4 C5 B4 D5', 0.25, 12.25), ...even('B4 A4 G4 F♯4 A4 G4 B4', 0.25, 14.25),
        ] },
        { color: 'third', notes: [
            ...even('B3 C4 D4 E4', 0.5, 8.5), ...even('G3 A3 B3', 0.5, 10.5), ...even('E3 F♯3 G3 A3', 0.5, 12.5),
        ] },
    ],
};

/** Beethoven's four notes: three eighths after a rest, and a long one a bar later. */
const knock = (at, short, long, beats) => [...even(`${short} ${short} ${short}`, 0.5, at + 0.5), ...line(`${long}:${beats}`, at + 2)];
// From the first movement of the Fifth Symphony, simplified: the opening, the strings passing
// the four notes on, and the horn call before the second theme, which stretches them.
const BEETHOVEN = {
    id: 'four-notes', label: 'Four notes', tempo: 176, beats: 36, bar: 2,
    labels: [{ at: 0, beats: 12, text: 'Opening' }, { at: 12, beats: 16, text: 'Passed around' }, { at: 28, beats: 8, text: 'Horn call' }],
    parts: [
        { color: 'primary', notes: [...knock(0, 'G4', 'E♭4', 4), ...knock(6, 'F4', 'D4', 4)] },
        { color: 'secondary', notes: [...knock(12, 'G4', 'E♭4', 6), ...knock(20, 'G4', 'D4', 6)] },
        { color: 'third', notes: [...knock(14, 'A♭4', 'G4', 4), ...knock(22, 'A♭4', 'G4', 4)] },
        { color: 'fourth', notes: [...knock(16, 'E♭5', 'C5', 2), ...knock(24, 'F5', 'D5', 2)] },
        { color: 'primary', notes: [...knock(28, 'B♭3', 'E♭4', 2), ...even('F4 B♭3', 2, 32)] },
    ],
};

// The figure of Paganini's Caprice No. 24, and the same five notes upside down, in major, and
// slower, as Rachmaninoff turned them in his Rhapsody (there in D♭ major).
const UPSIDE_DOWN = {
    id: 'upside-down', label: 'Upside down', tempo: 84, beats: 16, bar: 2,
    labels: [{ at: 0, beats: 8, text: 'Figure' }, { at: 8, beats: 8, text: 'Upside down, slower' }],
    parts: [
        { color: 'secondary', notes: [[0, 2, [45, 52, 60]], [2, 2, [40, 52, 56]], [4, 2, [45, 52, 60]], [6, 2, [40, 52, 56]], [8, 4, [45, 52, 57, 61]], [12, 4, [50, 57, 62, 66]]]
            .flatMap(([at, beats, notes]) => notes.map(midi => ({ at, beats, midi, row: midi, velocity: 0.4 }))) },
        { color: 'primary', notes: [0, 4].flatMap(at => line('A5:1 A5:0.25 C6:0.25 B5:0.25 A5:0.25 E5:1 E5:0.25 G♯5:0.25 F♯5:0.25 E5:0.25', at)) },
        { color: 'third', notes: line('E5:1 C♯5:1 D5:1 E5:1 A5:4', 8) },
    ],
};

/**
 * The motif of all the hooks below: a note twice, a jump up and back, and two notes stepping down
 * (E–E–G–E–D–C). `sung` puts six notes in its rhythm, one bar for each group of `bars`.
 */
const MOTIF_BEATS = [0.5, 0.5, 0.75, 0.25, 0.5, 1.25];
const sung = (bars, beats = MOTIF_BEATS, from = 0) =>
    bars.flatMap((bar, i) => line(bar.split(' ').map((name, k) => `${name}:${beats[k]}`).join(' '), 4 * i + from));

/** A hook over four bars of chords, written for the pages. Its parts are over the chords, in order. */
const hook = (id, label, chords, parts) => ({ id, label, tempo: 112, beats: 16, bar: 4, labels: chordLabels(chords, 4),
    parts: [{ color: 'secondary', notes: chordNotes(chords, 4) }, ...parts] });
const HOOKS = [
    // The same start in every bar (primary), and an ending that changes (third).
    hook('hook-ending', 'New ending', [C, G, AM, F], [
        { color: 'primary', notes: sung(Array(4).fill('E5 E5 G5 E5')) },
        { color: 'third', notes: sung(['D5 C5', 'C5 D5', 'G5 A5', 'D5 A4'], MOTIF_BEATS.slice(4), 2) },
    ]),
    // The low notes of the motif move a step to fit each chord, and its G stays.
    hook('hook-chords', 'New chords', [AM, F, C, G], [
        { color: 'primary', notes: sung(['E5 E5 G5 E5 D5 C5', 'F5 F5 G5 F5 D5 C5', 'E5 E5 G5 E5 D5 C5', 'D5 D5 G5 D5 C5 B4']) },
    ]),
    hook('hook-rhythm', 'Same rhythm', [C, AM, F, G], [
        { color: 'primary', notes: sung(['E5 E5 G5 E5 D5 C5', 'C5 C5 E5 D5 C5 A4', 'A4 A4 C5 D5 C5 A4', 'B4 B4 D5 C5 B4 D5']) },
    ]),
    hook('hook-sequence', 'Sequence', [AM, G, F, EM], [
        { color: 'primary', notes: sung(['E5 E5 G5 E5 D5 C5', 'D5 D5 F5 D5 C5 B4', 'C5 C5 E5 C5 B4 A4', 'B4 B4 D5 B4 A4 G4']) },
    ]),
];

// The same four ways with richer chords, written for the pages too. A chord is `[beats, symbol, bass, notes]`,
// the notes without their root, since a bass plays it.
const Fmaj9 = ['Fmaj9', 41, [57, 60, 64, 67]], E7s9 = ['E7(♯9)', 40, [56, 59, 62, 67]], Am9 = ['Am9', 45, [55, 59, 60, 64]],
    Gm9 = ['Gm9', 43, [53, 57, 58, 62]], C13 = ['C13', 36, [52, 57, 58, 62]], Dm9 = ['Dm9', 38, [53, 57, 60, 64]],
    G13 = ['G13', 43, [53, 57, 59, 64]], Em7 = ['Em7', 40, [55, 59, 62]], A7b9 = ['A7(♭9)', 45, [55, 58, 61, 64]],
    D13 = ['D13', 38, [54, 59, 60, 64]], Fm69 = ['Fm6/9', 41, [55, 56, 60, 62]], Am7 = ['Am7', 45, [55, 60, 64]],
    D9 = ['D9', 38, [54, 60, 64]], Gm7 = ['Gm7', 43, [53, 58, 62]], C9 = ['C9', 36, [52, 58, 62]], E7alt = ['E7alt', 40, [56, 60, 62, 67]];
const over = (...chords) => { let at = 0; return chords.map(([beats, chord]) => { const c = { at, beats, chord }; at += beats; return c; }); };
const jazzHook = (id, label, chords, melody) => ({ id, label, beats: 16, bar: 4, chords, melody, labels: chords.map(({ at, beats, chord }) => ({ at, beats, text: chord[0] })) });
// The same motif, starting off the beat and reaching its last note a sixteenth ahead of the fourth beat.
const LATE_BEATS = [0.5, 0.5, 0.75, 0.25, 0.25, 1];
const late = bars => sung(bars, LATE_BEATS, 0.5);
export const JAZZ_HOOKS = [
    // The same start in every bar, a new color over each chord, and an ending that changes.
    jazzHook('hook-ending', 'New ending', over([4, Fmaj9], [4, E7s9], [4, Am9], [2, Gm9], [2, C13]), [
        { color: 'primary', notes: late(Array(4).fill('E5 E5 G5 E5')) },
        { color: 'third', notes: sung(['D5 C5', 'D5 B4', 'G5 A5', 'D5 A4'], LATE_BEATS.slice(4), 2.5) },
    ]),
    // Each chord moves only a few notes, by step.
    jazzHook('hook-chords', 'New chords', over([4, Dm9], [4, G13], [4, Em7], [4, A7b9]), [
        { color: 'primary', notes: late(['E5 E5 G5 E5 D5 C5', 'E5 E5 G5 E5 D5 B4', 'D5 D5 G5 D5 C5 B4', 'E5 E5 G5 E5 D5 C♯5']) },
    ]),
    jazzHook('hook-rhythm', 'Same rhythm', over([4, Am9], [4, D13], [4, Fmaj9], [4, Fm69]), [
        { color: 'primary', notes: late(['E5 E5 G5 E5 D5 C5', 'B4 B4 D5 E5 F♯5 E5', 'G5 G5 E5 D5 C5 A4', 'D5 D5 F5 D5 C5 A♭4']) },
    ]),
    // The motif a bar at a time, each a step lower.
    jazzHook('hook-sequence', 'Sequence', over([2, Am7], [2, D9], [2, Gm7], [2, C9], [4, Fmaj9], [4, E7alt]), [
        { color: 'primary', notes: late(['E5 E5 G5 E5 D5 C5', 'D5 D5 F5 D5 C5 B♭4', 'C5 C5 E5 C5 B♭4 A4', 'B♭4 B♭4 D5 B♭4 A4 G♯4']) },
    ]),
];

/**
 * Bands that play JAZZ_HOOKS: an instrument and a loudness for the melody, the chords, the bass,
 * and the drums, and what the last three play in a bar. `comp` is `[at, beats]`, `bass` is
 * `[at, beats, semitones above the root]`, and `kit` gives a piece of the kit (see DRUM_NOTES)
 * its beats and loudness. `swing` delays every second sixteenth, in beats.
 */
export const BANDS = {
    soul: { tempo: 84, swing: 0.07, reverb: 0.18,
        sounds: { melody: ['vibraphone', 0.85], chords: ['epiano', 0.7], bass: ['bass', 0.7], drums: ['drums', 0.8] },
        comp: [[0, 1.5], [2.5, 1.25]], bass: [[0, 0.75, 0], [1.75, 0.25, 0], [2.5, 0.75, 0], [3.5, 0.4, 7]],
        kit: { kick: [[0, 0.7], [1.75, 0.4], [2.5, 0.6]], rim: [[1, 0.5], [3, 0.5]], hat: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 3.75].map((at, i) => [at, i % 2 ? 0.16 : 0.28]) } },
    city: { tempo: 106, swing: 0, reverb: 0.14,
        sounds: { melody: ['synth-lead', 0.85], chords: ['epiano-bright', 0.24], bass: ['synth-bass', 0.6], drums: ['drums', 0.75] },
        comp: [[0, 0.4], [0.75, 0.6], [2.5, 0.4], [3.25, 0.5]], bass: [[0, 0.4, 0], [0.75, 0.2, 12], [1.5, 0.4, 0], [2.5, 0.4, 0], [3, 0.2, 12], [3.5, 0.4, 7]],
        kit: { kick: [[0, 0.75], [1.5, 0.45], [2, 0.65]], snare: [[1, 0.4], [3, 0.4]], hat: [0, 0.25, 0.5, 1, 1.25, 1.5, 2, 2.25, 2.5, 3, 3.25].map((at, i) => [at, i % 3 ? 0.14 : 0.3]), open: [[3.5, 0.2]] } },
    bossa: { tempo: 126, swing: 0, reverb: 0.2,
        sounds: { melody: ['clarinet', 1], chords: ['guitar-nylon', 0.28], bass: ['contrabass', 0.75], drums: ['hand-drums', 0.65] },
        comp: [[0, 0.9], [1.5, 0.9], [3, 0.5]], bass: [[0, 1.4, 0], [1.5, 0.45, 7], [2, 1.4, 0], [3.5, 0.45, 7]],
        kit: { kick: [[0, 0.5], [2, 0.4]], rim: [[0, 0.35], [1.5, 0.35], [3, 0.35]], hat: [0.5, 1, 2.5, 3.5].map(at => [at, 0.2]) } },
};

/** One of JAZZ_HOOKS played by a band: parts as `exampleParts` gives them, each with its `instrument` id, the drums not `drawn`. */
export function bandParts({ beats, bar, chords, melody }, { swing, sounds, comp, bass, kit }, drumNotes) {
    const late = at => (Math.abs((at * 4) % 2 - 1) < 1e-6 ? at + swing : at);
    const bars = Array.from({ length: beats / bar }, (_, i) => i * bar);
    const chordAt = at => chords.find(c => at >= c.at && at < c.at + c.beats).chord;
    const part = (role, color, notes) => ({ color, instrument: sounds[role][0], drawn: role !== 'drums', notes: notes.map(n => ({ row: n.midi, ...n, at: late(n.at), velocity: (n.velocity ?? 1) * sounds[role][1] })) });
    return [
        part('drums', 'fourth', bars.flatMap(from => Object.entries(kit).flatMap(([piece, hits]) => hits.map(([at, velocity]) => ({ at: from + at, beats: 0.1, midi: drumNotes[piece], velocity }))))),
        part('bass', 'fourth', bars.flatMap(from => bass.map(([at, length, up]) => {
            const root = chordAt(from + at)[1];
            return { at: from + at, beats: length, midi: root + up };
        }))),
        part('chords', 'secondary', bars.flatMap(from => comp.flatMap(([at, length]) => chordAt(from + at)[2].map(midi => ({ at: from + at, beats: length, midi }))))),
        ...melody.map(({ color, notes }) => part('melody', color, notes)),
    ];
}

/** The phrase the examples transform, which also fits its own copies (E–F–E–A, C–B–G–C). */
export const PHRASE = [[0, 3, 2], [3, 1, 3], [4, 2, 2], [6, 2, 5], [8, 2, 7], [10, 1, 6], [11, 1, 4], [12, 4, 0]]
    .map(([at, len, step]) => ({ at, len, step }));

/** An example made of the phrase and its copies, in a loop of four bars unless `beats` says otherwise. */
const copied = (id, label, copies, beats = 16) =>
    ({ id, label, tempo: 100, beats, bar: 4, phrase: PHRASE, copies: copies.map((copy, color) => makeCopy({ color, ...copy })) });
const AFTER = PHRASE_STEPS;     // right after the phrase

/** The phrase, then one change of it, so the two can be compared. */
const TRANSFORMATIONS = [
    copied('imitation', 'Imitation', [{}, { start: AFTER, shift: -7 }]),
    copied('transposition', 'Transposition', [{}, { start: AFTER, shift: 1 }]),
    copied('inversion', 'Inversion', [{}, { start: AFTER, invert: true }]),
    copied('retrograde', 'Retrograde', [{}, { start: AFTER, reverse: true }]),
    copied('retrograde-inversion', 'Retrograde inversion', [{}, { start: AFTER, invert: true, reverse: true }]),
    copied('augmentation', 'Augmentation', [{}, { start: AFTER, stretch: 2 }], 24),
    copied('diminution', 'Diminution', [{}, { start: AFTER, stretch: 0.5 }, { start: AFTER + 8, stretch: 0.5, color: 1 }]),
];

/** The phrase and its copies at the same time. The playground starts from these too. */
export const CANONS = [
    copied('canon', 'Canon', [{}, { start: 8, shift: -7 }, { start: AFTER, color: 0 }, { start: AFTER + 8, shift: -7, color: 1 }]),
    copied('mirror', 'Mirror', [{}, { shift: -7, invert: true }, { start: AFTER, shift: -7, invert: true, reverse: true }, { start: AFTER, reverse: true }]),
    copied('crab', 'Crab', [{}, { shift: -7, reverse: true }, { start: AFTER, reverse: true, color: 0 }, { start: AFTER, shift: -7, color: 1 }]),
    copied('two-speeds', 'Two speeds', [{}, { start: AFTER, color: 0 }, { shift: -7, stretch: 2, color: 1 }]),
];

export const COUNTERPOINT_EXAMPLES = [
    ...TWO_VOICES, ROUND, ...TRANSFORMATIONS, ...CANONS, INVENTION, BEETHOVEN, UPSIDE_DOWN, ...HOOKS,
];

/** An example's parts: as written, or its phrase and copies in C major. */
export function exampleParts({ parts, phrase, copies, beats }) {
    return parts ?? phraseParts(phrase, copies, beats);
}
