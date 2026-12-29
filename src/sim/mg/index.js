import { READY, END, NOIN, trimEv, ev } from '../core.js';
import floor from './floor.js'; import sumo from './sumo.js'; import laser from './laser.js'; import stop from './stop.js';
import ufo from './ufo.js'; import bomb from './bomb.js'; import daru from './daru.js'; import race from './race.js';
const M = { floor, sumo, laser, stop, ufo, bomb, daru, race };
export const IDS = Object.keys(M);
export const INFO = {
  floor: { n: '後出しフロア', r: 'あとだしフロア', h: ['司会が出した手に「勝つ」パネルへ急げ！', '時間切れで まちがったパネルは落ちる'], k: [['移動', 'mv'], ['たいあたり', 'a']], b: '次の手が すこし早く見える', col: '#ff5a7a', len: '落ちた人の負け' },
  sumo: { n: 'ふちドンすもう', r: '', h: ['ダッシュでぶつかって 場外へ押し出せ！', '足場は どんどん小さくなる'], k: [['移動', 'mv'], ['ダッシュ', 'a']], b: '押されても ふんばりがきく', col: '#ff9a2e', len: '最初に落ちた人の負け' },
  laser: { n: 'レーザーなわとび', r: '', h: ['ピンクの光は とんでかわす！', '高い水色の光が来たら とばない！'], k: [['移動', 'mv'], ['ジャンプ', 'a']], b: 'バリアつき！ レーザーに1回当たっても セーフ', col: '#ff4fb0', len: '最初に当たった人の負け' },
  stop: { n: 'ピタッとストップ', r: '', h: ['目標の秒数ぴったりで 止めろ！', 'タイマーは途中で消える。同点なら後出しの勝ち'], k: [['止める', 'a']], b: 'タイマーが 1秒長く見える', col: '#29c9a7', len: '一番ずれた人の負け' },
  ufo: { n: 'UFOカウント', r: 'ユーフォーカウント', h: ['指定された色のUFOだけ 数えろ！', '同点なら 早く決めた人が有利'], k: [['数を変える', 'ud'], ['決定', 'a']], b: '全員の答えを見てから 後出しできる', col: '#7d6bff', len: '一番ずれた人の負け' },
  bomb: { n: '時限バクダン', r: 'じげんバクダン', h: ['バクダンを持ったら さわって押しつけろ！', '爆発まで 誰が持つ？'], k: [['移動', 'mv'], ['ダッシュ', 'a']], b: '残り秒数が 見える', col: '#ff4a3d', len: '爆発した人の負け' },
  daru: { n: 'だるまさんロボ', r: '', h: ['ロボが目を閉じている間に 進め！', '見られている時に動くと 吹き飛ぶ'], k: [['走る(押しっぱなし)', 'a']], b: '振り向く直前に 警報が鳴る', col: '#3b8cff', len: '最後まで残った人の負け' },
  race: { n: 'ホバーダッシュ', r: '', h: ['宇宙コースを かっ飛ばせ！', '壁はよけて 低い柵はとびこえる'], k: [['左右', 'lr'], ['ジャンプ', 'a']], b: 'ロケットスタート', col: '#16b4e8', len: '最後にゴールした人の負け' },
};
export function mgInit(id, seed, act, trig) {
  const m = { id, t: 0, c: 0, st: 0, et: 0, rs: seed | 0, ev: [], en: 0, lose: -1, trig, n: act.length, p: act.map((i, k) => ({ i, k, tr: i === trig ? 1 : 0, n: -1 })) };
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
  return { x: r.x, y: r.y, b: r.b, n: b.n };
}
