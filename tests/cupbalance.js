/* Do cupcakes make the later levels much harder? The same days, paced players, with and without them.  node tests/cupbalance.js */
const Logic = require('../js/logic.js'), Career = require('../js/career.js'), C = require('../js/config.js');
const share = C.cupcake.share;
for (const level of [21, 24, 28]) for (const pace of [6, 10, 16]) {
  const row = [];
  for (const on of [0, share]) {
    C.cupcake.share = on;
    let served = 0, missed = 0, stars = 0, coins = 0;
    for (let day = 40; day < 100; day++) {
      const save = Career.fresh(); save.day = day; save.stars = C.levels[level - 1]; save.up = { spot: 3, irons: 4, plates: 7, taps: 1, cocoa: 2 }; save.coins = 3000;
      const shop = new Logic.Shop(C, day, { kit: Career.kit(C, save) });
      for (let t = 0; t < 20000 && !shop.closed; t++) {
        if (shop.piping && shop.piping.on) {}
        else if (t % pace === 0) { const h = shop.hint(); if (h) shop.act(h); }
        shop.drain().forEach(e => { if (e.type === 'serve') served++; });
        shop.tick(0.1);
      }
      missed += shop.stats.missed || 0; stars += shop.stats.stars; coins += shop.stats.moneyIn - shop.stats.food;
    }
    row.push(`served ${served} missed ${missed} stars ${stars} profit ${Math.round(coins)}`);
  }
  console.log(`level ${level}, a tap every ${pace / 10}s\n  without ${row[0]}\n  with    ${row[1]}`);
}
