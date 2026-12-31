---
title: "How a Synthesizer Works シンセサイザーの仕組み"
slug: synthesis
---
A synthesizer generates sound electronically or computationally rather than simply playing back a recording. Sound can be synthesized in many ways. This introduction follows a sound through a classic analog synthesizer, such as a [Moog](https://en.wikipedia.org/wiki/Moog_synthesizer) from the 1960s or 1970s, then briefly explores other methods. Each topic is covered in detail on its own page.

シンセサイザーは、録音をそのまま再生するのではなく、電子回路やコンピューターによって音を生み出します。音を合成する方法はさまざまです。このページでは、1960年代から1970年代の[モーグ](https://ja.wikipedia.org/wiki/モーグ・シンセサイザー)に代表される古典的なアナログ・シンセサイザーの中を音がどう通るのかをたどり、ほかの方法も簡単に紹介します。それぞれのトピックは、個別のページで詳しく取り上げます。

# Oscillator, Filter, Amplifier
# オシレーター、フィルター、アンプ

When a Moog-like synthesizer plays a note, the sound passes through three stages:

-   **Oscillator:** generates a continuous, harmonically rich waveform, such as a sawtooth or square wave (see [Waveforms](/waveforms)).
-   **Filter:** removes some harmonics to shape the tone (see [Subtractive Synthesis](/subtractive-synthesis)).
-   **Amplifier:** controls the volume, shaping how the note starts, sustains, and fades.

モーグのようなシンセサイザーでは、音は次の3段階を通ります。

-   **オシレーター：** ノコギリ波や矩形波など、倍音を豊かに含む連続した波形を作ります（[波形](/waveforms)を参照）。
-   **フィルター：** 倍音の一部を取り除き、音色を整えます（[減算合成](/subtractive-synthesis)を参照）。
-   **アンプ：** 音量を調整し、音の立ち上がりや持続、消え方を形作ります。

The filter and amplifier change as a note plays. An envelope shapes each one from the moment a key is pressed until the sound fades away (see [Envelopes](/envelopes)). Many sounds begin bright and grow darker as they fade. A filter envelope creates this effect.

フィルターとアンプは、音が鳴っている間に変化します。鍵を押した瞬間から音が消えるまで、エンベロープがそれぞれの変化を形作ります（[エンベロープ](/envelopes)を参照）。多くの音は明るく始まり、消えていくにつれて暗くなります。この変化はフィルター・エンベロープによって生まれます。

Try the demo below. **Cutoff** sets the frequency above which the filter removes harmonics, while **Resonance** boosts harmonics near that frequency. **Env amt** sets how many octaves above the cutoff the envelope opens the filter. **Attack**, **Decay**, **Sustain**, and **Release** shape both envelopes.

下のデモで音を鳴らしてみましょう。**Cutoff**はフィルターが倍音を取り除く境目の周波数を設定し、**Resonance**はその周波数付近の倍音を強調します。**Env amt**は、エンベロープによってフィルターをカットオフ周波数より何オクターブ上まで開くかを設定します。**Attack**、**Decay**、**Sustain**、**Release**は、両方のエンベロープの形を決めます。

<div class="demo-wrap"><iframe src="/writing/demos/synth/index.html?engine=subtractive&pictures" title="Subtractive synthesizer" allow="autoplay" loading="lazy" style="height: 448px"></iframe></div>

You can further process the sound with effects such as chorus, delay, and reverb (see [Effects](/effects)).

完成した音には、コーラス、ディレイ、リバーブなどのエフェクトをさらに加えることもできます（[エフェクト](/effects)を参照）。

# Other Methods
# そのほかの方法

Many other sound-synthesis methods have been developed. [Additive synthesis](/additive-synthesis) builds sounds from individual sine waves. [Frequency modulation](/frequency-modulation) rapidly varies one wave's pitch with another wave, creating new frequencies. Wavetable synthesis moves through stored waveforms, changing the tone along the way. Physical modeling calculates how real objects vibrate, such as a [plucked string](/karplus-strong), a [struck piece of metal or wood](/struck-objects), or the [air in a tube](/blown-tube).

音を合成する方法は、ほかにも数多く開発されてきました。[加算合成](/additive-synthesis)は、個々のサイン波を組み合わせて音を作ります。[周波数変調](/frequency-modulation)では、一方の波で、もう一方の波の音高を急速に変化させ、新たな周波数を生み出します。ウェーブテーブル合成は、保存された波形を順に切り替えながら音色を変化させます。物理モデリングは、[弾いた弦](/karplus-strong)、[叩いた金属や木](/struck-objects)、[管の中の空気](/blown-tube)など、実際の物体が振動する様子を計算します。

Recordings can also serve as raw material. Samplers let you play and reshape recorded sounds (see [Sampling](/sampling)), while [granular synthesis](/granular-synthesis) breaks them into tiny grains and builds new sounds from them.

録音した音も素材として使えます。サンプラーでは、記録した音を演奏したり加工したりできます（[サンプリング](/sampling)を参照）。[グラニュラー合成](/granular-synthesis)では、録音を細かな粒に分け、それらを組み合わせて新しい音を作ります。
