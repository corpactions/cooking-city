/* Truck days: the rules hold, a computer player can serve them, and level 19 lands where planned. */
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const { CONFIG, Career, play } = new Function('require', src + 'return { CONFIG, Career, play };')(require);
const Logic = require('../js/logic.js');
const problems = [];
const say = (ok, what) => { if (!ok) problems.push(what); };
let days = 0, missed = 0, served = 0, stamps = 0, gifts = 0, chests = 0;
for (const L of [19, 22, 26, 29]) {
  const save = Career.fresh();
  save.stars = CONFIG.levels[L - 1];
  save.up = { spot: 3, irons: 4, taps: 1, cocoa: 2, plates: 7, fast: 2, warm: 2, jug: 2 };
  save.seen.hints = save.seen.waffle = true;
  for (let l = 0; l <= 30; l++) save.trophies[l] = 1;
  for (let day = 7; day < 100; day++) {
    save.day = day;
    const t = Career.today(CONFIG, save);
    if (day % CONFIG.party.every === CONFIG.party.on) say(!t.truck, 'truck on a party day ' + day);
    if (!t.truck) continue;
    say(!t.goal && !t.offer.length && !t.party && !t.special, 'home things on a truck day ' + day);
    const shop = Career.shop(CONFIG, save);
    say(!shop.stock && shop.mixes().join() === 'taco', 'truck kitchen wrong');
    shop.plan.forEach(c => c.want.forEach(w => { const p = Logic.parse(w); say(p.base === 'taco' || p.base === 'soda' || p.base === 'lemonade', 'ordered ' + w); say(Logic.isMenu(w) && ((p.base !== 'soda' && p.base !== 'lemonade') || !p.tops.length), 'odd order ' + w); }));
    play(shop, 1.0, 0.05);
    say(shop.closed, 'day never closed L' + L + ' day ' + day);
    days++; missed += shop.stats.missed; served += shop.stats.served;
    const r = Career.close(CONFIG, save, shop);
    say(!!r.trip, 'no trip on the report');
    if (r.trip.good) stamps++;
    if (r.trip.won) gifts++;
    if (r.trip.chest) chests++;
    save.stars = CONFIG.levels[L - 1];
  }
}
console.log({ days, served, missed, stamps, gifts, chests });
console.log('problems:', problems.length ? [...new Set(problems)].slice(0, 8) : 'none');
