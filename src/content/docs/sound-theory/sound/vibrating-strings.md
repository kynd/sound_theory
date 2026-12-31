---
title: "Vibrating Strings 振動する弦"
slug: vibrating-strings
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

Pull the string in the demo and let go. The sound comes from this calculation, which also includes a small loss that makes the note fade. The picture shows the same motion slowed down, and fades together with the sound. **Slowed** sets how many times slower it moves. The colored area shows how far the string swings, and the blue bars show how strong each of the first 16 harmonics is, with the fundamental on the left.

デモの弦を引っ張って、放してみましょう。音はこの計算から生まれています。計算には、音が次第に消えていくように、わずかな損失も加えてあります。映像は同じ動きをスローモーションで見せ、音と一緒に消えていきます。**Slowed**は、実際の何分の1の速さで見せるかを決めます。色のついた部分は弦が振れる範囲を、青い棒は、左端の基音から数えて最初の16個の倍音の強さを示しています。

<div class="demo-wrap"><iframe src="/writing/demos/string-pluck/index.html" title="Plucked string" allow="autoplay" loading="lazy" style="height: 368px"></iframe></div>

The string does not swing back and forth in a curve, as in many drawings. The corner made by the finger splits in two, and the halves run in opposite directions, turn over at the ends, and meet again. Where you pluck also decides the timbre. Pluck at the middle, and every even harmonic vanishes, since those harmonics are still at the middle. Pluck near an end, and the high harmonics come out strongly, giving the bright, thin sound that guitarists get near the bridge.

弦は、よくある図のように曲線を描いて往復するわけではありません。指でつくった角が2つに分かれて反対向きに走り、両端で裏返って、また出会います。はじく位置によって音色も変わります。真ん中をはじくと、偶数次の倍音がすべて消えます。偶数次の倍音は、弦の真ん中では動かないからです。端の近くをはじくと高い倍音が強く出て、ギターをブリッジの近くで弾いたときのような、明るく細い音になります。

This way of making sound is called physical modeling: instead of describing a sound, it describes the thing that makes it. [Plucked String](/karplus-strong) imitates a string with far less calculation, using only a short loop of noise.

音をこのようにつくることを、物理モデリングと呼びます。音を記述する代わりに、音を出すものを記述するのです。[弦をはじく](/karplus-strong)では、短いノイズのループだけを使い、はるかに少ない計算で弦をまねます。
