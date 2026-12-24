---
title: "A String You Can See and Hear 目で見て耳で聴く弦"
slug: plucked-string
---
A plucked string moves too fast to see. At 110 Hz, it repeats its motion 110 times a second, and what the eye catches is a blur. But the motion follows a simple rule, so a computer can work it out one small step at a time, then play the result as sound and show it in slow motion.

はじいた弦の動きは、速すぎて目では見えません。110 Hzの弦は同じ動きを1秒間に110回繰り返し、目にはぼやけて映るだけです。しかし、その動きは単純な規則に従っているため、コンピューターで少しずつ計算して、音として鳴らすことも、スローモーションで見ることもできます。

# The Wave Equation
# 波動方程式

Think of a string as a row of small weights. Each one is pulled by its two neighbors, so a point that sits lower than the average of its neighbors is pulled up, and a point that sits higher is pulled down. The more sharply the string bends at a point, the harder the pull. Written for a continuous string, this is the wave equation, which [Jean le Rond d'Alembert](https://en.wikipedia.org/wiki/Jean_le_Rond_d%27Alembert) published in 1747:

弦を、小さなおもりが1列に並んだものと考えてみましょう。それぞれのおもりは両隣から引っ張られます。両隣の平均より低い点は上へ、高い点は下へ引かれ、弦が鋭く曲がっているところほど強く引かれます。これを連続した弦について書いたものが波動方程式で、1747年に[ジャン・ル・ロン・ダランベール](https://ja.wikipedia.org/wiki/ジャン・ル・ロン・ダランベール)が発表しました。

$$
\dfrac{\partial^2 u}{\partial t^2} = c^2 \, \dfrac{\partial^2 u}{\partial x^2}
$$

The left side is the acceleration of a point on the string, and the right side is how sharply the string bends there, times the square of the speed $c$ at which waves travel along it. To compute it, replace the string with separate points and time with separate steps, a method called finite differences. The next height of point $i$ then depends only on heights already known, with $\lambda$ the distance a wave travels in one step, measured in points:

左辺は弦の上の点の加速度、右辺はその点での弦の曲がり具合に、弦を伝わる波の速さ$c$の2乗を掛けたものです。計算するには、弦を離れた点に、時間を離れたステップに置き換えます。これを差分法といいます。すると、点$i$の次の高さは、すでにわかっている高さだけで決まります。$\lambda$は、波が1ステップで進む距離を点の数で表したものです。

$$
u_i^{\text{next}} = 2u_i - u_i^{\text{prev}} + \lambda^2 \left( u_{i+1} - 2u_i + u_{i-1} \right)
$$

Pull the string in the demo and let go. The sound and the picture come from the same calculation, which also includes a small loss that makes the note fade. **Slowed** sets how many times slower the picture runs. The yellow bars show how strong each of the first 16 harmonics is, with the fundamental on the left.

デモの弦を引っ張って、放してみましょう。音と映像は同じ計算から生まれています。計算には、音が次第に消えていくように、わずかな損失も加えてあります。**Slowed**は、映像を実際の何分の1の速さで見せるかを決めます。黄色い棒は、左端の基音から数えて最初の16個の倍音の強さを示しています。

<div class="demo-wrap"><iframe src="/writing/demos/string-pluck/index.html" title="Plucked string" allow="autoplay" loading="lazy" style="height: 400px"></iframe></div>

The string does not swing back and forth in a curve, as in many drawings. The corner made by the finger splits in two, and the halves run in opposite directions, turn over at the ends, and meet again. Where you pluck also decides the timbre. Pluck at the middle, and every even harmonic vanishes, since those harmonics are still at the middle. Pluck near an end, and the high harmonics come out strongly, giving the bright, thin sound that guitarists get near the bridge.

弦は、よくある図のように曲線を描いて往復するわけではありません。指でつくった角が2つに分かれて反対向きに走り、両端で裏返って、また出会います。はじく位置によって音色も変わります。真ん中をはじくと、偶数次の倍音がすべて消えます。偶数次の倍音は、弦の真ん中では動かないからです。端の近くをはじくと高い倍音が強く出て、ギターをブリッジの近くで弾いたときのような、明るく細い音になります。

# A Shortcut: Karplus–Strong
# 近道：カープラス＝ストロング

In 1983, Kevin Karplus and Alex Strong published [a way to get a string sound](https://en.wikipedia.org/wiki/Karplus–Strong_string_synthesis) with almost no calculation. Fill a short memory with random numbers, one period long. Play it in a loop, and each time a number comes around, replace it with the average of itself and its neighbor:

1983年、ケヴィン・カープラスとアレックス・ストロングは、ほとんど計算をせずに[弦の音をつくる方法](https://en.wikipedia.org/wiki/Karplus–Strong_string_synthesis)を発表しました。1周期分の短いメモリーを乱数で埋め、それを繰り返し再生します。そして、数が一巡するたびに、その数を隣の数との平均に置き換えます。

$$
y_n = \dfrac{y_{n-N} + y_{n-N-1}}{2}
$$

The length of the loop, $N$ samples, sets the pitch. The averaging acts as a gentle low-pass filter that takes away a little of the high harmonics on every pass, so the note starts as a bright burst of noise and wears down to a nearly pure tone, much as a real string does. A loop that carries a wave around and dulls it slightly is in effect a string: the wave travels its length, reflects, and returns.

ループの長さである$N$サンプルが音高を決めます。平均をとることは弱いローパス・フィルターとして働き、一巡するたびに高い倍音を少しずつ取り除きます。そのため、音は明るいノイズとして始まり、本物の弦のように、ほぼ純粋な音へとすり減っていきます。波を一巡させながら少しずつ鈍らせるループは、実は弦そのものです。波は弦の長さを進み、反射して戻ってきます。

Play a few notes and watch the noise in the loop smooth out, slowed down to about 12 passes a second. High notes fade sooner than low ones, because their loop goes around more often. **Damping** sets how much of the neighbor goes into the average; lower it, and the note stays bright for longer. **Blend** is another idea from the same paper: at 1, the result is a string, and as it falls to 0.5, samples change sign at random and the string turns into a drum.

いくつか音を弾いて、ループの中のノイズが滑らかになっていく様子を見てみましょう。映像は、1秒に約12周の速さに遅くしてあります。高い音は、ループが何度も回るため、低い音より早く消えます。**Damping**は平均に隣の数をどれだけ混ぜるかを決めます。下げると、明るい音が長く続きます。**Blend**も同じ論文のアイデアです。1では弦になり、0.5に近づくほどサンプルの符号がでたらめに反転して、弦が太鼓に変わっていきます。

<div class="demo-wrap"><iframe src="/writing/demos/karplus-strong/index.html" title="Karplus–Strong string" allow="autoplay" loading="lazy" style="height: 416px"></iframe></div>

Both methods belong to physical modeling (see [Synthesizers and Effects](/synthesis)): instead of describing a sound, they describe the thing that makes it.

どちらの方法も物理モデリング（[シンセサイザーとエフェクト](/synthesis)を参照）に含まれます。音を記述する代わりに、音を出すものを記述するのです。
