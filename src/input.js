// キーボード・ゲームパッド・タッチを1つの入力にまとめる
import { snd } from './audio/audio.js';
const K = {}, st = { x: 0, y: 0, b: 0, n: 0 }; let pb = 0, mouse = 0, touch = { x: 0, y: 0, b: 0 }; const ed = { l: 0, r: 0, u: 0, d: 0, ok: 0, back: 0 }, prev = {}; export const last = { pad: false };
const MAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'ok', Enter: 'ok', KeyJ: 'ok', KeyZ: 'ok', Escape: 'back' };
const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '');
let q = 0; // 1コマより短い押下も取りこぼさない
// 文字を打つミニゲームの間だけ text.on に受け取り手が入る。日本語入力がオンのままでも、キーの場所(code)から文字を決める
// text.ad: 左右2つだけを受け取る(A/← と D/→、パッドの左右)
export const text = { on: null, ad: 0 }; const letter = e => e.key?.length === 1 && /[a-z-]/i.test(e.key) ? e.key.toLowerCase() : /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : e.code === 'Minus' || e.code === 'NumpadSubtract' ? '-' : '';
addEventListener('keydown', e => { if (typing(e)) return; if (text.on && e.code !== 'Escape') { if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return; e.preventDefault(); const c = text.ad ? { l: 'a', r: 'd' }[MAP[e.code]] : letter(e); if (c && !e.repeat) text.on(c); return; } const k = MAP[e.code]; if (!k) return; if (e.code !== 'Escape' && !(e.target?.tagName === 'BUTTON' && k === 'ok')) e.preventDefault(); if (!e.repeat) { K[k] = 1; if (k === 'ok') { st.n = (st.n + 1) & 255; q = 1; } ed[k] = 1; } });
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) K[k] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; mouse = 0; touch = { x: 0, y: 0, b: 0 }; });
export const game = { active: false }; export function mdown() { if (game.active) { mouse = 1; st.n = (st.n + 1) & 255; q = 1; } } addEventListener('pointerup', () => mouse = 0);
export function touchSet(t) { const b = t.b ? 1 : 0; if (b && !touch.b) { st.n = (st.n + 1) & 255; q = 1; ed.ok = 1; } touch = { x: t.x, y: t.y, b }; }
export function poll() {
  let x = (K.r ? 1 : 0) - (K.l ? 1 : 0), y = (K.u ? 1 : 0) - (K.d ? 1 : 0), b = K.ok || mouse || q ? 1 : 0; q = 0; if (x && y) { x *= .7071; y *= .7071; }
  let pads = []; try { pads = navigator.getGamepads?.() || []; } catch { } let gb = 0, gx = 0, gy = 0; for (const p of pads) if (p?.connected) { const a = p.axes; let u = a[0] || 0, v = -(a[1] || 0); const l = Math.hypot(u, v); if (l < .22) u = v = 0; else { const s = Math.min(1, (l - .22) / .7) / l; u *= s; v *= s; } if (p.buttons[14]?.pressed) u = -1; if (p.buttons[15]?.pressed) u = 1; if (p.buttons[12]?.pressed) v = 1; if (p.buttons[13]?.pressed) v = -1; if (Math.abs(u) > Math.abs(gx)) gx = u; if (Math.abs(v) > Math.abs(gy)) gy = v; if (p.buttons.slice(0, 4).some(q => q.pressed) || p.buttons[7]?.pressed) gb = 1; if (p.buttons[1]?.pressed && 0) ed.back = 1; }
  if (gx || gy) { x = gx; y = gy; last.pad = true; } if (gb && !pb) { st.n = (st.n + 1) & 255; ed.ok = 1; last.pad = true; } pb = gb; if (gb) b = 1; for (const [k, v] of [['l', gx < -.6], ['r', gx > .6], ['u', gy > .6], ['d', gy < -.6]]) { if (v && !prev[k]) { ed[k] = 1; if (text.on && text.ad && (k === 'l' || k === 'r')) text.on(k === 'l' ? 'a' : 'd'); } prev[k] = v; } if (Math.hypot(touch.x, touch.y) > .1) { x = touch.x; y = touch.y; } if (touch.b) b = 1; const e = { ...ed }; for (const k in ed) ed[k] = 0; const r = v => Math.round(v * 100) / 100; st.x = r(x); st.y = r(y); st.b = b; return { inp: { ...st }, ed: e };
}
