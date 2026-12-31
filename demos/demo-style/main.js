import { createInstrument } from '../../lib/audio/instruments.js';
import { STYLE_PATTERNS, clonePattern, polyrhythmPattern } from '../../lib/audio/rhythm.js';
import { SCORE_LINES } from '../../lib/audio/chords.js';
import { el, addRange, addSelect, addButtons, addChoice, addCheckbox, addReadout, addSection } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';
import { Keyboard } from '../../lib/demo/Keyboard.js';
import { ScalePads } from '../../lib/demo/ScalePads.js';
import { StepGrid } from '../../lib/demo/StepGrid.js';
import { ChordChart } from '../../lib/demo/ChordChart.js';
import { XYPad } from '../../lib/demo/XYPad.js';
import { Scope } from '../../lib/demo/Scope.js';
import { SampleView } from '../../lib/demo/SampleView.js';
import { CycleView } from '../../lib/demo/CycleView.js';
import { ScoreView } from '../../lib/demo/ScoreView.js';
import { EnvelopeView } from '../../lib/demo/EnvelopeView.js';
import { CounterpointView } from '../../lib/demo/CounterpointView.js';

// The site's demo style on two sheets, made of the parts every demo uses:
// ?sheet=themes (the colors of the four themes) or parts (default).
const params = new URLSearchParams(location.search);
const THEMES = [
    { value: 'sound', label: 'Sound' }, { value: 'harmony', label: 'Harmony' },
    { value: 'rhythm', label: 'Rhythm' }, { value: 'playing', label: 'Playing' },
];
const sheet = document.getElementById('sheet');

function themes() {
    const ROLES = [['primary', 'Primary'], ['primary-lit', 'Primary, lit'], ['secondary', 'Secondary'], ['secondary-lit', 'Secondary, lit'],
        ['third', 'Third'], ['third-lit', 'Third, lit'], ['well', 'Well']];
    sheet.className = 'themes';
    for (const { value, label } of THEMES) {
        const theme = el('section', 'theme'), swatches = el('div', 'swatches');
        theme.dataset.theme = value;
        for (const [role, name] of ROLES) {
            const swatch = el('span', '', name);
            swatch.style.background = `var(--${role})`;
            swatches.append(swatch);
        }
        theme.append(el('span', '', label), swatches);
        sheet.append(theme);
    }
}

