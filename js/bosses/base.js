// ボス・中ボスの土台。ボスを足すときは、js/bosses/ に1つファイルを作って defBoss('名前', {…}) を書き、index.js に1行足す。
//   def = { name, hpKey(config.js の BOSS_HP の名前), r 当たりの半径, y0 ふだんの高さ, color, mid: 中ボス,
//           build(mat) → { group, …部品 }, anim(b, dt) 体の動き, attacks: [わざ…], big: 大わざ(このあと弱点が出る), weakAt(b) → [x,y,z] 弱点の場所,
//           kakusei: 第2形態(5章から。{ at: 0.5, attack: わざ }) }
//   わざは function*(b) { … yield 秒; … } の形(yield した秒だけ待つ)。中で下の B.〜 を使う。
import * as THREE from '../../vendor/three/build/three.module.js';
import { CONFIG } from '../config.js';
import { G } from '../state.js';
import { Engine } from '../engine.js';
import { Enemies } from '../enemies.js';
import { EBullets, Zones } from '../bullets.js';
import { Hazards } from '../hazards.js';
import { Party } from '../party.js';
import { Fx } from '../fx.js';
import { Sfx } from '../sfx.js';
import { clamp, damp, rnd } from '../util.js';

export const BOSSES = {};
export function defBoss(id, def) { def.id = id; BOSSES[id] = def; }
const D = (v) => v * G.scale.dmg;

// ---- わざの部品
export const B = {
  leaderX() { const l = Party.leader(); return l ? l.x : 0; },
  // 扇の形に n 発
  fan(b, n, spread, speed, o = {}) {
    const l = Party.leader(), tx = l ? l.x : 0, tz = l ? l.z : 0;
    const base = Math.atan2(tx - b.x, tz - (b.z + b.r));
    for (let i = 0; i < n; i++) { const a = base + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread) + (o.off || 0); EBullets.fire(Object.assign({ x: b.x, z: b.z + b.r, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, dmg: D(o.dmg || 10) }, o.b || {})); }
    Sfx.play('shoot');
  },
  // 道いっぱいの弾の壁(gapX を中心に gapW だけ あいている → たて でよける)
  wall(b, gapX, gapW, speed, o = {}) {
    for (let x = -4.6; x <= 4.61; x += 0.92) { if (Math.abs(x - gapX) < gapW / 2) continue; EBullets.fire(Object.assign({ x, z: b.z + b.r, vx: 0, vz: speed, dmg: D(o.dmg || 10), color: '#ffb04a' }, o.b || {})); }
    Sfx.play('shoot');
  },
  circle(x, z, r, t, dmg, o = {}) { return Zones.add(Object.assign({ shape: 'circle', x, z, r, t, dmg: D(dmg) }, o)); },
  rect(x, z, hw, hd, t, dmg, o = {}) { return Zones.add(Object.assign({ shape: 'rect', x, z, hw, hd, t, dmg: D(dmg) }, o)); },
  rock(x, z, t, r = 1.3, dmg = 15) { return Hazards.add('rock', x, { z, t, r, dmg }); },
  summon(b, type, n, o = {}) {
    for (let i = 0; i < n; i++) { const x = n === 1 ? b.x : -4 + 8 * (i / (n - 1)); Enemies.spawn(type, clamp(x + rnd(-0.3, 0.3), -4.5, 4.5), b.z + 2 + rnd(0, 2), o); }
  },
  // とぶ(x,z へ dur 秒で。h = 高さ)
  leap(b, x, z, dur, h = 5) { b.lp = { x0: b.x, z0: b.z, x1: x, z1: z, t: 0, dur, h }; },
  moveTo(b, x, sp = 4) { b.tx = clamp(x, -3.4, 3.4); b.moveSp = sp; },
  weak(b, t = CONFIG.WEAK_TIME) { b.weak = true; b.weakT = t; Sfx.play('weak'); Fx.num(b.x, b.y + b.r + 1.5, b.z, 'じゃくてん!', 'big'); },
  warn() { Sfx.play('warn'); },
};

export const Bosses = {
  spawn(id, o = {}) {
    const def = BOSSES[id]; if (!def) { console.warn('ボスの名前が ちがいます:', id); return null; }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const model = def.build(mat);
    const hp = CONFIG.BOSS_HP[def.hpKey || id] * CONFIG.DIFF[G.diff].hp * (G.buffs.curse ? CONFIG.GATE.curseHp : 1) * (o.hpMul || 1);
    const z = CONFIG.BOSS_Z;
    const b = Enemies.addBig({
      type: id, def, name: def.name, mid: !!def.mid, color: def.color,
      x: 0, y: def.y0 || 0, z: z - 40, r: def.r, hp, maxHp: hp, xp: def.mid ? 30 : 60, gold: def.mid ? 40 : 120, numY: def.numY || def.r + 1,
      model, mat, state: 'intro', it: 0, tx: 0, moveSp: 3, baseY: def.y0 || 0, atkI: 0, sinceBig: 0, script: null, wait: 0, weak: false, weakT: 0, lp: null, invul: true, phase: 1,
      upd, drw, startDeath, dispose,
    });
    Engine.scene.add(model.group);
    model.group.position.set(b.x, b.y, b.z);
    if (!def.mid) { Engine.focus(2.5, 3.4, z + 10, 0, (def.y0 || 0) + def.r * 0.8, z, 2.0); Sfx.play('bossin'); } else Sfx.play('warn');
    return b;
  },
};

