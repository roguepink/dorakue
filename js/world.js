// 世界の見た目: 道・地面・わきを流れる物・空・遠くの山・光・霧。章の theme(js/chapters/chNN.js)で決まる。
import * as THREE from '../vendor/three/build/three.module.js';
import { Engine, Batch } from './engine.js';
import { P, merge, box, sph, cyl, cone, ico, lambert, canvasTex } from './geo.js';
import { Fx, rgb } from './fx.js';
import { rnd } from './util.js';

const L = 130;            // 物を並べる長さ(これで ぐるぐる回す)
const NEAR = 14;          // ここを過ぎたら奥へ戻る

// ---- わきの物の形(色は theme から)。足したいときは ここに1つ書いて、theme.props の kind に名前を書く
export const PROPS = {
  tree: (c) => merge([P(cyl(0.22, 0.3, 1.6, 6), c[1], { p: [0, 0.8, 0] }), P(ico(1.15, 0), c[0], { p: [0, 2.3, 0], s: [1, 0.9, 1] }), P(ico(0.8, 0), c[0], { p: [0.5, 3.0, 0.2] })]),
  pine: (c) => merge([P(cyl(0.2, 0.28, 1.2, 6), c[1], { p: [0, 0.6, 0] }), P(cone(1.3, 1.8, 7), c[0], { p: [0, 1.9, 0] }), P(cone(1.0, 1.6, 7), c[0], { p: [0, 2.9, 0] }), P(cone(0.65, 1.3, 7), c[0], { p: [0, 3.8, 0] })]),
  bigtree: (c) => merge([P(cyl(0.7, 1.0, 9, 7), c[1], { p: [0, 4.5, 0] }), P(ico(3.4, 0), c[0], { p: [0, 9.5, 0], s: [1.2, 0.7, 1.2] }), P(ico(2.2, 0), c[0], { p: [1.8, 8.2, 1] }), P(cyl(0.2, 0.3, 2.4, 5), c[1], { p: [1.3, 6.4, 0], r: [0, 0, -0.9] })]),
  bush: (c) => merge([P(ico(0.6, 0), c[0], { p: [0, 0.4, 0], s: [1.2, 0.8, 1] }), P(ico(0.42, 0), c[0], { p: [0.5, 0.35, 0.2] })]),
  rock: (c) => merge([P(ico(0.7, 0), c[0], { p: [0, 0.35, 0], s: [1.2, 0.8, 1], shade: 0.6 }), P(ico(0.4, 0), c[0], { p: [0.6, 0.2, 0.3], shade: 0.6 })]),
  flower: (c) => merge([P(cyl(0.03, 0.03, 0.4, 4), '#3d8a35', { p: [0, 0.2, 0] }), P(ico(0.14, 0), c[0], { p: [0, 0.45, 0] }), P(cyl(0.03, 0.03, 0.3, 4), '#3d8a35', { p: [0.3, 0.15, 0.1] }), P(ico(0.11, 0), c[1] || c[0], { p: [0.3, 0.34, 0.1] })]),
  fence: (c) => merge([P(box(0.14, 0.9, 0.14), c[0], { p: [0, 0.45, -1.2] }), P(box(0.14, 0.9, 0.14), c[0], { p: [0, 0.45, 1.2] }), P(box(0.08, 0.12, 2.8), c[0], { p: [0, 0.7, 0] }), P(box(0.08, 0.12, 2.8), c[0], { p: [0, 0.38, 0] })]),
  mushroom: (c) => merge([P(cyl(0.16, 0.22, 0.6, 6), '#efe6d2', { p: [0, 0.3, 0] }), P(sph(0.5, 7, 4), c[0], { p: [0, 0.6, 0], s: [1, 0.6, 1] }), P(ico(0.09, 0), '#ffffff', { p: [0.2, 0.82, 0.2] }), P(ico(0.08, 0), '#ffffff', { p: [-0.25, 0.78, -0.1] })]),
  stalagmite: (c) => merge([P(cone(0.6, 2.4, 6), c[0], { p: [0, 1.2, 0], shade: 0.5 }), P(cone(0.35, 1.3, 5), c[0], { p: [0.6, 0.65, 0.3], shade: 0.5 })]),
  crystal: (c) => merge([P(ico(0.5, 0), c[0], { p: [0, 0.8, 0], s: [0.6, 1.7, 0.6], shade: 0.85 }), P(ico(0.3, 0), c[0], { p: [0.45, 0.4, 0.1], s: [0.6, 1.5, 0.6], r: [0, 0, -0.5], shade: 0.85 }), P(ico(0.4, 0), c[1] || '#555', { p: [0, 0.1, 0], s: [1.6, 0.5, 1.4] })]),
  torch: (c) => merge([P(cyl(0.07, 0.09, 1.7, 5), '#5a4030', { p: [0, 0.85, 0] }), P(cyl(0.16, 0.1, 0.2, 6), '#444', { p: [0, 1.75, 0] }), P(cone(0.17, 0.5, 5), c[0], { p: [0, 2.1, 0], shade: 1 })]),
  wallrock: (c) => merge([P(box(4, 9, 5), c[0], { p: [0, 4.5, 0], r: [0, 0.3, 0.06], shade: 0.35 }), P(box(3, 5, 4), c[0], { p: [1.5, 2.5, 2.4], r: [0, -0.4, -0.1], shade: 0.35 }), P(cone(1.2, 3.5, 5), c[1] || c[0], { p: [0.5, 10.5, 0], shade: 0.5 })]),
  windmill: (c) => merge([P(cyl(0.9, 1.3, 4.5, 7), c[0], { p: [0, 2.25, 0] }), P(cone(1.2, 1.4, 7), c[1], { p: [0, 5.2, 0] }), P(box(0.25, 5.2, 0.08), '#f4ead0', { p: [0, 4.3, 1.2], r: [0, 0, 0.6] }), P(box(0.25, 5.2, 0.08), '#f4ead0', { p: [0, 4.3, 1.2], r: [0, 0, 0.6 + Math.PI / 2] })]),
  stump: (c) => merge([P(cyl(0.45, 0.55, 0.5, 7), c[0], { p: [0, 0.25, 0] }), P(cyl(0.38, 0.38, 0.04, 7), c[1] || '#d9c08a', { p: [0, 0.52, 0] })]),
  // 道をまたぐ物(頭の上を通りすぎる = 奥行きを感じる)
  archWood: (c) => merge([P(box(0.5, 6.4, 0.5), c[0], { p: [-6, 3.2, 0] }), P(box(0.5, 6.4, 0.5), c[0], { p: [6, 3.2, 0] }), P(box(13.4, 0.6, 0.6), c[0], { p: [0, 6.5, 0] }), P(box(14.2, 0.35, 0.7), c[1], { p: [0, 7.2, 0] }), P(box(2.2, 1.4, 0.1), c[2] || '#d33', { p: [-3, 5.5, 0] }), P(box(2.2, 1.4, 0.1), c[3] || '#36c', { p: [3, 5.5, 0] })]),
  archBranch: (c) => merge([P(cyl(0.7, 1.0, 9, 7), c[1], { p: [-7, 4.3, 0], r: [0, 0, -0.18] }), P(cyl(0.7, 1.0, 9, 7), c[1], { p: [7, 4.3, 0], r: [0, 0, 0.18] }), P(cyl(0.35, 0.5, 9, 6), c[1], { p: [-2.6, 8.6, 0], r: [0, 0, -1.25] }), P(cyl(0.35, 0.5, 9, 6), c[1], { p: [2.6, 8.6, 0], r: [0, 0, 1.25] }), P(ico(3.2, 0), c[0], { p: [-4, 10.2, 0], s: [1.5, 0.6, 1.2] }), P(ico(3.2, 0), c[0], { p: [4, 10.4, 0.5], s: [1.5, 0.6, 1.2] }), P(ico(2.6, 0), c[0], { p: [0, 11, -0.5], s: [1.6, 0.5, 1.2] })]),
  archRock: (c) => merge([P(box(3, 8, 3), c[0], { p: [-7, 4, 0], r: [0, 0.3, 0.1], shade: 0.4 }), P(box(3, 8, 3), c[0], { p: [7, 4, 0], r: [0, -0.3, -0.1], shade: 0.4 }), P(box(15, 2.4, 3), c[0], { p: [0, 8.8, 0], r: [0, 0, 0.04], shade: 0.5 }), P(cone(0.5, 2, 5), c[1] || c[0], { p: [-2.5, 6.8, 0], r: [Math.PI, 0, 0] }), P(cone(0.4, 1.5, 5), c[1] || c[0], { p: [1.5, 7, 0.5], r: [Math.PI, 0, 0] }), P(cone(0.6, 2.4, 5), c[1] || c[0], { p: [3.6, 6.6, -0.4], r: [Math.PI, 0, 0] })]),
};

