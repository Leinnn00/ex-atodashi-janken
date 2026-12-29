import { THREE, V3, C, toy, canvasTex } from './engine.js';
import gu from '../../assets/img/gu.webp'; import cho from '../../assets/img/cho.webp'; import pa from '../../assets/img/pa.webp';
import * as ART from './art.js'; import { INFO } from '../sim/mg/index.js';
export const HANDIMG = [gu, cho, pa], HANDNAME = ['グー', 'チョキ', 'パー'], HANDCOL = ['#ff4a62', '#ffb516', '#17a8f0'];
export const DISP = '"Dela Gothic One","Hiragino Kaku Gothic StdN",sans-serif', BODY = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif';
const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
const W = 360, H = 500; const T = {};
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function txt(g, s, x, y, px, fill, st, lw, f = DISP, al = 'center', mw) { g.font = `${f === BODY ? 900 : 400} ${px}px ${f}`; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; let sc = 1; if (mw) { const w = g.measureText(s).width; if (w > mw) sc = mw / w; } g.save(); g.translate(x, y); g.scale(sc, 1); if (st) { g.strokeStyle = st; g.lineWidth = lw; g.strokeText(s, 0, 0); } g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); }
function rays(g, cx, cy, n, c, r = 500) { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, d = 3.1416 / n; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - d / 2) * r, cy + Math.sin(a - d / 2) * r); g.lineTo(cx + Math.cos(a + d / 2) * r, cy + Math.sin(a + d / 2) * r); g.fill(); } }
const shade = (c, k) => { const q = C(c), h = {}; q.getHSL(h); return '#' + q.setHSL(h.h, Math.min(1, h.s * 1.05), Math.max(0, Math.min(1, h.l * k))).getHexString(); };
function face(g, col, body) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.save(); rr(g, 17, 17, W - 34, H - 34, 30); g.clip(); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, shade(col, 1.16)); q.addColorStop(1, shade(col, .8)); g.fillStyle = q; g.fillRect(0, 0, W, H); body(); g.restore(); g.strokeStyle = 'rgba(28,15,82,.16)'; g.lineWidth = 3; rr(g, 17, 17, W - 34, H - 34, 30); g.stroke(); }
export const canv = {}; export let himg = [];
export async function loadCards() {
  const hi = himg = await Promise.all(HANDIMG.map(load)), ids = Object.keys(INFO), ar = await Promise.all(ids.map(k => ART[k] ? load(ART[k]) : null));
  const mk = (n, f) => { T[n] = canvasTex(W, H, g => f(g)); canv[n] = T[n].image; };
  hi.forEach((im, i) => mk('j' + i, g => face(g, HANDCOL[i], () => {
    rays(g, W / 2, 215, 14, 'rgba(255,255,255,.17)'); g.fillStyle = ['#a80f3c', '#b86200', '#0a4fae'][i]; g.beginPath(); g.arc(W / 2, 205, 140, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 9; g.stroke();
    if (im) { g.shadowColor = 'rgba(40,10,80,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 8; g.drawImage(im, W / 2 - 172, 22, 344, 344); g.shadowColor = 'transparent'; }
    txt(g, HANDNAME[i], W / 2, 410, i === 1 ? 78 : 92, '#fff', '#1c0f52', 18, DISP, 'center', 290);
    g.save(); rr(g, 30, 30, 62, 62, 20); g.fillStyle = '#1c0f52'; g.fill(); if (im) g.drawImage(im, 26, 24, 70, 70); g.restore();
  })));
  const back = (n, a, b, em) => mk(n, g => face(g, a, () => { g.fillStyle = b; g.globalAlpha = .5; for (let y = -1; y < 9; y++) for (let x = -1; x < 7; x++) if ((x + y) % 2 === 0) { g.save(); g.translate(x * 62 + 26, y * 62 + 20); g.rotate(.785); g.fillRect(-20, -20, 40, 40); g.restore(); } g.globalAlpha = 1; g.save(); g.translate(W / 2, H / 2); g.rotate(-.12); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 128, 128, 0, 0, 7); g.fill(); g.fillStyle = shade(a, .75); g.beginPath(); g.ellipse(0, 0, 112, 112, 0, 0, 7); g.fill(); em(g); g.restore(); }));
  back('jb', '#4a35c9', '#6f59ee', g => txt(g, 'EX', 0, 6, 104, '#ffe23d', '#1c0f52', 22)); back('mb', '#e8327c', '#ff6aa6', g => { g.fillStyle = '#ffe23d'; g.strokeStyle = '#1c0f52'; g.lineWidth = 16; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 36 : 78, a = i * Math.PI / 5; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.closePath(); g.stroke(); g.fill(); });
  ids.forEach((k, i) => mk('m_' + k, g => face(g, INFO[k].col, () => {
    g.save(); rr(g, 30, 30, W - 60, 292, 20); g.clip(); g.fillStyle = shade(INFO[k].col, .6); g.fillRect(0, 0, W, H); const im = ar[i]; if (im) { const s = Math.max(300 / im.width, 292 / im.height); g.drawImage(im, W / 2 - im.width * s / 2, 176 - im.height * s / 2, im.width * s, im.height * s); } else { rays(g, W / 2, 176, 12, 'rgba(255,255,255,.2)'); } g.restore(); g.strokeStyle = '#fff'; g.lineWidth = 7; rr(g, 30, 30, W - 60, 292, 20); g.stroke();
    g.fillStyle = '#1c0f52'; g.save(); g.translate(0, 0); rr(g, 17, 296, W - 34, 104, 0); g.fill(); g.restore(); txt(g, INFO[k].n, W / 2, 349, 46, '#fff', null, 0, DISP, 'center', 306);
    g.save(); g.translate(W / 2, 441); rr(g, -138, -27, 276, 54, 27); g.fillStyle = 'rgba(255,255,255,.94)'; g.fill(); txt(g, 'ミニゲーム', 0, 2, 32, shade(INFO[k].col, .62), null, 0, BODY); g.restore();
  })));
}
const S = .0014, CW = W * S, CH = H * S; export const CARD = [CW, CH];
let gF, gE;
function geos() {
  if (gF) return; const s = new THREE.Shape(), w = CW / 2, h = CH / 2, r = .05; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
  gF = new THREE.ShapeGeometry(s, 8); const p = gF.attributes.position, u = gF.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + w) / CW, (p.getY(i) + h) / CH); gE = new THREE.ExtrudeGeometry(s, { depth: .014, bevelEnabled: false, curveSegments: 8 }); gE.translate(0, 0, -.007);
}
const mats = {}; const cmat = (n, d) => mats[n + (d ? 'd' : '')] || (mats[n + (d ? 'd' : '')] = toy({ map: T[n], roughness: .32, envMapIntensity: d ? .3 : .7, color: d ? '#6f6a96' : '#ffffff' }, { rim: d ? '.05' : '.25' })); let em;
export class Card {
  constructor(f, b) { geos(); this.g = new THREE.Group(); em = em || toy({ color: '#ffffff', roughness: .5 }); const e = new THREE.Mesh(gE, em); e.castShadow = true; this.g.add(e); this.f = new THREE.Mesh(gF, cmat(f)); this.f.position.z = .0078; this.b = new THREE.Mesh(gF, cmat(b)); this.b.rotation.y = Math.PI; this.b.position.z = -.0078; this.g.add(this.f, this.b); this.p = V3(); this.q = new THREE.Quaternion(); this.s = 1; this.fc = f; }
  dim(v) { if (v !== this.dm) { this.dm = v; this.f.material = cmat(this.fc, v); } }
  front(f) { if (f !== this.fc) { this.fc = f; this.f.material = cmat(f, this.dm); } }
}
