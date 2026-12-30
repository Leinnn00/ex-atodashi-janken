import { COL, NAME, KIND } from './chars.js'; import * as I from './icons.js';
export const $ = (s, r = document) => r.querySelector(s);
export const ui = $('#ui');
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function el(html, par = ui) { const t = document.createElement('template'); t.innerHTML = html.trim(); const e = t.content.firstElementChild; par?.appendChild(e); return e; }
export const setT = (e, t) => { if (e && e._t !== t) { e._t = t; e.textContent = t; } }, setH = (e, t) => { if (e && e._h !== t) { e._h = t; e.innerHTML = t; } }, tog = (e, c, v) => e && e.classList.toggle(c, !!v), show = (e, v) => e && e.classList.toggle('hid', !v);
export const icon = (k, f = 'n') => I[k + '_' + f];
const STAR = on => `<svg viewBox="0 0 40 40"><path d="M20 3l5.3 10.9 12 1.7-8.7 8.4 2.1 11.9L20 30.3 9.3 35.9l2.1-11.9L2.7 15.6l12-1.7z" fill="${on ? '#ffd02e' : '#3a2a7a'}" stroke="${on ? '#fff' : '#8d80c9'}" stroke-width="2.6" stroke-linejoin="round"/>${on ? '' : ''}</svg>`;
export const lives = (n, max = 3) => Math.max(n, max) > 5 ? `<div class="lf m">${STAR(n > 0)}<b>×${n}</b></div>` : `<div class="lf ${Math.max(n, max) > 3 ? 's' : ''}">${Array.from({ length: Math.max(n, max) }, (_, i) => STAR(i < n)).join('')}</div>`;
export function size() { const u = Math.max(.5, Math.min(innerWidth / 1280, innerHeight / 720)); document.documentElement.style.setProperty('--u', u.toFixed(3)); }
let tt; export function toast(s) { $('#toast')?.remove(); const e = el(`<div id="toast">${esc(s)}</div>`); clearTimeout(tt); tt = setTimeout(() => e.remove(), 2600); }
export function modal(html, on = {}) { closeModal(); const m = el(`<div id="modal"><div class="pan">${html}</div></div>`); for (const k in on) m.querySelectorAll(k).forEach(b => b.onclick = e => on[k](e, m)); m.addEventListener('pointerdown', e => { if (e.target === m && !on.lock) closeModal(); }); setTimeout(() => m.querySelector('input,button')?.focus(), 30); return m; }
export const closeModal = () => $('#modal')?.remove();
export const pc = k => `--pc:${COL[k]}`;
export const keyName = { mv: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', a: '<kbd>スペース</kbd>', lr: '<kbd>A</kbd><kbd>D</kbd>', ud: '<kbd>W</kbd><kbd>S</kbd>', dn: '<kbd>S</kbd>', lt: '<kbd>A</kbd> <kbd>←</kbd>', rt: '<kbd>D</kbd> <kbd>→</kbd>', ka: '<kbd>A</kbd> <kbd>←</kbd>', kd: '<kbd>D</kbd> <kbd>→</kbd>', ty: '<kbd>A</kbd>〜<kbd>Z</kbd> <kbd>-</kbd>' };