let ground = null, road = null, sky = null, skyTex = null, roadTex = null, groundTex = null;
let groups = [];          // [{ batch, items:[{x,z0,s,ry}], glow }]
let farMesh = null;
let theme = null, flick = 0;

function drawSky(c, w, h, t) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, t.sky[0]); g.addColorStop(0.5, t.sky[1]); g.addColorStop(0.76, t.sky[2]); g.addColorStop(0.8, t.fog[0]); g.addColorStop(1, t.fog[0]);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (t.stars) { c.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 70; i++) c.fillRect(Math.random() * w, Math.random() * h * 0.6, 1.5, 1.5); }
  if (t.clouds !== false && !t.stars) {
    c.fillStyle = t.cloud || 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 9; i++) { const x = Math.random() * w, y = h * (0.2 + Math.random() * 0.45), s = 10 + Math.random() * 16; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + k * s * 0.7, y + (k % 2) * 3, s, s * 0.45, 0, 0, 6.283); c.fill(); } }
  }
}
function drawRoad(c, w, h, r) {
  c.fillStyle = r.base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { c.fillStyle = Math.random() < 0.5 ? r.dark : r.line; c.globalAlpha = 0.35; const s = 1 + Math.random() * 3; c.fillRect(Math.random() * w, Math.random() * h, s * 1.6, s); }
  c.globalAlpha = 0.25; c.fillStyle = r.dark; c.fillRect(w * 0.27, 0, w * 0.06, h); c.fillRect(w * 0.67, 0, w * 0.06, h);
  c.globalAlpha = 1; c.fillStyle = r.dark; c.fillRect(0, 0, w * 0.045, h); c.fillRect(w * 0.955, 0, w * 0.045, h);
  c.fillStyle = r.line; for (let y = 0; y < h; y += 32) { c.fillRect(w * 0.008, y + 4, w * 0.03, 20); c.fillRect(w * 0.962, y + 18, w * 0.03, 20); }
}
function drawGround(c, w, h, g) {
  c.fillStyle = g.base; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { c.fillStyle = Math.random() < 0.6 ? g.dark : (g.light || g.base); c.globalAlpha = 0.5; const s = 2 + Math.random() * 5; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, s, s * 0.6, 0, 0, 6.283); c.fill(); }
  c.globalAlpha = 1;
}

