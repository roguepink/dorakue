// 道の上の物(シューティング版): よける物(木・風車・石の橋・丸太・岩)/くぐる輪/ひろう物(ちからの玉・ハート)。
//   どれも「距離 d」に置き、隊のいる面(z = 0)を通る瞬間に 当たり・くぐり を見る。
//   よける物は rects(面に写した四角)と blades(回る羽)で形を持つ。同じ形を 当たり判定と 前ぶれの線に使う。
//   足すときは OBST に1つ書く: { geo(), max, rects(o) → [[x0,x1,y0,y1]…], (blades) }
import * as THREE from '../../vendor/three/build/three.module.js';
import { Engine, Batch } from '../engine.js';
import { P, merge, box, sph, cyl, cone, ico } from '../geo.js';
import { PROPS } from '../world.js';
import { C } from './cfg.js';
import { S, bendy, lam } from './core.js';
import { Fx, rgb, WHITE } from './fx.js';
import { Sfx } from '../sfx.js';
import { clamp } from '../util.js';

const STONE = '#b8b0a0', STONE2 = '#989080';
// 石の橋(水道橋のような2段。下の3つのアーチを くぐる)
const bridgeGeo = () => {
  const a = [P(box(70, 6.5, 3.4), STONE, { p: [0, 9.6, 0], shade: 0.7 }), P(box(72, 0.7, 4.0), STONE2, { p: [0, 13.1, 0] }), P(box(72, 0.5, 3.8), STONE2, { p: [0, 6.3, 0] })];
  for (const x of [-25, -15, -5, 5, 15, 25]) a.push(P(box(2.4, 6.4, 3.6), STONE, { p: [x, 3.2, 0], shade: 0.6 }), P(box(3.0, 0.6, 4.2), STONE2, { p: [x, 0.3, 0] }));
  for (const x of [-20, -10, 0, 10, 20]) a.push(P(box(2.6, 1.0, 3.5), STONE, { p: [x - 3.2, 5.7, 0], r: [0, 0, 0.6], shade: 0.8 }), P(box(2.6, 1.0, 3.5), STONE, { p: [x + 3.2, 5.7, 0], r: [0, 0, -0.6], shade: 0.8 }));
  for (let x = -30; x <= 30; x += 6) a.push(P(box(1.6, 2.2, 0.2), '#6a6458', { p: [x, 10.2, 1.72] }));       // 上の段の まど(かざり)
  return merge(a);
};
const millGeo = () => merge([
  P(cyl(1.15, 1.7, 7.4, 8), '#f0e2c0', { p: [0, 3.7, 0], shade: 0.7 }), P(cone(1.6, 1.8, 8), '#c8503a', { p: [0, 8.2, 0] }), P(box(0.8, 1.3, 0.1), '#7a4a2a', { p: [0, 0.65, 1.62] }),
  P(cyl(0.3, 0.3, 1.6, 6), '#7a4a2a', { p: [0, 7.0, 1.4], r: [Math.PI / 2, 0, 0] }), P(box(0.7, 0.9, 0.1), '#ffe9a0', { p: [0, 4.4, 1.36], shade: 1 }),
]);
// 風車の羽4枚(まん中が原点。面に平行に回る)
const bladeGeo = () => {
  const a = [P(cyl(0.55, 0.55, 0.5, 8), '#7a4a2a', { r: [Math.PI / 2, 0, 0] })];
  for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2; a.push(P(box(6.4, 0.22, 0.14), '#7a4a2a', { p: [Math.cos(t) * 3.4, Math.sin(t) * 3.4, 0], r: [0, 0, t] }), P(box(5.0, 1.15, 0.08), '#f8f0dc', { p: [Math.cos(t) * 4.1 - Math.sin(t) * 0.5, Math.sin(t) * 4.1 + Math.cos(t) * 0.5, 0], r: [0, 0, t], shade: 0.85 })); }
  return merge(a);
};
const logGeo = () => merge([
  P(cyl(0.75, 0.8, 30, 8), '#8a5e36', { p: [0, 3.6, 0], r: [0, 0, Math.PI / 2], shade: 0.6 }), P(cyl(0.3, 0.36, 5, 6), '#6a4628', { p: [-11.5, 2.5, 0] }), P(cyl(0.3, 0.36, 5, 6), '#6a4628', { p: [11.5, 2.5, 0] }),
  P(ico(0.7, 0), '#4aa844', { p: [-4, 4.4, 0.2], s: [1.4, 0.6, 1] }), P(ico(0.6, 0), '#4aa844', { p: [5, 4.4, -0.2], s: [1.4, 0.6, 1] }),
]);
const crockGeo = () => merge([P(ico(1.5, 0), '#9a968a', { p: [0, 1.3, 0], s: [1, 1.5, 1], shade: 0.5 }), P(ico(0.9, 0), '#8a867a', { p: [1.1, 0.5, 0.4], shade: 0.5 }), P(ico(0.4, 0), '#4aa844', { p: [-0.3, 3.2, 0], s: [1.6, 0.5, 1.2] })]);

