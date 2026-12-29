import { open, serve } from '../test/shot.mjs'; import { execSync } from 'child_process'; import fs from 'fs';
execSync('node tools/build.mjs test/icons.js --dev'); fs.writeFileSync('test/icons.html', '<!DOCTYPE html><meta charset=utf-8><script src="../dist/icons.js"></script>');
const s = await serve(8124), { b, p } = await open('http://localhost:8124/test/icons.html', 300, 300); await p.waitForFunction('window.ok'); fs.mkdirSync('assets/img', { recursive: true });
const L = { gu: { y: .02, d: 3.0, rx: .1, ry: -.35 }, cho: { y: .16, d: 3.6, rx: .1, ry: -.3 }, pa: { y: .16, d: 3.6, x: .06, rx: .05, ry: -.12 } };
for (const k of ['sora', 'pomu', 'gaga', 'nene']) for (const f of ['n', 'happy', 'sad']) L[k + '_' + f] = { k, f, y: k === 'pomu' ? 1.2 : 1.12, d: k === 'pomu' ? 3.6 : 3.1, fov: 24, ry: -.18, s: 224 };
for (const k in L) { const d = await p.evaluate(([k, o]) => icon(k, o), [L[k].k || k, L[k]]); fs.writeFileSync(`assets/img/${k}.webp`, Buffer.from(d.split(',')[1], 'base64')); }
await b.close(); s.close(); console.log(execSync('ls -la assets/img').toString());
