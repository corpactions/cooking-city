const cp = require('child_process'), fs = require('fs');
const load = src => { const w = {}, m = { exports: {} }; new Function('window', 'module', 'exports', 'self', src + '\nif (typeof TEXT !== "undefined") window.TEXT = window.TEXT || TEXT;')(w, m, m.exports, w); return w.TEXT || m.exports.TEXT || m.exports; };
const flat = (o, p, out) => { for (const k in o) { const v = o[k], q = p ? p + '.' + k : k; if (typeof v === 'string') out.push([q, v]); else if (v && typeof v === 'object') flat(v, q, out); } return out; };
const now = flat(load(fs.readFileSync('js/text.js', 'utf8')), '', []);
const old = new Set(flat(load(cp.execSync('git show HEAD:js/text.js', { maxBuffer: 1e8 }).toString()), '', []).map(x => x[1]));
const fresh = now.filter(x => !old.has(x[1])), all = now;
fs.writeFileSync('tests/v14_text.txt', 'NEW OR CHANGED IN VERSION 14 (' + fresh.length + ' lines)\n\n' + fresh.map(x => x[1]).join('\n') + '\n\n\nEVERY LINE IN THE STORY GAME (' + all.length + ' lines)\n\n' + all.map(x => x[1]).join('\n') + '\n');
console.log(fresh.length, all.length);
