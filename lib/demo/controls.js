import { startAudio } from '../audio/AudioEngine.js';
import './panel.js';     // for the engine of a demo without a Play button, which sleeps like the others
import { MicRecorder } from '../audio/sampler.js';

/**
 * Builds a panel's controls from the `dp-*` components in demo-ui.css, each kind with a shape
 * of its own: a pill to press, a switch, a trough of options, a slider with a round knob, and
 * a menu box with a colored end. Each function appends its control to `parent`.
 *
 * Neighbors of one kind go in a `.dp-run` together, so that a phone, which sets sliders and
 * switches two to a row, never pairs one with the other.
 */

export function el(tag, className = '', text = null) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== null) node.textContent = text;
    return node;
}

/** Where a control of `kind` goes in `parent`: with the ones of its kind just before it. */
function run(parent, kind) {
    const last = parent.lastElementChild;
    if (last?.dataset.run === kind) return last;
    const node = el('div', 'dp-run');
    node.dataset.run = kind;
    parent.append(node);
    return node;
}

/** Gives the computer keyboard back to the notes after a press with the pointer; a press from the keyboard keeps its place. */
const release = (node, event) => { if (event.detail > 0) node.blur(); };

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

// Each slider's `set`, so setRange can move it from code.
const ranges = new WeakMap();

/**
 * Appends a slider: its name, a thin track with a black knob, and its value.
 * @param {HTMLElement} parent
 * @param {object} p  `label`, `min`, `max`, `value`, and optionally `step`, `unit`,
 *                    `scale: 'log'`, `format(value)` for the readout, `live: false` to report
 *                    only when it is let go, `voice` ('secondary', 'third') for the color of
 *                    its track, `onChange(value)`.
 * @returns {HTMLInputElement}
 */
export function addRange(parent, { label, min, max, value, step = 0.01, unit = '', scale = 'linear', live = true, format = null, voice = null, onChange }) {
    const node = el('label', 'dp-slider'), track = el('span', 'dp-track'), input = el('input'), out = el('output');
    // The input runs over 0-1000. The value is snapped to `step`, so the readout and
    // onChange always get the same exact value.
    const log = scale === 'log';
    const snap = v => Math.min(max, Math.max(min, Math.round(v / step) * step));
    const toShare = v => (log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min));
    const fromShare = share => { const s = Math.min(1, share); return snap(log ? min * (max / min) ** s : min + s * (max - min)); };
    // A hair over 1000, or a step that is not a round number (1000 / 75) falls short of the end.
    Object.assign(input, { type: 'range', min: 0, max: 1000 + 1e-6, step: log ? 1 : Math.max(1e-3, 1000 * step / (max - min)) });
    input.setAttribute('aria-label', label);
    if (voice) node.style.setProperty('--voice', `var(--${voice})`);
    const show = v => {
        out.textContent = format?.(v) ?? formatValue(v, unit, step);
        input.setAttribute('aria-valuetext', out.textContent);
        track.style.setProperty('--share', toShare(v));
    };
    const set = v => { input.value = 1000 * toShare(v); show(v); };
    const read = () => fromShare(Number(input.value) / 1000);
    input.addEventListener('input', () => { const v = read(); show(v); if (live) onChange?.(v); });
    if (!live) input.addEventListener('change', () => onChange?.(read()));
    track.append(input);
    node.append(el('span', '', label), track, out);
    set(value);
    run(parent, 'slider').append(node);
    ranges.set(input, set);
    return input;
}

/** Moves a slider made by addRange to `value` and updates its readout, without firing onChange. */
export function setRange(input, value) { ranges.get(input)(value); }

/**
 * Appends a labeled row with a beat-split control (`.dp-split`): a track for one
 * beat, in four parts (sixteenths), with two black knobs that set where a pair of notes
 * falls in the beat, in beats from its start. The first handle stays at or after the
 * start of the beat, unless `early` (beats) adds a short part on the left so it can be
 * pulled a little ahead of it; the second stays after the first and before the end. A
 * press on the track moves the nearer handle there. Values snap to `step`, and `onChange(first, second)` is called as they
 * move.
 * @returns {{ set(first: number, second: number): void }}  moves the handles without
 *          calling onChange.
 */
