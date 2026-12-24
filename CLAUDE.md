# sound theory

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
- `DocLayout.astro` is writing's file with eight additions, all to be carried over:
  `'sound-theory'` in `SECTION_ORDER`, the `SOUND_THEORY_ORDER` map and its sort
  (recursive, so the category folders and the pages in each are ordered), the
  `.demo-wrap`, `.demo-record`, and `.demo-open` styles (with the phone thumbnail's media
  query), the two `<script>`s at the end of `<body>` that load
  `public/lib/page/demoRecorder.js` and `demoLink.js`, the header's see-through white bar
  and its search box that fits between the buttons on a phone, the `scroll-padding-top` that
  keeps a linked section's heading out from under that bar, and space between the paragraphs of a
  callout (`aside`), except after a title line (`<p class="aside-title">`). Add every
  new page to `SOUND_THEORY_ORDER`.
- Pages are grouped into categories, one folder each under `sound-theory/`, with an
  `index.md` that introduces the category and then lists its pages as plain bullets of
  full titles (`-   [Sound Waves 音の波](/sound-waves)`), with no descriptions. The series
  index lists every category the same way, its pages nested under it, then
  `sound-sources`, then the Working Draft category (pages still to be placed) last (the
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
- Block math goes between `$$` lines of their own. `$$…$$` on one line renders inline,
  despite what `documentation.md` shows. Use `\dfrac`, not `\frac`.
- Internal markdown links use the short slug (`[Sound Waves](/sound-waves)`). A link to a
  section adds the English heading's id, in Japanese too (`/syncopation#anticipation`): the
  page renames the Japanese headings' ids to `section`, `section-2`, and so on. Raw HTML
  `href`/`src` need the full prefix (`/writing/...`).
- Embed a demo with:

  ```html
  <div class="demo-wrap"><iframe src="/writing/demos/<name>/index.html" title="…" allow="autoplay" loading="lazy"></iframe></div>
  ```

  No "Open full size" link (or any other link to the demo) is written with it: on a phone
  the page adds its own (see "Phones" in the demo style rules). Demos are not
  given `?embedded`: they fill the iframe. A small "record ●" button appears under every
  embedded demo by itself (`demoRecorder.js`); do not add one by hand. The frame is 620px tall by default; a demo
  whose controls need less sets its height inline to just fit them (a multiple of
  16px: the panel's 32px padding top and bottom plus its rows), e.g.
  `style="height: 176px"` for a Play button and two sliders.
- **Explaining demos:** the body text says what a demo shows about the subject and what to
  listen for, and leaves out the rest. (The demo itself adds no titles or explanations;
  see the demo style rules.)
  - Leave out:
    - Common controls: Play, Example, Key, Root, Tempo, clicking a chord or key. Explain
      each once, on the first page that uses it. No "The demo plays in C, as in the text;
      choose a Key…" sentence.
    - What the demo already shows: chord names, Roman numerals, key, tempo, instruments,
      number of bars, menu items.
    - Colors and layout that work as on other pages (the piano roll, yellow chords, pink
      melody).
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
- After adding or changing pages, run `npm run build:index` to refresh
  `public/search-index.json`.

## Library rules

- Demos never own logic. A demo page (`public/demos/<name>/index.html` + `main.js`)
  composes library classes and wires controls. Logic another demo could want belongs in
  the library. The library never imports from a demo.
- `public/lib/audio/` makes and shapes sound: `AudioEngine.js`, `instruments.js`,
  `effects.js`, `additive.js` (with `Chord`), `tuning.js`, `scales.js`, `sequence.js`, `rhythm.js`,
  `chords.js`, `granular.js`, `gesture.js`, `sampler.js`, `spectral.js`, `vibration.js`,
  `strings.js`, `roughness.js`, `waves.js`, `rooms.js`, `grains.js`, `fm.js`, `player.js`,
  `improvise.js`.
  No DOM.
- `public/lib/demo/` is shared demo support: `viewport.js`, `panel.js`, `controls.js`,
  `colors.js`, `Keyboard.js`, `Scope.js`, `PartialsView.js`, `BeatView.js`,
  `FifthsRing.js`, `ScaleView.js`, `CycleView.js`, `PulseView.js`, `StepGrid.js`,
  `ProgressionView.js`, `ChordChart.js`, `XYPad.js`, `DrawPad.js`, `SampleView.js`,
  `PaintGrid.js`, `EnvelopeView.js`, `TetrachordView.js`, `LoopView.js`, `GrooveView.js`,
  `ChordCircle.js`, `PolyGrid.js`, `ScalePads.js`, and the pictures of vibration and waves
  built on `CanvasView.js`: `PlateView.js`, `DrumheadView.js`, `StringView.js`,
  `RoughnessView.js`, `LissajousView.js`, `RippleTankView.js`, `RoomView.js`,
  `GrainView.js`, `PhasorView.js`, and `ScoreView.js` (a melody on a staff).
- Every structural change updates `docs/audio-library.md` in the same change. When a
  group of classes shares behavior, write it once as a "common" section.
- Demo chrome comes from the `dp-*` classes in `public/styles/demo-ui.css`. A new
  control becomes a `dp-*` component there. Layout is fixed: stage on the left, a
  `.dp-panel` on the right.

## Demo style rules

These come from the user's direct instructions. Apply them to every demo, in CSS and on
canvas alike.

- **One text style:** one font (Google Sans Code, monospace, `--font`), one size
  (13px, `--font-size`), one weight (400, `--font-weight`). No sans serif, no muted
  grays, no bold titles, no larger headings. Hierarchy comes from order and space.
- **Black or white text:** text is black (`--demo-fg` / `COLORS.ink`), except on red,
  green, and other dark fills (dark green, black), where it is white
  (`--demo-white` / `COLORS.white`). Pink, yellow, butter, white, and the paper take
  black text.
- **No titles or explanations in demos:** a demo shows controls, their labels, and
  live values only. Anything the page's body text already says (the demo's name, what
  a group of controls is for, how to play, what the plot shows) does not appear in the
  panel or on the canvas. A status line (such as "Loading samples…") is allowed while
  it has something to report; it is empty otherwise.
- **No "Open full size" links:** a demo is only embedded on its page; never add a
  separate link to it. Phones are the exception, and the page handles it.
- **Phones:** on a page, every demo is a faded 2:1 thumbnail that cannot be used in place,
  with a centered "Demo ↗" button; a tap anywhere on it opens the demo in a new tab
  (`demoLink.js`, `DocLayout.astro`, windows up to 645px wide). There it is one scrolling
  column, never squeezed: the picture, the keyboard right below it (64px tall, without
  octave names), then the panel (the Phones section of `demo-ui.css`, frames up to 600px;
  keep the two widths in step). A picture that fills its frame is `--stage` tall, 240px by
  default; set `--stage` on the demo's `.demo-layout` when that does not suit it. Check
  every new demo at 375px. Heights set on the iframe are for wider windows only.
- **Rounded frames:** an embedded demo has 16px corners at every width.
- **No readouts the controls already give:** no stats or derived values (period,
  nearest note) beside the controls, and no axis labels for things the page explains
  (the waveform's time span). A slider's readout is the exact value applied (log
  sliders snap to `step`; Hz is shown in whole numbers, never abbreviated).
- **Frames fit their controls:** a demo is no taller than its controls need.
- **One plot height:** every wave or spectrum plot (Scope, PartialsView) is `--plot`
  (128px) tall, the same on every page; the classes fix their canvas themselves. A frame
  with a plot is the taller of its stage and its panel.
- **Uniform spacing:** one CSS rule in `demo-ui.css` (Spacing) spaces every panel:
  buttons, toggles, button rows, selects, and sections have one grid unit above and
  below, collapsing to a single unit between neighbors; slider rows and readouts
  stack directly. Don't add margins to panel items in a demo.
- **16px grid:** every height, gap, padding, and inset is a multiple of 16px
  (`--grid`), so text lines fall on the grid and spread evenly. Single-line items (a
  slider row, a button, a select, a section header, a stats line) are 32px tall
  (`--row`) with their text centered. A button is followed by one grid unit before the
  next item, groups are separated by one grid unit (`.dp-divider`), and wrapped text
  uses a 16px line height. Plots and the keyboard sit 32px in from the edges and from
  each other, and the panel's controls start on the same top line; canvas labels are
  centered in a 16px line, with one grid unit of space between a plot and its labels.
  Labels are 80px wide and values 48px.
- **Keyboard full width:** when a demo's panel is short, use the stacked layout
  (`.demo-layout.stacked`: canvas and panel side by side in a `.stage-row`, the keyboard
  below across the whole width, inside the same 32px margins).
- **One background:** the panel and the stage share the paper (`#fbf8f5`, the
  brighter color the white keys used to be). Nothing divides left from right: no panel
  fill, no border, no rule.
- **Rounded controls:** buttons, toggles, and selects are fully rounded pills
  (`--radius`).
- **Red for recording:** a button that records sound (the sampler's Record) is red
  with white text (`.dp-record`), idle or recording.
- **White for wells:** pure white (`--demo-white` / `COLORS.white`) for things that
  sit on the paper: white keys, slider tracks, idle toggles, selects.
- **Green for the main controls:** play buttons, active toggles, and any slider that
  is not part of a colored series (`--accent` defaults to `--accent-green`). A play
  button turns white with black text while it plays and reads Stop (`.dp-btn.playing`,
  set by `wirePlayButton`).
- **Red for the main wave:** the waveform on a scope, the summed wave over its
  partials (drawn on top of them). Red is kept out of the series colors (`ACCENTS`); green comes last in
  them, so it shows up in a series only after the other accents.
- **Yellow for components:** the parts that add up to the main wave (the sine waves
  of an additive tone) are all yellow, on the canvas and on their sliders, with the red
  sum on top. Components are not told apart by color; their sliders are labeled with
  their frequencies instead.
- **Other colors as needed:** pink, yellow, dark green, and butter for other series
  (`accent(i)`, e.g. effect sections), the spectrum fill (yellow), and played keys
  (yellow, white and black alike).
- **Fills, not lines:** fill shapes (buttons, slider tracks, bars, spectra, keys) with
  accent colors instead of outlining them. Waveforms are the exception: a wave is drawn
  as a line. So is a chord on the chord circle (`ChordCircle`): an outline in its
  quality's color, with the name in black inside.
- **No borders or rules:** separate areas with space and a change of fill. `.dp-divider`
  is space only. No grid lines on plots. The one exception is music notation: a staff's
  five lines, bar lines, stems, and ledger lines are drawn, thin and black, because they are the notation. Bar lines in a piano roll are the other
  exception (a progression's `bar`): thin, and pale (ink at 15% opacity), so a note held
  across one shows it.
- **No unnecessary boxes:** no nested containers, visual or structural. Nothing gets
  its own card or panel inside the panel, plots sit directly on the paper, a lone
  button is not wrapped in a row, a title is not wrapped in a header div, and mount
  points are removed with `unwrap()` once their controls are built.
- **Accents from the palette:** a series that is not a set of components (effect
  sections) takes `accent(i)` in order, the same colors in the panel and on the
  canvas. Other controls are green.
- **One demo, two settings:** when two sections need the same demo with one thing
  changed (pure or equal-tempered fifths), reuse the demo with a URL parameter
  (`?tuning=equal`) rather than copying it.
- **Fixed values over extra controls:** when a parameter is not the point of a demo
  (the fundamental in the additive demo, fixed at 220 Hz), fix it and say so in the
  page text instead of adding a slider. Presets that the page text can describe as
  settings are left out.
- **Input shaped to the sound:** pitched instruments get piano keys (octave names on
  the Cs); sounds without pitch get pads from the instrument's `pads`: one pad per
  drum, a single pad for noise. Played keys and pads turn yellow, except where a keyboard
  also shows a backing's chord (the scale pads, `ScalePads`): the chord is yellow and the
  notes the user plays are pink, on the pads and the keyboard alike.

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
- Presets live in `INSTRUMENTS`, effects in `EFFECTS`. Never define either in a demo.
- Effects start transparent (Mix 0, filter fully open).

## Colors

Demos use the palette in `public/lib/demo/colors.js`: the off-white `paper` as the
background, `white` for wells, `ink` for all text, `green` for main controls, `red` for the main wave, and the other flower colors (pink, yellow,
butter, dark green) as accents. Canvas drawing imports `COLORS` / `accent(i)`;
CSS uses the mirrored custom properties in demo-ui.css. Never write a
color literal in a demo.

## Layout

```
src/content/docs/
  index.md                       root (local only, links to the series)
  sound-theory/
    index.md                     series intro, nested page list  slug: sound-theory
    sound/                       category; index.md has slug: sound-and-timbre
      sound-waves.md  building-waveforms.md  synthesis.md
      sound-as-material.md  sound-toys.md
    pitch/                       category; index.md has slug: pitch-and-scales
      tuning-systems.md  scales.md  church-modes.md
      minor-scales.md  tetrachords.md  other-scales.md
    rhythm/                      category; index.md has slug: rhythm-and-time
      pulse-and-cycles.md  time-signatures.md  rhythm-and-feel.md
      syncopation.md  rhythm-patterns.md  polyrhythm.md
      polymeter.md  articulation.md
    harmony/                     category; index.md has slug: chords-and-harmony
      diatonic-chords.md  chord-types.md  seventh-chords.md
      minor-key-chords.md  chord-voicing.md  functional-harmony.md
      tension-and-resolution.md  secondary-dominants.md  tritone-substitution.md
      subdominant-minor.md  using-diminished-sevenths.md  reharmonization.md
      diatonic-progressions.md  non-diatonic-progressions.md  non-functional-harmony.md
    interlude/                   category; index.md has slug: interlude
      choice-and-possibility.md  non-western-music.md  blues.md
      jazz-history.md  chord-notation.md  idioms.md  breaking-conventions.md
      minimal-music.md
    improvisation/               category; index.md has slug: improvisation
      pentatonic-improvisation.md  diatonic-improvisation.md  outlining-changes.md
      bass-lines.md  walking-bass.md  bebop-scale.md  minor-chord-scales.md
      two-five-improvisation.md  improvising-on-other-chords.md  stella-by-starlight.md
    modern-harmony/              category; index.md has slug: modern-harmony
      modal-harmony.md  upper-structure-triads.md  triads-in-scales.md
      pentatonics-on-other-roots.md  playing-outside.md  fourths.md
      coltrane-changes.md
    sound-sources.md             not in a category: a record of the instruments and
                                 effects, listed after every category but working-draft
    working-draft/               category, last in every list; index.md has slug: working-draft.
                                 Pages in progress, to be moved to other categories
      chladni-plates.md  plucked-string.md  consonance-map.md  lissajous.md
      ripple-tank.md  rays-in-a-room.md  grains-in-time-and-frequency.md  fm-arrows.md
      melodic-idioms.md
src/layouts/DocLayout.astro      writing's layout + sound-theory additions
src/components/                  writing's Sidebar and Breadcrumbs
public/lib/audio/                AudioEngine.js  instruments.js  effects.js  additive.js
                                 tuning.js  scales.js  sequence.js  rhythm.js
                                 chords.js  granular.js  gesture.js  sampler.js  spectral.js
                                 vibration.js  strings.js  roughness.js  waves.js
                                 rooms.js  grains.js  fm.js  player.js  improvise.js
public/lib/demo/                 viewport.js  panel.js  controls.js  colors.js
                                 Keyboard.js  Scope.js  PartialsView.js  BeatView.js
                                 FifthsRing.js  ScaleView.js  CycleView.js  PulseView.js
                                 StepGrid.js  ProgressionView.js  ChordChart.js
                                 XYPad.js  DrawPad.js  SampleView.js  PaintGrid.js
                                 EnvelopeView.js  TetrachordView.js  LoopView.js
                                 GrooveView.js  ChordCircle.js  PolyGrid.js  ScalePads.js
                                 CanvasView.js  PlateView.js  DrumheadView.js  StringView.js
                                 RoughnessView.js  LissajousView.js  RippleTankView.js
                                 RoomView.js  GrainView.js  PhasorView.js  ScoreView.js
public/demos/<name>/             index.html + main.js per demo
public/styles/demo-ui.css        demo chrome
public/lib/page/                 demoRecorder.js  record button under each embedded demo
                                 demoLink.js      link that opens a demo, shown on phones
docs/audio-library.md            library reference (not published)
documentation.md                 site conventions (from writing)
scripts/build-index.mjs          search index builder (from writing)
```

## Git

- Never `git push` unless the user explicitly asks.
