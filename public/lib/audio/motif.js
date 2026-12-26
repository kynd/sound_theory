/**
 * An improvised line made from one short idea: a motif of one or two bars, stated, repeated,
 * moved, turned upside down, broken up, and brought back over chords. It keeps the motif's
 * rhythm and its steps up and down, and only decides where in the chord's scale to put them, so
 * that the notes that stand out belong to the chord. The opposite of improvise.js, which has no
 * idea to keep; mixLoop goes back and forth between the two, and freeLoop has only the latter.
 *
 * Pure arithmetic: no Tone and no DOM. Time is counted in eighth notes, eight to a bar.
 */

import { improviseLine, withDynamics } from './improvise.js';

const BAR = 8;
// A note of an eighth-note triplet (three to a beat) and of a quarter-note triplet (three to two).
const T = 2 / 3, Q = 4 / 3;

const pick = list => list[Math.floor(Math.random() * list.length)];
const chance = p => Math.random() < p;
const pc = midi => ((midi % 12) + 12) % 12;
const isTriplet = n => Math.abs(n.len - T) < 1e-6 || Math.abs(n.len - Q) < 1e-6;

/**
 * Rhythms for a motif, `[start, length]` in eighths. Most of their long notes start off the
 * beat. One that starts at -1 plays its downbeat an eighth early, tied over the barline, and one
 * at 7 does the same to the second bar. Each ends an eighth before its last barline, so that the
 * next can start early.
 */
const ONE_BAR = [
    [[-1, 2], [1, 1], [2, 1], [3, 3]],
    [[-1, 3], [3, 1], [4, 1], [5, 2]],
    [[1, 2], [3, 2], [5, 2]],
    [[0, 3], [3, 1], [5, 2]],
    [[0, 1], [3, 1], [4, 1], [5, 2]],
    [[1, 1], [2, 1], [3, 2], [5, 2]],
    [[0, T], [T, T], [2 * T, T], [2, 1], [3, 3]],
    [[1, 1], [2, T], [2 + T, T], [2 + 2 * T, T], [4, 1], [5, 2]],
    [[0, Q], [Q, Q], [2 * Q, Q], [5, 2]],
];
const TWO_BARS = [
    [[-1, 2], [1, 1], [2, 1], [3, 3], [7, 4], [11, 2]],
    [[0, 1], [1, 1], [3, 3], [7, 2], [9, 1], [10, 1], [11, 2]],
    [[0, 3], [3, 2], [5, 1], [7, 3], [11, 1], [12, 1]],
    [[1, 2], [3, 2], [5, 2], [7, 3], [10, T], [10 + T, T], [10 + 2 * T, T], [12, 1]],
    [[0, Q], [Q, Q], [2 * Q, Q], [4, 1], [5, 1], [7, 4], [11, 2]],
    [[1, 1], [2, T], [2 + T, T], [2 + 2 * T, T], [4, 1], [5, 1], [7, 3], [11, 2]],
];

/**
 * A new motif: `{ bars, notes: [{ at, len, step }] }`, the steps counted along a scale from the
 * first note. It moves mostly by step, with one leap (two in two bars), and changes direction, so
 * its shape can be recognized. A triplet runs one way. It spans `widest` steps at most.
 */
export function newMotif(bars = pick([1, 2]), widest = Infinity) {
    const rhythm = pick(bars === 2 ? TWO_BARS : ONE_BAR).map(([at, len]) => ({ at, len }));
    for (;;) {
        const leaps = Array.from({ length: bars }, () => 1 + Math.floor(Math.random() * (rhythm.length - 1)));
        let step = 0, way = 1;
        const notes = rhythm.map((n, i) => {
            if (i > 0) {
                const running = i > 1 && isTriplet(n) && isTriplet(rhythm[i - 1]);
                if (!running) way = pick([1, -1]);
                step += way * (leaps.includes(i) && !running ? pick([2, 3, 4]) : 1);
            }
            return { ...n, step };
        });
        const steps = notes.map(n => n.step), moves = steps.slice(1).map((s, i) => s - steps[i]);
        const range = Math.max(...steps) - Math.min(...steps);
        if (moves.some(m => m > 0) && moves.some(m => m < 0) && range >= 2 && range <= Math.min(widest, 5 + bars)) return { bars, notes };
    }
}

