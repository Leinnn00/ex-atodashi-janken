// ふちドンすもう: ダッシュで押し出す。足場の外側の輪が順番に落ちる
import { DT, body, walk, bump, press, ev, finish, hyp, TAU, sole } from '../core.js';
export const RINGS = [[7.6, 0], [5.8, 480], [4.6, 840], [3.4, 1140], [2.3, 1440], [0, 1800]];
export const WARN = 90;
export const radius = c => { let r = RINGS[0][0]; for (const [q, t] of RINGS) if (c >= t) r = q; return r; };
const PR = .55;
export default {
  init(m) {
    m.p.forEach((p, k) => { const a = k / m.n * TAU + (m.n === 2 ? Math.PI / 2 : Math.PI / 4 * (m.n === 4 ? 1 : 0)); Object.assign(p, body(Math.sin(a) * 3.6, Math.cos(a) * 3.6, a + Math.PI), { d: 0, cd: 0, ch: 0, by: -1, bt: 0 }); });
    m.r = RINGS[0][0]; m.lb = 0;
  },
  step(m, inp) {
    const r0 = m.r; m.r = radius(m.c);
    if (m.r !== r0) ev(m, 'ring', -1, { r: r0 });
    if (m.st === 1 && RINGS.some(([, t]) => t && m.c === t - WARN)) ev(m, 'warn');
    const outs = [];
    for (const p of m.p) {
      const I = inp[p.i], hit = press(p, I);
      if (p.out) { p.vy -= 24 * DT; p.x += p.vx * DT; p.z += p.vz * DT; p.y += p.vy * DT; continue; }
      if (m.st === 1) {
        if (p.cd) p.cd--;
        if (p.bt) p.bt--;
        if (p.d) { p.d--; if (!p.d) { p.vx *= .55; p.vz *= .55; } }
        else if (hit && !p.cd) {
          let a = p.f; if (hyp(I.x, I.y) > .2) a = Math.atan2(I.x, -I.y);
          p.f = a; p.vx = Math.sin(a) * 13; p.vz = Math.cos(a) * 13; p.d = 10; p.cd = 62; ev(m, 'dash', p.i);
        } else walk(p, I, 5, p.bt ? 15 : 26, p.bt ? 13 : 16);
      } else { p.vx *= .9; p.vz *= .9; }
      p.x += p.vx * DT; p.z += p.vz * DT;
      if (hyp(p.x, p.z) > m.r + .12) { outs.push(p); }
    }
    bump(m.p, PR, (a, b, nx, nz) => {
      const va = a.vx * nx + a.vz * nz, vb = b.vx * nx + b.vz * nz, rel = va - vb;
      if (rel <= 0) return;
      const pa = a.d ? 1.15 : 1, pb = b.d ? 1.15 : 1, ka = a.tr ? .95 : 1, kb = b.tr ? .95 : 1;
      const hot = a.d || b.d, J = hot ? (m.n > 2 ? .72 : 1) * (rel * .5 + 1.4) * Math.min(1.35, .55 + m.c / 1300) : rel * .56;
      // ぶつけた側は少し止まり、ぶつけられた側が飛ぶ
      const ja = J * (b.d && !a.d ? 1.25 : a.d && !b.d ? .55 : .95) * pb * ka, jb = J * (a.d && !b.d ? 1.25 : b.d && !a.d ? .55 : .95) * pa * kb;
      a.vx -= nx * ja; a.vz -= nz * ja; b.vx += nx * jb; b.vz += nz * jb;
      if (a.d || b.d) { a.bt = Math.max(a.bt, 24); b.bt = Math.max(b.bt, 24); }
      a.d = b.d = 0; a.by = b.i; b.by = a.i;
      if (!hot && (rel < 2.5 || m.c - m.lb < 12)) return; m.lb = m.c;
      ev(m, rel > 7 ? 'smash' : 'bonk', a.i, { q: b.i, x: +((a.x + b.x) / 2).toFixed(2), z: +((a.z + b.z) / 2).toFixed(2) });
    });
    if (m.st === 1 && outs.length) {
      outs.sort((a, b) => hyp(b.x, b.z) - hyp(a.x, a.z));
      const p = outs[0]; p.out = 1; p.vy = 1; ev(m, 'fall', p.i, { by: p.by }); finish(m, p);
    }
  },
  bot(m, p, b) {
    if (m.st !== 1) return { x: 0, y: 0, b: 0 };
    const d0 = hyp(p.x, p.z), R = m.r, soon = RINGS.some(([, t]) => t && m.c > t - WARN && m.c < t), safe = (soon ? (RINGS.find(([, t]) => t > m.c) || [R])[0] : R) - 1.1;
    let q = null, bd = 99; for (const o of m.p) if (o !== p && !o.out) { const d = hyp(o.x - p.x, o.z - p.z) - hyp(o.x, o.z) * .15; if (d < bd) { bd = d; q = o; } }
    if (!(m.c % 14) || !b.g) b.g = { a: (b.rnd() - .5) * 1.1, s: b.rnd() };
    let tx, tz, dash = 0;
    if (d0 > safe) { tx = -p.x; tz = -p.z; if (d0 > R - .8 && p.bt < 6 && b.rnd() < .12) dash = 1; }
    else {
      // 相手の内側に回り込んで外へ押す
      const l = hyp(q.x, q.z) || 1, ax = q.x - q.x / l * 1.4, az = q.z - q.z / l * 1.4;
      const k = b.g.s < .55 ? 1 : 0; tx = (k ? ax : q.x) - p.x; tz = (k ? az : q.z) - p.z;
      const dx = q.x + q.vx * .12 - p.x, dz = q.z + q.vz * .12 - p.z, d = hyp(dx, dz);
      if (d < 2.6 && !p.cd && b.rnd() < .075) { const ex = p.x + dx / d * 2.4, ez = p.z + dz / d * 2.4; if (hyp(ex, ez) < safe + .8) { dash = 1; tx = dx; tz = dz; } }
      else if (q.d && d < 2.2) { tx = -dz; tz = dx; }
    }
    const a = Math.atan2(tx, tz) + (dash ? b.g.a * .3 : b.g.a * .6);
    return { x: Math.sin(a), y: -Math.cos(a), b: dash };
  }
};
