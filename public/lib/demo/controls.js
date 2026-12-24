import { accent } from './colors.js';
import { startAudio } from '../audio/AudioEngine.js';
import { MicRecorder } from '../audio/sampler.js';

/**
 * Builds panel controls from data, using the `dp-*` components in demo-ui.css.
 *
 * Demos whose controls are fixed write them in HTML. These helpers are for controls
 * that come from a library registry (the instrument presets, an effect's parameters),
 * so the panel stays in step with the library without each demo listing them.
 */

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

/** Formats a parameter value to fit the narrow `.dp-val` column. */
export function formatValue(v, unit = '', step = 0.01) {
    // Whole hertz, never abbreviated, so the value shown is the value played.
    if (unit === 'Hz') return `${Math.round(v)}`;
    if (unit === 's') return v < 1 ? `${Math.round(v * 1000)}ms` : `${v.toFixed(1)}s`;
    if (unit === 'dB') return `${Math.round(v)}`;
    // A whole-number slider shows whole numbers.
    if (step >= 1) return `${Math.round(v)}`;
    // Otherwise as many decimals as the step has (two, or three for finer steps).
    return Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(step < 0.01 ? 3 : 2);
}

// Per-slider value mapping and readout, so setRange can move a slider from code.
const ranges = new WeakMap();

/**
 * Appends a labeled slider row. The track fills with the accent color up to the
 * value; `color` sets that accent for this row (otherwise it inherits `--accent`).
 * @param {HTMLElement} parent
 * @param {object} p  `label`, `min`, `max`, `value`, and optionally `step`, `unit`,
 *                    `scale: 'log'`, `live: false`, `color`, `onChange(value)`.
 * @returns {HTMLInputElement}
 */
export function addRange(parent, { label, min, max, value, step = 0.01, unit = '', scale = 'linear', live = true, color, onChange }) {
    const row = el('div', 'dp-row');
    const input = el('input', 'dp-range');
    const val = el('span', 'dp-val');
    input.type = 'range';

    // A log slider runs over 0–1000 and maps exponentially between min and max. Its
    // value is then snapped to `step`, as a linear slider's is by the input itself, so
    // the readout and onChange always get the same exact value.
    const log = scale === 'log';
    const toSlider = v => log ? Math.round(1000 * Math.log(v / min) / Math.log(max / min)) : v;
    const snap = v => Math.min(max, Math.max(min, Math.round(v / step) * step));
    const fromSlider = s => log ? snap(min * Math.pow(max / min, s / 1000)) : s;
    if (log) { input.min = 0; input.max = 1000; input.step = 1; }
    else { input.min = min; input.max = max; input.step = step; }
    input.value = toSlider(value);
    val.textContent = formatValue(value, unit, step);
    if (color) row.style.setProperty('--accent', color);
    fillTrack(input);

    input.addEventListener('input', () => {
        const v = fromSlider(Number(input.value));
        val.textContent = formatValue(v, unit, step);
        fillTrack(input);
        if (live) onChange?.(v);
    });
    if (!live) input.addEventListener('change', () => onChange?.(fromSlider(Number(input.value))));

    row.append(el('span', 'dp-label', label), input, val);
    parent.append(row);
    ranges.set(input, { toSlider, readout: val, unit, step });
    return input;
}

/**
 * Appends a labeled row with a beat-split control (`.dp-split`): a white track for one
 * beat, in four parts (sixteenths), with two handles that set where a pair of notes
 * falls in the beat, in beats from its start. The first handle stays at or after the
 * start of the beat, unless `early` (beats) adds a short part on the left so it can be
 * pulled a little ahead of it; the second stays after the first and before the end. A
 * press on the track moves the nearer handle there. Values snap to `step`, and `onChange(first, second)` is called as they
 * move.
 * @returns {{ set(first: number, second: number): void }}  moves the handles without
 *          calling onChange.
 */
