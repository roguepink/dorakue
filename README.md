# ゆうしゃの たいれつ

勇者の隊が「そらとぶ マント」で空を飛ぶ、**3D シューティング**です。
指1本で上下左右に動き、奥から来る敵を ねらい、弾やしかけを すれすれで くぐり抜けます。
10の面の先に まおうゾルガ が待っています。1面は 4分ほど。

**完全無料・広告なし・課金なし・登録なし。** スマホを縦に持って、開けばすぐ遊べます。

- あそぶ(LINE に貼るのは この住所だけ): **https://roguepink.github.io/dorakue/**
- おまけ: 「むかしの 2D ばん」(`classic/`)。むら →「せってい」から遊べます(走る場面は 本編に入りました)
- 絵(タイトル・背景・アイコン)と音楽は AI で作成しています。効果音は その場で合成しています

## 遊び方

| すること | スマホ | PC |
|---|---|---|
| うごく | 画面のどこでも 指をすべらせる(指と同じだけ動く) | やじるし / WASD |
| こうげき | 自動 | 同じ |
| ロックオン | ねらいを敵に重ねて、指をはなす。まとめて当てるほど高得点 | 同じ(いっぱいになると自動) |
| くるりん | すばやく横にはらう。すっと よこへ よける | X |
| バリア | 右下のボタン。何度も押せる。弾をはねかえす。ゲージがいっぱいで金色 →「キラキラ!」(敵がコインになる) | X |
| ひっさつ | まん中のボタン(たまると光る) | スペース |
| たいれつ | 左下のボタン。たて=ボスに強い / よこ=広く当たる / わ=守る | C |
| 中断 | 右上の II | P / Esc |

### 見分けの 約束(全部の面で 同じ)

| 見た目 | 意味 |
|---|---|
| 赤い とげとげ(まん中が黒い) | 敵の こうげき。よける・バリアで はじく |
| みどりの泡(光の柱と キラキラ つき) | アイテム。とる(ちからの玉・ほうせき・ハート) |
| 金の輪 | くぐると 点 |
| かどの形の 照準(みずいろ) | 自分の ねらい |
| うしろが 赤く光る 生き物 | 敵 |

赤 = あぶない / みどり = とる・安全 / 金 = ごほうび / みずいろ = 自分。面の はじめ(はじめの数回)と ちゅうだんの画面に、小さな 案内が 出ます。

- 面の途中で わかれ道・中ボス・「3つから1つ」のごほうび、最後にボス。けっかは ランク(S・A・B・C)とメダル3つ。
- **むら**: かじや(G で ずっと残る強化)・へんせい・ずかん・きろく・せってい。
- 3・5・7・8面をクリアすると、リーフ・ジン・ルル・ドラコが仲間に。10面クリアで「ぜんめん とおし」「ボスラッシュ」。

## 作り

ライブラリは three.js(`vendor/` に同こん)だけ。ビルドなし・importmap なしの ES modules です。

```
index.html            シューティング版の画面・代わりの画面(3D が動かない機種用)・はじめの画面(install.js)の設定
css/stg.css           見た目
js/stg/               シューティング版の中身(足し方は js/stg/README.md)
js/bosses/ heroes.js geo.js engine.js audio.js sfx.js save.js util.js など   2つの版で いっしょに使う物
hashiru.html          前の 走る版(入り口は 外してある)(css/game.css・js/*.js・js/chapters/)
classic/index.html    むかしの 2D 版
sw.js                 電波がなくても遊べるようにする(要る物だけ先に覚え、音楽と絵は開いたときに覚える)
docs/SPEC-shooter.md  設計書(シューティング) / docs/SPEC.md・chapter-guide.md 走る版
```

- セーブは端末の中(localStorage `yuusha3d_v1`)。むかしの版のセーブとは別です。外へは何も送りません。
- 3D が動かない古い機種(iOS 16.4 より前 など)は、代わりの画面から むかしの 2D 版で遊べます。
- 絵・音楽を入れかえたら、`sw.js` の `VERSION` を1つ上げます。

## 確かめ方

画面も音も出さずに、Mac の Chrome で自動で遊ばせて、写真・エラー・fps を集めます。

```bash
# 1面を自動で最後まで(3倍速)
~/.local/venvs/ryokoshi/bin/python tools/playtest.py --hash "auto&noinstall&mute&stage=1&rate=0.6&speed=3" --secs 115 --until-result
# むら
~/.local/venvs/ryokoshi/bin/python tools/playtest.py --hash "noinstall&mute&mura" --secs 6 --at 3 --names mura
# iPhone・Android で開けるか
python3 ~/.claude/skills/iphone-check/check.py . --paths '/,/?a=1#noinstall&mute,/?a=2#noinstall&mute&mura,/?a=3#noinstall&mute&play'
```

アドレスの `#` に付ける確かめ用の合図: `stage=3` `auto` `play` `rate=0.6` `speed=3` `diff=0〜2` `form=tate` `party=allen,leaf,jin,lulu` `at=mid / boss / 秒` `mura` `unlock` `noinstall` `mute` `fallback` `sw`

## 公開

`main` に入れると GitHub Pages が自動で公開します(`.github/workflows/pages.yml`)。変更は作業の枝 → プルリクエスト → `main`。

つくった ひと: NOBU
