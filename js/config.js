/* Every number in the game lives here. Change one, reload, and it takes effect. */
(function (root) {
  'use strict';
  var CONFIG = {
    version: '2.0.0',

    price: { lemon: 4, cocoa: 5, pancake: 6, waffle: 9, cream: 3, berry: 3, blue: 4, choc: 4 },   // toppings are added on top
    cost: { lemon: 1, cocoa: 1, pancake: 2, waffle: 3, cream: 1, berry: 1, blue: 1, choc: 1 },
    toppings: ['cream', 'berry', 'blue', 'choc'],       // also the order they are listed in a plate's name
    maxToppings: 2,

    cook: {                                             // seconds on the griddle
      bubbles: 2.5,                                     // pale with bubbles: wait
      golden: 5,                                        // golden: tap now
      window: 5,                                        // how long it stays golden on day 1
      windowPerLevel: 0.5,                              // the golden window shrinks a little each level
      darkFor: 3                                        // darkening edges before it burns
    },
    waffle: { ready: 6, window: 5, darkFor: 3 },        // seconds with the lid closed
    lemonFill: 2.5,                                     // seconds for a glass to pour itself
    cocoaFill: 3,
    plateSlots: 3,
    customerSlots: 4,

    patience: 40,                                       // seconds a customer waits
    patiencePerItem: 12,                                // extra for each item after the first
    patienceFloor: 35,
    wrongFoodHearts: 0.5,                               // hearts (of 3) lost for wrong food
    tipIfPatienceAbove: 0.66,
    tip: 1,
    comboSeconds: 5,
    comboBonus: 1,
    soldOutSeconds: 4,                                  // how long someone stays if it is sold out

    adjust: { afterDays: 2, slower: 1.15, faster: 0.9 },  // quiet difficulty adjustment

    levels: [0, 34, 85, 130, 190, 270],                 // total stars for levels 1 to 6
    stuckSeconds: 8,

    // when each new thing first appears
    unlock: { bin: 2, berry: 2, shop: 3, decorate: 4, supplies: 4, waffle: 5, hints: 6 },  // decorate: opens as day 3 closes
    waffleLevel: 2,                                     // waffles need this level as well as the day

    // customers and length of each day; the last row repeats for every later day
    plan: { 2: [9, 100], 3: [10, 105], 4: [10, 110], 5: [10, 112], 6: [11, 118], 7: [12, 125] },
    twoItemShare: { 2: 0.2, 3: 0.25, 4: 0.3, 5: 0.2, 6: 0.3, 7: 0.35 },
    twoToppingShare: { 4: 0.1, 5: 0.1, 6: 0.15, 7: 0.2 },
    hints: {                                            // from the hints day on, one is picked each morning
      sunny: { extra: 0, favor: null },
      hot: { extra: 1, favor: 'lemon' },
      trip: { extra: 3, favor: 'pancake' },
      chilly: { extra: -1, favor: 'cocoa' }
    },

    // supplies are bought in packs
    pack: 4,
    stockKeys: ['batter', 'cream', 'berry', 'blue', 'choc', 'lemon', 'cocoa'],
    spoils: { berry: 1, blue: 1 },                      // nights fresh fruit lasts without a fridge
    stockCost: { batter: 2, cream: 1, berry: 1, blue: 1, choc: 1, lemon: 1, cocoa: 1 },
    neighborBasket: { batter: 8, cream: 4, lemon: 8 },  // free if she cannot afford supplies

    // the upgrade shop. prices: one per step
    kitchen: {
      spot:  { prices: [110, 240, 380] },               // another griddle spot
      fast:  { prices: [120, 220, 330], speed: 0.14 },  // each step cooks this much faster
      jug:   { prices: [80, 150, 230], fill: 0.6 },     // each step takes this many seconds off a pour
      warm:  { prices: [100, 180, 260], seconds: 2.5 }, // each step: more golden time
      fridge:{ prices: [90, 160, 240], from: 4 },       // each step: fruit lasts one more night
      sofa:  { prices: [80, 150, 240], patience: 0.07 },
      seat:  { prices: [100, 180, 260], patience: 0.06 },
      music: { prices: [70, 130, 200], patience: 0.05 },
      blue:  { prices: [100] },
      choc:  { prices: [130] },
      cocoa: { prices: [150] }
    },
    // Rosy's things. They all stack: one of each kind can be worn together. 0 = only as a set prize.
    pet: {
      fur:     { gold: 0, cocoa: 80, snow: 80, berry: 100, lilac: 100 },
      hat:     { party: 30, chef: 45, wizard: 60, crown: 90, flowers: 0, sunhat: 0 },
      glasses: { round: 35, hearts: 50, stars: 60 },
      bow:     { pink: 25, daisy: 25 },
      back:    { cape: 80, wings: 120 },
      paws:    { socks: 35, boots: 55 },
      bed:     { bed1: 30, bed2: 55, bed3: 90 },
      toy:     { ball: 20, bone: 40, duck: 60 },        // every toy she owns is out to play with
      trick:   { roll: 40, jump: 60, boogie: 80 }       // every trick learned takes its turn
    },
    offers: 3,                                          // kitchen things on sale at a time

    decor: {
      wall:    { rainbow: 100, beach: 100 },
      counter: { rainbow: 75, beach: 75 },
      art:     { rainbow: 40, beach: 40 },
      plant:   { rainbow: 45, beach: 45 },
      lights:  { rainbow: 60, beach: 60 }
    },

    days: {
      1: {
        length: 90,
        customers: [
          { at: 1, who: 'grandma', want: ['lemon'] },
          { at: 10, who: 'boy', want: ['pancake'] },
          { at: 22, who: 'girl', want: ['pancake+cream'] },
          { at: 32, who: 'man', want: ['lemon'] },
          { at: 42, who: 'cat', want: ['pancake'] },
          { at: 53, who: 'banker', want: ['pancake+cream'] },
          { at: 63, who: 'woman', want: ['pancake', 'lemon'] },
          { at: 74, who: 'grandma', want: ['pancake+cream', 'lemon'] }
        ]
      }
    }
  };
  if (typeof module !== 'undefined') module.exports = CONFIG;
  else root.CONFIG = CONFIG;
})(this);