function nextScript(b) {
  const def = b.def;
  if (b.phase2Pending) { b.phase2Pending = false; b.script = kakuseiIntro(b); return; }
  if (def.big && b.sinceBig >= (def.bigEvery || 3)) { b.sinceBig = 0; b.script = bigThenWeak(b); return; }
  const list = b.phase === 2 && def.kakusei && def.kakusei.attack ? def.attacks.concat([def.kakusei.attack]) : def.attacks;
  b.script = list[b.atkI % list.length](b); b.atkI++; b.sinceBig++;
}
function* bigThenWeak(b) { yield* b.def.big(b); B.weak(b); yield CONFIG.WEAK_TIME; if (b.def.afterWeak) yield* b.def.afterWeak(b); }
function* kakuseiIntro(b) {
  b.invul = true; b.phase = 2; b.name = b.def.name + '・かくせい';
  Fx.flash('#ff4040', 0.4, 500); Engine.shake(0.9); Sfx.play('bossin');
  b.mat.color.set(b.def.kakusei.color || '#ff9a9a');
  yield 1.2; b.invul = false;
}

function upd(b, dt) {
  const def = b.def;
  b.it += dt;
  if (b.state === 'intro') {
    const dur = def.mid ? 1.1 : 2.0, k = Math.min(1, b.it / dur);
    b.z = CONFIG.BOSS_Z - 40 * (1 - k) * (1 - k); b.y = b.baseY;
    if (k >= 1) { b.state = 'fight'; b.invul = false; b.wait = 0.6; Engine.shake(0.7); Sfx.play('slam'); Fx.ringOut(b.x, b.z, 1, b.r * 3, 0.4, def.color); }
  } else if (b.state === 'fight') {
    const spd = b.phase === 2 ? 1.3 : 1;
    if (b.lp) {
      const l = b.lp; l.t += dt * spd; const k = Math.min(1, l.t / l.dur);
      b.x = l.x0 + (l.x1 - l.x0) * k; b.z = l.z0 + (l.z1 - l.z0) * k; b.y = b.baseY + Math.sin(k * Math.PI) * l.h;
      if (k >= 1) { b.lp = null; b.tx = b.x; }
    } else { b.x += clamp(b.tx - b.x, -b.moveSp * dt, b.moveSp * dt); b.y = damp(b.y, b.baseY, 6, dt); }
    if (b.weak) { b.weakT -= dt; if (b.weakT <= 0) b.weak = false; }
    if (def.kakusei && b.phase === 1 && b.hp < b.maxHp * (def.kakusei.at || 0.5)) { b.phase = 1.5; b.phase2Pending = true; }
    b.wait -= dt * spd;
    let guard = 0;
    while (b.wait <= 0 && guard++ < 20) {
      if (!b.script) nextScript(b);
      const r = b.script.next();
      if (r.done) { b.script = null; b.wait += def.mid ? 0.8 : 0.55; } else b.wait += r.value || 0;
    }
  } else if (b.state === 'dying') {
    b.dt0 += dt;
    if (Math.random() < dt * 14) { Fx.burst(b.x + rnd(-b.r, b.r), b.y + rnd(0, b.r * 2), b.z + rnd(-1, 1), def.color, 8, 6, 0.8, 0.5); Sfx.play('kill'); }
    if (b.dt0 > (def.mid ? 0.7 : 1.5)) {
      Fx.flash('#ffffff', 0.7, 500); Fx.pillar(b.x, b.z, '#fff6c0', 1.0, b.r * 2, 16); Engine.shake(1);
      Sfx.play(def.mid ? 'bigkill' : 'bossdown');
      Enemies.kill(b);
      if (G.hook.bossDown) G.hook.bossDown(b);
    }
  }
  if (def.anim) def.anim(b, dt);
}
function drw(b) {
  const g = b.model.group;
  let sc = 1, sy = 1;
  if (b.state === 'dying') { const k = Math.min(1, b.dt0 / (b.def.mid ? 0.7 : 1.5)); sc = 1 - 0.25 * k; sy = 1 - 0.5 * k; g.rotation.z = Math.sin(b.dt0 * 40) * 0.08; }
  g.position.set(b.x, b.y, b.z); g.scale.set(sc * (b.def.scale || 1), sy * (b.def.scale || 1), sc * (b.def.scale || 1));
  const f = b.flash > 0 ? 0.55 : (b.weak ? 0.12 + 0.1 * Math.sin(b.it * 14) : 0);
  b.mat.emissive.setRGB(f, f, b.weak && b.flash <= 0 ? f * 0.3 : f);
  const sh = b.r * 2.6 * (1 - Math.min(0.6, (b.y - b.baseY) * 0.06));
  Fx.shadow.add(b.x, 0.03, b.z, sh, 1, sh);
  if (b.weak && b.def.weakAt) { const p = b.def.weakAt(b); Fx.g(p[0], p[1], p[2], 2.6 + Math.sin(b.it * 12) * 0.5, [1, 0.9, 0.3], 1); Fx.g(p[0], p[1], p[2], 1.1, [1, 1, 1], 1); }
}
function startDeath(b) {
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dt0 = 0; b.invul = true; b.weak = false; b.script = null; b.lp = null;
  // たおした瞬間: 時間がゆっくり・敵の弾が消える
  Engine.slow(0.3, b.def.mid ? 0.8 : 1.6); EBullets.clear(true); G.zones.length = 0;
  for (const e of G.enemies) if (!e.big && !e.dead) Enemies.kill(e, { depth: 9 });
  Fx.flash('#ffffff', 0.5, 300);
}
function dispose(b) {
  Engine.scene.remove(b.model.group);
  b.model.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  b.mat.dispose();
}
