// 早打ちドア: 扉の言葉を打って10枚の扉を開け、ゴールへ。最後まで残った人の負け
// 文字は「何文字目か・どの文字か・何コマ前に打ったか」で届く(inp.k)。届くのが遅れても、打った時刻で判定するので 混乱の長さなどは全員同じ
import { ev, finish, clamp, press, shuffle, READY } from '../core.js'; import { WORDS, TIER } from '../words.js'; import { rest } from '../romaji.js';
export const N = 10, GAP = 4.6, STUN = 120, LIMIT = 90 * 60, RUN = 17;
const PLAN = [0, 1, 0, 1, 1, 0, 2, 1, 1, 2];                       // 扉ごとの長さ(0短い 1ふつう 2長い)
export const stopZ = d => d >= N ? N * GAP + 2.6 : d * GAP;        // d枚開けた人が立つ場所
export const word = (m, d) => WORDS[m.ws[d]];
// 進み具合(枚数 + 今の言葉の割合)
export const prog = (m, p) => p.d >= N ? N : p.d + (p.ty ? p.ty.length / (p.ty.length + rest(word(m, p.d).k, p.ty).length) : 0);
export default {
  init(m) {
    const q = TIER.map(L => shuffle(m, [...L])); m.ws = PLAN.map(t => q[t].pop()); m.fin = 0;
    m.p.forEach(p => Object.assign(p, { x: 0, y: 0, z: 0, d: 0, ty: '', kn: 0, su: 0, go: 0, ms: 0 }));
  },
  step(m, inp) {
    for (const p of m.p) {
      const I = inp[p.i]; press(p, I);
      if (I.k) for (const [i, c, age] of I.k) {
        if (i <= p.kn) continue; p.kn = i; const t = m.t - age; if (m.st !== 1 || p.go || t < READY || t < p.su) continue;
        const W = word(m, p.d).k, ty = p.ty + c, r = rest(W, ty);
        if (r === null) { p.ms++; if (!p.tr) p.su = t + STUN; ev(m, 'typo', p.i, { c, s: p.tr ? 0 : 1 }); continue; }
        p.ty = ty; if (r === '') { p.d++; p.ty = ''; ev(m, 'open', p.i, { d: p.d }); if (p.d >= N) { p.go = ++m.fin; ev(m, 'goal', p.i, { r: p.go }); } }
      }
      const z = stopZ(p.d); p.z += clamp(z - p.z, 0, Math.max(RUN, (z - p.z) * 5) / 60);
    }
    if (m.st !== 1) return;
    const L = m.p.filter(p => !p.go); if (!L.length) finish(m, m.p.reduce((a, b) => b.go > a.go ? b : a)); else if (L.length === 1) finish(m, L[0]);
    else if (m.c > LIMIT) finish(m, L.reduce((a, b) => prog(m, b) < prog(m, a) ? b : a));
  },
  bot(m, p, b) {
    const o = { x: 0, y: 0, b: 0 }; if (m.st !== 1 || p.go) return o;
    if (!b.sp) { b.sp = 60 / (2.9 + b.rnd() * 1.7); b.at = m.t + 20 + b.rnd() * 20; b.d = 0; }
    if (p.su > m.t) { b.at = Math.max(b.at, p.su + 8 + b.rnd() * 16); return o; }
    if (b.d !== p.d) { b.d = p.d; b.at = Math.max(b.at, m.t + 12 + b.rnd() * 22); }
    if (m.t < b.at) return o; b.at = m.t + b.sp * (.6 + b.rnd() * .8); const n = rest(word(m, p.d).k, p.ty)[0];
    o.c = b.rnd() < .017 ? (n === 'q' ? 'w' : 'q') : n; return o;
  }
};
