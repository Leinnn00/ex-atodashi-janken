// 後出しフロア: 司会が出した手に「勝つ」手のパネルへ走る
import { DT, body, walk, bump, press, ev, ri, rnd, shuffle, clamp, winOf, loseOf, finish, sole, hyp, rr } from '../core.js';
export const COL = 4, ROW = 3, SZ = 2.7;
export const tx = c => (c % COL - (COL - 1) / 2) * SZ, tz = c => (Math.floor(c / COL) - (ROW - 1) / 2) * SZ;
export const tileAt = (x, z) => clamp(Math.floor(x / SZ + COL / 2), 0, COL - 1) + COL * clamp(Math.floor(z / SZ + ROW / 2), 0, ROW - 1);
const HX = COL * SZ / 2 - .35, HZ_ = ROW * SZ / 2 - .35;
export const SHOW = 54, LEAD = 21, DROP = 70;
const LIM = [186, 148, 118, 96, 82, 71, 63, 57, 52, 48, 45, 42, 40];
export const want = m => m.md === 0 ? winOf(m.h) : m.md === 1 ? loseOf(m.h) : m.h;
function wave(m) {
  m.w++; m.wt = 0; m.lim = LIM[Math.min(m.w, LIM.length - 1)];
  const old = m.sy; m.sy = shuffle(m, [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2]);
  m.h = ri(m, 3); const r = rnd(m);
  m.md = m.w < 2 ? 0 : r < .55 ? 0 : r < .85 ? 1 : 2;
  ev(m, 'wave', -1, { w: m.w });
}
export default {
  init(m) {
    m.p.forEach((p, k) => Object.assign(p, body((k - (m.n - 1) / 2) * 2.2, 0, 0), { d: 0, cd: 0, fl: 0 }));
    m.w = -1; wave(m);
  },
  step(m, inp) {
    if (m.st === 1) m.wt++;
    const t0 = SHOW + m.lim;
    if (m.wt === SHOW) ev(m, 'cmd', -1, { h: m.h, md: m.md });
    if (m.wt === t0) {
      const w = want(m); ev(m, 'drop', -1, { w });
      for (const p of m.p) if (!p.safe && m.sy[tileAt(p.x, p.z)] !== w) { p.fl = 1; p.vy = 1.5; ev(m, 'fall', p.i); }
    }
    for (const p of m.p) {
      const I = inp[p.i], hit = press(p, I);
      if (p.safe) continue;
      if (p.fl) { p.vy -= 22 * DT; p.y += p.vy * DT; p.vx *= .97; p.vz *= .97; p.x += p.vx * DT; p.z += p.vz * DT; continue; }
      if (m.st !== 1) { p.vx *= .8; p.vz *= .8; } else {
        if (p.cd) p.cd--;
        if (p.d) p.d--;
        else if (hit && !p.cd && hyp(I.x, I.y) > .2) { const l = hyp(I.x, I.y); p.vx = I.x / l * 9.5; p.vz = -I.y / l * 9.5; p.d = 9; p.cd = 48; p.f = Math.atan2(p.vx, p.vz); ev(m, 'dash', p.i); }
        else walk(p, I, 5.6, 42, 46);
      }
      p.x = clamp(p.x + p.vx * DT, -HX, HX); p.z = clamp(p.z + p.vz * DT, -HZ_, HZ_);
    }
    bump(m.p.filter(p => !p.fl), .46, (a, b, nx, nz) => {
      const s = (a.d ? 1 : 0) - (b.d ? 1 : 0);
      if (s) { const t = s > 0 ? b : a, k = s * 5; t.vx += nx * k; t.vz += nz * k; (s > 0 ? a : b).d = 0; ev(m, 'hit', t.i); }
    });
    if (m.st !== 1) return;
    if (m.wt === t0 + 48) {
      const F = m.p.filter(p => p.fl); 
      const L = sole(m, F); if (L) return finish(m, L);
    }
    if (m.wt >= t0 + DROP) {
      for (const p of m.p) if (p.fl) { p.fl = 0; p.x = rr(m, -3, 3); p.z = rr(m, -1.5, 1.5); p.y = 0; p.vx = p.vy = p.vz = 0; ev(m, 'back', p.i); }
      wave(m);
    }
  },
  bot(m, p, b) {
    if (m.st !== 1 || p.safe) return { x: 0, y: 0, b: 0 };
    if (b.w !== m.w) { b.w = m.w; b.r = (p.tr ? -LEAD : 0) + 17 + 15 * b.rnd() + (m.md ? 11 + 11 * b.rnd() : 3) - Math.min(8, m.w * .8); b.err = b.rnd() < .02 + m.w * .009 + (m.md ? .03 : 0); b.tg = -1; b.ox = (b.rnd() - .5) * 1.3; b.oz = (b.rnd() - .5) * 1.3; }
    if (m.wt < SHOW + b.r) return { x: Math.sin(m.t * .03 + p.i * 2) * .3, y: Math.cos(m.t * .025 + p.i) * .3, b: 0 };
    if (b.tg < 0) {
      const w = b.err ? (want(m) + 1) % 3 : want(m); let bd = 99;
      m.sy.forEach((s, c) => { if (s === w) { const d = hyp(tx(c) - p.x, tz(c) - p.z) + b.rnd() * .8; if (d < bd) { bd = d; b.tg = c; } } });
    }
    const dx = tx(b.tg) + b.ox - p.x, dz = tz(b.tg) + b.oz - p.z, d = hyp(dx, dz);
    if (d < .25) return { x: 0, y: 0, b: 0 };
    const s = Math.min(1, d * 1.5);
    return { x: dx / d * s, y: -dz / d * s, b: d > 3 && b.rnd() < .08 ? 1 : 0 };
  }
};