export function addBeatSplit(parent, { label, first = 0, second = 0.5, early = 0, step = 0.01, gap = 1 / 16, onChange }) {
    const row = el('div', 'dp-split-row');
    const split = el('div', 'dp-split');
    const span = 1 + early;
    // Position in the track, as a percentage, of a time in beats.
    const pct = beats => `${(100 * (beats + early)) / span}%`;
    const parts = [0, 1, 2, 3].map(k => [k / 4, 1 / 4]);
    if (early) parts.unshift([-early, early]);
    for (const [at, beats] of parts) {
        const part = el('div', 'dp-split-part');
        // Two pixels on each side, so the parts are set apart by space.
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
    row.append(el('span', '', label), split);
    parent.append(row);
    return { set(a, b) { values = [a, b]; place(); } };
}

/**
 * Appends a menu. `options` is a list of `{ value, label, group? }`; items that share a
 * `group` are gathered into one optgroup. The menu gives up focus after a change, so the
 * computer keyboard goes back to playing notes.
 * @returns {HTMLSelectElement}
 */
export function addSelect(parent, { label, options, value, onChange }) {
    const node = el('label', 'dp-menu'), box = el('span', 'dp-select'), select = el('select');
    const groups = new Map();
    for (const opt of options) {
        const option = el('option', '', opt.label);
        option.value = opt.value;
        if (opt.group && !groups.has(opt.group)) {
            groups.set(opt.group, Object.assign(el('optgroup'), { label: opt.group }));
            select.append(groups.get(opt.group));
        }
        (groups.get(opt.group) ?? select).append(option);
    }
    // Its longest option always fits: where the box would be too narrow, the name goes over it.
    node.style.setProperty('--longest', `${Math.max(...options.map(opt => opt.label.length))}ch`);
    select.value = value;
    select.setAttribute('aria-label', label);
    select.addEventListener('change', () => { onChange?.(select.value); select.blur(); });
    box.append(select);
    node.append(el('span', '', label), box);
    parent.append(node);
    return select;
}

/**
 * Appends a button, or with several `{ label, onClick }` a row of them side by side. One with
 * `onPress` and `onRelease` instead works like a piano key: pressed as long as it is held, with
 * the pointer, Space, or Enter.
 * @returns {HTMLButtonElement[]}
 */
export function addButtons(parent, ...buttons) {
    const made = buttons.map(({ label, onClick, onPress, onRelease }) => {
        const button = el('button', 'dp-btn', label);
        if (onPress) holdButton(button, onPress, onRelease);
        else button.addEventListener('click', e => { onClick(); release(button, e); });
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

function holdButton(button, onPress, onRelease) {
    const press = () => {
        if (button.classList.contains('held')) return;
        button.classList.add('held');
        onPress();
    };
    const letGo = () => {
        if (!button.classList.contains('held')) return;
        button.classList.remove('held');
        onRelease?.();
    };
    button.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        press();
    });
    const isKey = e => e.key === ' ' || e.key === 'Enter';
    button.addEventListener('keydown', e => { if (isKey(e)) { e.preventDefault(); press(); } });
    button.addEventListener('keyup', e => { if (isKey(e)) letGo(); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'contextmenu']) button.addEventListener(type, letGo);
}

/**
 * Appends a few `options` (`{ value, label }`) side by side in one trough, exactly one of them
 * chosen. Tab stops at the chosen one, and the arrow keys move the choice. `onChange(value)`
 * runs when another one is chosen.
 * @returns {{ set(value): void }}  shows another choice without calling onChange.
 */
export function addChoice(parent, { options, value, onChange }) {
    const node = el('div', 'dp-choice');
    node.setAttribute('role', 'radiogroup');
    let chosen = value;
    const buttons = options.map(option => {
        const button = el('button', '', option.label);
        button.setAttribute('role', 'radio');
        button.addEventListener('click', e => {
            release(button, e);
            if (option.value === chosen) return;
            show(option.value);
            onChange?.(chosen);
        });
        return button;
    });
    const show = v => {
        chosen = v;
        buttons.forEach((button, i) => {
            const on = options[i].value === v;
            button.setAttribute('aria-checked', String(on));
            button.tabIndex = on ? 0 : -1;
        });
    };
    node.addEventListener('keydown', e => {
        const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        const next = buttons[(buttons.indexOf(document.activeElement) + by + buttons.length) % buttons.length];
        next.focus();
        next.click();
    });
    show(value);
    node.append(...buttons);
    parent.append(node);
    return { set: show };
}

/**
 * Appends a switch beside its name. `onChange(checked)` runs on every change.
 * @returns {{ set(checked: boolean): void }}  shows a state without calling onChange.
 */
export function addCheckbox(parent, { label, checked = false, onChange }) {
    // A name longer than its column pushes the switch along.
    const node = el('button', label.length > 9 ? 'dp-toggle long' : 'dp-toggle', label);
    node.setAttribute('role', 'switch');
    let on;
    const set = v => { on = v; node.setAttribute('aria-checked', String(v)); };
    node.addEventListener('click', e => { set(!on); onChange?.(on); release(node, e); });
    set(checked);
    run(parent, 'toggle').append(node);
    return { set };
}

/**
 * Appends several switches (`{ value, label }`), each on or off by itself.
 * `onChange(value, on)` runs when one is pressed.
 * @returns {{ set(states: object): void }}  shows `{ [value]: on }` without calling onChange.
 */
export function addToggles(parent, { options, onChange }) {
    const switches = options.map(({ value, label }) => addCheckbox(parent, { label, onChange: on => onChange?.(value, on) }));
    return { set(states) { options.forEach(({ value }, i) => switches[i].set(!!states[value])); } };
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
    const button = el('button', 'dp-btn dp-record', 'Record');
    let timeout = null;
    const stop = async () => {
        clearTimeout(timeout);
        button.textContent = 'Record';
        status.textContent = '';
        const buffer = await mic.stop();
        if (![...select.options].some(o => o.value === 'recording')) {
            const option = el('option', '', 'Recording');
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
        button.textContent = 'Stop';
        status.textContent = 'Recording…';
        timeout = setTimeout(stop, maxSeconds * 1000);
    });
    parent.append(button);
    return button;
}

/**
 * Appends a name and a live value, text only, for something the demo reports as it plays (the
 * scale over the sounding chord). Returns a function that sets the text; an empty string
 * leaves the value blank.
 * @returns {(text: string) => void}
 */
export function addReadout(parent, { label, value = '' }) {
    const node = el('div', 'dp-readout'), out = el('span', '', value);
    node.append(el('span', '', label), out);
    parent.append(node);
    return text => { out.textContent = text; };
}

/** Appends a line of space between two groups of controls. */
export function addDivider(parent) { parent.append(el('div', 'dp-divider')); }

/** Appends a section, whose heading folds the controls in it, and returns it for the caller to fill. */
export function addSection(parent, title, { collapsed = false } = {}) {
    const node = el('div', collapsed ? 'dp-group dp-section folded' : 'dp-group dp-section');
    const heading = el('button', 'dp-heading', title);
    const sync = () => heading.setAttribute('aria-expanded', String(!node.classList.contains('folded')));
    heading.addEventListener('click', e => { node.classList.toggle('folded'); sync(); release(heading, e); });
    sync();
    node.append(heading);
    parent.append(node);
    return node;
}

/** Appends one section per effect in an EffectChain, with a slider per parameter. */
export function addEffectControls(parent, chain, { collapsed = false } = {}) {
    for (const { def, values } of chain.effects) {
        const body = addSection(parent, def.label, { collapsed });
        for (const param of def.params) {
            addRange(body, { ...param, value: values[param.key], onChange: v => chain.set(def.id, param.key, v) });
        }
    }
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
 * Finishes a mount element (an empty element in the demo's HTML that marks where built
 * controls go): it becomes a group of the panel. Call it after the controls are built.
 */
export function unwrap(mount) { mount.classList.add('dp-group'); }
