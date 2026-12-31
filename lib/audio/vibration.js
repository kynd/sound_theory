/**
 * How flat things vibrate: the modes of a round drumhead and of a square plate, how a
 * plate answers a steady tone, and the sound of a set of modes ringing. Numbers only, no
 * audio nodes: play a rendered signal with `BufferPlayer`.
 */

/** The Bessel function J_n(x) for a whole number n, from its integral form. */
export function besselJ(n, x) {
    if (n < 0) return (n % 2 ? -1 : 1) * besselJ(-n, x);
    // The integrand is periodic, so an evenly spaced sum converges at once when it has
    // more points than the integrand has wiggles.
    const points = 2 * Math.ceil((n + Math.abs(x)) / 2) * 2 + 24;
    let sum = 0;
    for (let k = 0; k < points; k++) {
        const t = (2 * Math.PI * k) / points;
        sum += Math.cos(n * t - x * Math.sin(t));
    }
    return sum / points;
}

/** The first `count` positive zeros of J_n. */
export function besselZeros(n, count) {
    const zeros = [];
    let a = n + 0.5, fa = besselJ(n, a);
    while (zeros.length < count) {
        const b = a + 0.2, fb = besselJ(n, b);
        if (fa * fb < 0) {
            let lo = a, hi = b, flo = fa;
            for (let i = 0; i < 40; i++) {
                const mid = (lo + hi) / 2, f = besselJ(n, mid);
                if (f * flo > 0) { lo = mid; flo = f; } else hi = mid;
            }
            zeros.push((lo + hi) / 2);
        }
        a = b; fa = fb;
    }
    return zeros;
}

/**
 * The modes of a round drumhead of radius 1, held at its edge, from the lowest up:
 * `{ m, n, k, ratio, shape(r, angle) }`, with `m` nodal diameters and `n` nodal circles
 * (the edge included). `k` is the nth zero of J_m, and `ratio` the frequency over the
 * lowest mode's. Modes with diameters come in pairs, a cosine and a sine around the head.
 */
export function drumModes({ diameters = 8, circles = 5, maxRatio = Infinity } = {}) {
    const lowest = besselZeros(0, 1)[0];
    const modes = [];
    for (let m = 0; m <= diameters; m++) {
        besselZeros(m, circles).forEach((k, i) => {
            if (k / lowest > maxRatio) return;
            // Scaled so that the shape squared averages 1 over the head.
            const scale = (m ? Math.SQRT2 : 1) / Math.abs(besselJ(m + 1, k));
            for (const turn of m ? [0, 1] : [0]) {
                modes.push({
                    m, n: i + 1, k, ratio: k / lowest, sine: turn === 1,
                    shape: (r, angle) => scale * besselJ(m, k * r) * (turn ? Math.sin(m * angle) : Math.cos(m * angle)),
                });
            }
        });
    }
    return modes.sort((a, b) => a.k - b.k);
}

/** Eigenvalues and eigenvectors of a symmetric matrix (rows of arrays), by Jacobi rotations. */
function symmetricEigen(matrix) {
    const n = matrix.length;
    const a = matrix.map(row => Float64Array.from(row));
    const v = matrix.map((_, i) => Float64Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
    for (let sweep = 0; sweep < 60; sweep++) {
        let off = 0, on = 0;
        for (let i = 0; i < n; i++) { on += a[i][i] ** 2; for (let j = i + 1; j < n; j++) off += a[i][j] ** 2; }
        if (off < 1e-20 * on) break;
        for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
            if (a[p][q] === 0) continue;
            const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
            const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
            const c = 1 / Math.sqrt(t * t + 1), s = t * c;
            for (let i = 0; i < n; i++) {
                const x = a[i][p], y = a[i][q];
                a[i][p] = c * x - s * y; a[i][q] = s * x + c * y;
            }
            for (let i = 0; i < n; i++) {
                const x = a[p][i], y = a[q][i];
                a[p][i] = c * x - s * y; a[q][i] = s * x + c * y;
            }
            for (let i = 0; i < n; i++) {
                const x = v[i][p], y = v[i][q];
                v[i][p] = c * x - s * y; v[i][q] = s * x + c * y;
            }
        }
    }
    return Array.from({ length: n }, (_, j) => ({ value: a[j][j], vector: v.map(row => row[j]) }));
}

