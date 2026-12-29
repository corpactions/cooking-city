/* Sets the level thresholds so an average player reaches level 30 in about 100 days:
   plays, measures stars a day at each level, and multiplies by the days that level should last.   node tests/pace.js */
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'sim.js'), 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const run = new Function('require', src + 'return { CONFIG, Career, play, supplies, shopping };')(require);
const { CONFIG, Career, play, supplies, shopping } = run;
const DAYS = n => n === 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 2.5 : n <= 16 ? 3.3 : n <= 22 ? 4 : 4.4;   // days spent on level n
for (let round = 0; round < 1; round++) {
  const by = {}, reach = [], tries = {};
  for (let g = 0; g < 8; g++) {
    const save = Career.fresh();
    let got = 0;
    for (let d = 0; d < 260 && !save.trophies[30]; d++) {
      Career.neighbor(CONFIG, save); supplies(save);
      const at = Career.levelOf(CONFIG, save), shop = Career.shop(CONFIG, save);
      play(shop, 1.2, 0.1);
      save.seen.hints = Career.on(CONFIG, save, 'hints');
      const r = Career.close(CONFIG, save, shop);
      (by[at] = by[at] || []).push(r.stars);
      if (r.challenge) { tries[r.challenge.level] = tries[r.challenge.level] || [0, 0]; tries[r.challenge.level][r.challenge.won ? 0 : 1]++; }
      if (!got && r.levelNow >= 30) got = r.day;
      shopping(save, g % 2 ? 'cheap' : 'random');
    }
    reach.push(got);
  }
  console.log('level 30 reached on day', reach.join(' '), ' challenges won/lost', JSON.stringify(tries));
  break;
  const rate = []; for (let l = 1; l < 30; l++) rate[l] = by[l] ? by[l].reduce((a, b) => a + b, 0) / by[l].length : rate[l - 1];
  const levels = [0]; for (let l = 1; l < 30; l++) levels.push(Math.round((levels[l - 1] + rate[l] * DAYS(l)) / 5) * 5);
  levels[1] = CONFIG.levels[1];
  CONFIG.levels.splice(0, 30, ...levels);
  console.log('levels', JSON.stringify(levels));
}
