---
title: "Formant Voice フォルマントの声"
slug: formant-voice
---
The human voice works much like a [subtractive synthesizer](/subtractive-synthesis): one part makes a tone rich in harmonics, and another filters it. That makes it possible to imitate a voice, or at least its vowels, with a simple wave and a few filters.

人の声の仕組みは、[減算合成](/subtractive-synthesis)のシンセサイザーによく似ています。倍音を豊かに含む音を出す部分と、それにフィルターをかける部分があります。そのため、声、少なくとも母音なら、単純な波といくつかのフィルターでまねることができます。

The tone comes from the vocal cords, which make a buzz not far from a sawtooth wave. The filter is the throat and mouth above them. They form a bent tube that strengthens certain frequencies, its resonances, and the tongue and lips move those resonances. Much of speaking is filtering.

もとの音を出すのは声帯で、ノコギリ波に近いブザーのような音です。フィルターになるのは、その上にある喉と口です。喉と口は曲がった管になっていて、共鳴によって特定の周波数を強めます。その共鳴を、舌と唇が動かします。話すことの多くは、フィルターを動かすことです。

In the spectrum, each resonance appears as a peak, called a formant. The two lowest are enough to tell one vowel from another. The first follows how open the jaw is, and the second how far forward the tongue is. On a map of the two, every vowel has its place. Whispering removes the buzz and keeps the filters, and we still understand the words.

スペクトルの上では、それぞれの共鳴が山になって現れます。この山をフォルマントと呼びます。低いほうから2つだけで、母音を区別できます。1つ目は顎の開き具合に、2つ目は舌がどれだけ前にあるかに対応します。この2つを軸にした地図の上では、どの母音にも決まった場所があります。ささやき声では声帯の音がなくなり、フィルターだけが残りますが、それでも言葉は聞き取れます。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/formant-voice/index.html" title="A map of vowels" allow="autoplay; microphone" loading="lazy" style="height: 560px"></iframe></div>

Drag across the map to move between the vowels. **Throat size** shifts all the resonances together. The same voice becomes a child's or a giant's, though the pitch does not change. **Breath** mixes in the hiss of air, as in a breathy voice, and with **Wander** on, the voice moves from vowel to vowel by itself.

地図の上をドラッグすると、母音のあいだを移動できます。**Throat size**は、すべての共鳴をまとめて動かします。音高は同じなのに、同じ声が子どもの声や巨人の声になります。**Breath**は、息まじりの声のように空気の音を混ぜます。**Wander**をオンにすると、声が母音から母音へひとりでに移っていきます。

Raise **Resonance** and each formant begins to whistle by itself. Overtone singers do this with the mouth, picking out single harmonics from a low drone.

**Resonance**を上げると、それぞれのフォルマントが口笛のように鳴り始めます。倍音唱法の歌手は、口でこれを行い、低いドローンから倍音を1つずつ取り出します。

# Consonants
# 子音

The voice above can only say vowels. A vowel is an open mouth: the buzz passes through freely, and holding the mouth still holds the sound. A consonant narrows or closes that path somewhere, and this adds two things that a buzz through filters does not have: noise, and rapid change.

上の声で出せるのは、母音だけです。母音は口を開いた音で、声帯の音がさえぎられずに通り抜け、口の形を保てば音も続きます。子音は、その通り道のどこかを狭めたり閉じたりする音です。すると、ブザーのような音にフィルターをかけるだけでは生まれないものが2つ加わります。ノイズと、素早い変化です。

**Sh** is made mostly of [noise](/noise-as-sound). The tongue leaves only a narrow gap, and the air rushing through it hisses. Only the small space in front of the gap filters the hiss, so its energy lies high, from about 2 kHz up. For **S**, the gap is closer to the teeth and that space is smaller, which moves the hiss higher, to about 4 kHz and up. Both are easy to imitate: a short burst of filtered noise is enough.

**Sh**は、ほとんどが[ノイズ](/noise-as-sound)です。舌が狭い隙間だけを残し、そこを勢いよく通る空気が「シー」と鳴ります。この音にフィルターをかけるのは、隙間より前の小さな空間だけなので、エネルギーは約2 kHzより上の高いところに集まります。**S**では、隙間が歯に近く、前の空間がさらに小さいため、ノイズは約4 kHzより上に移ります。どちらも簡単にまねられます。フィルターをかけた短いノイズだけで十分です。

**B** has almost no sound of its own. The lips close, the voice hums faintly behind them, and then they open with a small puff. What we recognize is mostly the next few hundredths of a second, when the formants glide from the closed mouth to the vowel. **D** and **G** do the same with the tongue, in different places, so their puffs and glides differ. In **P**, the voice starts a little later, after a short breath. In **M**, the lips are closed too, but the sound escapes through the nose.

**B**には、それ自体の音がほとんどありません。唇が閉じ、その奥で声がかすかに響き、小さな破裂とともに唇が開きます。私たちが聞き分けているのは、おもにその直後の数十ミリ秒、フォルマントが閉じた口の状態から母音へと滑っていく部分です。**D**と**G**では、舌が別々の場所で同じことをするので、破裂の音もフォルマントの動きも変わります。**P**では、短い息のあと、声が少し遅れて始まります。**M**でも唇は閉じていますが、音は鼻から抜けます。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/consonants/index.html" title="Consonants and vowels" allow="autoplay" loading="lazy" style="height: 384px"></iframe></div>

The picture shows the spectrum over time, from left to right. Choose **Alone** to take the vowel away: **Sh** is still clear, but **B** shrinks to a dull thump. Then change the vowel after **B**, **D**, or **G**, and see how the glide changes with it.

図は、左から右へ、時間とともに変わるスペクトルを示しています。**Alone**を選んで、母音を取り除いてみましょう。**Sh**ははっきり聞き取れますが、**B**は鈍い「ボッ」という音だけになります。次に、**B**、**D**、**G**のあとの母音を変えて、フォルマントの動きがどう変わるかを見てみましょう。

These are rough sketches, and some may be hard to tell apart. In real speech, each sound also changes with the ones around it, which is why a convincing talking machine is much harder to build than a singing vowel. A shortcut is to borrow the movements of a real mouth (see [Cross-Synthesis](/cross-synthesis)).

これらは大まかなスケッチなので、区別しにくいものもあるかもしれません。実際の話し声では、それぞれの音が前後の音によっても変わります。母音を歌わせるのに比べて、自然に話す機械をつくるのがはるかに難しいのは、そのためです。本物の口の動きを借りるという近道もあります（[クロス・シンセシス](/cross-synthesis)を参照）。
