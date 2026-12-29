// ピタッとストップ: 途中で表示が消えるタイマーを目標の秒数で止める
import { HZ, press, ev, finish, ri } from '../core.js';
export const HIDE = [3 * HZ, 5 * HZ];         // 後出しボーナスの人は2秒長く見える
export const diff = (m, p) => p.s < 0 ? 9999 : Math.abs(p.s - m.g);
export default {
  init(m) { m.g = (7 + ri(m, 4)) * HZ; m.dn = 0; for (const p of m.p) p.s = -1; },
  step(m, inp) {
    for (const p of m.p) { const h = press(p, inp[p.i]); if (m.st === 1 && !m.dn && h && p.s < 0 && m.c > 30) { p.s = m.c; ev(m, 'stop', p.i); } }
    if (m.st !== 1) return;
    if (!m.dn && (m.p.every(p => p.s >= 0) || m.c > m.g + 3.5 * HZ)) { m.dn = m.c + 40; ev(m, 'done'); }
    // 一人ずつ結果を開ける
    if (m.dn) { const k = (m.c - m.dn) / 42; if (k >= 0 && k === Math.floor(k) && k < m.n) ev(m, 'open', m.p[k].i); }
    if (m.dn && m.c >= m.dn + 42 * m.n + 20) {
      const L = [...m.p].sort((a, b) => diff(m, b) - diff(m, a) || a.tr - b.tr || b.s - a.s)[0]; finish(m, L);
    }
  },
  bot(m, p, b) {
    if (b.at == null) { const g = Math.sqrt(-2 * Math.log(1 - b.rnd())) * Math.cos(6.2832 * b.rnd()); b.at = m.g + g * (m.g - HIDE[p.tr]) * .085 + b.rnd() * 6; }
    return { x: 0, y: 0, b: m.st === 1 && m.c >= b.at && p.s < 0 ? 1 : 0 };
  }
};
