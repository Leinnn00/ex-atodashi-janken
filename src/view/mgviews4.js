// ドリルで大脱出の見た目: 地面を横から切った断面。人数ぶんの縦穴を並べ、全員同じ道を掘る
import { THREE, V3, C, toy, canvasTex } from './engine.js'; import { mesh, glow, PAL, crowd } from './studio.js';
import { define, PI, clamp, lerp, sm, flat } from './mini.js'; import { el, $, tog, show } from './ui.js'; import { snd } from '../audio/audio.js'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'; import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { W } from './mgviews.js'; import { dizzy } from './mgviews2.js'; import { way, sight, BITE } from '../sim/mg/drill.js';

const RH = .95, LP = 5.62, CAP = 1500, M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), P4 = V3(), S4 = V3(), K1 = new THREE.Color(), K2 = new THREE.Color();
const hash = (a, b) => { let h = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// 深さで変わる岩の色(土のオレンジと紛れない色だけ)
const ZONE = [['#6a58d8', '#8a74f0', '#5546bd'], ['#2f8fd0', '#4fb0ea', '#2676b4'], ['#1fa08c', '#3cc4ac', '#178473'], ['#8a4fc8', '#a86be6', '#7040ac']].map(a => a.map(C));
const zone = (r, i, out) => { const z = Math.max(0, r) / 17, a = Math.floor(z), f = sm(.7, 1, z - a); return out.copy(ZONE[a % 4][i]).lerp(ZONE[(a + 1) % 4][i], f); };
function rock(seed) { const P = [], q = n => hash(seed, n) - .5; let n = 0; for (const z of [-.5, .1, .42]) { const k = z > .2 ? .74 : 1; for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + q(n++) * .5, c = Math.cos(a), s = Math.sin(a), m = 1 / Math.max(Math.abs(c), Math.abs(s)); P.push(V3(clamp(c * m * .56 + q(n++) * .1, -.49, .49) * k, clamp(s * m * .54 + q(n++) * .1, -.465, .465) * k, z + q(n++) * .1)); } } const g = new ConvexGeometry(P); g.deleteAttribute('uv'); return g; }
// 円すいにらせんの溝を彫る
function bit(r = .33, h = .62) { const g = new THREE.CylinderGeometry(r, .012, h, 44, 40, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x) / (PI * 2), u = (y + h / 2) / h; let f = a + u * 3.2; f -= Math.floor(f); const k = .8 + .3 * Math.pow(f, 1.6); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); g.translate(0, -h / 2, 0); return g; }
const keycap = t => canvasTex(128, 128, g => { g.fillStyle = '#1c0f52'; g.beginPath(); g.roundRect(8, 12, 112, 112, 26); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(14, 8, 100, 98, 22); g.fill(); g.fillStyle = '#1c0f52'; g.font = '900 66px "M PLUS Rounded 1c"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 64, 61); });

function wormMesh() {
  const g = new THREE.Group(), pts = [], cols = [], add = (r, y, c) => { pts.push(new THREE.Vector2(r, y)); cols.push(C(c)); };
  // 内側(のど)→くちびる→外側の節
  add(.02, 4.2, '#2a0620'); add(.5, 3.9, '#3a0828'); add(.8, 2.6, '#5a0e38'); add(.86, 1.2, '#8c1c50'); add(.87, .5, '#c0306e');
  for (let i = 0; i <= 8; i++) { const a = PI + i / 8 * PI; add(.935 + Math.cos(a) * .065, .34 + Math.sin(a) * .34, i > 1 && i < 7 ? '#ff9ac4' : '#f0689e'); }
  for (let s = 0; s < 12; s++) { const y = .55 + s * 1.7; for (const [r, u, c] of [[.965, 0, '#a02a6c'], [1.0, .16, '#d84a92'], [1.03, .5, '#ea62a6'], [1.03, 1.0, '#e2559c'], [.995, 1.5, '#c03c82']]) add(r, y + u, c); }
  const N = 96, L = new THREE.LatheGeometry(pts, N, PI), cc = new Float32Array(L.attributes.position.count * 3); for (let i = 0; i < cc.length / 3; i++) { const c = cols[i % pts.length]; cc.set([c.r, c.g, c.b], i * 3); } L.setAttribute('color', new THREE.BufferAttribute(cc, 3)); L.computeVertexNormals();
  const b = g.b = new THREE.Mesh(L, toy({ vertexColors: true, roughness: .34, side: 2 })); b.castShadow = true; g.add(b);
  // 光る斑点
  g.sp = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), glow('#8ff5ff', 1.5), 60); g.add(g.sp); g.sp.frustumCulled = false;
  g.th = new THREE.InstancedMesh(new THREE.ConeGeometry(.42, 1.15, 24).translate(0, -.12, 0), toy({ color: '#fff6e2', roughness: .22, emissive: '#ffe6c8', emissiveIntensity: .3 }), 60); g.th.castShadow = true; g.th.frustumCulled = false; g.add(g.th);
  g.ey = [-1, 1].map(d => { const e = new THREE.Group(), w = mesh(new THREE.SphereGeometry(1, 40, 28), toy({ color: '#ffffff', roughness: .12 }), 0, 0, 0, 1, 0), p = new THREE.Group(); p.add(mesh(new THREE.SphereGeometry(.46, 28, 18), toy({ color: '#150a34', roughness: .1 }), 0, 0, .74, 0, 0), mesh(new THREE.SphereGeometry(.13, 14, 10), glow('#ffffff', 1.4), -.14, .2, 1.13, 0, 0)); const l = mesh(new THREE.SphereGeometry(1.07, 40, 20, 0, PI * 2, 0, PI / 2), toy({ color: '#c03c82', roughness: .34, side: 2 }), 0, 0, 0, 1, 0); const hp = mesh(new THREE.TorusGeometry(.62, .16, 14, 30, PI), toy({ color: '#1c0f3a', roughness: .3 }), 0, -.16, .9, 0, 0); hp.visible = false; const cl = mesh(new THREE.SphereGeometry(1.02, 36, 24), toy({ color: '#e2559c', roughness: .34 }), 0, 0, 0, 0, 0); cl.visible = false; e.add(w, p, l, hp, cl); Object.assign(e, { d, w, p, l, hp, cl }); g.add(e); return e; });
  return g;
}
const WR = 1.75; // ミミズの奥行きの半径