/** What can be done to a motif: each takes and returns its notes; `end` is where they must stop. */
const CHANGES = {
    same: notes => notes,
    inverted: notes => notes.map(n => ({ ...n, step: -n.step })),
    // The same rhythm, with the notes from last to first.
    backward: notes => notes.map((n, i) => ({ ...n, step: notes[notes.length - 1 - i].step })),
    // The last note goes somewhere else, and one more follows it.
    ending: (notes, end) => {
        const last = notes.at(-1), by = last.step > notes.at(-2).step ? -1 : 1;
        const turned = { ...last, len: 1, step: notes.at(-2).step + by };
        return [...notes.slice(0, -1), turned, { at: last.at + 1, len: Math.min(2, end - last.at - 1), step: turned.step + by }];
    },
    // Its first notes alone, over and over, a step higher each time. They come around every three
    // eighths, across the beat, or every four when they are triplets, which need the beat.
    fragment: notes => {
        const first = notes[0].at, every = notes.some(n => n.at < first + 3 && isTriplet(n)) ? 4 : 3;
        const head = notes.filter(n => n.at < first + every - 1e-6).slice(0, 4).map(n => ({ ...n, len: Math.min(n.len, first + every - n.at) }));
        return [0, 1, 2].flatMap(i => head.map(n => ({ ...n, at: n.at + i * every, step: n.step + i }))).filter(n => n.at + n.len < BAR - 1 + 1e-6);
    },
};

/**
 * The plan of eight bars: `steps`, for each the bar it starts in, the change, its name, and how
 * many scale steps from the place of the motif it aims for, and `space`, the bar left empty (or
 * null). It says the motif twice, develops it, climbs to its highest point with fragments, and
 * comes back to the motif. The empty bar comes after any of the steps but the first, or after a
 * two-bar motif, sometimes not at all.
 */
function plan(bars) {
    const moved = pick([['same', 'Moved up', 3], ['same', 'Moved down', -2]]);
    const turned = pick([['inverted', 'Upside down', 2], ['backward', 'Backward', 2]]);
    const full = bars === 2 && chance(0.4);
    // Each with how many bars it takes.
    const list = bars === 2
        ? [[2, 'same', 'Motif', 0], [2, ...pick([moved, turned, ['ending', 'New ending', 0]])],
            [1, 'fragment', 'Fragment', 3], ...(full ? [[1, 'fragment', 'Higher', 5]] : []), [2, 'same', 'Return', 0]]
        : [[1, 'same', 'Motif', 0], [1, 'same', 'Again', 0], [1, ...moved], [1, 'ending', 'New ending', 0],
            [1, ...turned], [1, 'fragment', 'Fragment', 5], [1, 'same', 'Return', 0]];
    const after = full ? -1 : pick(bars === 2 ? [0, 1, 2, 3] : [1, 2, 3, 4, 5, 6]);
    let bar = 0, space = null;
    const steps = list.map(([length, ...step], i) => {
        const at = bar;
        bar += length;
        if (i === after) space = bar++;
        return [at, ...step];
    });
    return { steps, space };
}

/** The chord at an eighth note counted from the first bar; a bar's second chord, `then`, comes in halfway. */
function chordAt(chords, eighth) {
    const bar = chords[Math.min(chords.length - 1, Math.floor(eighth / BAR + 1e-6))];
    return bar.then && eighth % BAR > BAR / 2 - 1e-6 ? bar.then : bar;
}

/**
 * Places a shape (`[{ at, len, step }]`) in `bar` of the `chords` (`{ tones, guides, scale }` as
 * pitch classes): the scale step to start from that puts its last note, and then its long notes
 * and those on the beat, on chord tones, near `aim` (MIDI), within `low` to `high`. A note an
 * eighth before a chord already belongs to it.
 */
