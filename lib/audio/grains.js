/**
 * Grains of sound, after Dennis Gabor (1946), and the spectrogram. Numbers only: play a
 * rendered signal with `BufferPlayer`.
 *
 * A grain is a sine wave under a bell-shaped (Gaussian) envelope. `length` is the time the
 * grain takes up, two standard deviations of its energy on either side of the middle; its
 * `width` in frequency is measured the same way. Their product is always 4/π, the least
 * that any sound can have.
 */

/** How wide a band of frequencies, in Hz, a grain of `length` seconds takes up. */
export function grainWidth(length) {
    return 4 / (Math.PI * length);
}

/** Adds a grain centered on `time` to a signal, wrapping around its ends. */
export function addGrain(signal, sampleRate, { time, frequency, length, amplitude = 1 }) {
    // `length` is four deviations of the energy; the envelope's own is √2 wider.
    const spread = (Math.SQRT2 * length) / 4;
    const reach = Math.ceil(3.5 * spread * sampleRate), middle = Math.round(time * sampleRate);
    const n = signal.length, turn = (2 * Math.PI * frequency) / sampleRate;
    for (let i = -reach; i <= reach; i++) {
        const t = i / sampleRate / spread;
        signal[(((middle + i) % n) + n) % n] += amplitude * Math.exp(-0.5 * t * t) * Math.cos(turn * i);
    }
}

/**
 * A loop of `seconds` with a list of grains in it, at a common scale. Louder than `peak`
 * together, they are turned down to it.
 */
export function renderGrains(grains, { seconds, sampleRate = 48000, amplitude = 0.35, peak = 0.8 } = {}) {
    const out = new Float32Array(Math.round(seconds * sampleRate));
    for (const grain of grains) addGrain(out, sampleRate, { ...grain, amplitude });
    let max = 0;
    for (const v of out) max = Math.max(max, Math.abs(v));
    if (max > peak) for (let i = 0; i < out.length; i++) out[i] *= peak / max;
    return out;
}

/** In-place FFT of a power-of-two length. */
function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= n; len <<= 1) {
        const a = (-2 * Math.PI) / len;
        for (let k = 0; k < len / 2; k++) {
            const c = Math.cos(a * k), s = Math.sin(a * k);
            for (let i = k; i < n; i += len) {
                const j = i + len / 2;
                const x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c;
                re[j] = re[i] - x; im[j] = im[i] - y;
                re[i] += x; im[i] += y;
            }
        }
    }
}

/**
 * A spectrogram through a Gaussian window of `length` seconds (measured as a grain's):
 * `columns` moments across the signal by `rows` frequencies from 0 to `maxFrequency`, lowest
 * first, column by column, scaled to a largest value of 1.
 */
export function spectrogram(signal, sampleRate, { length, columns = 240, rows = 128, maxFrequency = 1000 }) {
    const spread = (Math.SQRT2 * length) / 4;
    const reach = Math.ceil(3 * spread * sampleRate);
    let size = 1024;
    while (size < 2 * reach || size < (2 * rows * sampleRate) / maxFrequency) size *= 2;
    const values = new Float32Array(columns * rows);
    const re = new Float64Array(size), im = new Float64Array(size);
    let max = 0;
    for (let c = 0; c < columns; c++) {
        re.fill(0); im.fill(0);
        const middle = Math.round(((c + 0.5) / columns) * signal.length);
        for (let i = -reach; i <= reach; i++) {
            if (middle + i < 0 || middle + i >= signal.length) continue;
            const t = i / sampleRate / spread;
            re[((i % size) + size) % size] = signal[middle + i] * Math.exp(-0.5 * t * t);
        }
        fft(re, im);
        for (let r = 0; r < rows; r++) {
            const bin = (((r + 0.5) / rows) * maxFrequency * size) / sampleRate, low = Math.floor(bin), t = bin - low;
            const size1 = Math.hypot(re[low], im[low]), size2 = Math.hypot(re[low + 1], im[low + 1]);
            const v = size1 + t * (size2 - size1);
            values[c * rows + r] = v;
            max = Math.max(max, v);
        }
    }
    if (max > 0) for (let i = 0; i < values.length; i++) values[i] /= max;
    return values;
}

/** A sound to look at through different windows: two close tones, and two close clicks. */
export function windowTestSignal(sampleRate, { seconds = 1.2, tones = [400, 440], clicks = [0.78, 0.82] } = {}) {
    const out = new Float32Array(Math.round(seconds * sampleRate));
    const from = 0.08, to = 0.6;
    for (let i = 0; i < out.length; i++) {
        const t = i / sampleRate;
        if (t < from || t > to) continue;
        const fade = Math.min(1, (t - from) / 0.03, (to - t) / 0.03);
        for (const f of tones) out[i] += 0.3 * fade * Math.sin(2 * Math.PI * f * t);
    }
    for (const at of clicks) {
        // A click with every frequency up to about 2 kHz, so it plays cleanly.
        const middle = Math.round(at * sampleRate), reach = Math.round(0.002 * sampleRate);
        for (let i = -reach; i <= reach; i++) out[middle + i] += 0.8 * Math.exp(-0.5 * (i / sampleRate / 0.00015) ** 2);
    }
    return out;
}
