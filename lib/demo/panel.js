import { restAudio } from '../audio/AudioEngine.js';

const PLAY_MESSAGE = 'demo-play';

/**
 * Tells the other demos on the page that this one starts playing, so they stop (see
 * onOtherPlay). Each demo is a frame of its own, so the message goes to every other frame
 * of the page. `wirePlayButton` calls it; a play button wired by hand calls it itself.
 */
export function stopOtherDemos() {
    const page = window.parent;
    for (let i = 0; i < page.length; i++) {
        if (page[i] !== window) page[i].postMessage(PLAY_MESSAGE, '*');
    }
}

/** Runs `callback` when another demo on the page starts playing. */
export function onOtherPlay(callback) {
    window.addEventListener('message', e => {
        if (e.origin === window.location.origin && e.data === PLAY_MESSAGE) callback();
    });
}

// Whatever a demo does when another starts playing, its audio engine sleeps once it is silent.
onOtherPlay(restAudio);

/**
 * For a sound that dies away by itself: moving one of `sliders` while it rings plays it again,
 * with the new setting, when the slider is let go. `sync` is what wirePlayButton returned.
 */
export function replayOnRelease(player, sync, ...sliders) {
    for (const slider of sliders) {
        let ringing = false;
        slider.addEventListener('input', () => { ringing ||= player.playing; });
        slider.addEventListener('change', () => {
            if (ringing) { player.start(); sync(); }
            ringing = false;
        });
    }
}

/**
 * Wires a button that starts and stops a continuous source (anything with `start()`,
 * `stop()`, and `playing`): a big circle (`.dp-play`) with a sign for Play or, lit, for Stop,
 * and its name for a screen reader. `startAudio` is called first, since the click is the
 * user gesture that unlocks audio, but not awaited (see startAudio). Only one demo on a
 * page plays at a time: Play stops the others, and Play in another stops this one.
 */
export function wirePlayButton(button, source, startAudio) {
    const sync = () => {
        button.textContent = source.playing ? 'Stop' : 'Play';
        button.classList.toggle('playing', source.playing);
    };
    button.addEventListener('click', () => {
        if (source.playing) source.stop();
        else { stopOtherDemos(); startAudio(); source.start(); }
        sync();
    });
    onOtherPlay(() => {
        if (source.playing) source.stop();
        sync();
    });
    sync();
    // Returned so a source that stops by itself (a sound that dies away) can update the label.
    return sync;
}