const OBST = {
  // 道のまん中に立つ大きな木(幹と、上の葉)
  tree: { geo: () => PROPS.bigtree(['#3a9440', '#6b4a2a']), max: 10, s: 1.0, rects: (o) => [[o.x - 1.0, o.x + 1.0, 0, 7.4], [o.x - 3.6, o.x + 3.6, 7.4, 16]] },
  // 風車: 塔 + 回る羽。羽の間を くぐる
  mill: { geo: millGeo, max: 5, s: 1, rects: (o) => [[o.x - 1.25, o.x + 1.25, 0, 7.6]], blades: { y: 7.0, len: 6.9, w: 1.25, r0: 0.9 } },
  // 石の橋: アーチは x = -5〜5 の間(と その外側)。上は ふさがっている
  bridge: { geo: bridgeGeo, max: 3, s: 1, rects: () => [[-40, 40, 6.0, 20], [-6.2, -3.8, 0, 6.2], [3.8, 6.2, 0, 6.2]] },
  // 川にかかる丸太: 下を くぐる(上も すこし あいている)
  log: { geo: logGeo, max: 6, s: 1, rects: () => [[-16, 16, 2.85, 4.4]] },
  // 川の岩: よこへ よける
  crock: { geo: crockGeo, max: 10, s: 1, rects: (o) => [[o.x - 1.35, o.x + 1.35, 0, 3.3 * o.s]] },
};

const ringGeo = () => new THREE.TorusGeometry(1, 0.17, 6, 22);
const orbGeo = () => merge([P(ico(0.42, 1), '#ffe06a', { shade: 0.9 }), P(ico(0.2, 0), '#ffffff', { p: [0.12, 0.14, 0.3], shade: 1 })]);
const heartGeo = () => merge([P(sph(0.3, 7, 6), '#ff5a8a', { p: [-0.22, 0.14, 0], shade: 0.85 }), P(sph(0.3, 7, 6), '#ff5a8a', { p: [0.22, 0.14, 0], shade: 0.85 }), P(cone(0.46, 0.62, 4), '#ff5a8a', { p: [0, -0.3, 0], r: [Math.PI, 0.78, 0], s: [1, 1, 0.62], shade: 1 })]);

const obs = [], rings = [], picks = [];
const ob = {}; let bladeB = null, ringB = null, orbB = null, heartB = null;
const RED = [1, 0.25, 0.2], YEL = [1, 0.85, 0.3], RINGC = { ring: rgb('#ffe06a'), a: rgb('#ff6a5a'), b: rgb('#5ac8ff'), heal: rgb('#ff8ab8') };

