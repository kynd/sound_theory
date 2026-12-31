import { findPercussion } from './percussion.js';

/**
 * Rhythm patterns whose hits may fall anywhere, not only on a grid, for the sounds of
 * percussion.js. No Tone and no DOM.
 *
 *   { id, label, group, tempo,
 *     beats, bar,       // beats in the loop, and in a bar
 *     groups,           // how a bar's beats are grouped, in beats ([1, 1, 1, 1], or [2, 2, 3] for 7/8 counted in eighths)
 *     grid,             // steps in a beat, for the lines a hit is measured from
 *     rows: [{ sound, gain, offset, hits: [{ at, v }] }] }
 *
 * `at` is in beats from the start of the loop and may be a little below 0; `v` is the velocity
 * (0-1, a little more for an extra accent). A row's `offset` moves all its hits, in seconds, and
 * its `gain` scales them.
 */

// How loud each character of a row is. Digits are tenths.
const LOUDNESS = { X: 1, x: 0.6, o: 0.3, '-': 0 };

/**
 * A row from a string, one character a step (`grid` steps a beat): `X` a strong hit, `x` a
 * lighter one, `o` a ghost note, `-` a rest.
 *   late   milliseconds the row comes after the beat (before it, if negative)
 *   nudge  { step: milliseconds } for single hits
 *   extra  [[beat, velocity], …], hits between the steps
 */
const row = (sound, text, { late = 0, gain = 1, nudge = {}, extra = [] } = {}) => ({ sound, text: text.replace(/ /g, ''), late, gain, nudge, extra });

/**
 * A pattern from rows. With `swing` (0.5 is even), the second of every two steps comes that far
 * into the pair.
 */
function groove(id, label, { tempo, beats = 4, bar = beats, grid = 4, groups = Array(bar).fill(1), swing = 0.5 }, ...rows) {
    const steps = Math.round(beats * grid);
    return {
        id, label, tempo, beats, bar, grid, groups,
        rows: rows.map(({ sound, text, late, gain, nudge, extra }) => {
            findPercussion(sound);
            // A row shorter than the loop repeats.
            if (steps % text.length) throw new Error(`${id}: ${sound} has ${text.length} steps in ${steps}`);
            const hits = Array.from({ length: steps }, (_, k) => ({
                at: (k % 2 ? k - 1 + 2 * swing : k) / grid + (nudge[k] ?? 0) / 1000 * tempo / 60,
                v: LOUDNESS[text[k % text.length]] ?? Number(text[k % text.length]) / 10,
            })).filter(({ v }) => v > 0);
            return { sound, gain, offset: late / 1000, hits: [...hits, ...extra.map(([at, v]) => ({ at, v }))].sort((a, b) => a.at - b.at) };
        }),
    };
}

