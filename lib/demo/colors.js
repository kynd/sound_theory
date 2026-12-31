/**
 * The colors a demo draws with, by role. A demo never names a color: demo-ui.css gives each
 * role its color in the page's theme (set by frame.js), and this reads them once, when the
 * demo loads.
 *
 * - `ground` is the background, `well` anything empty or idle, `ink` text and exact places
 *   (waves, playheads, knobs), `record` recording and nothing else.
 * - The voices, each at rest and lit: `primary` is what one controls or follows (a melody),
 *   `secondary` what goes with it (chords, a spectrum), `third` one more part (a bass).
 *   `fourth`, a gray, is for four parts that cross each other, and nothing else.
 * - A highlight goes one step up: what is empty at rest takes a voice's resting color, what
 *   already has that color takes the lit one. A large area is never lit; a thin line or a
 *   small mark among black ones is lit from the start.
 */
const style = getComputedStyle(document.documentElement);
const role = name => style.getPropertyValue(`--${name}`).trim();

export const COLORS = {
    ground: role('ground'), well: role('well'), ink: role('ink'), record: role('record'),
    primary: role('primary'), primaryLit: role('primary-lit'),
    secondary: role('secondary'), secondaryLit: role('secondary-lit'),
    third: role('third'), thirdLit: role('third-lit'),
    fourth: role('fourth'), fourthLit: role('fourth-lit'),
};

/** `a` mixed toward `b` by `t` (0-1), both written `#rrggbb`. */
export function mix(a, b, t) {
    const [p, q] = [a, b].map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
    return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** An empty step while it sounds. */
COLORS.wellNow = mix(COLORS.well, COLORS.ink, 0.14);

export const VOICES = ['primary', 'secondary', 'third', 'fourth'];

/** The color of a voice, by name or by its place in a series (which repeats after the four). */
export function voiceColor(voice, lit = false) {
    const name = typeof voice === 'number' ? VOICES[voice % VOICES.length] : voice;
    return COLORS[lit ? `${name}Lit` : name];
}
