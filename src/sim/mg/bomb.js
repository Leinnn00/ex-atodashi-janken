// 時限バクダン: 触って押しつける。後出しボーナスは走る速さ(ダッシュの速さは全員同じ)
import { DT, HZ, body, walk, bump, press, ev, finish, hyp, clamp, ri, rr, TAU } from '../core.js';
export const AX = 5.7, AZ = 3.9, PIL = [[-2.8, 0, .68], [2.8, 0, .68], [0, -1.9, .56], [0, 1.9, .56]];
export const FAST = 1.2; const PR = .46;
export default {
  init(m) {
    m.p.forEach((p, k) => { const a = k / m.n * TAU + .6; Object.assign(p, body(Math.sin(a) * 4.6, Math.cos(a) * 3, a + Math.PI), { d: 0, cd: 0, im: 0, sn: 0 }); });
    m.fz = Math.round(rr(m, 12, 19) * HZ); const c = m.n > 2 || m.p.every(p => p.tr) ? m.p : m.p.filter(p => !p.tr); m.hd = c[ri(m, c.length)].i; m.pc = 0;
  },
  step(m, inp) {
    if (m.pc) m.pc--;
    for (const p of m.p) {
      const I = inp[p.i], hit = press(p, I);
      if (p.out) { p.vy -= 18 * DT; p.y = Math.max(0, p.y + p.vy * DT); p.x = clamp(p.x + p.vx * DT, -AX, AX); p.z = clamp(p.z + p.vz * DT, -AZ, AZ); if (!p.y) { p.vx *= .9; p.vz *= .9; } continue; }
      if (p.im) p.im--; if (p.cd) p.cd--;
      const has = m.hd === p.i;
      if (m.st !== 1) { p.vx *= .8; p.vz *= .8; }
      else if (p.sn) { p.sn--; p.vx *= .86; p.vz *= .86; }
      else if (p.d) p.d--;
      else if (hit && !p.cd) { let a = p.f; if (hyp(I.x, I.y) > .2) a = Math.atan2(I.x, -I.y); p.f = a; p.vx = Math.sin(a) * 10.5; p.vz = Math.cos(a) * 10.5; p.d = 10; p.cd = 80; ev(m, 'dash', p.i); }
      else walk(p, I, (has ? 5.7 : 5.15) * (p.tr ? FAST : 1), 38, 40);
      p.x += p.vx * DT; p.z += p.vz * DT;
      for (const [x, z, r] of PIL) { const dx = p.x - x, dz = p.z - z, d = hyp(dx, dz); if (d < r + PR && d > 1e-4) { const nx = dx / d, nz = dz / d; p.x = x + nx * (r + PR); p.z = z + nz * (r + PR); const v = p.vx * nx + p.vz * nz; if (v < 0) { p.vx -= nx * v * 1.3; p.vz -= nz * v * 1.3; } } }
      if (Math.abs(p.x) > AX) { p.x = clamp(p.x, -AX, AX); p.vx *= -.2; } if (Math.abs(p.z) > AZ) { p.z = clamp(p.z, -AZ, AZ); p.vz *= -.2; }
    }
    bump(m.p, PR, (a, b, nx, nz) => {
      const h = a.i === m.hd ? a : b.i === m.hd ? b : null; if (!h || m.st !== 1) return;
      const o = h === a ? b : a; if (o.im || m.pc) return;
      m.hd = o.i; h.im = 66; o.sn = 26; m.pc = 14; h.d = 0; const s = h === a ? 1 : -1; o.vx = nx * s * 4; o.vz = nz * s * 4; ev(m, 'pass', o.i, { q: h.i });
    });
    if (m.st === 1 && m.c >= m.fz) { const L = m.p.find(p => p.i === m.hd); L.out = 1; L.vy = 9; L.vx = L.vz = 1.5; ev(m, 'boom', L.i, { x: L.x, z: L.z }); finish(m, L); }
  },
  bot(m, p, b) {
    if (m.st !== 1) return { x: 0, y: 0, b: 0 };
    const H = m.p.find(q => q.i === m.hd); let ax = 0, az = 0, dash = 0;
    if (!(m.c % 20) || b.j == null) b.j = (b.rnd() - .5) * .9;
    if (H === p) {
      let q = null, bd = 99; for (const o of m.p) if (o !== p) { const d = hyp(o.x - p.x, o.z - p.z) + (o.im ? 2 : 0); if (d < bd) { bd = d; q = o; } }
      ax = q.x + q.vx * .15 - p.x; az = q.z + q.vz * .15 - p.z; if (hyp(ax, az) < 2.6 && !p.cd && !q.im && b.rnd() < .1) dash = 1;
    } else {
      const dx = p.x - H.x, dz = p.z - H.z, d = hyp(dx, dz) || 1;
      if (d < 4.4) { ax = dx / d * 2; az = dz / d * 2; ax += -dz / d * b.j * 2; az += dx / d * b.j * 2; }
      ax -= p.x * .16; az -= p.z * .22;
      if (Math.abs(p.x) > AX - 1) ax -= Math.sign(p.x) * 1.6; if (Math.abs(p.z) > AZ - 1) az -= Math.sign(p.z) * 1.6;
      if (d < 1.9 && !p.cd && b.rnd() < .07) dash = 1;
    }
    for (const [x, z, r] of PIL) { const dx = p.x - x, dz = p.z - z, d = hyp(dx, dz); if (d < r + 1) { ax += dx / d * 1.2 - dz / d * .8; az += dz / d * 1.2 + dx / d * .8; } }
    const l = hyp(ax, az); if (l < .25) return { x: 0, y: 0, b: 0 };
    return { x: ax / l, y: -az / l, b: dash };
  }
};
