// はねかえりディスク: 壁で跳ね返る円盤を投げて当てる。手ぶらの時のボタンはダッシュ
import { DT, body, walk, bump, press, ev, finish, sole, hyp, clamp, turn, TAU } from '../core.js';
export const CURVE = 1.0; // 後出しボーナス: 発動者の円盤が相手の方へ曲がる強さ(rad/秒)
export const AX = 6.6, AZ = 4.4, PIL = [[-2.5, 0, .62], [2.5, 0, .62]], DR = .36, PR = .42, MAXB = 4, ADD = [780, 1080, 1320, 1500], MAD = 1500;
const SP = 7.8;
const nd = (m, x, z) => { m.d.push({ k: m.dn++, s: 2, o: -1, x, z, vx: 0, vz: 0, t: 0, b: 0, y: 0 }); return m.d.at(-1); };
export default {
  init(m) {
    m.d = []; m.dn = 0; m.p.forEach((p, k) => { const a = k / m.n * TAU + (m.n === 2 ? Math.PI / 2 : .7); Object.assign(p, body(Math.sin(a) * 5.2, Math.cos(a) * 3.2, Math.atan2(-Math.sin(a) * 5.2, -Math.cos(a) * 3.2)), { hd: 1, d: 0, cd: 0, th: 0 }); });
  },
  step(m, inp) {
    const hits = [], mad = m.c > MAD;
    if (m.st === 1 && ADD.includes(m.c)) { const d = nd(m, 0, 0); d.y = 9; ev(m, 'add'); if (m.c === MAD) ev(m, 'mad'); }
    for (const p of m.p) {
      const I = inp[p.i], hit = press(p, I); if (p.safe) continue;
      if (p.out) { p.vy -= 18 * DT; p.y = Math.max(0, p.y + p.vy * DT); p.x = clamp(p.x + p.vx * DT, -AX, AX); p.z = clamp(p.z + p.vz * DT, -AZ, AZ); if (!p.y) { p.vx *= .9; p.vz *= .9; } continue; }
      if (p.cd) p.cd--; if (p.th) p.th--;
      if (m.st !== 1) { p.vx *= .8; p.vz *= .8; }
      else if (p.d) { p.d--; if (!p.d) { p.vx *= .5; p.vz *= .5; } }
      else {
        walk(p, I, p.th > 6 ? 2.4 : p.hd ? 4.7 : 5.3, 40, 40);
        if (hit && p.hd && !p.th) { // 投げる。向きは少しだけ相手に寄せる
          let a = p.f; if (hyp(I.x, I.y) > .3) a = Math.atan2(I.x, -I.y); let bd = .26, ba = a; for (const q of m.p) if (q !== p && !q.out && !q.safe) { const c = Math.atan2(q.x + q.vx * .12 - p.x, q.z + q.vz * .12 - p.z), e = Math.abs(turn(a, c, 9) - a); if (e < bd) { bd = e; ba = turn(a, c, .2); } }
          p.f = ba; p.hd--; p.th = 16; const d = nd(m, p.x + Math.sin(ba) * .55, p.z + Math.cos(ba) * .55); Object.assign(d, { s: 1, o: p.i, vx: Math.sin(ba) * SP, vz: Math.cos(ba) * SP, cv: p.tr }); ev(m, 'throw', p.i);
        } else if (hit && !p.hd && !p.cd) { let a = p.f; if (hyp(I.x, I.y) > .2) a = Math.atan2(I.x, -I.y); p.f = a; p.vx = Math.sin(a) * 11; p.vz = Math.cos(a) * 11; p.d = 10; p.cd = 66; ev(m, 'dash', p.i); }
      }
      p.x += p.vx * DT; p.z += p.vz * DT;
      for (const [x, z, r] of PIL) { const dx = p.x - x, dz = p.z - z, d = hyp(dx, dz) || 1; if (d < r + PR) { p.x = x + dx / d * (r + PR); p.z = z + dz / d * (r + PR); } }
      p.x = clamp(p.x, -AX + PR, AX - PR); p.z = clamp(p.z, -AZ + PR, AZ - PR);
    }
    bump(m.p, PR, () => { });
    for (const d of m.d) {
      if (d.y) { d.y = Math.max(0, d.y - 9 * DT); if (!d.y && mad) { d.s = 1; d.o = -1; d.b = 1; const a = d.k * 2.4; d.vx = Math.sin(a) * 7; d.vz = Math.cos(a) * 7; } continue; }
      if (d.s === 1) {
        if (d.cv && d.b < 3) { let q = null, bd = 99; for (const p of m.p) if (p.i !== d.o && !p.out && !p.safe) { const l = hyp(p.x - d.x, p.z - d.z), f = ((p.x - d.x) * d.vx + (p.z - d.z) * d.vz) / l / (hyp(d.vx, d.vz) || 1); if (f > .1 && l < bd) { bd = l; q = p; } } if (q) { const a = Math.atan2(d.vx, d.vz), v = hyp(d.vx, d.vz); let e = (Math.atan2(q.x - d.x, q.z - d.z) - a) % TAU; if (e > Math.PI) e -= TAU; if (e < -Math.PI) e += TAU; const n = a + clamp(e, -CURVE * DT, CURVE * DT); d.vx = Math.sin(n) * v; d.vz = Math.cos(n) * v; } }
        d.t++; d.x += d.vx * DT; d.z += d.vz * DT; let h = 0;
        if (Math.abs(d.x) > AX - DR && d.x * d.vx > 0) { d.vx *= -1; d.x = Math.sign(d.x) * (AX - DR); h = 1; } if (Math.abs(d.z) > AZ - DR && d.z * d.vz > 0) { d.vz *= -1; d.z = Math.sign(d.z) * (AZ - DR); h = 1; }
        for (const [x, z, r] of PIL) { const dx = d.x - x, dz = d.z - z, l = hyp(dx, dz) || 1; if (l < r + DR) { const nx = dx / l, nz = dz / l, v = d.vx * nx + d.vz * nz; if (v < 0) { d.vx -= 2 * v * nx; d.vz -= 2 * v * nz; h = 1; } d.x = x + nx * (r + DR); d.z = z + nz * (r + DR); } }
        if (h) { d.b++; d.vx *= 1.07; d.vz *= 1.07; ev(m, 'wall', -1, { d: d.k, x: +d.x.toFixed(2), z: +d.z.toFixed(2) }); if (d.b > MAXB && !mad) { d.s = 2; d.vx *= .5; d.vz *= .5; } }
        if (d.s !== 1 || m.st !== 1) continue;
        for (const p of m.p) {
          if (p.out || p.safe || (p.i === d.o && !d.b && d.t < 90)) continue; const dx = d.x - p.x, dz = d.z - p.z, l = hyp(dx, dz) || 1; if (l > PR + DR - .06) continue;
          // 円盤を持って正面で受けると弾ける。ただし持っていた円盤は落とす
          if (p.hd && !p.th && (dx * Math.sin(p.f) + dz * Math.cos(p.f)) / l > .35) { const nx = dx / l, nz = dz / l, v = d.vx * nx + d.vz * nz; if (v < 0) { d.vx -= 2 * v * nx; d.vz -= 2 * v * nz; } d.o = p.i; d.b = 0; d.t = 0; d.cv = p.tr; p.hd--; p.th = 14; const q = nd(m, p.x - nx * .3, p.z - nz * .3); q.vx = -nx * 5 + nz * 2; q.vz = -nz * 5 - nx * 2; q.t = -26; ev(m, 'parry', p.i, { x: +d.x.toFixed(2), z: +d.z.toFixed(2) }); break; }
          // 自分の円盤が戻ってきた時は、手ぶらで正面を向いていれば受け止める
          if (p.i === d.o && !p.hd && (dx * Math.sin(p.f) + dz * Math.cos(p.f)) / l > .2) { p.hd++; p.th = 6; d.s = 0; ev(m, 'catch', p.i); break; }
          p.hx = d.vx; p.hz = d.vz; p.by = d.o; if (!hits.includes(p)) hits.push(p);
        }
      } else if (d.s === 2) {
        d.t++; d.x = clamp(d.x + d.vx * DT, -AX + DR, AX - DR); d.z = clamp(d.z + d.vz * DT, -AZ + DR, AZ - DR); d.vx *= .94; d.vz *= .94; for (const [x, z, r] of PIL) { const dx = d.x - x, dz = d.z - z, l = hyp(dx, dz) || 1; if (l < r + DR) { d.x = x + dx / l * (r + DR); d.z = z + dz / l * (r + DR); } }
        if (d.t > 0 && m.st === 1) for (const p of m.p) if (!p.out && !p.safe && p.hd < 1 && !p.th && hyp(d.x - p.x, d.z - p.z) < .78) { p.hd++; d.s = 0; ev(m, 'get', p.i); break; }
      }
    }
    m.d = m.d.filter(d => d.s);
    if (hits.length) { const L = sole(m, hits); if (L) { L.out = 1; L.vy = 6; L.vx = L.hx * .5; L.vz = L.hz * .5; ev(m, 'hit', L.i, { by: L.by }); finish(m, L); } else for (const p of hits) ev(m, 'hit', p.i, { by: p.by }); for (const d of m.d) if (d.s === 1 && m.st === 1) { d.s = 2; d.vx *= .3; d.vz *= .3; } }
  },
  bot(m, p, b) {
    if (m.st !== 1 || p.out || p.safe) return { x: 0, y: 0, b: 0 };
    let ax = 0, az = 0, j = 0; if (!(m.c % 24) || b.j == null) { b.j = b.rnd() - .5; b.e = (b.rnd() - .5) * .4; }
    // よける
    let dg = 0; for (const d of m.d) if (d.s === 1 && !(d.o === p.i && !d.b)) { const rx = p.x - d.x, rz = p.z - d.z, v = hyp(d.vx, d.vz) || 1, t = (rx * d.vx + rz * d.vz) / v / v; if (t > 0 && t < .62) { const cx = rx - d.vx * t, cz = rz - d.vz * t, l = hyp(cx, cz); if (l < 1.05) { const s = l > .05 ? 1 / l : 0; ax += (s ? cx * s : d.vz / v) * 3; az += (s ? cz * s : -d.vx / v) * 3; dg = t; if (b.dk !== d.k + d.b * 100) { b.dk = d.k + d.b * 100; b.ok = b.rnd() < (d.b ? .86 : .93); } } } }
    if (dg && !b.ok) { ax = az = dg = 0; }
    let q = null, bd = 99; for (const o of m.p) if (o !== p && !o.out && !o.safe) { const d = hyp(o.x - p.x, o.z - p.z) - (o.hd ? 0 : 1.5); if (d < bd) { bd = d; q = o; } }
    if (!dg) {
      if (!p.hd) { let l = null, ld = 99; for (const d of m.d) if (d.s === 2 && !d.y) { const e = hyp(d.x - p.x, d.z - p.z); if (e < ld) { ld = e; l = d; } } if (l) { ax = l.x - p.x; az = l.z - p.z; if (ld > 2.5 && !p.cd && b.rnd() < .02) j = 1; } else { ax = -p.x * .3 + b.j * 3; az = -p.z * .3 + (b.j > 0 ? 1 : -1); } }
      else if (q) { const dx = q.x + q.vx * .2 - p.x, dz = q.z + q.vz * .2 - p.z, l = hyp(dx, dz) || 1, near = l < 3.4 ? -1 : l > 4.8 ? 1 : 0; ax = dx / l * near + dz / l * b.j * 2.4; az = dz / l * near - dx / l * b.j * 2.4; ax -= p.x * .08; az -= p.z * .1; if (!p.th && m.c > 50 && l < 6.5 && b.rnd() < (q.hd ? .004 : .018)) { const a = Math.atan2(dx, dz) + b.e; return { x: Math.sin(a), y: -Math.cos(a), b: 1 }; } }
    }
    const l = hyp(ax, az); return l < .2 ? { x: 0, y: 0, b: j } : { x: ax / l, y: -az / l, b: j };
  }
};
