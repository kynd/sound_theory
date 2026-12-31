---
title: "Noise ノイズ"
slug: noise-as-sound
---
The [waveforms](/waveforms) of an oscillator repeat, which is why we hear a pitch. Sounds such as breath, rain, cymbals, and tape hiss contain irregular vibrations that don't repeat in the same way. Most synthesizers have a noise source alongside their oscillators for making sounds like these.

オシレーターの[波形](/waveforms)は同じ形を繰り返すため、はっきりした音の高さが感じられます。一方、息や雨、シンバル、テープのヒスノイズなどには、同じ形を繰り返さない不規則な振動が含まれています。多くのシンセサイザーには、こうした音を作るため、オシレーターに加えてノイズ音源も備わっています。

One simple way to create noise digitally is to generate a stream of random numbers and turn it into sound. The result contains a broad range of frequencies at once. A filter lets some frequencies pass while suppressing the rest, so you can shape many different sounds from the same noise.

デジタルでノイズを作るシンプルな方法のひとつは、乱数を連続して生成し、音に変換することです。こうして作った音には、幅広い周波数が同時に含まれます。フィルターで一部の周波数を通し、ほかを抑えることで、同じノイズからさまざまな音を作れます。

<aside>
  <div class="aside-body">

The word "noise" means different things in different contexts. In everyday speech, it can mean any unwanted sound, even one with a clear pitch. In [information theory](https://www.kynd.info/writing/what-is-randomness#shannons-information-theory), noise is an unwanted random disturbance that affects a signal during transmission, and it isn't necessarily a sound. In computer graphics, [noise functions](https://www.kynd.info/writing/taming-randomness#noise-function) such as Perlin noise produce random-looking values that vary smoothly across space. These can be used to create clouds, terrain, and textures (see [Reading a Noise Function](https://www.kynd.info/writing/reading-a-noise-function)). Here, we'll focus on noise as an audio signal and how it can be shaped into different sounds.

「ノイズ」という言葉の意味は、使われる場面によって異なります。日常会話では、はっきりした音の高さがあっても、望ましくない音をノイズ（騒音や雑音）と呼ぶことがあります。[情報理論](https://www.kynd.info/writing/what-is-randomness#shannons-information-theory)では、ノイズとは伝送中の信号に加わる意図しないランダムな乱れを指し、音とは限りません。コンピューターグラフィックスでは、パーリンノイズなどの[ノイズ関数](https://www.kynd.info/writing/taming-randomness#noise-function)が、ランダムに見えながら場所に応じて滑らかに変化する値を生み出します。この値を使って、雲や地形、質感などを描きます（[Reading a Noise Function](https://www.kynd.info/writing/reading-a-noise-function)を参照）。このページでは、音の信号としてのノイズと、それをさまざまな音に変える方法を扱います。

  </div>
</aside>

# Colors of Noise
# ノイズの色

Noise types are named after colors based on how their energy is distributed across frequencies. In the demo, choose a type using **Source**. **White** noise has equal energy at every frequency, giving it a bright, hiss-like sound. **Pink** noise gets 3 dB weaker with each octave, so it sounds softer. **Brown** noise gets 6 dB weaker per octave, giving it a low rumble.

ノイズの種類は、周波数ごとのエネルギー分布に応じて色の名前で呼ばれます。デモでは**Source**で種類を選べます。**White**はすべての周波数でエネルギーが等しく、明るく「シャー」と聞こえます。**Pink**は1オクターブ上がるごとに3 dB弱くなるため、より柔らかく聞こえます。**Brown**は1オクターブごとに6 dB弱くなり、低くとどろくような音になります。

**Dust** isn't a color but another kind of noise. The other three types are continuous streams of random numbers, while **Dust** is silence punctuated by clicks at random moments. Each click is a brief jump in the signal, like the crackle of dust on a vinyl record. **Dust density** sets how many clicks occur per second. At low densities, you hear the clicks one by one. At several hundred clicks per second, they blend into rough, continuous noise.

**Dust**は色ではなく、別の種類のノイズです。ほかの3種類では乱数が途切れなく続きますが、**Dust**では無音の中にランダムなタイミングでクリック音が入ります。クリックは信号に生じる一瞬の跳躍で、レコードに付いたほこりが生むパチパチ音のようなものです。**Dust density**では、1秒あたりのクリック数を設定します。密度が低いうちはクリックが1つずつ聞こえますが、1秒に数百回になると溶け合い、ざらざらした途切れのないノイズになります。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/noise/index.html" title="Noise through a filter" allow="autoplay; microphone" loading="lazy" style="height: 540px"></iframe></div>

This demo's filter passes only one band of frequencies. **Band center** sets the band's position. With a wide band, the noise sounds like wind. As you increase **Band narrowness**, it begins to ring, and the hiss gradually takes on a wavering pitch. There is no sharp boundary between noise and sounds with a discernible pitch.

このデモのフィルターは、ひとつの周波数帯だけを通します。**Band center**で帯域の中心周波数を設定し、**Band narrowness**で帯域幅を調整します。帯域が広いと、ノイズは風のように聞こえます。**Band narrowness**を上げて帯域を狭めると、音程が聞こえ始めます。ノイズと高さが感じられる音の間に、はっきりした境界はありません。

# Making a Hi-Hat from Noise
# ノイズでハイハットを作る

A steady hiss doesn't sound like an instrument by itself. This demo uses white noise with its low frequencies reduced, then shapes its decay with [envelopes](/envelopes). With **None**, the noise continues. **Short** starts abruptly and fades almost immediately, while **Long** fades more slowly. The **Short** setting sounds like a closed hi-hat. With a longer fade, it becomes clearer that the sound lacks the timbre of a real object, but it still shows how noise can be used to create sounds. Many drum machines and synthesizers combine noise with other techniques to create percussion.

鳴り続ける「シャー」という音だけでは、楽器のように聞こえません。このデモでは、低い周波数を抑えたホワイトノイズを使い、[エンベロープ](/envelopes)で減衰を調整します。**None**ではノイズが鳴り続けます。**Short**では急に鳴り始めてすぐに消え、**Long**ではゆっくりと消えていきます。**Short**は閉じたハイハットのように聞こえます。減衰が長いほど、実際の物の音色とは異なることがわかりやすくなりますが、ノイズを使った音作りのイメージはつかめます。多くのドラムマシンやシンセサイザーでは、ノイズをほかの手法と組み合わせて打楽器の音を作ります。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/noise-envelope/index.html" title="Noise shaped into a hi-hat" allow="autoplay" loading="lazy" style="height: 272px"></iframe></div>

<aside>
  <div class="aside-body">

The Roland TR-808 and TR-606 use noise in some percussion sounds, including the snare. Their hi-hats use a different approach: six square-wave oscillators are combined, filtered, and shaped to create a metallic sound.

RolandのTR-808とTR-606では、スネアなど一部の打楽器音にノイズを使っています。ハイハットには別の方法を使い、6つの矩形波オシレーターを組み合わせてからフィルターやエンベロープで整え、金属的な音に仕上げています。

  </div>
</aside>
