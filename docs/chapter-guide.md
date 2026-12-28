# 章の足し方(4〜10章を作る人へ)

1章ぶんは **`js/chapters/chNN.js` を1つ足して、`js/chapters/index.js` に2行足す**だけ。
流れ(みち①→門→みち②→中ボス→宝箱→わかれ道→できごと→育つ門→みち③→門→ボス→けっか)は `js/stage.js` が全部の章で同じに回す。

## 1. 章のファイル

`js/chapters/ch03.js` を写して直すのが早い。

```js
export default {
  no: 4, name: 'はかば', sub: 'ひとこと', bgm: 'dungeon',       // bgm = audio/bgm-<名前>.mp3
  bossBgm: 'boss',                                              // 書かなければ 'boss'(10章は 'maou')
  theme: { … },                                                 // 景色(下の 2.)
  tint: { purun: [0.7, 0.6, 0.9] },                             // 敵の色ちがい([赤,緑,青] を掛ける)
  mix: [{ purun: 4, yurei: 2 }, { … }, { … }],                  // みち①②③ で出る敵の おもみ
  density: [1.1, 1.2, 1.35],                                    // 出る間の速さ(大きいほど多い)
  hazards: [{ kind: 'rock', gap: [5, 8], roads: [2, 3], hint: 'tate', make: () => [[x, { … }]] }],   // 章のしかけ
  events: [{ road: 1, t: 10, spawn: ['yurei'] }, { road: 1, t: 25, chest: true }, { road: 3, t: 9, fn: (st) => st.group('mimikka') }],
  join: { hero: 'clif', road: 2, t: 9 },                        // 道の途中で仲間になる人(みち②の 9秒め)
  mid: 'iwakoroDai', boss: 'iwaOtoko', elite: 'yurei',          // 中ボス・ボス・「きょうてき」で出る敵
  noFork: ['omise'],                                            // この章で出さない わかれ道(なくてよい)
};
```

- 敵の強さは `js/config.js` の `CH_HP_UP`・`CH_DMG_UP`(章ごと)と `ROAD_HP`・`ROAD_COUNT`(みち①②③)で自動で上がる。
- `events` の `spawn: [敵, 形]` の形は プルンだけ: `row`(横一列=よこ が効く)/ `col`(たて一列=たて が効く)/ `vee` / `blob`。
- 隊列を切りかえる理由を、敵の出し方に入れること(横に広い群れ → よこ、細いすきま・転がる物 → たて、弾が多い → くさび)。

## 2. 景色(theme)

`sky`(上・中・地平の色)/ `bg`(空の絵 `img/bg/chNN.jpg`。無ければ色だけ)/ `fog`(色・近く・遠く)/ `light` /
`road`・`ground`(色3つ)/ `far`(遠くの山)/ `torch`(暗い章で隊のまわりを照らす強さ)/ `stars` / `clouds` /
`props`(わきを流れる物): `{ kind, n, near, far, s:[小,大], c:[色…], glow, glowY, glowS }`。
`kind` は `js/world.js` の `PROPS`(tree / pine / bigtree / bush / rock / flower / fence / mushroom / stalagmite / crystal / torch / wallrock / windmill / stump / archWood / archBranch / archRock)。
新しい物は `PROPS` に1行足す(`P(形, 色, {p,r,s})` を `merge([...])`)。`arch〜` は道をまたぐ物で、`every: 43` の間隔で出る。
**props 1種類 = 描画1回。** 1章 10種類くらいまでに(draw call 200 以下の決まり。今は 25〜45)。

## 3. 敵を足す

`js/enemies.js` の `defEnemy('名前', { name, color, max, fly, geo, init, update, draw, contact })` を1つ足し、
`js/config.js` の `ENEMIES` に数字(hp・speed・dmg・xp・gold・r)を足す。
- `update(e, dt)` の中で `advance(e, dt)`(道といっしょに流れて近づく)と `seek(e, dt, 速さ)`(隊へ寄る)を使う。
- 撃つ敵は `EBullets.aim(…)`、地面の予告つきの攻撃は `Zones.add({ shape:'circle', x, z, r, t, dmg, ground:true })`。
- 出し方は `js/stage.js` の `group(type, form)` に1行足す(書かなければ 1体ずつ)。
- まだ無い敵: キノコン(毒)・ヨロイムシ(正面が固い)・マドウシ(撃つ)など。設計書 5章。

## 4. しかけを足す

`js/hazards.js` の `HAZARDS` に `{ make, init(h,o), update(h,dt)→続くなら true, draw(h, batch) }` を足す。
今あるのは `log`(転がる丸太)・`tree`(倒れる木)・`rock`(落石)。当たり判定は `touchBar(h, dmg)` か `Zones.add`。

## 5. ボスを足す

`js/bosses/` に1ファイル作り、`defBoss('名前', {…})` を書いて、`js/bosses/index.js` で import する。HP は `config.js` の `BOSS_HP`。

```js
defBoss('hakaMori', {
  name: 'はかもり', r: 2.0, color: '#b0a0ff', numY: 5, mid: false,
  build: (mat) => ({ group }),                    // three.js の Group を返す(mat を使うと 当たった時に光る)
  anim(b, dt) { … },                              // 毎コマの動き
  weakAt: (b) => [x, y, z],                       // 弱点が光る場所
  attacks: [ function* (b) { B.fan(b, 5, 1.0, 8); yield 0.8; }, … ],   // 順番に くり返す。yield 秒 = 待つ
  big: function* (b) { … },                       // 大わざ。終わると じゃくてん(ダメージ2倍)が 3秒
  afterWeak: function* (b) { … },
  kakusei: { at: 0.5, color: '#ff9a9a', attack: function* (b) { … } },   // HP が半分で かくせい(速くなる・わざが増える)
});
```

わざの部品 `B`(`js/bosses/base.js`): `fan`(扇の弾)/ `wall`(すきまのある弾の壁)/ `circle`・`rect`(赤い予告)/ `rock`(落石)/ `summon`(子分)/ `leap`(とぶ)/ `moveTo` / `weak` / `warn`。
**予告は 1秒前後。** 大わざの あとに必ず弱点の時間を作る(よける → なぐる の くり返しが気持ちいい)。

## 6. 仲間・じゅもん

- 仲間 8人の体と こうげきは `js/heroes.js` に入っている(リーフ・ジン・ルル・ドラコ の こうげきは かんたん版)。章の `join` に書けば加入する。
- じゅもんは `js/spells.js` の `SPELLS` に全部ある。`minCh` の章まで進むと使える(`#allspells` で全部)。

## 7. 確かめ方(音は鳴らない・画面はつかない)

```
~/.local/venvs/ryokoshi/bin/python tools/playtest.py --hash "play&ch=4&auto&noinstall&speed=4" --secs 170 --until-result
~/.local/venvs/ryokoshi/bin/python tools/playtest.py --hash "play&ch=4&auto&noinstall&at=boss&lv=6&party=4" --secs 16 --at 9,15 --names a,b
```

- `auto` 自動で遊ぶ / `rate=0.6` 上手さ / `speed=4` 早回し / `at=boss` とちゅうから(road1・gate・road2・mid・fork・grow・road3・gate2・boss)/ `lv=6` レベルアップ6回ぶん / `party=4` 4人 / `unlock` / `allspells`
- `RESULT` の `tl` は「場面:始まった秒:それまでに受けた回数:与えたダメージ」。中ボス 15〜25秒・ボス 35〜50秒が目安。
- 写真は `_check/` に(Git に入らない)。枚数は少なく。
