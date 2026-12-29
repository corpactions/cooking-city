/* The rare visitors and the special days. No screen or sound here. Words are in text.js. */
(function (root) {
  'use strict';
  // at: the level they can first appear. power: what happens when the player serves them. secs: how long it lasts.
  var VISITORS = [
    { id: 'robot', at: 1, power: 'fast', secs: 20, orders: 1 },
    { id: 'turtle', at: 1, power: 'freeze', secs: 20, orders: 1 },
    { id: 'pirate', at: 2, power: 'coins', coins: 30, orders: 2 },
    { id: 'popstar', at: 2, power: 'double', secs: 20, orders: 1 },
    { id: 'snowman', at: 3, power: 'cool', secs: 30, orders: 1 },
    { id: 'fairy', at: 3, power: 'toppings', orders: 1 },
    { id: 'magician', at: 3, power: 'fill', orders: 1 },
    { id: 'dragon', at: 4, power: 'cook', secs: 8, orders: 1 },
    { id: 'ghost', at: 4, power: 'boo', orders: 1 },
    { id: 'astronaut', at: 5, power: 'stars', stars: 3, orders: 1 },
    { id: 'dino', at: 5, power: 'coins', coins: 20, orders: 3, want: 'pancake' },
    { id: 'beekeeper', at: 6, power: 'honey', secs: 30, orders: 1 },
    { id: 'alien', at: 6, power: 'beam', packs: 3, orders: 2 },
    { id: 'painter', at: 7, power: 'colors', secs: 25, orders: 1 },
    { id: 'queen', at: 7, power: 'royal', orders: 3 },
    { id: 'hero', at: 8, power: 'rescue', orders: 1 },
    { id: 'clockman', at: 9, power: 'rush', extra: 3, orders: 1 },
    { id: 'mermaid', at: 10, power: 'jars', packs: 6, orders: 1, drink: true },
    // these live at one of the trips and are only met there
    { id: 'crab', at: 1, power: 'coins', coins: 25, orders: 1, trip: 'beach' },
    { id: 'seal', at: 1, power: 'stars', stars: 3, orders: 1, trip: 'beach' },
    { id: 'parrot', at: 1, power: 'cool', secs: 30, orders: 1, trip: 'beach' },
    { id: 'surfmonkey', at: 1, power: 'fill', orders: 1, trip: 'beach' },
    { id: 'chefpanda', at: 1, power: 'cook', secs: 8, orders: 1, trip: 'night' },
    { id: 'lanternfox', at: 1, power: 'freeze', secs: 20, orders: 1, trip: 'night' },
    { id: 'nightowl', at: 1, power: 'double', secs: 20, orders: 1, trip: 'night' },
    { id: 'moonbunny', at: 1, power: 'fill', orders: 1, trip: 'night' }
  ];
  // these two come by luck, at any turn in the line
  var RARE = ['unicorn', 'mixup'];

  var byId = {};
  VISITORS.forEach(function (v) { byId[v.id] = v; });
  byId.mixup = { id: 'mixup', at: 3, power: 'coins', coins: 25, orders: 1, mix: true };
  byId.unicorn = { id: 'unicorn', at: 1, power: 'magic', orders: 1 };

  var api = { list: VISITORS, byId: byId, all: RARE.concat(VISITORS.map(function (v) { return v.id; })) };
  if (typeof module !== 'undefined') module.exports = api;
  else root.VISITORS = api;
})(this);
