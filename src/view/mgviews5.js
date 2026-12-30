// ペンキぬりたての見た目: マス目の床を なめらかなペンキとして描く
import { THREE, V3, C, toy, canvasTex } from './engine.js'; import { mesh, glow, PAL, lathe } from './studio.js';
import { define, PI, clamp, lerp, sm, rbox, flat } from './mini.js'; import { el, $, setT, tog, show, icon, pc } from './ui.js'; import { snd } from '../audio/audio.js';
import { W, N as NC, place, msg } from './mgviews.js'; import { dizzy } from './mgviews2.js'; import * as PT from '../sim/mg/paint.js';

const N = PT.N, NN = N * N;
const GL = `uniform sampler2D uM,uW; uniform vec3 uC[4]; uniform float uR;
  float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  vec4 bsp(sampler2D t,vec2 u){ u=u*${N}.-.5; vec2 i=floor(u),f=u-i; vec2 a=f*f,b=a*f; vec2 w0=a-.5*(b+f),w1=1.5*b-2.5*a+1.,w3=.5*(b-a); w0=(1.-f)*(1.-f)*(1.-f)/6.; w1=(4.-6.*a+3.*b)/6.; w3=b/6.; vec2 w2=1.-w0-w1-w3; vec2 g0=w0+w1,g1=w2+w3; vec2 p0=(i-.5+w1/g0)/${N}.,p1=(i+1.5+w3/g1)/${N}.; return (texture2D(t,vec2(p0.x,p0.y))*g0.x+texture2D(t,vec2(p1.x,p0.y))*g1.x)*g0.y+(texture2D(t,vec2(p0.x,p1.y))*g0.x+texture2D(t,vec2(p1.x,p1.y))*g1.x)*g1.y; }
  vec2 uvp(vec2 w){ return (w+uR+vec2(ns(w*2.6)-.5,ns(w*2.6+9.)-.5)*.2)/(2.*uR); }
  float top4(vec4 k){ return max(max(k.x,k.y),max(k.z,k.w)); }
  float hgt(vec2 w){ vec4 k=bsp(uM,uvp(w)); return smoothstep(.38,.66,dot(k,vec4(1.)))*(.55+.45*smoothstep(.45,.75,top4(k))); }
  float pCov,pWet; vec3 pCol;`;
function floorMat(R, tex) {
  const u = { uM: { value: null }, uW: { value: null }, uC: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uR: { value: R } };
  const m = toy({ map: tex, roughness: .5, envMapIntensity: .55 }, { uni: u, fh: GL, rim: '.25',
    fc: `{ vec2 q=uvp(vWp.xz); vec4 k=bsp(uM,q); float mx=top4(k); pCov=smoothstep(.42,.5,dot(k,vec4(1.))); pCol=k.x>=mx?uC[0]:k.y>=mx?uC[1]:k.z>=mx?uC[2]:uC[3]; pWet=clamp(bsp(uW,q).x*1.25,0.,1.); vec4 s=k; float se=mx; if(k.x>=mx) s.x=0.; else if(k.y>=mx) s.y=0.; else if(k.z>=mx) s.z=0.; else s.w=0.; float ed=smoothstep(0.,.16,mx-top4(s)); float st=ns(vec2(vWp.x*2.2,vWp.z*13.))*.6+ns(vWp.xz*17.)*.4; vec3 sat=pow(pCol,vec3(1.35))*.92; vec3 dry=mix(sat,vec3(.9),.06)*(.9+st*.16); vec3 wt=sat*.94; diffuseColor.rgb=mix(diffuseColor.rgb,mix(dry,wt,pWet)*mix(.8,1.,ed),pCov); }`,
    fr: `roughnessFactor=mix(roughnessFactor,mix(.62,.1,pWet),pCov);`,
    fe: `{ float e=.07; float a=hgt(vWp.xz),bx=hgt(vWp.xz+vec2(e,0.)),bz=hgt(vWp.xz+vec2(0.,e)); vec2 d=vec2(bx-a,bz-a)*1.5; float r0=ns(vWp.xz*4.),rx=ns(vWp.xz*4.+vec2(.25,0.)),rz=ns(vWp.xz*4.+vec2(0.,.25)); d+=vec2(rx-r0,rz-r0)*.34*pWet*pCov; normal=normalize(normal-(viewMatrix*vec4(d.x,0.,d.y,0.)).xyz); }` });
  m.u = u; return m;
}
const rounded = (R, r, o = 0) => { const s = new THREE.Shape(), a = R + o, c = r + o, x = a - c; s.absarc(x, x, c, 0, PI / 2); s.absarc(-x, x, c, PI / 2, PI); s.absarc(-x, -x, c, PI, PI * 1.5); s.absarc(x, -x, c, PI * 1.5, PI * 2); return s; };
const plate = (R, r, o, h, y) => { const g = new THREE.ExtrudeGeometry(rounded(R, r, o), { depth: h - .16, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 3, curveSegments: 14 }); g.rotateX(PI / 2); g.translate(0, y - .08, 0); return g; };
const loop = (R, r) => { const L = [], x = R - r; [[x, x, 0], [-x, x, 1], [-x, -x, 2], [x, -x, 3]].forEach(([a, b, k]) => { for (let i = 0; i <= 8; i++) { const t = (k + i / 8) * PI / 2; L.push(V3(a + Math.cos(t) * r, 0, b + Math.sin(t) * r)); } const n = [[-1, 0], [0, -1], [1, 0], [0, 1]][k], e = L[L.length - 1]; for (let i = 1; i < 12; i++) L.push(V3(e.x + n[0] * x * 2 * i / 12, 0, e.z + n[1] * x * 2 * i / 12)); }); return new THREE.CatmullRomCurve3(L, true, 'centripetal'); };

