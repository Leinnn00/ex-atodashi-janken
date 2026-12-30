# EX後出しじゃんけんSP

2〜4人用のオンライン対戦パーティゲーム(Three.js、HTML 1枚)。

遊ぶ: https://leinnn00.github.io/ex-atodashi-janken/ (PCのChromeかEdge)

部屋を作った人の合言葉を伝えると、2〜4人で対戦できます。部屋の「ルール・ハンデ」で、残機の数や人ごとのハンデを変えられます。

- `index.html` … 完成品。これ1つで動く
- `src/sim/` … ルールとミニゲームの計算(画面と切り離してある)
  - `match.js` 試合の進行 / `rule.js` 部屋のルールと人ごとのハンデ / `mg/*.js` ミニゲーム15種 / `mg/index.js` 名前・説明文の一覧
- `src/view/` … 見た目 / `src/net/` … 通信 / `src/audio/` … 音(すべて合成)
- `src/touch.js` … スマホの操作(ミニゲームごとのボタン)・全画面・横向きの案内 / `manifest.webmanifest`・`icon-*.png` … ホーム画面に置いたとき用
- `tools/` … モデル(`chars.py`)、ロゴ(`logo.py`)、フォント(`fonts.py`)、カードの絵(`art.mjs`)を作る道具
- `test/` … ルール検証(`match.mjs`)、有利さの計測(`balance.mjs`)、実力が勝敗に出るかの計測(`skill.mjs`)、通信試験(`net.mjs`)、ローマ字の判定(`romaji.mjs`)、文字入力と通信(`type.mjs`)、スマホの操作(`touch.mjs`、見え方を撮るのは `phone.mjs`)、ミニゲーム一覧と選択(`list.mjs`・`room.mjs`)、ルールとハンデ(`rule.mjs`、でたらめな設定での検証と勝率は `handi.mjs`)、ある瞬間を撮る(`when.mjs`)、壊れた画素の検査(`nan.mjs`)など

## 作り直す
    npm install
    node tools/build.mjs        # src から index.html を作る

文字やロゴを変えたときは、先に `sh tools/get-fonts.sh` でフォントを取得し、
`python3 tools/fonts.py`(使っている文字だけ抜き出す)と `python3 tools/logo.py` を実行してからビルドします。

## ミニゲームを足す
1. `src/sim/mg/` に `init / step / bot` を持つファイルを作る
2. `src/sim/mg/index.js` に登録し、説明文を書く
3. `src/touch.js` の `PAD` に スマホ用のボタンを書く。`src/view/mgviews.js` に `define('名前', { build, begin, frame, event })` を足す
4. `tools/art.mjs` に撮り方を足して `node tools/art.mjs 名前` でカードの絵を作る(一覧画面にも自動で並ぶ)
5. `node test/balance.mjs 2000 名前` で発動者の勝ちやすさを測る

フォント: Dela Gothic One / M PLUS Rounded 1c (SIL Open Font License)
