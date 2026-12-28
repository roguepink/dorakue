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
export const DEFS = {
  purun: { src: 'purun', name: 'プルン', s: 3.0, r: 1.7, off: 0.44, hp: 70, score: 100, col: '#6ad0ff', max: 40 },
  basaky: { src: 'basaky', name: 'バサキー', s: 3.6, r: 1.75, off: 0, hp: 60, score: 120, col: '#b08aff', max: 30, flap: 12 },
  hanetori: { src: 'hanetori', name: 'ハネトリ', s: 3.3, r: 1.85, off: 0, hp: 130, score: 200, col: '#ffc04a', max: 16, flap: 9, fan: 3 },
  iwakoro: { src: 'iwakoro', name: 'イワコロ', s: 2.6, r: 2.3, off: 0, hp: 300, score: 500, col: '#b0a898', max: 8, hard: true },
};

const ease = (k) => 1 - (1 - k) * (1 - k);
// ---- 動き(e.t = 生まれてからの秒)。x0,y0 = 出た時の場所
export const BEH = {
  // 奥から まっすぐ来て 通りすぎる(ゆらゆら)
  come(e, dt) { e.z += (e.vz || 34) * dt; e.x = e.x0 + (e.ax || 0) * Math.sin(e.t * (e.fx || 1.5) + e.ph); e.y = e.y0 + (e.ay || 0) * Math.sin(e.t * (e.fy || 2) + e.ph * 1.3); },
  // 奥から来て zh で とどまり、撃って、つっこんで来る
  hover(e, dt) {
    if (e.st === 0) { const k = Math.min(1, e.t / 1.3); e.z = e.z0 + (e.zh - e.z0) * ease(k); if (k >= 1) { e.st = 1; e.ht = e.T || 5; e.sc = rnd(0.6, 1.4); } }
    else if (e.st === 1) { e.ht -= dt; e.sc -= dt; if (e.sc <= 0 && e.shoot !== false) { e.sc = (e.si || 2.4) / S.D.shoot; EB.aim(e); } if (e.ht <= 0) e.st = 2; }
    else { e.vz2 = (e.vz2 || 6) + 50 * dt; e.z += e.vz2 * dt; }
    e.x = e.x0 + (e.ax == null ? 1.2 : e.ax) * Math.sin(e.t * 1.3 + e.ph); e.y = e.y0 + (e.ay == null ? 0.7 : e.ay) * Math.sin(e.t * 1.9 + e.ph * 1.3);
  },
  // 横から入ってきて、同じ奥行きのまま 画面を横切る
  side(e, dt) {
    const T = e.T || 5; e.x = -e.dir * 24 + e.dir * 48 * (e.t / T); e.y = e.y0 + Math.sin(e.t * 2.2 + e.ph) * 0.9; e.z = e.zh + Math.sin(e.t * 0.8) * 3; e.ry = e.dir * 1.1;
    e.sc = (e.sc == null ? rnd(1.2, 2) : e.sc) - dt;
    if (e.sc <= 0 && Math.abs(e.x) < 10) { e.sc = (e.si || 1.6) / S.D.shoot; EB.aim(e); }
    if (e.t > T) e.gone = true;
  },
  // 後ろから追いこして 前へ出て、ふりむいて撃つ
  behind(e, dt) {
    if (e.st === 0) { const k = Math.min(1, e.t / 1.4), q = ease(k); e.z = 16 + (e.zh - 16) * q; e.x = e.x0 * (1.9 - 0.9 * q); e.y = e.y0 + 4 * (1 - q); e.ry = Math.PI * (1 - smooth((k - 0.7) / 0.3)); if (k >= 1) { e.st = 1; e.ht = e.T || 4.5; e.sc = rnd(0.5, 1.2); e.tb = e.t; } return; }
    const tt = e.t - e.tb;
    if (e.st === 1) { e.ht -= dt; e.sc -= dt; if (e.sc <= 0) { e.sc = (e.si || 2.2) / S.D.shoot; EB.aim(e); } if (e.ht <= 0) e.st = 2; }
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
  // ボスが呼ぶ子分: あわに入って ゆっくり来る
  bubble(e, dt) { e.z += (e.vz || 9) * dt; e.x = e.x0 + Math.sin(e.t * 1.2 + e.ph) * 0.8; e.y = e.y0 + Math.sin(e.t * 1.7 + e.ph) * 0.6; },
};

const list = [], bullets = [], batches = {}, groups = {};
let bulletB = null, gid = 1;
const SHADOW_R = 2.4;

export const Enemies = {
  list, DEFS,
  onKill: null, onContact: null, onDamage: null,

  init() {
    for (const k in DEFS) {
      const d = DEFS[k], src = RunEnemies.TYPES[d.src];
      const g = src.geo(); g.translate(0, -d.off, 0);
      batches[k] = new Batch(g, lam(), d.max);
    }
    EB.init();
  },
  reset() { list.length = 0; bullets.length = 0; for (const k in groups) delete groups[k]; },

  // グループ(ぜんぶ倒すと ぜんめつボーナス)。n 体ぶん 作ってから 同じ番号を spawn に渡す
  group() { const id = gid++; groups[id] = { n: 0, killed: 0, lost: 0 }; return id; },

  spawn(type, o = {}) {
    const d = DEFS[type]; if (!d) { console.warn('敵の名前が ちがいます:', type); return null; }
    if (list.length > 60) return null;
    const e = Object.assign({ type, def: d, x: 0, y: 5, z: -150, r: d.r, s: d.s, hp: d.hp * S.D.hp, t: 0, st: 0, ph: rnd(0, 6.28), beh: 'come', lockable: true, flash: 0, ry: 0, lockT: 0, marks: 0 }, o);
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
    if (e.def.hard && src === 'shot') dmg *= 0.5;           // かたい敵は ロックオンが よく効く
    e.hp -= dmg; e.flash = 0.12;
    if (e.hp <= 0) this.kill(e, src, info);
  },
  kill(e, src, info) {
    if (e.dead) return; e.dead = true;
    Fx.burst(e.x, e.y, e.z, e.def.col, 12, 9, 1.1 * e.r, 0.55); Fx.burst(e.x, e.y, e.z, '#ffffff', 5, 5, 0.8, 0.3);
    Fx.g(e.x, e.y, e.z, e.r * 6, WHITE, 1);
    const gr = e.g && groups[e.g]; let wipe = false;
    if (gr) { gr.killed++; if (gr.killed === gr.n && gr.n >= 3 && !gr.lost) wipe = true; }
    if (this.onKill) this.onKill(e, src, info, wipe);
    if (S.D.revenge && e.z < -26 && src !== 'ult') EB.aim(e);
  },

  update(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i];
      if (e.dead || e.gone) { if (e.gone && !e.dead) { const gr = e.g && groups[e.g]; if (gr) gr.lost++; } list.splice(i, 1); continue; }
      e.t += dt; if (e.flash > 0) e.flash -= dt;
      if (e.part) continue;                       // ボスの的は ボスが動かす
      const pz = e.z;
      BEH[e.beh](e, dt);
      // 隊のいる面を通る瞬間に、ぶつかったか見る
      if (pz < 0 && e.z >= 0 && !e.hit) { e.hit = true; if (Math.hypot(e.x - S.px, e.y - S.py) < e.r * 0.8 + C.HIT_R && this.onContact) this.onContact(e); }
      if (e.z > 8.5 && !(e.beh === 'behind' && e.st === 0)) e.gone = true;
    }
    EB.update(dt);
  },

  draw(t) {
    for (const k in batches) batches[k].begin();
    for (const e of list) {
      if (e.part || e.dead) continue;
      const b = batches[e.type], d = e.def, f = e.flash > 0 ? 2.2 : 1;
      let sx = e.s, sy = e.s, rz = 0, rx = e.rx || 0;
      if (d.flap) { sx *= 0.65 + 0.4 * Math.abs(Math.sin(e.t * d.flap + e.ph)); rz = Math.sin(e.t * 5 + e.ph) * 0.15; }
      if (e.sq != null) { const q = 1 + 0.25 * (e.sq - 0.5); sy *= q; sx *= 2 - q; }
      if (e.grow != null) { sy *= Math.max(0.05, e.grow); }
      b.add(e.x, e.y, e.z, sx, sy, e.s, e.ry, rx, rz, f, f, f);
      if (e.y < 16 && e.z < 2) Fx.sh(e.x, e.z, e.r * SHADOW_R, e.y);
      if (e.beh === 'bubble') Fx.r(e.x, e.y, e.z, e.r * 3, e.r * 3, [0.6, 0.9, 1], 0.5);
    }
    for (const k in batches) batches[k].end();
    EB.draw(t);
  },
};

