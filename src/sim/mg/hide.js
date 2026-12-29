// まぎれて パンチ: 全員が同じ姿の宇宙人。群衆の動きは種と時刻だけで決まるので通信しない
import { DT, press, ev, finish, sole, hyp, clamp, rnd, TAU } from '../core.js';
export const AX = 8.2, AZ = 4.9, N = 24, SPD = 1.85, STOPS = [430, 860, 1260], HOLD = 96, LEAVE = 540, GAP = 72, GLIMPSE = 95, REACH = 1.2;
const D8 = Array.from({ length: 8 }, (_, i) => i * TAU / 8), memo = new Map();
// 1匹ぶんの散歩: [始まる時刻, x, z, 向き, 歩くか]
export function herd(sd) {
  if (memo.has(sd)) return memo.get(sd); const s = { rs: sd }, L = [];
  for (let k = 0; k < N; k++) {
    let x = (rnd(s) * 2 - 1) * (AX - .6), z = (rnd(s) * 2 - 1) * (AZ - .6), t = 0, f = D8[Math.floor(rnd(s) * 8)], w = 0; const G = [];
    while (t < 3400) {
      const len = w ? 26 + rnd(s) * 120 : 14 + rnd(s) * rnd(s) * 130; if (w) { for (let i = 0; i < 12; i++) { f = D8[Math.floor(rnd(s) * 8)]; const nx = x + Math.sin(f) * SPD * len * DT, nz = z + Math.cos(f) * SPD * len * DT; if (Math.abs(nx) < AX - .4 && Math.abs(nz) < AZ - .4) break; if (i === 11) f = null; } }
      const n = Math.round(len); if (f == null) { f = 0; G.push([t, x, z, f, 0]); t += n; w = 1; continue; } G.push([t, x, z, f, w]); if (w) { x += Math.sin(f) * SPD * n * DT; z += Math.cos(f) * SPD * n * DT; } t += n; w = w ? (rnd(s) < .3 ? 1 : 0) : 1;
    }
    L.push({ G, dl: STOPS.map(() => 5 + Math.floor(rnd(s) * rnd(s) * 26)), rl: STOPS.map(() => Math.floor(rnd(s) * 34)), q: rnd(s) });
  }
  const o = L.map((_, i) => i).sort((a, b) => L[a].q - L[b].q); o.forEach((k, i) => { L[k].lv = LEAVE + i * GAP; }); if (memo.size > 6) memo.clear(); memo.set(sd, L); return L;
}
// 時刻cでの k番目の位置。号令の間は反応の遅れぶんずらして止まる
export function npc(h, c) {
  let t = c, still = 0; STOPS.forEach((s, i) => { const a = s + h.dl[i], b = s + HOLD + h.rl[i]; if (c >= b) t -= b - a; else if (c >= a) { t -= c - a; still = 1; } });
  t = Math.max(0, t); let lo = 0, hi = h.G.length - 1; while (lo < hi) { const q = (lo + hi + 1) >> 1; if (h.G[q][0] <= t) lo = q; else hi = q - 1; } const [t0, x, z, f, w] = h.G[lo], d = w ? SPD * (t - t0) * DT : 0;
  return { x: x + Math.sin(f) * d, z: z + Math.cos(f) * d, f, w: w && !still && c > 0 ? 1 : 0 };
}
export const gone = (m, k, h) => m.ko.some(o => o[0] === k) || m.c >= h.lv;
export default {
  init(m) {
    m.sd = Math.floor(rnd(m) * 2 ** 30); m.ko = []; const s = { rs: m.sd ^ 77 }, L = [];
    m.p.forEach(p => { let x, z; for (let i = 0; i < 60; i++) { x = (rnd(s) * 2 - 1) * (AX - 1); z = (rnd(s) * 2 - 1) * (AZ - .9); if (L.every(q => hyp(q[0] - x, q[1] - z) > 5.4 - i * .06)) break; } L.push([x, z]); Object.assign(p, { x, y: 0, z, f: D8[Math.floor(rnd(s) * 8)], vx: 0, vz: 0, w: 0, d: 0, cd: 0, ex: 0, sn: 0 }); });
  },
  step(m, inp) {
    const H = herd(m.sd), hits = [];
    if (m.st === 1) for (const s of STOPS) { if (m.c === s) ev(m, 'halt'); if (m.c === s + HOLD) ev(m, 'walk'); }
    for (const p of m.p) {
      const I = inp[p.i], hit = press(p, I); if (p.out || p.safe) continue; p.vx = p.vz = 0; p.w = 0; if (m.st !== 1) continue;
      if (p.cd) p.cd--; if (p.ex) p.ex--; if (p.sn) { p.sn--; continue; }
      if (p.d) { p.d--; if (p.d === 9) {
        let b = null, bd = REACH; const near = (x, z, o) => { const dx = x - p.x, dz = z - p.z, l = hyp(dx, dz); if (l < bd && (l < .45 || (dx * Math.sin(p.f) + dz * Math.cos(p.f)) / l > .45)) { bd = l; b = o; } };
        for (const q of m.p) if (q !== p && !q.out && !q.safe) near(q.x, q.z, q); H.forEach((h, k) => { if (!gone(m, k, h)) { const o = npc(h, m.c); near(o.x, o.z, { k, x: o.x, z: o.z, f: o.f }); } });
        if (b && b.i != null) { b.by = p.i; if (!hits.includes(b)) hits.push(b); }
        else if (b) { m.ko.push([b.k, m.c, +b.x.toFixed(2), +b.z.toFixed(2), +b.f.toFixed(2), p.i]); p.ex = 130; p.sn = 34; ev(m, 'wrong', p.i, { k: b.k, x: +b.x.toFixed(2), z: +b.z.toFixed(2) }); } else { p.ex = 60; ev(m, 'air', p.i); }
      } continue; }
      if (hit && !p.cd) { p.d = 18; p.cd = 60; if (hyp(I.x, I.y) > .3) p.f = Math.atan2(I.x, -I.y); ev(m, 'punch', p.i); continue; }
      const l = hyp(I.x, I.y); if (l > .3) { p.f = Math.atan2(I.x, -I.y); p.vx = Math.sin(p.f) * SPD; p.vz = Math.cos(p.f) * SPD; const x = clamp(p.x + p.vx * DT, -AX + .4, AX - .4), z = clamp(p.z + p.vz * DT, -AZ + .4, AZ - .4); p.x = x; p.z = z; p.w = 1; }
    }
    if (hits.length) { const L = sole(m, hits); for (const p of hits) ev(m, 'hit', p.i, { by: p.by }); if (L) { L.out = 1; finish(m, L); } }
  },
  bot(m, p, b) {
    if (m.st !== 1 || p.out || p.safe) return { x: 0, y: 0, b: 0 };
    b.s = b.s || {}; const c = m.c; if (b.go == null) { b.go = 0; b.t = c + 10 + b.rnd() * 60; b.rt = STOPS.map(() => 11 + b.rnd() * 24); if (p.tr) { const L = m.p.filter(q => q !== p); b.s[L[Math.floor(b.rnd() * L.length)].i] = .22; } }
    let hold = 0; STOPS.forEach((s, i) => { if (c >= s + b.rt[i] && c < s + HOLD + b.rt[i]) hold = 1; });
    let q = null; for (const o of m.p) if (o !== p && !o.out && !o.safe) { let u = b.s[o.i] || 0; u += b.rnd() * .0012 + (o.ex ? .006 : 0) + (c > 1500 ? .003 : 0); STOPS.forEach(s => { if (c > s + 32 && c < s + 60 && o.w) u += .02; }); b.s[o.i] = u; if (u > 1 && (!q || u > b.s[q.i])) q = o; }
    if (hold) return { x: 0, y: 0, b: 0 };
    if (q) { const dx = q.x - p.x, dz = q.z - p.z, l = hyp(dx, dz); if (l < 1 && !p.cd && b.rnd() < .12) { if (b.rnd() < .12) b.s[q.i] = .6; return { x: dx / l, y: -dz / l, b: 1 }; } if (l > .7) { const f = Math.round(Math.atan2(dx, dz) / (TAU / 8)) * TAU / 8; if (!(c % 17) || b.f == null) b.f = f; return { x: Math.sin(b.f), y: -Math.cos(b.f), b: 0 }; } return { x: dx / l, y: -dz / l, b: 0 }; }
    if (c > b.t) { b.go = b.go ? 0 : 1; b.t = c + (b.go ? 26 + b.rnd() * 110 : 14 + b.rnd() * 70); if (b.go) for (let i = 0; i < 12; i++) { b.w = D8[Math.floor(b.rnd() * 8)]; const x = p.x + Math.sin(b.w) * 2, z = p.z + Math.cos(b.w) * 2; if (Math.abs(x) < AX - .5 && Math.abs(z) < AZ - .5) break; } }
    if (!b.go) return { x: 0, y: 0, b: 0 }; if (Math.abs(p.x) > AX - .6 || Math.abs(p.z) > AZ - .6) { b.w = Math.atan2(-p.x, -p.z); } return { x: Math.sin(b.w), y: -Math.cos(b.w), b: 0 };
  }
};
