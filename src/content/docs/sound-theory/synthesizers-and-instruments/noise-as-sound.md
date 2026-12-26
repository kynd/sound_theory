---
title: "Noise ノイズ"
slug: noise-as-sound
---
The [waveforms](/waveforms) of an oscillator repeat, and that is why we hear a pitch. Many sounds around us do not repeat: breath, rain, cymbals, tape hiss. They have no clear pitch, and we call them noise. To make sounds like these, most synthesizers have a noise source beside their oscillators.

オシレーターの[波形](/waveforms)は同じ形を繰り返すので、音高が聞こえます。一方、身の回りには、息、雨、シンバル、テープのヒスノイズのように、繰り返しのない音もたくさんあります。はっきりした音高のないこうした音を、ノイズと呼びます。こうした音をつくるために、多くのシンセサイザーは、オシレーターのほかにノイズの音源も備えています。

<aside>
  <div class="aside-body">

The word "noise" means different things in different fields. In everyday speech, it is any sound we do not want, even one with a clear pitch. In [information theory](https://www.kynd.info/writing/what-is-randomness#shannons-information-theory), it is whatever disturbs a signal on its way from sender to receiver, whether or not it can be heard. In computer graphics, it is a tool: [noise functions](https://www.kynd.info/writing/taming-randomness#noise-function) such as Perlin noise give random values that change smoothly from point to point, and are used to draw clouds, terrain, and textures (see [Reading a Noise Function](https://www.kynd.info/writing/reading-a-noise-function)). On this page, noise is a sound without a clear pitch.

「ノイズ」という言葉の意味は、分野によって異なります。日常では、はっきりした音高があっても、望まない音はノイズ（騒音、雑音）です。[情報理論](https://www.kynd.info/writing/what-is-randomness#shannons-information-theory)では、送り手から受け手に届くまでに信号を乱すもののことで、耳に聞こえるかどうかは関係ありません。コンピューターグラフィックスでは、ノイズは道具です。パーリンノイズなどの[ノイズ関数](https://www.kynd.info/writing/taming-randomness#noise-function)は、場所ごとに滑らかに変わるランダムな値を返し、雲や地形、質感を描くのに使われます（[Reading a Noise Function](https://www.kynd.info/writing/reading-a-noise-function)を参照）。このページでは、はっきりした音高のない音をノイズと呼びます。

  </div>
</aside>

Digital noise is simply a stream of random numbers played as sound. It contains every frequency at once. A filter lets some of these through and holds back the rest, so many different sounds can be carved out of the same noise.

デジタルのノイズは、乱数の列をそのまま音として鳴らしたもので、あらゆる周波数を同時に含みます。フィルターは、その一部を通し、残りを抑えます。そのため、同じノイズからさまざまな音を削り出せます。

# Colors of Noise
# ノイズの色

Kinds of noise are named after colors, by how their energy is spread over the frequencies. Choose one with **Source**. **White** is equal at every frequency, and sounds bright and hissing. **Pink** gets 3 dB weaker with each octave up, and is softer. **Brown** gets 6 dB weaker, and is a low rumble.

ノイズの種類は、エネルギーが周波数にどう広がっているかによって、色の名前で呼ばれます。**Source**で選んでみましょう。**White**はどの周波数も同じ強さで、「シャー」という明るい音です。**Pink**は1オクターブ上がるごとに3 dB弱まり、より柔らかい音です。**Brown**は6 dBずつ弱まり、低くとどろくような音です。

**Dust** is not a color but another kind of noise. The others are a continuous stream of random numbers. Dust is silence, broken at random moments by a click. A click is a single jump in the signal, far too short to have a pitch, like the crackle of dust on a vinyl record. **Dust density** sets how many clicks there are each second. When there are only a few, we hear each one. At several hundred, they run together into a rough, continuous noise.

**Dust**は色ではなく、別の種類のノイズです。ほかの3つは乱数が途切れなく続きますが、Dustは無音の中に、クリックがランダムなタイミングで入ります。クリックとは、信号が一瞬だけ跳ねる「プチッ」という音です。レコードについたほこりが立てる音に似ていて、短すぎて音高は感じられません。**Dust density**で、1秒あたりのクリックの数が決まります。数回なら1つずつ聞こえますが、数百回になると溶け合って、ざらざらした途切れのないノイズになります。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/noise/index.html" title="Noise through a filter" allow="autoplay; microphone" loading="lazy" style="height: 528px"></iframe></div>

# Between Noise and Tone
# ノイズと音高のあいだ

The filter in the demo keeps one band of frequencies. **Band center** sets which one. When the band is wide, the noise sounds like wind. Raise **Band narrowness** and it begins to ring, until the hiss becomes a wavering pitch. There is no exact border between the two.

デモのフィルターは、ひとつの帯域だけを残します。その位置は**Band center**で決まります。帯域が広いとノイズは風のように聞こえます。**Band narrowness**を上げていくと響き始め、やがて揺らぐ音高になります。ノイズと音高のあいだに、はっきりした境界はありません。
