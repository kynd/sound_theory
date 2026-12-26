---
title: "Lissajous and the Harmonograph リサージュ図形とハーモノグラフ"
slug: lissajous
---
A sine wave is usually drawn against time. Draw it against another sine wave instead, and time disappears. What remains is the relationship between the two, as a shape.

サイン波は、普通は時間に対して描きます。その代わりに、もう1つのサイン波に対して描くと、時間が消え、2つの波の関係だけが形として残ります。

# Two Tones, One Figure
# 2つの音、1つの図形

Let one tone move a point from side to side, and another move it up and down:

1つの音で点を左右に、もう1つの音で上下に動かしてみましょう。

$$
x = \sin(2 \pi p\, t), \qquad y = \sin(2 \pi q\, t + \varphi)
$$

If the frequencies $p$ and $q$ form a whole-number ratio, the point returns to where it started and traces a closed figure. In the 1850s, [Jules Antoine Lissajous](https://en.wikipedia.org/wiki/Jules_Antoine_Lissajous) made these figures visible by bouncing a beam of light off mirrors fixed to two tuning forks. With them, he could compare two pitches by eye more finely than by ear.

周波数$p$と$q$が整数比なら、点は出発した場所に戻り、閉じた図形を描きます。1850年代、[ジュール・アントワーヌ・リサージュ](https://en.wikipedia.org/wiki/Jules_Antoine_Lissajous)は、2つの音叉に取りつけた鏡に光を反射させ、[この図形](https://ja.wikipedia.org/wiki/リサジュー図形)を目に見えるようにしました。これによって、2つの音の高さを、耳よりも細かく目で比べられるようになりました。

In the demo, the left channel moves the point across and the right channel moves it up and down, so headphones separate the two tones. This is how an oscilloscope shows stereo sound in X-Y mode. Choose a **Ratio** and count how many times the curve touches the top edge and the right edge: those two numbers are the ratio. A fifth, 3:2, is a simple knot, while 16:15, a semitone, is a dense net.

デモでは、左チャンネルが点を左右に、右チャンネルが上下に動かします。ヘッドホンを使うと、2つの音が別々に聞こえます。これは、オシロスコープのX-Yモードでステレオの音を表示する仕組みと同じです。**Ratio**を選び、曲線が上の辺と右の辺に何回触れるかを数えてみましょう。その2つの数が比になっています。5度の3:2は単純な結び目に、半音の16:15は細かい網になります。

<div class="demo-wrap"><iframe src="/writing/demos/lissajous/index.html" title="Lissajous figures" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

**Detune** moves the right tone slightly off the exact ratio, in hertz, and the figure begins to turn. It is the phase $\varphi$, drifting steadily: at 0.1 Hz, it takes ten seconds to come back to the same shape. Set **Detune** to 0, and use **Phase** to stop the figure anywhere along the way. At 1:1, it passes from a line through an ellipse to a circle. The sound hardly changes with the phase (see [Sound Waves](/sound-waves)), but the picture changes completely.

**Detune**は、右の音を正確な比からヘルツ単位でわずかにずらします。すると図形が回り始めます。これは位相$\varphi$が一定の速さで動いているためで、0.1 Hzなら10秒で同じ形に戻ります。**Detune**を0にして、**Phase**で途中の好きな形に止めてみましょう。1:1では、直線から楕円、円へと変わります。位相が変わっても音はほとんど変わりませんが（[音の波](/sound-waves)を参照）、図形はまったく違うものになります。

# The Harmonograph
# ハーモノグラフ

A [harmonograph](https://en.wikipedia.org/wiki/Harmonograph) is a drawing machine from the 19th century: heavy pendulums move a pen, and sometimes the paper too. A pendulum also swings in a sine wave, but friction makes each swing a little smaller than the last, so every sine is multiplied by a decay:

[ハーモノグラフ](https://ja.wikipedia.org/wiki/ハーモノグラフ)は、19世紀に生まれた描画機械です。重い振り子がペンを、ときには紙も動かします。振り子の動きもサイン波ですが、摩擦によって振れは少しずつ小さくなるため、どのサインにも減衰が掛かります。

$$
x = e^{-t/\tau} \sum_k A_k \sin(2 \pi f_k t + \varphi_k)
$$

The pen never quite repeats its path. It spirals inward and leaves a trail of nearly parallel lines, the same decay that turns a steady tone into a plucked or struck one.

ペンは、まったく同じ道を2度通ることはありません。内側へ渦を巻きながら、ほとんど平行な線を残していきます。一定の音を、はじいたり叩いたりした音に変えるのと同じ減衰です。

Here two motions share the pen, each turning it in an oval, and the frequencies you hear are in the same ratio as the swings. **Play** draws the picture from the start while the sound fades with it. **New drawing** changes how the pendulums are released, which alters the picture much more than the sound. A little **Detune** (in percent) twists the drawing as it shrinks, and with none at all the lines fall almost on top of one another.

ここでは、2つの動きが1本のペンを動かし、どちらもペンに楕円を描かせます。聞こえる音の周波数は、振れと同じ比になっています。**Play**を押すと、絵が最初から描かれ、音も一緒に消えていきます。**New drawing**は振り子の放し方を変えます。音よりも、絵のほうがずっと大きく変わります。**Detune**（パーセント単位）を少し加えると、絵は小さくなりながらねじれていき、まったく加えないと、線がほとんど同じ向きに重なります。

<div class="demo-wrap"><iframe src="/writing/demos/harmonograph/index.html" title="Harmonograph" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

Curves drawn this way, by letting $x$ and $y$ each depend on a third quantity, are parametric curves. [Geom](https://www.kynd.info/geom/parametric-shapes) uses the same idea to build shapes in three dimensions, and [Cumulative Curves](https://www.kynd.info/writing/cumulative-curves) looks at curves that grow step by step.

このように、$x$と$y$をそれぞれ3つ目の量で決めて描く曲線を、媒介変数曲線（パラメトリック曲線）といいます。[Geom](https://www.kynd.info/geom/parametric-shapes)では同じ考え方で3次元の形をつくり、[積み重ねによる曲線](https://www.kynd.info/writing/cumulative-curves)では、少しずつ伸びていく曲線を扱っています。
