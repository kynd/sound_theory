/**
 * Sensory roughness, after Plomp and Levelt (1965): two sine waves close in frequency beat
 * against each other, roughest at about a quarter of a critical band apart. The formula is
 * William Sethares's fit to their curve (1993). Numbers only.
 */

/** Roughness of two sine waves, each `{ frequency, amplitude }`. */
export function pairRoughness(f1, a1, f2, a2) {
    const low = Math.min(f1, f2), gap = Math.abs(f2 - f1);
    const s = 0.24 / (0.0207 * low + 18.96);   // the critical band widens with frequency
    return a1 * a2 * (Math.exp(-3.51 * s * gap) - Math.exp(-5.75 * s * gap));
}

/**
 * The partials of a tone on `frequency`: `count` of them, each 0.88 as strong as the last.
 * `octave` stretches them: 2 gives true harmonics, 2.1 puts the second partial at 2.1
 * times the first, and the others in proportion. `ratios`, a list of multiples, sets the
 * partials instead, for a bar or a bell (as many as it has, at most `count`).
 */
export function tonePartials(frequency, { count = 6, falloff = 0.88, octave = 2, ratios = null } = {}) {
    return Array.from({ length: Math.min(count, ratios?.length ?? count) }, (_, i) => ({
        frequency: frequency * (ratios ? ratios[i] : Math.pow(octave, Math.log2(i + 1))),
        amplitude: Math.pow(falloff, i),
    }));
}

/** Roughness between two tones, summed over every pair of partials, one from each. */
export function toneRoughness(a, b) {
    let sum = 0;
    for (const p of a) for (const q of b) sum += pairRoughness(p.frequency, p.amplitude, q.frequency, q.amplitude);
    return sum;
}

/** Roughness between a tone on `base` and the same tone moved up to each of `ratios`. */
export function roughnessCurve(base, ratios, timbre) {
    const low = tonePartials(base, timbre);
    return ratios.map(ratio => toneRoughness(low, tonePartials(base * ratio, timbre)));
}

/**
 * Roughness of every three-note chord on `base`: the middle note `x` semitones above it
 * and the top note `y` semitones above the middle, each from 0 to `span`, on a
 * `size` × `size` lattice, row by row.
 */
export function triadRoughness(base, { size = 121, span = 12, timbre } = {}) {
    const values = new Float32Array(size * size);
    const step = i => Math.pow(2, (i * span) / (size - 1) / 12);
    const low = tonePartials(base, timbre);
    // The outer interval depends only on the sum of the two, so it is worked out once.
    const outer = Array.from({ length: 2 * size - 1 }, (_, i) => toneRoughness(low, tonePartials(base * step(i), timbre)));
    for (let i = 0; i < size; i++) {
        const middle = tonePartials(base * step(i), timbre);
        for (let j = 0; j < size; j++) {
            values[j * size + i] = outer[i] + outer[i + j] + toneRoughness(middle, tonePartials(base * step(i + j), timbre));
        }
    }
    return values;
}
