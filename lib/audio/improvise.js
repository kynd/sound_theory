/**
 * An improvised line put together at random from a few simple techniques: arpeggios,
 * scale steps, triplets, off-beat quarter notes, held guide tones, chromatic approaches,
 * and enclosures. It only keeps each choice within the rules (which notes belong to the
 * chord, how far a line may jump, how long a phrase is) and picks the rest by weighted
 * dice; it has no idea of a melody and does not learn from anything.
 *
 * Pure arithmetic: no Tone and no DOM. Time is counted in ticks, six to a beat, so eighths
 * (3) and triplets (2) add up exactly.
 */

const BEAT = 6, EIGHTH = 3, TRIPLET = 2;
const LOW = 60, HIGH = 79;      // the line turns back at C4 and G5
const REACH = 5;                // the farthest a landing note may be from the note before, in semitones

const chance = p => Math.random() < p;
const pick = list => list[Math.floor(Math.random() * list.length)];

/** One of `[[value, weight], …]`, by weight. */
function weighted(options) {
    let at = Math.random() * options.reduce((sum, [, w]) => sum + w, 0);
    return (options.find(([, w]) => (at -= w) < 0) ?? options.at(-1))[0];
}

const pc = midi => ((midi % 12) + 12) % 12;

/** The nearest note above (`by` 1) or below (-1) `midi` that is in `pcs`. */
function neighbor(midi, by, pcs) {
    do midi += by; while (!pcs.includes(pc(midi)));
    return midi;
}

/** How a stretch between two landings can be filled, with how often each is picked. */
const IDEAS = [['steps', 5], ['arpeggio', 4], ['triplet', 2.5], ['offbeat', 1.5], ['guide', 0.7], ['breath', 0.4]];
/** How the line can lead into a landing. */
const APPROACHES = [['enclosure', 4], ['chromatic', 2], ['steps', 1.5], ['triplet', 1.5]];
/**
 * How a phrase can end: a note held after an enclosure, two quick eighths dropping to a
 * short last note off the beat (the "be-bop" the style is said to be named after), or a
 * note held after a triplet turning around it.
 */
const ENDINGS = [['held', 3], ['bebop', 4], ['turn', 2]];
const ECHO = 1 / 3;             // how often a phrase ends the way the one before it did
const CELL_IDEA = ['cell', 4];  // beside IDEAS, over a chord with `cells`
const CELL_OPENS = 0.35;        // how often such a chord starts with a cell on its landing note
const CELL_CLOSES = 0.7;        // and the last chord of a loop, whose cell ends the phrase
const LOOP_EARLY = 0.4;         // how often a pass of a loop starts half a beat early

/**
 * A line over `chords` (`[{ beats, tones, guides, scale }]`, the last three as pitch
 * classes: the chord's notes, its 3rd and 7th, and its scale), as a melody
 * (`[{ midi, beats, gate? }]`, `midi` null for a rest).
 *
 * Each chord gets a landing note on its first beat, or half a beat early and held over the
 * bar line (an anticipation): most often its 3rd or 7th, and always near the note before.
 * The beats after it are filled with IDEAS, and the last beat leads to the next landing
 * with one of the APPROACHES. Every three to five bars the phrase ends with one of the
 * ENDINGS, aimed at the 3rd or 7th, sometimes echoing the ending before it, and takes a
 * breath of a beat or a beat and a half. The next phrase then starts on its chord's first
 * beat, or with a pickup into the second. A chord is a bar of four beats, or half of one (a
 * phrase never ends in those); one that lasts longer is given bar by bar. `low` and `high` are where the line turns back
 * (approach notes may go a little past them), and `floor` the lowest note it may have at all,
 * to leave room for chords under it. The last chord may be a bar with two: `then` is the one
 * that takes over on its third beat, where the phrase ends.
 *
 * A chord may also have `cells`: short written figures (MIDI notes in eighths, played in
 * whichever octave is near) that the line works in, on a beat, when they fit: from the
 * landing note, up to six notes, or among the ideas after it, up to four. `include` is a pitch
 * class every line must have (the note a bebop scale adds, say).
 */
export function improviseLine(chords, range = {}) {
    return withDynamics(improviseAbove(chords, range).line);
}

/**
 * The same for a short progression played over and over as one phrase: a function that
 * returns a new line each time it is called, one for each pass. The phrase ends as it
 * arrives at the last chord, with one or two notes, and the rest of that chord is a rest.
 * Sometimes (LOOP_EARLY) the first note of the next pass comes half a beat early, at the
 * end of that rest: it has `tie`, the beats it is held past the end, and the next pass
 * starts with a rest as long as that. `range` as in improviseLine.
 */
