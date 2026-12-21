/**
 * Wires every `.dp-section` in the document so clicking its header collapses it.
 *
 * Shared rather than repeated per demo, so a section behaves the same everywhere.
 * Mark a section `class="dp-section collapsed"` to have it start closed.
 */
export function wireCollapsibles(root = document) {
    root.querySelectorAll('.dp-section-hd').forEach(header => {
        header.addEventListener('click', () => {
            header.closest('.dp-section')?.classList.toggle('collapsed');
        });
    });
}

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

/**
 * Wires a button that starts and stops a continuous source (anything with `start()`,
 * `stop()`, and `playing`). The button reads Play, green, or, while the source plays,
 * Stop, white with black text. `startAudio` is called first, since the click is the
 * user gesture that unlocks audio, but not awaited (see startAudio). Only one demo on a
 * page plays at a time: Play stops the others, and Play in another stops this one.
 */
export function wirePlayButton(button, source, startAudio) {
    // While playing, the button reads Stop and turns white (`.playing` in demo-ui.css).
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
    // Returned so a source that stops by itself (a Sequence) can update the label.
    return sync;
}
