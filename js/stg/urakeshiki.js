// うらステージの 景色(2026-12-30)。おもての 道じゅんは そのまま、生えている物を ぶきみな物に 入れかえる(目のある木・歯のある花・口の いえ・見ている月)
//   KIND_U = 新しい形。KAE = おもての形 → うらの形。uraZone(z) が 場所(ZONES)を うら用に 作りかえる。血は 出さない
import * as THREE from '../../vendor/three/build/three.module.js';
import { P, merge, box, sph, cyl, cone, ico } from '../geo.js';
import { S } from './core.js';
import { damp, clamp } from '../util.js';

const TREE = '#33244a', LEAF = '#4a2c66', LEAF2 = '#5e2c58', HA = '#f4e8c8', DARK = '#0c0610', SHIRO = '#f0e6b8';
const F = (g) => (g.index ? g.toNonIndexed() : g);
const circ = (r, n) => new THREE.CircleGeometry(r, n);
// こちらを むいた 目(平たい 円 3まい)。c = ひとみの色
const me = (x, y, z, r, c = '#ff4a3a', tilt = 0) => [
  P(F(circ(r, 12)), SHIRO, { p: [x, y, z], r: [0, 0, tilt], s: [1.15, 0.85, 1], shade: 1 }), P(F(circ(r * 0.56, 10)), c, { p: [x, y, z + 0.03], shade: 1 }), P(F(circ(r * 0.3, 8)), DARK, { p: [x, y, z + 0.06], s: [0.6, 1.5, 1], shade: 1 })];
// 歯の ならんだ口
const kuchi = (x, y, z, w, h, n = 5) => [P(F(circ(1, 14)), DARK, { p: [x, y, z], s: [w, h, 1], shade: 1 }), ...Array.from({ length: n }, (_, i) => { const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, hh = h * Math.sqrt(Math.max(0.05, 1 - u * u * 0.8)); return [1, -1].map((s) => P(cone(w * 0.75 / n, h * 0.8, 4), HA, { p: [x + u * w * 0.78, y + s * (hh - h * 0.3), z + 0.05], r: [s > 0 ? Math.PI : 0, 0, 0], shade: 1 })); }).flat()];
const eda = (x, y, a, l, r = 0.14) => P(cyl(r * 0.35, r, l, 5), TREE, { p: [x + Math.sin(-a) * l * 0.45, y + Math.cos(a) * l * 0.45, 0], r: [0, 0, a], shade: 0.7 });

// 目のある木: みきに 1つ目と 口・枝は 手のよう
const metree = () => merge([P(cyl(0.34, 0.66, 3.4, 7), TREE, { p: [0, 1.7, 0], shade: 0.55 }), eda(0.2, 3.0, -0.8, 2.2, 0.2), eda(-0.2, 2.8, 0.85, 2.0, 0.2), eda(1.6, 4.2, -0.2, 1.1), eda(1.7, 4.1, -1.2, 1.0), eda(-1.5, 3.9, 0.2, 1.1), eda(-1.6, 3.8, 1.2, 1.0),
  P(ico(1.25, 0), LEAF, { p: [0, 4.6, -0.3], s: [1.25, 0.8, 1], shade: 0.5 }), P(ico(0.8, 0), LEAF2, { p: [0.9, 5.2, -0.4], shade: 0.5 }), ...me(0, 2.55, 0.56, 0.42, '#ffb01a'), ...kuchi(0, 1.45, 0.66, 0.42, 0.26, 4)]);
const mebig = () => merge([P(cyl(0.9, 1.7, 7, 8), TREE, { p: [0, 3.5, 0], shade: 0.5 }), eda(0.6, 6, -0.9, 4.5, 0.45), eda(-0.6, 5.6, 0.95, 4.2, 0.45), P(ico(3.2, 0), LEAF, { p: [0, 9.0, -0.6], s: [1.4, 0.75, 1], shade: 0.45 }), P(ico(2.1, 0), LEAF2, { p: [2.8, 8.0, -0.6], shade: 0.45 }), P(ico(2.0, 0), LEAF2, { p: [-2.8, 7.8, -0.6], shade: 0.45 }),
  ...me(-0.62, 5.2, 1.3, 0.62, '#ff3a3a', 0.35), ...me(0.62, 5.2, 1.3, 0.62, '#ff3a3a', -0.35), ...kuchi(0, 2.9, 1.52, 1.0, 0.75, 7)]);
