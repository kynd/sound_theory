import { Viewport } from './viewport.js';
import { COLORS } from './colors.js';

/** The demos' one text style, for canvas text. */
export const FONT = "13px 'Google Sans Code', ui-monospace, monospace";
export const GRID = 16;           // the demos' base grid
export const INSET = 2 * GRID;    // space around a plot

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/**
 * What the drawn demos share: a canvas that keeps the size of its stage and is redrawn
 * once per screen frame, but only while it is on screen and either `animated` or changed
 * (`invalidate()`), so a page of moving pictures stays light. A view extends it with
 * `draw(ctx, width, height, seconds)`, in CSS pixels, `seconds` since the last frame.
 */
export class CanvasView {
    /** @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap`. */
    constructor(canvas, { animated = false } = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.viewport = new Viewport(canvas);
        this.animated = animated;
        this._dirty = true;
        this._visible = true;
        this._last = 0;
        new IntersectionObserver(entries => {
            this._visible = entries[entries.length - 1].isIntersecting;
            this._dirty = true;
        }).observe(canvas);
        this.viewport.onResize(() => { this._size(); this.resized(); });
        this._size();
        document.fonts?.ready.then(() => this.invalidate());
        const frame = now => {
            requestAnimationFrame(frame);
            if (!this._visible || !(this.animated || this._dirty)) { this._last = now; return; }
            // A pause (a hidden tab) counts as one short step, not a jump.
            const seconds = Math.min(0.05, (now - this._last) / 1000);
            this._last = now;
            this._dirty = false;
            const { ctx, viewport } = this, pr = viewport.pixelRatio;
            ctx.setTransform(pr, 0, 0, pr, 0, 0);
            ctx.clearRect(0, 0, viewport.width, viewport.height);
            ctx.font = FONT;
            ctx.fillStyle = COLORS.ink;
            ctx.lineJoin = ctx.lineCap = 'round';
            this.draw(ctx, viewport.width, viewport.height, seconds);
        };
        requestAnimationFrame(frame);
    }

    /** Asks for a redraw at the next frame. */
    invalidate() { this._dirty = true; }

    /** Runs after the stage changes size. */
    resized() {}

    draw() {}

    /**
     * Reports drags on the canvas as `onDrag(x, y, first)` in CSS pixels, and `onEnd()`.
     * The canvas keeps the finger (`touch-action: none`) unless `keepScroll`, for a
     * picture dragged only sideways.
     */
    onDrag(onDrag, onEnd = () => {}, { keepScroll = false } = {}) {
        const { canvas } = this;
        canvas.style.touchAction = keepScroll ? 'pan-y' : 'none';
        canvas.style.cursor = 'pointer';
        let down = false;
        const report = (e, first) => {
            const box = canvas.getBoundingClientRect();
            onDrag(e.clientX - box.left, e.clientY - box.top, first);
        };
        canvas.addEventListener('pointerdown', e => {
            e.preventDefault();
            canvas.setPointerCapture(e.pointerId);
            down = true;
            report(e, true);
        });
        canvas.addEventListener('pointermove', e => { if (down) report(e, false); });
        const end = () => { if (down) { down = false; onEnd(); } };
        canvas.addEventListener('pointerup', end);
        canvas.addEventListener('pointercancel', end);
    }

    _size() {
        this.canvas.width = this.viewport.pixelWidth;
        this.canvas.height = this.viewport.pixelHeight;
        this._dirty = true;
    }
}

/** Fills a round dot, for things to drag and points that move. */
export function dot(ctx, x, y, color, radius = GRID / 2) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fill();
}

/**
 * Names centered at `x`, each at the first of its heights (`places`) where it keeps clear of
 * the ones before it. A name with no room is left out, so the important ones come first.
 * Returns the ones drawn.
 */
export function drawLabels(ctx, labels, gap = GRID / 2) {
    const drawn = [];
    ctx.fillStyle = COLORS.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // A name at either end stays inside the picture.
    const right = ctx.canvas.width / ctx.getTransform().a - INSET;
    return labels.filter(({ text, x: center, places }) => {
        const half = ctx.measureText(text).width / 2;
        const x = Math.max(INSET + half, Math.min(right - half, center));
        const clear = y => drawn.every(d => Math.abs(d.y - y) >= GRID - 2 || Math.abs(d.x - x) >= d.half + half + gap);
        const y = places.find(clear);
        if (y === undefined) return false;
        ctx.fillText(text, x, y);
        drawn.push({ x, y, half });
        return true;
    });
}

/** Strokes a line through a list of [x, y] points. */
export function strokePath(ctx, points, color, width = 2.5, close = false) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (close) ctx.closePath();
    ctx.stroke();
}

/**
 * A smooth run of colors through `stops` (`[[0, '#…'], …, [1, '#…']]`) as 256 pixels
 * ready for an ImageData, for pictures of a quantity over a surface.
 */
export function colorRamp(stops) {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        const t = i / 255;
        let k = 1;
        while (k < stops.length - 1 && stops[k][0] < t) k++;
        const [t0, c0] = stops[k - 1], [t1, c1] = stops[k];
        const s = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
        const [a, b] = [rgb(c0), rgb(c1)];
        const [r, g, bl] = a.map((v, j) => Math.round(v + s * (b[j] - v)));
        table[i] = (255 << 24) | (bl << 16) | (g << 8) | r;
    }
    return table;
}

/** A surface that moves: up in the primary color, down in the secondary, and white where it is still. Never lit, since it is large. */
export const HEIGHT_RAMP = colorRamp([[0, COLORS.secondary], [0.25, COLORS.secondary], [0.48, COLORS.ground], [0.52, COLORS.ground], [0.74, COLORS.primary], [1, COLORS.primary]]);

/** A black line across a picture at the moment that sounds. */
export function playhead(ctx, x, top, height) {
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(Math.round(x) - 1, top, 2, height);
}

/**
 * A small image of one color per cell, drawn smoothly at any size: fill it with
 * `paint((column, row) => color)`, a pixel from a ramp or 0 for none, then `drawTo` a box.
 */
export class CellImage {
    constructor(cols, rows) {
        this.canvas = Object.assign(document.createElement('canvas'), { width: cols, height: rows });
        this.cols = cols;
        this.rows = rows;
        this._ctx = this.canvas.getContext('2d');
        this._image = this._ctx.createImageData(cols, rows);
        this._pixels = new Uint32Array(this._image.data.buffer);
    }

    paint(color) {
        for (let r = 0, i = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++, i++) this._pixels[i] = color(c, r);
        this._ctx.putImageData(this._image, 0, 0);
    }

    drawTo(ctx, x, y, width, height) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(this.canvas, x, y, width, height);
    }
}
