// ホバーダッシュ: 宇宙コースの短距離走。最後にゴールした人の負け
import { DT, press, ev, finish, clamp, ri, rr, rnd, hyp } from '../core.js';
export const LEN = 330, HW = 4.4;
const cache = new Map();
// 0=壁(よける) 1=低い柵(とぶ) 2=加速板
export function course(sd) {
  if (cache.has(sd)) return cache.get(sd);
  const s = { rs: sd }, L = []; let last = 0;
  for (let z = 34; z < LEN - 22; z += rr(s, 13, 17)) {
    const r = rnd(s), lane = ri(s, 3), x = l => (l - 1) * 2.9;
    if (r < .38) { L.push({ y: 0, z, x: x(lane), w: 1.3 }); if (rnd(s) < .5) L.push({ y: 0, z, x: x((lane + 1 + ri(s, 2)) % 3), w: 1.3 }); }
    else if (r < .62) L.push({ y: 1, z, x: 0, w: HW });
    else if (r < .8) { L.push({ y: 1, z, x: x(lane), w: 1.45 }); L.push({ y: 0, z, x: x((lane + 1) % 3), w: 1.3 }); L.push({ y: 2, z: z + 5, x: x((lane + 2) % 3), w: 1 }); }
    else { L.push({ y: 2, z, x: x(lane), w: 1 }); }
    if (rnd(s) < .3) L.push({ y: 2, z: z + 7, x: x(ri(s, 3)), w: 1 });
  }
  const r = { L }; cache.set(sd, r); if (cache.size > 6) cache.delete(cache.keys().next().value); return r;
}
export default {
  init(m) { m.sd = ri(m, 1e9); m.fin = 0; m.p.forEach((p, k) => Object.assign(p, { x: (k - (m.n - 1) / 2) * 2.1, y: 0, z: 0, v: 0, vx: 0, vy: 0, bo: 0, sp: 0, go: 0, hz: -1 })); },
  step(m, inp) {
    const C = course(m.sd).L, top = Math.max(...m.p.map(p => p.z));
    for (const p of m.p) {
      const I = inp[p.i], h = press(p, I);
      if (m.st === 1 && m.c === 1 && p.tr) { p.v = 5; p.bo = 11; ev(m, 'rocket', p.i); }
      if (m.st === 0 || (m.st === 2 && !p.go)) { p.v *= .97; p.vx *= .9; }
      else {
        if (p.bo) p.bo--; if (p.sp) p.sp--;
        const vm = p.bo ? 26 : 17 + clamp((top - p.z) * .11, 0, 2.4);
        if (p.sp) p.v = Math.max(6.5, p.v - 30 * DT); else p.v += clamp(vm - p.v, -14 * DT, (p.bo ? 60 : 15) * DT);
        const tx = p.sp ? 0 : I.x * 8.2; p.vx += clamp(tx - p.vx, -46 * DT, 46 * DT);
        if (h && p.y === 0 && !p.sp) { p.vy = 6.6; p.y = .001; ev(m, 'jump', p.i); }
      }
      if (p.y > 0) { p.vy -= 21 * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.vy = 0; ev(m, 'land', p.i); } }
      const z0 = p.z; p.z += p.v * DT; p.x += p.vx * DT;
      if (Math.abs(p.x) > HW - .5) { p.x = clamp(p.x, -HW + .5, HW - .5); p.vx *= -.3; }
      if (m.st !== 1 || p.go) continue;
      for (const o of C) {
        if (o.z > p.z + 1 || o.z < z0 - 1) continue;
        const near = Math.abs(p.x - o.x) < o.w + (o.y === 2 ? .35 : .42);
        if (!near) continue;
        if (o.y === 2) { if (z0 < o.z && p.z >= o.z && p.y < .5) { p.bo = 40; ev(m, 'boost', p.i); } }
        else if (z0 < o.z - .5 && p.z >= o.z - .5 && (o.y === 0 ? p.y < 1.9 : p.y < .62) && p.hz !== o.z) { p.v = 5; p.bo = 0; p.sp = 26; p.hz = o.z; ev(m, 'crash', p.i, { x: o.x, z: o.z, o: o.y }); }
      }
      if (p.z >= LEN) { p.go = ++m.fin; ev(m, 'goal', p.i, { r: p.go }); }
    }
    for (let i = 0; i < m.p.length; i++) for (let j = i + 1; j < m.p.length; j++) {
      const a = m.p[i], b = m.p[j]; if (Math.abs(a.z - b.z) > 1.5 || Math.abs(a.y - b.y) > 1) continue; const dx = b.x - a.x, o = 1.05 - Math.abs(dx);
      if (o > 0) { const s = dx < 0 ? -1 : 1; a.x -= s * o / 2; b.x += s * o / 2; const d = 2.5; a.vx -= s * d; b.vx += s * d; ev(m, 'bonk', a.i, { q: b.i }); }
    }
    if (m.st !== 1) return;
    const L = m.p.filter(p => !p.go);
    if (!L.length) finish(m, m.p.reduce((a, b) => b.go > a.go || (b.go === a.go && b.z < a.z) ? b : a));
    else if (L.length === 1) finish(m, L[0]);
    else if (m.c > 50 * 60) finish(m, L.reduce((a, b) => b.z < a.z ? b : a));
  },
  bot(m, p, b) {
    if (m.st !== 1 || p.go) return { x: 0, y: 0, b: 0 };
    const C = course(m.sd).L; let tx = b.tx ?? p.x, j = 0, zs = null;
    const nx = C.find(o => o.z > p.z + 1); 
    if (nx && nx.z !== b.z) {
      b.z = nx.z; const G = C.filter(o => Math.abs(o.z - nx.z) < .1), c = [-2.9, 0, 2.9].map(x => ({ x, bad: G.some(o => o.y === 0 && Math.abs(o.x - x) < 1.9), low: G.some(o => o.y === 1 && Math.abs(o.x - x) < o.w + .4), bo: G.some(o => o.y === 2 && Math.abs(o.x - x) < 1) }));
      const ok = c.filter(q => !q.bad); ok.sort((q, r) => (Math.abs(q.x - p.x) - (q.bo ? 4 : 0) + (q.low ? 1.5 : 0)) - (Math.abs(r.x - p.x) - (r.bo ? 4 : 0) + (r.low ? 1.5 : 0)));
      const g = ok[0] || c[0]; b.tx = tx = g.x + (b.rnd() - .5) * .7; b.low = g.low; b.slip = b.rnd() < .16; b.jd = 3.4 + b.rnd() * 1.3; b.rt = m.c + 6 + b.rnd() * 14; if (b.slip) { b.tx = tx = p.x; b.low = b.low && b.rnd() < .5; }
    }
    if (b.low && nx && nx.z - p.z < b.jd * p.v / 17 && p.y === 0) { j = 1; }
    const d = m.c < b.rt ? 0 : tx - p.x; return { x: clamp(d * 1.4, -1, 1), y: 0, b: j };
  }
};
