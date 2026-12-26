---
title: "Grains in Time and Frequency 時間と周波数の粒"
slug: grains-in-time-and-frequency
---
A score places notes in time and pitch as if both could be exact. They cannot. A sound short enough to have an exact moment has no exact frequency, and a sound with an exact frequency has no exact moment. This is not a fault of our ears or instruments but a property of waves.

楽譜は、時間も音高も正確に決められるかのように音を並べます。しかし、両方を正確に決めることはできません。瞬間がはっきり決まるほど短い音には正確な周波数がなく、正確な周波数を持つ音には正確な瞬間がありません。これは耳や楽器の欠点ではなく、波の性質です。

# One Grain
# 1つの粒

In 1946, the physicist [Dennis Gabor](https://en.wikipedia.org/wiki/Dennis_Gabor) proposed describing sound with grains: short sine waves that fade in and out under a bell-shaped curve.

1946年、物理学者の[ガーボル・デーネシュ](https://ja.wikipedia.org/wiki/ガーボル・デーネシュ)（デニス・ガボール）は、音を粒によって記述することを提案しました。粒とは、釣鐘型の曲線に沿って現れては消える、短いサイン波です。

$$
g(t) = e^{-t^2 / (4\sigma_t^2)} \, \cos(2 \pi f t)
$$

In the demo, time runs across the gray square and frequency runs up it, from 0 to 1000 Hz. The wave above belongs to the grain, and the shape on the right is its spectrum. Shorten **Length** and listen. The oval becomes narrower but also taller, and the tone turns into a click, in which the pitch is harder and harder to hear.

デモの灰色の正方形は、横が時間、縦が0から1000 Hzまでの周波数です。上に粒の波形、右に粒のスペクトルが描かれています。**Length**を短くしながら聴いてみましょう。楕円は細くなると同時に縦に伸び、音はクリックに変わって、音高がだんだん聞き取りにくくなります。

<div class="demo-wrap"><iframe src="/writing/demos/grain/index.html" title="One grain of sound" allow="autoplay" loading="lazy" style="height: 448px"></iframe></div>

To tell two close frequencies apart, you have to watch them long enough to drift out of step. A grain that contains only two or three cycles could belong to many frequencies, and its spectrum includes them all. If $\sigma_t$ is the spread of a sound's energy in time and $\sigma_f$ its spread in frequency, then for any sound at all:

近い2つの周波数を見分けるには、2つの波がずれていくまで見守らなければなりません。2、3周期しか入っていない粒は、いくつもの周波数に当てはまり、スペクトルにはそのすべてが含まれます。音のエネルギーの時間方向の広がりを$\sigma_t$、周波数方向の広がりを$\sigma_f$とすると、どんな音でも次の関係が成り立ちます。

$$
\sigma_t \, \sigma_f \ge \dfrac{1}{4\pi}
$$

Gabor's grain reaches the limit exactly, and no other shape does. The oval can be stretched, but its area never changes: a grain of 40 ms takes up a band of about 32 Hz, and one of 4 ms about 320 Hz. This is the same inequality as Heisenberg's [uncertainty principle](https://en.wikipedia.org/wiki/Uncertainty_principle), in which the position and momentum of a particle take the place of time and frequency.

ガーボルの粒はこの限界にちょうど達し、ほかの形の波では達しません。楕円の形は変えられますが、面積は変わりません。40ミリ秒の粒は約32 Hz、4ミリ秒の粒は約320 Hzの幅を占めます。これは、ハイゼンベルクの[不確定性原理](https://ja.wikipedia.org/wiki/不確定性原理)と同じ不等式です。不確定性原理では、時間と周波数の代わりに、粒子の位置と運動量が入ります。

# Composing with Grains
# 粒で作曲する

If every sound can be built from grains, grains can also be a material for composing. [Iannis Xenakis](https://en.wikipedia.org/wiki/Iannis_Xenakis) took up Gabor's idea in the late 1950s, scattering clouds of tiny sounds over a grid of time, frequency, and loudness. Granular synthesis grew from this (see [Granular Synthesis](/granular-synthesis)).

どんな音も粒からつくれるなら、粒は作曲の素材にもなります。[ヤニス・クセナキス](https://ja.wikipedia.org/wiki/ヤニス・クセナキス)は1950年代後半にガーボルの考えを取り入れ、時間と周波数と音量の格子の上に、小さな音の雲をまき散らしました。グラニュラー・シンセシスは、ここから発展しました（[グラニュラー合成](/granular-synthesis)を参照）。

Drag on the field to paint grains into the loop. **Length** sets the shape of the next ones: short grains make dust and clicks with only a vague height, and long ones make lines that sing.

デモの面をドラッグして、ループの中に粒を描いてみましょう。**Length**は、次に描く粒の形を決めます。短い粒は、高さがぼんやりとした塵やクリックに、長い粒は歌うような線になります。

<div class="demo-wrap"><iframe src="/writing/demos/grain-field/index.html" title="A field of grains" allow="autoplay" loading="lazy" style="height: 416px"></iframe></div>

# Looking Through a Window
# 窓を通して見る

A spectrogram faces the same choice. To show how frequencies change over time, it cuts the sound into short stretches, called windows, and takes the spectrum of each. The sound below has two tones 40 Hz apart, followed by two clicks 40 milliseconds apart.

スペクトログラムも、同じ選択を迫られます。周波数の時間変化を見せるために、音を窓と呼ばれる短い区間に切り、それぞれのスペクトルを求めるからです。下の音では、40 Hz離れた2つの音のあとに、40ミリ秒離れた2つのクリックが続きます。

<div class="demo-wrap"><iframe src="/writing/demos/spectrogram-window/index.html" title="Window of a spectrogram" allow="autoplay" loading="lazy" style="height: 368px"></iframe></div>

With a short **Window**, the clicks are separate, but the two tones merge into one thick band that throbs with their beats. Lengthen it, and the band splits into two lines while the clicks smear into one. No setting shows both sharply. Painting a spectrum (see [Sound Toys](/sound-toys)) or reading one always means choosing which of the two to blur.

**Window**が短いと、クリックは分かれて見えますが、2つの音は1本の太い帯に溶け合い、うなりに合わせて脈打ちます。長くすると、帯は2本の線に分かれ、今度はクリックがにじんで1つになります。両方をはっきり見せる設定はありません。スペクトルを描くとき（[音のおもちゃ](/sound-toys)を参照）も読むときも、どちらをぼかすかをいつも選んでいるのです。
