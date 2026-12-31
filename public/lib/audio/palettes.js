import { inflect, LIVE_DRUMS, PROGRESSION_SETS } from './chords.js';
import { DRUM_NOTES } from './instruments.js';
import { DRUM_TRACKS } from './rhythm.js';
import { CITY_GROOVE, GROOVES, STYLE_GROOVES, groovePattern } from './grooves.js';
import { findPercussion } from './percussion.js';

/**
 * Other sounds for the progressions of chords.js: a palette changes what plays a progression,
 * and sometimes how a note is played (a singer slides), but not its chords, notes, or rhythm.
 * Each is a function from a progression to the fields that replace its own. The progression demo
 * takes one by name (`?palette=`).
 *
 * The instruments are the modeled ones of the synthesizer pages (MODELED_INSTRUMENTS) and the
 * effects those of Transforming Sound, where they bring out what a section is about.
 */

const ROOM = { reverb: { decay: 2.5, mix: 0.22 } };
const HALL = { reverb: { decay: 4, mix: 0.3 } };

/**
 * A quiet bar of four on the hi-hat, as a drummer's ride: louder on 2 and 4, with a swung note
 * ahead of 1 and 3 (`skip`) unless the line over it is in even eighths.
 */
const ride = skip => ({
    id: 'ride', label: 'Ride', stepsPerBeat: 3, groups: [3, 3, 3, 3], tempo: 120,
    tracks: [{ ...DRUM_TRACKS.find(t => t.id === 'hat'), gain: 1.4, steps: [0.6, 0, 0, 1, 0, skip, 0.6, 0, 0, 1, 0, skip] }],
});
const rideUnder = p => ride(p.id === 'so-what' ? 0 : 0.45);

/** Each note with a singer's inflections: `how(note)` gives a `scoop`, `vibrato`, or `fall`. */
const sung = (melody, how) => melody?.map(note => (note.midi === null || note.contour ? note : inflect({ ...note, ...how(note) })));

/**
 * Jazz-funk of the 1970s. Two beats of the progression count as one, so its eighth notes are
 * sixteenths, the second of each pair at `LATE` of a beat: a light swing that every part shares.
 * `at(k)` is where sixteenth `k` falls, in beats.
 */
const LATE = 0.6, FUNK_TEMPO = 168;
const at = k => Math.floor(k / 2) + (k % 2 ? LATE : 0);
/** `[[sixteenth, how many it lasts, what], …]` over four beats, as the `[what, beats]` list of a comp or a riff. */
const onSixteenths = hits => hits.flatMap(([k, lasts, what], i) => {
    const end = at(hits[i + 1]?.[0] ?? 8), stop = Math.min(end, at(k + lasts));
    const lead = i === 0 && k > 0 ? [[null, at(k)]] : [];
    return [...lead, [what, stop - at(k)], ...(end - stop > 1e-6 ? [[null, end - stop]] : [])];
});
/** Two bars of cymbals, a slot to a sixteenth: digits are loudness (9 the loudest), dots rests. */
const FUNK_CYMBALS = {
    id: 'jazz-funk', label: 'Jazz-funk', stepsPerBeat: 5, groups: [5, 5, 5, 5, 5, 5, 5, 5], tempo: FUNK_TEMPO,
    tracks: Object.entries({ hat: '7364736473647.64', open: '.............5..' }).map(([id, hits]) => ({
        id, label: id, midi: DRUM_NOTES[id], gain: { hat: 0.65, open: 0.5 }[id],
        steps: Array.from({ length: 40 }, (_, step) => { const k = [...hits].findIndex((c, i) => c !== '.' && Math.round(5 * at(i)) === step); return k < 0 ? 0 : hits[k] / 9; }),
    })),
};
// The bass keeps to the root, its octave, and its fifth, which fit every chord.
const FUNK_BASS = [[[0, 2, 0], [3, 1, 0], [5, 1, 12], [6, 1, 7], [7, 1, 0]], [[0, 1, 0], [1, 1, 0], [3, 2, 7], [6, 1, 12], [7, 1, 7]]].map(onSixteenths);
/**
 * A progression in that groove: `dress(chord, i)` gives the fields to change on a chord. The
 * line comes laid back; here it sits just behind the beat, with the swing of the rest.
 */
