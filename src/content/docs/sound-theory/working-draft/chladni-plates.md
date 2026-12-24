---
title: "Chladni Plates and Drumheads クラドニ図形と太鼓の膜"
slug: chladni-plates
---
A string can only vibrate along its length. A plate or a drumhead vibrates across a surface, and its patterns are far richer. In 1787, [Ernst Chladni](https://en.wikipedia.org/wiki/Ernst_Chladni) published drawings of what happens when sand is scattered on a metal plate and a violin bow is drawn along its edge: the sand jumps away from the parts that move and gathers along the lines that stay still. Every pitch the plate can produce has its own figure.

弦は長さの方向に沿ってしか振動の形をつくれませんが、板や太鼓の膜は面として振動するため、そのパターンはずっと多彩です。1787年、[エルンスト・クラドニ](https://ja.wikipedia.org/wiki/エルンスト・クラドニ)は、金属板に砂をまき、縁をバイオリンの弓でこすったときに現れる図形を発表しました。砂は動いている部分から跳ね出し、動かない線の上に集まります。板が出せる音の高さごとに、それぞれ違う図形が現れます。

# Sand on a Plate
# 板の上の砂

Here a steady tone drives a square plate at the red dot, and the tone sounds louder the more the plate moves. Between the plate's own frequencies, very little happens. Move **Frequency** slowly, or use **Next** to jump to the next resonance: the sound swells and the sand rearranges itself. **Sweep** climbs through them all without stopping.

このデモでは、赤い点の位置で正方形の板に一定の音を加えています。板が大きく動くほど、音も大きく聞こえます。板に固有の周波数から外れていると、ほとんど何も起こりません。**Frequency**をゆっくり動かすか、**Next**で次の共鳴に移ってみましょう。音が大きくなり、砂が並び変わります。**Sweep**を使うと、すべての共鳴を休みなく通り抜けていきます。

<div class="demo-wrap"><iframe src="/writing/demos/chladni-plate/index.html" title="Chladni plate" allow="autoplay" loading="lazy" style="height: 512px"></iframe></div>

Drag the red dot, too. A pattern cannot be started from a point on one of its own still lines, so the center of the plate brings out only some of the figures, and a corner brings out nearly all of them.

赤い点も動かしてみましょう。それぞれの図形は、その図形自身の動かない線の上からは起こせません。そのため、板の中心からは一部の図形しか現れず、角からはほとんどすべての図形が現れます。

The figures are easy to make and hard to explain. The Paris Academy offered a prize for a theory of them, and [Sophie Germain](https://en.wikipedia.org/wiki/Sophie_Germain) won it in 1816 with the groundwork for the equation still used today. A plate resists bending, so its motion depends on how the curvature of its surface varies, not only on the curvature itself:

この図形は、つくるのは簡単でも、説明するのは簡単ではありません。パリの科学アカデミーは図形を説明する理論に賞をかけ、1816年に[ソフィ・ジェルマン](https://ja.wikipedia.org/wiki/ソフィ・ジェルマン)が受賞しました。その研究は、現在も使われている方程式の土台になりました。板は曲げに抵抗するため、その動きは面の曲がり具合だけでなく、曲がり具合が場所によってどう変わるかで決まります。

$$
\dfrac{\partial^2 u}{\partial t^2} = -\kappa^2 \, \nabla^2 \nabla^2 u
$$

Here $u$ is the height of the plate at each point, and $\nabla^2 u$ is its curvature. For a square plate with free edges, the equation has no simple solution. In 1909, [Walther Ritz](https://en.wikipedia.org/wiki/Walther_Ritz) found a way to approach it by adding up simple shapes and choosing the mixture that balances the energy. The demo computes its figures by his method.

$u$は板の上のそれぞれの点の高さ、$\nabla^2 u$はその点での曲がり具合です。縁が自由な正方形の板では、この方程式に簡単な解はありません。1909年、[ヴァルター・リッツ](https://ja.wikipedia.org/wiki/ヴァルター・リッツ)は、単純な形を足し合わせ、エネルギーが釣り合う混ぜ方を選ぶことで解に近づく方法を見つけました。デモの図形は、この方法で計算しています。

# The Drumhead
# 太鼓の膜

A drumhead has no stiffness of its own. Like a string, it moves because it is stretched, and it follows the two-dimensional wave equation, where $c$ is the speed of waves on the skin:

太鼓の膜そのものには硬さがありません。弦と同じように、張られていることによって動き、2次元の波動方程式に従います。$c$は膜を伝わる波の速さです。

$$
\dfrac{\partial^2 u}{\partial t^2} = c^2 \, \nabla^2 u
$$

A round skin held at its rim can move in a set of basic patterns, or modes. Each is described by two numbers: how many still lines cross the center, and how many still circles there are, counting the rim. In the demo, press anywhere on the skin to strike it there, or choose a single **Mode**. Red and yellow rise while green sinks. The motion is far slower than the sound.

縁で固定された丸い膜は、いくつもの基本的なパターン（モード）で動きます。それぞれのモードは2つの数で表します。中心を通る動かない線の数と、縁を含めた動かない円の数です。デモでは、膜の好きなところを押して叩くか、**Mode**で1つのモードを選んでみましょう。赤と黄色は盛り上がった部分、緑は沈んだ部分です。動きは、実際の音よりずっと遅く表示しています。

<div class="demo-wrap"><iframe src="/writing/demos/drumhead/index.html" title="Drumhead" allow="autoplay" loading="lazy" style="height: 448px"></iframe></div>

Around the circle, the shapes are cosines. From the center outward, they follow the [Bessel functions](https://en.wikipedia.org/wiki/Bessel_function) $J_m$, which look like waves losing height as they spread:

円周に沿った形はコサインです。中心から外側に向かう形は[ベッセル関数](https://ja.wikipedia.org/wiki/ベッセル関数)$J_m$に従い、広がりながら低くなっていく波のように見えます。

$$
u(r, \theta, t) = J_m(k r) \, \cos(m \theta) \, \cos(c k t)
$$

The skin must be still at the rim, so $J_m(k r)$ has to be zero there. The zeros of the Bessel functions therefore set the drum's frequencies: 1, 1.59, 2.14, 2.30, 2.65, 2.92 times the lowest, and so on. These are not whole-number multiples as on a string (see [Sound Waves](/sound-waves)), which is why most drums have no clear pitch. Strike near the center, then near the rim. The center drives the round patterns and sounds dull and low, while the rim brings out the higher ones.

縁では膜が動かないので、そこで$J_m(k r)$は0でなければなりません。つまり、ベッセル関数が0になる位置が太鼓の周波数を決めます。最も低い周波数の1倍、1.59倍、2.14倍、2.30倍、2.65倍、2.92倍……です。弦（[音の波](/sound-waves)を参照）と違って整数倍にならないため、ほとんどの太鼓にははっきりした音高がありません。中心の近くと縁の近くを叩き比べてみましょう。中心を叩くと円形のパターンが動いて低くこもった音になり、縁の近くを叩くと高いモードが現れます。

[Timpani](https://en.wikipedia.org/wiki/Timpani) are the exception. The air moving with the skin and inside the bowl slows some modes more than others and brings them close to a harmonic series, and players strike nearer the rim than the center to favor those modes.

[ティンパニ](https://ja.wikipedia.org/wiki/ティンパニ)は例外です。膜と一緒に動く空気や胴の中の空気が一部のモードをより遅くし、倍音列に近づけます。奏者は中心よりも縁に近いところを叩いて、そうしたモードを引き出します。

If the shape of a drum determines its frequencies, can the frequencies tell you its shape? Mark Kac asked this in a 1966 paper, "Can One Hear the Shape of a Drum?" In 1992, the answer turned out to be [no](https://en.wikipedia.org/wiki/Hearing_the_shape_of_a_drum): two differently shaped drums can share every frequency.

太鼓の形が周波数を決めるなら、周波数から形を知ることはできるでしょうか。マーク・カッツは1966年の論文「Can One Hear the Shape of a Drum?」でこう問いかけました。1992年に出た答えは[「できない」](https://en.wikipedia.org/wiki/Hearing_the_shape_of_a_drum)でした。形の違う2つの太鼓が、すべての周波数を共有することがあるのです。
