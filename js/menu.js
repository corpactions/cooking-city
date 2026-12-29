/* Everything that can be served. An id is a base followed by what is on it, joined with '+', the
   toppings always in the order of TOPS, so the order the player taps them in never matters. The art is drawn from this
   list too (art/blender/menu_art.py), one picture per id: assets/p_<id with _ for +>.webp */
(function (root) {
  'use strict';
  var SWEETS = ['cream', 'berry', 'blue', 'choc', 'banana', 'sprinkle', 'vanilla', 'pinkice'];
  var TACO = ['beans', 'lettuce', 'tomato', 'cheese'];                 // only on the taco truck
  var TOPS = SWEETS.concat(TACO);
  var list = [];
  function add(base, tops) { list.push([base].concat(TOPS.filter(function (t) { return tops.indexOf(t) >= 0; })).join('+')); }
  function each(base, sets) { sets.forEach(function (s) { add(base, s ? s.split(' ') : []); }); }

  ['pancake', 'waffle'].forEach(function (base) {                      // plain, any one, any two: 37 each
    add(base, []);
    SWEETS.forEach(function (a, i) { add(base, [a]); SWEETS.slice(i + 1).forEach(function (b) { add(base, [a, b]); }); });
  });
  each('muffin', ['', 'cream', 'choc', 'sprinkle', 'berry', 'vanilla', 'pinkice', 'cream sprinkle', 'cream berry', 'cream choc']);
  // cupcakes: a muffin piped with one of three frostings, then perhaps one thing on top
  ['fpink', 'fblue', 'fyellow'].forEach(function (f) {
    ['', '+cherry', '+star', '+candle'].forEach(function (t) { list.push('cupcake+' + f + t); });
  });
  // ice cream: the scoops are the base, so an id starts with vanilla or pinkice
  each('vanilla', ['', 'pinkice', 'choc', 'sprinkle', 'berry', 'banana']);
  each('pinkice', ['', 'choc', 'sprinkle', 'berry', 'banana']);
  each('lemon', ['', 'berry', 'blue', 'banana', 'vanilla', 'pinkice']);          // 'lemon' is the orange juice
  each('cocoa', ['', 'cream', 'choc', 'banana', 'sprinkle', 'vanilla', 'pinkice']);
  each('milk', ['berry', 'blue', 'banana', 'choc', 'berry banana', 'berry blue', 'blue banana', 'choc banana']);   // smoothies

  // tacos: every mix of the four fillings, since each one the player adds on the way needs a picture
  for (var m = 0; m < 16; m++) add('taco', TACO.filter(function (t, i) { return m & (1 << i); }));

  add('soda', []); add('lemonade', []);                             // the truck’s two drinks

  // the big recipes, met one at a time
  var BIG = {
    'pancake+cream+berry+blue': 'berrycloud', 'waffle+cream+choc+banana': 'choconana', 'waffle+cream+berry+pinkice': 'dream',
    'pancake+sprinkle+vanilla+pinkice': 'rainbow', 'waffle+banana+vanilla+pinkice': 'split', 'tower+cream+blue': 'tower'
  };
  Object.keys(BIG).forEach(function (id) { list.push(id); });
  list.push('tower', 'tower+blue', 'tower+cream');                     // the steps of building the tower

  root.MENU = { TOPS: TOPS, list: list, big: BIG };
  if (typeof module !== 'undefined') module.exports = root.MENU;
})(this);
