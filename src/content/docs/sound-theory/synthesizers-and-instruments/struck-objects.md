---
title: "Struck Objects 叩いて鳴らすもの"
slug: struck-objects
---
Strike a bar, a bell, or a glass, and it goes on ringing by itself. What we hear is the object bending and springing back, many times a second, until its energy runs out. This page imitates that motion, as [Plucked String](/karplus-strong) does with a string.

棒や鐘、グラスを叩くと、そのあともひとりでに鳴り続けます。聞こえているのは、叩かれたものが曲がっては戻る動きです。この動きは1秒に何度も繰り返され、エネルギーがなくなるまで続きます。[弦をはじく](/karplus-strong)で弦の動きをまねたように、このページではその動きをまねます。

A metal bar bends in several ways at once when it is struck. Each way of bending is called a mode, and each has its own frequency and its own time to fade. Add together a few decaying sine waves, one for each mode, and you hear the bar. This is called modal synthesis.

金属の棒を叩くと、いくつもの曲がり方が同時に起こります。それぞれの曲がり方をモードと呼び、モードごとに周波数と消えるまでの時間が決まっています。モードごとに1つずつ、減衰するサイン波を足し合わせると、その棒の音になります。この方法をモーダル合成と呼びます。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/struck-objects/index.html" title="The modes of struck objects" allow="autoplay; microphone" loading="lazy" style="height: 608px"></iframe></div>

# The Numbers Come from the Shape
# 数値は形から生まれる

The frequencies of the modes, compared with the lowest one, make a short list of ratios. This list is most of what separates wood, metal, skin, and glass:

-   **A string:** 1, 2, 3, 4. These are whole multiples, so we hear one clear pitch.
-   **A free metal bar:** 1, 2.76, 5.40, 8.93. They fit no harmonic series, and we hear metal.
-   **A marimba bar:** its maker carves an arch under the bar to bring the second mode to four times the first, two octaves up, and the pitch becomes clear.
-   **A church bell:** its strongest modes are called hum, prime, tierce, quint, and nominal. The tierce is a minor third above the prime, which is why a single bell can sound sad.

それぞれのモードの周波数を、いちばん低いモードと比べると、短い比の並びになります。木、金属、皮、ガラスの音の違いは、ほとんどがこの並びで決まります。

-   **弦：** 1、2、3、4。整数倍なので、はっきりした1つの音高が聞こえます。
-   **両端が自由な金属の棒：** 1、2.76、5.40、8.93。どの倍音列にも合わず、金属の音に聞こえます。
-   **マリンバの音板：** 製作者は板の裏をアーチ状に削り、2番目のモードを1番目の4倍、つまり2オクターブ上に合わせます。すると音高がはっきりします。
-   **教会の鐘：** 特に強いモードは、ハム、プライム、ティアス、クイント、ノミナルと呼ばれます。ティアスはプライムの短3度上にあり、鐘がひとつ鳴るだけで悲しげに聞こえることがあるのはこのためです。

A soft mallet stays in contact with the surface longer and cannot excite the fast modes. A hard one touches it only for a moment and wakes them all. Compare the two ends of **Mallet hardness**. **Ring time** lengthens or shortens the fade of every mode: a short one sounds as if a hand were resting on the object. Modes also ring when another sound sets them off (see [Resonators](/resonators)).

柔らかいマレットは、表面に触れている時間が長いので、速いモードを鳴らせません。硬いマレットは一瞬だけ触れ、すべてのモードを鳴らします。**Mallet hardness**の両端を聴き比べてみましょう。**Ring time**は、すべてのモードが消えるまでの時間を伸び縮みさせます。短くすると、手で押さえながら叩いたような音になります。モードは、ほかの音によっても鳴り出します（[レゾネーター](/resonators)を参照）。

<aside>
  <div class="aside-body">

Each mode is $a\,e^{-t/\tau}\sin(2\pi f t)$. The demo draws the modes as simple waves. On a real drumhead or bell they are patterns on a surface (see <a href="/writing/chladni-plates">Chladni Plates and Drumheads</a>).

それぞれのモードは$a\,e^{-t/\tau}\sin(2\pi f t)$です。デモではモードを単純な波として描いていますが、実際の太鼓の膜や鐘では、面の上の模様になります。<a href="/writing/chladni-plates">クラドニ図形と太鼓の膜</a>を参照してください。

  </div>
</aside>
