---
title: "Demo Style デモのスタイル"
slug: demo-style
---
One visual style shared by every demo on the site.

サイトのすべてのデモに共通する、ひとつの見た目です。

The style rests on five rules:

-   The background is white in every theme, with flat fills on a 16px grid and no borders or shadows.
-   Each kind of control has its own shape, so you can tell a button from a switch or a menu before reading it. Small pieces have rounded corners.
-   All text is black, 13px Google Sans Code, so every color must be bright enough to carry it.
-   Color says what a thing is. Black says exactly where it is: a slider's knob, a playhead, a wave.
-   A highlight goes only one step up, so nothing large turns bright.

スタイルの土台は、5つのルールです。

-   背景はどのテーマでも白です。16pxのグリッドに平らな色の面を置き、枠線や影は使いません。
-   操作部は、種類ごとに形が違います。ラベルを読まなくても、ボタン、スイッチ、メニューを見分けられます。小さな部品は角を丸くします。
-   文字はすべて黒で、13pxのGoogle Sans Codeです。そのため、どの色も黒い文字が読める明るさにします。
-   色は、それが何であるかを表します。黒は、正確な位置を表します。スライダーのつまみ、再生位置、波形などです。
-   強調するときは、色を1段階だけ強くします。大きな面が急に明るくなることはありません。

# Color Roles
# 色の役割

A demo never names a color. It names a role, and the theme fills it in. The three voices each have two states: at rest, and lit while they sound or are pressed.

デモは色を直接指定しません。役割を指定し、テーマがそこに色を入れます。3つの声部には、それぞれ2つの状態があります。ふだんの色と、鳴っているとき、または押しているときに点灯する色です。

| Role 役割 | Used for 用途 |
| --- | --- |
| Ground 背景 | The background behind everything. White in every theme.<br>全体の背景。どのテーマでも白 |
| Ink 黒 | Text, scores, waves, playheads, exact values, black keys. Always black.<br>文字、楽譜、波形、再生位置、正確な値、黒鍵。つねに黒 |
| Well 受け皿 | Anything empty or idle: slider tracks, unused steps, menus, white keys. A pale gray, almost the same in every theme.<br>空のもの、使っていないもの。スライダーの溝、空のステップ、メニュー、白鍵。どのテーマでもほぼ同じ、淡い灰色 |
| Primary 第1の声部 | What you control or play: Play, sliders, toggles that are on, the melody.<br>自分が操作し、演奏するもの。再生ボタン、スライダー、オンのトグル、メロディ |
| Secondary 第2の声部 | What goes with it: chords, the backing, a spectrum, the second of two parts, the arrow of a menu.<br>それを支えるもの。和音、伴奏、スペクトル、2つのうちの2つ目、メニューの矢印 |
| Third 第3の声部 | One more part when a demo has three, such as the hi-hat.<br>3つ目が必要なとき。ハイハットなど |
| Record 録音 | The Record button only. The same red in every theme.<br>録音ボタンだけに使う赤。どのテーマでも同じ |

## Highlights
## 強調

What a highlight looks like depends on the piece at rest:

| At rest ふだん | Highlighted 強調したとき | Examples 例 |
| --- | --- | --- |
| Empty or white<br>空、または白 | The voice's resting color<br>声部のふだんの色 | A slice, a pad, a white key, a chord name<br>スライス、パッド、白鍵、コードの名前 |
| Already in a voice's color<br>すでに声部の色 | The lit color<br>点灯した色 | A note in a piano roll, a drum step, a chord-tone pad, Play<br>ピアノロールの音符、ドラムのステップ、コード・トーンのパッド、再生ボタン |
| Small and black, or a thin line<br>小さくて黒いもの、細い線 | The lit color, so that it is not lost<br>見失わないように、点灯した色 | A notehead, a black key<br>音符の玉、黒鍵 |

A large area, such as a drumhead or the waves on water, never uses the lit color.

太鼓の皮や水面の波のような大きな面には、点灯した色を使いません。

A picture that needs a scale of values, such as the sand on a Chladni plate, steps through the roles from Well to Ink. When four parts cross, the fourth is gray.

