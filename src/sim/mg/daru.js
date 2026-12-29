// だるまさんロボ: 目が向いている間に動くと吹き飛ばされる
import { DT, press, ev, finish, clamp, ri, rr, rnd } from '../core.js';
export const GOAL = 30, WORD = 'だるまさんがころんだ', TIP = 28, GRACE = 7;
function chant(m) {
  // 10文字を読む時刻表。前半と後半で速さを変えて読みにくくする
  const tot = rr(m, 95, 235), k = rr(m, .28, .72), at = [];
  for (let i = 0; i < 10; i++) at.push(Math.round(i < 5 ? tot * k * (i + 1) / 5 : tot * (k + (1 - k) * (i - 4) / 5)));
  m.at = at; m.e = 0; m.q = 0; m.lk = Math.round(rr(m, 58, 105));
}
export default {
  init(m) { m.p.forEach((p, k) => Object.assign(p, { x: (k - (m.n - 1) / 2) * 1.9, y: 0, z: 0, v: 0, hit: 0, go: 0 })); chant(m); m.fin = 0; },
  step(m, inp) {
    if (m.st === 1) {
      m.q++;
      if (m.e === 0) {
        const c = m.at.indexOf(m.q); if (c >= 0) ev(m, 'ch', -1, { c });
        if (m.q >= m.at[9] + 6) { m.e = 1; m.q = 0; ev(m, 'look'); }
      } else if (m.q >= m.lk) { chant(m); ev(m, 'away'); }
    }
    for (const p of m.p) {
      const I = inp[p.i]; press(p, I);
      if (p.go) { p.v = Math.max(0, p.v - 8 * DT); p.z += p.v * DT; continue; }
      if (p.hit) { p.hit--; p.v = 0; if (p.hit > 24) p.z = Math.max(0, p.z - 7.5 / 22); continue; }
      const run = m.st === 1 && (I.b || I.y > .4);
      p.v = run ? Math.min(3.9, p.v + 9.5 * DT) : Math.max(0, p.v - 15 * DT);
      p.z += p.v * DT;
      if (m.st === 1 && m.e === 1 && m.q > GRACE && p.v > .3) { p.hit = 46; ev(m, 'caught', p.i); }
      if (m.st === 1 && p.z >= GOAL) { p.go = ++m.fin; ev(m, 'goal', p.i, { r: p.go }); }
    }
    if (m.st !== 1) return;
    const L = m.p.filter(p => !p.go);
    if (L.length === 0) finish(m, m.p.reduce((a, b) => b.go > a.go ? b : a));
    else if (L.length === 1) finish(m, L[0]);
    else if (m.c > 55 * 60) finish(m, L.reduce((a, b) => b.z < a.z ? b : a));
  },
  bot(m, p, b) {
    if (m.st !== 1) return { x: 0, y: 0, b: 0 };
    if (b.c !== m.at[9] + m.at[4] * 1000) { b.c = m.at[9] + m.at[4] * 1000; const g = b.rnd(); b.st = m.at[9] + 6 - (p.tr ? 5 + b.rnd() * 24 : 6 + b.rnd() * 34) + (g < (p.tr ? .07 : .13) ? 26 : 0); b.go = 4 + b.rnd() * 14; }
    return { x: 0, y: 0, b: m.e === 0 && m.q > b.go && m.q < b.st ? 1 : 0 };
  }
};
