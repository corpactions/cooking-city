/* What do the bills cost a simulated player, and do they ever leave one short?   node tests/billpace.js */
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const { CONFIG, Career, play, supplies, shopping } = new Function('require', src + 'return { CONFIG, Career, play, supplies, shopping };')(require);
for (const [name, react, miss] of [['quick', 0.9, 0.05], ['average', 1.2, 0.1], ['slow', 1.8, 0.15]]) {
  for (const bills of [false, true]) {
    let lv = 0, helped = 0, paid = 0, income = 0, city = [], coins = 0, G = 4;
    for (let g = 0; g < G; g++) {
      const save = Career.fresh(); let full = 0;
      for (let d = 0; d < 110; d++) {
        Career.neighbor(CONFIG, save);
        const news = bills && Career.billNews(CONFIG, save); if (news) Career.startBill(save, news);
        if (save.since.jar) while ((save.jarCoins || 0) < CONFIG.bills.repair && save.coins > 50) Career.jarMove(CONFIG, save, 1);
        const today = Career.today(CONFIG, save);
        if (today.offer.length) Career.choose(CONFIG, save, today.offer[g % 2]);
        if (!today.truck) supplies(save);
        const shop = Career.shop(CONFIG, save); play(shop, react, miss);
        const r = Career.close(CONFIG, save, shop);
        income += r.moneyIn; paid += r.bills.paid; helped += r.bills.helped ? 1 : 0; coins += save.coins;
        if (!full && Career.built(CONFIG, save) === 5) full = r.day;
        while (save.owed) { const o = Career.offer(CONFIG, save); if (!o.length || !Career.takeGift(CONFIG, save, o[0])) break; }
        shopping(save);
      }
      city.push(full); lv += Career.levelOf(CONFIG, save);
    }
    console.log(name, bills ? 'with bills' : 'no bills  ', '| level at day 110:', (lv / G).toFixed(1), '| bills are', (100 * paid / income).toFixed(0) + '% of takings', '| days a neighbor helped', helped, '| coins in hand', Math.round(coins / G / 110), '| city finished on day', city.join(' '));
  }
}