export const World = {
  theme: null,
  init() {
    const gg = new THREE.PlaneGeometry(260, 150); gg.rotateX(-Math.PI / 2);
    ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ color: 0xffffff }));
    ground.position.set(0, -0.02, -63);
    const rg = new THREE.PlaneGeometry(10.6, 150); rg.rotateX(-Math.PI / 2);
    road = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color: 0xffffff }));
    road.position.set(0, 0, -63);
    sky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, depthWrite: false }));
    sky.renderOrder = -10;
    Engine.scene.add(ground, road, sky);
  },

  setTheme(t) {
    theme = this.theme = t;
    const E = Engine;
    // 空(絵が無くても 色のグラデーションで動く。絵 img/bg/chNN.jpg が あれば あとから貼りかえる)
    if (skyTex) skyTex.dispose();
    skyTex = canvasTex(64, 256, (c, w, h) => drawSky(c, w, h, t));
    sky.material.map = skyTex; sky.material.needsUpdate = true;
    sky.scale.set(560, 240, 1); sky.position.set(0, 62, -190);
    if (t.bg) {
      const want = t;
      new THREE.TextureLoader().load(t.bg, (tex) => {
        if (theme !== want) { tex.dispose(); return; }
        tex.colorSpace = THREE.SRGBColorSpace;
        const a = tex.image.width / tex.image.height, hgt = 200;
        sky.material.map = tex; sky.material.needsUpdate = true;
        sky.scale.set(hgt * a, hgt, 1); sky.position.set(0, 6.4 + hgt * (0.5 - (t.bgHorizon || 0.34)), -190);
      }, undefined, () => { /* 絵が無い → グラデーションのまま */ });
    }
    E.scene.background = new THREE.Color(t.fog[0]);
    E.scene.fog.color.set(t.fog[0]); E.scene.fog.near = t.fog[1]; E.scene.fog.far = t.fog[2];
    const l = t.light;
    E.hemi.color.set(l.sky); E.hemi.groundColor.set(l.ground); E.hemi.intensity = l.hemi;
    E.sun.color.set(l.sun); E.sun.intensity = l.sunI; E.sun.position.fromArray(l.sunDir || [-4, 10, 6]);
    E.torch.intensity = t.torch || 0; if (t.torchColor) E.torch.color.set(t.torchColor);
    // 道と地面
    if (roadTex) roadTex.dispose(); if (groundTex) groundTex.dispose();
    roadTex = canvasTex(128, 256, (c, w, h) => drawRoad(c, w, h, t.road), { repeat: true }); roadTex.repeat.set(1, 15);
    groundTex = canvasTex(128, 128, (c, w, h) => drawGround(c, w, h, t.ground), { repeat: true }); groundTex.repeat.set(26, 15);
    road.material.map = roadTex; road.material.needsUpdate = true;
    ground.material.map = groundTex; ground.material.needsUpdate = true;
    // わきの物
    for (const g of groups) { E.scene.remove(g.batch.mesh); g.batch.mesh.geometry.dispose(); }
    groups = [];
    for (const p of t.props || []) {
      const make = PROPS[p.kind]; if (!make) { console.warn('わきの物の名前が ちがいます:', p.kind); continue; }
      const isArch = p.kind.startsWith('arch');
      const n = isArch ? Math.max(1, Math.round(L / (p.every || 65))) : p.n;
      const batch = new Batch(make(p.c), lambert(), n, { colors: false });
      const items = [];
      for (let i = 0; i < n; i++) {
        if (isArch) { items.push({ x: 0, z0: (i + 0.5) * (L / n), s: p.s ? p.s[0] : 1.1, sy: p.sy || 1.75, ry: 0 }); continue; }   // 頭の上を通る物は 高く(カメラに かぶらないように)
        const side = p.side ? p.side : (i % 2 ? 1 : -1);
        const near = p.near != null ? p.near : 6.5, far = p.far != null ? p.far : 20;
        items.push({ x: side * rnd(near, far), z0: (i + Math.random()) * (L / n), s: rnd(p.s[0], p.s[1]), ry: p.ry != null ? p.ry : rnd(0, 6.28) });
      }
      groups.push({ batch, items, glow: p.glow ? rgb(p.glow) : null, glowY: p.glowY || 1, glowS: p.glowS || 2.2 });
    }
    // 遠くの山(流れない。霧にとけない色で、空の手前に置く)
    if (farMesh) { E.scene.remove(farMesh); farMesh.geometry.dispose(); farMesh = null; }
    if (t.far) {
      const parts = [];
      for (let i = 0; i < 16; i++) {
        const x = -150 + i * 20 + rnd(-6, 6), h = rnd(14, 34) * (t.far.h || 1), w = rnd(18, 30);
        parts.push(P(cone(w, h, 5), t.far.c, { p: [x, h / 2 - 1, rnd(-8, 8)], r: [0, rnd(0, 6), 0], shade: 0.75 }));
      }
      farMesh = new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
      farMesh.position.set(0, 0, -150); farMesh.renderOrder = -5;
      E.scene.add(farMesh);
    }
  },

  update(dt, scroll, partyX) {
    if (!theme) return;
    const d = scroll * dt / 10;
    roadTex.offset.y += d; groundTex.offset.y += d;
    if (theme.torch) { flick += dt * 13; Engine.torch.intensity = theme.torch * (0.9 + 0.1 * Math.sin(flick) + 0.05 * Math.sin(flick * 2.7)); Engine.torch.position.x = partyX; }
  },

  // dist = 進んだ距離
  draw(dist) {
    if (!theme) return;
    sky.position.x = Engine.camera.position.x * 0.9;
    if (farMesh) farMesh.position.x = Engine.camera.position.x * 0.6;
    for (const g of groups) {
      const b = g.batch; b.begin();
      for (const it of g.items) {
        const z = -L + NEAR + ((it.z0 + dist) % L);
        b.add(it.x, 0, z, it.s, it.sy || it.s, it.s, it.ry);
        if (g.glow && z > -70) { const k = 0.75 + 0.25 * Math.sin(flick * 1.7 + it.z0); Fx.g(it.x, g.glowY * it.s, z, g.glowS * it.s, g.glow, k); }
      }
      b.end();
    }
  },
};
