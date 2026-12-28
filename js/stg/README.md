# js/stg/ — 3D シューティング版(ためしばん)

入口は `stg.html`。走る版(`index.html`・`js/*.js`)のファイルは変えず、形や音を import して使っている。

| ファイル | 中身 |
|---|---|
| `cfg.js` | 数字の表(速さ・広さ・むずかしさ・たいれつ・仲間の弾・ロックオン・くるりん・ひっさつ・点) |
| `core.js` | ゲームの「いま」`S`・曲がる世界・カメラ |
| `scene.js` | 景色(空の絵・地面・道・川/溶岩・わきの物・天井つきの場所・速さの線・ただよう光)。`Scene.setTheme(theme)` で 面ごとに ぜんぶ入れかえる |
| `objs.js` | よける物(動く物・穴のあいた かべ・せり上がる物も)・くぐる輪・ひろう物 |
| `enemy.js` | 敵(`DEFS`。明るいふち・光る目・`hard` よろい・`shield` たて)・敵の動き(`BEH`)・敵の弾(`EB`) |
| `player.js` | 入力・隊(`Pl.setParty([...])` で入れかえ・`Pl.has(id)`)・自動連射・ロックオン・くるりん・「わ」のガード・ひっさつ |
| `boss.js` | 中ボス・ボス(`BOSS_DEFS`)と こうげきの部品(`A`)。ボスは にげながら戦う(回りこみ `A.pass`) |
| `stage.js` | 面の表を時間順に読む係・敵の波の部品(`W`) |
| `stages/st01〜10.js` | 1 そうげん / 2 もり / 3 どうくつ / 4 はかば / 5 かざん / 6 こおり / 7 てんくう / 8 やみのもり / 9 しろのまえ / 10 まおうのしろ の表(書き方は `st01.js` の頭に) |
| `hud.js` | 画面の表示・3つから1つ(`REWARDS`)・けっか |
| `auto.js` | 自動プレイ(`#auto`) |
| `main.js` | 起動・1コマの流れ・点・勝ち負け・セーブ |

## 足すとき

- **面**: 近いふんいきの `stages/stNN.js` を写して作り、`stages/index.js` に1行足す(`#stage=N` で試せる)。
  - `theme`: 空の絵 `bg`・絵の中の地平線 `horizon`(下から 0〜1)・霧・光・`ground` / `road` / `river` / `shell`(天井)の色・使う場所 `zones`(先に作っておくので 書き忘れない)・敵の色あい `tint`(もとの色に かける)。書かない物は `scene.js` の `BASE`。
  - `k`: 面ごとの強さ `{ hp, shoot, tt, care }`(敵の体力・撃つ回数・弾が着くまでの時間・ハートの戻りにくさ)。`spots`: ずかんの見せ場3つ `{ t, name, desc }`。
  - `obst` は `rep`(回数)・`every`(間の秒)・`xs`(x を1つずつ)で くり返せる。`o: { … }` は 高さ `y`・大きさ `s` など。
  - 場所を足すとき: `scene.js` の `KINDS`(形)と `ZONES`(わきの物・`strip` 道か川・`shell` 天井・`mood` その場所の光と霧・`air` ただよう光)。
- **敵**: `enemy.js` の `DEFS` に1つ(形は 走る版の `js/enemies.js` の名前を `src` に書く)。新しい動きは `BEH` に1つ。面の表からは `stage.js` の `W`(spiral うずまき / drop 天井から / kozu とびかかり / ghosts 消える / parade 行列 / madou 大きな玉 / popup とび出す / rain 火の玉の雨 など)。
- **ボス**: `boss.js` の `BOSS_DEFS` に1つ(体は 走る版 `js/bosses/*.js` の `build`。使うファイルを 上で import)。`move`(hop / fly / float / walk)・`enter`・`anim`・`weak` と `open`(弱点が 開いているか)・`skin`(かべの色)・`lit`(暗い面で 体を明るく)。わざは `A.` の部品で作る。**どれも前ぶれつき、よけ方は いつも同じ**:
  - 横のかべ `wall h`・はさみ `clap` = 上か下 / たて `wall v`・`snipe`・`dive` = 左右 / 輪 `hole` = まん中 / みどりのわく `lanes`・`curtain`・`half`・`breath` = わくの中 / 丸 `slam`・`punch`・`meteor` = 丸から出る / 風 `gust` = 反対へ / `pass` = 反対がわ→下
  - ほかに `shield`(子分のたて)・`warp`(消えて出る)・`clones`(分身)。`kakusei` に `heal`・`grow` を書くと 第2形態。
