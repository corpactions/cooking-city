/* Flyers: what they earn or cost players of three speeds, alone and with Mr. Dill.  node tests/flyer.js */
const Logic = require('../js/logic.js'), Career = require('../js/career.js'), C = require('../js/config.js');
const problems = [];
const say = (ok, what) => { if (!ok) problems.push(what); };
for (const level of [26, 28]) for (const pace of [6, 10, 16]) {
  const out = [];
  for (const [flyer, hired] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const s = { days: 0, people: 0, served: 0, missed: 0, profit: 0, stars: 0 };
    for (let day = 40; day < 140; day++) {
      const save = Career.fresh(); save.day = day; save.stars = C.levels[level - 1]; save.coins = 3000;
      save.up = { spot: 3, irons: 4, plates: 7, taps: 1, cocoa: 2 };
      save.stock = { batter: 90, cream: 40, berry: 40, blue: 40, choc: 40, banana: 40, sprinkle: 40, lemon: 60, cocoa: 60 };
      for (let l = 0; l <= 30; l++) save.trophies[l] = 1;
      const t = Career.today(C, save); if (t.truck || t.challenge || t.party || C.days[day]) continue;
      if (flyer) { say(Career.canFlyer(C, save), 'cannot print on day ' + day); save.flyer = day; }
      if (hired) save.hired = day;
      const shop = Career.shop(C, save);
      say(!!shop.flyers === !!flyer, 'flyers wrong');
      for (let n = 0; n < 24000 && !shop.closed; n++) {
        const held = Object.keys(shop.pouring).filter(i => !shop.helping(+i))[0];
        if (n % pace === 0 || (held !== undefined && shop.cups[+held].fill >= 0.9)) { const h = shop.hint(); if (h) shop.act(h); }
        shop.drain(); shop.tick(0.1);
      }
      say(shop.closed, 'day never closed');
      const r = Career.close(C, save, shop);
      say(!!r.flyers === !!flyer && save.books.length === 1, 'report or books wrong');
      s.days++; s.people += shop.plan.length; s.served += shop.stats.served; s.stars += shop.stats.stars; s.profit += save.books[0].kept;
    }
    out.push(s);
  }
  const per = (s, k) => (s[k] / s.days).toFixed(0);
  console.log(`L${level} tap ${pace / 10}s  ` + out.map((s, i) => ['plain', 'flyers', 'Dill', 'both'][i] + ': ' + per(s, 'served') + '/' + per(s, 'people') + ' coins ' + per(s, 'profit')).join(' | '));
}
console.log('problems:', problems.length ? [...new Set(problems)].slice(0, 8) : 'none');
