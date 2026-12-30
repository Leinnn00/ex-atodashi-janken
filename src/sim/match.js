// 試合全体の進行。ホストだけがこれを進め、ほかの人には結果の状態を配る
import { ri, shuffle, beats, ev, trimEv, NOIN, rnd } from './core.js';
import { IDS, mgInit, mgStep, botInput } from './mg/index.js';
import { normRule, normHc, lifeOf, cardsOf, timeOf } from './rule.js';
export const TIEMAX = 5;
export const D = {                                    // 各場面の長さ(1/60秒)
  intro: 330, round: 110, jdeal: 78, jpick: 1200, jpick2: 900, jcall: 128, jres: 118, mdeal: 130, mpick: 720, mshow: 190,
  mrule: 1200, mres: 210, turn: 90, fix: 250, out: 230, over: 1e9
};
export const JCALL_OPEN = 88;                         // jcall開始からカードが開くまで

export function newMatch(seed, players, opt = {}) {
  const R = normRule(opt.rule);
  const S = {
    R, tf: timeOf(R), t: 0, ph: 'intro', pt: 0, rs: seed | 0, rd: 0, tie: 0, who: [], res: null, loser: -1, prev: -1, chain: 0,
    deck: [], disc: [], card: null, mg: null, win: -1, ev: [], en: 0, only: opt.only || null, ord: [], tl: 0, jn: 0, jd: [],
    P: players.map((p, i) => ({ i, name: p.name, ch: p.ch, bot: p.bot ? 1 : 0, hc: normHc(p.hc), life: lifeOf(R, normHc(p.hc)), max: lifeOf(R, normHc(p.hc)), jh: [], jr: [0, 0, 0], jp: -1, mh: [], mp: -1, ok: 0 }))
  };
  S.deck = newDeck(S, opt.only ? [opt.only] : pickIds(opt.ids)); S.nd = S.deck.length; return S;
}
// 選ばれたミニゲームだけの一覧。おかしな値や空の時は全種類
export const pickIds = a => { const L = Array.isArray(a) ? IDS.filter(k => a.includes(k)) : []; return L.length ? L : [...IDS]; };
const newDeck = (S, ids) => shuffle(S, ids.flatMap(id => Array(Math.max(2, Math.ceil(26 / ids.length))).fill(id)));
export const alive = S => S.P.filter(p => p.life > 0);
const go = (S, ph) => { S.ph = ph; S.pt = 0; };
function draw(S, not) {
  if (!S.deck.length) { S.deck = shuffle(S, S.disc.splice(0)); }
  let k = S.deck.findIndex(c => !not.includes(c)); if (k < 0) k = 0;
  return S.deck.splice(k, 1)[0];
}
// じゃんけんの手札。R.j 0: グー・チョキ・パーが同じ枚数(配る人数ぶん。ただし最低3人ぶん)の山から / 1: 1枚ずつ / 2: 1枚ごとにランダム
// 山から配ると、自分の手札と見えているカードから 相手の手札を読める。2人の時に6枚の山だと相手の手札が丸わかりになるので、9枚にして3枚を伏せる
function dealJ(S, ids) {
  S.jd = [...ids]; S.jn = S.R.j ? 0 : Math.max(3, ids.length); const D = S.jn ? shuffle(S, [0, 1, 2].flatMap(c => Array(S.jn).fill(c))) : null;
  for (const i of ids) { const p = S.P[i]; p.jh = D ? D.splice(0, 3) : S.R.j === 1 ? shuffle(S, [0, 1, 2]) : [ri(S, 3), ri(S, 3), ri(S, 3)]; p.jr = [0, 1, 2].map(k => k < p.hc.o ? 1 : 0); p.jp = -1; }
}
// i から見て、まだ見えていないカードの枚数 [グー, チョキ, パー](山から配った時だけ)
export const unseen = (S, i) => [0, 1, 2].map(c => S.jn - S.jd.reduce((s, q) => s + S.P[q].jh.filter((k, j) => k === c && (q === i || S.P[q].jr[j])).length, 0));
// 何を出しても永遠にあいこになる組み合わせ
const stuck = S => { const a = S.who.map(i => S.P[i].jh); return a.every(h => h.every(c => c === a[0][0])); };

