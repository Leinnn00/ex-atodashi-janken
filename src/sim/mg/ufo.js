// UFOカウント: 指定の色だけ数える。後出しボーナスの人は みんなの答えを見てから数を変えられる。変えなければ同点でも勝ち
import { HZ, press, ev, finish, ri, rr, rnd, clamp, sgn } from '../core.js';
export const SHOWT = 9.2 * HZ, ANS = 6.5 * HZ, LATE = 4.5 * HZ;
export const lateAt = m => m.rv || SHOWT + 30 + ANS;
const cache = new Map();
export function parade(sd) {
  if (cache.has(sd)) return cache.get(sd);
  const s = { rs: sd }, k = ri(s, 4), n = 9 + ri(s, 10), L = [];
  const o = [0, 1, 2, 3].filter(q => q !== k), tot = n + 12 + ri(s, 7);
  for (let i = 0; i < tot; i++) {
    const c = i < n ? k : o[ri(s, 3)], sp = rr(s, 6.4, 11.5), d = rnd(s) < .5 ? 1 : -1;
    L.push({ c, sp, d, t: rr(s, 0, SHOWT / HZ - 24 / sp - .1), y: rr(s, 1.2, 6.8), z: rr(s, -5, 2.5), a: rr(s, .1, .8), w: rr(s, 1.5, 4), h: rr(s, 0, 6) });
  }
  const r = { k, n, L }; cache.set(sd, r); if (cache.size > 6) cache.delete(cache.keys().next().value); return r;
}
export const ux = (u, t) => u.d * (-12 + u.sp * (t - u.t)), uy = (u, t) => u.y + Math.sin(t * u.w + u.h) * u.a;
export default {
  init(m) { m.sd = ri(m, 1e9); m.dn = 0; m.rv = 0; for (const p of m.p) { p.v = 10; p.lk = 0; p.la = 0; p.dy = 0; p.rp = 0; p.v0 = -1; p.pr = 0; } },
  step(m, inp) {
    if (m.st === 1 && m.c === SHOWT + 30) ev(m, 'ask');
    // 後出しボーナスの人も いったん自分の数を決める(pr)。全員が決めたらすぐ、決まらなくても時間切れで、みんなの答えが見える
    const all = m.p.some(p => p.tr); let late = m.rv && m.c >= m.rv;
    if (m.st === 1 && !m.rv && !m.dn && m.c >= SHOWT + 30 && (m.c >= SHOWT + 30 + ANS || (all && m.p.every(p => p.lk || p.pr)))) { m.rv = m.c; late = true; for (const p of m.p) if (p.tr) { p.v0 = p.v; if (!p.pr) p.la = m.c; } if (all) ev(m, 'late'); }
    for (const p of m.p) {
      const I = inp[p.i], h = press(p, I);
      if (m.st !== 1 || m.dn || m.c < SHOWT + 30 || p.lk || (p.pr && !late)) continue;
      const v = Math.abs(I.y) > Math.abs(I.x) ? I.y : I.x, d = Math.abs(v) > .4 ? sgn(v) : 0;
      if (d !== p.dy) { p.dy = d; p.rp = 0; }
      if (d) { if (p.rp === 0 || (p.rp > 17 && p.rp % 5 === 0)) { const q = clamp(p.v + d, 0, 30); if (q !== p.v) { p.v = q; ev(m, 'num', p.i); } } p.rp++; }
      if (p.tr && h && !late) { p.pr = 1; p.la = m.c; ev(m, 'lock', p.i); }
      if (p.tr ? h && late && m.c > m.rv + 24 : h || late) { p.lk = 1; if (!p.tr) p.la = m.c; ev(m, 'lock', p.i); }
    }
    if (m.st !== 1 || m.c < SHOWT + 30) return;
    if (!m.dn && (m.p.every(p => p.lk) || (m.rv && m.c >= m.rv + LATE))) { m.dn = m.c + 30; ev(m, 'done'); }
    if (m.dn && m.c === m.dn + 90) ev(m, 'ans');
    if (m.dn && m.c >= m.dn + 150) {
      // 同点は、答えを見たあと数を変えなかった後出しの人 → 早く決めた人 → 見てから変えた後出しの人 の順に強い
      const n = parade(m.sd).n, at = p => p.tr ? p.la + (p.v === p.v0 ? -1e6 : 1e6) : p.la, r = p => (m.sd >> p.i * 5) & 31; finish(m, [...m.p].sort((a, b) => Math.abs(b.v - n) - Math.abs(a.v - n) || at(b) - at(a) || r(b) - r(a))[0]);
    }
  },
  bot(m, p, b) {
    if (m.st !== 1 || m.c < SHOWT + 40) return { x: 0, y: 0, b: 0 };
    if (b.v == null) { const n = parade(m.sd).n, r = b.rnd(); b.v = clamp(n + (r < .34 ? 0 : r < .56 ? -1 : r < .7 ? 1 : r < .84 ? -2 : r < .92 ? 2 : -3), 0, 30); b.w = 50 + b.rnd() * 190; }
    if (p.tr && m.rv && !b.z) { b.z = 1; const o = m.p.filter(q => !q.tr).map(q => q.v); if (o.length > 1 && b.rnd() < .3) b.v = Math.round((b.v * 1.5 + o.reduce((a, c) => a + c) / o.length) / 2.5); }
    if (m.c < SHOWT + 40 + b.w) return { x: 0, y: 0, b: 0 };
    if (p.v !== b.v) return { x: 0, y: m.c % 6 < 3 ? sgn(b.v - p.v) : 0, b: 0 };
    return { x: 0, y: 0, b: b.rnd() < .06 ? 1 : 0 };
  }
};
