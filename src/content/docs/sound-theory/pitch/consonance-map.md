---
title: "The Consonance Map 協和の地図"
slug: consonance-map
---
Why do some notes sound steady together while others seem to vibrate or buzz? In [Tuning Systems](/tuning-systems), we saw that notes with harmonic overtones and a simple frequency ratio share some of those overtones. On this page, we'll take a closer look.

一緒に鳴らすと落ち着いて聞こえる音もあれば、揺れたり震えたりして聞こえる音もあるのはなぜでしょうか。[音律](/tuning-systems)では、倍音を持つ音同士の周波数が単純な比になると、倍音の一部が重なることを見ました。このページでは、その話をもう少し詳しく見ていきます。

# Two Sine Waves
# 2つのサイン波

Let's play two sine waves together. When their frequencies are nearly the same, the sound slowly grows louder and softer: it beats. As the frequencies move further apart, the beating speeds up and sounds like a vibration. Further apart still, the vibration fades and we hear two separate notes.

2つのサイン波を同時に鳴らしてみます。2つの周波数がほとんど同じとき、音はゆっくり大きくなったり小さくなったりと、うなっているように聞こえます。2つの波を離していくと、うなりは速くなって震えるように聞こえます。さらに離すと震えは消え、2つの別々の音として聞こえます。

