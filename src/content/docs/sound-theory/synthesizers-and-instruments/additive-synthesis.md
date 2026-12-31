---
title: "Additive Synthesis 加算合成"
slug: additive-synthesis
---
Any steady tone can be described as a sum of sine waves, each with its own frequency and strength (see [Sound Waves](/sound-waves)). Additive synthesis uses this fact directly and builds a tone one sine wave at a time. It goes the other way from [subtractive synthesis](/subtractive-synthesis), which starts with every harmonic and takes some away. An organ player does this with drawbars, mixing tones at whole multiples of the pitch.

一定の音はどれも、それぞれの周波数と強さを持つサイン波の和として表せます（[音の波](/sound-waves)を参照）。加算合成はこのことをそのまま利用し、サイン波を1つずつ足して音を組み立てます。すべての倍音から始めて一部を取り除く[減算合成](/subtractive-synthesis)とは、逆の方法です。オルガン奏者は、音高の整数倍の音をドローバーで混ぜ、これと同じことをしています。

The demo has 32 sine waves. Drag across the bars to set how strong each one is. When their frequencies are exact multiples, we do not hear 32 sounds but a single note with a color. The buttons set all the bars at once: **Organ** is a mix like that of drawbars, **Odd only** leaves out every even harmonic and sounds hollow, **High cluster** keeps only a group of neighbors high up, and **Squares** keeps the harmonics 1, 4, 9, 16, and 25.

デモには32個のサイン波があります。棒の上をドラッグすると、それぞれの強さを決められます。周波数がちょうど整数倍のとき、聞こえるのは32個の音ではなく、ある音色を持った1つの音です。ボタンを押すと、すべての棒が一度に決まります。**Organ**はドローバーのような混ぜ方です。**Odd only**は偶数倍音を除いたもので、うつろな響きになります。**High cluster**は高いところに隣り合う倍音だけを、**Squares**は1、4、9、16、25番目の倍音だけを残します。

A sound in which nothing moves seems lifeless. **Level drift** lets each sine rise and fall slowly at its own speed. Natural sounds do this all the time. Set it to 0 and the tone seems frozen.

音の中に動きがないと、生気がなく聞こえます。**Level drift**は、それぞれのサイン波の強さを、別々の速さでゆっくり揺らします。自然の音ではいつも起きていることです。0にすると、音が凍りついたように聞こえます。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/additive/index.html" title="Thirty-two sine waves" allow="autoplay; microphone" loading="lazy" style="height: 544px"></iframe></div>

# Leaving the Harmonic Series
# 倍音列から離れる

The sine waves that make up a tone are called its partials. When they are at whole multiples of the lowest one, as they have been so far, they form the harmonic series. They do not have to stay there. **Stretch** moves them away from whole multiples:

音を構成するサイン波を、部分音と呼びます。ここまでのように、いちばん低い部分音の整数倍に並ぶとき、それは倍音列になります。しかし、部分音は整数倍でなくてもかまいません。**Stretch**は、部分音を整数倍からずらします。

$$
f_n = f_1 \cdot n^{s}
$$

At $s = 1.01$ the sound only shimmers. A little further, the note comes apart and turns into a bell, a piece of metal, or a chord. Nothing has been added or removed. The partials have only stopped agreeing.

$s = 1.01$では、音がわずかにきらめくだけです。もう少し進めると音はばらばらになり、鐘や金属、あるいは和音のように聞こえます。何かを足したり引いたりしたわけではありません。部分音の関係がそろわなくなっただけです。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/stretched-partials/index.html" title="A note with stretched partials" allow="autoplay" loading="lazy" style="height: 368px"></iframe></div>

The pale columns mark the whole multiples. At 1 every partial stands on one. As **Stretch** moves away from 1, the high partials drift off first and farthest. **Notes** strikes the tone instead of holding it, which brings out the bell.

淡い柱は、整数倍の位置を示しています。1では、どの部分音も柱の上にあります。**Stretch**を1から離すと、高い部分音ほど早く、大きくずれていきます。**Notes**にすると、音を伸ばす代わりに叩いて鳴らすので、鐘らしさがはっきりします。

Stretching the partials also changes which intervals sound steady when two such notes are played together. [The Consonance Map](/consonance-map#notes-with-harmonics) shows this with a curve.

部分音を引き伸ばすと、そうした2つの音を同時に鳴らしたときに、どの音程が落ち着いて聞こえるかも変わります。[協和の地図](/consonance-map#notes-with-harmonics)では、そのことを曲線で見ることができます。
