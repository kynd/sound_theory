---
title: "Tuning Systems 音律"
slug: tuning-systems
---
As discussed in [Sound and Timbre](/sound-and-timbre), pitch is only one aspect of sound. Many sounds have no definite pitch. In much music, however, melodies and harmonies are built from a set of distinct pitches, or notes. A tuning system determines how far apart these notes are in pitch. To set their actual frequencies, we also choose a reference pitch. For example, if we set one A to 440 Hz and use a 2:1 ratio for octaves, the A an octave above it is 880 Hz.

[音と音色](/sound-and-timbre)のページで見たように、音高は音の一要素にすぎず、明確な音高を持たない音も数多くあります。一方、多くの音楽では、旋律や和声は明確な音高を持つ個々の音（音符）をもとに組み立てられています。音律は、これらの音の高さの間隔を決める仕組みです。実際の周波数を決めるには、基準となる音の高さも定めます。たとえば、あるAの音を440 Hzに定め、オクターブの比を2:1とすれば、1オクターブ上のAは880 Hzになります。

# Simple Ratios
# 単純な比

A taut string is one of the simplest instruments to make, and its pitch is easy to change. You can easily try this at home with a rubber band, too.

ピンと張った弦は、最も簡単に作れる楽器の1つで、音高も簡単に変えられます。輪ゴムを使えば、家でも手軽に試せます。

A string's fundamental frequency depends on its vibrating length, mass per unit length, and tension. A shorter or more tightly stretched string sounds higher. A heavier string with the same length and tension sounds lower. On instruments such as guitars and violins, players press a string against the fingerboard, shortening its vibrating length to produce different notes. Stopping the string at its midpoint halves its vibrating length. If the tension remains unchanged, its frequency doubles, raising the note by one octave.

弦の基音の周波数は、振動する部分の長さ、単位長さあたりの質量、張力によって決まります。弦は短いほど、また張力が強いほど高い音を出し、長さと張力が同じなら、質量の大きい弦ほど低い音になります。ギターやバイオリンなどでは、弦を指板に押さえて振動部分を短くし、音高を変えます。弦の中央を押さえると、振動部分の長さは半分になります。張力が変わらなければ周波数は2倍になり、音高は1オクターブ上がります。

In the demo below, change the string's **Length**, **Weight**, and **Tension**, and listen to how the sound changes. You can also pull the string and let go. Its motion is drawn at 1/100 of the real speed, and the colored area shows how far it swings. Halving the length doubles the frequency, but the tension has to be four times as strong to do the same, or the string a quarter of the weight. For more on how a string moves, see [Vibrating Strings](/vibrating-strings), and for a simple way to imitate its sound, [Plucked String](/karplus-strong).

下のデモで弦の**Length**（長さ）、**Weight**（重さ）、**Tension**（張力）を変えて、音がどう変わるか聴いてみましょう。弦を引っ張って放すこともできます。弦の動きは実際の100分の1の速さで描き、色のついた部分で振れる範囲を示しています。長さを半分にすると周波数は2倍になりますが、張力で同じことをするには4倍に強める必要があり、重さなら4分の1に減らす必要があります。弦の動きについて詳しくは[振動する弦](/vibrating-strings)を、その音を簡単にまねる方法については[弦をはじく](/karplus-strong)を参照してください。

<div class="demo-wrap"><iframe src="/writing/demos/string-tension/index.html" title="The length, weight, and tension of a string" allow="autoplay" loading="lazy" style="height: 256px"></iframe></div>

A string fixed at both ends vibrates along its whole length, and also in halves, thirds, quarters, and so on (see [Sound Waves](/sound-waves)). Its sound therefore contains the frequencies $f$, $2f$, $3f$, $4f$, …, the harmonic series. The relative strengths of these harmonics, and how they change over time, play a major role in shaping the instrument's timbre.

