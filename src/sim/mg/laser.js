// レーザーなわとび: 低い光はとぶ、高い光はとばない
import { DT, body, walk, bump, press, ev, finish, sole, hyp, TAU, clamp } from '../core.js';
export const R = 5.6, HUB = 1.15, LOW = .38, HIGH = 2.05;
export const beams = c => {
  const t = c * DT, L = [];
  // 角度は時刻だけで決まる(通信でずれない)。角速度 w0+k*t を積分した形
  const ang = (w0, k, t0) => { const s = Math.max(0, t - t0), T = Math.min(s, 26); return w0 * s + k * T * T / 2 + (s - T) * (w0 + k * 26); };
  L.push({ a: ang(1.5, .115, 0), h: 0, on: 1, w: 1.5 + .115 * Math.min(t, 26) });
  L.push({ a: ang(1.5, .115, 0) + Math.PI * .92, h: 0, on: clamp((t - 7) / 1, 0, 1), w: 1.5 + .115 * Math.min(t, 26) });
  L.push({ a: -ang(.9, .06, 13) + 1, h: 1, on: clamp((t - 13) / 1.4, 0, 1), w: -(.9 + .06 * Math.min(Math.max(0, t - 13), 26)) });
  return L;
};
const dA = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export default {
  init(m) {
    m.p.forEach((p, k) => { const a = (k + .5) / m.n * 1.5 * Math.PI - Math.PI * .75; Object.assign(p, body(Math.sin(a) * 3.7, Math.cos(a) * 3.7, a), { g: 1, dj: 0, iv: 0 }); });
    if (m.n) m.off = Math.PI; // 光は奥から始まる
  },
  step(m, inp) {
    const B = beams(m.c), hits = [];
    for (const p of m.p) {
      const I = inp[p.i], hit = press(p, I); if (p.safe) continue;
      if (p.out) { p.vy -= 20 * DT; p.x += p.vx * DT; p.z += p.vz * DT; p.y = Math.max(p.y + p.vy * DT, hyp(p.x, p.z) < R + .3 ? 0 : -30); if (p.y === 0) { p.vx *= .92; p.vz *= .92; } continue; }
      if (m.st === 1) {
        if (hit && p.g) { p.vy = 7.3; p.g = 0; p.dj = p.tr ? 1 : 0; ev(m, 'jump', p.i); }
        else if (hit && p.dj) { p.vy = 6; p.dj = 0; ev(m, 'jump2', p.i); }
        walk(p, I, 2.9, p.g ? 30 : 12, p.g ? 30 : 3);
        if (hyp(I.x, I.y) < .15) p.f += clamp(dA(Math.atan2(-p.x, -p.z), p.f), -.1, .1);
      } else { p.vx *= .8; p.vz *= .8; }
      if (!p.g) { p.vy -= 20.5 * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.vy = 0; p.g = 1; ev(m, 'land', p.i); } }
      p.x += p.vx * DT; p.z += p.vz * DT;
      const d = hyp(p.x, p.z), q = clamp(d, HUB + .5, R - .45); if (d > 1e-3 && q !== d) { p.x *= q / d; p.z *= q / d; }
      if (p.iv) { p.iv--; continue; }
      if (m.st !== 1) continue;
      const a = Math.atan2(p.x, p.z), dd = hyp(p.x, p.z);
      for (const b of B) if (b.on >= 1) {
        const near = Math.abs(dA(b.a + Math.PI, a)) * dd;
        if (near < .2 + Math.abs(b.w) * dd * DT * .5 && (b.h ? p.y > .72 : p.y < (p.tr ? LOW * .62 : LOW))) { hits.push(p); p.hb = b.h; p.hw = Math.sign(b.w); break; }
      }
    }
    bump(m.p, .42, () => { });
    if (hits.length) {
      const L = sole(m, hits);
      if (L) { const a = Math.atan2(L.x, L.z) + L.hw * 1.2; L.out = 1; L.vx = Math.sin(a) * 7; L.vz = Math.cos(a) * 7; L.vy = 7; ev(m, 'zap', L.i); finish(m, L); }
      else for (const p of hits) { p.iv = 80; ev(m, 'zap', p.i); }
    }
  },
  bot(m, p, b) {
    if (m.st !== 1 || p.safe || p.out) return { x: 0, y: 0, b: 0 };
    const a = Math.atan2(p.x, p.z), d = hyp(p.x, p.z), B = beams(m.c); let j = 0, best = 9, hi = 9;
    for (const q of B) if (q.on > .5) { let g = dA(a, q.a + Math.PI) * Math.sign(q.w); if (g < -.15) g += TAU; const t = g / Math.abs(q.w); if (q.h) hi = Math.min(hi, t); else best = Math.min(best, t); }
    if (b.at == null) b.at = .17;
    if (p.g && best < b.at) { j = 1; const t = m.c * DT; b.at = .155 + .07 * b.rnd() + (b.rnd() < (.03 + t * .0045) * (p.tr ? .74 : 1) ? (b.rnd() < .5 ? -.17 : .22) : 0); if (hi < .55 && hi > .1 && b.rnd() < .75) j = 1; }
    if (!p.g && p.dj && best < .1 && p.y < .55 && p.vy < 0 && b.rnd() < .45) j = 1;
    const r = 3.8 - d; return { x: Math.sin(a) * r * .5, y: -Math.cos(a) * r * .5, b: j };
  }
};
