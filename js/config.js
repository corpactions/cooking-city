/* Every number in the game lives here. Change one, reload, and it takes effect. */
(function (root) {
  'use strict';
  var CONFIG = {
    version: '1.0.0',

    price: { lemon: 4, pancake: 6, cream: 3 },      // cream is added on top of a pancake
    cost: { lemon: 1, pancake: 2, cream: 1 },

    cook: {                                          // seconds on the griddle
      bubbles: 2.5,                                  // pale with bubbles: wait
      golden: 5,                                     // golden: tap now
      dark: 10,                                      // darkening edges: hurry
      burnt: 13                                      // black: goes in the bin
    },
    lemonFill: 2.5,                                  // seconds for a glass to pour itself
    plateSlots: 3,
    customerSlots: 4,

    patience: 40,                                    // seconds a customer waits on day 1
    patienceFloor: 35,
    wrongFoodHearts: 0.5,                            // hearts (of 3) lost for wrong food
    tipIfPatienceAbove: 0.66,                        // share of patience left that earns a tip
    tip: 1,
    comboSeconds: 5,
    comboBonus: 1,

    adjust: { afterDays: 2, slower: 1.15, faster: 0.9 },  // quiet difficulty adjustment

    levels: [0, 30, 75, 105, 150, 230],              // total stars for levels 1 to 6
    stuckSeconds: 8,

    days: {
      1: {
        length: 90,
        customers: [
          { at: 1, who: 'grandma', want: ['lemon'] },
          { at: 10, who: 'boy', want: ['pancake'] },
          { at: 22, who: 'girl', want: ['cream'] },
          { at: 32, who: 'man', want: ['lemon'] },
          { at: 42, who: 'cat', want: ['pancake'] },
          { at: 53, who: 'banker', want: ['cream'] },
          { at: 63, who: 'woman', want: ['pancake', 'lemon'] },
          { at: 74, who: 'grandma', want: ['cream', 'lemon'] }
        ]
      }
    }
  };
  if (typeof module !== 'undefined') module.exports = CONFIG;
  else root.CONFIG = CONFIG;
})(this);
