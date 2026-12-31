import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { createInstrument } from '../../lib/audio/instruments.js';
import { EchoLine } from '../../lib/audio/effects.js';
import { NoteLoop } from '../../lib/audio/sequence.js';
import { PHRASE, PHRASE_STEPS, makeCopy, phraseParts } from '../../lib/audio/counterpoint.js';
import { CounterpointView } from '../../lib/demo/CounterpointView.js';
import { addChoice, addRange, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// One player repeats a phrase of two bars, and a feedback delay plays it back Delay beats later,
// again and again, each time softer: the other voices of the canon are its echoes.
const BEATS = 16, TEMPO = 100, HEARD = 0.12, MOST = 3;
let delay = 4, feedback = 0.75;

const master = new MasterBus();
const echo = new EchoLine().connect(master.input);
const string = createInstrument('string').connect(echo.input);
const status = document.getElementById('status');
status.textContent = 'Working out the strings…';
string.ready.then(() => { status.textContent = ''; });

const loop = new NoteLoop(string, { beats: BEATS, tempo: TEMPO });
const view = new CounterpointView(document.getElementById('canvas'), { position: () => loop.position(), firstPass: () => loop.firstPass });

function refresh() {
    echo.set({ time: delay * 60 / TEMPO, feedback });
    const played = [0, PHRASE_STEPS], voices = [played.map(start => makeCopy({ start }))];
    // As many echoes as are loud enough to follow.
    for (let k = 1; k <= MOST && feedback ** k > HEARD; k++) voices.push(played.map(start => makeCopy({ start: start + 2 * k * delay, color: k })));
    const parts = voices.map(copies => phraseParts(PHRASE, copies, BEATS));
    loop.notes = parts[0].flatMap(p => p.notes);
    // The latest echo at the back, the player in front.
    view.update(parts.reverse().flat(), { beats: BEATS, bar: 4 });
}

const button = document.getElementById('play');
// Stopping the player stops the echoes too.
wirePlayButton(button, {
    get playing() { return loop.playing; },
    start: () => loop.start(),
    stop: () => { loop.stop(); echo.clear(); },
}, startAudio);
button.addEventListener('click', () => view.invalidate());
const controls = document.getElementById('controls');
addChoice(controls, {
    options: [{ value: '2', label: '2 beats' }, { value: '4', label: '4 beats' }, { value: '6', label: '6 beats' }],
    value: '4',
    onChange: v => { delay = Number(v); refresh(); },
});
addRange(controls, { label: 'Echo', min: 0, max: 0.95, step: 0.01, value: feedback, onChange: v => { feedback = v; refresh(); } });
unwrap(controls);
refresh();
