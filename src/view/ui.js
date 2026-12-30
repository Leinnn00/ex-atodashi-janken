import { COL, NAME, KIND } from './chars.js'; import * as I from './icons.js';
export const $ = (s, r = document) => r.querySelector(s);
export const ui = $('#ui');
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function el(html, par = ui) { const t = document.createElement('template'); t.innerHTML = html.trim(); const e = t.content.firstElementChild; par?.appendChild(e); return e; }
export const setT = (e, t) => { if (e && e._t !== t) { e._t = t; e.textContent = t; } }, setH = (e, t) => { if (e && e._h !== t) { e._h = t; e.innerHTML = t; } }, tog = (e, c, v) => e && e.classList.toggle(c, !!v), show = (e, v) => e && e.classList.toggle('hid', !v);
export const icon = (k, f = 'n') => I[k + '_' + f];
const STAR = on => `<svg viewBox="0 0 40 40"><path d="M20 3l5.3 10.9 12 1.7-8.7 8.4 2.1 11.9L20 30.3 9.3 35.9l2.1-11.9L2.7 15.6l12-1.7z" fill="${on ? '#ffd02e' : '#3a2a7a'}" stroke="${on ? '#fff' : '#8d80c9'}" stroke-width="2.6" stroke-linejoin="round"/>${on ? '' : ''}</svg>`;
export const lives = (n, max = 3) => Math.max(n, max) > 5 ? `<div class="lf m">${STAR(n > 0)}<b>×${n}</b></div>` : `<div class="lf ${Math.max(n, max) > 3 ? 's' : ''}">${Array.from({ length: Math.max(n, max) }, (_, i) => STAR(i < n)).join('')}</div>`;
// T.on: 指で遊ぶ端末。文字が小さくなりすぎないよう 低い画面では少し大きめにする。--v は操作ボタン用の長さ(画面の高さの1%)
export const T = { on: matchMedia('(pointer:coarse)').matches };
export function size() { const w = innerWidth, h = innerHeight, k = T.on && Math.min(w, h) < 560 ? 1.22 : 1, u = Math.max(.5, Math.min(w / 1280, h / 720) * k), r = document.documentElement.style; r.setProperty('--u', u.toFixed(3)); r.setProperty('--z', k); r.setProperty('--v', (Math.min(h, w * .56, 480) / 100).toFixed(2) + 'px'); }
let tt; export function toast(s) { $('#toast')?.remove(); const e = el(`<div id="toast">${esc(s)}</div>`); clearTimeout(tt); tt = setTimeout(() => e.remove(), 2600); }
export function modal(html, on = {}) { closeModal(); const m = el(`<div id="modal"><div class="pan">${html}</div></div>`); for (const k in on) m.querySelectorAll(k).forEach(b => b.onclick = e => on[k](e, m)); m.addEventListener('pointerdown', e => { if (e.target === m && !on.lock) closeModal(); }); if (!T.on) setTimeout(() => m.querySelector('input,button')?.focus(), 30); return m; }
export const closeModal = () => $('#modal')?.remove();
export const pc = k => `--pc:${COL[k]}`;
const KEY = { mv: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', a: '<kbd>スペース</kbd>', lr: '<kbd>A</kbd><kbd>D</kbd>', ud: '<kbd>W</kbd><kbd>S</kbd>', dn: '<kbd>S</kbd>', lt: '<kbd>A</kbd> <kbd>←</kbd>', rt: '<kbd>D</kbd> <kbd>→</kbd>', ka: '<kbd>A</kbd> <kbd>←</kbd>', kd: '<kbd>D</kbd> <kbd>→</kbd>', ty: '<kbd>A</kbd>〜<kbd>Z</kbd> <kbd>-</kbd>' };
const KEYT = { mv: '<kbd>スティック</kbd>', a: '<kbd>右のボタン</kbd>', lr: '<kbd>◀</kbd><kbd>▶</kbd>', ud: '<kbd>−</kbd><kbd>＋</kbd>', dn: '<kbd>小さいボタン</kbd>', lt: '<kbd>画面の左</kbd>', rt: '<kbd>画面の右</kbd>', ka: '<kbd>画面の左</kbd>', kd: '<kbd>画面の右</kbd>', ty: '<kbd>画面のキー</kbd>' };
// 説明に出す操作の名前(キーボードかスマホか)
export const keyFor = (k, id) => T.on ? k === 'a' && (id === 'stop' || id === 'daru') ? '<kbd>画面のどこでも</kbd>' : KEYT[k] : KEY[k];
