/* Every number in the game lives here. Change one, reload, and it takes effect. */
(function (root) {
  'use strict';
  var CONFIG = {
    version: 4,   // shown in Settings; raise it, and TEXT.whatsNew, with each release

    price: { lemon: 4, cocoa: 5, pancake: 6, waffle: 9, cream: 3, berry: 3, blue: 4, choc: 4, banana: 4, sprinkle: 5 },   // toppings are added on top
    cost: { lemon: 1, cocoa: 1, pancake: 2, waffle: 3, cream: 1, berry: 1, blue: 1, choc: 1, banana: 1, sprinkle: 1 },
    toppings: ['cream', 'berry', 'blue', 'choc', 'banana', 'sprinkle'],       // also the order they are listed in a plate's name
    maxToppings: 2,

    cook: {                                             // seconds on the griddle
      bubbles: 2.5,                                     // pale with bubbles: wait
      golden: 5,                                        // golden: tap now
      window: 4,                                        // how long it stays golden on day 1
      windowPerLevel: 0.25,                              // the golden window shrinks a little each level
      darkFor: 3                                        // darkening edges before it burns
    },
    waffle: { ready: 6, window: 4, darkFor: 3 },        // seconds with the lid closed
    lemonFill: 2.4,                                     // seconds of holding to fill a glass to the brim
    cocoaFill: 2.6,
    pour: { good: 0.8, over: 1.08 },                    // let go between these; past "over" it spills
    plateSlots: 3,
    customerSlots: 4,

    patiencePerItem: 9,                                // extra for each item after the first
    patienceFloor: 20,
    temper: { patient: 1.3, hurried: 0.75 },   // times the usual patience; who is which: js/crowd.js
    unicorn: { chance: 0.01, fromDay: 4, wait: 1.6, stays: 18 },   // fills every order, then visits a while
  mixup: { chance: 0.01, fromLevel: 3 },                   // (both come by luck from unicorn.fromDay)                   // the professor and his odd orders, just as rare
  visitors: { first: { day: 3, who: 'pirate' }, chance: 0.45, twoFromLevel: 6, two: 0.1, patience: 1.8 },
  threeOrders: { fromLevel: 9, share: 0.12 },
    wrongFoodHearts: 1,                                 // hearts (of 3) lost for wrong food
    tipIfPatienceAbove: 0.66,
    tip: 1,
    // nobody is kept waiting for customers: the next one comes early when the shop is quiet
    hurry: { nobody: 1, one: 3.5 },   // seconds after the shop empties / after the last arrival, if only one is there
    comboSeconds: 5,
    comboBonus: 1,
    soldOutSeconds: 4,                                  // how long someone stays if it is sold out

    adjust: { afterDays: 2, slower: 1.25, faster: 0.88,      // quiet difficulty adjustment: kinder after hard days,
      sharpDays: 4, sharp: 0.78 },                           // quicker after days when nobody left, quicker still after a run of them

    // total stars for levels 1 to 8; each level takes more than the last
    levels: [0, 7, 16, 40, 65, 105, 155, 220, 285, 360, 440, 530],
    stuckSeconds: 8,

    // the level at which each new thing appears
    unlock: { bin: 1, cream: 2, shop: 2, berry: 3, supplies: 3, waffle: 4, decorate: 4, blue: 5, hints: 5, cocoa: 6, choc: 7, banana: 9, sprinkle: 10, goals: 2, special: 3, stickers: 1 },

    // one row for each level: customers in a day, seconds they wait, share who order two things
    plan: {
      1: { count: 8, patience: 35, two: 0 },
      2: { count: 11, patience: 33, two: 0.2 },
      3: { count: 13, patience: 31, two: 0.3 },
      4: { count: 14, patience: 30, two: 0.35 },
      5: { count: 15, patience: 31, two: 0.35 },
      6: { count: 15, patience: 31, two: 0.4 },
      7: { count: 16, patience: 31, two: 0.4 },
      8: { count: 16, patience: 31, two: 0.45 },
      9: { count: 16, patience: 33, two: 0.45 },
      10: { count: 17, patience: 33, two: 0.45 },
      11: { count: 17, patience: 33, two: 0.5 },
      12: { count: 18, patience: 33, two: 0.5 }
    },
    secondsPerCustomer: 8,
    twoToppingShare: { 4: 0.1, 5: 0.1, 6: 0.15, 7: 0.2 },
    hints: {                                            // from the hints day on, one is picked each morning
      sunny: { extra: 0, favor: null },
      hot: { extra: 1, favor: 'lemon' },
      trip: { extra: 3, favor: 'pancake' },
      chilly: { extra: -1, favor: 'cocoa' }
    },

    // supplies are bought in packs
    pack: 4,
    stockKeys: ['batter', 'cream', 'berry', 'blue', 'choc', 'banana', 'sprinkle', 'lemon', 'cocoa'],
    spoils: { berry: 1, blue: 1, banana: 1 },                      // nights fresh fruit lasts without a fridge
    stockCost: { batter: 2, cream: 1, berry: 1, blue: 1, choc: 1, banana: 1, sprinkle: 1, lemon: 1, cocoa: 1 },
    neighborBasket: { batter: 8, cream: 4, lemon: 8 },  // free if she cannot afford supplies

    // the upgrade shop. prices: one per step. at: the level each step is sold from
    kitchen: {
      spot:   { prices: [90, 220, 360], at: [2, 5, 8] },        // another griddle
      irons:  { prices: [100, 200, 280, 340], at: [4, 7, 8, 8] },   // a waffle maker
      taps:   { prices: [160], at: [5] },                       // a second lemonade
      cocoa:  { prices: [150, 220], at: [6, 8] },               // cocoa pots
      plates: { prices: [90, 170], at: [3, 6] },                // another plate
      fast:   { prices: [120, 220, 330], speed: 0.14 },         // each step cooks this much faster
      iron:   { prices: [100, 180, 260], speed: 0.15 },         // each step: waffles cook this much faster
      jug:    { prices: [80, 150, 230], fill: 0.2 },            // each step takes this many seconds off a pour
      warm:   { prices: [100, 180, 260], seconds: 2.5 },        // each step: more golden time
      fridge: { prices: [90, 160, 240], from: 3 },              // each step: fruit lasts one more night
      sofa:   { prices: [80, 150, 240], patience: 0.07 },
      seat:   { prices: [100, 180, 260], patience: 0.06 },
      music:  { prices: [70, 130, 200], patience: 0.05 },
      tipjar: { prices: [110, 220, 340], at: [4, 7, 10], tip: 1 },           // bigger tips
      balloons: { prices: [90, 180], at: [6, 9], seconds: 1.5 },             // longer to make a quick one
      register: { prices: [150, 280, 420], at: [5, 9, 11], coins: 1 },       // more coins from every customer
      clover: { prices: [130, 260], at: [7, 10] },                           // visitors come more often
      jukebox: { prices: [240, 380], at: [9, 11], patience: 0.06 },
      aquarium: { prices: [260, 400], at: [10, 12], patience: 0.06 }
    },
    // Rosy's things. They all stack: one of each kind can be worn together. 0 = only as a set prize.
    pet: {
      fur:     { gold: 0, cocoa: 80, snow: 80, berry: 100, lilac: 100, mint: 160, sky: 160 },
      hat:     { party: 30, chef: 45, wizard: 60, crown: 90, propeller: 100, cowboy: 120, pirate: 140, horn: 170, tiara: 200, flowers: 0, sunhat: 0 },
      glasses: { round: 35, hearts: 50, stars: 60, shades: 90 },
      bow:     { pink: 25, daisy: 25, rainbow: 70, tie: 70 },
      back:    { cape: 80, wings: 120 },
      paws:    { socks: 35, boots: 55 },
      bed:     { bed1: 30, bed2: 55, bed3: 90, bed5: 110, bed4: 140, bed6: 170, bed7: 210, bed8: 260 },
      toy:     { ball: 20, bone: 40, duck: 60, carrot: 60, rope: 80, teddy: 120 },        // every toy she owns is out to play with
      trick:   { roll: 40, jump: 60, boogie: 80, spin: 100, wave: 130 }       // every trick learned takes its turn
    },
    offers: 3,                                          // kitchen things on sale at a time

    decor: {
      wall:    { rainbow: 100, beach: 100, candy: 160, space: 200, jungle: 220 },
      counter: { rainbow: 75, beach: 75, candy: 120, space: 150, jungle: 165 },
      art:     { rainbow: 40, beach: 40, candy: 70, space: 85, jungle: 95 },
      plant:   { rainbow: 45, beach: 45, candy: 80, space: 95, jungle: 105 },
      lights:  { rainbow: 60, beach: 60, candy: 90, space: 110, jungle: 120 }
    },
    themeAt: { candy: 6, space: 8, jungle: 10 },     // the level a new theme goes on sale

    // one small goal each day; the reward is fixed and shown before she starts
    goals: { quick: 4, lemons: 4, pancakes: 6, topped: 4, happy: 0.8, coins: 5, waffles: 3 },
    // every third day is a special one, taken in turn
    specials: ['animals', 'birthday', 'parade', 'rain', 'sweet'],

    // Rosy brings a present after a hard day: this many people left unserved
    gift: { missed: 3 },
    // treasure chests: how often each size turns up, what is inside [at level 0, more per level], and taps to open
    chest: {
      odds: { light: 70, medium: 24, big: 6 },
      coins: { light: [8, 1], medium: [18, 2], big: [45, 4] },
      stars: { light: 0, medium: 2, big: 4 },
      taps: { light: 3, medium: 3, big: 4 },
      // bigger chests also give one bonus: a rare friend's power (all but the unicorn's magic)
      buffs: { medium: ['double', 'cool'],
        big: ['fast', 'freeze', 'double', 'cool', 'toppings', 'fill', 'cook', 'boo', 'stars', 'beam', 'honey', 'colors', 'royal', 'rescue', 'rush', 'jars'] },
      // a chest for serving this many people within this many seconds, nobody leaving hungry between
      streak: { need: 7, secs: 48, fromLevel: 2, perDay: 1 }
    },

    days: {                                             // the very first day is written out
      1: {
        length: 90,
        customers: [
          { at: 1, who: 'grandma', want: ['lemon'] },
          { at: 10, who: 'boy', want: ['pancake'] },
          { at: 22, who: 'girl', want: ['pancake'] },
          { at: 32, who: 'man', want: ['lemon'] },
          { at: 42, who: 'cat', want: ['pancake'] },
          { at: 53, who: 'banker', want: ['pancake'] },
          { at: 63, who: 'woman', want: ['pancake', 'lemon'] },
          { at: 74, who: 'grandma', want: ['pancake', 'lemon'] }
        ]
      }
    }
  };
  if (typeof module !== 'undefined') module.exports = CONFIG;
  else root.CONFIG = CONFIG;
})(this);