function place(shape, chords, bar, aim, { low, high }) {
    const ladder = [];
    for (let m = low; m <= high; m++) if (chords[bar].scale.includes(pc(m))) ladder.push(m);
    let best = null;
    ladder.forEach((_, from) => {
        const notes = shape.map(({ at, len, step }) => {
            const chord = chordAt(chords, bar * BAR + at + 1);
            const plain = ladder[from + step];
            // Another chord may have another scale: a half step makes it fit.
            const midi = plain === undefined ? plain : [plain, plain - 1, plain + 1].find(m => chord.scale.includes(pc(m)));
            return { at, len, midi, chord };
        });
        if (notes.some(n => n.midi === undefined || n.midi < low || n.midi > high)) return;
        let score = -Math.abs(notes[0].midi - aim) * 0.6 + Math.random() * 0.5;
        notes.forEach((n, i) => {
            const last = i === notes.length - 1, weight = last ? 5 : n.len >= 2 ? 3 : n.at % 2 ? 0.5 : 1.5;
            if (!n.chord.tones.includes(pc(n.midi))) score -= weight;
            else if (last && n.chord.guides.includes(pc(n.midi))) score += 1;
            // Fitted to another scale, a step may shrink to nothing: the shape is lost there.
            if (i > 0 && n.midi === notes[i - 1].midi && shape[i].step !== shape[i - 1].step) score -= 2;
        });
        if (!best || score > best.score) best = { score, notes };
    });
    return best?.notes ?? [];
}

/**
 * Notes (`[{ start, end, midi, gate? }]` in eighths, in order) as a melody of notes and rests over
 * `length` eighths. The last may ring on past the end: it has `tie`, the beats it is held after it.
 */
function written(notes, length, begun) {
    const melody = [];
    let time = 0;
    const rest = until => { if (until > time + 1e-6) melody.push({ midi: null, beats: (until - time) / 2 }); };
    notes.forEach(({ start, end, midi, gate }) => {
        const stop = Math.min(end, length);
        rest(start);
        melody.push({ midi, beats: (stop - start) / 2, ...(gate ? { gate } : {}), ...(end > stop + 1e-6 ? { tie: (end - stop) / 2 } : {}) });
        time = stop;
    });
    rest(length);
    return withDynamics(melody, { begun });
}

/** Where a motif is said first: low enough to leave room for a climb. */
const homeFrom = low => low + 4 + Math.floor(Math.random() * 4);
/**
 * Eight bars made from one new motif, over eight `chords` (as improviseLine takes them, one bar
 * each): `{ melody, names }`, the melody as notes and rests in beats (`[{ midi, beats }]`), and
 * for each bar what was done to the motif in it. `bars` (1 or 2) sets the motif's length.
 */
export function developMotif(chords, { low = 63, high = 81, bars } = {}) {
    let steps, space, placed, tries = 0;
    do {
        const motif = newMotif(bars);
        ({ steps, space } = plan(motif.bars));
        const home = homeFrom(low);
        placed = steps.map(([bar, change, , up]) => place(CHANGES[change](motif.notes, motif.bars * BAR - 1), chords, bar, home + 1.7 * up, { low, high }));
        // Every step has its notes, and the highest is in the last fragment before the return.
        const tops = placed.map(notes => Math.max(...notes.map(n => n.midi)));
        if (placed.every(notes => notes.length) && tops.every(top => top <= tops.at(-2))) break;
    } while (++tries < 500);

    const names = chords.map(() => '…');
    steps.forEach(([bar, , name]) => { names[bar] = name; });
    if (space !== null) names[space] = 'Space';
    // Nothing comes before the first bar, so a downbeat played early is on the beat there.
    const notes = placed.flatMap((list, i) => list.map(({ at, len, midi }) =>
        ({ start: Math.max(0, steps[i][0] * BAR + at), end: steps[i][0] * BAR + at + len, midi })));
    return { melody: written(notes, chords.length * BAR, false), names };
}

/**
 * An endless line over `chords` (one bar each, or two in a bar, the second as `then`) played over and over, cut into passes: a function
 * that returns the next pass, `{ melody, names }` as developMotif. `next(ahead, last)` gives the
 * line piece by piece, `{ bars, name, notes: [{ at, len, midi, gate? }] }`: `ahead` is the chords
 * from the piece's first bar on, `last` the note before it. A piece may start in any bar and run
 * on into the next pass. One that starts early takes over from the end of the one before.
 */
