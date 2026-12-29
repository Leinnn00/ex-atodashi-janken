import { build } from 'esbuild'; import fs from 'fs';
const dev = process.argv.includes('--dev'), one = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null;
fs.mkdirSync('dist', { recursive: true });
const o = { bundle: true, format: 'iife', target: 'es2022', minify: !dev, legalComments: 'none', loader: { '.json': 'json', '.woff2': 'dataurl', '.webp': 'dataurl', '.svg': 'text' }, logLevel: 'warning', charset: 'utf8' };
if (one) { await build({ ...o, entryPoints: [one], outfile: 'dist/' + one.split('/').pop().replace('.js', '') + '.js' }); }
else {
  const r = await build({ ...o, entryPoints: ['src/main.js'], write: false });
  const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), css = fs.readFileSync('src/style.css', 'utf8'), html = fs.readFileSync('src/index.html', 'utf8');
  fs.writeFileSync('dist/index.html', html.replace('/*CSS*/', () => css + (fs.existsSync('assets/fonts.css') ? fs.readFileSync('assets/fonts.css', 'utf8') : '')).replace('/*JS*/', () => js)); fs.copyFileSync('dist/index.html', 'index.html'); console.log('index.html', (fs.statSync('dist/index.html').size / 1e6).toFixed(2), 'MB');
}
