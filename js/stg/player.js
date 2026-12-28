// 隊(シューティング版): 動かす・たいれつ・自動連射・ロックオン・くるりん・ひっさつ・当たり。
//   仲間の体は 走る版の buildHero(js/heroes.js)を使い、飛ぶ姿勢だけ ここでつける。
//   仲間は Pl.setParty(['allen','leaf',…]) で入れかえる(最大4人)。弾は cfg.js の SHOT、とくぎは TRAIT、ひっさつに足す物は ULT_ADD(体は js/heroes.js の buildHero)。
import * as THREE from '../../vendor/three/build/three.module.js';
import { Engine, Batch } from '../engine.js';
import { buildHero } from '../heroes.js';
import { P, merge, box } from '../geo.js';
import { C } from './cfg.js';
import { S, View, lam } from './core.js';
import { Fx, rgb, WHITE } from './fx.js';
import { Enemies, EB } from './enemy.js';
import { Pow } from './power.js';
import { Sfx } from '../sfx.js';
import { clamp, damp, rnd, TAU } from '../util.js';

const e0 = (l) => !!(l.e && l.e.part);      // ボスへ 飛ぶ光か
export const PARTY = ['allen', 'garudo', 'mina', 'clif'];       // はじめの4人(先頭は いつも アレン)。入れかえは Pl.setParty([...])

// ---- 入力: 画面のどこでも 指をすべらせる(動かした分だけ動く)。すばやく横にはらうと くるりん
export const In = {
  dx: 0, dy: 0, held: false, released: false, flick: 0, sens: 1,
  flickX: 0, _log: [], _mute: 0,      // flickX = はらった時に もう 動いてしまった分(くるりんの 動きから 引く)
  keys: {}, onKey: null, onFirst: null, _id: null, _x: 0, _y: 0, _hist: [], _t0: 0, _x0: 0, _y0: 0,
  init(el) {
    const first = () => { if (this.onFirst) { const f = this.onFirst; this.onFirst = null; f(); } };
    el.addEventListener('pointerdown', (e) => {
      first();
      if (this._id != null) return;
      this._id = e.pointerId; this._x = this._x0 = e.clientX; this._y = this._y0 = e.clientY; this._t0 = performance.now(); this._hist.length = 0; this.held = true;
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* 古い端末 */ }
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this._id) return;
      if (performance.now() > this._mute) { this.dx += e.clientX - this._x; this.dy += e.clientY - this._y; } this._x = e.clientX; this._y = e.clientY;
      // 押したまま すばやく横に はらった(0.09秒で 画面の幅の 26% より多く動いた)
      const now = performance.now(), h = this._hist; h.push(now, e.clientX, e.clientY);
      while (h.length > 3 && now - h[0] > 90) h.splice(0, 3);
      if (h.length >= 6) { const mx = e.clientX - h[1], my = e.clientY - h[2]; if (Math.abs(mx) > Engine.w * 0.26 && Math.abs(mx) > Math.abs(my) * 1.8) { this.toss(Math.sign(mx), 110); h.length = 0; } }
    });
    const up = (e) => {
      if (e.pointerId !== this._id) return;
      this._id = null; this.held = false; this.released = true;
      // ちょん と 横にはらって はなした
      const dt = performance.now() - this._t0, mx = e.clientX - this._x0, my = e.clientY - this._y0;
      if (dt < 160 && Math.abs(mx) > Engine.w * 0.2 && Math.abs(mx) > Math.abs(my) * 1.5) this.toss(Math.sign(mx), 180);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => {
      first(); this.keys[e.code] = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat && this.onKey) this.onKey(e.code);
    });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; this._id = null; this.held = false; });
  },
  // はらい = くるりん。はらった指の分は 隊を動かさない(くるりんの 決まった長さだけ 動く)。くるりんが まだ使えない時は ふつうに動く
  toss(dir, back) {
    if (Pl.rollCd > 0 || this.flick) return;
    const now = performance.now(); this.flick = dir; this.dx = 0; this._mute = now + 130; this.flickX = 0;
    for (const [t, x] of this._log) if (now - t < back && Math.sign(x) === dir) this.flickX += x;
    this._log.length = 0;
  },
  // このコマの動き(世界の長さ)
  take(dtReal) {
    // とても速い 横の動きは 少しずつ使う(のこりは つぎのコマへ)。はらい(くるりん)だと 分かったら のこりは すてる → 隊が 大きく 飛んで 戻らない
    const cap = !S.auto && Pl.rollCd <= 0 ? 2.1 * Engine.w * Math.min(dtReal, 0.034) : 1e9, mx = Math.max(-cap, Math.min(cap, this.dx));
    let x = mx * View.perPxX * this.sens, y = -this.dy * View.perPxY * this.sens; this.dx -= mx; this.dy = 0;
    if (x) { this._log.push([performance.now(), x]); if (this._log.length > 24) this._log.shift(); }
    const k = this.keys, sp = 15 * dtReal;
    if (k.ArrowLeft || k.KeyA) x -= sp; if (k.ArrowRight || k.KeyD) x += sp;
    if (k.ArrowUp || k.KeyW) y += sp; if (k.ArrowDown || k.KeyS) y -= sp;
    return [x, y];
  },
};

// 弾の見た目(色は cfg.js の SHOT)
const members = [], shots = [], lasers = [], marks = [];
const CY = [0.5, 0.95, 1], OR = [1, 0.62, 0.15], PINK = [1, 0.35, 0.55], OR2 = [1, 0.42, 0.05], HEAD = [1, 0.85, 0.5];
const CAPE = { allen: [1.0, 0.24, 0.22], garudo: [0.25, 0.45, 1.0], mina: [0.75, 0.3, 1.0], clif: [0.4, 0.95, 0.65], leaf: [0.7, 1.0, 0.25], jin: [1.0, 0.66, 0.15], lulu: [1.0, 0.5, 0.78], drako: [0.95, 0.4, 0.1] };   // そらとぶ マントの色
// ひっさつの いま: ultQ = 順番に わざを出す人 / ultN = つぎの人 / strikes = いま見えている わざ [{ id, m, t }]
// ghost = 印をつけた後、放つ前に ちから(ほし・わかれた弾など)が 倒した敵の数。つぎの斉射の 数に 入れる(印は むだにならない)
let ghost = 0, just = 0, ultQ = [], ultN = 0, ultAll = 0; const strikes = [];
let rainT = 0, rainN = 0, ultT = 0, markT = 0, fullT = 0, lowT = 0, capeB = null;

