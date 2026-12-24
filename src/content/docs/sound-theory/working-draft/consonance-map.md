---
title: "The Consonance Map 協和の地図"
slug: consonance-map
---
Why do some notes sound smooth together and others rough? [Tuning Systems](/tuning-systems) gives one answer: notes with a simple frequency ratio share harmonics. This page looks at the same question from the side of the ear, and turns the answer into curves and a map you can play.

なぜ、ある音の組み合わせは滑らかに、別の組み合わせは粗く聞こえるのでしょうか。[音律](/tuning-systems)では、単純な周波数比の音は倍音を共有するという答えを紹介しました。ここでは同じ問いを耳の側から考え、その答えを、音を鳴らしながらたどれる曲線と地図にします。

# Two Sine Waves
# 2つのサイン波

When two sine waves are almost at the same frequency, the sound swells and fades slowly. These are beats. Move the waves farther apart, and the beats become too fast to follow and turn into roughness, a harsh buzz. Farther still, the roughness disappears, and you hear two separate notes.

2つのサイン波の周波数がほとんど同じとき、音はゆっくり大きくなったり小さくなったりします。これがうなりです。2つの波を離していくと、うなりは速くなって追えなくなり、ざらざらした粗さに変わります。さらに離すと粗さは消え、2つの別々の音として聞こえます。

