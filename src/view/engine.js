// 描画の土台: 光・材質・にじみ・色調整
import * as THREE from 'three';
export { THREE };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = c => new THREE.Color(c);
const RIM = { value: new THREE.Color('#bfd4ff') }, RIMK = { value: .55 }, TIME = { value: 0 };
export const uni = { rim: RIM, rimk: RIMK, time: TIME };

// 頂点ごとの 色・影・ざらつき・発光 を読む材質。輪郭にやわらかい縁光を足す
export function toy(o = {}, x = {}) {
  const m = new (x.phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ roughness: .45, metalness: 0, envMapIntensity: 1, ...o });
  m.onBeforeCompile = s => {
    s.uniforms.uRim = RIM; s.uniforms.uRimK = RIMK; s.uniforms.uTime = TIME; m.userData.sh = s;
    s.uniforms.uFlash = m.userData.flash = m.userData.flash || { value: new THREE.Vector4(1, 1, 1, 0) };
    if (x.uni) Object.assign(s.uniforms, x.uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${x.vc ? 'attribute vec4 aCol; attribute vec2 aMat; varying vec4 vCol; varying vec2 vMat;' : ''} varying vec3 vWp; ${x.vh || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n ${x.vc ? 'vCol=vec4(pow(aCol.rgb,vec3(2.2)),aCol.a); vMat=aMat;' : ''} ${x.vb || ''}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n vWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uRim; uniform float uRimK,uTime; uniform vec4 uFlash; ${x.vc ? 'varying vec4 vCol; varying vec2 vMat;' : ''} varying vec3 vWp; ${x.fh || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n ${x.vc ? 'diffuseColor.rgb*=vCol.rgb;' : ''} ${x.fc || ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=${x.vc ? 'vMat.x' : 'roughness'}; ${x.fr || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n ${x.vc ? 'totalEmissiveRadiance+=vCol.rgb*vMat.y*4.;' : ''} ${x.fe || ''}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n ${x.vc ? 'float ao_=vCol.a; reflectedLight.indirectDiffuse*=ao_; reflectedLight.indirectSpecular*=ao_*ao_; reflectedLight.directDiffuse*=mix(.62,1.,ao_);' : ''}`)
      .replace('#include <opaque_fragment>', `
        float rim_=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.2)*(.35+.65*saturate(normal.y*.7+.5));
        outgoingLight+=uRim*rim_*uRimK*${x.vc ? 'mix(.3,1.,vCol.a)' : (x.rim ?? '.6')};
        outgoingLight=mix(outgoingLight,uFlash.rgb,uFlash.a); ${x.fo || ''}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toy' + JSON.stringify([!!x.vc, x.vh, x.vb, x.fh, x.fc, x.fr, x.fe, x.fo, x.rim, !!x.phys]);
  return m;
}
const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
export function unpack(d) {
  const g = new THREE.BufferGeometry(), p = new Uint16Array(b64(d.p)), P = new Float32Array(d.n * 3);
  for (let i = 0; i < P.length; i++) P[i] = d.lo[i % 3] + p[i] / 65535 * d.e[i % 3];
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const q = new Int8Array(b64(d.q)), Q = new Float32Array(q.length); for (let i = 0; i < q.length; i++) Q[i] = q[i] / 127;
  g.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(b64(d.c)), 4, true));
  g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(b64(d.m)), 2, true));
  const I = b64(d.i); g.setIndex(new THREE.BufferAttribute(d.n < 65536 ? new Uint16Array(I) : new Uint32Array(I), 1));
  if (d.b) {
    const b = new Uint8Array(b64(d.b)), w = new Uint8Array(b64(d.w)), S = new Uint16Array(d.n * 4), W = new Float32Array(d.n * 4);
    for (let i = 0; i < d.n; i++) { S[i * 4] = b[i * 2]; S[i * 4 + 1] = b[i * 2 + 1]; W[i * 4 + 1] = w[i] / 255; W[i * 4] = 1 - W[i * 4 + 1]; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  }
  g.computeBoundingSphere(); return g;
}
export function decalGeo(d) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(d.q, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(d.u, 2)); g.setIndex(d.i); return g;
}
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; Object.assign(t, o); return t;
}