function pod() {
  const g = new THREE.Group(), t = g.t = new THREE.Group(), m = g.m = toy({ color: '#ffffff', roughness: .28 }), w = W(), dk = toy({ color: '#3a2f6e', roughness: .5 }), mt = toy({ color: '#e8ecfa', roughness: .24, metalness: .55 }); g.add(t);
  const tub = new THREE.LatheGeometry([[.02, -.36], [.2, -.36], [.33, -.28], [.4, -.12], [.42, .04], [.41, .1], [.36, .1], [.35, 0], [.02, -.06]].map(a => new THREE.Vector2(...a)), 40); t.add(mesh(tub, m)); const rim = mesh(new THREE.TorusGeometry(.4, .05, 14, 44), w, 0, .1, 0); rim.rotation.x = PI / 2; const bd = mesh(new THREE.TorusGeometry(.345, .035, 12, 40), toy({ color: '#ffd02e', roughness: .3 }), 0, -.24, 0); bd.rotation.x = PI / 2; t.add(rim, bd);
  for (const s of [-1, 1]) { const a = mesh(new THREE.CapsuleGeometry(.075, .2, 8, 16), dk, s * .46, -.04, 0), b = mesh(new THREE.CylinderGeometry(.085, .085, .06, 20), w, s * .46, .16, 0); t.add(a, b); }
  const lamp = mesh(new THREE.SphereGeometry(.075, 18, 12), glow('#fff3b0', 2), 0, -.08, .42, 0, 0); t.add(lamp);
  const d = g.d = new THREE.Group(); d.position.y = -.33; d.add(mesh(bit(), mt)); const col = mesh(new THREE.CylinderGeometry(.29, .33, .09, 32), dk, 0, .02, 0); d.add(col); t.add(d); return g;
}

