# 章・敵・ボスの手引き(今の形)

1〜10章・うらのせかい・どこまでも まで入っている。章を直す・足すときは ここを見る。
流れ(みち①→門→みち②→中ボス→宝箱→わかれ道→できごと→育つ門→みち③→門→ボス→けっか)は `js/stage.js` が全部の章で同じに回す。

## 0. 今ある章

| 章 | 名前 | しかけ(hazards の kind) | 新しい敵 | 中ボス → ボス | 曲 |
|---|---|---|---|---|---|
| 1 | そうげん | 丸太 `log` | プルン・バサキー・コヅチ | おおプルン → プルンおやぶん | field |
| 2 | もり | たおれる木 `tree` | ハネトリ | バサキーのむれ長 → ジャイアントバサキー | field |
| 3 | どうくつ | 落石 `rock` | ユウレイ・イワコロ(ミーナ加入) | イワコロ大 → イワオトコ | dungeon |
| 4 | はかば | せり上がる墓石 `grave` | キノコン(クリフ加入) | ユウレイ3きょうだい → ゴーストロード | dungeon |
| 5 | かざん | 溶岩の川 `lava`・火の玉 `fireball` | ヨロイムシ | ひのとり → ドラゴ ※ | fire |
| 6 | こおりのどうくつ | すべる床 `icefloor`・つらら `icicle` | マドウシ | ゆきおとこ → アイスゴーレム ※ | fire |
| 7 | てんくう | 細い橋 `bridge`・突風 `gust` | (空の敵が多い) | かみなりぐも → ヘルバード ※ | field |
| 8 | やみのもり | 毒の沼 `swamp`(暗い・光る目) | (キノコンが多い) | やみのマドウシ → ブラックドラゴ ※ | dungeon |
| 9 | しろのまえ | 矢の雨 `arrows`・はね橋 `moat`・大砲 `cannon` | (へいたい) | てつのもんばん → やみのきし ※ | fire |
| 10 | まおうのしろ | 4〜9章の物が全部まじる | (全部) | しにがみコヅチ → まおうゾルガ ※※ | castle / maou |

※ = HP が半分で「○○・かくせい」(色が変わる・1.3倍 速い・わざが1つ増える)。
※※ = HP が無くなると「しんの まおうゾルガ」になって HP が全部もどる。のこり 16% で1回「さいごの あがき」。

## 1. 章のファイル(`js/chapters/chNN.js`)

近い章を写して直すのが早い。足したら `js/chapters/index.js` に2行(import と CHAPTERS)。

```js
export default {
  no: 4, name: 'はかば', sub: 'ひとこと', bgm: 'dungeon',       // bgm = audio/bgm-<名前>.mp3
  bossBgm: 'boss',                                              // 書かなければ 'boss'(10章は 'maou')
  theme: { … },                                                 // 景色(下の 2.)
  tint: { purun: [0.7, 0.6, 0.9] },                             // 敵の色ちがい([赤,緑,青] を掛ける)
  enemyNames: { purun: 'おばけプルン' },                         // 色ちがいの名前(覚え書き。ずかんは ENEMY_INFO を読む)
  mix: [{ purun: 4, yurei: 2 }, { … }, { … }],                  // みち①②③ で出る敵の おもみ
  density: [1.0, 1.15, 1.3],                                    // 出る間の速さ(大きいほど多い)
  hazards: [{ kind: 'grave', gap: [5, 8], roads: [2, 3], hint: 'grave', make: () => [[x, { z: -56 }]] }],   // 章のしかけ(いくつ書いてもよい。出すたびに1つ選ぶ)
  events: [{ road: 1, t: 10, spawn: ['yurei'] }, { road: 1, t: 25, chest: true }, { road: 3, t: 9, fn: (st) => st.group('mimikka') }],
  join: { hero: 'clif', road: 1, t: 18 },                       // 道の途中で仲間になる人
  mid: 'yurei3', boss: 'ghostLord', elite: 'yurei',             // 中ボス・ボス・「きょうてき」で出る敵
  noFork: ['omise'],                                            // この章で出さない わかれ道(なくてよい)
};
```

- 敵の強さは `js/config.js` の `CH_HP_UP`・`CH_DMG_UP`(章ごと。7章より先は `CH_LATE` で ゆるやか)と `ROAD_HP`・`ROAD_COUNT`(みち①②③)で自動で上がる。
- `events` の `spawn: [敵, 形]` の形は プルンだけ: `row`(横一列=よこ が効く)/ `col`(たて一列=たて が効く)/ `vee` / `blob`。
- 敵の「1組の出し方」は `js/stage.js` の `group()`(プルン=群れ、キノコン=動かない2〜3こ、ヨロイムシ=横にならんで歩く、マドウシ=遠くに1〜2体 …)。
- 1回だけ出る案内は `js/stage.js` の `HINTS`。章の `hazards` や `events` に `hint: '名前'` と書くと出る。
- 隊列を切りかえる理由を入れること(横に広い群れ・ヨロイムシ → よこ、細い橋・溶岩の川・転がる物 → たて、弾が多い → くさび)。
- **はじめの みち① は軽めに。** Lv1 から始まるので、うつ敵(ユウレイ・マドウシ)と しかけが重なると 立て直せない。

