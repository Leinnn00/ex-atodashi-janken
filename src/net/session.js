// 試合を動かす係。ホスト(と一人練習)は本物の計算をし、参加者は届いた状態から自分の操作ぶんを先読みする
import { matchStep, command, viewFor, takeover, newMatch, alive } from '../sim/match.js';
import { mgStep } from '../sim/mg/index.js'; import { NOIN } from '../sim/core.js';
const STEP = 1 / 60, EARLY = new Set(['dash', 'jump', 'land', 'stop', 'num', 'lock', 'guard', 'chop', 'swing', 'helm', 'miss', 'foul', 'throw', 'punch', 'open', 'typo', 'clang']);
const enc = o => JSON.stringify(o, (k, v) => typeof v === 'number' && v % 1 ? Math.round(v * 1000) / 1000 : v);
// 打った文字 [何文字目か, 文字, 打ったコマ]。コマTの計算に渡す分だけを [何文字目か, 文字, 何コマ前か] にして入力に付ける
const withKeys = (I, L, T) => { const k = L?.length ? L.filter(a => a[2] <= T && a[2] > T - 90).map(a => [a[0], a[1], T - a[2]]) : 0; return k && k.length ? { ...I, k } : I; };
const pos = m => m ? m.p.map(p => ({ x: p.x, y: p.y, z: p.z, f: p.f, v: p.v })) : null;
export class Session {
  // o: {role:'host'|'client', me, players, seed, opt, links:Map(席→Link), link}
  constructor(o) {
    Object.assign(this, { role: o.role, me: o.me, links: o.links || new Map(), link: o.link, acc: 0, bm: {}, inp: { ...NOIN }, keys: [], seen: new Map(), out: [], prev: null, err: {}, alpha: 0, mid: 0, stat: { rb: 0, mx: 0, snaps: 0 } });
    if (o.role === 'host') { this.S = newMatch(o.seed, o.players, o.opt); this.net = this.S.P.map(() => ({ buf: new Map(), last: NOIN, max: 0, mm: 99, m: 0, mt: 0 })); }
    else { this.S = null; this.ct = 0; this.hist = new Map(); this.lt = -1; this.sc = 1; }
  }
  get mg() { return this.S?.mg; }
  input(i) { this.inp = i; }
  // キーボードの1文字(文字を打つミニゲーム用)
  key(c) { const T = (this.role === 'host' ? this.S?.t ?? 0 : this.ct) + 1, me = this.mg?.p.find(p => p.i === this.me); this.ki = Math.max(this.ki || 0, me?.kn || 0) + 1; this.keys.push([this.ki, c, T]); if (this.keys.length > 40) this.keys.shift(); }
  cmd(c) { if (!this.S) return; if (this.role === 'host') command(this.S, this.me, c); else { this.link.tell({ t: 'c', c }); this.pend = { c, t: performance.now() }; } }
  // ---- 毎フレーム ----
  update(dt) {
    this.acc += Math.min(dt, .25) * (this.role === 'client' ? this.sc : 1); let n = 0;
    while (this.acc >= STEP && n < 20) { this.acc -= STEP; n++; this.role === 'host' ? this.hostTick() : this.clientTick(); } if (n >= 20) this.acc = 0;
    this.alpha = this.acc / STEP; const k = Math.exp(-11 * dt); for (const i in this.err) { const e = this.err[i]; e[0] *= k; e[1] *= k; e[2] *= k; }
  }
  hostTick() {
    const S = this.S, T = S.t + 1, I = S.P.map((p, i) => { if (i === this.me) return withKeys(this.inp, this.keys, T); const q = this.net[i]; let v = q.buf.get(T); if (!v) { let b = -1; for (const t of q.buf.keys()) if (t <= T && t > b) b = t; if (b >= 0) v = q.buf.get(b); } if (v) q.last = v; for (const t of q.buf.keys()) if (t < T) q.buf.delete(t); return withKeys(q.last, q.keys, T); });
    const ph = S.ph; this.prev = pos(S.mg); matchStep(S, I, this.bm); this.lastI = I; if (S.mg && !S.mg.gid) { S.mg.gid = S.t; this.prev = pos(S.mg); } this.collect(S.ev, S.t, 'S'); if (S.mg) this.collect(S.mg.ev, S.mg.t, 'm' + S.mg.gid);
    const hot = S.ph === 'mplay'; for (const [i, L] of this.links) { const every = L.via === 'relay' ? (hot ? 6 : 15) : (hot ? 3 : 6); if (S.ph !== ph || S.t % every === 0) this.snap(i, L); }
  }
  snap(i, L) {
    const S = this.S, q = this.net[i], v = viewFor(S, i); delete v.rs; if (S.t - q.mt > 60) { q.m = q.mm; q.mm = 99; q.mt = S.t; } const o = { t: 's', s: v, I: this.lastI.map(a => [a.x, a.y, a.b, a.n]), m: Math.min(q.m, q.mm) }; L.fast(enc(o));
  }
  onInput(i, o) { const q = this.net[i]; if (!q || !Array.isArray(o.h)) return; if (Array.isArray(o.k)) for (const a of o.k.slice(0, 16)) { if (!Array.isArray(a)) continue; const [n, c, t] = a; if (!Number.isInteger(n) || n <= (q.kx || 0) || typeof c !== 'string' || !/^[a-z-]$/.test(c) || !Number.isInteger(t) || t < this.S.t - 80 || t > this.S.t + 90) continue; q.kx = n; (q.keys ||= []).push([n, c, t]); if (q.keys.length > 60) q.keys.shift(); } const n = o.h.length; for (let k = 0; k < n && k < 12; k++) { const h = o.h[k], t = o.n - (n - 1 - k); if (t > this.S.t && t < this.S.t + 90 && Array.isArray(h)) q.buf.set(t, { x: +h[0] || 0, y: +h[1] || 0, b: h[2] ? 1 : 0, n: h[3] & 255 }); if (k === n - 1 && t >= q.max) { q.max = t; if (t <= this.S.t) q.last = { x: +h[0] || 0, y: +h[1] || 0, b: h[2] ? 1 : 0, n: h[3] & 255 }; } } q.mm = Math.min(q.mm, o.n - this.S.t); }
  leave(i) { this.links.delete(i); takeover(this.S, i); }
  back(i, L) { this.links.set(i, L); this.S.P[i].bot = 0; this.net[i] = { buf: new Map(), last: NOIN, max: 0, mm: 99, m: 0, mt: this.S.t }; }
  // ---- 参加者側 ----
  onSnap(o) {
    const s = o.s; if (!s || s.t <= this.lt) return; this.lt = s.t; this.stat.snaps++; const now = performance.now();
    const want = this.link.via === 'relay' ? 5 : 2.5; if (!this.S || this.ct < s.t || this.ct > s.t + 60) { this.ct = s.t + Math.round((this.link.rtt || 60) / 2 / 16.7) + 4; this.sc = 1; this.cool = s.t + 70; }
    else if (o.m < 90 && s.t > (this.cool || 0)) { const e = want - o.m; if (Math.abs(e) > 14) { this.ct += Math.round(e); this.cool = s.t + 80; } else this.sc = 1 + Math.max(-.05, Math.min(.05, e * .012)); }
    const old = this.S?.mg, m = s.mg; this.S = s; this.at = now; s.pt0 = s.pt; this.auth = m ? m.t : 0;
    if (this.pend && (now - this.pend.t > 1500 || !['jpick', 'mpick', 'mrule'].includes(s.ph))) this.pend = null;
    this.collect(s.ev, s.t, 'S'); if (!m) { this.prev = null; return; }
    if (!m.gid) m.gid = s.t; const I = o.I.map(a => ({ x: a[0], y: a[1], b: a[2], n: a[3] })); this.I = I; const st = m.st; this.collect(m.ev, m.t, 'm' + m.gid);
    if (s.ph === 'mplay') { let n = 0; for (let t = s.t + 1; t <= this.ct && n < 45; t++, n++) { if (t === this.ct) this.prev = pos(m); this.pred(m, t); } this.stat.rb += n; this.stat.mx = Math.max(this.stat.mx, n); if (old && old.gid === m.gid && old.st === m.st) m.p.forEach((p, k) => { const a = old.p[k]; if (a?.x == null && a?.z == null) return; const e = this.err[p.i] ||= [0, 0, 0], d = [(a.x ?? 0) - (p.x ?? 0), (a.y ?? 0) - (p.y ?? 0), (a.z ?? 0) - (p.z ?? 0)]; if (Math.hypot(...d) < 2.6) { e[0] += d[0]; e[1] += d[1]; e[2] += d[2]; } else e[0] = e[1] = e[2] = 0; }); } m.ast = st;
  }
  pred(m, t) { const h = withKeys(this.hist.get(t) || this.inp, this.keys, t), I = this.I.map((a, i) => i === this.me ? h : a); const ev0 = m.en; mgStep(m, I); for (const e of m.ev) if (e.k > ev0 && e.p === this.me && EARLY.has(e.y)) this.push(e, 'm' + m.gid, true); }
  clientTick() {
    this.ct++; this.hist.set(this.ct, { ...this.inp }); this.hist.delete(this.ct - 120); const S = this.S, hot = S?.ph === 'mplay', ev = this.link.via === 'relay' ? (hot ? 4 : 12) : (hot ? 2 : 8);
    if (S) { S.pt = Math.min(S.pt0 + 24, S.pt0 + Math.floor((performance.now() - this.at) / 16.7)); if (hot && S.mg && this.ct - S.t < 60) { this.prev = pos(S.mg); this.pred(S.mg, this.ct); } }
    if (this.ct % ev === 0) { const h = []; for (let k = 7; k >= 0; k--) { const a = this.hist.get(this.ct - k) || this.inp; h.push([a.x, a.y, a.b, a.n]); } const k = this.keys.filter(a => a[2] > this.ct - 60).slice(-14); this.link.fast(k.length ? { t: 'i', n: this.ct, h, k } : { t: 'i', n: this.ct, h }); }
  }
  // ---- 効果のきっかけ(重複を除く) ----
  push(e, q, early) { const key = q + ':' + e.y + ':' + e.p, L = this.seen.get(key) || []; if (L.some(a => a.k === e.k || Math.abs(a.t - e.t) <= (EARLY.has(e.y) && this.role === 'client' && e.p === this.me ? 14 : 0))) return; L.push({ k: e.k, t: e.t }); if (L.length > 12) L.shift(); this.seen.set(key, L); this.out.push({ ...e, src: q[0] }); }
  collect(ev, t, q) { for (const e of ev) this.push(e, q); }
  take() { const o = this.out; this.out = []; return o; }
}
