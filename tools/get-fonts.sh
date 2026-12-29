#!/bin/sh
# ロゴと画面の文字に使うフォント(SIL Open Font License)を取得する
mkdir -p tools/ttf
B=https://raw.githubusercontent.com/google/fonts/main/ofl
curl -fsSL -o tools/ttf/DelaGothicOne-Regular.ttf $B/delagothicone/DelaGothicOne-Regular.ttf
curl -fsSL -o tools/ttf/MPLUSRounded1c-ExtraBold.ttf $B/mplusrounded1c/MPLUSRounded1c-ExtraBold.ttf
