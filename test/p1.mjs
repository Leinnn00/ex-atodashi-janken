import { open, serve } from './shot.mjs'; const s = await serve(8130); const w = +process.argv[2] || 1120, h = Math.round(w * 9 / 16);
const { b, p } = await open('http://localhost:8130/dist/index.html#test', w, h); await p.waitForFunction('window.__G&&__G.ready', null, { timeout: 90000 });
let k = 0; const cap = async n => { await p.screenshot({ path: `/tmp/s_${n}.png` }); }; const step = (ms, n) => p.evaluate(([ms, n]) => __G.step(ms, n), [ms, n]);
await step(33, 100); await cap('title');
await p.evaluate(() => __solo(4, { seed: 11, bot: 1 })); 
const seen = {}; let sub = {}; for (let i = 0; i < 1400; i++) {
  await p.evaluate(() => __G.step(33, 3, false)); const q = await p.evaluate(() => { const S = __G.ses?.S; return S ? { ph: S.ph, pt: S.pt, mg: S.mg?.id, st: S.mg?.st, c: S.mg?.c, sc: __G.sc } : { sc: __G.sc }; });
  const key = q.sc === 'win' ? 'win' : q.ph + (q.ph === 'mplay' ? '_' + q.mg + '_' + q.st : ''); sub[key] = (sub[key] || 0) + 1; const want = { intro: 25, jpick: 5, jcall: 10, jres: 5, mdeal: 8, mpick: 8, mshow: 14, mrule: 5, fix: 14, out: 10, win: 30, mres: 10 }[q.ph] ?? (q.ph === 'mplay' ? (q.st === 1 ? 22 : 9) : 4);
  if (sub[key] === want && !seen[key]) { seen[key] = 1; await step(33, 1); await cap(key); console.log(key, k++); } if (q.sc === 'win' && sub.win > 40) break;
}
await b.close(); s.close();