const mebush = () => merge([P(ico(0.7, 0), LEAF, { p: [0, 0.45, 0], s: [1.35, 0.9, 1], shade: 0.5 }), P(ico(0.5, 0), LEAF2, { p: [0.7, 0.35, 0.1], shade: 0.5 }), ...me(-0.28, 0.62, 0.72, 0.17, '#9aff5a'), ...me(0.22, 0.5, 0.74, 0.13, '#9aff5a'), ...me(0.66, 0.5, 0.62, 0.1, '#ffb01a')]);
// 目玉の花・歯の花
const mehana = () => merge([P(cyl(0.03, 0.05, 0.6, 4), '#4a6a3a', { p: [0, 0.3, 0], shade: 0.7 }), ...Array.from({ length: 6 }, (_, i) => P(F(circ(0.13, 6)), '#a04a8a', { p: [Math.cos(i * 1.047) * 0.2, 0.68 + Math.sin(i * 1.047) * 0.2, 0], shade: 1 })), ...me(0, 0.68, 0.04, 0.17, '#ff4a3a')]);
const hahana = () => merge([P(cyl(0.03, 0.05, 0.5, 4), '#4a6a3a', { p: [0, 0.25, 0], shade: 0.7 }), P(F(circ(0.27, 9)), '#c03a5a', { p: [0, 0.58, 0], shade: 1 }), ...kuchi(0, 0.58, 0.03, 0.18, 0.15, 3)]);
// かおの いえ: まどが 目・とびらが 口
const kaoie = () => merge([P(box(3.4, 2.6, 2.8), '#5a4668', { p: [0, 1.3, 0], shade: 0.6 }), P(cone(2.9, 2.2, 4), '#30203e', { p: [0.15, 3.6, 0], r: [0.04, 0.785, 0.08], s: [1, 1, 0.9], shade: 0.6 }), P(box(0.5, 1.4, 0.5), '#30203e', { p: [1.0, 4.0, -0.4], r: [0, 0, 0.12] }), ...me(-0.85, 1.85, 1.43, 0.42, '#ffb01a', 0.3), ...me(0.85, 1.85, 1.43, 0.42, '#ffb01a', -0.3), ...kuchi(0, 0.72, 1.43, 0.95, 0.5, 6)]);
// 川から のびる 手・川の目玉
const te = () => merge([P(cyl(0.1, 0.14, 1.0, 5), '#7a8a78', { p: [0, 0.4, 0], shade: 0.5 }), P(sph(0.19, 6, 5), '#8a9a86', { p: [0, 0.98, 0], s: [1.1, 1, 0.6] }), ...[-0.5, -0.18, 0.14, 0.46].map((a) => P(cyl(0.028, 0.055, 0.5, 4), '#8a9a86', { p: [Math.sin(a) * 0.36, 1.05 + Math.cos(a) * 0.32, 0.03], r: [0.25, 0, -a] })), P(cyl(0.03, 0.05, 0.3, 4), '#8a9a86', { p: [0.24, 0.98, 0], r: [0, 0, -1.1] })]);
const kawame = () => merge([P(cyl(0.6, 0.6, 0.06, 10), '#4a5a6a', { p: [0, 0.04, 0] }), P(sph(0.36, 9, 6), SHIRO, { p: [0, 0.22, 0], shade: 0.8 }), P(sph(0.2, 8, 5), '#ff4a3a', { p: [0, 0.32, 0.2], shade: 1 }), P(sph(0.1, 6, 5), DARK, { p: [0, 0.37, 0.33], s: [0.6, 1.4, 0.7], shade: 1 })]);
// どくろの 岩
const dokuro = () => merge([P(ico(0.9, 1), '#a89c88', { p: [0, 0.75, 0], s: [1, 0.95, 1.05], shade: 0.5 }), P(box(0.8, 0.45, 0.6), '#9a8e7a', { p: [0, 0.2, 0.42], shade: 0.6 }), ...[-1, 1].map((s) => P(sph(0.25, 7, 6), DARK, { p: [s * 0.33, 0.72, 0.8], s: [1, 1.1, 0.5], shade: 1 })), P(cone(0.1, 0.22, 3), DARK, { p: [0, 0.45, 0.92], shade: 1 }), ...[-0.27, -0.09, 0.09, 0.27].map((x) => P(box(0.13, 0.2, 0.06), HA, { p: [x, 0.14, 0.74] }))]);
// 木の アーチ → 口の もん(上下に きば・上に 2つの目)
const kuchimon = () => merge([P(cyl(0.7, 1.1, 9, 7), TREE, { p: [-7, 4.3, 0], r: [0, 0, -0.18], shade: 0.5 }), P(cyl(0.7, 1.1, 9, 7), TREE, { p: [7, 4.3, 0], r: [0, 0, 0.18], shade: 0.5 }), P(cyl(0.5, 0.7, 7.2, 6), TREE, { p: [-2.9, 9.0, 0], r: [0, 0, -1.3] }), P(cyl(0.5, 0.7, 7.2, 6), TREE, { p: [2.9, 9.0, 0], r: [0, 0, 1.3] }), P(ico(2.6, 0), LEAF, { p: [-4.6, 10.6, -0.4], s: [1.5, 0.6, 1.1], shade: 0.5 }), P(ico(2.6, 0), LEAF2, { p: [4.6, 10.6, -0.4], s: [1.5, 0.6, 1.1], shade: 0.5 }),
  ...[-5, -3.6, -2.2, -0.8, 0.8, 2.2, 3.6, 5].map((x, i) => P(cone(0.42, i % 2 ? 1.9 : 1.4, 5), HA, { p: [x, 8.4 - Math.abs(x) * 0.12 - (i % 2 ? 0.7 : 0.45), 0.4], r: [Math.PI, 0, 0], shade: 0.8 })), ...me(-2.6, 10.7, 1.4, 0.95, '#ff3a3a', 0.35), ...me(2.6, 10.7, 1.4, 0.95, '#ff3a3a', -0.35)]);