define('drill', {
  build(v, s) {
    v.sky('gate', ['#3a2a9e', '#c060c0', '#ffb08a', '#9ff0ff']); v.sun({ p: [-5, 9, 13], s: 15, k: 2.5, far: 50, t: [0, 0, 0] }); v.planet(17, ['#ffd08a', '#fff0c8', '#e88a4a'], { ring: '#ffe8d0', atm: '#ffe0b0' }, [-46, 26, -120]); v.planet(8, ['#7fe0ff', '#d8f8ff', '#4a90e0'], { stripe: .5 }, [40, 20, -100]);
    const inst = (g, m, c, sh = 1) => { const o = new THREE.InstancedMesh(g, m, c); o.castShadow = !!sh; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; s.add(o); return o; };
    v.rk = [1, 2, 3, 4].map(i => { const o = inst(rock(i * 31), new THREE.MeshStandardMaterial({ roughness: .78, envMapIntensity: .55, flatShading: true }), CAP); o.setColorAt(0, K1.set('#fff')); return o; });
    v.so = inst(new RoundedBoxGeometry(.98, .93, 1, 5, .21), toy({ color: '#ff9422', roughness: .55, emissive: '#ff6a00', emissiveIntensity: .32 }), 160); const pb = []; for (const [x, y, r] of [[-.24, .2, .085], [.16, .26, .06], [.27, -.02, .095], [-.05, -.03, .07], [-.29, -.2, .07], [.1, -.27, .08], [.32, .26, .045]]) { const g = new THREE.SphereGeometry(r, 14, 10); g.scale(1, 1, .5); g.translate(x, y, .5); pb.push(g); } v.pb = inst(mergeGeometries(pb), toy({ color: '#ffe08a', roughness: .5, emissive: '#ffb020', emissiveIntensity: .35 }), 160, 0);
    v.dg = inst(new THREE.BoxGeometry(1.06, 1.02, .06), toy({ color: '#8a4a30', roughness: .8 }), 200, 0);
    // 岩に埋まっているもの: 光る石・巻き貝の化石
    v.gm = inst(new THREE.OctahedronGeometry(.17).scale(1, 1.25, .7), toy({ color: '#a8f6ff', roughness: .08, emissive: '#38d8ff', emissiveIntensity: .55 }), 120, 0); const fs = []; for (let i = 0; i < 26; i++) { const a = i * .52, r = .035 + i * .0072, g = new THREE.SphereGeometry(.03 + i * .0013, 8, 6); g.translate(Math.cos(a) * r, Math.sin(a) * r, 0); fs.push(g); } v.fo = inst(mergeGeometries(fs), toy({ color: '#d8cdf8', roughness: .6 }), 120, 0);
    v.bw = mesh(new THREE.PlaneGeometry(90, 80), new THREE.MeshStandardMaterial({ color: '#1d1044', roughness: 1, envMapIntensity: .2 }), 0, 0, -1.02, 0, 1); s.add(v.bw);
    // 縦穴のあいだの柱
    const pg = mergeGeometries([new RoundedBoxGeometry(.56, 3.76, .9, 3, .1), new RoundedBoxGeometry(.7, .34, 1.06, 3, .1)].map(g => { g.deleteAttribute('uv'); return g; })); v.pl = inst(pg, W(), 90); v.st = [0, 1, 2, 3].map(() => { const m = glow('#fff', 1.5), g = [-1, 1].map(d => { const o = mesh(new THREE.BoxGeometry(.07, 70, .07), m, 0, 0, .3, 0, 0); o.d = d; s.add(o); return o; }); g.m = m; return g; });
    // 地上
    const gr = toy({ color: '#58dcb4', roughness: .6 }), so = toy({ color: '#ffb36a', roughness: .7 }); v.lid = inst(new RoundedBoxGeometry(1, .34, 1.5, 4, .15), gr, 80); const gd = flat(140, 60, gr, .52); gd.position.z = -31; s.add(gd); v.up0 = [gd];
    const L = []; for (let i = 0; i < 46; i++) for (const r of [0, 1, 2]) if (hash(i, r) < .8) L.push([(i - 22.5) * .92 + (r % 2) * .4, .54, -2.3 - r * 1.25, (hash(r, i) - .5) * .3, .95]); s.add(v.cw = crowd(L)); for (let i = 0; i < 9; i++) { const x = -24 + i * 6 + hash(i, 3) * 2, h = 1.6 + hash(i, 5) * 1.8, m = new THREE.Group(); m.add(mesh(new THREE.CylinderGeometry(.16, .24, h, 16), W(), 0, h / 2, 0), mesh(new THREE.SphereGeometry(.8, 28, 16, 0, PI * 2, 0, PI / 2).scale(1, .75, 1), toy({ color: PAL[i % 4], roughness: .35, side: 2 }), 0, h - .06, 0)); m.position.set(x, .5, -8 - hash(i, 9) * 5); s.add(m); v.up0.push(m); } v.up0.push(v.cw);
    v.wm = wormMesh(); s.add(v.wm); v.pd = [0, 1, 2, 3].map(() => { const p = pod(); p.scale.setScalar(.92); s.add(p); return p; }); v.dz = [0, 1, 2, 3].map(() => { const d = dizzy(); d.scale.setScalar(.62); s.add(d); return d; });
    v.lt = [0, 1, 2, 3].map(() => { const o = mesh(new THREE.PlaneGeometry(4.4, 5.6), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, color: C('#ffd890').multiplyScalar(.2), map: canvasTex(256, 320, g => { const r = g.createRadialGradient(128, 110, 6, 128, 130, 126); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 320); g.fillStyle = r; g.fillRect(0, 0, 256, 320); }) }), 0, 0, .6, 0, 0); o.renderOrder = 6; s.add(o); return o; });
    v.kc = ['A', 'D'].map((t, i) => { const o = mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: keycap(t), transparent: true, depthTest: false }), 0, 0, 1, 0, 0); o.renderOrder = 8; o.d = i ? 1 : -1; o.k = 0; s.add(o); return o; });
  },
  begin(v, m) {
    const n = m.n; v.h.classList.add('drl'); v.h.style.setProperty('--n', n); v.X = [0, 1, 2, 3].map(k => (k - (n - 1) / 2) * LP); v.hw = n * LP / 2; const hb = v.hw + 1.4;
    v.st.forEach((g, k) => { g.forEach(o => { o.visible = k < n; o.position.x = v.X[k] + o.d * 2.53; }); if (k < n) g.m.color.copy(C(v.A[k].col)).multiplyScalar(1.5); });
    // 地面のふた(各自の穴だけ開ける)
    let c = 0; const lid = (a, b) => { M4.compose(P4.set((a + b) / 2, .52, -.35), Q4.identity(), S4.set(b - a, 1, 1)); v.lid.setMatrixAt(c++, M4); }; let p = -40; for (let k = 0; k < n; k++) { lid(p, v.X[k] - .56); p = v.X[k] + .56; } lid(p, 40); v.lid.count = c; v.lid.instanceMatrix.needsUpdate = true;
    // ミミズは穴全部をおおう幅
    const w = v.wm; w.b.scale.set(hb, 1, WR); let q = 0; const put = (x, z, r) => { E4.set(PI + z * .1, 0, 0); M4.compose(P4.set(x, -.22, z * WR * .9 * Math.sqrt(Math.max(.05, 1 - (x / hb) ** 2))), Q4.setFromEuler(E4), S4.set(r, r, r)); w.th.setMatrixAt(q++, M4); }; const nt = Math.round(hb * 2 / 1.02); for (let i = 0; i < nt; i++) put((i - (nt - 1) / 2) * (hb * 2 - .9) / nt, 1, .95 + hash(i, 1) * .2); for (let i = 0; i < nt - 1; i++) put((i - (nt - 2) / 2) * (hb * 2 - .9) / nt, -1, .9); w.th.count = Math.min(60, q); w.th.instanceMatrix.needsUpdate = true;
    q = 0; for (let i = 0; i < 40; i++) { const x = (hash(i, 21) * 2 - 1) * (hb - 1), y = 5.4 + hash(i, 22) * 9, r = .1 + hash(i, 23) * .22; M4.compose(P4.set(x, y, WR * 1.02 * Math.sqrt(1 - (x / hb) ** 2)), Q4.identity(), S4.set(r, r, r * .3)); w.sp.setMatrixAt(q++, M4); } w.sp.count = q; w.sp.instanceMatrix.needsUpdate = true; const ex = Math.min(3.4, hb * .32); w.ey.forEach(e => { e.position.set(e.d * ex, 2.75, WR * .86); e.scale.setScalar(1.12); });
    const X = way(m.sd).x; v.x = { p: m.p.map((p, k) => ({ x: v.X[k] + X[p.r] * .5, y: -p.r * RH, r: p.r, rf: p.r, t: 0, d: 0, sp: 0, ln: 0, c: 0, n: 0 })), w: m.w - 3, cy: null, gr: 0, ch: 0 }; v.A.forEach(a => { a.g.scale.setScalar(.6); a.nosh = 1; });
    v.pd.forEach((o, k) => { o.visible = k < n; o.scale.setScalar(.92); if (k < n) o.m.color.copy(C(v.A[k].col)); }); v.dz.forEach(d => d.visible = false); w.ey.forEach(e => { e.hp.visible = e.cl.visible = false; e.p.visible = e.w.visible = e.l.visible = true; });
    const me = v.A.find(a => a.i === v.me); if (me && matchMedia('(pointer:coarse)').matches) { v.kb = el('<div class="adk"><button data-c="a">A<small>左下</small></button><button data-c="d">D<small>右下</small></button></div>', v.h); v.kb.onpointerdown = e => { const c = e.target.closest('button')?.dataset.c; if (c) { e.preventDefault(); v.sess.key(c); } }; } else v.kb = null;
  },
  end(v) { v.kb = null; },
  frame(v, m, dt, sess) {
    const x = v.x, W = way(m.sd), al = m.ast ?? m.st, fin = al === 2, T = v.t, mk = m.p.findIndex(p => p.i === v.me), L = m.p.findIndex(p => p.i === m.lose), n = m.n, cam = v.E.cam;
    let lo = 1e9; m.p.forEach(p => lo = Math.min(lo, p.r));
    // ミミズの高さ(段)。決着後はその場で口を動かす
    const wt = m.w + (m.st === 1 ? m.v / 60 * (sess.alpha - 1) : 0); x.w += (wt - x.w) * (1 - Math.exp(-14 * dt));
    m.p.forEach((p, k) => {
      const q = x.p[k], a = v.A[k], o = v.pd[k], own = k === mk, lose = fin && k === L, st = p.su > m.t && m.st === 1, tx = v.X[k] + W.x[p.r] * .5, ty = -p.r * RH, e = 1 - Math.exp(-27 * dt);
      if (p.r !== q.r) { if (p.r > q.r) for (let r = q.r + 1; r <= p.r; r++) { const cx = v.X[k] + W.x[r] * .5, cy = -r * RH; v.fx.burst(own ? 9 : 5, { k: 'dot', x: cx, y: cy, z: .5, v: 4.2, vy: 1.6, vz: 1.4, g: 15, s: .15, s1: .04, l: .5, col: ['#ff9422', '#ffd27a', '#c8622a'] }); if (own) v.fx.add({ k: 'smoke', x: cx, y: cy, z: .6, s: .5, s1: .95, l: .26, col: '#ffcf9a', a: .4 }); q.n = T - q.ln < .5 ? q.n + 1 : 1; q.ln = T; if (own) { snd('dig', q.n); v.shake = Math.max(v.shake, .1); const c = v.kc[W.dir[r - 1] > 0 ? 1 : 0]; c.k = 1; } } if (p.r > 0) q.d = W.dir[p.r - 1]; q.t = .2; q.r = p.r; a.punch(-1.6); }
      q.x += (tx - q.x) * e; q.y += (ty - q.y) * e; q.rf += (p.r - q.rf) * (1 - Math.exp(-9 * dt)); q.t = Math.max(0, q.t - dt); q.sp += ((st ? 3 : m.st === 1 ? 17 : al === 0 ? 5 : 0) - q.sp) * Math.min(1, dt * 9); o.d.rotation.y -= q.sp * dt * (q.t > 0 ? 2.2 : 1);
      const tl = st ? p.sd * .5 : q.t > 0 ? q.d * .5 : 0; q.ti = lerp(q.ti || 0, tl, 1 - Math.exp(-(st ? 22 : 18) * dt)); const jx = st ? Math.sin(T * 62) * .035 : 0, bob = Math.sin(T * 5 + k) * .018;
      let px = q.x + jx, py = q.y + bob, pz = .32, sc = .92, vis = true;
      // 負けた人は口の中へ吸いこまれる
      if (lose) { const u = m.et / 60, f = sm(.34, .74, u); py += f * 3.6; px += Math.sin(u * 26) * .09 * (1 - f); pz = lerp(.32, 0, f); q.ti += u * 5 * f; vis = u < .76; }
      o.visible = a.g.visible = vis; o.position.set(px, py + .02, pz); o.scale.setScalar(sc); o.t.rotation.z = q.ti; a.g.position.set(px, py - .04, pz); a.g.rotation.set(0, 0, q.ti * .8); a.tagy = -.5; a.hidetag = lose;
      const near = p.r - x.w < 3.2; if (fin && !lose) a.play('win', 0).face('happy'); else if (lose) a.play('fall', 0).face('hurt'); else if (st) a.play('stun', 0).face('hurt'); else if (m.st === 0) a.play('ready', 0).face('mad'); else a.play('sit', 0).face(near ? 'shock' : q.n > 7 && T - q.ln < .4 ? 'happy' : 'mad');
      const dz = v.dz[k]; dz.visible = st; if (st) { dz.position.set(px, py + (a.k === 'pomu' ? 1.02 : .92), pz); dz.tick(T + k); }
      const lt = v.lt[k]; lt.visible = !lose; lt.position.set(q.x, q.y - 1.5, .62); lt.scale.setScalar(own ? 1 : .85); lt.material.color.set('#ffd890').multiplyScalar((own ? .2 : .1) * sm(-1, 6, q.rf));
      const gap = Math.max(0, Math.ceil(p.r - m.w - BITE)); v.stat(p.i, m.st === 0 ? `深さ${p.r}段` : lose ? 'ガブッ！' : fin ? '脱出！' : `ミミズまで ${gap}段`); tog(v.row(p.i), 'dng', m.st === 1 && gap <= 3); tog(v.row(p.i), 'me', own);
    }); for (let k = n; k < 4; k++) v.lt[k].visible = v.dz[k].visible = false;
    // カメラ: 真横から。自分(いなければ最下位の人)の深さに合わせる
    const as = Math.max(1.6, innerWidth / innerHeight), fw = Math.max(18.4, n * LP + .5), F = 34, H = fw / as, D = H / 2 / Math.tan(F * PI / 360), vh = innerWidth / innerHeight < 1.6 ? fw * innerHeight / innerWidth : H; const fk = mk >= 0 ? mk : x.p.reduce((b, q, i) => q.r < x.p[b].r ? i : b, 0), foc = x.p[fk]; let ty = foc.y - 6.8 * RH + H / 2; x.cy = x.cy == null ? ty : lerp(x.cy, ty, 1 - Math.exp(-11 * dt)); v.camk = 40;
    const z1 = fin ? sm(0, 18, m.et) : 0, z2 = fin ? sm(50, 82, m.et) : 0, ly = -x.w * RH, yy = lerp(lerp(x.cy, ly + .6 - H * .1, z1), ly + 2.7, z2); if (fin) { const wx = clamp(v.X[Math.max(0, L)], -v.hw * .09, v.hw * .09) * z2; v.camk = 60; v.look([wx, yy + .4, lerp(D, 13, z2)], [wx, yy, 0], F); } else v.look([0, x.cy + .5, D], [0, x.cy, 0], F);
    v.sunl.position.set(-5, yy + 9, 13); v.sunl.target.position.set(0, yy - 1, 0); const cy = yy;
    // 断面の岩と土
    const R0 = Math.max(0, Math.floor((-cy - vh / 2) / RH) - 1), R1 = Math.ceil((-cy + vh / 2) / RH) + 1, cn = [0, 0, 0, 0]; let ns = 0, nd = 0, ng = 0, nf = 0; const lim = x.p.map(q => q.rf + sight(q.rf)), hw = v.hw, SD = Math.ceil((H * Math.max(as, innerWidth / innerHeight) / 2 - hw) + 2), eaten = x.w - .35;
    const stone = (px, r, id, sx, f, dim) => { const h = hash(r, id), i = Math.floor(h * 4), o = v.rk[i], h2 = hash(id, r + 31), near = clamp(1.6 - (r - x.w), 0, 1) * (m.st === 1 ? 1 : 0), j = near * .05; if (cn[i] >= CAP) return; E4.set(0, 0, (h2 - .5) * .1 + Math.sin(T * 47 + h * 40) * j + (h > .5 ? PI : 0)); M4.compose(P4.set(px + Math.sin(T * 53 + h2 * 40) * j, -r * RH + Math.cos(T * 61 + h * 60) * j, -.5 + h2 * .1), Q4.setFromEuler(E4), S4.set(sx * 1.0, 1, 1)); o.setMatrixAt(cn[i], M4); zone(r, Math.floor(h2 * 3), K1).multiplyScalar(lerp(.15, 1, f) * dim * (.88 + h2 * .24)); o.setColorAt(cn[i]++, K1);
      if (sx > .9 && f > .5) { const u = hash(id + 5, r + 77); if (u < .05 && ng < 120) { E4.set(0, 0, u * 90); M4.compose(P4.set(px + (h - .5) * .2, -r * RH, .07), Q4.setFromEuler(E4), S4.setScalar(.8 + h2 * .4)); v.gm.setMatrixAt(ng++, M4); } else if (u > .955 && nf < 120) { E4.set(0, 0, u * 200); M4.compose(P4.set(px, -r * RH, .06), Q4.setFromEuler(E4), S4.setScalar(1.1)); v.fo.setMatrixAt(nf++, M4); } } };
    for (let r = R0; r <= R1; r++) {
      if (r < eaten) continue; const odd = r & 1, xs = odd ? [-2.25, -1.5, -.5, .5, 1.5, 2.25] : [-2, -1, 0, 1, 2];
      for (let k = 0; k < n; k++) { const pr = x.p[k].r, f = clamp(lim[k] - r + .5, 0, 1), hx = W.x[r], dim = k === mk || mk < 0 ? 1 : .66;
        for (const c of xs) { const edge = Math.abs(c) === 2.25; if (!edge && c * 2 === hx) { if (r <= pr) { if (nd < 200) { M4.makeTranslation(v.X[k] + c, -r * RH, -.95); v.dg.setMatrixAt(nd++, M4); } continue; }
            if (f > 0) { const g = f < 1 ? 1 - (1 - f) ** 3 : 1, nx = r === pr + 1 && m.st === 1 ? 1 + Math.sin(T * 9) * .012 : 1; E4.set(0, 0, hash(r, k) > .5 ? PI : 0); M4.compose(P4.set(v.X[k] + c, -r * RH, -.48), Q4.setFromEuler(E4), S4.setScalar(lerp(.55, 1, g) * nx)); v.so.setMatrixAt(ns, M4); v.pb.setMatrixAt(ns, M4); K2.set('#ffffff').multiplyScalar(lerp(.25, 1, g) * (k === mk || mk < 0 ? 1 : .72)); v.so.setColorAt(ns, K2); v.pb.setColorAt(ns++, K2); continue; } }
          stone(v.X[k] + c, r, Math.round(c * 4) + 40, edge ? .52 : 1, f, dim); } }
      for (let j = 0; j < SD; j++) for (const d of [-1, 1]) stone(d * (hw + .62 + j + odd * .5), r, d * (j + 200), 1, clamp((mk >= 0 ? lim[mk] : 6) - r + .5, 0, 1), .5); }
    v.rk.forEach((o, i) => { o.count = cn[i]; o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; }); for (const [o, c] of [[v.so, ns], [v.pb, ns], [v.dg, nd], [v.gm, ng], [v.fo, nf]]) { o.count = c; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
    v.bw.position.y = Math.min(.5, cy + 40) - 40; let np = 0; const s0 = Math.max(0, Math.floor((-cy - vh / 2) / 3.8) - 1); for (let i = s0; i < s0 + Math.ceil(vh / 3.8) + 3 && np < 84; i++) for (let k = 0; k <= n; k++) { M4.makeTranslation(-hw + k * LP, .4 - 1.9 - i * 3.8, -.3); v.pl.setMatrixAt(np++, M4); } v.pl.count = np; v.pl.instanceMatrix.needsUpdate = true; v.st.forEach(g => g.forEach(o => o.position.y = Math.min(.4, cy + 34) - 35)); const top = cy + vh / 2 > -1; v.up0.forEach(o => o.visible = top); v.lid.visible = top;
    // ミミズ
    const wm = v.wm, u = m.et / 60, chew = fin && u > .8 && u < 1.85 ? Math.sin((u - .8) * 19) : 0, op = fin ? sm(.1, .3, u) * (1 - sm(.66, .78, u)) : 0; x.ch = lerp(x.ch, chew, 1 - Math.exp(-20 * dt)); wm.visible = m.st > 0 || m.t > 60; const wob = m.st === 1 ? Math.abs(Math.sin(T * 7)) * .12 : 0; wm.position.set(0, -x.w * RH + .32 + wob + op * .25, -.2); wm.rotation.z = Math.sin(T * 2.3) * .008; wm.scale.set(1 + x.ch * .012, 1 - x.ch * .045, 1 + x.ch * .06);
    const tgt = x.p[fin && L >= 0 ? L : x.p.reduce((b, q, i) => q.r < x.p[b].r ? i : b, 0)], hap = fin && u > .84; wm.ey.forEach(e => { const ax = clamp((tgt.x - e.position.x) / 9, -.55, .55); e.p.rotation.set(hap ? 0 : .5, lerp(e.p.rotation.y, ax, 1 - Math.exp(-6 * dt)), 0); e.hp.visible = e.cl.visible = hap; e.p.visible = e.w.visible = e.l.visible = !hap; const bl = Math.sin(T * 1.7) > .985 ? 1 : 0; e.l.rotation.set(hap ? -.95 : lerp(-.32, .5, bl), 0, hap ? 0 : e.d * .34); });
    const d1 = foc.r - x.w; if (m.st === 1 && wm.visible) { if (Math.random() < dt * 26) { const px = (Math.random() * 2 - 1) * hw; v.fx.add({ k: 'dot', x: px, y: -x.w * RH, z: .9, vx: (Math.random() - .5) * 2, vy: 1 + Math.random() * 2, g: 13, s: .12 + Math.random() * .14, l: .8, col: ['#8a74f0', '#4fb0ea', '#ff9422'][Math.floor(Math.random() * 3)] }); } if (d1 < 3.5) v.shake = Math.max(v.shake, .24 - d1 * .05); x.gr -= dt; if (x.gr < 0 && d1 < 7) { x.gr = .8 + d1 * .16; snd('growl'); } }
    if (fin) { if (x.fs < 1 && u > .36) { x.fs = 1; snd('gulp'); v.shake = .5; const q = x.p[L]; for (let i = 0; i < 16; i++) v.fx.add({ k: 'ray', x: q.x + (Math.random() - .5) * 1.6, y: q.y - 1 - Math.random() * 1.6, z: .8, vy: 9 + Math.random() * 5, s: .7, l: .3, col: '#ffffff', add: 1, fl: 'v' }); } if (x.fs < 2 && u > 1.95) { x.fs = 2; snd('burp'); v.fx.burst(7, { k: 'smoke', x: clamp(v.X[L], -hw * .09, hw * .09), y: -x.w * RH - .2, z: 1.9, v: 1.6, vy: -.6, vz: 1, dr: 2, s: .5, s1: 1.1, l: 1, col: '#c8ff9a', a: .75 }); } } else x.fs = 0;
    // 次に押すキーの印(自分だけ)
    const mp = mk >= 0 ? m.p[mk] : null, kon = mp && m.st < 2 && sess.S?.ph === 'mplay'; v.kc.forEach(o => { o.visible = !!kon; if (!kon) return; o.k = Math.max(0, o.k - dt * 7); const q = x.p[mk]; o.position.set(q.x + o.d * .5, q.y - RH, .06); o.scale.setScalar((n > 2 ? 1.25 : 1) * (1 - o.k * .22)); o.material.opacity = mp.su > m.t ? .3 : .95; }); if (v.kb) show(v.kb, !!kon);
    if (v.cl && (v.cl.t -= dt) < 0) { v.cl.remove(); v.cl = null; }
  },
  event(v, e, m, a) {
    const k = v.A.indexOf(a), own = e.p === v.me; if (e.y === 'clang' && a) { const q = v.x.p[k], cx = q.x + e.d * .42, cy = q.y - RH * .62; snd(own ? 'clang' : 'clang2'); v.fx.hit(cx, cy, .75, '#ffe27a', own ? .55 : .35); a.flash = .7; if (own) { v.shake = .42; v.cl?.remove(); const p = V3(q.x + e.d * 1.25, q.y + .75, .5).project(v.E.cam); v.cl = el(`<div class="clg big y" style="left:${clamp((p.x * .5 + .5) * 100, 9, 91)}%;top:${(-p.y * .5 + .5) * 100}%">カキン！</div>`, v.h); v.cl.t = .6; } }
  }
});