const FS = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
class Quad {
  constructor(fs, u) { this.m = new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: 'varying vec2 v;' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }); this.s = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); q.frustumCulled = false; this.s.add(q); this.c = new THREE.Camera(); }
  draw(r, t) { r.setRenderTarget(t); r.render(this.s, this.c); }
}
export class Engine {
  constructor(canvas, o = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.keep });
    r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor(0x0b0730); r.info.autoReset = false;
    this.scale = 1; this.ms = o.ms ?? 4; this.cam = new THREE.PerspectiveCamera(40, 1.6, .1, 400); this.grade = { sat: 1.06, vig: .22, exp: 1, bloom: .5, tint: C('#ffffff'), flash: 0, white: C('#ffffff') };
    const u = t => ({ value: t });
    this.qd = new Quad(`uniform sampler2D t; uniform vec2 p; uniform float k; void main(){ vec3 a=texture2D(t,v+p*vec2(-1.,-1.)).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v+p*vec2(-1.,1.)).rgb+texture2D(t,v+p*vec2(1.,1.)).rgb; a=a*.18+texture2D(t,v).rgb*.28; if(isnan(a.r+a.g+a.b)) a=vec3(0.); if(k>0.){ a=min(a,vec3(12.)); float l=max(a.r,max(a.g,a.b)); a*=smoothstep(k,k+.9,l);} gl_FragColor=vec4(a,1.); }`, { t: u(null), p: u(new THREE.Vector2()), k: u(0) });
    this.qu = new Quad(`uniform sampler2D t,b; uniform vec2 p; uniform float w; void main(){ vec3 a=vec3(0.); a+=texture2D(t,v+p*vec2(-1.,0.)).rgb*2.+texture2D(t,v+p*vec2(1.,0.)).rgb*2.+texture2D(t,v+p*vec2(0.,-1.)).rgb*2.+texture2D(t,v+p*vec2(0.,1.)).rgb*2.+texture2D(t,v).rgb*4.+texture2D(t,v+p).rgb+texture2D(t,v-p).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v+p*vec2(-1.,1.)).rgb; gl_FragColor=vec4(a/16.*w+texture2D(b,v).rgb,1.); }`, { t: u(null), b: u(null), p: u(new THREE.Vector2()), w: u(1) });
    this.qf = new Quad(`uniform sampler2D t,b; uniform float sat,vig,ex,bl,fl,tm; uniform vec3 tint,wh; uniform vec2 rs;
      vec3 neutral(vec3 c){ float s=.8-.04,d=.15; float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<s) return c; float e=1.-s; float n=1.-e*e/(p+e-s); c*=n/p; float g=1.-1./(d*(p-n)+1.); return mix(c,vec3(n),g); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 c=texture2D(t,v).rgb; if(isnan(c.r+c.g+c.b)) c=vec3(0.); c+=texture2D(b,v).rgb*bl; c*=ex*tint; c=neutral(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,sat),0.); vec2 q=v-.5; q.x*=rs.x/rs.y*.75; c*=1.-vig*smoothstep(.3,.95,length(q)*1.25);
      c=mix(c,wh,fl); c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(v*rs+tm)-.5)/255.; gl_FragColor=vec4(c,1.); }`, { t: u(null), b: u(null), sat: u(1), vig: u(.2), ex: u(1), bl: u(.5), fl: u(0), tm: u(0), tint: u(C('#fff')), wh: u(C('#fff')), rs: u(new THREE.Vector2(1, 1)) });
    this.size(o.w || innerWidth, o.h || innerHeight, o.dpr);
  }
  size(w, h, dpr = Math.min(devicePixelRatio || 1, 2)) {
    this.W = w; this.H = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.alloc();
  }
  alloc() {
    this.rt?.dispose(); this.mips?.forEach(m => { m[0].dispose(); m[1].dispose(); });
    const w = Math.max(2, Math.round(this.W * this.dpr * this.scale)), h = Math.max(2, Math.round(this.H * this.dpr * this.scale)), o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, samples: this.ms }); this.mips = []; let a = w, b = h;
    for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push([new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false }), new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })]); }
  }
  render(scene, cam = this.cam) {
    const r = this.r, g = this.grade; r.info.reset(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    let src = this.rt.texture, sw = this.rt.width, sh = this.rt.height;
    this.mips.forEach(([d], i) => { const u = this.qd.m.uniforms; u.t.value = src; u.p.value.set(1 / sw, 1 / sh); u.k.value = i ? 0 : 1.12; this.qd.draw(r, d); src = d.texture; sw = d.width; sh = d.height; });
    let up = this.mips.at(-1)[0];
    for (let i = this.mips.length - 2; i >= 0; i--) { const u = this.qu.m.uniforms; u.t.value = up.texture; u.b.value = this.mips[i][0].texture; u.p.value.set(1 / up.width, 1 / up.height); u.w.value = 1.0; this.qu.draw(r, this.mips[i][1]); up = this.mips[i][1]; }
    const u = this.qf.m.uniforms; u.t.value = this.rt.texture; u.b.value = up.texture; u.sat.value = g.sat; u.vig.value = g.vig; u.ex.value = g.exp; u.bl.value = g.bloom / this.mips.length * 1.6; u.fl.value = g.flash; u.wh.value.copy(g.white); u.tint.value.copy(g.tint); u.rs.value.set(this.W, this.H); u.tm.value = TIME.value % 7; this.qf.draw(r, null);
  }
  // 反射に映り込む照明部屋
  env(sky, mid, gnd, boxes) {
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(20, 32, 16); g.scale(-1, 1, 1);
    s.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { a: { value: C(sky) }, b: { value: C(mid) }, c: { value: C(gnd) } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; uniform vec3 a,b,c; void main(){ float y=normalize(p).y; gl_FragColor=vec4(y>0.?mix(b,a,pow(y,.6)):mix(b,c,pow(-y,.5)),1.); }' })));
    for (const [x, y, z, w, h, col, k] of boxes) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    const p = new THREE.PMREMGenerator(this.r), t = p.fromScene(s, .03).texture; p.dispose(); return t;
  }
}
// 影つきの主光源
export function sun(scene, o = {}) {
  const l = new THREE.DirectionalLight(o.col || '#fff4e0', o.k ?? 2.6), s = o.s || 8; l.position.set(...(o.p || [5, 10, 6])); l.target.position.set(...(o.t || [0, 0, 0])); l.castShadow = true;
  l.shadow.mapSize.set(o.m || 2048, o.m || 2048); const c = l.shadow.camera; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = .5; c.far = o.far || 40; l.shadow.bias = -.0004; l.shadow.normalBias = .025; l.shadow.radius = o.rad ?? 5; scene.add(l, l.target); return l;
}
