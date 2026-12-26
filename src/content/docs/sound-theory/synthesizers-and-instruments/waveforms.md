---
title: "Waveforms 波形"
slug: waveforms
---
Most synthesizers start from a simple, steady tone and shape it into something more interesting. The part that makes this tone is called an oscillator. In an analog synthesizer it is an electronic circuit, and in software it is a few lines of code, but the job is the same: to repeat one shape, the waveform, hundreds of times a second.

多くのシンセサイザーは、単純な一定の音から始めて、それを面白い音に仕上げていきます。この元になる音を出す部分を、オシレーター（発振器）と呼びます。アナログ・シンセサイザーでは電子回路、ソフトウェアでは数行のコードですが、することは同じです。波形と呼ばれるひとつの形を、1秒に何百回も繰り返します。

The speed of the repetition gives the pitch, and the shape gives the timbre. A sine wave is smooth and sounds pure. A triangle wave has corners but no jumps, and is nearly as soft. A square wave jumps between two levels and sounds hollow. A sawtooth wave jumps once in every cycle, and sounds bright, like brass or a bowed string. A pulse wave jumps like the square, but stays high for only a short part of the cycle, and sounds thin and nasal.

繰り返しの速さが音高を決め、形が音色を決めます。サイン波は滑らかで、澄んだ音がします。三角波には角がありますが、跳躍はなく、サイン波に近い柔らかい音がします。矩形波は上と下の2つの値のあいだを跳び、うつろな音がします。ノコギリ波は1周期ごとに1回跳び、金管楽器や弓で弾いた弦のような明るい音がします。パルス波は矩形波と同じように跳びますが、上にあるのは周期のうちの短いあいだだけで、細く鼻にかかった音がします。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/waveforms/index.html?exact" title="The basic waveforms" allow="autoplay" loading="lazy" style="height: 352px"></iframe></div>

# What a Corner Is Made Of
# 角は何でできているか

The sudden jump of a sawtooth looks nothing like a sine wave, yet it can be built from sine waves alone. Each runs at a whole multiple of the base frequency, and these multiples are the harmonics. The sawtooth uses all of them, each at $1/n$ of the strength of the first:

ノコギリ波の急な跳躍はサイン波とは似ても似つきませんが、サイン波を重ねるだけでつくれます。それぞれのサイン波は基本の周波数の整数倍で、これが倍音です。ノコギリ波はすべての倍音を使い、$n$番目の強さは1番目の$1/n$です。

$$
s(t) = \sum_{n=1}^{N} \dfrac{\sin(2\pi n f t)}{n}
$$

A sum like this is called a [Fourier series](/building-waveforms#fourier-series). Any wave that repeats can be written as one, and [Fourier analysis](/building-waveforms#the-other-way-fourier-analysis) goes the other way, from a wave to its harmonics.

このような和を[フーリエ級数](/building-waveforms#fourier-series)と呼びます。繰り返す波はどれもこの形で書けます。逆に、波から倍音を求めるのが[フーリエ解析](/building-waveforms#the-other-way-fourier-analysis)です。

Start with **Harmonics** at 1, where there is only a sine, and raise it slowly. Each added harmonic makes the slope steeper and the tone brighter. The square wave uses only the odd harmonics, which gives it a hollow sound a little like a clarinet. The triangle uses the same odd ones at $1/n^2$, so they fade quickly and the sound stays soft. [Building Waveforms](/building-waveforms) works through each of these sums.

**Harmonics**を1にすると、サイン波だけになります。そこから少しずつ上げてみましょう。倍音が加わるたびに傾きは急になり、音は明るくなります。矩形波は奇数倍音だけを使うので、クラリネットに少し似た、うつろな響きになります。三角波も同じ奇数倍音を使いますが、強さが$1/n^2$なのですぐに弱まり、音は柔らかいままです。それぞれの和については、[波形を組み立てる](/building-waveforms)で詳しく見ています。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/waveforms/index.html" title="Waveforms built from harmonics" allow="autoplay; microphone" loading="lazy" style="height: 528px"></iframe></div>

<aside>
  <div class="aside-body">
    <p>The ripple beside each corner never disappears, however many harmonics are added. It gets narrower but keeps its height, about 9% of the jump. This is called the Gibbs phenomenon.</p>
    <p>角のそばに現れる波打ちは、倍音をいくら足しても消えません。幅は狭くなりますが、高さは跳躍の約9%のまま残ります。これをギブズ現象と呼びます。</p>
  </div>
</aside>
