// 乱数・入力・移動など、全ミニゲーム共通の部品。状態はすべてただのJSONにしておき、
// 通信で丸ごと送ったり、巻き戻して計算し直したりできるようにする。
export const HZ = 60, DT = 1 / 60, TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const hyp = Math.hypot;
export const sgn = v => v < 0 ? -1 : v > 0 ? 1 : 0;

export function rnd(s) {
  let t = s.rs = (s.rs + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ t >>> 15, 1 | t);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
export const ri = (s, n) => Math.floor(rnd(s) * n);
export const rr = (s, a, b) => a + rnd(s) * (b - a);
export function shuffle(s, a) {
  for (let i = a.length - 1; i > 0; i--) { const j = ri(s, i + 1);[a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// 入力: x,y = -1..1 / b = 押しっぱなし / n = 押した回数(0-255)。回数で送ると通信で取りこぼしても押したことが伝わる
export const NOIN = Object.freeze({ x: 0, y: 0, b: 0, n: 0 });
export function press(p, inp) {
  if (p.n === inp.n) return false;
  const first = p.n < 0; p.n = inp.n; return !first;
}
export function ev(m, y, p, o) {
  m.ev.push({ k: ++m.en, t: m.t, y, p: p ?? -1, ...o });
}
export function trimEv(m, keep = 45) { while (m.ev.length && m.ev[0].t < m.t - keep) m.ev.shift(); }

// じゃんけん 0=グー 1=チョキ 2=パー
export const beats = (a, b) => (b - a + 3) % 3 === 1;
export const winOf = h => (h + 2) % 3;
export const loseOf = h => (h + 1) % 3;

// 平面移動。y上がカメラの奥(-z)
export function walk(p, inp, sp, acc, fr) {
  let ix = inp.x, iz = -inp.y; const l = hyp(ix, iz);
  if (l > 1) { ix /= l; iz /= l; }
  if (l > .15) {
    const dx = ix * sp - p.vx, dz = iz * sp - p.vz, d = hyp(dx, dz), k = Math.min(d, acc * DT);
    if (d > 1e-5) { p.vx += dx / d * k; p.vz += dz / d * k; }
    p.f = turn(p.f, Math.atan2(ix, iz), 14 * DT);
  } else {
    const v = hyp(p.vx, p.vz), k = Math.min(v, fr * DT);
    if (v > 1e-5) { p.vx -= p.vx / v * k; p.vz -= p.vz / v * k; }
  }
}
export function turn(a, b, k) {
  let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
  return a + clamp(d, -k * Math.max(1, Math.abs(d) * 1.2), k * Math.max(1, Math.abs(d) * 1.2));
}
export const body = (x, z, f = 0) => ({ x, y: 0, z, vx: 0, vy: 0, vz: 0, f });

// 円どうしの押し合い
export function bump(ps, r, push, on) {
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const a = ps[i], b = ps[j]; if (a.out || b.out || a.safe || b.safe) continue;
    if (Math.abs(a.y - b.y) > 1) continue;
    let dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz);
    if (d >= r * 2) continue;
    if (d < 1e-4) { dx = 1; dz = 0; d = 1; }
    const nx = dx / d, nz = dz / d, o = (r * 2 - d) / 2;
    a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
    push(a, b, nx, nz); on?.(a, b);
  }
}

export const READY = 150;               // 「よーい…スタート！」まで
export const END = 150;                 // 決着後の余韻
export function finish(m, p, o) {
  if (m.st === 2) return;
  m.st = 2; m.et = 0; m.lose = p.i; ev(m, 'lose', p.i, o);
}
// 同時にやられた時: 1人なら決着、複数ならその人たちだけで続行(残りは安全圏へ)
export function sole(m, hits) {
  if (!hits.length) return null;
  if (hits.length === 1) return hits[0];
  const live = m.p.filter(p => !p.safe);
  if (hits.length < live.length) for (const p of live) if (!hits.includes(p)) { p.safe = 1; ev(m, 'safe', p.i); }
  ev(m, 'again', -1, { who: hits.map(p => p.i) });
  return null;
}
export const live = m => m.p.filter(p => !p.safe && !p.out);