/** The patterns by group, in menu order. All are simplified examples of common ways to play. */
const GROUPS = {
    'Rock and soul': [
        groove('rock', 'Rock', { tempo: 120, grid: 2 },
            row('hat', 'XxXxXxXx'), row('snare', '--X---X-'), row('kick', 'X---XX--')),
        groove('half-time', 'Half-time rock', { tempo: 144, grid: 2, beats: 8, bar: 4 },
            row('crash', 'X------- --------', { gain: 0.8 }), row('hat-half', '--X-X-X- X-X-X-X-'), row('snare', '----X--- ----X---'), row('kick', 'X--X---- X-X----X')),
        groove('soul', 'Soul', { tempo: 124, grid: 2 },
            row('hat', 'XxXxXxXx'), row('tambourine', '--X---X-'), row('snare', 'X-X-X-X-'), row('kick', 'X--XX---')),
        groove('funk', 'Funk', { tempo: 98 },
            row('hat', 'XxXxXxXxXxXxXx-x'), row('hat-open', '--------------X-'), row('snare', '----X--o-o--X--o', { late: 6 }), row('kick', 'X-X-------X--x--')),
        groove('half-time-shuffle', 'Half-time shuffle', { tempo: 108, grid: 3 },
            row('hat', 'X-xX-xX-xX-x'), row('snare', '-o--o-Xo--o-'), row('kick', 'X----x--X---')),
        groove('blues-shuffle', 'Blues shuffle', { tempo: 116, grid: 3 },
            row('ride', 'X-xX-xX-xX-x'), row('hat-pedal', '---X-----X--'), row('snare', '---X-----X-o'), row('kick', 'X----xX-----')),
        groove('slow-blues', 'Slow blues in 12/8', { tempo: 58, grid: 3 },
            row('hat', 'XxxXxxXxxXxx'), row('snare', '---X-----X--', { late: 10 }), row('kick', 'X----xX----x')),
        groove('train-beat', 'Train beat', { tempo: 104 },
            row('hat-pedal', '--x---x---x---x-'), row('snare', 'ooXoooXoooXoooXo'), row('kick', 'X---X---X---X---')),
        groove('second-line', 'Second line', { tempo: 96, swing: 0.58 },
            row('tambourine', '----X-------X---'), row('snare', 'Xo-Xo-XoooXoXoo-'), row('tom-low', '------------X---'), row('kick', 'X--X--X-----X---')),
    ],
    'Swing': [
        groove('swing', 'Swing', { tempo: 148, grid: 3 },
            row('ride', 'X--X-xX--X-x'), row('hat-pedal', '---X-----X--'), row('snare', '-----o--o---'), row('kick-soft', 'o--o--o--o--')),
        groove('fast-swing', 'Fast swing', { tempo: 236, grid: 2, beats: 8, bar: 4, swing: 0.58 },
            row('ride', 'X-XxX-Xx'), row('hat-pedal', '--X---X-'), row('snare', '---o---- -o---x--'), row('kick-soft', '-------- ---x----')),
        groove('jazz-waltz', 'Swing in three', { tempo: 152, grid: 3, beats: 6, bar: 3 },
            row('ride', 'X--X-xX--'), row('hat-pedal', '---X-----'), row('snare', '--------o -----o---'), row('kick-soft', 'x-------- x-----o--')),
        groove('brushes', 'Brushes', { tempo: 66, grid: 3 },
            row('brush-sweep', 'X--x--X--x--'), row('brush-tap', '---X-x---X-x'), row('hat-pedal', '---x-----x--'), row('kick-soft', 'x-----o-----')),
    ],
    'Hip-hop': [
        groove('boom-bap', 'Boom bap', { tempo: 90, swing: 0.56 },
            row('e-hat', 'X-x-X-xoX-x-X-xo'), row('e-snare-dusty', '----X-------X---'), row('e-kick-dusty', 'X------x--X-----')),
        // The hits lie around the beat rather than on it.
        groove('loose', 'Off the grid', { tempo: 84, beats: 8, bar: 4 },
            row('e-hat', 'X-x-X-x-X-x-X-x-', { late: 18 }), row('e-snare-dusty', '----X-------X---', { late: -16 }),
            row('e-kick-dusty', 'X------X--X----- X--X------X--X--', { nudge: { 7: 34, 10: -22, 19: 30, 26: -18, 29: 28 } }), row('e-shaker', '--------------x-', { late: 26 })),
        groove('trap', 'Trap', { tempo: 140 },
            row('e-hat', 'X-x-X-x-X-x-----', { extra: [[2.75, 0.5], [3, 1], [3.1667, 0.5], [3.3333, 0.6], [3.5, 0.9], [3.625, 0.45], [3.75, 0.6], [3.875, 0.75]] }),
            row('e-hat-open', '------x---------', { gain: 0.8 }), row('e-clap', '--------X-------'), row('e-rim', '-----------x----'), row('e-kick-long', 'X-----X---X-----', { gain: 0.75 })),
    ],
    'Dance': [
        groove('disco', 'Disco', { tempo: 118 },
            row('hat', 'Xx-xXx-xXx-xXx-x'), row('hat-open', '--X---X---X---X-'), row('claps', '----X-------X---'), row('snare', '----X-------X---', { gain: 0.8 }), row('kick', 'X---X---X---X---')),
        groove('house', 'House', { tempo: 124 },
            row('e-hat', 'oxoooxoooxoooxoo'), row('e-hat-open', '--X---X---X---X-'), row('e-clap', '----X-------X---'), row('block-high', '---x--x----x--x-'), row('e-kick', 'X---X---X---X---')),
        groove('techno', 'Techno', { tempo: 134 },
            row('e-cymbal', '--x---x---x---x-'), row('e-hat', 'x-Xxx-Xxx-Xxx-Xx'), row('e-rim', '---x--x--x---x--'), row('e-tom', '-----------o--x-'), row('e-kick', 'X---X---X---X---')),
        groove('electro', 'Electro', { tempo: 124 },
            row('e-hat', 'X-xxX-xxX-xxX-xx'), row('e-cowbell', '--X--X---X--X---'), row('e-snare', '----X-------X---'), row('e-zap', '--------------x-'), row('e-kick-long', 'X-----X---X-----', { gain: 0.75 })),
        groove('two-step', 'Two-step garage', { tempo: 132, swing: 0.6 },
            row('e-hat', '--X---Xx--X--xX-'), row('e-rim', '-------x-x-----x'), row('e-snare', '----X-------X---'), row('e-kick', 'X---------X-----')),
        groove('breakbeat', 'Breakbeat', { tempo: 132, swing: 0.53 },
            row('hat', 'X-x-X-x-X-x-X---'), row('hat-open', '--------------X-'), row('snare-tight', '----X--o-o--X---'), row('kick', 'X-----X--X------')),
        groove('drum-and-bass', 'Drum and bass', { tempo: 172 },
            row('ride', 'X-X-X-X-X-X-X-X-'), row('e-hat', 'oxoxoxoxoxoxoxox'), row('snare-tight', '----X--o-o--X---'), row('e-kick', 'X---------X-----')),
    ],
    'Caribbean': [
        groove('ska', 'Ska', { tempo: 164, grid: 2 },
            row('hat', '-X-X-X-X'), row('snare', '--X---X-'), row('kick', 'X---X---')),
        groove('one-drop', 'One drop', { tempo: 76, grid: 2 },
            row('hat', 'xXxXxXxX', { late: 8 }), row('side-stick', '----X---'), row('kick', '----X---')),
        groove('steppers', 'Steppers', { tempo: 72 },
            row('hat', 'x-Xox-Xox-Xox-Xo'), row('side-stick', '--------X-------'), row('kick', 'X---X---X---X---')),
        groove('dembow', 'Dembow', { tempo: 95 },
            row('e-hat', 'x-x-x-x-x-x-x-x-'), row('e-snare', '---X--X----X--X-'), row('e-kick', 'X---X---X---X---')),
        groove('soca', 'Soca', { tempo: 120 },
            row('cowbell-small', 'X-x-X-x-X-x-X-x-'), row('e-hat-open', '--X---X---X---X-'), row('snare-tight', '---X--X----X--X-'), row('kick', 'X---X---X---X---')),
    ],
    'Latin America': [
        groove('salsa', 'Salsa', { tempo: 184, grid: 2, beats: 8, bar: 4 },
            row('claves', 'X--X--X- --X-X---'), row('cascara', 'X-x-Xx-X x-Xx-X-x'), row('maracas', 'XxXxXxXx'), row('conga-slap', '--X-----'), row('conga-touch', 'xo-oxo--'), row('conga', '------XX')),
        groove('salsa-bells', 'Salsa with bells', { tempo: 184, grid: 2, beats: 8, bar: 4 },
            row('claves', 'X--X--X- --X-X---'), row('cowbell', 'X-xxX-xx'), row('guiro-long', 'X---X---'), row('guiro-short', '--xx--xx'), row('conga-slap', '--X-----'), row('conga-touch', 'xo-oxo--'), row('conga', '------XX')),
        groove('cha-cha-cha', 'Cha-cha-chá', { tempo: 122, grid: 2 },
            row('cowbell-small', 'X-X-X-X-'), row('guiro-long', 'X---X---'), row('guiro-short', '--xx--xx'), row('conga-slap', '--X-----'), row('conga-touch', 'xo-oxo--'), row('conga', '------XX')),
        groove('rumba-clave', 'Rumba clave', { tempo: 184, grid: 2, beats: 8, bar: 4 },
            row('claves', 'X--X---X --X-X---'), row('block-high', 'X-x-Xx-X x-Xx-X-x'), row('gourd-rattle', 'X---X---')),
        groove('cumbia', 'Cumbia', { tempo: 92 },
            row('guiro-short', 'X-xxX-xxX-xxX-xx'), row('cowbell', 'X---x---X---x---'), row('conga-slap', '--X-------X-----'), row('conga', '------X-------X-'), row('conga-touch', 'X---X---X---X---'), row('kick-soft', 'X-------X-------')),
        groove('habanera', 'Habanera', { tempo: 72, bar: 2 },
            row('castanets', '--x---xx'), row('tambourine', '----x---'), row('tom-low', 'X--xX-x-')),
        groove('bossa-nova', 'Bossa nova', { tempo: 132, grid: 2, beats: 8, bar: 4 },
            row('shaker', 'XxXxXxXx'), row('side-stick', 'X--X--X- --X--X--'), row('kick-soft', 'X--xX--x')),
        // The shaker's second and third strokes in each beat come early and close together.
        groove('samba', 'Samba', { tempo: 100, bar: 2 },
            row('agogo-high', 'X-----X-X-------'), row('agogo-low', '--X-X------X--X-'), row('tamborim', 'X-X-XX-X-X-XX-X-'),
            row('shaker', 'XxxXXxxXXxxXXxxX', { nudge: { 1: -8, 2: -14, 3: 6, 5: -8, 6: -14, 7: 6, 9: -8, 10: -14, 11: 6, 13: -8, 14: -14, 15: 6 } }),
            row('pandeiro-slap', '------x-------x-'), row('surdo-muted', 'X-------X-------'), row('surdo', '----X-------X---')),
        groove('baiao', 'Baião', { tempo: 104, bar: 2 },
            row('triangle', '--X---X-'), row('triangle-muted', 'xx-xxx-x'), row('zabumba-stick', '------X-'), row('zabumba', 'X--X----')),
    ],
    'Africa': [
        groove('standard-bell', '12/8 bell', { tempo: 108, grid: 3 },
            row('bell-high', 'X-X-XX-X-X-X'), row('gourd-rattle', 'X-xX-xX-xX-x'), row('clap', 'X--X--X--X--')),
        groove('afro-cuban', 'Afro-Cuban 6/8', { tempo: 112, grid: 3 },
            row('cowbell', 'X-X-XX-X-X-X'), row('shaker', 'XxxXxxXxxXxx'), row('conga', 'X-x-x-X-x-x-'), row('conga-low', 'x-----x--x--')),
        groove('djembe', 'Djembe', { tempo: 112 },
            row('bell-low', 'X--X--X---X-X---'), row('djembe-slap', '---x--x----x--x-'), row('djembe-tone', '--------XX------'), row('djembe-bass', 'X---X-------X---')),
        groove('afrobeat', 'Afrobeat', { tempo: 108 },
            row('block-high', 'X--X--X---X-X---'), row('gourd-rattle', 'XxxxXxxxXxxxXxxx'), row('hat', 'X-x-X-xxX-x-X---'), row('hat-open', '--------------X-'), row('snare', '----x--o-o--X--o'), row('kick', 'X-x-------x-X---')),
    ],
    'Middle East and Balkans': [
        groove('maqsum', 'Maqsum', { tempo: 104, grid: 2 },
            row('tambourine-shake', 'xoxoxoxo'), row('darbuka-ka', '--o--x-x'), row('darbuka-tek', '-X-X--X-'), row('darbuka-dum', 'X---X---')),
        groove('baladi', 'Baladi', { tempo: 100, grid: 2 },
            row('finger-cymbals', 'X-xxX-x-'), row('darbuka-ka', '--o--x-x'), row('darbuka-tek', '---X--X-'), row('darbuka-dum', 'XX--X---')),
        groove('saidi', 'Saidi', { tempo: 108, grid: 2 },
            row('tambourine-shake', 'xoxoxoxo'), row('darbuka-ka', '--o--x-x'), row('darbuka-tek', '-X----X-'), row('darbuka-dum', 'X--XX---')),
        groove('malfuf', 'Malfuf', { tempo: 112, bar: 2 },
            row('darbuka-ka', '-oo-oo-o'), row('darbuka-tek', '---X--X-'), row('darbuka-dum', 'X-------')),
        groove('ayyub', 'Ayyub', { tempo: 108, bar: 2 },
            row('tambourine', '----x---'), row('darbuka-ka', '---x----'), row('darbuka-tek', '------X-'), row('darbuka-dum', 'X---X---')),
        groove('samai', 'Samai thaqil, 10/8', { tempo: 168, beats: 10, grid: 1, groups: [3, 2, 2, 3] },
            row('tambourine-shake', 'xoooxoooxo'), row('darbuka-ka', '-oo-x---xx'), row('darbuka-tek', '---X---X--'), row('darbuka-dum', 'X----XX---')),
        groove('nine-eight', '9/8, 2+2+2+3', { tempo: 232, beats: 9, grid: 1, groups: [2, 2, 2, 3] },
            row('tambourine-shake', 'xoxoxoxoo'), row('darbuka-ka', '-o-o-o-oo'), row('darbuka-tek', '--X---XXX'), row('darbuka-dum', 'X---X----')),
        groove('seven-eight', '7/8, 2+2+3', { tempo: 236, beats: 14, bar: 7, grid: 1, groups: [2, 2, 3] },
            row('tambourine-shake', 'xoxoxoo'), row('darbuka-tek', '--x-X-x --x-Xxx'), row('frame-drum', 'X---X-- X---X--')),
        groove('eleven-eight', '11/8, 2+2+3+2+2', { tempo: 236, beats: 11, grid: 1, groups: [2, 2, 3, 2, 2] },
            row('tambourine-shake', 'xoxoxooxoxo'), row('darbuka-tek', '--x---x--x-'), row('frame-drum', 'X---X--X---')),
    ],
    'India': [
        // The hand claps mark the divisions of the cycle; the empty one is left out.
        groove('tintal', 'Tintal, 16 beats', { tempo: 152, beats: 16, bar: 16, grid: 1, groups: [4, 4, 4, 4] },
            row('clap', 'x---x-------x---', { gain: 0.6 }), row('tabla-na', 'X--XX--XX--XX--X'), row('tabla-tin', '-XX--XX--XX--XX-'), row('tabla-ge', 'XXXXXXXXX----XXX')),
        groove('keherwa', 'Keherwa, 8 beats', { tempo: 212, beats: 8, bar: 8, grid: 1, groups: [4, 4] },
            row('tabla-na', 'X-X-X--X'), row('tabla-tin', '------X-'), row('tabla-ti', '---X----'), row('tabla-ka', '-----X--'), row('tabla-ge', 'XX----X-')),
        groove('rupak', 'Rupak, 7 beats', { tempo: 150, beats: 7, grid: 1, groups: [3, 2, 2] },
            row('tabla-na', '--X-X-X'), row('tabla-tin', 'XX-X-X-'), row('tabla-ge', '---X-X-')),
        groove('dadra', 'Dadra, 6 beats', { tempo: 190, beats: 6, grid: 1, groups: [3, 3] },
            row('tabla-na', 'X-XX-X'), row('tabla-tin', '-X--X-'), row('tabla-ge', 'XX-X--')),
    ],
    'Hands and objects': [
        // The twelve-beat cycle of flamenco, from its twelfth beat.
        groove('compas', 'Flamenco, 12 beats', { tempo: 208, beats: 12, grid: 2, groups: [3, 3, 2, 2, 2] },
            row('claps', 'X-----X-----X---X---X---'), row('clap', '--x-x---x-x---x---x---x-'), row('cajon-slap', '---------o---o---x---o-o', { gain: 0.8 }), row('cajon', 'X-----X-----X---X---X---', { gain: 0.8 })),
        groove('mouth', 'Mouth', { tempo: 94, swing: 0.55 },
            row('mouth-hat', '--x---xx--x---x-'), row('mouth-open', '----------------', { extra: [[3.75, 0.5]] }), row('mouth-snare', '----X-------X---'), row('mouth-rim', '-----------x----'), row('mouth-kick', 'X-----X---X-----')),
        groove('kitchen', 'Kitchen', { tempo: 100, swing: 0.55 },
            row('tumbler', 'x-xox-xox-xox-xo'), row('bottle', '------X----X----'), row('spoon', 'X--X--X---X-X---'), row('tin', '----X-------X---'), row('bucket', 'X-------X-X-----')),
        groove('processional', 'Big drums', { tempo: 92, grid: 4 },
            row('anvil', '--------X-------'), row('block-low', 'X--X--X--X--X-X-'), row('tom-low', '----x-xx----xxxx'), row('taiko', 'X-----X-X-------')),
    ],
    'Your own': [
        groove('empty', 'Empty', { tempo: 100 }, row('hat', '-'), row('snare', '-'), row('kick', '-')),
    ],
};

