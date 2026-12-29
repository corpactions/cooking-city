/* Beach and market days beside home days: people lost, coins, and how often a trip earns a stamp.  node tests/tripbalance.js */
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const { CONFIG, Career, play } = new Function('require', src + 'return { CONFIG, Career, play };')(require);
for (const [label, tap, wrong] of [['quick', 0.7, 0.02], ['middle', 1.2, 0.1], ['slow', 1.8, 0.14]]) {
  for (const L of [23, 25, 29]) {
    const sum = {};
    for (let day = 7; day < 900; day++) {
      const save = Career.fresh(); save.stars = CONFIG.levels[L - 1]; save.day = day; save.coins = 3000;
      save.up = { spot: 3, irons: 4, taps: 1, cocoa: 2, plates: 7, fast: 2, warm: 2, jug: 2 };
      save.seen.hints = save.seen.waffle = true; for (let l = 0; l <= 30; l++) save.trophies[l] = 1;
      save.stock = { batter: 90, cream: 40, berry: 40, blue: 40, choc: 40, banana: 40, sprinkle: 40, lemon: 60, cocoa: 60 };
      save.been = { beach: 2, night: 2 };
      const home = sum.home; save.lostShare = home ? [home.lost / home.people] : [];
      const t = Career.today(CONFIG, save); if (t.challenge || t.party) continue;
      let kind = t.trip || 'home';
      if (t.trip) { const want = ['truck', 'beach', 'night'].filter(k => L >= CONFIG.unlock[k]); kind = want[Math.floor(day / 4) % want.length];
        save.tripAt = { truck: 9, beach: 9, night: 9 }; save.tripAt[kind] = 1; }
      const shop = Career.shop(CONFIG, save); play(shop, tap, wrong);
      const s = sum[kind] || (sum[kind] = { days: 0, people: 0, lost: 0, coins: 0, stamp: 0, open: 0 });
      s.days++; s.people += shop.plan.length; s.lost += shop.stats.missed; s.coins += shop.stats.moneyIn;
      if (shop.stats.missed <= (shop.stampLimit || 0)) s.stamp++;
      if (!shop.closed) s.open++;
    }
    console.log(label.padEnd(6), 'L' + L, Object.keys(sum).map(k => { const s = sum[k];
      return `${k}: ${(100 * s.lost / s.people).toFixed(0)}% lost, ${Math.round(s.coins / s.days)}c` + (k === 'home' ? '' : `, stamp ${(100 * s.stamp / s.days).toFixed(0)}%`) + (s.open ? `, NEVER CLOSED ${s.open}/${s.days}` : ''); }).join(' | '));
  }
}
