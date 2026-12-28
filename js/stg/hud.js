// 画面の表示(シューティング版): ハート・点・コンボ・ボタン3つ・案内・3つから1つ(中身は power.js)・わざ名・けっか。
import { C } from './cfg.js';
import { S, View } from './core.js';
import { Pl } from './player.js';
import { Boss } from './boss.js';
import { Stage } from './stage.js';
import { Pow } from './power.js';
import { Sugata } from './sugata.js';
import { HERO_DEFS } from '../heroes.js';
import { Sfx } from '../sfx.js';

const $ = (id) => document.getElementById(id);
const show = (el, on) => el.classList.toggle('hidden', !on);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const FORM_TOKUI = { tate: 'ボスむき', yoko: 'むれむき', wa: 'たまけし' };   // 隊列ボタンの下の字(得意なこと)
let last = {}, tipT = 0, bannerT = 0, forkA = null, forkB = null;

export const Hud = {
  init() {
    forkA = $('forkA'); forkB = $('forkB');
    this.setForm(Pl.form);
  },
  show(on) { show($('hud'), on); this.ult(null); $('banner').className = 'hidden'; bannerT = 0; S.bannerOn = false; if (on) last = {}; },
  setForm(f) { const b = $('btnForm'); b.className = 'rbtn f-' + f; b.querySelector('b').textContent = C.FORMS[f].name; b.querySelector('small').textContent = FORM_TOKUI[f] || 'たいれつ'; },

  // ひっさつの わざ名(大きい字と 出した人の顔)。id = null で 消す
  ult(id, name) {
    const el = $('ultName'); $('hud').classList.toggle('ulting', !!id); if (!id) { el.className = 'hidden'; return; }
    const f = HERO_DEFS[id], pic = Sugata.get('hero', id); el.style.setProperty('--c', f.chip); el.className = '';
    el.innerHTML = (pic ? '<img src="' + pic + '" alt="">' : '') + '<span><small>' + f.name + '</small><b>' + name + '</b></span>'; void el.offsetWidth; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  },
  // 持っている ちから(ちゅうだん画面)
  powers() { const own = Pow.owned(); return own.length ? own.map(({ p, lv }) => '<div class="pchip"><span class="ico"><i class="' + p.ico + '" style="--c:' + p.c + '"></i></span><span><b>' + p.name + (p.max > 1 ? '<em>Lv' + lv + '</em>' : '') + '</b><small>' + p.desc[lv - 1] + '</small></span></div>').join('') : ''; },
  // huge = まおうの かくせい(ほかのボスより 大きく)
  banner(a, b, warn, huge) { const el = $('banner'); el.className = (warn ? 'warn' : '') + (huge ? ' huge' : ''); S.bannerOn = true; el.querySelector('b').textContent = a; el.querySelector('span').textContent = b || ''; void el.offsetWidth; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; bannerT = 2.6; },
  // 案内(html で <b> が使える)。sec = 出しておく秒(0 = 消すまで)
  glowForm() { const b = $('btnForm'); b.classList.remove('glow'); void b.offsetWidth; b.classList.add('glow'); },      // たいれつボタンを 光らせる(案内の時)
  tip(html, sec = 3.5) { const el = $('tip'); if (!html) { show(el, false); tipT = 0; return; } el.innerHTML = html; show(el, true); tipT = sec || 1e9; },

  update(dtReal, t) {
    if (tipT > 0) { tipT -= dtReal; if (tipT <= 0) show($('tip'), false); }
    if (bannerT > 0) { bannerT -= dtReal; if (bannerT <= 0) { $('banner').className = 'hidden'; S.bannerOn = false; } }
    // ハート
    const hk = S.hp + '/' + S.hpMax;
    if (hk !== last.hk) { const pop = last.hp != null && S.hp > last.hp; last.hk = hk; let h = ''; for (let i = 0; i < S.hpMax; i++) h += '<i class="' + (i < S.hp ? (pop && i === S.hp - 1 ? 'pop' : '') : 'off') + '"></i>'; $('hearts').innerHTML = h; last.hp = S.hp; }
    const sc = Math.round(S.score / 10) * 10;
    if (sc !== last.sc) { last.sc = sc; $('score').textContent = fmt(sc); }
    if (S.lv !== last.lv) { last.lv = S.lv; let h = 'ぶき'; for (let i = 1; i <= C.WEAPON_MAX; i++) h += '<i class="' + (i <= S.lv ? '' : 'off') + '"></i>'; $('lv').innerHTML = h; }
    // 持っている ちからの しるし(ぶきの下。点 = Lv)
    let pk = ''; for (const k in S.pw) pk += k + S.pw[k]; if (pk !== last.pk) { last.pk = pk; $('pwRow').innerHTML = Pow.owned().map(({ p, lv }) => '<span class="ico"><i class="' + p.ico + '" style="--c:' + p.c + '"></i>' + (p.max > 1 ? '<u>' + '<s></s>'.repeat(lv) + '</u>' : '') + '</span>').join(''); $('hud').style.setProperty('--pw2', $('pwRow').childElementCount && $('pwRow').offsetHeight > $('pwRow').firstElementChild.offsetHeight * 1.6 ? '1.45rem' : '0rem'); }
    const cb = S.combo >= 2 ? S.combo : 0;
    if (cb !== last.cb) { last.cb = cb; $('combo').innerHTML = cb ? '<small>コンボ</small>×' + cb : ''; }
    const pr = Math.round(Stage.progress() * 200);
    if (pr !== last.pr) { last.pr = pr; $('prog').firstElementChild.style.width = (pr / 2) + '%'; }
    // ボタン
    const ug = Math.round(S.ult);
    if (ug !== last.ug) { last.ug = ug; const b = $('btnUlt'); b.style.setProperty('--g', ug + '%'); b.classList.toggle('ready', ug >= 100); }
    const rg = Math.round(100 * (1 - Math.max(0, Pl.rollCd) / S.rollCd));
    if (rg !== last.rg) { last.rg = rg; const b = $('btnRoll'); b.style.setProperty('--g', rg + '%'); b.classList.toggle('wait', rg < 100); }
    // ボスの体力
    const b = Boss.cur, on = !!(b && b.state !== 'in');
    if (on !== last.bossOn) { last.bossOn = on; show($('bossBar'), on); if (on) $('bossName').textContent = b.def.name; }
    if (on) { const w = Math.round(100 * b.hp / b.maxHp); if (w !== last.bw) { last.bw = w; $('bossBar').querySelector('i').style.width = w + '%'; } const nm = b.name || b.def.name; if (nm !== last.nm) { last.nm = nm; $('bossName').textContent = nm; } const k2 = b.phase > 1; if (k2 !== last.k2) { last.k2 = k2; $('bossBar').classList.toggle('k2', k2); } }
  },

  // わかれ道の札(輪の上に出す)
  fork(a, b) { this._fa = a; this._fb = b; },
  drawFork() {
    for (const [o, el] of [[this._fa, forkA], [this._fb, forkB]]) {
      if (!o || o.passed || o.z == null || o.z < -150) { show(el, false); if (o && o.passed) { if (el === forkA) this._fa = null; else this._fb = null; } continue; }
      const p = View.toScreen(o.x, o.y + o.r + 0.6, o.z);
      show(el, p.ok); el.style.left = p.x.toFixed(0) + 'px'; el.style.top = p.y.toFixed(0) + 'px';
    }
  },

  // 3つから1つ。cb(えらんだ物, その Lv)
  cards(n, cb) {
    const pool = Pow.pick3(), host = $('cardsList'); $('banner').className = 'hidden'; bannerT = 0; S.bannerOn = false;
    host.innerHTML = ''; $('cardsSub').textContent = n > 1 ? 'つぎは ボス! 1つ えらぼう' : '3つから 1つ えらぼう';
    pool.forEach((r) => {
      const el = document.createElement('button'), lv = Pow.lv(r.id); el.type = 'button'; el.className = 'card' + (lv ? ' up' : '') + (r.magic ? ' magic' : '');
      el.innerHTML = '<span class="ico"><i class="' + r.ico + '" style="--c:' + r.c + '"></i></span><span class="txt"><b>' + r.name + (lv ? '<em>Lv' + lv + ' → ' + (lv + 1) + '</em>' : '') + '</b><span class="desc">' + r.desc[lv] + '</span></span>';
      el.onclick = () => { show($('cards'), false); cb(r, Pow.take(r.id)); };
      host.appendChild(el);
    });
    show($('cards'), true);
    return pool;
  },

  // けっか(ふつうの面 / とおし・ラッシュ)。r.news = [['hero' か 'find', 文]…]、r.gold = もらった G、r.next = つぎの面(無ければ 0)
  result(r) {
    $('rTitle').innerHTML = '<span>' + r.head + '</span> <span>' + (r.mode ? 'せいは!' : 'クリア!') + '</span>';
    show($('rRank'), !r.mode); show($('rMedals'), !r.mode);
    $('rRank').innerHTML = '<small>ランク</small><b class="r' + r.rank + '">' + r.rank + '</b>' + (r.best ? '<em>しん<br>きろく!</em>' : '');
    // つぎの ランクまで: 「あと 12,300てんで S」「あたり 2かいまで」
    const w = r.want, wt = !w ? '' : [w.score ? 'あと <b>' + fmt(w.score) + '</b>てん' : '', w.hits >= 0 ? 'あたり <b>' + w.hits + '</b>かいまで' : ''].filter(Boolean).join('・'); $('rWant').innerHTML = wt ? wt + ' で ランク<b>' + w.rank + '</b>' : ''; show($('rWant'), !!wt);
    const md = [['クリア', true], ['ノーダメージ', r.hits === 0], ['ランク S', r.rank === 'S']];
    $('rMedals').innerHTML = md.map((m) => '<div class="medal' + (m[1] ? ' on' : '') + '"><i></i>' + m[0] + '</div>').join('');
    const rows = [scoreRow(r), ['さいだい コンボ', '×' + r.maxCombo]];
    if (!r.mode) rows.push(['くぐった わっか', r.rings + ' / ' + r.ringsAll], ['あたり', r.hits + ' かい' + (r.bonus ? '<span class="new">+' + fmt(r.bonus) + '</span>' : '')]);
    rows.push(['ロックオン', 'どうじ ×' + r.maxLock], goldRow(r));
    $('rStats').innerHTML = table(rows); $('rNews').innerHTML = news(r);
    $('rNext').textContent = r.next ? 'つぎの めんへ' : 'むらへ'; show($('rMura'), !!r.next); $('rShare').textContent = 'おくる';
    show($('result'), true); Goku.play(r);
  },
  over(r, canContinue) {
    $('oTitle').textContent = r.mode ? r.head : 'やられた…';
    $('oSub').textContent = r.mode ? (r.cleared ? r.cleared + 'めん クリア!' : 'つぎは もっと すすもう') : canContinue ? 'とちゅうから もういちど できます' : '';
    $('oStats').innerHTML = table([scoreRow(r), ['さいだい コンボ', '×' + r.maxCombo], goldRow(r)]); $('oNews').innerHTML = news(r);
    show($('oCont'), canContinue); show($('oShare'), !!r.mode); $('oShare').textContent = 'おくる';
    show($('over'), true);
  },
};
// けっかの「ごほうび」の動き(1.4秒): 点が 数え上がる → ランクが どんと出る → メダルが 1つずつ はまる。どこかに さわれば すぐ ぜんぶ出る
//   動きは css の #result.play。飛ばした さわりでは ボタンを 押さない(すぐ「つぎの めんへ」に ならない)
const Goku = {
  t0: 0, cut: 0, id: 0, evs: [], el: null,
  play(r) {
    const el = this.el = $('result'); if (!el._goku) { el._goku = true; el.addEventListener('pointerdown', () => { if (this.id) { this.end(); this.cut = performance.now(); } }, true); el.addEventListener('click', (e) => { if (performance.now() - this.cut < 400) { e.stopPropagation(); e.preventDefault(); } }, true); }
    this.nums = [...el.querySelectorAll('[data-n]')]; el.classList.remove('play', 'rec'); void el.offsetWidth; el.classList.add('play'); el.classList.toggle('rec', !!r.best);
    $('rKira').innerHTML = r.best || r.rank === 'S' ? Array.from({ length: 22 }, (_, i) => '<i style="left:' + ((i * 37) % 100) + '%;--d:' + (0.5 + (i % 7) * 0.09).toFixed(2) + 's;--x:' + (((i * 53) % 9) - 4) + 'rem;--c:' + ['#ffe06a', '#ff8ac0', '#7ae8ff', '#9affa0'][i % 4] + '"></i>').join('') : '';
    this.evs = r.mode ? [] : [[0.62, 'slam']].concat([true, r.hits === 0, r.rank === 'S'].map((v, i) => v && [0.92 + i * 0.17, 'pick']).filter(Boolean)); if (r.best) this.evs.push([r.mode ? 0.95 : 1.32, 'levelup']);
    this.t0 = performance.now(); cancelAnimationFrame(this.id); this.id = requestAnimationFrame(() => this.step());
  },
  step() {
    const t = (performance.now() - this.t0) / 1000, k = 1 - Math.pow(1 - Math.min(1, t / 0.85), 3); this.put(k);
    while (this.evs.length && this.evs[0][0] <= t) Sfx.play(this.evs.shift()[1]);
    if (t < 1.45) this.id = requestAnimationFrame(() => this.step()); else this.id = 0;
  },
  put(k) { for (const e of this.nums) e.textContent = (e.dataset.pre || '') + fmt(+e.dataset.n * k); },
  end() { cancelAnimationFrame(this.id); this.id = 0; this.evs.length = 0; this.put(1); this.el.classList.remove('play'); },
};
const up = (n, pre = '') => '<span class="num0" data-n="' + Math.round(n) + '" data-pre="' + pre + '">' + pre + fmt(n) + '</span>';
const table = (rows) => rows.map((x) => '<span>' + x[0] + '</span><b>' + x[1] + '</b>').join('');
const scoreRow = (r) => ['てん', up(r.score) + (r.best ? '<span class="new">しんきろく!</span>' : '')];
const goldRow = (r) => ['もらった G', up(r.gold || 0, '+') + ' G'];
const news = (r) => (r.news || []).map((n) => '<p class="' + n[0] + '">' + n[1] + '</p>').join('');
