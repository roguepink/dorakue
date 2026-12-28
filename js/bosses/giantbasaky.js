// 2章: 中ボス バサリンのむれ長 / ボス ジャイアントバサリン
import * as THREE from '../../vendor/three/build/three.module.js';
import { CONFIG } from '../config.js';
import { Engine } from '../engine.js';
import { P, merge, box, sph, cone } from '../geo.js';
import { Fx } from '../fx.js';
import { defBoss, B } from './base.js';
import { clamp, rnd } from '../util.js';

function build(mat, gem) {
  const group = new THREE.Group();
  const parts = [
    P(sph(1.5, 10, 8), '#7a4ad0', { p: [0, 0, 0], s: [1, 1.05, 0.95] }), P(sph(0.95, 9, 7), '#8a5ad8', { p: [0, 1.5, 0.5] }),
    P(cone(0.3, 0.9, 5), '#8a5ad8', { p: [-0.6, 2.5, 0.4], r: [0, 0, 0.3] }), P(cone(0.3, 0.9, 5), '#8a5ad8', { p: [0.6, 2.5, 0.4], r: [0, 0, -0.3] }),
    P(sph(0.26, 6, 5), '#ffe04a', { p: [-0.4, 1.65, 1.3], shade: 1 }), P(sph(0.26, 6, 5), '#ffe04a', { p: [0.4, 1.65, 1.3], shade: 1 }),
    P(sph(0.11, 5, 4), '#20182a', { p: [-0.4, 1.63, 1.52] }), P(sph(0.11, 5, 4), '#20182a', { p: [0.4, 1.63, 1.52] }),
    P(cone(0.12, 0.4, 4), '#ffffff', { p: [-0.25, 1.05, 1.3], r: [Math.PI, 0, 0] }), P(cone(0.12, 0.4, 4), '#ffffff', { p: [0.25, 1.05, 1.3], r: [Math.PI, 0, 0] }),
    P(cone(0.25, 0.7, 4), '#5a3aa8', { p: [-0.5, -1.6, 0.2], r: [Math.PI, 0, 0] }), P(cone(0.25, 0.7, 4), '#5a3aa8', { p: [0.5, -1.6, 0.2], r: [Math.PI, 0, 0] }),
  ];
  if (gem) parts.push(P(sph(0.42, 7, 6), '#ff4a8a', { p: [0, 0.2, 1.42], shade: 1 }));
  const body = new THREE.Mesh(merge(parts), mat);
  const wing = (s) => {
    const m = new THREE.Mesh(merge([P(box(3.4, 0.1, 1.9), '#5a3aa8', { p: [s * 1.7, 0, 0] }), P(box(3.6, 0.16, 0.2), '#8a5ad8', { p: [s * 1.8, 0.06, -0.9] }), P(cone(0.3, 1.2, 4), '#5a3aa8', { p: [s * 3.2, 0, 0.9], r: [Math.PI / 2, 0, 0] }), P(cone(0.3, 1.0, 4), '#5a3aa8', { p: [s * 2.0, 0, 1.0], r: [Math.PI / 2, 0, 0] })]), mat);
    m.position.set(s * 1.1, 0.6, 0); return m;
  };
  const wl = wing(-1), wr = wing(1);
  group.add(body, wl, wr);
  return { group, body, wl, wr };
}
function anim(b) {
  const f = Math.sin(b.it * (b.weak ? 3 : 9)) * (b.weak ? 0.15 : 0.55);
  b.model.wl.rotation.z = -f; b.model.wr.rotation.z = f;
  b.model.group.rotation.x = b.lp && b.lp.h < 0 ? 0.6 : 0;
}
// 急降下: たての赤い帯 → そこを とびぬける
function* dive(b, n, dmg) {
  for (let i = 0; i < n; i++) {
    const x = B.leaderX();
    B.warn(); B.rect(x, -5.5, 1.5, 9.5, 1.0, dmg); B.moveTo(b, x, 12);
    yield 0.8; B.leap(b, x, 6, 0.4, -(b.baseY - 0.9)); yield 0.45;
    b.z = CONFIG.BOSS_Z - 30; B.leap(b, clamp(x * 0.3, -3, 3), CONFIG.BOSS_Z, 0.8, 2); yield 1.0;
  }
}

defBoss('mureOsa', {
  name: 'バサリンのむれ長', mid: true, r: 1.2, y0: 2.2, color: '#b08aff', scale: 0.58, numY: 2.2,
  build: (mat) => build(mat, false), anim,
  attacks: [
    function* (b) { B.summon(b, 'basaky', 3); yield 1.4; },
    function* (b) { yield* dive(b, 1, 15); },
    function* (b) { B.fan(b, 5, 1.1, 8); yield 1.0; },
  ],
});

defBoss('giantBasaky', {
  name: 'ジャイアントバサリン', r: 1.9, y0: 3.0, color: '#b08aff', numY: 3.4,
  build: (mat) => build(mat, true), anim,
  weakAt: (b) => [b.x, b.y + 0.2, b.z + 1.7],
  attacks: [
    function* (b) { B.fan(b, 7, 1.3, 8); yield 0.7; B.fan(b, 6, 1.1, 8); yield 0.8; },
    function* (b) { yield* dive(b, 2, 20); },
    // ちょうおんぱ(たての ひかりで ねらう。うごきつづけて よける)
    function* () { for (let i = 0; i < 2; i++) { B.warn(); B.snipe(1.0, 15, { color: '#b08aff', sfx: 'magic' }); yield 0.7; } yield 0.7; },
    function* (b) { B.wall(b, rnd(-3.2, 3.2), 2.7, 8); yield 1.3; B.wall(b, rnd(-3.2, 3.2), 2.7, 8); yield 1.1; },   // はばたきの風(すきまへ。たて が らく)
    function* (b) { B.summon(b, 'basaky', 4); B.moveTo(b, rnd(-2.5, 2.5), 4); yield 1.6; },
  ],
  // 大わざ「おおあらし」: 風の壁を3回 → つかれて おりてくる(むねの宝石が弱点)
  big: function* (b) {
    B.warn(); Fx.num(b.x, b.y + 3, b.z, 'おおあらし!', 'hurt'); yield 0.5;
    let g = rnd(-3, 3);
    for (let i = 0; i < 3; i++) { B.wall(b, g, 2.6, 9); Engine.shake(0.4); g = clamp(g + (Math.random() < 0.5 ? -1 : 1) * rnd(2.2, 3.4), -3.4, 3.4); yield 0.95; }
    b.baseY = 0.9; yield 0.7;
  },
  afterWeak: function* (b) { b.baseY = 3.0; yield 0.6; },
});
