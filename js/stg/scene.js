// 景色(シューティング版): 空の絵・地面・道/川・わきを流れる物・ボスの みずうみ。
//   わきの物は「いまいる場所の種類(ゾーン)」に合わせて 奥に次々と生まれ、手前へ流れて消える。
//   形は 走る版の PROPS(js/world.js)を使い、足りない物(家・風車の大きい物など)は ここで作る。
//   面を足すときは: KINDS に形、ZONES に場所の種類を足し、面の表(stages/stNN.js)の theme に 空の絵・色を書く。
import * as THREE from '../../vendor/three/build/three.module.js';
import { Engine, Batch } from '../engine.js';
import { P, merge, box, sph, cyl, cone, ico, canvasTex } from '../geo.js';
import { PROPS } from '../world.js';
import { C } from './cfg.js';
import { S, bend, bendy, lam } from './core.js';
import { rnd, clamp, damp } from '../util.js';

// ---- ここで作る形
const houseGeo = (roof, wall) => merge([
  P(box(3.2, 2.2, 2.8), wall, { p: [0, 1.1, 0], shade: 0.8 }), P(cone(2.9, 1.9, 4), roof, { p: [0, 3.1, 0], r: [0, Math.PI / 4, 0], shade: 0.7 }),
  P(box(0.5, 1.0, 0.5), '#8a6a5a', { p: [0.9, 3.4, 0.3] }), P(box(0.7, 1.2, 0.1), '#7a4a2a', { p: [0, 0.6, 1.42] }), P(box(0.6, 0.6, 0.1), '#ffe9a0', { p: [-1.0, 1.3, 1.42], shade: 1 }),
]);
const haystackGeo = () => merge([P(sph(1.0, 7, 5), '#e6c860', { p: [0, 0.6, 0], s: [1, 0.9, 1], shade: 0.7 }), P(cone(0.5, 0.5, 6), '#d6b850', { p: [0, 1.6, 0] })]);
const reedGeo = () => merge([-0.3, 0, 0.3, 0.55].map((x, i) => P(cone(0.09, 1.6 + (i % 2) * 0.5, 4), i % 2 ? '#5aa84a' : '#4a983a', { p: [x, 0.8 + (i % 2) * 0.25, (i % 3) * 0.2], r: [0, 0, x * 0.3] })).concat([P(cyl(0.09, 0.09, 0.4, 5), '#7a4a2a', { p: [0, 1.9, 0] })]));
const lilyGeo = () => merge([P(cyl(0.8, 0.8, 0.06, 8), '#4aa84a', { p: [0, 0.05, 0], shade: 1 }), P(ico(0.22, 0), '#ffb0d0', { p: [0.2, 0.25, 0.1], shade: 1 })]);

const KINDS = {
  tree: { geo: () => PROPS.tree(['#3f9a3a', '#6b4a2a']), max: 70 },
  tree2: { geo: () => PROPS.tree(['#58ae46', '#6b4a2a']), max: 50 },
  pine: { geo: () => PROPS.pine(['#2f8a4a', '#6b4a2a']), max: 40 },
  bigtree: { geo: () => PROPS.bigtree(['#3a9440', '#6b4a2a']), max: 26 },
  bush: { geo: () => PROPS.bush(['#4aa844']), max: 60 },
  flower: { geo: () => PROPS.flower(['#ff7ab0', '#ffe04a']), max: 70 },
  flower2: { geo: () => PROPS.flower(['#ffffff', '#7ab0ff']), max: 50 },
  rock: { geo: () => PROPS.rock(['#a8a498']), max: 40 },
  fence: { geo: () => PROPS.fence(['#b08a58']), max: 40 },
  windmill: { geo: () => PROPS.windmill(['#f0e2c0', '#c8503a']), max: 8 },
  cloud: { geo: () => PROPS.cloud(['#ffffff']), max: 30, fog: false },
  house: { geo: () => houseGeo('#d0503a', '#f4ead0'), max: 26 },
  house2: { geo: () => houseGeo('#3a6cc8', '#f0e6d2'), max: 20 },
  hay: { geo: haystackGeo, max: 20 },
  reed: { geo: reedGeo, max: 70 },
  lily: { geo: lilyGeo, max: 40 },
  arch: { geo: () => PROPS.archBranch(['#3a9440', '#6b4a2a']), max: 8 },
};

