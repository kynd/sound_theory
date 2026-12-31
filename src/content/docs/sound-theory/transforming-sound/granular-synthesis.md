---
title: "Granular Synthesis グラニュラー合成"
slug: granular-synthesis
---
A film looks continuous, but it is made of still frames shown one after another. Sound can be treated the same way: cut into tiny pieces, then put back together with the pieces moved, repeated, or layered. This is granular synthesis. It can turn a short recording into a long, shimmering texture, and it is widely used in ambient music and film sound.

映画は途切れなく動いて見えますが、実際には静止画を次々に見せています。音も同じように扱えます。ごく小さな断片に切り、位置を変えたり、繰り返したり、重ねたりしながら、もう一度組み立てるのです。これがグラニュラー合成です。短い録音を、きらめくような長い質感に変えることができ、アンビエント・ミュージックや映画の音響でよく使われています。

A grain is a very short slice of sound, usually between 10 and 100 milliseconds. One grain is only a tick with a color. A thousand of them make a texture, which can stay on a single vowel for a minute.

グレインとは、ごく短い音の断片で、ふつうは10〜100ミリ秒です。1つだけでは、音色のある「チッ」という音にすぎません。1000個集まると質感になり、ひとつの母音の上に1分間とどまることもできます。

This separates time from pitch, which [tape](/tape-speed) cannot do. The reading position moves through the recording at any speed, or stops, while each grain plays at its own pitch. Drag the waveform to move the position.

この方法では、[テープ](/tape-speed)にはできない、時間と音高の切り離しができます。読み取る位置は、録音の中をどんな速さでも進み、止まることもできます。一方で、それぞれのグレインは独自の音高で鳴ります。波形をドラッグすると、位置を動かせます。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/granular/index.html" title="A cloud of grains" allow="autoplay; microphone" loading="lazy" style="height: 624px"></iframe></div>

**Position** is the place in the recording where grains are read, and **Travel speed** is how fast that place moves. At 1× it moves at the original speed, at 0 it stays still, and below 0 it moves backward.

**Position**は、録音のどこからグレインを読み取るか、**Travel speed**は、その位置が動く速さです。1倍では元の速さで進み、0では止まり、0より下げると逆向きに進みます。

**Grain length** changes the sound the most. At 200 ms, a voice can still be understood. Around 30 ms it hums and flutters. Under 10 ms, each grain is too short to have a pitch of its own, and only a rustle is left. **Grains** sets how many start each second: a few are heard one by one, and many blend into a steady sound.

音を最も大きく変えるのは、**Grain length**（グレインの長さ）です。200ミリ秒なら、声はまだ聞き取れます。30ミリ秒あたりでは、うなり、はためきます。10ミリ秒より短いと、それぞれのグレインが短すぎて音高を持てず、かすかなざわめきだけが残ります。**Grains**は、1秒に鳴らすグレインの数です。少なければ1つずつ聞こえ、多ければ溶け合って途切れのない音になります。

**Position scatter** spreads out where the grains are read from. A small amount hides the mechanical repetition, and a large amount mixes distant parts of the recording. **Pitch** moves all the grains up or down without changing the speed, **Pitch scatter** gives each a slightly different pitch, and **Reversed grains** sets how many play backward.

**Position scatter**は、グレインを読み取る位置を散らします。少しなら機械的な繰り返しが目立たなくなり、大きくすると、録音の離れた部分が混ざり合います。**Pitch**は、速さを変えずにすべてのグレインの音高を上下させます。**Pitch scatter**は音高を1つずつ少しずらし、**Reversed grains**は逆向きに鳴るグレインの割合を決めます。

[Grains in Time and Frequency](/grains-in-time-and-frequency) looks closely at a single grain. [Time Stretching](/time-stretching) and [Spectral Freeze](/spectral-freeze) hold a sound in another way, by measuring its frequencies.

[時間と周波数の粒](/grains-in-time-and-frequency)では、1つのグレインを詳しく見ています。[タイム・ストレッチ](/time-stretching)と[スペクトルを止める](/spectral-freeze)では、周波数を測るという別の方法で音を引き延ばします。

<aside>
  <div class="aside-body">
    <p>In the 1940s the physicist Dennis Gabor described sound as made of small quanta. Iannis Xenakis composed with the idea by splicing tape, and Curtis Roads was among the first to program it on a computer, in the 1970s.</p>
    <p>1940年代、物理学者のデニス・ガボールは、音を小さな量子の集まりとして記述しました。ヤニス・クセナキスはテープをつなぎ合わせてこの考えを作曲に用い、カーティス・ローズは1970年代に、いち早くコンピューターで実現した1人です。</p>
  </div>
</aside>
