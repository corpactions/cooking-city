/* Rent, taxes, the city and the rainy-day jar. */
const C = require('../js/config.js'), Career = require('../js/career.js');
const cfg = C.CONFIG || C, bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const save = Career.fresh(); save.day = 40; save.stars = cfg.levels[19] + 1; save.coins = 500;
Object.keys(cfg.challenges).forEach(l => { save.trophies[l] = 1; });
ok(Career.billNews(cfg, save) === 'rent', 'rent first'); Career.startBill(save, 'rent');
ok(Career.billNews(cfg, save) === '', 'one new bill a day');
save.day++; ok(Career.billNews(cfg, save) === 'taxes', 'taxes next day'); Career.startBill(save, 'taxes');
save.day++; ok(Career.billNews(cfg, save) === 'jar', 'jar third'); Career.startBill(save, 'jar');
ok(Career.jarMove(cfg, save, 1) === 10 && save.coins === 490 && save.jarCoins === 10, 'put in');
ok(Career.jarMove(cfg, save, -1) === 10 && save.coins === 500 && save.jarCoins === 0, 'take out');
ok(Career.jarMove(cfg, save, -1) === 0, 'empty jar gives nothing');
let rents = 0, repairs = 0, taxes = 0;
for (let i = 0; i < 45; i++) {
  if (i % 3 === 0) for (let k = 0; k < 3; k++) Career.jarMove(cfg, save, 1);
  const due = Career.rentIn(cfg, save) === 0, brk = Career.breakIn(cfg, save) === 0;
  const sh = Career.shop(cfg, save);
  sh.stats.moneyIn = 300; sh.stats.served = 5;
  const r = Career.close(cfg, save, sh);
  ok(!!r.bills.rent === due, 'rent on its day ' + i);
  ok(!!r.bills.repair === brk, 'repair on its day ' + i);
  ok(r.bills.tax === Math.max(0, Math.floor((r.kept - r.bills.rent) / 10)), 'tax is a tenth ' + i);
  ok(save.coins >= 0 && save.jarCoins >= 0, 'never below zero');
  rents += r.bills.rent ? 1 : 0; repairs += r.bills.repair ? 1 : 0; taxes += r.bills.tax;
}
ok(rents === 9 && repairs === 5, 'how often ' + rents + ' ' + repairs);
ok(save.taxPaid === taxes, 'taxes add up');
save.coins = 3; save.jarCoins = 0;
while (Career.rentIn(cfg, save) !== 0) save.day++;
const sh = Career.shop(cfg, save), r = Career.close(cfg, save, sh);
ok(save.coins === 0 && r.bills.helped > 0, 'a neighbor helps ' + JSON.stringify(r.bills));
console.log({ rents, repairs, taxes, city: Career.built(cfg, save) });
console.log('problems:', bad.length ? bad.slice(0, 8) : 'none');
