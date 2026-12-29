// 宇宙の背景: 起動時に一度だけ絵に焼いて、あとは貼るだけ
import { THREE, C, V3, toy } from './engine.js';
const cache = {};
export function sky(E, name, pal) {
  if (cache[name]) return cache[name];
  const [a, b, c, d] = pal.map(C), rt = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); rt.texture.colorSpace = THREE.NoColorSpace;
  const m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: { value: a }, b: { value: b }, c: { value: c }, d: { value: d } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; uniform vec3 a,b,c,d;
    float h(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float F(vec3 p){ float s=0.,w=.5; for(int i=0;i<6;i++){ s+=w*n(p); p=p*2.03+1.7; w*=.5; } return s; }
    void main(){ float t=(v.x-.5)*6.28318,f=(v.y-.5)*3.14159; vec3 p=vec3(cos(f)*sin(t),sin(f),-cos(f)*cos(t)); vec3 k=mix(a,b,smoothstep(-.7,.7,p.y+.35*(F(p*1.6)-.5)));
      float q=F(p*2.2+F(p*3.)*1.3); float band=exp(-pow((p.y*.8+p.x*.35-.1)*2.1,2.)); k+=c*pow(smoothstep(.42,.85,q),1.4)*(.35+band*1.1); k+=d*pow(smoothstep(.5,.9,F(p*3.1+4.+q)),2.)*(.25+band);
      for(int L=0;L<3;L++){ float sc=90.+float(L)*85.; vec3 g=p*sc; vec3 i=floor(g); float r=h(i+float(L)*7.); if(r>.985){ vec3 o=vec3(h(i+1.),h(i+2.),h(i+3.))*.6+.2; float e=length(fract(g)-o); float br=h(i+9.); vec3 sc3=mix(vec3(.7,.85,1.),vec3(1.,.85,.75),br); k+=sc3*smoothstep(.34-.06*float(L),.0,e)*(.4+br*1.3); } }
      gl_FragColor=vec4(pow(clamp(k,0.,1.),vec3(1./2.2)),1.); }` });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); const old = E.r.getRenderTarget(); E.r.setRenderTarget(rt); E.r.render(s, new THREE.Camera()); E.r.setRenderTarget(old); m.dispose();
  const g = new THREE.SphereGeometry(180, 48, 24); const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: rt.texture }, k: { value: 1 } }, vertexShader: 'varying vec3 p; void main(){ p=position; vec4 q=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=q.xyww; }', fragmentShader: `varying vec3 p; uniform sampler2D t; uniform float k; void main(){ vec3 d=normalize(p); vec2 u=vec2(atan(d.x,-d.z)/6.28318+.5,asin(clamp(d.y,-1.,1.))/3.14159+.5); vec2 dx=dFdx(u),dy=dFdy(u); if(abs(dx.x)>.5) dx.x=0.; if(abs(dy.x)>.5) dy.x=0.; gl_FragColor=vec4(pow(textureGrad(t,u,dx,dy).rgb,vec3(2.2))*k,1.); }` });
  return cache[name] = { make() { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = -10; return o; } };
}
// 帯もようの惑星
export function planet(r, cols, o = {}) {
  const [a, b, c] = cols.map(C), g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), new THREE.ShaderMaterial({ uniforms: { a: { value: a }, b: { value: b }, c: { value: c }, s: { value: o.stripe ?? 1 }, at: { value: C(o.atm || '#9fd0ff') } }, vertexShader: 'varying vec3 n,p,e; void main(){ n=normalize(normalMatrix*normal); p=normalize(position); vec4 q=modelViewMatrix*vec4(position,1.); e=-normalize(q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: `varying vec3 n,p,e; uniform vec3 a,b,c,at; uniform float s;
    float w(float x){ return sin(x)*.5+.5; } void main(){ float y=p.y*s+sin(p.x*3.+p.z*2.)*.06*s+sin(p.x*7.-p.z*5.)*.02*s; float k=w(y*9.)*.6+w(y*21.+1.)*.4; vec3 q=mix(a,b,smoothstep(.3,.7,k)); q=mix(q,c,smoothstep(.72,.8,w(y*5.+2.))*.7);
      float l=dot(n,normalize(vec3(-.55,.6,.6))); q*=.12+1.05*smoothstep(-.25,.85,l); q+=at*pow(clamp(1.-dot(n,e),0.,1.),2.6)*smoothstep(-.3,.6,l)*.9; gl_FragColor=vec4(q,1.); }` })); g.add(m);
  if (o.ring) { const R = new THREE.Mesh(new THREE.RingGeometry(r * 1.35, r * 2.1, 96, 1), new THREE.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, uniforms: { c: { value: C(o.ring) }, r: { value: r } }, vertexShader: 'varying float q; void main(){ q=length(position.xy); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying float q; uniform vec3 c; uniform float r; void main(){ float t=(q/r-1.35)/.75; float k=.55+.45*sin(t*38.)*sin(t*13.+1.); k*=smoothstep(0.,.04,t)*smoothstep(1.,.93,t)*(1.-.8*smoothstep(.02,.0,abs(t-.55))); gl_FragColor=vec4(c*(.7+.5*k),k*.85); }` })); R.rotation.x = Math.PI / 2 - .35; R.rotation.y = .25; g.add(R); }
  return g;
}
