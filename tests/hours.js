/* How long the game lasts: days to level 30 and minutes inside the shop, at a few speeds.   node tests/hours.js */
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const { CONFIG, Career, play, supplies, shopping } = new Function('require', src + 'return { CONFIG, Career, play, supplies, shopping };')(require);
for (const [name, react, miss] of [['quick child', 0.9, 0.05], ['average child', 1.2, 0.1], ['slower child', 1.8, 0.15]]) {
  const days = [], shopMin = [], early = [];
  for (let g = 0; g < 8; g++) {
    const save = Career.fresh();
    let t = 0, d = 0, first = 0, done = 0;
    for (; d < 260 && !done; d++) {
      Career.neighbor(CONFIG, save); supplies(save);
      const shop = Career.shop(CONFIG, save);
      play(shop, react, miss); t += shop.t; if (d < 10) first += shop.t;
      save.seen.hints = Career.on(CONFIG, save, 'hints');
      const r = Career.close(CONFIG, save, shop);
      if (r.levelNow >= 30) done = r.day;
      shopping(save, g % 2 ? 'cheap' : 'random');
    }
    days.push(done || null); shopMin.push(t / 60); early.push(first / 10 / 60);
  }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const got = days.filter(Boolean);
  console.log(name, '| level 30 on day', got.length ? Math.round(avg(got)) : 'never', '(' + got.length + '/8) | shop time', (avg(shopMin) / 60).toFixed(1), 'h | minutes a day, first ten', avg(early).toFixed(1), ', overall', (avg(shopMin) / avg(days.map(x => x || 260))).toFixed(1));
}
