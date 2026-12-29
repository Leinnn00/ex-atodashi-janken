// 使い方: node test/mg.mjs id[,id] 人数 "c1,c2,.." [幅] : 指定ミニゲームを開始からcコマ目で撮る
import { open, serve } from './shot.mjs'; const [ids, n, cs, w = 960] = process.argv.slice(2); const s = await serve(8131);
for (const id of ids.split(',')) { const { b, p } = await open('http://localhost:8131/dist/index.html#test', +w, Math.round(w * 9 / 16)); await p.waitForFunction('window.__G&&__G.ready', null, { timeout: 90000 });
  await p.evaluate(([id, n]) => { __G.step(33, 5, false); __solo(n, { seed: 77, bot: 1, only: id }); const g = () => __G.ses.S; let k = 0; while (g().ph !== 'mplay' && k++ < 4000) __G.step(33, 1, false); }, [id, +n]);
  for (const c of cs.split(',')) { const [a, o] = c.split(':'); await p.evaluate(c => { let k = 0; const S = () => __G.ses.S; const t = () => S().mg ? (S().mg.st === 0 ? S().mg.t - 150 : S().mg.st === 2 ? 1e4 + S().mg.et : S().mg.c) : 1e5; while (t() < c - 2 && k++ < 3000) __G.step(16.67, 1, false); __G.step(16.67, 2, true); }, a[0] === 'e' ? 1e4 + +a.slice(1) : +a); await p.screenshot({ path: `/tmp/g_${id}_${c}.png` }); }
  await b.close(); } s.close();