## 2. 景色(theme)

- `sky` 空の3色 / `fog` [色, 近く, 遠く] / `bg` 空の絵(`img/bg/chNN.jpg`。無くても動く)/ `light` 光 / `road` `ground` 道と地面の色 / `far` 遠くの山。
- `torch: 34` を書くと 暗い章(3・4・8・10章)。隊のまわりだけ明るい。
- `gap: [赤,緑,青]` = 細い橋のまわりの「穴」の色(7章)。
- `props` = 道のわきの物。`{ kind, n: 数, near・far: 道からの距離, s: [小,大], c: [色…], glow: 光の色 }`。1種類 = 描画1回なので 6〜7種類まで。
  - 今ある物(`js/world.js` の `PROPS`): tree pine bigtree bush rock flower fence mushroom stump windmill / stalagmite crystal torch wallrock / grave deadtree lantern ironfence / lavarock volcano vent / icespike icewall snowmound / cloud column floatisle / darktree eyes / castlewall tower banner cannonprop brazier darkpillar
  - 道をまたぐ物は 名前を `arch〜` に(archWood archBranch archRock archGate archColumn)。`every: 65` で間かく。近づくと自動で高くのびて、上の表示に かぶらない。
- うらのせかい では `world.js` の `uraTheme()` が どの章も 赤い霧・灰色の地面に ぬりかえる(章のファイルは そのまま)。

## 3. 敵(`js/enemies.js`・数字は `js/config.js` の `ENEMIES`)

`defEnemy('名前', { name, color, max, fly, geo, init, update, draw, contact })` を書き、`ENEMY_INFO` に1行(ずかん用: `name`・`color`・`text`・`iro` 色ちがいの名前・`ura` うらの名前と色)。

| 敵 | うごき | 向いている隊列 |
|---|---|---|
| プルン | 群れで前から | よこ(横一列のとき) |
| バサキー | 飛んで急降下 | くさび |
| コヅチ | 走ってきて 赤い丸に ふりおろす | よける |
| ユウレイ | 消えたり出たり。3方向の弾 | くさび・よける |
| ハネトリ | 道を横切って はねを落とす | よける |
| イワコロ | まっすぐ転がる | たて |
| ミミッカ | 宝箱のふり | — |
| キノコン | 動かない。近づくと ほうしの輪(赤い丸) | あいだを ぬける |
| ヨロイムシ | 歩いてくる。**正面からは ダメージ 0.3倍**(`SHELL`)。横から・つらぬき・じゅもん は そのまま | よこ |
| マドウシ | 遠くで止まって 大きい玉を ためて撃つ | 先に たおす |

- たおすと `Save.see('enemy', id)`(うらでは `ura_<id>` も)。ボスは たおした時に main.js が `Save.see('enemy', ボスの id)`。

## 4. しかけ(`js/hazards.js` の `HAZARDS`)

`{ make() 形, init(h,o), update(h,dt) → false で消える, draw(h,batch), danger(h,S,depth) }`。
`danger` は 自動プレイ用で「いま よけるべき左右の はんい」を返す(`{ bad: [[x0,x1]], form: 'tate', soft }`)。

- 空から落ちる物(`faller()`): rock / fireball / icicle / cannon。赤い丸に落ちる。`{ z, r, dmg, t }`
- 地面の あぶない所(`pool()`): lava / swamp。`{ z, hw, hd, dmg, life }`。同じ人には 1.1秒に1回まで。
- 道が細くなる(`bridge()`): bridge / moat。`{ z, hw, hd }`。はみ出すと ダメージ1回。
- grave(せり上がる)/ icefloor(すべる。`G.slip`)/ gust(流される。`G.wind`)/ arrows(たての帯)/ log / tree

## 5. ボス(`js/bosses/*.js`)

`defBoss('id', {…})` を書いて、`js/bosses/index.js` に import 1行と `BOSS_INFO` に1行(`{ name, ch, mid, text }`)。HP は `config.js` の `BOSS_HP`。
体は `js/bosses/parts.js` の ひな型を 色ちがいで使い回せる(ghost / bird / dragon / golem / yeti / cloud / mage / knight / bigKozuchi)。うで・はね は2つずつ。