This demo draws on research by Reinier Plomp and Willem Levelt. In 1965, they asked listeners to rate pairs of sine waves and related their findings to the overlapping frequency ranges in hearing known as [critical bands](https://en.wikipedia.org/wiki/Critical_band). Two sine waves within the same critical band can sound as if they are vibrating or buzzing. This effect is often strongest when the frequency gap is about a quarter of the band's width (the peak in the demo's graph).

このデモは、レイニエ・プロンプとヴィレム・レヴェルトの研究に基づいています。1965年、2人は聴き手にサイン波のペアを評価してもらい、その結果を[臨界帯域](https://en.wikipedia.org/wiki/Critical_band)と関連づけました。臨界帯域とは、聴覚における、互いに重なり合う周波数の範囲です。同じ臨界帯域内の2つのサイン波は、揺れたり、震えたりして聞こえることがあります。この効果は、2つの波の間隔が臨界帯域幅のおよそ4分の1のとき（デモのグラフのピーク）に最も強くなる傾向があります。

<div class="demo-wrap"><iframe src="/writing/demos/roughness-pair/index.html" title="Perceived vibration of two sine waves" allow="autoplay" loading="lazy" style="height: 288px"></iframe></div>

The lower note is fixed at A (440 Hz), and **Ratio** is the frequency of the upper note divided by that of the lower one. The higher the curve, the stronger the perceived vibration when the two sound together. The letters under the curve are the notes of a piano, and the simple ratios are below them. Start at 1:1 and raise the ratio little by little. The perceived vibration is strongest around A♯, a semitone above A. The result can be different with higher or lower notes. Listen to **Lower** and **Upper** alone too. Each is steady on its own, and the beating appears only when the two sound together.

低いほうの音はA（440 Hz）に固定されています。**Ratio**は、高いほうの音の周波数を低いほうの音の周波数で割った比です。曲線が高いところほど、2つの音を合わせた響きが強く震えて聞こえます。曲線の下の文字はピアノの音名で、その下に単純な比を示しています。1:1から始めて、比を少しずつ上げてみましょう。Aの半音上のA♯あたりで、最も強く震えて聞こえます。もっと高い音や低い音では、結果が変わることがあります。**Lower**と**Upper**で、それぞれの音だけも聴いてみましょう。1つずつなら揺れはなく、うなりは2つを同時に鳴らしたときにだけ生まれます。

Notice that the curve has no dips at simple ratios such as 5:4 or 3:2. For many instruments, notes in simple frequency ratios tend to harmonize well, but this is not the case for pure sine waves. They have no overtones to share, so nothing special happens there.

この曲線には、5:4や3:2のような単純な比のところにくぼみがないことに注目しましょう。多くの楽器では、周波数が単純な比になる音同士は調和しやすい傾向がありますが、純粋なサイン波には当てはまりません。サイン波には重なり合う倍音がないため、単純な比になっても特別なことは起こりません。

# Notes with Harmonics
# 倍音を含む音

Most instrument notes contain many sine waves at once, called **partials**. The lowest partial is the fundamental, and the ones above it are overtones. Partials whose frequencies are whole-number multiples of the fundamental are harmonics. In some sounds, such as bells, most partials are not harmonics.

多くの楽器の音には、いくつものサイン波が同時に含まれています。それぞれを**部分音**と呼び、最も低いものが基音、それより上のものが上音です。周波数が基音の整数倍である部分音が倍音です。鐘のように、部分音の多くが整数倍にならない音もあります。

When two notes sound together, every partial of one can interact with every partial of the other. Adding up the perceived vibration across all these pairs gives a curve for the interval as a whole. [Hermann von Helmholtz](https://en.wikipedia.org/wiki/Hermann_von_Helmholtz) proposed this explanation in 1863, and Plomp and Levelt's measurements quantified it. The demo uses a formula William Sethares fitted to their curve, where $R$ is the total:

2つの音を同時に鳴らすと、一方の音のどの部分音も、もう一方の音のどの部分音とも干渉する可能性があります。すべての組み合わせで生じる震えを足し合わせると、音程全体の曲線が得られます。[ヘルマン・フォン・ヘルムホルツ](https://ja.wikipedia.org/wiki/ヘルマン・フォン・ヘルムホルツ)は1863年にこの説明を提唱し、プロンプとレヴェルトは測定によってそれを定量化しました。デモでは、ウィリアム・セサレスが彼らの曲線に当てはめた式を使っています。$R$はその合計です。

$$
R = \sum_{i,\,j} a_i a_j \left( e^{-3.5\, s\, |f_i - f_j|} - e^{-5.75\, s\, |f_i - f_j|} \right)
$$

Here, $f$ and $a$ are the frequencies and strengths of the partials. The scaling factor $s$ adjusts the frequency gap to account for the width of the critical band. Its value varies with frequency.

ここで、$f$と$a$は部分音の周波数と強さです。$s$は、臨界帯域の幅に合わせて周波数の間隔を調整する係数で、その値は周波数によって変わります。

<div class="demo-wrap"><iframe src="/writing/demos/roughness-curve/index.html" title="Perceived vibration of an interval" allow="autoplay" loading="lazy" style="height: 336px"></iframe></div>

[ALT]

<div class="demo-wrap"><iframe src="/writing/demos/roughness-curve/index.html?timbre=objects" title="Perceived vibration of a metal bar and a bell" allow="autoplay" loading="lazy" style="height: 336px"></iframe></div>

This time, the curve has dips at the ratios of just intonation: 6:5, 5:4, 4:3, 3:2, 5:3, and 2:1. At each ratio, partials that were rubbing against one another coincide. Lower **Partials** to 1, and the dips disappear one by one.

今度は曲線にくぼみが現れ、純正律の比である6:5、5:4、4:3、3:2、5:3、2:1の位置に並びます。これらの比では、それまで互いに干渉していた部分音が重なります。**Partials**を1まで下げると、くぼみが1つずつ消えていきます。

**Stretch** changes the notes themselves. At 2, the partials are true harmonics: the first six are at 1, 2, 3, 4, 5, and 6 times the fundamental. Each octave in the series, such as 1 to 2 or 2 to 4, is a ratio of 2. At 2.1, each of those octaves is stretched to a ratio of 2.1, and the partials between them spread out to match. The same six partials are now at about 1, 2.1, 3.24, 4.41, 5.6, and 6.81 times the fundamental. To hear what stretching does to a single note, see [Leaving the Harmonic Series](/additive-synthesis#leaving-the-harmonic-series).

**Stretch**は音そのものを変えます。2では、部分音は正確な倍音です。最初の6つは、基音の1倍、2倍、3倍、4倍、5倍、6倍になります。1倍から2倍、2倍から4倍のように、部分音列の中のオクターブはどれも2の比です。2.1では、そのオクターブがどれも2.1の比に引き伸ばされ、あいだの部分音もそれに合わせて広がります。同じ6つの部分音は、基音のおよそ1倍、2.1倍、3.24倍、4.41倍、5.6倍、6.81倍になります。1つの音を引き伸ばすとどう聞こえるかは、[倍音列から離れる](/additive-synthesis#leaving-the-harmonic-series)を参照してください。

The steady points shift with the partials. The pure octave, 2:1, now produces stronger perceived vibration, while the slightly wider 2.1:1 sounds steadier. By this measure, consonance depends on timbre as well as interval. Bells, metal bars, and gongs have inharmonic partials. According to Sethares, the scales of [gamelan](https://en.wikipedia.org/wiki/Gamelan) suit the sounds of its instruments (see [Tuning Systems](/tuning-systems)).

部分音に合わせて、落ち着いて聞こえる位置も移動します。純正なオクターブの2:1では震えが強くなり、少し広い2.1:1ではより落ち着いた響きになります。この尺度では、協和は音程だけでなく音色にも左右されます。鐘や金属棒、ゴングの部分音は倍音の関係にありません。セサレスによれば、[ガムラン](https://ja.wikipedia.org/wiki/ガムラン)の音階は使われる楽器の響きに合うようにできているそうです（[音律](/tuning-systems)を参照）。

# A Map of Three-Note Chords
# 3音の和音のマップ

With three notes, there are two intervals to choose, so the curve becomes a 2D map. In this example, the lowest note is fixed at C. The distance from C up to the middle note runs from left to right, and the distance from the middle note to the top one runs from bottom to top, each from zero to an octave. Pale places sound steadier, while orange ones have a stronger perceived vibration. The pale lines occur where two notes form an octave, a fifth, or a fourth. Many familiar chords lie at or near their intersections. Drag the green dot to hear any chord, including all those between the keys of a piano.

音が3つになると選ぶ音程が2つになるため、曲線は二次元のマップに変わります。この例では、一番下の音をCに固定しています。左右はCから真ん中の音までの距離、上下は真ん中の音から一番上の音までの距離で、どちらも0から1オクターブまであります。淡いところは落ち着いた響きで、オレンジのところは震えが強く聞こえます。淡い線は、2つの音がオクターブ、5度、4度の関係になる場所です。よく使われる和音は、その交点か近くにあります。緑の点をドラッグすると、ピアノの鍵盤のあいだにあるものも含めて、どんな和音でも聴けます。

<div class="demo-wrap"><iframe src="/writing/demos/consonance-map/index.html" title="Consonance map" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

Note that perceived vibration is only one part of how harmony is heard. For example, the map knows nothing about which chord came before, which key the music is in, or what a listener has grown up with. People can rate consonant and dissonant chords as [equally pleasant](https://pubmed.ncbi.nlm.nih.gov/27409816/). A chord that seems to vibrate strongly can be used intentionally (see [Sevenths and Tensions](/seventh-chords) and [Upper Structure Triads](/upper-structure-triads) for examples).

音の揺れや震えは、和声の聞こえ方の一部でしかありません。たとえば、このマップには、直前にどの和音が鳴ったか、何の調なのか、聴き手がどんな音楽の中で育ったかは反映されていません。協和する和音と不協和な和音を[同じくらい心地よい](https://pubmed.ncbi.nlm.nih.gov/27409816/)と感じる人もいます。強く震えて聞こえる和音が、意図的に使われることもあります（例については[7の和音とテンション](/seventh-chords)と[アッパー・ストラクチャー・トライアド](/upper-structure-triads)を参照）。
