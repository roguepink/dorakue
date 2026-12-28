// ボス・中ボス(シューティング版)。体の形は 走る版(js/bosses/*.js の build)を使い、動き・わざは 空を飛ぶ用に ここで決める。
//   ボスを足すときは BOSS_DEFS に1つ書く:
//     { name, src 走る版のボスの名前, hp, scale, r 体の半径, cy 体のまん中の高さ, baseY, hopH, shotMul 体に弾が当たった時の倍率,
//       weak(b) → 弱点の場所 [x,y,z](無ければ 体ぜんぶが的), attacks: [わざ…], kakusei: { at, attacks } }
//   わざは function*(b) { … yield 秒; } の形。中で下の A.〜(前ぶれつきの こうげきの部品)を使う。
import * as THREE from '../../vendor/three/build/three.module.js';
import { Engine, Batch } from '../engine.js';
import { BOSSES } from '../bosses/base.js';
import '../bosses/kingpurun.js';
import { C } from './cfg.js';
import { S, bendy, View } from './core.js';
import { Fx, rgb, WHITE } from './fx.js';
import { Enemies, EB } from './enemy.js';
import { Sfx } from '../sfx.js';
import { rnd, clamp, damp, smooth } from '../util.js';

const RED = [1, 0.25, 0.2], BLUE = [0.45, 0.8, 1], YEL = rgb('#ffb03a'), PUR = rgb('#c86aff');
const haz = [];           // 前ぶれつきの こうげき(水のかべ・のしかかり)
let slabB = null;

// ---- こうげきの部品(どれも 前ぶれ あり)
export const A = {
  say(b, text) { Fx.num(b.x, b.y + b.def.cy * 2 + 2, b.z, text, 'hurt'); Sfx.play('warn'); },
  // ねらって 扇の形に n 発
  fan(b, n, spread, o = {}) {
    const tt = (o.tt || S.D.tt) * 1.05;
    for (let i = 0; i < n; i++) { const k = n === 1 ? 0 : (i / (n - 1) - 0.5) * spread; EB.fire(b.x, b.y + b.def.cy, b.z + b.def.r, S.px + k, S.py + (o.dy || 0), tt, o.b); }
    Sfx.play('shoot'); Fx.g(b.x, b.y + b.def.cy, b.z + b.def.r, 6, RED, 1);
  },
  // 弾の輪: 隊のまわりを かこむ(まん中にいれば 当たらない)
  ring(b, n, R, o = {}) {
    const cx = clamp(S.px + (o.dx || 0), -C.X + 1, C.X - 1), cy = clamp(S.py + (o.dy || 0), C.Y0 + 1.5, C.Y1 - 1.5), tt = (o.tt || S.D.tt) * 1.15;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283; EB.fire(b.x, b.y + b.def.cy, b.z + b.def.r, cx + Math.cos(a) * R, cy + Math.sin(a) * R, tt, { c: YEL, r: 0.55 }); }
    haz.push({ kind: 'safe', x: cx, y: cy, t: tt, T: tt, r: R });
    Sfx.play('shoot');
  },
  // 水のかべ: 横(kind 'h' = 高さ c のまわりが あぶない)か たて('v' = 横の位置 c のまわりが あぶない)
  wall(b, kind, c, hw, T) { haz.push({ kind, c, hw, t: T, T, z0: b.z + b.def.r }); Sfx.play('wind'); },
  // のしかかり: 隊のいる所へ とんでくる(着く follow 秒前まで 追いかける。くるりん か 大きく動いて よける)
  slam(b, r, T, follow = 0.45) { const h = { kind: 'slam', x: S.px, y: S.py, r, t: T, T, follow, b }; haz.push(h); b.leap = h; Sfx.play('warn'); return h; },
  summon(b, type, n, o = {}) {
    for (let i = 0; i < n; i++) Enemies.spawn(type, Object.assign({ beh: 'bubble', x: (n === 1 ? 0 : -5.5 + 11 * i / (n - 1)), y: clamp(S.py + rnd(-1, 1), 2.5, 8), z: b.z + b.def.r * 0.6, vz: 6, g: o.g }, o));
    Sfx.play('puff');
  },
};

