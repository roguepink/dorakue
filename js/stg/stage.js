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
export const W = {
  // 奥から V字で来て、通りすぎる
  vee(n = 5, o = {}) { const g = Enemies.group(), x = o.x || 0, y = o.y || 5; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; Enemies.spawn(o.type || 'basaky', { beh: 'come', g, x: x + k * (n > 5 ? 2.3 : 3.0), y: y + Math.abs(k) * (o.up || 0.7), z: -150 - Math.abs(k) * 5, vz: o.vz || 30, ax: o.ax == null ? 1.5 : o.ax, ay: 0.6, ph: 0 }); } },
  // 奥から 輪になって来る(まん中が あいている)
  wheel(n = 6, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) { const a = i / n * 6.283; Enemies.spawn(o.type || 'basaky', { beh: 'come', g, x: (o.x || 0) + Math.cos(a) * 3.8, y: (o.y || 5.5) + Math.sin(a) * 3.0, z: -150, vz: o.vz || 28, ax: 0, ay: 0 }); } },
  // 奥から来て とどまり、撃つ。そのあと つっこんで来る
  hover(n = 3, o = {}) { const g = Enemies.group(), x = o.x || 0, y = o.y || 5.5; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; Enemies.spawn(o.type || 'basaky', Object.assign({ beh: 'hover', g, x: x + k * (o.gap || Math.min(4, 11 / Math.max(1, n - 1))), y: y + (i % 2) * (o.zig == null ? 1.4 : o.zig), z: -150 - i * 6, zh: (o.zh || -26) - (i % 2) * 6, T: o.T || 5, shoot: o.shoot, si: o.si }, o.e || {})); } },
  // 横から入ってきて 横切る(dir: 1 = 左から右、-1 = 右から左)
  side(n = 3, dir = 1, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) Enemies.spawn(o.type || 'hanetori', { beh: 'side', g, dir, x: -dir * 24, y: (o.y || 6) + (i % 2) * 1.6, z: o.zh || -24, zh: (o.zh || -24) - i * 5, t: -i * 0.7, T: o.T || 5.5, si: o.si }); },
  // 後ろから追いこして 前へ出る
  behind(n = 4, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; Enemies.spawn(o.type || 'basaky', { beh: 'behind', g, x: k * 3.4 + (o.x || 0), y: (o.y || 6) + (i % 2) * 1.5, z: 16, zh: (o.zh || -24) - Math.abs(k) * 4, t: -i * 0.18, T: o.T || 4.5, si: o.si }); } },
  // 地面を はねて来る
  hop(n = 4, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) Enemies.spawn('purun', { beh: 'hop', g, x: (o.x || 0) + (i - (n - 1) / 2) * (o.gap || 3.4), y: 1, z: -150 - (i % 2) * 8, jump: o.jump }); },
  // 地面から 生える
  sprout(n = 3, o = {}) { const g = Enemies.group(); for (let i = 0; i < n; i++) Enemies.spawn('purun', { beh: 'sprout', g, x: (o.x || 0) + (i - (n - 1) / 2) * (o.gap || 4), y: -2, z: -128 - i * 9 }); },
  // 地面を 転がってくる かたい敵
  roll(n = 1, o = {}) { for (let i = 0; i < n; i++) Enemies.spawn('iwakoro', { beh: 'roll', x: (o.x == null ? rnd(-4, 4) : o.x) + i * 5, y: 1.5, z: -150 - i * 14 }); },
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
    bend.value.x = damp(bend.value.x, cx, 1.5, dt); bend.value.y = damp(bend.value.y, cy, 1.5, dt);
    S.yMax = damp(S.yMax, S.yMaxTo || C.Y1, 2, dt);
  },
  // 面の進みぐあい(0〜1)
  progress() { return def ? clamp(S.t / def.length, 0, 1) : 0; },
};