- **仲間**: `cfg.js` の `SHOT`(弾)・`TRAIT`(とくぎ)・`ULT_ADD`(ひっさつに足す物)に1つずつ。体は `js/heroes.js` の `buildHero`。マントの色は `player.js` の `CAPE`。
- **よける物**: `objs.js` の `OBST` に1つ(書き方は そのすぐ上)。動く物は `dyn`、穴は `hole`、せり上がる・たおれるは `pose`。手前を ふさぐ大きな物は `zMax` を書く。

- **6面から 足した物**:
  - 景色: 場所(`ZONES`)の `strip: null` と `mood.gy`(地面の高さ)で 地面のない面(7面・9面の橋)。`mood.night` で 星空(6面)。
  - 面の表: `mist: 高さ`(どくの きり。-3 で なし)・`wind: 速さ`(横風)・`lv: [Lv2, 3, 4, 5 になってよい所]`(0〜1 = 中ボスまで、1〜2 = ボスまで)。
  - ボスの わざ: `A.slash`(ななめ)・`A.rollball`(大玉)・`A.bolts`(かみなり)・`A.mist`(きり)。`guard` で 弱点の まわりの 結晶。`forms: [{…}, {…}]` で 第3形態まで。
- **ぶきの Lv** は 面の進みより 早く上がらない(`Stage.wantLv`)。早すぎる ちからの玉は ほうせき(点)に かわる(`objs.js` の `addPick`)。
- **光の 重なり** は `fx.js` の `Fx.room` が 上限をかける(先に描いた 敵・弾・ボスが 優先)。足しすぎて 白く とばない。

## 確かめ

```
~/.local/venvs/ryokoshi/bin/python tools/playtest.py --page stg.html --hash "auto&noinstall" --secs 300 --until-result
```

`#auto`(自動)`&rate=0.3`(へた)`&speed=3`(早回し)`&diff=0〜2` `&at=mid / river / boss / 秒` `&form=tate / yoko / wa`(たいれつを固定)`&stage=2` `&party=allen,leaf,jin,lulu`(隊) `&mute` `&noinstall`。ボスに かかった秒は `__game.S.bossLog`。
終わると `window.__stats.result`・`window.__result`・コンソールの `RESULT {...}` に結果が出る。

セーブは `js/save.js` の `yuusha3d_v1` の中の `stg`(走る版が上書きしても消えないよう、`yuusha3d_stg_v1` にも写しを置く)。

## 手ごたえの決まり(2026-12-28 の直し)

- **隊は 画面の下 3分の1 に小さく**(`cfg.js` の `CAM` と `HERO_S`)。ねらいの輪と敵は その上。「たて」は カメラの方へ一列(画面では重なって小さい)。
- **敵は 大きく・明るいふち**。高さは 地面(プルン・イワコロ・ヨロイムシ)/中空(バサキー)/上空(ハネトリ)。面の表では `W.line`(横一列)`W.column`(たて一列)で「上下に動く」場面を作る。
- **主役は ロックオン**: 自動の弾は弱め。よろい(`hard`)・たて(`shield`)・むれ(`W.swarm`)は ロックオンで。点は 同時の数 倍、当たると 少し時間が止まり「×5!」が出る。
- **ボスは 止まらない**: 川の上を にげ、隊が追いかける(`main.js` の `Stage.hooks.boss`)。
- カメラは 橋の下・木のトンネルで 低くかまえる(`View.lowTo`)。はやい所は 視野が広がり、速さの線が出る。
- **線・輪・印は 足し算で光らせない**: `fx.js` の `opq()`(明るさ → 濃さ)で ふつうに重ねる。光の玉(`glow`)だけ足し算。ボス戦で 弱点のまわりが 白くつぶれるのは この重なりが原因だった。
- **色の約束**: 赤 `RED` = あぶない、緑 `SAFE` = あんぜん。赤と緑は 濃い色のまま使う(うすめると 茶色や白に見える)。
- **たいれつの ちがい**: `cfg.js` の `FORMS.lock` が ロックオンの強さ(たて1.35・よこ1.0・わ0.7)。たて = ボス、よこ = むれ、わ = 弾をけす。
- **はらって くるりん**: 160ミリ秒より短く、画面の幅の 2割より大きく はらった時だけ(ふつうに よけて 指をはなしただけでは 出ない)。