// ---- 敵の弾: 大きく・明るく・ゆっくり。隊のいる面に着く前に、着く場所に 輪が ちぢむ
const BC = { aim: rgb('#ff5a9a'), ring: rgb('#ffb03a'), big: rgb('#c86aff') };
export const EB = {
  list: bullets, onHit: null, onGraze: null,
  init() { bulletB = new Batch(new THREE.IcosahedronGeometry(1, 1), bendy(new THREE.MeshBasicMaterial({ fog: false })), 80); },
  // (x,y,z) から、tt 秒後に 面の (tx,ty) へ着く弾
  fire(x, y, z, tx, ty, tt, o = {}) {
    if (bullets.length >= 78 || z > -8) return null;
    const b = Object.assign({ x, y, z, vx: (tx - x) / tt, vy: (ty - y) / tt, vz: -z / tt, r: 0.62, c: BC.aim, small: true, t: 0 }, o);
    bullets.push(b); return b;
  },
  // 隊を ねらって撃つ。動いている先を 少し読む(lead)。def.fan = 横に ならんだ弾の数
  aim(e, o = {}) {
    if (e.z > -14 || e.z < -125 || S.phase === 'clear' || S.phase === 'dead') return;
    const tt = (o.tt || S.D.tt) * (0.6 + -e.z / 110), lead = (o.lead == null ? rnd(0.2, 0.9) : o.lead) * S.D.lead;
    const tx = clamp(S.px + (S.pvx || 0) * tt * lead + (o.dx || 0), -C.X, C.X), ty = clamp(S.py + (S.pvy || 0) * tt * lead + (o.dy || 0), C.Y0, S.yMax);
    const n = o.fan || (e.def && e.def.fan) || 1, gap = o.gap || 2.3;
    for (let i = 0; i < n; i++) this.fire(e.x, e.y, e.z, tx + (i - (n - 1) / 2) * gap, ty, tt, o.b);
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
    for (const b of bullets) {
      const c = b.c, pu = 1 + 0.12 * Math.sin(t * 16 + b.t * 9);
      bulletB.add(b.x, b.y, b.z, b.r * pu, b.r * pu, b.r * pu, 0, 0, 0, c[0] * 0.85 + 0.2, c[1] * 0.85 + 0.2, c[2] * 0.85 + 0.2);
      Fx.g(b.x, b.y, b.z, b.r * 3.6, c, 0.55); Fx.g(b.x, b.y, b.z, b.r * 1.1, WHITE, 0.8);
      Fx.sh(b.x, b.z, b.r * 2.4, b.y);
      // 着く 1.1秒前から、着く場所に 輪(だんだん ちぢむ)
      if (b.z < 0) { const tt = -b.z / b.vz; if (tt < 1.1) { const s = (b.r + C.HIT_R) * 2 * (1 + tt * 1.7); Fx.r(b.x + b.vx * tt, b.y + b.vy * tt, 0, s, s, c, 1 - tt * 0.75); } }
    }
    bulletB.end();
  },
};
