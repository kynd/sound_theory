import { inflect } from './chords.js';
import { DRUM_NOTES } from './instruments.js';
import { DRUM_TRACKS } from './rhythm.js';

/**
 * Other sounds for the progressions of chords.js: a palette changes what plays a progression,
 * and sometimes how a note is played (a singer slides), but not its chords, notes, or rhythm.
 * Each is a function from a progression to the fields that replace its own. The progression demo
 * takes one by name (`?palette=`).
 *
 * The instruments are the modeled ones of the synthesizer pages (MODELED_INSTRUMENTS) and the
 * effects those of Manipulating Sound, where they bring out what a section is about.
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

export const PALETTES = {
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

    // Dub: the offbeat chord sent round a tape echo, three sixteenths late, in a big room.
    dub: p => ({
        chordEffects: { filter: { cutoff: 2200, resonance: 1.5 }, vibrato: { rate: 0.5, depth: 0.06, mix: 1 },
            delay: { time: 45 / p.tempo, feedback: 0.62, mix: 0.5 }, reverb: { decay: 3.5, mix: 0.25 } },
        drumEffects: { compressor: { threshold: -24, ratio: 4 }, filter: { cutoff: 5000, resonance: 0.7 }, reverb: { decay: 3, mix: 0.3 } },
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
