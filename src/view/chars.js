import { THREE, V3, C, toy, unpack, decalGeo, canvasTex } from './engine.js';
import MODELS from '../../assets/models.json';
export const KIND = ['sora', 'pomu', 'gaga', 'nene'];
export const NAME = { sora: 'ソラ', pomu: 'ポム', gaga: 'ガガ', nene: 'ネネ' };
export const COL = { sora: '#ff4a5e', pomu: '#ffb81f', gaga: '#1f9dff', nene: '#8a4dff' };
const geo = {}; export const G = k => geo[k] || (geo[k] = unpack(MODELS[k]));
let mainMat; export const vmat = () => mainMat || (mainMat = toy({}, { vc: 1 }));

// ---- 表情 ----
export const FACE = ['n', 'blink', 'happy', 'sad', 'shock', 'mad', 'hurt', 'smug'];
const ST = {
  sora: { ex: .225, ey: .47, ew: .1, eh: .215, ink: '#2a1c4a', iris: '#ff8a3d', brow: '#4a357f', ck: 'rgba(255,100,110,.5)', my: .81, m: '#a3304a' },
  pomu: { ex: .19, ey: .4, ew: .078, eh: .225, ink: '#3a1620', iris: '#ff9a1f', brow: '#c47d08', ck: 'rgba(255,100,70,.55)', my: .9, m: '#a3304a' },
  gaga: { led: '#8ffcff', ex: .22, ey: .44, ew: .085, eh: .2, my: .78 },
  nene: { ex: .22, ey: .47, ew: .102, eh: .22, ink: '#341463', iris: '#ff5fc0', brow: '#9a6be8', ck: 'rgba(255,85,180,.45)', my: .82, m: '#8a2a7a', lash: 1 },
  mc: { led: '#fff27a', ex: .21, ey: .4, ew: .08, eh: .19, my: .7, wide: 1 }
};
function ellp(g, x, y, a, b, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }
export function drawFace(g, W, H, k, e) {
  const s = ST[k], X = W, L = s.led; g.save(); g.lineCap = g.lineJoin = 'round';
  const ink = L || s.ink, lw = W * .022;
  for (const d of [-1, 1]) {
    const x = X / 2 + d * s.ex * W, y = s.ey * H, a = s.ew * W, b = s.eh * H * (L ? .95 : 1.12); g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = lw * 1.25;
    const arc = (up, w = 1.25) => { g.beginPath(); g.moveTo(x - a * w, y + up * b * .35); g.quadraticCurveTo(x, y - up * b * .75, x + a * w, y + up * b * .35); g.stroke(); };
    if (e === 'blink') arc(-.55); else if (e === 'happy') { g.lineWidth = lw * 1.5; arc(1, 1.2); }
    else if (e === 'hurt') { g.lineWidth = lw * 1.5; g.beginPath(); g.moveTo(x + d * a, y - b * .55); g.lineTo(x - d * a * .8, y); g.lineTo(x + d * a, y + b * .55); g.stroke(); }
    else if (L) {
      g.fillStyle = L; const sh = e === 'shock' ? 1.15 : 1; g.beginPath(); g.roundRect(x - a * sh, y - b * sh, a * 2 * sh, b * 2 * sh, a * sh); g.fill();
      g.globalCompositeOperation = 'destination-out';
      if (e === 'sad') { g.beginPath(); g.moveTo(x - a * 1.4, y - b * 1.3); g.lineTo(x + a * 1.4, y - b * 1.3); g.lineTo(x + a * 1.4, y - b * (d > 0 ? -.05 : .75)); g.lineTo(x - a * 1.4, y - b * (d > 0 ? .75 : -.05)); g.fill(); }
      if (e === 'mad' || e === 'smug') { const q = e === 'mad' ? [-.05, .7] : [.12, .22]; g.beginPath(); g.moveTo(x - a * 1.4, y - b * 1.3); g.lineTo(x + a * 1.4, y - b * 1.3); g.lineTo(x + a * 1.4, y - b * (d < 0 ? q[0] : q[1])); g.lineTo(x - a * 1.4, y - b * (d < 0 ? q[1] : q[0])); g.fill(); }
      if (e === 'shock') { g.beginPath(); g.ellipse(x, y, a * .5, b * .6, 0, 0, 7); g.fill(); }
      g.globalCompositeOperation = 'source-over';
    } else {
      const sh = e === 'shock' ? .82 : 1;
      if (e === 'shock') { ellp(g, x, y, a * 1.35, b * 1.18, ink); ellp(g, x, y, a * 1.17, b * 1.04, '#fff'); ellp(g, x, y, a * .5, b * .48, ink); }
      else {
        g.save(); ellp(g, x, y, a, b, ink); g.beginPath(); g.ellipse(x, y, a * .9, b * .92, 0, 0, 7); g.clip();
        const gr = g.createLinearGradient(0, y - b * .1, 0, y + b); gr.addColorStop(0, ink); gr.addColorStop(1, s.iris); g.fillStyle = gr; g.fillRect(x - a, y - b, a * 2, b * 2);
        ellp(g, x - a * .02, y + b * .02, a * .42, b * .42, ink); g.restore();
        ellp(g, x - a * .3, y - b * .44, a * .4, b * .28, '#fff'); ellp(g, x + a * .36, y + b * .42, a * .17, b * .13, 'rgba(255,255,255,.9)');
        // まぶた
        if (e === 'mad' || e === 'smug' || e === 'sad') {
          g.save(); g.globalCompositeOperation = 'destination-out'; const q = e === 'sad' ? (d > 0 ? [1.05, .1] : [.1, 1.05]) : e === 'mad' ? (d > 0 ? [.2, .85] : [.85, .2]) : [.32, .32];
          g.beginPath(); g.moveTo(x - a * 1.5, y - b * 1.4); g.lineTo(x + a * 1.5, y - b * 1.4); g.lineTo(x + a * 1.5, y - b * q[1]); g.lineTo(x - a * 1.5, y - b * q[0]); g.fill(); g.restore();
          g.strokeStyle = ink; g.lineWidth = lw * 1.05; g.beginPath(); g.moveTo(x - a * 1.12, y - b * q[0]); g.lineTo(x + a * 1.12, y - b * q[1]); g.stroke();
        } else { g.strokeStyle = ink; g.lineWidth = lw * 1.0; g.beginPath(); g.ellipse(x, y + b * .06, a * 1.08, b * 1.05, 0, Math.PI * 1.13, Math.PI * 1.87); g.stroke(); if (s.lash) { g.lineWidth = lw * .9; g.beginPath(); g.moveTo(x + d * a * .95, y - b * .45); g.lineTo(x + d * a * 1.5, y - b * .75); g.moveTo(x + d * a * 1.05, y - b * .15); g.lineTo(x + d * a * 1.6, y - b * .3); g.stroke(); } }
      }
    }
    if (!L) { // 眉と頬
      g.strokeStyle = s.brow; g.lineWidth = lw * 1.25; const by = y - b * (e === 'shock' ? 1.75 : 1.5), t = e === 'mad' || e === 'hurt' ? .3 : e === 'sad' ? -.3 : e === 'smug' ? (d > 0 ? -.05 : .2) : -.08;
      g.beginPath(); g.moveTo(x - a * .75, by + (d > 0 ? t : -t) * b * -.8 * -1 * (d > 0 ? -1 : 1) * (d > 0 ? 1 : -1)); g.quadraticCurveTo(x, by - b * .16, x + a * .75, by + (d > 0 ? -t : t) * b * .8); g.stroke();
      ellp(g, X / 2 + d * (s.ex + .125) * W, y + b * 1.12, W * .062, H * .062, s.ck);
    }
    if (e === 'sad') { const tx = x + d * a * .9, ty = y + b * 1.1, tr = W * .03; g.fillStyle = L ? '#7fb6ff' : '#4fc0ff'; g.strokeStyle = '#fff'; g.lineWidth = lw * .5; g.beginPath(); g.moveTo(tx, ty - tr * 1.9); g.quadraticCurveTo(tx + tr * 1.3, ty, tx, ty + tr); g.quadraticCurveTo(tx - tr * 1.3, ty, tx, ty - tr * 1.9); g.fill(); g.stroke(); }
  }
  const mx = X / 2, my = s.my * H; g.strokeStyle = L || s.ink; g.fillStyle = L || s.m; g.lineWidth = lw * 1.15; const w = W * (s.wide ? .13 : .07);
  const open = (a, b) => { g.beginPath(); g.moveTo(mx - a, my - b * .4); g.quadraticCurveTo(mx, my - b * .15, mx + a, my - b * .4); g.quadraticCurveTo(mx + a * .9, my + b, mx, my + b); g.quadraticCurveTo(mx - a * .9, my + b, mx - a, my - b * .4); g.closePath(); g.fill(); if (!L) { g.save(); g.clip(); ellp(g, mx, my + b * .95, a * .62, b * .5, '#ff8a94'); g.restore(); g.lineWidth = lw * .8; g.stroke(); } };
  if (e === 'happy') open(w * 1.15, H * .12); else if (s.wide && e === 'n') open(w, H * .13);
  else if (e === 'shock') { ellp(g, mx, my + H * .01, w * .5, H * .075, L || s.m); if (!L) { g.lineWidth = lw * .8; g.stroke(); } }
  else if (e === 'sad' || e === 'hurt') { g.beginPath(); g.moveTo(mx - w * .85, my + H * .045); if (e === 'hurt') { g.lineTo(mx - w * .3, my - H * .02); g.lineTo(mx + w * .3, my + H * .045); g.lineTo(mx + w * .85, my - H * .02); } else g.quadraticCurveTo(mx, my - H * .06, mx + w * .85, my + H * .045); g.stroke(); }
  else if (e === 'mad') { g.beginPath(); g.moveTo(mx - w * .7, my + H * .01); g.lineTo(mx + w * .7, my + H * .01); g.stroke(); }
  else if (e === 'smug') { g.beginPath(); g.moveTo(mx - w * .6, my); g.quadraticCurveTo(mx + w * .4, my + H * .07, mx + w * 1.05, my - H * .055); g.stroke(); }
  else { g.beginPath(); g.moveTo(mx - w * .72, my - H * .012); g.quadraticCurveTo(mx, my + H * .07, mx + w * .72, my - H * .012); g.stroke(); }
  g.restore();
}
const ftex = {};
function faceTex(k) {
  if (ftex[k]) return ftex[k]; const cw = 384, ch = 256;
  return ftex[k] = canvasTex(cw * 4, ch * 2, g => FACE.forEach((e, i) => { g.save(); g.translate(i % 4 * cw, Math.floor(i / 4) * ch); g.beginPath(); g.rect(0, 0, cw, ch); g.clip(); drawFace(g, cw, ch, k, e); g.restore(); }));
}
export function faceMesh(k) {
  const g = decalGeo(MODELS[k].d), t = faceTex(k).clone(); t.repeat.set(1 / 4, 1 / 2); t.needsUpdate = true;
  const led = ST[k].led, m = led ? new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: C('#fff').multiplyScalar(1.35) }) : new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .3 });
  const f = new THREE.Mesh(g, m); f.set = e => { const i = Math.max(0, FACE.indexOf(e)); t.offset.set(i % 4 / 4, 1 - (Math.floor(i / 4) + 1) / 2); }; f.set('n'); return f;
}

