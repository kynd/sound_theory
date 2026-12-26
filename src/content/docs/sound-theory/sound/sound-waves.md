---
title: "Sound Waves 音の波"
slug: sound-waves
---
Sound is a vibration that travels through a medium such as air. A vibrating object, such as a string, drumhead, or speaker cone, sets the surrounding air in motion, creating alternating regions of higher and lower pressure (compressions and rarefactions) that spread outward at about 343 meters per second. When these waves reach your ear, they move your eardrum, and you hear sound.

音は、空気などの媒質を伝わる振動です。弦や太鼓の皮、スピーカーのコーンなどが振動すると、周囲の空気が動かされ、気圧の高い部分と低い部分（圧縮と希薄化）が交互に生まれて、秒速約343メートルで広がっていきます。こうした波が耳に届くと、鼓膜が動き、私たちは音を聞きます。

But these vibrations tell only part of the story. Like other sensory experiences, the sound we hear arises in the being that perceives it. It is not simply a property of the world that exists independently of a listener. Hearing likely evolved because it helped organisms understand their surroundings and survive, for example by detecting nearby animals or finding running water. For humans, however, listening is more than a means of survival: we have also found ways to enjoy and appreciate sound for its own sake.

しかし、こうした振動だけでは音のすべてを説明できません。ほかの感覚体験と同じように、私たちが聞く音は、それを知覚する存在の中で生まれます。つまり、聴き手とは無関係に世界に備わっている性質とは言い切れません。聴覚は、近くにいる動物の気配を察したり、水の流れる場所を見つけたりして周囲の状況を理解し、生き延びる助けとなったために進化したと考えられます。しかし、人間にとって聴くことは生存の手段にとどまりません。私たちは、音そのものを楽しみ、味わう方法も見いだしてきました。

# Sine Wave
# サイン波

The simplest wave is a sine wave: a smooth, repeating oscillation at a single frequency. A perfectly pure, steady sine wave is a mathematical ideal, but a tuning fork produces a sound that comes close. In this demo, frequency (the number of cycles per second, measured in hertz, or Hz) determines pitch. Amplitude (the size of the pressure variation) affects loudness: at a fixed frequency, a larger amplitude generally sounds louder. Press **Play** and move the sliders.

最も単純な波はサイン波です。単一の周波数でなめらかに繰り返す振動です。完全に純粋で一定のサイン波は数学上の理想ですが、音叉の音はそれに近いものです。このデモでは、周波数（1秒あたりの振動回数。単位はヘルツ、Hz）が音の高さを決めます。振幅（圧力変化の大きさ）は音量に影響します。同じ周波数では、振幅が大きいほど一般に音は大きく聞こえます。**Play**を押して、スライダーを動かしてみましょう。

<div class="demo-wrap"><iframe src="/writing/demos/sine-wave/index.html" title="Sine wave" allow="autoplay" loading="lazy" style="height: 192px"></iframe></div>

The display always shows the same short interval (about 20 milliseconds), so a higher frequency means more cycles fit within it. The time for one cycle, called the period, is the reciprocal of the frequency (a 440 Hz wave repeats about every 2.27 ms).

画面には常に同じ短い時間（約20ミリ秒）が表示されるため、周波数が高いほど、その間に多くの周期が収まります。1周期にかかる時間を周期といい、周波数の逆数です（440 Hzの波は約2.27ミリ秒ごとに繰り返します）。

People can hear frequencies from about 20 Hz to 20 kHz. These limits vary by listener and also depend on sound level, and the upper limit decreases with age. Doubling a frequency raises the pitch by an octave, so pitch depends on the ratio between frequencies, not their difference. Perceived loudness also depends on frequency. At the same sound pressure level, very low and very high frequencies tend to sound quieter or be harder to hear.

人が聞き取れる周波数は約20 Hzから20 kHzです。この範囲は人によって異なり、音の大きさにも左右されます。上限は年齢とともに下がります。周波数が2倍になると音高は1オクターブ上がります。つまり、音高を決めるのは周波数の差ではなく比です。感じられる音量も周波数によって変わります。同じ音圧レベルでも、非常に低い音や高い音は小さく聞こえたり、聞き取りにくくなったりします。

# Adding Sine Waves
# サイン波を足す

Few instruments produce a sine wave on its own. For example, a plucked string vibrates not only along its full length but also in halves, thirds, quarters, and so on. These vibrations produce sine waves at whole-number multiples of the lowest frequency. The lowest-frequency component is the fundamental, and the others are harmonics (or overtones).

