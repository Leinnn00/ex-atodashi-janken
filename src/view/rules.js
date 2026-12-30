// ルールとハンデの画面。部屋を作った人が変え、参加者には同じ画面が「見るだけ」で映る
import { $, modal, closeModal, esc, setT, setH, tog, show, icon, pc } from './ui.js';
import { RULES, HANDI, normRule, normHc, lifeOf, same } from '../sim/rule.js';
const step = k => `<div class="sp" ${k}><button data-d="-1" aria-label="へらす"></button><b></b><button data-d="1" aria-label="ふやす"></button></div>`;
const seg = q => `<div class="sg" data-r="${q.k}">${Array.from({ length: q.b - q.a + 1 }, (_, i) => `<button data-v="${q.a + i}">${q.f(q.a + i)}</button>`).join('')}</div>`;
// o: { ro(), rule(), P(), set(rule), hc(i, 値), mg(), cnt(), back, snd, note }
export function ruleView(o) {
  const R0 = normRule(), H0 = normHc(), m = modal(`<div class="rv"><div class="mh"><h2>ルールとハンデ</h2><span class="mt"></span></div><section class="rl"><h3>ルール<button data-z="r">元に戻す</button></h3>${RULES.map(q => `<div class="rr"><div><b>${q.n}</b><small data-s="${q.k}"></small></div>${q.b - q.a > 2 ? step(`data-r="${q.k}"`) : seg(q)}</div>`).join('')}<div class="rr"><div><b>出るミニゲーム</b><small>種類を選べます</small></div><button class="btn s v" data-mg></button></div></section><section class="hd"><h3>人ごとのハンデ<button data-z="h">全員なしにする</button></h3><div class="ht"><div class="hh"></div>${[0, 1, 2, 3].map(i => `<div class="hp" data-i="${i}"></div>`).join('')}${HANDI.map(q => `<div class="hn"><b>${q.n}</b><small>${q.s}</small></div>${[0, 1, 2, 3].map(i => step(`data-i="${i}" data-h="${q.k}"`)).join('')}`).join('')}</div><p class="hx"><i class="u"></i>有利になる<i class="w"></i>不利になる<span></span></p></section><div class="mf"><span class="mw"></span><button class="btn" data-ok>${o.back ? 'これでOK' : 'とじる'}</button></div></div>`);
  $('.pan', m).classList.add('wide'); const w = $('.rv', m);
  const redraw = w.redraw = () => {
    const r = o.rule(), P = o.P(), ro = o.ro(); tog(w, 'ro', ro); setT($('.mt', w), ro ? '部屋を作った人が決めています' : o.note || ''); setT($('[data-mg]', w), `${ro ? '見る' : '選ぶ'}（${o.cnt()}）`);
    for (const q of RULES) { const e = $(`[data-r="${q.k}"]`, w), v = r[q.k], d = v !== q.d; setT($(`[data-s="${q.k}"]`, w), typeof q.s === 'function' ? q.s(v) : q.s); if (e.className.startsWith('sp')) { setT($('b', e), q.f(v)); tog(e, 'ch', d); const [a, , b] = e.children; a.disabled = ro || v <= q.a; b.disabled = ro || v >= q.b; } else for (const b of e.children) { tog(b, 'on', +b.dataset.v === v); b.disabled = ro; b.setAttribute('aria-pressed', +b.dataset.v === v); } }
    w.querySelectorAll('.hp').forEach((e, i) => { const p = P[i]; tog(e, 'no', !p); setH(e, p ? `<span style="${pc(p.ch)}"><img src="${icon(p.ch)}" alt=""></span><b>${esc(p.name)}</b>${p.you ? '<small>あなた</small>' : ''}` : '<span></span><b>空き</b>'); });
    for (const q of HANDI) w.querySelectorAll(`[data-h="${q.k}"]`).forEach((e, i) => {
      const p = P[i], h = p?.hc || H0, v = h[q.k], s = Math.sign(v - q.d) * q.up, at = d => q.k === 'l' ? lifeOf(r, { l: v + d }) !== lifeOf(r, h) : true; tog(e, 'no', !p); tog(e, 'up', s > 0); tog(e, 'dn', s < 0);
      setH($('b', e), !p ? '' : q.k === 'l' ? `${lifeOf(r, h)}つ${v ? `<small>${v > 0 ? '+' : '−'}${Math.abs(v)}</small>` : ''}` : q.f(v)); const [a, , b] = e.children; a.disabled = ro || !p || v <= q.a || !at(-1); b.disabled = ro || !p || v >= q.b || !at(1);
    });
    const zr = $('[data-z=r]', w), zh = $('[data-z=h]', w); show(zr, !ro); show(zh, !ro); zr.disabled = same(r, R0); zh.disabled = P.every(p => same(p.hc, H0)); setT($('.mw', w), P.length && P.every(p => p.hc.c <= -3) ? '全員の手札が0枚になると、ミニゲームが始まりません' : '');
  };
  w.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; if ('ok' in b.dataset) { o.snd('back'); closeModal(); o.back?.(); return; } if ('mg' in b.dataset) { o.snd('pick'); return o.mg(); } if (o.ro()) return; const r = o.rule(), P = o.P();
    if (b.dataset.z === 'r') o.set({ ...R0 }); else if (b.dataset.z === 'h') P.forEach((p, i) => o.hc(i, { ...H0 }, i < P.length - 1)); else if (b.dataset.v != null) o.set(normRule({ ...r, [b.parentNode.dataset.r]: +b.dataset.v }));
    else { const s = b.parentNode, d = +b.dataset.d; if (s.dataset.r) o.set(normRule({ ...r, [s.dataset.r]: r[s.dataset.r] + d })); else { const i = +s.dataset.i, h = P[i]?.hc; if (h) o.hc(i, normHc({ ...h, [s.dataset.h]: h[s.dataset.h] + d })); } }
    o.snd('tick'); redraw();
  };
  redraw();
}