/** Every pattern, in menu order, with its `group`. */
export const GROOVES = Object.entries(GROUPS).flatMap(([group, grooves]) => grooves.map(g => ({ ...g, group })));

/** A copy to edit. */
export const cloneGroove = groove => ({ ...groove, rows: groove.rows.map(r => ({ ...r, hits: r.hits.map(hit => ({ ...hit })) })) });

/** How far before the first beat a hit may be, in beats of a pattern: half a step, no more than a quarter of a beat. */
export const earliest = ({ grid }) => -Math.min(0.25, 0.5 / grid);

/** The line of a grid of `grid` steps a beat that is nearest to `at`, within a loop of `beats`. */
export const nearestLine = (at, grid, beats) => Math.max(0, Math.min(Math.ceil(beats * grid - 1e-6) - 1, Math.round(at * grid))) / grid;

/** The pattern's hits for a NoteLoop at `tempo`, each where its row's offset puts it. */
export function grooveNotes(groove, tempo) {
    return groove.rows.flatMap(({ sound, gain, offset, hits }) => {
        const { midi } = findPercussion(sound), moved = offset * tempo / 60;
        return hits.map(({ at, v }) => {
            const beat = at + moved;
            // Past the end, a hit opens the loop from its second pass on.
            const wrapped = beat >= groove.beats;
            return { midi, at: wrapped ? beat - groove.beats : beat, beats: 0.05, velocity: v * gain, wrapped };
        });
    }).filter(({ velocity }) => velocity > 0);
}