// ---- ゾーン(場所の種類): [形, 100 進むごとの数, x の近い所, 遠い所, 大きさ 小〜大, (高さ)]
const ZONES = {
  meadow: { strip: 'road', props: [
    ['tree', 16, 9, 40, 1.5, 2.8], ['tree2', 9, 16, 70, 2.2, 3.6], ['bigtree', 2.2, 20, 60, 1.0, 1.5], ['bush', 12, 4.5, 26, 1.0, 1.9],
    ['flower', 18, 2.5, 14, 1.2, 2.0], ['flower2', 12, 2.5, 16, 1.2, 1.9], ['rock', 6, 5, 24, 0.9, 2.0], ['fence', 5, 3.9, 3.95, 1.2, 1.2],
    ['cloud', 5, 12, 60, 2.5, 5, [11, 26]],
  ] },
  village: { strip: 'road', props: [
    ['house', 9, 10, 34, 1.2, 1.7], ['house2', 7, 11, 44, 1.2, 1.8], ['hay', 6, 6, 20, 1.0, 1.6], ['fence', 12, 3.9, 3.95, 1.2, 1.2], ['windmill', 1.6, 22, 44, 1.6, 2.2],
    ['tree', 8, 9, 50, 1.5, 2.6], ['bush', 8, 5, 24, 1.0, 1.8], ['flower', 14, 2.5, 12, 1.2, 2.0], ['cloud', 5, 12, 60, 2.5, 5, [11, 26]],
  ] },
  river: { strip: 'river', props: [
    ['reed', 30, 9.6, 12.5, 1.0, 1.7], ['lily', 8, 3, 8.5, 0.9, 1.5], ['rock', 9, 10, 20, 1.2, 2.6], ['tree', 14, 13, 44, 1.8, 3.0], ['bigtree', 3.5, 16, 40, 1.0, 1.4],
    ['bush', 12, 11, 26, 1.2, 2.0], ['flower2', 10, 11, 18, 1.2, 1.9], ['cloud', 4, 14, 60, 2.5, 5, [12, 26]],
  ] },
  tunnel: { strip: 'river', props: [      // 川の 木のトンネル(はやい所)
    ['arch', 3.2, 0, 0, 1.55, 1.55], ['reed', 34, 9.6, 12.5, 1.0, 1.8], ['lily', 10, 3, 8.5, 0.9, 1.5], ['rock', 8, 10.5, 18, 1.2, 2.4], ['pine', 14, 15, 40, 1.6, 2.6], ['bush', 14, 11, 24, 1.2, 2.0],
  ] },
  none: { strip: 'river', props: [['cloud', 3, 14, 60, 2.5, 5, [12, 26]]] },
};

