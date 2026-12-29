// ミニゲーム共通の見せ方(登場人物・カメラ・頭上の名札・上の表示)
import { THREE, V3, C, toy, sun, uni, canvasTex } from './engine.js'; import { Actor, COL, MC } from './chars.js'; import { Fx } from './fx.js'; import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'; import { sky, planet } from './space.js'; import { mesh, glow, PAL, ENVBOX, Studio, crowd, crowdStep } from './studio.js';
import { el, $, ui, esc, setT, setH, tog, show, icon, pc } from './ui.js'; import { INFO } from '../sim/mg/index.js'; import { READY } from '../sim/core.js'; import { snd } from '../audio/audio.js';
export const PI = Math.PI, clamp = (a, b, c) => Math.max(b, Math.min(c, a)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const Y1 = V3(0, 1, 0); const la = (a, b, t) => { let d = (b - a) % 6.28319; if (d > PI) d -= 6.28319; if (d < -PI) d += 6.28319; return a + d * t; };
const N2 = c => toy({ color: c, roughness: .4, side: 2 }); const cache = {}; const DEF = {}; export const define = (id, d) => DEF[id] = d;
export function rbox(w, h, d, r = .1, seg = 4) { const s = new THREE.Shape(), x = w / 2 - r, y = d / 2 - r; s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, PI * 2); const b = Math.min(r * .5, h * .3), g = new THREE.ExtrudeGeometry(s, { depth: h - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 3, curveSegments: seg }); g.translate(0, 0, b - h / 2); g.rotateX(-PI / 2); return g; }
export function flat(w, h, m, y = 0) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.rotation.x = -PI / 2; p.position.y = y; p.receiveShadow = true; return p; }
export class Mini {
  static get(E, id) { return cache[id] || (cache[id] = new Mini(E, id)); }
  constructor(E, id) {
    this.E = E; this.id = id; this.d = DEF[id]; const s = this.s = new THREE.Scene(); s.environment = Studio.env; s.environmentIntensity = .72; this.fx = new Fx(s); this.A = []; this.cam = { p: V3(0, 8, 8), l: V3(), f: 42 }; this.to = { p: V3(0, 8, 8), l: V3(), f: 42 }; this.shake = 0; this.t = 0; this.up = []; this.d.build(this, s);
  }
  sky(name, pal, k = 1) { this.s.add(sky(this.E, name, pal).make()); }
  sun(o) { return this.sunl = sun(this.s, o); }
  planet(r, cols, o, p) { const q = planet(r, cols, o); q.position.set(...p); this.s.add(q); this.up.push(dt => q.rotation.y += dt * .03); return q; }
  // ふわふわ浮く飾り
  floaties(L) { const cols = PAL, sp = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .52 : 1.05, a = i * PI / 5; sp[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const sg = new THREE.ExtrudeGeometry(sp, { depth: .22, bevelEnabled: true, bevelSize: .14, bevelThickness: .14, bevelSegments: 4 }); sg.translate(0, 0, -.11); const g = [sg, new THREE.TorusGeometry(.8, .3, 20, 48), new THREE.CapsuleGeometry(.42, .9, 12, 28), new THREE.SphereGeometry(.9, 36, 24)]; L.forEach(([x, y, z, r], i) => { const m = mesh(g[i % 4], toy({ color: cols[i % 4], roughness: .28 }), x, y, z, 0, 0); m.scale.setScalar(r); this.s.add(m); this.up.push((dt, t) => { m.position.y = y + Math.sin(t * .8 + i * 1.7) * .5; m.rotation.x += dt * .25; m.rotation.y += dt * .35; }); }); }
  // 両わきと奥に浮かぶ客席
  stands(o = {}) {
    const L = [], { r = 13, y = -1.8, a0 = .62, a1 = 1.62, n = 3, cz = 0, sy = .85 } = o; for (let k = 0; k < n; k++) for (const sd of [-1, 1]) {
      const R = r + k * 1.3, Y = y + k * sy, seg = 32, g = new THREE.LatheGeometry([[R - .62, Y - .75], [R - .62, Y - .05], [R - .57, Y], [R + .66, Y], [R + .7, Y - .05], [R + .7, Y - .75], [R - .62, Y - .75]].map(([x, y]) => new THREE.Vector2(x, y)), seg, sd > 0 ? PI - a1 : PI + a0, a1 - a0), c = N2(k % 2 ? '#5a45d2' : '#7a63f2'); const m = mesh(toCreasedNormals(g, .6), c, 0, 0, cz, 0); this.s.add(m);
      const t = mesh(new THREE.TorusGeometry(R - .63, .045, 8, 40, a1 - a0), glow(PAL[(k + (sd > 0 ? 2 : 0)) % 4], 1.7), 0, Y - .12, cz, 0, 0); t.rotation.x = PI / 2; t.rotation.z = sd > 0 ? -PI / 2 + a0 : -PI / 2 - a1; this.s.add(t);
      for (const e of [a0, a1]) { const b = mesh(new THREE.BoxGeometry(1.32, .75, .06), c, Math.sin(e * sd) * (R + .04), Y - .375, -Math.cos(e * sd) * (R + .04) + cz, 0); b.rotation.y = -e * sd + PI / 2; this.s.add(b); }
      const q = Math.round((a1 - a0) * R / 1.12); for (let i = 0; i < q; i++) { const a = (a0 + (a1 - a0) * (i + .5) / q) * sd; L.push([Math.sin(a) * R, Y, -Math.cos(a) * R + cz, -a, 1.05]); }
    } this.s.add(this.cr = crowd(L));
  }
  begin(S, me, host) {
    this.end(); const m = S.mg; this.me = me; this.q = m.gid; this.x = {}; this.ks = {}; this.fx.L = []; this.done = 0; this.A = m.p.map(p => { const k = S.P[p.i].ch, a = new Actor(k); a.g.scale.setScalar(this.d.sc || 1); a.i = p.i; a.col = COL[k]; a.nm = S.P[p.i].name; a.tr = p.tr; this.s.add(a.g); return a; }); this.tr = m.p.some(p => p.i === me && p.tr);
    const h = this.h = el(`<div id="mg" class="full"><div class="ps">${this.A.map(a => `<div data-i="${a.i}" style="${pc(a.k)}"><img src="${icon(a.k)}" alt=""><span>${esc(a.nm)}</span>${a.tr ? `<span class="bonus">${a.i === m.trig ? '後出し' : 'ボーナス'}</span>` : ''}<em></em></div>`).join('')}</div><div class="t"></div></div>`); this.pt = this.A.map(a => el(`<div class="ptr ${a.i === me ? 'me' : ''}" style="${pc(a.k)}"><b>${a.i === me ? 'あなた' : esc(a.nm)}</b></div>`, h)); this.top = $('.t', h); this.d.begin?.(this, m); this.snapcam = 1;
  }
  end() { this.E.cam.up.set(0, 1, 0); for (const a of this.A) { this.s.remove(a.g); a.m.skeleton.dispose(); a.mat.dispose(); } this.A = []; this.h?.remove(); this.h = null; this.d.end?.(this); }
  look(p, l, f = 42) { this.to.p.set(...p); this.to.l.set(...l); this.to.f = f; }
  // 補間した位置
  at(sess, m, k) { const p = m.p[k], q = sess.prev?.[k], a = q ? sess.alpha : 1, e = sess.err[p.i] || [0, 0, 0], r = this._r = this._r || []; const o = r[k] = r[k] || {}; const far = q && p.z != null && Math.hypot((p.x ?? 0) - (q.x ?? 0), p.z - q.z) > 2.2; const u = far ? 1 : a; o.x = q && p.x != null ? lerp(q.x, p.x, u) + e[0] : p.x ?? 0; o.y = q && p.y != null ? lerp(q.y, p.y, u) + e[1] : p.y ?? 0; o.z = q && p.z != null ? lerp(q.z, p.z, u) + e[2] : p.z ?? 0; o.f = q && p.f != null ? la(q.f, p.f, u) : p.f ?? 0; return o; }
  // 走る・とぶ・落ちるなどの共通アニメ
  anim(a, p, m) {
    const v = Math.hypot(p.vx ?? 0, p.vz ?? 0); let n = 'idle', arg = 0, f = 'n'; if (p.out || p.fl) { n = 'fall'; f = 'hurt'; } else if (p.sn || p.bt > 10) { n = 'stun'; f = 'hurt'; } else if (p.d) { n = 'dash'; f = 'mad'; } else if (p.y > .03) { n = 'jump'; arg = p.vy; f = 'n'; } else if (v > .5) { n = 'run'; arg = v / 5; a.t += 0; } else if (m.st === 0) { n = 'ready'; f = 'mad'; }
    if ((m.ast ?? m.st) === 2) { if (m.lose === a.i) { if (!p.out && !p.fl) { n = 'lose'; f = 'sad'; } } else if (m.et > 20 && !p.fl) { n = 'win'; f = 'happy'; } } a.play(n, arg).face(f);
  }
  frame(sess, S, dt) {
    const m = S.mg; if (!m || m.gid !== this.q) return; this.t += dt; for (const f of this.up) f(dt, this.t); if (this.hold > 0) { this.hold -= dt; } const go = m.st > 0 || m.t > READY - 40;
    if (this.cnt !== (m.st === 0 ? 0 : 1)) { this.cnt = m.st === 0 ? 0 : 1; } this.d.frame(this, m, dt, sess, S); for (const a of this.A) a.update(dt); this.fx.update(dt); crowdStep(m.st === 2 ? 1.1 : m.st ? .45 : .15, dt);
    const k = this.snapcam ? 1 : 1 - Math.exp(-(this.camk ?? 5) * dt); this.snapcam = 0; this.cam.p.lerp(this.to.p, k); this.cam.l.lerp(this.to.l, k); this.cam.f += (this.to.f - this.cam.f) * k; this.shake = Math.max(0, this.shake - dt * 1.6); const c = this.E.cam, z = this.shake ** 2 * .5, as = innerWidth / innerHeight; c.position.copy(this.cam.p).add(V3(Math.sin(this.t * 41) * z, Math.sin(this.t * 53 + 1) * z, Math.sin(this.t * 37 + 2) * z * .5)); c.fov = as < 1.6 ? Math.min(95, 2 * Math.atan(Math.tan(this.cam.f * PI / 360) * 1.6 / as) * 180 / PI) : this.cam.f; c.up.copy(this.cup || Y1); c.updateProjectionMatrix(); c.lookAt(this.cam.l); if (this.roll) c.rotateZ(this.roll); c.updateMatrixWorld();
    this.A.forEach((a, i) => { const e = this.pt[i], v = V3().copy(a.g.position); const h = (a.k === 'pomu' ? 2.0 : 1.72) + (a.tagy || 0); if (a.up) v.addScaledVector(a.up, h); else v.y += h; v.project(c); const vis = !a.hidetag && v.z < 1 && Math.abs(v.x) < 1.05 && v.y < 1.1 && v.y > -1.1 && (a.g.visible || a.tagon) && S.ph === 'mplay'; show(e, vis); if (vis) { e.style.left = (v.x * .5 + .5) * 100 + '%'; e.style.top = (-v.y * .5 + .5) * 100 + '%'; } });
  }
  row(i) { return $(`.ps div[data-i="${i}"]`, this.h); }
  stat(i, t) { setT($('em', this.row(i)), t); }
  event(e, S) { const m = S.mg, a = this.A.find(q => q.i === e.p); this.d.event?.(this, e, m, a, S); }
  chip(t) { setH(this.top, t ? `<div class="chip num">${t}</div>` : ''); }
}
