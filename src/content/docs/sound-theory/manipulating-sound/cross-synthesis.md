---
title: "Cross-Synthesis クロス・シンセシス"
slug: cross-synthesis
---
The robot voices of Kraftwerk, or a synthesizer that seems to speak, come from combining two sounds so that one takes on the shape of the other. This is called cross-synthesis. Unlike mixing, it does not leave two sounds side by side: it makes a single sound with the qualities of both.

クラフトワークのロボットのような声や、言葉を話しているようなシンセサイザーは、2つの音を組み合わせ、一方の音にもう一方の形を与えてつくられています。これをクロス・シンセシスと呼びます。ミキシングのように2つの音が並ぶのではなく、両方の性質を持つ1つの音になります。

A voice is a buzz shaped by a mouth (see [Formant Voice](/formant-voice)). Take the movements of the mouth from one recording and give them to another sound, and that sound begins to talk. The vocoder did this with a bank of filters. The demo does it with the Fourier transform (see [Fourier Analysis](/building-waveforms#the-other-way-fourier-analysis)).

声は、口で形づくられたブザーのような音です（[フォルマントの声](/formant-voice)を参照）。ある録音から口の動きを取り出し、別の音に与えると、その音が話し始めます。ボコーダーは、これを多数のフィルターで行いました。デモでは、フーリエ変換を使います（[フーリエ解析](/building-waveforms#the-other-way-fourier-analysis)を参照）。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/cross-synthesis/index.html" title="One sound shaped by another" allow="autoplay; microphone" loading="lazy" style="height: 528px"></iframe></div>

**Sound** is the one that we hear, and **Shaped by** is the one that lends its shape. For every short window, the program draws a smooth line over the spectrum of both sounds. The line follows the hills and ignores the single harmonics. It then divides the first sound by its own hills and multiplies it by those of the second.

**Sound**は鳴らす音、**Shaped by**は形を貸す音です。プログラムは、短い窓ごとに、両方の音のスペクトルの上に滑らかな線を引きます。線は大きな山に沿い、1つひとつの倍音は無視します。次に、1つ目の音をその山で割り、2つ目の音の山を掛けます。

**Detail** sets how closely the line follows the spectrum. A coarse line, at a high setting, carries over loudness and vowels. A very fine one begins to carry the pitch as well, and the two sounds compete for the same harmonics. **Amount** goes from the untouched first sound, at 0, to the fully shaped one.

**Detail**は、線がスペクトルをどれだけ細かくなぞるかを決めます。値を大きくした粗い線は、音量と母音を伝えます。値を小さくしたとても細かい線は音高まで伝え始め、2つの音が同じ倍音を奪い合います。**Amount**は、0では1つ目の音のままで、上げるほど形がはっきり移ります。

A rich, steady sound is the best one to shape, because the mouth cannot emphasize what is not there. When drums are the second sound, nothing speaks, but their rhythm is printed onto the strings.

形を与えられる側には、豊かで安定した音が向いています。ない成分を口で強調することはできないからです。2つ目の音をドラムにすると、言葉にはなりませんが、ストリングスにドラムのリズムが刻まれます。
