// one item sold out: they order the rest, pay for it and leave happy
const CONFIG = require('../js/config.js');
const Logic = require('../js/logic.js');
let bad = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const make = (stock, want) => {
  const s = new Logic.Shop(CONFIG, 6, { kit: { level: 6, plates: 3, cookers: 1, cups: 2, irons: 0, cocoas: 1, cocoa: 1, sweets: {}, toppings: ['cream', 'berry'], speed: 1, iron: 1, fill: 0, warm: 0, tip: 0, register: 0, combo: 0, patience: 1 }, stock, customers: [{ at: 0.1, who: 'boy', want }, { at: 500, who: 'girl', want: ['pancake'] }] });
  s.luckyTurn = () => {};
  s.tick(0.2); s.drain();
  return { s, c: () => s.slots.find(Boolean), i: () => s.slots.findIndex(Boolean) };
};
let t = make({ batter: 4, lemon: 0 }, ['pancake', 'lemon']);
ok(t.c() && !t.c().soldOut && !t.c().items[0].out && t.c().items[1].out, 'no oranges: still orders the pancake, juice greyed');
t.s.plates[0] = { base: 'pancake', tops: [] }; const at = t.i(); t.s.tapCustomer(at);
let ev = t.s.drain();
ok(ev.some(e => e.type === 'serve' && e.done && e.partial && e.coins === Math.floor((t.s.platePrice({ base: 'pancake', tops: [] }) + t.s.platePrice({ base: 'lemon', tops: [] })) / 2) && e.tip === 0) && ev.some(e => e.type === 'leave' && e.happy) && t.s.stats.served === 1 && t.s.stats.stars === 0 && t.s.stats.missed === 0, 'one of two sold out: half the order money, no star, they leave happy');
t = make({ batter: 0, lemon: 0 }, ['pancake', 'lemon']);
ok(t.c().soldOut && t.s.stats.soldOut === 1, 'nothing at all: sold out as before');
t = make({ batter: 1, lemon: 4 }, ['pancake', 'pancake']);
t.s.plates[0] = { base: 'pancake', tops: [] }; t.s.stock.batter = 0; t.s.tapCustomer(t.i()); ev = t.s.drain();
ok(ev.some(e => e.type === 'leave' && e.happy) && !t.c(), 'two pancakes, only one possible: leaves happy with one');
t = make({ batter: 4, lemon: 4 }, ['pancake', 'lemon']);
ok(!t.c().items.some(x => x.out), 'all in stock: nothing greyed');
t.s.stock.batter = 0; t.s.tick(0.1);
ok(t.c().items[0].out && !t.c().items[1].out && !t.c().soldOut, 'batter runs out while waiting: pancake greys, juice still wanted');
t.s.stock.batter = 4; t.s.tick(0.1);
ok(!t.c().items[0].out, 'food comes back: un-greys');
t.s.stock.batter = 0; t.s.stock.lemon = 0; t.s.tick(0.1); ev = t.s.drain();
ok(t.c().soldOut && ev.some(e => e.type === 'ranOut'), 'everything runs out while waiting: says sold out');
// the screen the player sent: the waffle is already theirs, then the oranges run out
t = make({ batter: 4, lemon: 4 }, ['pancake', 'lemon']);
t.s.plates[0] = { base: 'pancake', tops: [] }; t.s.tapCustomer(t.i()); t.s.drain();
t.s.stock.lemon = 0; t.s.tick(0.1); ev = t.s.drain();
ok(t.c() && t.c().items[1].out && ev.some(e => e.type === 'ranOut'), 'oranges run out after they have part: sign goes up, they are still there');
const left = t.c().left; t.s.tick(2);
ok(t.c() && t.c().left === left, 'they wait to be seen without getting cross');
t.s.tick(3); t.s.tick(0.1); ev = t.s.drain();
ok(!t.s.slots.some(c => c && c.who === 'boy') && ev.some(e => e.type === 'leave' && e.who === 'boy' && e.happy) && t.s.stats.missed === 0, 'then leave happy');
t = make({ batter: 1, lemon: 4 }, ['pancake']);
t.s.stock.batter = 0; t.s.cookers[0] = { food: 'pancake', time: 999 }; t.s.tick(0.1);
ok(!t.c() || t.c().soldOut, 'a burnt pancake does not count as food');
// the summary is at the end
// the "serve everyone" power meets someone with one item sold out
{
  const m = make({ batter: 4, lemon: 0 }, ['pancake', 'lemon']);
  ok(m.c().items[1].out, 'one item sold out before the magic');
  m.s.magic();
  ok(!m.c(), 'magic serves what it can and they leave, without an error');
}
console.log(bad ? bad + ' failed' : 'sold-out checks pass'); process.exit(bad ? 1 : 0);
