// スマホ・タブレット用の操作。ミニゲームごとに ちょうどいい形のボタンを出す。全画面・横向きの世話もここ
import { touchSet } from './input.js'; import { $, el, setT, tog, T } from './view/ui.js';
const I = { // ボタンの絵(24x24の線画)
  dash: '<path d="M4 5l7 7-7 7M12 5l7 7-7 7"/>', jump: '<path d="M12 20V6M5 12l7-7 7 7"/>', hit: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.6 2.6M15.8 15.8l2.6 2.6M18.4 5.6l-2.6 2.6M8.2 15.8l-2.6 2.6"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
  stop: '<rect x="5.5" y="5.5" width="13" height="13" rx="2.5" fill="currentColor"/>', run: '<path d="M5 12l7-7 7 7M5 19l7-7 7 7"/>', ok: '<path d="M4.5 12.5l5 5 10-11"/>', brake: '<path d="M8 5v14M16 5v14"/>', helm: '<path d="M3.5 17a8.5 8.5 0 0 1 17 0zM2.5 17h19" fill="currentColor"/>',
  hammer: '<path d="M6 4h12v6H6z" fill="currentColor"/><path d="M12 10v11"/>', chop: '<path d="M20 4L9 15M9 15l-5 5M13 5l6 6"/>', punch: '<path d="M6 10V7.5a2 2 0 0 1 4 0V6.5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0V14a6 6 0 0 1-12 0z" fill="currentColor"/>', disc: '<ellipse cx="12" cy="12" rx="9" ry="5"/><ellipse cx="12" cy="11" rx="4" ry="2" fill="currentColor"/>',
  l: '<path d="M15 4l-8 8 8 8"/>', r: '<path d="M9 4l8 8-8 8"/>', m: '<path d="M4 12h16"/>', p: '<path d="M4 12h16M12 4v16"/>', dl: '<path d="M18 6L6 18M6 8v10h10"/>', dr: '<path d="M6 6l12 12M18 8v10H8"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
}; export const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
// s:スティック lr:左右のボタン pm:−と＋ one:画面全体が1つのボタン two:画面の左半分と右半分 b:右のボタン dn:小さいブレーキ
const PAD = {
  floor: { s: 1, b: ['たいあたり', 'hit'] }, sumo: { s: 1, b: ['ダッシュ', 'dash'] }, laser: { s: 1, b: ['ジャンプ', 'jump'] }, stop: { one: ['止める', 'stop'] }, ufo: { pm: 1, b: ['決定', 'ok'] }, bomb: { s: 1, b: ['ダッシュ', 'dash'] },
  daru: { one: ['押して走る', 'run'] }, race: { lr: 1, b: ['ジャンプ', 'jump'] }, chop: { lr: 1, b: ['首トン！', 'chop'], dn: ['ブレーキ', 'brake'] }, pico: { two: [['かぶる', 'helm', '#1f8fff'], ['たたく', 'hammer', '#ff5a2e']] },
  disc: { s: 1, b: ['投げる', 'disc'], alt: ['ダッシュ', 'dash'], is: p => !p.hd }, hide: { s: 1, b: ['パンチ', 'punch'] }, paint: { s: 1, b: ['ダッシュ', 'dash'] }
};
const btn = (c, [t, i], st = '') => `<div class="tbn ${c}" ${st ? `style="${st}"` : ''}><i></i>${ic(i)}<b>${t}</b></div>`, buzz = () => { try { navigator.vibrate?.(9); } catch { } };
let P = null, id = '', st = { x: 0, y: 0, b: 0 }, mx = 0; const put = o => { Object.assign(st, o); touchSet(st); };
// 押している間だけ dn、離したら up。指がずれても離すまで続く
const hold = (e, dn, up, mv) => { let k = null; e.onpointerdown = v => { if (k !== null) return; k = v.pointerId; try { e.setPointerCapture(k); } catch { } e.classList.add('dn'); buzz(); dn(v); }; if (mv) e.onpointermove = v => { if (v.pointerId === k) mv(v); }; e.onpointerup = e.onpointercancel = v => { if (v.pointerId !== k) return; k = null; e.classList.remove('dn'); up(v); }; };
function build(g) {
  const c = PAD[g]; P?.remove(); P = null; id = g; st = { x: 0, y: 0, b: 0 }; mx = 0; touchSet(st); if (!c) return; let h = '';
  if (c.one) h = `<div class="tz all"></div>${btn('big', c.one)}<div class="tn">画面のどこを押してもOK</div>`; if (c.two) h = c.two.map((q, i) => `<div class="tz ${i ? 'rt' : 'lt'}">${btn(i ? '' : 'le', q, `--k:${q[2]}`)}</div>`).join('');
  if (c.s) h += '<div class="tz ss"><div class="sk"><i></i></div></div>'; if (c.lr) h += `<div class="tp2 lr"><div>${ic('l')}</div><div>${ic('r')}</div></div>`; if (c.pm) h += `<div class="tp2 pm"><div>${ic('m')}</div><div>${ic('p')}</div></div>`; if (c.dn) h += btn('sub', c.dn); if (c.b) h += btn('mn', c.b);
  P = el(`<div class="tch-p" data-g="${g}">${h}</div>`);
  if (c.one) hold($('.all', P), () => { $('.big', P).classList.add('dn'); $('.tn', P)?.remove(); put({ b: 1 }); }, () => { $('.big', P).classList.remove('dn'); put({ b: 0 }); });
  if (c.two) for (const [q, v] of [['.lt', -1], ['.rt', 1]]) { const z = $(q, P); hold(z, () => { $('.tbn', z).classList.add('dn'); put({ x: v }); }, () => { $('.tbn', z).classList.remove('dn'); if (st.x === v) put({ x: 0 }); }); }
  if (c.b) hold($('.mn', P), () => put({ b: 1 }), () => put({ b: 0 })); if (c.dn) hold($('.sub', P), () => put({ y: -1 }), () => put({ y: 0 }));
  // 2つ並んだボタンは、押したまま指をすべらせて切り替えられる
  const pr = $('.tp2', P); if (pr) { const set = v => { const r = pr.getBoundingClientRect(), k = v.clientX < r.left + r.width / 2 ? 0 : 1; [...pr.children].forEach((e, i) => tog(e, 'dn', i === k)); put(c.pm ? { y: k ? 1 : -1 } : { x: k ? 1 : -1 }); }; hold(pr, set, () => { [...pr.children].forEach(e => e.classList.remove('dn')); put(c.pm ? { y: 0 } : { x: 0 }); }, set); }
  // スティックは 左側のどこに触れても、その場所が中心になる。大きくずれたら ついてくる
  const z = $('.ss', P); if (z) { const k = $('.sk', z), n = $('i', k); let cx = 0, cy = 0; const at = (x, y) => { const r = z.getBoundingClientRect(); k.style.left = x - r.left + 'px'; k.style.top = y - r.top + 'px'; }; const mv = v => { const R = k.offsetWidth * .36; let x = v.clientX - cx, y = v.clientY - cy, l = Math.hypot(x, y); if (l > R * 1.2) { cx += x / l * (l - R * 1.2); cy += y / l * (l - R * 1.2); at(cx, cy); x = v.clientX - cx; y = v.clientY - cy; l = R * 1.2; } const q = Math.min(1, l / R), a = l || 1, s = q < .16 ? 0 : Math.min(1, (q - .1) / .75); n.style.transform = `translate(${x / a * q * R}px,${y / a * q * R}px)`; put({ x: x / a * s, y: -y / a * s }); };
    hold(z, v => { const r = z.getBoundingClientRect(), m = k.offsetWidth * .45; cx = Math.max(r.left + m, Math.min(r.right - m, v.clientX)); cy = Math.max(r.top + m, Math.min(r.bottom - m, v.clientY)); k.classList.add('on'); at(cx, cy); mv(v); }, () => { k.classList.remove('on'); k.style.left = k.style.top = ''; n.style.transform = ''; put({ x: 0, y: 0 }); }, mv); }
}
// 毎コマ: いま遊んでいるミニゲームに合わせて出し入れする。p は自分の状態
export function padFrame(g, p, S) {
  if (!T.on) return; if (g !== id) build(g || ''); if (!P || !p) return; const c = PAD[g], m = S.mg; if (c.alt) { const a = c.is(p), k = a ? 1 : 0; if (P._a !== k) { P._a = k; const q = a ? c.alt : c.b, e = $('.mn', P); $('svg', e).outerHTML = ic(q[1]); setT($('b', e), q[0]); } }
  // 使えない間は薄く、もどる具合を輪で見せる
  const cd = p.cd > 0 ? p.cd : 0; mx = cd ? Math.max(mx, cd) : 0; const e = $('.mn', P); if (e) { tog(e, 'cd', cd > 3); if (cd) e.style.setProperty('--cd', (1 - cd / mx).toFixed(3)); } if (g === 'ufo') tog(P, 'wait', m.c < 582 || !!m.dn || !!p.lk);
}
export const padOff = () => { if (id) build(''); };
// ---- 全画面 ----
const D = document, ua = navigator.userAgent; export const full = { set: 1, iphone: /iPhone|iPod/.test(ua), app: navigator.standalone === true || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches, can: !!(D.fullscreenEnabled || D.webkitFullscreenEnabled) && !/iPhone|iPod/.test(ua) };
export const isFull = () => !!(D.fullscreenElement || D.webkitFullscreenElement) || full.app;
export async function goFull() { if (!full.can || isFull()) return; const e = D.documentElement; try { await (e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : e.webkitRequestFullscreen()); } catch { return; } try { await screen.orientation?.lock?.('landscape'); } catch { } }
export function outFull() { try { screen.orientation?.unlock?.(); (D.exitFullscreen || D.webkitExitFullscreen)?.call(D); } catch { } }
export function initTouch(o) {
  const on = () => { T.on = true; D.documentElement.classList.add('tch'); o.resize(); mb.hidden = false; }; addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !T.on) on(); }, true);
  // 押すたびに(設定で切っていなければ)全画面にする。文字を入力している間はしない
  D.addEventListener('click', e => { if (T.on && full.set && !isFull() && !/INPUT/.test(D.activeElement?.tagName || '') && !e.target.closest?.('[data-nofs]')) goFull(); }, true);
  for (const t of ['gesturestart', 'dblclick']) D.addEventListener(t, e => e.preventDefault(), { passive: false });
  const mb = el(`<div class="mbar" hidden><button data-m="full" aria-label="全画面">${ic('full')}</button><button data-m="menu" aria-label="メニュー">${ic('menu')}</button></div>`); mb.onclick = e => { const m = e.target.closest('[data-m]')?.dataset.m; if (m === 'menu') o.menu(); if (m === 'full') goFull(); };
  // 縦向きのときの案内
  const rt = el(`<div id="rot" hidden><div class="ph">${ic('menu')}</div><b>スマホを横向きにしてね</b><p>横画面で遊ぶゲームです</p><button class="btn y">横向きにする</button><button class="btn s v" data-nofs>このまま遊ぶ</button></div>`); let keep = 0; const B = rt.querySelectorAll('button'); B[0].onclick = async () => { await goFull(); if (innerHeight > innerWidth && !full.can) setT($('p', rt), '画面の向きのロックを外して、スマホを横に倒してください'); }; B[1].onclick = () => { keep = 1; look(); };
  const look = () => { rt.hidden = !(T.on && innerHeight > innerWidth * 1.05 && !keep); if (innerWidth > innerHeight) keep = 0; }; addEventListener('resize', look); setInterval(() => { look(); mb.hidden = !T.on || !o.game(); $('[data-m=full]', mb).hidden = isFull() || !full.can; }, 300); if (T.on) on();
  // 遊んでいる間は 画面が勝手に消えないようにする
  let wl = null; setInterval(async () => { const want = T.on && o.game() && !D.hidden; if (want && !wl && navigator.wakeLock) { try { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => wl = null); } catch { wl = null; } } else if (!want && wl) { wl.release().catch(() => { }); wl = null; } }, 4000);
}
