// 面を進める係: 面の表(stages/stNN.js)を 時間順に読んで、敵の波・よける物・輪・景色の切りかえ を出す。
//   表の書き方は stages/st01.js の頭に。敵の波の部品は下の W(表の fn から W.vee(...) のように呼ぶ)。
import { C } from './cfg.js';
import { S, bend } from './core.js';
import { Scene } from './scene.js';
import { Objs } from './objs.js';
import { Enemies } from './enemy.js';
import { rnd, clamp, damp, lerp } from '../util.js';

export const LEAD = -C.SPAWN_Z / C.V;      // 奥に出た物が 隊の所へ来るまでの秒(ふつうの速さで)

// ---- 敵の波の部品。どれも o = { x, y, n, type, … } で 細かく変えられる
//   高さの目安: 地面 y 1.5〜2.5 / 中空 4.5〜6 / 上空 8〜9.5。高さを はっきり変えると「上下に動かないと 当たらない・よけられない」場面になる
export const W = {
  // 奥から V字で来て、通りすぎる
  vee(n = 5, o = {}) { const g = Enemies.group(), x = o.x || 0, y = o.y || 5; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; Enemies.spawn(o.type || 'basaky', { beh: 'come', g, x: x + k * (n > 5 ? 2.5 : 3.2), y: y + Math.abs(k) * (o.up == null ? 0.7 : o.up), z: -150 - Math.abs(k) * 5, vz: o.vz || 30, ax: o.ax == null ? 1.5 : o.ax, ay: 0.6, ph: 0, sh: i % 3 === 1 }); } },
  // 奥から 輪になって来る(まん中が あいている)
  wheel(n = 6, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) { const a = i / n * 6.283; Enemies.spawn(o.type || 'basaky', { beh: 'come', g, x: (o.x || 0) + Math.cos(a) * 4.2, y: (o.y || 5.5) + Math.sin(a) * 3.2, z: -150, vz: o.vz || 28, ax: 0, ay: 0, sh: i % 3 === 0 }); } },
  // 横一列で 同じ高さを まっすぐ来る(上か下へ よける。同じ高さに行けば「よこ」で まとめて ロックオン)
  line(n = 5, o = {}) { const g = Enemies.group(), y = o.y || 2.2; for (let i = 0; i < n; i++) Enemies.spawn(o.type || 'basaky', { beh: 'come', g, x: (i - (n - 1) / 2) * (13.5 / Math.max(1, n - 1)), y, z: -150 - (i % 2) * 3, vz: o.vz || 34, ax: 0, ay: 0.25, ph: i, sh: i === (n >> 1) }); },
  // たて一列で 同じ横の場所を来る(左右へ よける)
  column(n = 4, o = {}) { const g = Enemies.group(), x = o.x || 0; for (let i = 0; i < n; i++) Enemies.spawn(o.type || 'basaky', { beh: 'come', g, x, y: 1.8 + i * (7.4 / Math.max(1, n - 1)), z: -150 - (i % 2) * 3, vz: o.vz || 34, ax: 0.25, ay: 0, ph: i }); },
  // むれ: 小さいのが たくさん、うねりながら来る(ロックオンで まとめて)
  swarm(n = 8, o = {}) { const g = Enemies.group(), gph = rnd(0, 6.28); for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = 0.5 + (i % 3) * 0.35; Enemies.spawn('basaky', { beh: 'flock', g, s: 2.9, r: 1.35, hp: 30, x: (o.x || 0) + Math.cos(a) * 2.6 * q, y: (o.y || 5.5) + Math.sin(a) * 1.8 * q, z: -150 - (i % 4) * 4, vz: o.vz || 25, gph, gx: o.gx == null ? 3 : o.gx, gy: o.gy == null ? 1.6 : o.gy }); } },
  // 奥から来て とどまり、撃つ。そのあと つっこんで来る
  hover(n = 3, o = {}) { const g = Enemies.group(), x = o.x || 0, y = o.y || 5.5; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; Enemies.spawn(o.type || 'basaky', Object.assign({ beh: 'hover', g, x: x + k * (o.gap || Math.min(4.2, 11 / Math.max(1, n - 1))), y: y + (i % 2) * (o.zig == null ? 1.4 : o.zig), z: -150 - i * 6, zh: (o.zh || -22) - (i % 2) * 6, T: o.T || 5, shoot: o.shoot, si: o.si }, o.e || {})); } },
  // 横から入ってきて 横切る(dir: 1 = 左から右、-1 = 右から左)
  side(n = 3, dir = 1, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) Enemies.spawn(o.type || 'hanetori', { beh: 'side', g, dir, x: -dir * 24, y: (o.y || 8) + (i % 2) * 1.2, z: o.zh || -22, zh: (o.zh || -22) - i * 5, t: -i * 0.7, T: o.T || 5.5, si: o.si }); },
  // 後ろから追いこして 前へ出る
  behind(n = 4, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; Enemies.spawn(o.type || 'basaky', { beh: 'behind', g, x: k * 3.6 + (o.x || 0), y: (o.y || 6) + (i % 2) * 1.5, z: 16, zh: (o.zh || -22) - Math.abs(k) * 4, t: -i * 0.18, T: o.T || 4.5, si: o.si }); } },
  // 地面を はねて来る
  hop(n = 4, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) Enemies.spawn('purun', { beh: 'hop', g, x: (o.x || 0) + (i - (n - 1) / 2) * (o.gap || 3.8), y: 1, z: -150 - (i % 2) * 8, jump: o.jump }); },
  // 地面から 生える
  sprout(n = 3, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) Enemies.spawn('purun', { beh: 'sprout', g, x: (o.x || 0) + (i - (n - 1) / 2) * (o.gap || 4.4), y: -2, z: -128 - i * 9 }); },
  // 地面を 転がってくる よろいの敵(自動の弾は ほとんど効かない。ロックオンを 2つ)
  roll(n = 1, o = {}) { for (let i = 0; i < n; i++) Enemies.spawn('iwakoro', { beh: 'roll', x: (o.x == null ? rnd(-4, 4) : o.x) + i * 6, y: 1.5, z: -150 - i * 14 }); },
  // 地面を はってくる たての敵(正面の弾を はじく。ロックオンで)
  yoroi(n = 3, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) Enemies.spawn('yoroi', { beh: 'crawl', g, x: (o.x || 0) + (i - (n - 1) / 2) * (o.gap || 4.6), y: 1.6, z: -150 - (i % 2) * 10 }); },
};

