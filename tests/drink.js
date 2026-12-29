// cups, toppings that bounce, smoothies, towers and the bin
const assert = require('assert'), C = require('../js/config.js'), L = require('../js/logic.js'), K = require('../js/career.js');
const full = { batter: 9, lemon: 9, cocoa: 9, cream: 9, berry: 9, blue: 9, choc: 9, banana: 9, sprinkle: 9 };
function shop(want) {
  const sh = new L.Shop(C, 40, { kit: K.kit(C, Object.assign(K.fresh(), { stars: 2000, up: { cocoa: 1, plates: 3, spot: 2, irons: 1 } })), stock: Object.assign({}, full), customers: [{ at: 0.1, who: 'boy', want }, { at: 900, who: 'girl', want: ['pancake'] }] });
  sh.luckyTurn = () => {};
  sh.tick(0.2); sh.drain();
  return sh;
}
const types = sh => sh.drain().map(e => e.type);
const cup = kind => ({ kind, fill: 0.9, tops: [], blend: 0 });

let sh = shop(['lemon']);                       // nobody wants berry juice: the berry bounces off, free
sh.cups[0] = cup('lemon'); sh.act('cup0'); sh.drain(); sh.act('choc');
assert(types(sh).includes('bounce')); assert.deepStrictEqual(sh.cups[0].tops, []); assert.strictEqual(sh.stock.choc, 9);
sh.act('bin'); assert.strictEqual(sh.cups[0], null, 'cup not emptied');

sh = shop(['pancake+berry']);                   // the same with plates
sh.plates[0] = { base: 'pancake', tops: [] }; sh.act('choc');
assert(types(sh).includes('bounce')); assert.strictEqual(sh.stock.choc, 9);
sh.act('berry'); assert.deepStrictEqual(sh.plates[0].tops, ['berry']); assert.strictEqual(sh.stock.berry, 8);

sh = shop(['milk+berry']);                      // a smoothie blends, then can be served
sh.cups[0] = cup('milk'); sh.act('berry');
assert(types(sh).includes('blendStart')); assert(!sh.isFull(0), 'ready while still blending');
for (let i = 0; i < 40; i++) sh.tick(0.1);
assert(sh.isFull(0)); sh.drain(); sh.act('cup0'); sh.act('customer' + sh.slots.findIndex(Boolean));
assert(types(sh).includes('serve'), 'smoothie not served');

sh = shop(['tower+cream']);                     // two plain pancakes stack when a tower is ordered
sh.plates[0] = { base: 'pancake', tops: [] }; sh.plates[1] = { base: 'pancake', tops: [] };
sh.act('plate0'); sh.act('plate1');
assert(types(sh).includes('stack')); assert.strictEqual(sh.plates[1].base, 'tower'); assert.strictEqual(sh.plates[0], null);
sh.act('cream'); assert.deepStrictEqual(sh.plates[1].tops, ['cream']);

sh = shop(['pancake']);                         // no tower ordered: nothing stacks
sh.plates[0] = { base: 'pancake', tops: [] }; sh.plates[1] = { base: 'pancake', tops: [] };
sh.act('plate0'); sh.act('plate1'); assert(!types(sh).includes('stack')); assert.strictEqual(sh.plates[0].base, 'pancake');
console.log('cup, topping and tower checks pass');
