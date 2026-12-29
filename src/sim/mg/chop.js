// 首トン！: 壁も端もない小さな星を走りつづけ、相手の背後から手刀を打つ。
// 位置は星の中心から見た向き(長さ1の x,y,z)、進む向きは a,b,c で持つ
import { DT, press, ev, finish, sole, clamp, rnd, hyp } from '../core.js';
export const R1 = 4.1, SHR = [360, 1300], SUD = [1020, 1560], REACH = 1.2, CH = 15, V = 4.3;
export const STEP = 9, LIFE = 22;                   // 足あとの間隔(コマ)と残る個数
export const r0 = n => 4.1 + n * .78;                 // 人数が多いほど大きい星から始まる
export const radius = (c, n) => r0(n) + (R1 - r0(n)) * clamp((c - SHR[0]) / (SHR[1] - SHR[0]), 0, 1) - 1.1 * clamp((c - 1800) / 1200, 0, 1);
// これより前から打つと弾かれる(-1=真後ろだけ 1=どこからでも)。時間がたつと正面からでも決まるようになる
export const back = c => -.34 + 1.62 * clamp((c - SUD[0]) / (SUD[1] - SUD[0]), 0, 1);
const dot = (p, q) => p.x * q.x + p.y * q.y + p.z * q.z;
const memo = new Map();
// じゃまな岩。種から決まるので通信しない
export function rocks(sd) {
  if (memo.has(sd)) return memo.get(sd); const s = { rs: sd }, L = [];
  for (let i = 0; L.length < 7 && i < 200; i++) { const y = rnd(s) * 2 - 1, a = rnd(s) * 6.283, q = Math.sqrt(1 - y * y), r = { x: Math.cos(a) * q, y, z: Math.sin(a) * q, r: .42 + rnd(s) * .3, k: Math.floor(rnd(s) * 3) }; if (Math.abs(y) < .28 || L.some(o => dot(o, r) > .62)) continue; L.push(r); }
  if (memo.size > 8) memo.clear(); memo.set(sd, L); return L;
}
// Aから見たBの方向(星の表面にそった長さ1の向き)と距離
export function toward(p, q, R) { const d = clamp(dot(p, q), -1, 1); let x = q.x - p.x * d, y = q.y - p.y * d, z = q.z - p.z * d; const l = hyp(x, y, z) || 1; return { x: x / l, y: y / l, z: z / l, d: Math.acos(d) * R }; }
const face = (p, t) => p.a * t.x + p.b * t.y + p.c * t.z;
export const side = (p, t) => { const rx = p.b * p.z - p.c * p.y, ry = p.c * p.x - p.a * p.z, rz = p.a * p.y - p.b * p.x; return rx * t.x + ry * t.y + rz * t.z; };
function fix(p) { let l = hyp(p.x, p.y, p.z) || 1; p.x /= l; p.y /= l; p.z /= l; const d = p.a * p.x + p.b * p.y + p.c * p.z; p.a -= d * p.x; p.b -= d * p.y; p.c -= d * p.z; l = hyp(p.a, p.b, p.c) || 1; p.a /= l; p.b /= l; p.c /= l; }
function rot(p, t) { const s = Math.sin(t), k = Math.cos(t), rx = p.b * p.z - p.c * p.y, ry = p.c * p.x - p.a * p.z, rz = p.a * p.y - p.b * p.x; p.a = p.a * k + rx * s; p.b = p.b * k + ry * s; p.c = p.c * k + rz * s; }
function go(p, d, R) { const t = d / R, s = Math.sin(t), k = Math.cos(t), { x, y, z, a, b, c } = p; p.x = x * k + a * s; p.y = y * k + b * s; p.z = z * k + c * s; p.a = a * k - x * s; p.b = b * k - y * s; p.c = c * k - z * s; }
export default {
  init(m) {
    m.sd = Math.floor(rnd(m) * 2 ** 30); m.p.forEach(p => { p.ft = []; });
    // 赤道に等間隔。となりの背中が見えないよう、上下たがいちがいの向きで始める
    m.p.forEach((p, k) => { const a = k / m.n * 6.283 + .4, u = k % 2 ? 1 : -1; Object.assign(p, { x: Math.sin(a), y: 0, z: Math.cos(a), a: Math.cos(a) * .5 * u, b: u, c: -Math.sin(a) * .5 * u, s: 0, d: 0, cd: 0, sn: 0, im: 0, kb: 0, w: 0, bo: 0, sub: p.tr ? 1 : 0 }); fix(p); });
  },
  step(m, inp) {
    const R = radius(m.c, m.n), B = back(m.c), K = rocks(m.sd), hits = [];
    for (const p of m.p) {
      const I = inp[p.i], hit = press(p, I); if (p.out || p.safe) continue;
      if (m.st !== 1) { p.s *= .8; go(p, p.s * DT, R); fix(p); continue; }
      if (p.cd) p.cd--; if (p.im) p.im--;
      let v = V, w = 2.75;
      if (p.sn) { p.sn--; v = p.kb; p.kb *= .86; w = 0; }
      else if (p.d) { p.d--; v = p.d > 6 ? 7.8 : 2.2; w = .5; }
      else {
        if (I.y < -.4) { v = V * .5; w = 3.9; }
        else if (p.cd > 20) v = V * .8;
        if (hit && !p.cd) {
          // 近くの相手の方へ 少しだけ体を向けて打つ
          let e = 9, r = 0; for (const q of m.p) if (q !== p && !q.out && !q.safe) { const t = toward(p, q, R), f = face(p, t); if (t.d < 2.1 && f > -.3 && t.d - f < e) { e = t.d - f; r = Math.atan2(side(p, t), f); } }
          rot(p, clamp(r, -1.15, 1.15)); p.w = 0; p.d = CH; p.cd = 52; ev(m, 'chop', p.i);
        }
      }
      p.w += (clamp(I.x, -1, 1) * w - p.w) * .28; if (!w) p.w = 0; rot(p, p.w * DT);
      if (p.bo) { p.bo--; if (!p.d && !p.sn) v *= 1.3; }
      p.s += (v - p.s) * (p.sn || p.d ? 1 : .16); go(p, p.s * DT, R);
      for (const o of K) { const t = toward(o, p, R), q = o.r * R / 5.4 + .4; if (t.d < q) { const s = Math.sin(q / R), k = Math.cos(q / R); p.x = o.x * k + t.x * s; p.y = o.y * k + t.y * s; p.z = o.z * k + t.z * s; } }
      fix(p);
      // 足あとを残す。前にいる人の足あとを踏むと加速するので、逃げる側は曲がって振り切る
      if (m.c % STEP === 0) { p.ft.push(+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)); if (p.ft.length > LIFE * 3) p.ft.splice(0, 3); }
      if (m.c % 3 === p.k % 3 && B < .9) for (const q of m.p) if (q !== p && !q.out && face(p, toward(p, q, R)) > .25) for (let i = 0; i < q.ft.length; i += 3) if ((p.x - q.ft[i]) ** 2 + (p.y - q.ft[i + 1]) ** 2 + (p.z - q.ft[i + 2]) ** 2 < (.55 / R) ** 2 && p.a * (q.ft[i + 3] - q.ft[i] || 0) + p.b * (q.ft[i + 4] - q.ft[i + 1] || 0) + p.c * (q.ft[i + 5] - q.ft[i + 2] || 0) > 0) { if (!p.bo) ev(m, 'track', p.i); p.bo = 16; }
    }
    // 体どうしの押し合い
    for (let i = 0; i < m.p.length; i++) for (let j = i + 1; j < m.p.length; j++) { const p = m.p[i], q = m.p[j]; if (p.out || q.out || p.safe || q.safe) continue; const t = toward(p, q, R); if (t.d < .8) { const e = (.8 - t.d) / 2 / R, u = toward(q, p, R); p.x -= t.x * e; p.y -= t.y * e; p.z -= t.z * e; q.x -= u.x * e; q.y -= u.y * e; q.z -= u.z * e; fix(p); fix(q); } }
    if (m.st !== 1) return;
    for (const p of m.p) if (p.d > 3 && p.d < CH && !p.out && !p.safe) for (const q of m.p) {
      if (q === p || q.out || q.safe || q.im) continue; const t = toward(p, q, R); if (t.d > REACH || face(p, t) < .3) continue;
      const u = toward(q, p, R), f = face(q, u);
      // 発動者は1回だけ 変わり身で打った人の後ろへ回り込む
      if (f < B && q.sub) { q.sub = 0; ev(m, 'kawari', q.i, { by: p.i, px: +q.x.toFixed(3), py: +q.y.toFixed(3), pz: +q.z.toFixed(3) }); const { x, y, z, a, b, c } = p; Object.assign(q, { x, y, z, a, b, c, d: 0, cd: 10, sn: 0, im: 40, bo: 0, w: 0 }); go(q, 3, R); fix(q); p.d = 3; q.ft = []; break; }
      if (f < B) { if (!hits.includes(q)) hits.push(q); q.by = p.i; p.d = 3; break; }
      // 正面から打つと弾かれ、くるっと背中を向けてしまう。打ち合いなら両方が弾かれる
      const both = q.d > 3; p.d = 0; p.sn = both ? 20 : 28; p.kb = both ? -5 : 3.4; if (!both) { rot(p, Math.PI); } p.im = both ? 20 : 0;
      if (both) { q.d = 0; q.sn = 20; q.kb = -5; q.im = 20; } else { q.sn = 0; q.cd = Math.min(q.cd, 6); }
      ev(m, 'clash', p.i, { q: q.i }); break;
    }
    const L = sole(m, hits); if (L) { L.out = 1; ev(m, 'ton', L.i, { by: L.by }); finish(m, L); } else for (const q of hits) { q.im = 60; ev(m, 'ton', q.i, { by: q.by }); }
  },
  bot(m, p, b) {
    if (m.st !== 1 || p.out || p.safe) return { x: 0, y: 0, b: 0 };
    const R = radius(m.c, m.n), B = back(m.c); let q = null, bd = 99, x = 0, y = 0, j = 0, th = null, td = 9;
    if (b.k == null || !(m.c % 25)) b.k = (b.rnd() - .5) * .8;
    for (const o of m.p) { if (o === p || o.out || o.safe) continue; const t = toward(p, o, R), u = toward(o, p, R), f = face(o, u); const s = t.d + (f > 0 && B < .6 ? 2.2 : 0) + (b.q === o.i ? -1 : 0); if (s < bd) { bd = s; q = o; } if (face(p, t) < -.25 && f > .3 && t.d < 3.4 && t.d < td) { td = t.d; th = t; } }
    if (!q) return { x: 0, y: 0, b: 0 }; b.q = q.i;
    // 見える範囲か足あとが頼り
    { const t = toward(p, q, R); if (t.d < 7.5 && face(p, t) > -.45) b.seen = m.c; if (B < .6 && m.c - (b.seen ?? -999) > 150) { const o = { x: b.k, y: 0, b: 0 }; if (m.c % 90 < 12) o.x = b.k > 0 ? 1 : -1; return o; } }
    if (th && b.see == null) b.see = b.rnd() < .6 ? 1 : 0; if (!th) b.see = null;
    if (th && b.see && B < .6) { const s = side(p, th) > 0 ? 1 : -1; x = -s; if (td < 1.9 && Math.floor(m.c / 40 + p.i) % 2) y = -1; x = s * (td < 2 ? -1 : 1); }
    else {
      const t0 = toward(p, q, R), u = toward(q, p, R), rear = face(q, u) < B - .1; const e = rear || t0.d > 4.2 ? .2 : 1.5, P = { x: q.x - q.a * e / R, y: q.y - q.b * e / R, z: q.z - q.c * e / R }; let l = hyp(P.x, P.y, P.z); P.x /= l; P.y /= l; P.z /= l;
      const t = toward(p, P, R); x = clamp(Math.atan2(side(p, t), face(p, t)) * 2.2 + b.k, -1, 1); if (face(p, t) < .35 && t.d < 4.2 && (t.d < 1.6 || b.k > -.05)) y = -1; if (B > .6 && b.k > .22) y = -1;
      if (t0.d < 1.75 && face(p, t0) > (B > .6 ? -.2 : .6) && !p.cd && b.rnd() < (rear ? .11 : .003)) j = 1;
    }
    for (const o of rocks(m.sd)) { const t = toward(p, o, R); if (t.d < 1.5 && face(p, t) > .7) x = side(p, t) > 0 ? -1 : 1; }
    return { x, y, b: j };
  }
};
