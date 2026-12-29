/* Every rare friend is served once by the computer player: their power must fire and the day must end. */
const CONFIG = require('../js/config.js'), Logic = require('../js/logic.js'), VISITORS = require('../js/visitors.js');
const up = { spot: 3, irons: 4, taps: 1, cocoa: 2, plates: 7, tipjar: 1, register: 1, balloons: 1 };
let bad = 0;
function run(who, extra) {
  const kit = Logic.kit(CONFIG, up, { level: 12 });
  const stock = {}; CONFIG.stockKeys.forEach(k => stock[k] = 200);
  const v = VISITORS.byId[who];
  const want = who === 'mixup' ? ['lemon+blue'] : v.drink ? ['lemon'] : v.want ? Array(v.orders).fill(v.want) : ['pancake+banana', 'cocoa', 'waffle+cream+sprinkle'].slice(0, v.orders);
  let rolls = extra || [];
  const shop = new Logic.Shop(CONFIG, 5, { kit, stock, luck: () => rolls.length ? rolls.shift() : 0.5,
    customers: [{ at: 0.2, who: 'boy', want: ['pancake'] }, { at: 0.4, who, want }] });
  const seen = {};
  for (let t = 0; t < 300 && !shop.closed; t += 0.05) {
    shop.tick(0.05);
    for (const e of shop.drain()) seen[e.type] = (seen[e.type] || 0) + 1;
    const held = Object.keys(shop.pouring)[0];
    if (held !== undefined) { if (shop.cups[+held].fill >= 0.9) shop.act('stop:cup' + held); continue; }
    if (Math.round(t * 20) % 16 === 0) shop.act(shop.hint());
  }
  const ok = shop.closed && shop.stats.missed === 0 && (who === 'unicorn' || v.power === 'magic' || seen.power);
  if (!ok) bad++;
  console.log(who.padEnd(11), ok ? 'ok ' : 'BAD', 'time', shop.t.toFixed(0), 'coins', shop.stats.moneyIn, 'stars', shop.stats.stars, JSON.stringify(seen.power ? { power: 1 } : {}),
    shop.closed ? '' : JSON.stringify({ slots: shop.slots.filter(Boolean), hint: shop.hint(), hand: shop.hand }));
}
VISITORS.list.forEach(v => run(v.id));
run('mixup');
run('unicorn', []);
// luck brings the unicorn (first roll low) and the professor (second band)
for (const [name, rolls] of [['lucky unicorn', [0.001]], ['lucky mixup', [0.015, 0, 0]]]) {
  const shop = new Logic.Shop(CONFIG, 5, { kit: Logic.kit(CONFIG, up, { level: 12 }), luck: () => rolls.length ? rolls.shift() : 0.9,
    customers: [{ at: 0.2, who: 'boy', want: ['pancake'] }] });
  let got = '', left = false;
  for (let t = 0; t < 200 && !shop.closed; t += 0.05) {
    shop.tick(0.05);
    for (const e of shop.drain()) { if (e.type === 'arrive') got = e.who; if (e.type === 'leave' && e.who === 'unicorn') left = shop.t.toFixed(0); }
    const held = Object.keys(shop.pouring)[0];
    if (held !== undefined) { if (shop.cups[+held].fill >= 0.9) shop.act('stop:cup' + held); continue; }
    if (Math.round(t * 20) % 16 === 0) shop.act(shop.hint());
  }
  console.log(name, '->', got, shop.closed ? 'day ended at ' + shop.t.toFixed(0) : 'STUCK', left ? 'she left at ' + left : '');
}
console.log(bad ? bad + ' BAD' : 'all visitors ok');