両端を固定した弦は、全体で振動すると同時に、2分の1、3分の1、4分の1……の長さでも振動します（[音の波](/sound-waves)を参照）。そのため弦の音には、$f$、$2f$、$3f$、$4f$……の周波数、つまり倍音列が含まれます。これらの倍音の強さのバランスと、その時間的な変化は、楽器の音色を形づくるうえで大きな役割を果たします。

Two notes whose frequencies form a simple ratio share many harmonics. At 3:2, every third harmonic of the lower note lands exactly on every second harmonic of the upper one. The combined wave repeats after a short time, and the two notes blend. When the ratio is slightly off, harmonics that should coincide are close but not equal, and they beat: the loudness wavers at the difference of their frequencies, and the sound seems to vibrate (see [The Consonance Map](/consonance-map)).

周波数が単純な比をなす2つの音は、多くの倍音を共有します。3:2では、低い音の3番目ごとの倍音が、高い音の2番目ごとの倍音にぴったり重なります。合わさった波は短い時間で繰り返し、2つの音はよく溶け合います。比が少しずれると、重なるはずの倍音が近いのに一致せず、うなり（2つの周波数の差の速さで音量が揺れる現象）が生じて、震えるように聞こえます（[協和の地図](/consonance-map)を参照）。

The demo plays two sine waves, with the lower one fixed at 220 Hz. Choose a whole-number **Ratio** from 1:1 (unison) to 2:1 (octave), or move **Upper** to set the upper frequency to any multiple of the lower one between 1 and 2. The plot shows both waves and their sum over eight cycles of the lower wave. At a ratio of $p$:$q$, the sum repeats every $q$ cycles of the lower wave: every two cycles at 3:2 and every four at 5:4. At other ratios, the shape changes from cycle to cycle and never quite repeats. Because sine waves have no higher harmonics, this demo produces slow beats only when the two tones are close in frequency, near 1:1. Now imagine the same effect among the fundamentals and overtones of two instruments. Components that are close in frequency can produce beats even when the notes' fundamental frequencies are farther apart.

デモでは2つのサイン波が鳴り、低い音は220 Hzに固定されています。**Ratio**で1:1（同音）から2:1（オクターブ）までの整数比を選ぶか、**Upper**を動かして、高い音の周波数を低い音の1倍から2倍の範囲で自由に設定できます。図には、2つの波とその和が、低い波の8周期分にわたって示されています。比が$p$:$q$のとき、和は低い波の$q$周期ごとに繰り返します。たとえば、3:2では2周期ごと、5:4では4周期ごとです。それ以外の比では、波形は周期ごとに変化し、完全には繰り返しません。サイン波には高次の倍音がないため、このデモでゆっくりしたうなりが生じるのは、2つの音の周波数が近い1:1付近だけです。次に、2つの楽器の音に含まれる基音や上音のあいだでも、同じ現象が起きると想像してみてください。周波数の近い成分同士は、それぞれの音の基音の周波数が離れていても、うなりを生むことがあります。

<div class="demo-wrap"><iframe src="/writing/demos/ratios/index.html" title="Frequency ratios" allow="autoplay" loading="lazy" style="height: 192px"></iframe></div>

The simplest ratios have names: 2:1 is the octave, 3:2 the perfect fifth, 4:3 the perfect fourth, 5:4 the major third, and 6:5 the minor third. In an octave, the upper note sounds so similar to the lower one that both are given the same note name.

最も単純な比には、それぞれ名前があります。2:1はオクターブ、3:2は完全5度、4:3は完全4度、5:4は長3度、6:5は短3度です。オクターブでは、上の音が下の音とよく似て聞こえるため、どちらにも同じ音名が与えられます。

A bar free at both ends, such as a xylophone or glockenspiel bar, does not vibrate in segments whose lengths are simple fractions of the bar's length. Its overtones are therefore not whole-number multiples of the fundamental: in a uniform bar, they occur at about 2.76, 5.40, and 8.93 times the fundamental frequency. Bells and gongs are similarly inharmonic (see [Struck Objects](/struck-objects)). Makers carve material from the underside of marimba bars to tune the first overtone to four times the fundamental (two octaves). For xylophone bars, they tune it to three times the fundamental (an octave and a fifth). This brings the overtones closer to the harmonic series. Which ratios sound steady depends on an instrument's overtones.

