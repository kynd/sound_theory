import { normalize } from './vibration.js';

/**
 * Sound in a room: the straight paths its reflections take, found by mirroring the room,
 * and how the whole room dies away. Numbers only: play a rendered signal with
 * `BufferPlayer`. Lengths are in meters, times in seconds.
 */

export const SPEED_OF_SOUND = 343;

/** Folds a coordinate in the mirrored rooms back into the real one, 0 to `size`. */
function fold(v, size) {
    const m = ((v % (2 * size)) + 2 * size) % (2 * size);
    return m <= size ? m : 2 * size - m;
}

/**
 * The paths from `source` to `listener` in a rectangular room seen from above, with up to
 * `order` reflections. Each reflection is a straight line from the source's image in a
 * mirrored room, folded back at the walls: `{ order, image, distance, gain, points }`, the
 * shortest first. `gain` falls with the distance and with each wall, which takes the share
 * `absorption` of the energy. `points` runs from the source to the listener.
 */
export function imagePaths({ width, height, source, listener, order = 1, absorption = 0.2 }) {
    const paths = [];
    for (let i = -order; i <= order; i++) for (let j = -order; j <= order; j++) {
        const bounces = Math.abs(i) + Math.abs(j);
        if (bounces > order) continue;
        const image = {
            x: i * width + (i % 2 ? width - source.x : source.x),
            y: j * height + (j % 2 ? height - source.y : source.y),
        };
        const dx = listener.x - image.x, dy = listener.y - image.y;
        // The line crosses one mirrored wall for each reflection; fold it at every one.
        const cuts = [0, 1];
        for (let k = Math.min(i, 0) + 1; k <= Math.max(i, 0); k++) if (dx) cuts.push((k * width - image.x) / dx);
        for (let k = Math.min(j, 0) + 1; k <= Math.max(j, 0); k++) if (dy) cuts.push((k * height - image.y) / dy);
        const points = cuts.sort((a, b) => a - b)
            .map(t => ({ x: fold(image.x + t * dx, width), y: fold(image.y + t * dy, height) }));
        const distance = Math.hypot(dx, dy);
        paths.push({ order: bounces, image, distance, points, gain: Math.pow(1 - absorption, bounces / 2) / Math.max(0.5, distance) });
    }
    return paths.sort((a, b) => a.distance - b.distance);
}

/** A dry handclap: a few milliseconds of noise. */
export function clap(sampleRate, seconds = 0.012) {
    return Float32Array.from({ length: Math.round(seconds * sampleRate) }, (_, i) =>
        (2 * Math.random() - 1) * Math.exp((-6 * i) / (seconds * sampleRate)));
}

/** A clap heard along each of `paths`: one copy per path, late by its length. */
export function renderPaths(paths, { sampleRate = 48000, peak = 0.8 } = {}) {
    const dry = clap(sampleRate);
    const last = Math.max(...paths.map(p => p.distance));
    const out = new Float32Array(Math.ceil((last / SPEED_OF_SOUND + 0.1) * sampleRate));
    for (const { distance, gain } of paths) {
        const at = Math.round((distance / SPEED_OF_SOUND) * sampleRate);
        for (let i = 0; i < dry.length; i++) out[at + i] += gain * dry[i];
    }
    return normalize(out, peak);
}

/** Sabine's formula: seconds for the sound to fall by 60 dB, from the volume and the absorbing area. */
export function sabineTime(volume, surface, absorption) {
    return (0.161 * volume) / (surface * absorption);
}

/** A shoebox room of a given volume (m³), in the proportions of a hall: `{ x, y, z, volume, surface }`. */
export function shoebox(volume, proportions = [1.6, 1.15, 0.8]) {
    const scale = Math.cbrt(volume / proportions.reduce((a, b) => a * b, 1));
    const [x, y, z] = proportions.map(p => p * scale);
    return { x, y, z, volume, surface: 2 * (x * y + y * z + z * x) };
}

/**
 * Many rays of sound let go at once from one point of a room, flying straight and leaving
 * each wall in a random direction, as from a rough surface. Each wall takes the share
 * `absorption` of a ray's energy.
 */
export class RayRoom {
    constructor(room, { rays = 1500, absorption = 0.2, source = [0.3, 0.4, 0.4] } = {}) {
        this.room = room;
        this.absorption = absorption;
        this.count = rays;
        this.source = source;
        this.position = new Float32Array(3 * rays);
        this.direction = new Float32Array(3 * rays);
        this.energy = new Float32Array(rays);
        this.reset();
    }

    reset() {
        const size = [this.room.x, this.room.y, this.room.z];
        for (let i = 0; i < this.count; i++) {
            const z = 2 * Math.random() - 1, a = 2 * Math.PI * Math.random(), r = Math.sqrt(1 - z * z);
            this.direction.set([r * Math.cos(a), r * Math.sin(a), z], 3 * i);
            this.position.set(size.map((s, k) => s * this.source[k]), 3 * i);
            this.energy[i] = 1;
        }
    }

    /** The share of the energy still in the room. */
    get level() { return this.energy.reduce((a, b) => a + b, 0) / this.count; }

    /** Moves every ray on by `seconds`, bouncing as often as it meets a wall. */
    advance(seconds) {
        const { position: p, direction: d, energy, room } = this;
        const size = [room.x, room.y, room.z];
        for (let i = 0; i < 3 * this.count; i += 3) {
            let left = seconds * SPEED_OF_SOUND;
            for (;;) {
                let wall = -1, reach = left;
                for (let k = 0; k < 3; k++) {
                    const v = d[i + k];
                    const t = v > 0 ? (size[k] - p[i + k]) / v : v < 0 ? -p[i + k] / v : Infinity;
                    if (t < reach) { reach = Math.max(0, t); wall = k; }
                }
                for (let k = 0; k < 3; k++) p[i + k] += reach * d[i + k];
                if (wall < 0) break;
                left -= reach;
                energy[i / 3] *= 1 - this.absorption;
                // Into the room again, most often near the perpendicular (Lambert's law).
                const inward = d[i + wall] > 0 ? -1 : 1;
                p[i + wall] = inward > 0 ? 0 : size[wall];
                const out = Math.sqrt(Math.random()), side = Math.sqrt(1 - out * out), a = 2 * Math.PI * Math.random();
                d[i + wall] = inward * Math.max(1e-4, out);
                d[i + ((wall + 1) % 3)] = side * Math.cos(a);
                d[i + ((wall + 2) % 3)] = side * Math.sin(a);
            }
        }
    }

    /** The level after each of `steps` steps of `seconds`, starting from a fresh clap. */
    decay(steps, seconds) {
        this.reset();
        const levels = [1];
        for (let i = 1; i <= steps; i++) { this.advance(seconds); levels.push(this.level); }
        this.reset();
        return levels;
    }
}

/** A clap's reverberation: two channels of noise that follow `levels` (energy, `seconds` apart). */
export function renderDecay(levels, seconds, { sampleRate = 48000, peak = 0.8 } = {}) {
    const step = seconds * sampleRate;
    return [0, 1].map(() => {
        const out = Float32Array.from({ length: Math.floor(step * (levels.length - 1)) }, (_, i) => {
            const at = Math.floor(i / step), t = i / step - at;
            // Between two levels, a steady rate of decay.
            const energy = levels[at] * Math.pow(Math.max(1e-9, levels[at + 1]) / Math.max(1e-9, levels[at]), t);
            return (2 * Math.random() - 1) * Math.sqrt(energy);
        });
        return normalize(out, peak);
    });
}
