// 章のしかけ(道の上の あぶない物): 転がる丸太・倒れてくる木・落石。
//   足すときは HAZARDS に1つ書く。{ make() 形, init(h,o), update(h,dt) → false で消える, draw(h,batch) }
import { G } from './state.js';
import { Batch } from './engine.js';
import { P, merge, cyl, ico, lambert } from './geo.js';
import { Fx } from './fx.js';
import { Sfx } from './sfx.js';
import { Party } from './party.js';
import { Zones } from './bullets.js';
import { Engine } from './engine.js';

const batches = {};
const dmgOf = (v) => v * G.scale.dmg;
// 横に長い物(丸太・倒れた木)に さわったか
function touchBar(h, dmg) {
  for (const m of Party.members) {
    if (!m.alive || h.hit.has(m.id)) continue;
    if (Math.abs(m.z - h.z) < 0.75 && m.x > h.x - h.hw - 0.3 && m.x < h.x + h.hw + 0.3) { h.hit.add(m.id); Party.hit(m, dmg); }
  }
}

export const HAZARDS = {
  // 転がる丸太(1章): 道の一部をふさいで転がってくる。あいている方へ よける
  log: {
    make: () => merge([P(cyl(0.55, 0.55, 1, 9), '#9a6a3a', { r: [0, 0, Math.PI / 2], shade: 0.6 }), P(cyl(0.56, 0.56, 0.06, 9), '#d9b87a', { p: [0.5, 0, 0], r: [0, 0, Math.PI / 2] }), P(cyl(0.56, 0.56, 0.06, 9), '#d9b87a', { p: [-0.5, 0, 0], r: [0, 0, Math.PI / 2] })]),
    init(h, o) { h.hw = o.hw || 2.4; h.speed = o.speed || 6; h.rot = 0; },
    update(h, dt) { h.z += (G.scroll + h.speed) * dt; h.rot += dt * 9; touchBar(h, dmgOf(14)); return h.z < 9; },
    draw(h, b) { b.add(h.x, 0.55, h.z, h.hw * 2, 1, 1, 0, h.rot, 0); if (h.z < -2) Fx.warnRect.add(h.x, 0.04, Math.min(-1, h.z + 7), h.hw * 2, 1, 12, 0, 0, 0, 0.85, 0.15, 0.1); Fx.shadow.add(h.x, 0.03, h.z, h.hw * 2.2, 1, 1.6); },
  },
  // 倒れてくる木(2章): 道のわきの木が、赤い所へ倒れる。倒れたあとも じゃま
  tree: {
    make: () => merge([P(cyl(0.4, 0.5, 5.6, 7), '#6a4a2a', { p: [0, 2.8, 0], shade: 0.6 }), P(ico(1.5, 0), '#2f7a3a', { p: [0, 6, 0] }), P(ico(1.1, 0), '#3a8a44', { p: [0.4, 7.1, 0.2] })]),
    init(h, o) { h.side = o.side || (h.x < 0 ? -1 : 1); h.hw = 2.8; h.x = h.side * 2.3; h.fall = 0; h.fell = false; },
    update(h, dt) {
      h.z += G.scroll * dt;
      if (h.z > -11 && h.fall < 1) { h.fall = Math.min(1, h.fall + dt / 0.6); if (h.fall >= 1 && !h.fell) { h.fell = true; Engine.shake(0.5); Sfx.play('slam'); Fx.burst(h.x, 0.4, h.z, '#8ad06a', 12, 5, 0.5, 0.5); } }
      if (h.fell) touchBar(h, dmgOf(15));
      return h.z < 9;
    },
    draw(h, b) {
      const a = h.fall * h.fall * (Math.PI / 2 - 0.06);
      b.add(h.side * 5.4, 0, h.z, 1, 1, 1, 0, 0, h.side * a);
      if (!h.fell && h.z > -46) Fx.warnRect.add(h.x, 0.05, h.z, h.hw * 2, 1, 1.6, 0, 0, 0, 0.95 * (0.7 + 0.3 * Math.sin(h.z * 3)), 0.15, 0.1);
    },
  },
  // 落石(3章): 赤い丸に 岩が落ちてくる
  rock: {
    make: () => merge([P(ico(1, 0), '#7a7468', { shade: 0.5 })]),
    init(h, o) {
      h.r = o.r || 1.35; h.land = false;
      // o.t を書くと「その場に t 秒後」(ボスの技など)。書かなければ 道といっしょに流れて、隊の少し前で落ちる
      const t = o.t || Math.max(0.9, (-2.5 - h.z) / Math.max(1, G.scroll));
      h.zone = Zones.add({ shape: 'circle', x: h.x, z: h.z, r: h.r, t, dmg: dmgOf(o.dmg || 16), ground: !o.t, quiet: true, onFire: (z) => { h.land = true; h.lt = 0; h.z = z.z; Engine.shake(0.45); Sfx.play('slam'); Fx.burst(h.x, 0.4, h.z, '#c8c0b0', 12, 5, 0.5, 0.5); Fx.ringOut(h.x, h.z, 0.4, h.r * 1.3, 0.3, '#ffb070'); } });
    },
    update(h, dt) { if (h.land) { h.lt += dt; h.z += G.scroll * dt; return h.lt < 0.5; } h.z = h.zone.z; return true; },
    draw(h, b) {
      if (h.land) { const s = h.r * (1 - h.lt * 1.6); if (s > 0) b.add(h.x, s * 0.5, h.z, s, s * 0.7, s); return; }
      const t = h.zone.t; if (t < 0.7) { const y = t / 0.7 * 13; b.add(h.x, y + h.r * 0.6, h.z, h.r * 0.9, h.r * 0.9, h.r * 0.9, t * 6, t * 4, 0); Fx.shadow.add(h.x, 0.04, h.z, h.r * 2 * (1 - t), 1, h.r * 2 * (1 - t)); }
    },
  },
};

export const Hazards = {
  // kind = HAZARDS の名前、x = 左右、o = { z, … }
  add(kind, x, o = {}) {
    const def = HAZARDS[kind]; if (!def) { console.warn('しかけの名前が ちがいます:', kind); return null; }
    if (!batches[kind]) batches[kind] = new Batch(def.make(), lambert(), def.max || 12, { colors: false });
    const h = { kind, def, x, z: o.z != null ? o.z : -56, hit: new Set(), t: 0 };
    def.init(h, o);
    G.hazards.push(h);
    return h;
  },
  update(dt) {
    if (G.freezeT > 0) { for (const h of G.hazards) h.z += 0; }
    const list = G.hazards;
    for (let i = list.length - 1; i >= 0; i--) { const h = list[i]; h.t += dt; if (!h.def.update(h, dt)) list.splice(i, 1); }
  },
  draw() {
    for (const k in batches) batches[k].begin();
    for (const h of G.hazards) h.def.draw(h, batches[h.kind]);
    for (const k in batches) batches[k].end();
  },
};
