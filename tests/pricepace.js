/* For each price, what does a day keep? Played by simulated players, on ordinary days and hungry ones.   node tests/pricepace.js */
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const { CONFIG, Career, play, supplies, shopping } = new Function('require', src + 'return { CONFIG, Career, play, supplies, shopping };')(require);
const copy = o => JSON.parse(JSON.stringify(o));
for (const [name, react, miss] of [['quick', 0.9, 0.05], ['average', 1.2, 0.1], ['slow', 1.8, 0.15]]) {
  const sum = {};
  for (let g = 0; g < 8; g++) {
    const save = Career.fresh();
    for (let d = 0; d < 110; d++) {
      Career.neighbor(CONFIG, save);
      const today = Career.today(CONFIG, save);
      if (today.offer.length) Career.choose(CONFIG, save, today.offer[g % 2]);
      if (!save.dish.id) Career.setDish(CONFIG, save, 'pancake', ['cream', 'berry'], 'Test');
      if (!today.truck) supplies(save);
      const info = Career.priceDay(CONFIG, save);
      if (info) {
        const row = sum[info.hungry ? 'hungry' : 'ordinary'] = sum[info.hungry ? 'hungry' : 'ordinary'] || { n: 0, low: [0, 0, 0], normal: [0, 0, 0], high: [0, 0, 0], best: { low: 0, normal: 0, high: 0 } };
        row.n++;
        let top = null;
        for (const pick of ['low', 'normal', 'high']) {
          const s = copy(save); Career.setPrice(s, pick);
          const sh = Career.shop(CONFIG, s); play(sh, react, miss);
          const kept = sh.stats.moneyIn - sh.stats.food;
          row[pick][0] += kept; row[pick][1] += sh.stats.missed; row[pick][2] += sh.priced.sold;
          if (!top || kept > top[1]) top = [pick, kept];
        }
        row.best[top[0]]++;
      }
      const shop = Career.shop(CONFIG, save); play(shop, react, miss); Career.close(CONFIG, save, shop);
      while (save.owed) { const o = Career.offer(CONFIG, save); if (!o.length || !Career.takeGift(CONFIG, save, o[0])) break; }
      shopping(save);
    }
  }
  for (const [kind, r] of Object.entries(sum)) console.log(name, kind, r.n, 'days |', ['low', 'normal', 'high'].map(p => `${p}: keeps ${(r[p][0] / r.n).toFixed(0)} missed ${(r[p][1] / r.n).toFixed(1)} sold ${(r[p][2] / r.n).toFixed(1)}`).join(' | '), '| best', JSON.stringify(r.best));
}
