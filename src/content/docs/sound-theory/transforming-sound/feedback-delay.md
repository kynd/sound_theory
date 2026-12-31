---
title: "Feedback Delay フィードバック・ディレイ"
slug: feedback-delay
---
A delay stores a sound and plays it back a moment later. It is one of the most common effects in music, heard as echoes on voices and guitars, and at the heart of dub reggae. It is also a building block: the same simple loop can make echoes, rhythms, and even pitches.

ディレイは、音をいったん蓄え、少し遅れて再生します。音楽で最もよく使われるエフェクトのひとつで、歌やギターのエコーとして聞こえ、ダブ・レゲエでは音楽の中心になっています。ほかの音をつくる土台にもなります。同じ単純なループから、エコーも、リズムも、音高さえも生まれるのです。

One echo needs one delay. Many echoes need only a path from the output back to the input. On every trip the sound passes through the same filter again and comes back a little darker, as a photocopy of a photocopy loses detail.

1回のエコーには、1つのディレイがあれば足ります。何回も繰り返すには、出力を入力に戻すだけです。1周するたびに同じフィルターを通るので、コピーをコピーすると細部が失われるように、少しずつ暗くなって戻ってきます。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/feedback-delay/index.html" title="An echo fed back into itself" allow="autoplay; microphone" loading="lazy" style="height: 656px"></iframe></div>

**Send a slice** puts a short piece of the recording into the loop, and **Send by itself** does so from time to time. Each piece is then heard again and again, once every **Delay time**.

**Send a slice**を押すと、録音の短い断片がループに入ります。**Send by itself**をオンにすると、ときどき自動で入ります。断片は、**Delay time**（ディレイの長さ）ごとに繰り返し聞こえます。

**Feedback** sets how much of the sound goes around again. At 0.7 an echo survives about a dozen trips. At 1.0 nothing is lost, apart from what the filter takes. Above that, each trip adds more than it removes, and the loop swells into a howl.

**Feedback**は、音のどれだけをもう一度ループに戻すかを決めます。0.7では、12回ほど繰り返して消えます。1.0では、フィルターが削る分を除いて、何も失われません。それを超えると、1周ごとに失う以上のものが加わり、うなりへと膨れ上がります。

**Loop low-pass** is the filter in the loop: the lower it is, the faster the echoes darken. **Tape wobble** varies the delay time slightly, as a worn tape machine does, so the pitch of the echoes wavers.

**Loop low-pass**は、ループの中のフィルターです。下げるほど、エコーは早く暗くなります。**Tape wobble**は、古びたテープの機械のようにディレイの長さをわずかに変化させ、エコーの音高を揺らします。

Below about 30 ms, the echoes come too fast to count, and we hear a pitch instead: a delay of 12 ms repeats 83 times a second. The [plucked string](/karplus-strong) is made with the same loop. Moving **Delay time** while something is still sounding also bends the pitch, as on tape. Dub producers of the 1970s played the delay unit as an instrument in this way.

**Delay time**が約30ミリ秒より短いと、エコーは速すぎて数えられず、代わりに音高が聞こえます。12ミリ秒のディレイは、1秒に83回繰り返します。[弦をはじく](/karplus-strong)で作った音も、同じループでできています。音が残っているあいだに**Delay time**を動かすと、テープのように音高が曲がります。1970年代のダブのプロデューサーは、こうしてディレイを楽器のように演奏しました。
