// 敵と 敵の弾(シューティング版)。形は 走る版の魔物(js/enemies.js の TYPES)を使い、動きは 空を飛ぶ用に ここで決める。
//   敵を足すときは DEFS に1つ(形の元・大きさ・体力・点)、動きを足すときは BEH に1つ書く。面の表(stages/stNN.js)からは
//   Enemies.spawn('名前', { beh: '動き', x, y, z, … }) で出す。
import * as THREE from '../../vendor/three/build/three.module.js';
import { Batch } from '../engine.js';
import { Enemies as RunEnemies } from '../enemies.js';
import { C } from './cfg.js';
import { S, bendy, lam } from './core.js';
import { Fx, rgb, WHITE } from './fx.js';
import { Sfx } from '../sfx.js';
import { rnd, clamp, smooth } from '../util.js';

// src = 走る版の魔物の名前(形を借りる) / s 大きさ / r 当たりの半径 / off 形の原点から 体のまん中までの高さ
//   rim ふちの色(明るく。遠くからでも どこにいるか分かるように) / eye 光る目の場所(形の中の [x, y, z])
//   hard = よろい(自動の弾が ほとんど効かない。ロックオンで) / shield = たて(正面の弾を はじく。ロックオンの光は 回りこむ)
//   mm = つけられる印の数(かたい敵は 2つ)。高さ: 地面 = purun, iwakoro, yoroi / 中空 = basaky / 上空 = hanetori
export const DEFS = {
  purun: { src: 'purun', name: 'プルン', s: 3.8, r: 2.0, off: 0.44, hp: 60, score: 100, col: '#6ad0ff', rim: '#d8f8ff', max: 40 },
  basaky: { src: 'basaky', name: 'バサキー', s: 4.4, r: 2.0, off: 0, hp: 55, score: 120, col: '#b08aff', rim: '#f4d0ff', max: 44, flap: 12, eye: [0.14, 0.06, 0.34] },
  hanetori: { src: 'hanetori', name: 'ハネトリ', s: 4.2, r: 2.1, off: 0, hp: 120, score: 220, col: '#ffc04a', rim: '#fff4a8', max: 16, flap: 9, fan: 3, eye: [0.12, 0.32, 0.68] },
  iwakoro: { src: 'iwakoro', name: 'イワコロ', s: 3.3, r: 2.9, off: 0, hp: 180, score: 500, col: '#d8d0c0', rim: '#ffffff', max: 8, hard: true, mm: 2 },
  yoroi: { src: 'yoroimushi', name: 'ヨロイムシ', s: 3.4, r: 2.2, off: 0.5, hp: 90, score: 400, col: '#8ab0d8', rim: '#a8e0ff', max: 12, shield: true, eye: [0.22, 0, 0.84] },
  // 2面から: キノコン(地面に生えて ほうしを 3つ) / 3面から: コヅチ(とびかかる)/ 4面から: ユウレイ(すーっと消える)/ 5面から: マドウシ(遠くから 大きな玉。くるりんでは はじけない)
  kinokon: { src: 'kinokon', name: 'キノコン', s: 3.6, r: 2.2, off: 0.5, hp: 70, score: 180, col: '#ff8ac8', rim: '#ffe0f4', max: 14, fan: 3 },
  kozuchi: { src: 'kozuchi', name: 'コヅチ', s: 3.6, r: 2.0, off: 0.6, hp: 70, score: 200, col: '#a8e060', rim: '#ecffc0', max: 20 },
  yurei: { src: 'yurei', name: 'ユウレイ', s: 3.8, r: 2.1, off: 0.4, hp: 65, score: 180, col: '#d8e4ff', rim: '#bff4ff', max: 26 },
  madoushi: { src: 'madoushi', name: 'マドウシ', s: 3.2, r: 2.2, off: 0.95, hp: 150, score: 450, col: '#c08aff', rim: '#ffd0ff', max: 10, mm: 2 },
};