function roller() {
  const g = new THREE.Group(), r = g.r = new THREE.Group(), m = g.m = toy({ color: '#fff', roughness: .16 }), w = W(), dk = toy({ color: '#3a2f6e', roughness: .45 });
  const nap = new THREE.CylinderGeometry(.17, .17, 1, 36, 20); { const p = nap.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), l = Math.hypot(x, z); if (l > .1) { const k = 1 + Math.sin(Math.atan2(z, x) * 9 + y * 22) * .035; p.setX(i, x * k); p.setZ(i, z * k); } } nap.computeVertexNormals(); }
  g.nap = mesh(nap, m); g.nap.rotation.z = PI / 2; r.add(g.nap); g.cp = [-1, 1].map(d => { const c = mesh(new THREE.CylinderGeometry(.12, .12, .05, 24), w); c.rotation.z = PI / 2; c.d = d; r.add(c); return c; }); r.position.set(0, .18, .72); g.add(r);
  const tube = (pts, rad, mat) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => V3(...a)), false, 'catmullrom', .15), 26, rad, 10), mat); g.yo = tube([[-.5, 0, 0], [-.5, .16, -.02], [-.2, .24, -.06], [.2, .24, -.06], [.5, .16, -.02], [.5, 0, 0]], .03, w); g.yo.position.copy(r.position); g.add(g.yo, tube([[0, .42, .66], [0, .56, .46], [0, .68, .3]], .036, w), mesh(new THREE.CapsuleGeometry(.045, .5, 6, 14).rotateZ(PI / 2).translate(0, .69, .29), dk)); return g;
}
function bucket(c) { const g = new THREE.Group(), pa = toy({ color: c, roughness: .12 }); g.add(mesh(lathe([[0, 0], [.95, 0], [1, .06], [1.12, 1.9], [1.2, 1.92], [1.2, 2.04], [1.08, 2.04], [1.04, 1.7], [0, 1.7]], 48), W()), mesh(new THREE.CylinderGeometry(1.05, 1.05, .1, 44), pa, 0, 1.78, 0)); const b = mesh(new THREE.CylinderGeometry(1.085, 1.03, .85, 48, 1, true), pa, 0, .98, 0); b.scale.setScalar(1.015); g.add(b); for (const [a, h, r] of [[.3, .8, .13], [.75, 1.15, .1], [-.2, .55, .11], [1.2, .7, .09]]) { const d = mesh(new THREE.CapsuleGeometry(r, h, 6, 14), pa, Math.sin(a) * 1.12, 2.0 - h / 2, Math.cos(a) * 1.12); g.add(d); } const hd = mesh(new THREE.TorusGeometry(1.14, .035, 8, 40, PI), toy({ color: '#c9d2f0', metalness: .6, roughness: .3 }), 0, 1.9, 0); hd.rotation.x = -.9; g.add(hd); return g; }

