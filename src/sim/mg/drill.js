// ドリルで大脱出: 明るい土の道を A(左下)/D(右下) で掘って下へ逃げる。岩に当たると少し止まる。最初にミミズに食べられた人の負け
// 掘った向きは文字入力と同じ形(inp.k: 何文字目か・a/d・何コマ前か)で届く。道は全員同じ(種から作るので状態には持たない)
import { ev, finish, press, rnd, READY } from '../core.js';
export const STUN = 36, HEAD = 6, BACK = 9, V0 = 1.6, ACC = .15, ACC2 = .011, BITE = .75, ROWS = 700;
// 見えている段数。深いほど暗くなる
export const sight = r => Math.max(2, 5.4 - r * .042);
const memo = {};
// 道: dir[r] = r段目から次へ進む向き(-1/1)、x[r] = r段目の横位置(半マス単位)
export function way(seed) {
  if (memo.s === seed) return memo; const g = { rs: seed ^ 0x5bd1e995 }, dir = [], x = [0]; let d = rnd(g) < .5 ? -1 : 1, left = 2;
  while (dir.length < ROWS) {
    if (!left) { d = -d; const u = rnd(g); left = u < .33 ? 1 : u < .63 ? 2 : u < .85 ? 3 : 4; if (Math.abs(x[x.length - 1] + d * left) > 4) { left = 1; if (Math.abs(x[x.length - 1] + d) > 4) d = -d; } }
    left--; dir.push(d); x.push(x[x.length - 1] + d);
  }
  memo.s = seed; memo.dir = dir; memo.x = x; return memo;
}
export default {
  init(m) { m.sd = m.rs; m.w = -BACK; m.v = V0; m.p.forEach(p => Object.assign(p, { x: 0, y: 0, z: 0, r: p.tr ? HEAD : 0, la: 0, kn: 0, su: 0, sd: 0, ms: 0 })); },
  step(m, inp) {
    const W = way(m.sd);
    for (const p of m.p) {
      const I = inp[p.i]; press(p, I);
      if (I.k) for (const [i, c, age] of I.k) {
        if (i <= p.kn) continue; p.kn = i; const t = m.t - age, d = c === 'a' ? -1 : c === 'd' ? 1 : 0; if (!d || m.st !== 1 || t < READY || t < p.su) continue;
        if (W.dir[p.r] === d) { p.r++; p.la = t; } else { p.ms++; p.su = t + STUN; p.sd = d; ev(m, 'clang', p.i, { d }); }
      }
    }
    if (m.st !== 1) return;
    m.v += (ACC + ACC2 * m.c / 60) / 60; m.w = Math.max(m.w + m.v / 60, Math.min(...m.p.map(p => p.r)) - BACK);
    const L = m.p.filter(p => p.r - m.w < BITE); if (!L.length) return;
    // 同時なら 浅い人 → あとから着いた人 → 後出しボーナスのない人
    finish(m, L.reduce((a, b) => (b.r - a.r || a.la - b.la || b.tr - a.tr || (rnd(m) < .5 ? -1 : 1)) < 0 ? b : a));
  },
  bot(m, p, b) {
    const o = { x: 0, y: 0, b: 0 }; if (m.st !== 1) return o;
    if (!b.sp) { b.sk = m.bs?.[p.i] ?? b.rnd(); b.sp = 60 / (3.6 + b.sk * 1.9); b.er = .045 - b.sk * .025; b.at = m.t + 14 + b.rnd() * 14; }
    if (p.su > m.t) { b.at = Math.max(b.at, p.su + 2 + b.rnd() * 8); return o; }
    if (m.t < b.at) return o; const s = sight(p.r), D = way(m.sd).dir, tn = p.r && D[p.r] !== D[p.r - 1];
    b.at = m.t + b.sp * (.65 + b.rnd() * .7) * (1 + (5.4 - s) * .07); const d = D[p.r]; o.c = (b.rnd() < b.er * (tn ? 2.2 : .5) * (1 + (5.4 - s) * .25) ? -d : d) < 0 ? 'a' : 'd'; return o;
  }
};
