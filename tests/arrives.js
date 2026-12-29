/* What arrives at each level, and roughly which day.   node tests/arrives.js */
global.window = global;
const path = require('path'), root = path.join(__dirname, '..');
const A = require(root + '/js/config.js'), B = require(root + '/js/text.js');
const cfg = A.CONFIG || global.CONFIG || A, text = B.TEXT || global.TEXT || B;
const DAYS = n => n === 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 2.5 : n <= 16 ? 3.3 : n <= 22 ? 4 : 4.4;
let d = 1;
for (let l = 1; l <= 30; l++) {
  console.log(l, 'day', Math.round(d), text.levelGifts[l - 1][1], cfg.challenges[l] ? '[RIVAL]' : '', Object.keys(cfg.bigAt || {}).filter(k => cfg.bigAt[k] === l).join(' '));
  d += DAYS(l);
}
