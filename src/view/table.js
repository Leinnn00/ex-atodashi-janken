// じゃんけん卓の場面。自分の席から見た一人称
import { THREE, V3, C, toy, uni } from './engine.js'; import { Actor, COL, G, vmat, MC } from './chars.js'; import { Card, CARD, HANDIMG, HANDNAME, HANDCOL } from './cards.js'; import { glow, mesh, PAL } from './studio.js';
import { el, $, ui, esc, setT, setH, tog, show, lives, icon, pc, NAME_, T } from './ui2.js'; import { D, JCALL_OPEN, alive, unseen } from '../sim/match.js'; import { INFO } from '../sim/mg/index.js'; import { snd, music } from '../audio/audio.js'; import { canvasTex } from './engine.js';
const PI = Math.PI, clamp = (a, b, c) => Math.max(b, Math.min(c, a)), Q = (x, y, z, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o)); const FAN = { 2: [0], 3: [-.66, .66], 4: [-1.0, 0, 1.0] };
const ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3, back = t => { t = clamp(t, 0, 1); return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; };
let eyeT; const eye = () => eyeT || (eyeT = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(256, 96, g => { g.fillStyle = '#1c0f52'; g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.roundRect(6, 6, 244, 84, 42); g.fill(); g.stroke(); g.fillStyle = '#ffe23d'; g.font = '900 44px "M PLUS Rounded 1c",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('公開ずみ', 128, 50); }) }));
export class Table {
  constructor(E, st) {
    this.E = E; this.st = st; this.s = st.s; this.A = []; this.cards = []; this.sel = 1; this.cam = { p: V3(0, 3, 9), l: V3(0, 1.2, 0), f: 44 }; this.ct = { p: V3(0, 3, 9), l: V3(0, 1.2, 0), f: 44 }; this.shake = 0; this.t = 0; this.ray = new THREE.Raycaster(); this.mouse = new THREE.Vector2(9, 9); this.g = new THREE.Group(); this.s.add(this.g);
    this.gl = [0, 1].map(i => { const m = new THREE.Mesh(G('gu'), toy({}, { vc: 1 })); m.scale.set(i ? -.19 : .19, .19, .19); m.visible = false; this.s.add(m); return m; });
  }
  // 席の準備
  setup(S, me) {
    this.clear(); this.me = me; this.n = S.P.length; this.last = ''; { const q = this.st.mc.g, ev = this.n % 2 === 0; q.position.set(ev ? 1.32 : 0, ev ? 2.0 : 1.5, -3.6); q.scale.setScalar(ev ? .98 : 1.3); q.rotation.y = ev ? -.2 : 0; } this.A = S.P.map((p, i) => { const a = new Actor(p.ch), r = (i - me + this.n) % this.n, f = r === 0 ? PI : FAN[this.n][r - 1]; a.ph = f; a.seat = V3(Math.sin(f) * 2.12, .3, -Math.cos(f) * 2.12); a.g.position.copy(a.seat); a.g.rotation.y = -f; a.play('sit').snap(); this.g.add(a.g); a.ch = this.chair(COL[p.ch]); a.ch.position.set(a.seat.x, 0, a.seat.z); a.ch.rotation.y = -f; this.g.add(a.ch); a.me = i === me; a.tag = el(`<div class="tag" style="${pc(p.ch)}"><div class="nm">${esc(p.name)}</div><div class="l"></div><div class="sb hid"></div></div>`, this.tags); return a; });
    this.sh = S.P.map(() => ({ j: [], m: [] }));
  }
  chair(col) { const g = new THREE.Group(), w = toy({ color: '#f6f1ff', roughness: .3 }), c = toy({ color: col, roughness: .35 }); const L = (p, m) => { const o = mesh(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 32), m); g.add(o); return o; }; L([[0, .5], [.3, .52], [.42, .62], [.44, .68], [.36, .66], [0, .6]], c); L([[0, .1], [.12, .12], [.1, .5], [0, .5]], w); L([[0, .02], [.36, .02], [.38, .06], [.3, .1], [0, .12]], w); const r = mesh(new THREE.TorusGeometry(.37, .02, 8, 40), glow(col, 1.8), 0, .06, 0, 0, 0); r.rotation.x = PI / 2; g.add(r); const b = mesh(new THREE.SphereGeometry(.46, 24, 16, 0, PI * 2, 0, PI * .5), c, 0, .75, -.1); b.scale.set(1, .85, .3); b.position.z = -.36; b.position.y = .68; g.add(b); return g; }
  open() { if (this.h) this.close(); this.tags = el('<div class="full"></div>'); this.h = el(`<div id="hud" class="full"><div class="rd"></div><div class="yk hid"></div><div class="net"></div><div class="msg hid"></div><div class="me"><div class="ic"><img alt=""></div><div><div class="nm"></div><div class="l"></div></div></div><div class="hint"></div></div>`); this.fxl = el('<div class="full" style="pointer-events:none"></div>'); }
  clear() { for (const a of this.A) { this.g.remove(a.g, a.ch); a.tag.remove(); } for (const h of this.sh || []) for (const c of [...h.j, ...h.m]) this.s.remove(c.g); if (this.pick) this.s.remove(this.pick.g); this.pick = null; this.A = []; this.sh = []; for (const g of this.gl) g.visible = false; }
  close() { this.clear(); this.tags?.remove(); this.h?.remove(); this.fxl?.remove(); this.tags = this.h = this.fxl = null; }
  msg(t, sub) { const m = $('.msg', this.h), k = t + '|' + (sub || ''); if (m._k === k) return; m._k = k; show(m, !!t); m.innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : '') + '<div class="tb"><i></i></div>'; m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); }
  call(t, cls = '', sub = '', ms = 600) { const e = el(`<div class="call big ${cls}">${t}${sub ? `<small>${sub}</small>` : ''}</div>`, this.fxl); this.kill(e, ms); return e; }
  band(t, sub, bg, ms = 1500) { const e = el(`<div class="band" style="--bg:${bg}"><b class="big">${t}</b>${sub ? `<span>${sub}</span>` : ''}</div>`, this.fxl); this.kill(e, ms); return e; }
  kill(e, ms) { (this.dying = this.dying || []).push({ e, t: this.t + ms / 1000 }); }
  look(p, l, f, cut) { this.ct.p.set(...p); this.ct.l.set(...l); this.ct.f = f; if (cut) { this.cam.p.copy(this.ct.p); this.cam.l.copy(this.ct.l); this.cam.f = f; this.cut = 1; } }
  fp(tx = 0, k = 0) { this.look([0, 1.86, 3.0], [tx, 1.1 + k, -1.5], 47); }
  // ---- 通知(一度だけ起きること) ----
  event(e, S) {
    const N = i => esc(S.P[i]?.name ?? ''), mine = i => i === this.me, mc = this.st.mc, fx = this.st.fx, st = this.st; switch (e.y) {
      case 'round': this.band(`第${e.n}回戦`, 'じゃんけんカードを配ります', '#6a4df0', 1500); snd('round'); st.hy = .35; break;
      case 'deal': case 'redeal': snd('deal'); if (e.y === 'redeal') this.band('手札を配り直し', 'あいこが続いたので 新しい手札で勝負', '#12a5e8', 1300); break;
      case 'set': snd(mine(e.p) ? 'pick' : 'tick'); break;
      case 'call': { const again = e.n > 0; this.q = [[.02, again ? 'あい' : 'じゃん', 'c', 340], [.5, again ? 'こで' : 'けん', 'y', 380], [1.38, again ? 'しょ！' : 'ポン！', 'r', 520]].map(a => [...a]); this.qt = 0; mc.pose('shake'); break; }
      case 'open': { snd('open'); this.shake = .25; st.hy = .8; mc.pose('show'); break; }
      case 'tie': this.call('あいこ', 'c hi', S.tie >= 2 ? `${S.tie + 1}回連続！` : '', 900); snd('tie'); break;
      case 'multi': this.call('まだ決まらない！', 'y hi', `負けた${S.res?.L?.length || ''}人で もう一度`, 1200); snd('tie'); break;
      case 'lose1': this.call(mine(e.p) ? 'あなたの負け…' : `${N(e.p)} の負け！`, (mine(e.p) ? 'c' : 'r') + ' hi', mine(e.p) ? 'でも まだ終わらない！' : '', 1300); snd(mine(e.p) ? 'lose' : 'win'); st.hy = 1; break;
      case 'mdeal': this.band('後出しチャンス！', 'ミニゲームカードを配ります', '#ff3f63', 1500); snd('chance'); mc.pose('deal'); break;
      case 'mset': snd('pick'); break;
      case 'mshow': snd('reveal'); st.hy = 1; mc.pose('yay'); break;
      case 'turn': this.band(mine(e.p) ? '後出し返しだ！' : `${N(e.p)}の番！`, `${N(e.p)}が 手札を選びます`, mine(e.p) ? '#ff3f63' : '#6a4df0', 1250); snd('chance'); break;
      case 'fix': this.fixed = 0; snd('drum'); break;
      case 'out': this.band(`${N(e.p)} 脱落！`, S.R.e && alive(S).length > 1 ? '最下位が決まったので ゲーム終了' : '', '#1c0f52', 2200); snd('out'); break;
      case 'left': this.toast?.(`${S.P[e.p].name} が抜けたので 自動操作に交代します`); break;
    }
  }
  // 札の置き場所
  hand(k, n, w) { const o = k - (n - 1) / 2, W = Math.min(1.7, innerWidth / innerHeight), s = Math.tan(this.cam.f * PI / 360) * 1.02; return [V3(o * (n > 4 ? .216 : .25), -s + .125 + (w ? .062 : 0) - Math.abs(o) * .01, -1.0 + (w ? .04 : 0)), Q(-.12, -o * .05, -o * .055), w ? .465 : .405]; }
  place(c, p, q, s, k) { c.tp = p; c.tq = q; c.ts = s; c.k = k; }
  sync(S, dt) {
    const ph = S.ph, me = this.me, cam = this.E.cam, cw = (p, q) => [p.applyMatrix4(cam.matrixWorld), cam.quaternion.clone().multiply(q)]; const pt = S.pt, jOn = ['jdeal', 'jpick', 'jcall', 'jres'].includes(ph), mOn = ['mdeal', 'mpick', 'mshow', 'turn'].includes(ph) || (ph === 'fix');
    S.P.forEach((p, i) => {
      const h = this.sh[i], a = this.A[i], mine = i === me, f = a.ph, dir = V3(Math.sin(f), 0, -Math.cos(f)); const want = jOn && S.who.length ? p.jh.length : 0, inn = S.who.includes(i) || (ph === 'jres' && S.res?.W?.includes(i));
      while (h.j.length < want) { const c = new Card('j0', 'jb'); c.g.position.set(0, 1.9, -2.9); c.g.scale.setScalar(.1); c.k0 = h.j.length; this.s.add(c.g); h.j.push(c); c.dl = c.k0 * .1 + (i - me + this.n) % this.n * .05; c.bd = new THREE.Mesh(new THREE.PlaneGeometry(.34, .1275), eye()); c.bd.position.set(0, CARD[1] / 2 + .05, .02); c.bd.visible = false; c.g.add(c.bd); }
      if (!want && h.j.length) { for (const c of h.j) c.die = 1; this.dead = (this.dead || []).concat(h.j); h.j = []; }
      h.j.forEach((c, k) => {
        const v = p.jh[k], known = v >= 0; if (known) c.front('j' + v); const played = p.jp === k || (p.jp === 9 && k === (p.jr.findIndex(r => !r) < 0 ? 1 : p.jr.findIndex(r => !r))), hov = mine && ph === 'jpick' && this.sel === k && p.jp < 0 && S.who.includes(me); c.bd.visible = !!(mine && p.jr[k] && !(played && ph !== 'jpick'));
        const opened = (ph === 'jcall' && pt >= JCALL_OPEN && known) || ph === 'jres';
        if (played && (ph === 'jcall' || ph === 'jres' || p.jp >= 0)) {
          if (opened && ph !== 'jpick') { const los = ph === 'jres' && S.res?.L?.includes(i) && S.res.L.length < S.who.length + 9 && !S.res.tie, win = ph === 'jres' && S.res?.W?.includes(i); const r = mine ? 1.12 : .98; this.place(c, V3(dir.x * r, (mine ? 1.02 : 1.09) + (win ? .05 + Math.sin(this.t * 6) * .015 : los ? -.02 : 0), dir.z * r), Q(mine ? -.3 : -.14, mine ? 0 : -dir.x * .16, los ? .12 : 0), (mine ? .62 : .8) * (win ? 1.08 : los ? .84 : 1), 16); c.dm2 = los ? .5 : 0; }
          else { const b = ph === 'jcall' ? Math.max(Math.sin(clamp(pt / 26, 0, 1) * PI), Math.sin(clamp((pt - 30) / 28, 0, 1) * PI)) * .16 + clamp((pt - 66) / 20, 0, 1) * .34 : 0; this.place(c, V3(dir.x * .98, .8 + b, dir.z * .98), Q(PI / 2, 0, f + PI, 'YXZ').premultiply(Q(0, 0, 0)), .8, 15); c.tq = new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2, 0, f, 'XYZ')); c.dm2 = 0; }
        } else if (mine) { const [p0, q0, s0] = this.hand(k, p.jh.length, hov); if (!inn) p0.y -= .1; if (ph === 'jcall' || ph === 'jres') p0.y -= .235; const [a1, b1] = cw(p0, q0); this.place(c, a1, b1, s0, 20); c.dm2 = !inn ? .55 : 0; }
        else { const o = k - (p.jh.length - 1) / 2, side = V3(Math.cos(f), 0, Math.sin(f)); const face = p.jr[k] || (known && ph === 'over'); this.place(c, V3(dir.x * 1.5 + side.x * o * .29, 1.0 + (face ? .06 : 0) - Math.abs(o) * .02, dir.z * 1.5 + side.z * o * .29), Q(0, -f + (face ? 0 : PI), 0).multiply(Q(face ? -.12 : .12, 0, (face ? -1 : 1) * o * .12)), .5, 12); c.dm2 = !inn ? .5 : 0; }
      });
      // ミニゲームカード
      const wm = mOn ? p.mh.length : 0; if (ph === 'mdeal' && pt < 34) { } else while (h.m.length < wm) { const c = new Card(p.mh[h.m.length] === '?' ? 'mb' : 'm_' + p.mh[h.m.length], 'mb'); c.g.position.set(0, 1.9, -2.9); c.g.scale.setScalar(.1); c.dl = h.m.length * .12 + ((i - me + this.n) % this.n) * .08; this.s.add(c.g); h.m.push(c); }
      if (S.ph === 'mshow' && i === S.loser && h.m.length > wm) { const k = this.lastMp ?? 0, c = h.m.splice(Math.min(k, h.m.length - 1), 1)[0]; if (this.pick) this.s.remove(this.pick.g); this.pick = c; c.front('m_' + S.card); }
      while (h.m.length > wm && ph !== 'mdeal') { const c = h.m.pop(); c.die = 1; (this.dead = this.dead || []).push(c); }
      if (i === S.loser && p.mp >= 0) this.lastMp = p.mp; if (mine && ph === 'mpick' && S.loser === me && p.mp < 0) this.lastMp = this.sel;
      h.m.forEach((c, k) => {
        if (mine && p.mh[k] && p.mh[k] !== '?') c.front('m_' + p.mh[k]); const turn = ph === 'mpick' && S.loser === i, hov = mine && turn && this.sel === k && p.mp < 0, ps = turn && p.mp === k;
        if (mine) { const [p0, q0, s0] = this.hand(k, p.mh.length, hov || ps); if (ps) p0.y += .12; if (!(S.loser === me && ['mdeal', 'mpick', 'turn'].includes(ph))) p0.y -= .12; if (ph === 'mshow') p0.y -= .3; if (ph === 'fix') p0.y -= .6; const [a1, b1] = cw(p0, q0); this.place(c, a1, b1, s0, 18); c.dm2 = S.loser === me || ph === 'mdeal' ? 0 : .3; }
        else { const o = k - (p.mh.length - 1) / 2, side = V3(Math.cos(f), 0, Math.sin(f)), wob = turn ? Math.sin(this.t * 5 + k * 1.3) * .03 : 0, gp = .29 * Math.min(1, 3.2 / p.mh.length); this.place(c, V3(dir.x * 1.5 + side.x * o * gp, 1.02 + wob + (ps ? .2 : 0), dir.z * 1.5 + side.z * o * gp), Q(0, -f + PI, 0).multiply(Q(.12, 0, o * .12)), .5, 12); c.dm2 = 0; }
      });
    });
    if (this.pick) { const c = this.pick, u = pt / D.mshow; if (ph === 'mshow') { const s = back((pt - 10) / 34), [a1, b1] = cw(V3(0, .035, -1.45), Q(0, (1 - ease((pt - 8) / 60)) * PI * 4 + PI * 0, Math.sin(this.t * 3) * .02)); this.place(c, a1, b1, .3 + s * .85, 22); c.dm2 = 0; } else { c.die = 1; (this.dead = this.dead || []).push(c); this.pick = null; } }
    const all = [...this.sh.flatMap(h => [...h.j, ...h.m]), ...(this.pick ? [this.pick] : [])]; for (const c of all) { if (c.dl > 0) { c.dl -= dt; c.g.visible = c.dl <= 0; continue; } c.g.visible = true; c.dim((c.dm2 || 0) > .2); const k = 1 - Math.exp(-c.k * dt); if (!c.tp) continue; c.g.position.lerp(c.tp, k); c.g.quaternion.slerp(c.tq, k); c.g.scale.setScalar(c.g.scale.x + (c.ts - c.g.scale.x) * k); }
    this.dead = (this.dead || []).filter(c => { c.g.position.y += dt * 1.6; c.g.scale.multiplyScalar(Math.exp(-13 * dt)); if (c.g.scale.x < .03) { this.s.remove(c.g); return false; } return true; });
  }
  // ---- 入力 ----
  choice(S) { const p = S.P[this.me]; if (!p) return null; if (S.ph === 'jpick' && S.who.includes(this.me) && p.jp < 0) return { n: 3, t: 'jp', c: this.sh[this.me]?.j || [] }; if (S.ph === 'mpick' && S.loser === this.me && p.mp < 0) return { n: p.mh.length, t: 'mp', c: this.sh[this.me]?.m || [] }; return null; }
  pointer(S, x, y) { this.mouse.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); const c = this.choice(S); if (!c) return -1; this.ray.setFromCamera(this.mouse, this.E.cam); let b = -1, bd = 9; c.c.forEach((q, i) => { const h = this.ray.intersectObject(q.f, false)[0] || this.ray.intersectObject(q.b, false)[0]; if (h && h.distance < bd) { bd = h.distance; b = i; } }); if (b >= 0 && b !== this.sel) { this.sel = b; snd('tick'); } return b; }
  // ---- 毎フレーム ----
  update(S, dt, info) {
    this.t += dt; const { me, st } = this, ph = S.ph, pt = S.pt, mc = st.mc, P = S.P, meP = P[me], L = S.loser, first = ph !== this.last; if (first) { this.phase(S, ph); this.last = ph; }
    this.dying = (this.dying || []).filter(d => { if (this.t > d.t && !d.o) { d.o = 1; d.e.classList.add('out'); } if (this.t > d.t + .22) { d.e.remove(); return false; } return true; });
    if (this.q) { this.qt += dt; while (this.q.length && this.qt >= this.q[0][0]) { const [, t, c, ms] = this.q.shift(); this.call(t, c, '', ms); snd(this.q.length ? 'beat' : 'pon'); if (!this.q.length) { this.shake = .3; st.fx.confetti(0, 1.2, 0, 26, 4, 1); } } if (!this.q.length) this.q = null; }
    // カメラ
    const cut = ph === 'fix' || ph === 'out', X = i => this.A[i]?.seat || V3(); if (ph === 'intro') { const u = pt / D.intro; if (u < .5) { const k = u * 2; this.look([Math.sin(1.1 - k * 1.4) * 8.2, 4.6 - k * 1.4, Math.cos(1.1 - k * 1.4) * 8.2], [0, 1.5, -1], 46, pt < 3); } else { this.look([0, 1.86, 3.0], [0, 1.25, -1.6], 47, pt < D.intro * .5 + 3); } }
    else if (cut) { const s = X(L), d = V3(-s.x, 0, -s.z).normalize(), k = ph === 'fix' ? Math.min(1, pt / 60) : 1; this.look([s.x + d.x * (3.5 - k * .4) + d.z * .7, 1.5, s.z + d.z * (3.5 - k * .4) - d.x * .7], [s.x, 1.12, s.z], 36, first); }
    else if (ph === 'mpick' || ph === 'turn' || ph === 'mdeal') { if (L === me || L < 0) this.fp(0, .02); else { const s = X(L); this.look([s.x * .18, 1.8, 2.55], [s.x * .5, 1.16, -1.55], 41); } }
    else if (ph === 'jcall') this.look([0, 1.9 - (pt > JCALL_OPEN ? .04 : 0), pt > JCALL_OPEN ? 2.86 : 3.0], [0, 1.08, -1.4], 47); else this.fp();
    const k = 1 - Math.exp(-5.5 * dt); this.cam.p.lerp(this.ct.p, k); this.cam.l.lerp(this.ct.l, k); this.cam.f += (this.ct.f - this.cam.f) * k; this.shake = Math.max(0, this.shake - dt); const c = this.E.cam, z = this.shake * .12, as = innerWidth / innerHeight; c.position.copy(this.cam.p).add(V3(Math.sin(this.t * 41) * z + Math.sin(this.t * .7) * .012, Math.cos(this.t * 47) * z + Math.sin(this.t * .9) * .01, 0)); c.fov = as < 1.5 ? Math.min(80, 2 * Math.atan(Math.tan(this.cam.f * PI / 360) * 1.5 / as) * 180 / PI) : this.cam.f; c.updateProjectionMatrix(); c.lookAt(this.cam.l); c.updateMatrixWorld();
    // 人物
    this.A.forEach((a, i) => {
      const p = P[i], dead = p.life <= 0 && !(ph === 'out' && L === i) && !(ph === 'fix' && L === i); a.g.visible = !dead && (i !== me || cut || (ph === 'intro' && pt < D.intro * .5)); a.ch.visible = i !== me || cut || (ph === 'intro' && pt < D.intro * .5); let an = 'sit', fc = 'n';
      if (ph === 'intro') { an = pt > 60 + i * 26 && pt < 175 + i * 12 ? 'sitwin' : 'sit'; fc = 'happy'; } else if (ph === 'jpick') { fc = S.who.includes(i) ? (p.jp >= 0 ? 'smug' : 'n') : 'happy'; if (p.jp >= 0 && a.an !== 'slam' && a.jt !== S.t - pt) { a.jt = S.t - pt; a.sl = .4; } } else if (ph === 'jcall') { fc = 'mad'; if (S.who.includes(i) && pt > JCALL_OPEN - 10 && pt < JCALL_OPEN + 22) an = 'slam'; }
      else if (ph === 'jres' && S.res) { const lo = S.res.L?.includes(i), wi = S.res.W?.includes(i); an = lo ? 'sitshock' : wi ? 'sitwin' : 'sit'; fc = lo ? 'shock' : wi ? 'happy' : S.res.tie && S.who.includes(i) ? 'mad' : 'n'; } else if (['mdeal', 'mpick', 'turn'].includes(ph)) { if (i === L) { fc = p.mp >= 0 ? 'smug' : ph === 'mpick' ? 'mad' : 'smug'; if (p.mp >= 0) an = 'slam'; } else fc = 'n'; } else if (ph === 'mshow') { an = i === L ? 'point' : 'sitshock'; fc = i === L ? 'happy' : 'shock'; }
      else if (ph === 'fix') { an = i === L ? (pt > 70 ? 'sitlose' : 'sitshock') : 'sitwin'; fc = i === L ? (pt > 70 ? 'sad' : 'shock') : 'happy'; } else if (ph === 'out' && i === L) { an = 'fall'; fc = 'hurt'; const u = Math.max(0, pt - 40) / 60; a.g.position.y = a.seat.y + 9 * u * u * 1.4 + (pt < 40 ? Math.sin(pt * 1.7) * .02 : 0); if (pt > 40 && pt % 3 === 0) st.fx.dust(a.g.position.x, a.g.position.y - .2, a.g.position.z, 3, '#ffe9a0'); }
      if (a.sl > 0) { a.sl -= dt; an = 'slam'; } if (!(ph === 'out' && i === L)) a.g.position.y = a.seat.y; a.play(an).face(fc); a.g.visible && a.update(dt);
    });
    this.sync(S, dt); this.hud(S, info);
    // 自分の手
    const hc = this.sh[me]; const vis = !cut && ph !== 'intro' && (hc?.j.length || hc?.m.length) && meP.life > 0; this.gl.forEach((g, i) => { g.visible = !!vis; const n = Math.max(hc?.j.length || 0, hc?.m.length || 0), low = ['jcall', 'jres', 'mshow'].includes(ph) ? -.25 : 0, q = V3((i ? -1 : 1) * (.25 * (n - 1) / 2 + .135), -Math.tan(this.cam.f * PI / 360) * 1.02 + .03 + low + Math.sin(this.t * 1.6 + i) * .004, -.98).applyMatrix4(c.matrixWorld); this.gy = this.gy || [V3().copy(q), V3().copy(q)]; this.gy[i].lerp(q, this.cut ? 1 : 1 - Math.exp(-24 * dt)); g.position.copy(this.gy[i]); g.quaternion.copy(c.quaternion).multiply(Q(-.35, (i ? 1 : -1) * 2.5, (i ? -1 : 1) * -.35)); }); this.cut = 0;
    if (meP.life > 0 && !this.tinted) { this.tinted = 1; }
  }
  phase(S, ph) {
    const mc = this.st.mc, st = this.st, N = i => S.P[i]?.name ?? ''; this.sel = Math.min(this.sel, 2); switch (ph) {
      case 'intro': mc.pose('talk'); mc.face('happy'); st.hy = .9; this.band('いざ 後出し！', `${S.P.every(p => p.max === S.P[0].max) ? `残機は${S.P[0].max}つ` : '残機は人によって ちがう'}。${S.R.e && S.P.length > 2 ? '最初に全部なくした人が 最下位で終了' : '最後まで残った人の優勝'}`, '#ff3f63', 2300); break; case 'round': mc.pose('idle'); mc.face('n'); st.hy = .3; break; case 'jdeal': mc.pose('deal'); break; case 'jpick': mc.pose('idle'); st.hy = .15; this.sel = 1; break;
      case 'jres': mc.pose(S.res?.tie ? 'shock' : 'yay'); mc.face(S.res?.tie ? 'shock' : 'happy'); break; case 'mpick': mc.pose(S.loser === this.me ? 'talk' : 'point'); mc.face('n'); this.sel = Math.min(1, S.P[S.loser].mh.length - 1); st.hy = .3; break; case 'turn': mc.pose('talk'); break;
      case 'fix': mc.pose('idle'); break; case 'out': mc.pose('shock'); mc.face('shock'); st.hy = 1; break;
    }
  }
  hud(S, info) {
    const h = this.h, ph = S.ph, pt = S.pt, me = this.me, P = S.P, cut = ph === 'fix' || ph === 'out'; setT($('.rd', h), S.rd ? `第${S.rd}回戦` : '開幕'); show($('.rd', h), !!S.rd); setT($('.net', h), info || ''); const m = $('.me', h); m.style.cssText = pc(P[me].ch); const im = $('img', m), src = icon(P[me].ch, P[me].life <= 0 ? 'sad' : 'n'); if (im._s !== src) { im.src = src; im._s = src; } setT($('.nm', m), P[me].name + (P[me].life <= 0 ? '（脱落・観戦中）' : '')); setH($('.l', m), lives(P[me].life + (ph === 'fix' && S.loser === me && pt < 92 ? 1 : 0), P[me].max)); show(m, !cut && ph !== 'intro');
    // 山の中身。色つきは自分から まだ見えていないカード、薄いのは自分の手札と場に見えているカード
    const yk = S.jn > 0 && ['jdeal', 'jpick', 'jcall', 'jres'].includes(ph); show($('.yk', h), yk);
    if (yk) { const un = unseen(S, me), rest = S.jn * 3 - S.jd.length * 3; setH($('.yk', h), `<b>山のカード ${S.jn * 3}枚${rest ? `<small>うち${rest}枚は だれにも配られない</small>` : ''}</b>${[0, 1, 2].map(c => `<div style="--c:${HANDCOL[c]}"><img src="${HANDIMG[c]}" alt="${HANDNAME[c]}">${Array.from({ length: S.jn }, (_, k) => `<i class="${k < un[c] ? '' : 'z'}"></i>`).join('')}</div>`).join('')}<small>色つき＝まだ見えていないカード</small>`); }
    let t = '', sub = '', bar = null, hint = ''; const who = S.who.includes(me), L = S.loser;
    if (ph === 'jpick') { const wait = S.who.filter(i => P[i].jp < 0); if (who && P[me].jp < 0) { t = S.tie || S.who.length < alive(S).length ? 'もう一度！ 出すカードを選ぼう' : '出すカードを選ぼう'; if (S.who.length < alive(S).length) sub = `負けた${S.who.length}人で 決着をつけます`; else if (S.tie) sub = '相手の割れた手札が ヒントになる'; if (!sub) sub = T.on ? 'カードをタップしてね' : '← → で選んで スペースで決定（クリックでもOK）'; } else t = who ? 'みんなの選択を待っています' : `${S.who.map(i => P[i].name).join(' と ')} が選んでいます`; bar = 1 - pt / S.tl; }
    if (ph === 'mpick') { if (L === me) { t = P[me].mp >= 0 ? '決まり！' : 'ミニゲームを選んで 後出し！'; sub = '勝てば じゃんけんに勝ったことになる'; } else { t = `${P[L].name} が後出し中…`; sub = 'どのミニゲームが来る？'; } bar = 1 - pt / (D.mpick * S.tf); }
    if (ph === 'mshow') { t = `${P[L].name} の後出し！`; sub = 'ミニゲーム強制スタート'; } this.msg(t, sub); const tm = $('.msg .tb', h); if (tm) { show(tm, bar != null); if (bar != null) { const q = tm.firstChild; q.style.transform = `scaleX(${clamp(bar, 0, 1)})`; q.style.background = bar < .3 ? '#ff3f3f' : '#ffc400'; } } setH($('.hint', h), hint);
    if (ph === 'fix') { const reason = S.why === 2 ? '2連敗で 敗北確定！' : S.chain ? '手札切れで 敗北確定！' : 'ミニゲームの手札なしで 敗北確定！'; if (pt < 5) this.fixed = 0; if (this.fixed === 0 && pt > 40) { this.fixed = 1; this.band(esc(P[L].name) + ' 敗北！', reason, '#ff3f63', 2300).style.top = '80%'; snd('fix'); } if (this.fixed === 1 && pt > 92) { this.fixed = 2; snd('break'); this.shake = .3; const s = this.A[L].seat; this.st.fx.hit(s.x, 2.25, s.z, '#ffe23d', 1); } }
    this.A.forEach((a, i) => { const p = P[i], v = V3().setFromMatrixPosition(a.B.head.matrixWorld); v.y += (p.ch === 'pomu' ? 1.02 : p.ch === 'nene' ? .84 : .95) * 1; v.project(this.E.cam); const vis = a.g.visible && v.z < 1 && (i !== me || cut) && ph !== 'intro' && ph !== 'mshow' && !(ph === 'out'); show(a.tag, vis); if (!vis) return; a.tag.style.left = (v.x * .5 + .5) * 100 + '%'; a.tag.style.top = Math.max(18.5, (-v.y * .5 + .5) * 100) + '%'; setH(a.tag.children[1], lives(p.life + (ph === 'fix' && L === i && pt < 92 ? 1 : 0), p.max)); const sb = a.tag.children[2]; let s = '', k = 0; if (ph === 'jpick' && S.who.includes(i)) { s = p.jp >= 0 ? '決定！' : '考え中…'; k = p.jp >= 0; } show(sb, !!s); setT(sb, s); tog(sb, 'k', k); });
  }
}
