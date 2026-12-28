# js/stg/ — 3D シューティング版(ためしばん)

入口は `stg.html`。走る版(`index.html`・`js/*.js`)のファイルは変えず、形や音を import して使っている。

| ファイル | 中身 |
|---|---|
| `cfg.js` | 数字の表(速さ・広さ・むずかしさ・たいれつ・仲間の弾・ロックオン・くるりん・ひっさつ・点) |
| `core.js` | ゲームの「いま」`S`・曲がる世界・カメラ |
| `scene.js` | 景色(空の絵・地面・道・川・わきの物・速さの線)。ボス戦の間も 川は流れつづける |
| `objs.js` | よける物(木・風車・石の橋・丸太・岩)・くぐる輪・ひろう物 |
| `enemy.js` | 敵(`DEFS`。明るいふち・光る目・`hard` よろい・`shield` たて)・敵の動き(`BEH`)・敵の弾(`EB`) |
| `player.js` | 入力・隊・自動連射・ロックオン・くるりん・「わ」のガード・ひっさつ |
| `boss.js` | 中ボス・ボス(`BOSS_DEFS`)と こうげきの部品(`A`)。ボスは にげながら戦う(回りこみ `A.pass`) |
| `stage.js` | 面の表を時間順に読む係・敵の波の部品(`W`) |
| `stages/st01.js` | 1面「そうげん」の表(書き方は このファイルの頭に) |
| `hud.js` | 画面の表示・3つから1つ(`REWARDS`)・けっか |
| `auto.js` | 自動プレイ(`#auto`) |
| `main.js` | 起動・1コマの流れ・点・勝ち負け・セーブ |

## 足すとき

- **面**: `stages/st01.js` を写して `stages/st02.js` を作り、`stages/index.js` に1行足す(`#stage=2` で その面から試せる)。景色の種類は `scene.js` の `KINDS`(形)と `ZONES`(場所)。
- **敵**: `enemy.js` の `DEFS` に1つ(形は 走る版の `js/enemies.js` の名前を `src` に書く)。新しい動きは `BEH` に1つ。面の表からは `stage.js` の `W`(波の部品)で出す。
- **ボス**: `boss.js` の `BOSS_DEFS` に1つ(体は 走る版 `js/bosses/*.js` の `build`)。こうげきは `function*` で書き、`A.fan / A.wall / A.hole / A.slam / A.pass / A.summon`(どれも前ぶれつき。よけ方は 横のかべ=上か下・たてのかべ=左右・なみの輪=まん中をくぐる・回りこみ=反対がわ→下)を組み合わせる。
- **仲間**: `cfg.js` の `SHOT` に弾を書き、`player.js` の `PARTY` に名前を足す(体は `js/heroes.js` の `buildHero`)。
- **よける物**: `objs.js` の `OBST` に1つ(形 `geo` と、当たる四角 `rects`)。

## 確かめ

```
~/.local/venvs/ryokoshi/bin/python tools/playtest.py --page stg.html --hash "auto&noinstall" --secs 300 --until-result
```

`#auto`(自動)`&rate=0.3`(へた)`&speed=3`(早回し)`&diff=0〜2` `&at=mid / river / boss / 秒` `&form=tate / yoko / wa`(たいれつを固定)`&mute` `&noinstall`。
終わると `window.__stats.result`・`window.__result`・コンソールの `RESULT {...}` に結果が出る。

セーブは `js/save.js` の `yuusha3d_v1` の中の `stg`(走る版が上書きしても消えないよう、`yuusha3d_stg_v1` にも写しを置く)。

## 手ごたえの決まり(2026-12-28 の直し)

- **隊は 画面の下 3分の1 に小さく**(`cfg.js` の `CAM` と `HERO_S`)。ねらいの輪と敵は その上。「たて」は カメラの方へ一列(画面では重なって小さい)。
- **敵は 大きく・明るいふち**。高さは 地面(プルン・イワコロ・ヨロイムシ)/中空(バサキー)/上空(ハネトリ)。面の表では `W.line`(横一列)`W.column`(たて一列)で「上下に動く」場面を作る。
- **主役は ロックオン**: 自動の弾は弱め。よろい(`hard`)・たて(`shield`)・むれ(`W.swarm`)は ロックオンで。点は 同時の数 倍、当たると 少し時間が止まり「×5!」が出る。
- **ボスは 止まらない**: 川の上を にげ、隊が追いかける(`main.js` の `Stage.hooks.boss`)。
- カメラは 橋の下・木のトンネルで 低くかまえる(`View.lowTo`)。はやい所は 視野が広がり、速さの線が出る。