// かおの ある くろい くも
const kurokumo = () => merge([[0, 0, 1.25], [1.25, -0.12, 0.85], [-1.3, -0.14, 0.8], [0.45, 0.5, 0.8], [2.0, -0.26, 0.5], [-2.0, -0.28, 0.46]].map(([x, y, r], i) => P(sph(r, 8, 6), i % 2 ? '#4a2450' : '#3c1c46', { p: [x, y, 0], s: [1, 0.7, 0.8], shade: 0.6 })).concat(me(-0.5, 0.1, 1.05, 0.2, '#ff7a3a', 0.4), me(0.5, 0.1, 1.05, 0.2, '#ff7a3a', -0.4)));
const muki = (side) => (side > 0 ? -0.35 : 0.35);      // 道の ほう(こちら)を むく
export const KIND_U = {
  metree: { geo: metree, max: 90, ry: muki }, mebig: { geo: mebig, max: 14, ry: muki }, mebush: { geo: mebush, max: 60, ry: muki }, mehana: { geo: mehana, max: 70, ry: muki }, hahana: { geo: hahana, max: 60, ry: muki },
  kurokumo: { geo: kurokumo, max: 30, mat: 'lit', fog: false, ry: () => 0 }, kaoie: { geo: kaoie, max: 30, ry: (s) => (s > 0 ? -0.7 : 0.7) }, te: { geo: te, max: 60, wet: true, ry: () => (Math.random() - 0.5) * 0.8 }, kawame: { geo: kawame, max: 30, wet: true, ry: () => 0 }, dokuro: { geo: dokuro, max: 60, ry: muki }, kuchimon: { geo: kuchimon, max: 8, x0: true, wet: true },
};
const KAE = { tree: 'metree', tree2: 'deadtree', pine: 'metree', bigtree: 'mebig', bush: 'mebush', flower: 'mehana', flower2: 'hahana', house: 'kaoie', house2: 'kaoie', fence: 'ifence', hay: 'grave', reed: 'te', lily: 'kawame', rock: 'dokuro', arch: 'kuchimon', cloud: 'kurokumo', dcloud: 'kurokumo' };
export const uraZone = (Z) => ({ strip: Z.strip, shell: Z.shell, rw: Z.rw, air: ['#c87aff', 0.35, 0.34], mood: Z.mood ? Object.assign({}, Z.mood, { fog: '#3a1a40', sky: '#8a6a90' }) : null, props: Z.props.map((p) => { const q = p.slice(); if (KAE[q[0]]) q[0] = KAE[q[0]]; return q; }) });