export const Pl = {
  rollV: 0, x: 0, y: 4, vx: 0, vy: 0, form: 'tate', inv: 0, rollT: 0, rollDir: 1, rollCd: 0, lastDir: 1, barrier: 0, t: 0,
  members, shots, lasers, marks,
  onHurt: null, onDead: null,

  ids: PARTY.slice(),
  // 隊の顔ぶれを かえる(先頭は アレン。4人まで。前の人の体は 片づける)。むら・へんせい から いつでも呼べる
  setParty(ids) {
    const out = ['allen']; for (const id of ids || []) if (C.SHOT[id] && !out.includes(id) && out.length < 4) out.push(id);
    this.ids = out; this.trait = { lock: 0, lockTime: 1, roll: 0, heavy: 1, slow: 1, burn: 0, burnT: 0 };
    for (const id of out) { const q = C.TRAIT[id] || {}; for (const k in q) if (k === 'lock' || k === 'roll' || k === 'burn' || k === 'burnT') this.trait[k] += q[k]; else this.trait[k] *= q[k]; }
    if (Engine.scene) this.build();
    return out;
  },
  has(id) { return this.ids.includes(id); },
  build() {
    for (const m of members) Engine.scene.remove(m.outer);      // 形と材質は みんなで使い回しているので、場面から はずすだけでよい
    members.length = 0; shots.length = 0;
    this.ids.forEach((id, i) => {
      const model = buildHero(id), outer = new THREE.Group();
      outer.rotation.order = 'ZXY'; outer.scale.setScalar(C.HERO_S);
      model.group.position.set(0, -0.8, 0.1);
      outer.add(model.group); Engine.scene.add(outer);
      members.push({ id, i, model, outer, x: this.x, y: this.y, z: i * 1.2, cd: i * 0.07, away: 0, shot: C.SHOT[id], col: rgb(C.SHOT[id].col), cape: CAPE[id] || [1, 1, 1], n: 0 });
    });
  },
  init() {
    this.setParty(this.ids);
    // そらとぶ マント: うすい板を 2まい つないで はためかせる(4人ぶんを 1回で描く)
    capeB = new Batch(merge([P(box(1, 0.05, 0.5), '#ffffff', { p: [0, 0, 0.25], s: [0.8, 1, 1], shade: 0.9 }), P(box(1, 0.05, 0.5), '#e8e8e8', { p: [0, 0, 0.75], shade: 0.7 })]), lam(), 4 * 2);
  },
  reset() {
    this.x = 0; this.y = 4.2; this.vx = this.vy = 0; this.form = 'tate'; this.inv = 0; this.rollT = 0; this.rollCd = 0; this.barrier = 0; this.t = 0;
    shots.length = 0; lasers.length = 0; marks.length = 0; ghost = 0; strikes.length = 0; ultT = 0; S.volPts = 0; S.nice = 0; markT = 0; fullT = 0; rainT = 0; S.cloneT = S.songT = 0; S.slowEB = this.trait.slow;
    for (const m of members) { m.x = 0; m.y = this.y; m.z = m.i * 1.2; m.away = 0; m.outer.visible = true; }
    S.px = this.x; S.py = this.y;
  },

  nextForm() { const o = C.FORM_ORDER; this.form = o[(o.indexOf(this.form) + 1) % o.length]; Sfx.play('form'); this.inv = Math.max(this.inv, 0.25); return this.form; },
  setForm(f) { if (this.form !== f) { this.form = f; Sfx.play('form'); } },

  // i 番めの仲間の 置き場所(先頭からの ずれ)。カメラは うしろ・上から見ている
  //   たて = カメラの方(奥行き)へ一列。画面では 重なって小さく見える(的をかくさない) / よこ = つばさの形 / わ = 勇者のまわりを回る
  slot(i, n, t) {
    if (i === 0) return [0, 0, 0];
    if (this.form === 'tate') return [i ? (i % 2 ? -0.75 : 0.75) : 0, i ? 0.12 - 0.42 * i : 0, 1.0 * i];      // 少し ずらして 4人とも 見えるように
    if (this.form === 'yoko') { const odd = (n - 1) % 2 === 1 && i === n - 1; if (odd) return [0, 0.3, 1.5]; const k = Math.ceil(i / 2), side = i % 2 ? -1 : 1; return [side * 1.7 * k, 0.05 * k, 0.45 * k]; }
    const a = t * 2.4 + (i - 1) * TAU / (n - 1); return [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0.3];
  },

  // did = はらった指で もう 動いてしまった分(その分は くるりんの 動きから 引く)
  roll(dir, did = 0) {
    if (this.rollCd > 0 || S.phase === 'dead') return false;
    this.rollDir = dir || this.lastDir || 1; this.rollT = C.ROLL.time; this.rollCd = S.rollCd; this.rollV = this.rollDir * Math.max(0, C.ROLL.dash - Math.max(0, did * this.rollDir)) / C.ROLL.time;      // のこりの分だけ 同じ向きへ(逆には 動かない。はしでは その場で まわる)
    Pow.onRoll(this.x, this.y);
    Sfx.play('roll'); Fx.g(this.x, this.y, 0, 7, CY, 0.8);
    return true;
  },
  ult() {
    if (S.ult < 100 || ultT > 0 || S.phase === 'dead' || S.phase === 'clear') return false;
    // まず 0.3秒 止まる → 隊の みんなが 1人ずつ わざを出す(わざ名は 大きい字。main.js の S.onUlt)
    S.ult = 0;                                        // ← 出したら ゲージを空に(これが無いと 出し放題になる)
    ultQ = this.ids.slice(); ultN = 0; ultAll = ultT = C.ULT.stop + C.ULT.each * ultQ.length + 0.35; this.inv = Math.max(this.inv, ultAll + 0.9);
    Sfx.play('ultcharge'); Engine.hitStop(C.ULT.stop); Engine.slow(0.5, ultAll); View.pullBack(1, ultAll); Fx.flash('#fff6c0', 0.2, 260); EB.clear(true); marks.length = 0; ghost = 0; for (const e of Enemies.list) e.marks = 0;
    if (S.onUlt) S.onUlt(ultQ[0], (C.ULT_ADD[ultQ[0]] || C.ULT).name);
    return true;
  },
  ulting() { return ultT > 0; },
  // ひとりぶんの わざ
  strike(id) {
    const a = C.ULT_ADD[id] || C.ULT, m = members.find((q) => q.id === id), list = Enemies.list;
    strikes.push({ id, m, t: 0, x: this.x, y: this.y });
    EB.clear(true); Engine.shake(id === 'garudo' ? 1.2 : 0.7);
    Sfx.play({ allen: 'ult', garudo: 'slam', mina: 'fire', clif: 'heal', leaf: 'arrow', jin: 'slash', lulu: 'join', drako: 'explode' }[id] || 'ult');
    if (a.barrier) this.barrier = a.barrier + 1; if (a.heal && S.hp < S.hpMax) { S.hp = Math.min(S.hpMax, S.hp + a.heal); Fx.num(this.x, this.y + 1.5, 0, 'かいふく!', 'heal'); }
    if (a.arrows) { rainN = a.arrows; rainT = 0; } if (a.clone) S.cloneT = a.clone; if (a.song) S.songT = a.song;
    if (a.burn) for (const e of list) if (!e.dead) { e.burnT = a.burn; e.burn = 40; }
    if (id === 'garudo') for (let k = 0; k < 3; k++) Fx.wave(0, -12 - k * 20, 2, 26, 0.6 + k * 0.15, '#ffb060');
    if (a.dmg) for (const e of list.slice()) if (!e.dead && e.z < 4) Enemies.damage(e, e.part ? a.boss : a.dmg, 'ult');
  },

  hurt(src) {
    if (this.inv > 0 || this.rollT > 0 || S.phase === 'clear' || S.phase === 'dead') return false;
    if (Pow.guard()) { this.inv = 1.0; Sfx.play('block'); Engine.shake(0.4); Fx.num(this.x, this.y + 1.6, 0, 'たてが まもった!', 'heal'); Fx.burst(this.x, this.y, 0, '#9affd0', 14, 9, 0.9, 0.5); return false; }
    S.hp--; S.hits++; S.combo = 0; this.inv = C.INV; if (S.lv > 1) S.lv--;
    Engine.shake(0.9); Engine.hitStop(0.06); View.kickBack(1.6); Fx.flash('#ff3040', 0.4, 300); Sfx.play('hurt');
    Fx.burst(this.x, this.y, 0, '#ff8a8a', 12, 8, 0.9, 0.5);
    S.hitBy[src] = (S.hitBy[src] || 0) + 1; if (S.phase === 'boss' || S.phase === 'mid') { const k = S.phase === 'mid' ? 'mid' : 'b' + S.stageNo; S.bossHits[k] = (S.bossHits[k] || 0) + 1; }      // ボス戦だけの 当たり(確かめ用)
    if (this.onHurt) this.onHurt(src);
    if (S.hp <= 0 && this.onDead) this.onDead();
    return true;
  },

  // 印をつけた敵ぜんぶへ、追いかける光を いっせいに放つ(大きく曲がって 尾を引く)。vol = この1回ぶんの まとめ
  //   self = 印が 満タンになった すぐあとに 自分で 指をはなした(「ナイス!」): 強さと 点が +25%(C.LOCK.self)
  fireLocks(self = false) {
    const n = marks.length + ghost; if (!n) return;
    S.maxLock = Math.max(S.maxLock, n);
    const vol = { n, self, done: ghost, kills: ghost, x: this.x, y: this.y + 3, z: -30 }; ghost = 0;
    for (let i = 0; i < marks.length; i++) {
      const e = marks[i], a = (i / n) * TAU + rnd(-0.4, 0.4) + this.t, rr = rnd(6, 10);
      lasers.push({ e, i, n, vol, t: -i * C.LOCK.step, x0: this.x, y0: this.y + 0.3, z0: -1, cx: this.x + Math.cos(a) * rr, cy: Math.max(0.6, this.y + 1 + Math.sin(a) * rr * 0.8), cz: -9, tx: e.x, ty: e.y, tz: e.z });
    }
    for (const e of marks) { e.aim = vol; e.counted = false; }
    const none = !marks.length; marks.length = 0; markT = 0; fullT = 0;
    if (self) { S.nice = (S.nice || 0) + 1; const p = View.toScreen(this.x, this.y, 0); const sd = this.form === 'yoko' ? 0 : p.x < Engine.w / 2 ? 84 : -84; Fx.numAt(p.x + sd, p.y + (sd ? 34 : 62), 'ナイス!', 'just'); Sfx.play('crit'); just = 0.35; }
    Sfx.play('stgfire'); View.kickBack(0.25 + n * 0.08);
    Fx.g(this.x, this.y, -1, 5, OR, 0.6);
    if (none) this.volleyEnd(vol);
  },
  // いま 印をつけた数(点の 倍率に 使う)
  markN() { return marks.length + ghost; },
  selfBonus(s0) { S.score += Math.round((S.score - s0) * C.LOCK.self / 10) * 10; },
  // さいごの光が当たった: 少しだけ時間が止まる・同時の数を 大きく出す
  volleyEnd(v) {
    const add = Math.round((S.volPts || 0) * (v.self ? 1 + C.LOCK.self : 1) / 10) * 10; S.volPts = 0; Pow.onVolley(v, v.e);
    if (v.n < 2) return;
    const L = C.LOCK;
    Engine.hitStop(Math.min(0.12, L.stop + L.stopN * v.n)); Engine.shake(0.3 + v.n * 0.06);
    if (Sfx.chain) Sfx.chain(v.n);
    if (v.n >= 3) Fx.flash('#ffe9a0', Math.min(0.12, 0.04 + v.n * 0.01), 140);
    const s0 = S.score; const more = S.onVolley ? S.onVolley(v) || 0 : 0; if (v.self) this.selfBonus(s0);
    // 「×5!」と この1回の点を 1つに まとめて出す。見出しが 出ている間は 横の下へ
    const sum = add + Math.round(more * (v.self ? 1 + C.LOCK.self : 1) / 10) * 10, tx = '×' + v.n + '!', sub = sum ? '+' + sum.toLocaleString('en-US') : '';
    if (S.bannerOn || ultT > 0) Fx.numAt(Engine.w * 0.8, Engine.h * 0.46, tx, 'chain sm', sub); else if (S.phase === 'boss' || S.phase === 'mid') Fx.numAt(Engine.w * 0.82, Engine.h * 0.33, tx, 'chain sm', sub); else Fx.numAt(Engine.w / 2, Engine.h * 0.27, tx, 'chain', sub);
  },

  update(dt, dtReal, mv) {
    const F = C.FORMS[this.form], n = members.length;
    this.t += dt;
    // ---- 動く(指の動きと同じだけ。にぶさ・すべり なし)
    let nx = this.x + mv[0], ny = this.y + mv[1];
    if (this.rollT > 0) { this.rollT -= dt; nx += this.rollV * dt; }
    if (this.rollCd > 0) this.rollCd -= dt;
    if ((S.gust || S.wind) && this.rollT <= 0) nx += ((S.gust || 0) + (S.wind || 0)) * dt;      // ボスの 風で 流される
    nx = clamp(nx, -C.X, C.X); ny = clamp(ny, C.Y0, S.yMax);
    const ivx = (nx - this.x) / Math.max(dtReal, 0.001), ivy = (ny - this.y) / Math.max(dtReal, 0.001);
    this.vx = damp(this.vx, ivx, 14, dtReal); this.vy = damp(this.vy, ivy, 14, dtReal);
    if (Math.abs(mv[0]) > 0.02) this.lastDir = Math.sign(mv[0]);
    this.x = nx; this.y = ny; S.px = nx; S.py = ny; S.pvx = this.vx; S.pvy = this.vy;
    if (this.inv > 0) this.inv -= dt; if (this.barrier > 0) this.barrier -= dt;
    // 川面すれすれ(低く飛ぶと 水しぶき・点)
    if (S.lowBonus && this.y < 2.0) { lowT += dt; if (lowT > 0.12) { lowT = 0; S.score += C.SCORE.low; S.lowN = (S.lowN || 0) + 1; Fx.spark(this.x + rnd(-0.8, 0.8), 0.3, rnd(0, 2), '#dff6ff', 0.9, 0.45, rnd(-3, 3), rnd(3, 7), 6); } }

    // ---- 仲間の場所
    for (const m of members) {
      const s = this.slot(m.i, n, this.t);
      if (m.away > 0) { m.away -= dt; m.z = damp(m.z, 7, 3, dt); m.y = damp(m.y, this.y + 5, 3, dt); if (m.away <= 0) Sfx.play('pick'); }
      else { const k = m.i === 0 ? 60 : (this.form === 'wa' ? 16 : 11); m.x = damp(m.x, this.x + s[0], k, dt); m.y = Math.max(0.5, damp(m.y, this.y + s[1], k, dt)); m.z = damp(m.z, s[2], 9, dt); }
      if (m.i === 0) { m.x = this.x; m.y = this.y; }
    }

    // ---- 自動連射(たいれつで 出どころが変わる)
    const live = S.phase === 'fly' || S.phase === 'mid' || S.phase === 'boss';
    const dmgK = F.dmg * (1 + C.WEAPON_DMG * (S.lv - 1)) * (S.songT > 0 ? 2 : 1), reps = S.cloneT > 0 ? 2 : 1;
    if (live && !S.hush && ultT <= 0) for (const m of members) {
      if (m.away > 0) continue;
      m.cd -= dt; if (m.cd > 0) continue;
      const sh = m.shot; m.cd += 1 / sh.rate; m.n++;
      // ぶき Lv で 数と形が かわる: look 0 = Lv1〜2 / 1 = Lv3〜4 / 2 = Lv5(数が ふえた分は 1つずつを 弱くする。強さは C.WEAPON_DMG で決まる)
      const look = S.lv >= 5 ? 2 : S.lv >= 3 ? 1 : 0, two = Pow.lv('futago') ? 1 : 0;
      let k = 1, dk = 1; if (m.id === 'allen') { k = [1, 2, 2, 3, 3][S.lv - 1] || 1; dk = k > 1 ? 0.72 : 1; } else if (sh.many) { k = [1, 2, 3][look]; dk = [1, 0.55, 0.4][look]; }
      if (two) { k *= 2; dk *= 0.66; }
      const ox = this.form === 'tate' ? this.x : m.x, oy = this.form === 'tate' ? this.y : m.y, ways = sh.ways ? sh.ways + (look === 2 ? 2 : 0) : 1; if (ways > 3) dk *= 0.66;
      for (let c = 0; c < reps; c++) for (let j = 0; j < k * ways; j++) {      // reps = ジンの ぶんしん(左右に もう1人ぶん)
        const off = ways > 1 ? 0 : (j - (k - 1) / 2) * (two ? 1.0 : 0.7), cx = c ? (m.i % 2 ? -2.6 : 2.6) : 0;
        shots.push({ x: ox + off + cx, y: oy, z: -1.2 - m.z * 0.2, vx: ways > 1 ? (j - (ways - 1) / 2) * sh.spread * (this.form === 'tate' ? 0.55 : 1) : this.form === 'yoko' ? off * 1.5 + (m.x - this.x) * 1.4 : 0, vy: 0, vz: -sh.speed, dmg: sh.dmg * dmgK * dk, look, tw: two && j % 2 === 1, r: sh.r * (1 + 0.06 * S.lv), pierce: sh.pierce + S.pierce, c: m.col, w: sh.w * (1 + 0.1 * S.lv), len: sh.len, id: m.id, hit: null, grow: sh.grow || 0, bounce: sh.bounce ? sh.bounce + look : 0, zEnd: sh.range ? -sh.range : -90 });
      }
      // おうぎの たま: アレンの ななめの弾
      const fan = m.i === 0 ? Pow.lv('ougi') : 0;
      for (let j = 1; j <= fan; j++) for (const q of [-1, 1]) shots.push({ x: ox, y: oy, z: -1.2, vx: q * j * 13, vy: 0, vz: -sh.speed * 0.9, dmg: sh.dmg * dmgK * 0.6, look, pw: true, r: sh.r, pierce: S.pierce, c: m.col, w: sh.w, len: 2.4, id: 'allen', hit: null, zEnd: -80 });
      if (m.i === 0) Sfx.play('stgshot');
    }

    // ---- 弾を動かす・当てる(ねらいの近くの敵に 少しだけ寄る)
    const list = Enemies.list, spear = Pow.lv('pierce');
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], step = Math.abs(s.vz * dt); let gone = false;
      let near = null, nd = C.ASSIST_R * C.ASSIST_R;
      if (!s.home) for (const e of list) {
        if (e.dead || e.noShot) continue;
        const dz = s.z - e.z; if (dz < -e.r - 1) continue;
        const dx = e.x - s.x, dy = e.y - s.y, d2 = dx * dx + dy * dy, rr = e.r + s.r;
        if (dz <= step + e.r && d2 < rr * rr && !(s.hit && s.hit.includes(e))) {
          if (e.shield && !s.ref) {          // たての敵: 正面の弾を はじく(ロックオンの光は 回りこんで当たる)
            e.tink = 0.16; Fx.spark(s.x, s.y, e.z + e.r, '#dff6ff', 1.6, 0.16, rnd(-9, 9), rnd(2, 10), 30); Sfx.play('tink');
            if (S.tip && e.z > -60) S.tip('<b>たて</b>の てきは <b>ロックオン</b>で!');
            gone = true; break;
          }
          Enemies.damage(e, s.dmg, s.ref ? 'reflect' : 'shot', { id: s.id, pw: s.pw || s.kid || s.tw || (spear && !!s.hit && s.id !== 'garudo') });
          Fx.spark(s.x, s.y, e.z + e.r, s.id === 'mina' ? '#ffb070' : '#ffffff', e.part ? 0.55 : 1.3, 0.12); Sfx.play('stghit'); Pow.onShot(s, e, shots);
          if (s.pierce > 0) { if (Pow.lv('pierce')) Fx.hr(s.x, s.y, e.z + e.r, 2.4, 2.4, [0.75, 0.9, 1], 0.9); s.pierce--; (s.hit || (s.hit = [])).push(e); }
          else if (s.bounce > 0) {      // しゅりけん: 近くの べつの敵へ はね返る
            s.bounce--; s.hit = [e]; let nb = null, bd = 900; for (const q of list) { if (q === e || q.dead || q.noShot || q.shield || q.z > -4) continue; const d = (q.x - s.x) ** 2 + (q.y - s.y) ** 2 + (q.z - e.z) ** 2; if (d < bd) { bd = d; nb = q; } }
            if (!nb) { gone = true; break; } const T2 = Math.max(0.12, Math.sqrt(bd) / 80); s.z = e.z; s.vx = (nb.x - s.x) / T2; s.vy = (nb.y - s.y) / T2; s.vz = (nb.z - e.z) / T2; s.home = nb; s.life = T2 + 0.1; break;
          } else { gone = true; break; }
        } else if (dz < 60 && d2 < nd) { nd = d2; near = e; }
      }
      if (s.home) { s.life -= dt; if (!gone && !s.home.dead && Math.hypot(s.home.x - s.x, s.home.y - s.y, s.home.z - s.z) < s.home.r + 1.4) { Enemies.damage(s.home, s.dmg, 'shot', { id: s.id, pw: s.kid }); Fx.spark(s.x, s.y, s.z, '#ffe0a0', 1.6, 0.16); Sfx.play('stghit'); s.home = null; gone = true; } if (s.life <= 0) gone = true; }
      if (s.grow) { s.r = Math.min(s.r + s.grow * dt, 3.2); s.w = s.r; }
      if (gone || s.z < s.zEnd) { shots[i] = shots[shots.length - 1]; shots.pop(); continue; }
      if (near && !s.ref && !s.home) { s.vx = damp(s.vx, clamp((near.x - s.x) * 6, -C.ASSIST, C.ASSIST), 10, dt); s.vy = damp(s.vy, clamp((near.y - s.y) * 6, -C.ASSIST, C.ASSIST), 10, dt); }
      s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    }

    // ---- ロックオン: ねらいを重ねると 印がつく
    const L = C.LOCK;
    if (live && ultT <= 0 && marks.length + ghost < S.lockMax) for (const e of list) {
      if (e.dead || !e.lockable || e.z > L.z1 || e.z < L.z0) continue;
      if (e.marks >= Math.min(e.mm || 1, S.lockMax)) continue;
      const dx = (e.x - this.x) / (F.rx + e.r * (e.part ? 0.9 : 0.5)), dy = (e.y - this.y) / (F.ry + e.r * (e.part ? 0.9 : 0.5));
      if (dx * dx + dy * dy < 1) {
        e.lockT += dt;
        if (e.lockT >= (e.marks > 0 ? 0.2 : L.time) * (e.part ? 1 : F.mark || 1) * this.trait.lockTime) { e.lockT = 0; e.marks++; marks.push(e); markT = 0; Pow.onMark(e); Sfx.lock(marks.length + ghost); if (!e.part) Fx.hg(e.x, e.y, e.z, Math.min(e.r, 2) * 3, OR, 0.5); if (S.onMark) S.onMark(marks.length); if (marks.length + ghost >= S.lockMax) break; }
      } else e.lockT = 0;
    }
    for (let i = marks.length - 1; i >= 0; i--) if (marks[i].dead || marks[i].gone || marks[i].z > -2) { if (marks[i].dead && marks[i].byPow && !marks[i].part) ghost++; marks[i].marks = 0; marks.splice(i, 1); }
    if (marks.length + ghost) {
      markT += dt; if (marks.length + ghost >= S.lockMax) { if (!fullT && !S.auto && S.tip) S.tip('しるしが いっぱい!<br><b>いま はなす</b>と ナイス!'); fullT += dt; } else fullT = 0;
      // 指をはなす / 満タン / しばらく印が増えない → いっせいに放つ
      if ((In.released && !S.auto) || fullT > (S.auto || !In.held ? 0.22 : L.full) || markT > L.hold) { for (const e of marks) e.marks = 0; this.fireLocks(In.released && !S.auto && marks.length + ghost >= Math.min(4, S.lockMax) && fullT > 0); }
    }
    In.released = false;

    // ---- 追いかける光(かならず当たる。曲がって飛ぶ)
    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i], e = l.e; l.t += dt;
      if (!e.dead && !e.gone) { l.tx = e.x; l.ty = e.y; l.tz = e.z; }
      if (l.t > 0 && l.t < L.fly) { const u = l.t / L.fly, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u; Pow.onLaser(l, a * l.x0 + b * l.cx + d * l.tx, a * l.y0 + b * l.cy + d * l.ty, a * l.z0 + b * l.cz + d * l.tz); }
      if (l.t >= L.fly) {
        const v = l.vol; v.e = e;
        if (!e.dead && !e.gone) {
          const s0 = S.score; Enemies.damage(e, L.dmg * (v.self ? 1 + L.self : 1) * F.lock * this.trait.heavy * Pow.lockK(e) * (S.songT > 0 ? 1.5 : 1) * (e.part ? L.part : 1) * (1 + 0.15 * (l.n - 1)) * (1 + C.WEAPON_LOCK * (S.lv - 1)), 'lock', { n: l.n, i: l.i }); if (v.self) this.selfBonus(s0);
          if (this.trait.burn && !e.dead) { e.burnT = this.trait.burnT; e.burn = this.trait.burn; }
          if (e.dead) { if (!v.chain || v.kills < v.n) v.kills++; e.counted = true; Pow.onLockKill(e, v); }
          Sfx.lockHit(l.i); if (e.part) { if (l.i < 3) Fx.burst(l.tx, l.ty, l.tz + 0.5, '#ff9a3a', 3, 7, 0.5, 0.26); } else { if (l.i < 4) Fx.burst(l.tx, l.ty, l.tz, '#ff9a3a', 6, 11, 0.8, 0.32); if (l.i < 2) Fx.r(l.tx, l.ty, l.tz, 5 + l.i, 5 + l.i, OR2, 0.6); }      // 火花と輪は はじめの 何発かだけ(ボスを かくさない)
          Engine.shake(0.12 + l.n * 0.03);
        } else if (e.dead && !e.counted && e.aim === v && e.byPow) { if (v.kills < v.n) v.kills++; e.counted = true; }      // 光が とどく前に ちからが 倒した: この斉射で 倒した数に 入れる
        v.x = l.tx + (e.part ? (l.tx > this.x ? 6 : -6) : 0); v.y = l.ty; v.z = l.tz;      // ボスの時は 点の字を 横へ(顔を かくさない)
        lasers.splice(i, 1);
        if (++v.done === v.n) this.volleyEnd(v);
      }
    }

    // ---- くるりん: まわっている間、近くの小さい弾を はじき返す
    if (this.rollT > 0) for (let i = EB.list.length - 1; i >= 0; i--) {
      const b = EB.list[i]; if (!b.small || b.z < -9 || b.z > 2) continue;
      if (Math.hypot(b.x - this.x, b.y - this.y) < C.ROLL.reflect + b.r) {
        shots.push({ zEnd: -90, x: b.x, y: b.y, z: b.z, vx: 0, vy: 0, vz: -70, dmg: 30, r: 1.0, pierce: 2, c: PINK, w: 1.2, len: 2.6, id: 'ref', ref: true, hit: null });
        EB.list.splice(i, 1); Sfx.play('reflect'); S.score += 50; S.reflects = (S.reflects || 0) + 1; Fx.g(b.x, b.y, b.z, 4, WHITE, 1);
      }
    }
    // 「わ」: 回っている仲間が 弾を受け止める(その仲間は 少しの間 ぬける)
    if (this.form === 'wa') for (let i = EB.list.length - 1; i >= 0; i--) {
      const b = EB.list[i]; if (b.z < -2.5 || b.z > 1 || !b.small) continue;
      for (const m of members) if (m.i > 0 && m.away <= 0 && Math.hypot(b.x - m.x, b.y - m.y) < 1.0 + b.r) { m.away = 3.2; EB.list.splice(i, 1); Sfx.play('block'); S.blocks = (S.blocks || 0) + 1; Fx.burst(m.x, m.y, 0, '#bfe6ff', 8, 6, 0.8, 0.4); Fx.num(m.x, m.y + 1, 0, 'ガード!', 'nice'); break; }
    }

    // ---- ひっさつ(止まったあと、1人ずつ じゅんばんに)
    if (ultT > 0) {
      ultT -= dtReal; const at = Math.floor((ultAll - ultT - C.ULT.stop) / C.ULT.each);
      while (ultN < ultQ.length && ultN <= at) { const id = ultQ[ultN++]; if (ultN > 1 && S.onUlt) S.onUlt(id, (C.ULT_ADD[id] || C.ULT).name); this.strike(id); }
      if (ultT <= 0 && S.onUlt) S.onUlt(null);
    }
    for (let i = strikes.length - 1; i >= 0; i--) { strikes[i].t += dtReal; if (strikes[i].t > 0.95) strikes.splice(i, 1); }
    if (just > 0) just -= dtReal;
    Pow.update(dt, shots);
    // やの あめ(リーフ): 少しの間、近い敵へ 光の矢が つぎつぎに ふる
    if (rainN > 0) { rainT -= dt; if (rainT <= 0) { rainT = 0.11; rainN--; const c = list.filter((e) => !e.dead && e.lockable && e.z < -5 && e.z > -90); if (c.length) { const e = c[rainN % c.length]; lasers.push({ e, i: 0, n: 1, solo: true, vol: { n: 1, done: 0, kills: 0 }, t: 0, x0: e.x + rnd(-8, 8), y0: 24, z0: e.z + 8, cx: e.x, cy: 18, cz: e.z, tx: e.x, ty: e.y, tz: e.z }); } } }
    if (S.cloneT > 0) S.cloneT -= dt; if (S.songT > 0) S.songT -= dt;
    // 燃えている敵(ドラコ)
    for (const e of list) if (e.burnT > 0 && !e.dead) { e.burnT -= dt; Enemies.damage(e, e.burn * dt * (e.part ? 0.8 : 1), 'burn'); if (Math.random() < dt * 14) Fx.spark(e.x + rnd(-e.r, e.r) * 0.6, e.y + rnd(-0.5, e.r), e.z + e.r * 0.6, '#ff9a3a', 1.6, 0.4, 0, 5, 0); }
  },

  draw(t) {
    const n = members.length, F = C.FORMS[this.form];
    const blink = ultT <= 0 && this.inv > 0 && this.rollT <= 0 && Math.floor(t * 16) % 2 === 0;
    const spin = this.rollT > 0 ? (1 - this.rollT / C.ROLL.time) * TAU * -this.rollDir : 0;
    // 飛ぶ姿勢: 体を ぐっと前へたおす・動いた方へ 体ごと かたむく・上下で 頭が上がる/下がる・くるりん で1回転
    const bank = clamp(-this.vx * 0.065, -0.95, 0.95), nose = clamp(this.vy * 0.04, -0.45, 0.45);
    const fast = 1 + clamp(S.speed - 1, 0, 0.8), cs = C.HERO_S / 0.6;
    capeB.begin();
    for (const m of members) {
      const o = m.outer, h = m.model;
      o.visible = !(blink && m.away <= 0) && m.z < 6.5;
      const bob = Math.sin(t * 3.1 + m.i * 1.9) * 0.07;
      o.position.set(m.x, m.y + bob, m.z);
      const wob = this.form === 'wa' && m.i > 0 ? Math.sin(t * 2.4 + m.i) * 0.2 : Math.sin(t * 2.2 + m.i * 2.3) * 0.05;
      o.rotation.set(-1.34 + nose, bank * 0.35, bank + spin + wob);
      const fl = Math.sin(t * 9 + m.i * 1.7);
      h.armR.rotation.x = 2.85 + fl * 0.05; h.armL.rotation.x = 0.5 + fl * 0.1; h.armL.rotation.z = -0.3; h.armR.rotation.z = 0.1;
      h.legL.rotation.x = 0.1 + fl * 0.2 * fast; h.legR.rotation.x = 0.1 - fl * 0.2 * fast;
      if (m.away > 0 || !o.visible) continue;
      // マント: かたから うしろへ。風で はためき、動いた方と逆に なびく
      const w1 = Math.sin(t * 13 * fast + m.i * 1.7), w2 = Math.sin(t * 13 * fast + m.i * 1.7 - 1.4);
      const ry = clamp(-this.vx * 0.04, -0.6, 0.6), rx1 = -0.2 + w1 * 0.1 * fast + clamp(this.vy * 0.035, -0.4, 0.4), rx2 = rx1 - 0.12 + w2 * 0.3 * fast;
      const L1 = 0.5 * cs, rz = bank + spin, cc = m.cape;
      const sx = m.x - Math.sin(rz) * 0.16 * cs, sy = m.y + bob + Math.cos(rz) * 0.16 * cs, sz = m.z - 0.12 * cs;
      capeB.add(sx, sy, sz, 0.4 * cs, 1, L1, ry, rx1, rz, cc[0], cc[1], cc[2]);
      capeB.add(sx + Math.sin(ry) * Math.cos(rx1) * L1, sy - Math.sin(rx1) * L1, sz + Math.cos(ry) * Math.cos(rx1) * L1, 0.54 * cs, 1, 0.6 * cs, ry * 1.5, rx2, rz + w2 * 0.12, cc[0] * 0.85, cc[1] * 0.85, cc[2] * 0.85);
      Fx.sh(m.x, m.z, 1.3, m.y);
      // 風のすじ(マントの先から うしろへ。はやいほど 長く)
      Fx.streak.add(m.x - 0.3 * cs, m.y + 0.1, m.z + 1.5 + 1.2 * fast, 0.16, 1, 2.2 * fast, 0, 0, 0, 0.35, 0.5, 0.6);
      Fx.streak.add(m.x + 0.3 * cs, m.y + 0.1, m.z + 1.5 + 1.2 * fast, 0.16, 1, 2.2 * fast, 0, 0, 0, 0.35, 0.5, 0.6);
    }
    capeB.end();
    // 胸の光(当たるのは ここだけ)・高さの線・地面の影
    const pu = 0.5 + 0.12 * Math.sin(t * 10), c = this.barrier > 0 ? [0.6, 1, 0.8] : this.inv > 0 ? PINK : CY;
    Fx.hg(this.x, this.y, 0.4, 0.8 + pu * 0.4, c, 0.4); Fx.hg(this.x, this.y, 0.4, 0.4, WHITE, 1);
    Fx.hr(this.x, this.y, 0.4, C.HIT_R * 2.4, C.HIT_R * 2.4, WHITE, 0.5);
    if (!S.sky) Fx.l(this.x, this.y - 0.5, this.x, 0.1, 0.2, 0.09, WHITE, 0.4);
    if (!S.sky) Fx.gring.add(this.x, 0.09, 0.2, 2.2, 1, 2.2, 0, 0, 0, 0.5, 0.9, 1);
    if (this.rollT > 0) { const k = this.rollT / C.ROLL.time; Fx.hr(this.x, this.y, 0, C.ROLL.reflect * 2 * (1.2 - k * 0.4), C.ROLL.reflect * 2 * (1.2 - k * 0.4), CY, k, t * 9); Fx.g(this.x, this.y, 0, 6, CY, k * 0.6); }
    if (S.songT > 0) { const k = (t * 1.6) % 1; Fx.hr(this.x, this.y, 0, 2 + k * 5, 2 + k * 5, [1, 0.6, 0.85], 0.8 * (1 - k)); }
    if (S.cloneT > 0) for (const q of [-2.6, 2.6]) { Fx.hg(this.x + q, this.y, 0, 2.2, [1, 0.75, 0.3], 0.55 + 0.15 * Math.sin(t * 18)); Fx.hg(this.x + q, this.y + 0.5, 0, 0.8, WHITE, 0.6); }
    if (this.barrier > 0) Fx.hr(this.x, this.y, 0, 3.4, 3.4, [0.6, 1, 0.8], 0.6);

    // ---- ねらいの輪(近い輪と 遠い輪。2つを重ねた先に 弾が飛ぶ)
    const live = S.phase === 'fly' || S.phase === 'mid' || S.phase === 'boss';
    if (live && !S.hush) {
      const hot = marks.length > 0, rc = hot ? OR : CY, full = marks.length + ghost >= S.lockMax;
      const bz = S.aimZ, zf = bz || -28, bk = bz ? 0.45 : 1;      // ボスの時は うすく・ボスの奥行きに(姿を かくさない)
      const pul = 1 + (hot ? 0.08 * Math.sin(t * 18) : 0.03 * Math.sin(t * 5));
      if (!bz) Fx.hr(this.x, this.y, -11, F.rx * 2 * 0.55, F.ry * 2 * 0.55, rc, 0.4);
      Fx.hr(this.x, this.y, zf, F.rx * 2 * pul, F.ry * 2 * pul, rc, (full ? 1.4 : 0.95) * bk);
      Fx.hg(this.x, this.y, zf, 0.7, WHITE, 0.9 * (bz ? 0.6 : 1));
      if (full && !S.auto && fullT > 0) { const q = clamp(fullT / C.LOCK.full, 0, 1), w = 1.9 - q * 0.9; Fx.hr(this.x, this.y, zf, F.rx * 2 * w, F.ry * 2 * w, [1, 0.9, 0.2], 1); }      // 満タン: 輪が ちぢみきる前に はなすと「ナイス!」
      // 印の数だけ、遠い輪のまわりに 小さな光
      for (let i = 0; i < S.lockMax; i++) { const a = -Math.PI / 2 + (i - (S.lockMax - 1) / 2) * 0.42, on = i < marks.length; Fx.hg(this.x + Math.cos(a) * (F.rx + 0.7), this.y - Math.sin(a) * (F.ry + 0.7), zf, on ? (bz ? 0.8 : 1.2) : 0.5, on ? OR : CY, on ? 1 : 0.45); }
    }
    // 印(敵の上)
    for (const e of Enemies.list) {
      if (e.dead || !e.lockable) continue;
      if (e.part) {      // ボス: 弱点くらいの 小さな印を1つだけ。いくつ 付いたかは 下の 小さな点で
        if (S.hush) continue; const z = e.z + 1;
        if (e.marks > 0) { const s = 2.7 + Math.sin(t * 12) * 0.15; Fx.hmark.add(e.x, e.y, z, s, s, 1, 0, 0, t * 2.5, 1, 0.5, 0.05); const n = Math.min(e.marks, 10); for (let i = 0; i < n; i++) Fx.hr(e.x + (i - (n - 1) / 2) * 0.6, e.y - 1.9, z, 0.55, 0.55, OR, 1); }
        else if (e.lockT > 0) { const k = Math.min(1, e.lockT / (C.LOCK.time * this.trait.lockTime)), s = 2.7 * (1.8 - k * 0.8); Fx.hmark.add(e.x, e.y, z, s, s, 1, 0, 0, k * 2, 0.6, 0.9, 1); }
        continue;
      }
      if (e.marks > 0) { const s = Math.min(e.r, 2.2) * 3.2 + Math.sin(t * 12) * 0.3; Fx.hmark.add(e.x, e.y, e.z, s, s, 1, 0, 0, t * 2.5, 1, 0.5, 0.05); if (e.marks > 1) Fx.hmark.add(e.x, e.y, e.z, s * 1.3, s * 1.3, 1, 0, 0, -t * 2, 0.6, 0.22, 0.02); }
      else if (e.lockT > 0) { const k = Math.min(1, e.lockT / (C.LOCK.time * this.trait.lockTime)), s = Math.min(e.r, 2.5) * 3.2 * (2.2 - k * 1.2); Fx.hmark.add(e.x, e.y, e.z, s, s, 1, 0, 0, k * 2, 0.6, 0.9, 1); }
    }
    // 弾。look(ぶき Lv)で 形と色が かわる: 0 = 細い光 / 1 = 三日月・わっか つき / 2 = 金色の 大きな形
    const GOLD = [1, 0.84, 0.3], spear = Pow.lv('pierce'), split = Pow.lv('wakare');
    for (const s of shots) {
      const L = s.look || 0, c = s.tw ? PINK : s.c;
      if (s.pierce > 0 && spear && s.id !== 'garudo' && s.id !== 'lulu' && s.id !== 'drako') { const w = 0.55 + 0.2 * spear; Fx.lance.add(s.x, s.y, s.z + 1.6, w, 1, 7 + 2 * spear, 0, 0, 0, 0.62, 0.84, 1); Fx.lance.add(s.x, s.y, s.z + 1.6, w, 1, 7 + 2 * spear, 0, 0, Math.PI / 2, 0.9, 0.97, 1); Fx.star.add(s.x, s.y, s.z, 0.9, 2.3 + 0.5 * spear, 1, 0, 0, 0, 0.55, 0.8, 1); Fx.star.add(s.x, s.y, s.z + 0.1, 0.42, 1.5 + 0.4 * spear, 1, 0, 0, 0, 1, 1, 1); }      // つらぬく たま: 長い やりの形
      if (split && !s.kid && s.id === 'allen') for (const q of [-1, 1]) Fx.star.add(s.x + q * 0.55, s.y + 0.1, s.z + 0.3, 0.75, 0.75, 1, 0, 0, t * 9 * q, 0.3, 1, 0.5);      // わかれる たま: 緑の ほしを 2つ つれている
      if (s.id === 'kid') { Fx.star.add(s.x, s.y, s.z, 1.9, 1.9, 1, 0, 0, t * 16 + s.x, 0.25, 1, 0.45); Fx.star.add(s.x, s.y, s.z + 0.1, 0.9, 0.9, 1, 0, 0, t * 16 + s.x, 0.9, 1, 0.92); Fx.l(s.x, s.y, s.x - s.vx * 0.05, s.y - s.vy * 0.05, s.z, 0.5, [0.3, 1, 0.5], 0.9); continue; }      // わかれた あとの たま
      if (s.tw) Fx.r(s.x, s.y, s.z, 1.5, 1.5, PINK, 0.95);      // ふたごの たま: 2つめは ももいろの わっかつき
      if (s.id === 'hoshi') { Fx.star.add(s.x, s.y, s.z, 1.7, 1.7, 1, 0, 0, t * 14, 1, 0.86, 0.25); Fx.g(s.x, s.y, s.z, 2, GOLD, 0.4); continue; }      // おともの ほし
      if (s.id === 'lulu') { for (let q = 0; q < 2 + L; q++) Fx.r(s.x, s.y, s.z + q * 0.5, s.r * (2.3 - q * 0.62), s.r * (2.3 - q * 0.62), q % 2 && L ? GOLD : c, 0.85 - q * 0.18, (q % 2 ? -3 : 3) * t); if (L > 1) Fx.star.add(s.x, s.y, s.z, s.r, s.r, 1, 0, 0, t * 5, 1, 0.6, 0.85); continue; }                       // 音の輪
      if (s.id === 'jin') { const a = t * 26 + s.x, w = 0.95 + 0.3 * L; if (L) { Fx.star.add(s.x, s.y, s.z, 2 * w, 2 * w, 1, 0, 0, a, 1, L > 1 ? 0.9 : 0.72, L > 1 ? 0.4 : 0.15); Fx.r(s.x, s.y, s.z, 2.5 * w, 2.5 * w, c, 0.6); } else for (let q = 0; q < 2; q++) Fx.l(s.x - Math.cos(a + q * 1.57) * w, s.y - Math.sin(a + q * 1.57) * w, s.x + Math.cos(a + q * 1.57) * w, s.y + Math.sin(a + q * 1.57) * w, s.z, 0.42, c, 1); Fx.g(s.x, s.y, s.z, 1.3, c, 0.5); continue; }      // しゅりけん
      if (s.id === 'drako') { const k = clamp(-s.z / 36, 0, 1), w = 1 + 0.25 * L; Fx.g(s.x + Math.sin(t * 30 + s.z) * 0.3, s.y + Math.cos(t * 26 + s.z) * 0.3, s.z, (1.5 + k * 2.6) * w, k < 0.4 ? [1, 0.8, 0.35] : c, 0.85 - k * 0.45); if (L) Fx.star.add(s.x, s.y, s.z, (0.8 + k * 1.8) * w, (0.8 + k * 1.8) * w, 1, 0, 0, t * 11 + s.z, 1 - k * 0.5, (L > 1 ? 0.75 : 0.45) * (1 - k * 0.5), 0.08); continue; }      // ほのおの いき
      if (s.id === 'garudo' && L) { const w = s.w * (0.95 + 0.2 * L) * clamp(0.45 - s.z / 40, 0.45, 1.15); for (let q = 0; q < 2; q++) { const cc = L > 1 ? GOLD : c; Fx.moon.add(s.x, s.y, s.z, w * 1.5, w * 1.5, 1, 0, 0, t * 15 + q * Math.PI, cc[0], cc[1], cc[2]); } if (L > 1) Fx.r(s.x, s.y, s.z, w * 1.9, w * 1.9, c, 0.6); Fx.g(s.x, s.y, s.z, w * 1.5, c, 0.4); continue; }      // まわる オノ
      if (s.id === 'allen' && L) { const w = 1.5 + 0.6 * L, cc = s.tw ? PINK : L > 1 ? GOLD : [0.45, 0.9, 1]; Fx.moon.add(s.x, s.y, s.z, w, w, 1, 0, 0, 0, cc[0], cc[1], cc[2]); if (L > 1) Fx.moon.add(s.x, s.y - 0.12, s.z + 0.1, w * 0.72, w * 0.72, 1, 0, 0, 0, 1, 1, 0.92); }      // 三日月の 剣の光
      Fx.streak.add(s.x, s.y, s.z + s.len * 0.5, s.w, 1, s.len, 0, 0, 0, c[0] * 0.7, c[1] * 0.7, c[2] * 0.7);
      Fx.streak.add(s.x, s.y, s.z + s.len * 0.5, s.w, 1, s.len, 0, 0, Math.PI / 2, c[0] * 0.7, c[1] * 0.7, c[2] * 0.7);
      if (s.id === 'clif' && L) { Fx.r(s.x, s.y, s.z, s.w * 2, s.w * 2, L > 1 ? GOLD : c, 0.9, t * 6); if (L > 1) Fx.star.add(s.x, s.y, s.z, s.w * 1.5, s.w * 1.5, 1, 0, 0, t * 4, 0.7, 1, 0.8); }
      if (s.id === 'mina' && L) Fx.star.add(s.x, s.y, s.z, 0.8 + 0.3 * L, 0.8 + 0.3 * L, 1, 0, 0, t * 9 + s.x, 1, L > 1 ? 0.7 : 0.4, L > 1 ? 0.25 : 0.8);
      if (s.id === 'leaf' && L) { const h = 0.5 + 0.2 * L; Fx.l(s.x - h, s.y - h * 0.6, s.x, s.y + h * 0.4, s.z, 0.3, L > 1 ? GOLD : c, 1); Fx.l(s.x + h, s.y - h * 0.6, s.x, s.y + h * 0.4, s.z, 0.3, L > 1 ? GOLD : c, 1); }      // 矢じり
      if (s.id === 'garudo' || s.id === 'clif' || s.ref) Fx.g(s.x, s.y, s.z, s.w * 2.2, c, 0.7);
    }
    // 追いかける光(大きく曲がる 長い尾。先は白く、尾は だいだい色で 細くなる)
    for (const l of lasers) {
      const bs = e0(l), thin = (l.n > 4 ? 0.8 : 1) * (bs ? 0.75 : 1);      // 数が多い時は 1本ずつを 細く
      for (let k = 0; k < 16; k++) {
        const u = (l.t - k * 0.017) / C.LOCK.fly; if (u < 0 || u > 1) continue;
        const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u;
        Fx.g(a * l.x0 + b * l.cx + d * l.tx, a * l.y0 + b * l.cy + d * l.ty, a * l.z0 + b * l.cz + d * l.tz, (2.5 - k * 0.13) * (0.75 + 0.25 * Math.sin(u * 3.14)) * thin, k === 0 ? HEAD : OR2, (0.72 - k * 0.04) * (bs ? Math.max(0.12, 1 - Math.max(0, u - 0.55) * 2.2) : u > 0.8 ? 1 - (u - 0.8) * 3 : 1));      // 的の近くで 細く うすく
      }
    }
    if (just > 0) { const k = just / 0.35; Fx.hr(this.x, this.y, 0, 3 + (1 - k) * 7, 3 + (1 - k) * 7, [1, 0.85, 0.2], k); Fx.hr(this.x, this.y, 0, 2 + (1 - k) * 4, 2 + (1 - k) * 4, WHITE, k * 0.7); }
    if (ultT > 0 && ultN === 0) { const k = clamp((ultAll - ultT) / C.ULT.stop, 0, 1); Fx.hr(this.x, this.y, -2, 24 * (1 - k), 24 * (1 - k), [1, 0.85, 0.3], k); this.lit(members[0], 0.4 + 0.6 * k, t); }
    for (const u of strikes) this.drawStrike(u, t);
    Pow.draw(t);
  },

  // わざを出した人を てらす(マントの色の 光の柱と 輪)
  lit(m, k, t) {
    if (!m || k <= 0) return; const c = m.cape;
    Fx.hl(m.x, m.y - 5, m.x, m.y + 9, m.z, 1.5 * k, c, 0.5 * k); Fx.hl(m.x, m.y - 5, m.x, m.y + 9, m.z, 0.45 * k, WHITE, 0.6 * k);
    Fx.hr(m.x, m.y, m.z, 2.6, 2.6, c, k, t * 5); Fx.hr(m.x, m.y, m.z, 3.3, 3.3, WHITE, k * 0.6, -t * 5);
  },
  // 1人ずつ ちがう 見た目(ふつうに重ねる 輪・線・三日月・ほし が 主。光の玉は Fx.g の 上限つき)
  drawStrike(u, t) {
    const T = u.t / 0.95, k = 1 - T, q = 1 - k * k * k, x = u.x, y = u.y; this.lit(u.m, k, t);
    const RAY = [1, 0.86, 0.35], id = u.id;
    if (id === 'allen') {            // 大きな 光の剣を ふりぬく: 三日月が 3まい 奥へ 飛ぶ
      for (let i = 0; i < 3; i++) { const v = clamp(T * 1.5 - i * 0.16, 0, 1); if (v <= 0 || v >= 1) continue; const s = 15 + v * 26, a = [0.5, -0.5, 0][i]; Fx.moon.add(x, y + 2, -6 - v * 58, s, s, 1, 0, 0, a, RAY[0] * (1 - v * v), RAY[1] * (1 - v * v), RAY[2] * (1 - v * v)); Fx.moon.add(x, y + 2, -5.8 - v * 58, s * 0.86, s * 0.86, 1, 0, 0, a, 1 - v, 1 - v, 1 - v); }
      const a = 1.2 - q * 2.4; Fx.hl(x, y, x + Math.sin(a) * 13, y + Math.cos(a) * 13, 0, 1.6 * k, RAY, k); Fx.hl(x, y, x + Math.sin(a) * 13, y + Math.cos(a) * 13, 0, 0.6 * k, WHITE, k);
    } else if (id === 'garudo') {    // 地面から 岩の柱が じゅんばんに つき出す
      for (let i = 0; i < 9; i++) { const v = clamp(T * 2.6 - i * 0.16, 0, 1.2); if (v <= 0) continue; const h = 11 * Math.sin(Math.min(1, v) * Math.PI * 0.62) * (T > 0.7 ? (1 - T) / 0.3 : 1); for (const sd of [-1, 1]) { const px = sd * (2.5 + (i % 3) * 2.6), z = -9 - i * 7; Fx.l(px, 0, px + sd * 0.8, h, z, 2.6, [0.62, 0.42, 0.24], 1); Fx.l(px - 0.5, 0, px + sd * 0.8 - 0.5, h * 0.96, z + 0.1, 0.8, [1, 0.78, 0.42], 0.9); } }
    } else if (id === 'mina') {      // ほのおの たつまき
      for (let i = 0; i < 34; i++) { const h = i / 34, a = h * 13 - t * 15, r = (1.4 + h * 6.5) * (0.4 + q * 0.6), z = -26 + Math.sin(a) * r; Fx.star.add(x * 0.5 + Math.cos(a) * r, h * 15, z, 1.9 * k + 0.7, 2.6 * k + 0.9, 1, 0, 0, a, 1, 0.3 + h * 0.45, 0.06); if (i % 3 === 0) Fx.g(x * 0.5 + Math.cos(a) * r, h * 15, z, 4 * k + 1, [1, 0.35, 0.1], 0.5 * k); }
    } else if (id === 'clif') {      // みどりの 光の わっかと 十字が まいあがる
      for (let i = 0; i < 4; i++) { const v = (T * 1.4 + i * 0.25) % 1; Fx.hr(x, y - 2.5 + v * 7, 0, 7 - v * 3, 2.2 - v * 0.8, [0.35, 1, 0.6], (1 - v) * k * 1.4); }
      for (let i = 0; i < 7; i++) { const v = (T * 1.1 + i * 0.143) % 1, px = x + Math.sin(i * 2.4) * 4.2, py = y - 2.5 + v * 8, w = 0.62 * (1 - v * 0.5); Fx.hl(px - w, py, px + w, py, 0, w * 0.8, [0.5, 1, 0.7], k * (1.2 - v)); Fx.hl(px, py - w, px, py + w, 0, w * 0.8, [0.5, 1, 0.7], k * (1.2 - v)); }
    } else if (id === 'leaf') {      // 空いちめんの 矢の雨
      for (let i = 0; i < 26; i++) { const v = (T * 1.8 + (i * 0.37) % 1) % 1, px = ((i * 5.3) % 24) - 12, z = -10 - (i * 11) % 64, py = 24 - v * 26; Fx.l(px + 2.2, py + 6, px, py, z, 0.55, [0.55, 1, 0.3], k * 1.3); Fx.l(px + 0.5, py + 1.4, px, py, z + 0.1, 0.8, WHITE, k); }
    } else if (id === 'jin') {       // 金の しゅりけんが うずになって 飛ぶ。左右に 分身
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + T * 5, r = 2 + q * 8, z = -4 - q * 60 + (i % 3) * 4; Fx.star.add(x + Math.cos(a) * r, y + 1 + Math.sin(a) * r * 0.7, z, 2.6, 2.6, 1, 0, 0, t * 22, k * 1.2, 0.7 * k, 0.12 * k); }
      for (const sd of [-1, 1]) Fx.hr(x + sd * 2.6, y, 0, 2.6 * q, 2.6 * q, [1, 0.7, 0.2], k);
    } else if (id === 'lulu') {      // ももいろの 音の わっかが 広がり、ほしが おどる
      for (let i = 0; i < 5; i++) { const v = clamp(T * 1.5 - i * 0.12, 0, 1); if (v > 0 && v < 1) Fx.r(x, y, -4 - i * 9, v * 34, v * 34, i % 2 ? [1, 0.85, 0.35] : [1, 0.4, 0.75], (1 - v) * 1.3, t); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - t * 2, r = 3 + q * 6; Fx.star.add(x + Math.cos(a) * r, y + 1 + Math.sin(a * 2) * 2.6, -6, 1.3, 1.3, 1, 0, 0, a * 3, k * 1.2, (i % 2 ? 0.5 : 0.9) * k, (i % 2 ? 0.8 : 0.3) * k); }
    } else if (id === 'drako') {     // りゅうの いき: 太い ほのおを 左右に ふる
      const sw = Math.sin(T * 7) * 6; for (let i = 0; i < 26; i++) { const v = i / 26, z = -3 - v * 66 * Math.min(1, T * 3), w = 1.4 + v * 7, px = x + sw * v + Math.sin(t * 24 + i) * w * 0.25, py = y + 0.6 + Math.cos(t * 21 + i * 1.7) * w * 0.2; Fx.star.add(px, py, z, w * 1.1, w * 1.1, 1, 0, 0, t * 9 + i, 1, 0.16 + 0.55 * (1 - v), 0.03); Fx.g(px, py, z + 0.2, w * 1.3, [1, 0.4, 0.08], 0.5 * k); }
    }
  },
};
