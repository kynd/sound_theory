import { besselJ } from './vibration.js';

/**
 * Frequency modulation as a sum of steady sine waves: a carrier at `c` bent by a modulator
 * at `m` with an index `I` equals a set of partials at c + n·m, for every whole n, with the
 * strengths J_n(I) (Bessel functions). Numbers only.
 */

/** The carrier and `pairs` sidebands on each side of it, from the middle out: `{ n, amplitude }`. */
export function sidebands(index, pairs) {
    const list = [{ n: 0, amplitude: besselJ(0, index) }];
    for (let n = 1; n <= pairs; n++) {
        const amplitude = besselJ(n, index);
        list.push({ n, amplitude }, { n: -n, amplitude: n % 2 ? -amplitude : amplitude });
    }
    return list;
}

/** Sidebands on each side that matter at this index: past them the rest is under 1%. */
export function sidebandPairs(index) {
    let n = Math.ceil(index) + 1;
    while (Math.abs(besselJ(n, index)) > 0.01) n++;
    return n;
}

/**
 * The partials heard, by frequency: `{ frequency, amplitude }`, lowest first. A sideband
 * below zero sounds at the same distance above it, upside down, and adds to or cancels a
 * partial already there.
 */
export function fmSpectrum(carrier, modulator, index) {
    const heard = new Map();
    for (const { n, amplitude } of sidebands(index, sidebandPairs(index))) {
        const f = carrier + n * modulator;
        const key = Math.round(Math.abs(f) * 100) / 100;
        if (key === 0) continue;   // a sine at 0 Hz is silent
        heard.set(key, (heard.get(key) ?? 0) + Math.sign(f) * amplitude);
    }
    return [...heard].map(([frequency, amplitude]) => ({ frequency, amplitude: Math.abs(amplitude) }))
        .sort((a, b) => a.frequency - b.frequency);
}
