/**
 * Waves spreading over a surface: a ripple tank worked out cell by cell, and what a still
 * listener hears from a moving source. Numbers only.
 */

const SPEED = 0.5;      // cells a wave moves in one step (it must stay under 0.7)
const EDGE = 28;        // cells of soft edge that swallow the waves instead of reflecting them

/**
 * A shallow tank as a lattice of cells. Each step moves the water in every cell according
 * to its four neighbors (the 2D wave equation by finite differences). The edges absorb
 * what reaches them, so the tank seems to go on past the frame; `margin` cells of it on
 * every side are outside the visible part.
 */
export class RippleTank {
    constructor(width, height) {
        this.resize(width, height);
    }

    /** Cells a wave crosses per step. */
    get speed() { return SPEED; }

    resize(width, height) {
        this.width = Math.max(8, Math.round(width));
        this.height = Math.max(8, Math.round(height));
        this.margin = EDGE;
        this.cols = this.width + 2 * EDGE;
        this.rows = this.height + 2 * EDGE;
        const size = this.cols * this.rows;
        this.u = new Float32Array(size);
        this._before = new Float32Array(size);
        this._keep = new Float32Array(size);
        for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
            const inside = Math.min(c, r, this.cols - 1 - c, this.rows - 1 - r, EDGE) / EDGE;
            this._keep[r * this.cols + c] = 1 - 0.12 * (1 - inside) ** 2;
        }
    }

    /** Stills the water. */
    clear() { this.u.fill(0); this._before.fill(0); }

    /** Pushes the water around (x, y), in visible cells, spread over a small round spot. */
    push(x, y, amount) {
        const cx = x + EDGE, cy = y + EDGE;
        for (let r = Math.floor(cy) - 2; r <= cy + 3; r++) for (let c = Math.floor(cx) - 2; c <= cx + 3; c++) {
            if (r < 1 || c < 1 || r >= this.rows - 1 || c >= this.cols - 1) continue;
            const d = (c - cx) ** 2 + (r - cy) ** 2;
            this.u[r * this.cols + c] += amount * Math.exp(-d / 1.5);
        }
    }

    step() {
        const { u, _before: b, _keep: keep, cols, rows } = this;
        const s = SPEED * SPEED;
        for (let r = 1; r < rows - 1; r++) {
            for (let i = r * cols + 1, end = i + cols - 2; i < end; i++) {
                const k = keep[i];
                b[i] = k * (2 * u[i] - k * b[i] + s * (u[i - 1] + u[i + 1] + u[i - cols] + u[i + cols] - 4 * u[i]));
            }
        }
        this.u = b; this._before = u;
    }
}

/**
 * What reaches a still listener now from a source moving in the +x direction at `mach`
 * times the speed of the waves. `dx` and `dy` lead from the source to the listener, and
 * `path` is how far the source has moved since it began. Sound heard now left the source
 * earlier, when it was somewhere else. Slower than the waves there is one such moment;
 * faster, there are none until the cone arrives, then two at once. Returns a list of
 * `{ distance, shift, level }`: how far that sound has traveled, its frequency over the
 * source's own, and how strong it is (1 at a distance of 1, for a source at rest). A
 * negative `shift` is heard backward.
 */
export function heardFrom(dx, dy, mach, path = Infinity) {
    const square = dx * dx + dy * dy;
    const a = mach * mach - 1, b = mach * dx;
    let distances;
    if (Math.abs(a) < 1e-6) {
        distances = b < 0 ? [-square / (2 * b)] : [];
    } else {
        const root = b * b - a * square;
        if (root < 0) return [];
        distances = [(-b - Math.sqrt(root)) / a, (-b + Math.sqrt(root)) / a];
    }
    return distances.filter(u => u > 0 && mach * u <= path).map(u => {
        // The part of the source's motion that was toward the listener at that moment.
        const toward = (dx + mach * u) / u;
        const squeeze = 1 - mach * toward;
        return { distance: u, shift: 1 / squeeze, level: 1 / (Math.sqrt(u) * Math.max(0.05, Math.abs(squeeze))) };
    });
}
