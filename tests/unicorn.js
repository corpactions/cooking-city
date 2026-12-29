// The unicorn fills every order, pays out, uses no stock, and turns up about as often as set.
const C = require('../js/config.js'), L = require('../js/logic.js');
const want = ['pancake+cream', 'lemon'];
const plan = [{ at: 0, who: 'boy', want: ['pancake'] }, { at: 0.5, who: 'girl', want: want }, { at: 1, who: 'man', want: ['lemon'] }];
let n = 0;
const shop = new L.Shop(C, 4, { customers: plan, stock: { batter: 5, cream: 5, lemon: 5 }, luck: () => (++n === 3 ? 0 : 1) });
const seen = [];
for (let i = 0; i < 500; i++) { shop.tick(0.1); seen.push(...shop.drain()); }
const serves = seen.filter(e => e.type === 'serve');
console.log('served', shop.stats.served, 'stars', shop.stats.stars, 'coins', shop.stats.moneyIn, 'items', serves.length,
  'stock', JSON.stringify(shop.stock), 'left', shop.slots.filter(Boolean).length, 'closed', shop.closed);
let days = 0; for (let d = 0; d < 100000; d++) if (Array.from({ length: 14 }, Math.random).some(r => r < C.unicorn.chance)) days++;
console.log('a day with 14 customers has a unicorn about 1 time in', (100000 / days).toFixed(1));
