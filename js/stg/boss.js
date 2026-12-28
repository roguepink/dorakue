// ボス・中ボス(シューティング版)。体の形は 走る版(js/bosses/*.js の build)を使い、動き・わざは 空を飛ぶ用に ここで決める。
//   ボスを足すときは BOSS_DEFS に1つ書く:
//     { name, src 走る版のボスの名前, hp, scale, r 体の半径, cy 体のまん中の高さ, baseY, hopH, shotMul 体に弾が当たった時の倍率,
//       weak(b) → 弱点の場所 [x,y,z](無ければ 体ぜんぶが的), attacks: [わざ…], kakusei: { at, attacks } }
//   わざは function*(b) { … yield 秒; } の形。中で下の A.〜(前ぶれつきの こうげきの部品)を使う。
//   ボス戦の間も 景色は流れつづける: ボスは 川の上を にげ、隊が 追いかける(b.x, b.y, b.z は 隊から見た場所)。
//   前ぶれ → よけ方 は いつも同じ: 横の かべ = 上か下へ / たての かべ = 左右へ / なみの輪 = まん中を くぐる / 回りこみ = 反対がわへ → 下へ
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

const RED = [1, 0.25, 0.2], BLUE = [0.45, 0.8, 1], GREEN = [0.4, 1, 0.6], GOLD = [1, 0.85, 0.3], FOAM = [0.85, 0.97, 1];
const haz = [];           // 前ぶれつきの こうげき(水のかべ・なみの輪・のしかかり・回りこみ)
let slabB = null;

// ---- こうげきの部品(どれも 前ぶれ あり)
export const A = {
  say(b, text) { Fx.numAt(Engine.w / 2, Engine.h * 0.25, text, 'hurt'); Sfx.play('warn'); },
  // ねらって 扇の形に n 発(大きな玉。数は少なく)
  fan(b, n, spread, o = {}) {
    if (b.z > -12) return;
    const tt = (o.tt || S.D.tt) * 1.1;
    for (let i = 0; i < n; i++) { const k = n === 1 ? 0 : (i / (n - 1) - 0.5) * spread; EB.fire(b.x, b.y + b.def.cy, b.z + b.def.r, S.px + k, S.py + (o.dy || 0), tt, o.b); }
    Sfx.play('shoot'); Fx.g(b.x, b.y + b.def.cy, b.z + b.def.r, 6, RED, 1);
  },
  // 水のかべ: 横(kind 'h' = 高さ c のまわりが あぶない → 上か下へ)か たて('v' = 横の位置 c のまわりが あぶない → 左右へ)
  wall(b, kind, c, hw, T, o) { haz.push(Object.assign({ kind, c, hw, t: T, T, z0: b.z + b.def.r }, o || {})); Sfx.play('wind'); },
  // なみの輪: 輪の まん中(x, y・半径 r)だけ 安全。まん中を くぐる
  hole(b, x, y, r, T) { haz.push({ kind: 'hole', x: clamp(x, -C.X + r, C.X - r), y: clamp(y, C.Y0 + r * 0.7, S.yMax - r * 0.7), r, t: T, T, z0: b.z + b.def.r }); Sfx.play('wind'); },
  // のしかかり: 隊のいる所へ とんでくる(着く follow 秒前まで 追いかける。くるりん か 大きく動いて よける)
  slam(b, r, T, follow = 0.45) { const h = { kind: 'slam', x: S.px, y: S.py, r, t: T, T, follow, b }; haz.push(h); b.leap = h; Sfx.play('warn'); return h; },
  // 回りこみ: 横を すりぬけて うしろへ回り、頭の上を とびこえて 前へ もどる(よこ → うしろ → 上 と 3D で来る)
  pass(b) {
    const side = S.px > 0.5 ? 1 : S.px < -0.5 ? -1 : (Math.random() < 0.5 ? 1 : -1);      // 隊のいる がわを 通る(反対がわへ にげる)
    b.pass = { t: 0, side, x0: b.x, z0: b.z, st: 0 };
    haz.push({ kind: 'v', c: side * 10.5, hw: 7.6, t: 1.42, T: 1.42, silent: true, src: 'pass' });
    Sfx.play('warn');
  },
  summon(b, type, n, o = {}) {
    for (let i = 0; i < n; i++) Enemies.spawn(type, Object.assign({ beh: 'bubble', s: 3.0, r: 1.6, hp: 34, x: (n === 1 ? 0 : -5.5 + 11 * i / (n - 1)), y: clamp(S.py + rnd(-1, 1), 2.5, 8), z: b.z + b.def.r * 0.6, vz: 7, g: o.g }, o));
    Sfx.play('puff');
  },
};