木琴や鉄琴の音板のように両端が自由な棒は、長さを単純な分数に分けた部分ごとには振動しません。そのため、その倍音は基音の整数倍にはならず、均一な棒では基音周波数の約2.76倍、5.40倍、8.93倍に現れます。鐘やゴングも同様に、倍音は基音の整数倍にはなりません（[叩いて鳴らすもの](/struck-objects)を参照）。マリンバでは、音板の裏側を削って最初の倍音が基音の4倍（2オクターブ）になるように調整します。木琴では、最初の倍音が基音の3倍（1オクターブと5度）になるように調整します。こうして、主な上音の周波数を基音の整数倍に近づけます。どの比が落ち着いて聞こえるかは、楽器の倍音によって異なります。

<aside>
  <div class="aside-body">
    <p class="aside-title"><strong>Overtones, harmonics, and the harmonic series</strong></p>
    <p>An <strong>overtone</strong> is any component above the fundamental frequency. A <strong>harmonic</strong> is a component at a whole-number multiple of the fundamental. The fundamental itself is the first harmonic. Overtones can be harmonic or inharmonic, so the first overtone is not necessarily the second harmonic. The <strong>harmonic series</strong> is the sequence of whole-number multiples: 1, 2, 3, 4, … times the fundamental.</p>
    <p class="aside-title"><strong>上音・倍音・倍音列の違い</strong></p>
    <p><strong>上音</strong>は、基音より高い周波数の成分を指します。<strong>倍音</strong>は、厳密には基音の整数倍の周波数を持つ成分で、基音自体が第1倍音です。上音には、基音の整数倍になるものと、ならないものがあるため、最初の上音が必ず第2倍音になるわけではありません。<strong>倍音列</strong>は、基音の1倍、2倍、3倍、4倍……という周波数の並びです。日本語では「倍音」を上音全般の意味で使うこともありますが、この違いを説明するときは「上音」と「基音の整数倍」を使い分けると明確になります。</p>
  </div>
</aside>

# Pythagorean Tuning
# ピタゴラス音律

