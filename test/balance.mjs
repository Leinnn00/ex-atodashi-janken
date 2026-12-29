import { IDS, mgInit, mgStep, botInput } from '../src/sim/mg/index.js';
const N = +process.argv[2] || 1500, only = process.argv[3];
for (const id of IDS) {
  if (only && id !== only) continue; let line = id.padEnd(6);
  for (const n of [2, 3, 4]) {
    let lt = 0, tot = 0, tm = [], to = 0; const slot = [0, 0, 0, 0];
    for (let g = 0; g < N; g++) {
      const act = [...Array(n).keys()], tr = g % n, m = mgInit(id, g * 7919 + 13, act, tr), bm = {}; let k = 0;
      while (k++ < 60 * 90) { const inp = act.map(i => botInput(m, i, bm, Math.random)); if (mgStep(m, inp)) break; }
      if (m.lose < 0) { to++; continue; } tot++; if (m.lose === tr) lt++; slot[(m.lose - tr + n) % n]++; tm.push((m.t - 150 - 150) / 60);
    }
    tm.sort((a, b) => a - b); const q = f => tm[Math.floor(tm.length * f)].toFixed(0);
    line += ` | ${n}人 発動者負け${(lt / tot * 100).toFixed(1).padStart(5)}% (公平${(100 / n).toFixed(0)}) 秒${q(.1)}/${q(.5)}/${q(.9)}${to ? ' 未決着' + to : ''}`;
  }
  console.log(line);
}