/** Legendre polynomials scaled to unit size on -1..1, with two derivatives, at x. */
function legendre(count, x) {
    const p = [1, x], d = [0, 1], dd = [0, 0];
    for (let n = 2; n < count; n++) {
        p[n] = ((2 * n - 1) * x * p[n - 1] - (n - 1) * p[n - 2]) / n;
        d[n] = d[n - 2] + (2 * n - 1) * p[n - 1];
        dd[n] = dd[n - 2] + (2 * n - 1) * d[n - 1];
    }
    const size = n => Math.sqrt(n + 0.5);
    return { p: p.map((v, n) => v * size(n)), d: d.map((v, n) => v * size(n)), dd: dd.map((v, n) => v * size(n)) };
}

/** Nodes and weights of Gauss's quadrature on -1..1. */
function gauss(count) {
    return Array.from({ length: count }, (_, i) => {
        let x = Math.cos((Math.PI * (i + 0.75)) / (count + 0.5)), slope = 1;
        for (let it = 0; it < 50; it++) {
            let a = 1, b = x;
            for (let n = 2; n <= count; n++) [a, b] = [b, ((2 * n - 1) * x * b - (n - 1) * a) / n];
            slope = (count * (x * b - a)) / (x * x - 1);
            const step = b / slope;
            x -= step;
            if (Math.abs(step) < 1e-15) break;
        }
        return { x, w: 2 / ((1 - x * x) * slope * slope) };
    });
}

/**
 * The modes of a thin square plate with nothing holding its edges, from the lowest up,
 * by Ritz's method (1909): each shape is a sum of products of polynomials in x and y, with
 * the weights that make the bending energy stationary. `poisson` is Poisson's ratio of the
 * material. Each mode is `{ ratio, values }`: the frequency over the lowest mode's, and
 * the shape on a `grid` × `grid` lattice over the plate, row by row, its square averaging 1.
 * The three motions of the plate as a whole (rising, tilting) are left out.
 */
export function plateModes({ grid = 81, order = 14, poisson = 0.33, maxRatio = 32 } = {}) {
    const nodes = gauss(order + 2).map(({ x, w }) => ({ w, ...legendre(order, x) }));
    const integral = (f, g) => (i, j) => nodes.reduce((sum, q) => sum + q.w * q[f][i] * q[g][j], 0);
    const table = fn => Array.from({ length: order }, (_, i) => Array.from({ length: order }, (_, j) => fn(i, j)));
    const bend = table(integral('dd', 'dd'));
    const cross = table(integral('dd', 'p'));
    const slope = table(integral('d', 'd'));
    const energy = ([i, j], [k, l]) =>
        (j === l ? bend[i][k] : 0) + (i === k ? bend[j][l] : 0)
        + poisson * (cross[i][k] * cross[l][j] + cross[k][i] * cross[j][l])
        + 2 * (1 - poisson) * slope[i][k] * slope[j][l];

    // The plate looks the same flipped or turned, so shapes fall into families that do
    // not mix: even or odd across each axis, and unchanged or reversed when x and y are
    // swapped. Solving each on its own keeps the matrices small and equal pairs apart.
    const families = [];
    for (const parity of [0, 1]) for (const swap of [1, -1]) {
        const family = [];
        for (let i = parity; i < order; i += 2) for (let j = parity; j <= i; j += 2) {
            if (i === j) { if (swap === 1) family.push([[i, j, 1]]); }
            else family.push([[i, j, Math.SQRT1_2], [j, i, swap * Math.SQRT1_2]]);
        }
        families.push(family);
    }
    const mixed = [];
    for (let i = 0; i < order; i += 2) for (let j = 1; j < order; j += 2) mixed.push([[i, j, 1]]);
    families.push(mixed);

    const lattice = Array.from({ length: grid }, (_, g) => legendre(order, -1 + (2 * g) / (grid - 1)).p);
    const found = [];
    for (const family of families) {
        const matrix = family.map(a => family.map(b =>
            a.reduce((sum, [i, j, u]) => sum + b.reduce((s, [k, l, v]) => s + u * v * energy([i, j], [k, l]), 0), 0)));
        for (const { value, vector } of symmetricEigen(matrix)) {
            if (value < 1e-3) continue;   // the plate moving as a whole
            const weights = Array.from({ length: order }, () => new Float64Array(order));
            family.forEach((terms, t) => terms.forEach(([i, j, u]) => { weights[i][j] += u * vector[t]; }));
            found.push({ frequency: Math.sqrt(value), weights });
            // The mixed family stands for two: even–odd, and the same turned a quarter.
            if (family === mixed) {
                found.push({ frequency: Math.sqrt(value), weights: weights.map((_, i) => Float64Array.from({ length: order }, (_, j) => weights[j][i])) });
            }
        }
    }
    found.sort((a, b) => a.frequency - b.frequency);
    const lowest = found[0].frequency;
    return found.filter(mode => mode.frequency <= maxRatio * lowest).map(({ frequency, weights }) => {
        const values = new Float32Array(grid * grid);
        const row = new Float64Array(order);
        for (let gx = 0; gx < grid; gx++) {
            for (let j = 0; j < order; j++) {
                row[j] = 0;
                for (let i = 0; i < order; i++) row[j] += weights[i][j] * lattice[gx][i];
            }
            for (let gy = 0; gy < grid; gy++) {
                let sum = 0;
                for (let j = 0; j < order; j++) sum += row[j] * lattice[gy][j];
                values[gy * grid + gx] = 2 * sum;   // 2: the plate's area is 4
            }
        }
        return { ratio: frequency / lowest, values };
    });
}