export function improviseLoop(chords, range = {}) {
    let from = {};
    return () => {
        const { line, last, held } = improviseAbove(chords, { loop: true, ...range, ...from });
        // A first note held over from the pass before has had its accent already.
        const begun = from.held > 0;
        from = { last, held };
        return withDynamics(line, { begun });
    };
}

/**
 * A melody (`[{ midi, beats }]`, rests included) with a loudness (`velocity`) for each note, as a
 * player would lean on some and pass over others. A rest of a beat or more parts two phrases.
 * Each starts strongly, or now and then softly, swells a little toward its middle, and ends
 * strongly or fades. Jumps, the highest note, and long notes get a light accent, notes inside a
 * triplet less, and every note a little chance. With `begun` the first phrase is already under way.
 */
export function withDynamics(melody, { begun = false } = {}) {
    const phrases = [[]];
    melody.forEach((note, i) => {
        if (note.midi !== null) phrases.at(-1).push(i);
        else if (note.beats > 1 - 1e-6 && phrases.at(-1).length) phrases.push([]);
    });
    const velocity = new Map();
    phrases.filter(phrase => phrase.length).forEach((phrase, p) => {
        const first = begun && p === 0 ? 0 : chance(0.7) ? 0.13 : -0.07;
        const last = phrase.length < 3 ? 0 : chance(0.5) ? 0.1 : -0.15;
        const top = Math.max(...phrase.map(i => melody[i].midi));
        let topped = false;
        phrase.forEach((i, k) => {
            const { midi, beats } = melody[i], leap = k ? Math.abs(midi - melody[phrase[k - 1]].midi) : 0;
            let v = 0.7 + 0.06 * Math.sin(Math.PI * k / Math.max(1, phrase.length - 1)) + (Math.random() + Math.random() - 1) * 0.07;
            if (k === 0) v += first;
            else if (k === phrase.length - 1) v += last;
            else if (last < 0 && k === phrase.length - 2) v += last / 2;
            if (leap >= 5) v += 0.08;
            if (midi === top && !topped && k > 0) { v += 0.05; topped = true; }
            if (beats >= 1) v += 0.04;
            else if (beats < 0.4) v -= 0.04;
            velocity.set(i, Math.round(Math.min(1, Math.max(0.45, v)) * 100) / 100);
        });
    });
    return melody.map((note, i) => (velocity.has(i) ? { ...note, velocity: velocity.get(i) } : note));
}

/** `improvise`, rolled again until no note is below `floor` and one is `include`, if given (most lines pass the first time). */
function improviseAbove(chords, { floor = 0, include = null, ...options }) {
    let pass;
    for (let i = 0; i < 1000; i++) {
        pass = improvise(chords, options);
        if (pass.line.every(({ midi }) => midi === null || midi >= floor)
            && (include === null || pass.line.some(({ midi }) => midi !== null && pc(midi) === include))) break;
    }
    return pass;
}

/**
 * A line for improviseLine, or with `loop` one pass for improviseLoop, which starts near
 * the `last` note of the pass before, or with its last note still `held` (ticks). Returns
 * `{ line, last, held }`, the latter two for the next pass.
 */