export const Objs = {
  obs, rings, picks,
  onHit: null, onRing: null, onPick: null, forkLabels: null,

  init() {
    for (const k in OBST) ob[k] = new Batch(OBST[k].geo(), lam(), OBST[k].max, { colors: false });
    bladeB = new Batch(bladeGeo(), lam(), 5, { colors: false });
    ringB = new Batch(ringGeo(), bendy(new THREE.MeshBasicMaterial({ fog: false })), 24);
    orbB = new Batch(orbGeo(), bendy(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })), 24, { colors: false });
    heartB = new Batch(heartGeo(), bendy(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })), 8, { colors: false });
  },
  reset() { obs.length = 0; rings.length = 0; picks.length = 0; },

  // lead 秒あとに 隊の所へ来るように置く
  addObst(kind, x, lead, o = {}) {
    const def = OBST[kind]; if (!def) { console.warn('よける物の名前が ちがいます:', kind); return null; }
    const it = Object.assign({ kind, def, x, d: S.dist + lead * S.v, s: def.s, a0: Math.random() * 6.28, spin: 0.55, passed: false }, o);
    it.rects = def.rects(it); obs.push(it); return it;
  },
  // kind: 'ring' ふつう / 'a' 'b' わかれ道 / 'heal' ハートがもどる
  addRing(x, y, lead, kind = 'ring', r = 1.9) { const it = { x, y, d: S.dist + lead * S.v, kind, r, passed: false }; rings.push(it); if (kind === 'ring') S.ringsAll++; return it; },
  addPick(kind, x, y, z) { if (picks.length < 28) picks.push({ kind, x, y, z, t: 0 }); },
  // 風車の羽の向き(今から tt 秒後)
  bladeAngle(o, tt) { return o.a0 + o.spin * (S.time + tt); },
  // 点(x,y)が tt 秒後の この物に当たるか(r = 点の半径)
  hits(o, x, y, r, tt = 0) {
    for (const q of o.rects) if (x > q[0] - r && x < q[1] + r && y > q[2] - r && y < q[3] + r) return true;
    const bl = o.def.blades;
    if (bl) {
      const dx = x - o.x, dy = y - bl.y, d = Math.hypot(dx, dy);
      if (d < bl.len + r && d > bl.r0) {
        const a = Math.atan2(dy, dx) - this.bladeAngle(o, tt);
        const m = ((a % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2), near = Math.min(m, Math.PI / 2 - m);   // いちばん近い羽との角度
        if (d * Math.sin(near) < bl.w / 2 + r) return true;
      }
    }
    return false;
  },

  update(dt, px, py) {
    for (let i = obs.length - 1; i >= 0; i--) {
      const o = obs[i]; o.z = -(o.d - S.dist);
      if (!o.passed && o.z >= 0) { o.passed = true; if (this.hits(o, px, py, C.HIT_R * 0.75)) { if (this.onHit) this.onHit(o); } else if (o.kind === 'mill' || o.kind === 'bridge') { Sfx.play('whoosh'); if (this.onRing) this.onRing(o, 'pass'); } }
      if (o.z > 26) obs.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const o = rings[i]; o.z = -(o.d - S.dist);
      if (!o.passed && o.z >= 0) { o.passed = true; const d = Math.hypot(px - o.x, py - o.y); if (d < o.r * 0.95) { o.got = true; if (this.onRing) this.onRing(o, d < o.r * 0.45 ? 'center' : 'in'); } }
      if (o.z > 14) rings.splice(i, 1);
    }
    for (let i = picks.length - 1; i >= 0; i--) {
      const o = picks[i]; o.t += dt; o.z += (S.v + 6) * dt;
      // 近くまで来たら 隊に すいよせる
      if (o.z > -30) { const k = Math.min(1, dt * (o.z > -12 ? 9 : 3)); const dx = px - o.x, dy = py - o.y; if (dx * dx + dy * dy < 30) { o.x += dx * k; o.y += dy * k; } }
      if (o.z >= 0) { if (Math.hypot(px - o.x, py - o.y) < 2.2 && this.onPick) this.onPick(o); picks.splice(i, 1); }
    }
  },

  // 面(z=0)に「もうすぐ ここを通る」形を 線で出す(k = 濃さ)
  ghost(o, k) {
    for (const q of o.rects) Fx.box(Math.max(q[0], -12), Math.max(q[2], 0.1), Math.min(q[1], 12), Math.min(q[3], 13), 0, 0.16, RED, k);
    const bl = o.def.blades;
    if (bl) { const a = this.bladeAngle(o, Math.max(0, -o.z / Math.max(1, S.v))); for (let i = 0; i < 4; i++) { const t = a + i * Math.PI / 2, c = Math.cos(t), s = Math.sin(t); Fx.l(o.x + c * bl.r0, bl.y + s * bl.r0, o.x + c * bl.len, bl.y + s * bl.len, 0, bl.w * 0.9, RED, k * 0.8); } }
  },

  draw(t, px, py) {
    for (const k in ob) ob[k].begin();
    bladeB.begin(); ringB.begin(); orbB.begin(); heartB.begin();
    for (const o of obs) {
      const z = o.z; if (z < C.SPAWN_Z - 20) continue;
      ob[o.kind].add(o.x, 0, z, o.s, o.s, o.s, 0);
      const bl = o.def.blades;
      if (bl) bladeB.add(o.x, bl.y, z + 1.9, 1, 1, 1, 0, 0, this.bladeAngle(o, 0));
      Fx.sh(o.x, z, o.kind === 'bridge' ? 0 : o.kind === 'log' ? 0 : 6);
      if (o.kind === 'bridge' || o.kind === 'log') Fx.shadow.add(0, 0.07, z, 40, 1, o.kind === 'bridge' ? 7 : 3);
      if (z < 0 && z > -95) {
        // 当たる高さ・位置に 色の線(いまの高さのまま進むと ぶつかる所は 赤)
        const zz = z + (o.kind === 'bridge' ? 1.9 : o.kind === 'mill' ? 2.1 : 1.0);
        const danger = this.hits(o, px, py, C.HIT_R + 0.3, -z / Math.max(1, S.v));
        for (const q of o.rects) {
          const x0 = Math.max(q[0], -9), x1 = Math.min(q[1], 9), y0 = Math.max(q[2], 0.2), y1 = Math.min(q[3], 12);
          if (py > y0 && py < y1 && x1 - x0 < 8) Fx.l(x0 - 0.2, py, x1 + 0.2, py, zz, 0.3, danger ? RED : YEL, 1);
          else if (px > x0 && px < x1) Fx.l(px, y0, px, Math.min(y1, y0 + (y1 - y0 > 6 ? 1.2 : 9)), zz, 0.3, danger ? RED : YEL, 1);
          else if (x1 - x0 >= 8) Fx.l(x0, y0, x1, y0, zz, 0.22, YEL, 0.7);     // 橋・丸太の 下のふち
        }
        if (danger && z > -70) Fx.hg(px, py, z + 2.2, 2.2 + Math.sin(t * 14) * 0.5, RED, 0.9);
        // 着く 1.3秒前から、面に 前ぶれの線
        const tt = -z / Math.max(1, S.v);
        if (tt < 1.3) this.ghost(o, (1 - tt / 1.3) * (danger ? 1 : 0.45));
      }
    }
    for (const o of rings) {
      const z = o.z; if (z < C.SPAWN_Z - 10 || o.got) continue;
      const c = RINGC[o.kind], pu = 1 + 0.06 * Math.sin(t * 6 + o.d);
      ringB.add(o.x, o.y, z, o.r * pu, o.r * pu, o.r, 0, 0, t * 0.6, c[0] * 1.2, c[1] * 1.2, c[2] * 1.2);
      Fx.g(o.x, o.y, z, o.r * 3.4, c, 0.3);
      Fx.sh(o.x, z, o.r * 2, o.y);
      if (z > -42 && z < 0) Fx.r(o.x, o.y, 0, o.r * 2 * (1 + -z / 50), o.r * 2 * (1 + -z / 50), c, 0.5 * (1 + z / 42));      // 面に ちぢむ輪(くぐる場所)
    }
    for (const o of picks) {
      const b = o.kind === 'heart' ? heartB : orbB, s = 1.5 + 0.15 * Math.sin(o.t * 8);
      b.add(o.x, o.y + Math.sin(o.t * 4) * 0.2, o.z, s, s, s, o.t * 3);
      Fx.g(o.x, o.y, o.z, 2.6, o.kind === 'heart' ? RINGC.heal : YEL, 0.6);
      Fx.sh(o.x, o.z, 1.2, o.y);
    }
    for (const k in ob) ob[k].end();
    bladeB.end(); ringB.end(); orbB.end(); heartB.end();
  },
};
