---
title: "Blown Tube 吹いて鳴らす管"
slug: blown-tube
---
A [plucked string](/karplus-strong) or a [struck bar](/struck-objects) gets its energy all at once and then fades. A wind instrument keeps sounding for as long as the player blows. This page imitates one of them, the clarinet, to see how breath becomes a tone.

[はじいた弦](/karplus-strong)や[叩いた棒](/struck-objects)は、最初に一度だけエネルギーを受け取り、あとは弱まっていきます。管楽器は、息を吹き込んでいるあいだ鳴り続けます。このページでは管楽器の1つであるクラリネットをまねて、息がどのように音になるのかを見ていきます。

Breath is a steady push, yet the tone that comes out of a clarinet vibrates hundreds of times a second. Something has to chop the air. That is the reed, a thin strip of cane in the mouthpiece. It works like a small door that opens and closes, and the tube tells it when to move.

息は一定の力で押すだけなのに、クラリネットから出る音は1秒に何百回も振動します。何かが空気を刻んでいるはずです。それが、マウスピースについている薄い葦の板、リードです。リードは開いたり閉じたりする小さな扉のように働き、いつ動くかは管が決めます。

A pulse of pressure travels to the open end, turns upside down, and comes back. When it arrives, it pulls the reed shut or pushes it open, and that sends out the next pulse. The longer the tube, the longer the trip, and the lower the pitch.

圧力のパルスは管の開いた端まで進み、上下が逆になって戻ってきます。戻ってきたパルスはリードを閉じたり開いたりし、それが次のパルスを送り出します。管が長いほど往復に時間がかかり、音は低くなります。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/blown-tube/index.html" title="A reed and a tube" allow="autoplay; microphone" loading="lazy" style="height: 560px"></iframe></div>

# When the Tone Begins
# 音が鳴り始めるところ

A real clarinet does not sound at the lightest breath, and neither does this one. Lower **Breath pressure** to 0 and raise it slowly. At first there is only air. At some point the tone suddenly appears: the loop now gains more on each trip than it loses. A stiffer reed (**Reed stiffness**) needs more breath, and too much breath presses the reed shut and chokes the sound.

本物のクラリネットは、ごく弱い息では鳴りません。このモデルも同じです。**Breath pressure**を0にして、少しずつ上げてみましょう。はじめは息の音だけですが、あるところで急に音が鳴り始めます。1往復ごとに得るエネルギーが、失うエネルギーを上回ったのです。硬いリード（**Reed stiffness**）にはより強い息が必要で、息が強すぎるとリードが閉じきり、音が詰まります。

The tube is closed at the reed and open at the far end. That arrangement favors the odd harmonics, which is where the hollow sound comes from (see [Square Wave](/building-waveforms#square-wave)). **Tube hardness** is how well the tube reflects high frequencies: hard walls keep the sound bright, and soft ones dull it. **Air noise** adds the hiss of the breath.

管はリード側が閉じ、反対側が開いています。この形では奇数倍音が強くなり、うつろな響きが生まれます（[矩形波](/building-waveforms#square-wave)を参照）。**Tube hardness**は、管が高い周波数をどれだけ反射するかを決めます。壁が硬いと音は明るく、柔らかいとこもった音になります。**Air noise**は、息の「スー」という音を加えます。

<aside>
  <div class="aside-body">
    <p>This method is called a digital waveguide. The tube is a delay line that ends in a sign flip and a low-pass filter, and the reed is a curve that turns the pressure difference into a reflection between −1 and 1. Julius O. Smith III and Perry Cook made this clarinet model widely known.</p>
    <p>この方法は、デジタル・ウェーブガイドと呼ばれます。管は、終わりに符号の反転とローパス・フィルターを置いたディレイで、リードは圧力の差を−1から1の反射に変える曲線です。このクラリネットのモデルは、ジュリアス・O・スミス3世とペリー・クックによって広く知られるようになりました。</p>
  </div>
</aside>
