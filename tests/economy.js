/* Coins earned against the price of everything for sale.   node tests/economy.js */
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const { CONFIG, Career, play, supplies } = new Function('require', src + 'return { CONFIG, Career, play, supplies };')(require);
const sum = a => a.reduce((x, y) => x + y, 0);
const kitchen = sum(Object.values(CONFIG.kitchen).map(k => sum(k.prices)));
const decor = sum(Object.values(CONFIG.decor).map(d => sum(Object.values(d))));
const rosy = sum(Object.values(CONFIG.pet).map(c => sum(Object.values(c))));
console.log('for sale: kitchen', kitchen, '| decorating', decor, '| Rosy', rosy, '| total', kitchen + decor + rosy);
const at = [15, 35, 50, 70, 100], got = {};
for (let g = 0; g < 6; g++) {
  const save = Career.fresh();
  let spent = 0;
  for (let d = 1; d <= 100; d++) {
    Career.neighbor(CONFIG, save); supplies(save);
    const shop = Career.shop(CONFIG, save);
    play(shop, 1.2, 0.1);
    save.seen.hints = Career.on(CONFIG, save, 'hints');
    Career.close(CONFIG, save, shop);
    for (;;) {                                           // buys every kitchen upgrade as soon as the player can
      const next = Object.keys(CONFIG.kitchen).map(k => Career.item(CONFIG, save, 'kitchen.' + k)).filter(i => !i.done && !i.locked).sort((a, b) => a.price - b.price)[0];
      if (!next || !Career.upgrade(CONFIG, save, next.id)) break;
      spent += next.price;
    }
    if (at.includes(d)) (got[d] = got[d] || []).push({ kit: spent, spare: save.coins, level: Career.levelOf(CONFIG, save) });
  }
}
for (const d of at) {
  const avg = k => Math.round(sum(got[d].map(x => x[k])) / got[d].length);
  console.log('day', d, '| level', avg('level'), '| spent on kitchen', avg('kit'), '| left over for looks', avg('spare'));
}
