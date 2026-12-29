/* Truck days beside home days: the share of people lost, and how often a trip earns a stamp.  node tests/trucklevel.js */
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const { CONFIG, Career, play } = new Function('require', src + 'return { CONFIG, Career, play };')(require);
for (const [label, tap, wrong] of [['quick', 0.7, 0.02], ['middle', 1.2, 0.1], ['slow', 1.8, 0.14]]) {
  for (const L of [19, 24, 28]) {
    const sum = { truck: [0, 0, 0, 0], home: [0, 0, 0, 0] };
    for (let day = 7; day < 400; day++) {
      const save = Career.fresh(); save.stars = CONFIG.levels[L - 1]; save.day = day; save.coins = 3000;
      save.up = { spot: 3, irons: 4, taps: 1, cocoa: 2, plates: 7, fast: 2, warm: 2, jug: 2 };
      save.seen.hints = save.seen.waffle = true; for (let l = 0; l <= 30; l++) save.trophies[l] = 1;
      save.stock = { batter: 90, cream: 40, berry: 40, blue: 40, choc: 40, banana: 40, sprinkle: 40, lemon: 60, cocoa: 60 };
      save.lostShare = sum.home[1] ? [sum.home[2] / sum.home[1]] : [];
      const t = Career.today(CONFIG, save); if (t.challenge || t.party) continue;
      const shop = Career.shop(CONFIG, save); play(shop, tap, wrong);
      const s = sum[t.truck ? 'truck' : 'home'];
      s[0]++; s[1] += shop.plan.length; s[2] += shop.stats.missed; if (shop.stats.missed <= (shop.stampLimit || 0)) s[3]++;
    }
    const f = k => `${k}: ${(sum[k][1] / sum[k][0]).toFixed(1)} people, ${(100 * sum[k][2] / sum[k][1]).toFixed(0)}% lost` + (k === 'truck' ? `, stamp on ${(100 * sum[k][3] / sum[k][0]).toFixed(0)}% of trips` : '');
    console.log(label.padEnd(6), 'L' + L, f('truck'), '|', f('home'));
  }
}