const inGroove = (p, dress) => {
    // A pass that varies may bring a new melody alone.
    const played = ({ chords, melody }) => ({
        ...(chords ? { chords: chords.map((chord, i) => ({ ...chord, ...dress(chord, i) })) } : {}),
        melody: melody.map(note => ({ ...note, offset: 0.04 })),
    });
    return { ...played(p), ...(p.vary ? { vary: () => played(p.vary()) } : {}), tempo: FUNK_TEMPO };
};
/** Which of two patterns a chord takes: one, then the other, but always the one with a hit on the beat when it is short. */
const turn = (chord, i) => (chord.beats < 4 ? 0 : i % 2);
/** A progression as a funk band plays it: `comps`, two patterns for the chords in turn, and the rest as in a palette. */
const funk = (p, { comps, ...fields }) => {
    // A root above B♭2 goes down an octave, to stay clear of the chords.
    const low = (riff, root) => riff.map(([semitones, beats]) => [semitones === null ? null : semitones - (root > 46 ? 12 : 0), beats]);
    return { ...inGroove(p, (chord, i) => ({ riff: low(FUNK_BASS[turn(chord, i)], chord.notes[0]), comp: comps[turn(chord, i)] })), riff: FUNK_BASS[0],
        drums: FUNK_CYMBALS, drumEffects: { reverb: { decay: 0.7, mix: 0.1 } }, ...fields };
};
const CLAVINET = [[[0, 1, 'upper'], [2, 1, 'upper'], [3, 1, 'upper'], [5, 1, 'upper'], [7, 1, 'upper']], [[1, 1, 'upper'], [3, 1, 'upper'], [4, 1, 'upper'], [6, 1, 'upper'], [7, 1, 'upper']]].map(onSixteenths);
/** Two hits to a chord, on `part` of it (see compHits). */
const twoHits = part => [[[0, 3, part], [5, 2, part]], [[1, 2, part], [5, 3, part]]].map(onSixteenths);
const RHODES = twoHits('upper'), WHOLE = twoHits('all');
const WAH = { autowah: { base: 260, octaves: 3.5, mix: 0.75 }, reverb: { decay: 0.9, mix: 0.08 } };
const PLATE = { reverb: { decay: 1.8, mix: 0.16 } };

/**
 * The halo lead, with its echo a beat late, over chords on one instrument and nothing else: the
 * funk band's tempo and swing, two hits to a chord. `up` moves the chords by semitones.
 */
const haloOver = (chords, level, chordEffects, up = 0) => p => ({
    ...inGroove(p, (chord, i) => ({ notes: chord.notes.map(n => n + up), comp: WHOLE[turn(chord, i)] })),
    sounds: { chords, melody: 'halo', levels: { chords: level, melody: -5 } }, chordEffects,
    melodyEffects: { delay: { time: 60 / FUNK_TEMPO, feedback: 0.3, mix: 0.18 }, ...HALL } });

/** Another instrument for the melody alone, over the progression's own chords and bass. */
const lead = (melody, level, melodyEffects = ROOM) => p => ({ sounds: { ...p.sounds, melody, levels: { ...p.sounds?.levels, melody: level } }, melodyEffects });

/** A drum pattern with some of its pieces at other levels (`{ hat: 0.3 }`), as kits differ in what stands out. */
const mixed = (drums, gains) => ({ ...drums, tracks: drums.tracks.map(t => ({ ...t, gain: (gains[t.id] ?? 1) * (t.gain ?? 1) })) });