/**
 * A square plate driven at one point by a steady tone. Every mode joins in, most of all
 * those near the tone's frequency and those the driver can move (it cannot start a mode
 * from one of its still lines). `amplitude` is the size of the motion on the modes'
 * lattice, about 1 at the peaks of a strong resonance.
 */
export class DrivenPlate {
    /**
     * @param {object}   opts
     * @param {number}   [opts.lowest]   frequency of the lowest mode, in Hz.
     * @param {number}   [opts.damping]  share of critical damping: how wide the resonances are.
     */
    constructor({ grid = 81, lowest = 100, damping = 0.006, maxRatio } = {}) {
        this.grid = grid;
        this.lowest = lowest;
        this.damping = damping;
        this.modes = plateModes({ grid, maxRatio });
        this.amplitude = new Float32Array(grid * grid);
        /** Overall size of the motion, 0 to about 1. */
        this.level = 0;
    }

    /** The resonances in Hz, lowest first, equal ones once. */
    get resonances() {
        return this.modes.map(mode => mode.ratio * this.lowest).filter((f, i, all) => i === 0 || f - all[i - 1] > 0.5);
    }

    /** Works out the motion for a tone of `hz` applied at (x, y), 0–1 across the plate. */
    drive(hz, x, y) {
        const { grid, modes, amplitude } = this;
        const at = Math.round(y * (grid - 1)) * grid + Math.round(x * (grid - 1));
        const re = new Float32Array(grid * grid), im = new Float32Array(grid * grid);
        for (const mode of modes) {
            const f = mode.ratio * this.lowest;
            const a = (f * f - hz * hz) / (hz * hz), b = (2 * this.damping * f) / hz;
            const scale = (2 * this.damping * mode.values[at]) / (a * a + b * b);
            if (Math.abs(scale) * Math.hypot(a, b) < 1e-3) continue;
            for (let i = 0; i < re.length; i++) {
                re[i] += scale * a * mode.values[i];
                im[i] -= scale * b * mode.values[i];
            }
        }
        let sum = 0;
        for (let i = 0; i < re.length; i++) {
            const square = re[i] * re[i] + im[i] * im[i];
            amplitude[i] = Math.sqrt(square);
            sum += square;
        }
        this.level = Math.min(1, Math.sqrt(sum / re.length) / 1.5);
        return amplitude;
    }
}

/**
 * The sound of modes left ringing after a stroke: a sum of sine waves, each dying away at
 * its own rate. `modes` is a list of `{ frequency, amplitude, decay }` (Hz, and seconds to
 * fall by 60 dB). Returns a signal scaled to a peak of `peak`.
 */
export function renderModes(modes, { seconds = 2, sampleRate = 48000, peak = 0.8 } = {}) {
    const out = new Float32Array(Math.round(seconds * sampleRate));
    for (const { frequency, amplitude, decay } of modes) {
        if (frequency >= sampleRate / 2 || amplitude === 0) continue;
        // A decaying sine by a two-step recurrence, much faster than calling Math.sin.
        const r = Math.pow(0.001, 1 / (decay * sampleRate)), w = (2 * Math.PI * frequency) / sampleRate;
        const c = 2 * r * Math.cos(w), d = -r * r;
        let y1 = 0, y2 = (-amplitude * Math.sin(w)) / r;
        for (let i = 0; i < out.length; i++) {
            out[i] += y1;
            const next = c * y1 + d * y2;
            y2 = y1; y1 = next;
        }
    }
    return normalize(out, peak);
}

/** Scales a signal in place so its largest value is `peak`. */
export function normalize(signal, peak = 0.8) {
    let max = 0;
    for (const v of signal) max = Math.max(max, Math.abs(v));
    if (max > 0) for (let i = 0; i < signal.length; i++) signal[i] *= peak / max;
    return signal;
}
