---
title: "Waveforms 波形"
slug: waveforms
---
Most synthesizers begin with a simple, steady tone and shape it into something more interesting. The source of this tone is called an oscillator. In an analog synthesizer, it is an electronic circuit, and in software, it is a few lines of code. Either way, its job is the same: to repeat one shape, the waveform, hundreds of times per second.

多くのシンセサイザーは、まず単純で一定の音を作り、それを加工してより面白い音に仕上げます。この音を生み出す部分を、オシレーター（発振器）と呼びます。アナログ・シンセサイザーでは電子回路、ソフトウェアでは数行のコードで実現しますが、役割は同じです。波形と呼ばれるひとつの形を、1秒間に何百回も繰り返します。

The speed of repetition determines the pitch, while the shape determines the timbre. A sine wave is smooth and sounds pure. A triangle wave has corners but no abrupt jumps, so it sounds almost as soft. A square wave spends equal time at two levels, giving it a clear, buzzy sound. A sawtooth wave rises gradually before jumping back to its starting level, producing a bright, slightly rough sound. The pulse wave in this example also switches between two levels, but stays at the higher level for less time, giving it a thin, slightly hard-edged sound.

繰り返しの速さが音高を、波形の形が音色を決めます。サイン波は滑らかで、澄んだ音がします。三角波には角がありますが、急な跳躍はないため、サイン波に近い柔らかな音がします。矩形波は高低2つの値を同じ時間ずつ保ち、ブザーのような、はっきりした音がします。ノコギリ波は徐々に上昇したあと、急に元の値に戻るため、明るく、少しざらついた音がします。ここでのパルス波も2つの値を行き来しますが、高い値を保つ時間が短いため、細く、少し硬い音がします。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/waveforms/index.html?exact" title="The basic waveforms" allow="autoplay" loading="lazy" style="height: 352px"></iframe></div>

# Waveforms and Harmonics
# 波形と倍音

These waveforms may look simple, but ideal triangle, square, sawtooth, and pulse waves each contain infinitely many frequency components. These components, called harmonics, are integer multiples of the fundamental frequency. For example, an ideal sawtooth contains every harmonic, with the $n$th harmonic at $1/n$ the strength of the fundamental:

これらの波形は一見単純ですが、理想的な三角波、矩形波、ノコギリ波、パルス波には、無限に続く周波数成分が含まれています。これらの成分は倍音と呼ばれ、基本周波数の整数倍にあたります。たとえば、理想的なノコギリ波にはすべての倍音が含まれ、$n$番目の倍音の強さは基本波の$1/n$です。

$$
s(t) = -\sum_{n=1}^{\infty} \dfrac{\sin(2\pi n f t)}{n}
$$

This is a [Fourier series](/building-waveforms#fourier-series), where $f$ is the fundamental frequency. A finite sum of its terms approximates an ideal sawtooth. At the jump, the infinite series converges to the midpoint between the two sides. [Fourier analysis](/building-waveforms#the-other-way-fourier-analysis) works in the opposite direction, identifying a waveform's frequency components. This describes the waveform's frequency content, not necessarily how an oscillator produces it. For example, an analog oscillator can produce a sawtooth by steadily raising a voltage, then dropping it back to its starting level. The harmonics are present even though the oscillator doesn't generate the waveform by adding sine waves.

これは[フーリエ級数](/building-waveforms#fourier-series)で、$f$は基本周波数を表します。有限個の項を足し合わせると、理想的なノコギリ波を近似できます。跳躍点では、無限級数は跳躍の両側の値の中点に収束します。[フーリエ解析](/building-waveforms#the-other-way-fourier-analysis)は逆に、波形に含まれる周波数成分を特定します。これは波形の周波数成分を説明するもので、オシレーターが必ずしもその方法で波形を作るという意味ではありません。たとえば、アナログ・オシレーターは電圧を一定の速さで上げてから元の値に戻すことで、ノコギリ波を作れます。サイン波を足し合わせて波形を作らなくても、倍音は含まれています。

Understanding what frequencies a waveform contains helps explain two approaches to shaping sound. In [subtractive synthesis](/subtractive-synthesis), a filter reduces selected frequencies to change the timbre. In [additive synthesis](/additive-synthesis), sine waves are combined to create a sound with chosen frequency components.

波形にどんな周波数が含まれているかを知ると、音を形作る2つの方法も理解しやすくなります。[減算合成](/subtractive-synthesis)では、フィルターで特定の周波数を弱めて音色を変えます。[加算合成](/additive-synthesis)では、サイン波を組み合わせ、選んだ周波数成分を持つ音を作ります。

Set **Harmonics** to 1, then gradually increase it. Listen to how the sound changes as harmonics are added, and watch the waveform change. [Building Waveforms](/building-waveforms) explores the harmonics of each waveform in more detail.

**Harmonics**を1に設定し、少しずつ上げてみましょう。倍音が加わるにつれて音がどう変わるかを聴き、波形の変化も観察してみましょう。それぞれの波形の倍音については、[波形を組み立てる](/building-waveforms)で詳しく解説しています。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/waveforms/index.html" title="Waveforms built from harmonics" allow="autoplay; microphone" loading="lazy" style="height: 528px"></iframe></div>