function judge(S) {
  const h = S.who.map(i => S.P[i].jh[S.P[i].jp]), k = new Set(h);
  if (k.size !== 2) return { tie: 1, L: [], h };
  const [a, b] = [...k], w = beats(a, b) ? a : b;
  return { tie: 0, w, h, L: S.who.filter((i, q) => h[q] !== w), W: S.who.filter((i, q) => h[q] === w) };
}
export function command(S, i, c) {
  const p = S.P[i]; if (!p || !c) return;
  if (c.t === 'jp' && S.ph === 'jpick' && S.who.includes(i) && p.jp < 0 && p.jh[c.s] != null) { p.jp = c.s; ev(S, 'set', i); }
  if (c.t === 'mp' && S.ph === 'mpick' && S.loser === i && p.mp < 0 && p.mh[c.s] != null) { p.mp = c.s; ev(S, 'mset', i); }
  if (c.t === 'ok' && S.ph === 'mrule' && !p.ok) { p.ok = 1; ev(S, 'ok', i); }
}
export function matchStep(S, inputs, bm, rand = Math.random) {
  S.t++; S.pt++; const P = S.P, A = alive(S); trimEv(S, 60);
  switch (S.ph) {
    case 'intro': if (S.pt >= D.intro) startRound(S); break;
    case 'round': if (S.pt >= D.round) { dealJ(S, S.who); go(S, 'jdeal'); ev(S, 'deal'); } break;
    case 'jdeal': if (S.pt >= D.jdeal) { S.tl = Math.round(D.jpick * S.tf); go(S, 'jpick'); } break;
    case 'jpick': {
      for (const i of S.who) {
        const p = P[i]; if (p.jp >= 0) continue;
        if (p.bot) { if (S.pt > 40 + ((S.t * 7 + i * 53) % 90) && rand() < .05) command(S, i, { t: 'jp', s: botJ(S, i, rand) }); }
        if (p.jp < 0 && S.pt >= S.tl) command(S, i, { t: 'jp', s: ri(S, 3) });
      }
      if (S.who.every(i => P[i].jp >= 0)) { if (!S.w0) S.w0 = S.pt; if (S.pt - S.w0 >= 24) { S.w0 = 0; go(S, 'jcall'); ev(S, 'call', -1, { n: S.tie }); } }
      break;
    }
    case 'jcall':
      if (S.pt === JCALL_OPEN) { for (const i of S.who) P[i].jr[P[i].jp] = 1; S.res = judge(S); ev(S, 'open'); }
      if (S.pt >= D.jcall) { go(S, 'jres'); ev(S, S.res.tie ? 'tie' : S.res.L.length > 1 ? 'multi' : 'lose1', S.res.L.length === 1 ? S.res.L[0] : -1); }
      break;
    case 'jres': if (S.pt >= D.jres) {
      const r = S.res; for (const i of S.who) P[i].jp = -1;
      if (!r.tie && r.L.length === 1) { S.loser = r.L[0]; S.prev = -1; S.chain = 0; S.who = []; for (const p of A) { const n = cardsOf(S.R, p.hc, A.length); p.mh = []; for (let k = 0; k < n; k++) { p.mh.push(draw(S, p.mh)); } p.mp = -1; } go(S, 'mdeal'); ev(S, 'mdeal'); break; }
      if (!r.tie) { S.who = r.L; S.tie = 0; } else S.tie++;
      if (S.tie >= TIEMAX || (r.tie && stuck(S))) { dealJ(S, S.who); S.tie = 0; go(S, 'jdeal'); ev(S, 'redeal'); }
      else { S.tl = Math.round(D.jpick2 * S.tf); go(S, 'jpick'); }
      S.res = r.tie ? null : null;
    } break;
    case 'mdeal': if (S.pt >= D.mdeal) { if (P[S.loser].mh.length) go(S, 'mpick'); else settle(S, 1); } break;   // ハンデで手札が0枚なら 後出しできない
    case 'mpick': {
      const p = P[S.loser];
      if (p.mp < 0) { if (p.bot && S.pt > 110 && rand() < .03) command(S, p.i, { t: 'mp', s: Math.floor(rand() * p.mh.length) }); else if (S.pt >= D.mpick * S.tf) command(S, p.i, { t: 'mp', s: 0 }); S.w0 = 0; }
      else if (++S.w0 >= 16) { S.w0 = 0; S.card = p.mh.splice(p.mp, 1)[0]; p.mp = -1; S.chain++; go(S, 'mshow'); ev(S, 'mshow', p.i, { id: S.card }); }
      break;
    }
    case 'mshow': if (S.pt >= D.mshow) { for (const p of P) p.ok = 0; go(S, 'mrule'); S.mg = mgInit(S.card, (ri(S, 2 ** 31)) | 0, A.map(p => p.i), S.loser, bonus(S, A)); } break;
    case 'mrule':
      for (const p of A) if (p.bot && !p.ok && S.pt > 70 && rand() < .03) command(S, p.i, { t: 'ok' });
      if (S.pt >= D.mrule * S.tf || (S.pt > 60 && A.every(p => p.ok))) { S.pt = 0; go(S, 'mplay'); ev(S, 'mstart'); } break;
    case 'mplay': {
      const inp = P.map(p => p.life > 0 ? (p.bot ? botInput(S.mg, p.i, bm, rand) : inputs[p.i] || NOIN) : NOIN);
      if (mgStep(S.mg, inp)) { S.prev = S.loser; S.loser = S.mg.lose; S.disc.push(S.card); go(S, 'mres'); ev(S, 'mres', S.loser); }
      break;
    }
    case 'mres': if (S.pt >= D.mres) {
      const same = S.loser === S.prev, no = !P[S.loser].mh.length; S.mg = null;
      if (same || no) settle(S, same ? 2 : 1);
      else { go(S, 'turn'); ev(S, 'turn', S.loser); }
    } break;
    case 'turn': if (S.pt >= D.turn) go(S, 'mpick'); break;
    case 'fix': if (S.pt >= D.fix) {
      for (const p of P) { S.disc.push(...p.mh); p.mh = []; }
      if (P[S.loser].life <= 0) { S.ord.push(S.loser); go(S, 'out'); ev(S, 'out', S.loser); } else startRound(S);
    } break;
    case 'out': if (S.pt >= D.out) { if (A.length <= 1 || S.R.e) { S.win = [...A].sort((a, b) => b.life - a.life)[0].i; go(S, 'over');   // R.e: 最下位が決まったら そこで終わり
      ev(S, 'win', S.win); } else startRound(S); } break;
  }
}
// 負けが確定して残機が減る
function settle(S, why) { S.why = why; S.P[S.loser].life--; go(S, 'fix'); ev(S, 'fix', S.loser, { why }); }
// このミニゲームで後出しボーナスをもらえる人。ハンデで「いつも」「なし」にできる
const bonus = (S, A) => A.filter(p => p.hc.b > 0 || (S.R.b && p.i === S.loser && p.hc.b === 0)).map(p => p.i);
function startRound(S) { S.rd++; S.tie = 0; S.who = alive(S).map(p => p.i); S.loser = S.prev = -1; S.chain = 0; S.res = null; S.card = null; for (const p of S.P) { p.jh = []; p.jr = [0, 0, 0]; p.jp = -1; } go(S, 'round'); ev(S, 'round', -1, { n: S.rd }); }
// ボットのじゃんけん: 自分の手札と見えているカードから、相手が何を出しそうかを見積もる(人から見えない情報は使わない)
function botJ(S, i, rand) {
  const un = S.jn ? unseen(S, i) : [1, 1, 1], T = un[0] + un[1] + un[2] || 1, me = S.P[i];
  const sc = me.jh.map(c => { let s = rand() * 1.1; for (const q of S.who) if (q !== i) { const o = S.P[q]; for (const d of [0, 1, 2]) { const u = o.jr.filter(r => !r).length, pr = S.R.j === 1 ? 1 / 3 : (o.jh.filter((k, j) => o.jr[j] && k === d).length + u * un[d] / T) / 3; s += (beats(c, d) ? 1.5 : beats(d, c) ? -1.5 : 0) * pr; } } return s; });
  return sc.indexOf(Math.max(...sc));
}
// 途中で抜けた人は自動操作に交代
export function takeover(S, i) { if (S.P[i]) { S.P[i].bot = 1; ev(S, 'left', i); } }
// 相手に見せてはいけない札を伏せた状態を作る
export function viewFor(S, me) {
  const hide = S.ph !== 'over';
  return { ...S, deck: S.deck.length, disc: S.disc.length, P: S.P.map(p => p.i === me || !hide ? p : { ...p, jh: p.jh.map((c, k) => p.jr[k] ? c : -1), jp: p.jp < 0 ? -1 : (S.ph === 'jpick' || (S.ph === 'jcall' && S.pt < JCALL_OPEN)) ? 9 : p.jp, mh: p.mh.map(() => '?') }) };
}