/** A drum pattern whose tracks are handed around a kit: `deal[id](velocity, n)` names the piece that takes a track's hit `n`, or is false to leave it out. */
const dealt = (drums, deal) => {
    const tracks = {};
    for (const t of drums.tracks) {
        let n = 0;
        t.steps.forEach((velocity, i) => {
            const id = velocity ? deal[t.id]?.(velocity, n++) ?? t.id : t.id;
            if (!id) return;
            tracks[id] ??= { ...t, id, midi: DRUM_NOTES[id], steps: t.steps.map(() => 0) };
            if (velocity) tracks[id].steps[i] = velocity;
        });
    }
    return { ...drums, tracks: Object.values(tracks) };
};

/** The same instruments over drums from another kit, its pieces mixed to sit under them. */
const overKit = (kit, gains) => p => ({ drums: mixed(p.drums, gains), sounds: { ...p.sounds, drums: kit }, drumEffects: { reverb: { decay: 0.9, mix: 0.1 } } });

/**
 * What some styles of Rhythm Patterns play instead, by the id of the backing: the drums of
 * STYLE_GROOVES on `percussion.js`, where it has them, and other instruments.
 */
const MACHINE_DRUMS = { compressor: { threshold: -20, ratio: 4 }, distortion: { drive: 0.2, mix: 0.2 }, reverb: { decay: 0.5, mix: 0.05 } };
const HAND_ROOM = { compressor: { threshold: -20, ratio: 3 }, reverb: { decay: 1, mix: 0.12 } };
const SMALL_ROOM = { reverb: { decay: 1.2, mix: 0.12 } };
const CHORUS = { rate: 0.8, depth: 0.5, mix: 0.35 };
/** The notes above the bass moved by `semitones`. */
const raised = (p, semitones) => p.chords.map(c => ({ ...c, notes: c.notes.map((n, i) => (i ? n + semitones : n)) }));
const STYLE_BANDS = {
    // The drums, here and in ska: their own chords and bass stay. The funk bass is doubled an octave below.
    funk: () => ({ bassDouble: -12 }),
    ska: () => ({}),
    // The piano's figure in octaves.
    salsa: p => ({ sounds: { chords: 'piano', melody: 'contrabass' }, chords: p.chords.map(c => ({ ...c, notes: [...c.notes, c.notes[1] + 12] })), chordEffects: SMALL_ROOM, drumEffects: HAND_ROOM }),
    reggaeton: p => ({ sounds: { chords: 'pizzicato', bass: 'sub-808' }, chords: raised(p, 12), chordEffects: { reverb: { decay: 1.6, mix: 0.2 } }, drumEffects: MACHINE_DRUMS }),
    // A marimba, and the synth bass an octave lower; the drums stay.
    'twelve-eight': p => ({ sounds: { chords: 'marimba' }, chordEffects: SMALL_ROOM,
        chords: p.chords.map(c => ({ ...c, notes: [c.notes[0] - 12, ...c.notes.slice(1)] })) }),
    // Its own chords stay.
    trap: () => ({ sounds: { melody: 'sub-808' }, drumEffects: MACHINE_DRUMS }),
};
/** How loud each band's parts and drums are, in decibels, from measured loudness, so that the bands match. */
const STYLE_LEVELS = {
    ska: { levels: { chords: 1.5, bass: 1.5 }, drums: 1.5 },
    salsa: { levels: { melody: 3 } },
    reggaeton: { levels: { bass: -3 }, drums: -1 },
    'twelve-eight': { levels: { bass: 3 } },
};

/** What makes the `dusty` drums as loud as the kit's own (measured). */
const DUSTY = { kick: 0.85, snare: 0.5 };

/**
 * How far from its place a bass player puts a note, in milliseconds (negative is early), by where
 * in the bar it falls: `s` in beats. Lines not named here (reggae, the tumbao, and the machines of house and techno) stay on the grid.
 */