function parts() {
    sheet.className = 'parts';
    let column;
    const startColumn = () => sheet.append(column = el('div'));
    const part = (name, build) => {
        const box = el('section', 'part');
        box.append(el('h2', '', name));
        column.append(box);
        build(box);
    };
    /** Several controls in one part, spaced as in a panel. */
    const group = box => { const g = el('div', 'dp-group'); box.append(g); return g; };
    const canvas = (box, height, kind = '') => {
        const wrap = el('div', `canvas-wrap ${kind}`.trim()), c = el('canvas');
        wrap.style.height = `${height}px`;
        wrap.append(c);
        box.append(wrap);
        return c;
    };
    const mount = box => { const m = el('div'); box.append(m); return m; };

    startColumn();   // controls
    part('Theme', b => addSelect(b, { label: 'Theme', value: document.documentElement.dataset.theme, options: THEMES, onChange: id => {
        params.set('theme', id);   // drawings read the colors once, when they load
        location.search = params;
    } }));
    part('Play', b => {
        const button = el('button', 'dp-play', 'Play'), source = { playing: false, start() { this.playing = true; }, stop() { this.playing = false; } };
        b.append(button);
        wirePlayButton(button, source, () => {});
    });
    part('Button', b => addButtons(b, { label: 'Clear', onClick() {} }));
    part('Record', b => b.append(el('button', 'dp-btn dp-record', 'Record')));
    part('Toggle', b => { const g = group(b); addCheckbox(g, { label: 'Shuffle', checked: true }); addCheckbox(g, { label: 'Reverse' }); });
    part('Choice', b => addChoice(b, { value: 'a', options: [{ value: 'a', label: 'Scale' }, { value: 'b', label: 'Phrases' }] }));
    part('Slider', b => { const g = group(b);
        addRange(g, { label: 'Cutoff', min: 40, max: 20000, step: 1, value: 1200, scale: 'log' });
        addRange(g, { label: 'Level', min: 0, max: 1, step: 0.01, value: 0.4, voice: 'secondary' }); });
    part('Menu', b => addSelect(b, { label: 'Key', value: 'C', options: ['C', 'D', 'E', 'F', 'G'].map(k => ({ value: k, label: k })) }));
    part('Section', b => addRange(addSection(b, 'Reverb'), { label: 'Mix', min: 0, max: 1, step: 0.01, value: 0.3 }));
    part('Readout', b => addReadout(b, { label: 'Scale', value: 'Major' }));
    startColumn();   // inputs
    part('Keyboard', b => { const m = mount(b); m.className = 'dp-keyboard';
        const keys = new Keyboard(m, { octaves: 1, computerKeys: false }); keys.setLit([60, 64, 67]); keys.setPlayed([71]); });
    part('Pads', b => { const pads = new ScalePads(mount(b), { rows: 2 });
        pads.setScales([{ label: 'major pentatonic', notes: ['C', 'D', 'E', 'G', 'A'] }]); pads.setLit([60, 64, 67]); });
    part('Steps', b => { const grid = new StepGrid(canvas(b, 0, 'dp-strip'), {});
        const rock = clonePattern(STYLE_PATTERNS.find(p => p.id === 'rock'));
        grid.update({ ...rock, tracks: rock.tracks.filter(t => t.steps.some(Boolean)) }); grid.setStep(4); });
    part('Chord row', b => { const row = new ChordChart(canvas(b, 24), { plain: true });
        row.update({ chords: ['Dm7', 'G7', 'Cmaj7'].map(symbol => ({ symbol, beats: 4 })) }); row.setChord(1); });
    part('XY pad', b => new XYPad(canvas(b, 128)));

    startColumn();   // pictures
    const tone = createInstrument('sawtooth');
    part('Wave', b => { const scope = new Scope(canvas(b, 128), tone.output);
        scope.waveform.getValue = () => Float32Array.from({ length: 4096 }, (_, i) => 0.35 * Math.sin(i / 40) + 0.12 * Math.sin(i / 20)); });
    part('Spectrum', b => { const scope = new Scope(canvas(b, 128), tone.output, { mode: 'spectrum' });
        scope.fft.getValue = () => Float32Array.from({ length: 4096 }, (_, i) => (i % 19 < 2 ? -18 - i / 14 : -120)); });
    part('Piano roll', b => new CounterpointView(canvas(b, 128), { position: () => 3 }).update([
        { color: 'secondary', notes: [[60, 64, 67], [57, 60, 65]].flatMap((chord, i) => chord.map(row => ({ row, at: 4 * i, beats: 4 }))) },
        { color: 'primary', notes: [79, 77, 76, 74, 76, 79, 81, 79].map((row, at) => ({ row, at, beats: 1 })) }], { beats: 8 }));
    part('Slices', b => { const view = new SampleView(canvas(b, 128));
        const data = Float32Array.from({ length: 16000 }, (_, i) => Math.exp(-(i % 4000) / 900) * Math.sin(i / 3) * (0.6 + 0.4 * Math.sin(i / 2100)));
        view.update({ getChannelData: () => data, loaded: true }, 4); view.setSlice(1); });
    part('Cycle', b => new CycleView(canvas(b, 176), { shapes: true }).update(polyrhythmPattern(3, 4), 1));
    part('Envelope', b => new EnvelopeView(canvas(b, 128), { hold: 0.8, span: 1.6 }).update({ attack: 0.15, decay: 0.3, sustain: 0.5, release: 0.5 }));
}

(params.get('sheet') === 'themes' ? themes : parts)();
