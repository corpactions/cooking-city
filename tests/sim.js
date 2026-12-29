/* A computer player for the whole run of days: about 1.2 s between taps, 10% wrong taps. It buys
   supplies, then upgrades and decorations when it can.   node tests/sim.js [players] [days] */
const CONFIG = require('../js/config.js');
const Logic = require('../js/logic.js');
const Career = require('../js/career.js');

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const IDS = ['pancakemix', 'wafflemix', 'muffinmix', 'cook0', 'cook1', 'cook2', 'cream', 'berry', 'blue', 'choc', 'banana', 'jug_lemon', 'jug_cocoa', 'jug_milk', 'cup0', 'cup1', 'bin',
  'plate0', 'plate1', 'plate2', 'customer0', 'customer1', 'customer2', 'customer3'];

/* every chest that turns up, by where it came from and its size, and what it held */
const chests = {}, held = { coins: 0 };
const note = (events, shop) => events.forEach(e => { if (e.type !== 'chest') return; if (e.buff) shop.buff(e.buff); const k = e.src + ' ' + e.tier; chests[k] = (chests[k] || 0) + 1; held.coins += e.coins; });

/* A held glass is watched until the line, then let go a moment late (sometimes too late). */
function play(shop, tapEvery, wrong) {
  let wait = 2;
  for (let t = 0; t < 900 && !shop.closed; t += 0.05) {
    shop.tick(0.05);
    if (shop.goal && !shop.goalChest && Career.progress(shop.goal, shop) >= shop.goal.need) { shop.goalChest = true; shop.openChest('goal'); }
    note(shop.drain(), shop);
    const held = Object.keys(shop.pouring)[0];
    if (held !== undefined) {
      if (shop.cups[+held].fill >= 0.82 + rnd() * tapEvery * 0.2) shop.act('stop:cup' + held);
      note(shop.drain(), shop);
      continue;
    }
    wait -= 0.05;
    if (wait > 0) continue;
    wait = tapEvery * (0.7 + rnd() * 0.6);
    let id = rnd() < wrong ? IDS[Math.floor(rnd() * IDS.length)] : shop.hint();
    shop.act(id);
    note(shop.drain(), shop);
  }
}

/* Buys about enough for the day, the way a sensible child might after a few tries. */
function supplies(save) {
  Career.welcome(CONFIG, save);
  Career.neighbor(CONFIG, save);
  if (!Career.on(CONFIG, save, 'supplies')) return;
  const plan = Career.shop(CONFIG, save).plan, need = {};
  plan.forEach(c => c.want.forEach(w => {
    const p = Logic.parse(w);
    const key = Logic.isDrink(w) ? p.base : Logic.isSweet(w) ? null : 'batter';
    if (key) need[key] = (need[key] || 0) + (p.base === 'tower' ? 2 : 1);
    p.tops.forEach(t => need[t] = (need[t] || 0) + 1);
  }));
  for (const key of Career.sells(CONFIG, save))
    while ((save.stock[key] || 0) < (need[key] || 0) + 1 && Career.buy(CONFIG, save, key));
}

const petPool = save => Object.keys(CONFIG.pet).flatMap(s => Object.keys(CONFIG.pet[s]).map(k => Career.petItem(CONFIG, save, s + '.' + k)));
function shopping(save, order) {
  if (!Career.on(CONFIG, save, 'shop')) return [];
  const bought = [], reserve = Career.on(CONFIG, save, 'supplies') ? 70 : 0;
  for (let n = 0; n < 2; n++) {
    let pool = Career.offers(CONFIG, save).concat(petPool(save))
      .filter(it => !it.done && !it.owned && !it.prize && it.price <= save.coins - reserve);
    if (!pool.length) break;
    const it = order === 'cheap' ? pool.sort((a, b) => a.price - b.price)[0] : pool[Math.floor(rnd() * pool.length)];
    if (it.slot ? Career.petBuy(CONFIG, save, it.id) : Career.upgrade(CONFIG, save, it.id)) bought.push(it.id);
  }
  return bought;
}

const players = +process.argv[2] || 100, DAYS = +process.argv[3] || 24;
for (const [label, tap, wrong] of [['young beginner', 1.2, 0.1], ['slow and unsure', 1.8, 0.14], ['quick and careful', 0.7, 0.02]]) {
  const by = {}, reach = {};
  let stuck = 0, neighbors = 0, spilled = 0, days = 0, unicorns = 0;
  for (let g = 0; g < players; g++) {
    const save = Career.fresh();
    let lv = 1;
    for (let d = 0; d < DAYS; d++) {
      if (Career.neighbor(CONFIG, save)) neighbors++;
      supplies(save);
      const at = Career.levelOf(CONFIG, save), shop = Career.shop(CONFIG, save);
      play(shop, tap, wrong);
      if (!shop.closed) stuck++;
      spilled += shop.stats.spilled; days++;
      save.seen.hints = Career.on(CONFIG, save, 'hints');
      const r = Career.close(CONFIG, save, shop);
      const x = by[at] = by[at] || { n: 0, served: 0, total: 0, missed: 0, burnt: 0, secs: 0, stars: 0, sold: 0, coins: 0, buys: 0 };
      x.n++; x.served += shop.stats.served; x.total += r.total; x.missed += shop.stats.missed; x.burnt += shop.stats.burnt;
      x.secs += shop.t; x.stars += r.stars; x.sold += shop.stats.soldOut;
      while (lv < r.levelNow) { lv++; (reach[lv] = reach[lv] || []).push(r.day); }
      x.buys += shopping(save, g % 2 ? 'cheap' : 'random').length;
      x.coins += save.coins;
    }
  }
  console.log(`\n${label} (${players} players, ${DAYS} days)`);
  console.log('  level | served | missed | burnt | sold out | stars | bought | coins | seconds');
  Object.keys(by).forEach(l => { const x = by[l], f = (v, p) => (v / x.n).toFixed(p);
    console.log(`  ${l} | ${f(x.served, 1)}/${f(x.total, 0)} | ${f(x.missed, 1)} | ${f(x.burnt, 2)} | ${f(x.sold, 2)} | ${f(x.stars, 1)} | ${f(x.buys, 2)} | ${f(x.coins, 0)} | ${f(x.secs, 0)}`); });
  console.log('  new level reached on day: ' + Object.keys(reach).map(l => `${l}: ${(reach[l].reduce((a, b) => a + b) / reach[l].length).toFixed(1)} (${Math.round(100 * reach[l].length / players)}%)`).join(', '));
  console.log(`  days that never finished: ${stuck}; neighbor baskets: ${neighbors}; drinks spilled per day: ${(spilled / days).toFixed(2)}`);
  console.log(`  chests per day: ${Object.keys(chests).sort().map(k => `${k} ${(chests[k] / days).toFixed(2)}`).join(", ")}; chest coins per day ${(held.coins / days).toFixed(0)}`);
  Object.keys(chests).forEach(k => delete chests[k]); held.coins = 0;
}