const BASS_FEEL = {
    // Straight and driving: the eighths between the beats lean forward.
    roots: s => (s % 1 ? -6 : 0),
    // Relaxed after the downbeat, with pickups that catch up on the way to the next one.
    simple: s => (s === 0 ? 0 : s < 2 ? 14 : 7),
    country: s => (s % 2 ? -8 : -3),
    // Behind the beat between the beats, but early into the next root.
    soul: s => (s % 1 === 0 ? 4 : s >= 3.5 ? -6 : 14),
    disco: s => (s % 1 === 0 ? 0 : s % 0.5 ? 12 : 7),
    // On the one exactly, and the sixteenths late.
    funk: s => (s === 0 ? 0 : s % 0.5 ? 16 : 8),
    // On the beat, with the sixteenths a touch late.
    city: s => (s % 0.5 ? 10 : s % 1 ? 6 : 0),
    riff: s => (s === 0 ? 4 : 12),
    boogie: s => (s % 1 ? 10 : 4),
};
/** Something in a table by a bass line's id, or by the part before the hyphen. */
const forLine = (table, id) => table[id] ?? table[id.split('-')[0]];
/** A melody with its notes moved by `feel(place in the bar)` milliseconds. */
const placed = ({ melody, tempo }, feel) => {
    let at = 0;
    return melody.map(note => {
        const s = Math.round((at % 4) * 1000) / 1000;
        at += note.beats;
        return note.midi === null ? note : { ...note, offset: feel(s) * tempo / 60000 };
    });
};
/** A melody that rests at some places in every two bars, in beats. */
const resting = (melody, places) => {
    let at = 0;
    return melody.map(note => { const rest = places.includes(at % 8); at += note.beats; return rest ? { midi: null, beats: note.beats } : note; });
};
/** The drums a style has on Rhythm Patterns, and a groove for `percussion` beside the drum kit. */
const styleDrums = id => { const { drums, drumEffects } = PROGRESSION_SETS.styles.find(p => p.id === id); return { drums, drumEffects }; };
const onRack = groove => { const pattern = groovePattern(groove); return { ...pattern, tracks: pattern.tracks.map(t => ({ ...t, kit: 'percussion' })) }; };
const without = (groove, ...sounds) => ({ ...groove, rows: groove.rows.filter(r => !sounds.includes(r.sound)) });
/** Funk's drums with the hi-hat closed all the way, without the open one at the end of each bar. */
const closedHat = groove => ({ ...groove, rows: without(groove, 'hat-open').rows.map(r => (r.sound !== 'hat' ? r
    : { ...r, hits: [...r.hits, ...[3.5, 7.5].map(at => ({ at, v: r.hits.find(hit => hit.at === 0.5).v }))].sort((a, b) => a.at - b.at) })) });
