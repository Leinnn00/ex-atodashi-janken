import { READY, END, NOIN, trimEv, ev } from '../core.js';
import floor from './floor.js'; import sumo from './sumo.js'; import laser from './laser.js'; import stop from './stop.js';
import ufo from './ufo.js'; import bomb from './bomb.js'; import daru from './daru.js'; import race from './race.js';
import chop from './chop.js'; import pico from './pico.js'; import disc from './disc.js'; import hide from './hide.js'; import door from './door.js';
import drill from './drill.js'; import paint from './paint.js';
const M = { floor, sumo, laser, stop, ufo, bomb, daru, race, chop, pico, disc, hide, door, drill, paint };
export const IDS = Object.keys(M);
export const INFO = {
  floor: { n: '後出しフロア', r: 'あとだしフロア', h: ['司会の手を見て 指示どおりの手のパネルへ急げ！', '指示は <i class="fm" style="--k:#ff3f63">勝て！</i><i class="fm" style="--k:#8a5dff">負けろ！</i><i class="fm" style="--k:#12bfa5">あいこ！</i> の3種類', '時間切れで ほかは落ちる。穴に出ても負け'], k: [['移動', 'mv'], ['たいあたり', 'a']], b: '司会の手と指示が すこし早く見える', col: '#ff5a7a', len: '落ちた人の負け' },
  sumo: { n: 'ふちドンすもう', r: '', h: ['ダッシュでぶつかって 場外へ押し出せ！', '足場は どんどん小さくなる'], k: [['移動', 'mv'], ['ダッシュ', 'a']], b: '押されても ふんばりがきく', col: '#ff9a2e', len: '最初に落ちた人の負け' },
  laser: { n: 'レーザーなわとび', r: '', h: ['ピンクの光は とんでかわす！', '高い水色の光が来たら とばない！'], k: [['移動', 'mv'], ['ジャンプ', 'a']], b: 'バリアつき！ レーザーに1回当たっても セーフ', col: '#ff4fb0', len: '最初に当たった人の負け' },
  stop: { n: 'ピタッとストップ', r: '', h: ['目標の秒数ぴったりで 止めろ！', 'タイマーは途中で消える。同点なら後出しの勝ち'], k: [['止める', 'a']], b: 'タイマーが 2秒長く見える', col: '#29c9a7', len: '一番ずれた人の負け' },
  ufo: { n: 'UFOカウント', r: 'ユーフォーカウント', h: ['指定された色のUFOだけ 数えろ！', '同点なら 早く決めた人が有利'], k: [['数を変える', 'ud'], ['決定', 'a']], b: '全員の答えを見てから 数を変えられる。変えなければ 同点でも勝ち', col: '#7d6bff', len: '一番ずれた人の負け' },
  bomb: { n: '時限バクダン', r: 'じげんバクダン', h: ['バクダンを持ったら さわって押しつけろ！', '爆発まで 誰が持つ？'], k: [['移動', 'mv'], ['ダッシュ', 'a']], b: '走る速さが 1.2倍（ダッシュの速さは同じ）', col: '#ff4a3d', len: '爆発した人の負け' },
  daru: { n: 'だるまさんロボ', r: '', h: ['ロボが目を閉じている間に 進め！', '見られている時に動くと 吹き飛ぶ'], k: [['走る(押しっぱなし)', 'a']], b: '振り向く直前に 警報が鳴る', col: '#3b8cff', len: '最後まで残った人の負け' },
  race: { n: 'ホバーダッシュ', r: '', h: ['宇宙コースを かっ飛ばせ！', '壁はよけて 低い柵はとびこえる'], k: [['左右', 'lr'], ['ジャンプ', 'a']], b: 'ロケットスタート', col: '#16b4e8', len: '最後にゴールした人の負け' },
  chop: { n: '首トン！', r: 'くびトン', h: ['走りつづけて 相手の後ろに回り込み 首トン！', '正面から打つと はじかれて 背中を見せてしまう'], k: [['左右で曲がる', 'lr'], ['ブレーキ', 'dn'], ['首トン', 'a']], b: 'ほかの人の足あとの上では 速く走れる', col: '#7a4dff', len: '最初に気絶した人の負け' },
  pico: { n: 'たたいてかぶって', r: '', h: ['じゃんけんに勝ったら すぐたたけ！', '負けたら すぐかぶれ！　あいこは さわるな'], k: [['かぶる', 'lt'], ['たたく', 'rt']], b: '負けた時 ヘルメットが少し遅れても 間に合う', col: '#ff6a2e', len: '頭をたたかれた人の負け' },
  disc: { n: 'はねかえりディスク', r: '', h: ['ディスクを投げて当てろ！ 壁ではねかえるぞ', '投げたら手ぶら。もどったら 正面でキャッチ'], k: [['移動', 'mv'], ['投げる / ダッシュ', 'a']], b: '投げたディスクが 相手の方へ 曲がっていく', col: '#00b3d6', len: '最初に当たった人の負け' },
  hide: { n: 'まぎれてパンチ', r: '', h: ['みんな同じ姿！ 相手を見抜いて なぐれ', '人ちがいをすると 自分の居場所がバレる'], k: [['移動', 'mv'], ['パンチ', 'a']], b: '始まってすぐ 相手が少しの間 光って見える', col: '#46b83c', len: '最初になぐられた人の負け' },
  door: { n: '早打ちドア', r: 'はやうちドア', h: ['扉の言葉を ローマ字で打って開けろ！', '10枚先のゴールまで 早い者勝ち', '打ちまちがえると 2秒こんらんする'], k: [['shiでもsiでもOK', 'ty']], b: '打ちまちがえても こんらんしない', col: '#ff5fa8', len: '最後まで残った人の負け', kb: 1 },
  drill: { n: 'ドリルで大脱出', r: 'ドリルでだいだっしゅつ', h: ['巨大ミミズから 下へ下へと 掘って逃げろ！', '明るい土が ある方へ 掘りつづけろ！', '岩に当たると はじかれて 少し止まる'], k: [['左下へ掘る', 'ka'], ['右下へ掘る', 'kd']], b: '6段下から スタート', col: '#ff8a2b', len: '最初に食べられた人の負け', kb: 2 },
  paint: { n: 'ペンキぬりたて', r: '', h: ['ローラーで 床を自分の色にしろ！', '塗り返せるのは かわくまでの1秒だけ', 'ダッシュを当てて 相手をはじき飛ばせ！'], k: [['移動', 'mv'], ['ダッシュ', 'a']], b: 'ローラーが 少し大きい', col: '#ff5a4a', len: 'いちばん狭い人の負け' },
};
// bon: 後出しボーナスをもらう人の一覧(ふつうは カードを出した trig だけ)
export function mgInit(id, seed, act, trig, bon = [trig]) {
  const m = { id, t: 0, c: 0, st: 0, et: 0, rs: seed | 0, ev: [], en: 0, lose: -1, trig, n: act.length, p: act.map((i, k) => ({ i, k, tr: bon.includes(i) ? 1 : 0, n: -1 })) };
  M[id].init(m); return m;
}
// inp: プレイヤー番号→入力
export function mgStep(m, inp) {
  m.t++;
  if (m.st === 0 && m.t >= READY) { m.st = 1; m.c = 0; ev(m, 'go'); }
  if (m.st === 1) m.c++;
  if (m.st === 2) m.et++;
  M[m.id].step(m, inp); trimEv(m);
  return m.st === 2 && m.et >= END;
}
// ボット: 状態bは呼び出し側が持つ(通信しない)
export function botInput(m, i, bm, rand) {
  const p = m.p.find(q => q.i === i); if (!p) return NOIN;
  const b = bm[i] && bm[i].id === m.en0 && bm[i].mg === m ? bm[i] : bm[i] = { mg: m, id: m.en0, rnd: rand, n: 0, pb: 0 };
  const r = M[m.id].bot(m, p, b);
  if (r.b && !b.pb) b.n = (b.n + 1) & 255; b.pb = r.b;
  return { x: r.x, y: r.y, b: r.b, n: b.n, ...(r.c ? { k: [[p.kn + 1, r.c, 0]] } : null) };
}
