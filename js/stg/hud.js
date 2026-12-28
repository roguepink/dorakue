// 画面の表示(シューティング版): ハート・点・コンボ・ボタン3つ・案内・3つから1つ・けっか。
import { C } from './cfg.js';
import { S, View } from './core.js';
import { Pl } from './player.js';
import { Boss } from './boss.js';
import { Stage } from './stage.js';

const $ = (id) => document.getElementById(id);
const show = (el, on) => el.classList.toggle('hidden', !on);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const FORM_TOKUI = { tate: 'ボスに つよい', yoko: 'むれに つよい', wa: 'たまを けす' };   // 隊列ボタンの下の字(得意なこと)
let last = {}, tipT = 0, bannerT = 0, forkA = null, forkB = null;

// 3つから1つ(中ボスのあと)。足すときは ここに1つ書く
export const REWARDS = [
  { id: 'lock', name: 'しるし +2', desc: 'ロックオンの しるしが 2つ ふえる', ico: 'ring', c: '#ffb03a', can: () => S.lockMax < 10, apply: () => { S.lockMax += 2; } },
  { id: 'heart', name: 'ハート +1', desc: 'ハートが 1つ ふえて、2つ かいふく', ico: 'plus', c: '#ff5a8a', can: () => true, apply: () => { S.hpMax++; S.hp = Math.min(S.hpMax, S.hp + 2); } },
  { id: 'roll', name: 'はやい くるりん', desc: 'くるりんが すぐ また つかえる', ico: 'circle', c: '#5ac8ff', can: () => S.rollCd > 0.75, apply: () => { S.rollCd = Math.max(0.7, S.rollCd - 0.8); } },
  { id: 'pierce', name: 'つらぬく たま', desc: 'みんなの たまが てきを つらぬく', ico: 'diamond', c: '#bfe6ff', can: () => S.pierce < 1, apply: () => { S.pierce = 1; } },
  { id: 'extra', name: 'ふたごの ほのお', desc: 'ミーナの ひのたまが 2ばいに なる', ico: 'star', c: '#ff7ad8', can: () => !S.extra && Pl.has('mina'), apply: () => { S.extra = 1; } },
];

export const Hud = {
  init() {
    forkA = $('forkA'); forkB = $('forkB');
    this.setForm(Pl.form);
  },
  show(on) { show($('hud'), on); if (on) last = {}; },
  setForm(f) { const b = $('btnForm'); b.className = 'rbtn f-' + f; b.querySelector('b').textContent = C.FORMS[f].name; b.querySelector('small').textContent = FORM_TOKUI[f] || 'たいれつ'; },

  banner(a, b, warn) { const el = $('banner'); el.className = warn ? 'warn' : ''; el.querySelector('b').textContent = a; el.querySelector('span').textContent = b || ''; void el.offsetWidth; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; bannerT = 2.6; },
  // 案内(html で <b> が使える)。sec = 出しておく秒(0 = 消すまで)
  tip(html, sec = 3.5) { const el = $('tip'); if (!html) { show(el, false); tipT = 0; return; } el.innerHTML = html; show(el, true); tipT = sec || 1e9; },

  update(dtReal, t) {
    if (tipT > 0) { tipT -= dtReal; if (tipT <= 0) show($('tip'), false); }
    if (bannerT > 0) { bannerT -= dtReal; if (bannerT <= 0) $('banner').className = 'hidden'; }
    // ハート
    const hk = S.hp + '/' + S.hpMax;
    if (hk !== last.hk) { const pop = last.hp != null && S.hp > last.hp; last.hk = hk; let h = ''; for (let i = 0; i < S.hpMax; i++) h += '<i class="' + (i < S.hp ? (pop && i === S.hp - 1 ? 'pop' : '') : 'off') + '"></i>'; $('hearts').innerHTML = h; last.hp = S.hp; }
    const sc = Math.round(S.score / 10) * 10;
    if (sc !== last.sc) { last.sc = sc; $('score').textContent = fmt(sc); }
    if (S.lv !== last.lv) { last.lv = S.lv; let h = 'ぶき'; for (let i = 1; i <= C.WEAPON_MAX; i++) h += '<i class="' + (i <= S.lv ? '' : 'off') + '"></i>'; $('lv').innerHTML = h; }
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

  // 3つから1つ。cb(えらんだ物)
  cards(cb) {
    const pool = REWARDS.filter((r) => r.can()).sort(() => Math.random() - 0.5).slice(0, 3), host = $('cardsList');
    host.innerHTML = '';
    pool.forEach((r) => {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'card';
      el.innerHTML = '<span class="ico"><i class="' + r.ico + '" style="--c:' + r.c + '"></i></span><span class="txt"><b>' + r.name + '</b><span class="desc">' + r.desc + '</span></span>';
      el.onclick = () => { show($('cards'), false); r.apply(); cb(r); };
      host.appendChild(el);
    });
    show($('cards'), true);
    return pool;
  },

  // けっか(ふつうの面 / とおし・ラッシュ)。r.news = [['hero' か 'find', 文]…]、r.gold = もらった G、r.next = つぎの面(無ければ 0)
  result(r) {
    $('rTitle').textContent = r.mode ? r.head + ' せいは!' : r.head + ' クリア!';
    show($('rRank'), !r.mode); show($('rMedals'), !r.mode);
    $('rRank').innerHTML = '<small>ランク</small><b>' + r.rank + '</b>';
    const md = [['クリア', true], ['ノーダメージ', r.hits === 0], ['ランク S', r.rank === 'S']];
    $('rMedals').innerHTML = md.map((m) => '<div class="medal' + (m[1] ? ' on' : '') + '"><i></i>' + m[0] + '</div>').join('');
    const rows = [scoreRow(r), ['さいだい コンボ', '×' + r.maxCombo]];
    if (!r.mode) rows.push(['くぐった わっか', r.rings + ' / ' + r.ringsAll], ['あたった かず', r.hits + ' かい' + (r.bonus ? '<span class="new">+' + fmt(r.bonus) + '</span>' : '')]);
    rows.push(['ロックオン', 'どうじ ×' + r.maxLock], goldRow(r));
    $('rStats').innerHTML = table(rows); $('rNews').innerHTML = news(r);
    $('rNext').textContent = r.next ? 'つぎの めんへ' : 'むらへ'; show($('rMura'), !!r.next); $('rShare').textContent = 'おくる';
    show($('result'), true);
  },
  over(r, canContinue) {
    $('oTitle').textContent = r.mode ? r.head : 'やられた…';
    $('oSub').textContent = r.mode ? (r.cleared ? r.cleared + 'めん クリア!' : 'つぎは もっと すすもう') : canContinue ? 'とちゅうから もういちど できます' : '';
    $('oStats').innerHTML = table([scoreRow(r), ['さいだい コンボ', '×' + r.maxCombo], goldRow(r)]); $('oNews').innerHTML = news(r);
    show($('oCont'), canContinue); show($('oShare'), !!r.mode); $('oShare').textContent = 'おくる';
    show($('over'), true);
  },
};
const table = (rows) => rows.map((x) => '<span>' + x[0] + '</span><b>' + x[1] + '</b>').join('');
const scoreRow = (r) => ['てん', fmt(r.score) + (r.best ? '<span class="new">しんきろく!</span>' : '')];
const goldRow = (r) => ['もらった G', '+' + fmt(r.gold || 0) + ' G'];
const news = (r) => (r.news || []).map((n) => '<p class="' + n[0] + '">' + n[1] + '</p>').join('');
