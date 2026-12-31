/**
 * Sizes a demo's canvas. The canvas is as large as the layout makes it (its picture and the
 * margin a drawing keeps around it, see `.canvas-wrap` in demo-ui.css), so this observes the
 * canvas rather than the window.
 */
export class Viewport {
    /**
     * @param {HTMLCanvasElement} canvas  inside a `.canvas-wrap` (`wrap`).
     * @param {object}  [opts]
     * @param {number}  [opts.maxPixelRatio]  Cap on devicePixelRatio, to bound cost.
     */
    constructor(canvas, { maxPixelRatio = 2 } = {}) {
        this.canvas = canvas;
        this.wrap = canvas.closest('.canvas-wrap') ?? canvas.parentElement;
        this.maxPixelRatio = maxPixelRatio;
        this._listeners = [];
        this._measure();
        new ResizeObserver(() => {
            if (this._measure()) this._listeners.forEach(fn => fn(this.pixelWidth, this.pixelHeight));
        }).observe(canvas);
    }

    /** The size of the canvas in CSS pixels. */
    get width() { return this._width; }
    get height() { return this._height; }
    /** Backing-store scale actually in use. */
    get pixelRatio() { return this._pixelRatio; }
    /** Backing-store pixel dimensions: what a renderer should be sized to. */
    get pixelWidth() { return Math.round(this._width * this._pixelRatio); }
    get pixelHeight() { return Math.round(this._height * this._pixelRatio); }

    /** Registers a callback fired after each size change. */
    onResize(fn) { this._listeners.push(fn); return this; }

    /** @returns {boolean} whether anything actually changed. */
    _measure() {
        const width = Math.max(1, Math.round(this.canvas.clientWidth));
        const height = Math.max(1, Math.round(this.canvas.clientHeight));
        const pixelRatio = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);
        if (width === this._width && height === this._height && pixelRatio === this._pixelRatio) return false;
        this._width = width;
        this._height = height;
        this._pixelRatio = pixelRatio;
        return true;
    }
}
