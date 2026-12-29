// 共通: ヘッドレスChromeを開く
import { chromium } from 'playwright-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
export async function open(url, w = 960, h = 540, o = {}) {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required', ...(o.args || [])] });
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' || o.log) console.log('[' + m.type() + ']', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('[例外]', e.message, (e.stack || '').split('\n').slice(1, 4).join(' ').slice(0, 300)));
  if (url) await p.goto(url); return { b, p };
}
export function serve(port = 8123) { const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' }; const s = http.createServer((q, r) => { const f = path.join(process.cwd(), decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); return new Promise(k => s.listen(port, () => k(s))); }