/** Drums with no effects, a little louder to make up for the compressor. */
const dryDrums = p => ({ drums: { ...p.drums, tracks: p.drums.tracks.map(t => ({ ...t, gain: 1.25 * (t.gain ?? 1) })) }, drumEffects: undefined });
const machine = id => ({ drums: onRack(without(GROOVES.find(g => g.id === id), 'block-high')), drumEffects: MACHINE_DRUMS });
/** The instrument on the chords, how loud it is (measured, against the first one of the page), and what else changes, by bass line. */
const BASS_BANDS = {
    roots: p => ({ on: 'pad', level: 5, chordEffects: { chorus: CHORUS, ...HALL }, ...styleDrums('rock') }),
    // One long chord a bar on strings, with a slow, slight vibrato over the players' own.
    simple: p => ({ on: 'string-section', level: -6.5, comp: [['upper', 4]], chordEffects: { vibrato: { rate: 3, depth: 0.12, mix: 1 }, ...HALL }, ...dryDrums(p) }),
    country: p => ({ on: 'piano', level: -2, chordEffects: SMALL_ROOM, ...dryDrums(p) }),
    soul: p => ({ on: 'reed-piano', level: 4, chordEffects: SMALL_ROOM, ...styleDrums('motown') }),
    disco: p => ({ on: 'reed-piano', level: 1.5, chordEffects: { chorus: CHORUS, ...SMALL_ROOM }, ...styleDrums('disco') }),
    funk: p => ({ on: 'clavinet', level: -9, chordEffects: WAH, drums: onRack(closedHat(STYLE_GROOVES.funk)), drumEffects: LIVE_DRUMS }),
    city: () => ({ on: 'digital-piano', level: -5, chordEffects: { chorus: CHORUS, ...SMALL_ROOM }, drums: onRack(CITY_GROOVE), drumEffects: LIVE_DRUMS }),
    // A riff whose every second bar keeps only its first and last notes. The organ leaves room there too: a chord of two
    // bars rests in the second, and the second of two one-bar chords is held for half of it.
    riff: p => ({ on: 'organ-synth', level: -4, comp: [['upper', 4], [null, 4]],
        chords: p.chords.map((c, i) => (c.beats === 4 && i % 2 ? { ...c, comp: [['upper', 2], [null, 2]] } : c)), line: resting(p.melody, [5.5, 6]), chordEffects: { chorus: CHORUS, ...SMALL_ROOM }, ...styleDrums('rock') }),
    'space-reggae': p => ({ on: 'piano', level: 0, ...PALETTES.dub(p) }),
    'space-tumbao': p => ({ level: 0, ...STYLE_BANDS.salsa(p), drums: onRack(STYLE_GROOVES.salsa), on: 'piano' }),
    house: p => ({ ...STABS, ...machine('house') }),
    techno: p => ({ ...STABS, ...machine('techno') }),
    acid: p => ({ ...STABS, ...machine('techno') }),
    // Short chords just before beats 2, 3, and 4, between the bass's strong notes, the last one a little longer.
    boogie: p => ({ on: 'organ-synth', level: 1, comp: [[null, 2 / 3], ['upper', 1 / 3], [null, 2 / 3], ['upper', 1 / 3], [null, 2 / 3], ['upper', 0.5], [null, 5 / 6]],
        chordEffects: { chorus: CHORUS, ...SMALL_ROOM }, ...dryDrums(p) }),
};
/** Three short stabs at the top of the bar, with an echo, so that the bass has the rest of it. */
const STABS = { on: 'stab', level: 2, comp: [['upper', 0.25], [null, 0.5], ['upper', 0.25], [null, 0.5], ['upper', 0.25], [null, 2.25]],
    chordEffects: { delay: { time: 0.36, feedback: 0.35, mix: 0.22 }, ...ROOM } };
const bassBand = p => {
    const { on, level, line = p.melody, ...fields } = forLine(BASS_BANDS, p.id)(p), feel = forLine(BASS_FEEL, p.id);
    return { ...fields, sounds: { chords: on, melody: p.sounds.melody, levels: { chords: level } }, melody: feel ? placed({ ...p, melody: line }, feel) : line };
};