サイン波だけを出す楽器はほとんどありません。例えば、弦をはじくと、弦全体だけでなく、弦を半分、3分の1、4分の1に分けた長さでも振動します。こうした振動によって、最も低い周波数の整数倍の周波数を持つサイン波が生まれます。最も低い周波数の成分が基音で、それ以外の成分が倍音（上音）です。

<aside>
  <div class="aside-body">

Overtones are the frequency components above the fundamental. Those whose frequencies are whole-number multiples of the fundamental are harmonics. The fundamental itself also counts as the first harmonic. In a harmonic series, the first overtone is the second harmonic, the second overtone is the third harmonic, and so on. Some sounds, such as a bell, also have overtones that fall between the harmonics.

基音より高い周波数の成分を上音と呼びます。そのうち、周波数が基音の整数倍になるものが倍音です。基音自身も第1倍音として数えます。倍音列では、第1上音が第2倍音、第2上音が第3倍音にあたり、以降も同様です。ベルのように、倍音と倍音の間にあたる上音を持つ音もあります。

  </div>
</aside>

Adding harmonics changes the waveform and the sound's character (timbre) without changing its pitch, because their sum still repeats at the fundamental's period. The demo starts with a 220 Hz fundamental. Raise the sliders one at a time. Each slider sets the amplitude of the sine wave at the frequency shown beside it.

倍音を加えると、波形と音色は変わりますが、音高は変わりません。合成した波も基音の周期で繰り返すためです。デモは220 Hzの基音から始まります。スライダーをひとつずつ上げてみましょう。それぞれのスライダーで、横に表示された周波数のサイン波の振幅を調整できます。

<div class="demo-wrap"><iframe src="/writing/demos/adding-sines/index.html" title="Adding sine waves" allow="autoplay" loading="lazy" style="height: 384px"></iframe></div>

The blue lines show the individual sine waves, and the black line shows their sum over two periods of the fundamental. The bars show the amplitude of each sine wave, from the fundamental on the left to the highest harmonic. [Building Waveforms](/building-waveforms) uses the same idea to build square, sawtooth, and triangle waves.

青い線は個々のサイン波、黒い線はそれらを足し合わせた波を示しています（基音の2周期分）。棒はそれぞれのサイン波の振幅で、左端が基音、右へ行くほど高い倍音です。[波形を組み立てる](/building-waveforms)では、同じ考え方で矩形波、のこぎり波、三角波を組み立てます。

All the sine waves here begin in phase. Changing their relative phases changes the shape of the combined waveform, but usually has little effect on how a steady tone like this sounds. Phase still matters in audio processing: when peaks from multiple components line up, the combined peak can exceed a system's limits and cause clipping. In some synthesis and signal-processing applications, phases are deliberately adjusted to reduce these peaks.

ここでは、すべてのサイン波が同じ位相で始まります。それぞれの成分の相対位相を変えると合成波の形は変わりますが、このような持続音では、通常、聞こえ方はほとんど変わりません。位相は音声処理でも重要です。複数の成分のピークが重なると、合成波のピークがシステムの許容範囲を超えてクリッピングが生じることがあります。音の合成や信号処理では、こうしたピークを抑えるために位相を意図的に調整する場合があります。

# Frequency Components
# 周波数成分

This works in the other direction too. In theory, any sound can be broken down into sine waves of different frequencies, amplitudes, and phases (Fourier analysis). Each of those sine waves is a frequency component, and the set of them is the sound's spectrum.

この関係は、逆向きにも成り立ちます。理論上、どんな音も、周波数、振幅、位相の異なるサイン波に分解できます（フーリエ解析）。そのひとつひとつのサイン波を周波数成分と呼び、その集まりを音のスペクトルと呼びます。

A sound with a clear pitch is usually periodic, or nearly so. Its components sit at or near the harmonics of the fundamental, and its spectrum is a row of separate peaks. A sound without a clear pitch, such as noise or a cymbal, has components spread over a continuous range of frequencies.

はっきりした音高を持つ音は、たいてい周期的か、それに近いものです。成分は基音の倍音の位置かその近くに並び、スペクトルは離れたピークの列になります。ノイズやシンバルのように、はっきりした音高を持たない音では、成分が連続した周波数の範囲に広がります。

# Waveform and Spectrum
# 波形とスペクトル

Real sounds change over time, so a spectrum is measured over a short window of the signal with the FFT (fast Fourier transform). This demo shows the waveform (above) and the spectrum (below) of the same sound at once. Choose a **Preset** and play a few notes with the mouse, or with the keys from A to ; on your computer keyboard (Z and X shift the octave).

