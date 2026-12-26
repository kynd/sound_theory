---
title: "Chopping チョップ"
slug: chopping-samples
---
Many hip-hop and electronic tracks are made from pieces of other recordings. Chopping is the step that makes this possible: cutting a recording into short slices so that each can be played on its own.

ヒップホップや電子音楽の曲の多くは、ほかの録音の断片からつくられています。それを可能にするのがチョップです。録音を短いスライスに切り分け、1つずつ別々に鳴らせるようにします。

Cut a recording into sixteen pieces, and it becomes an instrument with sixteen keys. A loop has the order in which somebody played it. Once it is cut, the order is only a list of numbers, and a list can be shuffled, repeated, and reversed. Hip-hop producers built whole styles on this, using samplers to rearrange the drums of old records (see [Sampling](/sound-as-material#sampling)).

録音を16個に切ると、16個の鍵を持つ楽器になります。ループには、誰かが演奏した順序があります。しかし切ってしまえば順序はただの数字の並びで、入れ替えることも、繰り返すことも、逆にすることもできます。ヒップホップのプロデューサーは、サンプラーで古いレコードのドラムを並べ替え、そこからいくつものスタイルをつくり上げました（[サンプリング](/sound-as-material#sampling)を参照）。

Click a slice to hear it.

スライスを押すと、その音が鳴ります。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/chop/index.html" title="A sample cut into slices" allow="autoplay; microphone" loading="lazy" style="height: 624px"></iframe></div>

**Cut at** chooses where the cuts fall, and **Slices** how many there are. **Equal steps** suit material with a steady pulse. **Attacks** suit speech or loose playing: the program looks for places where the energy rises suddenly and cuts a few milliseconds before each one.

**Cut at**は切る場所を、**Slices**はスライスの数を決めます。**Equal steps**（等間隔）は、一定の拍を持つ素材に向いています。**Attacks**は、話し声やゆるい演奏に向いています。エネルギーが急に高まる場所を探し、その数ミリ秒前で切ります。

**Out of order**, **Repeat a slice**, **Reversed**, and **Changed speed** each set how often that happens. With all four at 0, the slices play in their original order.

**Out of order**（順番を変える）、**Repeat a slice**（繰り返す）、**Reversed**（逆にする）、**Changed speed**（速さを変える）は、それぞれがどのくらいの頻度で起こるかを決めます。4つとも0にすると、スライスは元の順番どおりに鳴ります。

**Step** is the time from one slice to the next. At its shortest, 25 slices play every second, and a repeated slice stops sounding like a rhythm and begins to buzz like a low tone. **Slice gate** sets how much of each step is filled. Lower values leave gaps.

**Step**は、スライスから次のスライスまでの時間です。最も短くすると1秒に25個のスライスが鳴り、繰り返されるスライスはリズムではなく、低いブザーのような音に聞こえ始めます。**Slice gate**は、ステップのどれだけを音で満たすかを決めます。下げると隙間ができます。

<aside>
  <div class="aside-body">
    <p>A cut in the middle of a wave leaves a jump, and a jump is heard as a click. To avoid that, each slice fades in over 2 ms and out over 8 ms.</p>
    <p>波の途中で切ると段差ができ、クリックとして聞こえます。それを避けるため、どのスライスも2ミリ秒でフェードインし、8ミリ秒でフェードアウトします。</p>
  </div>
</aside>
