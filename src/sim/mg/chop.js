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
    m.p.forEach((p, k) => { const a = k / m.n * 6.283 + .4, u = k % 2 ? 1 : -1; Object.assign(p, { x: Math.sin(a), y: 0, z: Math.cos(a), a: Math.cos(a) * .5 * u, b: u, c: -Math.sin(a) * .5 * u, s: 0, d: 0, cd: 0, sn: 0, im: 0, kb: 0, w: 0, bo: 0 }); fix(p); });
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
      if (q === p || q.out || q.safe || q.im) continue; const t = toward(p, q, R); if (t.d > REACH + Math.max(0, m.c - 1800) / 600 || face(p, t) < .3) continue;   // 30秒を過ぎたら だんだん手が長くなり、必ず終わる
      const u = toward(q, p, R), f = face(q, u);
      const gd = q.cd > 30 && !q.sn;   // 打った直後は構えができている
      if (f < B || (p.tr && !(gd && !q.tr) && p.d < CH - 3)) { if (!hits.includes(q)) hits.push(q);   // 後出しボーナス: 正面からでも決まる。ただし相手もちょうど打っていれば弾かれる
        q.by = p.i; p.d = 3; break; }
      // 正面から打つと弾かれ、くるっと背中を向けてしまう。ふつうの人どうしの打ち合いなら両方が弾かれる。
      // ボーナス持ちと同時に打った時は、当たり判定の順番に関係なく ボーナス持ちの方が背中を向ける
      if (p.tr && !gd) continue; const eq = q.d > 3 && p.tr === q.tr, L = !eq && q.d > 3 && q.tr ? q : p, W = L === p ? q : p; p.d = q.d = 0;
      if (eq) for (const o of [p, q]) { o.sn = 20; o.kb = -5; o.im = 20; } else { L.sn = 28; L.kb = 3.4; rot(L, Math.PI); L.im = 0; W.sn = 0; W.cd = Math.min(W.cd, 6); }
      ev(m, 'clash', L.i, { q: W.i }); break;
    }
    const L = sole(m, hits); if (L) { L.out = 1; ev(m, 'ton', L.i, { by: L.by }); finish(m, L); } else for (const q of hits) { q.im = 60; ev(m, 'ton', q.i, { by: q.by }); }
  },
  bot(m, p, b) {
    if (m.st !== 1 || p.out || p.safe) return { x: 0, y: 0, b: 0 };
    const R = radius(m.c, m.n), B = p.tr ? 1.28 : back(m.c); let q = null, bd = 99, x = 0, y = 0, j = 0, th = null, td = 9;
    if (b.k == null || !(m.c % 25)) b.k = (b.rnd() - .5) * .8;
    for (const o of m.p) { if (o === p || o.out || o.safe) continue; const t = toward(p, o, R), u = toward(o, p, R), f = face(o, u); const s = t.d + (f > 0 && B < .6 ? 2.2 : 0) + (o.tr && f > 0 && !p.tr ? 3 : 0) + (b.q === o.i ? -1 : 0); if (s < bd) { bd = s; q = o; } if ((face(p, t) < -.25 || o.tr) && f > .3 && t.d < 3.4 && t.d < td) { td = t.d; th = t; } }
    if (!q) return { x: 0, y: 0, b: 0 }; b.q = q.i;
    // 見える範囲か足あとが頼り
    { const t = toward(p, q, R); if (t.d < 7.5 && face(p, t) > -.45) b.seen = m.c; if (B < .6 && m.c - (b.seen ?? -999) > 150) { const o = { x: b.k, y: 0, b: 0 }; if (m.c % 90 < 12) o.x = b.k > 0 ? 1 : -1; return o; } }
    if (th && b.see == null) b.see = b.rnd() < .6 ? 1 : 0; if (!th) b.see = null;
    // 正面から決めてくる相手には、向き合って同時に打ち返すか、逃げる
    const bs = !p.tr && m.p.find(o => o.tr && o !== p && !o.out && !o.safe); if (bs && back(m.c) < 1) {
      const t = toward(p, bs, R), f = face(bs, toward(bs, p, R)), g = face(p, t), sd = side(p, t) > 0 ? 1 : -1; if (b.sk == null || m.c > b.skt) { b.sk = b.rnd() < .8 ? 1 : 0; b.skt = m.c + 150 + b.rnd() * 240; }
      if (t.d < (b.sk ? 6 : 0) ? f > .1 : t.d < 14) {
        if (g > .45 && t.d < 2.3 && !p.cd && b.rnd() < (b.sk ? .08 : .04)) return { x: 0, y: 0, b: 1 };
        if (!b.sk || t.d > 6) return { x: g < -.75 ? clamp(b.k * 2.2, -1, 1) : -sd, y: 0, b: 0 };   // 背を向けて、曲がりながら逃げる
        return { x: clamp(Math.atan2(side(p, t), g) * 2.4, -1, 1), y: t.d < 3 ? -1 : 0, b: 0 };   // 向き合って、打ち返すすきを待つ
      } } 
    if (th && b.see && back(m.c) < .6 && !p.tr) { const s = side(p, th) > 0 ? 1 : -1; x = -s; if (td < 1.9 && Math.floor(m.c / 40 + p.i) % 2) y = -1; x = s * (td < 2 ? -1 : 1); }
    else {
      const t0 = toward(p, q, R), u = toward(q, p, R), rear = face(q, u) < B - .1; const e = rear || t0.d > 4.2 ? .2 : 1.5, P = { x: q.x - q.a * e / R, y: q.y - q.b * e / R, z: q.z - q.c * e / R }; let l = hyp(P.x, P.y, P.z); P.x /= l; P.y /= l; P.z /= l;
      const t = toward(p, P, R); x = clamp(Math.atan2(side(p, t), face(p, t)) * 2.2 + b.k, -1, 1); if (face(p, t) < .35 && t.d < 4.2 && (t.d < 1.6 || b.k > -.05)) y = -1; if (B > .6 && b.k > .22) y = -1;
      if (t0.d < 1.75 + Math.max(0, m.c - 1800) / 600 && face(p, t0) > (B > .6 ? -.2 : .6) && !p.cd && b.rnd() < (rear ? .11 : .003)) j = 1;
    }
    for (const o of rocks(m.sd)) { const t = toward(p, o, R); if (t.d < 1.5 && face(p, t) > .7) x = side(p, t) > 0 ? -1 : 1; }
    return { x, y, b: j };
  }
};
