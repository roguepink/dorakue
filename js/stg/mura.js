// シューティング版の むら(メニュー): ぼうけんに でる / かじや / へんせい / ずかん / きろく / せってい
//   うしろの 3D(たき火を かこむ隊)は 走る版の js/murascene.js を そのまま使う。ここは ボタンと 窓の中身だけ。
//   main.js への知らせ: Mura.onStage(面の番号) / Mura.onMode('all' か 'rush') / Mura.onTitle() / Mura.onSettings()
import { Save } from '../save.js';
import { Sfx } from '../sfx.js';
import { HERO_DEFS } from '../heroes.js';
import { MuraScene } from '../murascene.js';
import { C } from './cfg.js';
import { STAGES, STAGE_NAMES } from './stages/index.js';
import { Stg, FORGE, FORGE_MAX, forgeCost, LAST } from './save.js';
import { Zukan, HERO_TEXT } from './zukan.js';
import { Sugata } from './sugata.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const dots = (n, max, cls) => '<span class="' + cls + '">' + '●'.repeat(n) + '<s>' + '●'.repeat(Math.max(0, max - n)) + '</s></span>';
const medals = (m) => '<span class="md">' + [m.clear, m.nohit, m.s].map((v) => (v ? '●' : '<s>●</s>')).join('') + '</span>';
const bgOf = (n) => { const b = STAGES[n] && STAGES[n].theme && STAGES[n].theme.bg; return b || 'img/bg/ch' + String(n).padStart(2, '0') + '.jpg'; };
export const SENS_NAME = ['ゆっくり', 'ふつう', 'はやい'];
const TITLES = { go: 'ぼうけんに でる', kajiya: 'かじや', hensei: 'へんせい', zukan: 'ずかん', kiroku: 'きろく', settei: 'せってい' };
const MODES = [['all', 'ぜんめん とおし', '1めんから つづけて とぶ'], ['rush', 'ボスラッシュ', 'ボスだけと つづけて たたかう']];

let panel = null, tab = 'enemy', wipeStep = 0;

