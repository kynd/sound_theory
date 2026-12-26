---
title: "Ring Modulation リング・モジュレーション"
slug: ring-modulation
---
Ring modulation makes a familiar sound strange, metallic, and hard to place. It gave the Daleks in *Doctor Who* their voices, and composers of early electronic music used it to draw bell-like sounds from simple tones. Behind it is a single operation: multiplying one sound by another.

リング・モジュレーションを使うと、聞き慣れた音が、金属的で正体のわからない音に変わります。『Doctor Who』のダーレクの声はこれでつくられ、初期の電子音楽の作曲家は、単純な音から鐘のような音を引き出すのに使いました。その正体は、ただ1つの計算です。ある音に、別の音を掛けるのです。

Adding two sounds is mixing, and both can still be heard. Multiplying them is different. When a 440 Hz tone meets a 310 Hz carrier, both disappear, and what comes out is 750 Hz and 130 Hz, their sum and their difference:

2つの音を足すのはミキシングで、どちらの音も聞こえます。掛け算では、まったく違うことが起こります。440 Hzの音に310 Hzのキャリアを掛けると、どちらも消え、和と差である750 Hzと130 Hzが出てきます。

$$
\sin a \cdot \sin b = \dfrac{1}{2}\big[\cos(a-b) - \cos(a+b)\big]
$$

Every partial of the piano is split in two this way. The new frequencies have no simple ratio to one another, so the chord sounds like a bell or an old movie robot.

ピアノのすべての部分音が、このように2つに分かれます。新しい周波数どうしには単純な比がないので、和音は鐘や、昔の映画のロボットのように聞こえます。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/ring-modulation/index.html" title="A sound multiplied by a carrier" allow="autoplay; microphone" loading="lazy" style="height: 528px"></iframe></div>

**Carrier** sets the frequency that the sound is multiplied by. Below about 20 Hz it is too slow to be a pitch, and the sound opens and closes instead, which is tremolo. Between 20 and 40 Hz it growls, and higher up it turns metallic. Move the slider slowly across this range and listen for where the change happens.

**Carrier**は、音に掛ける波の周波数です。約20 Hzより低いと、遅すぎて音高にはならず、代わりに音量が開いたり閉じたりします。これがトレモロです。20〜40 Hzではうなるような音になり、さらに上げると金属的になります。スライダーをこの範囲でゆっくり動かし、どこで変わるかを聴いてみましょう。

**Carrier shape** changes the wave itself. A sine splits each partial into one pair of frequencies. A square or a triangle has harmonics of its own, and each of them makes another pair, so the result is denser. **Carrier drift** lets the frequency wander slowly up and down.

**Carrier shape**は、掛ける波の形を変えます。サイン波は、それぞれの部分音を1組の周波数に分けます。矩形波（square）と三角波（triangle）にはそれ自体の倍音があり、その1つひとつがさらに組をつくるので、響きが密になります。**Carrier drift**は、周波数をゆっくり上下にさまよわせます。

**Keep original** lets some of the unmultiplied sound through, and the old pitch comes back between the two new ones. This is amplitude modulation, the method of AM radio.

**Keep original**を上げると、掛け算をしていない音が混ざり、元の音高が2つの新しい音高のあいだに戻ってきます。これが振幅変調で、AMラジオと同じ方法です。

<aside>
  <div class="aside-body">
    <p>The name comes from the analog circuit, which has four diodes arranged in a ring. Karlheinz Stockhausen used ring modulators on a live orchestra in "Mixtur" (1964) and on two pianos in "Mantra" (1970).</p>
    <p>名前は、4つのダイオードを輪のように並べたアナログ回路に由来します。カールハインツ・シュトックハウゼンは、「Mixtur」（1964年）でオーケストラの生演奏に、「Mantra」（1970年）で2台のピアノにリング・モジュレーターを使いました。</p>
  </div>
</aside>
