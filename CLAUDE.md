# Study of Sound

The series is titled "Study of Sound 音の研究" (slug `study-of-sound`). It was called Sound Theory, and the
repository, the content folder, and the names in the code still are (`sound-theory/`, `SOUND_THEORY_ORDER`).

Notes on sound and music theory, with playable demos. It will be merged into the
writing site (kynd.info/writing, repo `kynd/writing`), so the site setup is a copy of
that repo: Astro 4, the `docs` content collection, `DocLayout.astro`, `Sidebar.astro`,
`Breadcrumbs.astro`, KaTeX, the semantic search index, and the gh-pages deploy.
`documentation.md` (copied from writing) is the authority for the site's conventions;
read it before writing a page.

## Merging into writing

Keep everything mergeable by copying, with no rewriting:

- The base path is `/writing`, the same as the real site. The dev server is at
  `http://localhost:4321/writing/`.
- All series content lives in `src/content/docs/sound-theory/`. The root
  `src/content/docs/index.md` only links to it and is not merged.
- Slugs must be unique across the whole writing collection. Writing already has
  `wave`, `about-wave`, `sine-waves-and-additive-synthesis`, and `sound-visualization`;
  check before adding a slug.
- Pages go to the writing repo with the release tool (`npm run release`), never by hand: see
  `docs/release.md`. The order, ideas for posts, and the state are in `release/`, shown on the Release Plan
  page (`/release-plan`). A new page needs an entry in `release/plan.json`.
- `DocLayout.astro` is writing's file with ten additions, all to be carried over:
  `'sound-theory'` in `SECTION_ORDER`, the `SOUND_THEORY_ORDER` map and its sort
  (recursive, so the category folders and the pages in each are ordered), the demos' themes
  (`DEMO_THEMES` by category folder, `DRAFT_THEMES` for single pages, `data-demo-theme` on
  `<html>`, and the `--demo-play` colors), the `.demo-wrap`, `.demo-record`, and `.demo-open` styles (with the phone thumbnail's media
  query), the two `<script>`s at the end of `<body>` that load
  `public/lib/page/demoRecorder.js` and `demoLink.js`, the header's see-through white bar
  and its search box that fits between the buttons on a phone, the `scroll-padding-top` that
  keeps a linked section's heading out from under that bar, a callout's (`aside`) margins, the same
  as a paragraph's, and space between its paragraphs, except after a title line (`<p class="aside-title">`), and `.soon` ("coming soon"). Add every
  new page to `SOUND_THEORY_ORDER`.
