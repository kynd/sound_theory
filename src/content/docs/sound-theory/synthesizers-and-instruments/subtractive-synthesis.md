---
title: "Subtractive Synthesis 減算合成"
slug: subtractive-synthesis
---
The raw [waveform](/waveforms) of an oscillator is often too bright and buzzy to use as it is. The usual answer is a filter, which softens the tone by taking some of its frequencies away. Making sounds in this way, by starting with more than we need and removing what is not wanted, is called subtractive synthesis. It is the method of most analog synthesizers (see [Synthesizers and Effects](/synthesis#classic-synthesizers)).

オシレーターの[波形](/waveforms)は、そのまま使うには明るすぎ、ブザーのように聞こえることがよくあります。そこで使うのがフィルターです。フィルターは、周波数の一部を取り除いて音を柔らかくします。このように、必要以上に多くを含む音から始め、いらないものを取り除いて音をつくる方法を、減算合成と呼びます。多くのアナログ・シンセサイザーがこの方法を使っています（[シンセサイザーとエフェクト](/synthesis#classic-synthesizers)を参照）。

A sawtooth wave contains every harmonic, so it is a good place to start. The most common filter is the low-pass filter: it lets the low frequencies through and takes away what lies above a point called the cutoff frequency. Moving the cutoff changes the vowel-like color of the sound while the pitch stays the same.

ノコギリ波はすべての倍音を含むので、出発点に適しています。フィルターの中でもっともよく使われるのは、ローパス・フィルターです。低い周波数を通し、カットオフ周波数と呼ばれる点より上を取り除きます。カットオフを動かすと、音高はそのままで、母音のような音の色が変わります。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/subtractive/index.html" title="A filter moving over the harmonics" allow="autoplay; microphone" loading="lazy" style="height: 528px"></iframe></div>

# Resonance and Movement
# レゾナンスと動き

Most synthesizer filters have a second control, called resonance. It feeds part of the filter's output back into it, and a peak grows at the cutoff. When **Resonance** is high and **Cutoff** moves, harmonics stand out one after another as the peak passes over them. That whistle inside a bass line is the sound of a filter sweep.

シンセサイザーのフィルターの多くには、レゾナンスというもう1つのつまみがあります。レゾナンスは、フィルターの出力の一部を入力に戻し、カットオフの位置に山をつくります。**Resonance**を高くして**Cutoff**を動かすと、山が通り過ぎるたびに、倍音が1つずつ際立ちます。ベースラインの中で聞こえる口笛のような音は、フィルターが動く音です。

The filter can also move by itself. In the demo, each note opens the filter and lets it fall back to the cutoff. **Envelope** sets how far it opens, in octaves, and **Filter decay** how long it takes to fall back. A short **Filter decay** makes a pluck, and a long one makes a slow yawn. The sound comes from two oscillators tuned a few cents (hundredths of a semitone) apart, so they drift in and out of phase and the sound never stays still. This is the slow beating of two notes that are nearly the same (see [The Consonance Map](/consonance-map#two-sine-waves)). Set **Detune** to 0 to hear the difference.

フィルターは自動で動かすこともできます。デモでは、1音ごとにフィルターが開き、カットオフまで戻ります。**Envelope**は開く幅（オクターブ単位）を、**Filter decay**は戻るまでの時間を決めます。**Filter decay**が短いと弦をはじいたような音に、長いとあくびのようにゆっくりした音になります。音のもとは2つのオシレーターで、音高が数セント（1セントは半音の1/100）ずれているので、位相が合ったりずれたりを繰り返し、音がいつも動いています。これは、ほとんど同じ高さの2つの音が生む、ゆっくりしたうなりです（[協和の地図](/consonance-map#two-sine-waves)を参照）。**Detune**を0にして、違いを聴いてみましょう。

<aside>
  <div class="aside-body">
    <p>The filter here cuts 24 dB per octave: one octave above the cutoff, a harmonic keeps about 1/16 of its amplitude. Filters of this kind, called four-pole filters, shaped the sound of many analog synthesizers of the 1970s.</p>
    <p>このフィルターは、1オクターブにつき24 dB減衰します。カットオフの1オクターブ上では、倍音の振幅は約1/16になります。4ポール・フィルターと呼ばれるこの種のフィルターが、1970年代の多くのアナログ・シンセサイザーの音を特徴づけました。</p>
  </div>
</aside>