function* hop(b, n) { for (let i = 0; i < n; i++) { A.slam(b, b.def.slamR, 1.5); yield 2.3; } }
const off = (a) => (Math.random() < 0.5 ? -1 : 1) * a;
export const BOSS_DEFS = {
  ooPurun: {
    name: 'おおプルン', src: 'ooPurun', mid: true, hp: 9000, scale: 1.9, r: 4.0, cy: 3.3, baseY: 0.2, hopH: 3.2, shotMul: 1, slamR: 2.8, col: '#6ad0ff', score: 3000, z: -24,
    attacks: [
      function* (b) { A.fan(b, 3, 4.6); yield 1.8; },
      function* (b) { A.say(b, 'のしかかり!'); yield* hop(b, 1); },
      function* (b) { A.say(b, 'みずの かべ! うえか したへ'); A.wall(b, 'h', S.py, 1.6, 2.0); yield 2.6; },
      function* (b) { A.summon(b, 'purun', 5, { g: Enemies.group() }); S.tip && S.tip('こぶんは <b>ロックオン</b>で まとめて!'); yield 2.6; },
    ],
  },
  kingPurun: {
    name: 'キングプルン', src: 'kingPurun', hp: 27000, scale: 2.7, r: 5.4, cy: 4.75, baseY: -2.2, hopH: 1.4, coreR: 1.9, shotMul: 0.35, slamR: 3.3, col: '#6ad0ff', score: 10000, z: -27, sway: 6,
    intro: 'にげるぞ! おいかけろ!', tip: 'きんいろの <b>おうかん</b>に ねらいを かさねよう', kakuseiText: 'おうかんが とびまわる!',
    weak: (b) => [b.cx, b.cy2, b.z + 0.6],
    attacks: [
      function* (b) { A.fan(b, 3, 5); yield 1.6; },
      function* (b) { A.say(b, 'みずの かべ! うえか したへ'); A.wall(b, 'h', S.py, 1.7, 2.0); yield 2.7; },
      function* (b) { A.say(b, 'なみの わ! まんなかを くぐれ'); A.hole(b, S.px + off(3.4), S.py + off(1.8), 2.3, 2.3); yield 2.9; },
      function* (b) { A.say(b, 'まわりこむぞ!'); A.pass(b); yield 4.3; },
      function* (b) { A.say(b, 'たての かべ! よこへ'); A.wall(b, 'v', S.px, 2.0, 2.0); yield 2.7; },
      function* (b) { A.say(b, 'のしかかり!'); yield* hop(b, 1); },
      function* (b) { A.say(b, 'こぶんを よぶ'); A.summon(b, 'purun', 6, { g: Enemies.group() }); S.tip && S.tip('「よこ」で まとめて <b>ロックオン</b>!'); yield 3.4; },
    ],
    // 体力が半分で かくせい: 王かんが とびまわる(弱点の場所が変わる)・新しいこうげき
    kakusei: {
      at: 0.5, tint: '#ff5a66', glow: [0.5, 0.04, 0.1],
      attacks: [
        function* (b) { A.say(b, 'じゅうじの かべ! すみへ'); A.wall(b, 'h', S.py, 1.5, 2.2); A.wall(b, 'v', S.px, 1.7, 2.2); yield 2.9; },
        function* (b) { A.say(b, 'なみの わ! 2れんぞく'); A.hole(b, S.px + off(3.2), S.py + off(1.6), 2.2, 2.1); yield 1.5; A.hole(b, S.px + off(3.6), S.py + off(1.8), 2.2, 2.1); yield 2.7; },
        function* (b) { A.say(b, 'まわりこむぞ!'); A.pass(b); yield 4.3; A.fan(b, 5, 8); yield 1.4; },
        function* (b) { A.say(b, 'のしかかり!'); yield* hop(b, 2); },
        function* (b) { A.summon(b, 'purun', 6, { g: Enemies.group() }); yield 1.2; A.fan(b, 3, 5); yield 2.2; },
      ],
    },
  },
};

