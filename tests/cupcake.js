/* A computer player plays level 24 days: cupcakes are ordered, made and served, and nothing gets stuck.  node tests/cupcake.js */
const Logic = require('../js/logic.js'), Career = require('../js/career.js'), C = require('../js/config.js'), MENU = require('../js/menu.js');
const problems = [];
let ordered = 0, served = 0, days = 0;
for (let day = 40; day < 60; day++) {
  const save = Career.fresh(); save.day = day; save.stars = C.levels[23]; save.up = { spot: 2, irons: 2, plates: 4, taps: 1, cocoa: 1 }; save.coins = 3000;
  const kit = Career.kit(C, save);
  if (!kit.cupcake) continue;
  days++;
  const shop = new Logic.Shop(C, day, { kit });
  ordered += shop.plan.reduce((s, c) => s + c.want.filter(w => w.startsWith('cupcake')).length, 0);
  let idle = 0;
  for (let t = 0; t < 12000 && !shop.closed; t++) {
    const h = t % 4 === 0 ? shop.hint() : null;
    if (h) shop.act(h);
    shop.drain().forEach(e => { if (e.type === 'serve' && e.want.startsWith('cupcake')) { served++; if (!(e.coins >= C.price.cupcake)) problems.push('paid ' + e.coins + ' for ' + e.want); } });
    shop.tick(0.1);
  }
  if (!shop.closed) problems.push('day ' + day + ' never closed: ' + shop.hint());
  if (!Number.isFinite(shop.stats.moneyIn) || !Number.isFinite(shop.stats.food)) problems.push('day ' + day + ' money is not a number');
}
console.log('days', days, 'cupcakes ordered', ordered, 'served', served);
if (MENU.list.filter(i => i.startsWith('cupcake')).length !== 12) problems.push('menu');
console.log('problems:', problems.length ? problems.slice(0, 8) : 'none');