クラドニ図形の砂のように、値の段階を色で表す図では、WellからInkまでの役割の色を順に使います。4つの声部が交差するときは、4つ目を灰色にします。

# Four Themes
# 4つのテーマ

Each theme belongs to a group of topics, so the color tells you where you are on the site.

テーマはそれぞれ、トピックのまとまりに対応します。色を見れば、サイトのどのあたりにいるかがわかります。

<div class="demo-wrap"><iframe src="/writing/demos/demo-style/index.html?sheet=themes" title="Four color themes" allow="autoplay" loading="lazy" style="height: 400px"></iframe></div>

| Theme テーマ | Pages ページ |
| --- | --- |
| Sound: green, periwinkle<br>緑、青紫 | Sound and Timbre, Synthesizers and Instruments, Transforming Sound |
| Harmony: orange, yellow<br>オレンジ、黄 | Pitch and Scales, Chords, Harmony and Progressions, Modern Harmony and Lines |
| Rhythm: pink, turquoise<br>ピンク、青緑 | Rhythm and Time |
| Playing: sky blue, coral<br>水色、珊瑚色 | Melody and Phrasing, Advanced Ideas for Improvising, Miscellany |

Black text has a contrast of at least 6 to 1 on every color here, above the 4.5 to 1 that accessibility guidelines ask for.

黒い文字とのコントラストは、どの色でも6対1以上あります。アクセシビリティの基準である4.5対1を上回る値です。

# Components
# 部品

Every demo on the site can be put together from the parts below. The controls are told apart by shape:

-   **Play:** a big circle in the primary color, with a sign and no text. It lights up while the demo plays. It stands at the top right of a panel beside a picture, at the left of controls below one, and in the middle on a phone.
-   **Button:** a pale pill with its name in the middle. Record is the same pill in red, with a dot.
-   **Toggle:** a switch beside its name, starting where the sliders' tracks do. The side of the knob says on or off, as well as the color.
-   **Choice:** two or more options in one trough, with the chosen one filled.
-   **Slider:** a thin track with a round black knob, its name at the left and its value at the right.
-   **Menu:** a box with a colored end that holds an arrow. If a long option does not fit beside the menu's name, the box goes below the name.
-   **Section:** a name with an arrow and no fill. Pressing it folds the controls below.

The rest are layouts, inputs, and pictures:

-   **Layouts:** a picture with a panel at its right, the same with a keyboard below, or a picture across the whole width with Play and columns of controls below.
-   **Inputs:** Keyboard, Pads, Steps, XY pad, and Chord row, which is only the chords' names, with the sounding one marked.
-   **Pictures:** Wave, Spectrum, Piano roll, Slices, Cycle, Envelope, and the ones a single topic needs, such as a score or a drumhead.

サイトのどのデモも、下の部品を組み合わせてつくれます。操作部は、形で見分けられます。

-   **Play：** 第1の色の大きな丸。文字はなく、記号だけを付けます。鳴っているあいだは点灯します。図の横のパネルでは右上、図の下に操作部を並べるときは左端、スマートフォンでは中央に置きます。
-   **Button：** 淡い色の、両端の丸いボタン。名前は中央に置きます。Recordは同じ形で、赤い色に点が付きます。
-   **Toggle：** 名前の横に置くスイッチ。左端をスライダーの溝とそろえます。オンかオフかは、色だけでなく、つまみの位置でもわかります。
-   **Choice：** 1つの溝に並んだ2つ以上の選択肢。選んだものが塗られます。
-   **Slider：** 丸く黒いつまみの付いた、細い溝。左に名前、右に値が入ります。
-   **Menu：** 右端に色が付き、矢印の入った箱。長い項目が名前の横に収まらないときは、箱を名前の下に置きます。
-   **Section：** 矢印の付いた名前だけで、塗りはありません。押すと、下の操作部が折りたたまれます。

そのほかは、配置、入力、図です。

-   **配置：** 図の右にパネルを置いたもの、その下に鍵盤を加えたもの、幅いっぱいの図の下に再生ボタンと数列の操作部を並べたもの。
-   **入力：** Keyboard、Pads、Steps、XY pad、Chord row。Chord rowはコードの名前だけを並べ、鳴っているものに色を付けます。
-   **図：** Wave、Spectrum、Piano roll、Slices、Cycle、Envelope。ほかに、楽譜や太鼓の皮のように、1つのトピックのための図もあります。

