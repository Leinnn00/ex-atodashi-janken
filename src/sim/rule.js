// 部屋の設定と、人ごとのハンデ。値はすべて小さな整数にして、通信でも保存でもそのまま使う
const lim = (v, a, b, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
// 並び順がそのまま画面の並び順。v: 選べる値の名前、a: 最小
export const RULES = [
  { k: 'l', n: '残機', s: '全員のスタート時の数', a: 1, b: 7, d: 3, f: v => `${v}つ` },
  { k: 'e', n: 'ゲームの終わり', s: 'だれが決まるまで 続けるか', a: 0, b: 1, d: 0, f: v => ["1位が決定", "最下位が決定"][v] },
  { k: 'h', n: 'ミニゲームの手札', s: '自動: 2人3枚・3人2枚・4人1枚', a: 0, b: 4, d: 0, f: v => v ? `${v}枚` : '自動' },
  { k: 'j', n: 'じゃんけんの手札', s: v => ['同じ枚数ずつの山から配る', 'グー・チョキ・パー 1枚ずつ', '1枚ごとに 完全ランダム'][v], a: 0, b: 2, d: 0, f: v => ['山札', '1枚ずつ', 'ランダム'][v] },
  { k: 't', n: '考える時間', s: v => `じゃんけんと説明は ${[12, 20, 34][v]}秒まで`, a: 0, b: 2, d: 1, f: v => ['みじかい', 'ふつう', 'ながい'][v] },
  { k: 'b', n: '後出しボーナス', s: 'カードを出した人の有利', a: 0, b: 1, d: 1, f: v => ['なし', 'あり'][v] },
];
// up: 増えると有利なら1、不利なら-1
export const HANDI = [
  { k: 'l', n: '残機', s: '多いほど 有利', a: -6, b: 6, d: 0, up: 1 },
  { k: 'c', n: 'ミニゲームの手札', s: '多いほど 後出しできる', a: -3, b: 3, d: 0, up: 1, f: v => v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}枚` : '±0' },
  { k: 'b', n: '後出しボーナス', s: 'いつも＝出さなくても付く', a: -1, b: 1, d: 0, up: 1, f: v => ['なし', 'ふつう', 'いつも'][v + 1] },
  { k: 'o', n: '見せる手札', s: 'じゃんけんで相手に見える', a: 0, b: 2, d: 0, up: -1, f: v => v ? `${v}枚` : 'なし' },
];
const norm = L => o => Object.fromEntries(L.map(q => [q.k, lim(o?.[q.k], q.a, q.b, q.d)]));
export const normRule = norm(RULES), normHc = norm(HANDI);
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const LMAX = 9, CMAX = 5;
export const lifeOf = (r, h) => Math.max(1, Math.min(LMAX, r.l + h.l));
export const cardsOf = (r, h, n) => Math.max(0, Math.min(CMAX, (r.h || [0, 0, 3, 2, 1][n] || 1) + h.c));
export const timeOf = r => [.6, 1, 1.7][r.t];
// 一言で表す(部屋の名札用)
export const hcText = (r, h) => HANDI.flatMap(q => h[q.k] === q.d ? [] : [q.k === 'l' ? `残機${lifeOf(r, h)}` : q.k === 'c' ? `手札${q.f(h.c)}` : q.k === 'b' ? `ボーナス${q.f(h.b)}` : `手札${h.o}枚公開`]);
export const hcSide = h => { const s = HANDI.reduce((a, q) => a + Math.sign(h[q.k] - q.d) * q.up, 0); return Math.sign(s); };