let evs = [], idx = 0, def = null, curveI = 0;
const hooks = {};

export const Stage = {
  def: null, hooks,     // hooks: { mid(id), boss(id), banner(a,b), tip(text), fork(a,b), check() } を main が入れる

  load(d) {
    def = this.def = d;
    // 「着く時間」で書いてある物(よける物・輪・ひろう物・景色)は、LEAD 秒早く 奥に出す
    evs = d.events.map((e) => Object.assign({}, e, { at: (e.obst || e.rings || e.fork || e.pick || e.zone) ? e.t - LEAD : e.t }));
    evs.sort((a, b) => a.at - b.at);
  },
  reset(t0 = 0) { idx = 0; curveI = 0; while (idx < evs.length && evs[idx].at < t0 - 0.01) { const e = evs[idx++]; if (e.zone) Scene.setZone(e.zone); if (e.speed != null) S.speedTo = e.speed; if (e.ymax != null) S.yMaxTo = e.ymax; if (e.low != null) S.lowBonus = e.low; } },

  update(dt) {
    while (idx < evs.length && evs[idx].at <= S.t) {
      const e = evs[idx++];
      if (e.route && e.route !== (S.route || 'b')) continue;
      if (e.diff != null && S.diff < e.diff) continue;
      const lead = Math.max(0.5, e.t - S.t);
      if (e.zone) Scene.setZone(e.zone);
      if (e.speed != null) S.speedTo = e.speed;
      if (e.ymax != null) S.yMaxTo = e.ymax;
      if (e.low != null) S.lowBonus = e.low;
      if (e.obst) Objs.addObst(e.obst[0], e.obst[1] || 0, lead, e.o);
      if (e.rings) e.rings.forEach((r, i) => Objs.addRing(r[0], r[1], lead + i * (e.gap || 0.9), e.kind || 'ring', e.r));
      if (e.fork) { const a = Objs.addRing(-4, 5.2, lead, 'a', 2.5), b = Objs.addRing(4, 5.2, lead, 'b', 2.5); if (hooks.fork) hooks.fork(a, b); }
      if (e.pick) Objs.addPick(e.pick, e.x || 0, e.y || 5, -lead * S.v);
      if (e.fn) e.fn(W, S);
      if (e.banner && hooks.banner) hooks.banner(e.banner, e.sub || '');
      if (e.tip && hooks.tip) hooks.tip(e.tip);
      if (e.check && hooks.check) hooks.check(e.t);
      if (e.mid && hooks.mid) hooks.mid(e.mid);
      if (e.boss && hooks.boss) hooks.boss(e.boss);
    }
    // 道のカーブ・坂(表の curve を なめらかに つなぐ)
    const cv = def.curve; let cx = 0, cy = 0;
    if (cv && cv.length && !S.flat) {
      while (curveI < cv.length - 2 && cv[curveI + 1][0] <= S.t) curveI++;
      const a = cv[curveI], b = cv[Math.min(cv.length - 1, curveI + 1)], k = b[0] > a[0] ? clamp((S.t - a[0]) / (b[0] - a[0]), 0, 1) : 0, q = k * k * (3 - 2 * k);
      cx = lerp(a[1], b[1], q); cy = lerp(a[2], b[2], q);
    }
    if (S.phase === 'boss') { cx = Math.sin(S.time * 0.42) * 0.0013; cy = Math.sin(S.time * 0.27) * 0.0003; }      // ボスを追いかける間も 川は曲がりつづける
    bend.value.x = damp(bend.value.x, cx, 1.5, dt); bend.value.y = damp(bend.value.y, cy, 1.5, dt);
    S.yMax = damp(S.yMax, S.yMaxTo || C.Y1, 2, dt);
  },
  // 面の進みぐあい(0〜1)
  progress() { return def ? clamp(S.t / def.length, 0, 1) : 0; },
};