export const Mura = {
  onStage: null, onMode: null, onTitle: null, onSettings: null,
  init() {
    $('mGo').addEventListener('click', () => this.open('go'));
    for (const b of document.querySelectorAll('#muraMenu .mcell')) b.addEventListener('click', () => this.open(b.dataset.p));
    $('mpBack').addEventListener('click', () => { Sfx.play('cursor'); this.close(); });
    $('muraPanel').addEventListener('click', (e) => { if (e.target === $('muraPanel')) this.close(); });
  },
  scene(dt) { MuraScene.draw(dt); },

  // むらに入った時(と、中身が変わった時)
  render() {
    const d = Stg.d, tip = $('muraTip');
    $('mGold').textContent = fmt(d.gold) + ' G';
    // 1回だけの案内
    const t = !d.hints.forge && d.gold >= Math.min(...FORGE.map((f) => f.base)) ? 'G が たまった。「かじや」で つよくなれる'
      : !d.hints.hensei && Stg.owned().length > 4 ? 'なかまが ふえた。「へんせい」で えらべる' : '';
    tip.textContent = t; tip.classList.toggle('hidden', !t);
    MuraScene.set(d.party, 'ken');
    if (panel) this.draw();
  },
  open(p) {
    panel = p; wipeStep = 0; Sfx.play('btn');
    const h = Stg.d.hints, k = { kajiya: 'forge', hensei: 'hensei' }[p]; if (k && !h[k] && !$('muraTip').classList.contains('hidden')) { h[k] = 1; Stg.save(); this.render(); }
    $('muraPanel').classList.remove('hidden'); this.draw(); $('mpBody').scrollTop = 0;
    // いま遊べる一番先の面が 見えるように
    if (p === 'go') { const el = $('mpBody').querySelector('.now'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
  },
  close() { if (!panel) return false; panel = null; $('muraPanel').classList.add('hidden'); return true; },

  draw() {
    const body = $('mpBody'), top = body.scrollTop;
    $('mpTitle').textContent = TITLES[panel] || '';
    $('mpGold').textContent = panel === 'kajiya' ? fmt(Stg.d.gold) + ' G' : '';
    body.innerHTML = this['p_' + panel](Stg.d);
    body.scrollTop = top; Sugata.fill(body);
    for (const el of body.querySelectorAll('[data-a]')) el.addEventListener('click', () => this.act(el.dataset.a, el.dataset.v));
  },

  // ---- 窓の中身
  p_go(d) {
    let h = '<div class="seg">' + C.DIFF.map((f, i) => '<button type="button" class="' + (d.diff === i ? 'on' : '') + '" data-a="diff" data-v="' + i + '">' + f.name + '</button>').join('') + '</div><div id="stList">';
    const now = Stg.nextNo();
    for (let n = 1; n <= LAST; n++) {
      const ok = Stg.canPlay(n), k = Stg.key(n, d.diff), best = d.best[k], rank = d.ranks[k];
      const sub = ok ? (best ? fmt(best) + 'てん' : 'まだ これから') : STAGES[n] ? 'まえを クリア' : 'じゅんびちゅう';
      h += '<button type="button" class="stbtn' + (ok ? '' : ' lock') + (n === now ? ' now' : '') + '" data-a="stage" data-v="' + n + '"><em>' + n + '</em><span class="txt"><b>' + STAGE_NAMES[n] + '</b><small>' + sub + '</small></span>' + (rank ? '<i class="rk">' + rank + '</i>' : '') + '</button>';
    }
    h += '</div>';
    const open = Stg.modesOpen();
    for (const [id, name, text] of MODES) {
      const m = d.modes[id][d.diff];
      h += '<button type="button" class="stbtn mode' + (open ? '' : ' lock') + '" data-a="mode" data-v="' + id + '"><span class="txt"><b>' + name + '</b><small>' + (!open ? LAST + 'めん クリアで ひらく' : m ? 'さいこう ' + fmt(m.score) + (m.clear ? '(さいごまで)' : '(' + m.n + 'めん まで)') : text) + '</small></span></button>';
    }
    return h;
  },
  p_kajiya(d) {
    let h = '';
    for (const f of FORGE) {
      const lv = d.forge[f.id], full = lv >= FORGE_MAX, cost = forgeCost(f, lv), can = !full && d.gold >= cost;
      h += '<div class="item"><span class="txt"><b>' + f.name + dots(lv, FORGE_MAX, 'pips') + '</b><small>' + (full ? 'さいごまで きたえた!' : 'つぎ: ' + f.eff[lv]) + '</small></span>' +
        '<button type="button" class="sbtn' + (can ? ' buy' : ' off') + '" data-a="forge" data-v="' + f.id + '">' + (full ? 'さいだい' : cost + ' G') + '</button></div>';
    }
    return h;
  },
  p_hensei(d) {
    const own = Stg.owned(), rest = own.filter((x) => !d.party.includes(x));
    const row = (id, mark, on) => { const f = HERO_DEFS[id]; return '<button type="button" class="item' + (on ? ' on' : '') + '" data-a="hero" data-v="' + id + '"><img class="pic" data-pic="hero:' + id + '" alt=""><span class="txt"><b>' + f.name + '</b><small>' + (HERO_TEXT[id] || f.role) + '</small></span><span class="mark">' + mark + '</span></button>'; };
    let h = d.party.map((id, i) => row(id, i ? i + 1 + 'ばんめ' : 'せんとう', true)).join('');
    h += rest.length ? '<p class="note">おすと 4ばんめの なかまと いれかわる</p>' + rest.map((id) => row(id, 'おやすみ', false)).join('') : '<p class="note">なかまは 3めん クリアから ふえる</p>';
    return h;
  },
  p_zukan() {
    const list = Zukan.list(tab), seen = list.filter((x) => x.seen).length;
    let h = '<div class="seg">' + Zukan.TABS.map(([k, name]) => '<button type="button" class="' + (tab === k ? 'on' : '') + '" data-a="tab" data-v="' + k + '">' + name + '</button>').join('') + '</div>';
    h += '<p class="note">みつけた かず ' + seen + ' / ' + list.length + '</p><div class="zlist">';
    // 絵: まもの・ボス・なかまは 3D の姿(まだの物は 影絵)、ちからは しるし、みせばは 面の空の絵
    const pic = (x) => tab === 'power' ? '<span class="ico"><i class="' + (x.seen ? x.ico : 'q') + '" style="--c:' + (x.seen ? x.c : '#8890b0') + '"></i></span>' : tab === 'spot' ? '<i class="pic" style="background-image:' + (x.seen ? 'url(' + bgOf(+x.id.split('-')[0]) + ')' : 'none') + '"></i>' : '<img class="pic" data-pic="' + tab + ':' + x.id + '"' + (x.seen ? '' : ' data-dark="1"') + ' alt="">';
    for (const x of list) h += '<div class="zcell' + (x.seen ? '' : ' no') + '">' + pic(x) + '<span class="txt"><b>' + (x.seen ? esc(x.name) : '???') + '</b><small>' + (x.seen ? (x.tag ? '<u>' + esc(x.tag) + '</u>' : '') + esc(x.desc) : esc(x.hint || 'まだ みつけていない')) + '</small></span></div>';
    return h + '</div>';
  },
  p_kiroku(d) {
    let h = '<p class="note">● クリア ・ ノーダメージ ・ ランクS</p>';
    for (let n = 1; n <= LAST; n++) {
      if (!STAGES[n]) continue;
      // むずかしさ3つを まとめて、いちばん いい物を出す
      const m = {}; let best = 0, rank = '';
      for (let i = 0; i < 3; i++) { const k = Stg.key(n, i); Object.assign(m, Object.fromEntries(Object.entries(d.medals[k] || {}).filter((x) => x[1]))); best = Math.max(best, d.best[k] || 0); const r = d.ranks[k]; if (r && (!rank || 'SABC'.indexOf(r) < 'SABC'.indexOf(rank))) rank = r; }
      h += '<div class="krow"><span>' + n + '. ' + STAGE_NAMES[n] + '</span><span>' + (best ? '<b>' + fmt(best) + '</b>' : '') + (rank ? '<i class="rk">' + rank + '</i>' : '') + medals(m) + '</span></div>';
    }
    for (const [id, name] of MODES) { const b = Math.max(0, ...Object.values(d.modes[id]).map((x) => x.score || 0)); if (b) h += '<div class="krow"><span>' + name + '</span><b>' + fmt(b) + '</b></div>'; }
    for (const [name, v] of [['いちばんの コンボ', d.stats.maxCombo], ['どうじ ロックオン', d.stats.maxLock], ['たおした かず', d.stats.kills], ['とんだ かず', d.plays]]) h += '<div class="krow"><span>' + name + '</span><b>' + fmt(v) + '</b></div>';
    return h;
  },
  p_settei(d) {
    if (wipeStep) {
      return '<p class="note warn">' + (wipeStep === 1 ? 'すすんだ めん・G・ずかん・きろくが<br>ぜんぶ きえます。けしますか?' : 'もとには もどせません。<br>ほんとうに けしますか?') + '</p>' +
        '<div class="row2"><button type="button" class="mbtn" data-a="wipeNo">やめる</button><button type="button" class="sbtn" data-a="wipeYes">' + (wipeStep === 1 ? 'けす' : 'ぜんぶ けす') + '</button></div>';
    }
    const s = Save.data.settings, row = (name, a, v, text, on) => '<div class="item"><span class="txt"><b>' + name + '</b></span><button type="button" class="sbtn' + (on ? ' buy' : '') + '" data-a="' + a + '" data-v="' + v + '">' + text + '</button></div>';
    return [['bgm', 'おんがく'], ['sfx', 'こうかおん'], ['shake', 'がめんの ゆれ']].map(([k, name]) => row(name, 'set', k, s[k] ? 'あり' : 'なし', s[k])).join('') +
      row('うごきの はやさ', 'sens', '', SENS_NAME[d.sens]) + row('じの おおきさ', 'set', 'big', s.big ? 'おおきい' : 'ふつう', s.big) + row('がしつ', 'quality', '', s.quality === 'low' ? 'かるい' : 'ふつう') +
      '<div class="row2"><button type="button" class="sbtn" data-a="title">タイトルへ</button><button type="button" class="sbtn" data-a="wipe">セーブを けす</button></div>' +
      '<p class="note">おまけ(べつの あそびかた)</p><div class="row2"><button type="button" class="sbtn" data-a="omake" data-v="hashiru.html#noinstall">はしる ばん</button><button type="button" class="sbtn" data-a="omake" data-v="classic/">むかしの 2D ばん</button></div>';
  },

  // ---- 押した時
  act(a, v) {
    const d = Stg.d, s = Save.data.settings;
    if (a === 'diff') { d.diff = +v; Sfx.play('cursor'); }
    else if (a === 'stage') { if (!Stg.canPlay(+v)) { Sfx.play('ng'); return; } Stg.save(); Sfx.play('btn'); this.close(); if (this.onStage) this.onStage(+v); return; }
    else if (a === 'mode') { if (!Stg.modesOpen()) { Sfx.play('ng'); return; } Stg.save(); Sfx.play('btn'); this.close(); if (this.onMode) this.onMode(v); return; }
    else if (a === 'forge') {
      const f = FORGE.find((x) => x.id === v), lv = d.forge[v];
      if (!f || lv >= FORGE_MAX || d.gold < forgeCost(f, lv)) { Sfx.play('ng'); return; }
      d.gold -= forgeCost(f, lv); d.forge[v] = lv + 1; Sfx.play('chest');
    } else if (a === 'hero') {
      const i = d.party.indexOf(v); if (i === 0 || i === 1) { Sfx.play('ng'); return; }
      // 隊の人を押す = 前へ1つ / おやすみの人を押す = 4ばんめと 入れかえ。いつも4人
      if (i > 1) { d.party[i] = d.party[i - 1]; d.party[i - 1] = v; } else d.party[3] = v;
      d.party = Stg.fixParty(d.party); Sfx.play('cursor');
    } else if (a === 'tab') { tab = v; Sfx.play('cursor'); $('mpBody').scrollTop = 0; }
    else if (a === 'set') { s[v] = !s[v]; if (this.onSettings) this.onSettings(); Sfx.play('btn'); }
    else if (a === 'sens') { d.sens = (d.sens + 1) % 3; if (this.onSettings) this.onSettings(); Sfx.play('btn'); }
    else if (a === 'quality') { s.quality = s.quality === 'low' ? 'normal' : 'low'; if (this.onSettings) this.onSettings(); Sfx.play('btn'); }
    else if (a === 'omake') { Stg.save(); location.href = v; return; }
    else if (a === 'title') { Sfx.play('btn'); this.close(); if (this.onTitle) this.onTitle(); return; }
    else if (a === 'wipe') { wipeStep = 1; Sfx.play('ng'); }
    else if (a === 'wipeNo') { wipeStep = 0; Sfx.play('cursor'); }
    else if (a === 'wipeYes') {
      if (wipeStep === 1) { wipeStep = 2; Sfx.play('ng'); }
      else { wipeStep = 0; Stg.wipe(); Sfx.play('down'); this.close(); if (this.onSettings) this.onSettings(); if (this.onTitle) this.onTitle(); return; }
    }
    Stg.save(); this.render();
  },
};