const ease = (k) => 1 - (1 - k) * (1 - k);
// ---- 動き(e.t = 生まれてからの秒)。x0,y0 = 出た時の場所
export const BEH = {
  // 奥から まっすぐ来て 通りすぎる(ゆらゆら)
  come(e, dt) { e.z += (e.vz || 34) * dt; if (e.sh && !e.shot && e.z > -78 && S.diff >= 1) { e.shot = true; EB.aim(e); } e.x = e.x0 + (e.ax || 0) * Math.sin(e.t * (e.fx || 1.5) + e.ph); e.y = e.y0 + (e.ay || 0) * Math.sin(e.t * (e.fy || 2) + e.ph * 1.3); },
  // 奥から来て zh で とどまり、撃って、つっこんで来る
  hover(e, dt) {
    if (e.st === 0) { const k = Math.min(1, e.t / 1.3); e.z = e.z0 + (e.zh - e.z0) * ease(k); if (k >= 1) { e.st = 1; e.ht = e.T || 5; e.sc = rnd(0.6, 1.4); } }
    else if (e.st === 1) { e.ht -= dt; e.sc -= dt; if (e.sc <= 0 && e.shoot !== false) { e.sc = (e.si || 2.4) / (S.D.shoot * S.K.shoot); EB.aim(e); } if (e.ht <= 0) e.st = 2; }
    else { e.vz2 = (e.vz2 || 6) + 50 * dt; e.z += e.vz2 * dt; if (e.z < -6) { e.x0 += clamp(S.px - e.x, -4 * dt, 4 * dt); e.y0 += clamp(S.py - e.y, -3 * dt, 3 * dt); } }      // つっこむ時は 隊の方へ 寄ってくる
    e.x = e.x0 + (e.ax == null ? 1.2 : e.ax) * Math.sin(e.t * 1.3 + e.ph); e.y = e.y0 + (e.ay == null ? 0.7 : e.ay) * Math.sin(e.t * 1.9 + e.ph * 1.3);
  },
  // 横から入ってきて、同じ奥行きのまま 画面を横切る
  side(e, dt) {
    const T = e.T || 5; e.x = -e.dir * 24 + e.dir * 48 * (e.t / T); e.y = e.y0 + Math.sin(e.t * 2.2 + e.ph) * 0.9; e.z = e.zh + Math.sin(e.t * 0.8) * 3; e.ry = e.dir * 1.1;
    e.sc = (e.sc == null ? rnd(1.2, 2) : e.sc) - dt;
    if (e.sc <= 0 && Math.abs(e.x) < 10) { e.sc = (e.si || 1.6) / (S.D.shoot * S.K.shoot); EB.aim(e); }
    if (e.t > T) e.gone = true;
  },
  // 後ろから追いこして 前へ出て、ふりむいて撃つ
  behind(e, dt) {
    if (e.st === 0) { const k = Math.min(1, e.t / 1.4), q = ease(k); e.z = 16 + (e.zh - 16) * q; e.x = e.x0 * (1.9 - 0.9 * q); e.y = e.y0 + 4 * (1 - q); e.ry = Math.PI * (1 - smooth((k - 0.7) / 0.3)); if (k >= 1) { e.st = 1; e.ht = e.T || 4.5; e.sc = rnd(0.5, 1.2); e.tb = e.t; } return; }
    const tt = e.t - e.tb;
    if (e.st === 1) { e.ht -= dt; e.sc -= dt; if (e.sc <= 0) { e.sc = (e.si || 2.2) / (S.D.shoot * S.K.shoot); EB.aim(e); } if (e.ht <= 0) e.st = 2; }
    else { e.vz2 = (e.vz2 || 6) + 50 * dt; e.z += e.vz2 * dt; }
    e.x = e.x0 + 1.0 * Math.sin(tt * 1.4 + e.ph) ; e.y = e.y0 + 0.6 * Math.sin(tt * 2 + e.ph);
  },
  // 地面を はねながら来る(近づくほど 高くとぶ)
  hop(e, dt) {
    e.z += (S.v * 0.55 + 10) * dt; e.x += clamp(S.px - e.x, -1.6 * dt, 1.6 * dt);
    const hh = 1.4 + (e.jump || 4.5) * smooth((e.z + 75) / 50), q = Math.abs(Math.sin(e.t * 2.6 + e.ph));
    e.y = e.r * 0.8 + q * hh; e.sq = q;
  },
  // 地面から にょきっと生えて、1発撃つ
  sprout(e, dt) {
    e.z += S.v * dt; const g = smooth((e.z + 105) / 14); e.grow = g; e.y = -1.6 + g * (1.6 + e.r * 0.8) + (g >= 1 ? Math.abs(Math.sin(e.t * 5)) * 0.4 : 0);
    if (g > 0 && g < 1 && Math.random() < dt * 20) Fx.spark(e.x + rnd(-1, 1), 0.3, e.z, '#b08a58', 0.5, 0.4, rnd(-2, 2), rnd(3, 6), 0);
    if (!e.shot && e.z > -70 && e.z < -30) { e.shot = true; EB.aim(e); }
  },
  // 地面を 転がってくる(かたい)
  roll(e, dt) { e.z += (S.v * 0.5 + 16) * dt; e.x += clamp(S.px - e.x, -1.4 * dt, 1.4 * dt); e.y = e.r; e.rx = (e.rx || 0) + dt * 6; },
  // むれ: みんなで うねりながら来る(1つずつは弱い。ロックオンで まとめて倒すと 気持ちいい)
  flock(e, dt) { e.z += (e.vz || 26) * dt; const w = e.t * 1.1 + (e.gph || 0); e.x = e.x0 + Math.sin(w) * (e.gx || 3) + Math.sin(e.t * 3 + e.ph) * 0.5; e.y = clamp(e.y0 + Math.sin(w * 1.3) * (e.gy || 1.6) + Math.cos(e.t * 3.4 + e.ph) * 0.4, 1.2, 10.5); },
  // 地面を はってくる(たてを 前に かまえている)。近づくと 1発 撃つ
  crawl(e, dt) {
    e.z += (S.v * 0.42 + 7) * dt; e.x += clamp(S.px - e.x, -1.0 * dt, 1.0 * dt); e.y = e.r * 0.72 + Math.abs(Math.sin(e.t * 9 + e.ph)) * 0.18;
    if (!e.shot && e.z > -62 && e.z < -34) { e.shot = true; EB.aim(e); }
  },
  // 天井に ぶら下がって待ち、近づくと まい下りて つっこんで来る(上から来る敵)
  drop(e, dt) {
    const a = smooth((e.z + 62) / 34); e.z += (e.z < -62 ? S.v : S.v * 0.75 + 6) * dt;
    if (a <= 0) { e.rx = Math.PI; e.y = e.y0; e.tx = S.px; e.ty = S.py; } else { e.rx = Math.PI * (1 - Math.min(1, a * 3)); if (e.z < -30) { e.tx = S.px + (e.ox || 0); e.ty = S.py; } e.x = e.x0 + (e.tx - e.x0) * a; e.y = e.y0 + (e.ty - e.y0) * a; }
  },
  // 走ってきて、とびかかる(高く とぶ。赤い輪の所に来る)
  leap(e, dt) {
    if (e.st === 0) { e.z += (S.v * 0.5 + 12) * dt; e.x += clamp(S.px - e.x, -2.4 * dt, 2.4 * dt); e.y = e.r * 0.8 + Math.abs(Math.sin(e.t * 11)) * 0.4; if (e.z > -42) { e.st = 1; e.jt = 0; e.ax0 = e.x; e.az0 = e.z; e.tx = S.px; e.ty = S.py; Fx.wave(e.x, e.z, 1, 6, 0.4, '#e8ffb0'); } }
    else { e.jt += dt; const k = e.jt / 1.15; if (k < 0.45) { e.tx = S.px; e.ty = S.py; } e.x = e.ax0 + (e.tx - e.ax0) * Math.min(1, k); e.z = e.az0 * (1 - k); e.y = e.r * 0.8 + (e.ty - e.r * 0.8) * k + Math.sin(Math.min(1, k) * Math.PI) * 4.5; e.rx = -0.5 + k * 1.2; }
  },
  // ふわふわ来て、消えたり 見えたり する(消えている間は 当たらない・印もつかない)
  ghost(e, dt) {
    e.z += (e.vz || 22) * dt; e.x = e.x0 + Math.sin(e.t * 0.9 + e.ph) * (e.ax == null ? 2.6 : e.ax); e.y = e.y0 + Math.sin(e.t * 1.6 + e.ph) * 0.9;
    const c = (e.t + e.ph) % 3.4, on = c < 2.2 || e.z > -26; e.vis = clamp((e.vis == null ? 1 : e.vis) + (on ? 3 : -3) * dt, 0.12, 1); e.noShot = e.vis < 0.5; e.lockable = !e.noShot;
    if (!e.shot && e.vis > 0.9 && e.z > -76 && e.z < -34 && e.sh) { e.shot = true; EB.aim(e); }
  },
  // おばけの行列: 手をつないだように 1れつで くねくね来て、よこぎっては もどる
  parade(e, dt) { e.lead = (e.lead || 0); const u = e.t - e.i * 0.32; e.z = (e.zf || -150) + u * (e.vz || 17); const k = smooth((e.z + 135) / 40); e.x = Math.sin(u * 1.25 + (e.gph || 0)) * 6.2 * k + e.x0 * (1 - k); e.y = e.y0 + Math.sin(u * 2.1) * 1.6; e.ry = Math.cos(u * 1.25 + (e.gph || 0)) * 0.7; if (!e.shot && e.sh && e.z > -80) { e.shot = true; EB.aim(e); } },
  // うずまき: 輪になって まわりながら来る(まん中は あいている)
  spiral(e, dt) { e.z += (e.vz || 26) * dt; const a = e.a0 + e.t * (e.w || 1.5), r = 4.6 - 1.2 * smooth((e.z + 60) / 50); e.x = (e.x0 || 0) + Math.cos(a) * r; e.y = clamp(e.y0 + Math.sin(a) * r * 0.78, 1.2, 10.5); if (e.sh && !e.shot && e.z > -78) { e.shot = true; EB.aim(e); } },
  // 川(溶岩)から とび出して、弓なりに とんで もどる
  popup(e, dt) {
    e.z += S.v * 0.7 * dt; const w = e.z + 92 + e.i * 7; if (w < 0) { e.y = -4; e.noShot = true; e.lockable = false; return; }
    e.noShot = false; e.lockable = true; e.pt = (e.pt || 0) + dt; const k = e.pt / 1.5, q = k - Math.floor(k); e.y = 0.6 + Math.sin(q * Math.PI) * (e.jump || 8); e.x = e.x0 + (e.ax || 0) * Math.sin(k * 1.57);
    if (e.pq == null || Math.floor(k) !== e.pq) { e.pq = Math.floor(k); if (!S.sky) Fx.wave(e.x, e.z, 1, 7, 0.5, '#ffd070'); for (let i = 0; i < 6; i++) Fx.spark(e.x + rnd(-1.5, 1.5), S.sky ? -1.5 : 0.5, e.z, S.sky ? '#ffffff' : '#ffc04a', 1.4, 0.5, rnd(-4, 4), rnd(6, 13), 0); }
  },
  // 氷の上を すべる(はしで はねかえる)。はねかえる時 1発
  skate(e, dt) { e.z += (S.v * 0.45 + 9) * dt; e.x += e.vx * dt; e.ry = e.vx > 0 ? -0.6 : 0.6; e.rx = -0.15; if (Math.abs(e.x) > 7.2) { e.x = Math.sign(e.x) * 7.2; e.vx *= -1; if (e.sh && e.z > -80 && e.z < -26) EB.aim(e); } e.y = e.r * 0.8; if (Math.random() < dt * 22) Fx.spark(e.x - e.vx * 0.12, 0.3, e.z, '#dff6ff', 0.9, 0.35, -e.vx * 0.3, rnd(1, 4), 0); },
  // ボスのまわりを 回る(ボスの たて。ロックオンで まとめて はがす)
  orbit(e, dt) { const b = e.boss; if (!b || b.state === 'dying' || b.state === 'flee') { e.beh = 'come'; e.vz = 30; e.x0 = e.x; e.y0 = e.y; return; } e.a0 += dt * 1.7; const r = (e.rr || 6); e.x += (b.x + Math.cos(e.a0) * r - e.x) * Math.min(1, dt * 5); e.y += (clamp(b.y + b.def.cy + Math.sin(e.a0) * r * 0.62, 1.2, 12) - e.y) * Math.min(1, dt * 5); e.z += (b.z + b.def.r + 1.5 - e.z) * Math.min(1, dt * 5); },
  // ボスが呼ぶ子分: あわに入って ゆっくり来る
  bubble(e, dt) { e.z += (e.vz || 9) * dt; e.x = e.x0 + Math.sin(e.t * 1.2 + e.ph) * 0.8; e.y = e.y0 + Math.sin(e.t * 1.7 + e.ph) * 0.6; },
};

