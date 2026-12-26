---
title: "Convolution 畳み込み"
slug: sound-convolution
---
How can a singer recorded in a small, dry studio sound as if they were in a cathedral? One way is to capture the sound of the cathedral itself and apply it to the voice. The calculation that does this is called convolution, and it is used for realistic reverb in music and film. It also works with sounds that are not rooms at all.

響きのない小さなスタジオで録音した歌を、大聖堂で歌っているように聞かせるには、どうすればよいでしょうか。1つの方法は、大聖堂の響きそのものを録り、それを声に与えることです。そのための計算を畳み込みと呼び、音楽や映画で、現実味のあるリバーブをつくるのに使われています。部屋の響きではない音を使うこともできます。

Clap once in a church and record what comes back. That recording holds everything the church does to a sound. If one click sets off one copy of it, a longer sound can be treated as a row of clicks, thousands per second, each setting off its own copy at its own level. Add all the copies together, and the sound is in the church:

教会で1回手を叩き、返ってくる音を録音します。その録音には、教会が音に与える変化のすべてが入っています。1つのクリックがその録音を1回鳴らすとすれば、長い音は、1秒に何万個も並んだクリックと考えられます。それぞれのクリックが、自分の強さで録音を1回ずつ鳴らします。それをすべて足し合わせると、その音は教会の中で鳴ります。

$$
y[n] = \sum_{k} x[k]\; h[n-k]
$$

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/convolution/index.html" title="Playing a sound inside another" allow="autoplay; microphone" loading="lazy" style="height: 560px"></iframe></div>

**Space** chooses the sound that takes the place of the room, $h$ in the formula. **Large hall** is an ordinary reverb, but any recording will do. With the tam-tam, every drum hit sets the metal ringing. With water drops, each hit scatters into dozens of drops. With the voice, the drums stammer in vowels.

**Space**は、部屋の役割をする音、つまり式の$h$を選びます。**Large hall**はふつうのリバーブですが、どんな録音でもかまいません。タムタムを選ぶと、ドラムを叩くたびに金属が鳴り響きます。水滴なら、1打ごとに何十もの滴が散ります。声なら、ドラムが母音でどもります。

**Space length** sets how much of that sound is used. A long space blurs the rhythm, and a very short one, around 50 ms, acts as a filter or a small box. **Reverse the space** turns it around, so that it swells after each hit instead of fading. **Mix** sets the balance between the original and the result.

**Space length**は、その音をどれだけの長さ使うかを決めます。長い空間はリズムをぼかし、50ミリ秒ほどのごく短い空間は、フィルターや小さな箱のように働きます。**Reverse the space**は空間を逆向きにするので、響きは1打ごとに消えるのではなく、膨らんでいきます。**Mix**は、元の音と加工した音のバランスです。

In terms of frequency, convolution multiplies the two spectra, so only what both sounds share survives. Noisy, percussive sounds bring out the space best, because they contain a little of everything. The same operation blurs and sharpens images (see [Convolution](https://www.kynd.info/writing/convolution)).

周波数で見ると、畳み込みは2つのスペクトルの掛け算です。そのため、両方の音に共通するものだけが残ります。空間を最もよく引き出すのは、あらゆる周波数を少しずつ含む、ノイズの多い打楽器的な音です。同じ演算は、画像をぼかしたり、くっきりさせたりするのにも使われます。[Convolution](https://www.kynd.info/writing/convolution)を参照してください。
