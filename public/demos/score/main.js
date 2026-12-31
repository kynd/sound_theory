import { startAudio, MasterBus } from '../../lib/audio/AudioEngine.js';
import { createInstrument } from '../../lib/audio/instruments.js';
import { SCORE_LINES, ProgressionPlayer, progressionSounds } from '../../lib/audio/chords.js';
import { ScoreView } from '../../lib/demo/ScoreView.js';
import { addCheckbox, unwrap } from '../../lib/demo/controls.js';
import { wirePlayButton } from '../../lib/demo/panel.js';

// ?line= picks the line (an id in SCORE_LINES).
const LINE = SCORE_LINES.find(l => l.id === new URLSearchParams(location.search).get('line')) ?? SCORE_LINES[0];

const master = new MasterBus();
const part = ({ id, level }) => {
    const instrument = createInstrument(id).connect(master.input);
    instrument.output.gain.value = 10 ** (level / 20);
    return instrument;
};
const sounds = progressionSounds(LINE);
const backing = part(sounds.chords), melody = part(sounds.melody);
const drums = LINE.drums ? part({ id: 'drums', level: 0 }) : null;

const status = document.getElementById('status');
status.textContent = 'Loading samples…';
Promise.all([backing.ready, melody.ready]).then(
    () => { status.textContent = ''; },
    () => { status.textContent = 'The samples could not be loaded.'; });

const view = new ScoreView(document.getElementById('canvas'));
view.update(LINE);
const player = new ProgressionPlayer(backing, { melodyInstrument: melody, bassInstrument: sounds.bass ? backing : null, drums, onMelody: i => view.setNote(i) });
player.setProgression(LINE);

const controls = document.getElementById('controls');
addCheckbox(controls, { label: 'Backing', checked: true, onChange: on => player.setBacking(on) });
unwrap(controls);

wirePlayButton(document.getElementById('play'), player, startAudio);
