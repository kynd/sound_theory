---
title: "Frequency Modulation 周波数変調"
slug: frequency-modulation
---
Frequency modulation, or FM, makes complex sounds, such as bells, brass, and electric pianos, from as few as two sine waves. To modulate something is to keep changing it, and here what changes is the frequency of a wave.

周波数変調（FM）は、わずか2つのサイン波から、鐘、金管楽器、エレクトリック・ピアノのような複雑な音をつくる方法です。変調（モジュレーション）とは、何かを変化させ続けることで、ここでは波の周波数を変化させます。

Vibrato is a familiar example. A singer's pitch moves up and down several times a second, at a speed that varies with the singer and the music. If the movement is sped up to a few hundred times a second, we no longer hear it as movement. New frequencies appear on both sides of the original, and the vibrato has become a timbre. John Chowning noticed this at Stanford in 1967, and it later became the basis of the Yamaha DX7, one of the best-known synthesizers of the 1980s.

身近な例はビブラートです。歌手は、1秒に数回、音高を上下に揺らします。その速さは、歌手や曲によってさまざまです。この動きを1秒に数百回まで速めると、もう動きとしては聞こえません。元の音の両側に新しい周波数が現れ、ビブラートは音色に変わります。1967年、スタンフォード大学のジョン・チャウニングがこのことに気づき、これがのちに、1980年代を代表するシンセサイザーの1つであるヤマハDX7の基礎になりました。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/fm/index.html" title="Two sine waves, one modulating the other" allow="autoplay; microphone" loading="lazy" style="height: 576px"></iframe></div>

# Carrier and Modulator
# キャリアとモジュレーター

The two sine waves have different jobs. We hear the carrier. The modulator moves the carrier's phase, its position in the cycle, back and forth:

2つのサイン波は、役割が異なります。耳に聞こえるのはキャリアです。モジュレーターは、キャリアの位相、つまり周期の中の位置を前後に揺らします。

$$
y(t) = \sin\big(2\pi f_c t + I \sin(2\pi f_m t)\big)
$$

The new frequencies are at $f_c \pm n f_m$. The ratio of the modulator to the carrier (**Modulator ratio**) decides where they fall. A whole number, such as 1 or 2, gives a harmonic tone. A ratio such as 1.41 gives a bell or a metal pipe.

新しい周波数は、$f_c \pm n f_m$の位置に現れます。どこに現れるかは、モジュレーターとキャリアの比（**Modulator ratio**）で決まります。1や2のような整数なら、倍音のそろった音になります。1.41のような比なら、鐘や金属の管のような音になります。

The index $I$ (**Modulation index**) is the strength of the modulation, and it decides how many of them we hear. With **Drone** the tone is steady, which makes it easy to hear what each slider does. With **Notes**, the index falls faster than the loudness, so every note starts bright and ends as almost a pure sine. Struck metal behaves in the same way. [FM as Spinning Arrows](/fm-arrows) shows where these frequencies come from.

変調指数$I$（**Modulation index**）は変調の強さを表し、新しい周波数がいくつ聞こえるかを決めます。**Drone**では音が一定に続くので、それぞれのスライダーの働きがよくわかります。**Notes**では、指数が音量よりも速く下がるので、どの音も明るく始まり、ほぼ純粋なサイン波で終わります。叩いた金属も同じようにふるまいます。これらの周波数がどこから来るのかは、[回る矢印で見るFM](/fm-arrows)で説明しています。

<aside>
  <div class="aside-body">

When $f_c - n f_m$ falls below zero, it folds back as a positive frequency with its phase reversed. If the ratio is not a whole number, these reflections land between the others and make the sound rougher.

$f_c - n f_m$が0より小さくなると、位相が反転した正の周波数として折り返します。比が整数でないとき、折り返した周波数はほかの周波数のあいだに入り、音をざらつかせます。

  </div>
</aside>
