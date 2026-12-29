/* The rules of one shop, with no screen or sound, so one or two can run at once
   and a computer player can test them. Actions add to `events`; the screen reads them. */
(function (root) {
  'use strict';

  function level(config, stars) {
    var n = 1;
    while (n < config.levels.length && stars >= config.levels[n]) n++;
    return n;
  }

  /* An order is written "pancake+cream+berry": what it is, then what is on it. The whole list is in menu.js.
     Drinks are "lemon" (orange juice), "cocoa" and "milk" (a smoothie); ice cream starts with its first scoop. */
  var MENU = typeof require === 'function' && typeof module === 'object' ? require('./menu.js') : root.MENU;
  function parse(want) { var a = want.split('+'); return { base: a[0], tops: a.slice(1) }; }
  var SWEET = { vanilla: 'ice', pinkice: 'ice', muffin: 'muffin', cupcake: 'muffin', milk: 'smoothie' };
  var FROSTS = ['fpink', 'fblue', 'fyellow'], DECOS = ['cherry', 'star', 'candle'];
  function isSweet(base) { return !!SWEET[base]; }
  /* Which of the things a rival cares about an order counts towards. */
  function counts(want) {
    var a = want.split('+'), list = [];
    if (SWEET[a[0]]) list.push(SWEET[a[0]]);
    if (a[0] === 'waffle' || a[0] === 'pancake') { list.push(a[0]); if (a.length > 1) list.push('topped'); }
    return list;
  }
  function tally(items, want) { counts(want).forEach(function (k) { items[k]++; }); }
  function isDrink(want) { var b = want.split('+')[0]; return b === 'lemon' || b === 'cocoa' || b === 'milk' || b === 'soda' || b === 'lemonade'; }
  function isCooked(base) { return base === 'pancake' || base === 'waffle' || base === 'taco'; }
  function isIce(base) { return base === 'vanilla' || base === 'pinkice'; }
  function isMenu(id) { return MENU.list.indexOf(id) >= 0; }
  /* Is there anything on the menu, open to the player, that is this with at least these on it? */
  function leadsTo(k, base, tops) {
    return MENU.list.some(function (id) {
      var w = parse(id);
      return w.base === base && tops.every(function (t) { return w.tops.indexOf(t) >= 0; }) && available(k, id);
    });
  }
  /* Can it be ordered today: the food and everything on it has arrived. */
  function available(k, id) {
    var w = parse(id), big = MENU.big[id];
    if ((w.base === 'taco' || w.base === 'soda' || w.base === 'lemonade') !== !!k.truck) return false;   // the truck sells tacos, soda and lemonade, and only the truck
    if (w.base === 'waffle' && !k.waffle) return false;
    if (w.base === 'muffin' && !k.sweets.muffin) return false;
    if (w.base === 'cupcake') return !!k.cupcake;        // its frosting and topper are not things from the tray
    if (isIce(w.base) && !k.sweets.ice) return false;
    if (w.base === 'milk' && !k.sweets.smoothie) return false;
    if (w.base === 'cocoa' && !k.cocoa) return false;
    if (w.base === 'tower' && k.level < k.bigAt.tower) return false;
    if (big && k.level < k.bigAt[big]) return false;
    return w.tops.every(function (t) { return k.toppings.indexOf(t) >= 0; });
  }
  var VISITORS = typeof require === 'function' && typeof module === 'object' ? require('./visitors.js') : root.VISITORS;
  var ANIMAL = /^(cat|bunny|bear|panda|fox|mouse|pig|koala|frog|tiger|polar|raccoon|lion|hamster|wolf|monkey|deer)$/;
  function plateKey(cfg, p) {
    if (p.base === 'cupcake') return [p.base].concat(p.tops).join('+');
    return [p.base].concat(cfg.toppings.filter(function (t) { return p.tops.indexOf(t) >= 0; })).join('+');
  }

  /* What the player owns and what the player's level brings, for one day in the shop. Every cooker makes all three foods and
     every cup every drink: griddles and waffle makers add cookers, a second jug and cocoa add cups. */
  var TRIPS = typeof require === 'function' && typeof module === 'object' ? require('./trips.js') : root.TRIPS;
  function kit(config, up, extra) {
    var k = config.kitchen, U = config.unlock;
    up = up || {};
    extra = extra || {};
    var level = extra.level || 1;
    var o = {
      level: level,
      cookers: 1 + (up.spot || 0) + (up.irons || 0),
      cups: 1 + (up.taps || 0) + (up.cocoa || 0),
      irons: up.irons || 0,
      cocoas: up.cocoa || 0,
      plates: Math.min(10, config.plateSlots + (up.plates || 0)),
      speed: 1 + (up.fast || 0) * k.fast.speed + (up.mixer || 0) * k.mixer.speed,
      iron: 1 + (up.iron || 0) * k.iron.speed + (up.mixer || 0) * k.mixer.speed,
      warm: (up.warm || 0) * k.warm.seconds + (up.eggtimer || 0) * k.eggtimer.seconds,
      lemonFill: config.lemonFill - (up.jug || 0) * k.jug.fill - (up.juicer || 0) * k.juicer.fill,
      cocoaFill: config.cocoaFill,
      patience: 1 + ['sofa', 'seat', 'music', 'jukebox', 'aquarium', 'cookbook'].reduce(function (s, n) { return s + (up[n] || 0) * k[n].patience; }, 0),
      tip: (up.tipjar || 0) * k.tipjar.tip + (up.goldbell || 0) * k.goldbell.tip,
      register: ['register', 'piggy', 'trophy'].reduce(function (s, n) { return s + (up[n] || 0) * k[n].coins; }, 0),
      combo: (up.balloons || 0) * k.balloons.seconds + (up.popper || 0) * k.popper.seconds,
      bigAt: config.bigAt,
      toppings: config.toppings.filter(function (t) { return level >= U[t] || up[t]; })
    };
    Object.keys(extra).forEach(function (key) { o[key] = extra[key]; });
    var S = (config.sweets && config.sweets.from) || {};
    o.sweets = { ice: level >= S.ice, muffin: level >= S.muffin, smoothie: level >= S.smoothie };
    o.sweet = o.sweets.ice || o.sweets.muffin || o.sweets.smoothie;
    o.cupcake = o.sweets.muffin && level >= U.cupcake;
    o.waffle = o.irons > 0;
    o.cocoa = o.cocoas > 0;
    if (o.truck) {                                   // the truck keeps a short menu: tacos and juice
      o.toppings = config.truck.toppings.slice();
      o.sweets = { ice: false, muffin: false, smoothie: false };
      o.sweet = o.waffle = o.cocoa = o.cupcake = false;
    }
    if (o.trip) TRIPS.kit(o, o.trip, o.tripStage || 1);
    return o;
  }

  /* A repeatable random number, so a day looks the same if the player starts it again. */
  function random(seed) {
    var s = (seed % 2147483646) + 1;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  var CROWD = typeof require === 'function' && typeof module === 'object' ? require('./crowd.js').CROWD : root.CROWD;
  var PEOPLE = CROWD.people;
  function temper(who) { return CROWD.patient.indexOf(who) >= 0 ? 'patient' : CROWD.hurried.indexOf(who) >= 0 ? 'hurried' : ''; }

  /* Who comes in on a day, and what they ask for. */
  function plan(config, day, k, hint, seed, extra) {
    if (config.days[day]) return config.days[day].customers.slice();
    var special = (extra && extra.special) || '';
    var top = Object.keys(config.plan).length, row = config.plan[Math.min(k.level, top)], rnd = random(day * 977 + (seed || 0) * 131);
    var h = config.hints[hint] || config.hints.sunny;
    var perk = (extra && extra.perk) || {}, party = (extra && extra.party) || 0;
    var count = row.count + h.extra + (special === 'parade' ? 2 : 0) + (perk.extra || 0) - (party ? config.party.fewer : 0);
    if (perk.count) count = Math.round(count * perk.count);
    if (k.truck) count -= config.truck.fewer;
    var length = count * (row.gap || config.secondsPerCustomer), list = [];
    count += (extra && extra.flyer) || 0;           // flyers bring more people into the same day, so it is busier
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function share(table) { var best = 0; Object.keys(table).forEach(function (l) { if (k.level >= +l) best = table[l]; }); return best; }
    var menu = MENU.list.filter(function (id) { return available(k, id) && id !== 'tower+blue'; });
    function of(base, n) { return menu.filter(function (id) { var w = parse(id); return w.base === base && !MENU.big[id] && w.tops.length === n; }); }
    /* plain, one thing on it, or two */
    function choose(base, one_, two_) {
      var n = one_ && rnd() < one_ ? (two_ && rnd() < two_ ? 2 : 1) : 0;
      var list = of(base, n);
      return list.length ? pick(list) : base;
    }
    var bigs = menu.filter(function (id) { return MENU.big[id]; }), newest = bigs.slice().sort(function (a, b) { return k.bigAt[MENU.big[b]] - k.bigAt[MENU.big[a]]; })[0];
    function food() {
      if (k.trip) return TRIPS.food(k, rnd);
      if (k.truck) {                                 // plain, one filling, a few, or the lot
        var S = config.truck.share, roll = rnd();
        var fill = roll < S.none ? 0 : roll < S.none + S.one ? 1 : roll < S.none + S.one + S.two ? 2 : 4;
        return pick(of('taco', fill));
      }
      if (bigs.length && rnd() < config.bigShare) return rnd() < 0.5 ? newest : pick(bigs);
      var base = k.waffle && rnd() < (perk.waffleShare || (extra && extra.waffleShare) || 0.4) ? 'waffle' : 'pancake';
      var some = k.toppings.length ? (perk.some || (special === 'sweet' ? 0.95 : 0.66)) : 0;
      return choose(base, some, k.toppings.length > 1 ? (perk.two || share(config.twoToppingShare)) : 0);
    }
    function drink() {
      if (k.trip) return TRIPS.drink(k, rnd);
      if (k.truck) return rnd() < 0.5 ? 'soda' : 'lemonade';
      var base = k.cocoa && (h.favor === 'cocoa' ? rnd() < 0.8 : rnd() < 0.3) ? 'cocoa' : 'lemon';
      return choose(base, k.level >= config.fancyDrinks.from ? config.fancyDrinks.share : 0, 0);
    }
    function sweet(family) {
      if (family === 'muffin') return choose('muffin', 0.45, 0.25);
      if (family === 'smoothie') { var all = menu.filter(function (id) { return parse(id).base === 'milk'; }); return pick(all); }
      var scoops = menu.filter(function (id) { return isIce(parse(id).base); });
      return pick(scoops);
    }
    var sweets = ['ice', 'muffin', 'smoothie'].filter(function (s) { return k.sweets && k.sweets[s]; });
    if (extra && extra.sweetOnly) sweets = sweets.filter(function (s) { return s === extra.sweetOnly; });
    var sweetShare = perk.sweetShare || (extra && extra.sweetShare) || (config.sweets && config.sweets.share) || 0;
    var cupcakes = k.cupcake && !(extra && extra.plain) ? menu.filter(function (id) { return parse(id).base === 'cupcake'; }) : [];
    function one() {
      if (cupcakes.length && rnd() < config.cupcake.share) return pick(cupcakes);
      if (sweets.length && rnd() < sweetShare) return sweet(pick(sweets));
      var drinkChance = perk.drinks || (h.favor === 'lemon' || h.favor === 'cocoa' ? 0.55 : h.favor === 'pancake' ? 0.15 : 0.28);
      return rnd() < drinkChance ? drink() : food();
    }
    var seen = [];                                   // nobody comes twice in one day
    var crowd = special === 'animals' ? PEOPLE.filter(function (p) { return ANIMAL.test(p); }) : PEOPLE;
    for (var i = 0; i < count; i++) {
      var free = crowd.filter(function (p) { return seen.indexOf(p) < 0; });
      var who = pick(free.length ? free : PEOPLE);
      seen.push(who);
      if (i === Math.floor(count * 0.6) && special !== 'animals') who = 'banker';
      var want = [one()];
      if (i > 1 && rnd() < ((extra && extra.two) || row.two)) {
        want.push(isDrink(want[0]) ? food() : drink());
        var three = config.threeOrders;
        if (k.level >= three.fromLevel && rnd() < three.share + Math.max(0, k.level - three.moreFrom) * three.more) want.push(rnd() < 0.5 ? food() : drink());
      }
      list.push({ at: Math.round((1 + i * (length - 16) / count) * 10) / 10, who: who, want: want });
    }
    // the day's rare visitors step into the line, spread out so each gets a moment
    ((extra && extra.visitors) || []).forEach(function (id, n) {
      var v = VISITORS.byId[id], at = Math.min(count - 1, Math.floor(count * [0.3, 0.7, 0.5, 0.85][n % 4]));
      var want = [];
      for (var j = 0; j < v.orders; j++) {
        if (v.drink) want.push(drink());
        else if (v.want) want.push(v.want);
        else want.push(j === 0 && v.orders > 1 && n % 2 === 0 ? drink() : food());
      }
      list[at] = { at: list[at].at, who: id, want: want };
    });
    if (party) {                                     // the party host comes a little way in
      var spot = Math.max(2, Math.floor(count * 0.3));
      while (list[spot] && (list[spot].who === 'banker' || VISITORS.byId[list[spot].who])) spot++;
      if (list[spot]) {
        var order = [];
        for (var p = 0; p < party; p++) order.push(p % 3 === 2 ? drink() : food());
        list[spot] = { at: list[spot].at, who: list[spot].who, want: order, party: true };
      }
    }
    return list;
  }

  function Shop(config, day, opts) {
    opts = opts || {};
    this.cfg = config;
    this.day = day;
    this.kit = opts.kit || kit(config, {}, {});
    this.practice = !!opts.practice;                 // "Try it": no timers, no coins at risk
    var row = config.plan[Math.min(this.kit.level, Object.keys(config.plan).length)];
    this.patience = Math.max(config.patienceFloor, row.patience * (opts.patienceScale || 1) * this.kit.patience);
    this.special = opts.special || '';
    this.plan = opts.customers || plan(config, day, this.kit, opts.hint, opts.seed, { special: this.special, visitors: opts.visitors, two: opts.two, flyer: opts.flyer, sweetShare: opts.sweetShare,
      sweetOnly: opts.sweetOnly, waffleShare: opts.waffleShare, perk: opts.perk, party: opts.party });
    this.perk = opts.perk || {};
    this.made = {};                                  // how many of each thing the player served today, for recipe stars
    if (opts.pace) this.plan.forEach(function (c) { c.at = Math.round(c.at * opts.pace * 10) / 10; });
    this.regulars = opts.regulars || {};
    this.regularsServed = [];
    this.boss = opts.boss ? { next: 14, turn: 0, warn: null } : null;
    this.iced = null;                                // a cooker the Master Chef froze: { spot, taps }
    this.snatch = null;                              // his hand reaching for a plate: { left }
    this.until = {};                                 // visitor powers and when they wear off
    this.stock = opts.stock || null;                 // null: food is paid for as it is used
    this.next = 0;
    this.t = 0;
    this.lastServe = -99;
    this.arrivedAt = 0;
    this.luck = opts.luck || Math.random;
    this.magicAt = null;
    this.run = [];                                   // when the people in the player's current streak were served
    this.chests = 0;                                 // streak chests given today
    this.emptyAt = 0;                                // when the shop last emptied; null while someone is there
    this.slots = [];
    for (var i = 0; i < config.customerSlots; i++) this.slots.push(null);
    function empty(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
    this.plates = empty(this.kit.plates, null);
    this.cookers = empty(this.kit.cookers, null);    // each { food, time, closed }
    this.cups = empty(this.kit.cups, null);          // each { kind, fill, tops, blend }
    this.pouring = {};                               // cup number: true while the player holds the jug
    this.helper = opts.helper ? { cup: null, wait: 1 } : null;   // the drinks he is pouring
    this.piping = null;                              // the frosting swirl the player is holding on a muffin
    this.met = [];                                   // rare visitors seen today
    this.side = 'soda';                              // which of the truck fountain’s two taps is chosen
    this.hand = null;                                // { kind:'plate', i }, { kind:'cup', i } or { kind:'mix', food }
    this.closed = false;
    this.events = [];
    this.stats = { moneyIn: 0, food: 0, stars: 0, served: 0, missed: 0, wrong: 0, burnt: 0, burntCost: 0, soldOut: 0,
      binned: 0, spilled: 0, wasted: 0, leftover: 0, lemons: 0, helped: 0, helpedCoins: 0, pancakes: 0, waffles: 0, tips: 0,
      quick: 0, topped: 0, parties: 0, bonus: 0, sweetFood: 0, melted: 0, items: { waffle: 0, pancake: 0, topped: 0, ice: 0, muffin: 0, smoothie: 0 } };
    if (this.kit.trip) TRIPS.dress(this);              // the beach and the night market have moves of their own
  }

  var P = Shop.prototype;

  /* What is in a chest. The size is a surprise; small is common and big is rare. */
  function chestPrize(cfg, level, luck, tier) {
    var C = cfg.chest, names = Object.keys(C.odds), roll = (luck === undefined ? Math.random() : luck);
    roll *= names.reduce(function (a, k) { return a + C.odds[k]; }, 0);
    for (var i = 0; !tier && i < names.length; i++) if ((roll -= C.odds[names[i]]) < 0) tier = names[i];
    tier = tier || names[names.length - 1];
    return { tier: tier, coins: C.coins[tier][0] + C.coins[tier][1] * level, stars: C.stars[tier] };
  }

  P.openChest = function (src, tier) {
    var e = chestPrize(this.cfg, this.kit.level, this.luck(), tier);
    e.src = src;
    e.buff = this.pickBuff(e.tier);
    this.bonus(e.coins);
    this.stats.stars += e.stars;
    this.emit('chest', e);
  };

  /* A bonus power for a medium or big chest, only one that can still do some good. */
  P.pickBuff = function (tier) {
    var list = (this.cfg.chest.buffs[tier] || []).slice(), self = this;
    if (this.closed || (this.next >= this.plan.length && !this.slots.some(Boolean))) return null;   // nobody left to help
    list = list.filter(function (k) {                        // drop what would do nothing just now
      if (k === 'toppings') return self.kit.toppings.length && self.plates.some(function (p) { return p && !p.tops.length && isCooked(p.base); });
      if (k === 'cook') return self.cookers.some(Boolean);
      if (k === 'boo') return self.slots.some(function (c) { return c && !c.soldOut && c.who !== 'unicorn'; });
      if (k === 'rescue') return self.plates.some(function (p) { return !p; });
      return true;
    });
    return list.length ? list[Math.floor(this.luck() * list.length)] : null;
  };

  /* Given when the chest has been put away: the same thing the friend with that power does. */
  P.buff = function (kind) {
    this.power(VISITORS.list.filter(function (v) { return v.power === kind; })[0].id);
  };

  /* How the player's streak stands: people so far, and how much of the time is left (1 to 0). */
  P.streak = function () {
    var S = this.cfg.chest.streak, t = this.t, need = S.need - ((this.perk && this.perk.streak) || 0);
    if (this.practice || this.kit.level < S.fromLevel || this.chests >= S.perDay) return { count: 0, need: need, left: 0 };
    var run = this.run.filter(function (at) { return t - at < S.secs; });
    return { count: run.length, need: need, left: run.length ? 1 - (t - run[0]) / S.secs : 0 };
  };

  P.keepStreak = function () {
    var S = this.cfg.chest.streak, t = this.t;
    if (this.practice || this.kit.level < S.fromLevel || this.chests >= S.perDay) return;
    this.run = this.run.filter(function (at) { return t - at < S.secs; });
    this.run.push(t);
    if (this.run.length < S.need - ((this.perk && this.perk.streak) || 0)) return;
    this.run = [];
    this.chests++;
    this.openChest('streak');
  };

  P.emit = function (type, data) {
    var e = data || {};
    e.type = type;
    this.events.push(e);
    return e;
  };

  P.drain = function () {
    var e = this.events;
    this.events = [];
    return e;
  };

  P.stocked = function (key) { return this.cfg.stockKeys.indexOf(key) >= 0; };
  P.has = function (key) { return !this.stock || !this.stocked(key) || this.stock[key] > 0; };
  P.on = function (power) { return (this.until[power] || 0) > this.t; };

  P.cupKey = function (i) {
    var c = this.cups[i];
    if (!c) return '';
    return [c.kind].concat(this.cfg.toppings.filter(function (t) { return c.tops.indexOf(t) >= 0; })).join('+');
  };
  P.isFull = function (i) { var c = this.cups[i]; return !!c && !c.blend && c.fill >= this.cfg.pour.good && c.fill <= this.cfg.pour.over; };
  /* A full cup that could still become this drink order, or -1. */
  P.cupFor = function (want) {
    var w = parse(want), best = -1, most = -1;
    for (var i = 0; i < this.cups.length; i++) {
      var c = this.cups[i];
      if (!c || c.kind !== w.base || !this.isFull(i)) continue;
      if (c.tops.every(function (t) { return w.tops.indexOf(t) >= 0; }) && c.tops.length > most) { best = i; most = c.tops.length; }
    }
    return best;
  };

  /* Decorating. The bar is up while the player holds a plain muffin or an unfinished cupcake that someone is waiting for. */
  P.cupcakeWanted = function () {
    return this.slots.some(function (c) { return c && !c.soldOut && c.items.some(function (it) { return !it.done && !it.out && parse(it.want).base === 'cupcake'; }); });
  };
  P.decorating = function () {
    if (!this.holding('plate')) return -1;
    var i = this.hand.i, p = this.plates[i];
    if (!p || !this.cupcakeWanted()) return -1;
    return (p.base === 'muffin' && !p.tops.length) || (p.base === 'cupcake' && p.tops.length === 1) ? i : -1;
  };
  P.startFrost = function (color) {
    var i = this.decorating();
    if (i < 0 || this.plates[i].base !== 'muffin') return this.emit('nothing');
    if (!this.piping || this.piping.i !== i || this.piping.color !== color) this.piping = { i: i, color: color, fill: 0 };
    this.piping.on = true;
    this.emit('pipeStart', { plate: i, color: color });
  };
  P.stopFrost = function () {
    if (!this.piping || !this.piping.on) return;
    this.piping.on = false;
    this.emit('pipeStop', { plate: this.piping.i });
  };
  P.pipe = function (dt) {
    var f = this.piping;
    if (!f) return;
    if (this.decorating() !== f.i) { this.piping = null; return this.emit('pipeStop', { plate: f.i }); }
    if (!f.on) return;
    f.fill += dt / this.cfg.cupcake.swirl;
    if (f.fill < 1) return;
    this.plates[f.i] = { base: 'cupcake', tops: [f.color] };
    this.piping = null;
    this.pay(this.cfg.cost.cupcake - this.cfg.cost.muffin);
    this.emit('frosted', { plate: f.i, color: f.color });
  };
  P.decorate = function (top) {
    var i = this.decorating();
    if (i < 0 || this.plates[i].base !== 'cupcake') return this.emit('nothing');
    this.plates[i].tops.push(top);
    this.emit('top', { plate: i, top: top });
  };

  /* Takes one serving from the cupboard, or pays for it: scoops, milk and muffins never run out. */
  P.use = function (key, cost) {
    if (this.practice) return true;
    if (this.stock && this.stocked(key)) {
      if (!(this.stock[key] > 0)) { this.emit('soldOut', { key: key }); return false; }
      this.stock[key]--;
    } else this.stats.food += cost;
    return true;
  };

  /* How far along the thing in a cooker is, and when it turns. */
  P.times = function (food) {
    var c = this.cfg, k = this.kit;
    var ready = food === 'pancake' || food === 'taco' ? c.cook.golden / k.speed : food === 'waffle' ? c.waffle.ready / k.speed / k.iron : c.sweets.bake / k.speed;
    var keeps = food === 'muffin' ? c.sweets.hold : (food === 'waffle' ? c.waffle.window : c.cook.window - (k.level - 1) * c.cook.windowPerLevel);
    var dark = ready + keeps + k.warm;
    return { ready: ready, dark: dark, burnt: food === 'muffin' ? dark : dark + (food === 'waffle' ? c.waffle : c.cook).darkFor };
  };
  /* null when empty. pancake: raw, bubbles, ready, dark, burnt. waffle: open, cooking, ready, dark, burnt.
     muffin: cooking, ready, burnt. */
  P.stageOf = function (i) {
    var s = this.cookers[i];
    if (!s) return null;
    if (s.food === 'waffle' && !s.closed) return 'open';
    var at = this.times(s.food);
    if (s.time >= at.burnt) return 'burnt';
    if (s.time >= at.dark) return 'dark';
    if (s.time >= at.ready) return 'ready';
    if (s.food !== 'pancake' && s.food !== 'taco') return 'cooking';
    return s.time >= this.cfg.cook.bubbles / this.kit.speed ? 'bubbles' : 'raw';
  };
  P.foodCost = function (food) { return this.cfg.cost[food]; };

  P.canMake = function (want) {
    var self = this, w = parse(want);
    function topped(on) { return w.tops.every(function (t) { return self.has(t) || on(t); }); }
    if (isDrink(want)) {
      var cup = this.cups.some(function (c) { return c && c.kind === w.base && w.tops.every(function (t) { return c.tops.indexOf(t) >= 0 || self.has(t); }); });
      return cup || (this.has(w.base) && topped(function () { return false; }));
    }
    var has = function (t) { return self.plates.some(function (p) { return p && self.fits(p, w) && p.tops.indexOf(t) >= 0; }); };
    if (isIce(w.base)) return topped(has);
    if (w.base === 'cupcake') return true;               // a cake can always be baked, and frosting never runs out
    var food = w.base === 'tower' ? 'pancake' : w.base;
    var made = this.plates.some(function (p) { return p && self.fits(p, w); });
    var cooking = this.cookers.some(function (s, i) { return s && s.food === food && self.stageOf(i) !== 'burnt'; });
    return (made || cooking || food === 'muffin' || this.has('batter')) && topped(has);
  };

  P.arrive = function () {
    var free = this.slots.indexOf(null);
    if (free < 0) return false;
    var p = this.plan[this.next++];
    // fill from the middle outwards so a lone customer is easy to see
    var order = [1, 2, 0, 3];
    for (var k = 0; k < order.length; k++) if (!this.slots[order[k]]) { free = order[k]; break; }
    var mood = this.practice ? '' : temper(p.who);
    var patience = (this.patience + (p.want.length - 1) * this.cfg.patiencePerItem) * (this.cfg.temper[mood] || 1);
    if (p.party) patience = this.cfg.party.base + p.want.length * this.cfg.party.per * (this.patience / 31);
    var c = { who: p.who, items: p.want.map(function (w, n) { var it = { want: w, done: false }; if (p.dishAt === n) it.dish = true; return it; }), left: patience, patience: patience };
    if (p.party) { c.party = true; mood = ''; }
    var self = this;
    if (!this.practice && !c.party && !VISITORS.byId[c.who] && this.day >= this.cfg.unicorn.fromDay) this.luckyTurn(c);
    if (this.regulars[c.who] && !this.practice) c.regular = this.regulars[c.who];
    var rare = VISITORS.byId[c.who];
    if (rare) {                                      // visitors are in no rush
      mood = '';
      c.rare = true; c.soldOut = false;
      c.patience = c.left = (this.patience + (c.items.length - 1) * this.cfg.patiencePerItem) * this.cfg.visitors.patience;
      this.met.push(c.who);
    }
    if (!this.practice && c.who !== 'unicorn' && this.shelves(c)) this.turnAway(c);
    this.slots[free] = c;
    this.arrivedAt = this.t;
    this.emptyAt = null;
    this.emit('arrive', { slot: free, who: c.who, party: !!c.party, soldOut: !!c.soldOut, temper: mood, rare: !!rare, regular: c.regular });
    return true;
  };

  /* Marks what on their order cannot be made any more, so they still order the rest. True when nothing
     on it can be had at all. A rare friend with nothing to have just waits, as before. */
  P.shelves = function (c) {
    var self = this, pending = c.items.filter(function (it) { return !it.done; });
    pending.forEach(function (it) { it.out = !self.canMake(it.want); });
    var none = pending.length > 0 && pending.every(function (it) { return it.out; });
    if (none && c.rare) { pending.forEach(function (it) { it.out = false; }); return false; }
    return none;
  };
  P.turnAway = function (c) {
    c.soldOut = true;
    c.left = this.cfg.soldOutSeconds;
    this.stats.soldOut++;
  };
  /* The shelves can empty while they wait. The sign goes up over what is gone; if they already have
     something, they stay long enough for the player to see why, then leave happy with it. */
  P.restock = function (i) {
    var c = this.slots[i];
    if (c.soldOut) return;
    var some = c.items.some(function (it) { return it.done; });
    if (!this.shelves(c)) { delete c.leaveAt; return; }
    if (!some) {
      this.turnAway(c);
      return this.emit('ranOut', { slot: i });
    }
    if (c.leaveAt === undefined) {
      c.leaveAt = this.t + this.cfg.soldOutSeconds;
      return this.emit('ranOut', { slot: i });
    }
    if (this.t < c.leaveAt) return;
    this.slots[i] = null;
    this.stats.stars++;
    this.stats.served++;
    if (c.regular) this.regularsServed.push(c.who);
    this.emit('leave', { slot: i, who: c.who, happy: true });
  };

  /* Now and then the unicorn, or the professor, takes this turn in the line. */
  P.luckyTurn = function (c) {
    var roll = this.luck(), u = this.cfg.unicorn, m = this.cfg.mixup;
    var here = function (who) { return this.slots.some(function (s) { return s && s.who === who; }); }.bind(this);
    if (roll < u.chance && this.magicAt === null && !here('unicorn')) {
      c.who = 'unicorn';
      this.magicAt = this.t + u.wait;
    } else if (roll >= u.chance && roll < u.chance + m.chance && this.kit.level >= m.fromLevel && !here('mixup') && !this.kit.trip) {
      var self = this, odds = MENU.list.filter(function (id) { var w = parse(id); return isDrink(id) && w.tops.length && available(self.kit, id) && self.canMake(id); });
      if (!odds.length) return;
      var odd = odds[Math.floor(this.luck() * odds.length)];
      c.who = 'mixup';
      c.items = [{ want: odd, done: false }];
    }
  };

  /* When the next customer walks in: on the timetable, or sooner if the player is not busy. */
  P.due = function () {
    var at = this.plan[this.next].at, hurry = this.cfg.hurry, here = this.slots.filter(Boolean).length;
    if (this.practice) return at;
    if (here === 0) return Math.min(at, this.emptyAt + hurry.nobody);
    if (here === 1) return Math.min(at, this.arrivedAt + hurry.one);
    return at;
  };

  P.tick = function (dt) {
    if (this.magicAt !== null && this.t >= this.magicAt) this.magic();
    if (this.closed) return;
    this.t += dt;
    var cfg = this.cfg, i;

    if (this.emptyAt === null && !this.slots.some(Boolean)) this.emptyAt = this.t;
    while (this.next < this.plan.length && this.due() <= this.t) if (!this.arrive()) break;

    for (i = 0; i < this.cookers.length; i++) {
      var s = this.cookers[i];
      if (!s || (this.iced && this.iced.spot === i) || (s.food === 'waffle' && !s.closed)) continue;
      var before = this.stageOf(i);
      s.time += dt * (this.on('fast') ? 2 : 1);
      if (this.on('cool') || this.practice) s.time = Math.min(s.time, this.times(s.food).ready + 0.5);
      var after = this.stageOf(i);
      if (after !== before) {
        this.emit('stage', { stage: after, spot: i, food: s.food });
        if (after === 'burnt' && !this.practice) { this.stats.burnt++; this.stats.burntCost += this.foodCost(s.food); }
      }
    }

    this.tickSweets(dt);
    this.tickBoss(dt);
    var self = this;
    Object.keys(this.pouring).forEach(function (id) { self.fill(+id, dt); });
    this.pipe(dt);
    this.help(dt);
    Object.keys(this.until).forEach(function (p) {
      if (self.until[p] <= self.t) { delete self.until[p]; self.emit('powerEnd', { power: p }); }
    });

    for (i = 0; i < this.slots.length; i++) {
      var c = this.slots[i];
      if (!c || this.practice) continue;
      if (c.staying !== undefined) {                 // the unicorn, having a look round
        if (this.next >= this.plan.length && this.slots.every(function (s) { return !s || s.staying !== undefined; }))
          c.staying = Math.min(c.staying, this.t + 3);   // nobody else is coming: say goodbye and close
        if (this.t >= c.staying) { this.slots[i] = null; this.emit('leave', { slot: i, who: c.who, happy: true }); }
        continue;
      }
      this.restock(i);
      if (!this.slots[i]) continue;
      if (!this.on('freeze') && c.leaveAt === undefined) c.left -= dt;      // nobody gets cross while saying goodbye
      if (c.left <= 0) this.leaveSad(i);
    }

    if (!this.practice && this.next >= this.plan.length && this.slots.every(function (s) { return !s; })) {
      var left = 0;
      this.cookers.forEach(function (s, j) { if (s && self.stageOf(j) !== 'burnt') left += self.foodCost(s.food); });
      this.plates.forEach(function (p) { if (p) left += self.plateCost(p); });
      this.stats.leftover = left;
      this.closed = true;
      this.emit('closed');
    }
  };

  P.leaveSad = function (i) {
    var c = this.slots[i];
    this.slots[i] = null;
    this.run = [];
    if (!c.rare) this.stats.missed++;                // a visitor just waves goodbye
    this.emit('leave', { slot: i, who: c.who, happy: false, soldOut: c.soldOut, rare: c.rare });
  };

  P.hearts = function (c) { return Math.max(0, Math.ceil(c.left / c.patience * 6) / 2); };

  P.plateCost = function (p) {
    var cost = this.cfg.cost;
    return p.tops.reduce(function (sum, t) { return sum + cost[t]; }, cost[p.base]);
  };
  P.platePrice = function (p) {
    var price = this.cfg.price;
    return p.tops.reduce(function (sum, t) { return sum + price[t]; }, price[p.base] + (MENU.big[plateKey(this.cfg, p)] ? this.cfg.bigBonus : 0));
  };

  /* ---------- scoops and blending ---------- */
  P.freePlate = function () { var j = this.plates.indexOf(null); if (j < 0) this.emit('platesFull'); return j; };
  P.pay = function (cost) { if (!this.practice) { this.stats.food += cost; this.stats.sweetFood += cost; } };
  /* A dish of ice cream starts on a free plate. It melts if it waits too long. */
  P.scoop = function (base) {
    var j = this.freePlate();
    if (j < 0) return;
    this.plates[j] = { base: base, tops: [], age: 0 };
    this.pay(this.cfg.cost[base]);
    this.emit('scoop', { plate: j, base: base });
  };
  P.tickSweets = function (dt) {
    var self = this, S = this.cfg.sweets;
    this.plates.forEach(function (p, i) {
      if (self.practice || !p || !isIce(p.base) || self.on('freeze') || self.on('cool')) return;
      p.age = (p.age || 0) + dt;
      if (p.age >= S.melt) { p.base = 'melt'; p.tops = []; self.stats.melted++; self.emit('melted', { plate: i }); }
    });
    this.cups.forEach(function (c, i) {
      if (!c || !c.blend) return;
      c.blend = Math.max(0, c.blend - dt);
      if (!c.blend) self.emit('blendDone', { i: i });
    });
  };

  /* ---------- the Master Chef's tricks, only on the showdown day ---------- */
  var TRICKS = ['ice', 'flour', 'snatch', 'dark', 'ice', 'rush', 'snatch', 'flour'];
  P.tickBoss = function (dt) {
    var B = this.boss, self = this;
    if (!B || this.practice) return;
    if (this.snatch) {
      this.snatch.left -= dt;
      if (this.snatch.left <= 0) {
        this.snatch = null;
        var full = [];
        this.plates.forEach(function (p, i) { if (p) full.push(i); });
        if (full.length) {
          var i = full[Math.floor(this.luck() * full.length)];
          this.plates[i] = null;
          if (this.hand && this.hand.kind === 'plate' && this.hand.i === i) this.hand = null;
          this.emit('snatched', { plate: i });
        } else this.emit('shoo', { empty: true });
      }
    }
    if (this.t < B.next || (this.next >= this.plan.length && !this.slots.some(Boolean))) return;
    if (!B.warn) {
      B.warn = TRICKS[B.turn++ % TRICKS.length];
      B.next = this.t + 2;                           // the player is always told what is coming
      return this.emit('trickWarn', { kind: B.warn });
    }
    var kind = B.warn;
    B.warn = null;
    B.next = this.t + this.cfg.boss.every;
    if (kind === 'ice') this.iced = { spot: Math.floor(this.luck() * this.cookers.length), taps: 3 };
    if (kind === 'snatch') this.snatch = { left: this.cfg.boss.snatch };
    if (kind === 'rush') this.plan.slice(this.next, this.next + 2).forEach(function (c) { c.at = Math.min(c.at, self.t); });
    this.emit('trick', { kind: kind });
  };
  P.shoo = function () {
    if (!this.snatch) return this.emit('nothing');
    this.snatch = null;
    this.emit('shoo');
  };

  /* The mixes on the player's counter today. With only pancake mix, one tap on it pours. Once there is another food,
     the player picks up a mix and then taps the cooker it goes in: the cooker turns into what that food needs. */
  P.mixes = function () {
    if (this.kit.truck) return ['taco'];
    var list = ['pancake'];
    if (this.kit.waffle) list.push('waffle');
    if (this.kit.sweets.muffin) list.push('muffin');
    return list;
  };
  P.freeCooker = function () {
    var iced = this.iced;
    return this.cookers.findIndex(function (s, j) { return !s && !(iced && iced.spot === j); });
  };
  P.tapMix = function (food) {
    if (this.mixes().indexOf(food) < 0) return this.emit('nothing');
    if (this.mixes().length === 1) {
      var free = this.freeCooker();
      return free < 0 ? this.emit('cookersBusy') : this.pour(free, food);
    }
    if (food !== 'muffin' && !this.has('batter')) return this.emit('soldOut', { key: 'batter' });
    this.hand = this.holding('mix') && this.hand.food === food ? null : { kind: 'mix', food: food };
    this.emit('select');
  };
  P.holding = function (kind) { return !!(this.hand && this.hand.kind === kind); };
  P.pour = function (i, food) {
    if (food === 'muffin') this.pay(this.cfg.cost.muffin);
    else if (!this.use('batter', this.cfg.cost[food])) return;
    this.cookers[i] = { food: food, time: 0, closed: food !== 'waffle' };
    this.emit('pour', { spot: i, food: food });
  };

  /* One tap on a cooker does whatever it needs next. */
  P.tapCooker = function (i) {
    if (i >= this.cookers.length) return this.emit('nothing');
    if (this.iced && this.iced.spot === i) {
      if (!--this.iced.taps) this.iced = null;
      return this.emit('crack', { spot: i, left: this.iced ? this.iced.taps : 0 });
    }
    var s = this.stageOf(i);
    if (!s) {
      if (!this.holding('mix')) return this.emit('cookerEmpty', { spot: i });
      var food = this.hand.food;
      this.hand = null;
      return this.pour(i, food);
    }
    var what = this.cookers[i].food;
    if (s === 'open') { this.cookers[i].closed = true; return this.emit('lid', { spot: i }); }
    if (s === 'raw' || s === 'bubbles' || s === 'cooking') return this.emit('wiggle', { spot: i, food: what });
    if (s === 'burnt') return this.scrape(i);
    var j = this.plates.indexOf(null);
    if (j < 0) return this.emit('platesFull');
    this.plates[j] = { base: what, tops: [] };
    this.cookers[i] = null;
    if (what === 'pancake') this.stats.pancakes++;
    if (what === 'waffle') this.stats.waffles++;
    this.emit('flip', { plate: j, spot: i, base: what });
  };

  /* Drinks: the player holds a jug while a cup fills and lets go at the green line. A full one is tapped to pick it up. */
  P.cupToFill = function (kind) {
    var self = this, i = -1;
    this.cups.some(function (c, j) { if (c && c.kind === kind && !c.blend && !c.tops.length && !self.isFull(j)) { i = j; return true; } return false; });
    return i >= 0 ? i : this.cups.indexOf(null);
  };
  P.pressJug = function (kind) {
    if ((kind === 'cocoa' && !this.kit.cocoa) || (kind === 'milk' && !this.kit.sweets.smoothie)) return this.emit('nothing');
    var i = this.cupToFill(kind);
    if (i < 0) return this.emit('cupsFull', { kind: kind });
    this.startPour(kind, i);
  };
  P.startPour = function (kind, i) {
    if (!this.cups[i]) {
      if (kind === 'milk') this.pay(this.cfg.cost.milk);
      else if (!this.use(kind, this.cfg.cost[kind])) return;
      this.cups[i] = { kind: kind, fill: 0, tops: [], blend: 0 };
    }
    this.pouring[i] = true;
    this.emit('pourStart', { kind: kind, i: i });
  };
  /* The helper pours one drink at a time, for someone waiting who has none on the way. The player still adds to it and serves it. */
  P.help = function (dt) {
    var h = this.helper, self = this;
    if (!h) return;
    if (h.cup !== null) {
      var c = this.cups[h.cup];
      if (!c || !c.helped) { h.cup = null; return; }
      if (c.fill >= this.cfg.pour.good + 0.04) { this.release(h.cup); h.cup = null; h.wait = this.cfg.helper.rest; return; }
      if (!this.pouring[h.cup]) { this.pouring[h.cup] = true; this.emit('pourStart', { kind: c.kind, i: h.cup }); }   // after a pause
      return;
    }
    if ((h.wait -= dt) > 0) return;
    var free = this.cups.indexOf(null);
    if (free < 0) return;
    ['lemon', 'cocoa'].some(function (kind) {
      var wanted = 0;
      self.slots.forEach(function (s) {
        if (s && !s.soldOut) s.items.forEach(function (it) { if (!it.done && !it.out && parse(it.want).base === kind) wanted++; });
      });
      self.cups.forEach(function (c) { if (c && c.kind === kind) wanted--; });
      if (wanted <= 0 || !self.has(kind)) return false;
      self.startPour(kind, free);
      if (!self.cups[free]) return false;
      self.cups[free].helped = true;
      h.cup = free;
      return true;
    });
  };
  P.helping = function (i) { return !!this.helper && this.helper.cup === i; };

  P.press = function (i) {
    var c = this.cups[i];
    if (this.helping(i)) return this.emit('nothing');     // he has this one
    if (!c) return this.emit('cupEmpty', { i: i });
    if (c.blend) return this.emit('nothing');
    if (this.isFull(i)) return this.tapCup(i);
    this.startPour(c.kind, i);
  };
  P.fill = function (i, dt) {
    var c = this.cups[i], pour = this.cfg.pour;
    var was = c.fill, v = was + dt / (c.kind === 'cocoa' || c.kind === 'milk' ? this.kit.cocoaFill : this.kit.lemonFill) * (this.helping(i) ? this.cfg.helper.slow : 1);
    if (this.practice) v = Math.min(v, 1);           // nothing can spill while the player is learning
    c.fill = v;
    if (was < pour.good && v >= pour.good) this.emit('cupReady', { kind: c.kind, i: i });
    if (v > pour.over) {
      this.cups[i] = null;
      delete this.pouring[i];
      this.stats.spilled++;
      this.stats.wasted += this.cfg.cost[c.kind];
      this.emit('spill', { kind: c.kind, i: i });
    }
  };
  P.release = function (i) {
    if (!this.pouring[i]) return;
    delete this.pouring[i];
    this.emit('pourStop', { i: i, full: this.isFull(i) });
  };
  P.releaseAll = function () { this.stopFrost(); var self = this; Object.keys(this.pouring).forEach(function (i) { self.release(+i); }); };
  P.tapCup = function (i) {
    if (!this.isFull(i)) return this.emit('pouring', { i: i });
    var same = this.holding('cup') && this.hand.i === i;
    this.hand = same ? null : { kind: 'cup', i: i };
    this.emit('select');
  };

  P.lose = function (coins, from) {
    this.stats.binned++;
    this.stats.wasted += this.practice ? 0 : coins;
    this.emit('bin', { from: from, coins: coins });
  };
  P.scrape = function (i) { var food = this.cookers[i].food; this.cookers[i] = null; this.lose(this.foodCost(food), 'cook' + i); };

  /* Which plate each waiting order is best served by, most urgent order first. */
  P.match = function () {
    var self = this, orders = [], taken = [];
    this.slots.forEach(function (c, slot) {
      if (c && !c.soldOut) c.items.forEach(function (it) { if (!it.done && !it.out) orders.push({ want: it.want, slot: slot, left: c.left }); });
    });
    orders.sort(function (a, b) { return a.left - b.left; });
    orders.forEach(function (o) {
      if (isDrink(o.want)) return;
      var w = parse(o.want), best = -1, score = -1;
      self.plates.forEach(function (p, i) {
        if (!p || taken[i] || !self.fits(p, w)) return;
        if (p.tops.length > score) { best = i; score = p.tops.length; }
      });
      if (best >= 0) { o.plate = best; taken[best] = true; }
    });
    return { orders: orders, taken: taken };
  };

  /* Can this plate still become that order? */
  P.fits = function (p, w) {
    if (w.base === 'cupcake' && p.base === 'muffin' && !p.tops.length) return true;
    return p.base === w.base && p.tops.every(function (t) { return w.tops.indexOf(t) >= 0; });
  };

  P.missing = function (p, want) {
    return parse(want).tops.filter(function (t) { return p.tops.indexOf(t) < 0; });
  };

  /* A topping goes where it is wanted. If nothing on the counter can use it, it bounces back and costs nothing. */
  P.canAdd = function (base, tops, t) {
    return tops.indexOf(t) < 0 && leadsTo(this.kit, base, tops.concat(t));
  };
  P.tapTop = function (t) {
    if (this.kit.toppings.indexOf(t) < 0) return this.emit('nothing');
    var self = this, i = -1, cup = -1;
    function open(p) { return p && self.canAdd(p.base, p.tops, t); }
    if (this.holding('plate')) {
      if (!open(this.plates[this.hand.i])) return this.emit('bounce', { top: t });
      i = this.hand.i;
    } else if (this.holding('cup')) {
      var held = this.cups[this.hand.i];
      if (!this.canAdd(held.kind, held.tops, t)) return this.emit('bounce', { top: t });
      cup = this.hand.i;
    } else {
      var scoopIt = false;                           // whatever someone is waiting for, the most urgent first
      this.match().orders.some(function (o) {
        var w = parse(o.want);
        if (isDrink(o.want)) {
          var g = self.cupFor(o.want);
          if (g < 0 || w.tops.indexOf(t) < 0 || self.cups[g].tops.indexOf(t) >= 0) return false;
          cup = g;
          return true;
        }
        if (o.plate === undefined) { if (w.base !== t) return false; scoopIt = true; return true; }
        if (self.missing(self.plates[o.plate], o.want).indexOf(t) < 0) return false;
        i = o.plate;
        return true;
      });
      if (scoopIt) return this.scoop(t);
      if (this.practice && i < 0 && cup < 0) this.plates.some(function (p, k) { if (open(p)) { i = k; return true; } return false; });
    }
    if (cup >= 0) {
      var c = this.cups[cup];
      if (!this.use(t, this.cfg.cost[t])) return;
      c.tops.push(t);
      if (c.kind === 'milk') { c.blend = this.cfg.sweets.blendSecs; this.emit('blendStart', { i: cup }); }
      return this.emit('topDrink', { i: cup, top: t });
    }
    if (i < 0) return this.emit('bounce', { top: t });
    if (!this.use(t, this.cfg.cost[t])) return;
    this.plates[i].tops.push(t);
    this.emit('top', { plate: i, top: t });
  };

  P.plain = function (i) { var p = this.plates[i]; return !!p && p.base === 'pancake' && !p.tops.length; };
  P.towerWanted = function () {
    return this.slots.some(function (c) { return c && !c.soldOut && c.items.some(function (it) { return !it.done && !it.out && parse(it.want).base === 'tower'; }); });
  };
  /* Tapping a plate picks it up. A plain pancake in hand, tapped onto another, makes a tower if one is wanted. */
  P.tapPlate = function (i) {
    if (!this.plates[i]) return this.emit('nothing');
    if (this.holding('plate') && this.hand.i !== i && this.plain(this.hand.i) && this.plain(i) && this.towerWanted()) {
      var from = this.hand.i;
      this.plates[i] = { base: 'tower', tops: [] };
      this.plates[from] = null;
      this.hand = null;
      return this.emit('stack', { plate: i, from: from });
    }
    var same = this.holding('plate') && this.hand.i === i;
    this.hand = same ? null : { kind: 'plate', i: i };
    this.emit('select');
  };

  P.tapBin = function () {
    var i;
    for (i = 0; i < this.cookers.length; i++) if (this.stageOf(i) === 'burnt') return this.scrape(i);  // smoke first
    if (this.holding('plate')) {
      var from = this.hand.i, coins = this.plateCost(this.plates[from]);
      this.plates[from] = null;
      this.hand = null;
      return this.lose(coins, from);
    }
    if (this.holding('cup')) {
      var n = this.hand.i, cup = this.cups[n], self = this;
      var cost = cup.tops.reduce(function (sum, t) { return sum + self.cfg.cost[t]; }, this.cfg.cost[cup.kind]);
      this.cups[n] = null;
      delete this.pouring[n];
      this.hand = null;
      return this.lose(cost, 'cup' + n);
    }
    this.hand = null;
    this.emit('binEmpty');
  };

  P.wantOf = function (give) {
    return give.kind === 'plate' ? plateKey(this.cfg, this.plates[give.i]) : this.cupKey(give.i);
  };

  /* A ready item for this order, or null. */
  P.readyFor = function (want) {
    var i;
    if (isDrink(want)) {
      for (i = 0; i < this.cups.length; i++) if (this.isFull(i) && this.cupKey(i) === want) return { kind: 'cup', i: i };
      return null;
    }
    for (i = 0; i < this.plates.length; i++)
      if (this.plates[i] && plateKey(this.cfg, this.plates[i]) === want) return { kind: 'plate', i: i };
    return null;
  };

  P.tapCustomer = function (slot) {
    var c = this.slots[slot];
    if (!c || c.soldOut || c.who === 'unicorn') return this.emit('nothing');
    var pending = c.items.filter(function (it) { return !it.done && !it.out; });
    if (this.holding('mix')) this.hand = null;          // a mix is not something to hand over
    var item = null, give = this.hand, self = this;
    if (give) {
      var kind = this.wantOf(give);
      item = pending.filter(function (it) { return it.want === kind; })[0];
    } else {
      for (var k = 0; k < pending.length && !item; k++) {
        give = this.readyFor(pending[k].want);
        if (give) item = pending[k];
      }
      // only a finished-looking plate of the wrong kind is ready: offer that one
      if (!item && this.plates.some(function (p) {
        return p && pending.some(function (it) { return !isDrink(it.want) && parse(it.want).base === p.base && !self.fits(p, parse(it.want)); });
      })) give = { kind: 'plate' };
    }
    if (!item) {
      if (!give) return this.emit('notReady', { slot: slot });
      this.hand = null;
      this.stats.wrong++;
      if (!this.practice) c.left -= c.patience * this.cfg.wrongFoodHearts / 3;
      this.emit('wrong', { slot: slot });
      if (c.left <= 0) this.leaveSad(slot);
      return;
    }
    this.serve(slot, item, give);
  };

  /* Everyone waiting gets their whole order, free of stock, and pays as usual. The unicorn goes last. */
  P.magic = function () {
    var self = this, order = [0, 1, 2, 3].filter(function (i) { return self.slots[i]; });
    order.sort(function (a, b) { return (self.slots[a].who === 'unicorn') - (self.slots[b].who === 'unicorn'); });
    this.magicAt = null;
    this.emit('magic', { slots: order });
    var held = this.hand;
    order.forEach(function (i) {
      var c = self.slots[i];
      if (!c) return;
      c.soldOut = false;
      if (c.who === 'unicorn') {                     // the player pays, then stays to visit
        var coins = c.items.reduce(function (s, it) { it.done = true; return s + self.platePrice(parse(it.want)); }, 10);
        c.staying = self.t + self.cfg.unicorn.stays;
        self.stats.moneyIn += coins;
        self.stats.stars++;
        self.stats.served++;
        return self.emit('serve', { slot: i, want: c.items[0].want, coins: coins, tip: 0, combo: 0, done: true, from: { kind: 'magic' } });
      }
      c.items.filter(function (it) { return !it.done; }).forEach(function (it) { if (self.slots[i] === c) self.serve(i, it, { kind: 'magic' }); });
    });
    this.hand = held;
  };

  P.serve = function (slot, item, give) {
    var c = this.slots[slot], cfg = this.cfg, coins = this.platePrice(parse(item.want));
    if (parse(item.want).tops.length) this.stats.topped++;
    if (give.kind === 'plate') {
      this.plates[give.i] = null;
    } else if (give.kind === 'cup') {
      if (this.cups[give.i].kind === 'lemon') this.stats.lemons++;
      if (this.cups[give.i].helped && !this.practice) { this.stats.helped++; this.stats.helpedCoins += this.platePrice(parse(item.want)); }
      this.cups[give.i] = null;                       // the drink was paid for when it was poured
      delete this.pouring[give.i];
    }
    if (this.special === 'birthday') coins += 1;
    var made = parse(item.want), perk = this.perk;       // what today's picked card pays on top
    if (isDrink(item.want)) coins += perk.drinkPay || 0;
    if (made.base === 'waffle') coins += perk.wafflePay || 0;
    if (isSweet(made.base)) coins += perk.sweetPay || 0;
    coins += (perk.topPay || 0) * made.tops.length;
    if (item.dish) coins += cfg.dish.extra;
    if (this.priced && item.want === this.priced.id && !this.practice) {     // the player's dish, at the price the player picked
      coins += this.priced.step;
      this.priced.sold++;
      this.priced.coins += coins;
    }
    if (!this.practice) this.made[item.want] = (this.made[item.want] || 0) + 1;
    this.hand = null;
    item.done = true;
    item.out = false;
    if (!this.practice) tally(this.stats.items, item.want);
    if (!this.practice && give.kind !== 'magic') this.shelves(c);        // was that the last of something?
    var done = c.items.every(function (it) { return it.done || it.out; });
    var tip = 0, combo = 0, partial = done && !this.practice && c.items.some(function (it) { return !it.done; });
    if (partial) {                                   // something was sold out: half the money for the order, and no star
      var self = this, paid = 0, all = 0;
      c.items.forEach(function (it) { var p = self.platePrice(parse(it.want)); all += p; if (it.done && it !== item) paid += p; });
      coins = Math.max(0, Math.floor(all / 2) - paid);
      this.stats.served++;
    } else if (done && !this.practice) {
      if (c.left / c.patience >= cfg.tipIfPatienceAbove) tip = cfg.tip + this.kit.tip + (this.special === 'animals' ? 1 : 0);
      if (this.t - this.lastServe <= cfg.comboSeconds + this.kit.combo) { combo = cfg.comboBonus; this.stats.quick++; }
      this.lastServe = this.t;
      this.stats.stars++;
      this.stats.served++;
      coins += this.kit.register + (perk.pay || 0) + (this.on('honey') ? 3 : 0) + (this.on('colors') ? 2 : 0);
      this.stats.tips += tip + combo;
    }
    if (this.on('double')) coins *= 2;
    if (!this.practice) this.stats.moneyIn += coins + tip + combo;
    this.emit('serve', { slot: slot, want: item.want, coins: coins, tip: tip, combo: combo, done: done, partial: partial, from: give });
    if (done) {
      this.slots[slot] = null;
      if (c.regular && !this.practice) this.regularsServed.push(c.who);
      this.emit('leave', { slot: slot, who: c.who, happy: true });
      if (c.rare && !this.practice) this.power(c.who, slot);
      this.keepStreak();
      if (c.party && !partial && !this.practice) { this.stats.parties++; this.openChest('party', 'medium'); }
    }
  };

  P.bonus = function (coins) {
    this.stats.moneyIn += coins;
    this.stats.bonus += coins;
  };

  /* What a visitor does for the player's once their order is in their hands. All of it helps. */
  P.power = function (who, slot) {
    var v = VISITORS.byId[who], self = this, cfg = this.cfg, i;
    if (!v || v.power === 'magic') return;
    var e = { power: v.power, who: who, slot: slot };
    if (v.secs) this.until[v.power] = this.t + v.secs;
    if (v.power === 'coins' && who === 'pirate') this.openChest('pirate', 'big');   // his treasure is always the big chest
    else if (v.power === 'coins') { e.coins = v.coins; this.bonus(v.coins); }
    if (v.power === 'royal') { e.coins = 40; this.bonus(40); }
    if (v.power === 'stars') { e.stars = v.stars; this.stats.stars += v.stars; }
    if (v.power === 'cook') {                        // everything cooking is ready, and stays so a moment
      this.cookers.forEach(function (s) { if (s) { s.closed = true; s.time = self.times(s.food).ready; } });
      this.until.cool = this.t + v.secs;
    }
    if (v.power === 'fill') {                        // every empty or part-filled cup is juice to the line
      this.cups.forEach(function (c, i) {
        delete self.pouring[i];
        if (!c) self.cups[i] = { kind: self.kit.truck ? self.side : 'lemon', fill: 0.95, tops: [], blend: 0 };
        else if (c.fill < 0.95) c.fill = 0.95;
      });
    }
    if (v.power === 'toppings') {                    // every plate gets the topping someone is waiting for
      this.match().orders.forEach(function (o) {
        if (o.plate !== undefined) self.plates[o.plate] = { base: parse(o.want).base, tops: parse(o.want).tops.slice() };
      });
      this.plates.forEach(function (p) { if (p && !p.tops.length && isCooked(p.base) && self.kit.toppings.length) p.tops.push(self.kit.toppings[0]); });
    }
    if (v.power === 'boo') {                         // the one who has waited longest gets their whole order
      var other = null;
      this.slots.forEach(function (c, j) { if (c && !c.soldOut && c.who !== 'unicorn' && (other === null || c.left < self.slots[other].left)) other = j; });
      if (other !== null) {
        var held = this.hand;
        e.target = other;
        var them = this.slots[other];
        them.items.filter(function (it) { return !it.done && !it.out; }).forEach(function (it) { if (self.slots[other] === them) self.serve(other, it, { kind: 'magic' }); });
        this.hand = held;
      }
    }
    if (v.power === 'beam' || v.power === 'jars') {
      var keys = v.power === 'jars' ? ['lemon', 'cocoa'] : ['batter', 'lemon'].concat(this.kit.toppings);
      if (this.stock) keys.forEach(function (k) { if (k !== 'cocoa' || self.kit.cocoa) self.stock[k] = (self.stock[k] || 0) + v.packs; });
      else { e.coins = 20; this.bonus(20); }
    }
    if (v.power === 'rescue') {                      // burnt food gone, and a pancake on every empty plate
      for (i = 0; i < this.cookers.length; i++) if (this.stageOf(i) === 'burnt') this.cookers[i] = null;
      for (i = 0; i < this.plates.length; i++) if (!this.plates[i]) this.plates[i] = { base: this.mixes()[0], tops: [] };
    }
    if (v.power === 'rush') {                        // a few more people come in: more to earn
      var last = this.plan.length ? this.plan[this.plan.length - 1].at : this.t;
      for (i = 0; i < v.extra; i++) this.plan.push({ at: Math.max(this.t, last) + 4 * (i + 1), who: PEOPLE[Math.floor(this.luck() * PEOPLE.length)], want: [this.mixes()[0]] });
    }
    this.emit('power', e);
  };

  /* The next useful tap, used by the pointing hand and by the test player.
     While something is pouring the answer is 'stop:cup0' once it is at the line. */
  P.hint = function () {
    var self = this, i, stages = this.cookers.map(function (s, j) { return self.stageOf(j); });
    if (this.snatch) return 'chef';
    if (this.piping && this.piping.on) return null;
    var self0 = this, held = Object.keys(this.pouring).filter(function (i) { return !self0.helping(+i); })[0];
    if (held !== undefined) return this.cups[+held].fill >= 0.9 ? 'stop:cup' + held : null;
    for (i = 0; i < this.plates.length; i++) if (this.plates[i] && this.plates[i].base === 'melt')
      return this.holding('plate') && this.hand.i === i ? 'bin' : 'plate' + i;
    for (i = 0; i < stages.length; i++) if (stages[i] === 'burnt') return 'cook' + i;

    var m = this.match(), orders = m.orders, free = this.plates.indexOf(null);
    var mine = {}, used = [];                        // which cup each drink order is getting
    orders.forEach(function (o, n) {
      if (!isDrink(o.want)) return;
      var w = parse(o.want);
      for (var c = 0; c < self.cups.length; c++) {
        var cup = self.cups[c];
        if (used[c] || !cup || cup.kind !== w.base || !cup.tops.every(function (t) { return w.tops.indexOf(t) >= 0; })) continue;
        mine[n] = c; used[c] = true;
        break;
      }
    });
    function topFor(o) {                             // the topping this order's plate or cup still needs
      var w = parse(o.want);
      if (isDrink(o.want)) {
        var g = self.cupFor(o.want);
        if (g < 0) return null;
        return w.tops.filter(function (t) { return self.cups[g].tops.indexOf(t) < 0 && self.has(t); })[0] || null;
      }
      if (o.plate === undefined) return null;
      if (w.base === 'cupcake') {
        var p = self.plates[o.plate];
        if (p.base === 'muffin') return 'frost_' + w.tops[0];
        return p.tops.length < w.tops.length ? 'deco_' + w.tops[1] : null;
      }
      return self.missing(self.plates[o.plate], o.want).filter(function (t) { return self.has(t); })[0] || null;
    }
    function plains() {                              // spare plain pancakes, for towers
      var list = [];
      self.plates.forEach(function (p, k) { if (self.plain(k) && !m.taken[k]) list.push(k); });
      return list;
    }

    var short = { pancake: 0, waffle: 0, muffin: 0, taco: 0 };
    function baked(base) { return base === 'cupcake' ? 'muffin' : base; }
    orders.forEach(function (o) {
      var base = parse(o.want).base;
      if (isDrink(o.want) || isIce(base) || o.plate !== undefined) return;
      short[base === 'tower' ? 'pancake' : baked(base)] += base === 'tower' ? 2 - plains().length : 1;
    });
    this.cookers.forEach(function (s) { if (s) short[s.food]--; });
    var want = this.mixes().filter(function (f) { return short[f] > 0 && (f === 'muffin' || self.has('batter')); })[0];
    var empty = this.freeCooker();

    if (this.holding('mix')) return want === this.hand.food && empty >= 0 ? 'cook' + empty : this.hand.food + 'mix';
    if (this.hand) {
      var kind = this.wantOf(this.hand);
      var same = orders.filter(function (o) { return o.want === kind; })[0];
      if (same) return 'customer' + same.slot;
      var at = this.hand.i;
      if (this.hand.kind === 'cup') {
        var odd = orders.filter(function (o) { return isDrink(o.want) && self.cupFor(o.want) === at && topFor(o); })[0];
        return odd ? topFor(odd) : 'cup' + at;
      }
      var theirs = orders.filter(function (o) { return o.plate === at; })[0];
      if (theirs && topFor(theirs)) {
        var next = topFor(theirs);
        return this.decorating() === at && !/^(frost|deco)_/.test(next) ? 'plate' + at : next;   // the tray is hidden: put it down first
      }
      if (this.plain(at) && this.towerWanted()) { var other = plains().filter(function (k) { return k !== at; })[0]; if (other !== undefined) return 'plate' + other; }
      return free < 0 && !m.taken[at] ? 'bin' : 'plate' + at;
    }
    for (i = 0; i < orders.length; i++) if (this.readyFor(orders[i].want)) return 'customer' + orders[i].slot;
    if (free >= 0) {
      for (i = 0; i < stages.length; i++) if (stages[i] === 'dark') return 'cook' + i;
      for (i = 0; i < stages.length; i++) if (stages[i] === 'ready') return 'cook' + i;
    }
    for (i = 0; i < stages.length; i++) if (stages[i] === 'open') return 'cook' + i;
    for (i = 0; i < orders.length; i++) if (topFor(orders[i])) return parse(orders[i].want).base === 'cupcake' ? 'plate' + orders[i].plate : topFor(orders[i]);   // pick it up first
    if (this.towerWanted() && plains().length >= 2) return 'plate' + plains()[0];
    for (i = 0; i < orders.length; i++) {
      var w = parse(orders[i].want);
      if (isIce(w.base) && orders[i].plate === undefined && free >= 0) return w.base;
    }
    if (want && empty >= 0) return want + 'mix';
    for (i = 0; i < orders.length; i++) {            // fill a cup someone is waiting for
      if (!isDrink(orders[i].want) || this.cupFor(orders[i].want) >= 0) continue;
      var b = parse(orders[i].want).base, c = mine[i];
      if (c !== undefined) { if (!this.cups[c].blend) return 'cup' + c; continue; }
      if (this.has(b) && this.cups.indexOf(null) >= 0) return this.kit.truck && b !== this.side ? 'flip' : 'jug_' + b;
    }
    if (free < 0 && short.pancake + short.waffle + short.muffin + short.taco > 0) {
      for (i = 0; i < this.plates.length; i++) if (!m.taken[i]) return 'plate' + i;
    }
    return null;
  };

  P.act = function (id) {
    if (!id) return;
    var mix = /^(pancake|waffle|muffin|taco)mix$/.exec(id);
    if (mix) return this.tapMix(mix[1]);
    var jug = /^jug_(lemon|cocoa|milk|soda|lemonade)$/.exec(id);
    if (jug) return this.pressJug(jug[1]);
    if (id === 'flip') { this.side = this.side === 'soda' ? 'lemonade' : 'soda'; return this.emit('swap', { side: this.side }); }
    if (id === 'bin') return this.tapBin();
    var frost = /^(stop:)?frost(?:_(f[a-z]+))?$/.exec(id);
    if (frost) return frost[1] ? this.stopFrost() : this.startFrost(frost[2]);
    var deco = /^deco_(cherry|star|candle)$/.exec(id);
    if (deco) return this.decorate(deco[1]);
    if (id === 'chef') return this.shoo();
    if (this.cfg.toppings.indexOf(id) >= 0) return this.tapTop(id);
    var m = /^(stop:)?(cook|plate|customer|cup)(\d+)$/.exec(id);
    if (!m) return;
    var i = +m[3];
    if (m[1]) return this.release(i);
    if (m[2] === 'cup') return this.press(i);
    if (m[2] === 'cook') return this.tapCooker(i);
    if (m[2] === 'plate') return this.tapPlate(i);
    return this.tapCustomer(i);
  };

  var api = { available: available, leadsTo: leadsTo, isIce: isIce, isMenu: isMenu, chestPrize: chestPrize, Shop: Shop, level: level, kit: kit, plan: plan, parse: parse, isDrink: isDrink, isSweet: isSweet, counts: counts, plateKey: plateKey };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Logic = api;
})(this);
