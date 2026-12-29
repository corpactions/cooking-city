/* The price of the player's dish: what it does to the day. */
const C = require('../js/config.js'), Career = require('../js/career.js'), Logic = require('../js/logic.js');
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const cfg = C.CONFIG || C;
function saveAt(level, day) {
  const s = Career.fresh(); s.day = day; s.stars = cfg.levels[level - 1] + 1;
  Object.keys(cfg.challenges).forEach(l => { if (+l <= level) s.trophies[l] = 1; });
  s.dish = { id: 'pancake+cream+berry', name: 'Test Stack' }; cfg.stockKeys.forEach(k => s.stock[k] = 99);
  return s;
}
let seen = 0, hungryDays = 0;
for (let day = 40; day < 100; day++) {
  const s = saveAt(24, day), info = Career.priceDay(cfg, s);
  if (!info) continue;
  seen++; hungryDays += info.hungry ? 1 : 0;
  const n = {}, dishes = {};
  for (const pick of ['low', 'normal', 'high']) {
    Career.setPrice(s, pick);
    const sh = Career.shop(cfg, s);
    n[pick] = sh.plan.length;
    dishes[pick] = sh.plan.filter(c => c.want.includes(s.dish.id) && c.dishAt !== undefined).length;
    ok(dishes[pick] === info.choices[pick].want || (pick === 'low' && dishes[pick] >= 6), day + ' ' + pick + ' wants ' + dishes[pick]);
    ok(sh.priced && sh.priced.step === info.choices[pick].step, day + ' step');
    ok(sh.plan.every((c, i) => !i || c.at >= sh.plan[i - 1].at), day + ' order of arrival');
  }
  ok(n.low === n.normal + 2, day + ' low brings two more ' + JSON.stringify(n));
  ok(n.high === n.normal - (info.hungry ? 0 : 2), day + ' high count ' + JSON.stringify(n));
}
ok(!Career.priceDay(cfg, saveAt(23, 50)), 'not before level 24');
console.log({ pricedDays: seen, hungryDays });
console.log('problems:', bad.length ? bad.slice(0, 8) : 'none');