let tint = {};           // 面ごとの 敵の色あい(theme.tint。もとの色に かける)
const list = [], bullets = [], batches = {}, hulls = {}, groups = {};
let bulletB = null, gid = 1;
const SHADOW_R = 2.4, RED = [1, 0.25, 0.2], EYE = [1, 0.95, 0.45], SHC = [0.6, 0.9, 1];

export const Enemies = {
  list, DEFS,
  onKill: null, onContact: null, onDamage: null,

  init() {
    for (const k in DEFS) {
      const d = DEFS[k], src = RunEnemies.TYPES[d.src];
      const g = src.geo(); g.translate(0, -d.off, 0);
      batches[k] = new Batch(g, lam(), d.max);
      // 明るい ふち(同じ形を 少し大きく・裏がえしに描く)。けしきに まぎれない
      hulls[k] = new Batch(g, bendy(new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false })), d.max);
      d.rimC = rgb(d.rim || '#ffffff'); d.colC = rgb(d.col);
    }
    EB.init();
  },
  reset() { list.length = 0; bullets.length = 0; for (const k in groups) delete groups[k]; },

  setTint(t) { tint = t || {}; },
  // グループ(ぜんぶ倒すと ぜんめつボーナス)。n 体ぶん 作ってから 同じ番号を spawn に渡す
  group() { const id = gid++; groups[id] = { n: 0, killed: 0, lost: 0 }; return id; },

  spawn(type, o = {}) {
    const d = DEFS[type]; if (!d) { console.warn('敵の名前が ちがいます:', type); return null; }
    if (list.length > 60) return null;
    const e = Object.assign({ type, def: d, x: 0, y: 5, z: -150, r: d.r, s: d.s, hp: d.hp * S.D.hp * S.K.hp, t: 0, st: 0, ph: rnd(0, 6.28), beh: 'come', lockable: true, flash: 0, ry: 0, lockT: 0, marks: 0, mm: d.mm || 1, shield: !!d.shield, tink: 0, vzN: 0 }, o);
    e.maxHp = e.hp; e.x0 = e.x; e.y0 = e.y; e.z0 = e.z;
    if (e.g && groups[e.g]) groups[e.g].n++;
    list.push(e); return e;
  },
  // ボスの弱点など「的だけ」の物を足す(描かない)
  addTarget(t) { t.lockT = 0; t.marks = 0; t.flash = 0; t.t = 0; list.push(t); return t; },

  // src: 'shot' / 'lock' / 'ult' / 'reflect'。info = { n: 同時ロックの数 }
  damage(e, dmg, src, info) {
    if (e.dead) return;
    if (this.onDamage) this.onDamage(e, dmg, src, info);
    if (e.onDamage) { e.onDamage(dmg, src, info); return; }
    if (e.def.hard && src === 'shot') dmg *= 0.25;          // よろいの敵は 自動の弾が ほとんど効かない(ロックオンで)
    e.hp -= dmg; e.flash = 0.12;
    if (e.hp <= 0) this.kill(e, src, info);
  },
  kill(e, src, info) {
    if (e.dead) return; e.dead = true;
    Fx.burst(e.x, e.y, e.z, e.def.col, 12, 9, 1.1 * e.r, 0.55); Fx.burst(e.x, e.y, e.z, '#ffffff', 5, 5, 0.8, 0.3);
    Fx.g(e.x, e.y, e.z, e.r * 4.5, WHITE, 0.55);
    const gr = e.g && groups[e.g]; let wipe = false;
    if (gr) { gr.killed++; if (gr.killed === gr.n && gr.n >= 3 && !gr.lost) wipe = true; }
    if (this.onKill) this.onKill(e, src, info, wipe);
    if (S.D.revenge && e.z < -26 && src !== 'ult') EB.aim(e);
  },

  update(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      if (e.dead || e.gone) { if (e.gone && !e.dead) { const gr = e.g && groups[e.g]; if (gr) gr.lost++; } list.splice(i, 1); continue; }
      e.t += dt; if (e.flash > 0) e.flash -= dt; if (e.tink > 0) e.tink -= dt;
      if (e.part) continue;                       // ボスの的は ボスが動かす
      const pz = e.z;
      BEH[e.beh](e, dt);
      if (dt > 0) e.vzN = (e.z - pz) / dt;
      // 隊のいる面を通る瞬間に、ぶつかったか見る
      if (pz < 0 && e.z >= 0 && !e.hit) { e.hit = true; if (!(e.vis < 0.5) && Math.hypot(e.x - S.px, e.y - S.py) < e.r * 0.7 + C.HIT_R && this.onContact) this.onContact(e); }
      if (e.z > 3.5 && !(e.beh === 'behind' && e.st === 0)) e.gone = true;      // 通りすぎたら すぐ消す(カメラの前を ふさがない)
    }
    EB.update(dt);
  },

  draw(t) {
    for (const k in batches) { batches[k].begin(); hulls[k].begin(); }
    const px = S.px, py = S.py;
    for (const e of list) {
      if (e.part || e.dead || e.y < -3) continue;
      const b = batches[e.type], d = e.def, f = e.flash > 0 ? 2.2 : e.tink > 0 ? 1.6 : 1, sc = e.s / d.s;
      let sx = e.s, sy = e.s, rz = 0, rx = e.rx || 0;
      if (d.flap) { sx *= 0.65 + 0.4 * Math.abs(Math.sin(e.t * d.flap + e.ph)); rz = Math.sin(e.t * 5 + e.ph) * 0.15; }
      if (e.sq != null) { const q = 1 + 0.25 * (e.sq - 0.5); sy *= q; sx *= 2 - q; }
      if (e.grow != null) { sy *= Math.max(0.05, e.grow); }
      const tn = tint[e.type];
      if (e.vis != null && e.vis < 1) { const v = 0.35 + 0.65 * e.vis; sx *= v; sy *= v; }
      if (e.vis == null || e.vis > 0.3) { if (tn) b.add(e.x, e.y, e.z, sx, sy, e.s, e.ry, rx, rz, f * tn[0], f * tn[1], f * tn[2]); else b.add(e.x, e.y, e.z, sx, sy, e.s, e.ry, rx, rz, f, f, f); }
      // ふち: 遠いほど 太く(小さく見える時も 色で分かる)。印がついた敵は だいだい色
      const far = clamp(-e.z / 120, 0, 1), hk = 1.08 + far * 0.1, rc = e.marks > 0 ? OR2 : e.tink > 0 ? WHITE : d.rimC, pu = 1.15 + 0.2 * Math.sin(t * 7 + e.ph);
      hulls[e.type].add(e.x, e.y, e.z, sx * hk, sy * hk, e.s * hk, e.ry, rx, rz, rc[0] * pu, rc[1] * pu, rc[2] * pu);
      if (e.z > -130) Fx.g(e.x, e.y, e.z - 0.6, e.r * (3.6 + far * 2), d.colC, 0.32);
      // 光る目(正面を向いている時)
      if (d.eye && Math.abs(e.ry) < 0.4 && e.z > -110 && e.grow == null) { const ex = d.eye[0] * sx, ey = (d.eye[1] - d.off) * sy, ez = d.eye[2] * e.s + 0.15, es = 0.34 * e.s * (0.8 + 0.2 * Math.sin(t * 9 + e.ph)); Fx.g(e.x - ex, e.y + ey, e.z + ez, es, EYE, 1); Fx.g(e.x + ex, e.y + ey, e.z + ez, es, EYE, 1); }
      // たて(正面の弾を はじく): 青白い輪
      if (e.shield) { const k = e.tink > 0 ? 1.6 : 0.75; Fx.r(e.x, e.y, e.z + e.r * 0.9, e.r * 2.5, e.r * 2.5, SHC, k, t * 1.5); Fx.r(e.x, e.y, e.z + e.r * 0.9, e.r * 1.5, e.r * 1.5, SHC, k * 0.6, -t * 2); }
      if (e.y < 16 && e.z < 2) {
        Fx.sh(e.x, e.z, e.r * SHADOW_R, e.y);
        // 高さの線(空の敵が どの高さ・どの奥行きにいるか)
        if (e.y > e.r + 1.2 && e.z > -80) Fx.l(e.x, e.y - e.r, e.x, 0.15, e.z, 0.1, d.rimC, 0.22);
      }
      if (e.beh === 'bubble') Fx.r(e.x, e.y, e.z, e.r * 3, e.r * 3, [0.6, 0.9, 1], 0.5);
      // もうすぐ 隊のいる面を通る: 通る場所に ちぢむ輪(当たる所なら 赤)
      if (e.z < 0 && e.vzN > 8 && !e.hit) { const tt = -e.z / e.vzN; if (tt < 0.9) { const rr = e.r * 0.7 + C.HIT_R, hit = Math.hypot(e.x - px, e.y - py) < rr + 0.4, s2 = rr * 2 * (1 + tt * 1.4); Fx.r(e.x, e.y, 0, s2, s2, hit ? RED : d.rimC, (1 - tt * 0.8) * (hit ? 1.3 : 0.6)); if (hit) Fx.r(e.x, e.y, 0, rr * 2, rr * 2, RED, 0.9); } }
    }
    for (const k in batches) { batches[k].end(); hulls[k].end(); }
    EB.draw(t);
  },
};
const OR2 = [1.2, 0.7, 0.15];

