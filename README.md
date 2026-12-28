# ゆうしゃの たいれつ

勇者の隊列が、奥へ奥へと**前に走る 3D アクション**です。
指1本で左右によけて、門を選び、レベルアップの3択で育て、じゅもんと ひっさつで ボスをたおします。
1章は 3〜5分。10の章の先に まおうゾルガ が待っています。

**完全無料・広告なし・課金なし・登録なし。** スマホを縦に持って、開けばすぐ遊べます。

- あそぶ(LINE に貼るのは この住所だけ): **https://roguepink.github.io/dorakue/**
- むかしの 2D 版(縦スクロールのシューティング)も `classic/` に残してあり、タイトルの「むかしの版で あそぶ」から遊べます
- 絵(タイトル・背景・アイコン)と音楽は AI で作成しています。効果音は その場で合成しています

## 遊び方

| すること | スマホ | PC |
|---|---|---|
| 左右に動く | 画面のどこでも 指を置いて左右になぞる | ← → / A D |
| こうげき | 全部自動 | 同じ |
| じゅもん | 右下の「じゅもん」→ えらぶ(開いている間は 時間がゆっくり) | X → 数字キー |
| ひっさつ | 右下の「ひっさつ」(ゲージ満タンで光る) | スペース |
| たいれつ(隊列の形) | 左下の「たいれつ」を押すたびに切りかわる | C(1・2・3 でも) |
| 中断 | 右上の II(いまの ちから が見える) | P / Esc |

- **たいれつ**は3つ。たて=細くて前に強い / よこ=広く当たる / くさび=先頭が守る。
- **門**をくぐると強くなります(青=とく・赤=そん・紫=のろい・緑=撃つほど育つ)。
- 光を集めるとレベルアップ。**3択**から力を1つ。2つの力を Lv3 にすると **がったいわざ** に化けます。
- 仲間が倒れると **ひつぎ** になって後ろをついてきます。やどや・門・じゅもんで生き返ります。全員が倒れたら負け。
- 章の途中で ガルド(2章)・ミーナ(3章)・クリフ(4章)が仲間に。5〜8章をクリアすると リーフ・ジン・ルル・ドラコ が むら に来ます。

## むら

章の外のメニューです。たき火のまわりに、いまの隊がいます。

| ばしょ | できること |
|---|---|
| ぼうけんに でる | 章をえらぶ・むずかしさ(やさしい/ふつう/むずかしい)。10章クリア後は「うらのせかい」と「どこまでも」 |
| かじや | G で ずっと残る強化(ひかえめ。きたえなくても最後まで遊べます) |
| へんせい | つれていく仲間(6人まで・アレンは先頭)と、アレンの最初のぶき |
| ずかん | まもの・ちから・がったいわざ・じゅもん・なかま。見つけると埋まる |
| きろく | 章ごとのメダル3つ(クリア/だれも倒れない/「むずかしい」で)・コンボ・倒した数・どこまでもの最高きょり |
| せってい | おんがく・こうかおん・ゆれ・たすけ・字を大きく・がしつ・セーブを消す |

メダルは おまけです(先へ進む条件ではありません)。「どこまでも」の結果は、画像にして送れます。

## 作り

ライブラリは three.js(`vendor/` に同こん)だけ。ビルドなし・importmap なしの ES modules です。

```
index.html            画面の土台・代わりの画面(3D が動かない機種用)・はじめの画面(install.js)の設定
css/game.css          見た目(紺色の窓+金のふち)
js/main.js            入口。画面の切りかえ・1コマの流れ・勝ち負け・セーブ
js/config.js          数字は ぜんぶここ(バランス調整)
js/engine.js          three の用意・カメラ・画面の大きさ(横長は まん中に縦長で)
js/stage.js           1章の流れ(みち・門・中ボス・わかれ道・ボス)
js/chapters/chNN.js   章ごとの設定(敵の出し方・しかけ・色)
js/bosses/*.js        ボス
js/heroes.js party.js formation.js   仲間の体と攻撃・隊・たいれつ
js/enemies.js bullets.js hazards.js pickups.js gates.js skills.js spells.js ultimate.js
js/ui.js              あそんでいる間の表示・札・中断・けっか
js/mura.js            むら のメニュー(かじや・へんせい・ずかん・きろく・せってい)
js/murascene.js       むら の 3D(たき火を かこむ隊)
js/zukan.js share.js  ずかん の中身 / けっかの札を画像にして送る
js/audio.js sfx.js    BGM(audio/bgm-*.mp3)と 効果音(Web Audio で合成)
sw.js                 電波がなくても遊べるようにする(要る物だけ先に覚え、音楽と絵は開いたときに覚える)
classic/index.html    むかしの 2D 版
docs/SPEC.md          設計書 / docs/chousa.md 調査 / docs/chapter-guide.md 章の足し方
```

- セーブは端末の中(localStorage `yuusha3d_v1`)。むかしの版のセーブとは別です。外へは何も送りません。
- 3D が動かない古い機種(iOS 16.4 より前 など)は、代わりの画面から むかしの 2D 版で遊べます。
- 絵・音楽を入れかえたら、`sw.js` の `VERSION` を1つ上げます。

## 確かめ方

画面も音も出さずに、Mac の Chrome で自動で遊ばせて、写真・エラー・fps を集めます。

```bash
# 1章を自動で最後まで(4倍速)
~/.local/venvs/ryokoshi/bin/python tools/playtest.py --hash "play&ch=1&auto&noinstall&speed=4" --secs 120 --until-result
# タイトル / むら(窓も開く)
~/.local/venvs/ryokoshi/bin/python tools/playtest.py --hash "noinstall" --secs 6 --at 3 --names title
~/.local/venvs/ryokoshi/bin/python tools/playtest.py --hash "noinstall&mura=kajiya" --secs 6 --at 3 --names kajiya
# iPhone・Android で開けるか
python3 ~/.claude/skills/iphone-check/check.py . --paths '/,/?a=1#noinstall'
```

アドレスの `#` に付ける確かめ用の合図: `play` `ch=3` `auto` `rate=0.6` `speed=4` `diff=0〜2` `party=4` `unlock` `ura` `endless` `at=boss` `lv=6` `mura` `mura=zukan` `noinstall` `mute` `fallback`

## 公開

`main` に入れると GitHub Pages が自動で公開します(`.github/workflows/pages.yml`)。変更は作業の枝 → プルリクエスト → `main`。

つくった ひと: NOBU
