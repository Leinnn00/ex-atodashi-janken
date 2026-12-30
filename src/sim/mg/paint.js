// ペンキぬりたて: ローラーで走った床が自分の色になる。ぬりたては塗り返せるが、1秒でかわくともう変わらない。いちばん狭い人の負け
// 床はN×Nのマス。1マス1文字の文字列(m.g)で持つ(通信で丸ごと送る)。値: 0=白 / 1+席*5+しめり具合(4→0。0でかわく)
import { DT, body, walk, bump, press, ev, finish, hyp, clamp, rnd, TAU } from '../core.js';
export const N = 34, TIME = 20 * 60, DRY = 16, WET = 4, RAD = .56, WIDE = 1.15, SPD = 5, HEAVY = .5, CR = 1.6, PR = .46;
export const half = n => n === 2 ? 5.2 : n === 3 ? 6.1 : 6.8;
const buf = new Uint8Array(N * N), cache = {}; let took = 0;
export const open = g => { for (let i = 0; i < buf.length; i++) buf[i] = g.charCodeAt(i) - 48; return buf; };
const pack = () => String.fromCharCode(...buf.map(v => v + 48)); export const who = v => v ? Math.floor((v - 1) / 5) : -1, wet = v => v ? (v - 1) % 5 : 0;
// 角の丸い四角。0より大きければ外
export const edge = (x, z, R) => { const a = Math.abs(x) - (R - CR), b = Math.abs(z) - (R - CR); return a > 0 && b > 0 ? hyp(a, b) - CR : Math.max(a, b) - CR; };
export const floor = n => cache[n] || (cache[n] = (() => { const R = half(n), s = R * 2 / N, ok = new Uint8Array(N * N); let c = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (edge(-R + (i + .5) * s, -R + (j + .5) * s, R) < 0) { ok[j * N + i] = 1; c++; } return { ok, c, R, s }; })());
const count = (b, n) => { const a = Array(n).fill(0); for (let i = 0; i < b.length; i++) if (b[i]) a[who(b[i])]++; return a; };
export const areas = m => count(open(m.g), m.n);
const cell = (F, x, z) => clamp(Math.floor((z + F.R) / F.s), 0, N - 1) * N + clamp(Math.floor((x + F.R) / F.s), 0, N - 1);
export const rad = p => RAD * (p.tr ? WIDE : 1) * (p.d ? 1.15 : 1);
// 塗れるのは 白い床と、ほかの人の かわいていない色(hard: すぐかわく人の席)
const can = (v, k, hard) => !v || who(v) !== k && wet(v) > 0 && who(v) !== hard;
function dab(F, x, z, r, k, hard) { let ch = 0; const s = F.s, i0 = Math.max(0, Math.floor((x - r + F.R) / s)), i1 = Math.min(N - 1, Math.floor((x + r + F.R) / s)), j0 = Math.max(0, Math.floor((z - r + F.R) / s)), j1 = Math.min(N - 1, Math.floor((z + r + F.R) / s)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * N + i; if (F.ok[q] && can(buf[q], k, hard) && hyp(-F.R + (i + .5) * s - x, -F.R + (j + .5) * s - z) < r) { if (buf[q]) took++; buf[q] = 1 + k * 5 + WET; ch++; } } return ch; }
export default {
  init(m) {
    const F = floor(m.n), r = F.R * .62; m.g = '0'.repeat(N * N); m.ho = -1;
    m.p.forEach((p, k) => { const a = k / m.n * TAU + (m.n === 2 ? Math.PI / 2 : m.n === 4 ? Math.PI / 4 : 0); Object.assign(p, body(Math.sin(a) * r, Math.cos(a) * r, a + Math.PI), { d: 0, cd: 0, sn: 0, im: 0, hv: 0 }); });
  },
  step(m, inp) {
    const F = floor(m.n), R = F.R - PR;
    for (const p of m.p) {
      const I = inp[p.i], hit = press(p, I); if (p.cd) p.cd--; if (p.im) p.im--;
      if (m.st !== 1) { p.vx *= .85; p.vz *= .85; }
      else if (p.sn) { p.sn--; p.vx *= .9; p.vz *= .9; }
      else if (p.d) { p.d--; if (!p.d) { p.vx *= .5; p.vz *= .5; } }
      else if (hit && !p.cd) { let a = p.f; if (hyp(I.x, I.y) > .2) a = Math.atan2(I.x, -I.y); p.f = a; p.vx = Math.sin(a) * 12.5; p.vz = Math.cos(a) * 12.5; p.d = 11; p.cd = 130; ev(m, 'dash', p.i); }
      else walk(p, I, SPD * (1 - p.hv), 34, 30);
      p.x += p.vx * DT; p.z += p.vz * DT;
      // 壁(角は丸い)
      const e = edge(p.x, p.z, F.R) + PR; if (e > 0) { const a = Math.abs(p.x) - (F.R - CR), b = Math.abs(p.z) - (F.R - CR); let nx = 0, nz = 0; if (a > 0 && b > 0) { const l = hyp(a, b); nx = a / l; nz = b / l; } else if (a > b) nx = 1; else nz = 1; nx *= p.x < 0 ? -1 : 1; nz *= p.z < 0 ? -1 : 1; p.x -= nx * e; p.z -= nz * e; const v = p.vx * nx + p.vz * nz; if (v > 0) { p.vx -= nx * v * 1.1; p.vz -= nz * v * 1.1; } p.x = clamp(p.x, -R, R); p.z = clamp(p.z, -R, R); }
    }
    let sp = null;
    bump(m.p, PR, (a, b, nx, nz) => {
      if (m.st !== 1) return; const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rel <= 0) return;
      const A = a.d > 0, B = b.d > 0; if (A && B) { a.d = b.d = 0; a.vx = -nx * 5; a.vz = -nz * 5; b.vx = nx * 5; b.vz = nz * 5; a.sn = b.sn = 10; ev(m, 'bonk', a.i, { q: b.i }); return; }
      if (!A && !B) { a.vx -= nx * rel * .55; a.vz -= nz * rel * .55; b.vx += nx * rel * .55; b.vz += nz * rel * .55; return; }
      const h = A ? a : b, o = A ? b : a, s = A ? 1 : -1; h.d = 0; h.vx = -nx * s * 1.5; h.vz = -nz * s * 1.5; if (o.im) { ev(m, 'bonk', h.i, { q: o.i }); return; }
      // はじき飛ばして その場に自分の色をぶちまける。続けて狙われないよう しばらく当たらなくなる
      o.d = 0; o.vx = nx * s * 9; o.vz = nz * s * 9; o.sn = 32; o.im = 170; (sp ||= []).push([o.x, o.z, h.k]); ev(m, 'splat', h.i, { q: o.i, x: +o.x.toFixed(2), z: +o.z.toFixed(2) });
    });
    if (m.st !== 1) return; open(m.g);
    // 3人以上のとき、はっきり最下位の人の色は すぐかわく(2人がかりで消されつづけないように)
    m.ho = -1; if (m.n > 2 && m.c > 180) { const a = count(buf, m.n), s = [...a].sort((x, y) => x - y); if (s[1] - s[0] > 12) m.ho = a.indexOf(s[0]); }
    if (sp) for (const [x, z, k] of sp) dab(F, x, z, 1.25, k, m.ho);
    if (m.c % DRY === 0) for (let i = 0; i < buf.length; i++) if (wet(buf[i])) buf[i]--;
    // 塗る順番は毎コマ入れ替える(重なった所の損得をなくす)。人の色を塗り返している間は ローラーが重い
    for (let j = 0; j < m.n; j++) { const p = m.p[(j + m.c) % m.n]; if (p.sn) continue; const q = Math.min(1, hyp(p.vx, p.vz) / 3) * .28; took = 0; const ch = dab(F, p.x + Math.sin(p.f) * q, p.z + Math.cos(p.f) * q, rad(p), p.k, m.ho), t = ch > 1 ? took / ch * HEAVY : 0; p.hv += (t - p.hv) * (t > p.hv ? .25 : .08); }
    m.g = pack(); let live = m.c < 300 || m.c % 10; if (!live) for (let i = 0; i < buf.length && !live; i++) if (F.ok[i] && (!buf[i] || wet(buf[i]))) live = 1;
    if (m.c >= TIME || !live) { const a = count(buf, m.n); let L = m.p[0]; for (const p of m.p.slice(1)) { const d = a[p.k] - a[L.k] || p.tr - L.tr || (rnd(m) < .5 ? -1 : 1); if (d < 0) L = p; } finish(m, L); }
  },
  bot(m, p, b) {
    if (m.st !== 1) return { x: 0, y: 0, b: 0 }; const F = floor(m.n); if (b.sk == null) { b.sk = m.bs?.[p.i] ?? b.rnd(); b.a = p.f; b.nx = 0; }
    let dash = 0; if (m.c >= b.nx) {
      b.nx = m.c + Math.round(34 - b.sk * 28); open(m.g); let best = -99, ba = b.a; const len = 1.6 + b.sk * 2.6, rw = rad(p) * .7, nz = 3.2 - b.sk * 2.9;
      // 白い所が一番。ほかの人の色は 乾きそうなものほど価値がある。人の近くは塗り返されやすいので さける
      const val = v => !v ? 1 : who(v) === p.k || !wet(v) || who(v) === m.ho ? 0 : .75 + (WET - wet(v)) * .12;
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, sx = Math.sin(a), sz = Math.cos(a); let s = Math.cos(a - b.a) * .5 + (b.rnd() - .5) * nz; for (let d = .45, w = 1; d < len; d += .4, w *= .9) for (const o of [-rw, 0, rw]) { const x = p.x + sx * d + sz * o, z = p.z + sz * d - sx * o; if (edge(x, z, F.R) > -.1) { s -= .5 * w; continue; } s += val(buf[cell(F, x, z)]) * w; } for (const o of m.p) if (o !== p) { const x = o.x - p.x, z = o.z - p.z, d = hyp(x, z); if (d < 3) s -= (x * sx + z * sz) / (d || 1) * (3 - d) * .6 * b.sk; } if (s > best) { best = s; ba = a; } }
      if (best < 2.4) { let bd = 1e9; for (let i = 0; i < buf.length; i++) if (F.ok[i] && can(buf[i], p.k, m.ho)) { const x = -F.R + (i % N + .5) * F.s - p.x, z = -F.R + (Math.floor(i / N) + .5) * F.s - p.z, d = hyp(x, z) + b.rnd() * (2.5 - b.sk * 2.2); if (d < bd && d > .4) { bd = d; ba = Math.atan2(x, z); } } }
      b.a = ba; if (!p.cd && best > 5 + b.sk && b.rnd() < .1 + b.sk * .8) dash = 1;
      if (!p.cd) for (const o of m.p) if (o !== p && !o.im) { const x = o.x + o.vx * .1 - p.x, z = o.z + o.vz * .1 - p.z, d = hyp(x, z); if (d < 1.9 && b.rnd() < b.sk * .5) { b.a = Math.atan2(x, z) + (b.rnd() - .5) * (1 - b.sk) * .8; dash = 1; } }
    }
    return { x: Math.sin(b.a), y: -Math.cos(b.a), b: dash };
  }
};