In 1965, Reinier Plomp and Willem Levelt asked listeners to rate pairs of sine waves and found a curve like the one below. The ear sorts sound into overlapping bands of frequency, called [critical bands](https://en.wikipedia.org/wiki/Critical_band). Two sine waves in the same band disturb each other, most of all when they are about a quarter of a band apart. Drag along the curve and listen.

1965年、レイニエ・プロンプとヴィレム・レヴェルトは、聴き手に2つのサイン波の組み合わせを評価してもらい、下のような曲線を得ました。耳は音を、重なり合う周波数の帯に分けて捉えています。この帯を[臨界帯域](https://en.wikipedia.org/wiki/Critical_band)と呼びます。同じ帯域に入った2つのサイン波は互いに邪魔をし合い、帯域の約4分の1離れたときに最も粗く聞こえます。曲線に沿ってドラッグしながら聴いてみましょう。

<div class="demo-wrap"><iframe src="/writing/demos/roughness-pair/index.html" title="Roughness of two sine waves" allow="autoplay" loading="lazy" style="height: 320px"></iframe></div>

Notice that the curve has no dips at an octave or a fifth. With plain sine waves, nothing special happens at simple ratios. Now lower **Lower** toward 110 Hz: the roughest gap is a larger share of the frequency there, nearly three semitones, against about one at 440 Hz. This is why close chords sound muddy in the bass and clear higher up (see [Voicing](/chord-voicing)).

この曲線には、オクターブや5度のところにくぼみがないことに注目しましょう。ただのサイン波では、単純な比になっても特別なことは起こりません。次に**Lower**を110 Hzに向けて下げてみましょう。低いところでは、最も粗くなる間隔が周波数に対して広くなります。440 Hzでは約1半音ですが、110 Hzではほぼ3半音です。間隔の狭い和音が低音域では濁り、高い音域では澄んで聞こえるのは、このためです（[ボイシング](/chord-voicing)を参照）。

# Notes with Harmonics
# 倍音を持つ音

Real notes have many partials, and every partial of one note can rub against every partial of the other. Adding up the roughness of all the pairs gives a curve for the whole interval. [Hermann von Helmholtz](https://en.wikipedia.org/wiki/Hermann_von_Helmholtz) proposed this explanation in 1863, and Plomp and Levelt's measurements gave it numbers. The demo uses a formula that William Sethares fitted to their curve:

実際の音は多くの部分音を持ち、一方の音のどの部分音も、もう一方のどの部分音ともぶつかる可能性があります。すべての組み合わせの粗さを足し合わせると、音程全体の曲線になります。[ヘルマン・フォン・ヘルムホルツ](https://ja.wikipedia.org/wiki/ヘルマン・フォン・ヘルムホルツ)は1863年にこの説明を唱え、プロンプとレヴェルトの測定がそれに数値を与えました。デモでは、ウィリアム・セサレスがその曲線に合わせてつくった式を使っています。

$$
R = \sum_{i,\,j} a_i a_j \left( e^{-3.5\, s\, |f_i - f_j|} - e^{-5.75\, s\, |f_i - f_j|} \right)
$$

Here $f$ and $a$ are the frequencies and strengths of the partials, and $s$ becomes smaller at higher frequencies, where the critical bands are wider.

$f$と$a$は部分音の周波数と強さです。$s$は、臨界帯域が広くなる高い周波数ほど小さくなります。

<div class="demo-wrap"><iframe src="/writing/demos/roughness-curve/index.html" title="Roughness of an interval" allow="autoplay" loading="lazy" style="height: 368px"></iframe></div>

Now the dips appear, and they fall on the ratios of just intonation: 6:5, 5:4, 4:3, 3:2, 5:3, and 2:1. At each of them, partials that were rubbing against each other land in the same place. Lower **Partials** to 1, and the dips disappear one by one.

今度はくぼみが現れ、それが純正律の比、6:5、5:4、4:3、3:2、5:3、2:1と重なります。それぞれの比では、ぶつかり合っていた部分音が同じ位置に重なるのです。**Partials**を1まで下げていくと、くぼみが1つずつ消えていきます。

**Stretch** changes the notes themselves. At 2, the partials are true harmonics. At 2.1, every octave in the series is stretched to a ratio of 2.1, and the smooth places move with it. The pure octave, 2:1, becomes one of the rough intervals, while the slightly wider 2.1:1 turns smooth. By this measure, consonance depends on the timbre as well as the interval. Bells, metal bars, and gongs have partials that are not harmonics, and Sethares has argued that the scales of [gamelan](https://en.wikipedia.org/wiki/Gamelan) suit the sound of its instruments (see [Tuning Systems](/tuning-systems)).

**Stretch**は、音そのものを変えます。2では、部分音は本来の倍音です。2.1では、部分音の列の中のどのオクターブも2.1の比に引き伸ばされ、滑らかになる位置も一緒に動きます。純正なオクターブの2:1は粗い音程の1つになり、少し広い2.1:1が滑らかになります。この尺度では、協和は音程だけでなく音色によっても決まります。鐘や金属の棒、ゴングの部分音は倍音の関係になく、セサレスは、[ガムラン](https://ja.wikipedia.org/wiki/ガムラン)の音階はその楽器の響きに合っていると論じています（[音律](/tuning-systems)を参照）。

# A Map of Three-Note Chords
# 3音の和音の地図

With three notes, there are two intervals to choose, so the curve becomes a map. The distance from C up to the middle note runs from left to right, and the distance from the middle note to the top one runs from bottom to top, each from zero to an octave. Pale places are smooth, and red ones are rough. Drag the pink dot to hear any chord, including all those between the keys of a piano.

音が3つになると選ぶ音程が2つになるため、曲線は地図に変わります。左右はCから真ん中の音までの距離、上下は真ん中の音から一番上の音までの距離で、どちらも0から1オクターブまであります。淡いところは滑らかで、赤いところは粗い響きです。ピンクの点をドラッグすると、ピアノの鍵盤のあいだにあるものも含めて、どんな和音でも聴けます。

<div class="demo-wrap"><iframe src="/writing/demos/consonance-map/index.html" title="Consonance map" allow="autoplay" loading="lazy" style="height: 512px"></iframe></div>

The pale lines are the places where two of the three notes form an octave, a fifth, or a fourth, and chords in common use lie on or near their crossings. A few things to try:

-   **C and Cm:** The two are almost equally smooth. Whatever makes minor sound darker than major, it is not roughness.

-   **C and C–G–E:** These are the same three note names, but the open spacing is much smoother.

-   **C–F–B♭:** A chord of stacked fourths is a little smoother than a major triad, though it has no root as clear as the triad's. Modal jazz makes use of this open quality (see [Fourths and Intervallic Lines](/fourths)).

-   **The bottom left corner:** Three notes packed within a few semitones form a cluster, the roughest sound here.

淡い線は、3音のうちの2音がオクターブ、5度、4度になる場所で、よく使われる和音はその交点の上か近くにあります。いくつか試してみましょう。

-   **CとCm：** 滑らかさはほとんど同じです。マイナーがメジャーより暗く聞こえる理由が何であれ、それは粗さではありません。

-   **CとC–G–E：** 音名は同じ3つですが、間隔を開いたほうがずっと滑らかです。

-   **C–F–B♭：** 4度を積み重ねた和音は、メジャー・トライアドより少し滑らかですが、トライアドほど明確なルートはありません。モーダル・ジャズは、この開いた響きを生かしています（[4度と音程的な旋律](/fourths)を参照）。

-   **左下の隅：** 3音が数半音の中に密集するとクラスターになり、この地図で最も粗い響きになります。

# What the Map Leaves Out
# 地図に描かれていないもの

Roughness is only part of how harmony is heard. The map knows nothing about which chord came before, which key the music is in, or what a listener has grown up with. In a 2016 study, the Tsimane', an Indigenous people of the Bolivian Amazon who had little contact with Western music, rated consonant and dissonant chords [equally pleasant](https://pubmed.ncbi.nlm.nih.gov/27409816/). A rough chord is not a wrong one, either: the tensions of jazz and the clusters of modern music are chosen for the way they rub (see [Sevenths and Tensions](/seventh-chords) and [Upper Structure Triads](/upper-structure-triads)).

粗さは、和声の聞こえ方の一部でしかありません。この地図には、直前にどの和音が鳴ったか、何の調なのか、聴き手がどんな音楽の中で育ったかは描かれていません。2016年の研究では、西洋音楽に触れる機会の少なかったボリビアのアマゾンの先住民チマネの人々が、協和する和音と不協和な和音を[同じくらい心地よい](https://pubmed.ncbi.nlm.nih.gov/27409816/)と評価しました。また、粗い和音が間違った和音というわけでもありません。ジャズのテンションや現代音楽のクラスターは、そのぶつかり合う響きのために選ばれています（[7の和音とテンション](/seventh-chords)と[アッパー・ストラクチャー・トライアド](/upper-structure-triads)を参照）。
