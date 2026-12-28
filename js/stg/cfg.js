// 3D シューティング版の数字は ぜんぶここ(バランスを直すときは このファイルだけ見ればよい)
export const C = {
  V: 28,                 // 前へ飛ぶ速さ(1秒あたり)
  X: 7, Y0: 1.1, Y1: 9.6, // 動ける広さ(横 ±X、高さ Y0〜Y1)
  SPAWN_Z: -170,         // 景色・障害物が出てくる奥
  CAM: { back: 12.5, up: 3.7, fx: 0.72, fy: 0.66, fov: 64 },
  HIT_R: 0.34,           // 当たるのは 先頭の勇者の胸の光だけ(この半径)
  INV: 1.6,              // 当たったあとの無敵(秒)
  HEARTS: [7, 5, 4],     // むずかしさ別のハート
  // むずかしさ: 敵の弾の数・速さ(着くまでの秒)・敵の体力
  DIFF: [
    { name: 'やさしい', shoot: 0.7, tt: 2.4, hp: 0.8, lead: 0.4 },
    { name: 'ふつう', shoot: 1.25, tt: 1.85, hp: 1.0, lead: 0.8 },
    { name: 'むずかしい', shoot: 1.8, tt: 1.5, hp: 1.25, lead: 1.0, revenge: true },
  ],
  // たいれつ: dmg こうげきの強さ / rx,ry ねらい(ロックオン)の広さ
  FORMS: {
    tate: { name: 'たて', dmg: 1.3, rx: 2.3, ry: 2.3 },
    yoko: { name: 'よこ', dmg: 1.0, rx: 5.0, ry: 2.1 },
    wa: { name: 'わ', dmg: 0.6, rx: 2.8, ry: 2.8 },
  },
  FORM_ORDER: ['tate', 'yoko', 'wa'],
  // 仲間の弾(rate 1秒の数 / dmg / speed / r 当たりの大きさ / pierce つらぬく数)
  SHOT: {
    allen: { rate: 5.5, dmg: 9, speed: 110, r: 0.55, pierce: 0, col: '#bfe6ff', w: 0.5, len: 3.4 },
    garudo: { rate: 1.1, dmg: 30, speed: 62, r: 1.1, pierce: 9, col: '#ffd080', w: 1.5, len: 2.2 },
    mina: { rate: 7.5, dmg: 4.5, speed: 150, r: 0.4, pierce: 0, col: '#ff7ad8', w: 0.34, len: 3.0 },
    clif: { rate: 2.2, dmg: 6, speed: 80, r: 0.6, pierce: 0, col: '#c8ffe0', w: 0.7, len: 1.4 },
  },
  WEAPON_MAX: 5,
  WEAPON_DMG: 0.16,      // 武器 Lv が 1 上がるごとに こうげき +16%
  ASSIST_R: 1.7,         // ねらいの近くの敵に 弾が少し寄る半径
  ASSIST: 9,             // 寄る速さ
  // ロックオン
  LOCK: { max: 4, mina: 2, time: 0.09, z0: -85, z1: -7, hold: 1.5, dmg: 90, part: 0.47, fly: 0.36, step: 0.07 },
  // くるりん
  ROLL: { time: 0.5, cd: 2.0, dash: 4.2, reflect: 2.8 },
  // ひっさつ
  ULT: { kill: 2.6, hit: 0.05, ring: 4, dmg: 320, boss: 420 },
  CLIF_SHARDS: 45,       // クリフの弾が この数 当たると ハート1つ
  SCORE: { ring: 300, forkring: 500, graze: 20, orb: 200, heart: 500, low: 12 },
  COMBO_T: 3.0,
};
