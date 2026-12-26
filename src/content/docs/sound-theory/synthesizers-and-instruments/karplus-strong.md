---
title: "Plucked String 撥弦"
slug: karplus-strong
---
The methods so far shape a sound by its waveform, its harmonics, or its loudness. There is another way: imitate the object that makes the sound, and let the sound follow from how it moves. This is called physical modeling. A plucked string is a good place to begin, because its motion can be imitated with very little.

ここまでの方法では、波形、倍音、音量を決めて音を形づくってきました。もう1つの方法は、音を出すものの動きをまねることです。動きをまねれば、音はそこから生まれます。これを物理モデリングと呼びます。弦をはじく動きはごく簡単な方法でまねられるので、最初の例に適しています。

When a string is plucked, the kink left by the pick runs to both ends, reflects, and comes back. Each trip smooths it a little. After a second, only the slow, round motion is left.

弦をはじくと、ピックがつくった折れ目が両端へ走り、反射して戻ってきます。往復するたびに少しずつ滑らかになり、1秒もすると、ゆるやかで丸い動きだけが残ります。

In the early 1980s, Kevin Karplus and Alex Strong found that a computer can do the same with very little work, a method now called [Karplus–Strong](https://en.wikipedia.org/wiki/Karplus–Strong_string_synthesis). Take a buffer, a short list of numbers that holds a piece of sound. Fill it with noise, which stands for the pluck, and play it in a loop. On every pass, replace each value with the average of itself and its neighbor:

1980年代の初め、ケヴィン・カープラスとアレックス・ストロングは、コンピューターでもごくわずかな計算で同じことができると気づきました。この方法は、いまでは[カープラス＝ストロング](https://en.wikipedia.org/wiki/Karplus–Strong_string_synthesis)と呼ばれています。用意するのはバッファー、つまり短い音を数値の並びとして収めたものです。これを、弦をはじく動きの代わりになるノイズで満たし、ループで再生します。1周するごとに、それぞれの値を、隣の値との平均に置き換えます。

```js
y = (line[i] + line[i - 1]) * 0.5 * decay;
```

Each pass through the loop is one cycle of the wave, so the length of the buffer sets the pitch. The averaging is a gentle low-pass filter, applied again on every pass, so the high harmonics fade first, as they do on a steel string. Click a string, or drag across them. A real string moves too fast to follow, so the picture shows the blur that the eye sees: the whole space the string sweeps through. To see the motion itself, slowed down, see [Vibrating Strings](/vibrating-strings).

ループの1周が波の1周期になるので、バッファーの長さが音高を決めます。平均をとることは弱いローパス・フィルターと同じで、それが1周ごとにかかるので、スチール弦と同じように、高い倍音から先に消えていきます。弦を押すか、弦を横切るようにドラッグしてみましょう。実際の弦の動きは速すぎて目で追えないので、図では、目に見えるとおりのぼやけた形、つまり弦が動く範囲全体を描いています。動きそのものをスローモーションで見るには、[振動する弦](/vibrating-strings)を参照してください。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/plucked-string/index.html" title="Six plucked strings" allow="autoplay; microphone" loading="lazy" style="height: 560px"></iframe></div>

# Where to Pluck
# どこをはじくか

The position matters (**Pluck position**, or the place where you click). A pluck at one fifth of the length cannot excite the fifth harmonic, because that harmonic does not move at that point. Near the end of the string almost nothing is canceled, and the sound is thin and bright. In the middle, all the even harmonics disappear.

はじく位置（**Pluck position**、または弦を押した場所）で音は変わります。弦の長さの1/5の位置をはじくと、第5倍音は鳴りません。その点では、第5倍音が動かないからです。弦の端に近いところでは打ち消される倍音がほとんどなく、薄く明るい音になります。中央では、偶数倍音がすべて消えます。

**Pick hardness** changes the noise at the start: a hard pick gives it more high frequencies, and a soft one, like a fingertip, fewer. **Damping** changes the loop: the higher it is, the more each pass smooths the wave and the sooner the note dies, as when a palm rests on the strings.

**Pick hardness**は、最初のノイズを変えます。硬いピックほど高い周波数が多くなり、指先のように柔らかいと少なくなります。**Damping**は、ループの働きを変えます。上げるほど1周ごとに波が大きく均され、音が早く消えます。手のひらを弦に軽く置いたときのような音です。

# Inside the Loop
# ループの中身

The next demo shows the loop itself, slowed down to about 12 passes a second. The note starts as a bright burst of noise, and each pass smooths it, until it is nearly a pure tone. High notes fade sooner than low ones, because their loop goes around more often. A loop that carries a wave around and dulls it slightly is in effect a string: the wave travels its length, reflects, and returns.

次のデモでは、ループそのものを、1秒に約12周の速さに遅くして見せます。音は明るいノイズとして始まり、1周ごとに滑らかになって、ほぼ純粋な音に近づいていきます。高い音は、ループが何度も回るため、低い音より早く消えます。波を一巡させながら少しずつ鈍らせるループは、実は弦そのものです。波は弦の長さを進み、反射して戻ってきます。

**Blend** is another idea from the same paper: at 1, the result is a string, and as it falls to 0.5, samples change sign at random and the string turns into a drum.

**Blend**は、同じ論文に出てくるもう1つのアイデアです。1では弦になり、0.5に近づくほどサンプルの符号がでたらめに反転して、弦が太鼓に変わっていきます。

<div class="demo-wrap"><iframe src="/writing/demos/karplus-strong/index.html" title="Karplus–Strong string" allow="autoplay" loading="lazy" style="height: 320px"></iframe></div>

<aside>
  <div class="aside-body">
    <p>A buffer holds a whole number of samples, but high notes need fractions of one to be in tune. The version here adds a small all-pass filter to the loop, which delays the signal by the missing fraction.</p>
    <p>バッファーの長さは整数のサンプル数にしかなりませんが、高い音を正しい音高で鳴らすには、1サンプル未満の調整が必要です。ここでは、ループに小さなオールパス・フィルターを加え、足りない分だけ信号を遅らせています。</p>
  </div>
</aside>