export function addBeatSplit(parent, { label, first = 0, second = 0.5, early = 0, step = 0.01, gap = 1 / 16, onChange }) {
    const row = el('div', 'dp-row');
    const split = el('div', 'dp-split');
    const span = 1 + early;
    // Position in the track, as a percentage, of a time in beats.
    const pct = beats => `${(100 * (beats + early)) / span}%`;
    const parts = [0, 1, 2, 3].map(k => [k / 4, 1 / 4]);
    if (early) parts.unshift([-early, early]);
    for (const [at, beats] of parts) {
        const part = el('div', 'dp-split-part');
        // Two pixels of paper on each side, so the parts are set apart by space.
        part.style.left = `calc(${pct(at)} + 2px)`;
        part.style.width = `calc(${(100 * beats) / span}% - 4px)`;
        split.append(part);
    }
    const handles = [el('div', 'dp-split-handle'), el('div', 'dp-split-handle')];
    split.append(...handles);
    let values = [first, second];
    const place = () => handles.forEach((h, i) => { h.style.left = pct(values[i]); });
    const clamp = (i, v) => {
        const snapped = Math.round(v / step) * step;
        return i === 0
            ? Math.min(values[1] - gap, Math.max(-early, snapped))
            : Math.min(1 - gap, Math.max(values[0] + gap, snapped));
    };
    const beatsAt = e => {
        const rect = split.getBoundingClientRect();
        return ((e.clientX - rect.left) / rect.width) * span - early;
    };
    let dragging = -1;
    split.addEventListener('pointerdown', e => {
        e.preventDefault();
        const v = beatsAt(e);
        dragging = Math.abs(v - values[0]) <= Math.abs(v - values[1]) ? 0 : 1;
        split.setPointerCapture(e.pointerId);
        move(e);
    });
    const move = e => {
        if (dragging < 0) return;
        const v = clamp(dragging, beatsAt(e));
        if (v === values[dragging]) return;
        values[dragging] = v;
        place();
        onChange?.(values[0], values[1]);
    };
    split.addEventListener('pointermove', move);
    split.addEventListener('pointerup', () => { dragging = -1; });
    split.addEventListener('pointercancel', () => { dragging = -1; });
    place();
    row.append(el('span', 'dp-label', label), split);
    parent.append(row);
    return { set(a, b) { values = [a, b]; place(); } };
}

/** Moves a slider made by addRange to `value` and updates its readout, without firing onChange. */
export function setRange(input, value) {
    const { toSlider, readout, unit, step } = ranges.get(input);
    input.value = toSlider(value);
    readout.textContent = formatValue(value, unit, step);
    fillTrack(input);
}

/** Sets `--fill`, the share of the track drawn in the accent color, from the slider's position. */
function fillTrack(input) {
    const min = Number(input.min), max = Number(input.max);
    const t = max > min ? (Number(input.value) - min) / (max - min) : 0;
    input.style.setProperty('--fill', `${(t * 100).toFixed(2)}%`);
}

/**
 * Appends a select. `options` is a list of `{ value, label, group? }`; items that
 * share a `group` are gathered into one optgroup. The select gives up focus after a
 * change, so the computer keyboard goes back to playing notes.
 * @returns {HTMLSelectElement}
 */
export function addSelect(parent, { label, options, value, onChange }) {
    const select = el('select', 'dp-select');
    const groups = new Map();
    for (const opt of options) {
        const option = el('option', null, opt.label);
        option.value = opt.value;
        if (opt.group) {
            if (!groups.has(opt.group)) {
                const optgroup = el('optgroup');
                optgroup.label = opt.group;
                groups.set(opt.group, optgroup);
                select.append(optgroup);
            }
            groups.get(opt.group).append(option);
        } else {
            select.append(option);
        }
    }
    select.value = value;
    select.addEventListener('change', () => { onChange?.(select.value); select.blur(); });

    if (label) {
        const row = el('div', 'dp-row');
        row.append(el('span', 'dp-label', label), select);
        parent.append(row);
    } else {
        parent.append(select);
    }
    return select;
}

/**
 * Appends a green button, or with several `{ label, onClick }` a row of them side by side.
 * @returns {HTMLButtonElement[]}
 */
export function addButtons(parent, ...buttons) {
    const made = buttons.map(({ label, onClick }) => {
        const button = el('button', 'dp-btn', label);
        button.addEventListener('click', () => { onClick(); button.blur(); });
        return button;
    });
    if (made.length === 1) parent.append(made[0]);
    else {
        const row = el('div', 'dp-btn-row');
        row.append(...made);
        parent.append(row);
    }
    return made;
}

/**
 * Appends a row of toggle buttons side by side for a few `options` (`{ value, label }`), one of
 * them on (green) at a time. `onChange(value)` runs when another one is chosen.
 * @returns {HTMLButtonElement[]}
 */
export function addChoice(parent, { options, value, onChange }) {
    const row = el('div', 'dp-btn-row');
    let chosen = value;
    const buttons = options.map(option => {
        const button = el('button', 'dp-toggle', option.label);
        button.addEventListener('click', () => {
            button.blur();
            if (option.value === chosen) return;
            chosen = option.value;
            show();
            onChange?.(chosen);
        });
        return button;
    });
    const show = () => buttons.forEach((button, i) => {
        button.classList.toggle('active', options[i].value === chosen);
        button.setAttribute('aria-pressed', options[i].value === chosen);
    });
    show();
    row.append(...buttons);
    parent.append(row);
    return buttons;
}