/**
 * The drums under the city pop bass lines of the Bass Lines page (CITY_LINES in chords.js): sixteenths with ghost
 * notes on the snare, and a bass drum that leaves out beat 3. Its last hit comes with the next chord, a sixteenth early.
 */
export const CITY_GROOVE = groove('city-sixteen', 'City pop', { tempo: 100, beats: 8, bar: 4 },
    row('hat', 'XoxoXoxoXoxoXoxo', { gain: 0.7 }), row('snare-tight', '----X--o-o--X--o', { gain: 0.8 }), row('kick', 'X-----X---X----- X-----X---X----x'));

/**
 * What the drummers and percussionists of a style play under the backings of Rhythm Patterns
 * (STYLE_PROGRESSIONS in chords.js), by the backing's id: closer to records than the four-drum
 * patterns of rhythm.js, with the style's own instruments, lighter and stronger hits, small
 * leans off the beat, and here and there a fill. palettes.js puts a band around them.
 */
export const STYLE_GROOVES = {
    funk: groove('funk', 'Funk', { tempo: 96, beats: 8, bar: 4 },
        row('hat', 'XoxoXoxoXoxoXo-o', { gain: 0.75 }), row('hat-open', '--------------X-', { gain: 0.6 }), row('conga', '---x--x----x-x--', { gain: 0.52 }),
        row('snare-tight', '----X--o-o--X--o ----X--o-o-oX--o', { late: 8, gain: 0.75 }), row('kick', 'X-X-------X--x-- X--x------X-----')),
    // Bass drum and stick on the rim together on 2 and 4, as the first ska drummers played it.
    ska: groove('ska', 'Ska', { tempo: 160, beats: 16, bar: 4, grid: 2 },
        row('hat', 'oXoXoXoX'), row('side-stick', '--X---X- --X---X- --X---X- --X-----'), row('snare', '-------- -------- -------- ----x-XX'), row('kick', '--X---X-')),
    // Son clave with the timbales' shell and the conga's heel, toe, slap, and open tones.
    salsa: groove('salsa', 'Salsa', { tempo: 150, grid: 2, beats: 8, bar: 4 },
        row('claves', 'X--X--X- --X-X---'), row('cascara', 'X-x-Xx-X x-Xx-X-x'), row('conga-slap', '--X-----'), row('conga-touch', 'xo-oxo--'), row('conga', '------XX')),
    // Two machine snares share the 3+3+2, one high and one low.
    reggaeton: groove('reggaeton', 'Reggaeton', { tempo: 95, beats: 8, bar: 4 },
        row('e-hat', 'x-o-x-o-x-o-x-o-'), row('e-snare-thin', '---X-------X----'), row('e-snare', '------X-------X-'), row('e-tom', '---------------- -------------x-x', { gain: 0.7 }), row('e-kick', 'X---X---X---X---')),
    trap: groove('trap', 'Trap', { tempo: 140, beats: 8, bar: 4 },
        row('e-hat', 'X-x-X-x-X-x----- X-x-X---X-x-X-x-', { extra: [[2.75, 0.5], [3, 1], [3.1667, 0.5], [3.3333, 0.6], [3.5, 0.9], [3.625, 0.45], [3.75, 0.6], [3.875, 0.75], [5.5, 0.9], [5.6667, 0.5], [5.8333, 0.7]] }),
        row('e-hat-open', '---------------- --------------x-', { gain: 0.7 }), row('e-clap', '--------X-------'), row('e-rim', '-----------x---- ---x-------x--x-', { gain: 0.8 }), row('e-kick', 'X---------X----- X-----X---X-----')),
};

const FINE = 24;    // steps in a beat of a pattern made from a groove: sixteenths, triplets, and rolls all fall on one

/**
 * A groove as a pattern of rhythm.js, for players that take one (a progression's `drums`), on the
 * notes of the `percussion` instrument; hits off its steps keep their time. `gain` is for all of it.
 */
export function groovePattern(groove, gain = 1) {
    return {
        id: groove.id, label: groove.label, tempo: groove.tempo, stepsPerBeat: FINE,
        groups: Array(groove.beats / groove.bar).fill(groove.groups).flat().map(beats => beats * FINE), beatsPerBar: groove.groups.length,
        tracks: groove.rows.map(r => {
            const { id, label, midi } = findPercussion(r.sound), size = groove.beats * FINE;
            const steps = Array(size).fill(0), offsets = Array(size).fill(0);
            for (const { at, v } of r.hits) {
                const step = Math.max(0, Math.min(size - 1, Math.round(at * FINE)));
                steps[step] = v;
                offsets[step] = (at - step / FINE) * 60 / groove.tempo;
            }
            return { id, label, midi, steps, offsets, offset: r.offset, gain: gain * r.gain };
        }),
    };
}
