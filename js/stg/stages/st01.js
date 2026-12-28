// 1面 そうげん: 草原 → 風車の村の上 → 川。見せ場 = 風車の羽の間をくぐる / 石の橋の下 / 川面すれすれ。
//   中ボス おおプルン → 3つから1つ → ボス キングプルン(みずうみ)。
//
// ---- 面の表の書き方(面を足すときは このファイルを写して 中身を変える)
//   theme:  空の絵・霧の色。
//   curve:  [秒, 横の曲がり, 坂] の並び(あいだは なめらかに つながる)。横 + = 右へ曲がる道、坂 + = のぼり。
//   events: 時間順でなくてよい。t = 秒(中ボスの間は 時間が止まる)。
//     fn: (W) => …      敵の波(W の部品は js/stg/stage.js: vee / wheel / hover / side / behind / hop / sprout / roll)
//     obst: ['形', x]    よける物(tree / mill 風車 / bridge 石の橋 / log 丸太 / crock 川の岩)。t = 隊の所に着く時間
//     rings: [[x,y]…]   くぐる輪(gap 秒ずつ ずれて来る)。t = 最初の輪が着く時間
//     fork: true         わかれ道(左 = てき いっぱい / 右 = たから)。あとの events に route: 'a' か 'b' を書くと その道だけ
//     pick: 'orb' か 'heart'(x, y)   ひろう物
//     zone: '場所'       景色の種類(js/stg/scene.js の ZONES)。t = そこに着く時間
//     speed / ymax / low  速さの倍率 / 上がれる高さ / 川面すれすれの点(true)
//     banner + sub / tip  画面の字
//     mid / boss          中ボス・ボス(js/stg/boss.js の BOSS_DEFS の名前)
//     check: true         やり直しの場所
export default {
  no: 1, name: 'そうげん', bgm: 'field', length: 150,
  theme: { bg: 'img/bg/ch01.jpg', horizon: 0.415, fog: '#bfe4c4' },
  curve: [
    [0, 0, 0], [5, 0, 0], [9, 0.0011, 0], [14, 0, 0.0003], [19, -0.0012, 0], [25, 0, -0.0003], [31, 0.0013, 0.0002], [37, 0, 0], [43, -0.0010, 0.0004], [49, 0, 0],
    [53, 0, 0], [66, 0, 0], [70, 0.0012, 0], [76, -0.0012, -0.0003], [82, 0.0008, 0.0003], [88, 0, 0],
    [96, 0.0010, 0], [102, 0, 0], [112, 0, 0], [117, -0.0016, 0], [121, 0.0018, 0.0003], [125, -0.0018, -0.0003], [129, 0.0016, 0], [133, 0, 0], [140, -0.0008, 0], [146, 0, 0], [150, 0, 0],
  ],
  events: [
    // ---- そうげん: 最初の10秒で「奥から来る・ロックオン・くぐる」を ぜんぶ見せる
    { t: 0.3, banner: 'だい1めん', sub: 'そうげん' },
    { t: 0.6, fn: (W) => W.hover(3, { y: 4.6, zh: -30, T: 7, shoot: false, zig: 1.2 }) },
    { t: 3.2, fn: (W) => W.vee(5, { y: 5.2, vz: 30 }) },
    { t: 6.4, rings: [[0, 4.5], [3.2, 5.6], [-2.6, 6.6]], gap: 1.0 },
    { t: 7.5, fn: (W) => W.hop(4) },
    { t: 10.5, fn: (W) => W.hover(3, { y: 5.5 }) },
    { t: 11, pick: 'orb', x: 2, y: 5 },
    { t: 14, fn: (W) => W.behind(4) },
    { t: 17.5, obst: ['tree', -2.8] }, { t: 19.0, obst: ['tree', 3.0] }, { t: 20.4, obst: ['tree', -0.6] },
    { t: 15.5, tip: 'おおきな きを よけよう' },
    { t: 17, fn: (W) => W.sprout(3) },
    { t: 21.5, fn: (W) => W.side(3, 1) },
    { t: 24, fn: (W) => W.wheel(6, { y: 5.5 }) },
    { t: 26.4, rings: [[0, 5.5], [-3, 7.5], [2.5, 8.5]], gap: 0.9 },
    { t: 27, fn: (W) => W.roll(1, { x: 0 }) },
    { t: 30, fn: (W) => { W.hover(4, { y: 6 }); W.hop(3, { x: -2 }); } },
    { t: 34, fn: (W) => W.side(3, -1, { y: 4.5 }) },
    { t: 36, pick: 'orb', x: -3, y: 3 },
    { t: 37.5, fn: (W) => W.behind(4, { y: 4.5 }) },
    { t: 41, fn: (W) => W.vee(7, { y: 6, vz: 32 }) },
    // ---- 見せ場1: 風車の村(羽の間を くぐる)
    { t: 46, zone: 'village' },
    { t: 44, banner: 'ふうしゃの むら', sub: 'はねの あいだを くぐれ!' },
    { t: 50, obst: ['mill', -2.6], o: { spin: 0.5 } },
    { t: 54, obst: ['mill', 2.8], o: { spin: -0.55 } },
    { t: 58, obst: ['mill', 0], o: { spin: 0.6 } },
    { t: 51.5, fn: (W) => W.hover(2, { y: 4, x: 4, gap: 2.4, T: 4 }) },
    { t: 55.5, fn: (W) => W.hover(2, { y: 4, x: -4, gap: 2.4, T: 4 }) },
    { t: 56, pick: 'heart', x: -4, y: 3 },
    { t: 60, fn: (W) => W.side(4, 1, { y: 5 }) },
    // ---- わかれ道
    { t: 62.5, tip: 'わかれみち! ひだり = てき いっぱい / みぎ = たから' },
    { t: 66, fork: true },
    { t: 68, route: 'a', fn: (W) => { W.vee(7, { y: 5.5 }); W.hop(4); } },
    { t: 71, route: 'a', fn: (W) => W.side(4, -1) },
    { t: 73.5, route: 'a', fn: (W) => { W.hover(5, { y: 5, gap: 2.6 }); W.roll(2, { x: -3 }); } },
    { t: 77, route: 'a', fn: (W) => W.behind(5) },
    { t: 80, route: 'a', fn: (W) => { W.wheel(8, { y: 5.5 }); W.sprout(3); } },
    { t: 69.5, route: 'b', rings: [[2, 4], [4, 6], [1, 7.5], [-2.5, 6]], gap: 0.9 },
    { t: 70, route: 'b', pick: 'orb', x: 4, y: 6 },
    { t: 72, route: 'b', fn: (W) => W.hover(3, { y: 5 }) },
    { t: 75, route: 'b', pick: 'heart', x: -3, y: 4 },
    { t: 77, route: 'b', rings: [[-3, 3], [0, 2.4], [3, 3.4]], gap: 0.9 },
    { t: 78, route: 'b', pick: 'orb', x: 0, y: 2.4 },
    { t: 80, route: 'b', fn: (W) => W.vee(5, { y: 6 }) },
    { t: 84, zone: 'meadow' },
    // ---- 中ボス(この間 時間は止まる)→ 3つから1つ
    { t: 86, mid: 'ooPurun' },
    { t: 86.5, check: true },
    // ---- 見せ場2: 川と 石の橋(アーチの下を くぐる)
    { t: 94, zone: 'river' },
    { t: 88, fn: (W) => W.vee(5, { y: 5 }) },
    { t: 91, fn: (W) => W.behind(4) },
    { t: 94.5, banner: 'いしの はし', sub: 'アーチの したを くぐれ!' },
    { t: 100, obst: ['bridge', 0] },
    { t: 100, rings: [[0, 3.2]] },
    { t: 97, fn: (W) => W.hover(3, { y: 3.2, zh: -40, T: 3.5 }) },
    { t: 102, fn: (W) => W.side(3, 1, { y: 5.5 }) },
    { t: 107, obst: ['bridge', 0] },
    { t: 107, rings: [[0, 2.4]] },
    { t: 104.5, fn: (W) => W.hop(4, { jump: 3 }) },
    { t: 108.5, pick: 'orb', x: 0, y: 3 },
    // ---- 見せ場3: はやい川(木のトンネル。川面すれすれ。敵は出ない・よけるだけ)
    { t: 110, banner: 'はやい かわ!', sub: 'すいめん すれすれを とべ' },
    { t: 115, zone: 'tunnel' },
    { t: 113.5, speed: 1.55 }, { t: 114, ymax: 5.4 }, { t: 114, low: true },
    { t: 116.5, obst: ['log', 0] },
    { t: 118.0, obst: ['crock', -3.2] }, { t: 118.9, obst: ['crock', 3.0] },
    { t: 119.6, rings: [[0, 1.8]] },
    { t: 120.6, obst: ['log', 0] },
    { t: 122.0, obst: ['crock', 0.4] }, { t: 122.9, obst: ['crock', -4.6] }, { t: 123.6, obst: ['crock', 4.6] },
    { t: 124.6, obst: ['log', 0] },
    { t: 125.6, rings: [[-3, 1.8], [3, 1.8]], gap: 1.0 },
    { t: 127.4, obst: ['crock', -1.6] }, { t: 128.1, obst: ['crock', 2.6] },
    { t: 129.2, obst: ['log', 0] },
    { t: 130.4, obst: ['log', 0] },
    { t: 131.4, pick: 'orb', x: 0, y: 1.8 },
    { t: 132, speed: 1 }, { t: 132.5, ymax: 9.6 }, { t: 133, low: false },
    { t: 136, zone: 'river' },
    // ---- さいごの道
    { t: 133.5, fn: (W) => W.behind(5) },
    { t: 136.5, fn: (W) => { W.vee(7, { y: 6 }); W.hop(3, { jump: 3 }); } },
    { t: 139.5, fn: (W) => W.hover(4, { y: 5 }) },
    { t: 141, pick: 'heart', x: 0, y: 5 },
    { t: 143, fn: (W) => W.side(3, -1) },
    { t: 148, zone: 'none' },
    { t: 143.5, banner: 'みずうみ', sub: 'なにか いる…!' },
    { t: 146, boss: 'kingPurun' },
  ],
};
