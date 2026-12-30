// うらステージの 表(2026-12-30)。おもての 面を もとに 作る: 道は 同じ・夜の けしき・敵は うらの まもの・体力 1.3倍・うしろからの 敵が ふえる・ボスは べつの あくま
//   面の番号は 100 + おもての番号(101 = うら1面)。BOSS に 書いた 面だけ ある
export const URA_NO = 100;
export const isUra = (no) => no > URA_NO;
export const omoteOf = (no) => (no > URA_NO ? no - URA_NO : no);
export const menName = (no) => (isUra(no) ? 'うら' : '') + omoteOf(no) + 'めん';
export const URA_HP = 1.3;

// mid / boss = おもての ボスの かわりに 出る あくま
const BOSS = {
  1: { name: 'めだまの そうげん', mid: 'noroiMedama', boss: 'yagiAkuma', rank: [430000, 300000, 220000] },
  2: { name: 'ひとくい もり', mid: 'hitokuiJu', boss: 'yoruKomori', rank: [430000, 300000, 210000] },
  3: { name: 'きばの どうくつ', mid: 'honeMukade', boss: 'ishiAkuma', rank: [380000, 270000, 190000] },
  4: { name: 'ささやく はかば', mid: 'hirakuKanoke', boss: 'nagekiHanayome', rank: [420000, 290000, 200000] },
  5: { name: 'じごくの かま', mid: 'jigokuGama', boss: 'youganOni', rank: [420000, 280000, 200000] },
  6: { name: 'いてつく のど', mid: 'tsuraraMajo', boss: 'honeRyu', rank: [420000, 280000, 190000] },
  7: { name: 'まがつ くも', mid: 'arashiMedama', boss: 'daTenshi', rank: [420000, 290000, 190000] },
  8: { name: 'ひとみの もり', mid: 'jorouGumo', boss: 'mitsukubi', rank: [460000, 290000, 200000] },
  9: { name: 'もうじゃの しろみち', mid: 'yoroiMouja', boss: 'dokuroKishi', rank: [580000, 370000, 240000] },
  10: { name: 'やみの ぎょくざ', mid: 'maouBourei', boss: 'yamiYusha', rank: [520000, 380000, 240000] },
};
const NIGHT = {
  bg: '', grad: ['#0b0618', '#34123e', '#96304a'], top: '#0b0618', fog: '#4c2040', near: 55, far: 165, hemi: 1.35, hemiC: '#d8c0ff', hemiG: '#5a3a5a', sun: 1.15, sunC: '#ffb890', sky: '#ffffff', night: 0, moon: true, ura: true,
  ground: { base: '#4a3a58', dark: '#3a2c48', light: '#5e4a6a' }, road: { base: '#8a7484', dark: '#6a5668', light: '#a8929c', edge: '#4a3450' }, river: { edge: '#a05ac0', a: '#4a1e6a', b: '#3a1656', foam: '#c890ff' },
  eb: { rim: '#1a0414', glow: 0.35, aim: '#ffd23a' },
};
const YOBI = [      // うしろから くる 敵(空の 場面に 足す)
  (W) => W.behind(5, { y: 7, T: 3 }), (W) => W.behind(3, { y: 3.2, x: -2, T: 3 }), (W) => W.behind(5, { y: 5.4, T: 2.6 }), (W) => W.behind(3, { y: 8.4, x: 2, T: 3 }),
];

export function uraStage(n, d) {
  const B = BOSS[n], ev = [], out = []; if (!B) return null;
  let foot = 0, last = 0; const kuu = [];      // 空の 場面 [はじめ, おわり]
  for (const e of d.events.slice().sort((a, b) => a.t - b.t)) {
    if (e.foot != null) { if (!e.foot) last = e.t; else if (!foot) kuu.push([last, e.t]); foot = e.foot; }
    const q = Object.assign({}, e); if (q.zone) q.zone = 'u_' + q.zone; if (q.mid) q.mid = B.mid; if (q.boss) { q.boss = B.boss; kuu.push([last, e.t]); }
    if (q.t < 1 && q.banner) { q.banner = 'うら だい' + n + 'めん'; q.sub = B.name; } if (q.fork) for (const k of ['a', 'b']) if (q.fork[k] && q.fork[k].zone) q.fork = Object.assign({}, q.fork, { [k]: Object.assign({}, q.fork[k], { zone: 'u_' + q.fork[k].zone }) });
    ev.push(q);
  }
  const tome = d.events.filter((e) => e.mid || e.boss || e.low === true || (e.speed && e.speed > 1)).map((e) => e.t); let i = 0;      // ボスの前と よけるだけの 所には 足さない
  for (const [a, b] of kuu) for (let t = a + 9; t < b - 9; t += 13) if (!tome.some((x) => Math.abs(x - t) < 8) && !(d.no === 1 && t > 118 && t < 144)) out.push({ t, fn: YOBI[i++ % YOBI.length] });
  const th = Object.assign({}, d.theme, NIGHT, { zone0: 'u_' + d.theme.zone0, zones: d.theme.zones.map((z) => 'u_' + z) }); if (d.theme.shell) th.shell = d.theme.shell;
  return Object.assign({}, d, { no: URA_NO + n, ura: true, name: B.name, theme: th, events: ev.concat(out).sort((a, b) => a.t - b.t), rank: B.rank, bgm: 'castle', bossBgm: 'maou', spots: [] });
}
export const URA_MEN = Object.keys(BOSS).map(Number);
