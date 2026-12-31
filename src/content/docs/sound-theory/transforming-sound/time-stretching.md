---
title: "Time Stretching タイム・ストレッチ"
slug: time-stretching
---
We often want to change how long a sound lasts and nothing else: to fit a loop to the tempo of a song, to slow down a solo and learn it, or to watch a video at 1.5× without everyone sounding like a chipmunk. This is called time stretching. Taken to an extreme, it becomes a way to make new sounds, which is what this page explores.

音の長さだけを変えたい場面は、よくあります。ループを曲のテンポに合わせる。ソロをゆっくり再生して覚える。動画を、声を甲高くせずに1.5倍速で見る。これをタイム・ストレッチと呼びます。極端に使えば新しい音をつくる方法にもなり、このページではそちらを試します。

Slowing a [tape](/tape-speed) lowers the pitch. To make a sound longer without that, a program has to invent time that was never recorded.

[テープ](/tape-speed)を遅くすると、音高が下がります。音高を変えずに音を長くするには、録音されていない時間をプログラムがつくり出さなければなりません。

The method here takes a short window of the recording and measures how strong each frequency is. Then it discards the phases, which hold the timing inside the window, and replaces them with random numbers. The result has the same color but no events in it, and nothing in it repeats, so it can last as long as we like.

ここで使う方法では、まず録音の短い窓を取り出し、それぞれの周波数の強さを測ります。次に、窓の中のタイミングを担う位相を捨て、乱数に置き換えます。できた音は、色は同じでも中に出来事がありません。何も繰り返さないので、好きなだけ長くできます。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/time-stretch/index.html" title="Stretching a few seconds" allow="autoplay; microphone" loading="lazy" style="height: 528px"></iframe></div>

**Stretch** sets how many times longer the sound becomes. At 16×, a pluck becomes a swell. At 400×, five seconds last more than half an hour.

**Stretch**は、音を何倍に伸ばすかを決めます。16倍では、弦をはじく音がゆるやかなふくらみになります。400倍では、5秒が30分以上になります。

**Window** sets how much of the recording is measured at a time. A long window keeps the harmony clean but smears the attacks completely. A short one follows the rhythm but cannot tell low notes apart, and the sound becomes rough and watery. No length does both well.

**Window**は、一度に測る録音の長さを決めます。長い窓は和音をきれいに保ちますが、アタックは完全ににじみます。短い窓はリズムに追従しますが、低い音を区別できず、ざらついた、水っぽい音になります。両方をうまくこなす長さはありません。

**High cut** removes the frequencies above the one it is set to, for a darker, softer sound.

**High cut**は、設定した周波数より上を取り除き、音を暗く柔らかくします。

<aside>
  <div class="aside-body">
    <p>The method with random phases is known from Paul's Extreme Sound Stretch (Paulstretch), a program by Nasca Octavian Paul. Here the left and right channels use different random phases, which spreads the sound between the ears.</p>
    <p>乱数の位相を使うこの方法は、ナスカ・オクタヴィアン・パウルのプログラムPaul's Extreme Sound Stretch（Paulstretch）で知られています。ここでは左右のチャンネルに別々の乱数を使い、音を左右に広げています。</p>
  </div>
</aside>