define('paint', {
  build(v, s) {
    v.sky('ice', ['#3b6fe0', '#8fb8ff', '#ffc8ec', '#fff3c8']); v.sun({ p: [5, 14, 6], s: 11, k: 2.45, far: 40 }); v.planet(22, ['#ffd45e', '#fff0b8', '#ff9a4a'], { ring: '#fff0d8', atm: '#ffe6b0' }, [48, 4, -92]); v.planet(9, ['#ff9ac8', '#ffe0f0', '#d860a8'], { stripe: .5 }, [-46, 20, -84]);
    const tx = canvasTex(1024, 1024, g => { g.fillStyle = '#f4f1ff'; g.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) { g.fillStyle = '#e8e3fa'; g.fillRect(x * 128, y * 128, 128, 128); } });
    v.ar = [2, 3, 4].map(n => { const R = PT.half(n), g = new THREE.Group(); g.n = n; g.R = R; const f = new THREE.ShapeGeometry(rounded(R, PT.CR), 16); f.rotateX(-PI / 2); const uv = f.attributes.uv, p = f.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / R * .5 + .5, p.getZ(i) / R * .5 + .5); g.m = floorMat(R, tx); const fl = new THREE.Mesh(f, g.m); fl.receiveShadow = true; g.add(fl); g.add(mesh(plate(R, PT.CR, .42, .9, -.02), W(), 0, 0, 0, 0)); g.add(mesh(plate(R, PT.CR, .5, .12, -.5), glow('#ffb0e0', 1.6), 0, 0, 0, 0, 0));
      const lp = loop(R + .2, PT.CR + .2), rl = mesh(new THREE.TubeGeometry(lp, 220, .11, 12, true), toy({ map: canvasTex(1024, 32, q => { for (let i = -1; i < 32; i++) { q.fillStyle = i % 2 ? '#ffffff' : '#ff7ab8'; q.beginPath(); q.moveTo(i * 32, 0); q.lineTo(i * 32 + 32, 0); q.lineTo(i * 32 + 46, 32); q.lineTo(i * 32 + 14, 32); q.fill(); } }), roughness: .35 }), 0, .36, 0); g.add(rl); const po = new THREE.InstancedMesh(new THREE.CylinderGeometry(.075, .09, .4, 14), W(), 28), M = new THREE.Matrix4(); for (let i = 0; i < 28; i++) { const q = lp.getPointAt(i / 28); po.setMatrixAt(i, M.makeTranslation(q.x, .16, q.z)); } po.castShadow = true; g.add(po);
      [[-1, -1, 0], [1, -1, 1], [-1.02, 1, 2], [1.02, 1, 3]].forEach(([x, z, i]) => { if (z > 0) return; const b = bucket(PAL[i]); b.position.set(x * (R + 1.5), -.45, z * (R + 1.0)); b.scale.setScalar(1.05); b.rotation.z = -x * .06; g.add(b); }); s.add(g); return g; });
    const dt = () => { const t = new THREE.DataTexture(new Uint8Array(NN * 4), N, N, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; v.tm = dt(); v.tw = dt(); v.ar.forEach(g => { g.m.u.uM.value = v.tm; g.m.u.uW.value = v.tw; }); v.fa = new Float32Array(NN * 4); v.fw = new Float32Array(NN);
    v.rr = [0, 1, 2, 3].map(() => { const r = roller(); s.add(r); return r; }); v.dz = [0, 1, 2, 3].map(() => { const d = dizzy(); s.add(d); return d; }); v.stands({ r: 13.4, y: -2, a0: .5, a1: 1.45 }); v.floaties([[-15, 6, -14, 1.2], [15, 7, -14, 1], [-9, 9, -20, .9], [10, 10, -21, 1.1]]);
  },
  begin(v, m) {
    v.h.classList.add('pnt'); v.ar.forEach(g => g.visible = g.n === m.n); v.g = v.ar.find(g => g.n === m.n); v.g.m.u.uC.value.forEach((c, k) => c.copy(C(v.A[k]?.col || '#fff'))); v.fa.fill(0); v.fw.fill(0); v.x = { d: m.p.map(() => 0), a: m.p.map(() => 0), sh: m.p.map(() => 0), nu: 0, lc: 0, big: 0 };
    v.rr.forEach((r, k) => { const p = m.p[k]; r.visible = !!p; if (!p) return; const w = PT.rad(p) * 2 * .94; r.m.color.copy(C(v.A[k].col)); r.nap.scale.y = w; r.cp.forEach(c => c.position.x = c.d * (w / 2 + .02)); r.yo.scale.x = (w / 2 + .05) / .5; }); v.dz.forEach(d => d.visible = false);
    v.br = el(`<div class="shr"><div class="sb">${v.A.map(a => `<i style="${pc(a.k)}"></i>`).join('')}</div></div>`, v.h);
  },
  frame(v, m, dt) {
    const x = v.x, al = m.ast ?? m.st, fin = al === 2, F = PT.floor(m.n), b = PT.open(m.g), k1 = 1 - Math.exp(-20 * dt), k2 = 1 - Math.exp(-9 * dt), A = v.tm.image.data, B = v.tw.image.data;
    // マスの色を なめらかに追いかける(通信のずれで色がちらつかないように)
    const a = m.p.map(() => 0); for (let i = 0; i < NN; i++) { const c = b[i], w = PT.who(c); if (w >= 0 && F.ok[i]) a[w]++; let u = c; if (!F.ok[i]) { const X = i % N, Y = Math.floor(i / N), ix = clamp(X, 1, N - 2), iy = clamp(Y, 1, N - 2); let q = iy * N + ix; for (let t = 1; t < 6 && !F.ok[q]; t++) q = clamp(Y + Math.sign(N / 2 - Y) * t, 0, N - 1) * N + clamp(X + Math.sign(N / 2 - X) * t, 0, N - 1); u = b[q]; } const o = PT.who(u); for (let j = 0; j < 4; j++) { const z = i * 4 + j; v.fa[z] += ((o === j ? 1 : 0) - v.fa[z]) * k1; A[z] = v.fa[z] * 255; } v.fw[i] += (PT.wet(u) / PT.WET - v.fw[i]) * k2; B[i * 4] = v.fw[i] * 255; } v.tm.needsUpdate = v.tw.needsUpdate = true;
    const left = (PT.TIME - m.c) / 60, hide = m.st === 1 && left < 4;
    m.p.forEach((p, k) => {
      const q = v.A[k], o = v.at(v.sess, m, k), sp = Math.hypot(p.vx, p.vz), own = p.i === v.me, r = v.rr[k], col = q.col; place(v, q, o); v.anim(q, p, m); const st = p.sn > 0 && m.st === 1; if (st) q.play('stun', 0).face('hurt'); else if (m.st === 1) q.play('push', sp / 4.4).face(p.d ? 'mad' : p.hv > .2 ? 'mad' : 'n'); if (m.st === 0) q.play('push', 0).face('mad'); if (p.d) q.play('push', 1); if (fin) { x.f = x.f || []; x.f[k] = x.f[k] ?? o.f; let d = x.f[k] % (PI * 2); if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2; q.g.rotation.y = d * (1 - sm(8, 34, m.et)); }
      r.position.set(o.x, o.y, o.z); r.rotation.set(st ? -.25 : 0, o.f, st ? Math.sin(v.t * 20) * .12 : 0); r.nap.rotation.x += sp * dt * 5.6; r.visible = !(fin && m.et > 14); if (fin && m.et > 14 && x.sh[k] !== 9) x.sh[k] = 9;
      const dz = v.dz[k]; dz.visible = st; if (st) { dz.position.set(o.x, o.y + (q.k === 'pomu' ? 2.0 : 1.78), o.z); dz.tick(v.t + k); }
      // ローラーのしぶき
      if (m.st === 1 && !st && sp > 2.2 && a[k] > x.a[k]) { const rw = PT.rad(p), fx = Math.sin(o.f), fz = Math.cos(o.f); if (Math.random() < dt * (p.d ? 90 : 26)) { const e = (Math.random() * 2 - 1) * rw; v.fx.add({ k: 'dot', x: o.x + fx * .8 + fz * e, y: .16, z: o.z + fz * .8 - fx * e, vx: fx * 2 + (Math.random() - .5) * 2, vy: 1.6 + Math.random() * 2, vz: fz * 2 + (Math.random() - .5) * 2, g: 13, s: .07 + Math.random() * .1, l: .42, col }); } if (own) { x.nu -= dt; if (x.nu < 0) { x.nu = .14; snd('nuri', Math.random()); } } } x.a[k] = a[k];
      const pct = a[k] / F.c * 100; v.stat(p.i, m.st === 0 ? '' : hide ? '？？' : `${pct.toFixed(fin ? 1 : 0)}%${m.ho === k && m.st === 1 ? ' すぐかわく' : ''}`); if (p.tr && Math.random() < dt * 5 && m.st === 1) v.fx.add({ k: 'star', x: o.x + (Math.random() - .5), y: .5 + Math.random() * .8, z: o.z + (Math.random() - .5), vy: .8, s: .16, s1: .02, l: .5, col: '#ffe27a' });
    });
    const S = a.reduce((x, y) => x + y, 0); [...$('.sb', v.br).children].forEach((e, k) => { e.style.width = hide ? 100 / m.n + '%' : a[k] / F.c * 100 + '%'; }); if (fin) [...$('.sb', v.br).children].forEach((e, k) => setT(e, `${(a[k] / F.c * 100).toFixed(1)}%`)); tog(v.br, 'hidn', hide); tog(v.br, 'fin', fin);
    if (m.st === 1 && left <= 5 && Math.ceil(left) !== x.lc) { x.lc = Math.ceil(left); if (x.lc > 0) { snd('ready'); msg(v, x.lc, '', 700, 'hi c'); } } v.chip(m.st === 1 && left > 5 ? `のこり ${Math.ceil(left)}秒` : '');
    const R = F.R, L = v.A.find(q => q.i === m.lose), z = fin ? sm(66, 100, m.et) : 0, lx = L ? L.g.position.x : 0, lz = L ? L.g.position.z : 0; v.look([lx * .8 * z, lerp(R * 2.16, 4.4, z), lerp(R * 1.56 + .5, lz + 6.2, z)], [lx * .9 * z, lerp(0, .9, z), lerp(R * .085, lz, z)], 42);
  },
  event(v, e, m, a) {
    const p = a?.g.position; switch (e.y) {
      case 'dash': snd('dash'); if (p) v.fx.burst(8, { k: 'dot', x: p.x, y: .2, z: p.z, v: 3, up: 1, g: 11, s: .12, l: .45, col: a.col }); break;
      case 'bonk': snd('bonk2'); if (p) v.fx.hit(p.x, .9, p.z, '#ffffff', .5); break;
      case 'splat': { snd('splash'); const o = v.A.find(q => q.i === e.q); if (o) { o.flash = 1; o.punch(-3); } v.fx.hit(e.x, .9, e.z, a.col, .7); v.fx.burst(34, { k: 'dot', x: e.x, y: .5, z: e.z, v: 6.5, up: 1, vy: 2, g: 14, s: .24, s1: .1, l: .7, col: [a.col, a.col, '#ffffff'] }); v.fx.ring(e.x, .06, e.z, a.col, 3.4, 1, .4); if (e.p === v.me || e.q === v.me) v.shake = .45; break; }
      case 'lose': snd('fix'); break;
    }
  }
});