// ---- 骨組み ----
const J = { body: [0, .38, 0], head: [0, .78, 0], aL1: [.19, .695, 0], aL2: [.31, .565, .015], aR1: [-.19, .695, 0], aR2: [-.31, .565, .015], lL1: [.1, .36, 0], lL2: [.1125, .25, 0], lR1: [-.1, .36, 0], lR2: [-.1125, .25, 0] };
const ORD = ['body', 'head', 'aL1', 'aL2', 'aR1', 'aR2', 'lL1', 'lL2', 'lR1', 'lR2'];
export const N = ORD.length * 3 + 6;   // 末尾: 全体の x,y,z移動 と x,z傾き と つぶれ
const I = Object.fromEntries(ORD.map((n, i) => [n, i * 3])); const OFF = ORD.length * 3;
const S = Math.sin, K = Math.cos, PI = Math.PI;
// 動き: 時刻tから関節の角度を決める
const set = (p, n, x = 0, y = 0, z = 0) => { const i = I[n]; p[i] = x; p[i + 1] = y; p[i + 2] = z; };
const root = (p, x = 0, y = 0, z = 0, rx = 0, rz = 0, sq = 0) => { p[OFF] = x; p[OFF + 1] = y; p[OFF + 2] = z; p[OFF + 3] = rx; p[OFF + 4] = rz; p[OFF + 5] = sq; };
export const ANIM = {
  idle(p, t) { const b = S(t * 2.6); root(p, 0, 0, 0, 0, 0, b * .012); set(p, 'body', .02, S(t * 1.3) * .05, 0); set(p, 'head', b * .03, S(t * .9) * .08, S(t * 1.3) * .03); set(p, 'aL1', .05 + b * .05, 0, .12 + b * .05); set(p, 'aL2', -.25, 0, .1); set(p, 'aR1', .05 - b * .05, 0, -.12 - b * .05); set(p, 'aR2', -.25, 0, -.1); for (const l of ['lL1', 'lL2', 'lR1', 'lR2']) set(p, l); },
  run(p, t, a) { const w = t * 17, s = S(w), c = K(w), k = Math.min(1.15, a ?? 1); root(p, 0, Math.abs(c) * .07 * k, 0, .2 * k, s * .035, 0); set(p, 'body', .08 * k, s * .22 * k, 0); set(p, 'head', -.12 * k, -s * .16 * k, 0); set(p, 'aL1', s * 1.05 * k, 0, .42); set(p, 'aL2', -1.05, 0, 0); set(p, 'aR1', -s * 1.05 * k, 0, -.42); set(p, 'aR2', -1.05, 0, 0); set(p, 'lL1', -s * 1.05 * k); set(p, 'lL2', Math.max(0, c) * 1.25 * k); set(p, 'lR1', s * 1.05 * k); set(p, 'lR2', Math.max(0, -c) * 1.25 * k); },
  jump(p, t, v) { const u = v > 0; root(p, 0, 0, 0, u ? -.05 : .08, 0, u ? .1 : .02); set(p, 'body', 0); set(p, 'head', u ? -.2 : .12); set(p, 'aL1', 0, 0, u ? 1.9 : 1.35 + S(t * 22) * .25); set(p, 'aL2', 0, 0, .25); set(p, 'aR1', 0, 0, u ? -1.9 : -1.35 - S(t * 22) * .25); set(p, 'aR2', 0, 0, -.25); set(p, 'lL1', u ? .25 : -.55); set(p, 'lL2', u ? .3 : .9); set(p, 'lR1', u ? -.5 : -.2); set(p, 'lR2', u ? 1 : .5); },
  dash(p, t) { root(p, 0, .05, 0, .72, 0, .06); set(p, 'body', .1); set(p, 'head', -.55); set(p, 'aL1', 1.25, 0, .3); set(p, 'aL2', 0); set(p, 'aR1', 1.25, 0, -.3); set(p, 'aR2', 0); set(p, 'lL1', .75); set(p, 'lL2', .35); set(p, 'lR1', .35); set(p, 'lR2', .7); },
  stun(p, t) { root(p, 0, 0, 0, -.12, S(t * 9) * .12, -.04); set(p, 'body', 0, S(t * 9) * .2); set(p, 'head', S(t * 7) * .15, 0, K(t * 9) * .22); set(p, 'aL1', 0, 0, .9 + S(t * 16) * .2); set(p, 'aL2', -.4); set(p, 'aR1', 0, 0, -.9 - S(t * 16) * .2); set(p, 'aR2', -.4); set(p, 'lL1', -.1, 0, .1); set(p, 'lL2', .1); set(p, 'lR1', .1, 0, -.1); set(p, 'lR2', .1); },
  fall(p, t) { const w = t * 26; root(p, 0, 0, 0, -.35, S(t * 6) * .3, .03); set(p, 'body', 0); set(p, 'head', -.3); set(p, 'aL1', S(w) * .5, 0, 1.9 + K(w) * .4); set(p, 'aL2', 0, 0, .3); set(p, 'aR1', K(w) * .5, 0, -1.9 - S(w) * .4); set(p, 'aR2', 0, 0, -.3); set(p, 'lL1', S(w) * .8); set(p, 'lL2', .6); set(p, 'lR1', -S(w) * .8); set(p, 'lR2', .6); },
  win(p, t) { const h = Math.abs(S(t * 6.2)); root(p, 0, h * .2, 0, 0, 0, (h - .5) * .09); set(p, 'body', 0, S(t * 3.1) * .25); set(p, 'head', -.16, 0, S(t * 6.2) * .1); set(p, 'aL1', 0, 0, 2.05 + S(t * 12.4) * .16); set(p, 'aL2', 0, 0, .25); set(p, 'aR1', 0, 0, -2.05 - S(t * 12.4) * .16); set(p, 'aR2', 0, 0, -.25); set(p, 'lL1', -h * .4); set(p, 'lL2', h * .8); set(p, 'lR1', -h * .1); set(p, 'lR2', h * .5); },
  lose(p, t) { const b = S(t * 2.1); root(p, 0, -.055, 0, .1, 0, -.03); set(p, 'body', .2 + b * .03); set(p, 'head', .1 + b * .05, S(t * 2.2) * .2, S(t * 1.2) * .06); set(p, 'aL1', -.35 - b * .05, 0, -.28); set(p, 'aL2', -.1); set(p, 'aR1', -.35 - b * .05, 0, .28); set(p, 'aR2', -.1); set(p, 'lL1', -.4, 0, .06); set(p, 'lL2', .75); set(p, 'lR1', -.4, 0, -.06); set(p, 'lR2', .75); },
  // 席に座って手札を持つ
  sit(p, t) { const b = S(t * 2.2); root(p, 0, -.02, 0, 0, 0, b * .008); set(p, 'body', .05, S(t * .8) * .05); set(p, 'head', .06 + b * .02, S(t * .7) * .1, S(t * 1.1) * .03); set(p, 'aL1', -1.0 + b * .03, -.15, -.12); set(p, 'aL2', -.75, 0, -.35); set(p, 'aR1', -.95 - b * .03, .15, .12); set(p, 'aR2', -.8, 0, .35); set(p, 'lL1', -1.45, 0, .1); set(p, 'lL2', 1.2); set(p, 'lR1', -1.45, 0, -.1); set(p, 'lR2', 1.2); },
  slam(p, t) { ANIM.sit(p, t); set(p, 'body', .32, .2); set(p, 'head', -.18, -.1); set(p, 'aR1', -1.35, 0, .05); set(p, 'aR2', -.1, 0, .1); },
  sitwin(p, t) { ANIM.sit(p, t); const h = Math.abs(S(t * 6.5)); root(p, 0, h * .09, 0, 0, 0, (h - .5) * .05); set(p, 'head', -.18, 0, S(t * 6.5) * .12); set(p, 'aL1', 0, 0, 1.95 + S(t * 13) * .15); set(p, 'aL2', 0, 0, .3); set(p, 'aR1', 0, 0, -1.95 - S(t * 13) * .15); set(p, 'aR2', 0, 0, -.3); },
  sitlose(p, t) { ANIM.sit(p, t); set(p, 'body', .12); set(p, 'head', .04 + S(t * 2) * .04, S(t * 2.6) * .22, S(t * 1.6) * .05); set(p, 'aL1', -1.75, -.2, -.35); set(p, 'aL2', -1.25, 0, -.55); set(p, 'aR1', -1.75, .2, .35); set(p, 'aR2', -1.25, 0, .55); },
  sitshock(p, t) { ANIM.sit(p, t); root(p, 0, .02, -.03, -.12, 0, .05); set(p, 'head', -.12, 0, S(t * 30) * .03); set(p, 'aL1', -.5, 0, 1.0); set(p, 'aL2', -1.3); set(p, 'aR1', -.5, 0, -1.0); set(p, 'aR2', -1.3); },
  point(p, t) { ANIM.sit(p, t); set(p, 'body', .1, .25); set(p, 'head', 0, -.1); set(p, 'aR1', -1.6, 0, -.1); set(p, 'aR2', 0); },
  carry(p, t, a) { if (a > .1) ANIM.run(p, t, a); else ANIM.idle(p, t); set(p, 'aL1', -.2, 0, 2.25 + S(t * 20) * .05); set(p, 'aL2', 0, 0, .35); set(p, 'aR1', -.2, 0, -2.25 - S(t * 20) * .05); set(p, 'aR2', 0, 0, -.35); },
  ride(p, t, x) { root(p, 0, 0, 0, .12, (x || 0) * -.22, 0); set(p, 'body', .35, (x || 0) * .2); set(p, 'head', -.32, (x || 0) * -.3, (x || 0) * .12); set(p, 'aL1', -1.15, 0, .05); set(p, 'aL2', -.35); set(p, 'aR1', -1.15, 0, -.05); set(p, 'aR2', -.35); set(p, 'lL1', -.75, 0, .22); set(p, 'lL2', .95); set(p, 'lR1', -.75, 0, -.22); set(p, 'lR2', .95); },
  // ローラーを押す
  push(p, t, a) { if (a > .1) ANIM.run(p, t, Math.min(1, a)); else ANIM.idle(p, t); const q = S(t * 17) * .05 * Math.min(1, a || 0); set(p, 'body', .2); set(p, 'head', -.14, 0, q); set(p, 'aL1', -1.05 + q, 0, -.1); set(p, 'aL2', -.18); set(p, 'aR1', -1.05 - q, 0, .1); set(p, 'aR2', -.18); },
  type(p, t, a) { ANIM.idle(p, t); const k = a || 0, q = S(t * 26); set(p, 'body', .2 + k * .03, q * .04 * k); set(p, 'head', .06 - k * .04, 0, q * .05 * k); set(p, 'aR1', -1.12 - Math.max(0, q) * .34 * k, .1, .16); set(p, 'aR2', -.5); set(p, 'aL1', -1.12 - Math.max(0, -q) * .34 * k, -.1, -.16); set(p, 'aL2', -.5); },
  press(p, t) { ANIM.idle(p, t); set(p, 'body', .28, .12); set(p, 'head', .1); set(p, 'aR1', -1.25, 0, .15); set(p, 'aR2', -.3); set(p, 'aL1', -.7, 0, .1); set(p, 'aL2', -.9); },
  ready(p, t) { const b = Math.abs(S(t * 5)); root(p, 0, -.045 + b * .02, 0, .1, 0, -.02); set(p, 'body', .18); set(p, 'head', -.16); set(p, 'aL1', -.5, 0, .4); set(p, 'aL2', -1.35); set(p, 'aR1', .2, 0, -.4); set(p, 'aR2', -1.35); set(p, 'lL1', -.55, 0, .08); set(p, 'lL2', .85); set(p, 'lR1', -.05, 0, -.08); set(p, 'lR2', .7); },
  freeze(p, t) { root(p, 0, 0, 0, .12, S(t * 40) * .008, 0); set(p, 'body', .05, .2); set(p, 'head', -.1); set(p, 'aL1', -.8, 0, .5); set(p, 'aL2', -.9); set(p, 'aR1', .7, 0, -.5); set(p, 'aR2', -.9); set(p, 'lL1', -.65); set(p, 'lL2', .5); set(p, 'lR1', .3); set(p, 'lR2', .5); },
  // 手刀: a=0振りかぶり→1打ち終わり
  chop(p, t, a = 0) { const w = a < .22, k = w ? a / .22 : 1; root(p, 0, w ? .03 : -.03, w ? 0 : .08, w ? -.1 : .34, 0, w ? .05 : -.03); set(p, 'body', w ? -.05 : .22, w ? -.55 * k : .6); set(p, 'head', w ? 0 : -.3, w ? .4 : -.45); set(p, 'aR1', w ? -2.75 : -1.15, 0, w ? -.35 : .5); set(p, 'aR2', w ? -.55 : 0, 0, 0); set(p, 'aL1', w ? -.9 : .8, 0, .5); set(p, 'aL2', -1.0); set(p, 'lL1', w ? .3 : -.7); set(p, 'lL2', w ? .3 : .45); set(p, 'lR1', w ? -.5 : .5); set(p, 'lR2', w ? .6 : .5); },
  // 気絶してうつぶせに倒れる
  faint(p, t) { const b = S(t * 2) * .02; root(p, 0, .15, -.1, 1.5, 0, b); set(p, 'body', 0, .12); set(p, 'head', -.12, .55); set(p, 'aL1', -.35, 0, 1.5); set(p, 'aL2', 0, 0, .5); set(p, 'aR1', -.3, 0, -1.7); set(p, 'aR2', 0, 0, -.4); set(p, 'lL1', .1, 0, .2); set(p, 'lL2', .15 + Math.max(0, S(t * 3)) * .12); set(p, 'lR1', .05, 0, -.22); set(p, 'lR2', .1); },
  hammer(p, t, a = 0) { const w = a < .5, up = Math.max(0, a - 1); root(p, 0, w ? .05 : -.05, 0, w ? -.16 : .42 - up * .35, 0, w ? .07 : -.05); set(p, 'body', w ? -.18 : .4 - up * .3); set(p, 'head', w ? .12 : -.5); for (const [n, s] of [['L', 1], ['R', -1]]) { set(p, 'a' + n + '1', w ? -2.75 : -1.0 - up, 0, s * (w ? -.12 : -.32)); set(p, 'a' + n + '2', w ? -.5 : -.1, 0, s * -.25); set(p, 'l' + n + '1', w ? .1 * s : -.45 * s); set(p, 'l' + n + '2', .3); } },
  helm(p, t) { const q = S(t * 30) * .015; root(p, 0, -.085, 0, .06, q, -.05); set(p, 'body', .24); set(p, 'head', .2); set(p, 'aL1', -.35, 0, 2.35); set(p, 'aL2', 0, 0, 1.15); set(p, 'aR1', -.35, 0, -2.35); set(p, 'aR2', 0, 0, -1.15); set(p, 'lL1', -.75, 0, .14); set(p, 'lL2', 1.2); set(p, 'lR1', -.75, 0, -.14); set(p, 'lR2', 1.2); },
  throw(p, t, a = 0) { const w = a < .2; root(p, 0, 0, w ? -.02 : .06, w ? -.08 : .3, 0, 0); set(p, 'body', .1, w ? .8 : -.75); set(p, 'head', -.1, w ? -.6 : .6); set(p, 'aR1', w ? -.5 : -1.35, w ? .9 : 0, w ? 1.1 : -1.0); set(p, 'aR2', w ? -.9 : 0); set(p, 'aL1', .4, 0, .8); set(p, 'aL2', -.6); set(p, 'lL1', -.6); set(p, 'lL2', .5); set(p, 'lR1', .5); set(p, 'lR2', .4); },
  guard(p, t, a) { if (a > .1) ANIM.run(p, t, a); else ANIM.ready(p, t); set(p, 'aR1', -1.25, .25, -.25); set(p, 'aR2', -.55, 0, .35); },
  shake(p, t, a = 0) { const h = Math.abs(S(a * PI)); root(p, 0, h * .07, 0, .05, 0, h * .05); set(p, 'body', .08, -.15); set(p, 'head', -.06); set(p, 'aR1', -1.1 - h * .75, 0, .05); set(p, 'aR2', -.75 + h * .3); set(p, 'aL1', -.3, 0, .45); set(p, 'aL2', -1.2); set(p, 'lL1', -.12, 0, .1); set(p, 'lL2', .2); set(p, 'lR1', -.12, 0, -.1); set(p, 'lR2', .2); },
  think(p, t) { ANIM.idle(p, t); set(p, 'head', -.12, .15, .12 + S(t * 2) * .04); set(p, 'aR1', -1.2, .5, .25); set(p, 'aR2', -1.55, 0, .3); set(p, 'aL1', -.6, 0, -.25); set(p, 'aL2', -1.2, 0, -.6); },
};
let blob; const blobMat = () => blob || (blob = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(10,4,40,.62)'); r.addColorStop(.55, 'rgba(10,4,40,.32)'); r.addColorStop(1, 'rgba(10,4,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }), polygonOffset: true, polygonOffsetFactor: -4 }));
export class Actor {
  constructor(k, o = {}) {
    this.k = k; this.g = new THREE.Group(); this.in = new THREE.Group(); this.g.add(this.in); const B = this.B = {}, L = [];
    for (const n of ORD) { const b = B[n] = new THREE.Bone(); L.push(b); }
    const at = (n, par) => { const a = J[n], b = par ? J[par] : [0, 0, 0]; B[n].position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); (par ? B[par] : this.in).add(B[n]); };
    at('body'); at('head', 'body'); at('aL1', 'body'); at('aL2', 'aL1'); at('aR1', 'body'); at('aR2', 'aR1'); at('lL1', 'body'); at('lL2', 'lL1'); at('lR1', 'body'); at('lR2', 'lR1');
    const X = MODELS[k].x; for (const n of ['x1', 'x2']) { const b = B[n] = new THREE.Bone(), a = X[n] || [0, 1.4, 0]; b.position.set(a[0] - J.head[0], a[1] - J.head[1], a[2] - J.head[2]); B.head.add(b); L.push(b); }
    this.mat = toy({}, { vc: 1 }); const m = this.m = new THREE.SkinnedMesh(G(k), this.mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.in.add(m); this.in.updateMatrixWorld(true); m.bind(new THREE.Skeleton(L));
    this.f = faceMesh(k); this.f.position.set(-J.head[0], -J.head[1], -J.head[2]); B.head.add(this.f);
    if (o.blob !== false) { this.sh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), blobMat()); this.sh.rotation.x = -PI / 2; this.sh.position.y = .012; this.g.add(this.sh); }
    this.p = new Float32Array(N); this.q = new Float32Array(N); this.an = 'idle'; this.arg = 0; this.t = (k.charCodeAt(0) * 1.7) % 6; this.rate = 16; this.fx = 'n'; this.bl = 2 + this.t % 3; this.w = [[0, 0, 0, 0], [0, 0, 0, 0]]; this.lp = null; this.lv = V3(); this.flash = 0; this.sq = 0; this.sv = 0;
    ANIM.idle(this.q, this.t); this.p.set(this.q);
  }
  play(n, a) { this.an = n; this.arg = a; return this; }
  face(e) { this.fx = e; return this; }
  punch(v) { this.sv += v; }                           // つぶれ・のびの勢いを与える
  snap() { ANIM[this.an](this.q, this.t, this.arg); this.p.set(this.q); this.lp = null; }
  update(dt) {
    this.t += dt; ANIM[this.an](this.q, this.t, this.arg); const p = this.p, q = this.q, k = 1 - Math.exp(-this.rate * dt), B = this.B; for (let i = 0; i < N; i++) p[i] += (q[i] - p[i]) * k;
    for (const n of ORD) { const i = I[n]; B[n].rotation.set(p[i], p[i + 1], p[i + 2]); }
    const h = Math.min(dt, 1 / 30); this.sv += (-this.sq * 320 - this.sv * 17) * h; this.sq += this.sv * h;
    const s = p[OFF + 5] + this.sq; this.in.position.set(p[OFF], p[OFF + 1], p[OFF + 2]); this.in.rotation.set(p[OFF + 3], 0, p[OFF + 4]); this.in.scale.set(1 - s * .55, 1 + s, 1 - s * .55);
    // 耳・アンテナ・触手のゆれ
    this.g.updateMatrixWorld(); const hp = V3().setFromMatrixPosition(B.head.matrixWorld); if (this.lp && dt > 0) {
      const v = hp.clone().sub(this.lp).divideScalar(Math.max(dt, 1e-3)); if (v.length() > 60) v.copy(this.lv); const a = v.clone().sub(this.lv).applyQuaternion(this.g.getWorldQuaternion(new THREE.Quaternion()).invert()); this.lv.copy(v);
      this.w.forEach((w, i) => { const st = 150 - i * 25, dm = 9; w[2] += -a.z * .32; w[3] += a.x * .32; w[0] += -a.y * .003; w[2] += (-w[0] * st - w[2] * dm) * h; w[3] += (-w[1] * st - w[3] * dm) * h; w[0] = Math.max(-.7, Math.min(.7, w[0] + w[2] * h)); w[1] = Math.max(-.7, Math.min(.7, w[1] + w[3] * h)); B[i ? 'x2' : 'x1'].rotation.set(w[0], 0, w[1]); });
    } this.lp = hp;
    this.bl -= dt; let e = this.fx; if (this.bl < 0) { if (e === 'n' || e === 'mad') e = 'blink'; if (this.bl < -.11) this.bl = 1.6 + (Math.abs(S(this.t * 91.7)) * 3); } this.f.set(e);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 5); if (this.mat.userData.flash) this.mat.userData.flash.value.w = Math.min(1, this.flash);
    if (this.sh) { const y = this.g.position.y; this.sh.position.y = .012 - y + (this.gy || 0); const c = Math.max(.35, 1 - (y - (this.gy || 0)) * .3); this.sh.scale.setScalar(c); this.sh.visible = y - (this.gy || 0) > -.1 && !this.nosh; }
  }
}
// 司会ロボと手袋
export class MC {
  constructor() {
    this.g = new THREE.Group(); this.b = new THREE.Group(); this.g.add(this.b); const m = this.m = new THREE.Mesh(G('mc'), vmat()); m.castShadow = true; this.b.add(m); this.f = faceMesh('mc'); this.b.add(this.f);
    this.h = [0, 1].map(i => { const g = new THREE.Group(); g.v = ['gu', 'cho', 'pa'].map(k => { const q = new THREE.Mesh(G(k), vmat()); q.castShadow = true; q.visible = false; g.add(q); return q; }); g.show = k => g.v.forEach((q, j) => q.visible = j === k); g.show(2); g.p = V3(i ? -1 : 1, .55, .2); g.tp = g.p.clone(); g.r = V3(); g.tr = V3(); g.s = g.ts = .62; g.scale.setScalar(.62); if (i) g.mx = -1; this.g.add(g); return g; });
    this.t = 0; this.fx = 'n'; this.mode = 'idle'; this.bl = 2;
  }
  face(e) { this.fx = e; } pose(m) { this.mode = m; }
  update(dt) {
    this.t += dt; const t = this.t, [L, R] = this.h; this.b.position.y = S(t * 2.1) * .06; this.b.rotation.z = S(t * 1.4) * .04; const y = this.b.position.y;
    const to = (h, x, yy, z, rx, ry, rz, s = .62) => { h.tp.set(x, yy + y, z); h.tr.set(rx, ry, rz); h.ts = s; };
    switch (this.mode) {
      case 'idle': to(L, 1.0, .42 + S(t * 2.4) * .05, .2, .1, 0, -.25); to(R, -1.0, .42 + S(t * 2.4 + 1) * .05, .2, .1, 0, .25); break;
      case 'talk': to(L, 1.0, .62 + S(t * 7) * .1, .35, .2, -.3, -.4 + S(t * 7) * .2); to(R, -1.0, .5 + K(t * 6) * .08, .35, .2, .3, .4); break;
      case 'yay': to(L, .85, 1.25 + S(t * 11) * .1, .1, 0, 0, -.35 + S(t * 11) * .25); to(R, -.85, 1.25 + S(t * 11) * .1, .1, 0, 0, .35 - S(t * 11) * .25); this.b.rotation.z = S(t * 11) * .09; break;
      case 'deal': to(L, .5 + S(t * 16) * .2, .3, .75, -1.1, 0, -.6); to(R, -.5 + S(t * 16 + 2) * .2, .3, .75, -1.1, 0, .6); break;
      case 'shake': to(L, .75, .75 + Math.abs(S(t * 8.6)) * .35, .6, 0, 0, -.1); to(R, -.75, .75 + Math.abs(S(t * 8.6)) * .35, .6, 0, 0, .1); break;
      case 'point': to(L, .95, .45, .3, .1, 0, -.3); to(R, -.65, .7, 1.0, 1.1, 0, .1); break;
      case 'show': to(R, -1.15, .95, .55, 0, .1, .06 + S(t * 3) * .03, 1.25); to(L, .95, .45, .3, .1, 0, -.3); break;
      case 'shock': to(L, .62, .72, .55, 0, -.5, -.15 + S(t * 28) * .03); to(R, -.62, .72, .55, 0, .5, .15); break;
    }
    const k = 1 - Math.exp(-13 * dt); for (const h of this.h) { h.p.lerp(h.tp, k); h.r.lerp(h.tr, k); h.s += (h.ts - h.s) * k; h.position.copy(h.p); h.rotation.set(h.r.x, h.r.y, h.r.z); h.scale.set(h.s * (h.mx || 1), h.s, h.s); }
    this.bl -= dt; let e = this.fx; if (this.bl < 0) { if (e === 'n') e = 'blink'; if (this.bl < -.1) this.bl = 2.6; } this.f.set(e);
  }
}