- Miscellany is open to any topic, in no order.
- Pages are grouped into categories, one folder each under `sound-theory/`, with an
  `index.md` that introduces the category in a sentence or two ("Let's look at…", 「〜見ていきましょう」), without
  going through its pages, and then lists them as plain bullets of
  full titles (`-   [Sound Waves 音の波](/sound-waves)`), with no descriptions. The series
  index lists every category the same way, its pages nested under it, then Credits
  (`sound-credits.md`, beside the categories), then
  the Release Plan (not published), then the Working Draft category (pages set aside) last (the
  style of writing's own section pages). A new page goes in its category's folder, both lists, and `SOUND_THEORY_ORDER`. Slugs stay short and flat
  (`/syncopation`), whatever the folder.
- `astro.config.mjs` adds two plugins, to be carried over: `remarkExternalLinksNewTab`
  and `rehypeExternalRawLinks`. Links to other sites (http/https) open in a new tab on
  every page, markdown links and raw HTML `<a>` (asides, bookmark cards) alike.
- Demos, the audio library, and their styles live under `public/demos/`,
  `public/lib/`, and `public/styles/`, which writing does not use.

## Writing pages

Follow `documentation.md`. In short:

- Frontmatter: `title: "English Title 日本語タイトル"` and `slug: short-slug`.
- English paragraph, then its Japanese paragraph. Headings: the English heading, then
  the Japanese heading at the same level (`# Sine Wave` / `# サイン波`).
  When the Japanese heading would read the same (`# 12/8`, a progression with a song
  title in parentheses), keep only the English one.
- Don't frame an idea as jazz (「ジャズの〜」): no "the jazz sound", "in jazz you play…", "jazz vocabulary", in section names,
  page text, posts, and demo labels alike. Describe what it does instead. The word is fine as a fact: a musician, a
  standard, a style or a period in history, a set name (jazz minor, jazz blues), a list of genres.
- Don't join sentences or clauses with an em dash (—) or a semicolon, in English or Japanese (「――」「；」), on pages and in
  release posts alike. Use a period, a comma, a colon, parentheses, or a word that says how they relate ("because", "but").
  The en dash in ranges and names (ii–V–I, Karplus–Strong) is fine.
- In Japanese, avoid 「各」: write 「それぞれの〜」 (or rephrase: 「どの〜も」, 「〜ごと」)
  instead of 「各和音」, 「各小節」, and so on. This also covers set words like 「世界各地」
  (「世界中」).
- In Japanese, count with Arabic numerals: 「1つ」「2つ」「1個」「1人」「1組」「3回」, not
  「一つ」「一人」. Words that only contain a numeral keep their kanji: 一般, 一部, 一緒, 唯一,
  一定, 五音音階, 十二音, and set phrases (一つひとつ, 一段, 一度に, もう一度, 二度と).
  「一度」 for "once" stays in kanji too, since 「1度」 is the interval.
  Hiragana 「ひとつ」 (ひとつの主音) stays as it is.
- In Japanese, a triad is 「トライアド」, never 「三和音」: 「メジャー・トライアド」,
  「マイナー・トライアド」, 「ディミニッシュ・トライアド」, 「オーギュメント・トライアド」.
- In Japanese, a diminished seventh chord is 「ディミニッシュ・セブンス」, never 「減七の和音」
  (「ディミニッシュ・セブンスのアルペジオ」).
- In Japanese, a tritone is 「トライトーン」. Only its first appearance on the site, on
  Sevenths and Tensions, gives 「トライトーン（三全音）」; everywhere else, never 「三全音」.
  For a distance ("a tritone away"), write 「全音3つ離れた」, not 「トライトーン離れた」.
- In Japanese, the melody of a song, or one the reader makes up, is 「メロディ」 (no final 「ー」):
  「曲のメロディ」, 「メロディを作ってみましょう」. 「旋律」 is for theory and for melody in general:
  improvised lines, counterpoint (「旋律線」), modes and ragas, and set names (「旋律のイディオム」,
  「旋律的短音階」).
- In Japanese, titles keep their original language, written as in the English text: songs
  and pieces inside 「」 (「Let It Be」, 「Autumn Leaves」, 「Fontana Mix」), albums, films,
  and books inside 『』 (『Kind of Blue』, 『West Side Story』, 『The Real Book』), never a
  katakana or translated title (「レット・イット・ビー」, 「枯葉」, 『カインド・オブ・ブルー』).
  Titles that are Japanese, or written in kanji, to begin with stay so (「さくら」,
  「丸の内サディスティック」, 『易経』).
- A song, piece, or album is credited without its year: "[Blue Bossa](…)" (Kenny Dorham), never
  (Kenny Dorham, 1963), and no parentheses at all when there is only the year. Dates stay for people, periods,
  films, books, and instruments, and in a sentence that is about when something happened.
- Every song link must play. Check new YouTube links with the oEmbed endpoint for the uploader
  and the watch page's `playabilityStatus` (`OK`, not `UNPLAYABLE`); prefer the label's own
  upload (a "Topic" or VEVO channel) when it plays.
- Chord symbols write diminished and half-diminished chords as `dim`, `dim7`, and `m7♭5`
  (Bdim, C♯dim7, Dm7♭5), in the text and in demo labels alike. Roman numerals keep `°`
  and `ø` (vii°, ♯i°7, iiø7). The other forms (C°, C°7, Cø7) are introduced once, on
  Diatonic Chords, Other Chords, and Sevenths and Tensions; elsewhere they appear only
  where a sentence is about the notation itself.
- In Japanese, the minor scales are 「ナチュラル・マイナー」, 「ハーモニック・マイナー」, and
  「メロディック・マイナー」, never 「自然短音階」「和声的短音階」「旋律的短音階」 alone. On each
  page, the first mention gives the Japanese name in parentheses:
  「ハーモニック・マイナー（和声的短音階）」.
- In Japanese, the scales are 「メジャー・スケール」 and 「マイナー・スケール」 (「Cメジャー・スケール」, always with
  「スケール」), never 「長音階」 or 「短音階」. Only their first appearance on the Scales page gives the other
  name: 「メジャー・スケール（長音階）」, 「マイナー・スケール（短音階）」. Keys stay 「長調」 and 「短調」,
  intervals 「長3度」 and 「短3度」, and a scale in general 「音階」.
- In Japanese, a mode is 「モード」, never 「旋法」: 「チャーチ・モード」, 「ドリアン・モード」,
  「モード的」. The Church Modes intro alone gives 教会旋法 as the other name.
- In Japanese demo instructions, invite rather than instruct: 「〜てみましょう」, not
  「〜てください」 or 「〜てみてください」 (「**Play**を押してみましょう」). Cross-references
  keep 「〜を参照してください」.
- Bold in Japanese: `**` does not close after full-width punctuation followed by text
  (`**長調（メジャー）**の` breaks), nor open after text followed by a symbol (`と**♭VII7**`).
  Keep the punctuation outside the bold (`**長調**（メジャー）の`), or use `<strong>`.
- Lists: all English items, then the Japanese intro and all Japanese items. Do not
  interleave.
- A bullet that starts with a keyword or a name and a colon has it in bold, in both languages: `**Major:** a major third…`,
  `**メジャー・トライアド：** 長3度の…`. Bullets that are whole sentences or links stay plain.
- Block math goes between `$$` lines of their own. `$$…$$` on one line renders inline,
  despite what `documentation.md` shows. Use `\dfrac`, not `\frac`.
- Internal markdown links use the short slug (`[Sound Waves](/sound-waves)`). A link to a
  section adds the English heading's id, in Japanese too (`/syncopation#anticipation`): the
  page renames the Japanese headings' ids to `section`, `section-2`, and so on. Raw HTML
  `href`/`src` need the full prefix (`/writing/...`).
- Callouts (`<aside>`) have no icon: no 💡 and no `aside-icon` span, despite what `documentation.md` shows.
  Text pasted from Notion brings the light bulb along, so leave it out.
- Every recording a demo uses is listed on Credits (`/sound-credits`), with its author, a link, and its
  license. Add a new one there in the same change.
- Embed a demo with:

  ```html
  <div class="demo-wrap"><iframe src="/writing/demos/<name>/index.html" title="…" allow="autoplay" loading="lazy"></iframe></div>
  ```

  No "Open full size" link (or any other link to the demo) is written with it: on a phone
  the page adds its own (see "Phones" in the demo style rules). Demos are not
  given `?embedded`: they fill the iframe. A small "record ●" button appears under every
  embedded demo by itself (`demoRecorder.js`); do not add one by hand. The frame's height is
  set inline (`style="height: 208px"`), a multiple of 16px that just fits the demo:
  `demoHeight()` in the demo's frame gives it (`frame.js`), at the width the page gives.
- **Explaining demos:** the body text says what a demo shows about the subject and what to
  listen for, and leaves out the rest. (The demo itself adds no titles or explanations;
  see the demo style rules.)
  - Leave out:
    - Common controls: Play, Example, Key, Root, Tempo, clicking a chord or key. Explain
      each once, on the first page that uses it. No "The demo plays in C, as in the text;
      choose a Key…" sentence.
    - What the demo already shows: chord names, Roman numerals, key, tempo, instruments,
      number of bars, menu items.
    - Colors and layout that work as on other pages (the piano roll, the chords' and the
      melody's colors).
    - Small behaviors found by trying: a menu changing to Custom, a control's limits,
      looping.
    - Anything the section has already said. An example the text above covers is not
      described again.
  - Keep:
    - What makes each example different, when that is the point of the section.
    - What to listen for, compare, or try.
    - A control or display new to the series, or one that means something different here.
      A less obvious one (dragging a hit up or down in a drum grid) keeps a few words on
      each page.
    - Anything needed to avoid a misunderstanding (waves drawn at a lower pitch than they
      sound, a simplified arrangement).
    - Song, composer, and recording credits.
  - Form: name an example in bold only when saying something about it; never list the
    whole menu. One short paragraph, or none if the section already prepares the reader.
    Cut the English and the Japanese together.
- A demo under a line reading `[ALT]` is an alternative to the one above it, waiting for the user to
  choose. Keep both until then; the text does not mention it.
  When a page has more than one, number and name them (`[ALT 2 - organ and guitar]`), so they are easy to refer to.
- After adding or changing pages, run `npm run build:index` to refresh
  `public/search-index.json`.

## Library rules

- Demos never own logic. A demo page (`public/demos/<name>/index.html` + `main.js`)
  composes library classes and wires controls. Logic another demo could want belongs in
  the library. The library never imports from a demo.
- `public/lib/audio/` makes and shapes sound: `AudioEngine.js`, `instruments.js`,
  `effects.js`, `effectLoops.js`, `additive.js` (with `Chord`), `tuning.js`, `scales.js`, `sequence.js`, `rhythm.js`,
  `chords.js`, `granular.js`, `gesture.js`, `sampler.js`, `spectral.js`, `vibration.js`,
  `strings.js`, `roughness.js`, `waves.js`, `rooms.js`, `grains.js`, `fm.js`, `player.js`,
  `improvise.js`, `motif.js`, `counterpoint.js`, `models.js` (the synthesizer pages' sound models),
  `palettes.js` (other sounds for the progressions), `percussion.js` (133 drum and percussion sounds), `grooves.js`
  (rhythm patterns with free timing), `pulses.js` (with `worklets/pulses.js`).
  No DOM.
- `public/lib/demo/` is shared demo support: `frame.js` (loaded as a plain script), `viewport.js`, `panel.js`, `controls.js`,
  `colors.js`, `Keyboard.js`, `Scope.js`, `PartialsView.js`, `BeatView.js`,
  `FifthsRing.js`, `ScaleView.js`, `CycleView.js`, `PulseView.js`, `StepGrid.js`,
  `ProgressionView.js`, `ChordChart.js`, `XYPad.js`, `DrawPad.js`, `SampleView.js`,
  `PaintGrid.js`, `EnvelopeView.js`, `TetrachordView.js`, `LoopView.js`, `GrooveView.js`,
  `ChordCircle.js`, `PolyGrid.js`, `ScalePads.js`, and the pictures of vibration and waves
  built on `CanvasView.js`: `PlateView.js`, `DrumheadView.js`, `StringView.js`,
  `RoughnessView.js`, `LissajousView.js`, `RippleTankView.js`, `RoomView.js`,
  `GrainView.js`, `PhasorView.js`, `ScoreView.js` (a melody on a staff), and the views of counterpoint,
  `CounterpointView.js` (several lines in a loop) and `PhraseEditor.js` (a grid to write a phrase on), `LevelView.js` (how loud a loop is before and after an effect),
  `SynthViews.js` (a synth's filter and envelope, small),
  `HitRoll.js` (a rhythm pattern to edit, off the grid too),
  and `ChimesView.js` and `PulseTrainView.js`.
- Every structural change updates `docs/audio-library.md` in the same change. When a
  group of classes shares behavior, write it once as a "common" section.
- Demo chrome comes from the `dp-*` classes in `public/styles/demo-ui.css`. A new
  control becomes a `dp-*` component there and a function in `controls.js`. Every demo loads
  `public/lib/demo/frame.js` before the stylesheet.

## Demo style rules

The Demo Style page (`/demo-style`) shows the style, agreed with the user: color roles, four
themes, and a shape for each control. Every demo is in it, the copied ones of Synthesizers and
Instruments and of Transforming Sound (`public/demos/sound-maker/`) too, which keep their own
drawing library and samples. Apply these rules to every demo, in CSS and on canvas alike.

- **One text style:** one font (Google Sans Code, monospace, `--font`), 13px, weight 400. No
  sans serif, no bold titles, no larger headings. Hierarchy comes from order and space.
- **Black text everywhere:** so every fill must be bright enough to carry it (at least 4.5 to
  1 against ink).
- **White background:** `--ground`, in every theme, for the panel and the picture alike. No
  borders, shadows, rules, grid lines, or nested boxes; separate things with space. The
  exceptions are notation (a staff's lines, bar lines, stems) and a piano roll's bar lines
  (thin, ink at 15%).
- **Roles, never colors:** a demo, a view, or a style names a role (`COLORS.primary`,
  `var(--primary)`), and the theme fills it in. Never write a color literal.
  - Ground: the background. Ink: text, scores, waves, playheads, exact values.
  - Well (a pale gray): anything empty or idle: slider tracks, unused steps, menus, white keys.
  - Primary: what one controls or follows: Play, sliders, switches that are on, the melody, the
    keys the user plays.
  - Secondary: what goes with it: chords, the backing, a spectrum, the parts that add up to a
    wave, the arrow of a menu.
  - Third: one more part (a bass, the hi-hat). Fourth, a gray, only when four parts cross.
  - Record: the Record button only.
- **Four themes, by category:** Sound (Sound and Timbre, Synthesizers and Instruments,
  Transforming Sound), Harmony (Pitch and Scales, Chords, Harmony and
  Progressions, Modern Harmony), Rhythm, and Playing (Melody and Phrasing, Advanced Ideas for Improvising, Miscellany).
  The page sets it; `?theme=` in a demo's address overrides it.
- **Color says what, black says exactly where:** a wave is a black line, over its thin
  secondary components (two that cross all along, as in `BeatView`, take the third and the primary
  colors); a knob, a playhead, and a hand are black.
- **Highlights go one step up:** what is empty or white at rest (a slice, a pad, a white key, a
  chord's name) takes the voice's resting color; what already has that color takes its `-lit`
  one; small black marks and thin lines (a notehead, a black key) are lit at once. A large area
  is never lit.
- **A shape for each control:** Play is a big circle with a sign and no text (top right of a
  side panel, left of controls below a picture, centered on a phone); a button is a pale pill (one that plays a chord sounds and lights up only while
  held, like a key: `onPress` and `onRelease`);
  a toggle is a switch beside its name; a choice is a trough with the chosen option filled; a
  slider is a thin track with a black knob; a menu is a box with a colored end; a section is a
  name with a small arrow. Build them with `controls.js`; don't add margins or styles in a demo.
- **One focus ring:** 2px of ink, 2px outside the shape, for every control. A frame keeps 4px at
  its sides for it (`--edge`), and the page sets frames 4px wider than the text on each side.
- **Play goes on until Stop:** everything loops. What has an ending (a cadence, a scale, a list of chords) rests for
  about a bar before it repeats: a progression without `loop`, a `Sequence` with `rest`. Only a single sound that dies
  away (a pluck, a stroke, a clap) stops by itself.
- **No setting stops the sound.** While playing:
  - A change in how it sounds (key, tempo, tuning, sevenths, backing, instrument, any slider) keeps the place. A new key
    is heard at once.
  - Choosing something else to play (Example, Scale, Pattern, Phrases, New line) starts it from the top.
  - A sound that dies away plays again with the new setting if it is still ringing, when the slider is let go
    (`replayOnRelease`).
- **A setting never starts the sound.** When stopped, only Play or something struck (a key, a pad, a chord, a string)
  sounds, or a recording just made or opened.
- **Nothing is cut off by a setting:** the frame grows when a section unfolds or a row is added
  (`frame.js`), and a menu whose longest option does not fit beside its name puts the box below
  the name. Check every option of a new demo at 786px and at 375px.
- **No titles or explanations in demos:** a demo shows controls, their labels, and live values
  only. Anything the page's body text already says does not appear in the panel or on the
  canvas. A status line (such as "Loading samples…") is allowed while it has something to
  report; it is empty otherwise.
- **No readouts the controls already give:** no derived values (period, nearest note) and no
  axis labels for things the page explains. A slider's readout is the exact value applied (log
  sliders snap to `step`; Hz is shown in whole numbers, never abbreviated).
- **No "Open full size" links:** a demo is only embedded on its page. Phones are the exception,
  and the page handles it.
- **Phones:** on a page, every demo is a faded 2:1 thumbnail that cannot be used in place, with a
  centered "Demo ↗" button in the theme's primary; a tap anywhere on it opens the demo in a new
  tab (`demoLink.js`, `DocLayout.astro`, windows up to 645px wide). There it is one scrolling
  column, never squeezed: the picture, the keyboard right below it (without octave names), then
  the controls, 40px tall, sliders two to a row with their names and values above their tracks
  (the Phones section of `demo-ui.css`, frames up to 600px; keep the two widths in step).
- **16px grid:** gaps between parts and frame heights are multiples of 16px. Buttons and menus
  are 32px tall, sliders and switches 24px, controls of a group 8px apart, groups 16px apart.
  Names take 80px (`--label`), so tracks, switches, and boxes start on one line. Every wave or
  spectrum plot is 128px tall (`--plot`). `demo-ui.css` holds all of these.
- **Small pieces are rounded, pictures are square:** 6px corners (`--round`) for keys, pads,
  steps, slices, and menus; pills and circles for what is pressed; the picture itself has none.
- **Fills, not lines:** fill shapes (bars, spectra, keys, a chord on the chord circle). Waves are
  lines.
- **Keyboard full width:** use the stacked layout (`.demo-layout.stacked`); a demo with many
  controls takes the picture across the whole width with controls below (`.under`, `.over`, `.columns`).
- **One demo, two settings:** when two sections need the same demo with one thing changed (pure
  or equal-tempered fifths), reuse the demo with a URL parameter (`?tuning=equal`).
- **Fixed values over extra controls:** when a parameter is not the point of a demo (the
  fundamental in the additive demo, fixed at 220 Hz), fix it and say so in the page text.
  Presets that the page text can describe as settings are left out.
- **Input shaped to the sound:** pitched instruments get piano keys (octave names on the Cs);
  sounds without pitch get pads from the instrument's `pads`.

## Audio rules

- Tone.js via the import map in each demo's `index.html`, pinned to `tone@15.1.22`
  (`+esm` build from jsDelivr). Raw Web Audio is available through
  `Tone.getContext().rawContext`.
- Importing `AudioEngine.js` sets Tone's `lookAhead` to 0 so notes play when a key is
  pressed. A demo that schedules sequences on the Transport can raise it.
- Never use `Tone.PolySynth` directly: use `PolySynth` in `instruments.js`. With
  `lookAhead` 0, Tone's own PolySynth starts scheduled notes a few milliseconds late,
  and some come out silent; the library's version hands them to a voice early.
- Notes are MIDI numbers everywhere in the library (60 = C4). Convert at the edges with
  `midiToNote`, `midiToFrequency`, `nearestNote`.
- Every demo routes sound through one `MasterBus` (volume and limiter).
- Call `startAudio()` inside a user gesture before the first note, and never await it
  before playing: call it, then schedule the note right away. Awaiting lets a quick
  tap's noteOff run before its noteOn, which leaves noise or a synth stuck on.
- Presets live in `INSTRUMENTS` (those made from sound models in `MODELED_INSTRUMENTS`, which the
  menus do not list), effects in `EFFECTS`. Never define either in a demo.
- Effects start transparent (Mix 0, filter fully open).

## Layout

```
src/content/docs/
  index.md                       root (local only, links to the series)
  sound-theory/
    index.md                     series intro, nested page list  slug: study-of-sound
    sound-credits.md             the recordings the demos use, and their licenses
    sound/                       category; index.md has slug: sound-and-timbre
      sound-waves.md  building-waveforms.md  ripple-tank.md  vibrating-strings.md
      chladni-plates.md  rays-in-a-room.md
    pitch/                       category; index.md has slug: pitch-and-scales
      tuning-systems.md  consonance-map.md  lissajous.md  scales.md  church-modes.md
      minor-scales.md  tetrachords.md  other-scales.md
    synthesizers-and-instruments/ category; index.md has slug: synthesizers-and-instruments
      synthesis.md  waveforms.md  noise-as-sound.md  envelopes.md
      subtractive-synthesis.md  additive-synthesis.md  frequency-modulation.md
      fm-arrows.md  karplus-strong.md  struck-objects.md  blown-tube.md
      formant-voice.md  sound-toys.md
    transforming-sound/          category; index.md has slug: transforming-sound
      sound-as-material.md  sampling.md  tape-speed.md  reversed-sound.md
      chopping-samples.md  granular-synthesis.md  grains-in-time-and-frequency.md  time-stretching.md
      spectral-freeze.md  effects.md  feedback-delay.md  sound-convolution.md  ring-modulation.md
      distortion.md  resonators.md  cross-synthesis.md  layering.md
    rhythm/                      category; index.md has slug: rhythm-and-time
      pulse-and-cycles.md  time-signatures.md  rhythm-and-feel.md  syncopation.md
      rhythm-patterns.md  polyrhythm.md  polymeter.md  articulation.md
    chords/                      category; index.md has slug: chords
      diatonic-chords.md  chord-types.md  seventh-chords.md  minor-key-chords.md
      chord-notation.md  chord-voicing.md
    harmony/                     category; index.md has slug: harmony-and-progressions
      functional-harmony.md  diatonic-progressions.md  tension-and-resolution.md
      secondary-dominants.md  tritone-substitution.md  subdominant-minor.md
      using-diminished-sevenths.md  non-diatonic-progressions.md  reharmonization.md
      blues.md
    melody/                      category; index.md has slug: melody-and-phrasing
      pentatonic-improvisation.md  melody-in-one-key.md  theme-and-development.md
      counterpoint.md  imitation-and-canon.md  bass-lines.md
    improvisation/               category; index.md has slug: advanced-improvising
      outlining-changes.md  walking-bass.md  bebop-scale.md  minor-chord-scales.md
      two-five-improvisation.md  improvising-on-other-chords.md  stella-by-starlight.md
    modern-harmony/              category; index.md has slug: modern-harmony
      non-functional-harmony.md  modal-harmony.md  upper-structure-triads.md
      triads-in-scales.md  pentatonics-on-other-roots.md  playing-outside.md
      fourths.md  coltrane-changes.md
    miscellany/                  category; index.md has slug: miscellany
      choice-and-possibility.md  outside-equal-temperament.md  idioms.md
      breaking-conventions.md  minimal-music.md
    release-plan/                index.md has slug: release-plan. Only its entry in the sidebar: the page is
                                 src/pages/release-plan.astro
    working-draft/               category, last in every list; index.md has slug: working-draft.
                                 Not published
      proposed-contents.md (the order of the series, and the reasons)
      melodic-idioms.md  jazz-history.md  contemporary-jazz.md
      demo-style.md (the demos' style)
      sound-sources.md (a record of the instruments, drums, recordings, and effects; the editable
                         rhythm patterns. Add a new instrument, sound, or effect to it)
src/layouts/DocLayout.astro      writing's layout + sound-theory additions
src/components/                  writing's Sidebar and Breadcrumbs
public/lib/audio/                AudioEngine.js  instruments.js  effects.js  effectLoops.js  additive.js
                                 tuning.js  scales.js  sequence.js  rhythm.js
                                 chords.js  granular.js  gesture.js  sampler.js  spectral.js
                                 vibration.js  strings.js  roughness.js  waves.js
                                 rooms.js  grains.js  fm.js  player.js  improvise.js
                                 motif.js  counterpoint.js  models.js  palettes.js
                                 percussion.js  grooves.js  pulses.js  worklets/pulses.js
public/lib/demo/                 frame.js  viewport.js  panel.js  controls.js  colors.js
                                 Keyboard.js  Scope.js  PartialsView.js  BeatView.js
                                 FifthsRing.js  ScaleView.js  CycleView.js  PulseView.js
                                 StepGrid.js  ProgressionView.js  ChordChart.js
                                 XYPad.js  DrawPad.js  SampleView.js  PaintGrid.js
                                 EnvelopeView.js  TetrachordView.js  LoopView.js
                                 GrooveView.js  ChordCircle.js  PolyGrid.js  ScalePads.js
                                 CanvasView.js  PlateView.js  DrumheadView.js  StringView.js
                                 RoughnessView.js  LissajousView.js  RippleTankView.js
                                 RoomView.js  GrainView.js  PhasorView.js  ScoreView.js
                                 CounterpointView.js  PhraseEditor.js  LevelView.js  SynthViews.js
                                 ChimesView.js  PulseTrainView.js  HitRoll.js
public/demos/<name>/             index.html + main.js per demo
public/demos/sound-maker/        demos copied from kynd/sound_maker, with their own lib/ and samples/
public/demos/demo-style/         the parts of the style on one sheet, for the Demo Style page
                                 (?sheet=themes for the colors)
public/styles/demo-ui.css        the style: roles, themes, layouts, and controls
public/lib/page/                 demoRecorder.js  record button under each embedded demo
                                 demoLink.js      link that opens a demo, shown on phones
docs/audio-library.md            library reference (not published)
docs/release.md                  how pages are released to kynd.info/writing
release/                         plan.json  sections.json  state.json  published/ (see docs/release.md)
scripts/release/                 index.mjs  lib.mjs: the release tool
documentation.md                 site conventions (from writing)
scripts/build-index.mjs          search index builder (from writing)
```

## Git

- Never `git push` unless the user explicitly asks, in the writing repo too: porting a page is not publishing it.
