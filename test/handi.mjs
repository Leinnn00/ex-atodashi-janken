// 極端な設定でも進行が壊れないか、ハンデが勝率にどれだけ効くか: node test/handi.mjs
import { IDS } from '../src/sim/mg/index.js'; import { newMatch, matchStep, alive } from '../src/sim/match.js'; import { RULES, HANDI, normRule, normHc, cardsOf, lifeOf } from '../src/sim/rule.js';
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), rnd = L => Object.fromEntries(L.map(q => [q.k, R(q.a, q.b)])); let bad = 0, T = []; const say = (c, ...m) => { if (c) return; bad++; console.log('NG', ...m); };
say(JSON.stringify(normRule({ l: 99, h: 'x', t: null, b: -4 })) === '{"l":7,"e":0,"h":0,"j":0,"t":0,"b":0}', '変な値', JSON.stringify(normRule({ l: 99, h: 'x', t: null, b: -4 }))); say(normHc(undefined).l === 0 && normHc('abc').o === 0, '空');
for (let g = 0; g < 240; g++) {
  const n = 2 + g % 3, rule = rnd(RULES), H = Array.from({ length: n }, () => rnd(HANDI)), ids = IDS.filter(() => Math.random() < .5), S = newMatch(g * 77 + 1, H.map((hc, i) => ({ name: 'P' + i, ch: i, bot: 1, hc })), { rule, ids: g % 5 ? ids : [IDS[g % 12]] }), bm = {}; let last = '';
  say(S.P.every((p, i) => p.life === lifeOf(rule, H[i]) && p.life > 0), '残機', g);
  while (S.ph !== 'over' && S.t < 60 * 60 * 200) {
    const L0 = S.P.map(p => p.life); matchStep(S, [], bm); if (S.ph !== last) {
      if (S.ph === 'mpick') say(S.P[S.loser].mh.length > 0, '0枚で選ぶ場面', g); if (S.ph === 'jpick' && last === 'jdeal') for (const i of S.who) { const p = S.P[i]; say(p.jr.filter(Boolean).length === H[i].o, '公開枚数', g); if (rule.j) say([...p.jh].sort().join('') === '012', 'グーチョキパー', g); }
      if (S.ph === 'mdeal') for (const p of alive(S)) say(p.mh.length === cardsOf(rule, H[p.i], alive(S).length), '配る枚数', g, p.mh.length);
      if (S.ph === 'mplay') for (const p of S.mg.p) { const w = H[p.i].b > 0 || (rule.b && H[p.i].b === 0 && p.i === S.mg.trig) ? 1 : 0; say(p.tr === w, 'ボーナス', g); } last = S.ph;
    } const d = S.P.reduce((a, p, i) => a + L0[i] - p.life, 0); say(d === 0 || d === 1, '残機の減り', g); if (S.deck.length + S.disc.length + S.P.reduce((a, p) => a + p.mh.length, 0) + (S.card && ['mshow', 'mrule', 'mplay'].includes(S.ph) ? 1 : 0) !== S.nd) { say(0, 'カードの枚数', g, S.ph); break; }
  } say(S.ph === 'over' && alive(S).length === (rule.e ? n - 1 : 1), '終わらない', g, S.t, JSON.stringify(rule)); T.push(S.t / 3600);
}
T.sort((a, b) => a - b); console.log('でたらめな設定 240試合: 異常', bad, ' 試合の長さ 中央', T[120].toFixed(1), '分 最長', T.at(-1).toFixed(1), '分');
const N = +process.argv[2] || 300; for (const [t, hc] of [['なし', {}], ['残機+1', { l: 1 }], ['残機+2', { l: 2 }], ['残機-1', { l: -1 }], ['手札+1', { c: 1 }], ['手札+2', { c: 2 }], ['手札-1', { c: -1 }], ['手札-3', { c: -3 }], ['ボーナスいつも', { b: 1 }], ['ボーナスなし', { b: -1 }], ['1枚公開', { o: 1 }], ['2枚公開', { o: 2 }]]) { const o = []; for (const n of [2, 4]) { let w = 0; for (let g = 0; g < N; g++) { const S = newMatch(g * 7919 + n, Array.from({ length: n }, (_, i) => ({ name: '', ch: i, bot: 1, hc: i === g % n ? hc : {} }))), bm = {}; while (S.ph !== 'over') matchStep(S, [], bm); if (S.win === g % n) w++; } o.push(`${n}人 ${(w / N * 100).toFixed(0)}%`); } console.log(t.padEnd(8, '　'), '勝率', o.join('  ')); }
process.exit(bad ? 1 : 0);