[Pythagoras](https://en.wikipedia.org/wiki/Pythagoras) (6th century BCE) is said to have studied these ratios using a [monochord](https://en.wikipedia.org/wiki/Monochord), a single string with a movable bridge. Pythagorean tuning derives every note from two simple ratios: repeatedly raise the pitch by a fifth (×3/2), then lower it by an octave (÷2) whenever it exceeds the octave. Starting from C, successive fifths produce G, D, A, E, B, F♯, and so on. Folded into a single octave, these notes fill out a scale.

[ピタゴラス](https://ja.wikipedia.org/wiki/ピタゴラス)（紀元前6世紀）は、可動式の駒を備えた1本の弦、[モノコード](https://ja.wikipedia.org/wiki/モノコード)を使ってこれらの比を調べたと言われています。ピタゴラス音律では、2つの単純な比を使ってすべての音を導きます。5度上げる（×3/2）操作を繰り返し、音が1オクターブを超えたら1オクターブ下げます（÷2）。Cから始めると、5度上げるたびにG、D、A、E、B、F♯……が得られます。これらを1オクターブ内に収めると、音階ができます。

Stacking pure fifths does not form an exactly closed circle: twelve pure fifths span slightly more than seven octaves. The gap, a ratio of about 1.0136 (about a quarter of a semitone), is called the Pythagorean comma.

純正な5度を重ねても、環はぴったりとは閉じません。純正な5度を12回重ねた音程は、7オクターブよりわずかに広くなります。この差、約1.0136の比（半音の約4分の1）はピタゴラスのコンマと呼ばれています。

$$
\left(\dfrac{3}{2}\right)^{12} \approx 129.75 \qquad 2^{7} = 128
$$

Raise **Fifths** one step at a time to stack fifths from C. You hear the starting C alongside the latest note. The ring represents one octave, starting at the top and moving clockwise. Each note marks where its fifth falls when folded back into the octave. After twelve fifths, B♯ lands just beyond C. That gap is the comma, and you can hear the two notes beat about three and a half times per second.

**Fifths**を1段ずつ上げて、Cから5度を重ねていきます。最初のCと最新の音が同時に鳴ります。リングは1オクターブを表し、上から時計回りに進みます。それぞれの音は、5度を1オクターブ内に折り返した位置にあります。5度を12回重ねると、B♯はCをわずかに越えた位置に着地します。この差がコンマです。2つの音が1秒に約3.5回うなるのが聞こえます。

<div class="demo-wrap"><iframe src="/writing/demos/stacking-fifths/index.html" title="Stacking fifths" allow="autoplay" loading="lazy" style="height: 352px"></iframe></div>

Tunings that directly use simple ratios, such as 5:4 for thirds, are called [just intonation](https://en.wikipedia.org/wiki/Just_intonation). They sound pure in their home key, but go out of tune when the music moves to another key.

3度に5:4などの単純な比を直接用いる音律を[純正律](https://ja.wikipedia.org/wiki/純正律)と呼びます。基準となる調では純粋に響きますが、別の調に移ると音程が合わなくなります。

# Twelve-Tone Equal Temperament
# 十二平均律

Instruments with fixed pitches, such as pianos and fretted guitars, need a single set of notes that works in every key. Today, this is achieved by dividing the octave into 12 equal steps. The steps have equal frequency ratios, not equal frequency differences: each step multiplies the frequency by the same factor, and twelve steps double it exactly.

ピアノやフレットのあるギターのように音高が固定された楽器には、どの調でも使える1組の音が必要です。現在一般的な方法では、1オクターブを12の等しい段階に分けます。ここで等しいのは周波数の差ではなく比です。それぞれの段階で周波数に同じ倍率を掛けるため、12段階でちょうど2倍になります。

$$
2^{1/12} \approx 1.0595
$$

Cents are useful for measuring small differences in pitch. They are based on this division: one equal-tempered semitone is 100 cents, so an octave is 1200 cents. Because cents measure ratios, any interval can be expressed in them, pure or tempered. A ratio $r$ spans $1200 \log_2 r$ cents, so a pure fifth (3:2) is about 701.96 cents and the Pythagorean comma about 23.5 cents. This makes it easy to compare pure intervals with equal-tempered ones.

音高の小さな差を測るには、セントという単位が便利です。これは、この分割をもとにしています。平均律の半音1つが100セントで、1オクターブは1200セントです。セントは比を測るので、純正な音程でも平均律の音程でも、どんな音程もセントで表せます。比$r$は$1200 \log_2 r$セントにあたり、純正な5度（3:2）は約701.96セント、ピタゴラスのコンマは約23.5セントです。これで、純正な音程と平均律の音程を比べやすくなります。

In equal temperament, the circle of fifths closes exactly. After twelve fifths, B♯ lands on C, so the two sound as one. The Pythagorean comma is spread evenly across all twelve fifths. Twelve is the smallest equal division of the octave that puts a fifth within 2 cents of the pure 3:2 ratio.

平均律では、5度を重ねた環がぴったり閉じます。5度を12回重ねると、B♯はCに重なり、2つの音はひとつに聞こえます。ピタゴラスのコンマは、12の5度すべてに均等に分散されます。1オクターブの等分法のうち、5度を純正な3:2の比から2セント以内に収められる最も少ない分割数が、12です。

<div class="demo-wrap"><iframe src="/writing/demos/stacking-fifths/index.html?tuning=equal" title="Stacking equal-tempered fifths" allow="autoplay" loading="lazy" style="height: 352px"></iframe></div>

| Interval 音程 | Ratio 比 | Pure (cents) 純正（セント） | Equal (cents) 平均律（セント） | Difference 差 |
|---|---|---|---|---|
| Octave オクターブ | 2:1 | 1200.00 | 1200 | 0 |
| Perfect fifth 完全5度 | 3:2 | 701.96 | 700 | −1.96 |
| Perfect fourth 完全4度 | 4:3 | 498.04 | 500 | +1.96 |
| Major third 長3度 | 5:4 | 386.31 | 400 | +13.69 |
| Minor third 短3度 | 6:5 | 315.64 | 300 | −15.64 |
| Major sixth 長6度 | 5:3 | 884.36 | 900 | +15.64 |
| Minor sixth 短6度 | 8:5 | 813.69 | 800 | −13.69 |

Choose an **Interval** to hear two tones, 220 Hz and the note above it, each with eight harmonics, and switch between **Pure** and **Equal**. The plot shows half a second of the two harmonics that meet in the pure interval (for a major third, the 5th harmonic of the lower note and the 4th of the upper one, both near 1100 Hz) and their sum. When the harmonics coincide, the sum keeps a steady size. When they don't, it swells and shrinks at the beat rate. The waves are drawn at a lower pitch than they sound, so each cycle is visible, but the swells keep their real rate: in equal temperament the major third beats almost nine times a second, while the fifth beats less than once. Equal temperament is a compromise: every key is equally usable, and every key is equally, slightly, out of tune.

**Interval**を選ぶと、それぞれ8つの倍音を持つ、220 Hzの音とその上の音が聞こえます。**Pure**と**Equal**を切り替えてみましょう。グラフは、純正な音程で重なる2つの倍音（長3度では、低い音の5番目と高い音の4番目の倍音で、どちらも約1100 Hz）とその和を、0.5秒分示しています。倍音が一致していれば和の大きさは一定で、一致しなければ、うなりの速さで膨らんだり縮んだりします。それぞれの周期が見えるよう、波は実際より低い音高で描いていますが、膨らみの速さは実際のままです。平均律では、長3度では1秒に約9回、5度では1回未満のうなりが起きます。平均律は妥協の産物です。どの調も等しく使え、どの調もわずかに等しく狂っています。

<div class="demo-wrap"><iframe src="/writing/demos/intervals/index.html" title="Intervals" allow="autoplay" loading="lazy" style="height: 240px"></iframe></div>

# Other Systems
# ほかの音律

Pitch is continuous, so there is no requirement for twelve notes, equal steps, or even an octave. For example, Arabic [maqam](/outside-equal-temperament#the-middle-east-maqam), Indian [raga](/outside-equal-temperament#india-raga-and-tala), and Indonesian [gamelan](/outside-equal-temperament#indonesia-gamelan) use tunings of their own. The octave can also be divided into [19 or 31 equal steps](/outside-equal-temperament#19-and-31-equal-steps), and the [Bohlen–Pierce scale](/outside-equal-temperament#the-bohlenpierce-scale) repeats at the ratio 3:1 instead of the octave's 2:1. We take a look at them in [Outside Equal Temperament](/outside-equal-temperament).

音高は連続しているため、12音に分けることも、等間隔にすることも、オクターブを基準にすることも必須ではありません。たとえば、アラブの[マカーム](/outside-equal-temperament#the-middle-east-maqam)、インドの[ラーガ](/outside-equal-temperament#india-raga-and-tala)、インドネシアの[ガムラン](/outside-equal-temperament#indonesia-gamelan)は、それぞれ独自の音律を使います。オクターブを[19や31の等しい段](/outside-equal-temperament#19-and-31-equal-steps)に分けることもでき、[ボーレン＝ピアス音階](/outside-equal-temperament#the-bohlenpierce-scale)は、オクターブの2:1のかわりに3:1の比で繰り返します。これらは[平均律の外の音楽](/outside-equal-temperament)で見ていきます。