function improvise(chords, { loop = false, low = LOW, high = HIGH, last = low + pick([4, 7, 11]), held = 0 } = {}) {
    const line = [];
    let way = 1, time = 0;

    const add = (midi, ticks, how = {}) => {
        line.push({ midi, beats: ticks / BEAT, ...how });
        time += ticks;
        if (midi !== null) last = midi;
    };
    /** Turns the line around at the edges of its range, and now and then in between. */
    const steer = () => {
        if (last >= high - 4) way = -1;
        else if (last <= low + 4) way = 1;
        else if (chance(0.22)) way = -way;
    };
    /** A landing note in `chord` within reach of the last note (or the nearest past it), but not that note again. */
    const landing = chord => {
        // From inside the range, if the last note strayed out of it.
        const near = [], from = Math.min(high, Math.max(low, last));
        for (let reach = REACH; !near.length; reach++) {
            for (let m = Math.max(low, from - reach); m <= Math.min(high, from + reach); m++) {
                if (m !== last && chord.tones.includes(pc(m))) near.push([m, chord.guides.includes(pc(m)) ? 4 : 1]);
            }
        }
        return weighted(near);
    };

    /** One of the `chord`'s cells of up to `most` notes, in an octave within reach of the last note, or null. None comes twice in a line. */
    const used = new Set();
    const cellNear = (chord, most) => {
        const near = (chord.cells ?? []).filter(cell => cell.length <= most && !used.has(cell)).flatMap(cell =>
            [-24, -12, 0, 12, 24].map(octave => ({ cell, notes: cell.map(midi => midi + octave) })))
            .filter(({ notes }) => notes[0] !== last && Math.abs(notes[0] - last) <= REACH
                && notes.every(midi => midi >= low - 2 && midi <= high + 2));
        if (!near.length) return null;
        const { cell, notes } = pick(near);
        used.add(cell);
        return notes;
    };
    /** The first note of `chord`: a landing note, or now and then the start of a cell, which is left in `cell`. */
    let cell = null;
    const open = (chord, odds = CELL_OPENS, most = 6) => {
        cell = chord.cells && chance(odds) ? cellNear(chord, most) : null;
        return cell ? cell[0] : landing(chord);
    };

    /** Fills the ticks from here to `end` with ideas over `chord`. */
    const fill = (chord, end) => {
        while (time < end) {
            steer();
            const left = end - time;
            // Between beats, one note brings the line back onto the beat.
            if (time % BEAT) { add(neighbor(last, way, chord.scale), EIGHTH); continue; }
            if (left < BEAT) { add(neighbor(last, way, chord.tones), left); continue; }
            const idea = weighted([...IDEAS, ...(chord.cells ? [CELL_IDEA] : [])]
                .filter(([name]) => !['offbeat', 'cell'].includes(name) || left >= 2 * BEAT));
            if (idea === 'cell') {
                // None within reach: another idea instead.
                cellNear(chord, 4)?.forEach(midi => add(midi, EIGHTH));
            } else if (idea === 'steps') {
                // A chord tone on the beat, a scale step after it.
                add(neighbor(last, way, chord.tones), EIGHTH);
                add(neighbor(last, way, chord.scale), EIGHTH);
            } else if (idea === 'arpeggio') {
                add(neighbor(last, way, chord.tones), EIGHTH);
                add(neighbor(last, way, chord.tones), EIGHTH);
            } else if (idea === 'triplet') {
                const notes = pick([chord.tones, chord.scale]);
                for (let i = 0; i < 3; i++) add(neighbor(last, way, notes), TRIPLET);
            } else if (idea === 'offbeat') {
                // Short, long, short: the long note starts between two beats.
                add(neighbor(last, way, chord.tones), EIGHTH);
                add(neighbor(last, way, chord.tones), BEAT);
                add(neighbor(last, -way, chord.scale), EIGHTH);
            } else if (idea === 'guide') {
                add(neighbor(last, way, chord.guides), BEAT);
            } else {
                add(null, EIGHTH);
                add(neighbor(last, way, chord.tones), EIGHTH);
            }
        }
    };

    /** Leads into `target`, a note of `chord`, in the ticks from here to `end` (a beat, or half), as `kind` if given. */
    const approach = (chord, target, end, kind) => {
        const above = neighbor(target, 1, chord.scale), below = target - 1;
        if (end - time < BEAT) { add(last === below ? above : below, end - time); return; }
        // From whichever side the line comes from.
        const side = last > target ? 1 : -1;
        kind ??= weighted(APPROACHES.filter(([name]) => name !== 'triplet' || time % BEAT === 0));
        let notes;
        if (kind === 'enclosure') notes = side > 0 ? [above, below] : [below, above];
        else if (kind === 'chromatic') notes = [target + 2 * side, target + side];
        else if (kind === 'steps') {
            const near = neighbor(target, side, chord.scale);
            notes = [neighbor(near, side, chord.scale), near];
        } else if (kind === 'turn') {
            notes = last === above ? [below, target, above] : [above, target, below];
        } else notes = [neighbor(above, 1, chord.scale), above, below];
        // Not the same note twice in a row: come from the other side instead.
        if (notes[0] === last) notes = notes.length === 2 && kind === 'enclosure' ? [notes[1], notes[0]] : [target - 2 * side, target - side];
        const ticks = (end - time) / notes.length;
        notes.forEach(midi => add(midi, ticks));
    };

    /** The note of pitch class `at` nearest the last one, inside the range. */
    const nearest = at => {
        const up = last + pc(at - last), down = up - 12;
        return down < low || (up <= high && up - last <= last - down) ? up : down;
    };
    /** Ends the phrase in `chord`, which starts at `start`: the ending's shape is returned, to echo. */
    const finish = (chord, start, echo) => {
        const shape = echo ?? {
            kind: weighted(ENDINGS), guide: pick([0, 1]),
            // It lands on beat 3, or now and then on 4.
            beat: chance(0.8) ? 2 : 3,
            hold: pick([BEAT, BEAT + EIGHTH]), drop: pick([1, 1, 2]),
        };
        const at = start + shape.beat * BEAT, under = chord.then ?? chord;
        fill(chord, at - BEAT);
        const target = nearest(under.guides[shape.guide]);
        approach(under, target, at, shape.kind === 'turn' ? 'turn' : 'enclosure');
        if (shape.kind === 'bebop') {
            add(target, EIGHTH);
            let drop = target;
            for (let i = 0; i === 0 || (i < shape.drop && drop > low); i++) drop = neighbor(drop, -1, under.tones);
            add(drop, EIGHTH, { gate: 0.5 });
        } else {
            // From beat 4 there is room for one beat only.
            add(target, shape.beat === 3 ? BEAT : shape.hold);
        }
        return shape;
    };
    /**
     * Ends a pass of a loop on its arrival at the last `chord`, up to `end`: the landing
     * alone, held (as it already is if it came `early`), or short with a drop to a second,
     * shorter note. Or a cell from the landing on, its last note held if it falls on a beat
     * and short if not. Then a rest, up to the first note of the next pass if that comes early.
     */
    const arrive = (chord, end, early) => {
        if (cell) {
            if (!early) add(target, EIGHTH);
            cell.slice(1, -1).forEach(midi => add(midi, EIGHTH));
            if (time % BEAT) add(cell.at(-1), EIGHTH, { gate: 0.5 });
            else add(cell.at(-1), pick([BEAT, BEAT + EIGHTH]));
        } else if (!early && chance(0.5)) add(target, pick([BEAT, BEAT + EIGHTH, 2 * BEAT]));
        else if (!early) {
            add(target, EIGHTH);
            add(neighbor(target, -1, chord.tones), EIGHTH, { gate: 0.5 });
        }
        held = chance(LOOP_EARLY) ? pick([EIGHTH, BEAT, BEAT]) : 0;
        add(null, end - time - (held ? EIGHTH : 0));
        if (held) add(landing(chords[0]), EIGHTH, { tie: held / BEAT });
    };

    const phraseLength = () => 3 + Math.floor(Math.random() * 3);
    let start = 0, phrase = phraseLength(), ending = null;
    // A pickup takes the first beat, and leaves room for a short cell only.
    const pickup = !held && chance(0.6);
    let target = held ? landing(chords[0]) : open(chords[0], CELL_OPENS, pickup ? 4 : 6), early = held > 0;
    if (early) add(null, held);
    else if (pickup) { add(null, EIGHTH); approach(chords[0], target, BEAT); }
    chords.forEach((chord, i) => {
        const end = start + chord.beats * BEAT, next = chords[i + 1];
        phrase -= chord.beats / 4;
        if (loop && !next) { arrive(chord, end, early); return; }
        if (cell) {
            // The cell from its landing on, whose first note may have come early.
            cell.slice(early ? 1 : 0).forEach(midi => add(midi, EIGHTH));
            cell = null;
            early = true;
        }
        // The landing, unless it came early and is still held.
        // It leaves a beat before the next one, which half a bar has only after a short note.
        if (!early) {
            add(target, weighted([[EIGHTH, 5], [BEAT, 1], [BEAT + EIGHTH, 1]]
                .filter(([ticks]) => ticks === EIGHTH || time + ticks <= end - BEAT)));
        }

        // A phrase is never one chord long, so the last two chords belong together.
        if (!next || (phrase <= 0 && chords[i + 2] && chord.beats >= 4)) {
            ending = finish(chord, start, ending && chance(ECHO) ? ending : null);
            if (!next) {
                if (end > time) add(null, end - time);
                return;
            }
            early = false;
            phrase = phraseLength();
            const breath = end - time;
            if (breath >= BEAT && chance(0.4)) {
                // Straight in on the first beat.
                add(null, breath);
                target = open(next);
            } else {
                // Past the bar line: an off-beat pickup into the second beat, or right on it.
                const pickup = breath > 0;
                add(null, breath + (pickup ? EIGHTH : BEAT));
                target = landing(next);
                if (pickup) approach(next, target, end + BEAT);
            }
        } else {
            early = time <= end - BEAT && chance(0.35);
            const at = early ? end - EIGHTH : end;
            fill(chord, at - BEAT);
            target = open(next, loop && !chords[i + 2] ? CELL_CLOSES : CELL_OPENS);
            // In a loop, from the scale of the chord it is still over (the altered notes of
            // a V, down to its last beat).
            approach(loop ? chord : next, target, at);
            if (early) add(target, EIGHTH + (cell ? EIGHTH : pick([EIGHTH, BEAT, BEAT])));
        }
        start = end;
    });
    return { line, last, held };
}
