---
title: "Spectral Freeze スペクトルを止める"
slug: spectral-freeze
---
A note on a guitar or a word in a song is gone almost as soon as it is heard. What if we could stop on it and stay there? Musicians use this effect, called freeze, to turn a passing chord into a background to play over, or a single syllable into a choir.

ギターの1音も、歌の中の1つの言葉も、聞こえたと思えばすぐに消えてしまいます。そこで立ち止まり、とどまることができたらどうでしょうか。この効果はフリーズと呼ばれます。通り過ぎる和音を、その上で演奏するための背景にしたり、1つの音節を合唱のような響きにしたりするのに使われます。

A film can stop on one frame. Sound cannot, because a single instant of it is only one number. To hold a moment, we need the spectrum around it: which frequencies are present, and how strong they are.

映画は1コマで止められますが、音は止められません。音の一瞬は、ただ1つの数値だからです。一瞬を保つには、その前後のスペクトル、つまりどの周波数がどのくらいの強さで含まれているかが必要です。

The demo measures this about 40 times a second. **Freeze** stops the measuring and goes on playing the last result, so the syllable that was passing becomes a steady chord.

デモでは、これを1秒に約40回測ります。**Freeze**は測定を止め、最後の結果を鳴らし続けます。ちょうど通り過ぎていた音節が、持続する和音のような響きになります。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/spectral-freeze/index.html" title="Holding a spectrum" allow="autoplay; microphone" loading="lazy" style="height: 560px"></iframe></div>

**Smear** is a softer version of the freeze. The spectrum follows the sound only gradually, so each vowel leaves a trail over the next. It resembles reverb without a room.

**Smear**は、より穏やかなフリーズです。スペクトルが元の音をゆっくりとしか追わないので、母音が次の母音の上に尾を引きます。部屋のないリバーブのような響きです。

**Partials kept** sets how many frequencies remain, removing the weakest first. With about a hundred left, the voice seems to come through water. With only a few, whistling sines trace the melody of the voice.

**Partials kept**は、残す周波数の数を決めます。弱いものから順に取り除かれます。100個ほど残すと、水の中から聞こえる声のようになります。数個だけにすると、口笛のようなサイン波が声の抑揚をなぞります。

**Original** mixes in the unprocessed sound for comparison.

**Original**は、比べられるように、加工していない音を混ぜます。
