---
title: "Envelopes エンベロープ"
slug: envelopes
---
An oscillator left alone holds the same level from beginning to end, and a steady tone sounds like a machine. Real sounds change as they go: they start, grow, fade, and stop. The shape of this change is called an envelope, and a synthesizer applies one to every note.

オシレーターの音は、そのままでは始めから終わりまで同じ大きさで、機械のように聞こえます。実際の音は、鳴り始め、ふくらみ、弱まり、消えるというように、時間とともに変わります。この変化の形をエンベロープと呼び、シンセサイザーは1音ごとにこれをかけます。

Take a steady tone. Give it a sudden start and a slow fade, and it sounds like something that was struck. Let it swell over half a second, and it sounds bowed. The waveform is the same each time. Only the loudness over time has changed. The ear relies on the first few milliseconds to tell what is making a sound.

一定の音を、急に始めてゆっくり消すと、何かを叩いたように聞こえます。0.5秒ほどかけてふくらませると、弓で弾いたように聞こえます。波形はどれも同じで、変わったのは音量の時間変化だけです。何が鳴っているのかを聴き分けるとき、耳は最初の数ミリ秒を手がかりにしています。

# Four Parts
# 4つの部分

The classic envelope of a synthesizer has four parts, called ADSR after their initials:

-   **Attack:** the time to reach full level.
-   **Decay:** the time to fall to the sustain level.
-   **Sustain:** the level held while the key is down.
-   **Release:** the time to fade after the key is released.

シンセサイザーの古典的なエンベロープには4つの部分があり、頭文字をとってADSRと呼ばれます。

-   **Attack**（アタック）。最大の音量に達するまでの時間。
-   **Decay**（ディケイ）。サスティンの音量まで下がる時間。
-   **Sustain**（サスティン）。鍵盤を押しているあいだ保たれる音量。
-   **Release**（リリース）。鍵盤を離してから消えるまでの時間。

In the demo, **Note length** is how long the key is held, so the release begins when it ends. With an attack under about 10 ms, the note begins with a click, which we hear as contact. Try the same settings with **Noise** as the source: a short attack and decay give a snare drum, and long ones give a wave on a beach.

デモの**Note length**は、鍵盤を押している長さです。それが終わるとリリースが始まります。アタックが約10ミリ秒より短いと、音の頭にクリックが生まれ、何かが触れた音に聞こえます。同じ設定のまま、音源を**Noise**にしてみましょう。アタックとディケイが短ければスネアドラムに、長ければ浜辺の波になります。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/envelope/index.html" title="An envelope and its sound" allow="autoplay; microphone" loading="lazy" style="height: 576px"></iframe></div>

<aside>
  <div class="aside-body">

The fades are curved because most things in nature lose energy in proportion to how much is left. The fall is an exponential, $e^{-t/\tau}$: fast at first, then slower. A fade in a straight line seems to stop too soon.

減衰が曲線なのは、自然界の多くのものが、残っているエネルギーに比例してエネルギーを失うからです。減り方は指数関数$e^{-t/\tau}$になり、最初は速く、しだいに緩やかになります。直線的に消える音は、途中で切れたように聞こえます。

Cutting a sound off with no fade at all is worse. The wave jumps from wherever it is to zero, and we hear the jump as a click or a pop from the speaker. The speaker is not at fault: the click is in the signal itself, because a sudden jump contains a burst of every frequency. This is why synthesizers and audio editors add a fade of a few milliseconds even where a sound seems to stop at once.

まったくフェードをかけずに音を切ると、さらに不自然になります。波がその時点の値から一気に0へ跳び、スピーカーから「プチッ」というノイズが聞こえるのです。これはスピーカーの不具合ではありません。急な跳躍にはあらゆる周波数が一瞬だけ含まれるので、信号そのものにクリックが入っています。そのため、シンセサイザーやオーディオ編集ソフトでは、すぐに止まるように聞こえる音にも、数ミリ秒のフェードをかけるのが普通です。

  </div>
</aside>
