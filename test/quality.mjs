// 画質の自動調整を、いろいろな性能のPCを想定して試す: node test/quality.mjs
import fs from 'fs'; const s = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); const a = s.indexOf('let lvl = 0, ft = 0'), b = s.indexOf('// ---- 本体ループ');
const mk = new Function('store', 'document', 'E', 'G', 'clamp', 'innerWidth', 'innerHeight', 'devicePixelRatio', s.slice(a, b) + ';return {quality,watch,better,get l(){return lvl}}');
const cost = [1, .6, .36, .17, .11];
function run(name, ms, sec = 240, saved = 0, focus = () => true) { const db = { lv: saved }, store = { get: (k, d) => db[k] ?? d, set: (k, v) => db[k] = v }; let t = 0; const doc = { hidden: false, hasFocus: () => focus(t) }; const q = mk(store, doc, { size() { } }, { set: { q: 'auto' } }, (x, l, h) => Math.max(l, Math.min(h, x)), 1920, 1080, 1.5); q.quality(); const log = [q.l]; let sc = 0, pl = q.l; while (t < sec) { const dt = Math.max(1 / 60, ms(t, q.l) / 1000); t += dt; q.watch(dt); if ((sc += dt) > 14) { sc = 0; q.better(); } if (pl !== q.l) { pl = q.l; log.push(Math.round(t) + '秒→' + q.l); } } console.log(name.padEnd(22), log.join(' '), ' 保存', db.lv); return [q.l, db.lv]; }
const ok = (c, m) => { if (!c) { console.log('NG', m); process.exitCode = 1; } };
ok(run('速いPC', () => 5)[0] === 0, '速いPCは最高のまま');
ok(run('途中10秒だけ重い', (t) => t > 30 && t < 40 ? 45 : 6)[0] === 0, '一時的な重さのあと戻る');
ok(run('前回最低で保存', () => 6, 240, 4)[0] === 0, '前回が最低でも戻る');
{ const [l] = run('重さ40msのPC', (t, l) => 40 * cost[l]); ok(l >= 1 && l <= 2, '合う段で落ち着く'); }
ok(run('30fps制限(省電力)', () => 33)[0] === 2, '画質が原因でないなら中に戻す');
ok(run('非力なPC', (t, l) => 130 * cost[l])[0] >= 3, '低で落ち着く');
ok(run('裏で遅い', (t) => 45, 60, 0, () => false)[0] === 0, '操作していない間は下げない');