function drawGrass(c, w, h) {
  c.fillStyle = '#62b84c'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 190; i++) { c.fillStyle = Math.random() < 0.55 ? '#4fa040' : '#7ccc5c'; c.globalAlpha = 0.5; const s = 2 + Math.random() * 6; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, s, s * 0.6, 0, 0, 6.283); c.fill(); }
  c.globalAlpha = 1;
}
function drawRoad(c, w, h) {
  c.fillStyle = '#d2b075'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 200; i++) { c.fillStyle = Math.random() < 0.5 ? '#b08e58' : '#ecdcae'; c.globalAlpha = 0.4; const s = 1 + Math.random() * 3; c.fillRect(Math.random() * w, Math.random() * h, s * 1.6, s); }
  c.globalAlpha = 1; c.fillStyle = '#8fbf5a'; c.fillRect(0, 0, w * 0.06, h); c.fillRect(w * 0.94, 0, w * 0.06, h);
  c.fillStyle = '#ecdcae'; for (let y = 0; y < h; y += 32) { c.fillRect(w * 0.47, y + 4, w * 0.06, 14); }
}
function drawWater(c, w, h) {
  const g = c.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#8ad0c0'); g.addColorStop(0.12, '#3a9ae0'); g.addColorStop(0.5, '#2a84d8'); g.addColorStop(0.88, '#3a9ae0'); g.addColorStop(1, '#8ad0c0');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#dff6ff';
  for (let i = 0; i < 46; i++) { c.globalAlpha = 0.25 + Math.random() * 0.45; const x = w * (0.08 + Math.random() * 0.84), y = Math.random() * h; c.fillRect(x, y, 2 + Math.random() * 3, 10 + Math.random() * 26); }
  c.globalAlpha = 1;
}
function drawLake(c, w, h) {
  c.fillStyle = '#2f8ad8'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#dff6ff';
  for (let i = 0; i < 40; i++) { c.globalAlpha = 0.2 + Math.random() * 0.4; c.fillRect(Math.random() * w, Math.random() * h, 8 + Math.random() * 18, 2 + Math.random() * 2); }
  c.globalAlpha = 1;
}

let sky = null, ground = null, grassTex = null, arena = null, arenaWater = null, FOG = '#bfe4c4';
const strips = {}, groups = {}, acc = {};
let zone = 'meadow', skyPan = 0, skyReady = false, skyH = 0.415;

function stripMesh(tex, w, tile, y) {
  const g = new THREE.PlaneGeometry(1, 1, 1, 26); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, bendy(new THREE.MeshLambertMaterial({ map: tex })));
  m.frustumCulled = false; m.position.y = y;
  return { m, tex, w, tile };
}