/**
 * Appends a checkbox row (`.dp-check`): a round well, green when checked, before its
 * label. `onChange(checked)` runs on every change.
 * @returns {HTMLInputElement}
 */
export function addCheckbox(parent, { label, checked = false, onChange }) {
    const row = el('label', 'dp-row dp-check');
    const input = el('input');
    input.type = 'checkbox';
    input.checked = checked;
    input.addEventListener('change', () => { onChange?.(input.checked); input.blur(); });
    row.append(input, el('span', null, label));
    parent.append(row);
    return input;
}

/**
 * Appends a red Record button (`.dp-record`) that records the microphone: press to
 * start, press again (or wait `maxSeconds`) to stop. The recording is added to the
 * Sound `select` as "Recording" (once) and selected, then passed to
 * `onRecorded(buffer)` (a ToneAudioBuffer). `status` (an element) shows "Recording…"
 * while it records, and a message when the microphone is not available.
 * @returns {HTMLButtonElement}
 */
export function addRecordButton(parent, { select, status, maxSeconds = 10, onRecorded }) {
    const mic = new MicRecorder();
    const button = el('button', 'dp-toggle dp-record', 'Record');
    let timeout = null;
    const stop = async () => {
        clearTimeout(timeout);
        button.classList.remove('active');
        button.textContent = 'Record';
        status.textContent = '';
        const buffer = await mic.stop();
        if (![...select.options].some(o => o.value === 'recording')) {
            const option = el('option', null, 'Recording');
            option.value = 'recording';
            select.append(option);
        }
        select.value = 'recording';
        onRecorded(buffer);
    };
    button.addEventListener('click', async () => {
        if (mic.recording) { stop(); return; }
        startAudio();
        try {
            await mic.start();
        } catch {
            status.textContent = 'The microphone is not available.';
            return;
        }
        button.classList.add('active');
        button.textContent = 'Stop recording';
        status.textContent = 'Recording…';
        timeout = setTimeout(stop, maxSeconds * 1000);
    });
    parent.append(button);
    return button;
}

/**
 * Appends a labeled read-only value, one row tall, for something the demo reports as it
 * plays (the scale over the sounding chord). Returns a function that sets the text; an
 * empty string leaves the value blank.
 * @returns {(text: string) => void}
 */
export function addReadout(parent, { label, value = '' }) {
    const out = el('span', 'dp-readout', value);
    const row = el('div', 'dp-row');
    row.append(el('span', 'dp-label', label), out);
    parent.append(row);
    return text => { out.textContent = text; };
}

/**
 * Appends a collapsible `.dp-section` and returns its body for the caller to fill.
 * `color` sets the accent for the section and the controls in it.
 * Wired directly, so it does not depend on `wireCollapsibles` running afterward.
 */
export function addSection(parent, title, { collapsed = false, color } = {}) {
    const section = el('div', collapsed ? 'dp-section collapsed' : 'dp-section');
    if (color) section.style.setProperty('--accent', color);
    const header = el('div', 'dp-section-hd');
    header.append(el('span', 'dp-chevron'), el('span', null, title));
    header.addEventListener('click', () => section.classList.toggle('collapsed'));
    const body = el('div', 'dp-section-body');
    section.append(header, body);
    parent.append(section);
    return body;
}

/**
 * Appends one collapsible section per effect in an EffectChain, with a slider per
 * parameter. Each section takes the next accent color.
 */
export function addEffectControls(parent, chain, { collapsed = false } = {}) {
    chain.effects.forEach(({ def, values }, i) => {
        const body = addSection(parent, def.label, { collapsed, color: accent(i + 1) });
        for (const param of def.params) {
            addRange(body, {
                ...param,
                value: values[param.key],
                onChange: v => chain.set(def.id, param.key, v),
            });
        }
    });
}

/**
 * Appends a control per parameter of a SynthEngine: a select for a parameter with
 * `options`, a slider otherwise. `onChange(key, value)` runs after the engine is set.
 */
export function addEngineControls(parent, engine, { onChange } = {}) {
    for (const param of engine.def.params) {
        const set = v => { engine.set(param.key, v); onChange?.(param.key, v); };
        if (param.options) {
            addSelect(parent, {
                label: param.label, value: engine.get(param.key),
                options: param.options.map(value => ({ value, label: value })),
                onChange: set,
            });
        } else {
            addRange(parent, { ...param, value: engine.get(param.key), onChange: set });
        }
    }
}

/**
 * Replaces a mount element (an empty element in the demo's HTML that marks where
 * built controls go) with the controls built into it, so they sit directly in the
 * panel without an extra container. Call it after the controls are built.
 */
export function unwrap(mount) {
    mount.replaceWith(...mount.childNodes);
}