// よける物: 当たりは そのまま、色を 夜の むらさきへ しずめて、目や きばを つける
const OMAKE = {
  bridge: () => [-20, -10, 0, 10, 20].flatMap((x) => [-2.6, -1.3, 0, 1.3, 2.6].map((u, i) => P(cone(0.42, i % 2 ? 1.0 : 0.7, 5), HA, { p: [x + u, 5.85 - Math.abs(u) * 0.12, 1.9], r: [Math.PI, 0, 0], shade: 0.8 })).concat(me(x - 1.7, 9.0, 1.8, 0.8, '#ff3a3a', 0.35), me(x + 1.7, 9.0, 1.8, 0.8, '#ff3a3a', -0.35))),
  mill: () => [...me(-0.55, 5.3, 1.5, 0.42, '#ffb01a', 0.3), ...me(0.55, 5.3, 1.5, 0.42, '#ffb01a', -0.3), ...kuchi(0, 1.6, 1.72, 0.85, 0.6, 6)],
  tree: () => [...me(-0.42, 4.6, 1.15, 0.42, '#ffb01a', 0.3), ...me(0.42, 4.6, 1.15, 0.42, '#ffb01a', -0.3), ...kuchi(0, 3.1, 1.2, 0.7, 0.5, 5)],
  crock: () => me(0, 1.9, 1.35, 0.5, '#9aff5a'), log: () => [-8, -3, 3, 8].flatMap((x) => me(x, 3.7, 0.85, 0.34, '#ff4a3a')),
};
export function uraObst(kind, geo) {
  const c = geo.attributes.color; if (c) for (let i = 0; i < c.count; i++) { const r = c.getX(i), g = c.getY(i), b = c.getZ(i), y = r * 0.3 + g * 0.5 + b * 0.2; c.setXYZ(i, (r * 0.45 + y * 0.45) * 0.72, (g * 0.3 + y * 0.4) * 0.6, (b * 0.4 + y * 0.6) * 0.9); }
  return OMAKE[kind] ? merge([geo, ...OMAKE[kind]()]) : geo;
}

// ---- 見ている 月: ひとみが 隊を おいかけて、ときどき まばたきする
let moon = null, eye = null, iris = null, mabataki = 3, lk = 1;
export function moonInit(scene, canvasTex) {
  const mat = (o) => new THREE.MeshBasicMaterial(Object.assign({ fog: false, depthTest: false, depthWrite: false }, o)), add = (p, g, m, o) => { const q = new THREE.Mesh(g, m); q.renderOrder = o; q.frustumCulled = false; p.add(q); return q; };
  moon = new THREE.Group(); moon.visible = false; scene.add(moon);
  add(moon, circ(30, 40), mat({ color: '#6a2a4a' }), -9.6); add(moon, circ(26.5, 40), mat({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f0c890'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 40 + (i * 37) % 80; c.globalAlpha = 0.28; c.fillStyle = '#a86a50'; c.beginPath(); c.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 7 + (i * 5) % 14, 0, 6.283); c.fill(); } c.globalAlpha = 1; }) }), -9.5);
  eye = new THREE.Group(); moon.add(eye); const ita = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(0, h * 2, w, 0); s.quadraticCurveTo(0, -h * 2, -w, 0); return new THREE.ShapeGeometry(s, 14); };
  add(eye, ita(22, 11.5), mat({ color: '#2a0a1c' }), -9.4); add(eye, ita(20, 9.8), mat({ color: '#fff2cc' }), -9.3);
  iris = new THREE.Group(); eye.add(iris); add(iris, circ(7.6, 26), mat({ color: '#d02038' }), -9.2); add(iris, circ(5.4, 24), mat({ color: '#ff7a2a' }), -9.1); const p = add(iris, circ(5, 20), mat({ color: '#0a0408' }), -9.05); p.scale.set(0.34, 1.05, 1);
}
export function moonUpdate(on, camX, camY, pan, dt) {
  moon.visible = !!on; if (!on) return;
  moon.position.set(camX + pan * 1.1 + 34, camY + 96, -329); moon.rotation.z = -0.12;
  mabataki -= dt; if (mabataki < 0) { if (mabataki < -0.16) mabataki = 2.4 + Math.random() * 4; lk = damp(lk, 0.04, 30, dt); } else lk = damp(lk, 1, 16, dt); eye.scale.y = lk;
  iris.position.x = damp(iris.position.x, clamp(S.px * 1.5 - 5, -9, 5), 3, dt); iris.position.y = damp(iris.position.y, clamp(S.py * 0.4 - 4.4, -3, 0.5), 3, dt);
}