Moving through the controls with the Tab key puts the same black ring around each one, 2px outside its shape. On a slider the ring goes around the knob.

Tabキーで操作部を移動すると、どれにも同じ黒い輪が、形の2px外側に付きます。スライダーでは、つまみのまわりに付きます。

Change **Theme** to see the whole set in each of the four.

**Theme**を変えると、すべての部品を4つのテーマで見られます。

<div class="demo-wrap"><iframe src="/writing/demos/demo-style/index.html?sheet=parts" title="The parts of every demo" allow="autoplay" loading="lazy" style="height: 1184px"></iframe></div>

# Examples
# 例

The most common kinds of demo, taken from other pages.

よく使う種類のデモを、ほかのページから集めました。

## A Sound to Play
## 音を弾く

<div class="demo-wrap"><iframe src="/writing/demos/synth/index.html?engine=subtractive&theme=sound" title="Synthesizer with a keyboard" allow="autoplay" loading="lazy" style="height: 336px"></iframe></div>

## A Recording
## 録音

<div class="demo-wrap"><iframe src="/writing/demos/sampler/index.html?theme=sound" title="A sliced recording" allow="autoplay" loading="lazy" style="height: 608px"></iframe></div>

## Chords and a Melody
## 和音とメロディ

The melody is what you follow, so it takes the primary color. The chords take the secondary. The keyboard uses the same two.

追いかけるのはメロディなので、第1の色を使います。和音は第2の色です。鍵盤も同じ2色を使います。

<div class="demo-wrap"><iframe src="/writing/demos/progression/index.html?set=motif&example=one-motif,unrelated&key&backing&bars=4&theme=harmony" title="Chords and a melody in a piano roll" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

## A Score
## 楽譜

The music is black. Color marks only what matters: chord tones in the secondary color, the notes leading to a target in the third, and the sounding note in the primary.

楽譜は黒で描き、色は大事なところだけに付けます。コード・トーンは第2の色、目標の音へ導く音は第3の色、鳴っている音は第1の色です。

<div class="demo-wrap"><iframe src="/writing/demos/score/index.html?line=enclosures&theme=playing" title="A melody as a score" allow="autoplay" loading="lazy" style="height: 256px"></iframe></div>

## Drum Steps
## ドラムのステップ

<div class="demo-wrap"><iframe src="/writing/demos/drum-pattern/index.html?set=feels&theme=rhythm" title="Drum steps" allow="autoplay" loading="lazy" style="height: 208px"></iframe></div>

## A Cycle
## 周期

<div class="demo-wrap"><iframe src="/writing/demos/polyrhythm/index.html?high=3&low=2&theme=rhythm" title="Polyrhythm in a circle" allow="autoplay" loading="lazy" style="height: 320px"></iframe></div>

## Pads over a Backing
## 伴奏とパッド

<div class="demo-wrap"><iframe src="/writing/demos/progression/index.html?set=diatonic-improv&example=motown,reggaeton,disco&pads&theme=playing" title="Pads over a backing" allow="autoplay" loading="lazy" style="height: 432px"></iframe></div>

# Unusual Pictures
# 変わった図

Where a surface moves up and down, as on a drumhead or on water, up takes the primary color and down the secondary, and a still surface is white. Sand and pen lines are black.

太鼓の皮や水面のように上下に動く面では、上が第1の色、下が第2の色で、動いていないところは白です。砂とペンの線は黒で描きます。

<div class="demo-wrap"><iframe src="/writing/demos/drumhead/index.html?theme=sound" title="Drumhead" allow="autoplay" loading="lazy" style="height: 416px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/chladni-plate/index.html?theme=sound" title="Sand on a plate" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/ripple-tank/index.html?scene=interference&theme=sound" title="Waves in a ripple tank" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/room-paths/index.html?theme=sound" title="Paths of sound in a room" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/fm-arrows/index.html?theme=sound" title="Spinning arrows of FM" allow="autoplay" loading="lazy" style="height: 496px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/spectrogram-window/index.html?theme=sound" title="Spectrogram" allow="autoplay" loading="lazy" style="height: 368px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/spectral-paint/index.html?theme=sound" title="Painted spectrum" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/harmonograph/index.html?theme=harmony" title="Harmonograph drawing" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/consonance-map/index.html?theme=harmony" title="Map of consonance" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/chord-circle/index.html?theme=harmony" title="Triads on a circle" allow="autoplay" loading="lazy" style="height: 320px"></iframe></div>

