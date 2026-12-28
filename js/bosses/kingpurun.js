// 1章: 中ボス おおプルン / ボス キングプルン
import * as THREE from '../../vendor/three/build/three.module.js';
import { CONFIG } from '../config.js';
import { Engine } from '../engine.js';
import { P, merge, box, sph, cyl, cone } from '../geo.js';
import { Enemies } from '../enemies.js';
import { Fx } from '../fx.js';
import { defBoss, B } from './base.js';
import { clamp, rnd } from '../util.js';

function purunBody(mat, crown) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(merge([
    P(sph(2.2, 12, 9), '#4ab8ff', { p: [0, 1.76, 0], s: [1, 0.8, 1] }), P(sph(0.42, 6, 5), '#e8fbff', { p: [-0.9, 2.85, 1.15], shade: 1 }),
    P(sph(0.5, 7, 6), '#ffffff', { p: [-0.78, 2.05, 1.72], shade: 1 }), P(sph(0.5, 7, 6), '#ffffff', { p: [0.78, 2.05, 1.72], shade: 1 }),
    P(sph(0.26, 6, 5), '#20182a', { p: [-0.78, 2.0, 2.1] }), P(sph(0.26, 6, 5), '#20182a', { p: [0.78, 2.0, 2.1] }),
    P(box(1.0, 0.14, 0.12), '#20182a', { p: [0, 1.25, 2.12] }), P(sph(0.3, 6, 4), '#ff9ac0', { p: [-1.35, 1.5, 1.6], s: [1, 0.6, 0.5] }), P(sph(0.3, 6, 4), '#ff9ac0', { p: [1.35, 1.5, 1.6], s: [1, 0.6, 0.5] }),
  ]), mat);
  group.add(body);
  let crownM = null;
  if (crown) {
    const parts = [P(cyl(0.8, 0.9, 0.5, 8), '#ffd24a', { p: [0, 0.25, 0] }), P(sph(0.2, 6, 5), '#ff4a5a', { p: [0, 0.3, 0.85], shade: 1 })];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; parts.push(P(cone(0.2, 0.55, 4), '#ffe06a', { p: [Math.cos(a) * 0.72, 0.75, Math.sin(a) * 0.72] })); }
    crownM = new THREE.Mesh(merge(parts), mat); crownM.position.set(0, 3.4, 0); group.add(crownM);
  }
  return { group, body, crown: crownM };
}
function purunAnim(b, dt) {
  const s = 1 + 0.05 * Math.sin(b.it * 5) + (b.lp ? 0.12 : 0);
  b.model.body.scale.set(2 - s, s, 2 - s);
  if (b.model.crown) { b.model.crown.position.y = 3.4 * s + Math.abs(Math.sin(b.it * 5)) * 0.1; b.model.crown.rotation.z = b.weak ? Math.sin(b.it * 20) * 0.25 : 0; }
}
// とびかかって のしかかる(足もとに赤い丸)
function* hop(b, n, r, dmg) {
  for (let i = 0; i < n; i++) {
    const x = B.leaderX();
    B.warn(); B.circle(x, -0.3, r, 1.05, dmg); B.leap(b, x, -0.3, 1.05, 7);
    yield 1.05; Engine.shake(0.8); yield 0.35;
    B.leap(b, clamp(x * 0.5, -3, 3), CONFIG.BOSS_Z, 0.7, 4); yield 0.9;
  }
}

defBoss('ooPurun', {
  name: 'おおプルン', mid: true, r: 1.35, color: '#6ad0ff', scale: 0.6, numY: 3,
  build: (mat) => purunBody(mat, false), anim: purunAnim,
  attacks: [
    function* (b) { yield* hop(b, 1, 1.7, 14); },
    function* (b) { B.fan(b, 3, 0.7, 7.5); yield 1.0; },
    function* (b) { B.moveTo(b, B.leaderX(), 3); yield 0.8; },
  ],
  onDeath(b) { for (let i = 0; i < 4; i++) Enemies.spawn('purun', clamp(b.x + rnd(-2, 2), -4.4, 4.4), b.z + rnd(-1, 2)); },
});

defBoss('kingPurun', {
  name: 'キングプルン', r: 2.2, color: '#6ad0ff', numY: 4.6,
  build: (mat) => purunBody(mat, true), anim: purunAnim,
  weakAt: (b) => [b.x, b.y + 3.9, b.z + 0.5],
  attacks: [
    function* (b) { yield* hop(b, 2, 2.3, 18); },
    function* (b) { B.fan(b, 5, 1.0, 7.5); yield 0.8; B.fan(b, 4, 0.75, 7.5); yield 0.7; },
    // ねらって とびちる しずく(まるが 2つ おいかけてくる。うごきつづけて よける)
    function* () { for (let i = 0; i < 2; i++) { B.warn(); B.circle(B.leaderX(), -0.3, 1.5, 1.05, 14, { follow: 0.36 }); yield 0.75; } yield 0.6; },
    function* (b) { B.summon(b, 'purun', 6); B.moveTo(b, rnd(-2.5, 2.5), 3); yield 1.8; },   // 横一列の子分(よこ が らく)
  ],
  // 大わざ「だいジャンプ」: 3回 追いかけて のしかかる → 目を回して 王かんが弱点に
  big: function* (b) {
    B.warn(); Fx.num(b.x, b.y + 5, b.z, 'だいジャンプ!', 'hurt');
    yield 0.4;
    for (let i = 0; i < 3; i++) {
      const z = B.circle(B.leaderX(), -0.3, 2.7, 1.15, 22, { follow: 0.45 });
      B.leap(b, z.x, -0.3, 1.15, 10);
      for (let k = 0; k < 7; k++) { yield 0.1; if (b.lp) b.lp.x1 = z.x; }
      yield 0.45; Engine.shake(1); yield 0.2;
    }
    B.leap(b, b.x, -6.5, 0.35, 2); yield 0.4;
  },
  afterWeak: function* (b) { B.leap(b, clamp(b.x * 0.5, -3, 3), CONFIG.BOSS_Z, 0.8, 5); yield 1.0; },
});