```js
defBoss('drago', {
  name: 'ドラゴ', r: 2.6, color: '#ff7a4a', numY: 7.0,      // mid: true で中ボス、y0 で浮く、scale で大きさ
  build: (mat) => dragon(mat, { body: '#d8482a', … }),
  anim: dragonAnim,
  weakAt: (b) => [b.x, b.y + 3.4, b.z + 2.6],                 // じゃくてん の場所
  attacks: [ function* (b) { …; yield 秒; } , … ],            // じゅんばんに出す
  big: function* (b) { … },                                   // 3回に1回の大わざ。このあと 3秒 じゃくてん(ダメージ2倍)
  kakusei: { at: 0.5, color: '#ffb070', attack: function* (b) { … } },   // 第2形態。attacks を書くと わざを 入れかえる。heal: 1 で HP が もどる
  agaki: { at: 0.16, attack: function* (b) { … } },           // さいごの あがき(まおうだけ)
});
```

わざの部品(`B.〜`。どれも **赤い予告が先に出る**):

| 部品 | 中身 | よけ方 |
|---|---|---|
| `fan` `spray` | おうぎ・きまった向きの弾 | すきまへ |
| `wall(b, すきまx, はば, 速さ)` | 道いっぱいの弾の壁 | たて で すきまへ |
| `circle` `rect` `half(左右)` | 丸・四角・道の半分 | 外へ |
| `beam(x)` `snipe()` | たての光線。snipe は 撃つ 0.36秒前まで 追いかける | 動きつづける |
| `trident()` | 先頭と その左右を 3本の光線で ねらう(みつまた) | 光線の あいだ に 小さく よける |
| `lanes([あける列])` | 道を4列に分けて、あける列を えらぶ | あいている列へ(たて) |
| `quake(すきまx, …)` | 横の帯が 奥から手前へ | すきまへ(たて) |
| `rain(kind, 数)` | 空から落ちる物 | 赤い丸の外へ |
| `pool(kind, …)` `gust(向き)` `slip(秒)` | 沼・溶岩 / 突風 / すべる床 | — |
| `charge(b, はば)` `warp(b, x)` `leap` `moveTo` `summon` `say` `weak` | とっしん・消えて出る・とぶ・うごく・子分・ひとこと・じゃくてん | — |

- こうげきは「よける」か「隊列を切りかえる」理由になる物に。ダメージは 弾 10〜12・予告 14〜24(章の倍率が自動で掛かる)。
- ボスへの大ダメージは `BOSS_CAP` で ならす(1秒に 最大HP の 3%・中ボス 6% まで。こえた分は 0.35倍)。ボス戦が 30〜60秒に おさまるようにするため。

## 6. うらのせかい・どこまでも

画面の係(`js/main.js`)が `Game.start(n, { ura, endless })` で `G.ura`・`G.endless` を入れる(確かめ: `#play&ch=3&ura` / `#play&endless`)。

- **うら**(`CONFIG.URA`): 敵の HP 1.7倍・こうげき 1.3倍・数 1.2倍・速さ 1.15倍、ボス HP 1.5倍、MP 上限 +20、赤い霧、敵の色と名前が変わる(`ENEMY_INFO[id].ura`、ボスは「うら・○○」)。
- **どこまでも**(`CONFIG.ENDLESS`): 1章の景色から始まり、ボスを たおすたびに 次の章の景色・敵・ボスへ(10章の次は1章)。みち は 26秒と短い。国を1つ こえるごとに 敵の HP +50%・こうげき +16%・数 +4%・ボス HP +35%。力とレベルは持ちこし。進んだ距離は `G.endlessDist`(m)、こえた国の数は `G.endlessLoop`。全滅で終わり。仲間の加入は無い。

## 7. 確かめ方(音は鳴らない・画面はつかない)

```sh
~/.local/venvs/ryokoshi/bin/python tools/playtest.py --hash "play&ch=5&auto&noinstall&speed=3&rate=0.6" --secs 170 --until-result
```

- `rate` = 自動プレイの上手さ(0.6 = ふつう、0.3 = へた)。`speed=3` で3倍速。`at=boss&lv=7` で ボスから(Lv7 ぶん えらんでから)。`at=mid` で中ボス。
- 結果の `tl` は「場面:始まった秒:受けた回数:与えたダメージ」。
- 何に やられたか: `--eval "JSON.stringify(window.__game.G.hitBy)"`(`swamp: 24`、`たま:yurei: 4`、`よこく:boss: 3` のように出る)。
- 写真: `--at 8 --names boss5 --size 375x667`(`_check/pt-boss5.jpg`)。
- 目安: 375x667 で 50fps 以上・draw call 200 以下。rate 0.6 で 1章 3〜5分・ボス戦 30〜60秒。
