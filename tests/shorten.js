/* Level targets from 14 up so an average player reaches level 30 around day 70.   node tests/shorten.js */
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const { CONFIG, Career, play, supplies, shopping } = new Function('require', src + 'return { CONFIG, Career, play, supplies, shopping };')(require);
const old = CONFIG.levels.slice(), by = {};
for (let g = 0; g < 10; g++) {
  const save = Career.fresh();
  for (let d = 0; d < 140 && !save.trophies[30]; d++) {
    Career.neighbor(CONFIG, save);
    const t = Career.today(CONFIG, save); if (t.offer.length) Career.choose(CONFIG, save, t.offer[d % 2]);
    const kit = Career.kit(CONFIG, save); if (!save.dish.id && kit.toppings.length > 1) Career.setDish(CONFIG, save, 'pancake', kit.toppings.slice(0, 2), 'x');
    supplies(save);
    const at = Career.levelOf(CONFIG, save), shop = Career.shop(CONFIG, save);
    play(shop, 1.2, 0.1); save.seen.hints = Career.on(CONFIG, save, 'hints');
    const r = Career.close(CONFIG, save, shop); (by[at] = by[at] || []).push(r.stars); shopping(save, g % 2 ? 'cheap' : 'random');
  }
}
const rate = []; for (let l = 1; l < 30; l++) rate[l] = by[l] ? by[l].reduce((a, b) => a + b, 0) / by[l].length : rate[l - 1];
const per = +process.argv[2] || 2.35, levels = old.slice(0, 13);
for (let l = 13; l < 30; l++) levels.push(Math.round((levels[l - 1] + rate[l] * per) / 5) * 5);
console.log('stars a day', rate.slice(13).map(x => Math.round(x)).join(' '));
console.log('levels', JSON.stringify(levels));