export const PALETTES = {
    // The Bass Lines page: another instrument on the chords, the drums of Rhythm Patterns, and a bass moved a little off the grid.
    'bass-band': bassBand,

    // Styles of Rhythm Patterns with other drums and instruments.
    records: p => {
        const { levels = {}, drums = 0 } = STYLE_LEVELS[p.id] ?? {}, band = STYLE_BANDS[p.id]?.(p);
        if (!band) return {};
        const groove = STYLE_GROOVES[p.id], own = groove ? { drumEffects: LIVE_DRUMS, drums: groovePattern(groove, 10 ** (drums / 20)) } : {};
        return { ...own, ...band, sounds: { ...p.sounds, ...(groove ? { drums: 'percussion' } : {}), ...band.sounds, levels } };
    },

    // Four parts for four voices, so a part can be followed as one singer moving.
    choir: () => ({ sounds: { chords: 'choir', bass: 'choir', levels: { bass: 2 } }, chordEffects: HALL, comp: undefined }),

    // A shell and the triad above it, apart in sound: `split` counts the notes of the shell.
    layers: p => ({
        sounds: { chords: 'vibraphone', low: 'choir', levels: { low: -2 } }, chordEffects: ROOM,
        chords: p.chords.map(chord => ({ ...chord, split: chord.roman === 'triad' ? 0 : 3 })),
    }),

    // One sampled chord played at other speeds, as house and techno do: the shape never changes.
    stab: p => ({
        sounds: { chords: 'stab' }, tempo: 124, loop: true,
        comp: [['all', 0.5], [null, 0.25], ['all', 0.5], [null, 0.25], ['all', 0.25], [null, 0.25]],
        chordEffects: { delay: { time: 0.36, feedback: 0.45, mix: 0.3 }, reverb: { decay: 2.5, mix: 0.2 } },
        chords: p.chords.map(chord => ({ ...chord, beats: 4 })),
    }),

    // The kick and the snare of a worn sampler in place of the kit's; everything else stays.
    dusty: p => ({ drums: { ...p.drums, tracks: p.drums.tracks.map(t => {
        const sound = { kick: 'e-kick-dusty', snare: 'e-snare-dusty' }[t.id];
        return sound ? { ...t, midi: findPercussion(sound).midi, kit: 'rack-drum-machine', gain: (t.gain ?? 1) * DUSTY[t.id] } : t;
    }) } }),

    // Dub: the offbeat chord with one faint tape echo, an eighth late, in a room.
    dub: p => ({
        // The rim is the click of a stick, since the kit's own is lost under the kick it falls with.
        drums: { ...p.drums, tracks: p.drums.tracks.map(t => (t.id === 'rim' ? { ...t, midi: findPercussion('side-stick').midi, kit: 'rack-drum-set', kitLevel: -3 } : t)) },
        chordEffects: { filter: { cutoff: 2200, resonance: 1.5 }, vibrato: { rate: 0.5, depth: 0.06, mix: 1 },
            delay: { time: 30 / p.tempo, feedback: 0.12, mix: 0.12 }, reverb: { decay: 1.6, mix: 0.14 } },
        drumEffects: { compressor: { threshold: -24, ratio: 4 }, filter: { cutoff: 5000, resonance: 0.7 }, reverb: { decay: 1.4, mix: 0.16 } },
    }),

    'hand-drums': p => ({ sounds: { ...p.sounds, drums: 'hand-drums' }, drumEffects: undefined }),

    // Continuo: a harpsichord fills in the chords while a cello doubles the bass.
    continuo: () => ({ sounds: { chords: 'harpsichord', bass: 'cello', levels: { bass: -2 } }, chordEffects: { reverb: { decay: 1.6, mix: 0.15 } } }),

    // The drone on a tanpura (fifth, tonic twice, low tonic, all left ringing) and the melody
    // sung, the longer notes slid into from below and swaying a little.
    raga: p => ({
        sounds: { chords: 'tanpura', melody: 'voice', bass: 'tanpura', levels: { bass: 2, melody: 0 } }, melodyEffects: ROOM,
        riff: [[7, 1], [12, 1], [12, 1], [0, 1]],
        chords: p.chords.map(chord => ({ ...chord, notes: chord.notes.slice(0, 1) })),
        melody: sung(p.melody, ({ beats }) => ({ gate: 1, ...(beats >= 1 ? { scoop: 1 } : {}), ...(beats >= 2 ? { vibrato: 0.7 } : {}) })),
    }),

    // Bronze bars in pairs a few hertz apart, over gongs.
    gamelan: () => ({ sounds: { chords: 'gong', melody: 'bronze', levels: { melody: -2 } }, melodyEffects: { reverb: { decay: 1.8, mix: 0.15 } } }),

    // A leader who slides into the long notes, answered by a group.
    'work-song': p => ({
        sounds: { chords: 'choir', melody: 'voice', levels: { chords: 2 } },
        melody: sung(p.melody, ({ beats }) => (beats >= 1 ? { scoop: 1.5, vibrato: 0.6, fall: 1.5 } : { gate: 1 })),
    }),

    sung: p => ({ sounds: { ...p.sounds, chords: 'string', melody: 'voice', levels: { melody: 1, chords: -2 } }, melodyEffects: ROOM }),

    // Small groups for the improvised lines: a lead, something to comp on, and a bass that takes
    // the lowest note of each chord.
    'vibes-trio': () => ({
        sounds: { chords: 'epiano', melody: 'vibraphone', bass: 'contrabass', levels: { chords: 4, bass: -5 } }, melodyEffects: ROOM }),
    'sax-quartet': p => ({
        sounds: { chords: 'piano', melody: 'saxophone', bass: 'contrabass', levels: { chords: 1, bass: -5 } },
        melodyEffects: ROOM, drums: rideUnder(p) }),
    'organ-trio': p => ({
        sounds: { chords: 'organ-synth', melody: 'guitar-electric', bass: 'bass', levels: { chords: -2, melody: 5, bass: -2 } },
        melodyEffects: ROOM, drums: rideUnder(p) }),
    'flute-piano': () => ({
        sounds: { chords: 'piano', melody: 'flute', bass: 'contrabass', levels: { chords: 1, melody: 1, bass: -5 } }, melodyEffects: ROOM }),

    'clarinet-guitar': () => ({
        sounds: { chords: 'guitar-nylon', melody: 'clarinet', bass: 'contrabass', levels: { chords: 2, melody: 4, bass: -5 } }, melodyEffects: ROOM, chordEffects: ROOM }),
    'trumpet-organ': p => ({
        sounds: { chords: 'organ-synth', melody: 'trumpet', bass: 'contrabass', levels: { chords: -3, melody: 3, bass: -4 } }, melodyEffects: ROOM, drums: rideUnder(p) }),
    'marimba-epiano': () => ({
        sounds: { chords: 'epiano', melody: 'marimba', bass: 'contrabass', levels: { chords: 2, melody: 4, bass: -5 } }, melodyEffects: ROOM, chordEffects: ROOM }),
    // Electric pianos with a chorus, as at the end of the 1960s, under a trumpet or a Moog.
    'trumpet-epiano': p => ({
        sounds: { chords: 'epiano-bright', melody: 'trumpet', bass: 'contrabass', levels: { chords: -3, melody: 3, bass: -4 } }, chordEffects: { chorus: { rate: 0.9, depth: 0.6, mix: 0.45 }, ...ROOM },
        melodyEffects: HALL, drums: rideUnder(p) }),
    'moog-epiano': p => ({
        sounds: { chords: 'epiano', melody: 'moog-lead', bass: 'contrabass', levels: { chords: 3, bass: -4 } }, chordEffects: { chorus: { rate: 0.8, depth: 0.5, mix: 0.35 }, ...ROOM },
        melodyEffects: ROOM, drums: rideUnder(p) }),

    // The same on synthesizers that do not stand for any instrument: a soft lead over chords and
    // a bass that are struck and fade, as on a piano, so the rhythm stays clear.
    mist: () => ({
        sounds: { chords: 'haze', melody: 'mist', bass: 'haze', levels: { chords: 5, melody: -5, bass: 5 } }, melodyEffects: HALL, chordEffects: ROOM }),
    halo: haloOver('tide', 2, ROOM),
    // The same lead over electric pianos, an octave higher.
    'halo-tine': haloOver('epiano', 2, { chorus: { rate: 0.8, depth: 0.5, mix: 0.35 }, ...ROOM }, 12),
    'halo-reed': haloOver('reed-piano', 2, ROOM, 12),
    'halo-digital': haloOver('digital-piano', -5, { chorus: { rate: 0.6, depth: 0.7, mix: 0.5 }, ...HALL }, 12),
    'halo-grand': haloOver('electric-grand', -6, { chorus: { rate: 0.7, depth: 0.4, mix: 0.45 }, ...ROOM }, 12),
    // A 1970s electric band after Herbie Hancock's: Head Hunters, with a Moog in front, and the
    // later records, with a vocoder.
    'funk-clavinet': p => funk(p, { comps: CLAVINET, sounds: { chords: 'clavinet', melody: 'moog-lead', bass: 'moog-bass', levels: { chords: 2, melody: 2, bass: -4 } }, chordEffects: WAH, melodyEffects: PLATE }),
    'funk-rhodes': p => funk(p, { comps: RHODES, sounds: { chords: 'epiano-bright', melody: 'moog-lead', bass: 'moog-bass', levels: { chords: -1, bass: -3 } },
        chordEffects: { chorus: { rate: 0.9, depth: 0.6, mix: 0.45 }, ...PLATE }, melodyEffects: PLATE }),
    'funk-vocoder': p => funk(p, { comps: RHODES, sounds: { chords: 'epiano-bright', melody: 'vocoder', bass: 'moog-bass', levels: { chords: -2, bass: -3 } },
        chordEffects: { chorus: { rate: 0.9, depth: 0.6, mix: 0.45 }, ...PLATE }, melodyEffects: { chorus: { mix: 0.3 }, ...PLATE } }),
    'funk-vocoder-chords': p => funk(p, { comps: RHODES, sounds: { chords: 'vocoder', melody: 'moog-lead', bass: 'moog-bass', levels: { chords: -2, bass: -3 } },
        chordEffects: { chorus: { mix: 0.4 }, ...PLATE }, melodyEffects: PLATE }),
    ribbon: () => ({
        sounds: { chords: 'haze', melody: 'ribbon', bass: 'haze', levels: { chords: 1, melody: -3, bass: 1 } }, chordEffects: { chorus: { mix: 0.4 }, ...ROOM },
        melodyEffects: ROOM }),

    // Synthesizers in place of the lead alone. The sawtooth has an echo three sixteenths late.
    'lead-moog': lead('moog-lead', -2),
    'lead-saw': p => lead('synth-lead', 0, { delay: { time: 45 / p.tempo, feedback: 0.35, mix: 0.25 }, ...ROOM })(p),
    'lead-halo': lead('halo', -6, HALL),
    'lead-ribbon': lead('ribbon', -3),

    // Backings alone, in the same rhythm. An electric piano for the chords and the bass, over soft
    // drums made with the mouth.
    'epiano-mouth': p => ({ ...overKit('mouth-drums', { hat: 0.22, rim: 0.35, kick: 0.5 })(p),
        sounds: { chords: 'epiano', drums: 'mouth-drums', levels: { chords: 7 } }, chordEffects: { chorus: { rate: 0.8, depth: 0.5, mix: 0.35 }, ...ROOM } }),
    // Only the drums change, to things around a house over a bass drum. A glass takes the strong
    // hits of the shaker's line (the others are left out), a bottle and a wooden spoon take turns,
    // and a bucket (strong) or a box (light) sounds with the bass drum.
    'over-house': p => overKit('kitchen-objects', { open: 0.075, rim: 0.19, clap: 0.08, kick: 0.7, tom: 0.7 })({ ...p, drums: dealt(p.drums, {
        hat: v => v > 0.7 && 'open', kick: v => (v > 0.7 ? 'kick' : 'tom'), rim: (v, n) => (n % 3 ? 'clap' : 'rim'),
    }) }),

    // Struck bars, whose attacks mark every note, over a held voice.
    mallets: () => ({ sounds: { chords: 'choir', melody: 'marimba', levels: { chords: -8, melody: 3 } }, melodyEffects: ROOM }),
};

/** A set of progressions in a palette, or as it is without one. */
export function withPalette(progressions, id) {
    const palette = PALETTES[id];
    if (!palette) return progressions;
    const played = p => ({ ...p, ...palette(p) });
    // Improvised phrases beside the scales (`phrases`) have sounds of their own to replace.
    return progressions.map(p => ({ ...played(p), ...(p.phrases ? { phrases: played(p.phrases) } : {}) }));
}
