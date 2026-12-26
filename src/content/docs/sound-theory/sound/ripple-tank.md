---
title: "Ripple Tank リップルタンク"
slug: ripple-tank
---
A [ripple tank](https://en.wikipedia.org/wiki/Ripple_tank) is a shallow tray of water used to watch waves from above. Sound is invisible and spreads in three dimensions, but it adds, cancels, and shifts in much the same way as these ripples. In the demos on this page, black dots push the water up and down, and the yellow dot is your ear: the sound is what a listener there would hear. The waves you hear are much faster than the ones you see, but the two change together.

[リップルタンク](https://en.wikipedia.org/wiki/Ripple_tank)は、浅く張った水の波を上から観察する水槽です。音は目に見えず、3次元に広がりますが、重なり、打ち消し合い、高さが変わる様子は、この水面の波とほとんど同じです。このページのデモでは、黒い点が水を上下に動かし、黄色い点があなたの耳になります。聞こえるのは、その場所にいる聴き手に届く音です。聞こえる波は見えている波よりずっと速いものの、2つは同時に変化します。

See [Wave](https://www.kynd.info/writing/wave) for the basic terms, and [Direction of the Waves](https://www.kynd.info/writing/direction-of-the-waves) for how sound differs from ripples in the way it moves.

基本的な用語は[波](https://www.kynd.info/writing/wave)を、音と水面の波の動き方の違いは[波の向き](https://www.kynd.info/writing/direction-of-the-waves)を参照してください。

# Interference
# 干渉

When two waves meet, their heights simply add. Where crest meets crest, the water moves twice as far. Where crest meets trough, it stays still. With two sources moving together, this depends only on how much farther one source is than the other. If the distances are $d_1$ and $d_2$ and the wavelength is $\lambda$, the waves reinforce each other where the difference is a whole number of wavelengths, and cancel halfway between:

2つの波が出会うと、その高さは単純に足し合わされます。山と山が重なるところでは水が2倍大きく動き、山と谷が重なるところでは動きません。2つの波源が同時に動いている場合、どうなるかは、2つの波源までの距離の差だけで決まります。距離を$d_1$、$d_2$、波長を$\lambda$とすると、差が波長の整数倍になるところで強め合い、その中間で打ち消し合います。

$$
|d_1 - d_2| = n\lambda \quad \text{(loud)}, \qquad |d_1 - d_2| = \left(n + \dfrac{1}{2}\right)\lambda \quad \text{(quiet)}
$$

Press **Play** and drag the yellow dot sideways across the bands. The sound fades and returns as you pass through the still lines. Raise **Frequency**, or pull the two sources apart, and the bands crowd together.

**Play**を押して、黄色い点を横にドラッグし、帯を横切ってみましょう。動かない線を通るたびに、音が消えては戻ってきます。**Frequency**を上げるか、2つの波源を離すと、帯の間隔が狭くなります。

<div class="demo-wrap"><iframe src="/writing/demos/ripple-tank/index.html?scene=interference" title="Two sources in a ripple tank" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

Two speakers playing the same steady tone do this to a room: move your head, and the tone comes and goes. Music hides the effect, since each frequency has its still lines in different places.

2つのスピーカーから同じ持続音を鳴らすと、部屋の中でも同じことが起こります。頭を動かすと、音が大きくなったり小さくなったりします。音楽では、動かない線の位置が周波数ごとに違うため、あまり目立ちません。

# Beats
# うなり

Now let one source run slightly faster than the other. The loud and quiet bands no longer stay in place but sweep across the tank, and a listener who sits still hears them pass, one after another. These are beats, and their rate is the difference between the two frequencies:

今度は、一方の波源をもう一方よりわずかに速く動かします。すると、大きな音と小さな音の帯は止まっていられず、水槽を横切っていきます。動かない聴き手には、帯が次々と通り過ぎるように聞こえます。これがうなりで、その速さは2つの周波数の差になります。

$$
f_{\text{beat}} = |f_1 - f_2|
$$

<div class="demo-wrap"><iframe src="/writing/demos/ripple-tank/index.html?scene=beats" title="Beats in a ripple tank" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

At a **Difference** of 0.5, one band passes every two seconds. Move the yellow dot and the beats keep the same rate. Only the moment when each one arrives changes. Musicians tune by this, turning a peg until the beats slow down and stop. Faster beats become the vibration heard in [The Consonance Map](/consonance-map).

**Difference**が0.5のとき、帯は2秒に1本ずつ通ります。黄色い点を動かしてもうなりの速さは変わらず、届くタイミングだけが変わります。演奏者は、うなりが遅くなって止まるまでペグを回し、これを頼りに調弦します。うなりが速くなると、[協和の地図](/consonance-map)で見た震えるような響きになります。

# A Moving Source
# 動く音源

A siren drops in pitch as it passes. Each wave spreads from the place where it was made, but the source has moved on before it makes the next one, so the waves are crowded in front and stretched behind. For a source moving at speed $v$ and waves moving at speed $c$:

サイレンは、目の前を通り過ぎるときに音が下がります。それぞれの波は生まれた場所から広がりますが、音源は次の波を出す前に先へ進んでいるため、波は前方で詰まり、後方で間延びします。音源の速さを$v$、波の速さを$c$とすると、次のようになります。

$$
f_{\text{ahead}} = \dfrac{f}{1 - v/c}, \qquad f_{\text{behind}} = \dfrac{f}{1 + v/c}
$$

Christian Doppler described this [effect](https://en.wikipedia.org/wiki/Doppler_effect) in 1842. In 1845, [Buys Ballot](https://en.wikipedia.org/wiki/C._H._D._Buys_Ballot) tested it near Utrecht by putting trumpeters on a train and musicians with a good ear beside the track.

1842年、クリスティアン・ドップラーがこの[効果](https://ja.wikipedia.org/wiki/ドップラー効果)を説明しました。1845年には、[ボイス・バロット](https://ja.wikipedia.org/wiki/ボイス・バロット)がユトレヒトの近くで列車にトランペット奏者を乗せ、耳の良い音楽家を線路脇に立たせて確かめました。

<div class="demo-wrap"><iframe src="/writing/demos/ripple-tank/index.html?scene=moving" title="A moving source in a ripple tank" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

**Speed** is measured in multiples of the speed of the waves. As it nears 1, the source catches up with its own waves, and they pile up in front of it. Past 1, it outruns them. All the waves then lie inside a cone, the Mach cone, whose half angle $\theta$ narrows as the source goes faster:

**Speed**は、波の速さの何倍かを表します。1に近づくと、音源が自分の波に追いつき、波が前方に積み重なります。1を超えると、音源は波を追い越します。すると、すべての波が円錐（マッハ・コーン）の内側に収まります。その半分の角度$\theta$は、音源が速くなるほど狭くなります。

$$
\sin\theta = \dfrac{c}{v}
$$

Set the speed to about 1.5 and listen. The source goes by in silence, and the sound arrives all at once when the edge of the cone reaches the yellow dot. That is the sonic boom. After it, two sounds overlap: the part of the trip after the boom's origin, heard in order, and the part before it, heard backward, since the sound made closer by arrives first. [Ernst Mach](https://en.wikipedia.org/wiki/Ernst_Mach) and Peter Salcher photographed such a cone around a bullet in the 1880s.

速さを1.5くらいにして聴いてみましょう。音源は静かに通り過ぎ、円錐の縁が黄色い点に届いた瞬間に、音が一度に到着します。これがソニック・ブームです。その後は2つの音が重なります。ブームのもとになった地点より後の音は順番どおりに、それより前の音は、近くで出た音ほど先に届くため、逆向きに聞こえます。[エルンスト・マッハ](https://ja.wikipedia.org/wiki/エルンスト・マッハ)とペーター・ザルヒャーは、1880年代に弾丸のまわりにできるこの円錐を撮影しました。
