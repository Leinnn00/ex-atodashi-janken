// 粒子: 1回の描画で全部出す。加算と通常を同じ板で混ぜる(前乗算アルファ)
import { THREE, V3, C, canvasTex } from './engine.js';
const K = { dot: 0, spark: 1, star: 2, smoke: 3, ring: 4, conf: 5, ray: 6, bolt: 7 };
let atlas; const tex = () => atlas || (atlas = canvasTex(512, 256, g => {
  const at = (i, f) => { g.save(); g.translate(i % 4 * 128 + 64, Math.floor(i / 4) * 128 + 64); g.beginPath(); g.rect(-63, -63, 126, 126); g.clip(); f(); g.restore(); };
  const rad = (r, s) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); s.forEach(([o, a]) => q.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  at(0, () => rad(60, [[0, 1], [.5, 1], [.62, .9], [.7, 0], [1, 0]]));
  at(1, () => { rad(60, [[0, 1], [.12, .9], [.35, .25], [1, 0]]); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, -60); g.lineTo(5, 0); g.fill(); } });
  at(2, () => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 25 : 54, a = i * Math.PI / 5; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.fill(); });
  at(3, () => { for (const [x, y, r, a] of [[0, 4, 44, .9], [-24, 12, 28, .8], [24, 10, 30, .85], [8, -22, 30, .9], [-16, -14, 28, .85]]) { const q = g.createRadialGradient(x - 6, y - 8, 2, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(.7, `rgba(235,235,245,${a})`); q.addColorStop(1, 'rgba(220,220,240,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  at(4, () => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.stroke(); });
  at(5, () => { g.fillStyle = '#fff'; g.fillRect(-40, -26, 80, 52); });
  at(6, () => { const q = g.createLinearGradient(-60, 0, 60, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.8, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, 60, 9, 0, 0, 7); g.fill(); });
  at(7, () => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(-14, -56); g.lineTo(12, -16); g.lineTo(-12, -4); g.lineTo(14, 56); g.stroke(); });
}));
const MAX = 900;
export class Fx {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = new Float32Array(MAX * 4); this.b = new Float32Array(MAX * 4); this.c = new Float32Array(MAX * 4); this.d = new Float32Array(MAX * 4);
    const A = (n, a) => { const t = new THREE.InstancedBufferAttribute(a, 4); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, t); return t; }; this.A = [A('a', this.a), A('b', this.b), A('c', this.c), A('d', this.d)];
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: tex() } },
      vertexShader: `attribute vec4 a,b,c,d; varying vec2 u; varying vec4 k; varying float ad; void main(){ k=c; ad=d.z; float f=b.w; u=(uv+vec2(mod(f,4.),1.-floor(f/4.)))/vec2(4.,2.); vec2 q=position.xy*vec2(b.x,b.y); 
        vec4 mv; if(d.w>.5){ mv=modelViewMatrix*vec4(a.xyz+vec3(q.x,0.,q.y),1.); } else { mv=modelViewMatrix*vec4(a.xyz,1.); float r=a.w; float dz=length(mv.xyz), kf=1.-min(.5,max(b.x,b.y)*.75/dz); mv.xyz*=kf; q*=kf; if(d.w<-.5){ vec3 v=(modelViewMatrix*vec4(d.x,b.z,d.y,0.)).xyz; r=atan(v.y,v.x); } mv.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*q; } gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D t; varying vec2 u; varying vec4 k; varying float ad; void main(){ vec4 s=texture2D(t,u); float al=s.a*k.a; if(al<.004) discard; gl_FragColor=vec4(k.rgb*s.rgb*al,al*(1.-ad)); }` })); this.m.frustumCulled = false; this.m.renderOrder = 20; g.instanceCount = 0; scene.add(this.m); this.L = []; this.col = {};
  }
  add(o) { if (this.L.length >= MAX) this.L.shift(); const p = { k: 'dot', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, dr: 0, s: .2, s1: null, r: 0, vr: 0, t: 0, l: .6, col: '#fff', a: 1, add: 0, gr: 0, sx: 1, fl: null, em: 1, ...o }; const c = this.col[p.col] || (this.col[p.col] = C(p.col)); p.c = c; this.L.push(p); return p; }
  burst(n, o, f) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), s = (o.v || 3) * (.4 + Math.random() * .8); this.add({ ...o, vx: Math.cos(a) * q * s + (o.vx || 0), vy: (o.up ? Math.abs(u) : u) * s + (o.vy || 0), vz: Math.sin(a) * q * s + (o.vz || 0), r: Math.random() * 6, l: (o.l || .6) * (.6 + Math.random() * .6), s: (o.s || .15) * (.6 + Math.random() * .8), col: Array.isArray(o.col) ? o.col[i % o.col.length] : o.col, ...(f ? f(i) : {}) }); } }
  dust(x, y, z, n = 5, col = '#ffffff') { this.burst(n, { k: 'smoke', x, y: y + .08, z, v: 1.3, up: 1, vy: .2, dr: 4, s: .26, s1: .5, l: .5, col, a: .7 }); }
  hit(x, y, z, col = '#fff27a', k = 1) { this.add({ k: 'spark', x, y, z, s: 1.6 * k, s1: 2.4 * k, l: .16, col: '#fff', add: 1, em: 1.6 }); this.burst(12 * k, { k: 'star', x, y, z, v: 5 * k, s: .24, s1: .02, l: .5, col: [col, '#ffffff', '#ff7ab0'], dr: 3, vr: 8 }); this.burst(10 * k, { k: 'ray', x, y, z, v: 9 * k, s: .55, sx: 1, l: .22, col, add: 1, fl: 'v', dr: 4, em: 2 }); this.ring(x, y, z, col, 2 * k); }
  ring(x, y, z, col, s = 2, flat = 0, l = .35) { this.add({ k: 'ring', x, y, z, s: s * .2, s1: s, l, col, add: 1, em: 1.5, fl: flat ? 'f' : null }); }
  confetti(x, y, z, n = 60, v = 6, w = 0) { this.burst(n, { k: 'conf', x, y, z, v, up: 1, vy: v * .5, g: 5, dr: 1.6, s: .15, l: 2.6, col: ['#ff4f79', '#ffd02e', '#25e0c6', '#4fb8ff', '#b27bff', '#ffffff'], vr: 6 }, () => ({ x: x + (Math.random() - .5) * w, conf: 1 })); }
  update(dt) {
    let n = 0; const { a, b, c, d } = this; this.L = this.L.filter(p => (p.t += dt) < p.l); for (const p of this.L) {
      p.vy -= p.g * dt; const q = Math.exp(-p.dr * dt); p.vx *= q; p.vy *= q; p.vz *= q; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt; if (p.gr && p.y < p.gr) { p.y = p.gr; p.vy *= -.3; }
      const t = p.t / p.l, s = p.s1 == null ? p.s : p.s + (p.s1 - p.s) * (1 - (1 - t) ** 2), al = p.a * (t < .7 ? 1 : (1 - t) / .3) * Math.min(1, p.t * 60), i = n * 4;
      a[i] = p.x; a[i + 1] = p.y; a[i + 2] = p.z; a[i + 3] = p.r; const sy = p.conf ? s * Math.cos(p.t * 9 + p.r) : s; b[i] = s * p.sx; b[i + 1] = sy; b[i + 2] = p.vy; b[i + 3] = K[p.k]; c[i] = p.c.r * p.em; c[i + 1] = p.c.g * p.em; c[i + 2] = p.c.b * p.em; c[i + 3] = al; d[i] = p.vx; d[i + 1] = p.vz; d[i + 2] = p.add; d[i + 3] = p.fl === 'f' ? 1 : p.fl === 'v' ? -1 : 0; n++;
    } this.m.geometry.instanceCount = n; for (const x of this.A) { x.clearUpdateRanges(); x.addUpdateRange(0, n * 4); x.needsUpdate = true; }
  }
}
