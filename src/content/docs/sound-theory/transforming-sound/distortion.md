---
title: "Distortion and Bit Reduction ディストーションとビット・リダクション"
slug: distortion
---
Push an amplifier harder than it was built for, and it can no longer follow the wave. This began as a fault, but blues and rock guitarists liked the thick, rough sound, and distortion became an effect of its own. Early digital machines had faults too, and the grain of old samplers and game consoles is now imitated on purpose. In all of these, damaging a wave adds something to it.

アンプに、設計の限度を超える大きな音を入れると、波の形を正しく再現できなくなります。もともとは欠陥でしたが、ブルースやロックのギタリストがその太く荒い音を好み、ディストーションは1つのエフェクトになりました。初期のデジタル機器にも欠陥があり、古いサンプラーやゲーム機のざらついた音は、今ではわざわざ再現されています。どの場合も、波を壊すことで、新しい音が加わっています。

A distortion can be drawn as a curve, with the input level across and the output level up. A straight line changes nothing. As soon as the line bends, the wave comes out with a different shape, and a different shape means new harmonics.

ディストーションは、1本の曲線で描けます。横が入力の大きさ、縦が出力の大きさです。直線なら何も変わりません。線が曲がったとたん、波は違う形で出てきます。形が変われば、新しい倍音が生まれます。

<div class="demo-wrap"><iframe src="/writing/demos/sound-maker/distortion/index.html" title="A curve that bends the wave" allow="autoplay; microphone" loading="lazy" style="height: 576px"></iframe></div>

**Curve** chooses the shape. **Soft clip** rounds the peaks, like a warm amplifier, and **Hard clip** cuts them flat, which adds a long row of high harmonics. **Wavefolder** turns each peak around and sends it back down, and **Rectifier** flips the lower half of the wave upward.

**Curve**で、曲線の形を選びます。**Soft clip**は、温かみのあるアンプのように山を丸め、**Hard clip**は平らに切って、高い倍音を数多く加えます。**Wavefolder**は山を折り返して下へ戻し、**Rectifier**は波の下半分を上に折り返します。

**Drive** sets how hard the sound is pushed into the curve. The higher it is, the more the wave is bent. **Offset** moves the wave off center, so that its upper and lower halves are bent differently.

**Drive**は、音をどれだけ強く曲線に押し込むかを決めます。上げるほど、波は大きく曲がります。**Offset**は波を中心からずらし、上半分と下半分の曲がり方を変えます。

Chords change more than single notes. The curve treats the sum as one wave, so it also creates the sums and differences between the notes. A simple interval growls, and a dense one falls apart. This is why rock guitarists play power chords.

和音は、単音よりも大きく変わります。曲線は和音全体を1つの波として扱うので、音どうしの和と差も生まれるからです。単純な音程はうなり、密な音程は崩れてしまいます。ロックのギタリストがパワーコードを弾くのは、このためです。

**Bit depth** and **Sample rate** give the distortion of digital sound. With few bits, the level can take only a few values, and the curve becomes a staircase. With a low sample rate, the wave is held still between readings, and everything above half the rate folds back down as tones that were never played. These false tones move against the music: when the melody goes up, they go down.

**Bit depth**と**Sample rate**は、デジタルの音に特有の歪みをつくります。ビット数が少ないと、大きさは限られた値しか取れず、曲線は階段になります。サンプル・レートが低いと、波は次に読み取るまで止まり、サンプル・レートの半分より上の音は、演奏していない音として下に折り返します。この偽の音は音楽と逆に動きます。メロディが上がると、下がるのです。