export const Boss = {
  cur: null, haz,
  onDown: null, onHurt: null, onKakusei: null,

  init() { slabB = new Batch(new THREE.BoxGeometry(1, 1, 1), bendy(new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.42, depthWrite: false, fog: false })), 6, { colors: false, order: 4 }); },
  reset() { if (this.cur) this.dispose(); haz.length = 0; },
  dispose() { const b = this.cur; if (!b) return; Engine.scene.remove(b.model.group); b.model.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); b.mat.dispose(); this.cur = null; },

  start(id) {
    const def = BOSS_DEFS[id], src = BOSSES[def.src], z = def.z || -26;
    const mat = bendy(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    const model = src.build(mat); Engine.scene.add(model.group);
    const hp = def.hp * S.D.hp;
    const b = this.cur = { id, def, mat, model, x: 0, y: def.baseY, z: def.mid ? -165 : z - 8, zT: z, hp, maxHp: hp, t: 0, state: 'in', phase: 1, wait: 1.2, script: null, ai: 0, tx: 0, flash: 0, cx: 0, cy2: 0, orbit: 0, leap: null, pass: null, life: 0, ry: 0, splT: 0 };
    // 的: 体(弱点が無いボスは 体が ロックオンの的)と、弱点。mm = つけられる印の数(いくつでも)
    b.body = Enemies.addTarget({ part: true, def, x: 0, y: 0, z: 0, r: def.r, lockable: !def.weak, mm: 99, onDamage: (d, src2, info) => this.damage(b, d * (src2 === 'shot' ? def.shotMul : 1), src2, info, false) });
    if (def.weak) b.core = Enemies.addTarget({ part: true, def, x: 0, y: 0, z: 0, r: def.coreR || 1.5, lockable: true, mm: 99, onDamage: (d, src2, info) => this.damage(b, d * (src2 === 'lock' ? 1.6 : 1.2), src2, info, true) });
    return b;
  },

  damage(b, d, src, info, weak) {
    if (b.state !== 'fight') return;
    b.hp -= d; if (src !== 'shot' || weak) b.flash = 0.1; S.dmgBoss = (S.dmgBoss || 0) + d;
    if (weak && src === 'lock' && info && info.i === 0) { Fx.num(b.cx, b.cy2 + 1.5, b.z, 'じゃくてん!', 'nice'); Sfx.play('weak'); }
    if (this.onHurt) this.onHurt(b, d, src, info);
    const K = b.def.kakusei;
    if (K && b.phase === 1 && b.hp < b.maxHp * K.at) { b.phase = 2; b.script = null; b.wait = 2.2; b.kt = 2.0; if (!b.pass) haz.length = 0; EB.clear(true); if (this.onKakusei) this.onKakusei(b); }
    if (b.hp <= 0) { b.hp = 0; b.state = 'dying'; b.t = 0; b.script = null; b.pass = null; haz.length = 0; EB.clear(true); b.body.dead = true; if (b.core) b.core.dead = true; Engine.slow(0.3, 1.2); Fx.flash('#ffffff', 0.5, 300); }
  },

  // にげながら はねる時の 水しぶき(うしろへ流れていく)
  splash(b, big) {
    Fx.wave(b.x, b.z, 1, b.def.r * (big ? 4.4 : 3.0), big ? 0.8 : 0.5, '#dff6ff');
    for (let i = 0; i < (big ? 14 : 6); i++) Fx.spark(b.x + rnd(-3.5, 3.5), 0.4, b.z + rnd(-2, 2), '#dff6ff', big ? 1.6 : 1.2, 0.55, rnd(-5, 5), rnd(5, big ? 15 : 10), 14);
  },

  update(dt) {
    const b = this.cur; if (!b) return;
    const def = b.def; b.t += dt; b.life += dt; if (b.flash > 0) b.flash -= dt;
    const hopQ = Math.abs(Math.sin(b.life * (b.phase === 2 ? 2.8 : 2.2)));
    let ryTo = 0;
    if (b.state === 'in') {
      if (def.mid) { b.z = damp(b.z, b.zT, 2.2, dt); b.y = def.baseY + hopQ * def.hopH; if (b.z > b.zT - 2) { b.state = 'fight'; } }
      else { const k = Math.min(1, b.t / 1.8); b.y = -9 + (def.baseY + 9) * smooth(k); b.z = damp(b.z, b.zT, 1.5, dt); if (Math.random() < dt * 30) Fx.spark(b.x + rnd(-4, 4), 0.4, b.z + rnd(-3, 3), '#dff6ff', 1.4, 0.6, rnd(-3, 3), rnd(6, 14), 9); if (k >= 1) { b.state = 'fight'; Engine.shake(0.8); Sfx.play('slam'); this.splash(b, true); } }
    } else if (b.state === 'fight') {
      if (b.kt > 0) { b.kt -= dt; if (Math.random() < dt * 30) Fx.burst(b.x + rnd(-3, 3), b.y + rnd(0, 6), b.z + 2, '#ff8ab8', 2, 8, 1.2, 0.5); }
      const lp = b.leap, ps = b.pass;
      if (ps) {
        // ---- 回りこみ: ①横へ寄る ②横を すりぬけて うしろへ ③頭の上を とびこえて 前へ ④ざぶん
        ps.t += dt; const t = ps.t, sx = ps.side * 11;
        if (t < 0.7) { const q = smooth(t / 0.7); b.x = ps.x0 + (sx - ps.x0) * q; b.z = ps.z0; b.y = def.baseY + hopQ * def.hopH; }
        else if (t < 1.7) { const q = t - 0.7; b.x = sx; b.z = ps.z0 + (24 - ps.z0) * q * q; b.y = def.baseY + 0.6; if (Math.random() < dt * 40) Fx.spark(b.x + rnd(-3, 3), 0.4, b.z + rnd(-2, 2), '#dff6ff', 1.3, 0.5, rnd(-4, 4), rnd(5, 11), 20); }
        else if (t < 2.5) {
          b.x = sx; b.z = 24; b.y = def.baseY;
          if (ps.st === 0) { ps.st = 1; A.say(b, 'うしろから くるぞ! したへ'); haz.push({ kind: 'h', c: 10.2, hw: 5.0, t: 1.28, T: 1.28, silent: true, src: 'pass' }); }
        } else if (t < 3.5) { const q = t - 2.5; b.z = 24 + (b.zT - 24) * q; b.x = sx * (1 - smooth(q)); b.y = def.baseY + 4.5 + 6.5 * Math.sin(Math.min(1, q * 1.15) * Math.PI); ryTo = Math.PI; }
        else { b.pass = null; b.y = def.baseY; Engine.shake(0.8); Sfx.play('slam'); this.splash(b, true); }
        if (t >= 0.7 && t < 1.7) ryTo = 0;
      } else if (lp && lp.t > 0) {
        const k = 1 - lp.t / lp.T, q = smooth(Math.max(0, (k - 0.45) / 0.55));
        b.x = damp(b.x, lp.x, 3, dt); b.y = def.baseY + Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5) * 9 * (1 - q) + (lp.y - def.cy) * q; b.z = b.zT + (2 - b.zT) * q * q;
      } else {
        if (lp) { b.leap = null; b.back = 0.8; }
        if (b.back > 0) { b.back -= dt; b.z = damp(b.z, b.zT, 4, dt); b.y = damp(b.y, def.baseY + 3, 4, dt); }
        else {
          // ふだん: 川の上を はねて にげる(遠ざかったり 近づいたり・左右に ゆれる)
          const prev = b.y, zz = b.zT - (def.sway || 0) * (0.5 + 0.5 * Math.sin(b.life * 0.5));
          b.z = damp(b.z, zz, 2.2, dt);
          b.tx = Math.sin(b.life * 0.45) * 5 + Math.sin(b.life * 1.1) * 1.5; b.x = damp(b.x, b.tx, 1.5, dt); b.y = def.baseY + hopQ * def.hopH;
          if (prev > def.baseY + 0.25 && b.y <= def.baseY + 0.25) this.splash(b, false);
        }
      }
      b.wait -= dt * (b.phase === 2 ? 1.15 : 1);
      let guard = 0;
      while (b.wait <= 0 && guard++ < 10 && b.state === 'fight') {
        if (!b.script) { const list = b.phase === 2 ? def.kakusei.attacks : def.attacks; b.script = list[b.ai++ % list.length](b); }
        const r = b.script.next();
        if (r.done) { b.script = null; b.wait += def.mid ? 0.9 : 0.7; } else b.wait += r.value || 0;
      }
      if (def.mid && b.life > 45) { b.state = 'flee'; b.t = 0; b.body.dead = true; haz.length = 0; }
    } else if (b.state === 'dying') {
      if (Math.random() < dt * 16) { Fx.burst(b.x + rnd(-def.r, def.r), b.y + rnd(0, def.r * 2), b.z + rnd(-1, 2), def.col, 8, 9, 1.4, 0.6); Sfx.play('kill'); }
      b.z = damp(b.z, b.zT, 2, dt); b.y = damp(b.y, def.baseY, 3, dt);
      if (b.t > (def.mid ? 0.9 : 1.8)) {
        Fx.flash('#ffffff', 0.75, 500); Engine.shake(1.2); Sfx.play(def.mid ? 'bigkill' : 'bossdown');
        for (let i = 0; i < 5; i++) Fx.burst(b.x + rnd(-3, 3), b.y + rnd(1, 6), b.z, ['#ffffff', def.col, '#ffe06a'][i % 3], 12, 16, 2.2, 0.9);
        const cb = this.onDown; const bb = b; this.dispose(); if (cb) cb(bb, true);
        return;
      }
    } else if (b.state === 'flee') { b.z -= 60 * dt; b.y = def.baseY + hopQ * def.hopH; if (b.t > 2) { const cb = this.onDown; const bb = b; this.dispose(); if (cb) cb(bb, false); return; } }
    b.ry = damp(b.ry, ryTo, 7, dt);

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
        if (h.kind === 'h' && Math.abs(S.py - h.c) < h.hw + C.HIT_R * 0.5) this.hit(h.src || 'wall');
        else if (h.kind === 'v' && Math.abs(S.px - h.c) < h.hw + C.HIT_R * 0.5) this.hit(h.src || 'wall');
        else if (h.kind === 'hole') { if (Math.hypot(S.px - h.x, S.py - h.y) > h.r) this.hit('hole'); else if (S.onHole) S.onHole(h); }
        else if (h.kind === 'slam') { if (Math.hypot(S.px - h.x, S.py - h.y) < h.r + C.HIT_R * 0.5) this.hit('slam'); Engine.shake(0.9); Sfx.play('slam'); Fx.g(h.x, h.y, 0, h.r * 5, WHITE, 0.8); }
        if (h.kind !== 'slam' && !h.silent) Sfx.play('splash');
        if (h.silent) { Engine.shake(0.6); Sfx.play('whoosh'); }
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
      g.position.set(b.x, b.y, b.z); g.scale.setScalar(sc); g.rotation.y = b.ry;
      g.rotation.z = b.state === 'dying' ? Math.sin(b.t * 40) * 0.08 : 0;
      b.model.body.scale.set(2 - sq, sq, 2 - sq);
      if (b.model.crown) { const c = b.model.crown; c.position.set((b.cx - b.x) / sc, (b.cy2 - b.y) / sc - 0.4, b.orbit * 2.4); c.rotation.y = b.orbit * b.life * 3; c.scale.setScalar(1 + b.orbit * 0.5); }
      const f = b.flash > 0 ? 0.16 : (b.kt > 0 ? 0.3 + 0.3 * Math.sin(t * 30) : 0), gl = b.phase === 2 && def.kakusei.glow ? def.kakusei.glow : [0, 0, 0];
      b.mat.emissive.setRGB(f + gl[0], f * 0.6 + gl[1], f * 0.6 + gl[2]);
      if (b.phase === 2 && def.kakusei.tint) b.mat.color.set(def.kakusei.tint);
      if (b.z < 20) Fx.shadow.add(b.x, 0.08, b.z, def.r * 2.8 / (1 + (b.y - def.baseY) * 0.05), 1, def.r * 2.8 / (1 + (b.y - def.baseY) * 0.05));
      // 弱点(王かん): 金色の光・輪・上にのびる光のすじ(遠くからでも 分かる)
      if (b.core && b.state === 'fight' && b.z < -4) {
        const pu = Math.sin(t * 9);
        Fx.g(b.core.x, b.core.y, b.core.z + 1, 4.4 + pu * 0.8, GOLD, 0.5); Fx.hr(b.core.x, b.core.y, b.core.z + 1, 3.8, 3.8, GOLD, 0.6 + 0.3 * pu, t);
        Fx.l(b.core.x, b.core.y + 1.2, b.core.x, b.core.y + 8, b.core.z, 0.7, GOLD, 0.45 + 0.15 * pu);
      }
      // うしろに いる間: 画面の下に「うしろ!」の しるし
      if (b.pass && b.z > 6) { const k = 0.6 + 0.4 * Math.sin(t * 20), x = clamp(b.x, -6, 6); Fx.hl(x - 1.6, 1.0, x, 0.3, 2, 0.3, RED, k); Fx.hl(x + 1.6, 1.0, x, 0.3, 2, 0.3, RED, k); }
    }
    const chev = (x, y, dx, dy, k) => {      // 「こっちへ にげろ」の やじるし(dx,dy = 向き)
      const px = -dy, py = dx;
      for (let i = 0; i < 2; i++) { const ox = x + dx * i * 0.8, oy = y + dy * i * 0.8; Fx.hl(ox - px * 0.7, oy - py * 0.7, ox + dx * 0.7, oy + dy * 0.7, 0, 0.22, GREEN, k); Fx.hl(ox + px * 0.7, oy + py * 0.7, ox + dx * 0.7, oy + dy * 0.7, 0, 0.22, GREEN, k); }
    };
    for (const h of haz) {
      const k = 1 - h.t / h.T, a = 0.4 + 0.6 * k, bl = 0.75 + 0.25 * Math.sin(t * 22), up = 0.3 * Math.sin(t * 8);
      if (h.kind === 'h') {
        const y0 = Math.max(0.1, h.c - h.hw), y1 = Math.min(h.c + h.hw, 13), z = (h.z0 || 0) * (1 - k);
        if (!h.silent) { slabB.add(0, (y0 + y1) / 2, z, 36, y1 - y0, 1.8); Fx.l(-18, y0, 18, y0, z + 1, 0.35, FOAM, 0.5); Fx.l(-18, y1, 18, y1, z + 1, 0.35, FOAM, 0.5); Fx.l(-18, (y0 + y1) / 2, 18, (y0 + y1) / 2, z + 1, 0.2, FOAM, 0.5); }
        Fx.box(-9.5, y0, 9.5, y1, 0, 0.26, RED, a * bl);
        for (let y = y0 + 0.6; y < y1 - 0.3; y += 0.9) Fx.l(-9.5, y, 9.5, y, 0, 0.5, RED, a * 0.28);
        if (y1 < S.yMax - 1.0) for (let x = -5; x <= 5; x += 5) chev(x, y1 + 0.7 + up, 0, 1, a);
        if (y0 > C.Y0 + 1.0) for (let x = -5; x <= 5; x += 5) chev(x, y0 - 0.7 - up, 0, -1, a);
      } else if (h.kind === 'v') {
        const x0 = h.c - h.hw, x1 = h.c + h.hw, z = (h.z0 || 0) * (1 - k);
        if (!h.silent) { slabB.add(h.c, 8, z, x1 - x0, 16, 1.8); Fx.l(x0, 0, x0, 16, z + 1, 0.35, FOAM, 0.5); Fx.l(x1, 0, x1, 16, z + 1, 0.35, FOAM, 0.5); }
        const bx0 = Math.max(x0, -9.5), bx1 = Math.min(x1, 9.5);
        Fx.box(bx0, 0.2, bx1, 12, 0, 0.26, RED, a * bl);
        for (let x = bx0 + 0.6; x < bx1 - 0.3; x += 0.9) Fx.l(x, 0.2, x, 12, 0, 0.5, RED, a * 0.28);
        if (x0 > -C.X + 1.0) for (let y = 2.5; y <= 8.5; y += 3) chev(x0 - 0.7 - up, y, -1, 0, a);
        if (x1 < C.X - 1.0) for (let y = 2.5; y <= 8.5; y += 3) chev(x1 + 0.7 + up, y, 1, 0, a);
      } else if (h.kind === 'hole') {
        // なみの輪: 奥から 大きな輪が 来る。まん中の みどりの輪の中だけ 安全
        const z = h.z0 * (1 - k), d = h.r * 2;
        const fade = 1 - 0.7 * k;      // 近づくほど うすく(画面を ふさがない。よける目じるしは 手前の みどりの輪)
        Fx.r(h.x, h.y, z, d + 0.4, d + 0.4, FOAM, 0.42 * fade, t); Fx.r(h.x, h.y, z, d + 5.5, d + 5.5, BLUE, 0.24 * fade, -t);
        Fx.hr(h.x, h.y, 0, d, d, GREEN, a * 1.2); Fx.hr(h.x, h.y, 0, d * (1 + h.t / h.T * 1.2), d * (1 + h.t / h.T * 1.2), GREEN, 0.45); Fx.hg(h.x, h.y, 0, 1.4, GREEN, a);
        Fx.r(h.x, h.y, 0, d + 3.2, d + 3.2, RED, a * bl * 0.45);
      } else if (h.kind === 'slam') {
        const s = h.r * 2; Fx.hr(h.x, h.y, 0, s, s, RED, a * bl); Fx.hr(h.x, h.y, 0, s * (1 + h.t / h.T * 1.6), s * (1 + h.t / h.T * 1.6), RED, 0.6);
        Fx.l(h.x - h.r * 0.7, h.y - h.r * 0.7, h.x + h.r * 0.7, h.y + h.r * 0.7, 0, 0.2, RED, a * 0.7); Fx.l(h.x - h.r * 0.7, h.y + h.r * 0.7, h.x + h.r * 0.7, h.y - h.r * 0.7, 0, 0.2, RED, a * 0.7);
      }
    }
    slabB.end();
  },
};
