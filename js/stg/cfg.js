// 3D シューティング版の数字は ぜんぶここ(バランスを直すときは このファイルだけ見ればよい)
export const C = {
  V: 30,                 // 前へ飛ぶ速さ(1秒あたり)
  X: 7, Y0: 1.1, Y1: 9.6, // 動ける広さ(横 ±X、高さ Y0〜Y1)
  SPAWN_Z: -170,         // 景色・障害物が出てくる奥
  // カメラ: 隊の うしろ back・上 up。fx,fy = 隊の動きに どれだけ ついていくか。drop = 見おろす角度(大きいほど 下を見る)
  //   隊は 画面の下 3分の1 に小さく見え、ねらいの輪と敵は その上に見える。lowUp,lowFy = 橋の下・木のトンネルで 低くかまえる時
  CAM: { back: 14.5, up: 6.0, fx: 0.72, fy: 0.7, fov: 62, drop: 3.8, lowUp: 2.7, lowFy: 0.55, fovFast: 18 },
  HERO_S: 0.6,           // 勇者たちの大きさ(画面で 的をかくさない大きさ)
  HIT_R: 0.34,           // 当たるのは 先頭の勇者の胸の光だけ(この半径)
  INV: 1.6,              // 当たったあとの無敵(秒)
  HEARTS: [7, 5, 4],     // むずかしさ別のハート
  // むずかしさ: 敵の弾の数・速さ(着くまでの秒)・敵の体力
  DIFF: [
    { name: 'やさしい', shoot: 0.8, tt: 2.3, hp: 0.8, lead: 0.4 },
    { name: 'ふつう', shoot: 2.3, tt: 1.45, hp: 1.0, lead: 1.0 },
    { name: 'むずかしい', shoot: 2.6, tt: 1.3, hp: 1.25, lead: 1.0, revenge: true },
  ],
  // たいれつ: dmg こうげきの強さ / rx,ry ねらい(ロックオン)の広さ
  FORMS: {
    tate: { name: 'たて', dmg: 1.25, rx: 2.3, ry: 2.3 },
    yoko: { name: 'よこ', dmg: 1.0, rx: 5.0, ry: 2.1 },
    wa: { name: 'わ', dmg: 0.6, rx: 2.8, ry: 2.8 },
  },
  FORM_ORDER: ['tate', 'yoko', 'wa'],
  // 仲間の弾(自動。弱め = 雑魚は たおせるが、かたい敵・むれ・ボスは ロックオンで)(rate 1秒の数 / dmg / speed / r 当たりの大きさ / pierce つらぬく数)
  SHOT: {
    allen: { rate: 5.0, dmg: 3.8, speed: 110, r: 0.55, pierce: 0, col: '#bfe6ff', w: 0.5, len: 3.4 },
    garudo: { rate: 1.0, dmg: 12, speed: 62, r: 1.1, pierce: 9, col: '#ffd080', w: 1.5, len: 2.2 },
    mina: { rate: 6.5, dmg: 1.9, speed: 150, r: 0.4, pierce: 0, col: '#ff7ad8', w: 0.34, len: 3.0 },
    clif: { rate: 2.0, dmg: 2.8, speed: 80, r: 0.6, pierce: 0, col: '#c8ffe0', w: 0.7, len: 1.4 },
  },
  WEAPON_MAX: 5,
  WEAPON_DMG: 0.1,       // 武器 Lv が 1 上がるごとに 自動の弾 +10%
  WEAPON_LOCK: 0.1,      // 同じく ロックオンの光 +10%(育つほど ロックオンが たよりになる)
  ASSIST_R: 1.7,         // ねらいの近くの敵に 弾が少し寄る半径
  ASSIST: 9,             // 寄る速さ
  // ロックオン
  //   time 印がつくまで / z0〜z1 印がつく奥行き / hold 印が増えないと自動で放つまで / dmg 1発 / part ボスの的への倍率 / fly 飛ぶ時間 / step 1発ずつの ずれ
  //   stop 当たった時に 時間が止まる長さ(秒。同時の数で のびる) / pts1 1つだけの時の点の倍率(2つ以上は 同時の数 倍)
  LOCK: { max: 4, mina: 2, time: 0.1, z0: -90, z1: -7, hold: 1.5, dmg: 95, part: 0.5, fly: 0.44, step: 0.055, stop: 0.035, stopN: 0.011, pts1: 1.5 },
  ULT_LOCK: 0.7,         // ロックオンで倒すと ひっさつゲージが さらに(同時の数 ×)
  DROP_N: 26,            // この数 倒すと ちからの玉(ロックオンで倒すと 2つ分に数える)
  CHAIN_ORB: 4,          // 一度に この数 ロックオンで倒すと ちからの玉
  // くるりん
  ROLL: { time: 0.5, cd: 2.0, dash: 4.2, reflect: 2.8 },
  // ひっさつ
  ULT: { kill: 1.7, hit: 0.03, ring: 4, dmg: 320, boss: 420 },
  CLIF_SHARDS: 45,       // クリフの弾が この数 当たると ハート1つ
  SCORE: { ring: 300, forkring: 500, graze: 20, orb: 200, heart: 500, low: 12, chain: 160, nomiss: 30000, miss: 6000 },      // chain = まとめて倒した数 × 数 × これ(5体で 4000)   // nomiss = 1回も当たらない時の ごほうび。1回 当たるごとに miss ずつ へる
  COMBO_T: 3.0,
};