function* hop(b, n) { for (let i = 0; i < n; i++) { A.slam(b, b.def.slamR, 1.5); yield 2.3; } }
export const BOSS_DEFS = {
  ooPurun: {
    name: 'おおプルン', src: 'ooPurun', mid: true, hp: 10000, scale: 1.9, r: 4.0, cy: 3.3, baseY: 0.2, hopH: 3.2, shotMul: 1, slamR: 2.8, col: '#6ad0ff', score: 3000,
    attacks: [
      function* (b) { A.fan(b, 3, 3.2); yield 1.3; A.fan(b, 2, 2.4); yield 1.2; },
      function* (b) { A.say(b, 'のしかかり!'); yield* hop(b, 1); },
      function* (b) { A.wall(b, 'h', 1.6, 2.0, 1.9); S.tip && S.tip('うえへ よけよう!'); yield 2.4; },
      function* (b) { A.summon(b, 'purun', 4, { g: Enemies.group() }); yield 2.2; },
    ],
  },
  kingPurun: {
    name: 'キングプルン', src: 'kingPurun', hp: 32000, scale: 2.7, r: 5.4, cy: 4.75, baseY: -2.2, hopH: 1.0, coreR: 1.9, shotMul: 0.35, slamR: 3.3, col: '#6ad0ff', score: 10000,
    weak: (b) => [b.cx, b.cy2, b.z + 0.6],
    attacks: [
      function* (b) { A.fan(b, 5, 6); yield 1.1; A.fan(b, 4, 4.5); yield 1.2; },
      function* (b) { A.say(b, 'みずの かべ!'); A.wall(b, 'h', S.py, 1.7, 2.0); yield 2.5; },
      function* (b) { A.ring(b, 10, 2.5); yield 1.5; A.ring(b, 10, 2.5, { dx: rnd(-3, 3), dy: rnd(-2, 2) }); yield 2.4; },
      function* (b) { A.say(b, 'のしかかり!'); yield* hop(b, 2); },
      function* (b) { A.wall(b, 'v', S.px, 2.0, 2.0); yield 2.5; },
      function* (b) { A.say(b, 'こぶんを よぶ'); A.summon(b, 'purun', 6, { g: Enemies.group() }); S.tip && S.tip('「よこ」で まとめて ロックオン!'); yield 3.2; },
    ],
    // 体力が半分で かくせい: 王かんが とびまわる(弱点の場所が変わる)・新しいこうげき
    kakusei: {
      at: 0.5, tint: '#ff5a66', glow: [0.5, 0.04, 0.1],
      attacks: [
        function* (b) { A.say(b, 'じゅうじの かべ!'); A.wall(b, 'h', S.py, 1.5, 2.1); A.wall(b, 'v', S.px, 1.7, 2.1); yield 2.7; },
        function* (b) { for (let i = 0; i < 3; i++) { A.ring(b, 9, 2.4, { dx: rnd(-2.5, 2.5), dy: rnd(-1.5, 1.5), tt: S.D.tt * 0.9 }); yield 1.25; } yield 1.0; },
        function* (b) { A.fan(b, 7, 9); yield 0.8; A.fan(b, 6, 7, { dy: 1.5 }); yield 0.8; A.fan(b, 5, 6, { dy: -1.5 }); yield 1.2; },
        function* (b) { A.say(b, 'のしかかり!'); yield* hop(b, 3); },
        function* (b) { A.summon(b, 'purun', 6, { g: Enemies.group() }); A.fan(b, 3, 4); yield 3.0; },
      ],
    },
  },
};