// ---- 敵の弾: 大きく・明るく・ゆっくり。隊のいる面に着く前に、着く場所に 輪が ちぢむ
const BC = { aim: rgb('#ff5a9a'), ring: rgb('#ffb03a'), big: rgb('#c86aff') };
export const EB = {
  list: bullets, onHit: null, onGraze: null,
  init() { bulletB = new Batch(new THREE.IcosahedronGeometry(1, 1), bendy(new THREE.MeshBasicMaterial({ fog: false })), 80); },
  // (x,y,z) から、tt 秒後に 面の (tx,ty) へ着く弾
  fire(x, y, z, tx, ty, tt, o = {}) {
    if (bullets.length >= 78 || z > -8) return null;
    tt *= S.slowEB || 1;          // ルルが いると 敵の弾が おそい
    const b = Object.assign({ x, y, z, vx: (tx - x) / tt, vy: (ty - y) / tt, vz: -z / tt, r: 0.62, c: BC.aim, small: true, t: 0 }, o);
    bullets.push(b); return b;
  },
  // 隊を ねらって撃つ。動いている先を 少し読む(lead)。def.fan = 横に ならんだ弾の数
  aim(e, o = {}) {
    if (e.z > -14 || e.z < -125 || S.phase === 'clear' || S.phase === 'dead') return;
    const tt = (o.tt || S.D.tt * S.K.tt) * (0.6 + -e.z / 110), lead = (o.lead == null ? rnd(0.2, 0.9) : o.lead) * S.D.lead;
    const tx = clamp(S.px + (S.pvx || 0) * tt * lead + (o.dx || 0), -C.X, C.X), ty = clamp(S.py + (S.pvy || 0) * tt * lead + (o.dy || 0), C.Y0, S.yMax);
    const n = o.fan || e.fan || (e.def && e.def.fan) || 1, gap = o.gap || 2.3;
    const ob = o.b || (e.big ? { r: 1.25, c: BC.big, small: false } : undefined);
    for (let i = 0; i < n; i++) this.fire(e.x, e.y, e.z, tx + (i - (n - 1) / 2) * gap, ty, tt, ob);
    Sfx.play('shoot'); Fx.g(e.x, e.y, e.z + 1, 3, BC.aim, 1);
  },
  clear(fx) { if (fx) for (const b of bullets) Fx.burst(b.x, b.y, b.z, '#ffffff', 3, 4, 0.6, 0.3); bullets.length = 0; },
  update(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i], pz = b.z; b.t += dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * 0.5; }
      if (pz < 0 && b.z >= 0) {
        const d = Math.hypot(b.x - S.px, b.y - S.py);
        if (d < b.r + C.HIT_R) { if (this.onHit && this.onHit(b) !== false) { bullets.splice(i, 1); continue; } }
        else if (d < b.r + 1.5 && this.onGraze) this.onGraze(b);
      }
      if (b.z > 3) bullets.splice(i, 1);
    }
  },
  draw(t) {
    bulletB.begin();
    const px = S.px, py = S.py;
    for (const b of bullets) {
      const c = b.c, pu = 1 + 0.12 * Math.sin(t * 16 + b.t * 9);
      bulletB.add(b.x, b.y, b.z, b.r * pu, b.r * pu, b.r * pu, 0, 0, 0, c[0] * 0.85 + 0.2, c[1] * 0.85 + 0.2, c[2] * 0.85 + 0.2);
      Fx.g(b.x, b.y, b.z, b.r * 2.6, c, 0.45); Fx.g(b.x, b.y, b.z, b.r * 1.0, WHITE, 0.8);
      if (b.arrow) { const q = 0.05; Fx.l(b.x, b.y, b.x - b.vx * q * 2.2, b.y - b.vy * q * 2.2, b.z, 0.5, [1, 0.5, 0.3], 0.9); Fx.l(b.x, b.y, b.x - b.vx * q * 2.2, b.y - b.vy * q * 2.2, b.z, 0.18, WHITE, 1); }
      if (b.fire) for (let q = 1; q < 5; q++) Fx.g(b.x - b.vx * q * 0.035, b.y - b.vy * q * 0.035, b.z - b.vz * q * 0.035, b.r * (3 - q * 0.45), c, 0.8 - q * 0.15);
      Fx.sh(b.x, b.z, b.r * 2.4, b.y);
      if (b.z > -70 && b.y > 1) Fx.l(b.x, b.y - b.r, b.x, 0.15, b.z, 0.09, c, 0.3);          // 高さの線
      // 着く 1.2秒前から、着く場所に 輪(だんだん ちぢむ)。いまの場所に当たるなら 赤く・太く
      if (b.z < 0) {
        const tt = -b.z / b.vz;
        if (tt < 1.2) {
          const lx = b.x + b.vx * tt, ly = Math.max(b.r, b.y + b.vy * tt), rr = b.r + C.HIT_R, dd = Math.hypot(lx - px, ly - py), hit = dd < rr + 0.35, s = rr * 2 * (1 + tt * (hit ? 1.7 : 0.7)), k = 1 - tt * 0.7;
          // 当たらない弾の輪は 小さく うすく(近くに来る物だけ)。画面を 輪で うめない
          if (hit) Fx.r(lx, ly, 0, s, s, RED, k * 1.4); else if (dd < 5 && tt < 0.8) Fx.r(lx, ly, 0, s, s, c, k * 0.4);
          if (hit) Fx.r(lx, ly, 0, rr * 2, rr * 2, RED, 1);
          if (hit) Fx.g(lx, ly, 0, rr * 3, RED, 0.5 + 0.3 * Math.sin(t * 24));
        }
      }
    }
    bulletB.end();
  },
};