function passes(chords, next) {
    const total = chords.length, length = total * BAR;
    // Counted from the start of the pass: where the next piece starts, and what is known already.
    let bar = 0, notes = [], names = [], begun = false;
    return () => {
        // Until a piece starts in the next pass, since its first note may come early, in this one.
        for (let start = -1; start < total;) {
            start = bar;
            const piece = next([...chords.slice(bar % total), ...chords, ...chords], notes.at(-1)?.midi);
            const added = piece.notes.map(({ at, len, midi, gate }) => ({ start: Math.max(0, bar * BAR + at), end: bar * BAR + at + len, midi, gate }));
            if (added.length) {
                const from = added[0].start;
                notes = notes.filter(n => n.start < from - 1e-6).map(n => ({ ...n, end: Math.min(n.end, from) }));
            }
            notes.push(...added);
            for (let i = 0; i < piece.bars; i++) names[bar + i] = i ? '…' : piece.name;
            bar += piece.bars;
        }
        const now = notes.filter(n => n.start < length - 1e-6);
        const pass = { melody: written(now, length, begun), names: names.slice(0, total) };
        begun = now.length > 0 && now.at(-1).end > length - 2;
        notes = notes.filter(n => n.start >= length - 1e-6).map(n => ({ ...n, start: n.start - length, end: n.end - length }));
        names = names.slice(total);
        bar -= total;
        return pass;
    };
}

/** A bar with nothing in it. */
const SPACE = { bars: 1, name: 'Space', notes: [] };
/** `bars` bars of phrases with no idea to keep (improvise.js). */
function freely(bars, ahead, last, { low, high }) {
    // improviseLine needs two bars: a phrase of one goes on toward the next chord, and is cut there.
    // A bar of two chords is two halves, except the last, which improviseLine ends in as a whole.
    const under = ahead.slice(0, Math.max(2, bars)).flatMap(({ then, ...chord }, i, all) =>
        (!then ? [chord] : i === all.length - 1 ? [{ ...chord, then }] : [{ ...chord, beats: 2 }, { ...then, beats: 2 }]));
    const notes = [];
    let at = 0;
    improviseLine(under, { low: low + 2, high: high - 2, floor: low, ...(last ? { last: Math.max(low + 2, Math.min(high - 2, last)) } : {}) })
        .forEach(({ midi, beats, gate }) => {
            const len = Math.min(2 * beats, bars * BAR - at);
            if (midi !== null && len > 1e-6) notes.push({ at, len, midi, gate });
            at += 2 * beats;
        });
    return { bars, name: 'Free', notes };
}

/**
 * Unrelated phrases of two to four bars, one after another, over `chords` played over and over:
 * a function that returns a new pass each time (see passes). Now and then a bar is left empty.
 */
export function freeLoop(chords, { low = 63, high = 81 } = {}) {
    let rested = true;
    return passes(chords, (ahead, last) => {
        rested = !rested && chance(0.2);
        return rested ? SPACE : freely(pick([2, 2, 3, 4]), ahead, last, { low, high });
    });
}

/**
 * Motifs and unrelated phrases in turn, as freeLoop. A motif is said again for two to four bars,
 * fitted to each chord, then come one to three bars of free phrases, then another motif, with
 * an empty bar here and there.
 */
export function mixLoop(chords, { low = 63, high = 81 } = {}) {
    // The motif being said, how many bars of it are left, and whether it was heard.
    let motif = null, home = 0, left = 0, said = false, rested = true, free = chance(0.5);
    // In a scale of few notes the same steps reach farther.
    const fewest = Math.min(...chords.flatMap(c => [c, c.then ?? c]).map(c => c.scale.length));
    const widest = Math.floor((high - low) * fewest / 12) - 1;
    return passes(chords, (ahead, last) => {
        // Less often between two times of the same motif.
        rested = !rested && chance(left > 0 ? 0.1 : 0.3);
        if (rested) return SPACE;
        if (left <= 0) {
            free = !free;
            if (free) return freely(pick([1, 2, 2, 3]), ahead, last, { low, high });
            motif = newMotif(undefined, widest);
            left = motif.bars === 2 ? 4 : pick([2, 3, 4, 4]);
            home = homeFrom(low);
            said = false;
        }
        left -= motif.bars;
        const name = said ? 'Again' : 'New motif';
        said = true;
        return { bars: motif.bars, name, notes: place(motif.notes, ahead, 0, home, { low, high }) };
    });
}
