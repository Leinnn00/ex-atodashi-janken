// ローマ字入力の判定。かなの列に対して、打った文字列がどの打ち方の途中かを調べる。
// 表示はヘボン式に近い一般的なつづり(shi, chi, tsu, fu, ji)。打つ方は si, ti, tu, hu, zi や xi / li なども全部通る。
const T = {}; const add = (k, ...r) => { T[k] = [...new Set([...(T[k] || []), ...r])]; };
const row = (ks, cs, sep = '') => [...ks].forEach((k, i) => k !== '・' && add(k, ...cs.map(c => c + sep + 'aiueo'[i])));
row('あいうえお', ['']); add('い', 'yi'); add('う', 'wu', 'whu');
row('かきくけこ', ['k']); add('か', 'ca'); add('く', 'cu', 'qu'); add('こ', 'co');
add('さ', 'sa'); add('し', 'shi', 'si', 'ci'); add('す', 'su'); add('せ', 'se', 'ce'); add('そ', 'so');
add('た', 'ta'); add('ち', 'chi', 'ti'); add('つ', 'tsu', 'tu'); add('て', 'te'); add('と', 'to');
row('なにぬねの', ['n']); add('は', 'ha'); add('ひ', 'hi'); add('ふ', 'fu', 'hu'); add('へ', 'he'); add('ほ', 'ho'); row('まみむめも', ['m']); row('や・ゆ・よ', ['y']); row('らりるれろ', ['r']); add('わ', 'wa'); add('を', 'wo');
row('がぎぐげご', ['g']); add('ざ', 'za'); add('じ', 'ji', 'zi'); add('ず', 'zu'); add('ぜ', 'ze'); add('ぞ', 'zo'); add('だ', 'da'); add('ぢ', 'di'); add('づ', 'du'); add('で', 'de'); add('ど', 'do'); row('ばびぶべぼ', ['b']); row('ぱぴぷぺぽ', ['p']); add('ゔ', 'vu');
// 小さい文字。x でも l でもよい
row('ぁぃぅぇぉ', ['x', 'l']); add('ぃ', 'xyi', 'lyi'); add('ぇ', 'xye', 'lye'); row('ゃ・ゅ・ょ', ['xy', 'ly']); add('ゎ', 'xwa', 'lwa'); add('っ', 'xtu', 'ltu', 'xtsu', 'ltsu'); add('ー', '-');
// 2文字でひとまとまりの音
const yo = (k, ...cs) => { for (const c of cs) { [['ゃ', 'a'], ['ゅ', 'u'], ['ょ', 'o'], ['ぇ', 'e'], ['ぃ', 'i']].forEach(([s, v]) => { if (c.no && c.no.includes(s)) return; add(k + s, (c.c ?? c) + v); }); } };
for (const [k, c] of [['き', 'ky'], ['ぎ', 'gy'], ['に', 'ny'], ['ひ', 'hy'], ['び', 'by'], ['ぴ', 'py'], ['み', 'my'], ['り', 'ry'], ['ぢ', 'dy']]) yo(k, c);
yo('し', { c: 'sh', no: 'ぃ' }, 'sy'); yo('じ', { c: 'j', no: 'ぃ' }, 'zy', 'jy'); yo('ち', { c: 'ch', no: 'ぃ' }, 'ty', 'cy'); yo('て', 'th'); yo('で', 'dh');
for (const [s, v] of [['ぁ', 'a'], ['ぃ', 'i'], ['ぇ', 'e'], ['ぉ', 'o']]) { add('ふ' + s, 'f' + v, 'hw' + v); add('ゔ' + s, 'v' + v); add('つ' + s, 'ts' + v); add('う' + s, ...(s === 'ぃ' || s === 'ぇ' ? ['w' + v] : []), 'wh' + v); add('く' + s, 'q' + v, 'kw' + v); }
add('ふゅ', 'fyu'); add('とぅ', 'twu'); add('どぅ', 'dwu');
const SPLIT = {}; // っ + 次の音
const units = (s, i) => { const L = []; if (i + 1 < s.length && T[s.slice(i, i + 2)]) L.push([2, T[s.slice(i, i + 2)]]); if (T[s[i]]) L.push([1, T[s[i]]]); return L; };
// s の i 文字目から始まる打ち方の候補 [進む文字数, つづり]
const memo = new Map();
function alts(s, i) {
  const key = s + i; let r = memo.get(key); if (r) return r; r = []; const c = s[i];
  if (c === 'ん') { const n = s[i + 1]; if (n && !'あいうえおなにぬねのやゆよゃゅょんぁぃぅぇぉ'.includes(n)) r.push([1, 'n']); r.push([1, 'nn'], [1, 'xn']); }
  else {
    if (c === 'っ' && i + 1 < s.length) for (const [k, L] of units(s, i + 1)) for (const a of L) if (!/^[aiueon-]/.test(a)) { r.push([k + 1, a[0] + a]); if (a.startsWith('ch')) r.push([k + 1, 't' + a]); }
    for (const [k, L] of units(s, i)) for (const a of L) r.push([k, a]);
  }
  memo.set(key, r); return r;
}
export const hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
// よみ s に対して t まで打った時の残りのつづり。打ち終わっていれば ''、打ちまちがいなら null
const rm = new Map();
export function rest(s, t, i = 0) {
  if (i >= s.length) return t ? null : ''; const key = s + '|' + i + '|' + t; if (rm.has(key)) return rm.get(key); let r = null;
  for (const [k, a] of alts(s, i)) {
    if (t.length >= a.length ? t.startsWith(a) : a.startsWith(t)) { const q = t.length >= a.length ? rest(s, t.slice(a.length), i + k) : rest(s, '', i + k); if (q !== null) { r = t.length >= a.length ? q : a.slice(t.length) + q; break; } }
  }
  if (rm.size > 6000) rm.clear(); rm.set(key, r); return r;
}
export const full = s => rest(s, '');