export const Boss = {
  cur: null, haz,
  onDown: null, onHurt: null, onKakusei: null,

  init() { slabB = new Batch(new THREE.BoxGeometry(1, 1, 1), bendy(new THREE.MeshBasicMaterial({ color: 0x6ac8ff, transparent: true, opacity: 0.42, depthWrite: false, fog: false })), 6, { colors: false, order: 4 }); },
  reset() { if (this.cur) this.dispose(); haz.length = 0; },
  dispose() { const b = this.cur; if (!b) return; Engine.scene.remove(b.model.group); b.model.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); b.mat.dispose(); this.cur = null; },

  start(id, z = -24) {
    const def = BOSS_DEFS[id], src = BOSSES[def.src];
    const mat = bendy(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    const model = src.build(mat); Engine.scene.add(model.group);
    const hp = def.hp * S.D.hp;
    const b = this.cur = { id, def, mat, model, x: 0, y: def.baseY, z: def.mid ? -165 : z, zT: z, hp, maxHp: hp, t: 0, state: 'in', phase: 1, wait: 1.2, script: null, ai: 0, tx: 0, flash: 0, cx: 0, cy2: 0, orbit: 0, leap: null, life: 0 };
    // 的: 体(弱点が無いボスは 体が ロックオンの的)と、弱点
    b.body = Enemies.addTarget({ part: true, def, x: 0, y: 0, z: 0, r: def.r, lockable: !def.weak, multi: true, onDamage: (d, src2, info) => this.damage(b, d * (src2 === 'shot' ? def.shotMul : 1), src2, info, false) });
    if (def.weak) b.core = Enemies.addTarget({ part: true, def, x: 0, y: 0, z: 0, r: def.coreR || 1.5, lockable: true, multi: true, onDamage: (d, src2, info) => this.damage(b, d * (src2 === 'lock' ? 1.6 : 1.2), src2, info, true) });
    return b;
  },

  damage(b, d, src, info, weak) {
    if (b.state !== 'fight') return;
    b.hp -= d; if (src !== 'shot' || weak) b.flash = 0.1; S.dmgBoss = (S.dmgBoss || 0) + d;
    if (weak && src === 'lock' && info && info.i === 0) { Fx.num(b.cx, b.cy2 + 1.5, b.z, 'じゃくてん!', 'nice'); Sfx.play('weak'); }
    if (this.onHurt) this.onHurt(b, d, src, info);
    const K = b.def.kakusei;
    if (K && b.phase === 1 && b.hp < b.maxHp * K.at) { b.phase = 2; b.script = null; b.wait = 2.2; b.kt = 2.0; haz.length = 0; EB.clear(true); if (this.onKakusei) this.onKakusei(b); }
    if (b.hp <= 0) { b.hp = 0; b.state = 'dying'; b.t = 0; b.script = null; haz.length = 0; EB.clear(true); b.body.dead = true; if (b.core) b.core.dead = true; Engine.slow(0.3, 1.2); Fx.flash('#ffffff', 0.5, 300); }
  },

  update(dt) {
    const b = this.cur; if (!b) return;
    const def = b.def; b.t += dt; b.life += dt; if (b.flash > 0) b.flash -= dt;
    const hopQ = Math.abs(Math.sin(b.life * (b.phase === 2 ? 2.6 : 2.0)));
    if (b.state === 'in') {
      if (def.mid) { b.z = damp(b.z, b.zT, 2.2, dt); b.y = def.baseY + hopQ * def.hopH; if (b.z > b.zT - 2) { b.state = 'fight'; } }
      else { const k = Math.min(1, b.t / 1.8); b.y = -9 + (def.baseY + 9) * smooth(k); if (Math.random() < dt * 30) Fx.spark(b.x + rnd(-4, 4), 0.4, b.z + rnd(-3, 3), '#dff6ff', 1.4, 0.6, rnd(-3, 3), rnd(6, 14), 9); if (k >= 1) { b.state = 'fight'; Engine.shake(0.8); Sfx.play('slam'); Fx.wave(b.x, b.z, 2, 16, 0.7, '#dff6ff'); } }
    } else if (b.state === 'fight') {
      if (b.kt > 0) { b.kt -= dt; if (Math.random() < dt * 30) Fx.burst(b.x + rnd(-3, 3), b.y + rnd(0, 6), b.z + 2, '#ff8ab8', 2, 8, 1.2, 0.5); }
      // ふだんは はねながら 左右に動く。のしかかり の間は 隊へ とぶ
      const lp = b.leap;
      if (lp && lp.t > 0) {
        const k = 1 - lp.t / lp.T, q = smooth(Math.max(0, (k - 0.45) / 0.55));
        b.x = damp(b.x, lp.x, 3, dt); b.y = def.baseY + Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5) * 9 * (1 - q) + (lp.y - def.cy) * q; b.z = b.zT + (2 - b.zT) * q * q;
      } else {
        if (lp) { b.leap = null; b.back = 0.8; }
        if (b.back > 0) { b.back -= dt; b.z = damp(b.z, b.zT, 4, dt); b.y = damp(b.y, def.baseY + 3, 4, dt); }
        else {
          const prev = b.y; b.z = damp(b.z, b.zT, 3, dt);
          b.tx = Math.sin(b.life * 0.45) * 5 + Math.sin(b.life * 1.1) * 1.5; b.x = damp(b.x, b.tx, 1.5, dt); b.y = def.baseY + hopQ * def.hopH;
          if (prev > def.baseY + 0.25 && b.y <= def.baseY + 0.25) { Fx.wave(b.x, b.z, 1, def.r * 3.2, 0.5, '#dff6ff'); if (!def.mid) for (let i = 0; i < 6; i++) Fx.spark(b.x + rnd(-3, 3), 0.4, b.z + rnd(-2, 2), '#dff6ff', 1.2, 0.5, rnd(-4, 4), rnd(5, 10), 12); }
        }
      }
      b.wait -= dt * (b.phase === 2 ? 1.15 : 1);
      let guard = 0;
      while (b.wait <= 0 && guard++ < 10 && b.state === 'fight') {
        if (!b.script) { const list = b.phase === 2 ? def.kakusei.attacks : def.attacks; b.script = list[b.ai++ % list.length](b); }
        const r = b.script.next();
        if (r.done) { b.script = null; b.wait += def.mid ? 0.9 : 0.6; } else b.wait += r.value || 0;
      }
      if (def.mid && b.life > 45) { b.state = 'flee'; b.t = 0; b.body.dead = true; haz.length = 0; }
    } else if (b.state === 'dying') {
      if (Math.random() < dt * 16) { Fx.burst(b.x + rnd(-def.r, def.r), b.y + rnd(0, def.r * 2), b.z + rnd(-1, 2), def.col, 8, 9, 1.4, 0.6); Sfx.play('kill'); }
      if (b.t > (def.mid ? 0.9 : 1.8)) {
        Fx.flash('#ffffff', 0.75, 500); Engine.shake(1.2); Sfx.play(def.mid ? 'bigkill' : 'bossdown');
        for (let i = 0; i < 5; i++) Fx.burst(b.x + rnd(-3, 3), b.y + rnd(1, 6), b.z, ['#ffffff', def.col, '#ffe06a'][i % 3], 12, 16, 2.2, 0.9);
        const cb = this.onDown; const bb = b; this.dispose(); if (cb) cb(bb, true);
        return;
      }
    } else if (b.state === 'flee') { b.z -= 60 * dt; b.y = def.baseY + hopQ * def.hopH; if (b.t > 2) { const cb = this.onDown; const bb = b; this.dispose(); if (cb) cb(bb, false); return; } }

    // 王かん(弱点)の場所。かくせい後は 体のまわりを 回る
    const sc = def.scale, sq = 1 + 0.06 * Math.sin(b.life * 5) + (b.leap ? 0.1 : 0);
    b.sq = sq;
    if (b.phase === 2) b.orbit = damp(b.orbit, 1, 1.5, dt);
    const oa = b.life * 1.25;
    b.cx = b.x + Math.cos(oa) * 5.6 * b.orbit; b.cy2 = b.y + (3.4 * sq + 0.4) * sc * (1 - b.orbit) + (def.cy + 1.6 + Math.sin(oa) * 3.2) * b.orbit;
    b.body.x = b.x; b.body.y = b.y + def.cy; b.body.z = b.z;
    if (b.core) { const w = def.weak(b); b.core.x = w[0]; b.core.y = w[1]; b.core.z = w[2]; }

    // ---- 前ぶれつきの こうげき
    for (let i = haz.length - 1; i >= 0; i--) {
      const h = haz[i]; h.t -= dt;
      if (h.kind === 'slam' && h.t > h.follow) { h.x = damp(h.x, S.px, 6, dt); h.y = damp(h.y, S.py, 6, dt); }
      if (h.t <= 0) {
        if (h.kind === 'h' && Math.abs(S.py - h.c) < h.hw + C.HIT_R * 0.5) this.hit('wall');
        else if (h.kind === 'v' && Math.abs(S.px - h.c) < h.hw + C.HIT_R * 0.5) this.hit('wall');
        else if (h.kind === 'slam') { if (Math.hypot(S.px - h.x, S.py - h.y) < h.r + C.HIT_R * 0.5) this.hit('slam'); Engine.shake(0.9); Sfx.play('slam'); Fx.g(h.x, h.y, 0, h.r * 5, WHITE, 0.8); }
        if (h.kind === 'h' || h.kind === 'v') Sfx.play('splash');
        haz.splice(i, 1);
      }
    }
  },
  hit(src) { if (this.onHit) this.onHit(src); },

  draw(t) {
    slabB.begin();
    const b = this.cur;
    if (b) {
      const def = b.def, g = b.model.group, sc = def.scale * (b.state === 'dying' ? 1 - 0.2 * Math.min(1, b.t) : 1), sq = b.sq || 1;
      g.position.set(b.x, b.y, b.z); g.scale.setScalar(sc);
      g.rotation.z = b.state === 'dying' ? Math.sin(b.t * 40) * 0.08 : 0;
      b.model.body.scale.set(2 - sq, sq, 2 - sq);
      if (b.model.crown) { const c = b.model.crown; c.position.set((b.cx - b.x) / sc, (b.cy2 - b.y) / sc - 0.4, b.orbit * 2.4); c.rotation.y = b.orbit * b.life * 3; c.scale.setScalar(1 + b.orbit * 0.5); }
      const f = b.flash > 0 ? 0.16 : (b.kt > 0 ? 0.3 + 0.3 * Math.sin(t * 30) : 0), gl = b.phase === 2 && def.kakusei.glow ? def.kakusei.glow : [0, 0, 0];
      b.mat.emissive.setRGB(f + gl[0], f * 0.6 + gl[1], f * 0.6 + gl[2]);
      if (b.phase === 2 && def.kakusei.tint) b.mat.color.set(def.kakusei.tint);
      Fx.shadow.add(b.x, 0.08, b.z, def.r * 2.8 / (1 + (b.y - def.baseY) * 0.08), 1, def.r * 2.8 / (1 + (b.y - def.baseY) * 0.08));
      if (b.core && b.state === 'fight') { Fx.g(b.core.x, b.core.y, b.core.z + 1, 5 + Math.sin(t * 9) * 1.2, [1, 0.85, 0.3], 0.8); Fx.hr(b.core.x, b.core.y, b.core.z + 1, 3.6, 3.6, [1, 0.9, 0.4], 0.5 + 0.3 * Math.sin(t * 9), t); }
    }
    for (const h of haz) {
      const k = 1 - h.t / h.T, a = 0.35 + 0.65 * k, bl = 0.75 + 0.25 * Math.sin(t * 22);
      if (h.kind === 'h') {
        const y0 = Math.max(0.1, h.c - h.hw), y1 = h.c + h.hw, z = h.z0 * (1 - k);
        slabB.add(0, (y0 + y1) / 2, z, 34, y1 - y0, 1.6); Fx.l(-17, y0, 17, y0, z + 0.9, 0.25, WHITE, 0.9); Fx.l(-17, y1, 17, y1, z + 0.9, 0.25, WHITE, 0.9);
        Fx.box(-9, y0, 9, y1, 0, 0.22, RED, a * bl);
        for (let x = -6; x <= 6; x += 3) { Fx.l(x, y1 + 0.3, x, y1 + 1.3, 0, 0.14, BLUE, a); Fx.l(x - 0.4, y1 + 0.9, x, y1 + 1.3, 0, 0.14, BLUE, a); Fx.l(x + 0.4, y1 + 0.9, x, y1 + 1.3, 0, 0.14, BLUE, a); }
      } else if (h.kind === 'v') {
        const x0 = h.c - h.hw, x1 = h.c + h.hw, z = h.z0 * (1 - k);
        slabB.add(h.c, 8, z, x1 - x0, 16, 1.6); Fx.l(x0, 0, x0, 16, z + 0.9, 0.25, WHITE, 0.9); Fx.l(x1, 0, x1, 16, z + 0.9, 0.25, WHITE, 0.9);
        Fx.box(x0, 0.2, x1, 12, 0, 0.22, RED, a * bl);
      } else if (h.kind === 'slam') {
        const s = h.r * 2; Fx.hr(h.x, h.y, 0, s, s, RED, a * bl); Fx.hr(h.x, h.y, 0, s * (1 + h.t / h.T * 1.6), s * (1 + h.t / h.T * 1.6), RED, 0.6);
        Fx.l(h.x - h.r * 0.7, h.y - h.r * 0.7, h.x + h.r * 0.7, h.y + h.r * 0.7, 0, 0.2, RED, a * 0.7); Fx.l(h.x - h.r * 0.7, h.y + h.r * 0.7, h.x + h.r * 0.7, h.y - h.r * 0.7, 0, 0.2, RED, a * 0.7);
      } else if (h.kind === 'safe') { const s = h.r * 2 - 1.0; Fx.r(h.x, h.y, 0, s, s, [0.4, 1, 0.6], 0.5 * a); Fx.g(h.x, h.y, 0, 1.2, [0.4, 1, 0.6], a); }
    }
    slabB.end();
  },
};
