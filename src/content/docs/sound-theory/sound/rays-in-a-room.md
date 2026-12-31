---
title: "Rays in a Room 部屋の中の音線"
slug: rays-in-a-room
---
Clap in an empty room, and you hear the room as much as the clap. The sound reaches you directly, then again from every wall, then from pairs of walls, until it dissolves into reverberation. The [reverb effect](/effects#delay-reverb-and-distortion) imitates this. To see where it comes from, treat sound like light: straight rays that bounce off the walls.

何もない部屋で手を叩くと、拍手と同じくらい、部屋そのものが聞こえます。音はまず直接届き、次にそれぞれの壁から、さらに2枚の壁を経て届き、やがて残響に溶けていきます。[リバーブ](/effects#delay-reverb-and-distortion)は、この現象を模倣したエフェクトです。仕組みを見るために、音を光と同じように、壁で跳ね返るまっすぐな線として扱ってみましょう。

# Mirror Images of a Sound
# 音の鏡像

A ray leaves a flat wall at the same angle at which it arrives, as in a mirror (see [Reflection and Refraction](https://www.kynd.info/writing/reflection-and-refraction)). This gives a neat way to find every path. Reflect the whole room in one of its walls, and the source has an image on the other side. The straight line from that image to the listener is exactly as long as the path that bounces off the wall. Reflect the reflected rooms, and you get the paths with two bounces, then three.

音線は、鏡と同じように、平らな壁に当たったのと同じ角度で跳ね返ります（[反射と屈折](https://www.kynd.info/writing/reflection-and-refraction)を参照）。このことから、すべての経路をうまく見つけられます。部屋全体を1枚の壁で鏡のように映すと、壁の向こう側に音源の像ができます。その像から聴き手まで引いた直線の長さは、壁で1回跳ね返る経路の長さとちょうど同じです。映った部屋をさらに映せば、2回跳ね返る経路、3回跳ね返る経路も見つかります。

<div class="demo-wrap"><iframe src="/writing/demos/room-paths/index.html" title="Paths of sound in a room" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

The black dot is the clap, and the yellow dot is you. The bars show when each copy of the clap arrives and how strong it is. Raise **Bounces** from 0, playing it each time, and the dry clap grows into a room. Then change **Width**, in meters. In a small room, the reflections come so quickly that they fuse with the clap and only color it. In a large one, they arrive late enough to be heard as separate echoes. For a short sound, this starts at roughly 50 milliseconds, or about 17 meters of extra path.

黒い点が拍手、黄色い点があなたです。下の棒は、拍手のコピーがいつ、どのくらいの強さで届くかを示しています。**Bounces**を0から上げながら、そのつど鳴らしてみましょう。乾いた拍手が、部屋の響きへと育っていきます。次に、**Width**（メートル単位）を変えてみましょう。小さな部屋では反射がすぐに届くため、拍手と溶け合って音色を変えるだけです。大きな部屋では遅れて届き、別々のこだまとして聞こえます。短い音なら、その境目はおよそ50ミリ秒、経路の差にして約17メートルです。

Each copy is weaker for two reasons. Every wall takes away some of the energy (**Absorb**), and sound thins out as it spreads. The energy from a point spreads over a sphere, whose area grows with the square of the distance, so the intensity falls by the inverse square law. This is the same rule that dims light:

届く音が弱くなる理由は2つあります。壁に当たるたびにエネルギーの一部が奪われること（**Absorb**）と、広がるにつれて音が薄まることです。1点から出たエネルギーは球面に広がり、球の面積は距離の2乗に比例して大きくなります。そのため、音の強さは逆2乗の法則に従って弱まります。[光](https://www.kynd.info/writing/light)が暗くなるのと同じ規則です。

$$
I = \dfrac{P}{4 \pi r^2}
$$

At twice the distance, the intensity falls to a quarter, or by 6 dB.

距離が2倍になると、音の強さは4分の1、つまり6 dB小さくなります。

# How Long a Room Rings
# 部屋はどのくらい響くか

After a few dozen reflections, there are too many paths to follow, and they no longer matter one by one. In 1895, [Wallace Clement Sabine](https://en.wikipedia.org/wiki/Wallace_Clement_Sabine), a young physicist at Harvard, was asked to fix a lecture room where a word could be heard for about 5.5 seconds after it was spoken. He carried in seat cushions from a nearby theater, timed how quickly the sound of an organ pipe died away, and found that only the size of the room and the amount of absorbing material mattered:

反射が数十回も重なると、経路が多すぎて追えなくなり、1本ずつ考える意味もなくなります。1895年、ハーバード大学の若い物理学者[ウォーレス・クレメント・セイビン](https://ja.wikipedia.org/wiki/ウォーレス・クレメント・セイビン)は、話した言葉が約5.5秒も残る講義室の改善を任されました。セイビンは近くの劇場から座席のクッションを運び込み、オルガンのパイプの音が消えるまでの時間を測りました。そして、部屋の大きさと、音を吸収する材料の量だけが重要であることを突き止めました。

$$
T_{60} = 0.161 \, \dfrac{V}{S\,\alpha}
$$

$T_{60}$ is the time in seconds for the sound to fall by 60 dB, to a millionth of its energy. $V$ is the volume of the room in cubic meters, $S$ the area of its walls, floor, and ceiling in square meters, and $\alpha$ the share of the energy they absorb.

$T_{60}$は、音が60 dB小さくなる、つまりエネルギーが100万分の1になるまでの秒数です。$V$は部屋の体積（立方メートル）、$S$は壁と床と天井の面積（平方メートル）、$\alpha$はそれらが吸収するエネルギーの割合です。

<div class="demo-wrap"><iframe src="/writing/demos/room-decay/index.html" title="Reverberation time" allow="autoplay" loading="lazy" style="height: 480px"></iframe></div>

The demo lets 1,500 rays go from a clap and follows them in three dimensions, seen from above. The blue shape is the level of the sound left in the room, falling 60 dB from top to bottom, and the black line is Sabine's formula. **Volume** runs from a small bedroom, through a concert hall at around 20,000 cubic meters. With little absorption, the two agree well. Raise **Absorb**, and the rays die away sooner than the formula says. Even with walls that absorb everything, the formula still gives the room some reverberation, since it assumes that the sound has time to spread evenly before it fades.

デモでは、拍手から出た1500本の音線を3次元で追い、上から見た様子を示しています。青い形は部屋に残っている音のレベルで、上端から下端までが60 dBです。黒い線はセイビンの公式です。**Volume**は、小さな寝室から、約2万立方メートルのコンサートホールまであります。吸収が少ないとき、2つはよく一致します。**Absorb**を上げると、音線は公式より早く消えていきます。この公式は、音が弱まる前に部屋中へ均等に広がることを前提としているため、壁がすべての音を吸収する場合でも、残響があるという答えになってしまうのです。

Sabine went on to advise on Boston Symphony Hall, which opened in 1900. Rooms are part of the music played in them. Gregorian chant suits a stone church that rings for many seconds, while speech and fast rhythms need a dry room.

Rays leave out what waves do when they bend around things or overlap. For that, see [Ripple Tank](/ripple-tank).

セイビンはその後、1900年に開館したボストン・シンフォニー・ホールの設計に助言しました。部屋は、そこで演奏される音楽の一部です。グレゴリオ聖歌は何秒も響く石造りの教会に合い、話し声や速いリズムには響きの少ない部屋が向いています。

音線では、波が物の後ろへ回り込んだり、重なり合ったりする様子は表せません。それについては[リップルタンク](/ripple-tank)を参照してください。
