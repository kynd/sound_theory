---
title: "FM as Spinning Arrows 回る矢印で見るFM"
slug: fm-arrows
---
In frequency modulation (FM), one sine wave bends the pitch of another, and out come bells, brass, and electric pianos (see [Synthesizers and Effects](/synthesis)). Where do all those partials come from, when there are only two sine waves? The answer is easier to see with arrows.

周波数変調（FM）では、1つのサイン波がもう1つのサイン波の音高を曲げるだけで、鐘や金管、エレクトリック・ピアノのような音が生まれます（[シンセサイザーとエフェクト](/synthesis)を参照）。サイン波は2つしかないのに、たくさんの部分音はどこから来るのでしょうか。矢印を使うと、答えが見えやすくなります。

# A Sine Wave Is a Spinning Arrow
# サイン波は回る矢印

Picture an arrow turning at a steady speed. The height of its tip rises and falls as a sine wave: its length is the amplitude, and its speed is the frequency. Such an arrow is called a phasor. To add two waves, place the second arrow on the tip of the first. [Fourier Series](https://www.kynd.info/writing/fourier-series) builds waves this way from chains of turning arrows, and with complex numbers, each arrow is a single term, $a\,e^{i 2 \pi f t}$ (see [Complex Exponentiation](https://www.kynd.info/writing/complex-exponentiation)).

一定の速さで回る矢印を思い浮かべてみましょう。先端の高さは、サイン波として上下します。矢印の長さが振幅、回る速さが周波数です。このような矢印をフェーザーと呼びます。2つの波を足すには、1本目の矢印の先に2本目の矢印を置きます。[フーリエ級数](https://www.kynd.info/writing/fourier-series)では、回る矢印をつなげて波を組み立てます。複素数を使うと、1本の矢印は$a\,e^{i 2 \pi f t}$という1つの項になります（[複素数の累乗](https://www.kynd.info/writing/complex-exponentiation)を参照）。

# Sidebands
# サイドバンド

An FM tone is a carrier at frequency $f_c$ whose phase is pushed back and forth by a modulator at $f_m$. The index $I$ sets how far:

FMの音は、周波数$f_c$のキャリアの位相を、周波数$f_m$のモジュレーターが前後に揺らしたものです。揺れの大きさはインデックス$I$で決まります。

$$
y(t) = \sin\left( 2 \pi f_c t + I \sin(2 \pi f_m t) \right)
$$

As an arrow, this one always has the same length. Only its speed changes: it hurries ahead, then lags behind. But this uneven motion can also be made from arrows that each turn at a perfectly steady speed, the carrier's and pairs of others around it, called sidebands:

これを矢印で表すと、長さはいつも同じで、速さだけが変わります。先へ急いだかと思うと、遅れ始めます。ところが、この不規則な動きは、一定の速さで回る矢印だけでもつくれます。キャリアの矢印と、その両側に対になって並ぶ矢印です。これらをサイドバンド（側波帯）と呼びます。

$$
y(t) = \sum_{n=-\infty}^{\infty} J_n(I) \, \sin\left( 2 \pi (f_c + n f_m) t \right)
$$

The lengths $J_n(I)$ are [Bessel functions](https://en.wikipedia.org/wiki/Bessel_function), the same ones that shape a drumhead (see [Chladni Plates and Drumheads](/chladni-plates)). The partials we hear in FM are these arrows.

長さを表す$J_n(I)$は[ベッセル関数](https://ja.wikipedia.org/wiki/ベッセル関数)で、太鼓の膜の形を決めるのと同じ関数です（[クラドニ図形と太鼓の膜](/chladni-plates)を参照）。FMで聞こえる部分音の正体は、この矢印です。

<div class="demo-wrap"><iframe src="/writing/demos/fm-arrows/index.html" title="FM as spinning arrows" allow="autoplay" loading="lazy" style="height: 496px"></iframe></div>

With **Hold the carrier** on, the picture turns along with the carrier, so only the modulation is left. The arrows fold and unfold, yet the black dot never leaves the circle: they always add up to an arrow of the same length, swinging from side to side. Turn the option off to see the whole chain spin.

**Hold the carrier**がオンのとき、図全体がキャリアと一緒に回るため、変調による動きだけが残ります。矢印は折れたり伸びたりしますが、黒い点は円から離れません。合計はいつも同じ長さの矢印になり、左右に揺れるだけなのです。オフにすると、矢印の列全体が回る様子が見えます。

The bars show how strong each partial is at its frequency, for a carrier of 220 Hz.

-   **Index:** At 0, only the carrier is left. As the index rises, strength moves outward into the sidebands and the sound brightens. Near 2.4, the carrier's arrow shrinks to nothing, and only the sidebands sound.

-   **Ratio:** This is the modulator's frequency as a multiple of the carrier's. It sets the distance between the partials. At 1, they form the full harmonic series, and at 2, only the odd harmonics, as in a square wave. At 1.5, new partials appear below the carrier, at half its frequency, and the pitch seems to drop an octave.

下の棒は、220 Hzのキャリアに対するそれぞれの部分音の周波数と強さを示しています。

-   **Index：** 0では、キャリアだけが残ります。インデックスを上げると、強さが外側のサイドバンドへ移り、音が明るくなります。2.4の近くでは、キャリアの矢印が消えて、サイドバンドだけが鳴ります。

-   **Ratio：** モジュレーターの周波数がキャリアの何倍かを表し、部分音の間隔を決めます。1では倍音列がすべてそろい、2では矩形波のように奇数次の倍音だけになります。1.5では、キャリアの半分の周波数に新しい部分音が現れ、音高が1オクターブ下がったように聞こえます。

Some sidebands land below zero. An arrow with a negative frequency simply turns the other way, and we hear it at the same frequency above zero, added to any partial already there or canceling it. When [John Chowning](https://en.wikipedia.org/wiki/John_Chowning) published the method in 1973, these reflected sidebands were part of what gave it its rich range of timbres.

サイドバンドの中には、0より低い周波数になるものもあります。負の周波数の矢印は逆向きに回るだけで、耳には0より上の同じ周波数として聞こえます。すでにそこに部分音があれば、足し合わされるか、打ち消し合います。[ジョン・チャウニング](https://ja.wikipedia.org/wiki/ジョン・チャウニング)が1973年にこの手法を発表したとき、折り返したサイドバンドも、その豊かな音色を生む要素の1つでした。

# Leaving Arrows Out
# 矢印を減らす

The circle depends on every arrow being there. Keep only the first few pairs, and the black dot breaks away and draws loops of its own. The number of loops follows the ratio, and at ratios that are not whole numbers, the drawing turns slowly and never closes quite the same way. The sound still has all of its sidebands. Only the picture leaves some out.

円になるのは、すべての矢印がそろっているからです。最初の数組だけを残すと、黒い点は円から離れ、自分のループを描き始めます。ループの数は比によって決まり、比が整数でないと、図形はゆっくり回って、同じようには閉じません。音にはすべてのサイドバンドが含まれています。省いているのは図の中だけです。

<div class="demo-wrap"><iframe src="/writing/demos/fm-arrows/index.html?trail" title="Drawing with FM arrows" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

Raise **Sidebands** one pair at a time, and the loops shrink back into a circle. With a higher **Index**, it takes more pairs. As a rule of thumb, an FM sound has about one more pair of strong sidebands than its index.

**Sidebands**を1組ずつ増やすと、ループは縮んで円に戻っていきます。**Index**が高いほど、多くの組が必要になります。目安として、FMの音に含まれる強いサイドバンドの組の数は、インデックスより1つ多い程度です。
