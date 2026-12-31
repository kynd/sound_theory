import * as Tone from 'tone';
import { makePattern, FEEL_PATTERNS, STYLE_PATTERNS, HAMMER, LOFI_BEAT, SIX_EIGHT_THREE_FOUR, AFRO_CUBAN_SIX_EIGHT, FOUR_AGAINST_THREE_GROOVE, HAT_TWO_FOUR, pulsePattern } from './rhythm.js';
import { DRUM_NOTES } from './instruments.js';
import { findPercussion } from './percussion.js';
import { improviseLine, improviseLoop, withDynamics } from './improvise.js';
import { developMotif, freeLoop, mixLoop } from './motif.js';
import { retune } from './tuning.js';
import { parseNote, transposeNote, PITCH_CLASS_NAMES, FLAT_PITCH_CLASS_NAMES } from './scales.js';

/**
 * Chords, chord progressions, and a player for them.
 *
 * A chord is written as a symbol: a root (C, F♯, B♭ …), a quality from QUALITIES
 * (`m7`, `maj7`, `7`, `m7♭5` …), optional tensions in parentheses (`G7(♭9)`,
 * `Cmaj7(♯11)`), and an optional bass note after a slash (`D♭/F`). Flats and sharps
 * may be written ♭/♯ or b/#. `parseChord` turns a symbol into pitch classes;
 * `voiceProgression` turns a list of chords into MIDI notes that move smoothly.
 *
 * A progression is `{ id, label, tempo, key?, loop?, chords, sevenths?, melody?, playScales?, chordTones?, riff?, comp?, voicing?, bassLow?, drums?, sounds? }`:
 *   - `chords`: `[{ symbol, beats, roman?, fn?, bass?, notes?, tied?, gate? }]`. `roman` is the Roman
 *     numeral shown under the chord, `fn` its function (T, SD, D, SDm). `bass` (MIDI)
 *     places the bass note itself, outside the usual range (see bassLow). `notes`
 *     (MIDI numbers) voices a chord by hand instead, for chords that are not
 *     stacks of thirds (quartal chords, chords from a twelve-tone row). A `tied`
 *     chord holds the previous one on instead of striking again, so the label under a
 *     sustained chord can change (the triads of a triad pair). `alt` (MIDI) is a second
 *     hand voicing, taken by every other strike of a comp. `gate` is the share of its length
 *     a held chord sounds (0.95; 1 for a drone that runs on).
 *   - `melody`: `[{ midi, beats, velocity?, gate? }]` played over the chords (`midi:
 *     null` is a rest); `velocity` (0–1) sets a note's loudness and `gate` the share of
 *     its length that sounds (articulation). `contour` (`[[at, semitones], …]`, `at` in
 *     beats from the note's start) moves its pitch while it sounds, on an instrument
 *     that can slide (see noteContour).
 *   - `riff`: `[[semitones, beats], …]`, a bass riff played up from each chord's bass
 *     note in place of the held bass, repeated through the chord.
 *   - `strum`: milliseconds from one note of a chord to the next, as across the strings of a guitar.
 *   - `comp`: `[[part, beats], …]`, a rhythm for the chords in place of holding them,
 *     repeated through each chord: `'bass'` plays the bass note, `'upper'` the notes
 *     above it, `'all'` both, and `null` rests (see compHits).
 *   - `sevenths`: the same progression with seventh chords, in the form of `chords`,
 *     for a demo that offers both (see withSevenths).
 *   - `playScales`: `[{ label, notes, mark? }]`, scales a player can improvise with over it,
 *     each its kind ('major pentatonic') and note names (in `key`), the first the root;
 *     a play-along demo lays them all out on pads (see ScalePads), in color where `mark`
 *     names a note. A chord's own `playScales` replace them from where it starts.
 *   - `chordTones`: true to light the pads that belong to the sounding chord, its root in another color.
 *   - `key`: the root it is written on, for moving it to another key (default C).
 *   - `voicing`: `'open'` spreads each chord's notes at their own intervals above the
 *     root, so tensions sit above the chord tones; `'rootless'` uses jazz piano's
 *     rootless voicings with added 9ths and 13ths (see voiceProgression).
 *   - `bassLow`: the lowest bass note (MIDI); the bass of every chord falls in the
 *     octave from it. Defaults to E2 (40).
 *   - `drums`: a rhythm pattern (see rhythm.js), looped along with the chords.
 *   - `sounds`: `{ chords, melody, bass? }`, instrument ids from INSTRUMENTS (default
 *     piano), for the demo to create. With `bass`, the riff, or else each chord's bass
 *     note, is played on that instrument.
 */

const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Semitones above the root for each quality. */
export const QUALITIES = {
    '':      [0, 4, 7],
    'm':     [0, 3, 7],
    'dim':   [0, 3, 6],
    'aug':   [0, 4, 8],
    'sus2':  [0, 2, 7],
    'sus4':  [0, 5, 7],
    '6':     [0, 4, 7, 9],
    'm6':    [0, 3, 7, 9],
    'maj7':  [0, 4, 7, 11],
    '7':     [0, 4, 7, 10],
    'm7':    [0, 3, 7, 10],
    'm7b5':  [0, 3, 6, 10],
    'dim7':  [0, 3, 6, 9],
    'mMaj7': [0, 3, 7, 11],
    '7sus4': [0, 5, 7, 10],
    '7#5':   [0, 4, 8, 10],
    'maj7#5': [0, 4, 8, 11],
    'maj9':  [0, 4, 7, 11, 14],
    '9':     [0, 4, 7, 10, 14],
    'm9':    [0, 3, 7, 10, 14],
    'm11':   [0, 3, 7, 10, 14, 17],
    'm13':   [0, 3, 7, 10, 14, 17, 21],
    '13':    [0, 4, 7, 10, 14, 21],
    'maj13': [0, 4, 7, 11, 14, 21],
    '6/9':   [0, 4, 7, 9, 14],
    '7alt':  [0, 4, 10, 13, 15, 20],
};

/** Semitones above the root for tensions written in parentheses. */
const TENSIONS = { 'b9': 13, '9': 14, '#9': 15, '11': 17, '#11': 18, 'b13': 20, '13': 21 };

const ascii = s => s.replace(/♭/g, 'b').replace(/♯/g, '#');

function parsePitchClass(name) {
    const letter = name[0], accidental = ascii(name.slice(1));
    if (!(letter in LETTER_PC)) throw new Error(`Bad note name: ${name}`);
    return (LETTER_PC[letter] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0) + 12) % 12;
}

/**
 * Parses a chord symbol into `{ symbol, root, bass, intervals }`: the root and bass
 * as pitch classes (0 = C) and the chord tones as semitones above the root (which may
 * pass the octave for tensions).
 */
export function parseChord(symbol) {
    let body = symbol, bassName = null;
    const slash = symbol.match(/^(.+)\/([A-G][♭♯b#]?)$/);
    if (slash) { body = slash[1]; bassName = slash[2]; }
    const m = body.match(/^([A-G][♭♯b#]?)(.*)$/);
    if (!m) throw new Error(`Bad chord symbol: ${symbol}`);
    const root = parsePitchClass(m[1]);
    let rest = ascii(m[2]), tensions = [];
    const paren = rest.match(/^(.*)\(([^)]*)\)$/);
    if (paren) {
        rest = paren[1];
        tensions = paren[2].split(/[,\s]+/).filter(Boolean).map(t => {
            if (!(t in TENSIONS)) throw new Error(`Bad tension ${t} in ${symbol}`);
            return TENSIONS[t];
        });
    }
    const quality = QUALITIES[rest];
    if (!quality) throw new Error(`Unknown chord quality "${rest}" in ${symbol}`);
    const intervals = [...new Set([...quality, ...tensions])].sort((a, b) => a - b);
    return { symbol, root, bass: bassName ? parsePitchClass(bassName) : root, intervals };
}

/** Every note a chord symbol names, as pitch classes, whatever a voicing leaves out. */
export function chordPitchClasses(symbol) {
    const { root, bass, intervals } = parseChord(symbol);
    return [...new Set([bass, ...intervals.map(i => (root + i) % 12)])];
}

// Voicing ranges: the bass from E2 up an octave, the other notes from E3 up.
const BASS_LOW = 40;
const UPPER_LOW = 52;
const UPPER_CENTER = 64;

/**
 * The notes above the bass, as intervals above the root: every chord tone, except that
 * the root is left to the bass in chords of four or more tones (when the bass is the
 * root), and the fifth is left out of chords with five or more (it adds the least) and
 * of chords with a raised fifth or flat 13th, which would rub against it.
 */
function upperIntervals({ root, bass, intervals }) {
    let ivs = intervals;
    if (ivs.length >= 4 && bass === root) ivs = ivs.filter(i => i !== 0);
    if (ivs.length >= 5 || ivs.includes(8) || ivs.includes(20)) ivs = ivs.filter(i => i !== 7);
    return ivs;
}

/** The same notes as pitch classes. */
function upperPitchClasses(parsed) {
    return [...new Set(upperIntervals(parsed).map(i => (parsed.root + i) % 12))];
}

/**
 * The notes a jazz pianist would play above the bass, as pitch classes: the root left
 * to the bass, and the color the style expects added. A plain seventh chord gets its
 * 9th (and a dominant its 13th in place of the 5th), the rootless voicings pianists use
 * when a bassist plays the root: 3–5–7–9 for major and minor sevenths, 3–13–7–9 for a
 * dominant. Sixth chords take the 9th too. Chords with written tensions keep them, the
 * 5th dropped once there are more than four notes; diminished and half-diminished
 * chords keep all four tones; triads stay triads.
 */
function rootlessPitchClasses(parsed) {
    const COLOR = {
        '0,4,7,11': [4, 7, 11, 14], '0,3,7,10': [3, 7, 10, 14], '0,4,7,10': [4, 9, 10, 14],
        '0,4,7,9': [4, 7, 9, 14], '0,3,7,9': [3, 7, 9, 14], '0,3,7,11': [3, 7, 11, 14],
        '0,5,7,10': [5, 7, 10, 14], '0,3,6,10': [0, 3, 6, 10], '0,3,6,9': [0, 3, 6, 9],
    };
    const ivs = parsed.intervals;
    let upper = COLOR[ivs.join(',')];
    if (!upper) {
        upper = ivs.length >= 4 ? ivs.filter(i => i !== 0) : ivs;
        if (upper.length > 4) upper = upper.filter(i => i !== 7);
    }
    return [...new Set(upper.map(i => (parsed.root + i) % 12))];
}

/**
 * An open voicing: the upper notes at their own intervals above the root (the 9th a
 * ninth up, the 13th a thirteenth up) rather than packed into one octave, from the
 * lowest octave that keeps them clear of the bass. Tensions then sit above the chord
 * tones instead of between them.
 */
function openVoicing(parsed, bass) {
    const ivs = [...new Set(upperIntervals(parsed))].sort((a, b) => a - b);
    let root = bass - ((parsed.bass - parsed.root + 12) % 12);
    while (root + ivs[0] < UPPER_LOW - 2 || root + ivs[0] <= bass + 2) root += 12;
    return ivs.map(i => root + i);
}

/**
 * An open voicing turned (rotated) to every inversion: the lowest note moved up an
 * octave, again and again, and the whole moved an octave up or down; each also opened
 * up by dropping its second voice from the top an octave (drop 2), and its fourth too
 * (drop 2 and 4). Those clear of the bass and between D3 and A5.
 */
function openRotations(base, bass) {
    const out = [];
    const drop = (v, ks) => v.map((n, i) => (ks.includes(v.length - 1 - i) ? n - 12 : n)).sort((a, b) => a - b);
    for (const shift of [-12, 0, 12]) {
        let v = base.map(n => n + shift);
        for (let r = 0; r < base.length; r++) {
            out.push(v);
            if (v.length >= 3) out.push(drop(v, [1]));
            if (v.length >= 4) out.push(drop(v, [1, 3]));
            v = [...v.slice(1), v[0] + 12].sort((a, b) => a - b);
        }
    }
    return out.filter(v => v[0] > bass + 2 && v[0] >= UPPER_LOW - 2 && v[v.length - 1] <= 81);
}

/** Close-position voicings of pitch classes, each from a different chord tone at the bottom. */
function candidates(pcs, low) {
    const sorted = [...pcs].sort((a, b) => a - b);
    const out = [];
    for (let r = 0; r < sorted.length; r++) {
        const order = [...sorted.slice(r), ...sorted.slice(0, r)];
        for (const octaveLow of [low - 12, low, low + 12]) {
            let prev = octaveLow + ((order[0] - octaveLow) % 12 + 12) % 12;
            const notes = [prev];
            for (const pc of order.slice(1)) {
                prev += ((pc - prev) % 12 + 12) % 12 || 12;
                notes.push(prev);
            }
            out.push(notes);
        }
    }
    return out;
}

/** Whether two voicings are the same notes. */
const same = (a, b) => !!a && !!b && a.length === b.length && a.every((n, i) => n === b[i]);

/** How far a voicing moves from the previous one: each note to its nearest old note. */
function motion(notes, previous) {
    if (!previous?.length) return notes.reduce((s, n) => s + Math.abs(n - UPPER_CENTER), 0) / notes.length;
    return notes.reduce((s, n) => s + Math.min(...previous.map(p => Math.abs(n - p))), 0);
}

/**
 * Voices a list of chords for piano: the bass note low, the other tones in close
 * position above it, each chord in the inversion that moves least from the one
 * before (smooth voice leading). With a melody, the chords stay below the melody notes
 * they sound under. The bass falls in the octave from `bassLow`. With `open`, every
 * chord takes an open voicing instead (see openVoicing), without voice leading; with
 * `lead` as well, each open voicing is turned to the inversion (`openRotations`, with
 * drop 2 and drop 2 and 4 spreads) that moves least from the one before, its top voice
 * weighed most and spread over at least an octave and a half, and the first chord
 * follows on from the last, as a looping progression comes round. With
 * `rootless`, chords take the rootless voicings of jazz piano (see rootlessPitchClasses)
 * in close position between D3 and D5, moving as little as possible, and sit where a
 * pianist comping under a soloist would rather than under the melody. Returns
 * `{ bass, upper, notes }` per chord, in MIDI numbers. Chords with hand-written
 * `notes` keep them.
 */
export function voiceProgression(chords, melody = [], { bassLow = BASS_LOW, open = false, lead = false, rootless = false, after = null } = {}) {
    // Led open voicings start from where the progression ends, so the loop point is smooth too.
    if (open && lead && after === null && chords.length > 1) {
        const once = voiceProgression(chords, melody, { bassLow, open, lead, after: [] });
        return voiceProgression(chords, melody, { bassLow, open, lead, after: once.at(-1).upper });
    }
    // The lowest melody note during each chord, to keep the chord under it.
    const ceilings = [];
    let start = 0;
    for (const chord of chords) {
        const end = start + chord.beats;
        let t = 0, ceiling = Infinity;
        for (const note of melody) {
            if (note.midi !== null && t < end && t + note.beats > start) ceiling = Math.min(ceiling, note.midi);
            t += note.beats;
        }
        ceilings.push(ceiling);
        start = end;
    }

    let previous = after?.length ? after : null;
    return chords.map((chord, i) => {
        if (chord.notes) {
            if (chord.notes.length) previous = chord.notes.slice(1);
            const alt = chord.alt ? { bass: chord.alt[0], upper: chord.alt.slice(1), notes: chord.alt } : null;
            return { bass: chord.notes[0], upper: chord.notes.slice(1), notes: chord.notes, ...(alt ? { alt } : {}) };
        }
        const parsed = parseChord(chord.symbol);
        const bass = chord.bass ?? bassLow + ((parsed.bass - bassLow) % 12 + 12) % 12;
        if (open) {
            let upper = openVoicing(parsed, bass);
            if (lead) {
                // Moving little, the top voice most, and spread at least an octave and a half.
                const cost = v => motion(v, previous) + (previous ? 2 * Math.abs(v.at(-1) - previous.at(-1)) : 0)
                    + 1.5 * Math.max(0, 18 - (v.at(-1) - v[0]));
                upper = openRotations(upper, bass).reduce((best, v) => (cost(v) < cost(best) ? v : best), upper);
                previous = upper;
            }
            return { bass, upper, notes: [bass, ...upper] };
        }
        if (rootless) {
            const all = candidates(rootlessPitchClasses(parsed), 55).filter(v => v[0] > bass + 2);
            const inRange = all.filter(v => v[0] >= 50 && v[v.length - 1] <= 74);
            const options = (inRange.length ? inRange : all)
                .sort((a, b) => motion(a, previous) - motion(b, previous));
            // The nearest voicing, and the nearest different one as an alternate. The same
            // chord again in a row takes the other one, as a pianist would.
            let [upper, other = upper] = options;
            if (i > 0 && chords[i - 1].symbol === chord.symbol && same(upper, previous)) [upper, other] = [other, upper];
            previous = upper;
            return { bass, upper, notes: [bass, ...upper], alt: { bass, upper: other, notes: [bass, ...other] } };
        }
        const options = candidates(upperPitchClasses(parsed), UPPER_LOW)
            .filter(v => v[0] >= UPPER_LOW - 2 && v[0] > bass + 2);
        const fits = options.filter(v => v[v.length - 1] < ceilings[i] - 1);
        const pool = fits.length ? fits : options;
        const upper = pool.reduce((best, v) => motion(v, previous) < motion(best, previous) ? v : best);
        previous = upper;
        return { bass, upper, notes: [bass, ...upper] };
    });
}

/** How hard each part of a `comp` is played. */
const COMP_VELOCITY = { bass: 0.6, upper: 0.4, all: 0.5 };

/**
 * What each chord of a progression plays, as hits: one list per chord of
 * `{ at, beats, notes, part }`, with `at` in beats from the chord's start. Without a
 * `comp`, a chord is one hit held for its whole length (without its bass when a riff
 * plays the bass). With one, the comp repeats through the chord and is cut at its end,
 * every other hit taking the chord's alternate voicing (`alt`) when it has one.
 */
export function compHits(progression, voicings) {
    const { chords, comp, riff } = progression;
    return chords.map((chord, i) => {
        const v = voicings[i];
        // A chord may carry its own comp (and riff), for a bar that differs from the rest.
        const pattern = chord.comp ?? comp;
        if (!pattern) return [{ at: 0, beats: chord.beats, notes: (chord.riff ?? riff) && v.notes.length ? v.upper : v.notes, part: 'all' }];
        const hits = [];
        for (let t = 0, k = 0; t < chord.beats - 1e-6; k++) {
            const [part, beats] = pattern[k % pattern.length];
            // A chord struck again takes its alternate voicing every other time, the way a
            // pianist moves between two voicings rather than repeating one.
            const w = v.alt && k % 2 ? v.alt : v;
            const notes = w.notes.length ? { bass: [w.bass], upper: w.upper, all: w.notes }[part] ?? [] : [];
            if (notes.length) hits.push({ at: t, beats: Math.min(beats, chord.beats - t), notes, part });
            t += beats;
        }
        return hits;
    });
}

/**
 * The notes of a progression's bass riff: `[{ at, beats, midi }]`, in beats from the
 * start. Each chord's riff (its own `riff`, or the progression's) is played up from its
 * bass note, restarted at the chord and cut at its end. Empty without a riff.
 */
export function riffNotes(progression, voicings) {
    const notes = [];
    let at = 0;
    progression.chords.forEach((chord, i) => {
        const riff = chord.riff ?? progression.riff;
        if (riff && voicings[i]?.notes.length) {
            for (let t = 0, k = 0; t < chord.beats - 1e-6; k++) {
                const [semitones, beats] = riff[k % riff.length];
                // A null in place of the semitones is a rest.
                if (semitones !== null) notes.push({ at: at + t, beats: Math.min(beats, chord.beats - t), midi: voicings[i].bass + semitones });
                t += beats;
            }
        }
        at += chord.beats;
    });
    return notes;
}

/**
 * A note name moved by the interval from `from` to `to` (both note names), spelled by
 * letter as the new key would spell it; a double sharp or flat becomes the plain note.
 */
function transposeName(name, from, to) {
    const moved = transposeNote(name.replace('#', '♯').replace(/^([A-G])b/, '$1♭'), from, to);
    if (!/𝄪|𝄫/.test(moved)) return moved;
    const pc = ((parseNote(moved).semitones % 12) + 12) % 12;
    return (moved.includes('𝄪') ? PITCH_CLASS_NAMES : FLAT_PITCH_CLASS_NAMES)[pc];
}

/** A chord symbol moved from root `from` to root `to`: its root and slash bass. */
export function transposeSymbol(symbol, from, to) {
    if (!symbol) return symbol;
    const slash = symbol.match(/^(.+)\/([A-G][♭♯b#]?)$/);
    const body = slash ? slash[1] : symbol;
    const [, root, rest] = body.match(/^([A-G][♭♯b#]?)(.*)$/);
    return transposeName(root, from, to) + rest + (slash ? '/' + transposeName(slash[2], from, to) : '');
}

/**
 * A progression moved from its key (`progression.key`, C by default) to another root
 * (a note name): chord symbols respelled,
 * and the bass range, hand-voiced notes, placed basses, and the melody moved by the
 * interval (up to a tritone up, otherwise down), so the whole progression keeps its
 * shape and register. Roman numerals stay as they are.
 */
export function transposeProgression(progression, root) {
    const from = progression.key ?? 'C';
    const up = ((parseNote(root).semitones - parseNote(from).semitones) % 12 + 12) % 12;
    if (!up) return progression;
    const semitones = up > 6 ? up - 12 : up;
    const moveScales = scales => scales.map(sc => ({ ...sc, notes: sc.notes.map(n => transposeName(n, from, root)),
        ...(sc.mark ? { mark: transposeName(sc.mark, from, root) } : {}) }));
    return {
        ...progression,
        bassLow: (progression.bassLow ?? BASS_LOW) + semitones,
        ...(progression.tuning?.cents ? { tuning: { ...progression.tuning, root: progression.tuning.root + semitones } } : {}),
        chords: progression.chords.map(chord => ({
            ...chord,
            symbol: transposeSymbol(chord.symbol, from, root),
            ...(chord.scaleRoot ? { scaleRoot: transposeName(chord.scaleRoot, from, root) } : {}),
            ...(chord.key ? { key: transposeSymbol(chord.key, from, root) } : {}),
            ...(chord.bass !== undefined ? { bass: chord.bass + semitones } : {}),
            ...(chord.notes ? { notes: chord.notes.map(n => n + semitones) } : {}),
            ...(chord.alt ? { alt: chord.alt.map(n => n + semitones) } : {}),
            ...(chord.playScales ? { playScales: moveScales(chord.playScales) } : {}),
        })),
        ...(progression.melody ? {
            melody: progression.melody.map(n => ({ ...n, midi: n.midi === null ? null : n.midi + semitones })),
        } : {}),
        ...(progression.playScales ? {
            playScales: moveScales(progression.playScales),
        } : {}),
    };
}

/**
 * Key areas, for showing which chords step outside the key. A key is written like a
 * chord symbol: 'C' for C major, 'Am' for A (natural) minor. A chord's `key` starts a new
 * area, and the chords after it stay in it (C until one says otherwise).
 */
export function keyPitchClasses(key) {
    const m = key.match(/^([A-G][♭♯]?)(m?)$/);
    const root = parseNote(m[1]).semitones;
    const steps = m[2] ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    return steps.map(step => (((root + step) % 12) + 12) % 12);
}

/** The key of each chord of a progression (see keyPitchClasses). */
export function chordKeys(progression) {
    let key = 'C';
    return progression.chords.map(chord => (key = chord.key ?? key));
}

/** Whether any of `notes` (MIDI) falls outside `key`'s scale. */
export function outsideKey(notes, key) {
    const pcs = keyPitchClasses(key);
    return notes.some(n => !pcs.includes(((n % 12) + 12) % 12));
}

/** A key's name for a label: 'C' as "C major", 'Am' as "A minor". */
export function keyName(key) {
    return key.endsWith('m') ? `${key.slice(0, -1)} minor` : `${key} major`;
}

/** The progression with its seventh chords in place of its triads, when it has them. */
export function withSevenths(progression) {
    return progression.sevenths ? { ...progression, chords: progression.sevenths } : progression;
}

/**
 * The progression with plain seventh chords in place of its tensions, for one that has
 * them (`plain`, as on Sevenths and Tensions); the progression demo's Tensions toggle.
 */
export function withoutTensions(progression) {
    return progression.plain ? { ...progression, chords: progression.plain } : progression;
}

// ── Progressions ─────────────────────────────────────────────────────────────

/** Chords of `beats` each from `[symbol, roman, fn]` triples (roman and fn optional). */
function chords(beats, list) {
    return list.map(([symbol, roman = '', fn = '']) => ({ symbol, beats, roman, fn }));
}

/** A melody from `[note, beats]` pairs, note names with octaves (`'C5'`, `'Bb4'`, ASCII flats) or null for rests. */
function melody(list) {
    return list.map(([name, beats, options]) =>
        ({ midi: name === null ? null : Tone.Frequency(name).toMidi(), beats, ...options }));
}

const C = 60;   // C4, for hand-voiced chords and bass ranges

/** A comp that strikes the chord on every beat, so the chords keep time. */
const EVERY_BEAT = [['all', 1]];
/** A comp that strikes the chord twice a bar, on beats 1 and 3 (once for a two-beat chord). */
const TWICE_A_BAR = [['all', 2]];

/**
 * The jazz and improvisation examples sound like a small band: a piano comps (with
 * rootless voicings where the chords are not voiced by hand, as a pianist would under a
 * soloist), a synth bass plays the bass notes or riff, and an AM synth, raised 8 dB to
 * sit over the piano, plays the line.
 */
export const BAND_SOUNDS = { chords: 'piano', melody: 'am', bass: 'synth-bass', levels: { melody: 8 } };

export const DIATONIC_PROGRESSIONS = [
    // Each triad as it is built, three notes in root position with no doubled bass,
    // climbing the scale from C4 to the C an octave above.
    { id: 'diatonic-triads', label: 'Diatonic triads', tempo: 100, chords: [
        ...chords(2, [
            ['C', 'I', 'T'], ['Dm', 'ii', 'SD'], ['Em', 'iii', 'T'], ['F', 'IV', 'SD'],
            ['G', 'V', 'D'], ['Am', 'vi', 'T'], ['Bdim', 'vii°', 'D'], ['C', 'I', 'T'],
        ]).map((chord, i) => {
            const degree = k => C + [0, 2, 4, 5, 7, 9, 11][k % 7] + 12 * Math.floor(k / 7);
            return { ...chord, notes: [degree(i), degree(i + 2), degree(i + 4)] };
        }),
    ] },
    // The progressions loop, striking each chord on every beat, four times. Each but
    // the first is the progression of a well-known song, named on the page.
    ...[
        ['i-iv-v-i', 'I–IV–V–I', [['C', 'I', 'T'], ['F', 'IV', 'SD'], ['G', 'V', 'D'], ['C', 'I', 'T']]],
        ['i-vi-iv-v', 'I–vi–IV–V', [['C', 'I', 'T'], ['Am', 'vi', 'T'], ['F', 'IV', 'SD'], ['G', 'V', 'D']]],
        ['i-v-vi-iv', 'I–V–vi–IV', [['C', 'I', 'T'], ['G', 'V', 'D'], ['Am', 'vi', 'T'], ['F', 'IV', 'SD']]],
        ['vi-iv-i-v', 'vi–IV–I–V', [['Am', 'vi', 'T'], ['F', 'IV', 'SD'], ['C', 'I', 'T'], ['G', 'V', 'D']]],
        ['i-vi-ii-v', 'I–vi–ii–V', [['C', 'I', 'T'], ['Am', 'vi', 'T'], ['Dm', 'ii', 'SD'], ['G', 'V', 'D']]],
        ['canon', 'Canon', [['C', 'I', 'T'], ['G', 'V', 'D'], ['Am', 'vi', 'T'], ['Em', 'iii', 'T'],
            ['F', 'IV', 'SD'], ['C', 'I', 'T'], ['F', 'IV', 'SD'], ['G', 'V', 'D']]],
    ].map(([id, label, list]) => ({ id, label, tempo: 100, loop: true, bassLow: C - 12, comp: [['all', 1]], chords: chords(4, list) })),
];

/**
 * A key's seven chords in order, then the tonic an octave up, each in root position
 * (see rootPosition) on its degree of `scale` (semitones above C), climbing from C4, as
 * the major triads and sevenths are.
 */
function scaleChords(scale, list) {
    return chords(2, [...list, list[0]])
        .map((chord, i) => rootPosition(chord, C + scale[i % 7] + 12 * Math.floor(i / 7)));
}
const NATURAL_MINOR_DEGREES = [0, 2, 3, 5, 7, 8, 10];
const HARMONIC_MINOR_DEGREES = [0, 2, 3, 5, 7, 8, 11];
const MELODIC_MINOR_DEGREES = [0, 2, 3, 5, 7, 9, 11];

/**
 * The diatonic triads of C minor in its three forms, natural, harmonic, and melodic,
 * and their sevenths, in root position climbing from C4 as in the major set.
 */
export const DIATONIC_MINOR_PROGRESSIONS = [
    { id: 'natural-minor-triads', label: 'Natural minor', tempo: 100, chords: scaleChords(NATURAL_MINOR_DEGREES, [
        ['Cm', 'i'], ['Ddim', 'ii°'], ['E♭', '♭III'], ['Fm', 'iv'], ['Gm', 'v'], ['A♭', '♭VI'], ['B♭', '♭VII'],
    ]), sevenths: scaleChords(NATURAL_MINOR_DEGREES, [
        ['Cm7', 'i7'], ['Dm7♭5', 'iiø7'], ['E♭maj7', '♭IIImaj7'], ['Fm7', 'iv7'], ['Gm7', 'v7'], ['A♭maj7', '♭VImaj7'], ['B♭7', '♭VII7'],
    ]) },
    { id: 'harmonic-minor-triads', label: 'Harmonic minor', tempo: 100, chords: scaleChords(HARMONIC_MINOR_DEGREES, [
        ['Cm', 'i'], ['Ddim', 'ii°'], ['E♭aug', '♭III+'], ['Fm', 'iv'], ['G', 'V'], ['A♭', '♭VI'], ['Bdim', 'vii°'],
    ]), sevenths: scaleChords(HARMONIC_MINOR_DEGREES, [
        ['CmMaj7', 'i(maj7)'], ['Dm7♭5', 'iiø7'], ['E♭maj7♯5', '♭III+maj7'], ['Fm7', 'iv7'], ['G7', 'V7'], ['A♭maj7', '♭VImaj7'], ['Bdim7', 'vii°7'],
    ]) },
    { id: 'melodic-minor-triads', label: 'Melodic minor', tempo: 100, chords: scaleChords(MELODIC_MINOR_DEGREES, [
        ['Cm', 'i'], ['Dm', 'ii'], ['E♭aug', '♭III+'], ['F', 'IV'], ['G', 'V'], ['Adim', 'vi°'], ['Bdim', 'vii°'],
    ]), sevenths: scaleChords(MELODIC_MINOR_DEGREES, [
        ['CmMaj7', 'i(maj7)'], ['Dm7', 'ii7'], ['E♭maj7♯5', '♭III+maj7'], ['F7', 'IV7'], ['G7', 'V7'], ['Am7♭5', 'viø7'], ['Bm7♭5', 'viiø7'],
    ]) },
];

/** The dominant in C minor: the natural minor's v, then V7 in common progressions. */
export const MINOR_DOMINANT_PROGRESSIONS = [
    { id: 'i-iv-v-i', label: 'i–iv–v–i', chords: chords(4, [
        ['Cm', 'i'], ['Fm', 'iv'], ['Gm', 'v'], ['Cm', 'i'],
    ]) },
    { id: 'i-iv-v7-i', label: 'i–iv–V7–i', chords: chords(4, [
        ['Cm', 'i'], ['Fm', 'iv'], ['G7', 'V7'], ['Cm', 'i'],
    ]) },
    { id: 'i-v7', label: 'i–V7', chords: chords(4, [
        ['Cm', 'i'], ['G7', 'V7'], ['Cm', 'i'], ['G7', 'V7'],
    ]) },
    { id: 'minor-ii-v-i', label: 'i7–iv7–iiø7–V7', chords: chords(4, [
        ['Cm7', 'i7'], ['Fm7', 'iv7'], ['Dm7♭5', 'iiø7'], ['G7', 'V7'],
    ]) },
].map(p => ({ ...p, tempo: 144, loop: true, bassLow: C - 12, comp: EVERY_BEAT }));

/**
 * The other chords of C minor in use: natural-minor loops with ♭VI, ♭VII, and ♭III,
 * the Dorian IV from melodic minor, the line cliché, and the diminished seventh.
 */
export const MINOR_COLOR_PROGRESSIONS = [
    { id: 'i-bvii-bvi-bvii', label: 'i–♭VII–♭VI–♭VII', tempo: 156, chords: chords(4, [
        ['Cm', 'i'], ['B♭', '♭VII'], ['A♭', '♭VI'], ['B♭', '♭VII'],
    ]) },
    { id: 'i-bvi-biii-bvii', label: 'i–♭VI–♭III–♭VII', tempo: 144, chords: chords(4, [
        ['Cm', 'i'], ['A♭', '♭VI'], ['E♭', '♭III'], ['B♭', '♭VII'],
    ]) },
    { id: 'i-iv-dorian', label: 'i7–IV7', tempo: 168, chords: chords(4, [
        ['Cm7', 'i7'], ['F7', 'IV7'], ['Cm7', 'i7'], ['F7', 'IV7'],
    ]) },
    { id: 'line-cliche', label: 'Line cliché', tempo: 126, chords: chords(4, [
        ['Cm', 'i'], ['CmMaj7', 'i(maj7)'], ['Cm7', 'i7'], ['Cm6', 'i6'],
    ]) },
    { id: 'i-viidim7-i', label: 'i–vii°7–i', tempo: 126, chords: chords(4, [
        ['Cm', 'i'], ['Fm', 'iv'], ['Bdim7', 'vii°7'], ['Cm', 'i'],
    ]) },
].map(p => ({ ...p, loop: true, bassLow: C - 12, comp: EVERY_BEAT }));

// ── Chord scales ──

/** The major, melodic minor (jazz minor), and harmonic minor scales, in semitones from the root. */
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const MELODIC_MINOR_STEPS = [0, 2, 3, 5, 7, 9, 11];
const HARMONIC_MINOR_STEPS = [0, 2, 3, 5, 7, 8, 11];

/** Mode `k` (0 for the scale itself) of a scale, in semitones from its own root. */
function mode(steps, k) {
    return steps.map((_, i) => (steps[(i + k) % 7] - steps[k] + 12) % 12);
}

/** The three scale systems with the names of their modes, in order from the first degree. */
const MAJOR = { steps: MAJOR_STEPS, names: ['major'] };
const MELODIC_MINOR = { steps: MELODIC_MINOR_STEPS, names: [
    'melodic minor', 'Dorian ♭2', 'Lydian augmented', 'Lydian dominant', 'Mixolydian ♭6', 'Locrian ♮2', 'altered',
] };
const HARMONIC_MINOR = { steps: HARMONIC_MINOR_STEPS, names: [
    'harmonic minor', 'Locrian ♮6', 'Ionian ♯5', 'Dorian ♯4', 'Phrygian dominant', 'Lydian ♯2', 'Ultralocrian',
] };

/** The major scale's modes by their church-mode names, and scales outside the three systems. */
const MAJOR_MODES = { steps: MAJOR_STEPS, names: ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'] };
const HALF_WHOLE = { steps: [0, 1, 3, 4, 6, 7, 9, 10], name: 'half-whole diminished' };
const WHOLE_HALF = { steps: [0, 2, 3, 5, 6, 8, 9, 11], name: 'whole-half diminished' };
const WHOLE_TONE = { steps: [0, 2, 4, 6, 8, 10], name: 'whole tone' };

/** Mode `k` of a system as a chord scale: `{ steps, name }`. */
function chordScale(system, k = 0) {
    return { steps: mode(system.steps, k), name: system.names[k] };
}

/**
 * Chords, each with its chord scale (from chordScale) run up an octave over it in
 * eighth notes as the melody, from the chord's root in octave 4: `[symbol, roman,
 * scale, beats = 4, scaleRoot?]`. Each chord keeps the scale's name as `scale`, for a demo to
 * show. A scale of four notes, an arpeggio, goes up an octave and back down; `scaleRoot`
 * starts the run from a note other than the chord's root.
 */
function chordScaleRuns(list) {
    const melody = [];
    const chordList = list.map(([symbol, roman, scale, beats = 4, scaleRoot]) => {
        const root = C + (scaleRoot ? parsePitchClass(scaleRoot) : parseChord(symbol).root);
        // Eight eighth notes up the scale: an octave of a seven-note scale, or as far as
        // eight notes reach in a scale of six or eight.
        const run = scale.steps.length === 4 ? [...scale.steps, 12, ...scale.steps.slice(1).reverse()]
            : [...scale.steps, ...scale.steps.map(s => s + 12)].slice(0, 8);
        run.forEach(s => melody.push({ midi: root + s, beats: 0.5 }));
        if (beats > 4) melody.push({ midi: null, beats: beats - 4 });
        return { symbol, beats, roman, scale: scale.name, steps: scale.steps, ...(scaleRoot ? { scaleRoot } : {}) };
    });
    return { chords: chordList, melody };
}

/** The seven chord scales of C melodic minor and of C harmonic minor, each mode over its seventh chord. */
export const MINOR_MODE_PROGRESSIONS = [
    { id: 'melodic-minor-modes', label: 'Melodic minor modes', ...chordScaleRuns([
        ['CmMaj7', 'I'], ['Dm7', 'II'], ['E♭maj7♯5', 'III'], ['F7(♯11)', 'IV'],
        ['G7(♭13)', 'V'], ['Am7♭5', 'VI'], ['B7alt', 'VII'],
    ].map(([symbol, roman], k) => [symbol, roman, chordScale(MELODIC_MINOR, k)])) },
    { id: 'harmonic-minor-modes', label: 'Harmonic minor modes', ...chordScaleRuns([
        ['CmMaj7', 'I'], ['Dm7♭5', 'II'], ['E♭maj7♯5', 'III'], ['Fm7(♯11)', 'IV'],
        ['G7(♭9, ♭13)', 'V'], ['A♭maj7(♯9)', 'VI'], ['Bdim7', 'VII'],
    ].map(([symbol, roman], k) => [symbol, roman, chordScale(HARMONIC_MINOR, k)])) },
].map(p => ({ ...p, tempo: 96 }));

/**
 * Those chord scales in use: a minor ii–V–i with each system, a tritone substitute, and
 * chords borrowed into C major.
 */
export const MINOR_CHORD_SCALE_PROGRESSIONS = [
    { id: 'ii-v-i-altered', label: 'ii–V–i, altered', ...chordScaleRuns([
        ['Dm7♭5', 'iiø7', chordScale(MELODIC_MINOR, 5)],
        ['G7alt', 'V7alt', chordScale(MELODIC_MINOR, 6)],
        ['Cm6', 'i6', chordScale(MELODIC_MINOR), 8],
    ]) },
    { id: 'ii-v-i-harmonic', label: 'ii–V–i, harmonic', ...chordScaleRuns([
        ['Dm7♭5', 'iiø7', chordScale(HARMONIC_MINOR, 1)],
        ['G7(♭9, ♭13)', 'V7', chordScale(HARMONIC_MINOR, 4)],
        ['CmMaj7', 'i(maj7)', chordScale(HARMONIC_MINOR), 8],
    ]) },
    { id: 'tritone-substitute', label: 'Tritone substitute', ...chordScaleRuns([
        ['Dm7♭5', 'iiø7', chordScale(MELODIC_MINOR, 5)],
        ['D♭7(♯11)', 'subV7', chordScale(MELODIC_MINOR, 3)],
        ['Cm6', 'i6', chordScale(MELODIC_MINOR), 8],
    ]) },
    { id: 'borrowed-in-major', label: 'Borrowed in C major', ...chordScaleRuns([
        ['Cmaj7', 'Imaj7', chordScale(MAJOR)],
        ['A♭maj7', '♭VImaj7', chordScale(HARMONIC_MINOR, 5)],
        ['Fm6', 'iv6', chordScale(MELODIC_MINOR)],
        ['B♭7(♯11)', '♭VII7', chordScale(MELODIC_MINOR, 3)],
        ['Cmaj7', 'Imaj7', chordScale(MAJOR), 8],
    ]) },
].map(p => ({ ...p, tempo: 96 }));

// Each chord is struck twice, once a beat; a progression's last chord is struck once
// and held for both beats, a half note (`ending`).
const ending = list => [...list.slice(0, -1), { ...list[list.length - 1], comp: [['all', 2]] }];
export const CHORD_TYPE_PROGRESSIONS = [
    { id: 'suspensions', label: 'Suspensions', tempo: 80, bassLow: C - 12, comp: [['all', 1]], chords: ending(chords(2, [
        ['Csus4', 'Isus4'], ['C', 'I'], ['Gsus4', 'Vsus4'], ['G', 'V'], ['Csus2', 'Isus2'], ['C', 'I'],
        ['Csus4', 'Isus4'], ['C', 'I'],
    ])) },
    { id: 'passing-diminished', label: 'Passing diminished', tempo: 90, bassLow: C - 12, comp: [['all', 1]], chords: ending(chords(2, [
        ['C', 'I'], ['C♯dim', '♯i°'], ['Dm', 'ii'], ['D♯dim', '♯ii°'], ['Em', 'iii'], ['F', 'IV'], ['G', 'V'], ['C', 'I'],
    ])) },
    { id: 'augmented-line', label: 'Augmented line', tempo: 90, bassLow: C - 12, comp: [['all', 1]], chords: ending(chords(2, [
        ['C', 'I'], ['Caug', 'I+'], ['C6', 'I6'], ['C7', 'I7'], ['F', 'IV'], ['Fm', 'iv'], ['C', 'I'],
    ])) },
];

/**
 * A chord in root position on `root` (MIDI): its notes stacked straight up from the
 * root, tensions above the octave, with no separate bass.
 */
function rootPosition(chord, root) {
    return { ...chord, notes: parseChord(chord.symbol).intervals.map(i => root + i) };
}

export const SEVENTH_PROGRESSIONS = [
    // The sevenths and sixths are each built straight up from their root.
    { id: 'diatonic-sevenths', label: 'Diatonic sevenths', tempo: 100, chords: chords(2, [
        ['Cmaj7', 'Imaj7', 'T'], ['Dm7', 'ii7', 'SD'], ['Em7', 'iii7', 'T'], ['Fmaj7', 'IVmaj7', 'SD'],
        ['G7', 'V7', 'D'], ['Am7', 'vi7', 'T'], ['Bm7♭5', 'viiø7', 'D'], ['Cmaj7', 'Imaj7', 'T'],
    ]).map((chord, i) => rootPosition(chord, C + [0, 2, 4, 5, 7, 9, 11][i % 7] + 12 * Math.floor(i / 7))) },
    { id: 'seventh-types', label: 'Seventh chords', tempo: 80, chords: chords(2, [
        ['Cmaj7'], ['C7'], ['Cm7'], ['Cm7♭5'], ['Cdim7'], ['CmMaj7'],
    ]).map(chord => rootPosition(chord, C)) },
    // Sixth chords beside the triad and the major seventh; Am7, on the A below, has the
    // notes of C6, and Cm6 those of Am7♭5.
    { id: 'sixth-chords', label: 'Sixth chords', tempo: 80, chords: chords(2, [
        ['C', 'I'], ['C6', 'I6'], ['Cmaj7', 'Imaj7'], ['Am7', 'vi7'], ['Cm6', 'i6'], ['C6/9', 'I6/9'],
    ]).map(chord => rootPosition(chord, chord.symbol === 'Am7' ? C - 3 : C)) },
    // The tensions take open voicings, so the added notes sit above the chord instead
    // of crowding into it.
    { id: 'major-tensions', label: 'Tensions on Cmaj7', tempo: 80, voicing: 'open', chords: chords(2, [
        ['Cmaj7', '1 3 5 7'], ['Cmaj9', '+9'], ['Cmaj7(♯11)', '+♯11'], ['Cmaj13', '+9 13'], ['C6/9', '6 9'],
    ]) },
    { id: 'minor-tensions', label: 'Tensions on Dm7', tempo: 80, voicing: 'open', chords: chords(2, [
        ['Dm7', '1 ♭3 5 ♭7'], ['Dm9', '+9'], ['Dm7(11)', '+11'], ['Dm11', '+9 11'], ['Dm13', '+9 11 13'],
    ]) },
    { id: 'dominant-tensions', label: 'Tensions on G7', tempo: 80, voicing: 'open', chords: [
        ...chords(2, [
            ['G7', '1 3 5 ♭7'], ['G9', '+9'], ['G13', '+9 13'], ['G7(♭9)', '+♭9'],
            ['G7(♯9)', '+♯9'], ['G7(♭13)', '+♭13'], ['G7alt', 'alt'],
        ]),
        { symbol: 'Cmaj7', beats: 4, roman: 'Imaj7', fn: '' },
    ] },
];

export const FUNCTIONAL_PROGRESSIONS = [
    { id: 't-sd-d-t', label: 'T–SD–D–T', tempo: 135, chords: chords(4, [
        ['Cmaj7', 'I', 'T'], ['Fmaj7', 'IV', 'SD'], ['G7', 'V', 'D'], ['Cmaj7', 'I', 'T'],
    ]) },
    { id: 'ii-v-i', label: 'ii–V–I', tempo: 135, chords: chords(4, [
        ['Dm7', 'ii', 'SD'], ['G7', 'V', 'D'], ['Cmaj7', 'I', 'T'], ['Cmaj7', 'I', 'T'],
    ]) },
    { id: 'turnaround', label: 'I–vi–ii–V', tempo: 150, loop: true, chords: chords(4, [
        ['Cmaj7', 'I', 'T'], ['Am7', 'vi', 'T'], ['Dm7', 'ii', 'SD'], ['G7', 'V', 'D'],
    ]) },
    { id: 'circle', label: 'iii–vi–ii–V–I', tempo: 150, chords: [
        ...chords(4, [['Em7', 'iii', 'T'], ['Am7', 'vi', 'T'], ['Dm7', 'ii', 'SD'], ['G7', 'V', 'D']]),
        { symbol: 'Cmaj7', beats: 8, roman: 'I', fn: 'T' },
    ] },
    { id: 'substitutes', label: 'Substitutes', tempo: 135, chords: chords(4, [
        ['Cmaj7', 'I', 'T'], ['Em7', 'iii', 'T'], ['Dm7', 'ii', 'SD'], ['Bm7♭5', 'viiø', 'D'], ['Am7', 'vi', 'T'],
    ]) },
    { id: 'pop', label: 'I–V–vi–IV', tempo: 135, loop: true, chords: chords(4, [
        ['Cmaj7', 'I', 'T'], ['G7', 'V', 'D'], ['Am7', 'vi', 'T'], ['Fmaj7', 'IV', 'SD'],
    ]) },
];

/**
 * Dominant motion: V and V7 to I, and V7 to a minor i.
 */
export const DOMINANT_MOTION_PROGRESSIONS = [
    { id: 'v-i', label: 'V–I', tempo: 120, chords: chords(4, [
        ['C', 'I'], ['G', 'V'], ['C', 'I'],
    ]) },
    { id: 'v7-i', label: 'V7–I', tempo: 120, chords: chords(4, [
        ['C', 'I'], ['G7', 'V7'], ['C', 'I'],
    ]) },
    { id: 'v7-i-minor', label: 'V7–i', tempo: 120, chords: chords(4, [
        ['Cm', 'i'], ['G7', 'V7'], ['Cm', 'i'],
    ]) },
];

/**
 * The ii–V: to I in major and to i in minor, and ii–Vs stepping down by whole steps
 * through keys.
 */
export const TWO_FIVE_PROGRESSIONS = [
    { id: 'ii-v-i', label: 'ii–V–I', tempo: 135, chords: chords(4, [
        ['Dm7', 'ii7'], ['G7', 'V7'], ['Cmaj7', 'Imaj7'], ['Cmaj7', 'Imaj7'],
    ]) },
    { id: 'minor-ii-v-i', label: 'Minor ii–V–i', tempo: 135, chords: chords(4, [
        ['Dm7♭5', 'iiø7'], ['G7', 'V7'], ['Cm6', 'i6'], ['Cm6', 'i6'],
    ]) },
    { id: 'descending-ii-v', label: 'Descending ii–Vs', tempo: 120, chords: [
        ...chords(2, [['Dm7', 'ii7'], ['G7', 'V7']]),
        ...chords(4, [['Cmaj7', 'Imaj7']]),
        ...chords(2, [['Cm7', 'ii7/♭VII'], ['F7', 'V7/♭VII']]),
        ...chords(4, [['B♭maj7', '♭VIImaj7']]),
    ] },
];

export const RESOLUTION_PROGRESSIONS = [
    { id: 'tritone-substitute', label: 'Tritone substitute', tempo: 120, chords: chords(4, [
        ['Dm7', 'ii'], ['D♭7', '♭II7'], ['Cmaj7', 'I'],
    ]) },
    { id: 'half-step', label: 'Half step', tempo: 120, chords: chords(4, [
        ['Cmaj7', 'I'], ['D♭maj7', '♭IImaj7'], ['Cmaj7', 'I'],
    ]) },
    { id: 'chromatic-mediants', label: 'Chromatic mediants', tempo: 120, chords: chords(4, [
        ['C', 'I'], ['A♭', '♭VI'], ['C', 'I'], ['E', 'III'], ['C', 'I'],
    ]) },
    { id: 'plagal', label: 'Plagal', tempo: 120, chords: chords(4, [
        ['C', 'I'], ['F', 'IV'], ['C', 'I'], ['Fm', 'iv'], ['C', 'I'],
    ]) },
    { id: 'suspension', label: 'Suspension', tempo: 120, chords: chords(4, [
        ['G7sus4', 'V7sus4'], ['G7', 'V7'], ['Cmaj7', 'I'],
    ]) },
    { id: 'deceptive', label: 'Deceptive', tempo: 120, chords: chords(4, [
        ['Dm7', 'ii'], ['G7', 'V7'], ['Am7', 'vi'], ['Dm7', 'ii'], ['G7', 'V7'], ['Cmaj7', 'I'],
    ]) },
];

export const SUBDOMINANT_MINOR_PROGRESSIONS = [
    { id: 'iv-iv-i', label: 'IV–iv–I', tempo: 120, chords: chords(4, [
        ['C', 'I', 'T'], ['F', 'IV', 'SD'], ['Fm', 'iv', 'SDm'], ['C', 'I', 'T'],
    ]) },
    { id: 'iv6', label: 'IVmaj7–iv6', tempo: 120, chords: chords(4, [
        ['Cmaj7', 'Imaj7', 'T'], ['Fmaj7', 'IVmaj7', 'SD'], ['Fm6', 'iv6', 'SDm'], ['Cmaj7', 'Imaj7', 'T'],
    ]) },
    { id: 'backdoor', label: 'Backdoor', tempo: 120, chords: chords(4, [
        ['Cmaj7', 'Imaj7', 'T'], ['Fm7', 'iv7', 'SDm'], ['B♭7', '♭VII7', 'SDm'], ['Cmaj7', 'Imaj7', 'T'],
    ]) },
    { id: 'half-diminished', label: 'iiø–V–I', tempo: 120, chords: chords(4, [
        ['Dm7♭5', 'iiø7', 'SDm'], ['G7', 'V7', 'D'], ['Cmaj7', 'Imaj7', 'T'],
    ]) },
    { id: 'flat-six-flat-seven', label: '♭VI–♭VII–I', tempo: 135, chords: chords(4, [
        ['C', 'I', 'T'], ['A♭', '♭VI', 'SDm'], ['B♭', '♭VII', 'SDm'], ['C', 'I', 'T'],
    ]) },
    { id: 'major-third', label: 'I–III–IV–iv', tempo: 135, loop: true, chords: chords(4, [
        ['C', 'I', 'T'], ['E', 'III', ''], ['F', 'IV', 'SD'], ['Fm', 'iv', 'SDm'],
    ]) },
    { id: 'neapolitan', label: 'Neapolitan', tempo: 120, chords: chords(4, [
        ['Cm', 'i', 'T'], ['D♭/F', '♭II6', 'SDm'], ['G7', 'V7', 'D'], ['Cm', 'i', 'T'],
    ]) },    // Borrowed from the other modes on C: Mixolydian's ♭VII, Lydian's major II, and
    // Phrygian's ♭II.
    { id: 'mixolydian', label: 'I–♭VII–IV–I', tempo: 120, chords: chords(4, [
        ['C', 'I', 'T'], ['B♭', '♭VII', ''], ['F', 'IV', 'SD'], ['C', 'I', 'T'],
    ]) },
    { id: 'lydian', label: 'I–II', tempo: 100, loop: true, chords: chords(4, [
        ['Cmaj7', 'Imaj7', 'T'], ['D/C', 'II/I', ''],
    ]) },
    { id: 'phrygian', label: '♭IImaj7–I', tempo: 100, chords: chords(4, [
        ['Cmaj7', 'Imaj7', 'T'], ['D♭maj7', '♭IImaj7', ''], ['Cmaj7', 'Imaj7', 'T'],
    ]) },
];

/** Hand-voiced chords: `[symbol, roman, notes]`, the notes bass first. */
const handVoiced = (beats, list) => list.map(([symbol, roman, notes]) => ({ symbol, roman, beats, notes }));

/**
 * Secondary dominants: the V7 of each diatonic chord before it, I–VI7–ii–V, a secondary
 * ii–V, and dominants chained down in fifths, alone and with their own ii chords.
 */
export const SECONDARY_DOMINANT_PROGRESSIONS = [
    { id: 'each-chord', label: 'V7 of each chord', tempo: 120, chords: [
        ...chords(2, [
            ['A7', 'V7/ii'], ['Dm7', 'ii7'], ['B7', 'V7/iii'], ['Em7', 'iii7'], ['C7', 'V7/IV'], ['Fmaj7', 'IVmaj7'],
            ['D7', 'V7/V'], ['G7', 'V7'], ['E7', 'V7/vi'], ['Am7', 'vi7'], ['G7', 'V7'],
        ]),
        ...chords(4, [['Cmaj7', 'Imaj7']]),
    ] },
    { id: 'i-vi-ii-v', label: 'I–VI7–ii–V', tempo: 135, loop: true, chords: chords(4, [
        ['Cmaj7', 'Imaj7'], ['A7', 'V7/ii'], ['Dm7', 'ii7'], ['G7', 'V7'],
    ]) },
    { id: 'secondary-ii-v', label: 'Secondary ii–V', tempo: 120, chords: [
        ...chords(4, [['Cmaj7', 'Imaj7']]),
        ...chords(2, [['Em7♭5', 'iiø7/ii'], ['A7', 'V7/ii'], ['Dm7', 'ii7'], ['G7', 'V7']]),
        ...chords(4, [['Cmaj7', 'Imaj7']]),
    ] },
    { id: 'extended-dominants', label: 'Extended dominants', tempo: 120, chords: chords(4, [
        ['E7', 'V7/vi'], ['A7', 'V7/ii'], ['D7', 'V7/V'], ['G7', 'V7'], ['Cmaj7', 'Imaj7'],
    ]) },
    { id: 'extended-ii-vs', label: 'Extended ii–Vs', tempo: 120, chords: [
        ...chords(2, [
            ['Bm7', ''], ['E7', 'V7/vi'], ['Em7', ''], ['A7', 'V7/ii'],
            ['Am7', ''], ['D7', 'V7/V'], ['Dm7', 'ii7'], ['G7', 'V7'],
        ]),
        ...chords(4, [['Cmaj7', 'Imaj7']]),
    ] },
];

/**
 * Tritone substitution, every chord with its root, 5th, 3rd, and 7th, the 5th just
 * above the root so the 3rd and 7th stay on top and the shared tritone shows: G7 and
 * D♭7 over the same B and F, ii–V–I against ii–subV–I, and two ii–Vs in a row,
 * Em7–A7–Dm7–G7, against Em7–E♭7–Dm7–D♭7, whose bass falls by half steps under the same
 * guide tones. Every chord is struck twice, on beats 1 and 3, at 144 BPM.
 */
export const TRITONE_SUB_PROGRESSIONS = [
    { id: 'same-tritone', label: 'G7 and D♭7', chords: handVoiced(4, [
        ['G7', 'V7', [43, 50, 53, 59]], ['D♭7', 'subV7', [37, 44, 53, 59]],
        ['G7', 'V7', [43, 50, 53, 59]], ['D♭7', 'subV7', [37, 44, 53, 59]], ['Cmaj7', 'Imaj7', [36, 43, 52, 59]],
    ]) },
    { id: 'ii-v-i', label: 'ii–V–I', chords: handVoiced(4, [
        ['Dm7', 'ii7', [38, 45, 53, 60]], ['G7', 'V7', [43, 50, 53, 59]], ['Cmaj7', 'Imaj7', [36, 43, 52, 59]],
    ]) },
    { id: 'ii-subv-i', label: 'ii–subV–I', chords: handVoiced(4, [
        ['Dm7', 'ii7', [38, 45, 53, 60]], ['D♭7', 'subV7', [37, 44, 53, 59]], ['Cmaj7', 'Imaj7', [36, 43, 52, 59]],
    ]) },
    { id: 'ii-vs', label: 'ii–Vs', chords: handVoiced(4, [
        ['Em7', 'ii7/ii', [40, 47, 50, 55]], ['A7', 'V7/ii', [45, 49, 52, 55]], ['Dm7', 'ii7', [38, 45, 48, 53]],
        ['G7', 'V7', [43, 47, 50, 53]], ['Cmaj7', 'Imaj7', [36, 43, 47, 52]],
    ]) },
    { id: 'ii-vs-sub', label: 'With tritone substitutes', chords: handVoiced(4, [
        ['Em7', 'ii7/ii', [40, 47, 50, 55]], ['E♭7', 'subV7/ii', [39, 46, 49, 55]], ['Dm7', 'ii7', [38, 45, 48, 53]],
        ['D♭7', 'subV7', [37, 44, 47, 53]], ['Cmaj7', 'Imaj7', [36, 43, 47, 52]],
    ]) },
].map(p => ({ ...p, tempo: 144, comp: [['all', 2]] }));

/**
 * Diminished seventh chords: one chord under four names, vii°7 beside V7(♭9), passing
 * diminished chords between diatonic chords (and C♯°7 beside the A7(♭9) it stands for),
 * and the common-tone diminished, C°7 over a held C resolving to C6.
 */
export const DIMINISHED_PROGRESSIONS = [
    // The three diminished sevenths, each played under its four names, every name an
    // inversion of the same four notes.
    { id: 'symmetry', label: 'B, D, F, A♭', tempo: 90, chords: handVoiced(2, [
        ['Bdim7', '', [47, 50, 53, 56]], ['Ddim7', '', [50, 53, 56, 59]],
        ['Fdim7', '', [53, 56, 59, 62]], ['A♭dim7', '', [56, 59, 62, 65]],
    ]) },
    { id: 'symmetry-c', label: 'C, E♭, G♭, A', tempo: 90, chords: handVoiced(2, [
        ['Cdim7', '', [48, 51, 54, 57]], ['E♭dim7', '', [51, 54, 57, 60]],
        ['G♭dim7', '', [54, 57, 60, 63]], ['Adim7', '', [57, 60, 63, 66]],
    ]) },
    { id: 'symmetry-c-sharp', label: 'C♯, E, G, B♭', tempo: 90, chords: handVoiced(2, [
        ['C♯dim7', '', [49, 52, 55, 58]], ['Edim7', '', [52, 55, 58, 61]],
        ['Gdim7', '', [55, 58, 61, 64]], ['B♭dim7', '', [58, 61, 64, 67]],
    ]) },
    { id: 'dominant', label: 'V7(♭9) and vii°7', tempo: 100, chords: handVoiced(4, [
        ['G7(♭9)', 'V7(♭9)', [43, 53, 56, 59, 62]], ['C', 'I', [48, 52, 55, 60]],
        ['Bdim7', 'vii°7', [47, 53, 56, 59, 62]], ['C', 'I', [48, 52, 55, 60]],
    ]) },
    { id: 'passing', label: 'Passing diminished', tempo: 120, chords: [
        ...chords(2, [['Cmaj7', 'Imaj7'], ['C♯dim7', '♯i°7'], ['Dm7', 'ii7'], ['D♯dim7', '♯ii°7']]),
        ...chords(4, [['Em7', 'iii7']]),
    ] },
    { id: 'passing-dominant', label: 'V7(♭9)/ii and ♯i°7', tempo: 120, chords: [
        ...chords(2, [['Cmaj7', 'Imaj7'], ['A7(♭9)', 'V7/ii']]),
        ...chords(4, [['Dm7', 'ii7']]),
        ...chords(2, [['Cmaj7', 'Imaj7'], ['C♯dim7', '♯i°7']]),
        ...chords(4, [['Dm7', 'ii7']]),
    ] },
    { id: 'common-tone', label: 'Common-tone diminished', tempo: 100, chords: handVoiced(4, [
        ['C6', 'I6', [48, 52, 55, 57]], ['Cdim7', 'I°7', [48, 51, 54, 57]],
        ['C6', 'I6', [48, 52, 55, 57]], ['Cdim7', 'I°7', [48, 51, 54, 57]], ['C6', 'I6', [48, 52, 55, 57]],
    ]) },
];

/** Four notes a perfect fourth apart, from the lowest (`low`, MIDI), as in modal jazz. */
const fourths = low => [low, low + 5, low + 10, low + 15];

/** A bass line written as the melody for the synth bass, from `[midi, beats]` pairs or MIDI numbers (a beat each). */
const bassLine = list => list.map(n => Array.isArray(n)
    ? { midi: n[0], beats: n[1], gate: 0.9 } : { midi: n, beats: 1, gate: 0.9 });

/**
 * A four-bar walking bass in D Dorian: chord tones with a chromatic approach on beat 4
 * into each bar's first note (E♭ and C♯ to D, G♯ to A). It keeps D under the vamp and
 * passes through the B natural that makes the mode Dorian.
 */
const DORIAN_WALK = bassLine([38, 45, 43, 39, 38, 41, 43, 44, 45, 47, 48, 37, 38, 40, 41, 39]);

/** A four-bar walking bass in F Lydian, passing through the raised fourth (B) and ending on E, a half step under F. */
const LYDIAN_WALK = bassLine([41, 43, 45, 47, 48, 47, 45, 43, 41, 45, 48, 50, 47, 45, 43, 40]);
const WALKING_SOUNDS = { chords: 'piano', melody: 'synth-bass' };
/**
 * Comping for a four-bar vamp, with room between the strokes: short stabs on 1 and the
 * "and" of 2, one on the "and" of 3, the stabs again, and a bar of rest.
 */
const VAMP_COMPS = [
    [['all', 1], [null, 0.5], ['all', 0.5], [null, 2]],
    [[null, 2.5], ['all', 0.5], [null, 1]],
    [['all', 1], [null, 0.5], ['all', 0.5], [null, 2]],
    [[null, 4]],
];
/** Four bars of one chord (`[symbol, roman, notes]`), comped with VAMP_COMPS. */
const modalVamp = (symbol, roman, notes) => VAMP_COMPS.map(comp => ({ symbol, roman, beats: 4, notes, comp }));

/** A minor seventh over the root a whole step above its own (Am7/D), as in "Maiden Voyage". */
const sus = (symbol, roman, bass) => ({ symbol, roman, beats: 4, notes: [bass, bass + 19, bass + 22, bass + 26, bass + 29] });

/**
 * Chords moved as one block: each stacked straight up from its root (`[symbol, roman,
 * root]`, the root in MIDI) over that root an octave lower, so every voice moves in
 * parallel instead of being led to the nearest note.
 */
const blocks = (beats, list) => list.map(([symbol, roman, root]) => ({
    symbol, roman, beats, notes: [root - 12, ...parseChord(symbol).intervals.map(i => root + i)],
}));

// A twelve-tone row (every pitch class once), its retrograde (backward), and its
// inversion (every interval turned upside down, from the same first note).
const ROW = [0, 11, 7, 8, 3, 1, 2, 10, 6, 5, 4, 9];
const RETROGRADE = [...ROW].reverse();
const INVERSION = ROW.map(pc => (12 - pc) % 12);

/** A row as a line, then its four groups of three as chords. */
const toneRow = (id, label, row) => ({ id, label, tempo: 100, chords: [
    { symbol: '', beats: 12, notes: [] },
    ...[0, 3, 6, 9].map(i => ({
        symbol: '', beats: 3, notes: [C - 12 + row[i], C + row[i + 1], C + row[i + 2]],
    })),
], melody: [...row.map(pc => ({ midi: C + 12 + pc, beats: 1 })), { midi: null, beats: 12 }] });

/** Hand-voiced chords (`[label, notes]`, the bass first, the label shown as the numeral), with no symbol. */
const shapes = (beats, list) => list.map(([roman, notes]) => ({ symbol: '', roman, beats, notes }));

/**
 * Harmony without functional logic, one group per section of Beyond Functional Harmony:
 * modes and pedals (Dorian and Lydian vamps over walking basses, fourth voicings over
 * the Dorian walk, major and minor pedals); parallel motion (planing, a constant structure of suspended chords); moving
 * by common tones (chromatic mediants, triads changing one note at a time, a two-chord
 * loop); harmony from the melody (parallel chords under a line, one held note under
 * changing chords); chords not built in thirds (quintal, polychords, clusters); and symmetry and systems (the whole-tone scale, a three-note cell, a
 * twelve-tone row with its retrograde and inversion).
 */
export const NON_FUNCTIONAL_PROGRESSIONS = [
    // One chord for four bars, open (the 3rd, 7th, 9th, and 13th, the B natural on top),
    // comped with rests over the walking bass.
    { id: 'dorian-vamp', label: 'Dorian vamp', tempo: 144, loop: true, sounds: WALKING_SOUNDS,
        comp: VAMP_COMPS[0], melody: DORIAN_WALK, chords: modalVamp('Dm13', 'i', [53, 60, 64, 71]) },
    // The same in F Lydian: Fmaj9(♯11) open, the ♯11 (B) on top.
    { id: 'lydian-vamp', label: 'Lydian vamp', tempo: 144, loop: true, sounds: WALKING_SOUNDS,
        comp: VAMP_COMPS[0], melody: LYDIAN_WALK, chords: modalVamp('Fmaj7(9,♯11)', 'I', [57, 64, 67, 71]) },
    // Stacks of fourths over the same walking line, with no chord names: a stack of
    // fourths fits none, so each is labeled by its lowest note.
    { id: 'quartal', label: 'Quartal chords', tempo: 144, loop: true, sounds: WALKING_SOUNDS, melody: DORIAN_WALK, chords: [
        { symbol: '', beats: 6, roman: 'D', notes: fourths(50) },
        { symbol: '', beats: 2, roman: 'E', notes: fourths(52) },
        { symbol: '', beats: 6, roman: 'D', notes: fourths(50) },
        { symbol: '', beats: 2, roman: 'C♯', notes: fourths(49) },
    ] },
    { id: 'planing', label: 'Planing', tempo: 80, chords: blocks(2, [
        ['C', 'C', 60], ['D', 'D', 62], ['E', 'E', 64], ['F♯', 'F♯', 66], ['E', 'E', 64], ['D', 'D', 62], ['C', 'C', 60],
    ]) },
    { id: 'constant-structure', label: 'Constant structure', tempo: 100, loop: true, chords: [
        sus('Am7/D', 'D', 38), sus('Cm7/F', 'F', 41), sus('Am7/D', 'D', 38), sus('B♭m7/E♭', 'E♭', 39),
    ] },
    { id: 'pedal', label: 'Pedal point', tempo: 120, loop: true, chords: chords(4, [
        ['C', 'C'], ['D/C', 'D/C'], ['B♭/C', 'B♭/C'], ['C', 'C'],
    ]) },
    { id: 'minor-pedal', label: 'Minor pedal', tempo: 120, loop: true, chords: chords(4, [
        ['Cm', 'Cm'], ['B♭/C', 'B♭/C'], ['A♭/C', 'A♭/C'], ['B♭/C', 'B♭/C'],
    ]) },
    { id: 'mediants', label: 'Chromatic mediants', tempo: 90, loop: true, chords: chords(4, [
        ['Cm', 'i'], ['A♭m', '♭vi'], ['Cm', 'i'], ['Em', 'iii'],
    ]) },
    // The hexatonic cycle: P (C to Cm) and L (Cm to A♭) in turn, one note moving a
    // half step each time, back round to C. The numerals name the move.
    { id: 'one-note-moves', label: 'One note at a time', tempo: 90, loop: true, chords: chords(4, [
        ['C', 'C'], ['Cm', 'P'], ['A♭', 'L'], ['A♭m', 'P'], ['E', 'L'], ['Em', 'P'],
    ]) },
    { id: 'two-chord-loop', label: 'Two-chord loop', tempo: 84, loop: true, voicing: 'open', chords: chords(4, [
        ['Fmaj7', 'IVmaj7'], ['Em7', 'iii7'], ['Fmaj7', 'IVmaj7'], ['Em7', 'iii7'],
    ]) },
    { id: 'parallel-melody', label: 'Following the melody', tempo: 70, chords: blocks(4, [
        ['Cmaj7', '3rd', 60], ['B♭maj7', '3rd', 58], ['A♭maj7', '3rd', 56], ['Gmaj7', '3rd', 55],
    ]), melody: melody([['E5', 4], ['D5', 4], ['C5', 4], ['B4', 4]]) },
    { id: 'one-note', label: 'One note, many chords', tempo: 70, chords: chords(4, [
        ['Cmaj7', '5th'], ['E♭maj7', '3rd'], ['A♭maj7', '7th'], ['Fmaj7', '9th'], ['Cmaj7', '5th'],
    ]), melody: melody([['G5', 4], ['G5', 4], ['G5', 4], ['G5', 4], ['G5', 4]]) },
    // Stacked fifths, moved as blocks: C–G–D–A–E, then from D and B♭.
    { id: 'quintal', label: 'Quintal chords', tempo: 80, loop: true, chords: shapes(4, [
        ['C', [36, 43, 50, 57, 64]], ['D', [38, 45, 52, 59, 66]], ['B♭', [34, 41, 48, 55, 62]], ['C', [36, 43, 50, 57, 64]],
    ]) },
    // C major alone, D major over it (C Lydian), C again, and F♯ major over it (the
    // Petrushka chord).
    { id: 'polychords', label: 'Polychords', tempo: 80, chords: shapes(4, [
        ['C', [36, 48, 52, 55]], ['D over C', [36, 48, 52, 55, 62, 66, 69]],
        ['C', [36, 48, 52, 55]], ['F♯ over C', [36, 48, 52, 55, 66, 70, 73]],
    ]) },
    // Neighboring notes struck together: C to G in the scale, then C, C♯, D, D♯.
    { id: 'clusters', label: 'Clusters', tempo: 80, chords: shapes(4, [
        ['C–G', [48, 50, 52, 53, 55]], ['C–D♯', [48, 49, 50, 51]], ['C–G', [48, 50, 52, 53, 55]],
    ]) },
    // Two augmented triads from one whole-tone scale, the scale run up and down above.
    { id: 'whole-tone', label: 'Whole-tone', tempo: 100, loop: true, chords: chords(8, [
        ['Caug', ''], ['Daug', ''],
    ]), melody: [72, 74, 76, 78, 80, 82, 84, 82, 80, 78, 76, 74, 72, 74, 76, 74].map(midi => ({ midi, beats: 1 })) },
    // A three-note cell, a half step and a major third ([0, 1, 4]), moved up a major
    // third, turned upside down, and moved again, as Webern built rows from it.
    { id: 'cell', label: 'Three-note cell', tempo: 80, chords: shapes(4, [
        ['C', [60, 61, 64]], ['E', [64, 65, 68]], ['G, inverted', [63, 66, 67]], ['A♭', [68, 69, 72]],
    ]) },
    toneRow('tone-row', 'Twelve-tone row', ROW),
    toneRow('retrograde', 'Retrograde', RETROGRADE),
    toneRow('inversion', 'Inversion', INVERSION),
];

/** "Twinkle, Twinkle, Little Star" (a traditional melody), for reharmonization. */
const TWINKLE = melody([
    ['C5', 1], ['C5', 1], ['G5', 1], ['G5', 1], ['A5', 1], ['A5', 1], ['G5', 2],
    ['F5', 1], ['F5', 1], ['E5', 1], ['E5', 1], ['D5', 1], ['D5', 1], ['C5', 2],
]);

export const REHARMONIZATION_PROGRESSIONS = [
    { id: 'original', label: 'Original', tempo: 96, melody: TWINKLE, chords: chords(2, [
        ['C', 'I'], ['C', 'I'], ['F', 'IV'], ['C', 'I'], ['F', 'IV'], ['C', 'I'], ['G', 'V'], ['C', 'I'],
    ]) },
    { id: 'diatonic-substitutes', label: 'Diatonic substitutes', tempo: 96, melody: TWINKLE, chords: chords(2, [
        ['C', 'I'], ['Am', 'vi'], ['F', 'IV'], ['Em', 'iii'], ['Dm', 'ii'], ['Am', 'vi'], ['G', 'V'], ['C', 'I'],
    ]) },
    { id: 'secondary-dominants', label: 'Secondary dominants & ii–V', tempo: 96, melody: TWINKLE, chords: [
        ...chords(2, [
            ['Cmaj7', 'I'], ['C7', 'V7/IV'], ['Fmaj7', 'IV'], ['Em7', 'iii'], ['Dm7', 'ii'], ['A7', 'V7/ii'],
        ]),
        ...chords(1, [['Dm7', 'ii'], ['G7', 'V7']]),
        ...chords(2, [['Cmaj7', 'I']]),
    ] },
    { id: 'tritone-substitutes', label: 'Tritone substitutes', tempo: 96, melody: TWINKLE, chords: chords(2, [
        ['Cmaj7', 'I'], ['C7', 'V7/IV'], ['Fmaj7', 'IV'], ['E♭7', '♭III7'],
        ['Dm7', 'ii'], ['A♭7', '♭VI7'], ['G7', 'V7'], ['Cmaj7', 'I'],
    ]) },
    { id: 'modal-interchange', label: 'Modal interchange', tempo: 96, melody: TWINKLE, chords: chords(2, [
        ['Cmaj7', 'I'], ['Am7', 'vi'], ['Fmaj7', 'IV'], ['Fm7', 'iv'],
        ['Dm7♭5', 'iiø'], ['Cmaj7/E', 'I'], ['B♭7', '♭VII7'], ['Cmaj7', 'I'],
    ]) },
    // C♯dim7 and Edim7 stand for A7(♭9) and C7(♭9), leading to Dm7 and Fmaj7; Bdim7
    // stands for G7(♭9). Every melody note is a chord tone.
    { id: 'diminished-sevenths', label: 'Diminished sevenths', tempo: 96, melody: TWINKLE, chords: chords(2, [
        ['C6', 'I6'], ['C♯dim7', '♯i°7'], ['Dm7', 'ii7'], ['Edim7', 'iii°7'],
        ['Fmaj7', 'IVmaj7'], ['Em7', 'iii7'], ['Bdim7', 'vii°7'], ['C6', 'I6'],
    ]) },
];

/**
 * Well-known progressions that use only the chords of the key, one per section of the
 * Diatonic Progression Examples page, in C so they can be compared: one chord a bar
 * unless the progression moves faster, each struck twice a bar (on beats 1 and 3), with
 * the bass from C3.
 */
export const COMMON_PROGRESSIONS = [
    { id: 'i-iv-v-i', label: 'I–IV–V–I', tempo: 168, chords: chords(4, [
        ['C', 'I'], ['F', 'IV'], ['G', 'V'], ['C', 'I'],
    ]) },
    { id: 'i-v-vi-iv', label: 'I–V–vi–IV', tempo: 144, chords: chords(4, [
        ['C', 'I'], ['G', 'V'], ['Am', 'vi'], ['F', 'IV'],
    ]) },
    { id: 'i-vi-iv-v', label: 'I–vi–IV–V', tempo: 132, chords: chords(4, [
        ['C', 'I'], ['Am', 'vi'], ['F', 'IV'], ['G', 'V'],
    ]) },
    { id: 'vi-iv-i-v', label: 'vi–IV–I–V', tempo: 144, chords: chords(4, [
        ['Am', 'vi'], ['F', 'IV'], ['C', 'I'], ['G', 'V'],
    ]) },
    { id: 'iv-v-iii-vi', label: 'IV–V–iii–vi', tempo: 150, chords: chords(4, [
        ['F', 'IV'], ['G', 'V'], ['Em', 'iii'], ['Am', 'vi'],
    ]) },
    { id: 'canon', label: 'I–V–vi–iii–IV–I–IV–V', tempo: 84, chords: chords(2, [
        ['C', 'I'], ['G', 'V'], ['Am', 'vi'], ['Em', 'iii'], ['F', 'IV'], ['C', 'I'], ['F', 'IV'], ['G', 'V'],
    ]) },
    { id: 'ii-v-i', label: 'ii–V–I', tempo: 180, chords: chords(4, [
        ['Dm7', 'ii7'], ['G7', 'V7'], ['Cmaj7', 'Imaj7'], ['Cmaj7', 'Imaj7'],
    ]) },
    // The same in the relative minor, as in Autumn Leaves.
    { id: 'ii-v-i-minor', label: 'iiø7–V7–i7', tempo: 180, chords: chords(4, [
        ['Bm7♭5', 'iiø7'], ['E7', 'V7'], ['Am7', 'i7'], ['Am7', 'i7'],
    ]) },
    { id: 'i-vi-ii-v', label: 'I–vi–ii–V', tempo: 120, chords: chords(2, [
        ['C', 'I'], ['Am', 'vi'], ['Dm', 'ii'], ['G', 'V'],
    ]) },
    { id: 'i-vi7-ii-v', label: 'I–VI7–ii–V', tempo: 120, chords: chords(2, [
        ['C', 'I'], ['A7', 'VI7'], ['Dm', 'ii'], ['G', 'V'],
    ]) },
    { id: 'vi-iv-v-i', label: 'vi–IV–V–I', tempo: 144, chords: chords(4, [
        ['Am', 'vi'], ['F', 'IV'], ['G', 'V'], ['C', 'I'],
    ]) },
    { id: 'circle', label: 'Circle of fifths', tempo: 144, chords: chords(4, [
        ['Am7', 'vi7'], ['Dm7', 'ii7'], ['G7', 'V7'], ['Cmaj7', 'Imaj7'],
        ['Fmaj7', 'IVmaj7'], ['Bm7♭5', 'viiø7'], ['E7', 'V7/vi'], ['Am7', 'vi7'],
    ]) },
].map(p => ({ ...p, loop: true, bassLow: C - 12, comp: TWICE_A_BAR }));

/**
 * A work song's call and response over a hammer falling on every downbeat: a leader
 * sings a two-bar phrase between the strokes, and the group answers in octaves.
 */
const CALL = melody([
    [null, 1], ['G4', 1], ['Bb4', 1], ['C5', 1],
    ['Bb4', 0.5], ['G4', 0.5], ['Eb4', 1], ['C4', 1], [null, 1],
    [null, 8],
]);
const RESPONSE = [['C5', 1], ['Bb4', 0.5], ['G4', 0.5], ['Bb4', 1], ['G4', 1], ['Eb4', 1], ['C4', 2]];

export const WORK_SONG_PROGRESSIONS = [
    { id: 'call-and-response', label: 'Call and response', tempo: 76, loop: true,
        sounds: { chords: 'cello', melody: 'cello' }, drums: HAMMER, melody: CALL,
        chords: [
            { symbol: '', beats: 9, notes: [] },
            ...RESPONSE.map(([name, beats]) => {
                const midi = Tone.Frequency(name).toMidi();
                return { symbol: '', beats, notes: [midi - 12, midi] };
            }),
        ] },
];

/** The twelve-bar blues in C, I7 IV7 V7, one bar each. */
const TWELVE_BAR = [
    ['C7', 'I7'], ['C7', 'I7'], ['C7', 'I7'], ['C7', 'I7'],
    ['F7', 'IV7'], ['F7', 'IV7'], ['C7', 'I7'], ['C7', 'I7'],
    ['G7', 'V7'], ['F7', 'IV7'], ['C7', 'I7'], ['G7', 'V7'],
];
const SHUFFLE = FEEL_PATTERNS.find(p => p.id === 'shuffle');
const third = 1 / 3;

/**
 * The work song's call and response (see WORK_SONG_PROGRESSIONS) sung as an AAB blues
 * verse in shuffled eighths: each line is a two-bar call and a two-bar answer, played
 * softer as an instrument would fill. The first call is repeated over IV, and the third
 * line answers with a new call over V and IV, landing on C in bar 11. The verse is
 * syncopated so it stays clear of the chords struck on each downbeat: it enters on the
 * shuffled "and" after a beat, and a note pushed onto the "and" of 4 ties over the bar
 * line.
 */
const thirds = n => n * third;
const soft = list => list.map(([name, beats]) => [name, beats, { velocity: 0.65 }]);
const BLUES_CALL = [
    [null, thirds(2)], ['G4', thirds(1)], ['Bb4', thirds(2)], ['C5', thirds(4)], [null, thirds(2)], ['Bb4', thirds(3)],
    ['G4', thirds(1)], ['Eb4', thirds(2)], ['C4', thirds(4)], [null, thirds(3)],
];
const BLUES_ANSWER = soft([
    [null, thirds(2)], ['C5', thirds(1)], ['Bb4', thirds(2)], ['G4', thirds(1)], ['Bb4', thirds(2)], ['G4', thirds(3)], ['Eb4', thirds(3)],
    ['C4', thirds(7)], [null, thirds(3)],
]);
const BLUES_VERSE = melody([
    ...BLUES_CALL, ...BLUES_ANSWER,
    ...BLUES_CALL, ...BLUES_ANSWER,
    [null, thirds(2)], ['G4', thirds(1)], ['Bb4', thirds(2)], ['D5', thirds(4)], [null, thirds(2)], ['C5', thirds(3)],
    ['Bb4', thirds(1)], ['G4', thirds(2)], ['F4', thirds(4)], [null, thirds(3)],
    ...soft([[null, thirds(2)], ['C5', thirds(1)], ['Bb4', thirds(2)], ['G4', thirds(1)], ['Eb4', thirds(2)], ['C4', thirds(4)]]),
    [null, 4],
]);

export const BLUES_PROGRESSIONS = [
    { id: 'twelve-bar', label: 'Twelve-bar blues', tempo: 112, loop: true, drums: SHUFFLE,
        // The boogie bass: up the chord to the sixth and flat seventh and back, in
        // shuffled eighths (long, short).
        riff: [[0, 2 * third], [4, third], [7, 2 * third], [9, third], [10, 2 * third], [9, third], [7, 2 * third], [4, third]],
        melody: BLUES_VERSE,
        chords: chords(4, TWELVE_BAR) },
];

/**
 * A blues phrase over two bars of C7, struck once a bar as just its root and 7th, that
 * uses both thirds, in shuffled eighths (long, short). E♭, the blue third, is marked
 * (`mark`): first bent up a semitone to E, as a guitarist bends into the 3rd, then,
 * after a run up the blues scale and back, bent a quarter tone sharp before the phrase
 * lands on C. Played on the Synth lead, which can bend; no bass or drums.
 */
export const BLUE_NOTE_PROGRESSIONS = [
    { id: 'blue-third', label: 'Blue third over C7', tempo: 100, loop: true,
        // Only the root and the 7th (C3, B♭3), so the 3rd is the phrase's own.
        chords: chords(4, [['C7', 'I7'], ['C7', 'I7']]).map(c => ({ ...c, notes: [48, 58] })),
        melody: melody([
            ['Eb4', 1, { mark: true, bend: 1, bendAt: 0.25, bendBeats: 0.15 }],
            ['G4', 2 * third], ['Bb4', third],
            ['C5', 2 * third], ['Bb4', third], ['G4', 2 * third], ['E4', third],
            ['Eb4', 2 * third, { mark: true, bend: 0.5, bendAt: third, bendBeats: 0.15 }], ['C4', 1], [null, 2 + third],
        ]) },
];

export const JAZZ_BLUES_PROGRESSIONS = [
    { id: 'basic-blues', label: 'Basic blues', tempo: 132, loop: true, chords: chords(4, TWELVE_BAR) },
    { id: 'jazz-blues', label: 'Jazz blues', tempo: 132, loop: true, chords: [
        ...chords(4, [['C7', 'I7'], ['F7', 'IV7'], ['C7', 'I7']]),
        ...chords(2, [['Gm7', 'ii7/IV'], ['C7', 'V7/IV']]),
        ...chords(4, [['F7', 'IV7'], ['F♯dim7', '♯iv°7'], ['C7', 'I7'], ['A7', 'V7/ii'], ['Dm7', 'ii7'], ['G7', 'V7']]),
        ...chords(2, [['C7', 'I7'], ['A7', 'V7/ii'], ['Dm7', 'ii7'], ['G7', 'V7']]),
    ] },
    { id: 'bird-blues', label: 'Bird blues', tempo: 132, loop: true, chords: [
        ...chords(4, [['Cmaj7', 'Imaj7']]),
        ...chords(2, [
            ['Bm7♭5', 'iiø/vi'], ['E7', 'V7/vi'], ['Am7', 'vi7'], ['D7', 'V7/V'], ['Gm7', 'ii7/IV'], ['C7', 'V7/IV'],
        ]),
        ...chords(4, [['F7', 'IV7']]),
        ...chords(2, [
            ['Fm7', 'iv7'], ['B♭7', '♭VII7'], ['Em7', 'iii7'], ['A7', 'V7/ii'], ['E♭m7', '♭iii7'], ['A♭7', '♭VI7'],
        ]),
        ...chords(4, [['Dm7', 'ii7'], ['G7', 'V7']]),
        ...chords(2, [['Cmaj7', 'Imaj7'], ['A7', 'V7/ii'], ['Dm7', 'ii7'], ['G7', 'V7']]),
    ] },
];

/**
 * The first eight bars of "Edelweiss" (Richard Rodgers, 1959), a waltz in 3/4, in C:
 * a melody of long notes that leaves most beats unplayed.
 */
const EDELWEISS = melody([
    ['E4', 2], ['G4', 1], ['D5', 3], ['C5', 2], ['G4', 1], ['F4', 3],
    ['E4', 2], ['E4', 1], ['E4', 1], ['F4', 1], ['G4', 1], ['A4', 3], ['G4', 3],
]);
const EDELWEISS_CHORDS = chords(3, [['C'], ['G7'], ['C'], ['F'], ['C'], ['Am'], ['D7'], ['G7']]);

export const WALTZ_PROGRESSIONS = [
    { id: 'melody-alone', label: 'Melody alone', tempo: 108, loop: true, melody: EDELWEISS,
        chords: EDELWEISS_CHORDS.map(() => ({ symbol: '', beats: 3, notes: [] })) },
    { id: 'oom-pah-pah', label: 'Oom-pah-pah', tempo: 108, loop: true, melody: EDELWEISS, chords: EDELWEISS_CHORDS,
        comp: [['bass', 1], ['upper', 1], ['upper', 1]] },
    { id: 'chord-on-one', label: 'Chord on 1', tempo: 108, loop: true, melody: EDELWEISS, chords: EDELWEISS_CHORDS,
        comp: [['all', 3]] },
];

/** A chord voiced by hand: `notes` are MIDI numbers, the bass first. */
const hv = (symbol, roman, notes, beats = 4) => ({ symbol, roman, notes, beats });

// ── Barry Harris's sixth diminished scale ──

/** The major and minor sixth diminished scales on C: the scale with ♯5 added, in semitones. */
const MAJOR_SIXTH_DIMINISHED = [0, 2, 4, 5, 7, 8, 9, 11];
const MINOR_SIXTH_DIMINISHED = [0, 2, 3, 5, 7, 8, 9, 11];

/**
 * A sixth diminished scale harmonized in four-part close position, each note of the
 * scale at the bottom of its chord, up an octave and back down, one chord a beat. The
 * notes alternate between the sixth chord (its inversions) and the diminished seventh
 * chord (all four of them the same notes), so each chord takes the four scale notes
 * from its own, every other one.
 */
function sixthDiminishedChords(steps, sixth) {
    const scale = [...steps, ...steps.map(s => s + 12)];
    const names = ['C', 'D', sixth === 'm6' ? 'E♭' : 'E', 'F', 'G', 'G♯', 'A', 'B'];
    const tonic = sixth === 'm6' ? 'i6' : 'I6';
    const chord = i => {
        const notes = [0, 2, 4, 6].map(k => C - 12 + scale[i + k]);
        const bass = names[i % 8];
        return i % 2
            ? { symbol: `${bass}°7`, beats: 1, roman: 'vii°7', notes }
            : { symbol: i % 8 ? `C${sixth}/${bass}` : `C${sixth}`, beats: 1, roman: tonic, notes };
    };
    const up = Array.from({ length: 9 }, (_, i) => chord(i));
    const down = up.slice(0, 8).reverse();
    return [...up, ...down.slice(0, -1), { ...down.at(-1), beats: 3 }];
}

export const SIXTH_DIMINISHED_PROGRESSIONS = [
    { id: 'major-sixth-diminished', label: 'Major 6th diminished', tempo: 96,
        chords: sixthDiminishedChords(MAJOR_SIXTH_DIMINISHED, '6') },
    { id: 'minor-sixth-diminished', label: 'Minor 6th diminished', tempo: 96,
        chords: sixthDiminishedChords(MINOR_SIXTH_DIMINISHED, 'm6') },
];

/**
 * A short tune in C harmonized with the sixth diminished scale, major or minor (every E flat
 * then): each melody note is the top of the scale's chord it belongs to, the sixth chord or
 * the diminished seventh, with the second voice from the top dropped an octave (drop 2), so
 * the voices are spread and each moves by a scale step. Bass notes come on the strong beats
 * only; over G the diminished chord is G7♭9. Under the last, held note the inner voices
 * move to the diminished chord and back. `plain` is the same tune over one chord a bar.
 */
function sixthDiminishedTune(minor) {
    const flat = midi => (minor && midi % 12 === 4 ? midi - 1 : midi);
    const six = minor ? 'Cm6' : 'C6', E = minor ? 'E♭' : 'E', tonic = minor ? 'i6' : 'I6';
    // The three voices under each melody note (MIDI).
    const under = { 72: [57, 64, 67], 74: [59, 65, 68], 76: [60, 67, 69], 77: [62, 68, 71], 79: [64, 69, 72], 80: [65, 71, 74], 81: [67, 72, 76] };
    // [melody note, beats, bass note (none: the chord passes without one)]
    const steps = [[76, 1, 36], [77, 1], [79, 2, 40], [81, 1, 43], [80, 1], [79, 1, 36], [76, 1],
        [77, 1, 43], [76, 1], [74, 2, 43], [72, 1, 36], [74, 1], [72, 2, 36]];
    const chords = steps.map(([top, beats, bass]) => {
        const dim = [74, 77, 80].includes(top);
        const upper = under[top].map(flat);
        const [symbol, roman] = dim ? (bass ? ['G7(♭9)', 'V7(♭9)'] : ['Bdim7', 'vii°7'])
            : [bass === 40 ? `${six}/${E}` : bass === 43 ? `${six}/G` : six, tonic];
        // Without a bass note, the lowest voice stands in for it and all of them are struck.
        return hv(symbol, roman, bass ? [flat(bass), ...upper] : upper, beats);
    });
    const tune = steps.slice(0, 10).map(([midi, beats]) => ({ midi: flat(midi), beats }));
    const plain = [[six, tonic, [36, 55, 64, 69]], [six, tonic, [36, 55, 64, 69]], ['G7', 'V7', [43, 53, 59, 62]], [six, tonic, [36, 55, 64, 69]]]
        .map(([symbol, roman, notes]) => hv(symbol, roman, notes.map(flat)));
    return { melody: [...tune, { midi: 72, beats: 4 }], chords, plain };
}

export const SIXTH_DIMINISHED_TUNES = (() => {
    const major = sixthDiminishedTune(false), minor = sixthDiminishedTune(true);
    return [
        { id: 'tune-plain', label: 'Plain chords', melody: major.melody, chords: major.plain },
        { id: 'tune-harmonized', label: 'Harmonized', melody: major.melody, chords: major.chords },
        { id: 'tune-minor', label: 'In minor', melody: minor.melody, chords: minor.chords },
    ].map(p => ({ tempo: 72, loop: true, bar: 4, sounds: { chords: 'piano', melody: 'piano', levels: { melody: 4 } }, ...p }));
})();

/**
 * A two-bar line of eighth notes running down from C6 over a held C6, with a click on
 * every beat: down the major scale, where the chord tones drift off the beats, and down
 * the major sixth diminished scale, where they stay on them.
 */
function eighthNoteLine(steps) {
    const down = [];
    for (let octave = 2; down.length < 16; octave--) {
        for (let i = steps.length - 1; i >= 0 && down.length < 16; i--) {
            const midi = C + octave * 12 + steps[i];
            if (midi <= C + 24) down.push(midi);
        }
    }
    return down.map(midi => ({ midi, beats: 0.5 }));
}

export const BEBOP_LINE_PROGRESSIONS = [
    { id: 'major-scale-line', label: 'Major scale', melody: eighthNoteLine(MAJOR_STEPS) },
    { id: 'sixth-diminished-line', label: '6th diminished scale', melody: eighthNoteLine(MAJOR_SIXTH_DIMINISHED) },
].map(p => ({
    ...p, tempo: 132, loop: true, drums: pulsePattern(4), comp: [['all', 2]],
    chords: [{ symbol: 'C6', beats: 8, roman: 'I6', notes: [C - 12, C - 8, C - 5, C - 3], alt: [C - 12, C - 5, C - 3, C + 2] }],
}));

/**
 * Bebop phrases over a ii–V–I in C, in the manner Barry Harris taught: eighth notes with
 * the chord tones on the beats, the ii heard as its V (one dominant scale for both
 * bars), and the 7th of G7 falling to the 3rd of the tonic. Each is two bars of eighth
 * notes and a held note, over hand-voiced chords low enough to stay clear of the line,
 * with a click on every beat.
 */
const PHRASE_CHORDS = {
    'Dm7': { symbol: 'Dm7', roman: 'ii7', notes: [38, 48, 53, 57] },
    'Dm7♭5': { symbol: 'Dm7♭5', roman: 'iiø7', notes: [38, 48, 53, 56] },
    'G7': { symbol: 'G7', roman: 'V7', notes: [43, 47, 53] },
    'C6': { symbol: 'C6', roman: 'I6', notes: [36, 52, 55, 57] },
    'Cm6': { symbol: 'Cm6', roman: 'i6', notes: [36, 51, 55, 57] },
};

function iiVPhrase(id, label, [ii, v, i], bar1, bar2, landing) {
    return {
        id, label, tempo: 132, loop: true, drums: pulsePattern(4),
        chords: [ii, v, i].map(name => ({ ...PHRASE_CHORDS[name], beats: 4 })),
        melody: [...melody([...bar1, ...bar2].map(n => [n, 0.5])), ...melody([[landing, 4]])],
    };
}

export const BEBOP_II_V_PROGRESSIONS = [
    iiVPhrase('one-scale', 'One scale for ii–V', ['Dm7', 'G7', 'C6'],
        ['G5', 'F#5', 'F5', 'E5', 'D5', 'C5', 'B4', 'A4'],
        ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'F#5'], 'G5'),
    iiVPhrase('down-and-up', 'Down and up', ['Dm7', 'G7', 'C6'],
        ['C5', 'B4', 'A4', 'G4', 'F4', 'E4', 'D4', 'C4'],
        ['B3', 'C4', 'D4', 'E4', 'F4', 'F#4', 'G4', 'Ab4'], 'G4'),
    iiVPhrase('minor-diminished', 'Minor, diminished', ['Dm7♭5', 'G7', 'Cm6'],
        ['D4', 'F4', 'Ab4', 'B4', 'D5', 'F5', 'Ab5', 'G5'],
        ['F5', 'Eb5', 'D5', 'C5', 'B4', 'Ab4', 'G4', 'F4'], 'Eb4'),
];

// ── Timing of eighth notes ──

/**
 * Where a pair of eighth notes falls in its beat, in beats from the beat: `first` (0 is
 * on the beat, negative a little ahead of it) and `second` (0.5 is even, 2/3 the
 * triplet swing).
 */
export const STRAIGHT_EIGHTHS = { first: 0, second: 0.5 };
export const SWUNG_EIGHTHS = { first: 0, second: 2 / 3 };
// Both a little behind the beat, with a slight swing (the first of each pair lasts 0.58 of a
// beat, between even eighths and the triplet).
export const LAID_BACK_EIGHTHS = { first: 0.12, second: 0.7 };
// For improvised lines: later and nearly even (0.54 of a beat).
export const LAID_BACK_SHUFFLE = { first: 1 / 6, second: 2 / 3 + 0.04 };

// ── Improvisation ──

/**
 * Backing for improvising with pentatonics over the blues: the shuffle, with no written
 * melody and a slower bass (two long notes a bar, then short ones leading to the next root), and the two pentatonics a player can use over it (`playScales`). The
 * pentatonic set adds the Motown and disco grooves (see PENTATONIC_GROOVES).
 */
const SHUFFLE_BLUES = BLUES_PROGRESSIONS[0];

/**
 * A bass line bar by bar, as a riff for each chord: the root for two beats, a second long
 * note, then one or two very short notes (a third of a beat each) at the end of the bar
 * that lead into the next root. Each bar is `[root, second, ...approach]` in MIDI.
 */
const approachBass = bars => bars.map(([root, second, ...approach]) => [[0, 2],
    [second - root, 2 - approach.length * third], ...approach.map(midi => [midi - root, third])]);
// C3, F2, and G2 for the roots; the approach is by half steps, from below or above.
const BLUES_BASS = approachBass([
    [48, 43, 46, 47], [48, 43, 47], [48, 43, 46, 47], [48, 43, 42],
    [41, 48, 39, 40], [41, 45, 46, 47], [48, 43, 46, 47], [48, 40, 41, 42],
    [43, 38, 39, 40], [41, 45, 46, 47], [48, 40, 41, 42], [43, 50, 49],
]);
// Rootless voicings (3rd, 7th, 9th, 13th) opened up, so no two notes are closer than a
// third and each stands apart on the keyboard; the voices move by a step or two at most.
const BLUES_VOICINGS = { C7: [48, 58, 64, 69, 74], F7: [41, 57, 63, 67, 74], G7: [43, 59, 65, 69, 76] };
export const PENTATONIC_PROGRESSIONS = [
    { ...SHUFFLE_BLUES, id: 'blues', label: 'Blues', melody: [],
        chords: SHUFFLE_BLUES.chords.map((chord, i) => ({ ...chord, riff: BLUES_BASS[i], notes: BLUES_VOICINGS[chord.symbol] })),
        playScales: [
            { label: 'major pentatonic', notes: ['C', 'D', 'E', 'G', 'A'] },
            { label: 'minor pentatonic', notes: ['C', 'E♭', 'F', 'G', 'B♭'] },
        ] },
];

/** A chord with the name of the scale played over it, for phrases with a Scale readout. */
const over = (symbol, roman, scale, beats = 4, scaleRoot) => ({ symbol, roman, beats, scale, ...(scaleRoot ? { scaleRoot } : {}) });

/**
 * A chord as improviseLine takes it: the notes its symbol names (those its scale has, so a
 * plain 5th is left out under an altered scale), its 3rd and 7th (or 6th), and its scale. With
 * a `scaleRoot`, the scale starts there and is all there is to land on.
 */
function improvisedOver(symbol, steps, beats, scaleRoot) {
    const { root, intervals } = parseChord(symbol);
    const at = (from, list) => list.map(i => (from + i) % 12);
    const scale = at(scaleRoot ? parsePitchClass(scaleRoot) : root, steps);
    return {
        beats, scale, tones: scaleRoot ? scale : at(root, intervals).filter(note => scale.includes(note)),
        guides: at(root, [intervals.includes(4) ? 4 : 3, [11, 10, 9].find(i => intervals.includes(i))]),
    };
}

/** A `vary` that improvises a new melody over `parts` (see improvisedOver) on every pass, laid back. */
function improvisedPasses(parts, range) {
    const pass = improviseLoop(parts, range);
    return () => ({ melody: laidBack(pass()) });
}

/** An improvised line in even eighths played laid back, a last note with a `tie` held past the end. */
function laidBack(melody) {
    return swingEighths(melody, LAID_BACK_SHUFFLE).map(({ tie, ...note }) => (tie ? { ...note, gate: (note.beats + tie) / note.beats } : note));
}

/**
 * Chords with their chord scales (`[symbol, roman, scale, scaleRoot?]`, one bar each), and a
 * new improvised phrase over them on every pass (`vary`; see improviseLoop), laid back like
 * the random line of CHORD_TONE_PROGRESSIONS. The phrase lands on the notes the symbol
 * names, most often its 3rd or 7th (or 6th), and moves through the scale. A scale with its own
 * `scaleRoot` (an arpeggio from another root) is all the phrase has to land on, too. The
 * phrase ends as it reaches the chord before the last, and rests through the last one, or
 * without `rests` ends as it reaches the last one.
 */
function improvisedPhrases(list, range, rests = true) {
    const vary = improvisedPasses((rests ? list.slice(0, -1) : list).map(([symbol, , scale, scaleRoot], i, all) =>
        improvisedOver(symbol, scale.steps, rests && i === all.length - 1 ? 8 : 4, scaleRoot)), range);
    return { chords: list.map(([symbol, roman, scale, scaleRoot]) => ({ ...over(symbol, roman, scale.name, 4, scaleRoot), steps: scale.steps })), ...vary(), vary };
}

// The chords of a ii–V–I with the scales used over them.
const II_DORIAN = ['Dm7', 'ii7', chordScale(MAJOR_MODES, 1)];
const II_LOCRIAN = ['Dm7♭5', 'iiø7', chordScale(MAJOR_MODES, 6)];
const II_LOCRIAN_2 = ['Dm7♭5', 'iiø7', chordScale(MELODIC_MINOR, 5)];
const V_MIXOLYDIAN = ['G7', 'V7', chordScale(MAJOR_MODES, 4)];
const V_ALTERED = ['G7alt', 'V7alt', chordScale(MELODIC_MINOR, 6)];
const V_HALF_WHOLE = ['G7(♭9)', 'V7(♭9)', HALF_WHOLE];
const V_TRITONE = ['D♭7(♯11)', 'subV7', chordScale(MELODIC_MINOR, 3)];
const V_PHRYGIAN_DOMINANT = ['G7(♭9, ♭13)', 'V7', chordScale(HARMONIC_MINOR, 4)];
// The diminished seventh a half step above the root of V: A♭°7 (A♭, B, D, F) is G7♭9
// without its root.
const V_DIMINISHED = ['G7(♭9)', 'V7(♭9)', { steps: [0, 3, 6, 9], name: 'diminished 7th' }, 'A♭'];
const I_MAJOR = ['Cmaj7', 'Imaj7', chordScale(MAJOR_MODES, 0)];
const I_MINOR = ['Cm6', 'i6', chordScale(MELODIC_MINOR, 0)];
// And, in major, the VI7 that leads back to the ii when it repeats.
const VI_MAJOR = ['A7', 'VI7', chordScale(HARMONIC_MINOR, 4)];

/**
 * The chords of the ii–V–I–VI7 vamp, and of the same turnaround from the I, as a pianist's left
 * hand would play them: shells of the root, 3rd, and 7th (or 6th), each within an octave and
 * below everything the right hand plays. Two have their 5th as well: Cm6, a diminished triad
 * without it, and A7.
 */
const VAMP_SHELLS = {
    Dm7: [50, 53, 60], 'Dm7♭5': [50, 53, 60],
    G7: [43, 47, 53], G7alt: [43, 47, 53], 'G7(♭9)': [43, 47, 53], 'G7(♭9, ♭13)': [43, 47, 53],
    'D♭7(♯11)': [49, 53, 59],
    Cmaj7: [48, 52, 59], C6: [48, 52, 57], Cm6: [48, 51, 55, 57],
    A7: [45, 49, 52, 55],
};
/** Where a line improvised over them stays: never below E♭4, a minor third above their highest note. */
const VAMP_LINE_RANGE = { low: 65, high: 79, floor: 63 };
/**
 * Its comping, the same in every bar, in swung eighths: the chord on 1, and again
 * ahead of beat 3, on the "and" of 2, both the same length.
 */
const VAMP_COMP = [['all', 4 / 3], [null, 1 / 3], ['all', 4 / 3], [null, 1]];

/**
 * Four bars of chords with a chord scale each (`[symbol, roman, scale, scaleRoot?]`), looping:
 * the scales run up over the held chords and, as `phrases`, a new phrase improvised from them on
 * every pass, over a jazz vamp of the same chords on a piano under a piano melody a little
 * louder than them. `shells` are the chords' voicings, and `runShells` those that differ under
 * the runs, where a run starts a half step above the 7th: the triad alone. `range` and `rests`
 * as in improvisedPhrases.
 */
function scalesAndPhrases([id, label, list], { shells = VAMP_SHELLS, runShells = { Cmaj7: [48, 52, 55] }, range = VAMP_LINE_RANGE, rests = true } = {}) {
    const voiced = (p, voicings) => ({ ...p, chords: p.chords.map(chord => ({ ...chord, notes: voicings[chord.symbol] })) });
    // The last two bars are one chord when they are the same.
    const held = list.at(-1) === list.at(-2);
    const runs = (held ? list.slice(0, -1) : list).map(([symbol, roman, scale, scaleRoot], i, all) =>
        [symbol, roman, scale, held && i === all.length - 1 ? 8 : 4, scaleRoot]);
    return { id, label, tempo: 120, loop: true, bar: 4, ...voiced(chordScaleRuns(runs), { ...shells, ...runShells }),
        phrases: { ...voiced(improvisedPhrases(list, range, rests), shells), comp: VAMP_COMP,
            sounds: { chords: 'piano', melody: 'piano', levels: { melody: 4 } } } };
}

/** The ii–V–I–VI7 (ii–V–i–i in minor), named for what is played over V, as scales and as phrases. */
export const TWO_FIVE_IMPROVISATION = [
    ['mixolydian', 'Mixolydian', [II_DORIAN, V_MIXOLYDIAN, I_MAJOR, VI_MAJOR]],
    ['altered', 'Altered', [II_DORIAN, V_ALTERED, I_MAJOR, VI_MAJOR]],
    ['diminished', 'Half-whole diminished', [II_DORIAN, V_HALF_WHOLE, I_MAJOR, VI_MAJOR]],
    ['diminished-half-step-up', 'Diminished, half step up', [II_DORIAN, V_DIMINISHED, I_MAJOR, VI_MAJOR]],
    ['tritone-substitute', 'Tritone substitute', [II_DORIAN, V_TRITONE, I_MAJOR, VI_MAJOR]],
    ['harmonic-minor', 'Harmonic minor', [II_LOCRIAN, V_PHRYGIAN_DOMINANT, I_MINOR, I_MINOR]],
    ['minor-altered', 'Altered, in minor', [II_LOCRIAN_2, V_ALTERED, I_MINOR, I_MINOR]],
].map(entry => scalesAndPhrases(entry));

/** The pitch classes a chord symbol names. */
const chordTones = symbol => {
    const { root, intervals } = parseChord(symbol);
    return intervals.map(i => (root + i) % 12);
};
/** Written figures for improviseLine's `cells`, as MIDI notes. */
const cells = (...list) => list.map(names => names.split(' ').map(name => melody([[name, 1]])[0].midi));
// Over G7 the note the sixth diminished scale of C adds is A♭, the ♭9: at the top of the
// diminished arpeggio, or falling to G.
const V_SIXTH_DIMINISHED = cells('Ab4 G4 F4 D4', 'G4 Ab4 G4 F4', 'D5 F5 Ab5 G5', 'B4 Ab4 G4 F4',
    'B4 D5 F5 Ab5 G5 F5', 'Ab5 F5 D5 B4 C5 D5', 'F5 D5 B4 Ab4 G4 F4');
/**
 * The same vamp improvised from one scale, the sixth diminished of the tonic (major or
 * minor), for Barry Harris's bebop scale: every phrase has the note it adds between the 5th and
 * 6th, G♯ in C, in figures that suit the chord. Over Dm7 it leads to A or passes down to G; over
 * Dm7♭5 it is the ♭5; over C6 or Cm6 it passes between the chord's G and A, off the beat.
 * Each chord is `[symbol, roman, scale, cells]`, the scale in semitones above C.
 */
export const BEBOP_PHRASE_PROGRESSIONS = [
    ['major', 'Major', [
        ['Dm7', 'ii7', MAJOR_STEPS, cells('A4 G#4 A4 C5', 'A4 G#4 G4 F4', 'B4 G#4 A4 F4', 'C5 B4 A4 G#4 G4 F4', 'F4 A4 G#4 A4 C5 E5')],
        ['G7', 'V7', MAJOR_STEPS, V_SIXTH_DIMINISHED],
        ['C6', 'I6', MAJOR_STEPS, cells('C5 B4 A4 G#4 G4', 'E4 G4 A4 G#4 G4', 'G4 G#4 A4 C5 E5', 'E5 C5 A4 G#4 G4 E4', 'A4 G#4 G4 E4')],
    ], ['A7', 'VI7']],
    ['minor', 'Minor', [
        ['Dm7♭5', 'iiø7', [0, 2, 3, 5, 7, 8, 11], cells('C5 Ab4 G4 F4', 'D5 C5 Ab4 G4', 'D5 F5 Ab5 G5 F5 D5', 'F5 D5 C5 Ab4 G4 F4')],
        ['G7', 'V7', [0, 2, 3, 5, 7, 8, 11], V_SIXTH_DIMINISHED],
        ['Cm6', 'i6', [0, 2, 3, 5, 7, 9, 11], cells('C5 B4 A4 G#4 G4', 'Eb4 G4 A4 G#4 G4', 'G4 G#4 A4 C5 Eb5', 'Eb5 C5 A4 G#4 G4 Eb4', 'A4 G#4 G4 Eb4')],
    ], ['Cm6', 'i6']],
].map(([id, label, list, last]) => {
    const parts = list.map(([symbol, , steps, figures], i) =>
        ({ ...improvisedOver(symbol, steps, i === list.length - 1 ? 8 : 4, 'C'), tones: chordTones(symbol), cells: figures }));
    const vary = improvisedPasses(parts, { ...VAMP_LINE_RANGE, include: 8 });
    return { id, label, tempo: 120, loop: true, bar: 4, comp: VAMP_COMP,
        sounds: { chords: 'piano', melody: 'piano', levels: { melody: 4 } }, ...vary(), vary,
        chords: [...list, last].map(([symbol, roman]) => ({ symbol, roman, beats: 4, notes: VAMP_SHELLS[symbol] })) };
});

/**
 * Eight bars of the ii–V–I vamp, improvised in three ways, new on every pass: from one motif
 * (motif.js), whose bars are labeled with what happens to it, as phrases with nothing in common,
 * and going back and forth between
 * motifs and free phrases.
 */
export const MOTIF_PROGRESSIONS = (() => {
    const I_SIX = ['C6', 'I6', chordScale(MAJOR_MODES, 0)];
    const list = [II_DORIAN, V_MIXOLYDIAN, I_MAJOR, VI_MAJOR, II_DORIAN, V_MIXOLYDIAN, I_SIX, I_SIX];
    const bars = (names = []) => list.map(([symbol, roman], i) => ({ symbol, roman, beats: 4, notes: VAMP_SHELLS[symbol], ...(names[i] ? { fn: names[i] } : {}) }));
    const parts = list.map(([symbol, , scale]) => improvisedOver(symbol, scale.steps, 4));
    const from = make => () => {
        const { melody: played, names } = make(parts);
        return { chords: bars(names), melody: laidBack(played) };
    };
    const develop = from(developMotif), mix = from(mixLoop(parts));
    const unrelated = freeLoop(parts), apart = () => ({ melody: laidBack(unrelated().melody) });
    return [
        { id: 'one-motif', label: 'One motif', ...develop(), vary: develop },
        { id: 'unrelated', label: 'Unrelated phrases', chords: bars(), ...apart(), vary: apart },
        { id: 'mixed', label: 'Mixed', ...mix(), vary: mix },
    ].map(p => ({ tempo: 120, loop: true, bar: 4, comp: VAMP_COMP, sounds: { chords: 'piano', melody: 'piano', levels: { melody: 4 } }, ...p }));
})();

/** One written phrase over ii–V–I, Dorian then Mixolydian, the same on every pass (for the band-mix demo). */
export const TWO_FIVE_LINE = [
    { id: 'mixolydian', label: 'Mixolydian', tempo: 120, loop: true,
        chords: [over('Dm7', 'ii7', 'Dorian'), over('G7', 'V7', 'Mixolydian'), over('Cmaj7', 'Imaj7', 'Ionian')],
        melody: melody([
            ['D5', 0.5], ['E5', 0.5], ['F5', 0.5], ['A5', 0.5], ['C6', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5],
            ['F5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5], ['A4', 0.5], ['G4', 0.5], ['F4', 0.5],
            ['E4', 4]]) },
];

/** Left-hand voicings, like VAMP_SHELLS, for JAZZ_CHORD_PROGRESSIONS; the augmented dominants have their ♯5. */
const JAZZ_CHORD_SHELLS = {
    ...VAMP_SHELLS, 'D7(♯11)': [50, 54, 60], Fm7: [53, 56, 63], 'B♭7(♯11)': [46, 50, 56], 'C♯dim7': [49, 52, 55, 58],
    'C7♯5': [48, 52, 56, 58], Fmaj7: [53, 57, 64], 'G7♯5': [55, 59, 63, 65],
};

/**
 * Chords outside the plain ii–V and the scales that go with them, as scales and as phrases:
 * Lydian dominant on dominants that do not resolve down a fifth, whole tone on augmented
 * dominants, and the diminished scales on a passing diminished chord and a dominant with a flat
 * 9th. Each ends on the I. Where the chords reach higher, so does the line.
 */
export const JAZZ_CHORD_PROGRESSIONS = [
    [['ii7-lydian-dominant', 'II7', [['D7(♯11)', 'II7', chordScale(MELODIC_MINOR, 3)], II_DORIAN, V_MIXOLYDIAN, I_MAJOR]]],
    [['backdoor-lydian-dominant', '♭VII7', [['Fm7', 'iv7', chordScale(MAJOR_MODES, 1)],
        ['B♭7(♯11)', '♭VII7', chordScale(MELODIC_MINOR, 3)], I_MAJOR, I_MAJOR]], { range: { low: 67, high: 79, floor: 65 }, rests: true }],
    [['augmented-whole-tone', '7♯5', [['C7♯5', 'V7♯5/IV', WHOLE_TONE], ['Fmaj7', 'IVmaj7', chordScale(MAJOR_MODES, 3)],
        ['G7♯5', 'V7♯5', WHOLE_TONE], I_MAJOR]], { range: { low: 69, high: 81, floor: 67 }, runShells: { Cmaj7: [48, 52, 55], Fmaj7: [53, 57, 60] } }],
    [['diminished', 'Diminished', [['C♯dim7', '♯i°7', WHOLE_HALF], II_DORIAN, V_HALF_WHOLE, I_MAJOR]]],
].map(([entry, options]) => scalesAndPhrases(entry, { shells: JAZZ_CHORD_SHELLS, rests: false, ...options }));

// ── Pentatonics over jazz chords ──

const PENTATONICS = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10] };

/**
 * Chords, each with a pentatonic scale on its own root (`scaleRoot`, a note name in C)
 * run up over it in eighth notes: `[symbol, roman, scaleRoot, 'major' | 'minor', beats = 4]`.
 * The chord keeps the scale's name and root for the Scale readout.
 */
function pentatonicRuns(list) {
    const melody = [];
    const chordList = list.map(([symbol, roman, scaleRoot, kind, beats = 4]) => {
        const steps = PENTATONICS[kind];
        const root = C + ((parseNote(scaleRoot).semitones % 12) + 12) % 12;
        [...steps, ...steps.map(s => s + 12)].slice(0, 8).forEach(s => melody.push({ midi: root + s, beats: 0.5 }));
        if (beats > 4) melody.push({ midi: null, beats: beats - 4 });
        return { symbol, beats, roman, scale: `${kind} pentatonic`, steps, scaleRoot };
    });
    return { chords: chordList, melody };
}

/**
 * The same, but played vertically: each beat is a triplet of every other note of the
 * pentatonic (C, E, A, then D, G, C, … in C major pentatonic), climbing one step of the
 * scale per beat. The root sits in the octave from F♯3, so the shapes stay in range.
 */
function pentatonicSkips(list) {
    const melodyList = [];
    const chordList = list.map(([symbol, roman, scaleRoot, kind, beats = 4]) => {
        const steps = PENTATONICS[kind];
        const pc = ((parseNote(scaleRoot).semitones % 12) + 12) % 12;
        const root = C + pc - (pc >= 6 ? 12 : 0);
        const ext = [0, 1, 2].flatMap(o => steps.map(s => s + 12 * o));
        for (let k = 0; k < beats; k++) [ext[k], ext[k + 2], ext[k + 4]].forEach(s => melodyList.push({ midi: root + s, beats: 1 / 3 }));
        return { symbol, beats, roman, scale: `${kind} pentatonic`, scaleRoot };
    });
    return { chords: chordList, melody: melodyList };
}

/**
 * Pentatonic scales on other roots over jazz chords: three over each chord type, the
 * modern choices over a ii–V–I, and a pentatonic slipped a half step out and back.
 */
export const MODERN_PENTATONIC_PROGRESSIONS = [
    { id: 'on-maj7', label: 'On Cmaj7', ...pentatonicRuns([
        ['Cmaj7', 'I', 'C', 'major'], ['Cmaj7', 'V', 'G', 'major'], ['Cmaj7', 'vii', 'B', 'minor'],
    ]) },
    { id: 'on-m7', label: 'On Dm7', ...pentatonicRuns([
        ['Dm7', 'i', 'D', 'minor'], ['Dm7', 'v', 'A', 'minor'], ['Dm7', 'ii', 'E', 'minor'],
    ]) },
    { id: 'on-7', label: 'On G7', ...pentatonicRuns([
        ['G7', 'I', 'G', 'major'], ['G7sus4', 'v', 'D', 'minor'], ['G7alt', '♭iii', 'B♭', 'minor'],
        ['Cmaj7', 'vii', 'B', 'minor'],
    ]) },
    { id: 'ii-v-i', label: 'ii–V–I', ...pentatonicRuns([
        ['Dm7', 'ii', 'E', 'minor'], ['G7alt', '♭iii', 'B♭', 'minor'], ['Cmaj7', 'vii', 'B', 'minor', 8],
    ]) },
    { id: 'on-maj7-skips', label: 'On Cmaj7, skipping', ...pentatonicSkips([
        ['Cmaj7', 'I', 'C', 'major', 8],
    ]) },
    { id: 'ii-v-i-skips', label: 'ii–V–I, skipping', ...pentatonicSkips([
        ['Dm7', 'ii', 'E', 'minor'], ['G7alt', '♭iii', 'B♭', 'minor'], ['Cmaj7', 'vii', 'B', 'minor', 8],
    ]) },
    { id: 'side-slip', label: 'Side-slipping', ...pentatonicRuns([
        ['Cm7', 'in', 'C', 'minor'], ['Cm7', 'out', 'C♯', 'minor'], ['Cm7', 'in', 'C', 'minor'], ['Cm7', 'out', 'B', 'minor'],
    ]) },
].map(p => ({ ...p, tempo: 120, loop: true }));

// ── Outlining the changes ──

/** From the approach notes on, the lines are faster, with a hi-hat on 2 and 4 over held chords. */
const QUICK = { tempo: 180, drums: { ...HAT_TWO_FOUR, tracks: HAT_TWO_FOUR.tracks.map(t => ({ ...t, gain: 1.4 })) },
    sounds: { chords: 'piano', melody: 'piano', levels: { melody: 4 } } };
/** The turnaround Cmaj7–A7–Dm7–G7, one bar each, under the chord-tone lines, in the left hand (VAMP_SHELLS). */
const TURNAROUND = chords(4, [['Cmaj7', 'Imaj7'], ['A7', 'VI7'], ['Dm7', 'ii7'], ['G7', 'V7']])
    .map(chord => ({ ...chord, notes: VAMP_SHELLS[chord.symbol] }));
// For lines that start on C4, a half step above that Cmaj7: the left hand has the triad, and
// the right hand plays the 7th.
const TURNAROUND_FROM_C4 = TURNAROUND.map((chord, i) => (i === 0 ? { ...chord, notes: [48, 52, 55] } : chord));
const line = notes => melody(notes.map(n => (Array.isArray(n) ? n : [n, 0.5])));
// Chord tones on the beats, joined by steps, one bar per chord.
const STEPWISE = [
    ['E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'B4', 'A4'],
    ['G4', 'A4', 'C#5', 'D5', 'E5', 'F5', 'E5', 'D5'],
    ['C5', 'B4', 'A4', 'G4', 'F4', 'A4', 'C5', 'E5'],
    ['F5', 'E5', 'D5', 'C5', 'B4', 'A4', 'G4', 'D#4'],
];
// The scale over each chord of the turnaround: C major, except the dominant A7 leading to
// D minor (A Phrygian dominant, with B♭, C♯, and F).
const TURNAROUND_SCALES = { A7: [9, 10, 1, 2, 4, 5, 7] };
/** A random line over four times through the turnaround, in even eighths (see improviseLine). */
function randomChordToneLine() {
    const parts = TURNAROUND.map(({ symbol, beats }) => {
        const { root, intervals } = parseChord(symbol);
        const at = test => intervals.filter(test).map(i => (root + i) % 12);
        return { beats, tones: at(() => true), guides: at(i => [3, 4, 10, 11].includes(i)),
            scale: TURNAROUND_SCALES[symbol] ?? [0, 2, 4, 5, 7, 9, 11] };
    });
    return improviseLine(Array(4).fill(parts).flat(), VAMP_LINE_RANGE);
}
// Long chord tones, a bar to a chord, joined by the notes that lead into the next (marked): an
// enclosure, or one note a half step below. Then the same with the chord tones arriving early.
const lead = (name, beats = 0.5) => [name, beats, { mark: true, velocity: 0.72 }];
const APPROACHES = [
    ['E5', 3], lead('D5'), lead('C5'),
    ['C#5', 1], ['G5', 2], lead('E5', 1),
    ['F5', 2], [null, 1], lead('C5'), lead('A#4'),
    ['B4', 1], ['F5', 2], lead('D#5', 1),
];
const EARLY_APPROACHES = [
    ['E5', 2.5], lead('D5'), lead('C5'),
    ['C#5', 1], ['G5', 1.5], lead('E5'),
    ['F5', 2.5], [null, 0.5], lead('C5'), lead('A#4'),
    ['B4', 2], ['F5', 2], lead('D5', 1), lead('D#5'),
];

/**
 * Lines that spell out a turnaround from its chord tones: arpeggios up from each root,
 * arpeggios joined by moving to a near chord tone at each change, arpeggios that skip
 * around inside the chord but still join up, the guide tones
 * (3rds and 7ths), chord tones on the beats joined by steps, long chord tones joined by a note
 * or two (`phrases` has them syncopated, at a switch), and chord tones on beats 1
 * and 3 reached by enclosures (a note above and a note below the target); then longer
 * lines that mix them all at random. All are laid
 * back (LAID_BACK_SHUFFLE): nearly even, a little behind the beat.
 */
export const CHORD_TONE_PROGRESSIONS = [
    { id: 'arpeggios-root', label: 'From the root', chords: TURNAROUND_FROM_C4, melody: line([
        ['C4', 1], ['E4', 1], ['G4', 1], ['B4', 1], ['A4', 1], ['C#5', 1], ['E5', 1], ['G5', 1],
        ['D4', 1], ['F4', 1], ['A4', 1], ['C5', 1], ['G4', 1], ['B4', 1], ['D5', 1], ['F5', 1],
    ]) },
    { id: 'arpeggios', label: 'Connected', melody: line([
        ['E4', 1], ['G4', 1], ['B4', 1], ['C5', 1], ['C#5', 1], ['A4', 1], ['G4', 1], ['E4', 1],
        ['F4', 1], ['A4', 1], ['C5', 1], ['D5', 1], ['B4', 1], ['G4', 1], ['F4', 1], ['D4', 1],
    ]) },
    // Root–5th–3rd–7th, then from the 3rd, so that every change is crossed by a step.
    { id: 'arpeggios-skips', label: 'Skipping', chords: TURNAROUND_FROM_C4, melody: line([
        ['C4', 1], ['G4', 1], ['E4', 1], ['B4', 1], ['A4', 1], ['E5', 1], ['C#5', 1], ['G4', 1],
        ['F4', 1], ['D5', 1], ['A4', 1], ['C5', 1], ['B4', 1], ['F4', 1], ['G4', 1], ['D4', 1],
    ]) },
    { id: 'guide-tones', label: 'Guide tones', melody: line([
        ['E4', 2], ['B4', 2], ['G4', 2], ['C#5', 2], ['F4', 2], ['C5', 2], ['F4', 2], ['B4', 2],
    ]) },
    { id: 'stepwise', label: 'Joined by steps', melody: line(STEPWISE.flat()) },
    { id: 'approaches', label: 'Approach notes', ...QUICK, bar: 4, melody: line(APPROACHES),
        phrases: { melody: swingEighths(line(EARLY_APPROACHES), LAID_BACK_SHUFFLE) }, phrasesSwitch: 'Syncopation' },
    { id: 'enclosures', label: 'Enclosures', ...QUICK, melody: line([
        'E4', 'G4', 'A4', 'F#4', 'G4', 'B4', 'D5', 'C5',
        'C#5', 'E5', 'F5', 'D#5', 'E5', 'G5', 'Eb5', 'C#5',
        'D5', 'F5', 'Bb4', 'G#4', 'A4', 'F4', 'C5', 'A#4',
        'B4', 'D5', 'G5', 'E5', 'F5', 'D5', 'F4', 'D#4',
    ]) },
    // All of them at random (improvise.js), four times through the changes; a new line each
    // time `generate` is called (the demo's New line button).
    { id: 'random', label: 'Random mix', ...QUICK, bar: 4, melody: randomChordToneLine(),
        chords: Array(4).fill(TURNAROUND).flat(),
        generate: () => swingEighths(randomChordToneLine(), LAID_BACK_SHUFFLE) },
].map(p => ({ chords: TURNAROUND, tempo: 120, loop: true,
    // Piano throughout, the melody a little louder than what is under it.
    sounds: { chords: 'piano', melody: 'piano', bass: 'piano', levels: { melody: 4 } },
    ...p, melody: swingEighths(p.melody, LAID_BACK_SHUFFLE) }));

/**
 * A line of eighths for ScoreView, over the turnaround and the chord it returns to (five
 * bars, the last one whole note). Each note keeps its spelling (`name`), and gets a `role`
 * from `role(i, inChord)`: 'chord' or 'target' (with its place in the chord as `label`: R,
 * 3, 5, 7), 'above' and 'below' for the two sides of an enclosure, or none. `evenMelody` is
 * the line as written, `melody` as it is played, and `fields` replaces any of the rest.
 */
function scoreLine(id, label, bars, role, fields = {}) {
    const all = [...TURNAROUND, TURNAROUND[0]];
    const names = bars.flat();
    const evenMelody = names.map((name, i) => {
        const [note] = melody([[name, i === names.length - 1 ? 4 : 0.5]]);
        const above = (note.midi - parseChord(all[Math.floor(i / 8)].symbol).root) % 12;
        const place = { 0: 'R', 3: '3', 4: '3', 6: '5', 7: '5', 10: '7', 11: '7' }[above];
        const inChord = chordPitchClasses(all[Math.floor(i / 8)].symbol).includes(note.midi % 12);
        const part = role(i, inChord);
        return { ...note, name: name.replace('#', '♯').replace('b', '♭'),
            ...(part ? { role: part } : {}), ...(part === 'chord' || part === 'target' ? { label: place } : {}) };
    });
    return { id, label, tempo: 120, loop: true, bar: 4, chords: all, evenMelody, melody: swingEighths(evenMelody, LAID_BACK_SHUFFLE),
        sounds: { chords: 'piano', melody: 'piano', bass: 'piano', levels: { melody: 4 } }, ...fields };
}

/** The lines shown as scores: every chord tone marked, and an enclosure into each new 3rd. */
export const SCORE_LINES = [
    // The 'stepwise' line, landing on the E it leads back to.
    scoreLine('steps', 'Joined by steps', [...STEPWISE, ['E4']], (i, inChord) => (inChord ? 'chord' : null)),
    scoreLine('enclosures', 'Enclosures', [
        ['E4', 'F4', 'G4', 'A4', 'B4', 'G4', 'D5', 'B4'],
        ['C#5', 'E5', 'G5', 'E5', 'C#5', 'A4', 'G4', 'E4'],
        ['F4', 'A4', 'C5', 'E5', 'D5', 'A4', 'C5', 'A#4'],
        ['B4', 'D5', 'F5', 'D5', 'B4', 'G4', 'F4', 'D#4'],
        ['E4'],
    ], i => (i === 0 ? null : { 0: 'target', 6: 'above', 7: 'below' }[i % 8]), QUICK),
];

// ── Idioms ──

const CMAJ7_MID = [36, 47, 52, 55];
const CMAJ9_ALT = [36, 52, 55, 59, 62];

/**
 * Common jazz idioms in short phrases: the three enclosures of C (one bar each, the
 * label naming the notes that close in on C), chord tones approached from a half step
 * below, "the lick" answered by the 3-to-♭9 arpeggio over V7, the blues move from the
 * minor to the major 3rd, and anticipation (the next chord's note sounding on the "and"
 * of 4).
 */
export const IDIOM_PROGRESSIONS = [
    { id: 'enclosures', label: 'Enclosures',
        chords: [
            { symbol: 'Cmaj7', roman: 'Imaj7', beats: 4, notes: CMAJ7_MID, alt: CMAJ9_ALT },
            { symbol: '', roman: 'D–B–C', beats: 4, notes: CMAJ7_MID, alt: CMAJ9_ALT },
            { symbol: '', roman: 'D♭–B–C', beats: 4, notes: CMAJ7_MID, alt: CMAJ9_ALT },
            { symbol: '', roman: 'D–D♭–B–C', beats: 4, notes: CMAJ7_MID, alt: CMAJ9_ALT },
        ],
        comp: [['all', 2]],
        melody: line([
            [null, 3], 'D5', 'B4',
            ['C5', 2], [null, 1], 'Db5', 'B4',
            ['C5', 2], [null, 0.5], 'D5', 'Db5', 'B4',
            ['C5', 4],
        ]) },
    { id: 'approach', label: 'Approach from below',
        chords: chords(4, [['Dm7', 'ii7'], ['G7', 'V7'], ['Cmaj7', 'Imaj7']]),
        melody: line([
            ['F4', 1], ['A4', 1], ['C5', 1], [null, 0.5], 'A#4',
            ['B4', 1], ['D5', 1], ['F5', 1], [null, 0.5], 'D#5',
            ['E5', 4],
        ]) },
    { id: 'lick', label: 'The lick, 3 to ♭9',
        chords: chords(4, [['Dm7', 'ii7'], ['G7(♭9)', 'V7(♭9)'], ['Cmaj7', 'Imaj7']]),
        melody: line([
            'D5', 'E5', 'F5', 'G5', ['E5', 1], 'C5', 'D5',
            'B4', 'D5', 'F5', 'Ab5', 'G5', 'E5', 'D5', 'F5',
            ['E5', 4],
        ]) },
    { id: 'blue-third', label: 'Minor to major 3rd',
        chords: chords(4, [['C7', 'I7'], ['F7', 'IV7']]),
        melody: line([
            'Eb4', 'E4', 'G4', 'A4', ['C5', 1], ['A4', 1],
            'A4', 'C5', 'Eb5', 'D5', ['C5', 1], ['A4', 1],
        ]) },
    { id: 'anticipation', label: 'Anticipation',
        chords: chords(4, [['Dm7', 'ii7'], ['G7', 'V7'], ['Cmaj7', 'Imaj7']]),
        melody: line([
            ['D5', 1], ['F5', 1], ['A5', 1], [null, 0.5], ['B5', 2.5],
            'G5', 'F5', [null, 0.5], ['E5', 4.5],
        ]) },
    // Longer lines that mix arpeggios, the ♭9, and guide tones, each bar ending in an
    // enclosure of the next chord's 3rd (or root), so every chord change lands on a
    // chord tone approached from above and below.
    { id: 'long-ii-v-i', label: 'ii–V–I, enclosing each 3rd',
        chords: [...chords(4, [['Dm7', 'ii7'], ['G7(♭9)', 'V7(♭9)']]), ...chords(8, [['Cmaj7', 'Imaj7']])],
        melody: line([
            'G4', 'E4', 'F4', 'A4', 'C5', 'E5', 'C5', 'A#4',
            'B4', 'D5', 'F5', 'Ab5', 'G5', 'D5', 'F5', 'D#5',
            ['E5', 1], 'G5', 'B5', ['A5', 1], 'G5', 'E5',
            'D5', 'Db5', 'B4', ['C5', 2.5],
        ]) },
    { id: 'long-turnaround', label: 'Turnaround, 3rds enclosed',
        chords: chords(4, [['Cmaj7', 'Imaj7'], ['A7(♭9)', 'V7(♭9)/ii'], ['Dm7', 'ii7'], ['G7(♭9)', 'V7(♭9)']]),
        melody: line([
            'E5', 'G5', 'B5', 'G5', 'E5', 'B4', 'D5', 'C5',
            'C#5', 'E5', 'G5', 'Bb5', 'A5', 'G5', 'Gb5', 'E5',
            'F5', 'A5', 'C6', 'A5', 'F5', 'D5', 'C5', 'A#4',
            'B4', 'D5', 'F5', 'A5', 'Ab5', 'G5', 'F5', 'D#5',
        ]) },
    { id: 'long-minor', label: 'Minor ii–V–i',
        chords: [...chords(4, [['Dm7♭5', 'iiø7'], ['G7alt', 'V7alt']]), ...chords(8, [['Cm6', 'i6']])],
        melody: line([
            'D5', 'F5', 'Ab5', 'C6', 'Ab5', 'F5', 'C5', 'A#4',
            'B4', 'D5', 'F5', 'Ab5', 'Bb5', 'Ab5', 'F5', 'D5',
            ['Eb5', 1], 'G5', 'A5', ['C6', 1], 'A5', 'G5',
            'D5', 'B4', ['C5', 3],
        ]) },
].map(p => ({ ...p, tempo: 120, loop: true }));

// ── Playing outside ──

const DM7_LOW = [38, 48, 53, 57];
const DM9_ALT = [38, 53, 57, 60, 64];

/**
 * Going outside the harmony and back: a D Dorian line over Dm7 slipped up a half step
 * to E♭ Dorian for a bar, and a G7 bar played as the ii–V a tritone away (A♭m7–D♭7)
 * before resolving to C.
 */
// The backing strikes its chord every two beats, so the harmony stays in the ear while
// the line goes out.
const EVERY_TWO_BEATS = [['all', 2]];

export const OUTSIDE_PROGRESSIONS = [
    { id: 'side-step', label: 'Side-stepping', tempo: 120, loop: true, comp: EVERY_TWO_BEATS,
        chords: [
            { symbol: 'Dm7', roman: 'in', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
            { symbol: '', roman: 'out', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
            { symbol: '', roman: 'in', beats: 8, notes: DM7_LOW, alt: DM9_ALT },
        ],
        melody: line([
            'D5', 'E5', 'F5', 'A5', 'G5', 'F5', 'E5', 'C5',
            'Eb5', 'F5', 'Gb5', 'Bb5', 'Ab5', 'Gb5', 'F5', 'Db5',
            'D5', 'E5', 'F5', 'A5', 'C6', 'A5', 'G5', 'E5', ['D5', 4],
        ]) },
    { id: 'tritone-ii-v', label: 'ii–V a tritone away', tempo: 120, loop: true, comp: EVERY_TWO_BEATS,
        chords: [
            { symbol: 'Dm7', roman: 'ii7', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
            { symbol: 'G7', roman: 'A♭m7', beats: 2, notes: [43, 53, 59] }, { symbol: '', roman: 'D♭7', beats: 2, notes: [43, 53, 59, 64] },
            { symbol: 'Cmaj7', roman: 'Imaj7', beats: 4, notes: [36, 47, 52, 55] },
        ],
        melody: line([
            'D5', 'E5', 'F5', 'A5', 'C6', 'B5', 'A5', 'G5',
            'Gb5', 'Eb5', 'Cb5', 'Ab4', 'F5', 'Eb5', 'Db5', 'Cb5',
            ['C5', 4],
        ]) },
    // One four-note cell (up a minor 3rd, down a half step, up a fourth) moved up by
    // whole steps until it is far out, then down by minor thirds back into D Dorian,
    // landing on F, the 3rd of Dm7. The labels name the note each cell starts on.
    { id: 'sequence', label: 'Motivic sequence', tempo: 120, loop: true, comp: EVERY_TWO_BEATS,
        chords: [
            { symbol: 'Dm7', roman: 'D, E', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
            { symbol: '', roman: 'F♯, G♯', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
            { symbol: '', roman: 'F, D', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
            { symbol: '', roman: 'in', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
        ],
        melody: line([
            'D5', 'F5', 'E5', 'A5', 'E5', 'G5', 'F#5', 'B5',
            'F#5', 'A5', 'G#5', 'C#6', 'G#5', 'B5', 'A#5', 'D#6',
            'F5', 'Ab5', 'G5', 'C6', 'D5', 'F5', 'E5', 'A5',
            ['F5', 2], [null, 2],
        ]) },
    // Over a vamp on Dm7, the line plays a turnaround that is not there, F♯m7–B7–Em7–A7
    // (iii–VI–ii–V of D), one arpeggio a bar, and lands on D on beat 1 of bar 5; the
    // rest is D Dorian. The labels name the imagined chords.
    { id: 'imposed-turnaround', label: 'A turnaround over a vamp', tempo: 132, loop: true, comp: EVERY_TWO_BEATS,
        chords: [
            { symbol: 'Dm7', roman: 'F♯m7', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
            { symbol: '', roman: 'B7', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
            { symbol: '', roman: 'Em7', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
            { symbol: '', roman: 'A7', beats: 4, notes: DM7_LOW, alt: DM9_ALT },
            { symbol: '', roman: 'in', beats: 16, notes: DM7_LOW, alt: DM9_ALT },
        ],
        melody: line([
            'F#4', 'A4', 'C#5', 'E5', 'D5', 'C#5', 'A4', 'C#5',
            'D#5', 'F#5', 'A5', 'B5', 'A5', 'F#5', 'D#5', 'B4',
            'E5', 'G5', 'B5', 'D6', 'B5', 'G5', 'E5', 'D5',
            'A4', 'C#5', 'E5', 'G5', 'Bb5', 'G5', 'E5', 'C#5',
            ['D5', 2], 'F5', 'E5', 'D5', 'C5',
            'A4', 'C5', 'D5', 'F5', 'A5', 'G5', 'F5', 'D5',
            'E5', 'F5', 'A5', 'C6', 'B5', 'A5', 'G5', 'E5',
            ['D5', 2], [null, 2],
        ]) },
    // Over C7, dominant arpeggios on C, E♭, F♯, and A, a minor third apart, all inside
    // C half-whole diminished, then the resolution to F.
    { id: 'minor-third-cycle', label: 'A cycle of minor thirds', tempo: 120, loop: true, comp: EVERY_TWO_BEATS,
        chords: [
            { symbol: 'C7', roman: 'C7, E♭7', beats: 4 }, { symbol: '', roman: 'F♯7, A7', beats: 4, tied: true },
            { symbol: 'Fmaj7', roman: 'Imaj7', beats: 8 },
        ].map(c => ({ ...c, notes: c.symbol === 'Fmaj7' ? [41, 57, 60, 64] : [36, 52, 58, 62] })),
        melody: line([
            'C5', 'E5', 'G5', 'Bb5', 'Eb5', 'G5', 'Bb5', 'Db6',
            'F#4', 'A#4', 'C#5', 'E5', 'A4', 'C#5', 'E5', 'G5',
            ['F5', 1], 'E5', 'C5', ['A4', 1], 'C5', 'E5', ['F5', 4],
        ]) },
];

// ── Fourths ──

/**
 * Lines built from stacked fourths: three-note fourth shapes walked up D Dorian over
 * Dm7 (one of them, F–B, an augmented fourth), and one fourth shape moved in parallel
 * by half steps, out of the key and back in.
 */
const FOURTH_SHAPES_DORIAN = [
    ['D4', 'G4', 'C5'], ['E4', 'A4', 'D5'], ['F4', 'B4', 'E5'], ['G4', 'C5', 'F5'],
    ['A4', 'D5', 'G5'], ['B4', 'E5', 'A5'], ['C5', 'F5', 'B5'], ['D5', 'G5', 'C6'],
];
export const FOURTHS_PROGRESSIONS = [
    { id: 'dorian-fourths', label: 'Fourths in Dorian', tempo: 108, loop: true, comp: EVERY_TWO_BEATS,
        chords: chords(8, [['Dm7', 'i7']]),
        melody: melody(FOURTH_SHAPES_DORIAN.flatMap((shape, i) => (i % 2 ? [...shape].reverse() : shape).map(n => [n, 1 / 3]))) },
    { id: 'parallel-fourths', label: 'Parallel fourths', tempo: 108, loop: true, comp: EVERY_TWO_BEATS,
        chords: chords(8, [['Dm7', 'i7']]),
        melody: melody([
            ['D4', 1 / 3], ['G4', 1 / 3], ['C5', 1 / 3], ['Eb4', 1 / 3], ['Ab4', 1 / 3], ['Db5', 1 / 3],
            ['E4', 1 / 3], ['A4', 1 / 3], ['D5', 1 / 3], ['F4', 1 / 3], ['Bb4', 1 / 3], ['Eb5', 1 / 3],
            ['F#4', 1 / 3], ['B4', 1 / 3], ['E5', 1 / 3], ['F4', 1 / 3], ['Bb4', 1 / 3], ['Eb5', 1 / 3],
            ['E4', 1 / 3], ['A4', 1 / 3], ['D5', 1 / 3], ['A4', 1 / 3], ['D5', 1 / 3], ['G5', 1 / 3],
        ]) },
];

// ── Coltrane changes ──

/**
 * Chords with Coltrane's 1-2-3-5 pattern over each (the root, 2nd, 3rd, and 5th of the
 * chord, in eighth notes from the root in octave 4): `[symbol, roman, beats]`.
 */
function digitalPattern(list) {
    const melodyList = [];
    const chordList = list.map(([symbol, roman, beats = 2]) => {
        const parsed = parseChord(symbol);
        const root = C + parsed.root;
        const third = parsed.intervals.includes(3) ? 3 : 4;
        [0, 2, third, 7].forEach(s => melodyList.push({ midi: root + s, beats: 0.5 }));
        if (beats > 2) melodyList.push({ midi: null, beats: beats - 2 });
        return { symbol, roman, beats };
    });
    return { chords: chordList, melody: melodyList };
}

/**
 * The plain ii–V–I and Coltrane's substitution for it (dominants that pass through keys
 * a major third apart before reaching I), and the cycle of three keys a major third
 * apart at the start of "Giant Steps", each chord with the 1-2-3-5 pattern.
 */
export const COLTRANE_PROGRESSIONS = [
    { id: 'ii-v-i', label: 'ii–V–I', ...digitalPattern([
        ['Dm7', 'ii7', 4], ['G7', 'V7', 4], ['Cmaj7', 'Imaj7', 8],
    ]) },
    { id: 'coltrane-substitution', label: 'Coltrane substitution', ...digitalPattern([
        ['Dm7', 'ii7'], ['E♭7', 'V7/♭VI'], ['A♭maj7', '♭VImaj7'], ['B7', 'V7/III'],
        ['Emaj7', 'IIImaj7'], ['G7', 'V7'], ['Cmaj7', 'Imaj7', 4],
    ]) },
    // How the "Giant Steps" changes are built, step by step: the three tonics alone, then
    // each led into by its V7 (the first half of the tune), then by a ii–V (the second).
    { id: 'three-tonics', label: 'Three tonics', key: 'B', ...digitalPattern([
        ['Bmaj7', 'I', 4], ['Gmaj7', '♭VI', 4], ['E♭maj7', 'III', 4],
    ]) },
    { id: 'ii-v-cycle', label: 'With ii–Vs', key: 'B', ...digitalPattern([
        ['E♭maj7', 'III', 4], ['Am7', 'ii7/♭VI'], ['D7', 'V7/♭VI'], ['Gmaj7', '♭VI', 4],
        ['C♯m7', 'ii7'], ['F♯7', 'V7'], ['Bmaj7', 'I', 4], ['Fm7', 'ii7/III'], ['B♭7', 'V7/III'],
    ]) },
    { id: 'three-keys', label: 'With dominants', key: 'B', ...digitalPattern([
        ['Bmaj7', 'I'], ['D7', 'V7/♭VI'], ['Gmaj7', '♭VI'], ['B♭7', 'V7/III'],
        ['E♭maj7', 'III'], ['F♯7', 'V7'], ['Bmaj7', 'I', 4],
    ]) },
].map(p => ({ ...p, tempo: 132, loop: true }));

// ── Triads inside scales ──

/**
 * Triads found inside a scale, played as a phrase over one sustained chord: each beat
 * is one triad as a triplet, climbing through the triads (and, for a pair, their first
 * inversions) and coming back down in reverse. `triads` are `[label, [three MIDI notes]]` in root
 * position; the label (the triad's root counted from the chord's root) shows under
 * each beat. The chord is struck every two beats, alternating between the given
 * `voicings`. After the phrase, an optional resolution chord with one held note.
 */
function triadPhrase(id, label, symbol, voicings, triads, resolve) {
    // Two triads climb through their first inversions too; more climb in root position.
    const up = triads.length > 2 ? triads : [...triads, ...triads.map(([name, [a, b, c]]) => [name, [b, c, a + 12]])];
    const beats = [...up, ...[...up].reverse().map(([name, t]) => [name, [...t].reverse()])];
    // The chord is struck every two beats, alternating between two voicings; the beats
    // between are tied, so each can still carry its triad's label.
    const chordList = beats.map(([name], i) => ({
        symbol: i ? '' : symbol, roman: name, beats: 1, notes: voicings[(i >> 1) % voicings.length], tied: i % 2 === 1,
    }));
    const melodyList = beats.flatMap(([, t]) => t.map(midi => ({ midi, beats: 1 / 3 })));
    if (resolve) {
        chordList.push({ symbol: resolve.symbol, roman: resolve.roman, beats: 4, notes: resolve.notes });
        melodyList.push({ midi: resolve.note, beats: 4 });
    }
    return { id, label, tempo: 90, loop: true, chords: chordList, melody: melodyList };
}

const CMAJ7_LOW = { symbol: 'Cmaj7', roman: 'Imaj7', notes: [36, 47, 52] };

export const TRIAD_PAIR_PROGRESSIONS = [
    triadPhrase('lydian', 'Lydian: I and II', 'Cmaj7(♯11)', [[36, 47, 52], [36, 52, 59]],
        [['I', [60, 64, 67]], ['II', [62, 66, 69]]]),
    triadPhrase('dorian', 'Dorian: ♭III and IV', 'Dm7', [[38, 48, 53], [38, 53, 60]],
        [['♭III', [65, 69, 72]], ['IV', [67, 71, 74]]]),
    triadPhrase('melodic-minor', 'Melodic minor: IV and V', 'CmMaj7', [[36, 47, 51], [36, 51, 59]],
        [['IV', [65, 69, 72]], ['V', [67, 71, 74]]]),
    triadPhrase('altered', 'Altered: ♭V and ♭VI', 'G7alt', [[43, 53, 59], [43, 47, 53]],
        [['♭V', [61, 65, 68]], ['♭VI', [63, 67, 70]]], { ...CMAJ7_LOW, note: 60 }),
    triadPhrase('half-whole', 'Half-whole: I, ♭III, ♭V, VI', 'G7(♭9)', [[43, 53, 59], [43, 47, 53]],
        [['I', [67, 71, 74]], ['♭III', [70, 74, 77]], ['♭V', [73, 77, 80]], ['VI', [76, 80, 83]]],
        { ...CMAJ7_LOW, note: 64 }),
];

// ── A phrase with modern pentatonics ──

/** A written ii–V–I phrase built from the modern pentatonic choices in short rhythmic cells. */
export const MODERN_PENTATONIC_PHRASES = [
    { id: 'ii-v-i-cells', label: 'ii–V–I phrase', tempo: 120, loop: true,
        chords: [over('Dm7', 'ii', 'minor pentatonic', 4, 'E'), over('G7alt', '♭iii', 'minor pentatonic', 4, 'B♭'),
            over('Cmaj7', 'vii', 'minor pentatonic', 8, 'B')],
        melody: line([
            'B5', 'A5', ['E5', 1], 'D5', 'E5', ['G5', 1],
            'Ab5', 'F5', ['Eb5', 1], 'Db5', 'Bb4', ['Ab4', 1],
            'B4', 'D5', 'E5', 'F#5', ['A5', 1], ['B5', 1],
            'F#5', 'E5', 'D5', 'B4', ['E5', 2],
        ]) },
];

// ── Modal jazz ──

/** The "So What" voicing: three fourths and a major third (E, A, D, G, B) over a D bass. */
const SO_WHAT = [38, 52, 57, 62, 67, 71];
const up = (notes, n) => notes.map(m => m + n);

/**
 * Voicings in fourths that stay in D Dorian, over the D bass, for the comping to move
 * between: the So What voicing on E and its neighbor a step down on D (E–A–D–G–B to
 * D–G–C–F–A, the two chords of the tune's "so what" answer), and fourth stacks on C and
 * G. `next` lists where each can step to.
 */
const SO_WHAT_VOICINGS = {
    E: { notes: SO_WHAT, next: ['D', 'G', 'D'] },
    D: { notes: [38, 50, 55, 60, 65, 69], next: ['E', 'E', 'C'] },
    C: { notes: [38, 48, 53, 59, 64, 69], next: ['D', 'E'] },
    G: { notes: [38, 55, 60, 65, 69, 74], next: ['E', 'D'] },
};
const pick = list => list[Math.floor(Math.random() * list.length)];

/** Bar rhythms for the comping: the chord struck once or twice, durations in beats. */
const SO_WHAT_BAR_RHYTHMS = [[4], [1.5, 2.5], [2, 2], [2.5, 1.5], [3, 1]];

/**
 * One section of comping, `bars` long: each bar strikes the chord once or twice in a
 * rhythm from SO_WHAT_BAR_RHYTHMS, and each strike moves by step through
 * SO_WHAT_VOICINGS from the So What voicing, sometimes keeping the voicing. Only the
 * first chord carries the symbol.
 */
function soWhatComping(symbol, bars, semitones) {
    let at = 'E';
    const durations = Array.from({ length: bars }, () => pick(SO_WHAT_BAR_RHYTHMS)).flat();
    return durations.map((beats, k) => {
        if (k > 0 && Math.random() < 0.75) at = pick(SO_WHAT_VOICINGS[at].next);
        return { ...over(k ? '' : symbol, k ? '' : 'i7', 'Dorian', beats), scaleRoot: semitones ? 'E♭' : 'D',
            notes: up(SO_WHAT_VOICINGS[at].notes, semitones) };
    });
}

/**
 * The notes of D Dorian a line in fourths can start on: from A, B, D, and E, three
 * perfect fourths up stay in the mode (A–D–G–C, B–E–A–D, D–G–C–F, E–A–D–G).
 */
const FOURTHS_STARTS = [57, 59, 62, 64, 69, 71];

/**
 * A line in fourths, `bars` long: every four eighth notes it climbs a stack of perfect
 * fourths and then jumps to another starting note (never the same one), with now and
 * then two beats of rest for a breath, but never two in a row and never at the start.
 */
function fourthsLine(bars) {
    const notes = [];
    let last = null, rested = true;
    for (let k = 0; k < bars * 2; k++) {
        if (!rested && Math.random() < 0.2) {
            notes.push({ midi: null, beats: 2 });
            rested = true;
            continue;
        }
        const start = pick(FOURTHS_STARTS.filter(m => m !== last));
        for (let i = 0; i < 4; i++) notes.push({ midi: start + 5 * i, beats: 0.5 });
        last = start;
        rested = false;
    }
    return notes;
}

/**
 * A new So What chorus, shortened (four bars of D Dorian, two of E♭ Dorian, two of D):
 * a line in fourths, moved up a half step over E♭, over comping that strikes once or
 * twice a bar and moves through the fourth voicings, all chosen at random.
 */
const soWhatChords = () => [...soWhatComping('Dm7', 4, 0), ...soWhatComping('E♭m7', 2, 1), ...soWhatComping('Dm7', 2, 0)];
function soWhatChorus() {
    const shift = (notes, n) => notes.map(note => ({ ...note, midi: note.midi === null ? null : note.midi + n }));
    return {
        chords: soWhatChords(),
        melody: withDynamics([...fourthsLine(4), ...shift(fourthsLine(2), 1), ...fourthsLine(2)]),
    };
}

/**
 * Modal jazz: a shortened form of "So What" (D Dorian, a half step up to E♭ Dorian, and
 * back) with a new chorus on every pass (`vary`).
 */
export const MODAL_PROGRESSIONS = [
    { id: 'so-what', label: 'Dorian, a half step up', tempo: 132, loop: true,
        ...soWhatChorus(), vary: soWhatChorus,
        // For withMotifs: the chord of each bar, and the comping, new on every pass.
        solo: { over: [...Array(4).fill('Dm7'), 'E♭m7', 'E♭m7', 'Dm7', 'Dm7'].map(symbol => ({ symbol, beats: 4 })), comping: soWhatChords } },
];

/**
 * Two quiet bars in even eighths for the suspended chords: a ride whose offbeats come and go,
 * the hi-hat closed with the foot on 2 and 4, and a few soft touches of the bass drum and the rim.
 */
const QUIET_RIDE = {
    id: 'quiet-ride', label: 'Quiet ride', stepsPerBeat: 2, groups: Array(8).fill(2), tempo: 108,
    tracks: [
        ['ride', 0.5, [0.8, 0, 0.6, 0.35, 0.75, 0, 0.6, 0.4, 0.75, 0.3, 0.6, 0, 0.75, 0.35, 0.55, 0.4]],
        ['hat', 0.3, [0, 0, 0.6, 0, 0, 0, 0.6, 0, 0, 0, 0.6, 0, 0, 0, 0.6, 0]],
        ['rim', 0.25, [0, 0, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 0.6, 0, 0, 0, 0]],
        ['kick', 0.4, [0.7, 0, 0, 0, 0, 0.5, 0, 0, 0.6, 0, 0, 0, 0, 0, 0, 0.45]],
    ].map(([id, gain, steps]) => ({ id, label: id, midi: DRUM_NOTES[id], gain, steps })),
};

/** A mode for the pads, its `mark` the note that sets it apart from the plain major or minor scale (none for the major scale itself). */
const padMode = (label, names, mark = null) => [{ label, notes: names.split(' '), mark }];
const D_DORIAN = padMode('Dorian', 'D E F G A B C', 'B'), E_FLAT_DORIAN = padMode('Dorian', 'E♭ F G♭ A♭ B♭ C D♭', 'C');
const PAD_SOUNDS = { chords: 'piano', melody: 'trumpet', bass: 'synth-bass', levels: { melody: 2 } };
/** Hand-voiced chords over a walking bass written as notes (DORIAN_WALK), cut into a riff for each chord. */
const overWalk = (walk, list) => {
    let at = 0;
    return list.map(chord => ({ ...chord, riff: walk.slice(at, at += chord.beats).map(({ midi }) => [midi - chord.notes[0], 1]) }));
};
/** The chords of a progression, each with the mode the pads change to when it starts. */
const withModes = (list, modes) => list.map((chord, i) => ({ ...chord, playScales: modes[i] }));
const soWhatPads = () => ({
    chords: soWhatChords().map(chord => ({ ...chord, playScales: chord.scaleRoot === 'D' ? D_DORIAN : E_FLAT_DORIAN, scale: undefined })),
});
/**
 * The examples of Modal Harmony, to play over on pads (`playScales`): the vamps, quartal
 * chords, and pedals of Beyond Functional Harmony (their walking bass here a riff, since the
 * melody is the player's); fourths moving in parallel through D Dorian over a held D, as McCoy
 * Tyner comped; suspended chords that drift by unusual intervals without resolving; and
 * the form of "So What" (see MODAL_PROGRESSIONS). Stacks of fourths are named by their lowest note.
 */
const MODAL_PAD_PROGRESSIONS = [
    { id: 'dorian-vamp', label: 'Dorian vamp', tempo: 144, comp: VAMP_COMPS[0], playScales: D_DORIAN,
        chords: overWalk(DORIAN_WALK, modalVamp('Dm13', 'i', [53, 60, 64, 71])) },
    { id: 'lydian-vamp', label: 'Lydian vamp', tempo: 144, comp: VAMP_COMPS[0], playScales: padMode('Lydian', 'F G A B C D E', 'B'),
        chords: overWalk(LYDIAN_WALK, modalVamp('Fmaj7(9,♯11)', 'I', [57, 64, 67, 71])) },
    { id: 'quartal', label: 'Quartal chords', tempo: 144, comp: [['all', 8]], playScales: D_DORIAN,
        chords: overWalk(DORIAN_WALK, [['D', 50, 6], ['E', 52, 2], ['D', 50, 6], ['C♯', 49, 2]]
            .map(([symbol, low, beats]) => ({ symbol, beats, notes: fourths(low) }))) },
    { id: 'fourths-comping', label: 'Fourths over a pedal', tempo: 120, playScales: D_DORIAN,
        chords: [
            ['E', [50, 52, 57, 62]], ['F', [50, 53, 59, 64]], ['G', [50, 55, 60, 65]],
            ['A', [50, 57, 62, 67]], ['G', [50, 55, 60, 65]], ['F', [50, 53, 59, 64]],
        ].map(([symbol, notes]) => ({ symbol, beats: 2, notes })) },
    { id: 'pedal', label: 'Pedal point', tempo: 120,
        chords: withModes(chords(4, [['C', 'C'], ['D/C', 'D/C'], ['B♭/C', 'B♭/C'], ['C', 'C']]), [
            padMode('Ionian', 'C D E F G A B'), padMode('Lydian', 'C D E F♯ G A B', 'F♯'),
            padMode('Mixolydian', 'C D E F G A B♭', 'B♭'), padMode('Ionian', 'C D E F G A B')]) },
    { id: 'minor-pedal', label: 'Minor pedal', tempo: 120, playScales: padMode('Aeolian', 'C D E♭ F G A♭ B♭', 'A♭'),
        chords: chords(4, [['Cm', 'Cm'], ['B♭/C', 'B♭/C'], ['A♭/C', 'A♭/C'], ['B♭/C', 'B♭/C']]) },
    // Two bars to a chord.
    { id: 'sus-chords', label: 'Suspended chords', tempo: 108, comp: [['all', 2]],
        drums: QUIET_RIDE, sounds: { ...PAD_SOUNDS, drums: 'quiet-drums' }, drumEffects: { reverb: { decay: 1.6, mix: 0.14 } },
        chords: withModes(chords(8, [['D7sus4', 'sus'], ['F7sus4', 'sus'], ['D7sus4', 'sus'], ['B♭7sus4', 'sus']]), [
            padMode('Mixolydian', 'D E F♯ G A B C', 'C'), padMode('Mixolydian', 'F G A B♭ C D E♭', 'E♭'),
            padMode('Mixolydian', 'D E F♯ G A B C', 'C'), padMode('Mixolydian', 'B♭ C D E♭ F G A♭', 'A♭')]) },
    { id: 'so-what-pads', label: 'Dorian, a half step up', tempo: 132, ...soWhatPads(), vary: soWhatPads },
].map(p => ({ loop: true, bar: 4, sounds: PAD_SOUNDS, melodyEffects: { reverb: { decay: 2.5, mix: 0.22 } }, ...p }));

// ── Syncopation and anticipation ──

const STYLE = id => STYLE_PATTERNS.find(p => p.id === id);
const FEEL = id => FEEL_PATTERNS.find(p => p.id === id);
/** A pattern `times` over, opened by a crash cymbal of `percussion.js`. */
const withCrash = (pattern, times) => {
    const over = list => Array(times).fill(list).flat(), { id, label, midi } = findPercussion('crash');
    const tracks = pattern.tracks.map(t => ({ ...t, steps: over(t.steps) }));
    return { ...pattern, groups: over(pattern.groups), beatsPerBar: pattern.beatsPerBar ?? pattern.groups.length,
        tracks: [{ id, label, midi, kit: 'rack-drum-set', steps: tracks[0].steps.map((_, i) => (i ? 0 : 1)), gain: 0.95 }, ...tracks] };
};
/**
 * A gospel-style I–I7–IV–iv in C for the backings, hand-voiced: a walking bass (C, E,
 * F, F) under four close notes with ninths, one or two of them moving a half step at
 * each change (B to B♭ into C9, B♭ to A and D to C into Fmaj9, E to E♭ and A to A♭
 * into the minor iv, Fm9, the gospel "amen" color).
 */
const GOSPEL = [
    { symbol: 'Cmaj9',  roman: 'Imaj9',   notes: [36, 52, 55, 59, 62] },
    { symbol: 'C9/E',   roman: 'I9',      notes: [40, 52, 55, 58, 62] },
    { symbol: 'Fmaj9',  roman: 'IVmaj9',  notes: [41, 52, 55, 57, 60] },
    { symbol: 'Fm9',    roman: 'iv9',     notes: [41, 51, 55, 56, 60] },
].map(chord => ({ ...chord, beats: 4 }));
/**
 * Settings for the progression demo's effect chain (bit crusher, filter, vibrato) that
 * make a backing sound lo-fi: a little bit-crushed grit, the highs rolled off, and a
 * slow tape wobble.
 */
const LOFI_EFFECTS = {
    bitcrush: { bits: 6, mix: 0.25 },
    filter: { cutoff: 2800, resonance: 0.7 },
    vibrato: { rate: 0.5, depth: 0.12, mix: 1 },
};
const LOFI = { tempo: 80, drums: LOFI_BEAT, effects: LOFI_EFFECTS };
/**
 * Settings for the progression demo's drum chain (compressor, distortion, bit crusher,
 * filter, reverb) that make synthesized drums sound less raw and more lo-fi: squeezed
 * together, a little warm and gritty, the hard highs softened, in a small room.
 */
const LOFI_DRUMS = {
    compressor: { threshold: -24, ratio: 4 },
    distortion: { drive: 0.2, mix: 0.25 },
    bitcrush: { bits: 8, mix: 0.3 },
    filter: { cutoff: 4500, resonance: 0.7 },
    reverb: { decay: 0.8, mix: 0.15 },
};
/** Drum chain settings for the sampled sets of `percussion.js`: pressed together a little, the very top rolled off, in a small room. */
export const LIVE_DRUMS = { compressor: { threshold: -22, ratio: 4 }, distortion: { drive: 0.15, mix: 0.15 }, filter: { cutoff: 9000, resonance: 0.7 }, reverb: { decay: 0.7, mix: 0.12 } };
/**
 * Settings for the progression demo's chord chain (bit crusher, filter, chorus, vibrato,
 * reverb): the lo-fi keys sound, a little crushed, dulled, widened, wobbling like worn
 * tape, in some room.
 */
const LOFI_CHORDS = {
    bitcrush: { bits: 8, mix: 0.2 },
    filter: { cutoff: 3000, resonance: 0.7 },
    chorus: { rate: 0.8, depth: 0.5, mix: 0.3 },
    vibrato: { rate: 0.4, depth: 0.08, mix: 1 },
    reverb: { decay: 2, mix: 0.2 },
};
/**
 * Chord chain settings for a distorted rock guitar: an overdriven amp (heavy distortion)
 * through a speaker cabinet, which rolls off the fizz above about 3.5 kHz, in a small room.
 */
const DISTORTED_GUITAR = {
    distortion: { drive: 0.85, mix: 1 },
    filter: { cutoff: 3500, resonance: 1 },
    reverb: { decay: 1.2, mix: 0.12 },
};

/**
 * A notes-and-beats melody where an `!` before the note name accents it (the syncopated
 * notes): accented notes play louder than the rest.
 */
// A name starting with '!' is a moved note (syncopated or anticipated): accented, and
// marked (`mark`) so the piano roll draws it in its own color.
const accented = list => list.map(([name, beats]) => {
    const accent = name?.startsWith('!');
    const midi = name === null ? null : Tone.Frequency(accent ? name.slice(1) : name).toMidi();
    return { midi, beats, velocity: accent ? 0.95 : 0.65, ...(accent ? { mark: true } : {}) };
});

/**
 * One short melody over C–Am–F–G, three ways with the same notes: on the beat (each
 * note on a beat), syncopated (notes starting on the "and" and held across the next
 * beat, accented), and anticipated (the note for each new bar arriving on the "and" of
 * 4 before it, tied over); then anticipated with the chords anticipated too (each change
 * on the "and" of 4). Backings: chords struck on every beat, in the Charleston rhythm (1
 * and the "and" of 2), and pushed (the "and" of 4 anticipating the next chord); a bossa
 * nova (nylon guitar in the bossa clave over two bars, the bass on 1 and 3 with the
 * fifth before 3) and a samba (a syncopated guitar figure in sixteenths over a bass that
 * leans on beat 2 like the surdo).
 */
const BOSSA_RIFF = [[0, 1.5], [7, 0.5], [7, 2]];
const BOSSA_COMP = [['upper', 1.5], ['upper', 1.5], ['upper', 2], ['upper', 1.5], ['upper', 1.5]];
/**
 * A chord that starts half a beat early: one short stroke (and its bass note) on the
 * "and" of 4, then the usual pattern from the bar line. `comp` and `riff` are the
 * style's patterns, the riff repeated `repeats` times to fill the chord.
 */
const earlyChord = (chord, beats, comp, riff, repeats) => ({ ...chord, beats,
    comp: [['upper', 0.5], ...comp], riff: [[0, 0.5], ...Array(repeats).fill(riff).flat()] });
// The bossa nova's two-bar guitar pattern, split for chords a bar long: the first bar
// (three strokes) and the second (two, after a beat's rest).
const BOSSA_BAR_1 = [['upper', 1.5], ['upper', 1.5], ['upper', 1]];
const BOSSA_BAR_2 = [[null, 1], ['upper', 1.5], ['upper', 1.5]];
const SAMBA_RIFF = [[0, 0.75], [0, 0.25], [-5, 1]];
const SAMBA_COMP = [['upper', 0.75], ['upper', 0.75], ['upper', 0.75], ['upper', 0.5], ['upper', 0.75], ['upper', 0.5]];
/**
 * The first eight bars of the chorus of "Honeysuckle Rose" (Thomas "Fats" Waller,
 * 1929; public domain in the US since 2025), in F, from the 1929 Santly Bros. sheet
 * music. The sheet writes uneven eighths as a dotted eighth and a sixteenth; they are
 * played swung (two thirds and one third of a beat). The harmony is simplified from
 * the piano part, the ii–V vamp then the tonic, and voiced the way a jazz pianist might:
 * a low root and three notes below the melody, with tensions and without the 5th
 * (Gm9: F, A, B♭; C13: E, A, B♭; F6/9: D, G, A), so only one note moves between Gm9
 * and C13. The last bar is a turnaround, Am11–D7(♭9), back to Gm9 as it loops. A click
 * on every beat keeps time.
 *
 * As written, every long note lands on a beat. The other versions move the long notes
 * ("bee," "jealousy," "me," "knows," "Rose"), accented and marked:
 *   - syncopated: each comes in late, after a short rest on its beat, on the swung
 *     "and" (the last third of the beat), and is held across the next beat;
 *   - anticipated: each comes early, on the swung "and" before its beat (before beat 3
 *     in the middle of a bar, before the bar line at the start of one), and is held
 *     into it; the pickup notes before it tighten into triplets;
 */
const HONEYSUCKLE_VOICINGS = {
    Gm9:    { symbol: 'Gm9',   roman: 'ii9',  notes: [43, 53, 57, 58] },
    C13:    { symbol: 'C13',   roman: 'V13',  notes: [36, 52, 57, 58] },
    'F6/9': { symbol: 'F6/9',  roman: 'I6/9', notes: [41, 50, 55, 57] },
    // The last bar turns back to Gm9: Am11 without its 5th (E), which would rub against
    // the melody's held F, then D7(♭9), whose E♭ and C step down to Gm9's D and B♭.
    Am11:      { symbol: 'Am11',    roman: 'iii11',       notes: [45, 55, 60, 62] },
    'D7(♭9)':  { symbol: 'D7(♭9)', roman: 'V7(♭9)/ii', notes: [38, 54, 60, 63] },
};
const vamp = (beats, names) => names.map(name => ({ ...HONEYSUCKLE_VOICINGS[name], beats }));
const HONEYSUCKLE_CHORDS = [
    ...vamp(2, ['Gm9', 'C13', 'Gm9', 'C13', 'Gm9', 'C13', 'Gm9', 'C13']),
    ...vamp(4, ['F6/9']),
    ...vamp(2, ['Gm9', 'C13']),
    ...vamp(4, ['F6/9']),
    ...vamp(2, ['Am11', 'D7(♭9)']),
];
const riff = (long, { tight = false } = {}) => [
    ['C5', 2 * third], ['Bb4', third], ...(tight ? [['D4', third], ['F4', third], [`!${long}`, 2 + third]]
        : [['D4', 2 * third], ['F4', third], [long, 2]]),
];
const HONEYSUCKLE_WRITTEN = accented([
    ...riff('A4'), ...riff('A4'),
    ['C5', 2 * third], ['Bb4', third], ['D4', 2 * third], ['F4', third], ['A4', 1], ['A4', 1],
    ['A4', 2], ['A4', 2 * third], ['G4', third], ['F4', 2 * third], ['D4', third],
    ['F4', 1], ['F4', 1], ['F4', 4], ['A4', 2 * third], ['G4', third], ['F4', 2 * third], ['D4', third],
    ['F4', 5], [null, 3],
]);
const HONEYSUCKLE_SYNCOPATED = accented([
    ['C5', 2 * third], ['Bb4', third], ['D4', 2 * third], ['F4', third], [null, 2 * third], ['!A4', 1 + third],
    ['C5', 2 * third], ['Bb4', third], ['D4', 2 * third], ['F4', third], [null, 2 * third], ['!A4', 1 + third],
    ['C5', 2 * third], ['Bb4', third], ['D4', 2 * third], ['F4', third], ['A4', 1], ['A4', 1],
    [null, 2 * third], ['!A4', 1 + third], ['A4', 2 * third], ['G4', third], ['F4', 2 * third], ['D4', third],
    ['F4', 1], ['F4', 1], [null, 2 * third], ['!F4', 3 + third], ['A4', 2 * third], ['G4', third], ['F4', 2 * third], ['D4', third],
    [null, 2 * third], ['!F4', 4 + third], [null, 3],
]);
// Syncopated 2: every two-beat stretch with notes starts a triplet late. Of its six
// triplet slots, the first is a rest, the first note takes the next two, and the quick
// notes after it one slot each, so the figure starts on a weak slot with the beat left
// empty. Over Gm9 in bars 1–3 the riff becomes a rest, C, B♭, F, and G, a step up into
// "bee" (A), which stays on beat 3. Notes held longer keep their length, less the rest.
// Over F6/9 only the first note ("good-," "Rose") comes a triplet late; bars 4 and 6
// ("me, I don't blame them," "knows" and the figure into "Rose") stay as written.
const delayedRiff = [[null, third], ['!C5', 2 * third], ['Bb4', third], ['F4', third], ['G4', third]];
const HONEYSUCKLE_SYNCOPATED_2 = accented([
    ...delayedRiff, ['A4', 2],
    ...delayedRiff, ['A4', 2],
    ...delayedRiff, ['A4', 1], ['A4', 1],
    ['A4', 2], ['A4', 2 * third], ['G4', third], ['F4', 2 * third], ['D4', third],
    [null, third], ['!F4', 2 * third], ['F4', 1], ['F4', 4], ['A4', 2 * third], ['G4', third], ['F4', 2 * third], ['D4', third],
    [null, third], ['!F4', 4 + 2 * third], [null, 3],
]);
const HONEYSUCKLE_ANTICIPATED = accented([
    ...riff('A4', { tight: true }), ...riff('A4', { tight: true }),
    ['C5', 2 * third], ['Bb4', third], ['D4', 2 * third], ['F4', third], ['A4', 1], ['A4', 2 * third],
    ['!A4', 2 + third], ['A4', 2 * third], ['G4', third], ['F4', 2 * third], ['D4', third],
    ['F4', 1], ['F4', 2 * third], ['!F4', 4 + third], ['A4', 2 * third], ['G4', third], ['F4', third], ['D4', third],
    ['!F4', 5 + third], [null, 3],
]);
const HONEYSUCKLE = { key: 'F', tempo: 120, bar: 4, drums: pulsePattern(4), chords: HONEYSUCKLE_CHORDS };

export const SYNCOPATION_PROGRESSIONS = [
    { id: 'honeysuckle-written', label: 'As written', ...HONEYSUCKLE, melody: HONEYSUCKLE_WRITTEN },
    { id: 'honeysuckle-syncopated', label: 'Syncopated', ...HONEYSUCKLE, melody: HONEYSUCKLE_SYNCOPATED },
    { id: 'honeysuckle-syncopated-2', label: 'Syncopated 2', ...HONEYSUCKLE, melody: HONEYSUCKLE_SYNCOPATED_2 },
    { id: 'honeysuckle-anticipated', label: 'Anticipated', ...HONEYSUCKLE, melody: HONEYSUCKLE_ANTICIPATED },
    { id: 'comp-on-beat', label: 'Chords on the beat', ...LOFI,
        comp: [['all', 1]], chords: GOSPEL },
    { id: 'comp-charleston', label: 'Charleston', ...LOFI,
        comp: [['all', 1.5], ['all', 2.5]], chords: GOSPEL },
    { id: 'comp-pushed', label: 'Pushed', ...LOFI,
        comp: [['all', 3.5], ['all', 0.5]], chords: GOSPEL.map((chord, i) => ({ ...chord, beats: i === 0 ? 3.5 : i === 3 ? 4.5 : 4 })) },
    // A common bossa nova progression in F, a bar or two to each chord. The changes into
    // G9 and Gm9 come half a beat early, on the "and" of 4 at the end of bars 2 and 4:
    // the chord before is cut short, and the anticipated chord starts with a short
    // stroke (and bass note) before falling back into the pattern.
    { id: 'bossa-nova', label: 'Bossa nova', key: 'F', tempo: 130, bar: 4, drums: FEEL('bossa-nova'),
        sounds: BAND_SOUNDS,
        riff: BOSSA_RIFF, comp: BOSSA_COMP,
        chords: [
            { ...chords(8, [['F6', 'I6']])[0], beats: 7.5 },
            earlyChord(chords(8, [['G9', 'II9']])[0], 8, BOSSA_COMP, BOSSA_RIFF, 2),
            earlyChord(chords(4, [['Gm9', 'ii9']])[0], 4.5, BOSSA_BAR_1, BOSSA_RIFF, 1),
            { ...chords(4, [['C7alt', 'V7alt']])[0], comp: BOSSA_BAR_2 },
            { ...chords(4, [['F6', 'I6']])[0], comp: BOSSA_BAR_1 },
            { ...chords(4, [['C7alt', 'V7alt']])[0], comp: BOSSA_BAR_2 },
        ] },
    // A common samba progression in A: two bars of A6, two of Am9. The change into Am9
    // comes half a beat early, on the guitar's stroke on the "and" of 4 at the end of bar 2.
    { id: 'samba', label: 'Samba', key: 'A', tempo: 100, bar: 4, drums: STYLE('samba'),
        sounds: BAND_SOUNDS,
        riff: SAMBA_RIFF, comp: SAMBA_COMP,
        chords: [
            { ...chords(8, [['A6', 'I6']])[0], beats: 7.5 },
            earlyChord(chords(8, [['Am9', 'i9']])[0], 8.5, [...SAMBA_COMP, ...SAMBA_COMP], SAMBA_RIFF, 4),
        ] },
].map(p => ({ tempo: 100, loop: true, ...p }));

// ── Rhythm patterns ──

/**
 * Grooves of a few styles, each a backing of chords, bass, and drums, over progressions
 * and voicings of the kind real songs in the style use, hand-voiced (`notes`: bass, then
 * the voices above it):
 *   - rock: punk's three chords, I–IV–V–IV in E, as low power chords (root, fifth,
 *     octave) on a distorted guitar (`DISTORTED_GUITAR`), struck in fast eighth notes
 *     over a driving eighth-note bass and a backbeat;
 *   - funk: a one-chord vamp on E9 with A13 in the third bar, sixteenth-note stabs of
 *     the 3rd, 7th, and 9th (one voice slides between the two chords) over a bass that
 *     jumps octaves;
 *   - reggae: i–♭VII–♭VI–♭VII in A minor, piano skanks on 2 and 4 over the one drop and
 *     a bass that leaves space;
 *   - salsa: the minor montuno i–iv–V7–i in A minor, the piano answering the son clave
 *     over a tumbao bass, which skips beat 1 and anticipates each chord on beat 4;
 *   - 12/8: Am9–Am9–Fmaj7–E7(♭9) over the bell pattern, chords and bass crossing its
 *     four beats;
 *   - hip-hop: a boom-bap beat under i7–ii7 in D Dorian (Dm7–Em7)
 *     on electric piano.
 * Every style plays its bass on the synth bass, its drums through the lo-fi drum chain
 * (`LOFI_DRUMS`; `DRY_STYLES` leaves it out), and its chords through the lo-fi chord chain
 * (`LOFI_CHORDS`), unless it sets its own `chordEffects` (rock's distorted guitar, ska's
 * clean piano).
 */
/**
 * Sevenths and sixths in four grooves, for Sevenths and Tensions, each looping a bar a
 * chord with its own comping rhythm, bass, and drums:
 *   - swing: I6–vi7–ii7–V7, electric piano struck on 1 and the swung "and" of 2 (the
 *     Charleston), the hi-hat on 2 and 4, and a walking synth bass;
 *   - bossa nova: I6/9–ii7–V7, C6/9 as the tonic for two bars, in the
 *     bossa nova backing from Syncopation and Anticipation (piano and synth bass);
 *   - neo-soul: IVmaj7–iii7–ii7–Imaj7 stepping down, electric piano and bass both in
 *     syncopated sixteenths over the lo-fi beat, through the lo-fi chains;
 *   - funk: a ii7–V7 vamp, a drawbar organ low through an auto-wah in sixteenth-note
 *     stabs over a busy bass, the drums compressed and driven.
 */
// Chords a bar long with hand-written notes (`[symbol, roman, fn, notes]`, the bass first).
const barVoiced = list => list.map(([symbol, roman, fn, notes]) => ({ symbol, roman, fn, beats: 4, notes }));
// None of them draws its bass on the roll (`hideBass`, or `hideMelody` for the walking
// bass written as the melody), so only the chords show.
export const SEVENTH_GROOVES = [
    // The walking bass is written as the melody, on the synth bass: chord tones on the way up
    // or down, and a half step from the next root on beat 4. The chords are spread over
    // more than an octave, 3 or 7 at the bottom, and every bar has its own rhythm in
    // swung eighths, short strokes mixed with held ones: 1 and the "and" of 2; 1, the "and"
    // of 2, and 4 (as in the last bar); 2, the "and" of 3, and the "and" of 4; 1, the "and" of 2,
    // and 4.
    { id: 'swing-sevenths', label: 'I6–vi7–ii7–V7', tempo: 150, loop: true, drums: HAT_TWO_FOUR, hideMelody: true,
        sounds: { chords: 'epiano-bright', melody: 'synth-bass' },
        comp: [['upper', 1 / 3], [null, 4 / 3], ['upper', 1 / 3], [null, 2]],
        chords: barVoiced([
            ['C6', 'I6', 'T', [48, 52, 57, 60, 67]], ['Am7', 'vi7', 'T', [45, 55, 60, 64, 69]],
            ['Dm7', 'ii7', 'SD', [50, 53, 60, 62, 69]], ['G7', 'V7', 'D', [43, 53, 59, 62, 67]],
        ]).map((chord, i) => ({ ...chord, comp: [
            [['upper', 1 / 3], [null, 4 / 3], ['upper', 1 / 3], [null, 2]],
            [['upper', 1], [null, 2 / 3], ['upper', 1 / 3], [null, 1], ['upper', 1 / 3], [null, 2 / 3]],
            [[null, 1], ['upper', 2 / 3], [null, 1], ['upper', 1 / 3], [null, 2 / 3], ['upper', 1 / 3]],
            [['upper', 1], [null, 2 / 3], ['upper', 1 / 3], [null, 1], ['upper', 1 / 3], [null, 2 / 3]],
        ][i] })),
        melody: [36, 38, 40, 34, 33, 36, 40, 39, 38, 40, 41, 42, 43, 41, 38, 37].map(midi => ({ midi, beats: 1, gate: 0.9 })) },
    // The bossa nova backing from Syncopation and Anticipation, with its sounds, the piano
    // syncopated differently in every bar: 1, the "and" of 2, and 4; 2 and the "and" of
    // 3, then Dm7 half a beat early on the "and" of 4; the "and" of 2 and the "and" of 3;
    // 1, 2, and the "and" of 3.
    { id: 'bossa-sevenths', label: 'I6/9–ii7–V7', tempo: 130, bar: 4, loop: true, drums: FEEL('bossa-nova'), hideBass: true,
        sounds: { ...BAND_SOUNDS, chords: 'epiano' },
        // The electric piano echoed a dotted eighth later (at 130 BPM), fading over a few repeats.
        chordEffects: { delay: { time: 0.35, feedback: 0.3, mix: 0.25 } },
        comp: BOSSA_BAR_1, riff: BOSSA_RIFF,
        // Notes spread over the bass: the 3rd and 7th (or 6th) low, the 9th, 5th, or root on
        // top. C6/9 lasts two bars, less the half beat Dm7 takes early.
        chords: (([c69, dm7, g7]) => [
            // Held and short strokes mixed, a rest after a short one.
            { ...c69, beats: 7.5, comp: [['upper', 1.5], ['upper', 0.5], [null, 1], ['upper', 1],
                [null, 1], ['upper', 0.5], [null, 1], ['upper', 1]] },
            earlyChord(dm7, 4.5, [[null, 1.5], ['upper', 0.25], [null, 0.75], ['upper', 1.5]], BOSSA_RIFF, 1),
            { ...g7, comp: [['upper', 0.5], [null, 0.5], ['upper', 1.5], ['upper', 1.5]] },
        ])(barVoiced([
            ['C6/9', 'I6/9', 'T', [48, 52, 57, 62, 67]],
            ['Dm7', 'ii7', 'SD', [50, 53, 60, 69]], ['G7', 'V7', 'D', [43, 53, 59, 67]],
        ])) },
    { id: 'soul-sevenths', label: 'IVmaj7–iii7–ii7–Imaj7', tempo: 80, loop: true, drums: LOFI_BEAT, bassLow: 28, hideBass: true,
        drumEffects: LOFI_DRUMS, chordEffects: LOFI_CHORDS,
        sounds: { chords: 'epiano', bass: 'synth-bass' },
        // Sixteenth-note syncopation in both: chords on 1, the last sixteenth of 1, the
        // "and" of 2, the "and" of 3, 4, and the "and" of 4; the bass between root,
        // fifth, and octave.
        comp: [['upper', 0.75], ['upper', 0.75], ['upper', 1], ['upper', 0.5], ['upper', 0.5], ['upper', 0.5]],
        riff: [[0, 0.75], [0, 0.25], [7, 0.5], [12, 0.5], [0, 0.5], [12, 0.25], [7, 0.75], [0, 0.5]],
        // The same open shape on every chord, root and 7th below, 3rd and 5th above.
        chords: barVoiced([
            ['Fmaj7', 'IVmaj7', 'SD', [29, 53, 64, 69, 72]], ['Em7', 'iii7', 'T', [28, 52, 62, 67, 71]],
            ['Dm7', 'ii7', 'SD', [38, 50, 60, 65, 69]], ['Cmaj7', 'Imaj7', 'T', [36, 48, 59, 64, 67]],
        ]) },
    // A drawbar organ low, through an auto-wah.
    { id: 'funk-sevenths', label: 'ii7–V7', tempo: 96, loop: true, drums: FEEL('funk'), hideBass: true,
        sounds: { chords: 'organ-synth', bass: 'synth-bass' },
        chordEffects: { autowah: { mix: 1 } },
        // Punchy drums: squeezed hard, a little driven, in a small, bright room.
        drumEffects: {
            compressor: { threshold: -28, ratio: 6 },
            distortion: { drive: 0.3, mix: 0.3 },
            reverb: { decay: 0.6, mix: 0.2 },
        },
        comp: [[null, 0.5], ['upper', 0.25], [null, 0.5], ['upper', 0.25], [null, 0.25], ['upper', 0.25],
            [null, 0.5], ['upper', 0.25], [null, 0.5], ['upper', 0.25], [null, 0.25], ['upper', 0.25]],
        riff: [[0, 0.75], [12, 0.25], [0, 0.5], [10, 0.5], [0, 0.75], [7, 0.25], [10, 0.5], [12, 0.5]],
        chords: [
            { ...chords(4, [['Dm7', 'ii7', 'SD']])[0], notes: [38, 45, 48, 53] },
            { ...chords(4, [['G7', 'V7', 'D']])[0], notes: [31, 47, 50, 53] },
        ] },
];

/**
 * Tensions to choose from, by the kind of chord: `[symbol suffix, Roman suffix]`. A
 * dominant that resolves (`dominant`) takes natural or altered tensions; a substitute
 * dominant (♭II7, ♭VI7: `lydian`) takes the ♯11 instead of altered ones; iii keeps to
 * the 11th, since its 9th is outside the key.
 */
const TENSION_CHOICES = {
    major:    [['maj7', 'maj7'], ['maj9', 'maj9'], ['6/9', '6/9'], ['maj7(♯11)', 'maj7♯11'], ['maj13', 'maj13']],
    minor:    [['m7', '7'], ['m9', '9'], ['m11', '11'], ['m7(11)', '7(11)']],
    iii:      [['m7', '7'], ['m7(11)', '7(11)']],
    halfDim:  [['m7♭5', 'ø7'], ['m7♭5(9)', 'ø9'], ['m7♭5(11)', 'ø11']],
    minorTonic: [['m7', '7'], ['m9', '9'], ['m6', '6'], ['m11', '11']],
    dominant: [['7', '7'], ['9', '9'], ['13', '13'], ['7(♭9)', '7♭9'], ['7(♯9)', '7♯9'], ['7(♭13)', '7♭13'],
        ['7alt', '7alt'], ['13(♭9)', '13♭9']],
    lydian:   [['7', '7'], ['9', '9'], ['13', '13'], ['7(♯11)', '7♯11'], ['9(♯11)', '9♯11']],
};
const ALTERED = ['7(♭9)', '7(♯9)', '7(♭13)', '7alt', '13(♭9)'];
const MINORISH = ['minor', 'iii', 'halfDim', 'minorTonic'];
/**
 * Whether a chord's tensions lead well into the next chord's: a dominant going to a
 * minor chord takes altered tensions (its ♭9 and ♭13 are notes of the minor key), and
 * one with a ♭13 or ♯9 (or altered) going to a major chord lands on a chord with a 9th,
 * so the ♭13 falls a half step to the 9th.
 */
function tensionsConnect(kind, choice, nextKind, nextChoice) {
    if (kind !== 'dominant') return true;
    if (MINORISH.includes(nextKind)) return ALTERED.includes(choice);
    if (nextKind === 'major' && ['7(♭13)', '7(♯9)', '7alt'].includes(choice)) return ['maj9', '6/9', 'maj13'].includes(nextChoice);
    return true;
}
/**
 * The chords of `plan` (`[root, kind, roman, beats]`) with tensions chosen at random,
 * each from its kind's choices (TENSION_CHOICES) and connected to the next chord's
 * (`tensionsConnect`; the last chord leads into the first, as the progression loops).
 * Chosen from the last chord back, so each choice knows the one after it.
 */
/** The chords of `plan` as plain seventh chords, with no tensions. */
const PLAIN_SEVENTHS = { major: ['maj7', 'maj7'], minor: ['m7', '7'], iii: ['m7', '7'], halfDim: ['m7♭5', 'ø7'],
    minorTonic: ['m7', '7'], dominant: ['7', '7'], lydian: ['7', '7'] };
function plainSevenths(plan) {
    return plan.map(([root, kind, roman, beats]) =>
        ({ symbol: root + PLAIN_SEVENTHS[kind][0], roman: roman + PLAIN_SEVENTHS[kind][1], beats, fn: '' }));
}

export function randomTensions(plan) {
    const picks = new Array(plan.length);
    const pick = list => list[Math.floor(Math.random() * list.length)];
    for (let i = plan.length - 1; i >= 0; i--) {
        const [, kind] = plan[i];
        const n = (i + 1) % plan.length;
        const next = picks[n] ?? pick(TENSION_CHOICES[plan[n][1]]);
        const fits = TENSION_CHOICES[kind].filter(([sym]) => tensionsConnect(kind, sym, plan[n][1], next[0]));
        picks[i] = pick(fits.length ? fits : TENSION_CHOICES[kind]);
    }
    return plan.map(([root, kind, roman, beats], i) =>
        ({ symbol: root + picks[i][0], roman: roman + picks[i][1], beats, fn: '' }));
}

/**
 * Slow ballads in C on solo piano, for Sevenths and Tensions, where every chord takes
 * new tensions on every pass (`randomTensions`, through `vary`), each leading into the
 * next. The piano plays open voicings turned to move as little as possible (`open-led`), every
 * stroke a half note: a chord a bar long struck twice, one two beats long once.
 */
export const TENSION_BALLADS = [
    ['ballad-major', 'ii–V–I–VI', [['D', 'minor', 'ii', 4], ['G', 'dominant', 'V', 4], ['C', 'major', 'I', 4], ['A', 'dominant', 'VI', 4]]],
    ['ballad-minor', 'Minor ii–V–i–VI', [['D', 'halfDim', 'ii', 4], ['G', 'dominant', 'V', 4], ['C', 'minorTonic', 'i', 4], ['A♭', 'lydian', 'VI', 4]]],
    // Moves heard in ballads such as "Body and Soul": ii–V chains, a tritone substitute
    // (D♭7 for G7), and VI7 leading back to ii, two chords a bar.
    ['ballad-standard', 'ii–V–iii–VI–ii–♭II–I–VI', [
        ['D', 'minor', 'ii', 2], ['G', 'dominant', 'V', 2], ['E', 'iii', 'iii', 2], ['A', 'dominant', 'VI', 2],
        ['D', 'minor', 'ii', 2], ['D♭', 'lydian', '♭II', 2], ['C', 'major', 'I', 2], ['A', 'dominant', 'VI', 2],
    ]],
].map(([id, label, plan]) => ({ id, label, tempo: 66, loop: true, voicing: 'open-led',
    sounds: { chords: 'piano' }, comp: [['all', 2]],
    chords: randomTensions(plan), vary: () => ({ chords: randomTensions(plan) }), plain: plainSevenths(plan) }));

export const STYLE_PROGRESSIONS = [
    // Power chords low on the neck (root, fifth, octave: E5 is E2–B2–E3, the open low E),
    // the bass an octave below, through a distorted amp.
    { id: 'rock', label: 'Rock', key: 'E', tempo: 170, drums: withCrash(STYLE('rock'), 4),
        sounds: { chords: 'guitar-electric', bass: 'synth-bass' }, chordEffects: DISTORTED_GUITAR,
        riff: [[0, 0.5]], comp: [['upper', 0.5]],
        chords: [
            hv('E5', 'I5', [28, 40, 47, 52]), hv('A5', 'IV5', [33, 45, 52, 57]),
            hv('B5', 'V5', [35, 47, 54, 59]), hv('A5', 'IV5', [33, 45, 52, 57]),
        ] },
    { id: 'funk', label: 'Funk', key: 'E', tempo: 96, drums: FEEL('funk'),
        sounds: { chords: 'guitar-electric', bass: 'synth-bass' },
        riff: [[0, 0.75], [12, 0.25], [0, 0.5], [10, 0.5], [0, 0.75], [7, 0.25], [10, 0.5], [12, 0.5]],
        comp: [[null, 0.5], ['upper', 0.25], [null, 0.5], ['upper', 0.25], [null, 0.25], ['upper', 0.25],
            [null, 0.5], ['upper', 0.25], [null, 0.5], ['upper', 0.25], [null, 0.25], ['upper', 0.25]],
        chords: [
            hv('E9', 'I9', [40, 56, 62, 66]), hv('E9', 'I9', [40, 56, 62, 66]),
            hv('A13', 'IV13', [45, 55, 61, 66]), hv('E9', 'I9', [40, 56, 62, 66]),
        ] },
    { id: 'reggae', label: 'Reggae', key: 'A', tempo: 96, drums: STYLE('one-drop'),
        sounds: { chords: 'piano', bass: 'synth-bass' },
        // Root, fifth, and octave only, so the bass stays in A minor over F.
        riff: [[0, 1.5], [0, 0.5], [7, 1], [7, 0.5], [12, 0.5]],
        comp: [[null, 1], ['upper', 0.5], [null, 1.5], ['upper', 0.5], [null, 0.5]],
        chords: [
            hv('Am', 'i', [45, 57, 60, 64]), hv('G', '♭VII', [43, 55, 59, 62]),
            hv('F', '♭VI', [41, 57, 60, 65]), hv('G', '♭VII', [43, 59, 62, 67]),
        ] },
    { id: 'salsa', label: 'Salsa', key: 'A', tempo: 150, drums: STYLE('son-clave'),
        sounds: { chords: 'piano', melody: 'synth-bass' },
        comp: [['upper', 1], ['upper', 0.5], ['upper', 1], ['upper', 0.5], ['upper', 1]],
        chords: [
            hv('Am', 'i', [45, 60, 64, 69]), hv('Dm', 'iv', [38, 62, 65, 69]),
            hv('E7', 'V7', [40, 59, 62, 68]), hv('Am', 'i', [45, 60, 64, 69]),
        ],
        // The tumbao: nothing on 1, the fifth on the "and" of 2, the next chord's root on 4.
        melody: [[null, 1.5], [40, 1.5], [38, 1], [null, 1.5], [45, 1.5], [40, 1],
            [null, 1.5], [47, 1.5], [45, 1], [null, 1.5], [40, 1.5], [45, 1]].map(([midi, beats]) => ({ midi, beats })) },
    { id: 'twelve-eight', label: '12/8', key: 'A', tempo: 100, drums: STYLE('bell-12-8'),
        sounds: { chords: 'piano', bass: 'synth-bass' },
        riff: [[0, 1], [7, 1], [0, 2 / 3], [12, 1 / 3], [7, 1]],
        comp: [['upper', 4 / 3], ['upper', 2 / 3], ['upper', 1], [null, 1]],
        chords: [
            hv('Am9', 'i9', [45, 55, 59, 60, 64]), hv('Am9', 'i9', [45, 55, 59, 60, 64]),
            hv('Fmaj7', '♭VImaj7', [41, 57, 60, 64]), hv('E7(♭9)', 'V7(♭9)', [40, 56, 62, 65]),
        ] },
    // Hip-hop: two minor sevenths a step apart, i7–ii7 in D Dorian, (7th, 3rd, and 5th over the
    // bass) on the electric piano, struck on the beat and on the "and" of the next, the bass
    // moving between root, fifth, and octave.
    { id: 'hip-hop', label: 'Hip-hop', key: 'D', tempo: 88, drums: STYLE('boom-bap'),
        sounds: { chords: 'epiano', bass: 'synth-bass' },
        riff: [[0, 1], [7, 0.5], [12, 0.5]], comp: [['upper', 1.5], ['upper', 0.5]],
        chords: [
            hv('Dm7', 'i7', [38, 60, 65, 69]), hv('Em7', 'ii7', [40, 62, 67, 71]),
            hv('Dm7', 'i7', [38, 60, 65, 69]), hv('Em7', 'ii7', [40, 62, 67, 71]),
        ] },
    // Motown: I–vi–ii–V with sevenths, piano stabs on 2 and 4 over the snare on every
    // beat, and a busy bass moving between root, fifth, and octave.
    { id: 'motown', label: 'Motown', key: 'C', tempo: 120, drums: STYLE('motown'),
        sounds: { chords: 'piano', bass: 'synth-bass' },
        riff: [[0, 0.75], [0, 0.25], [7, 0.5], [12, 0.5], [0, 0.75], [0, 0.25], [7, 0.5], [5, 0.5]],
        comp: [[null, 1], ['upper', 1], [null, 1], ['upper', 1]],
        chords: [
            hv('Cmaj7', 'Imaj7', [36, 52, 55, 59]), hv('Am7', 'vi7', [45, 52, 55, 60]),
            hv('Dm7', 'ii7', [38, 53, 57, 60]), hv('G7', 'V7', [43, 53, 55, 59]),
        ] },
    // Disco: a Dorian vamp, Am9–D9, chords on every "and" over four on the floor and an
    // octave-jumping bass.
    { id: 'disco', label: 'Disco', key: 'A', tempo: 120, drums: STYLE('disco'),
        sounds: { chords: 'epiano', bass: 'synth-bass' },
        riff: [[0, 0.5], [12, 0.5], [0, 0.5], [12, 0.5], [0, 0.5], [12, 0.5], [0, 0.5], [12, 0.5]],
        comp: [[null, 0.5], ['upper', 0.5], [null, 0.5], ['upper', 0.5], [null, 0.5], ['upper', 0.5], [null, 0.5], ['upper', 0.5]],
        chords: [
            hv('Am9', 'i9', [33, 55, 59, 60, 64]), hv('D9', 'IV9', [38, 54, 60, 64]),
            hv('Am9', 'i9', [33, 55, 59, 60, 64]), hv('D9', 'IV9', [38, 54, 60, 64]),
        ] },
    // Ska: I–IV–V–IV, chords on every offbeat (the upstroke) over a walking bass. The
    // piano plays clean, in a small room, instead of through the lo-fi chord chain.
    { id: 'ska', label: 'Ska', key: 'C', tempo: 160, drums: STYLE('ska'),
        sounds: { chords: 'piano', bass: 'synth-bass' }, chordEffects: { reverb: { decay: 1.5, mix: 0.15 } },
        riff: [[0, 1], [4, 1], [7, 1], [9, 1]],
        comp: [[null, 0.5], ['upper', 0.5], [null, 0.5], ['upper', 0.5], [null, 0.5], ['upper', 0.5], [null, 0.5], ['upper', 0.5]],
        chords: [
            hv('C', 'I', [36, 60, 64, 67]), hv('F', 'IV', [41, 60, 65, 69]),
            hv('G', 'V', [43, 59, 62, 67]), hv('F', 'IV', [41, 60, 65, 69]),
        ] },
    // Reggaeton: i–♭VI–♭III–♭VII, chords and bass in the dembow's 3+3+2.
    { id: 'reggaeton', label: 'Reggaeton', key: 'A', tempo: 95, drums: STYLE('dembow'),
        sounds: { chords: 'piano', bass: 'synth-bass' },
        riff: [[0, 0.75], [0, 0.75], [0, 0.5], [0, 0.75], [0, 0.75], [0, 0.5]],
        comp: [['upper', 0.75], ['upper', 0.75], ['upper', 0.5], ['upper', 0.75], ['upper', 0.75], ['upper', 0.5]],
        chords: [
            hv('Am', 'i', [45, 57, 60, 64]), hv('F', '♭VI', [41, 57, 60, 65]),
            hv('C', '♭III', [36, 55, 60, 64]), hv('G', '♭VII', [43, 55, 59, 62]),
        ] },
    // Trap: a dark minor pad held through each bar, half-time drums, and an 808 written
    // as the melody so it can glide: up an octave at the end of the first bar, and from
    // the last bar's root up a minor third back toward the top.
    { id: 'trap', label: 'Trap', key: 'A', tempo: 140, drums: STYLE('trap'),
        sounds: { chords: 'pad', melody: 'sub-808' },
        comp: [['upper', 4]],
        chords: [
            hv('Am', 'i', [45, 57, 60, 64]), hv('F', '♭VI', [41, 57, 60, 65]),
            hv('Dm', 'iv', [38, 57, 62, 65]), hv('E', 'V', [40, 56, 59, 64]),
        ],
        melody: melody([
            ['A1', 2.5], ['A1', 1.5, { bend: 12, bendAt: 0.75, bendBeats: 0.25 }],
            ['F1', 2.5], ['F1', 1.5],
            ['D2', 2.5], ['D2', 1.5],
            ['E1', 3], ['E1', 1, { bend: 3, bendAt: 0.5, bendBeats: 0.25 }],
        ]) },
].map(p => ({ loop: true, drumEffects: LOFI_DRUMS, chordEffects: LOFI_CHORDS, ...p }));

/** What Rhythm Patterns changes in a style. */
const PAGE_STYLES = {
    // A softer clap and snare, and the hi-hat of funk (STYLE_GROOVES), which alone has effects.
    motown: { drumEffects: LIVE_DRUMS, tracks: { kick: { kit: 'drums', kitDry: true }, clap: { gain: 1, kit: 'drums', kitDry: true }, snare: { gain: 0.55, kit: 'drums', kitDry: true },
        hat: { midi: findPercussion('hat').midi, kit: 'rack-drum-set', kitLevel: -3 } } },
    disco: { chordEffects: { ...LOFI_CHORDS, chorus: undefined, reverb: undefined } },
};
/**
 * The styles as Rhythm Patterns plays them: the drums with no effects, a little louder to make up
 * for the compressor, and the changes of PAGE_STYLES. Reggae is left as it is, since the page
 * plays it through the `dub` palette.
 */
const DRY_STYLES = STYLE_PROGRESSIONS.map(p => {
    if (p.id === 'reggae') return p;
    const { tracks = {}, ...fields } = PAGE_STYLES[p.id] ?? {};
    return { ...p, drumEffects: undefined, ...fields,
        drums: { ...p.drums, tracks: p.drums.tracks.map(t => ({ ...t, gain: 1.25 * (t.gain ?? 1), ...tracks[t.id] })) } };
});

// ── Non-diatonic progressions ──

/**
 * Well-known progressions that reach outside the key, one per section of the
 * Non-Diatonic Progression Examples page, in C (the Andalusian in A minor; labels are
 * plain English and Roman numerals, for every reader):
 *   - chords from other scales: I–♭VII–IV–I (♭VII from Mixolydian) and the Andalusian
 *     i–♭VII–♭VI–V (V from the harmonic minor);
 *   - secondary dominants: vi reached through its own ii–V, I–ii7/vi–V7/vi–vi (as in
 *     "Yesterday"), and IVmaj7–III7–vi7–v7–I7, the "Just the Two of Us" progression;
 *   - a line cliché, I–Imaj7–I7–IV with the top voice falling C, B, B♭, A (as in
 *     "Something") and a bass falling A, G, F♯, F under A minor (as in "While My Guitar
 *     Gently Weeps"), hand-voiced so the moving voice is easy to hear;
 *   - changing key in four ways: through a pivot chord, directly after the tonic,
 *     through the new key's dominant, and through a common tone;
 *   - a showcase mixing a secondary dominant, a falling bass, the borrowed iv, and
 *     tritone substitutes.
 * Like the diatonic examples: one chord a bar unless faster, each struck twice a bar,
 * with the bass from C3 and no drums.
 */
export const MORE_PROGRESSIONS = [
    { id: 'i-bvii-iv-i', label: 'I–♭VII–IV–I', chords: chords(4, [
        ['C', 'I'], ['B♭', '♭VII'], ['F', 'IV'], ['C', 'I'],
    ]) },
    { id: 'andalusian', label: 'i–♭VII–♭VI–V', key: 'A', chords: chords(4, [
        ['Am', 'i'], ['G', '♭VII'], ['F', '♭VI'], ['E', 'V'],
    ]).map((c, i) => (i ? c : { ...c, key: 'Am' })) },
    { id: 'two-of-us', label: 'Just the Two of Us', chords: [
        ...chords(4, [['Fmaj7', 'IVmaj7'], ['E7', 'V7/vi'], ['Am7', 'vi7']]),
        ...chords(2, [['Gm7', 'v7'], ['C7', 'I7']]),
    ] },
    { id: 'line-top', label: 'A falling top line', chords: [
        hv('C', 'I', [36, 55, 64, 72]), hv('Cmaj7', 'Imaj7', [36, 55, 64, 71]),
        hv('C7', 'I7', [36, 55, 64, 70]), hv('F', 'IV', [41, 60, 65, 69]),
    ] },
    { id: 'line-bass', label: 'A falling bass', chords: [
        hv('Am', 'vi', [45, 60, 64, 69]), hv('Am/G', 'vi⁴₂', [43, 60, 64, 69]),
        hv('D/F♯', 'II⁶', [42, 62, 66, 69]), hv('Fmaj7', 'IVmaj7', [41, 60, 64, 69]),
    ] },
    { id: 'into-vi', label: 'Into vi with its ii–V', chords: [
        // The seven-bar verse of "Yesterday", moved to C, with its uneven splits: Am for
        // three beats and Am/G for one, and F for one beat and C for three at the end. A
        // three-beat chord is struck once and held.
        ...chords(4, [['C', 'I']]),
        ...chords(2, [['Bm7', 'ii7/vi'], ['E7', 'V7/vi']]),
        { ...chords(3, [['Am', 'vi']])[0], comp: [['all', 3]] }, ...chords(1, [['Am/G', 'vi⁴₂']]),
        ...chords(2, [['F', 'IV'], ['G7', 'V7']]),
        ...chords(4, [['C', 'I']]),
        ...chords(2, [['Am', 'vi'], ['D7', 'V7/V']]),
        ...chords(1, [['F', 'IV']]), { ...chords(3, [['C', 'I']])[0], comp: [['all', 3]] },
    ] },
    // Changing key, eight bars each: four in C, then four in the new key, its I arriving at
    // the fifth bar. The home key is I | vi | ii V7 | I (ii and V7 in one bar), and the new
    // key mostly repeats it; its I carries the key (`key`), for the view's key line, so the
    // chords leading there show as outside C. The routes: a pivot chord (Am, vi in C and ii
    // in G), the new key's V7 or ii–V, IV–I, a direct change after the tonic, and a common
    // tone (C, shared by C and A♭), held or not.
    ...(() => {
        const inKey = (key, list) => list.map((c, i) => (i ? c : { ...c, key }));
        // I | vi | ii V7 | I in any key, from its chord symbols.
        const cadence = (I, vi, ii, V7, last = [[I, 'I']]) => [
            ...chords(4, [[I, 'I'], [vi, 'vi']]), ...chords(2, [[ii, 'ii'], [V7, 'V7']]),
            ...chords(4 / last.length, last),
        ];
        return [
            { id: 'pivot', label: 'Pivot, V7 → V', chords: [
                ...chords(4, [['C', 'I']]), ...chords(2, [['Dm', 'ii'], ['G7', 'V7']]), ...chords(4, [['C', 'I']]),
                ...chords(2, [['Am', 'vi = ii'], ['D7', 'V7/V']]),
                ...inKey('G', cadence('G', 'Em', 'Am', 'D7')),
            ] },
            { id: 'after-tonic', label: 'Direct → ♭III', chords: [
                ...cadence('C', 'Am', 'Dm', 'G7'),
                ...inKey('E♭', cadence('E♭', 'Cm', 'Fm', 'B♭7')),
            ] },
            { id: 'new-dominant', label: 'V7 → II', chords: [
                ...cadence('C', 'Am', 'Dm', 'G7', [['C', 'I'], ['A7', 'V7/II']]),
                ...inKey('D', cadence('D', 'Bm', 'Em', 'A7')),
            ] },
            { id: 'common-tone', label: 'Common → ♭VI', chords: [
                ...cadence('C', 'Am', 'Dm', 'G7'),
                ...inKey('A♭', [{ ...chords(4, [['A♭', '♭VI = I']])[0] }, ...cadence('A♭', 'Fm', 'B♭m', 'E♭7').slice(1)]),
            ] },

            // More routes and targets. Labels are short enough for the menu: the route
            // (Pivot, V7, ii–V, IV for IV–I, Direct, Common for a common tone, Held for one
            // held), an arrow, and where it goes as a Roman numeral from C.
            // A pivot with no new dominant: Am (vi in C, iii in F) and B♭ arrive at F as
            // iii–IV–I.
            { id: 'pivot-plagal', label: 'Pivot, IV → IV', chords: [
                ...chords(4, [['C', 'I'], ['Am', 'vi']]), ...chords(2, [['Dm', 'ii'], ['G7', 'V7'], ['Am', 'vi = iii'], ['B♭', 'IV/IV']]),
                ...inKey('F', cadence('F', 'Dm', 'Gm', 'C7')),
            ] },
            // The new key's dominant straight after the tonic, a half step up: A♭7 has two
            // notes outside C, so the turn is heard at once.
            { id: 'new-dominant-up', label: 'V7 → ♭II', chords: [
                ...cadence('C', 'Am', 'Dm', 'G7', [['C', 'I'], ['A♭7', 'V7/♭II']]),
                ...inKey('D♭', cadence('D♭', 'B♭m', 'E♭m', 'A♭7')),
            ] },
            // The new key's ii–V in place of the expected I: G7 goes to F♯m7–B7 and on to E.
            { id: 'new-two-five', label: 'ii–V → III', chords: [
                ...chords(4, [['C', 'I'], ['Am', 'vi']]), ...chords(2, [['Dm', 'ii'], ['G7', 'V7'], ['F♯m7', 'ii7/III'], ['B7', 'V7/III']]),
                ...inKey('E', cadence('E', 'C♯m', 'F♯m', 'B7')),
            ] },
            // Straight after the tonic, up a half step, the familiar lift of a last chorus.
            { id: 'after-tonic-up', label: 'Direct → ♭II', chords: [
                ...cadence('C', 'Am', 'Dm', 'G7'),
                ...inKey('D♭', cadence('D♭', 'B♭m', 'E♭m', 'A♭7')),
            ] },
            // The same tonic, now minor (the parallel minor): C stays home, the mode changes.
            { id: 'same-tonic', label: 'Direct → i', chords: [
                ...cadence('C', 'Am', 'Dm', 'G7'),
                ...inKey('Cm', [...chords(4, [['Cm', 'i'], ['A♭', '♭VI']]), ...chords(2, [['Dm7♭5', 'iiø7'], ['G7', 'V7']]), ...chords(4, [['Cm', 'i']])]),
            ] },
            // The common tone held on its own line (violin) across the change, so it is heard
            // and seen carrying over: C into A♭, and E into E major (a major third up).
            { id: 'common-tone-held', label: 'Held → ♭VI', sounds: { melody: 'violin' },
              melody: melody([[null, 12], ['C5', 8], [null, 12]]), chords: [
                ...cadence('C', 'Am', 'Dm', 'G7'),
                ...inKey('A♭', [{ ...chords(4, [['A♭', '♭VI = I']])[0] }, ...cadence('A♭', 'Fm', 'B♭m', 'E♭7').slice(1)]),
            ] },
            { id: 'common-tone-up', label: 'Held → III', sounds: { melody: 'violin' },
              melody: melody([[null, 12], ['E5', 8], [null, 12]]), chords: [
                ...cadence('C', 'Am', 'Dm', 'G7'),
                ...inKey('E', [{ ...chords(4, [['E', 'III = I']])[0] }, ...cadence('E', 'C♯m', 'F♯m', 'B7').slice(1)]),
            ] },
        ];
    })(),
    // Evolving a progression, in steps: from plain diatonic triads to a progression mixing
    // several ideas, eight bars each, the last chord struck once and held. Step 2 adds
    // sevenths and a secondary dominant (E7 to Am); step 3 a falling bass under Am (Am,
    // Am/G, D/F♯ to Fmaj7) and the borrowed iv (Fm6); step 4 a ii–V into vi (Bm7–E7) and
    // tritone substitutes on the way home (Em7–E♭7–Dm7–D♭7); step 5 a side-slip (Cmaj7
    // down to Bmaj7), D♭maj7 (♭IImaj7) after Fm6, and the substitute's own ii (A♭m7–D♭7).
    ...(() => {
        const end = (symbol = 'Cmaj7', roman = 'Imaj7') => ({ ...chords(4, [[symbol, roman]])[0], comp: [['all', 4]] });
        const fallingBass = chords(2, [['Am', 'vi'], ['Am/G', 'vi⁴₂'], ['D/F♯', 'II⁶'], ['Fmaj7', 'IVmaj7']]);
        return [
            { id: 'together-1', label: 'Step 1', chords: [
                ...chords(8, [['C', 'I']]), ...chords(4, [['Am', 'vi']]), ...chords(8, [['F', 'IV']]),
                ...chords(4, [['Em', 'iii']]), ...chords(2, [['Dm', 'ii'], ['G', 'V']]), end('C', 'I'),
            ] },
            { id: 'together-2', label: 'Step 2', chords: [
                ...chords(4, [['Cmaj7', 'Imaj7'], ['E7', 'V7/vi'], ['Am7', 'vi7']]), ...chords(8, [['Fmaj7', 'IVmaj7']]),
                ...chords(4, [['Em7', 'iii7']]), ...chords(2, [['Dm7', 'ii7'], ['G7', 'V7']]), end(),
            ] },
            { id: 'together-3', label: 'Step 3', chords: [
                ...chords(4, [['Cmaj7', 'Imaj7'], ['E7', 'V7/vi']]), ...fallingBass,
                ...chords(4, [['Fm6', 'iv6'], ['Em7', 'iii7']]), ...chords(2, [['Dm7', 'ii7'], ['G7', 'V7']]), end(),
            ] },
            { id: 'together-4', label: 'Step 4', chords: [
                ...chords(4, [['Cmaj7', 'Imaj7']]), ...chords(2, [['Bm7', 'ii7/vi'], ['E7', 'V7/vi']]), ...fallingBass,
                ...chords(4, [['Fm6', 'iv6']]),
                ...chords(2, [['Em7', 'iii7'], ['E♭7', 'subV7/ii'], ['Dm7', 'ii7'], ['D♭7', 'subV7']]), end(),
            ] },
            { id: 'together-5', label: 'Step 5', chords: [
                ...chords(2, [['Cmaj7', 'Imaj7'], ['Bmaj7', 'VIImaj7'], ['Bm7', 'ii7/vi'], ['E7', 'V7/vi']]), ...fallingBass,
                ...chords(2, [['Fm6', 'iv6'], ['D♭maj7', '♭IImaj7']]),
                ...chords(2, [['Em7', 'iii7'], ['E♭7', 'subV7/ii'], ['A♭m7', '♭vi7'], ['D♭7', 'subV7']]), end(),
            ] },
        ];
    })(),
].map(p => ({
    tempo: 132, ...p, loop: true, bassLow: C - 12, comp: TWICE_A_BAR,
    // Every progression names its starting key on its first chord (C unless it says).
    chords: p.chords.map((c, i) => (i || c.key ? c : { ...c, key: 'C' })),
}));

// ── Music outside equal temperament, minimal music ──

/** A drone held under a melody: `notes` (MIDI) for `beats`, with no chord symbol. */
const drone = (notes, beats, label = '') => ({ symbol: '', roman: label, beats, notes });

/** A drone held for its whole length, so that a `DroneSampler` carries it on into the next one. */
const unbroken = chord => ({ ...chord, gate: 1 });

/** The interlocking line of the gamelan demos, on five notes counted from the lowest (0). */
const interlocking = notes => [
    2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 4, 3, 2,
    1, 2, 0, 1, 2, 3, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4,
    3, 4, 2, 3, 4, 5, 3, 4, 5, 6, 4, 5, 6, 5, 4, 3,
    2, 3, 1, 2, 3, 2, 1, 0, 1, 0, -1, 0, 1, 2, 1, 0,
].map(n => ({ midi: 72 + 12 * Math.floor(n / 5) + notes[((n % 5) + 5) % 5], beats: 0.5 }));

/** Where the twelve notes of a key of C lie, in cents, with the octave divided into `n` steps: by how many steps up each is. */
const divided = (n, steps) => ({ root: 0, cents: Object.fromEntries(steps.map((s, i) => [i, 1200 * s / n])) });

/** One key's worth of the Bohlen–Pierce scale (3:1 in 13 steps), in cents, and its step 0 (MIDI). */
const BP_STEP = 1200 * Math.log2(3) / 13, BP = 57;

/**
 * Music in tunings other than twelve equal notes. Most of the notes are written on the nearest keys of a
 * piano, and `tuning` (see `retune`) says where they really lie, in cents above the tonic:
 *   - raga: a phrase in the scale of Raga Bhairav over a drone of C and G, unfolding slowly from low
 *     to high as an ālāp does, in simple ratios to the drone (16:15, 5:4, 4:3, 3:2, 8:5, 15:8);
 *   - rast: maqam Rast, its third and seventh halfway between minor and major (24 equal steps, as
 *     Arab theory writes it), the seventh lowered on the way down;
 *   - hijaz: maqam Hijaz, its tetrachord 5, 12, and 5 commas (53 to the octave), as Turkish theory
 *     has it, which narrows the augmented second;
 *   - gamelan and pelog: two parts whose notes fall between each other's to make one fast line, over
 *     a slow gong, in slendro as five equal steps, and in pelog (tones 1, 2, 3, 5, 6) as steps of nine
 *     equal ones, an approximation of measured Central Javanese gamelans (Surjodiningrat, 1972);
 *   - edo19 and edo31: one progression with the octave in 19 and in 31 equal steps, on plain
 *     sawtooth waves, whose fifth harmonics make a mistuned third beat;
 *   - bohlen-pierce: chords of 3:5:7 (0, 6, and 10 steps) on degrees of the Lambda scale (0, 2, 3, 4,
 *     6, 7, 9, 10, 12), on clarinets, whose low notes have mostly odd harmonics. Every key is one step.
 */
export const WORLD_PROGRESSIONS = [
    { id: 'raga', label: 'Raga Bhairav, over a drone', tempo: 72, loop: true,
        tuning: { root: 0, cents: { 1: 112, 4: 386, 5: 498, 7: 702, 8: 814, 11: 1088 } },
        sounds: { chords: 'harmonium-drone', melody: 'flute' },
        chords: [drone([36, 43, 48], 16, 'Sa–Pa'), drone([36, 43, 48], 16, 'Sa–Pa')].map(unbroken),
        melody: line([['C5', 2], ['Db5', 1], ['C5', 1], ['B4', 1.5], 'C5', ['Db5', 2],
            ['E5', 1], ['F5', 1], ['E5', 1], ['Db5', 1], ['C5', 2], [null, 2],
            ['E5', 1], ['F5', 1], ['G5', 2], ['Ab5', 1], ['G5', 1], ['F5', 1], ['E5', 1],
            ['Db5', 1], ['E5', 1], ['F5', 0.5], ['E5', 0.5], ['Db5', 1], ['C5', 4]]) },
    { id: 'rast', label: 'Rast', tempo: 96, loop: true,
        tuning: { root: 0, cents: { 4: 350, 11: 1050 } },
        sounds: { chords: 'cello-drone', melody: 'guitar-nylon' },
        chords: [drone([36, 48], 16, 'C'), drone([36, 48], 16, 'C')].map(unbroken),
        melody: line([['C4', 1], 'D4', 'E4', ['F4', 1], ['E4', 1], 'D4', 'E4', 'F4', 'D4', ['E4', 2],
            'G4', 'A4', 'G4', 'F4', ['E4', 1], ['D4', 1], 'E4', 'F4', 'D4', 'E4', ['C4', 2],
            ['G4', 1], 'A4', 'B4', ['C5', 2], 'C5', 'Bb4', 'A4', 'G4', ['A4', 1], ['G4', 1],
            'F4', 'A4', 'G4', 'F4', ['E4', 2], 'D4', 'F4', 'E4', 'D4', ['C4', 2]]) },
    { id: 'hijaz', label: 'Hijaz', tempo: 96, loop: true,
        tuning: { root: 0, cents: { 1: 113, 4: 385, 5: 498, 7: 702, 8: 792, 10: 996 } },
        sounds: { chords: 'cello-drone', melody: 'guitar-nylon' },
        chords: [drone([36, 48], 16, 'C'), drone([36, 48], 16, 'C')].map(unbroken),
        melody: line(['G4', 'Ab4', 'G4', 'F4', ['E4', 1], ['Db4', 1], ['C4', 2], ['E4', 1], ['F4', 1],
            'G4', 'Ab4', 'Bb4', 'Ab4', ['G4', 1], ['F4', 1], ['E4', 2], [null, 2],
            'C5', 'Bb4', 'Ab4', 'G4', ['Ab4', 1], 'G4', 'F4', ['E4', 1], 'F4', 'E4', ['Db4', 1], 'E4', 'Db4',
            ['C4', 4], [null, 4]]) },
    ...[
        { id: 'gamelan', label: 'Slendro', notes: [0, 2, 4, 7, 9], cents: [0, 240, 480, 720, 960] },
        { id: 'pelog', label: 'Pelog', notes: [0, 1, 3, 7, 8], cents: [0, 133, 267, 667, 800] },
    ].map(({ id, label, notes, cents }) => ({
        id, label, tempo: 100, loop: true,
        tuning: { root: 0, cents: Object.fromEntries(notes.map((n, i) => [n, cents[i]])) },
        sounds: { chords: 'cello', melody: 'xylophone' },
        chords: [drone([36], 8, 'gong'), drone([43], 8), drone([36], 8, 'gong'), drone([36 + notes[1]], 8)],
        melody: interlocking(notes),
    })),
    ...[
        { id: 'edo19', label: '19 equal steps', tuning: divided(19, [0, 1, 3, 5, 6, 8, 9, 11, 13, 14, 16, 17]) },
        { id: 'edo31', label: '31 equal steps', tuning: divided(31, [0, 2, 5, 8, 10, 13, 15, 18, 21, 23, 26, 28]) },
    ].map(p => ({
        ...p, tempo: 80, loop: true,
        sounds: { chords: 'sawtooth', melody: 'sawtooth', levels: { chords: -4, melody: -4 } },
        chordEffects: { filter: { cutoff: 2600 } }, melodyEffects: { filter: { cutoff: 2600 } },
        chords: ['C', 'A', 'Dm', 'G', 'Em', 'Am', 'Fm', 'C'].map(symbol => ({ symbol, beats: 4 })),
        melody: line([['G4', 2], ['E4', 2], ['E4', 2], ['C#5', 2], ['D5', 2], ['A4', 2], ['B4', 3], ['A4', 1],
            ['G4', 2], ['B4', 2], ['C5', 2], ['A4', 2], ['Ab4', 2], ['F4', 2], ['E4', 4]]),
    })),
    { id: 'bohlen-pierce', label: 'Bohlen–Pierce', tempo: 84, loop: true,
        tuning: { from: BP, step: BP_STEP },
        sounds: { chords: 'clarinet', melody: 'clarinet', levels: { chords: -4 } },
        // The root a 3:1 below, then the chord, its notes kept near those of the chord before.
        chords: [[-13, 0, 6, 10], [-3, 3, 7, 10], [-7, 3, 6, 12], [-10, 0, 3, 9],
            [-13, 0, 6, 10], [-6, 4, 7, 13], [-4, 2, 6, 9], [-13, 0, 6, 10]].map(steps => drone(steps.map(s => BP + s), 4)),
        melody: [[13, 1], [12, 1], [13, 2], [16, 2], [15, 1], [16, 1], [19, 2], [17, 1], [16, 1], [16, 1], [15, 1], [13, 2],
            [13, 1], [15, 1], [19, 2], [17, 2], [16, 1], [15, 1], [15, 2], [13, 1], [12, 1], [13, 3], [null, 1],
        ].map(([step, beats]) => ({ midi: step === null ? null : BP + step, beats })) },
];

/**
 * Philip Glass's additive process on five notes (C D E F G in eighth notes): the
 * figure grows by one note each time it repeats (1, 1 2, 1 2 3, …), twice each, and
 * then shrinks back, over a held C.
 */
const ADDITIVE = (() => {
    const notes = [60, 62, 64, 65, 67].map(m => m + 12);
    const lengths = [1, 2, 3, 4, 5, 4, 3, 2];
    const out = [];
    for (const n of lengths) for (let r = 0; r < 2; r++) notes.slice(0, n).forEach(midi => out.push({ midi, beats: 0.5 }));
    return out;
})();
export const MINIMAL_PROGRESSIONS = [
    { id: 'additive', label: 'Additive process', tempo: 160, loop: true,
        sounds: { chords: 'organ-synth', melody: 'organ-synth' },
        chords: [drone([48, 55], ADDITIVE.reduce((a, n) => a + n.beats, 0), 'C')],
        melody: ADDITIVE },
];

// ── Polymeter ──

/**
 * A figure of five sixteenths, a rest and then four notes climbing in fourths (D, G, C,
 * F), repeated three times over a bar of four beats, as a polymeter used for a moment:
 * the bar has a sixteenth left over, so the figure starts again with the bar, a rest
 * after the rest, each time it loops. Under it, Dm7 and G7 are each struck twice, on a
 * beat and three sixteenths later, and an 808 plays a syncopated line with chromatic
 * approaches (G♯ into G, C♯ back into D). Arranged from a MIDI sketch.
 */
const FOURTHS_FIGURE = [null, 74, 79, 84, 89];
/**
 * Settings for the progression demo's melody chain (bit crusher, filter, chorus,
 * vibrato, delay, reverb): a lo-fi lead, a little crushed and dulled, wobbling like worn
 * tape, with an echo an eighth note later (at 60 BPM) and some room.
 */
const LOFI_MELODY = {
    bitcrush: { bits: 8, mix: 0.2 },
    filter: { cutoff: 3500, resonance: 0.7 },
    chorus: { rate: 0.6, depth: 0.4, mix: 0.2 },
    vibrato: { rate: 0.4, depth: 0.08, mix: 1 },
    delay: { time: 0.5, feedback: 0.35, mix: 0.3 },
    reverb: { decay: 2.5, mix: 0.25 },
};
// At half speed, lo-fi: the chords on the electric piano and the figure on a soft AM
// lead, each through its own lo-fi chain (the figure with an echo), over the lo-fi
// hip-hop beat in 4/4 through the lo-fi drum chain.
export const POLYMETER_PROGRESSIONS = [
    { id: 'fives-in-four', label: 'Fives in a bar of four', tempo: 60, loop: true,
        // The figure 6 dB down and the 808 6 dB up, so the bass carries under the chords.
        sounds: { chords: 'epiano', melody: 'am', bass: 'sub-808', levels: { melody: -6, bass: 6 } },
        drums: LOFI_BEAT, drumEffects: LOFI_DRUMS, chordEffects: LOFI_CHORDS, melodyEffects: LOFI_MELODY,
        comp: [['upper', 0.75], [null, 0.5], ['upper', 0.75]],
        chords: [
            // D2–E2–F2, a rest, then G♯2 leading into G7.
            { symbol: 'Dm7', roman: 'ii7', beats: 2, notes: [38, 50, 53, 57, 60],
                riff: [[0, 0.25], [2, 0.5], [3, 0.75], [null, 0.25], [6, 0.25]] },
            // G2–D2–E2–G2, then C♯2 leading back into D.
            { symbol: 'G7', roman: 'V7', beats: 2, notes: [43, 50, 53, 55, 59],
                riff: [[0, 0.25], [-5, 0.5], [-3, 0.5], [0, 0.5], [-6, 0.25]] },
        ],
        melody: Array.from({ length: 16 }, (_, i) => FOURTHS_FIGURE[i % 5])
            .map(midi => ({ midi, beats: 0.25, gate: 1, velocity: 0.8 })) },
];

// ── Contemporary Jazz (a draft page) ──

// The same beat three times, its parts moved off the grid by different amounts. The loop is
// ii–V–I in E♭ and a dominant leading back, on a worn electric piano.
const SHIFT_TEMPO = 84;
const SHIFT_BEAT = makePattern({ id: 'shift', label: 'Beat', stepsPerBeat: 4, groups: [4, 4, 4, 4], tempo: SHIFT_TEMPO, tracks: {
    hat:   'X x X x X x X x X x X x X x X x',
    snare: '- - - - X - - - - - - - X - - -',
    kick:  'X - - - - - - X - - X - - - - x',
} });
/** A pattern whose tracks are moved by `moves[id](step)` seconds. */
const moved = (pattern, moves) => ({ ...pattern, tracks: pattern.tracks.map(t =>
    (moves[t.id] ? { ...t, offsets: t.steps.map((_, k) => moves[t.id](k)) } : t)) });
// Swung sixteenths: the second of each pair falls on the last third of the eighth.
const swungStep = k => (k % 2 ? 60 / SHIFT_TEMPO / 12 : 0);
const SHIFT_LOOP = { tempo: SHIFT_TEMPO, loop: true, bar: 4, key: 'E♭',
    sounds: { chords: 'epiano', bass: 'synth-bass' }, drumEffects: LOFI_DRUMS, chordEffects: LOFI_CHORDS,
    comp: [['upper', 0.75], ['upper', 1.25]],
    chords: [hv('Fm9', 'ii9', [41, 56, 60, 63, 67], 2), hv('B♭13', 'V13', [34, 56, 60, 62, 67], 2),
        hv('E♭maj9', 'Imaj9', [39, 55, 58, 62, 65], 2), hv('C7♭9', 'V7/ii', [36, 52, 58, 61, 67], 2)] };
const SHIFT_BASS = [[0, 1.5], [7, 0.5]];

// Sixteen beats less one: three bars of four and a bar of three, every sixteenth of the
// drums written out. The slow beat and the breakbeat share the tempo, the chords, and the bass.
const SHORT_BAR_TUNE = { tempo: 160, loop: true, bar: 4,
    sounds: { chords: 'epiano-bright', bass: 'synth-bass' },
    chords: [
        { ...hv('Am9', '', [45, 55, 59, 60, 64]), comp: [['upper', 1.5], ['upper', 2.5]], riff: [[0, 1.5], [0, 1], [7, 0.5], [12, 1]] },
        { ...hv('Fmaj9', '', [41, 55, 57, 60, 64]), comp: [['upper', 1.5], ['upper', 2.5]], riff: [[0, 1.5], [0, 1], [7, 0.5], [12, 1]] },
        { ...hv('Dm9', '', [38, 53, 57, 60, 64]), comp: [['upper', 1.5], ['upper', 2.5]], riff: [[0, 1.5], [0, 1], [7, 0.5], [12, 1]] },
        { ...hv('E7♯9', '', [40, 56, 62, 67, 71], 3), comp: [['upper', 1], ['upper', 0.5], ['upper', 1.5]], riff: [[0, 1], [0, 0.5], [12, 1.5]] },
    ] };
const shortBarBeat = tracks => makePattern({ id: 'short-bar', label: 'Beat', stepsPerBeat: 4,
    groups: Array(15).fill(4), tempo: 160, tracks });

// Seven groups in two bars of four, thirty-two sixteenths: six fives and a two. Each group
// strikes on its first and third sixteenth, a low fifth in octaves, and the kick on its first.
const FIVES_ROOTS = [36, 36, 39, 41, 37, 37, 36];
const FIVES = { tempo: 96, loop: true, bar: 4, sounds: { chords: 'piano' },
    comp: [['all', 0.5], ['all', 0.75]],
    chords: FIVES_ROOTS.map((r, i) => ({ symbol: i < 6 ? '5' : '2', roman: '', beats: i < 6 ? 1.25 : 0.5,
        notes: [r, r + 7, r + 12, r + 19] })) };
const FIVES_KICK = 'X - - - - X - - - - X - - - - X - - - - X - - - - X - - - - X -';
const fivesBeat = tracks => makePattern({ id: 'fives', label: 'Beat', stepsPerBeat: 4, groups: Array(8).fill(4), tempo: 96,
    tracks: { kick: FIVES_KICK, ...tracks } });

// Seventh chords as a six-string bass plays them: root, fifth, seventh, and up to the third
// and fifth above the octave, over a second bass holding the roots.
const tenths = (symbol, root, third, seventh) => ({ symbol, roman: '', beats: 4, notes: [root - 12],
    line: [0, 7, seventh, 12 + third, 19, 12 + third, seventh, 7].map(n => root + n) });
const TENTHS = [tenths('Fmaj7', 53, 4, 11), tenths('Em7', 52, 3, 10), tenths('E♭m7', 51, 3, 10), tenths('Dm7', 50, 3, 10)];

/**
 * Original examples for the Contemporary Jazz page, one idea each: a beat on the grid, swung,
 * and with its parts shifted apart; four unrelated chords under one held note; arpeggios on
 * a six-string bass; a slow beat and a breakbeat over the same short-barred tune; groups of
 * five without and with a backbeat in four.
 */
export const CONTEMPORARY_PROGRESSIONS = [
    { id: 'beat-grid', label: 'On the grid', ...SHIFT_LOOP, drums: SHIFT_BEAT, riff: SHIFT_BASS },
    { id: 'beat-swung', label: 'Swung', ...SHIFT_LOOP, riff: SHIFT_BASS,
        drums: moved(SHIFT_BEAT, { hat: swungStep, kick: swungStep }) },
    // Straight hi-hats, the snare early, the kick swung and late, the bass later still.
    { id: 'beat-shifted', label: 'Shifted', ...SHIFT_LOOP,
        drums: moved(SHIFT_BEAT, { snare: () => -0.035, kick: k => swungStep(k) + (k ? 0.02 : 0) }),
        riff: [[null, 0.08], [0, 1.5], [7, 0.42]] },
    { id: 'held-note', label: 'Held note', tempo: 76, loop: true, bar: 4, drums: LOFI_BEAT,
        sounds: { chords: 'piano', bass: 'bass' }, drumEffects: LOFI_DRUMS,
        comp: [['upper', 1.5], ['upper', 1], ['upper', 1.5]], riff: [[0, 1.5], [0, 1], [7, 0.5], [0, 1]],
        chords: [hv('Cm9', '', [36, 58, 63, 67, 74]), hv('A♭maj7♯11', '', [32, 60, 63, 67, 74]),
            hv('Bm9', '', [35, 57, 61, 66, 74]), hv('B♭maj9', '', [34, 57, 60, 65, 74])] },
    { id: 'bass-chords', label: 'Bass chords', tempo: 92, loop: true, bar: 4, drums: LOFI_BEAT, drumEffects: LOFI_DRUMS,
        sounds: { chords: 'epiano', bass: 'synth-bass', melody: 'bass', levels: { melody: -4, bass: -4 } },
        chords: TENTHS.map(({ line, ...chord }) => chord),
        melody: TENTHS.flatMap(({ line }) => line.map(midi => ({ midi, beats: 0.5 }))) },
    { id: 'short-bar-slow', label: 'Slow beat', ...SHORT_BAR_TUNE, drums: shortBarBeat({
        hat:   'X---X---X---X--- X---X---X---X--- X---X---X---X--- X---X---X---',
        snare: '--------X------- --------X------- --------X------- --------X---',
        kick:  'X--------------- X-----------X--- X--------------- X-----------',
    }) },
    { id: 'short-bar-break', label: 'Breakbeat', ...SHORT_BAR_TUNE, drums: shortBarBeat({
        hat:   'X-x-X-x-X-x-X-x- X-x-X-xxX-x-X-x- X-x-X-x-X-xxX-x- X-x-X-x-XxXx',
        snare: '----X--x-x--X-x- ----X--x-x-xX--x ----X--x-x--X-xx ----X-xxX-xX',
        kick:  'X--x------X----- X-----x---X--x-- X--x------X----- X--x------x-',
    }) },
    { id: 'fives', label: 'Fives', ...FIVES, drums: fivesBeat({}) },
    { id: 'fives-in-four-four', label: 'With a backbeat', ...FIVES, drums: fivesBeat({
        hat:   'X-x-X-x-X-x-X-x- X-x-X-x-X-x-X-x-',
        snare: '----X-------X--- ----X-------X---',
    }) },
];

// ── Polyrhythm: 6/8 and 3/4 ──

// A bar of 6/8 struck and walked in two dotted quarters, a bar of 3/4 in three
// quarters: the same six eighths, grouped 3 + 3 and then 2 + 2 + 2. The chords are
// staccato, each stroke held for an eighth and then a rest.
const SIX_EIGHT_BAR = { comp: [['upper', 0.5], [null, 1]], riff: [[0, 1.5], [-5, 1.5]] };
const THREE_FOUR_BAR = { comp: [['upper', 0.5], [null, 0.5]], riff: [[0, 1], [-5, 1], [0, 1]] };
// An original tune that follows the groups: eighths in threes in the 6/8 bars,
// quarters in the 3/4 bars, the first note of every group accented.
const SIX_EIGHT_TUNE = [
    [67, 72, 76, 74, 72, 67].map((midi, i) => ({ midi, beats: 0.5, velocity: i % 3 ? 0.6 : 0.9 })),
    [77, 74, 71].map(midi => ({ midi, beats: 1, velocity: 0.9 })),
    [65, 71, 74, 77, 76, 74].map((midi, i) => ({ midi, beats: 0.5, velocity: i % 3 ? 0.6 : 0.9 })),
    [76, 67, 72].map(midi => ({ midi, beats: 1, velocity: 0.9 })),
].flat();

export const POLYRHYTHM_PROGRESSIONS = [
    { id: 'six-eight-three-four', label: '6/8 and 3/4', tempo: 168, loop: true, bar: 3,
        sounds: { chords: 'piano', melody: 'piano', bass: 'bass' },
        drums: SIX_EIGHT_THREE_FOUR, ...SIX_EIGHT_BAR,
        chords: [
            { symbol: 'C', roman: 'I', beats: 3, notes: [48, 52, 55, 60], ...SIX_EIGHT_BAR },
            { symbol: 'G7', roman: 'V7', beats: 3, notes: [43, 53, 55, 59], ...THREE_FOUR_BAR },
            { symbol: 'G7', roman: 'V7', beats: 3, notes: [43, 53, 55, 59], ...SIX_EIGHT_BAR },
            { symbol: 'C', roman: 'I', beats: 3, notes: [48, 52, 55, 60], ...THREE_FOUR_BAR },
        ],
        melody: SIX_EIGHT_TUNE },
    // Afro-Cuban 6/8, both groupings in every bar: the bell pattern on the rim, the kick
    // and the bass in dotted quarters (3 + 3), the tom (for a conga) and staccato piano
    // chords in quarters (2 + 2 + 2), over a Dorian vamp in A, Am7 and D9.
    { id: 'afro-cuban-six-eight', label: 'Afro-Cuban 6/8', key: 'A', tempo: 168, loop: true, bar: 3,
        sounds: { chords: 'piano', bass: 'bass' },
        drums: AFRO_CUBAN_SIX_EIGHT, comp: THREE_FOUR_BAR.comp, riff: SIX_EIGHT_BAR.riff,
        chords: [
            { symbol: 'Am7', roman: 'i7', beats: 6, notes: [45, 55, 60, 64] },
            { symbol: 'D9', roman: 'IV9', beats: 6, notes: [38, 54, 60, 64] },
        ] },
    // Four against three on the drums, in 12/8 (a beat is a dotted quarter): the kit's
    // groove over a Dorian vamp in F, Fm9 and B♭13, each held for a bar over a bass on
    // the beats.
    { id: 'four-against-three', label: '4 against 3', key: 'F', tempo: 100, loop: true,
        sounds: { chords: 'epiano', bass: 'sub-808', levels: { chords: 6, bass: 12 } },
        drums: FOUR_AGAINST_THREE_GROOVE, riff: [[0, 1], [7, 1], [10, 1], [7, 1]],
        chords: [
            { symbol: 'Fm9', roman: 'i9', beats: 4, notes: [29, 56, 60, 63, 67] },
            { symbol: 'B♭13', roman: 'IV13', beats: 4, notes: [34, 56, 62, 67] },
        ] },
];

// ── Song analysis: Stella by Starlight ──

/** Chord scales by name, as semitones above the chord's root. */
const SCALE_STEPS = {
    'Ionian':            [0, 2, 4, 5, 7, 9, 11],
    'Lydian':            [0, 2, 4, 6, 7, 9, 11],
    'Dorian':            [0, 2, 3, 5, 7, 9, 10],
    'Mixolydian':        [0, 2, 4, 5, 7, 9, 10],
    'Locrian':           [0, 1, 3, 5, 6, 8, 10],
    'Locrian ♮2':        [0, 2, 3, 5, 6, 8, 10],
    'Phrygian dominant': [0, 1, 4, 5, 7, 8, 10],
    'altered':           [0, 1, 3, 4, 6, 8, 10],
    'Lydian dominant':   [0, 2, 4, 6, 7, 9, 10],
    'whole tone':        [0, 2, 4, 6, 8, 10],
};

/**
 * Chords with a chord scale each, `[symbol, roman, scale name, beats]`, and a melody
 * that runs the scale in eighth notes from the chord's root (in octave 4): up, and
 * back down when the chord lasts longer than a bar. For comparing interpretations of
 * the same chords, which differ in their Roman numerals and in the scale chosen.
 */
function scaleLines(list) {
    const melody = [];
    const chordList = list.map(([symbol, roman, scale, beats = 4]) => {
        const root = C + parseChord(symbol).root;
        const steps = SCALE_STEPS[scale];
        const up = [...steps, ...steps.map(s => s + 12)].slice(0, 8);
        const line = beats > 4 ? [...up, ...up.slice(0, -1).reverse(), up[0]] : up.slice(0, beats * 2);
        line.slice(0, beats * 2).forEach(s => melody.push({ midi: root + s, beats: 0.5 }));
        for (let n = line.length; n < beats * 2; n++) melody.push({ midi: null, beats: 0.5 });
        return { symbol, beats, roman, scale: `${scale}`, steps };
    });
    return { chords: chordList, melody };
}

/**
 * The chords of "Stella by Starlight" as shells, like VAMP_SHELLS: the root at the bottom, and
 * the 3rd and 7th above it moving little. G7♯5 has its ♯5 as well.
 */
const STELLA_SHELLS = {
    'Em7♭5': [52, 55, 62], 'A7(♭9)': [45, 55, 61], Cm7: [48, 58, 63], F7: [53, 57, 63],
    Fm7: [53, 56, 63], 'B♭7': [46, 56, 62], 'E♭maj7': [51, 55, 62], 'A♭7': [44, 54, 60],
    'B♭maj7': [46, 57, 62], Dm7: [50, 53, 60], 'B♭m7': [46, 56, 61], 'E♭7': [51, 55, 61],
    Fmaj7: [41, 52, 57], 'Am7♭5': [45, 55, 60], 'D7(♭9)': [50, 54, 60], 'G7♯5': [43, 53, 59, 63],
    'Dm7♭5': [50, 53, 60], 'G7(♭9)': [43, 53, 59], 'Cm7♭5': [48, 51, 58], 'F7(♭9)': [41, 51, 57],
};

/**
 * Chords with their chord scales (see scaleLines) as a loop with an improvised phrase, new on
 * every pass, over the comping of the ii–V vamp (once on each chord where there are two in a
 * bar). The line never goes below F4, a whole step above the highest note of STELLA_SHELLS.
 */
function stellaPhrases(chordList) {
    const vary = improvisedPasses(chordList.flatMap(({ symbol, scale, beats }) =>
        Array(Math.ceil(beats / 4)).fill(improvisedOver(symbol, SCALE_STEPS[scale], Math.min(beats, 4)))),
    { low: 67, high: 79, floor: 65 });
    return { tempo: 120, bar: 4, comp: VAMP_COMP, sounds: { chords: 'piano', melody: 'piano', levels: { melody: 4 } },
        chords: chordList.map(chord => ({ ...chord, notes: STELLA_SHELLS[chord.symbol],
            ...(chord.beats < 4 ? { comp: [['all', 4 / 3], [null, 2 / 3]] } : {}) })),
        ...vary(), vary };
}

/**
 * "Stella by Starlight" (Victor Young, 1944), the chord changes only, in B♭, in four
 * eight-bar sections, each read two ways. Section A: a chain of ii–Vs heard in passing
 * keys, or everything heard from B♭ with the borrowed chords from B♭ minor. Section A′:
 * D minor and F major tonicized, with B♭m7–E♭7 as a backdoor ii–V into F or as a ii–V
 * of A♭ that goes elsewhere. Section B: G7♯5 as an altered secondary dominant and
 * A♭7 as a backdoor dominant, or G7♯5 as whole tone and A♭7 as subdominant minor.
 * Section C: descending minor ii–Vs, in harmonic minor or in melodic minor sounds. The
 * melody runs the scales; `phrases` has the fields that improvise with them instead.
 */
export const STELLA_PROGRESSIONS = [
    { id: 'a-chain', label: 'ii–Vs in passing keys', ...scaleLines([
        ['Em7♭5', 'iiø7/iii', 'Locrian'], ['A7(♭9)', 'V7/iii', 'Phrygian dominant'],
        ['Cm7', 'ii7', 'Dorian'], ['F7', 'V7', 'Mixolydian'],
        ['Fm7', 'ii7/IV', 'Dorian'], ['B♭7', 'V7/IV', 'Mixolydian'],
        ['E♭maj7', 'IVmaj7', 'Lydian'], ['A♭7', '♭VII7', 'Lydian dominant'],
    ]) },
    { id: 'a-home', label: 'All from B♭', ...scaleLines([
        ['Em7♭5', '♯ivø7', 'Locrian'], ['A7(♭9)', 'VII7', 'altered'],
        ['Cm7', 'ii7', 'Dorian'], ['F7', 'V7', 'Mixolydian'],
        ['Fm7', 'v7', 'Dorian'], ['B♭7', 'I7', 'Mixolydian'],
        ['E♭maj7', 'IVmaj7', 'Lydian'], ['A♭7', '♭VII7', 'Mixolydian'],
    ]) },
    { id: 'a2-backdoor', label: 'Backdoor into F', ...scaleLines([
        ['B♭maj7', 'Imaj7', 'Ionian'],
        ['Em7♭5', 'iiø7/iii', 'Locrian', 2], ['A7(♭9)', 'V7/iii', 'Phrygian dominant', 2],
        ['Dm7', 'iii7', 'Dorian'],
        ['B♭m7', 'iv7/V', 'Dorian', 2], ['E♭7', '♭VII7/V', 'Lydian dominant', 2],
        ['Fmaj7', 'Vmaj7', 'Ionian'],
        ['Em7♭5', 'iiø7/iii', 'Locrian', 2], ['A7(♭9)', 'V7/iii', 'Phrygian dominant', 2],
        ['Am7♭5', 'iiø7/ii', 'Locrian'], ['D7(♭9)', 'V7/ii', 'Phrygian dominant'],
    ]) },
    { id: 'a2-deceptive', label: 'ii–V of A♭, deceived', ...scaleLines([
        ['B♭maj7', 'Imaj7', 'Ionian'],
        ['Em7♭5', 'iiø7/iii', 'Locrian', 2], ['A7(♭9)', 'V7/iii', 'Phrygian dominant', 2],
        ['Dm7', 'iii7', 'Dorian'],
        ['B♭m7', 'ii7/♭VII', 'Dorian', 2], ['E♭7', 'V7/♭VII', 'Mixolydian', 2],
        ['Fmaj7', 'Vmaj7', 'Lydian'],
        ['Em7♭5', 'iiø7/iii', 'Locrian', 2], ['A7(♭9)', 'V7/iii', 'altered', 2],
        ['Am7♭5', 'iiø7/ii', 'Locrian'], ['D7(♭9)', 'V7/ii', 'altered'],
    ]) },
    { id: 'b-backdoor', label: 'Altered and backdoor', ...scaleLines([
        ['G7♯5', 'V7/ii', 'altered', 8], ['Cm7', 'ii7', 'Dorian', 8],
        ['A♭7', '♭VII7', 'Lydian dominant', 8], ['B♭maj7', 'Imaj7', 'Ionian', 8],
    ]) },
    { id: 'b-borrowed', label: 'Whole tone and borrowed', ...scaleLines([
        ['G7♯5', 'V7/ii', 'whole tone', 8], ['Cm7', 'ii7', 'Dorian', 8],
        ['A♭7', '♭VII7', 'Mixolydian', 8], ['B♭maj7', 'Imaj7', 'Lydian', 8],
    ]) },
    { id: 'c-harmonic', label: 'Minor ii–Vs, harmonic minor', ...scaleLines([
        ['Em7♭5', 'iiø7/iii', 'Locrian'], ['A7(♭9)', 'V7/iii', 'Phrygian dominant'],
        ['Dm7♭5', 'iiø7/ii', 'Locrian'], ['G7(♭9)', 'V7/ii', 'Phrygian dominant'],
        ['Cm7♭5', 'iiø7', 'Locrian'], ['F7(♭9)', 'V7', 'Phrygian dominant'],
        ['B♭maj7', 'Imaj7', 'Ionian', 8],
    ]) },
    { id: 'c-melodic', label: 'Minor ii–Vs, melodic minor', ...scaleLines([
        ['Em7♭5', 'iiø7/iii', 'Locrian ♮2'], ['A7(♭9)', 'V7/iii', 'altered'],
        ['Dm7♭5', 'iiø7/ii', 'Locrian ♮2'], ['G7(♭9)', 'V7/ii', 'altered'],
        ['Cm7♭5', 'iiø7', 'Locrian ♮2'], ['F7(♭9)', 'V7', 'altered'],
        ['B♭maj7', 'Imaj7', 'Ionian', 8],
    ]) },
].map(p => ({ key: 'B♭', tempo: 144, loop: true, ...p, phrases: stellaPhrases(p.chords) }));

// ── Walking bass ──

/**
 * Walking bass lines over the turnaround Cmaj7–A7–Dm7–G7, written as the melody (MIDI,
 * C3 = 48, played an octave lower on the band's bass) under the band's piano voicings kept above them and struck in a Charleston rhythm (on
 * 1 and the "and" of 2): roots and fifths in half notes (a two feel), chord tones with
 * a chromatic approach from above on beat 4, scale steps, and each bar starting a step
 * above the root and sliding down by half steps to it.
 */
const WALK_CHORDS = [
    { symbol: 'Cmaj7', roman: 'Imaj7', beats: 4, notes: [64, 67, 71, 74] },
    { symbol: 'A7', roman: 'VI7', beats: 4, notes: [61, 66, 67, 71] },
    { symbol: 'Dm7', roman: 'ii7', beats: 4, notes: [65, 69, 72, 76] },
    { symbol: 'G7', roman: 'V7', beats: 4, notes: [65, 69, 71, 76] },
];
const walk = (id, label, notes, beats = 1) => ({
    id, label, tempo: 132, loop: true, comp: [['all', 1.5], ['all', 2.5]], chords: WALK_CHORDS,
    sounds: { chords: BAND_SOUNDS.chords, melody: BAND_SOUNDS.bass },
    // Written at the bass's notated pitch; the bass sounds an octave lower.
    melody: notes.map(midi => ({ midi: midi - 12, beats })),
});
/**
 * A walking line made at random from the ideas above, one bar per chord: each bar picks
 * a shape for its first three beats (chord tones up, scale steps up, chord tones down
 * from the root, or a step above sliding down to the root) and a lead-in on beat 4 (a
 * half step above or below the next root, its fifth, or a scale step). Each note takes
 * the octave nearest the one before, kept between E2 and A3 (written; the bass sounds an
 * octave lower). It only shows how the ideas combine; it makes no musical choices.
 */
export function randomWalkingLine(chords) {
    const roots = chords.map(c => parseChord(c.symbol));
    const pick = list => list[Math.floor(Math.random() * list.length)];
    const near = (pc, from) => {
        let m = from - 6 + (((pc - (from - 6)) % 12) + 12) % 12;
        while (m < 40) m += 12;
        while (m > 57) m -= 12;
        return m;
    };
    let last = 48;
    const line = [];
    roots.forEach((chord, i) => {
        const r = chord.root, third = chord.intervals.includes(3) ? 3 : 4;
        const next = roots[(i + 1) % roots.length].root;
        const shape = pick([
            [0, third, 7],          // chord tones up
            [0, 2, third],          // scale steps up
            [0, -5, third - 12],    // root, fifth and third below
            [2, 1, 0],              // a step above, sliding down
        ]);
        const notes = shape.map(s => r + s);
        notes.forEach(pc => { last = near(pc, last); line.push(last); });
        last = near(pick([next + 1, next - 1, next + 7, next + 2]), last);
        line.push(last);
    });
    return line.map(midi => ({ midi: midi - 12, beats: 1 }));
}

export const WALKING_BASS_PROGRESSIONS = [
    walk('two-feel', 'Roots and fifths', [48, 43, 45, 40, 50, 45, 43, 50], 2),
    walk('chord-tones', 'Chord tones', [48, 52, 55, 46, 45, 49, 52, 51, 50, 53, 57, 56, 43, 47, 50, 49]),
    walk('scale-steps', 'Scale steps', [48, 50, 52, 55, 57, 55, 53, 52, 50, 52, 53, 54, 55, 53, 52, 50]),
    walk('from-above', 'From above', [50, 49, 48, 46, 47, 46, 45, 51, 52, 51, 50, 46, 45, 44, 43, 49]),
    // The turnaround twice, eight bars before the line repeats. A new random line each time
    // `generate` is called (the demo's New line button).
    { ...walk('random', 'Random mix', []), chords: [...WALK_CHORDS, ...WALK_CHORDS],
        generate() { return randomWalkingLine(this.chords); } },
];
WALKING_BASS_PROGRESSIONS.at(-1).melody = WALKING_BASS_PROGRESSIONS.at(-1).generate();

// ── Bass lines outside jazz ──

/** Bass notes, `[name, beats]`, shorthand for a line of quarter notes. */
const quarterNotes = names => names.split(' ').map(name => [name === '.' ? null : name, 1]);
const COUNTRY_CHORDS = [
    hv('G', 'I', [43, 59, 62, 67], 8), hv('C', 'IV', [48, 60, 64, 67], 8),
    hv('D', 'V', [50, 57, 62, 66], 8), hv('G', 'I', [43, 59, 62, 67], 8),
];
// From gospel: the bass climbs from I to vi, mostly by half steps, while the notes above hardly move.
const SOUL_CHORDS = [
    hv('C', 'I', [36, 60, 64, 67], 2), hv('C7/E', 'I7', [40, 60, 64, 70], 2), hv('F', 'IV', [41, 60, 65, 69], 2), hv('F♯dim7', '♯iv°7', [42, 60, 63, 69], 2),
    hv('C/G', 'I', [43, 60, 64, 67], 2), hv('Am7', 'vi7', [45, 60, 64, 67], 2), hv('Dm7', 'ii7', [38, 60, 65, 69], 2), hv('F/G', 'IV/V', [43, 60, 65, 69], 2),
];
/** A bar in the rhythm of the one-bar soul phrase, from its six notes. */
const soulBar = names => { const [first, ...rest] = names.split(' '); return [[first, 1], [null, 0.5], ...rest.map(name => [name, 0.5])]; };
/** Soul bass lines: `[id, label, notes]`, the notes as `melody` takes them. */
const SOUL_LINES = [
    ['soul-roots', 'Roots', ['C2', 'E2', 'F2', 'F#2', 'G2', 'A2', 'D2', 'G2'].map(root => [root, 2])],
    ['soul-phrase', 'One-bar phrase', ['C2 D2 E2 G2 Bb2 E2', 'F2 F2 F#2 A2 C3 F#2', 'G2 G#2 A2 C3 A2 E2', 'D2 F2 G2 A2 C3 D2'].flatMap(soulBar)],
    // A new rhythm in every bar, each with the second chord's root half a beat early.
    ['soul-syncopated', 'Syncopated', [
        ['C2', 0.75], ['C2', 0.25], ['D#2', 0.5], ['E2', 0.75], ['G2', 0.25], ['Bb2', 0.5], ['G2', 0.5], ['E2', 0.5],
        ['F2', 0.5], [null, 0.25], ['F2', 0.25], ['A2', 0.5], ['F#2', 0.75], [null, 0.25], ['A2', 0.25], ['C3', 0.5], ['A2', 0.25], ['F#2', 0.5],
        ['G2', 1], [null, 0.25], ['G#2', 0.25], ['A2', 1], ['C3', 0.5], ['A2', 0.25], ['E2', 0.25], ['Eb2', 0.5],
        ['D2', 0.75], ['D2', 0.25], ['F2', 0.25], ['A2', 0.25], ['G2', 1], ['C3', 0.5], ['D2', 0.5], ['Db2', 0.5]]],
];
// The boogie: up the root, 3rd, 5th, and 6th, and down from the flat 7th in the next bar.
const BOOGIE = quarterNotes('C2 E2 G2 A2 Bb2 A2 G2 E2 C2 E2 G2 A2 Bb2 A2 G2 E2 F2 A2 C3 D3 Eb3 D3 C3 A2 '
    + 'C2 E2 G2 A2 Bb2 A2 G2 E2 G2 B2 D3 E3 F2 A2 C3 D3 C2 E2 G2 A2 G2 F2 E2 D2');
const BOOGIE_VOICINGS = { C7: [36, 58, 60, 64], F7: [41, 57, 60, 63], G7: [43, 59, 62, 65] };
// A Baroque bass in quarter notes, mostly by step, two beats to a chord.
const CONTINUO = quarterNotes('D3 C#3 B2 A2 G2 F#2 E2 G2 A2 B2 C#3 A2 D3 F#2 G2 A2');
// Two bars of E minor pentatonic.
const RIFF = [['E2', 0.5], ['E2', 0.5], ['G2', 0.5], ['A2', 1], ['G2', 0.5], ['E2', 0.5], ['D2', 0.5],
    ['E2', 1.5], ['G2', 0.5], ['E2', 1], [null, 0.5], ['D2', 0.5]];
/** The riff, started on another note. */
const riffUp = semitones => melody(RIFF).map(n => ({ ...n, midi: n.midi === null ? null : n.midi + semitones }));

// Bass figures of one bar, moved to the root of each chord: `[semitones, beats, velocity?]`.
const figure = (roots, shape) => melody(roots).flatMap(({ midi }) => shape.map(([semitones, beats, velocity]) =>
    ({ midi: semitones === null ? null : midi + semitones, beats, ...(velocity ? { velocity } : {}) })));
const bar = name => [name, 4];
const POP_CHORDS = [
    hv('C', 'I', [36, 60, 64, 67]), hv('G', 'V', [43, 59, 62, 67]),
    hv('Am', 'vi', [45, 60, 64, 69]), hv('F', 'IV', [41, 60, 65, 69]),
];
const FIFTIES_CHORDS = [
    hv('G', 'I', [43, 59, 62, 67]), hv('Em', 'vi', [40, 59, 64, 67]),
    hv('C', 'IV', [36, 60, 64, 67]), hv('D', 'V', [38, 57, 62, 66]),
];
const DISCO_CHORDS = [
    hv('Am', 'i', [45, 60, 64, 69]), hv('F', '♭VI', [41, 60, 65, 69]),
    hv('C', '♭III', [36, 60, 64, 67]), hv('G', '♭VII', [43, 59, 62, 67]),
];
const FUNK_CHORDS = [
    hv('E9', 'I9', [40, 62, 66, 68]), hv('E9', 'I9', [40, 62, 66, 68]),
    hv('A9', 'IV9', [45, 61, 67, 71]), hv('E9', 'I9', [40, 62, 66, 68]),
];
const TECHNO_CHORDS = Array(2).fill(hv('Cm', 'i', [36, 60, 63, 67]));
// An octave up and down on every beat, with the last beat stepping to the next root.
const octaves = (root, ...steps) => [...Array(steps.length ? 3 : 4).fill([[root, 0.5], [root.replace(/\d/, n => +n + 1), 0.5]]).flat(),
    ...steps.map(name => [name, 0.5])];
// Sixteen steps of C minor, two of its notes sliding.
const ACID = [['C2', 0.25], ['C2', 0.25], ['C3', 0.25], [null, 0.25], ['C2', 0.25], ['Eb2', 0.25],
    ['C2', 0.5, { bend: 12, bendAt: 0.2, bendBeats: 0.12 }],
    ['C2', 0.25], ['G2', 0.25], [null, 0.25], ['C3', 0.25], ['C2', 0.25], ['Gb2', 0.25],
    ['F2', 0.5, { bend: -5, bendAt: 0.2, bendBeats: 0.12 }]];

/**
 * City pop, two bars a chord. The piano strikes on 1, just before 2, and on 3. It plays beat 3 of every
 * second bar and the change to the second chord a sixteenth early, and so does the bass.
 */
const CITY_CHORDS = [
    { ...hv('Gmaj7', 'IVmaj7', [43, 55, 59, 62, 66], 7.75), comp: [['upper', 0.75], ['upper', 0.75], [null, 0.5], ['upper', 0.75], [null, 1.25],
        ['upper', 0.75], ['upper', 0.75], [null, 0.25], ['upper', 0.75], [null, 1.25]] },
    { ...hv('F♯m7', 'iii7', [42, 54, 57, 61, 64], 8.25), comp: [['upper', 1], ['upper', 0.75], [null, 0.5], ['upper', 0.75], [null, 1.25],
        ['upper', 0.75], ['upper', 0.75], [null, 0.25], ['upper', 0.75], [null, 1.5]] },
];
/** Three bass lines over CITY_CHORDS, from simple to complex: `[id, label, notes]`, a chord to a row or two. */
const CITY_LINES = [
    ['roots', '1. Roots', [
        ['G2', 1], [null, 0.5], ['G2', 0.25], [null, 0.25], ['G2', 1], [null, 1], ['G2', 1], [null, 0.5], ['G2', 0.25], ['G2', 1.25], [null, 0.75],
        ['F#2', 1.25], [null, 0.5], ['F#2', 0.25], [null, 0.25], ['F#2', 1], [null, 1], ['F#2', 1], [null, 0.5], ['F#2', 0.25], ['F#2', 1.25], [null, 1],
    ]],
    // Sixteenths with gaps between them, the last of a bar leading into the next.
    ['short', '2. Short notes', [
        ['G2', 0.25], ['G2', 0.25], [null, 0.75], ['G2', 0.25], [null, 0.5], ['G2', 0.25], [null, 1.25], ['F#2', 0.25], [null, 0.25],
        ['G2', 0.25], ['G2', 0.25], [null, 0.75], ['G2', 0.25], [null, 0.25], ['G2', 0.25], [null, 1.5], ['G2', 0.25],
        ['F#2', 0.25], [null, 0.25], ['F#2', 0.25], [null, 0.75], ['F#2', 0.25], [null, 0.5], ['F#2', 0.25], [null, 1.25], ['E2', 0.25], [null, 0.25],
        ['F#2', 0.25], ['F#2', 0.25], [null, 0.75], ['F#2', 0.25], [null, 0.25], ['F#2', 0.25], [null, 1], ['A2', 0.25], [null, 0.25], ['G2', 0.25], [null, 0.25],
    ]],
    ['melodic', '3. Melodic', [
        ['G2', 0.5], [null, 0.25], ['E2', 0.75], ['G2', 0.5], ['A2', 0.5], [null, 0.25], ['G2', 0.5], [null, 0.25], ['F#2', 0.5],
        ['G2', 0.5], [null, 0.25], ['E2', 0.75], ['G2', 0.25], ['A2', 0.75], [null, 0.25], ['G2', 0.5], [null, 0.25], ['G2', 0.25],
        ['F#2', 0.75], [null, 0.25], ['E2', 0.75], ['F#2', 0.5], ['A2', 0.5], [null, 0.25], ['F#2', 0.5], [null, 0.25], ['E2', 0.5],
        ['F#2', 0.5], [null, 0.25], ['E2', 0.75], ['F#2', 0.25], ['A2', 0.25], [null, 0.25], ['A2', 0.25], [null, 0.25], ['A2', 0.5], [null, 0.25], ['G#2', 0.5],
    ]],
];

/**
 * Bass lines and phrases from different styles, written as the melody, for the Bass Lines
 * page. In twos and threes, to compare:
 *   - roots: only the root of each chord, held, and in steady eighth notes;
 *   - simple: a phrase built up in three steps, from roots, to a rhythm, to pickups that
 *     lead to the next root;
 *   - disco: octaves on every beat, the same with steps into the next chord, and a line with no octaves;
 *   - funk: a sparse one-bar phrase, and the same with short notes, soft ones, and an octave in its gaps;
 *   - city: three lines over two chords: the roots, short notes with gaps, and a line that moves around them (CITY_LINES);
 *   - house, techno, acid: one chord, with the bass on the off-beats, on the three
 *     sixteenths after each kick, and as a sixteen-step loop with slides;
 *   - continuo: a Baroque line in steps, and the same with every note answered an octave up;
 *   - boogie: a twelve-bar blues in quarter notes, and with each doubled in a shuffle;
 *   - country: roots and fifths on 1 and 3, and the same with runs into the next chord;
 *   - soul: roots, a one-bar phrase, and a syncopated line, over chords from gospel (SOUL_LINES);
 *   - riff: a riff moved with the chords, and one that stays put while they change over it;
 *   - space: a reggae line that leaves beat 1 empty, and the tumbao of STYLE_PROGRESSIONS.
 */
export const BASS_LINE_PROGRESSIONS = [
    ...[['roots-held', 'Held', [[0, 4]]], ['roots-eighths', 'Eighth notes', Array(8).fill([0, 0.5])],
    ].map(([id, label, shape]) => ({ id, label, key: 'C', tempo: 112, drums: STYLE('rock'),
        melody: figure(['C2', 'G2', 'A2', 'F2'].map(bar), shape),
        sounds: { chords: 'piano', melody: 'synth-bass' }, comp: [['upper', 4]], chords: POP_CHORDS })),
    ...[['simple-roots', '1. Roots', figure(['G2', 'E2', 'C2', 'D2'].map(bar), [[0, 4]])],
        ['simple-rhythm', '2. Rhythm', figure(['G2', 'E2', 'C2', 'D2'].map(bar), [[0, 1.5], [0, 0.5], [null, 2]])],
        ['simple-pickups', '3. Pickups', melody([['G2', 'G2', 'F#2'], ['E2', 'E2', 'D2'], ['C2', 'C2', 'C#2'], ['D2', 'E2', 'F#2']]
            .flatMap(([root, first, second]) => [[root, 1.5], [root, 0.5], [null, 1], [first, 0.5], [second, 0.5]]))],
    ].map(([id, label, line]) => ({ id, label, key: 'G', tempo: 112, melody: line, drums: HAT_TWO_FOUR,
        sounds: { chords: 'guitar', melody: 'synth-bass' }, comp: [['upper', 2]], chords: FIFTIES_CHORDS })),
    ...[['disco-octaves', 'Octaves', ['A2', 'F2', 'C2', 'G2'].flatMap(root => octaves(root))],
        ['disco-steps', 'With steps', [...octaves('A2', 'A2', 'G2'), ...octaves('F2', 'E2', 'D2'), ...octaves('C2', 'E2', 'F2'), ...octaves('G2', 'G2', 'G#2')]],
        // Root, fifth, and third in an uneven rhythm with gaps, then a step or two to the next root.
        ['disco-melodic', 'Melodic', [['A2', 'E3', 'D3', 'C3', 'A2', 'G2'], ['F2', 'C3', 'A2', 'C3', 'A2', 'D2'], ['C2', 'G2', 'E2', 'G2', 'E2', 'F2'], ['G2', 'D3', 'B2', 'D3', 'B2', 'G#2']]
            .flatMap(([root, a, b, c, d, next]) => [[root, 0.75], [root, 0.25], [null, 0.5], [a, 0.5], [b, 0.5], [c, 0.5], [null, 0.25], [d, 0.25], [next, 0.5]])],
    ].map(([id, label, line]) => ({ id, label, key: 'A', tempo: 120, melody: melody(line), drums: STYLE('disco'),
        sounds: { chords: 'epiano', melody: 'synth-bass' }, comp: [['upper', 1.5], ['upper', 1.5], ['upper', 1]], chords: DISCO_CHORDS })),
    ...[['funk-sparse', 'Sparse', [[0, 0.75], [null, 0.75], [-2, 0.25], [0, 0.25], [null, 1], [7, 0.25], [10, 0.25], [null, 0.5]]],
        ['funk-filled', 'Filled in', [[0, 0.5], [null, 0.25], [0, 0.2, 0.4], [null, 0.3], [12, 0.15], [null, 0.1], [-2, 0.15], [null, 0.1], [0, 0.2],
            [null, 0.55], [3, 0.25], [4, 0.2], [null, 0.05], [7, 0.15], [null, 0.1], [10, 0.2], [null, 0.3], [0, 0.2, 0.4], [null, 0.05]]],
    ].map(([id, label, shape]) => ({ id, label, key: 'E', tempo: 96, melody: figure(['E2', 'E2', 'A2', 'E2'].map(bar), shape), drums: FEEL('funk'),
        sounds: { chords: 'guitar-electric', melody: 'synth-bass' },
        comp: [[null, 1], ['upper', 0.25], [null, 1.75], ['upper', 0.25], [null, 0.75]], chords: FUNK_CHORDS })),
    ...CITY_LINES.map(([id, label, line]) => ({ id: `city-${id}`, label, key: 'D', tempo: 100, melody: melody(line), drums: FEEL('sixteenths'),
        sounds: { chords: 'digital-piano', melody: 'synth-bass' }, comp: [['upper', 1]], chords: CITY_CHORDS })),
    ...[['house', 'Off-beat', 'synth-bass', 122, figure(['C2', 'C2'].map(bar), Array(4).fill([[null, 0.5], [0, 0.5]]).flat())],
        ['techno', 'Rolling', 'synth-bass', 130, figure(['C2', 'C2'].map(bar), Array(4).fill([[null, 0.25], [0, 0.25, 0.6], [0, 0.25, 0.6], [0, 0.25]]).flat())],
        ['acid', 'Acid', 'acid-bass', 126, melody([...ACID, ...ACID])],
    ].map(([id, label, sound, tempo, line]) => ({ id, label, key: 'C', tempo, melody: line, drums: STYLE('disco'),
        sounds: { chords: 'pad', melody: sound }, comp: [['upper', 4]], chords: TECHNO_CHORDS })),
    ...[['continuo-steps', 'Steps', melody(CONTINUO)],
        ['continuo-octaves', 'Octave leaps', melody(CONTINUO).flatMap(({ midi }) => [{ midi, beats: 0.5 }, { midi: midi + 12, beats: 0.5 }])],
    ].map(([id, label, line]) => ({ id, label, key: 'D', tempo: 76, melody: line,
        sounds: { chords: 'piano', melody: 'cello' }, comp: [['upper', 2]],
        chords: [
            hv('D', 'I', [50, 69, 74, 78], 2), hv('Bm', 'vi', [47, 71, 74, 78], 2),
            hv('G', 'IV', [43, 71, 74, 79], 2), hv('Em', 'ii', [40, 71, 76, 79], 2),
            hv('A', 'V', [45, 69, 73, 76], 2), hv('A7/C♯', 'V7', [49, 67, 73, 76], 2),
            hv('D', 'I', [50, 66, 69, 74], 2), hv('G', 'IV', [43, 67, 71, 74], 1), hv('A', 'V', [45, 69, 73, 76], 1),
        ] })),
    ...[['boogie-quarters', 'Quarter notes', BOOGIE],
        ['boogie-shuffle', 'Shuffle', BOOGIE.flatMap(([name]) => [[name, 2 * third], [name, third]])],
    ].map(([id, label, line]) => ({ id, label, key: 'C', tempo: 138, melody: melody(line), drums: SHUFFLE,
        sounds: { chords: 'piano', melody: 'synth-bass' }, comp: [[null, 1], ['upper', 2 * third], [null, third]],
        chords: TWELVE_BAR.map(([symbol, roman]) => hv(symbol, roman, BOOGIE_VOICINGS[symbol])) })),
    ...[['country-roots', 'Roots and fifths', 'G2 . D2 . G2 . D2 . C3 . G2 . C3 . G2 . D3 . A2 . D3 . A2 . G2 . D2 . G2 . D2 .'],
        ['country-runs', 'With runs', 'G2 . D2 . G2 . A2 B2 C3 . G2 . C3 . C3 C#3 D3 . A2 . D3 C3 B2 A2 G2 . D2 . G2 . E2 F#2'],
    ].map(([id, label, line]) => ({ id, label, key: 'G', tempo: 190, melody: melody(quarterNotes(line)), drums: HAT_TWO_FOUR,
        sounds: { chords: 'guitar', melody: 'synth-bass' }, comp: [[null, 1], ['upper', 1]], chords: COUNTRY_CHORDS })),
    ...SOUL_LINES.map(([id, label, line]) => ({ id, label, key: 'C', tempo: 108, melody: melody(line), drums: STYLE('motown'),
        sounds: { chords: 'reed-piano', melody: 'synth-bass' }, comp: [['upper', 2]], chords: SOUL_CHORDS })),
    ...[['riff-moves', 'Riff follows the chords', [...melody(RIFF), ...riffUp(5)],
            [hv('Em', 'i', [40, 59, 64, 67], 8), hv('Am', 'iv', [45, 60, 64, 69], 8)]],
        ['riff-stays', 'Riff stays', [...melody(RIFF), ...melody(RIFF)],
            [hv('Em', 'i', [40, 59, 64, 67]), hv('C', '♭VI', [36, 60, 64, 67]), hv('G', '♭III', [43, 59, 62, 67]), hv('D', '♭VII', [38, 57, 62, 66])]],
    ].map(([id, label, line, chordList]) => ({ id, label, key: 'E', tempo: 112, melody: line, drums: STYLE('rock'),
        sounds: { chords: 'guitar-electric', melody: 'synth-bass' }, comp: [['upper', 1.5], [null, 0.5]], chords: chordList })),
    { id: 'space-reggae', label: 'Reggae', key: 'A', tempo: 88, drums: STYLE('one-drop'),
        sounds: { chords: 'piano', melody: 'synth-bass' },
        comp: [[null, 1], ['upper', 0.5], [null, 1.5], ['upper', 0.5], [null, 0.5]],
        chords: [
            hv('Am', 'i', [45, 60, 64, 69]), hv('G', '♭VII', [43, 59, 62, 67]),
            hv('F', '♭VI', [41, 60, 65, 69]), hv('G', '♭VII', [43, 59, 62, 67]),
        ],
        melody: melody([
            [null, 1], ['A2', 0.5], ['A2', 0.5], ['C3', 0.5], ['E3', 0.5], ['D3', 0.5], ['C3', 0.5],
            [null, 1], ['G2', 0.5], ['G2', 0.5], ['B2', 0.5], ['D3', 1], ['B2', 0.5],
            [null, 1], ['F2', 0.5], ['F2', 0.5], ['A2', 0.5], ['C3', 0.5], ['D3', 0.5], ['C3', 0.5],
            [null, 1], ['G2', 0.5], ['G2', 0.5], ['B2', 0.5], ['D3', 1], ['G2', 0.5]]) },
    { ...STYLE_PROGRESSIONS.find(p => p.id === 'salsa'), id: 'space-tumbao', label: 'Tumbao' },
].map(p => ({ loop: true, bar: 4, ...(p.drums ? { drumEffects: LOFI_DRUMS } : {}), ...p }));

// ── Articulation ──

/**
 * The same notes played in different ways: a melody (`[name, beats]` pairs) given a
 * style that sets each note's length (`gate`) and loudness (`velocity`).
 *
 *   - legato: every note held to the next, at one level.
 *   - staccato: every note cut short.
 *   - accents: the notes on beats 1 and 3 loud, the others soft.
 *   - swell: a crescendo to the middle of the phrase and a decrescendo after.
 *   - straight: even notes, at one level (withSwing moves and weighs pairs of eighths).
 */
function articulate(list, style) {
    const notes = melody(list);
    let at = 0;
    return notes.map((note, i) => {
        const beat = at % 1 < 1e-6, strong = beat && Math.round(at) % 2 === 0;
        at += note.beats;
        const swell = 0.25 + 0.7 * Math.sin(Math.PI * i / Math.max(1, notes.length - 1));
        switch (style) {
            case 'legato': return { ...note, gate: 1, velocity: 0.7 };
            case 'staccato': return { ...note, gate: 0.3, velocity: 0.75 };
            case 'accents': return { ...note, gate: 0.9, velocity: strong ? 0.95 : 0.45 };
            case 'swell': return { ...note, gate: 0.95, velocity: swell };
            default: return { ...note, gate: 0.95, velocity: 0.75 };
        }
    });
}

/** "Ode to Joy" (Beethoven, 1824): the first four bars, over C and G. */
const ODE = [
    ['E5', 1], ['E5', 1], ['F5', 1], ['G5', 1], ['G5', 1], ['F5', 1], ['E5', 1], ['D5', 1],
    ['C5', 1], ['C5', 1], ['D5', 1], ['E5', 1], ['E5', 1.5], ['D5', 0.5], ['D5', 2],
];
const ODE_CHORDS = chords(4, [['C', 'I'], ['G', 'V'], ['C', 'I'], ['G', 'V']]);
/**
 * A bebop line in eighth notes over iii–VI–ii–V in C (Em7, A7alt, Dm7, G7alt), built
 * from the idioms on Melodic Idioms and Minor Chord Scales, mixing steps with leaps:
 *   1. Em7: the lick in E (E, F♯, G, A, F♯, D, E), then a leap up to B, a half step
 *      above the B♭ that starts the next bar.
 *   2. A7alt: a climb from the ♭9 through the ♯9 to the 3rd, a leap to the ♭13 and the
 *      root, then down through ♭7 and ♭13 to the ♯11, a half step below the next E.
 *   3. Dm7: 1-2-3-5 on D, then on C.
 *   4. G7alt: the same shape in the altered scale, 1-2-3-5 from the ♯11 (C♯, D♯, F,
 *      A♭), then a step lower from the 3rd, the last note dropping to F, a half step
 *      above the E that starts the line again.
 */
const EIGHTHS = [
    'E4', 'F#4', 'G4', 'A4', 'F#4', 'D4', 'E4', 'B4',
    'A#4', 'C5', 'C#5', 'F5', 'A5', 'G5', 'F5', 'D#5',
    'D5', 'E5', 'F5', 'A5', 'C5', 'D5', 'E5', 'G5',
    'C#5', 'D#5', 'F5', 'G#5', 'B4', 'C#5', 'D#5', 'F4',
].map(n => [n, 0.5]);
// Shell voicings, just the root, 3rd, and 7th, so the line carries the color: the 3rds
// and 7ths move by step from chord to chord (G and D, G and C♯, F and C, F and B).
const EIGHTH_CHORDS = [
    hv('Em7', 'iii7', [40, 55, 62]), hv('A7alt', 'VI7', [45, 55, 61]),
    hv('Dm7', 'ii7', [38, 53, 60]), hv('G7alt', 'V7', [43, 53, 59]),
];

/**
 * A melody of even eighth notes with every pair moved to `timing` ({ first, second }):
 * the eighth on the beat lasts from `first` to `second`, the one off the beat from
 * `second` to the next beat's `first`, and every note is moved by `first` (`offset`),
 * so a negative `first` plays each beat's first note ahead of the beat. Longer notes and
 * rests that start or end halfway through a beat follow the same `second`, and everything
 * else (triplets too) moves by `first`.
 */
export function swingEighths(melody, { first, second }) {
    // How far a place in the bar moves beyond `first`.
    const late = at => (Math.abs(at - Math.floor(at) - 0.5) < 1e-6 ? second - first - 0.5 : 0);
    let at = 0;
    return melody.map(note => {
        const start = at;
        at += note.beats;
        return { ...note, beats: note.beats + late(at) - late(start), offset: first };
    });
}

/**
 * A progression whose melody is written as even eighths (`evenMelody`) with its pairs
 * played at `timing` (see swingEighths); the progression keeps the timing as `swing`. With
 * `loud: [first, second]` in it (0 to 1), the notes that start on a beat take the first
 * velocity and those that start halfway through one the second.
 */
export function withSwing(progression, timing = progression.swing) {
    let at = 0;
    const weighed = progression.evenMelody.map(note => {
        const into = at - Math.floor(at + 1e-6);
        at += note.beats;
        const velocity = into < 1e-6 ? timing.loud?.[0] : Math.abs(into - 0.5) < 1e-6 ? timing.loud?.[1] : undefined;
        return velocity === undefined ? note : { ...note, velocity };
    });
    return { ...progression, swing: timing, melody: swingEighths(weighed, timing) };
}

/**
 * A note's pitch as it sounds: `[[at, semitones], …]`, points in beats from its start
 * and semitones from its own pitch, joined by straight lines; null for a level note.
 * From its `contour`, or from a single `bend` (`bend` semitones, from `bendAt` over
 * `bendBeats`).
 */
export function noteContour(note) {
    if (note.contour) return note.contour;
    if (!note.bend) return null;
    const at = note.bendAt ?? 0;
    return [[at, 0], [at + (note.bendBeats ?? 1 / 3), note.bend]];
}

/**
 * A note with the pitch inflections of a horn player or singer, as a `contour`:
 *   - `scoop`: starts this many semitones low and slides up to the pitch;
 *   - `vibrato`: wavers once the note has been held for this many beats, wider toward
 *     the end;
 *   - `fall`: slides down this many semitones as the note ends.
 * Set after the note's timing (`beats`, `gate`), which they follow.
 */
const SCOOP_BEATS = 0.22, FALL_BEATS = 0.35;
const VIBRATO = { cyclesPerBeat: 3.4, semitones: 0.4 };
export function inflect({ scoop = 0, vibrato = null, fall = 0, ...note }) {
    if (!scoop && vibrato === null && !fall) return note;
    // A fall runs a little past the note's end, into its release.
    const length = note.beats * (note.gate ?? 1), end = length + (fall ? 0.12 : 0);
    const pitchAt = t => {
        let semitones = 0;
        if (t < SCOOP_BEATS) semitones -= scoop * (1 - t / SCOOP_BEATS) ** 2;
        if (vibrato !== null && t > vibrato) {
            const grown = Math.min(1, (t - vibrato) / Math.max(0.01, length - vibrato));
            semitones += VIBRATO.semitones * (0.4 + 0.6 * grown) * Math.sin(2 * Math.PI * VIBRATO.cyclesPerBeat * (t - vibrato));
        }
        const falling = t - (end - FALL_BEATS);
        if (fall && falling > 0) semitones -= fall * (falling / FALL_BEATS) ** 1.6;
        return semitones;
    };
    const steps = Math.ceil(end * 32);
    return { ...note, contour: Array.from({ length: steps + 1 }, (_, k) => [end * k / steps, pitchAt(end * k / steps)]) };
}

/**
 * "When the Saints Go Marching In" (traditional), its first phrase in C, on a trumpet
 * that can slide, over a two-beat backing: the bass on beats 1 and 3, plucked strings on
 * 2 and 4. The notes are the same in every version; each adds one thing to the plain
 * tune (slides, vibrato, or the timing of the eighth notes), and the last one, Mix, uses
 * all of these and the note lengths and loudness too, a few at a time (SAINTS_MIX).
 */
const SAINTS = [
    [null, 0.5], ['C5', 0.5], ['E5', 0.5], ['F5', 0.5], ['G5', 2],
    [null, 0.5], ['C5', 0.5], ['E5', 0.5], ['F5', 0.5], ['G5', 2],
    [null, 0.5], ['C5', 0.5], ['E5', 0.5], ['F5', 0.5], ['G5', 1], ['E5', 1],
    ['C5', 1], ['E5', 1], ['D5', 2],
];
const SAINTS_CHORDS = [
    hv('C', 'I', [48, 55, 60, 64]), hv('C', 'I', [48, 55, 60, 64]), hv('C', 'I', [48, 55, 60, 64]),
    hv('C', 'I', [48, 55, 60, 64], 2), hv('G7', 'V7', [43, 53, 59, 62], 2),
];
/** The phrase played with `timing`, and slides or vibrato if asked. */
function playSaints({ timing = STRAIGHT_EIGHTHS, slides = false, vibrato = false }) {
    const tune = melody(SAINTS);
    return swingEighths(tune, timing).map((note, i) => {
        if (note.midi === null) return note;
        const { beats } = tune[i], long = beats >= 1, held = beats >= 2;
        return inflect({ ...note, velocity: 0.75, gate: held ? 0.85 : 0.95,
            ...(slides && long ? { scoop: 2 } : {}),
            ...(slides && held ? { fall: 5 } : {}),
            ...(vibrato && long ? { vibrato: held ? 0.6 : 0.35 } : {}) });
    });
}
/**
 * The phrase in its three parts, each played its own way: how each note sounds
 * (`velocity`, `gate`, and inflect's `scoop`, `vibrato`, `fall`), and the part's timing.
 */
const SAINTS_MIX = [
    // Soft, smooth, and late; the held note stays straight, then the vibrato blooms.
    { timing: LAID_BACK_EIGHTHS, notes: [{},
        { velocity: 0.45, gate: 1 }, { velocity: 0.5, gate: 1 }, { velocity: 0.58, gate: 1 },
        { velocity: 0.65, gate: 0.9, vibrato: 0.8 }] },
    // Short, swung, and growing, into an accented note that is scooped up to and falls off.
    { timing: SWUNG_EIGHTHS, notes: [{},
        { velocity: 0.55, gate: 0.6 }, { velocity: 0.65, gate: 0.35 }, { velocity: 0.8, gate: 0.6 },
        { velocity: 1, gate: 0.7, scoop: 2, fall: 5 }] },
    // Swung and a little late, smooth up to the top; then two short notes and a quiet ending.
    { timing: { first: 0.08, second: 0.72 }, notes: [{},
        { velocity: 0.6, gate: 1 }, { velocity: 0.7, gate: 1 }, { velocity: 0.8, gate: 1 },
        { velocity: 0.95, gate: 0.95, scoop: 2, vibrato: 0.4 }, { velocity: 0.65, gate: 0.4 },
        { velocity: 0.9, gate: 0.4 }, { velocity: 0.7, gate: 1, scoop: 1 },
        { velocity: 0.55, gate: 0.9, vibrato: 0.5 }] },
];
function mixSaints() {
    const tune = melody(SAINTS);
    let from = 0;
    return SAINTS_MIX.flatMap(({ timing, notes }) => {
        const part = swingEighths(tune.slice(from, from += notes.length), timing);
        return part.map((note, i) => (note.midi === null ? note : inflect({ ...note, ...notes[i] })));
    });
}
const SAINTS_VERSIONS = [
    ['plain', 'As written', {}],
    ['slides', 'Slides', { slides: true }],
    ['vibrato', 'Vibrato', { vibrato: true }],
    ['shuffle', 'Shuffle', { timing: SWUNG_EIGHTHS }],
    ['laid-back', 'Laid back', { timing: LAID_BACK_EIGHTHS }],
    ['mix', 'Mix', null],
].map(([id, label, way]) => ({ id: `saints-${id}`, label, tempo: 96, bassLow: 43,
    chords: SAINTS_CHORDS, riff: [[0, 1], [null, 1], [-5, 1], [null, 1]], comp: [[null, 1], ['upper', 1]],
    melody: way ? playSaints(way) : mixSaints(),
    sounds: { chords: 'pizzicato', melody: 'trumpet-slide', bass: 'contrabass' } }));

export const ARTICULATION_PROGRESSIONS = [
    ...[['legato', 'Legato'], ['staccato', 'Staccato'], ['accents', 'Accents'], ['swell', 'Swell']]
        .map(([style, label]) => ({ id: `ode-${style}`, label, tempo: 100, chords: ODE_CHORDS, melody: articulate(ODE, style) })),
    // The eighth-note line, its pairs even, swung with the second note accented, or late with a
    // slight swing; the demo can change their timing and loudness (`withSwing`).
    ...[['straight', 'Even', STRAIGHT_EIGHTHS, [0.75, 0.75]], ['swing', 'Shuffle', SWUNG_EIGHTHS, [0.6, 0.95]],
        ['laid-back', 'Laid back', LAID_BACK_EIGHTHS, [0.75, 0.75]]]
        .map(([id, label, timing, loud]) => withSwing({ id: `line-${id}`, label, tempo: 132, chords: EIGHTH_CHORDS,
            evenMelody: articulate(EIGHTHS, 'straight') }, { ...timing, loud })),
    ...SAINTS_VERSIONS,
].map(p => ({ ...p, loop: true }));

// ── Ornaments ──

/**
 * A tune with ornaments, each kind a list of the notes it goes on (their indexes in the tune):
 * a grace note before, a mordent or a turn on, or a passing note after, on the way to the next.
 * The added notes are marked (`mark`), all below at a half step, whether or not that is in the
 * key (C), and above at a step of the scale; a passing note is the half step between two notes a
 * whole step apart. The note they lead to is always the tune's own, on its beat. A turn needs a
 * note longer than a beat.
 */
function ornament(tune, { grace = [], mordent = [], turn = [], passing = [] }) {
    const short = 1 / 8, out = [];
    const add = (midi, beats, mark = false) => out.push({ midi, beats, velocity: mark ? 0.65 : 0.8, ...(mark ? { mark } : {}) });
    /** Adds a marked note in the end of the last one, just ahead of the beat. */
    const before = (midi, beats) => { out[out.length - 1].beats -= beats; add(midi, beats, true); };
    tune.forEach(({ midi, beats }, i) => {
        const below = midi - 1, above = midi + ([4, 11].includes(midi % 12) ? 1 : 2);
        if (grace.includes(i)) before(below, short);
        if (mordent.includes(i)) {   // from the beat: the note, below, and back
            add(midi, short);
            add(below, short, true);
            add(midi, beats - 2 * short);
        } else if (turn.includes(i)) {   // around the note, landing on its second beat
            add(midi, 0.5);
            [above, midi, below].forEach(m => add(m, 0.5 / 3, true));
            add(midi, beats - 1);
        } else {
            add(midi, beats);
        }
        if (passing.includes(i)) before((midi + tune[i + 1].midi) / 2, 0.25);
    });
    return out;
}
/**
 * Two bars of a slow tune in C written for this demo, in the manner of an old folk song: few
 * notes, starting on the beat, a bar to a line. It has the notes the page's examples need
 * (a G and a C to land on, and G to A).
 */
const ORNAMENT_TUNE = melody([
    ['E5', 1.5], ['D5', 0.5], ['C5', 1], ['G4', 1],   // 0–3
    ['A4', 3], ['C5', 1],                             // 4–5
]);
// No bass line, so that nothing else has the ornaments' color. All below the tune's lowest note.
const ORNAMENT_CHORDS = [hv('C', 'I', [48, 55, 60, 64]), hv('Fmaj7', 'IVmaj7', [53, 57, 60, 64])];
export const ORNAMENT_PROGRESSIONS = [
    ['plain', 'As written', {}],
    ['grace', 'Grace notes', { grace: [2, 3, 5] }],
    ['mordents', 'Mordents', { mordent: [0, 2, 4] }],
    ['turns', 'Turns', { turn: [0, 4] }],
    ['passing', 'Passing notes', { passing: [1, 3] }],
    ['mix', 'Mix', { grace: [2, 5], mordent: [0], turn: [4], passing: [3] }],
].map(([id, label, kinds]) => ({ id: `ornament-${id}`, label, key: 'C', tempo: 69, loop: true, bar: 4,
    chords: ORNAMENT_CHORDS, melody: ornament(ORNAMENT_TUNE, kinds), comp: EVERY_BEAT,
    sounds: { chords: 'epiano-bright', melody: 'piano', levels: { chords: -6, melody: 2 } } }));

// ── Voicing ──

/** Hand-voiced chords: `[symbol, label, notes]`, the label shown under the chord. */
const voiced = (beats, list) => list.map(([symbol, roman, notes]) => ({ symbol, roman, beats, notes }));

/** The upper notes struck on every beat over the bass, struck once and held for the chord. */
const STRUCK_OVER_BASS = { comp: [['upper', 1]], sounds: { chords: 'piano', bass: 'piano' } };

/** The Canon's triads above the bass, each note staying or moving by a step. */
const CANON_UPPER = [
    [60, 64, 67], [59, 62, 67], [60, 64, 69], [59, 64, 67],
    [60, 65, 69], [60, 64, 67], [60, 65, 69], [59, 62, 67],
];

/**
 * One chord voiced in different ways: rotated (inversions), close against open,
 * clustered in seconds against spread out, and with notes left out (the power chord,
 * shells, a rootless voicing); then progressions voiced before and after voice leading,
 * in the upper notes (I–vi–IV–V) and in the bass (Pachelbel's Canon). C3 is 48.
 */
export const VOICING_PROGRESSIONS = [
    { id: 'inversions', label: 'Inversions', chords: voiced(2, [
        ['C', 'root', [48, 52, 55]], ['C/E', '1st', [52, 55, 60]], ['C/G', '2nd', [55, 60, 64]],
        ['Cmaj7', 'root', [48, 52, 55, 59]], ['Cmaj7/E', '1st', [52, 55, 59, 60]],
        ['Cmaj7/G', '2nd', [55, 59, 60, 64]], ['Cmaj7/B', '3rd', [59, 60, 64, 67]],
    ]) },
    { id: 'close-open', label: 'Close and open', chords: voiced(4, [
        ['Cmaj7', 'close', [48, 52, 55, 59]], ['Cmaj7', 'drop 2', [48, 55, 59, 64]],
        ['Cmaj7', 'open', [36, 55, 64, 71]], ['Cmaj7', 'wide', [36, 52, 67, 83]],
    ]) },
    { id: 'cluster-spread', label: 'Cluster and spread', chords: voiced(4, [
        ['Cmaj9', 'thirds', [48, 52, 55, 59, 62]], ['Cmaj9', 'cluster', [48, 59, 60, 62, 64]],
        ['Cmaj9', 'low', [36, 40, 43, 47, 50]], ['Cmaj9', 'spread', [36, 55, 64, 71, 74]],
    ]) },
    { id: 'omitting', label: 'Leaving notes out', chords: voiced(4, [
        ['C7', 'all', [48, 52, 55, 58]], ['C5', 'power', [48, 55, 60]],
        ['C7', 'shell 3–7', [36, 52, 58]], ['C7', 'shell 7–3', [36, 58, 64]],
        ['C9', 'rootless', [52, 55, 58, 62]],
    ]) },
    // Voice leading: I–vi–IV–V over its roots, each triad in root position an octave
    // above the bass (every note moving with the bass), against triads turned so that
    // each note stays or moves as little as it can. These and the Canon strike the triads
    // on every beat over a bass held through each chord.
    { id: 'leading-before', label: 'Before', tempo: 72, loop: true, ...STRUCK_OVER_BASS, chords: voiced(4, [
        ['C', 'I', [48, 60, 64, 67]], ['Am', 'vi', [45, 57, 60, 64]],
        ['F', 'IV', [41, 53, 57, 60]], ['G', 'V', [43, 55, 59, 62]],
    ]) },
    { id: 'leading-after', label: 'After', tempo: 72, loop: true, ...STRUCK_OVER_BASS, chords: voiced(4, [
        ['C', 'I', [48, 60, 64, 67]], ['Am', 'vi', [45, 60, 64, 69]],
        ['F', 'IV', [41, 60, 65, 69]], ['G', 'V', [43, 59, 62, 67]],
    ]) },
    // Guide tones: Em7–A7–Dm7–G7–Cmaj7 as root-position seventh chords (every note
    // jumping with the root), against shells of root, 3rd, and 7th, where the 7th of each
    // chord falls a half step to the 3rd of the next or stays.
    { id: 'guide-root', label: 'Root position', tempo: 90, loop: true, chords: voiced(4, [
        ['Em7', 'iii7', [40, 52, 55, 59, 62]], ['A7', 'V7/ii', [45, 57, 61, 64, 67]],
        ['Dm7', 'ii7', [38, 50, 53, 57, 60]], ['G7', 'V7', [43, 55, 59, 62, 65]], ['Cmaj7', 'Imaj7', [36, 48, 52, 55, 59]],
    ]) },
    { id: 'guide-tones', label: 'Guide tones', tempo: 90, loop: true, chords: voiced(4, [
        ['Em7', 'iii7', [40, 55, 62]], ['A7', 'V7/ii', [45, 55, 61]],
        ['Dm7', 'ii7', [38, 53, 60]], ['G7', 'V7', [43, 53, 59]], ['Cmaj7', 'Imaj7', [36, 52, 59]],
    ]) },
    // Pachelbel's Canon (in C, as elsewhere on the site), the same voice-led triads above
    // two bass lines: the roots, leaping down a fourth and up a step as in the original,
    // and the line walking down by step through inversions (G/B, Em/G, C/E).
    ...[['canon-before', 'Before', [
        ['C', 'I', 48], ['G', 'V', 43], ['Am', 'vi', 45], ['Em', 'iii', 40],
        ['F', 'IV', 41], ['C', 'I', 36], ['F', 'IV', 41], ['G', 'V', 43],
    ]], ['canon-after', 'After', [
        ['C', 'I', 48], ['G/B', 'V⁶', 47], ['Am', 'vi', 45], ['Em/G', 'iii⁶', 43],
        ['F', 'IV', 41], ['C/E', 'I⁶', 40], ['F', 'IV', 41], ['G', 'V', 43],
    ]]].map(([id, label, list]) => ({ id, label, tempo: 72, loop: true, ...STRUCK_OVER_BASS, chords: voiced(2,
        list.map(([symbol, roman, bass], i) => [symbol, roman, [bass, ...CANON_UPPER[i]]])) })),
].map(p => ({ tempo: 90, ...p }));

// ── Upper structure triads ──

/**
 * Triads over the basic tones of a chord (its shell), each heard after the shell alone:
 * `[symbol, label, notes]`, the label the triad's root counted from the chord's root, so it
 * stays right in another key. First the shell of G7
 * (G, F, B: the root, 7th, and 3rd), the triad, and the two together; then the five
 * common triads over it, each led to a chord that suits it (II down a half step, VI to
 * major, ♭V and ♭VI to minor, ♭III to a bluesy C9); then triads over other chords on C.
 * Every one is written on the root of its chord (`key`), for the demo's Root select.
 */
const G7_SHELL = [43, 53, 59];
const CMAJ7_SHELL = [48, 52, 59];
const CM7_SHELL = [48, 51, 58];
const C7SUS4_SHELL = [48, 55, 58];
const CM7B5_TONES = [48, 51, 54, 58];
const CDIM7_TONES = [48, 51, 54, 57];
const OPEN_FIFTH = [36, 43, 48];
const upperStructure = (id, label, key, list) => ({ id, label, key, tempo: 90, loop: true, chords: voiced(4, list) });
export const UPPER_STRUCTURE_PROGRESSIONS = [
    upperStructure('layers', 'Shell and triad', 'G', [
        ['G7', 'shell', G7_SHELL], ['A', 'triad', [69, 73, 76]], ['G13(♯11)', 'both', [...G7_SHELL, 69, 73, 76]],
    ]),
    upperStructure('ii', 'II', 'G', [
        ['G7', 'shell', G7_SHELL], ['G13(♯11)', 'II', [...G7_SHELL, 69, 73, 76]], ['F♯maj9', '', [42, 53, 58, 68, 73]],
    ]),
    upperStructure('vi', 'VI', 'G', [
        ['G7', 'shell', G7_SHELL], ['G13(♭9)', 'VI', [...G7_SHELL, 64, 68, 71]], ['Cmaj9', '', [48, 52, 59, 62, 67]],
    ]),
    upperStructure('altered', '♭V and ♭VI', 'G', [
        ['G7', 'shell', G7_SHELL], ['G7(♭9, ♯11)', '♭V', [...G7_SHELL, 61, 65, 68]],
        ['G7(♯5, ♯9)', '♭VI', [...G7_SHELL, 63, 67, 70]], ['Cm9', '', [48, 51, 58, 62, 67]],
    ]),
    upperStructure('biii', '♭III', 'G', [
        ['G7', 'shell', G7_SHELL], ['G7(♯9)', '♭III', [...G7_SHELL, 70, 74, 77]], ['C9', '', [48, 52, 58, 62, 67]],
    ]),
    upperStructure('major', 'Major', 'C', [
        ['Cmaj7', 'shell', CMAJ7_SHELL], ['Cmaj9', 'V', [...CMAJ7_SHELL, 62, 67, 71]],
        ['Cmaj13(♯11)', 'II', [...CMAJ7_SHELL, 62, 66, 69]],
    ]),
    // The two triads share two notes; only B♭ moves, to A, the note that makes it Dorian.
    upperStructure('minor', 'Minor', 'C', [
        ['Cm7', 'shell', CM7_SHELL], ['Cm11', '♭VII', [...CM7_SHELL, 62, 65, 70]], ['Cm13', 'ii', [...CM7_SHELL, 62, 65, 69]],
    ]),
    upperStructure('sus', 'Sus4', 'C', [
        ['', 'shell', C7SUS4_SHELL], ['C9sus4', '♭VII', [...C7SUS4_SHELL, 62, 65, 70]],
        ['C13sus4', 'ii', [...C7SUS4_SHELL, 62, 65, 69]],
    ]),
    upperStructure('half-diminished', 'Half-diminished', 'C', [
        ['Cm7♭5', 'chord', CM7B5_TONES], ['Cm11(♭5)', '♭VII', [...CM7B5_TONES, 62, 65, 70]],
    ]),
    // Every note of the B triad climbs a half step into the C triad.
    upperStructure('diminished', 'Diminished', 'C', [
        ['Cdim7', 'chord', CDIM7_TONES], ['Cdim7(maj7)', 'VII', [...CDIM7_TONES, 63, 66, 71]], ['C', '', [48, 52, 55, 64, 67, 72]],
    ]),
    upperStructure('open-fifth', 'Open fifth', 'C', [
        ['C', 'I', [...OPEN_FIFTH, 60, 64, 67]], ['D/C', 'II', [...OPEN_FIFTH, 62, 66, 69]],
        ['A♭/C', '♭VI', [...OPEN_FIFTH, 60, 63, 68]], ['B♭/C', '♭VII', [...OPEN_FIFTH, 62, 65, 70]],
    ]),
];

// ── Notations ──

/**
 * One line of figured bass realized in several ways: `[bass note, figures, chord symbol,
 * bass, close upper notes, open upper notes]`. The bass note's name and its figures go
 * under the roll, where the figures stand in a score; a stack of two is written 6/4.
 */
const FIGURED_LINE = [
    ['C', '', 'C', 48, [60, 64, 67], [55, 64, 72]],
    ['B', '6', 'G/B', 47, [55, 62, 67], [55, 67, 74]],
    ['C', '', 'C', 48, [60, 64, 67], [55, 67, 76]],
    ['E', '6', 'C/E', 52, [60, 64, 67], [60, 67, 72]],
    ['F', '6/5', 'Dm7/F', 53, [60, 62, 69], [60, 69, 74]],
    ['G', '6/4', 'C/G', 55, [60, 64, 67], [60, 67, 76]],
    ['G', '7', 'G7', 43, [59, 62, 65], [59, 65, 74]],
    ['C', '', 'C', 48, [55, 60, 64], [60, 64, 72]],
];
const figured = (symbols, notes) => FIGURED_LINE.map(([name, figures, symbol, bass, close, open]) =>
    ({ symbol: symbols ? symbol : '', roman: name, fn: figures, beats: 2, notes: [bass, ...notes(close, open)] }));

/**
 * "Villan de Spaña" in alfabeto, from a songbook dated 1599 (the Cancionero de Bezon):
 * C A C, C I C, each letter a shape on the five-course guitar (C is D major, A is G
 * major, I is A major), its chord struck the number of times written above it.
 */
const ALFABETO_SHAPES = { C: ['D', [45, 50, 57, 62, 66]], A: ['G', [47, 50, 55, 59, 67]], I: ['A', [45, 52, 57, 61, 64]] };
const villano = comp => [['C', 4], ['A', 2], ['C', 2], ['C', 4], ['I', 2], ['C', 2]].map(([letter, beats], i) => {
    const [symbol, notes] = ALFABETO_SHAPES[letter];
    return { symbol, roman: letter, beats, notes, comp: i % 3 === 2 ? [['all', 2]] : comp };
});

/** ii–V–I with the same three symbols and different notes (the last chord for two bars). */
const symbolsVoiced = (dm7, g7, cmaj7) => [
    { symbol: 'Dm7', roman: 'ii7', beats: 4, notes: dm7 }, { symbol: 'G7', roman: 'V7', beats: 4, notes: g7 },
    { symbol: 'Cmaj7', roman: 'Imaj7', beats: 8, notes: cmaj7 },
];
const WITH_TENSIONS = symbolsVoiced([38, 53, 57, 60, 64], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62]);

/**
 * A Nashville number chart in G on guitar, eight bars: 1 1 4 1, 5/7 6- 4 5 1, the 4 and 5
 * sharing a bar (underlined in a chart) and the last 1 held (written in a diamond).
 */
const NASHVILLE_CHART = [
    ['G', '1', 4, [43, 47, 50, 55, 59, 67]], ['G', '1', 4, [43, 47, 50, 55, 59, 67]],
    ['C', '4', 4, [48, 52, 55, 60, 64]], ['G', '1', 4, [43, 47, 50, 55, 59, 67]],
    ['D/F♯', '5/7', 4, [42, 50, 57, 62, 66]], ['Em', '6-', 4, [40, 47, 52, 55, 59, 64]],
    ['C', '4', 2, [48, 52, 55, 60, 64]], ['D', '5', 2, [50, 57, 62, 66]], ['G', '◇ 1', 4, [43, 47, 50, 55, 59, 67]],
].map(([symbol, roman, beats, notes]) => ({ symbol, roman, beats, notes }));
const NASHVILLE = { key: 'G', tempo: 112, bar: 4, loop: true, sounds: { chords: 'guitar' } };
/** The chart with its last chord held, as its diamond asks, whatever the rest plays. */
const lastHeld = extra => NASHVILLE_CHART.map((chord, i) => (i === NASHVILLE_CHART.length - 1 ? { ...chord, ...extra } : chord));

/** "Frère Jacques" (a traditional round), one bar to a line. */
const FRERE_JACQUES = [
    [['C5', 1], ['D5', 1], ['E5', 1], ['C5', 1]], [['C5', 1], ['D5', 1], ['E5', 1], ['C5', 1]],
    [['E5', 1], ['F5', 1], ['G5', 2]], [['E5', 1], ['F5', 1], ['G5', 2]],
    [['G5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F5', 0.5], ['E5', 1], ['C5', 1]],
    [['G5', 0.5], ['A5', 0.5], ['G5', 0.5], ['F5', 0.5], ['E5', 1], ['C5', 1]],
    [['C5', 1], ['G4', 1], ['C5', 2]], [['C5', 1], ['G4', 1], ['C5', 2]],
];
/** Its second voice, two bars behind and an octave below, as a riff from C4 in each bar. */
const SECOND_VOICE = [[[null, 4]], [[null, 4]],
    ...FRERE_JACQUES.map(bar => melody(bar).map(({ midi, beats }) => [midi - 12 - C, beats]))];

/**
 * The notations on Writing Chords, each with the same writing played in different ways:
 * figured bass, alfabeto, Roman numerals, functions, chord symbols, and Nashville
 * numbers; then a round, which a chord symbol says little about. The chord symbols stand
 * above the roll and the notation below it.
 */
export const NOTATION_PROGRESSIONS = [
    { id: 'figured-bass', label: 'Written bass', tempo: 66, loop: true, chords: figured(false, () => []) },
    { id: 'figured-close', label: 'Close chords', tempo: 66, loop: true, chords: figured(true, close => close) },
    { id: 'figured-open', label: 'Open chords', tempo: 66, loop: true, chords: figured(true, (_, open) => open) },
    // The close chords broken into eighth notes over the bass, the last one struck whole.
    { id: 'figured-broken', label: 'Broken chords', tempo: 66, loop: true, comp: [['bass', 2]],
        chords: figured(true, close => close).map((chord, i, all) => (i === all.length - 1 ? { ...chord, comp: [['all', 2]] } : chord)),
        melody: FIGURED_LINE.flatMap(([, , , , [low, mid, high]], i, all) => (i === all.length - 1
            ? [{ midi: null, beats: 2 }]
            : [low, mid, high, mid].map(midi => ({ midi, beats: 0.5, velocity: 0.5 })))) },
    // A bass line down from A to E, with a 7–6 suspension and a raised third.
    { id: 'figured-minor', label: 'In A minor', tempo: 66, loop: true, chords: [
        ['Am', 'A', '', 4, [45, 57, 60, 64]], ['Em/G', 'G', '6', 4, [43, 59, 64, 67]],
        ['Fmaj7', 'F', '7', 2, [41, 57, 64, 69]], ['Dm/F', 'F', '6', 2, [41, 57, 62, 69]],
        ['E', 'E', '♯', 4, [40, 59, 64, 68]],
    ].map(([symbol, roman, fn, beats, notes]) => ({ symbol, roman, fn, beats, notes })) },

    { id: 'villano', label: 'Villan de Spaña', tempo: 120, loop: true, comp: EVERY_BEAT, sounds: { chords: 'guitar-nylon' },
        chords: villano([['all', 1]]) },
    { id: 'villano-strum', label: 'Another strum', tempo: 120, loop: true, comp: EVERY_BEAT, sounds: { chords: 'guitar-nylon' },
        chords: villano([['all', 1], ['all', 0.5], ['all', 0.5]]) },

    { id: 'numerals-inversions', label: 'With inversions', tempo: 84, loop: true, chords: chords(2, [
        ['C', 'I'], ['G/B', 'V⁶'], ['Am', 'vi'], ['G', 'V'], ['F', 'IV'], ['C/E', 'I⁶'], ['Dm7', 'ii7'], ['G7', 'V7'],
    ]).map((chord, i) => ({ ...chord, bass: [48, 47, 45, 43, 41, 40, 38, 43][i] })) },
    { id: 'numerals-applied', label: 'With V7/V', tempo: 100, loop: true, chords: chords(4, [['C', 'I'], ['D7', 'V7/V'], ['G7', 'V7'], ['C', 'I']]) },
    { id: 'numerals-minor', label: 'In a minor key', key: 'A', tempo: 100, loop: true, chords: chords(4, [['Am', 'i'], ['Dm', 'iv'], ['E7', 'V7'], ['Am', 'i']]) },

    { id: 'functions-iv', label: 'I–IV–V–I', tempo: 100, loop: true, chords: chords(4, [['C', 'I', 'T'], ['F', 'IV', 'SD'], ['G', 'V', 'D'], ['C', 'I', 'T']]) },
    { id: 'functions-ii', label: 'I–ii7–V7–I', tempo: 100, loop: true, chords: chords(4, [['C', 'I', 'T'], ['Dm7', 'ii7', 'SD'], ['G7', 'V7', 'D'], ['C', 'I', 'T']]) },
    { id: 'functions-vi', label: 'vi–ii–vii°–I', tempo: 100, loop: true, chords: chords(4, [['Am', 'vi', 'T'], ['Dm', 'ii', 'SD'], ['Bdim', 'vii°', 'D'], ['C', 'I', 'T']]) },

    // Eight symbols on C, each in root position from C4 with its notes named below.
    { id: 'symbols', label: 'Symbols', tempo: 60, chords: [
        ['C', 'C E G', [60, 64, 67]], ['Cm', 'C E♭ G', [60, 63, 67]], ['Csus4', 'C F G', [60, 65, 67]],
        ['C7', 'C E G B♭', [60, 64, 67, 70]], ['Cmaj7', 'C E G B', [60, 64, 67, 71]], ['Cm7', 'C E♭ G B♭', [60, 63, 67, 70]],
        ['C7(♭9)', 'C E G B♭ D♭', [60, 64, 67, 70, 73]], ['C/E', 'E G C', [52, 55, 60]],
    ].map(([symbol, roman, notes]) => ({ symbol, roman, beats: 2, notes })) },
    { id: 'symbols-root', label: 'Root position', tempo: 112, loop: true, chords: symbolsVoiced([50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59]) },
    { id: 'symbols-shells', label: 'Shells', tempo: 112, loop: true, chords: symbolsVoiced([38, 53, 60], [43, 53, 59], [36, 52, 59]) },
    { id: 'symbols-open', label: 'Open', tempo: 112, loop: true, chords: symbolsVoiced([38, 57, 65, 72], [43, 59, 65, 74], [36, 55, 64, 71]) },
    { id: 'symbols-tensions', label: 'With tensions', tempo: 112, loop: true, chords: WITH_TENSIONS },
    { id: 'symbols-bossa', label: 'Bossa nova', tempo: 132, loop: true, riff: BOSSA_RIFF, comp: BOSSA_COMP,
        chords: WITH_TENSIONS.map((chord, i) => ({ ...chord, comp: [BOSSA_BAR_1, BOSSA_BAR_2, BOSSA_COMP][i] })) },

    { id: 'nashville-held', label: 'Held', ...NASHVILLE, chords: NASHVILLE_CHART },
    // The bass on beats 1 and 3 (the chord's root, then its fifth, below),
    // the chord on 2 and 4.
    { id: 'nashville-boom-chick', label: 'Boom-chick', ...NASHVILLE, sounds: { chords: 'guitar', bass: 'contrabass' },
        riff: [[0, 1], [null, 1], [-5, 1], [null, 1]], comp: [[null, 1], ['upper', 1]],
        chords: lastHeld({ riff: [[0, 4]], comp: [['upper', 4]] })
            .map(chord => (chord.symbol === 'D/F♯' ? { ...chord, riff: [[0, 1], [null, 1]] } : chord)) },
    { id: 'nashville-strummed', label: 'Strummed', ...NASHVILLE,
        comp: [['all', 1], ['all', 0.5], ['all', 1], ['all', 0.5], ['all', 0.5], ['all', 0.5]], chords: lastHeld({ comp: [['all', 4]] }) },

    { id: 'round-chords', label: 'Chord symbols', tempo: 120, bar: 4, chords: SECOND_VOICE.map(() => ({ symbol: 'C', beats: 4, notes: [48, 60, 64, 67] })) },
    { id: 'round', label: 'Round', tempo: 120, bar: 4, sounds: { chords: 'piano', melody: 'flute', bass: 'clarinet' },
        melody: melody(FRERE_JACQUES.flat()), chords: SECOND_VOICE.map(riff => ({ symbol: 'C', beats: 4, notes: [C], riff })) },
];

/** The scale over a chord that names none: by its 3rd and 7th, the mode it has in a major key. */
function plainSteps(symbol) {
    const { intervals } = parseChord(symbol);
    return SCALE_STEPS[intervals.includes(3) ? 'Dorian' : intervals.includes(10) ? 'Mixolydian' : 'Ionian'];
}

/** A chord as a left hand plays it: the root in the octave from E2, and its 3rd and 7th (or 4th, or 6th) between D♯3 and D4. */
function shellNotes(symbol) {
    const { root, intervals } = parseChord(symbol);
    const third = [4, 3, 5].find(i => intervals.includes(i)), seventh = [11, 10, 9].find(i => intervals.includes(i));
    const from = (low, note) => low + (((note - low) % 12) + 12) % 12;
    return [from(BASS_LOW, root), ...[third, seventh].map(i => from(51, root + i)).sort((a, b) => a - b)];
}

/**
 * Progressions with a solo of repeated motifs and free phrases (mixLoop), new on every pass, in
 * place of their melodies, and what is being played named under each bar. The solo takes the
 * scale each chord has (`steps`), or the plain one for its kind, and stays above the chords.
 * Chords come in bars of one or two; those of two bars are struck again in the second.
 */
export function withMotifs(progressions) {
    return progressions.map(({ phrases, ...progression }) => {
        const p = { ...progression, ...phrases };
        const list = (p.solo?.over ?? p.chords).flatMap(chord => (chord.beats > 4 ? Array(chord.beats / 4).fill({ ...chord, beats: 4 }) : [chord]));
        const bars = [];
        let half = false;
        for (const { symbol, steps, scaleRoot, beats } of list) {
            const chord = improvisedOver(symbol, steps ?? plainSteps(symbol), 4, scaleRoot);
            // Phrases end on the 3rd or 7th, or on another note of the chord in a scale without them;
            // a scale outside the chord has only its own notes.
            const inside = chordPitchClasses(symbol).filter(note => chord.scale.includes(note));
            chord.guides = [...chord.guides.filter(note => inside.includes(note)), ...inside, ...chord.scale].slice(0, 2);
            if (half) bars.at(-1).then = chord;
            else bars.push(chord);
            half = !half && beats < 4;
        }
        const voiced = list.map(chord => ({ ...chord, notes: chord.notes ?? shellNotes(chord.symbol),
            ...(chord.beats < 4 ? { comp: [['all', 4 / 3], [null, 2 / 3]] } : {}) }));
        const low = Math.max(...voiced.flatMap(chord => chord.notes)) + 3;
        const pass = mixLoop(bars, { low, high: low + 18 });
        const vary = () => {
            const { melody: played, names } = pass();
            let at = 0;
            const chords = (p.solo ? p.solo.comping() : voiced).map(chord => {
                const fn = at % 4 ? '' : names[at / 4];
                at += chord.beats;
                return { ...chord, fn };
            });
            return { chords, melody: laidBack(played) };
        };
        return { ...p, tempo: Math.max(120, p.tempo), loop: true, bar: 4, ...(p.solo ? {} : { comp: VAMP_COMP }), ...vary(), vary };
    });
}

/** Named sets of progressions, for a demo that takes the set as a URL parameter. */
const band = list => list.map(p => ({ ...p, sounds: p.sounds ?? BAND_SOUNDS }));

/**
 * What a progression's parts play on: `{ chords, melody, bass }`, each `{ id, level }`
 * (an instrument id and a level in dB), or null for a bass with no instrument of its
 * own. From the progression's `sounds` (`{ chords, melody, bass?, levels? }`, piano by
 * default, the melody on the chords' instrument unless named). `low` plays the lowest notes
 * of chords with a `split` (see ProgressionPlayer), and `drums` names a kit in place of the usual one.
 */
export function progressionSounds(progression) {
    const sounds = progression.sounds ?? {};
    const levels = sounds.levels ?? {};
    const part = (name, id) => id ? { id, level: levels[name] ?? 0 } : null;
    return {
        chords: part('chords', sounds.chords ?? 'piano'),
        melody: part('melody', sounds.melody ?? sounds.chords ?? 'piano'),
        bass: part('bass', sounds.bass),
        low: part('low', sounds.low),
    };
}
const rootless = list => band(list).map(p => ({ ...p, voicing: 'rootless' }));

/**
 * Grooves of Rhythm Patterns (`STYLE_PROGRESSIONS`) and of Sevenths and Tensions
 * (`SEVENTH_GROOVES`) as backing for the improvisation pads, looping, with the lead on the band's melody sound. Each is `[id, scales, chords,
 * fields?]`: the scales the pads offer (`playScales`), and the chords' own voicings here
 * by symbol (`[bass, ...upper]`), opened up so no two upper notes are closer than a third
 * and each stands apart on the keyboard. `fields` replaces any of the groove's own.
 */
const improvGrooves = list => list.map(([id, playScales, voicings, fields = {}]) => {
    const groove = { ...[...STYLE_PROGRESSIONS, ...SEVENTH_GROOVES].find(p => p.id === id), ...fields };
    return { ...groove, loop: true, playScales,
        chords: groove.chords.map(c => ({ ...c, notes: voicings[c.symbol] })),
        sounds: { ...groove.sounds, melody: BAND_SOUNDS.melody,
            levels: { ...groove.sounds.levels, melody: BAND_SOUNDS.levels.melody } } };
});
const MOTOWN_VOICINGS = { Cmaj7: [36, 52, 59, 67], Am7: [45, 52, 60, 67], Dm7: [38, 53, 60, 69], G7: [43, 53, 59, 67] };

/** Motown in C with the C major pentatonic, and disco (Am9–D9) with the A minor. */
const PENTATONIC_GROOVES = improvGrooves([
    ['motown', [{ label: 'major pentatonic', notes: ['C', 'D', 'E', 'G', 'A'] }], MOTOWN_VOICINGS],
    ['disco', [{ label: 'minor pentatonic', notes: ['A', 'C', 'D', 'E', 'G'] }],
        { Am9: [33, 55, 60, 64, 71], D9: [38, 54, 60, 64, 69] }],
]);

/**
 * Backings that stay in one key, all on the white keys, for the whole seven-note scale:
 * the same Motown in C major, reggaeton (i–♭VI–♭III–♭VII) in A natural minor, and the
 * disco groove moved to D Dorian on plain sevenths (Dm7–G7). Then progressions to follow
 * chord by chord, one a bar: I–vi–ii–V and all seven chords of the key, down by fifths,
 * over a swing backing with a walking bass, and IV–V–iii–vi over the neo-soul groove.
 * `chordTones` lights the pads that belong to the sounding chord.
 */
const C_MAJOR_PADS = [{ label: 'major', notes: ['C', 'D', 'E', 'F', 'G', 'A', 'B'] }];
/**
 * A swing backing from `[symbol, roman, walk]` a bar: the walking bass's four quarter
 * notes (MIDI, the chord's bass first), under the comping of the swing in SEVENTH_GROOVES.
 */
const swingBars = list => list.map(([symbol, roman, walk], i) => ({
    ...hv(symbol, roman), riff: walk.map(midi => [midi - walk[0], 1]),
    comp: SEVENTH_GROOVES.find(p => p.id === 'swing-sevenths').chords[i % 4].comp,
}));
const SWING_FIELDS = { tempo: 120, melody: [], sounds: { chords: 'epiano-bright', bass: 'synth-bass' } };
const DIATONIC_GROOVES = improvGrooves([
    ['motown', C_MAJOR_PADS, MOTOWN_VOICINGS],
    ['reggaeton', [{ label: 'natural minor', notes: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] }],
        { Am: [45, 57, 60, 64], F: [41, 57, 60, 65], C: [36, 55, 60, 64], G: [43, 55, 59, 62] }],
    ['disco', [{ label: 'Dorian', notes: ['D', 'E', 'F', 'G', 'A', 'B', 'C'] }], MOTOWN_VOICINGS,
        { key: 'D', chords: [hv('Dm7', 'i7'), hv('G7', 'IV7'), hv('Dm7', 'i7'), hv('G7', 'IV7')] }],
    ['swing-sevenths', C_MAJOR_PADS,
        { Cmaj7: [36, 52, 59, 67], Am7: [33, 52, 60, 67], Dm7: [38, 53, 60, 69], G7: [43, 53, 62, 71] },
        { ...SWING_FIELDS, id: 'i-vi-ii-v', label: 'I–vi–ii–V', chords: swingBars([
            ['Cmaj7', 'Imaj7', [36, 38, 40, 34]], ['Am7', 'vi7', [33, 36, 40, 39]],
            ['Dm7', 'ii7', [38, 40, 41, 42]], ['G7', 'V7', [43, 41, 38, 37]],
        ]) }],
    // The same open shape on every chord: root and 7th below, 3rd and 5th above.
    ['soul-sevenths', C_MAJOR_PADS,
        { Fmaj7: [29, 53, 64, 69, 72], G7: [31, 55, 65, 71, 74], Em7: [28, 52, 62, 67, 71], Am7: [33, 57, 67, 72, 76] },
        { id: 'iv-v-iii-vi', label: 'IV–V–iii–vi',
            chords: [hv('Fmaj7', 'IVmaj7'), hv('G7', 'V7'), hv('Em7', 'iii7'), hv('Am7', 'vi7')] }],
    // Each upper voice moves a step or two at most, or a third into the last bar.
    ['swing-sevenths', C_MAJOR_PADS,
        { Cmaj7: [36, 52, 59, 67], Fmaj7: [41, 52, 60, 69], 'Bm7♭5': [35, 53, 62, 69], Em7: [40, 55, 62, 71],
            Am7: [45, 55, 64, 72], Dm7: [38, 53, 60, 69], G7: [43, 53, 62, 71] },
        { ...SWING_FIELDS, id: 'all-seven', label: 'All seven chords', chords: swingBars([
            ['Cmaj7', 'Imaj7', [36, 40, 43, 42]], ['Fmaj7', 'IVmaj7', [41, 40, 38, 36]],
            ['Bm7♭5', 'viiø7', [35, 38, 41, 39]], ['Em7', 'iii7', [40, 43, 47, 46]],
            ['Am7', 'vi7', [45, 43, 40, 39]], ['Dm7', 'ii7', [38, 40, 41, 42]],
            ['G7', 'V7', [43, 41, 38, 37]], ['Cmaj7', 'Imaj7', [36, 43, 40, 35]],
        ]) }],
]).map(p => ({ ...p, chordTones: true }));

export const PROGRESSION_SETS = {
    diatonic: DIATONIC_PROGRESSIONS,
    'diatonic-minor': DIATONIC_MINOR_PROGRESSIONS,
    'minor-dominant': MINOR_DOMINANT_PROGRESSIONS,
    'minor-colors': MINOR_COLOR_PROGRESSIONS,
    'minor-modes': rootless(MINOR_MODE_PROGRESSIONS),
    'minor-chord-scales': rootless(MINOR_CHORD_SCALE_PROGRESSIONS),
    'sixth-diminished': SIXTH_DIMINISHED_PROGRESSIONS,
    'sixth-diminished-tune': band(SIXTH_DIMINISHED_TUNES),
    'bebop-lines': band(BEBOP_LINE_PROGRESSIONS),
    'bebop-ii-v': band(BEBOP_II_V_PROGRESSIONS),
    pentatonic: [...PENTATONIC_GROOVES, ...rootless(PENTATONIC_PROGRESSIONS)],
    'diatonic-improv': DIATONIC_GROOVES,
    'two-five-improvisation': rootless(TWO_FIVE_IMPROVISATION),
    'two-five-line': rootless(TWO_FIVE_LINE),
    'bebop-phrases': rootless(BEBOP_PHRASE_PROGRESSIONS),
    motif: rootless(MOTIF_PROGRESSIONS),
    'modern-pentatonics': rootless([...MODERN_PENTATONIC_PROGRESSIONS, ...MODERN_PENTATONIC_PHRASES]),
    'jazz-chords': rootless(JAZZ_CHORD_PROGRESSIONS),
    'triad-pairs': band(TRIAD_PAIR_PROGRESSIONS),
    'chord-tones': rootless(CHORD_TONE_PROGRESSIONS),
    idioms: rootless(IDIOM_PROGRESSIONS),
    outside: band(OUTSIDE_PROGRESSIONS),
    fourths: rootless(FOURTHS_PROGRESSIONS),
    coltrane: rootless(COLTRANE_PROGRESSIONS),
    modal: [...band(MODAL_PROGRESSIONS), ...MODAL_PAD_PROGRESSIONS],
    'walking-bass': WALKING_BASS_PROGRESSIONS,
    'bass-lines': BASS_LINE_PROGRESSIONS,
    articulation: ARTICULATION_PROGRESSIONS,
    ornaments: ORNAMENT_PROGRESSIONS,
    voicing: VOICING_PROGRESSIONS,
    'upper-structures': UPPER_STRUCTURE_PROGRESSIONS,
    notation: NOTATION_PROGRESSIONS,
    types: CHORD_TYPE_PROGRESSIONS,
    sevenths: [...SEVENTH_PROGRESSIONS, ...SEVENTH_GROOVES, ...TENSION_BALLADS],
    functional: FUNCTIONAL_PROGRESSIONS,
    'dominant-motion': DOMINANT_MOTION_PROGRESSIONS,
    'two-five': TWO_FIVE_PROGRESSIONS,
    resolution: RESOLUTION_PROGRESSIONS,
    'subdominant-minor': SUBDOMINANT_MINOR_PROGRESSIONS,
    'secondary-dominants': SECONDARY_DOMINANT_PROGRESSIONS,
    'tritone-substitution': TRITONE_SUB_PROGRESSIONS,
    diminished: DIMINISHED_PROGRESSIONS,
    'non-functional': NON_FUNCTIONAL_PROGRESSIONS,
    reharmonization: REHARMONIZATION_PROGRESSIONS,
    'work-song': WORK_SONG_PROGRESSIONS,
    syncopation: SYNCOPATION_PROGRESSIONS,
    stella: rootless(STELLA_PROGRESSIONS),
    world: WORLD_PROGRESSIONS,
    minimal: MINIMAL_PROGRESSIONS,
    polymeter: POLYMETER_PROGRESSIONS,
    polyrhythm: POLYRHYTHM_PROGRESSIONS,
    more: MORE_PROGRESSIONS,
    styles: DRY_STYLES,
    // Slower than the shuffle the improvisation pages reuse, without its boogie bass or
    // drums, so the verse stands out over the chords.
    blues: BLUES_PROGRESSIONS.map(({ riff, drums, ...p }) => ({ ...p, tempo: 92, sounds: { chords: 'piano', melody: 'piano', levels: { melody: 8 } } })),
    'jazz-blues': JAZZ_BLUES_PROGRESSIONS.map(p => ({ ...p, comp: TWICE_A_BAR })),
    'blue-notes': BLUE_NOTE_PROGRESSIONS.map(p => ({ ...p, sounds: { chords: 'piano', melody: 'synth-lead' } })),
    waltz: WALTZ_PROGRESSIONS,
    contemporary: CONTEMPORARY_PROGRESSIONS,
    common: COMMON_PROGRESSIONS,
};

// ── Player ───────────────────────────────────────────────────────────────────

const AHEAD = 0.15;   // seconds of notes scheduled ahead
const TICK_MS = 25;

/**
 * Plays a progression (chords, melody, bass riff, comp, and drums), scheduled ahead on
 * the audio clock so the parts stay together. `onChord(i)` and `onMelody(i)` are called
 * as chord or melody note `i` starts, `onBass(i)` as riff note `i` (see riffNotes) starts, or -2
 * for a chord's held bass on its own instrument,
 * `onHit(k)` as hit `k` of the current chord's comp starts (see `hits`), and each with
 * -1 when playback stops; each callback also gets the event's notes, which stay right
 * when a swap changes the progression under notes still sounding. A progression
 * repeats until stopped, one with `loop` straight on, others (those with an ending, such as a
 * cadence) after a rest of about a bar. `onLoop(seconds)` is called as each new pass is scheduled
 * (`seconds` until it starts), where `swap` can change it. Same start/stop/playing contract as a
 * continuous source, so it works with wirePlayButton.
 *
 * Chords and the riff play on `instrument`, the melody on `melodyInstrument`, and the
 * progression's drums on `drums`; each can be changed between progressions.
 */
export class ProgressionPlayer {
    /**
     * @param {object} instrument  anything with noteOn(midi, velocity, time) and noteOff(midi, time).
     * @param {object} [opts]
     * @param {object} [opts.melodyInstrument]  defaults to `instrument`.
     * @param {object} [opts.drums]             a drum kit, for progressions with `drums`.
     * @param {object} [opts.kits]              other kits by id, for the tracks that name one (`kit`).
     * @param {object} [opts.lowInstrument]     for chords with a `split`: plays that many of
     *                                          their lowest notes, `instrument` the rest.
     */
    constructor(instrument, { melodyInstrument = instrument, bassInstrument = null, drums = null, kits = {}, lowInstrument = null,
        onChord = () => {}, onMelody = () => {}, onBass = () => {}, onHit = () => {}, onLoop = () => {} } = {}) {
        this.instrument = instrument;
        this.melodyInstrument = melodyInstrument;
        this.bassInstrument = bassInstrument;
        this.lowInstrument = lowInstrument;
        this.drums = drums;
        this.kits = kits;
        this.onChord = onChord;
        this.onMelody = onMelody;
        this.onBass = onBass;
        this.onHit = onHit;
        this.onLoop = onLoop;
        this.progression = null;
        this.voicings = [];
        this.hits = [];
        this._timer = null;
        this._draws = new Set();
        this._sounding = new Set();   // { instrument, midi, off, kind }, for stop() and setBacking()
        this._backing = true;
    }

    /** Sets the progression and voices it. */
    setProgression(progression) {
        this.stop();
        this.progression = progression;
        this.voicings = voiceProgression(progression.chords, progression.melody ?? [],
            { bassLow: progression.bassLow, open: progression.voicing?.startsWith('open'), lead: progression.voicing === 'open-led',
                rootless: progression.voicing === 'rootless' });
        this.hits = compHits(progression, this.voicings);
    }

    /**
     * Changes the progression without stopping: a pass already under way finishes as it
     * was, and the next pass plays the new one. For `onLoop`.
     */
    swap(progression) {
        this.progression = progression;
        this.voicings = voiceProgression(progression.chords, progression.melody ?? [],
            { bassLow: progression.bassLow, open: progression.voicing?.startsWith('open'), lead: progression.voicing === 'open-led',
                rootless: progression.voicing === 'rootless' });
        this.hits = compHits(progression, this.voicings);
        if (!this.playing) return;
        // Within a pass, a note moved across another (an early melody note, ahead of its
        // chord) changes the order, so what has played is kept by note, not by count.
        const played = new Set(this._events.slice(0, this._index).map(e => e.id));
        const events = this._timeline();
        this._events = events.length === this._events.length
            ? [...events.filter(e => played.has(e.id)), ...events.filter(e => !played.has(e.id))]
            : events;
    }

    /**
     * Strikes what is sounding again as the progression has it now, for a change that cannot wait
     * for the next chord (a `swap` to another key): a tenth of a second from now, the notes that
     * sound are cut, and those that would be sounding there are played for the rest of their length.
     */
    restrike() {
        if (!this.playing) return;
        const when = Tone.immediate() + AHEAD, beat = 60 / this.progression.tempo;
        for (const { instrument, midi, off } of this._sounding) if (off > when) instrument.cut(midi, when);
        this._sounding.clear();
        // Once its last note is scheduled, a pass gives way to the next, which has not begun.
        const next = when < this._origin;
        const at = (when - this._origin) / beat + (next ? this._pass : 0);
        for (const event of next ? this._events : this._events.slice(0, this._index)) {
            const { kind } = event, left = event.at + event.beats * (event.gate ?? 0.95) - at;
            if (kind === 'drum' || kind === 'rest' || event.at > at || left * beat < 0.05) continue;
            // The next pass may have another melody, and a bend cannot start in the middle.
            if (kind === 'melody' && (next && this.progression.vary || event.contour && at - event.at > 0.01)) continue;
            this._strike(event, when, when + left * beat);
        }
    }

    /**
     * The notes chord `i` holds: without its bass when a riff plays the bass, and none
     * with a comp, whose hits are reported one by one instead.
     */
    chordNotes(i) {
        return this.progression.comp ? [] : this.hits[i][0].notes;
    }

    /** A note as the progression's `tuning` has it (the callbacks and `voicings` keep the written one). */
    tune(midi) { return retune(midi, this.progression.tuning); }

    get playing() { return this._timer !== null; }

    /**
     * Turns everything but the melody (chords, bass, drums) on or off, while playing too.
     * The callbacks still run, so a view keeps following the chords.
     */
    setBacking(on) {
        this._backing = on;
        if (on) return;
        const now = Tone.immediate();
        for (const entry of this._sounding) {
            if (entry.kind === 'melody') continue;
            entry.instrument.cut(entry.midi, now);
            this._sounding.delete(entry);
        }
    }

    /**
     * Where playback is, in beats from the start of the progression, or null when
     * stopped (for views that follow the music); past its end while it rests. Notes are scheduled
     * a little ahead, so this is the pass that is sounding, not the one being scheduled.
     */
    position() {
        if (!this.playing) return null;
        const at = (Tone.immediate() - this._origin) / (60 / this.progression.tempo);
        return at < 0 ? at + this._pass : at;
    }

    /**
     * Changes the tempo (beats per minute), while playing too: the pass carries on from
     * the beat it has reached, at the new speed. Notes already scheduled (a fraction of
     * a second ahead) keep their times.
     */
    setTempo(bpm) {
        if (this.playing) {
            const now = Tone.immediate();
            const at = (now - this._origin) / (60 / this.progression.tempo);
            this._origin = now - at * 60 / bpm;
        }
        this.progression = { ...this.progression, tempo: bpm };
    }

    start() {
        this.stop();
        this._events = this._timeline();
        this._index = 0;
        // Room for notes moved ahead of the start (a negative `offset`).
        const early = Math.max(0, -Math.min(0, ...this._events.map(e => e.at)));
        this._origin = Tone.immediate() + 0.05 + early * 60 / this.progression.tempo;
        this._timer = setInterval(() => this._schedule(), TICK_MS);
        this._schedule();
    }

    stop() {
        if (this._timer === null) return;
        this._halt();
        this._notify();
    }

    _notify() {
        this.onChord(-1);
        this.onMelody(-1);
        this.onBass(-1);
        this.onHit(-1);
    }

    _halt() {
        clearInterval(this._timer);
        this._timer = null;
        this._draws.forEach(clearTimeout);
        this._draws.clear();
        const now = Tone.immediate();
        for (const { instrument, midi } of this._sounding) instrument.cut(midi, now);
        this._sounding.clear();
    }

    /**
     * Every note of one pass, in time order:
     * `{ at, beats, notes, velocity, instrument, kind, index, id }`, the `id` the same for
     * the same note whatever its timing.
     */
    _timeline() {
        const { chords, melody = [], riff, comp, drums } = this.progression;
        const events = [];
        let at = 0;
        let held = null, heldBass = null;   // the last struck chord and bass note, which a tied chord extends
        // With a bass instrument, the bass note of each chord is played on it, held for
        // the chord, and the chord instrument plays only the notes above.
        const riffs = riffNotes(this.progression, this.voicings);
        const bassApart = this.bassInstrument && !riffs.length;
        const withoutBass = (notes, i) => (bassApart ? notes.filter(n => n !== this.voicings[i].bass) : notes);
        chords.forEach((chord, i) => {
            // A tied chord keeps the previous one sounding and only reports itself.
            if (chord.tied && held) {
                held.beats += chord.beats;
                if (heldBass) heldBass.beats += chord.beats;
                events.push({ at, beats: chord.beats, notes: [], velocity: 0, instrument: this.instrument, kind: 'chord', index: i });
                at += chord.beats;
                return;
            }
            held = { at, beats: chord.beats, notes: withoutBass(this.chordNotes(i), i), velocity: riffs.length ? 0.35 : 0.5,
                instrument: this.instrument, kind: 'chord', index: i, gate: chord.gate };
            events.push(held);
            // A chord in two layers: its lowest notes on an instrument of their own.
            if (this.lowInstrument && chord.split) {
                events.push({ ...held, notes: held.notes.slice(0, chord.split), instrument: this.lowInstrument, kind: 'layer' });
                held.sounds = held.notes.slice(chord.split);
            }
            heldBass = null;
            if (bassApart && this.voicings[i].notes.length) {
                const bass = this.voicings[i].bass;
                heldBass = { at, beats: chord.beats, notes: [bass], velocity: 0.75, instrument: this.bassInstrument, kind: 'bass', index: -2 };
                events.push(heldBass);
            }
            // A comp's hits, each reported with its index within the chord.
            if (comp) {
                this.hits[i].forEach((hit, k) => events.push({ at: at + hit.at, beats: hit.beats, notes: withoutBass(hit.notes, i),
                    velocity: COMP_VELOCITY[hit.part], instrument: this.instrument, kind: 'hit', index: k }));
            }
            at += chord.beats;
        });
        // The riff, each note reported by its index in riffNotes, and doubled `bassDouble` semitones away.
        const { bassDouble } = this.progression;
        riffs.forEach((note, k) => events.push({ at: note.at, beats: note.beats, notes: bassDouble ? [note.midi, note.midi + bassDouble] : [note.midi], velocity: 0.7,
            instrument: this.bassInstrument ?? this.instrument, kind: 'bass', index: k }));
        const length = at;
        at = 0;
        melody.forEach((note, i) => {
            // A note may set its own loudness (`velocity`) and the share of its length it
            // sounds for (`gate`: 1 is legato, small is staccato), and be moved off its
            // place by `offset` beats (negative is early) without moving the notes after it.
            if (note.midi !== null) {
                // Its pitch may also move while it sounds, on an instrument that can slide.
                const contour = noteContour(note);
                events.push({ at: at + (note.offset ?? 0), beats: note.beats * (note.gate ?? 1), notes: [note.midi], velocity: note.velocity ?? 0.8,
                    instrument: this.melodyInstrument, kind: 'melody', index: i, contour });
            }
            at += note.beats;
        });
        this._length = Math.max(length, at);
        // A progression with an ending rests before it repeats: a bar, or about two seconds of a slow one.
        const { loop, bar = 4, tempo } = this.progression;
        const rest = loop ? 0 : Math.min(bar, Math.max(1, Math.round(tempo / 30)));
        this._pass = this._length + rest;
        if (rest) events.push({ at: this._length, beats: rest, notes: [], kind: 'rest' });
        // The drum pattern, repeated through the progression.
        if (drums && this.drums) {
            const steps = drums.tracks[0].steps.length;
            const cycle = steps / drums.stepsPerBeat;
            for (let start = 0; start < this._length - 1e-6; start += cycle) {
                for (const track of drums.tracks) {
                    track.steps.forEach((velocity, k) => {
                        // A pattern longer than what is left of the pass is cut at its end.
                        if (velocity > 0 && start + k / drums.stepsPerBeat < this._length - 1e-6) {
                            // A track or a single hit may be off the grid, by seconds (see rhythm.js).
                            const off = ((track.offset ?? 0) + (track.offsets?.[k] ?? 0)) * this.progression.tempo / 60;
                            events.push({ at: start + k / drums.stepsPerBeat + off, beats: 0, notes: [track.midi],
                                velocity: velocity * (track.gain ?? 1) * 0.7, instrument: this.kits[track.kit] ?? this.drums, kind: 'drum' });
                        }
                    });
                }
            }
        }
        events.forEach((e, id) => { e.id = id; });
        return events.sort((a, b) => a.at - b.at);
    }

    _schedule() {
        const now = Tone.immediate();
        const beat = 60 / this.progression.tempo;
        while (true) {
            if (this._index >= this._events.length) {
                this._origin += this._pass * beat;
                this._index = 0;
                // The listener may swap in the next pass, which starts in this many seconds.
                this.onLoop(Math.max(0, this._origin - now));
                continue;
            }
            const event = this._events[this._index];
            const time = this._origin + event.at * beat;
            if (time > now + AHEAD) return;
            this._index++;
            if (event.kind === 'drum') {
                if (this._backing) event.notes.forEach(midi => event.instrument.noteOn(midi, event.velocity, time));
                continue;
            }
            this._strike(event, time, time + event.beats * beat * (event.gate ?? 0.95));
            // Forget notes that have ended, so the set stays small while looping.
            for (const entry of this._sounding) if (entry.off < now) this._sounding.delete(entry);
        }
    }

    /** Plays an event's notes from `time` to `off` and reports it when it sounds; a rest has none, and reports that nothing sounds. */
    _strike(event, time, off) {
        const beat = 60 / this.progression.tempo;
        const silent = !this._backing && event.kind !== 'melody';
        // A strummed chord: its strings one after another, down on a beat and up between two.
        const strum = event.kind === 'hit' || event.kind === 'chord' ? (this.progression.strum ?? 0) / 1000 : 0;
        const strings = [...(event.sounds ?? event.notes)];
        if (strum) strings.sort((a, b) => (event.at % 1 > 0.01 ? b - a : a - b));
        for (const [k, midi] of silent ? [] : strings.map(note => this.tune(note)).entries()) {
            event.instrument.noteOn(midi, event.velocity, time + k * strum);
            event.contour?.slice(1).forEach(([at, semitones], k) => {
                const [from, start] = event.contour[k];
                event.instrument.bend(midi + start, midi + semitones, time + from * beat, (at - from) * beat);
            });
            event.instrument.noteOff(midi, off);
            this._sounding.add({ instrument: event.instrument, midi, off, kind: event.kind });
        }
        const callback = { chord: this.onChord, melody: this.onMelody, bass: this.onBass, hit: this.onHit, rest: () => this._notify() }[event.kind];
        const draw = setTimeout(() => { this._draws.delete(draw); callback?.(event.index, event.notes); },
            Math.max(0, (time - Tone.immediate()) * 1000));
        this._draws.add(draw);
    }
}