実際の音は時間とともに変化するため、スペクトルは、信号の短い区間に対してFFT（高速フーリエ変換）を使って求めます。このデモでは、同じ音の波形（上）とスペクトル（下）を同時に表示します。**Preset**を選んで、マウスか、コンピューターのキーボードのAから;までのキーでいくつか音を弾いてみましょう（ZとXでオクターブを切り替えられます）。

<div class="demo-wrap"><iframe src="/writing/demos/waveform-spectrum/index.html" title="Waveform and spectrum" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

We use a logarithmic frequency axis for the spectrum because pitch relationships are based on ratios: doubling a frequency raises the pitch by an octave, wherever you start. This gives every octave the same width. Harmonics are evenly spaced in hertz (for a 100 Hz fundamental, they are 100, 200, 300, 400 Hz, and so on), so they appear closer together at higher frequencies.

As you explore different sounds, listen and look for what makes each one distinctive. As piano or guitar notes fade, their higher harmonics usually disappear first. A high flute note looks nearly like a sine wave, while a low clarinet note is rich in odd harmonics. A bell's peaks are unevenly spaced because some of its overtones fall between the harmonics. White and pink noise span the full frequency range while they play, and their waveforms never repeat. A snare produces a brief, mostly noisy burst that spreads across nearly the full range, then fades. A tom sounds nearly sinusoidal and quickly descends to a low pitch. What do you notice about the other sounds?

スペクトルの周波数軸には対数目盛りを使っています。音の高さの関係は周波数の比で決まり、どの高さからでも周波数を2倍にすると1オクターブ上がるからです。この目盛りでは、どのオクターブも同じ幅になります。倍音はヘルツ単位では等間隔に並ぶため（たとえば基音が100 Hzなら、100、200、300、400 Hzと続きます）、周波数が高くなるほど間隔が狭く見えます。

いろいろな音を試しながら、それぞれの音を特徴づけているものは何か考えてみましょう。ピアノやギターの音が減衰すると、通常は高次の倍音から先に消えていきます。フルートの高音はサイン波に近く、クラリネットの低音では奇数次の倍音が多く含まれます。ベルは、倍音と倍音の間にも成分があるため、ピークの間隔が不均等です。ホワイトノイズとピンクノイズは、鳴らしている間、全周波数帯に広がり、波形は繰り返しません。スネアはノイズ成分の多い短い音を生み、ほぼ全周波数帯に一気に広がってから消えます。タムはサイン波に近い音で、すぐに低い音へと下がります。ほかの音には、どんな特徴があるでしょう。

<aside>
  <div class="aside-body">

When looking at waveforms, it's easy to forget that sound in air is physical motion. If you've ever felt your clothes buzzing from the bass at a club or live show, you've felt that motion. Inaudibly slow pressure changes, audible sound waves, and even shock waves are all related: each involves air in motion. Try imagining these changes spreading through the space around you, rather than as a single line on a graph.

波形を見ていると、空気中の音が物理的な運動であることを忘れがちです。クラブやライブハウスで、低音で服がビリビリと震えるのを感じたことがあるかもしれません。耳に聞こえないほどゆっくりした圧力変化も、聞こえる音波も、さらには衝撃波も、いずれも空気の動きを伴う現象です。グラフ上の1本の線としてではなく、自分の周りの空間に広がる変化として想像してみましょう。

I found it interesting to learn that there is a physical limit to the size of a symmetric sound wave. Air pressure cannot drop below zero, so at sea level on Earth, an ideal sine wave can swing at most from zero to twice the surrounding atmospheric pressure. This corresponds to about 191 dB SPL (referenced to 20 μPa).

個人的に面白いと思ったのは、対称な音波の大きさには物理的な上限があることです。気圧はゼロより下がらないため、地球の海面付近では、理想的なサイン波で変化できる範囲は、ゼロから周囲の大気圧の2倍までです。これは約191 dB SPL（基準音圧20 μPa）に相当します。

Venus's surface pressure is about 92 times Earth's, so in theory, the same idealized sine-wave limit would be roughly 39 dB higher. But we could never experience it directly because we couldn't expose ourselves to the atmosphere.

金星の地表の気圧は地球の約92倍なので、理論上では同じ理想的なサイン波の上限は約39 dB高くなります。しかし、金星の大気に身をさらすことはできないので、直接体験することはできないでしょう。

  </div>
</aside>