export const Scene = {
  riverAt: Infinity,      // 川が始まる距離
  riverEnd: Infinity,     // 川が終わる(みずうみ になる)距離
  arenaAt: Infinity,      // みずうみ の まん中が来る距離
  angle: 0,               // みずうみ を回っている角度

  // theme = 面の表の theme({ bg 空の絵, horizon 絵の中の地平線(下から 0〜1), fog 霧の色 })
  init(theme = {}) {
    const E = Engine;
    FOG = theme.fog || FOG; skyH = theme.horizon || skyH;
    E.scene.background = new THREE.Color(theme.top || '#2f7fd6');
    E.scene.fog.color.set(FOG); E.scene.fog.near = 75; E.scene.fog.far = 185;
    E.hemi.color.set('#ffffff'); E.hemi.groundColor.set('#8ab86a'); E.hemi.intensity = 1.55;
    E.sun.color.set('#fff2cc'); E.sun.intensity = 1.7; E.sun.position.set(-5, 10, 4);
    E.torch.intensity = 0;
    // 空(まず色のグラデーション。絵が読めたら貼りかえる)
    const st = canvasTex(8, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f8fe8'); g.addColorStop(0.45, '#8cc8ff'); g.addColorStop(0.6, '#dff2ff'); g.addColorStop(0.64, FOG); g.addColorStop(1, FOG); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    sky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: st, fog: false, depthWrite: false, depthTest: false }));
    sky.renderOrder = -10; sky.frustumCulled = false; sky.scale.set(700, 260, 1);
    E.scene.add(sky);
    if (theme.bg) new THREE.TextureLoader().load(theme.bg, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.MirroredRepeatWrapping;
      sky.material.map = tex; sky.material.needsUpdate = true; skyReady = true;
      const a = tex.image.width / tex.image.height; sky.scale.set(300 * a, 300, 1);
    }, undefined, () => { /* 絵が無くても グラデーションで動く */ });
    // 地面(奥行きに こまかく分けて、曲がる世界に ついていけるように)
    grassTex = canvasTex(128, 128, drawGrass, { repeat: true }); grassTex.repeat.set(34, 22);
    const gg = new THREE.PlaneGeometry(680, 440, 1, 30); gg.rotateX(-Math.PI / 2);
    ground = new THREE.Mesh(gg, bendy(new THREE.MeshLambertMaterial({ map: grassTex })));
    ground.position.set(0, -0.03, -170); ground.frustumCulled = false;
    E.scene.add(ground);
    const roadT = canvasTex(64, 128, drawRoad, { repeat: true }), waterT = canvasTex(128, 128, drawWater, { repeat: true });
    strips.road = stripMesh(roadT, 7.4, 14, 0.0);
    strips.river = stripMesh(waterT, 19, 26, 0.02);
    E.scene.add(strips.road.m, strips.river.m);
    for (const k in KINDS) {
      const d = KINDS[k];
      groups[k] = { batch: new Batch(d.geo(), d.fog === false ? bendy(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false })) : lam(), d.max, { colors: false }), items: [] };
      acc[k] = 0;
    }
    this.buildArena();
  },

  // ボスの みずうみ(まん中を じくに ゆっくり回る = ボスのまわりを飛んでいるように見える)
  buildArena() {
    arena = new THREE.Group(); arena.visible = false;
    const wt = canvasTex(128, 128, drawLake, { repeat: true }); wt.repeat.set(7, 7);
    const wg = new THREE.CircleGeometry(74, 40); wg.rotateX(-Math.PI / 2);
    arenaWater = new THREE.Mesh(wg, new THREE.MeshLambertMaterial({ map: wt }));
    arenaWater.position.y = 0.05;
    const gt = canvasTex(128, 128, drawGrass, { repeat: true }); gt.repeat.set(30, 30);
    const lg = new THREE.RingGeometry(73, 300, 40, 1); lg.rotateX(-Math.PI / 2);
    const land = new THREE.Mesh(lg, new THREE.MeshLambertMaterial({ map: gt }));
    land.position.y = 0.04;
    const shore = [];
    const put = (make, n, r0, r1, s0, s1) => { for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * 6.283, r = rnd(r0, r1), s = rnd(s0, s1); const g = make(); g.scale(s, s, s); g.rotateY(rnd(0, 6.28)); g.translate(Math.cos(a) * r, 0, Math.sin(a) * r); shore.push(g); } };
    put(() => PROPS.tree(['#3f9a3a', '#6b4a2a']), 46, 78, 120, 2.0, 3.4);
    put(() => PROPS.pine(['#2f8a4a', '#6b4a2a']), 26, 84, 130, 2.0, 3.2);
    put(() => PROPS.bigtree(['#3a9440', '#6b4a2a']), 9, 86, 110, 1.2, 1.7);
    put(() => PROPS.rock(['#a8a498']), 22, 70, 80, 1.6, 3.4);
    put(reedGeo, 40, 68, 74, 1.4, 2.2);
    put(lilyGeo, 26, 16, 62, 1.2, 2.0);
    put(() => houseGeo('#d0503a', '#f4ead0'), 5, 92, 112, 1.6, 2.0);
    put(() => PROPS.windmill(['#f0e2c0', '#c8503a']), 3, 96, 110, 2.0, 2.4);
    const sm = new THREE.Mesh(merge(shore), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    arena.add(arenaWater, land, sm);
    arena.traverse((o) => { o.frustumCulled = false; });
    Engine.scene.add(arena);
  },

  reset() {
    zone = 'meadow'; skyPan = 0; this.riverAt = Infinity; this.riverEnd = Infinity; this.arenaAt = Infinity; this.angle = 0;
    arena.visible = false; arena.rotation.y = 0;
    for (const k in groups) { groups[k].items.length = 0; acc[k] = 0; }
    // 最初から景色が見えるように、先に並べておく
    for (let d = -20; d < -C.SPAWN_Z; d += 4) this.grow(4, S.dist + d);
  },

  // 場所の種類を切りかえる(奥から 新しい景色が流れてくる)
  setZone(z) {
    const at = S.dist - C.SPAWN_Z;
    const was = ZONES[zone].strip, now = ZONES[z].strip;
    if (was === 'road' && now === 'river') this.riverAt = at;
    if (z === 'none') { this.riverEnd = at + 50; this.arenaAt = at + 80; arena.visible = true; }
    zone = z;
  },

  // dd だけ進んだ分の わきの物を、距離 at の所に生やす
  grow(dd, at) {
    const Z = ZONES[zone];
    for (const p of Z.props) {
      const k = p[0]; acc[k] += p[1] * dd / 100;
      while (acc[k] >= 1) {
        acc[k] -= 1;
        const g = groups[k]; if (g.items.length >= KINDS[k].max) continue;
        const side = Math.random() < 0.5 ? -1 : 1, far = Math.random(), x = k === 'arch' ? 0 : side * (p[2] + (p[3] - p[2]) * far * far);
        const it = { x, y: p[6] ? rnd(p[6][0], p[6][1]) : 0, d: at + rnd(0, 4), s: rnd(p[4], p[5]), ry: (k === 'fence' || k === 'arch') ? 0 : (k === 'house' || k === 'house2') ? (side > 0 ? -1.2 : 1.2) + rnd(-0.4, 0.4) : rnd(0, 6.28) };
        if (this.riverAt < Infinity && it.d >= this.riverAt && Math.abs(x) < 9.6 && k !== 'lily' && k !== 'arch') it.x = side * rnd(10, 24);
        g.items.push(it);
      }
    }
  },

  update(dt, dtReal, camX, camY) {
    const dd = S.v * dt;
    if (zone !== 'none') this.grow(dd, S.dist - C.SPAWN_Z);
    grassTex.offset.y = (S.dist / 20) % 1;
    // 空: カメラについてくる(とても遠い物なので)。カーブ・みずうみを回る動きで 横に流れる
    skyPan = clamp(skyPan - bend.value.x * 9000 * dt, -70, 70);
    skyPan = damp(skyPan, 0, 0.15, dt);
    sky.material.map.offset.x = this.angle * 0.28;
    sky.position.set(camX + skyPan, camY + (skyReady ? 300 * (0.5 - skyH) : 30) + bend.value.y * 9000, -330);
    if (arena.visible) {
      arena.position.set(0, 0, -(this.arenaAt - S.dist) - 24);
      arena.rotation.y = this.angle;
      arenaWater.material.map.offset.y -= dtReal * 0.02;
    }
  },

  // 道・川の帯を、見える分だけ 置く
  placeStrip(s, d0, d1, flow) {
    const zN = clamp(-(d0 - S.dist), -300, 40), zF = clamp(-(d1 - S.dist), -300, 40), len = zN - zF;
    if (len < 0.5) { s.m.visible = false; return; }
    s.m.visible = true;
    s.m.scale.set(s.w, 1, len); s.m.position.z = (zN + zF) / 2;
    s.tex.repeat.set(1, len / s.tile);
    s.tex.offset.y = (((S.dist - zN) / s.tile + flow) % 1 + 1) % 1;
  },

  draw(t) {
    this.placeStrip(strips.road, -1e6, this.riverAt, 0);
    this.placeStrip(strips.river, this.riverAt, this.riverEnd, t * 0.35);
    for (const k in groups) {
      const g = groups[k], b = g.batch, its = g.items; b.begin();
      for (let i = its.length - 1; i >= 0; i--) {
        const it = its[i], z = -(it.d - S.dist);
        if (z > 24) { its[i] = its[its.length - 1]; its.pop(); continue; }
        b.add(it.x, it.y, z, it.s, it.s, it.s, it.ry);
      }
      b.end();
    }
  },
};
