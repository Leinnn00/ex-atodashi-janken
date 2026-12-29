// たたいて かぶって: ポン！で出た自分の手が 勝ちならハンマー、負けならヘルメット。先に動いた方の勝ち
import { press, ev, finish, sole, ri, rnd, beats, loseOf, shuffle } from '../core.js';
export const WIN = 100, GR = 5, SLOW = 3, REST = 58, DZ = 24;
export const beatLen = r => Math.max(17, 31 - r * 3);
export const trv = r => Math.max(-3, 6 - r);          // 振り下ろしにかかるコマ数。回が進むほど ヘルメットが間に合いにくい
const alive = m => m.p.filter(p => !p.safe && !p.out);
function deal(m) {
  m.r++; m.rt = 0; m.k = 0; m.ht = 0; const L = alive(m), b = beatLen(m.r); m.pn = b * 3 + (m.r > 1 ? ri(m, 22) : 0);
  for (const p of m.p) { p.a = 0; p.at = 0; p.res = 0; p.hz = p.dz; p.dz = 0; }
  const q = rnd(m); if (m.r > 1 && q < .24) { const h = ri(m, 3); L.forEach((p, i) => { p.h = L.length > 2 && q < .1 ? (h + i) % 3 : h; }); if (L.length > 2 && new Set(L.map(p => p.h)).size === 2) L.forEach(p => { p.h = h; }); m.tie = 1; }
  else { const w = ri(m, 3), s = shuffle(m, L.map((_, i) => i)), n = 1 + ri(m, L.length - 1); s.forEach((j, i) => { L[j].h = i < n ? w : loseOf(w); L[j].win = i < n ? 1 : 0; }); m.tie = 0; }
  ev(m, 'round', -1, { r: m.r });
}
export default {
  init(m) { m.r = 0; m.rt = 0; m.k = 0; m.pn = 0; m.tie = 0; m.ht = 0; m.p.forEach(p => Object.assign(p, { h: 0, win: 0, a: 0, at: 0, dz: 0, hz: 0, ls: 0, res: 0 })); },
  step(m, inp) {
    for (const p of m.p) { // 左=ヘルメット 右かボタン=ハンマー
      const I = inp[p.i], hit = press(p, I), s = I.x < -.5 ? -1 : I.x > .5 ? 1 : 0, act = hit ? 1 : s && s !== p.ls ? s : 0; p.ls = s;
      if (m.st !== 1 || !m.r || !act || p.a || p.out || p.safe || m.k === 2) continue;
      if (m.k === 0) { if (m.rt > m.pn - beatLen(m.r) * 2.2) { p.a = 4; p.dz = 1; ev(m, 'foul', p.i); } continue; }   // 早すぎ
      if (p.hz && m.rt < m.pn + DZ) continue;                                                                           // 前の回のおてつき
      p.at = m.rt; if (act < 0) { p.a = 1; ev(m, 'helm', p.i); }
      else { p.a = 2; if (m.tie || !p.win) { p.a = 3; if (m.tie) p.dz = 1; ev(m, 'miss', p.i); } else ev(m, 'swing', p.i); }
    }
    if (m.st !== 1) return;
    if (!m.r) { deal(m); return; }
    m.rt++; const b = beatLen(m.r);
    if (m.k === 0) { const q = m.pn - m.rt; if (q > 0 && q <= b * 3 && (m.rt === 1 || !((m.rt - 1) % b)) && Math.floor((m.rt - 1) / b) < 3) ev(m, 'beat', -1, { n: Math.floor((m.rt - 1) / b) }); if (m.rt >= m.pn) { m.k = 1; ev(m, 'pon', -1, { tie: m.tie }); } return; }
    if (m.k === 2) { if (m.rt >= m.re) deal(m); return; }
    const L = alive(m); let open = 0;
    if (!m.tie) for (const q of L) {
      if (q.win || q.res) continue; open++;
      for (const p of L) if (p.a === 2 && m.rt === Math.max(p.at + 1, p.at + trv(m.r) + (q.tr ? (m.n > 2 ? SLOW : GR) : 0))) { open--; if (q.a === 1 && q.at <= m.rt) { q.res = 1; ev(m, 'block', q.i, { by: p.i }); } else { q.res = 2; q.by = p.i; if (!m.ht) m.ht = m.rt; ev(m, 'pico', q.i, { by: p.i }); } break; }
    }
    const hits = L.filter(q => q.res === 2);
    if (hits.length) {
      // ボーナス持ちは判定が少し遅い。その分を待ってから、叩かれた人をまとめて決める(2人なら その2人で続行)
      if (m.rt < m.ht + SLOW && L.some(q => !q.win && !q.res && q.tr)) return;
      const l = sole(m, hits);
      if (l) { l.out = 1; finish(m, l); } else { m.k = 2; m.re = m.rt + 105; } return;
    }
    if (m.rt >= m.pn + (m.tie ? 62 : WIN) || (!m.tie && !open)) { m.k = 2; m.re = m.rt + (m.tie ? 24 : REST); if (m.tie) ev(m, 'even'); }
  },
  bot(m, p, b) {
    if (m.st !== 1 || p.out || p.safe) return { x: 0, y: 0, b: 0 };
    if (b.r !== m.r) { b.r = m.r; b.at = 23 + (b.rnd() + b.rnd()) * 13 - Math.min(5, m.r * .8); const e = b.rnd(); b.do = m.tie ? (e < .12 ? 1 : 0) : p.win ? (e < .05 ? -1 : 1) : (e < .07 ? 1 : -1); if (p.hz) b.at = Math.max(b.at, DZ + 6); }
    const t = m.rt - m.pn; return { x: m.k === 1 && b.do && t >= b.at && t < b.at + 8 ? b.do : 0, y: 0, b: 0 };
  }
};
