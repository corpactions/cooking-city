/* Every number in the game lives here. Change one, reload, and it takes effect. */
(function (root) {
  'use strict';
  var CONFIG = {
    version: 15,   // shown in Settings; raise it, and TEXT.whatsNew, with each release

    price: { lemonade: 4, soda: 4, lemon: 4, cocoa: 5, pancake: 6, waffle: 9, cream: 3, berry: 3, blue: 4, choc: 4, banana: 4, sprinkle: 5, vanilla: 8, pinkice: 8, taco: 9, beans: 4, lettuce: 3, tomato: 3, cheese: 4, muffin: 9, milk: 8, tower: 14, melt: 0, cupcake: 14, fpink: 0, fblue: 0, fyellow: 0, cherry: 0, star: 0, candle: 0 },   // toppings are added on top
    cost: { lemonade: 1, soda: 1, lemon: 1, cocoa: 1, pancake: 2, waffle: 3, cream: 1, berry: 1, blue: 1, choc: 1, banana: 1, sprinkle: 1, vanilla: 2, pinkice: 2, taco: 3, beans: 1, lettuce: 1, tomato: 1, cheese: 1, muffin: 2, milk: 2, tower: 4, melt: 2, cupcake: 3, fpink: 0, fblue: 0, fyellow: 0, cherry: 0, star: 0, candle: 0 },
    toppings: ['cream', 'berry', 'blue', 'choc', 'banana', 'sprinkle', 'vanilla', 'pinkice', 'beans', 'lettuce', 'tomato', 'cheese'],   // the order of menu.js TOPS
    // the big recipes, one new one at a time: the level each is first ordered at, what it adds to the price, and how often
    bigAt: { berrycloud: 14, choconana: 15, dream: 16, rainbow: 19, split: 24, tower: 26 },
    bigBonus: 4, bigShare: 0.14,
    fancyDrinks: { from: 6, share: 0.3 },               // orange juice or cocoa with something in it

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
    patienceFloor: 15,
    temper: { patient: 1.3, hurried: 0.75 },   // times the usual patience; who is which: js/crowd.js
    unicorn: { chance: 0.004, fromDay: 4, wait: 1.6, stays: 18 },   // fills every order, then visits a while
  mixup: { chance: 0.004, fromLevel: 3 },                   // (both come by luck from unicorn.fromDay)                   // the professor and his odd orders, just as rare
  visitors: { first: { day: 3, who: 'pirate' }, chance: 0.2, twoFromLevel: 6, two: 0.03, patience: 1.8, drought: 7 },   // drought: days without a rare friend before one is sure to come
  threeOrders: { fromLevel: 9, share: 0.12, more: 0.01, moreFrom: 12 },   // three things, more often near the top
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

    // total stars for each level; each level takes more than the last
    levels: [0, 14, 35, 60, 90, 130, 170, 210, 255, 300, 355, 410,
      470, 515, 560, 600, 640, 685, 735, 785, 835, 885, 935, 980, 1030, 1085, 1140, 1185, 1235, 1280],
    stuckSeconds: 8,

    // the level at which each new thing appears
    unlock: { bin: 1, cream: 2, shop: 2, berry: 3, supplies: 3, waffle: 4, decorate: 4, blue: 5, hints: 5, cocoa: 6, choc: 7, banana: 9, sprinkle: 10, vanilla: 13, pinkice: 13, goals: 2, special: 3, stickers: 1, pick: 11, party: 14, dish: 16, truck: 19, cupcake: 21, helper: 18, chart: 9, flyers: 26, price: 24, beach: 21, night: 23, rent: 12, taxes: 15, jar: 20 },
    fromDay: { goals: 5 },          // day 4 already brings the shop and whipped cream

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
      12: { count: 18, patience: 33, two: 0.5 },
      // the long climb: busier, quicker to lose patience. Level 30 asks for quick hands and a well-kitted shop.
      13: { count: 19, patience: 32, two: .52, gap: 7.8 },
      14: { count: 19, patience: 31, two: .53, gap: 7.7 },
      15: { count: 20, patience: 31, two: .55, gap: 7.5 },
      16: { count: 20, patience: 30, two: .57, gap: 7.4 },
      17: { count: 21, patience: 29, two: .59, gap: 7.2 },
      18: { count: 22, patience: 29, two: .61, gap: 7.0 },
      19: { count: 22, patience: 28, two: .63, gap: 6.8 },
      20: { count: 23, patience: 27, two: .65, gap: 6.6 },
      21: { count: 24, patience: 26, two: .67, gap: 6.5 },
      22: { count: 24, patience: 25, two: .69, gap: 6.3 },
      23: { count: 25, patience: 24, two: .72, gap: 6.1 },
      24: { count: 26, patience: 24, two: .74, gap: 5.9 },
      25: { count: 26, patience: 23, two: .76, gap: 5.7 },
      26: { count: 27, patience: 22, two: .78, gap: 5.4 },
      27: { count: 28, patience: 21, two: .81, gap: 5.2 },
      28: { count: 29, patience: 20, two: .83, gap: 5.0 },
      29: { count: 29, patience: 19, two: .86, gap: 4.8 },
      30: { count: 30, patience: 18, two: .88, gap: 4.6 }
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
    neighborBasket: { batter: 8, cream: 4, lemon: 8 },  // free if the player cannot afford supplies

    // the upgrade shop. prices: one per step. at: the level each step is sold from
    kitchen: {
      spot:   { prices: [90, 220, 360], at: [2, 5, 8] },        // another griddle
      irons:  { prices: [100, 200, 280, 340], at: [4, 7, 8, 8] },   // a waffle maker
      taps:   { prices: [160], at: [5] },                       // a second lemonade
      cocoa:  { prices: [150, 220], at: [6, 8] },               // cocoa pots
      plates: { prices: [90, 170, 300, 360, 460, 600, 750], at: [3, 6, 13, 16, 19, 22, 25] },   // another plate, up to ten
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
      aquarium: { prices: [260, 400], at: [10, 12], patience: 0.06 },
      piggy: { prices: [300, 480], at: [13, 19], coins: 1 },
      cookbook: { prices: [280, 440], at: [14, 20], patience: 0.06 },
      goldbell: { prices: [340, 520], at: [15, 21], tip: 1 },
      eggtimer: { prices: [320, 480], at: [16, 22], seconds: 1.5 },          // food stays golden longer
      mixer: { prices: [390, 600], at: [18, 24], speed: 0.09 },              // pancakes and waffles cook faster
      juicer: { prices: [380, 570], at: [19, 25], fill: 0.12 },              // quicker pours
      popper: { prices: [360, 540], at: [23, 27], seconds: 1 },              // longer to make a quick one
      trophy: { prices: [800, 1400], at: [26, 30], coins: 2 }
    },
    // Rosy's things. They all stack: one of each kind can be worn together. 0 = only as a set prize.
    pet: {
      fur:     { gold: 0, cocoa: 80, snow: 80, berry: 100, lilac: 100, mint: 160, sky: 160, peach: 250, teal: 320, cherry: 420, midnight: 500, galaxy: 0 },
      hat:     { party: 30, chef: 45, wizard: 60, crown: 90, propeller: 100, cowboy: 120, pirate: 140, horn: 170, tiara: 200, headphones: 240, frog: 320, halo: 600, cupcake: 0, taco: 0, surf: 0, lantern: 0, flowers: 0, sunhat: 0, winter: 0, strawberry: 0, viking: 0, bunny: 0, galaxy: 0, phoenix: 0 },
      glasses: { round: 35, hearts: 50, stars: 60, shades: 90, flower: 180, pixel: 300, goggles: 0, diamond: 0, firework: 0 },
      bow:     { pink: 25, daisy: 25, rainbow: 70, tie: 70, bee: 150, clover: 200, moon: 260, comet: 0 },
      back:    { cape: 80, wings: 120, dragon: 0, partycape: 0 },
      apron:   { cook: 0 },
      paws:    { socks: 35, boots: 55 },
      bed:     { bed1: 30, bed2: 55, bed3: 90, bed5: 110, bed4: 140, bed6: 170, bed7: 210, bed8: 260, bed_pancake: 0, bed_teacup: 0 },
      toy:     { ball: 20, bone: 40, duck: 60, carrot: 60, rope: 80, teddy: 120, waffle: 0, penguin: 0 },        // every toy the player owns is out to play with
      trick:   { roll: 40, jump: 60, boogie: 80, spin: 100, wave: 130 }       // every trick learned takes its turn
    },
    // never for sale: only a Secret chest from beating a rival holds one
    secrets: ['hat.galaxy', 'hat.phoenix', 'glasses.diamond', 'bow.comet', 'back.dragon', 'fur.galaxy'],
    // how rare a thing for sale looks: up to this many coins it is common, then rare, and above that ultra rare
    rarity: { common: 90, rare: 200 },
    offers: 6,                                          // kitchen things on sale at a time: two shelves of three

    decor: {
      wall:    { rainbow: 100, beach: 100, candy: 160, space: 200, jungle: 220, winter: 320, ocean: 360, farm: 400, castle: 480, sakura: 560 },
      counter: { rainbow: 75, beach: 75, candy: 120, space: 150, jungle: 165, winter: 240, ocean: 270, farm: 300, castle: 360, sakura: 420 },
      art:     { rainbow: 40, beach: 40, candy: 70, space: 85, jungle: 95, winter: 130, ocean: 145, farm: 160, castle: 190, sakura: 220 },
      plant:   { rainbow: 45, beach: 45, candy: 80, space: 95, jungle: 105, winter: 150, ocean: 165, farm: 180, castle: 220, sakura: 260 },
      lights:  { rainbow: 60, beach: 60, candy: 90, space: 110, jungle: 120, winter: 170, ocean: 190, farm: 210, castle: 250, sakura: 290 }
    },
    themeAt: { candy: 6, space: 8, jungle: 10, winter: 13, ocean: 16, farm: 19, castle: 22, sakura: 25, stand: 11, fair: 21 },     // the level a new theme goes on sale

    // one small goal each day; the reward is fixed and shown before the player starts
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
      taps: { light: 3, medium: 3, big: 4, secret: 5 },
      // bigger chests also give one bonus: a rare friend's power (all but the unicorn's magic)
      buffs: { medium: ['double', 'cool'],
        big: ['fast', 'freeze', 'double', 'cool', 'toppings', 'fill', 'cook', 'boo', 'stars', 'beam', 'honey', 'colors', 'royal', 'rescue', 'rush', 'jars'] },
      // a chest for serving this many people within this many seconds, nobody leaving hungry between
      streak: { need: 7, secs: 48, fromLevel: 2, perDay: 1 }
    },

    // the Sweets counter: a new food at levels 15, 20 and 25
    helper: { pay: 60, rest: 1.2, slow: 0.8 },   // Mr. Dill: his pay for a day, seconds between pours, how fast he pours
    flyer: { cost: 60, extra: 5 },        // coins to print them, and how many more people come that day
    cupcake: { share: 0.12, swirl: 1.2 },   // how many orders are cupcakes once the player has them; seconds to pipe the swirl
    sweets: { from: { ice: 13, muffin: 18, smoothie: 23 }, share: 0.22, melt: 18, bake: 6, hold: 16, blendSecs: 1.6 },
    // "Pick your day": two of these are offered in the morning, and the player chooses before buying food. Each gives and takes.
    pick: {
      busy: { extra: 4, pay: 1 },                     // more people, each pays one more
      calm: { count: 0.75, patience: 1.35 },          // fewer people, who wait longer
      juice: { drinks: 0.75, drinkPay: 2 },
      toppings: { some: 0.97, two: 0.8, topPay: 1 },
      friend: { visitor: true },
      chest: { streak: 3 },                           // the streak chest needs this many fewer
      waffles: { waffleShare: 0.85, wafflePay: 2, needs: 'waffle' },
      treats: { sweetShare: 0.55, sweetPay: 2, needs: 'sweets' }
    },
    // a party order: one host with a long list, every few days. Paid item by item; all of it wins a chest.
    party: { every: 5, on: 3, items: 6, moreEvery: 4, most: 9, fewer: 3, base: 45, per: 16 },
    // the taco truck: its own short menu, every few days, never on a party day. A trip with few people lost earns a stamp.
    trips: { beach: { gift: 'hat.surf', patience: 1.25, pay: 3, spare: 0.06 }, night: { gift: 'hat.lantern', patience: 1.35, pay: 4, spare: 0.1 } },
    truck: { every: 4, on: 1, places: ['beach', 'fair', 'park'], toppings: ['beans', 'lettuce', 'tomato', 'cheese'],
      share: { none: 0.15, one: 0.3, two: 0.35, all: 0.2 }, fewer: 0, lost: 3, cap: 0.75, stamps: 3, gift: 'hat.taco' },   // a stamp: lose no more than on a usual day at home

    // the player's own dish: a couple of people a day ask for it by name; every recipe earns stars the more the player makes it
    // the price the player picks for the player's dish: coins added to it, and how many people come wanting it.
    // `hungry` is the number on a party or special day, when people mind the price less
    pricing: { low: { step: -3, want: 6 }, normal: { step: 0, want: 4 }, high: { step: 5, want: 2, hungry: 4 } },
    // the bills Mr. Banker teaches. Coins never go below zero: a neighbor helps with what the player cannot pay
    bills: { rent: 100, every: 5, taxOf: 10, cityEvery: 400, city: ['lights', 'park', 'library', 'fountain', 'skyline'],
             repair: 60, breakEvery: 9, jarStep: 10, jarStars: 5, broken: ['fridge', 'oven', 'pipe', 'bell'] },
    dish: { asks: 2, extra: 3, stars: [6, 14, 28], coins: [10, 20, 30] },

    // presents, never for sale: three are offered, one of each kind, and the player picks one
    gifts: {
      wear: ['hat.cupcake', 'glasses.firework', 'back.partycape', 'apron.cook'],
      corner: ['bed.bed_pancake', 'bed.bed_teacup', 'toy.waffle', 'toy.penguin'],
      shop: ['shop.lanterns', 'shop.whisk', 'shop.frame', 'shop.cake'],
      dishAt: [20, 60], starsPer: 2                  // the player's dish served this often; every second recipe to reach 3 stars
    },

    // a challenge day after each of these levels: how many people may leave, and the twist
    // Each one tests what the player has had a few levels to practise. The level does not move on until it is won.
    // allow: people who may leave; spoil: food that may burn or melt. After `ease` losses it gets one kinder each time.
    ease: 2, easeStep: 3, easeWait: 0.18,
    rivalShare: 0.65,                            // of that day's orders of their food, how many she must serve
    challenges: {
      5: { allow: 2, spoil: 2, twist: 'rush', rival: 'waffle', item: 'waffle', pace: 0.85, waffleShare: 0.75 },                    // waffles and drinks
      10: { allow: 2, spoil: 1, twist: 'critic', rival: 'berry', item: 'topped', patience: 0.85 },            // all the toppings
      17: { allow: 3, spoil: 1, twist: 'icecream', rival: 'scoop', item: 'ice', sweetShare: 0.6 },         // ice cream
      22: { allow: 4, spoil: 2, twist: 'birthday', rival: 'muffin', item: 'muffin', two: 0.8, sweetShare: 0.5 },   // muffins
      27: { allow: 5, spoil: 2, twist: 'superrush', rival: 'smoothie', item: 'smoothie', pace: 0.85, patience: 0.92, sweetShare: 0.5 },   // smoothies, all at once
      30: { allow: 6, spoil: 3, twist: 'boss' }
    },
    boss: { every: 15, snatch: 4, warnFrom: 21 },
    // a few neighbors who keep coming back; hearts grow each time they are served, and at these they bring a present
    regulars: {
      fromDay: 5, gifts: [3, 6, 10],
      list: [{ id: 'n03', name: 'Pip', want: 'pancake' }, { id: 'n08', name: 'Juno', want: 'lemon' }, { id: 'n15', name: 'Milo', want: 'pancake+cream' },
        { id: 'n22', name: 'Tess', want: 'pancake+berry' }, { id: 'n31', name: 'Ollie', want: 'waffle' }]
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
