/* Many days with picked cards, party orders and the player's own dish: nothing breaks or gets stuck, and the numbers are sane.
   node tests/v8.js [players] [days] */
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/sim.js', 'utf8').split('const players = ')[0].replace(/require\('\.\.\//g, "require('../");
const { CONFIG, Career, play, supplies, shopping } = new Function('require', src + 'return { CONFIG, Career, play, supplies, shopping };')(require);
const Logic = require('../js/logic.js'), MENU = require('../js/menu.js');
const P = +process.argv[2] || 6, DAYS = +process.argv[3] || 100;
const bad = [];
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const [name, react, miss] of [['quick', 0.9, 0.05], ['average', 1.2, 0.1], ['slow', 1.8, 0.15]]) {
  const n = { parties: 0, won: 0, days: 0, picks: {}, dish: 0, stars: 0, reach: [], lost: {}, shopSecs: 0, gift: {} };
  for (let g = 0; g < P; g++) {
    const save = Career.fresh();
    let done = 0;
    for (let d = 0; d < DAYS; d++) {
      Career.neighbor(CONFIG, save);
      const t = Career.today(CONFIG, save);
      if (t.offer.length) {
        if (t.offer.length !== 2 || t.offer[0] === t.offer[1] || !t.offer.every(Boolean)) bad.push('offer ' + t.offer);
        const id = t.offer[Math.floor(rnd() * 2)];
        if (!Career.choose(CONFIG, save, id)) bad.push('could not choose ' + id);
        if (Career.choose(CONFIG, save, t.offer.find(x => x !== id))) bad.push('chose twice');
        n.picks[id] = (n.picks[id] || 0) + 1;
      }
      const kit = Career.kit(CONFIG, save);
      if (Career.on(CONFIG, save, 'dish') && !save.dish.id && kit.toppings.length > 1)
        if (!Career.setDish(CONFIG, save, 'pancake', [kit.toppings[1], kit.toppings[0]], 'Test Stack')) bad.push('dish refused');
      supplies(save);
      const shop = Career.shop(CONFIG, save), today = Career.today(CONFIG, save);
      const host = shop.plan.filter(c => c.party);
      if (today.party && (host.length !== 1 || host[0].want.length !== today.party)) bad.push(`day ${save.day}: party ${today.party} has ${host.length} host`);
      for (const c of (shop.trip === 'beach' || shop.trip === 'night' ? [] : shop.plan)) for (const w of c.want) if (MENU.list.indexOf(w) < 0) bad.push('not on the menu: ' + w);
      try { play(shop, react, miss); } catch (e) { bad.push(`day ${save.day} ${name}: ${e.stack.split('\n').slice(0, 3).join(' ')}`); break; }
      if (!shop.closed) bad.push(`day ${save.day} ${name}: never closed (${today.picked} party ${today.party})`);
      if (today.party) { n.parties++; n.won += shop.stats.parties; }
      if (save.dish.id) n.dish += shop.made[save.dish.id] || 0;
      n.shopSecs += shop.t; n.days++;
      save.seen.hints = Career.on(CONFIG, save, 'hints');
      const r = Career.close(CONFIG, save, shop);
      n.stars += r.recipes.length;
      while (save.owed) { const o = Career.offer(CONFIG, save); if (!o.length || !Career.takeGift(CONFIG, save, o[Math.floor(rnd() * o.length)])) { bad.push('present stuck'); break; } const k = 12 - Career.giftsLeft(CONFIG, save); (n.gift[k] = n.gift[k] || []).push(r.day); }
      if (r.challenge && !r.challenge.won) n.lost[r.challenge.level] = (n.lost[r.challenge.level] || 0) + 1;
      if (!(save.coins >= 0) || !(save.stars >= 0)) bad.push(`day ${r.day}: coins ${save.coins} stars ${save.stars}`);
      if (!done && r.levelNow >= 30) done = r.day;
      if (save.trophies[30]) break;
      shopping(save, g % 2 ? 'cheap' : 'random');
      if (Career.migrate(JSON.parse(JSON.stringify(save))).day !== save.day) bad.push('save did not survive reload');
    }
    n.reach.push(done || '-');
  }
  console.log(name, '| level 30 on day', n.reach.join(' '), '| parties won', n.won + '/' + n.parties, '| dish served', n.dish, '| recipe stars', n.stars,
    '| challenges lost', JSON.stringify(n.lost), '| minutes a day', (n.shopSecs / n.days / 60).toFixed(1));
  console.log('   picks', JSON.stringify(n.picks));
  console.log('   present number: typical day', Object.keys(n.gift).map(k => k + ':' + n.gift[k].sort((a, b) => a - b)[Math.floor(n.gift[k].length / 2)] + '(' + n.gift[k].length + ')').join(' '));
}
console.log('problems:', bad.length ? [...new Set(bad)].slice(0, 15) : 'none');
