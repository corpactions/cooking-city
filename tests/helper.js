/* Mr. Dill: what he earns for players of three speeds, that hiring never breaks a day, and that nothing is paid unless hired.  node tests/helper.js */
const Logic = require('../js/logic.js'), Career = require('../js/career.js'), C = require('../js/config.js');
const problems = [];
const say = (ok, what) => { if (!ok) problems.push(what); };
for (const level of [18, 22, 26]) for (const pace of [6, 10, 16]) {
  const sum = [null, null];
  for (const hired of [0, 1]) {
    const s = { days: 0, served: 0, profit: 0, helped: 0, coins: 0, stars: 0, won: 0 };
    for (let day = 40; day < 140; day++) {
      const save = Career.fresh(); save.day = day; save.stars = C.levels[level - 1]; save.coins = 3000;
      save.up = { spot: 3, irons: 4, plates: 7, taps: 1, cocoa: 2 };
      save.stock = { batter: 90, cream: 40, berry: 40, blue: 40, choc: 40, banana: 40, sprinkle: 40, lemon: 60, cocoa: 60 };
      for (let l = 0; l <= 30; l++) save.trophies[l] = 1;
      const t = Career.today(C, save); if (t.truck || t.challenge || t.party) continue;
      if (hired) { say(Career.canHire(C, save), 'cannot hire on day ' + day); save.hired = day; }
      const shop = Career.shop(C, save);
      say(!!shop.helper === !!hired, 'helper present wrongly');
      for (let n = 0; n < 20000 && !shop.closed; n++) {
        const held = Object.keys(shop.pouring).filter(i => !shop.helping(+i))[0];
        if (n % pace === 0 || (held !== undefined && shop.cups[+held].fill >= 0.9)) { const h = shop.hint(); if (h) shop.act(h); }
        shop.drain(); shop.tick(0.1);
      }
      say(shop.closed, 'day never closed L' + level + ' day ' + day);
      const before = save.coins, r = Career.close(C, save, shop);
      say(!!r.helper === !!hired, 'pay shown wrongly');
      s.days++; s.served += shop.stats.served; s.profit += shop.stats.moneyIn - shop.stats.food - (hired ? C.helper.pay : 0);
      s.helped += shop.stats.helped; s.coins += shop.stats.helpedCoins; s.stars += shop.stats.stars; if (shop.stats.helpedCoins > C.helper.pay) s.won++;
    }
    sum[hired] = s;
  }
  const [a, b] = sum, per = (s, k) => (s[k] / s.days).toFixed(1);
  console.log(`L${level} tap ${pace / 10}s | served ${per(a, 'served')} -> ${per(b, 'served')} | profit ${per(a, 'profit')} -> ${per(b, 'profit')} | stars ${per(a, 'stars')} -> ${per(b, 'stars')} | he poured ${per(b, 'helped')} worth ${per(b, 'coins')}, worth it on ${Math.round(100 * b.won / b.days)}% of days`);
}
console.log('problems:', problems.length ? [...new Set(problems)].slice(0, 8) : 'none');
