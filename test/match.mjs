import { IDS } from '../src/sim/mg/index.js';
import { newMatch, matchStep, alive } from '../src/sim/match.js';
for (const n of [2, 3, 4]) {
  let T = [], R = [], MG = [], TI = [], j = [], bad = 0, ch = {}, dl = [], conf = [0, 0, 0]; const w = [0, 0, 0, 0];
  for (let g = 0; g < 60; g++) {
    const S = newMatch(g * 991 + 5, Array.from({ length: n }, (_, i) => ({ name: 'P' + i, ch: i, bot: 1 }))), bm = {}; let mgs = 0, last = 'intro', js = 0, seq = [];
    while (S.ph !== 'over' && S.t < 60 * 60 * 60) {
      matchStep(S, [], bm);
      if (S.ph !== last) {
        if (S.ph === 'mrule') mgs++; if (S.ph === 'round') js = S.t;
        if (S.ph === 'mdeal') { j.push((S.t - js) / 60); seq = [S.loser]; }
        if (S.ph === 'mres') seq.push(S.loser);
        if (S.ph === 'fix') { conf[S.why]++; ch[S.chain] = (ch[S.chain] || 0) + 1; const same = seq.at(-1) === seq.at(-2); if (!same && S.P[S.loser].mh.length) bad++; for (let q = 1; q < seq.length - 1; q++) if (seq[q] === seq[q - 1]) bad++; }
        last = S.ph;
      }
      if (S.deck.length + S.disc.length + S.P.reduce((a, p) => a + p.mh.length, 0) + (S.card && ['mshow', 'mrule', 'mplay'].includes(S.ph) ? 1 : 0) !== IDS.length * 2) { bad++; console.log('cards', S.ph, S.deck.length, S.disc.length); break; }
    }
    if (S.ph !== 'over') bad++; T.push(S.t / 3600); R.push(S.rd); MG.push(mgs); w[S.win]++; if (alive(S).length !== 1) bad++;
  }
  const m = a => (a.sort((x, y) => x - y), `${a[a.length >> 1].toFixed(1)}(最大${a.at(-1).toFixed(1)})`);
  console.log(`${n}人: 試合${m(T)}分 じゃんけん${m(R)}回 1回${m(j)}秒 ミニゲーム${m(MG)}本 連鎖`, JSON.stringify(ch), '確定理由 二連敗/手札切れ', conf[2], conf[1], '勝者', w.slice(0, n).join('/'), 'ルール違反', bad);
}
