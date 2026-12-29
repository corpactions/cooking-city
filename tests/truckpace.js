/* On which day does each player first ride the truck, and how often do they earn a stamp? */
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const { CONFIG, Career, play, supplies, shopping } = new Function('require', src + 'return { CONFIG, Career, play, supplies, shopping };')(require);
for (const [name, react, miss] of [['quick', 0.9, 0.05], ['average', 1.2, 0.1], ['slow', 1.8, 0.15]]) {
  const first = [], trips = [], good = [], home = [], away = [];
  for (let g = 0; g < 5; g++) {
    const save = Career.fresh(); let f = 0, t = 0, s = 0;
    for (let d = 0; d < 100; d++) {
      Career.neighbor(CONFIG, save);
      const today = Career.today(CONFIG, save);
      if (today.offer.length) Career.choose(CONFIG, save, today.offer[g % 2]);
      if (!today.truck) supplies(save);
      const shop = Career.shop(CONFIG, save);
      play(shop, react, miss);
      const r = Career.close(CONFIG, save, shop);
      (r.trip ? away : home).push(r.levelNow >= 19 ? shop.stats.missed : null);
      if (r.trip) { f = f || r.day; t++; if (r.trip.good) s++; }
      while (save.owed) { const o = Career.offer(CONFIG, save); if (!o.length || !Career.takeGift(CONFIG, save, o[0])) break; }
      shopping(save);
    }
    first.push(f); trips.push(t); good.push(s);
  }
  const avg = a => { const b = a.filter(x => x !== null); return b.length ? +(b.reduce((x, y) => x + y, 0) / b.length).toFixed(1) : '-'; };
  console.log(name, 'first trip day', first.join(' '), '| trips', trips.join(' '), '| stamps', good.join(' '), '| missed a day: home', avg(home), 'truck', avg(away));
}