# Synthesizers and Sound Processing
# シンセサイザーと音の加工

The demos of these two categories have many controls with long names, so the picture takes the whole width, and each slider has its name and value above its track. The two gray areas under every picture show the output's wave and spectrogram.

この2つのカテゴリーのデモは操作部が多く、名前も長いので、図を幅いっぱいに置き、スライダーの名前と値を溝の上に移します。どの図の下にもある2つの灰色の部分には、出力の波形とスペクトログラムが表示されます。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/additive/index.html?theme=sound" title="Additive synthesis" allow="autoplay" loading="lazy" style="height: 560px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/blown-tube/index.html?theme=sound" title="Blown tube" allow="autoplay" loading="lazy" style="height: 560px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/tape-speed/index.html?theme=sound" title="Tape speed" allow="autoplay" loading="lazy" style="height: 560px"></iframe></div>

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/granular/index.html?theme=sound" title="Granular synthesis" allow="autoplay" loading="lazy" style="height: 624px"></iframe></div>

# On a Phone
# スマートフォンで

The same demos at the width of a phone. The order becomes picture, input, controls. Sliders stand two to a row, with their names and values above their tracks. Switches start a row of their own. Buttons and menus grow from 32px to 40px to fit a finger, and the height of the plots shrinks.

同じデモを、スマートフォンの幅で表示したものです。並びは図、入力、操作部の順になります。スライダーは1行に2つずつ並び、名前と値は溝の上に移ります。スイッチはスライダーと混ぜず、別の行に置きます。ボタンとメニューは、指で押しやすいように高さが32pxから40pxに増え、図の高さは小さくなります。

<div style="display: flex; flex-wrap: wrap; gap: 16px; margin: 3rem 0">
  <div class="demo-wrap" style="flex: 1 1 340px; margin: 0"><iframe src="/writing/demos/synth/index.html?engine=subtractive&theme=sound" title="Synthesizer on a phone" allow="autoplay" loading="lazy" style="height: 704px"></iframe></div>
  <div class="demo-wrap" style="flex: 1 1 340px; margin: 0"><iframe src="/writing/demos/sound-maker/granular/index.html?theme=sound" title="Granular synthesis on a phone" allow="autoplay" loading="lazy" style="height: 704px"></iframe></div>
</div>

<div style="display: flex; flex-wrap: wrap; gap: 16px; margin: 3rem 0">
  <div class="demo-wrap" style="flex: 1 1 340px; margin: 0"><iframe src="/writing/demos/progression/index.html?set=motif&example=one-motif,unrelated&key&backing&bars=4&theme=harmony" title="Chords and a melody on a phone" allow="autoplay" loading="lazy" style="height: 576px"></iframe></div>
  <div class="demo-wrap" style="flex: 1 1 340px; margin: 0"><iframe src="/writing/demos/progression/index.html?set=diatonic-improv&example=motown,reggaeton,disco&pads&theme=playing" title="Pads on a phone" allow="autoplay" loading="lazy" style="height: 576px"></iframe></div>
</div>

<div style="display: flex; flex-wrap: wrap; gap: 16px; margin: 3rem 0">
  <div class="demo-wrap" style="flex: 1 1 340px; margin: 0"><iframe src="/writing/demos/polyrhythm/index.html?high=3&low=2&theme=rhythm" title="Polyrhythm on a phone" allow="autoplay" loading="lazy" style="height: 432px"></iframe></div>
  <div class="demo-wrap" style="flex: 1 1 340px; margin: 0"><iframe src="/writing/demos/drum-pattern/index.html?set=feels&theme=rhythm" title="Drum steps on a phone" allow="autoplay" loading="lazy" style="height: 432px"></iframe></div>
</div>
