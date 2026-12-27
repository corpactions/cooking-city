/* The rules of one shop, with no screen or sound, so one or two can run at once
   and a computer player can test them. Actions add to `events`; the screen reads them. */
(function (root) {
  'use strict';

  function level(config, stars) {
    var n = 1;
    while (n < config.levels.length && stars >= config.levels[n]) n++;
    return n;
  }

  /* An order is written "pancake+cream+berry". Drinks are "lemon" and "cocoa", and the
     professor's drinks have toppings too: "lemon+blue". */
  function parse(want) { var a = want.split('+'); return { base: a[0], tops: a.slice(1) }; }
  function isDrink(want) { var b = want.split('+')[0]; return b === 'lemon' || b === 'cocoa'; }
  var VISITORS = typeof require === 'function' && typeof module === 'object' ? require('./visitors.js') : root.VISITORS;
  var ANIMAL = /^(cat|bunny|bear|panda|fox|mouse|pig|koala|frog|tiger|polar|raccoon|lion|hamster|wolf|monkey|deer)$/;
  function plateKey(cfg, p) {
    return [p.base].concat(cfg.toppings.filter(function (t) { return p.tops.indexOf(t) >= 0; })).join('+');
  }

  /* What she owns and what her level brings, for one day in the shop. */
  function kit(config, up, extra) {
    var k = config.kitchen, U = config.unlock;
    up = up || {};
    extra = extra || {};
    var level = extra.level || 1;
    var o = {
      level: level,
      spots: 1 + (up.spot || 0),
      irons: up.irons || 0,
      lemons: 1 + (up.taps || 0),
      cocoas: up.cocoa || 0,
      plates: config.plateSlots + (up.plates || 0),
      speed: 1 + (up.fast || 0) * k.fast.speed,
      iron: 1 + (up.iron || 0) * k.iron.speed,
      warm: (up.warm || 0) * k.warm.seconds,
      lemonFill: config.lemonFill - (up.jug || 0) * k.jug.fill,
      cocoaFill: config.cocoaFill,
      patience: 1 + ['sofa', 'seat', 'music', 'jukebox', 'aquarium'].reduce(function (s, n) { return s + (up[n] || 0) * k[n].patience; }, 0),
      tip: (up.tipjar || 0) * k.tipjar.tip,
      register: (up.register || 0) * k.register.coins,
      combo: (up.balloons || 0) * k.balloons.seconds,
      toppings: config.toppings.filter(function (t) { return level >= U[t] || up[t]; })
    };
    Object.keys(extra).forEach(function (key) { o[key] = extra[key]; });
    o.waffle = o.irons > 0;
    o.cocoa = o.cocoas > 0;
    return o;
  }

  /* A repeatable random number, so a day looks the same if she starts it again. */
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
    var count = row.count + h.extra + (special === 'parade' ? 2 : 0), length = count * config.secondsPerCustomer, list = [];
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function share(table) { var best = 0; Object.keys(table).forEach(function (l) { if (k.level >= +l) best = table[l]; }); return best; }
    function food() {
      var base = k.waffle && rnd() < 0.4 ? 'waffle' : 'pancake';
      var tops = [];
      if (k.toppings.length && rnd() < (special === 'sweet' ? 0.95 : 0.66)) tops.push(pick(k.toppings));
      if (tops.length && k.toppings.length > 1 && rnd() < share(config.twoToppingShare)) {
        var other = pick(k.toppings.filter(function (t) { return t !== tops[0]; }));
        tops.push(other);
      }
      return plateKey(config, { base: base, tops: tops });
    }
    function drink() { return k.cocoa && (h.favor === 'cocoa' ? rnd() < 0.8 : rnd() < 0.3) ? 'cocoa' : 'lemon'; }
    function one() {
      var drinkChance = h.favor === 'lemon' || h.favor === 'cocoa' ? 0.55 : h.favor === 'pancake' ? 0.15 : 0.28;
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
      if (i > 1 && rnd() < row.two) {
        want.push(isDrink(want[0]) ? food() : drink());
        var three = config.threeOrders;
        if (k.level >= three.fromLevel && rnd() < three.share) want.push(rnd() < 0.5 ? food() : drink());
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
    this.plan = opts.customers || plan(config, day, this.kit, opts.hint, opts.seed, { special: this.special, visitors: opts.visitors });
    this.until = {};                                 // visitor powers and when they wear off
    this.stock = opts.stock || null;                 // null: food is paid for as it is used
    this.next = 0;
    this.t = 0;
    this.lastServe = -99;
    this.arrivedAt = 0;
    this.luck = opts.luck || Math.random;
    this.magicAt = null;
    this.run = [];                                   // when the people in her current streak were served
    this.chests = 0;                                 // streak chests given today
    this.emptyAt = 0;                                // when the shop last emptied; null while someone is there
    this.slots = [];
    for (var i = 0; i < config.customerSlots; i++) this.slots.push(null);
    function empty(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
    this.plates = empty(this.kit.plates, null);
    this.spots = empty(this.kit.spots, null);
    this.irons = empty(this.kit.irons, null);        // each { closed, time }
    this.glasses = empty(this.kit.lemons, 0);        // 0 empty .. 1 full to the brim
    this.mugs = empty(this.kit.cocoas, 0);
    this.pouring = {};                               // 'lemon0': true while she holds it
    this.drinkTops = {};                             // 'lemon0': ['blue']
    this.met = [];                                   // rare visitors seen today
    this.hand = null;                                // { kind:'plate', i }, { kind:'lemon' | 'cocoa', i } or { kind:'batter' }
    this.closed = false;
    this.events = [];
    this.stats = { moneyIn: 0, food: 0, stars: 0, served: 0, missed: 0, wrong: 0, burnt: 0, burntCost: 0, soldOut: 0,
      binned: 0, spilled: 0, wasted: 0, leftover: 0, lemons: 0, pancakes: 0, waffles: 0, tips: 0,
      quick: 0, topped: 0, bonus: 0 };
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
      if (k === 'toppings') return self.kit.toppings.length && self.plates.some(function (p) { return p && !p.tops.length; });
      if (k === 'cook') return self.spots.some(Boolean) || self.irons.some(Boolean);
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

  /* How her streak stands: people so far, and how much of the time is left (1 to 0). */
  P.streak = function () {
    var S = this.cfg.chest.streak, t = this.t;
    if (this.practice || this.kit.level < S.fromLevel || this.chests >= S.perDay) return { count: 0, need: S.need, left: 0 };
    var run = this.run.filter(function (at) { return t - at < S.secs; });
    return { count: run.length, need: S.need, left: run.length ? 1 - (t - run[0]) / S.secs : 0 };
  };

  P.keepStreak = function () {
    var S = this.cfg.chest.streak, t = this.t;
    if (this.practice || this.kit.level < S.fromLevel || this.chests >= S.perDay) return;
    this.run = this.run.filter(function (at) { return t - at < S.secs; });
    this.run.push(t);
    if (this.run.length < S.need) return;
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

  P.has = function (key) { return !this.stock || this.stock[key] > 0; };
  P.on = function (power) { return (this.until[power] || 0) > this.t; };

  P.drinkKey = function (kind, i) {
    var tops = this.drinkTops[kind + i] || [];
    return [kind].concat(this.cfg.toppings.filter(function (t) { return tops.indexOf(t) >= 0; })).join('+');
  };
  /* A full glass that could still become this drink order, or -1. */
  P.glassFor = function (want) {
    var w = parse(want), best = -1, most = -1, a = this.drinks(w.base);
    for (var i = 0; i < a.length; i++) {
      if (!this.isFull(w.base, i)) continue;
      var tops = this.drinkTops[w.base + i] || [];
      if (tops.every(function (t) { return w.tops.indexOf(t) >= 0; }) && tops.length > most) { best = i; most = tops.length; }
    }
    return best;
  };

  /* Takes one serving from the cupboard, or pays for it on the days food is bought for her. */
  P.use = function (key, cost) {
    if (this.practice) return true;
    if (this.stock) {
      if (!(this.stock[key] > 0)) { this.emit('soldOut', { key: key }); return false; }
      this.stock[key]--;
    } else this.stats.food += cost;
    return true;
  };

  P.stageOf = function (i) {
    var s = this.spots[i];
    if (!s) return null;
    var c = this.cfg.cook, k = this.kit;
    var golden = c.golden / k.speed;
    var dark = golden + c.window - (k.level - 1) * c.windowPerLevel + k.warm;
    return s.time >= dark + c.darkFor ? 'burnt' : s.time >= dark ? 'dark' : s.time >= golden ? 'golden'
      : s.time >= c.bubbles / k.speed ? 'bubbles' : 'raw';
  };

  P.ironStage = function (i) {
    var s = this.irons[i || 0];
    if (!s) return 'empty';
    if (!s.closed) return 'filled';
    var w = this.cfg.waffle, ready = w.ready / this.kit.speed / this.kit.iron, dark = ready + w.window + this.kit.warm;
    return s.time >= dark + w.darkFor ? 'burnt' : s.time >= dark ? 'dark' : s.time >= ready ? 'ready' : 'cooking';
  };

  P.drinks = function (kind) { return kind === 'lemon' ? this.glasses : this.mugs; };
  P.isFull = function (kind, i) { var v = this.drinks(kind)[i]; return v >= this.cfg.pour.good && v <= this.cfg.pour.over; };

  P.canMake = function (want) {
    var self = this, w = parse(want);
    if (isDrink(want)) return this.drinks(w.base).length > 0 && (this.has(w.base) || this.drinks(w.base).some(function (v) { return v > 0; })) &&
      w.tops.every(function (t) { return self.has(t); });
    var made = this.plates.some(function (p) { return p && self.fits(p, w); });
    var cooking = w.base === 'pancake' ? this.spots.some(Boolean) : this.irons.some(Boolean);
    return (made || cooking || this.has('batter')) && w.tops.every(function (t) {
      return self.has(t) || self.plates.some(function (p) { return p && self.fits(p, w) && p.tops.indexOf(t) >= 0; });
    });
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
    var c = { who: p.who, items: p.want.map(function (w) { return { want: w, done: false }; }), left: patience, patience: patience };
    var self = this;
    if (!this.practice && !p.want.every(function (w) { return self.canMake(w); })) {
      c.soldOut = true;
      c.left = this.cfg.soldOutSeconds;
      this.stats.soldOut++;
    }
    if (!this.practice && !VISITORS.byId[c.who] && this.day >= this.cfg.unicorn.fromDay) this.luckyTurn(c);
    var rare = VISITORS.byId[c.who];
    if (rare) {                                      // visitors are in no rush
      mood = '';
      c.rare = true; c.soldOut = false;
      c.patience = c.left = (this.patience + (c.items.length - 1) * this.cfg.patiencePerItem) * this.cfg.visitors.patience;
      this.met.push(c.who);
    }
    this.slots[free] = c;
    this.arrivedAt = this.t;
    this.emptyAt = null;
    this.emit('arrive', { slot: free, who: c.who, soldOut: !!c.soldOut, temper: mood, rare: !!rare });
    return true;
  };

  /* Now and then the unicorn, or the professor, takes this turn in the line. */
  P.luckyTurn = function (c) {
    var roll = this.luck(), u = this.cfg.unicorn, m = this.cfg.mixup;
    var here = function (who) { return this.slots.some(function (s) { return s && s.who === who; }); }.bind(this);
    if (roll < u.chance && this.magicAt === null && !here('unicorn')) {
      c.who = 'unicorn';
      this.magicAt = this.t + u.wait;
    } else if (roll >= u.chance && roll < u.chance + m.chance && this.kit.level >= m.fromLevel && !here('mixup')) {
      var self = this, tops = this.kit.toppings.filter(function (t) { return self.has(t); });
      var drinks = ['lemon', 'cocoa'].filter(function (d) { return self.drinks(d).length && self.has(d); });
      if (!tops.length || !drinks.length) return;
      var odd = drinks[Math.floor(this.luck() * drinks.length)] + '+' + tops[Math.floor(this.luck() * tops.length)];
      c.who = 'mixup';
      c.items = [{ want: odd, done: false }];
    }
  };

  /* When the next customer walks in: on the timetable, or sooner if she is not busy. */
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

    for (i = 0; i < this.spots.length; i++) {
      if (!this.spots[i]) continue;
      var before = this.stageOf(i);
      this.spots[i].time += dt * (this.on('fast') ? 2 : 1);
      if (this.on('cool')) this.spots[i].time = Math.min(this.spots[i].time, cfg.cook.golden / this.kit.speed + 0.5);
      if (this.practice) this.spots[i].time = Math.min(this.spots[i].time, cfg.cook.golden / this.kit.speed + 0.5);
      var after = this.stageOf(i);
      if (after !== before) {
        this.emit('stage', { stage: after, spot: i });
        if (after === 'burnt' && !this.practice) { this.stats.burnt++; this.stats.burntCost += cfg.cost.pancake; }
      }
    }
    for (i = 0; i < this.irons.length; i++) {
      var iron = this.irons[i];
      if (!iron || !iron.closed) continue;
      var was = this.ironStage(i);
      iron.time += dt * (this.on('fast') ? 2 : 1);
      if (this.on('cool')) iron.time = Math.min(iron.time, cfg.waffle.ready / this.kit.speed / this.kit.iron + 0.5);
      if (this.practice) iron.time = Math.min(iron.time, cfg.waffle.ready / this.kit.speed / this.kit.iron + 0.5);
      var now = this.ironStage(i);
      if (now !== was) {
        this.emit('iron', { stage: now, iron: i });
        if (now === 'burnt' && !this.practice) { this.stats.burnt++; this.stats.burntCost += cfg.cost.waffle; }
      }
    }

    var self = this;
    Object.keys(this.pouring).forEach(function (id) { self.fill(id, dt); });
    Object.keys(this.until).forEach(function (p) {
      if (self.until[p] <= self.t) { delete self.until[p]; self.emit('powerEnd', { power: p }); }
    });

    for (i = 0; i < this.slots.length; i++) {
      var c = this.slots[i];
      if (!c || this.practice) continue;
      if (c.staying !== undefined) {                 // the unicorn, having a look round
        if (this.t >= c.staying) { this.slots[i] = null; this.emit('leave', { slot: i, who: c.who, happy: true }); }
        continue;
      }
      if (!this.on('freeze')) c.left -= dt;
      if (c.left <= 0) this.leaveSad(i);
    }

    if (!this.practice && this.next >= this.plan.length && this.slots.every(function (s) { return !s; })) {
      var left = 0;
      this.spots.forEach(function (s, j) { if (s && self.stageOf(j) !== 'burnt') left += cfg.cost.pancake; });
      this.irons.forEach(function (s, j) { if (s && self.ironStage(j) !== 'burnt') left += cfg.cost.waffle; });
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
    return p.tops.reduce(function (sum, t) { return sum + price[t]; }, price[p.base]);
  };

  /* With only griddles, one tap on the batter pours. Once there is a waffle iron too,
     she picks up the batter and then taps where it goes: a griddle or the iron. */
  P.tapBatter = function () {
    if (!this.kit.waffle) {
      var free = this.spots.indexOf(null);
      return free < 0 ? this.emit('griddleBusy') : this.pourPancake(free);
    }
    if (!this.has('batter')) return this.emit('soldOut', { key: 'batter' });
    this.hand = this.holding('batter') ? null : { kind: 'batter' };
    this.emit('select');
  };
  P.holding = function (kind) { return !!(this.hand && this.hand.kind === kind); };
  P.pourPancake = function (i) {
    if (!this.use('batter', this.cfg.cost.pancake)) return;
    this.spots[i] = { time: 0 };
    this.emit('pour', { spot: i });
  };

  P.tapSpot = function (i) {
    var s = this.stageOf(i);
    if (!s) {
      if (!this.holding('batter')) return this.emit('griddleEmpty', { spot: i });
      this.hand = null;
      return this.pourPancake(i);
    }
    if (s === 'raw' || s === 'bubbles') return this.emit('wiggle', { spot: i });
    if (s === 'burnt') return this.scrape(i);
    var j = this.plates.indexOf(null);
    if (j < 0) return this.emit('platesFull');
    this.plates[j] = { base: 'pancake', tops: [] };
    this.spots[i] = null;
    this.stats.pancakes++;
    this.emit('flip', { plate: j, spot: i, base: 'pancake' });
  };

  /* A waffle iron: tap to pour, tap to close the lid, tap to open when the light says so. */
  P.tapIron = function (i) {
    if (i >= this.irons.length) return this.emit('nothing');
    var s = this.ironStage(i);
    if (s === 'empty') {
      if (!this.holding('batter')) return this.emit('griddleEmpty');
      this.hand = null;
      if (!this.use('batter', this.cfg.cost.waffle)) return;
      this.irons[i] = { closed: false, time: 0 };
      return this.emit('ironPour', { iron: i });
    }
    if (s === 'filled') { this.irons[i].closed = true; return this.emit('lid', { iron: i }); }
    if (s === 'cooking') return this.emit('ironWait', { iron: i });
    if (s === 'burnt') return this.scrapeIron(i);
    var j = this.plates.indexOf(null);
    if (j < 0) return this.emit('platesFull');
    this.plates[j] = { base: 'waffle', tops: [] };
    this.irons[i] = null;
    this.stats.waffles++;
    this.emit('flip', { plate: j, iron: i, base: 'waffle' });
  };

  /* Drinks: she holds the glass while it fills and lets go at the green line. A full one is tapped to pick it up. */
  P.press = function (kind, i) {
    if (i >= this.drinks(kind).length) return this.emit('nothing');
    if (this.isFull(kind, i)) return this.tapDrink(kind, i);
    if (this.drinks(kind)[i] === 0) { if (!this.use(kind, this.cfg.cost[kind])) return; delete this.drinkTops[kind + i]; }
    this.pouring[kind + i] = true;
    this.emit('pourStart', { key: kind, i: i });
  };
  P.fill = function (id, dt) {
    var kind = id.slice(0, -1), i = +id.slice(-1), a = this.drinks(kind), pour = this.cfg.pour;
    var was = a[i], v = was + dt / (kind === 'lemon' ? this.kit.lemonFill : this.kit.cocoaFill);
    if (this.practice) v = Math.min(v, 1);           // nothing can spill while she is learning
    a[i] = v;
    if (was < pour.good && v >= pour.good) this.emit('lemonReady', { key: kind, i: i });
    if (v > pour.over) {
      a[i] = 0;
      delete this.pouring[id];
      this.stats.spilled++;
      this.stats.wasted += this.cfg.cost[kind];
      this.emit('spill', { key: kind, i: i });
    }
  };
  P.release = function (kind, i) {
    if (!this.pouring[kind + i]) return;
    delete this.pouring[kind + i];
    this.emit('pourStop', { key: kind, i: i, full: this.isFull(kind, i) });
  };

  P.lose = function (coins, from) {
    this.stats.binned++;
    this.stats.wasted += this.practice ? 0 : coins;
    this.emit('bin', { from: from, coins: coins });
  };
  P.scrape = function (i) { this.spots[i] = null; this.lose(this.cfg.cost.pancake, 'spot' + i); };
  P.scrapeIron = function (i) { this.irons[i] = null; this.lose(this.cfg.cost.waffle, 'iron' + i); };

  /* Which plate each waiting order is best served by, most urgent order first. */
  P.match = function () {
    var self = this, orders = [], taken = [];
    this.slots.forEach(function (c, slot) {
      if (c && !c.soldOut) c.items.forEach(function (it) { if (!it.done) orders.push({ want: it.want, slot: slot, left: c.left }); });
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
    return p.base === w.base && p.tops.every(function (t) { return w.tops.indexOf(t) >= 0; });
  };

  P.missing = function (p, want) {
    return parse(want).tops.filter(function (t) { return p.tops.indexOf(t) < 0; });
  };

  P.tapTop = function (t) {
    if (this.kit.toppings.indexOf(t) < 0) return this.emit('nothing');
    var self = this;
    function open(p) { return p && p.tops.length < self.cfg.maxToppings && p.tops.indexOf(t) < 0; }
    var i = -1, glass = null;
    if (this.hand && this.hand.kind === 'plate' && open(this.plates[this.hand.i])) i = this.hand.i;
    if (this.hand && (this.hand.kind === 'lemon' || this.hand.kind === 'cocoa')) {
      var held = this.hand.kind + this.hand.i;
      var kind = this.hand.kind, ordered = this.slots.some(function (c) {    // only if someone ordered it that way
        return c && c.items.some(function (it) { return !it.done && isDrink(it.want) && parse(it.want).base === kind && parse(it.want).tops.indexOf(t) >= 0; });
      });
      if (ordered && (this.drinkTops[held] || []).indexOf(t) < 0 && (this.drinkTops[held] || []).length < this.cfg.maxToppings) glass = held;
    }
    if (i < 0 && !glass) {                           // whatever someone is waiting for
      this.match().orders.some(function (o) {
        if (isDrink(o.want)) {
          var w = parse(o.want), g = self.glassFor(o.want);
          if (g < 0 || w.tops.indexOf(t) < 0 || (self.drinkTops[w.base + g] || []).indexOf(t) >= 0) return false;
          glass = w.base + g;
          return true;
        }
        if (o.plate === undefined || self.missing(self.plates[o.plate], o.want).indexOf(t) < 0) return false;
        i = o.plate;
        return true;
      });
    }
    if (glass) {
      if (!this.use(t, this.cfg.cost[t])) return;
      (this.drinkTops[glass] = this.drinkTops[glass] || []).push(t);
      return this.emit('topDrink', { key: glass.slice(0, -1), i: +glass.slice(-1), top: t });
    }
    if (i < 0) this.plates.some(function (p, k) { if (open(p) && !p.tops.length) { i = k; return true; } return false; });
    if (i < 0) this.plates.some(function (p, k) { if (open(p)) { i = k; return true; } return false; });
    if (i < 0) return this.emit('needPlate');
    if (!this.use(t, this.cfg.cost[t])) return;
    this.plates[i].tops.push(t);
    this.emit('top', { plate: i, top: t });
  };

  P.tapPlate = function (i) {
    if (!this.plates[i]) return this.emit('nothing');
    var same = this.hand && this.hand.kind === 'plate' && this.hand.i === i;
    this.hand = same ? null : { kind: 'plate', i: i };
    this.emit('select');
  };

  P.tapDrink = function (kind, i) {
    if (!this.isFull(kind, i)) return this.emit(this.has(kind) ? 'pouring' : 'soldOut', { key: kind, i: i });
    var same = this.hand && this.hand.kind === kind && this.hand.i === i;
    this.hand = same ? null : { kind: kind, i: i };
    this.emit('select');
  };

  P.tapBin = function () {
    var i;
    for (i = 0; i < this.spots.length; i++) if (this.stageOf(i) === 'burnt') return this.scrape(i);  // smoke first
    for (i = 0; i < this.irons.length; i++) if (this.ironStage(i) === 'burnt') return this.scrapeIron(i);
    if (this.hand && this.hand.kind === 'plate') {
      var from = this.hand.i, coins = this.plateCost(this.plates[from]);
      this.plates[from] = null;
      this.hand = null;
      return this.lose(coins, from);
    }
    if (this.hand && (this.hand.kind === 'lemon' || this.hand.kind === 'cocoa')) {
      var kind = this.hand.kind, n = this.hand.i, self = this;
      var cost = (this.drinkTops[kind + n] || []).reduce(function (sum, t) { return sum + self.cfg.cost[t]; }, this.cfg.cost[kind]);
      this.drinks(kind)[n] = 0;
      delete this.drinkTops[kind + n];
      delete this.pouring[kind + n];
      this.hand = null;
      return this.lose(cost, kind + n);
    }
    this.hand = null;
    this.emit('binEmpty');
  };

  P.wantOf = function (give) {
    return give.kind === 'plate' ? plateKey(this.cfg, this.plates[give.i]) : this.drinkKey(give.kind, give.i);
  };

  /* A ready item for this order, or null. */
  P.readyFor = function (want) {
    if (isDrink(want)) {
      var base = parse(want).base;
      for (var d = 0; d < this.drinks(base).length; d++) if (this.isFull(base, d) && this.drinkKey(base, d) === want) return { kind: base, i: d };
      return null;
    }
    for (var i = 0; i < this.plates.length; i++)
      if (this.plates[i] && plateKey(this.cfg, this.plates[i]) === want) return { kind: 'plate', i: i };
    return null;
  };

  P.tapCustomer = function (slot) {
    var c = this.slots[slot];
    if (!c || c.soldOut || c.who === 'unicorn') return this.emit('nothing');
    var pending = c.items.filter(function (it) { return !it.done; });
    if (this.holding('batter')) this.hand = null;       // batter is not something to hand over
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
      if (c.who === 'unicorn') {                     // she pays, then stays to visit
        var coins = c.items.reduce(function (s, it) { it.done = true; return s + self.platePrice(parse(it.want)); }, 10);
        c.staying = self.t + self.cfg.unicorn.stays;
        self.stats.moneyIn += coins;
        self.stats.stars++;
        self.stats.served++;
        return self.emit('serve', { slot: i, want: c.items[0].want, coins: coins, tip: 0, combo: 0, done: true, from: { kind: 'magic' } });
      }
      self.slots[i].items.filter(function (it) { return !it.done; }).forEach(function (it) { self.serve(i, it, { kind: 'magic' }); });
    });
    this.hand = held;
  };

  P.serve = function (slot, item, give) {
    var c = this.slots[slot], cfg = this.cfg, coins = this.platePrice(parse(item.want));
    if (parse(item.want).tops.length) this.stats.topped++;
    if (give.kind === 'plate') {
      this.plates[give.i] = null;
    } else if (give.kind !== 'magic') {
      this.drinks(give.kind)[give.i] = 0;             // the drink was paid for when it was poured
      delete this.drinkTops[give.kind + give.i];
      delete this.pouring[give.kind + give.i];
      if (give.kind === 'lemon') this.stats.lemons++;
    }
    if (this.special === 'birthday') coins += 1;
    this.hand = null;
    item.done = true;
    var done = c.items.every(function (it) { return it.done; });
    var tip = 0, combo = 0;
    if (done && !this.practice) {
      if (c.left / c.patience >= cfg.tipIfPatienceAbove) tip = cfg.tip + this.kit.tip + (this.special === 'animals' ? 1 : 0);
      if (this.t - this.lastServe <= cfg.comboSeconds + this.kit.combo) { combo = cfg.comboBonus; this.stats.quick++; }
      this.lastServe = this.t;
      this.stats.stars++;
      this.stats.served++;
      coins += this.kit.register + (this.on('honey') ? 3 : 0) + (this.on('colors') ? 2 : 0);
      this.stats.tips += tip + combo;
    }
    if (this.on('double')) coins *= 2;
    if (!this.practice) this.stats.moneyIn += coins + tip + combo;
    this.emit('serve', { slot: slot, want: item.want, coins: coins, tip: tip, combo: combo, done: done, from: give });
    if (done) {
      this.slots[slot] = null;
      this.emit('leave', { slot: slot, who: c.who, happy: true });
      if (c.rare && !this.practice) this.power(c.who, slot);
      this.keepStreak();
    }
  };

  P.bonus = function (coins) {
    this.stats.moneyIn += coins;
    this.stats.bonus += coins;
  };

  /* What a visitor does for her once their order is in their hands. All of it helps. */
  P.power = function (who, slot) {
    var v = VISITORS.byId[who], self = this, cfg = this.cfg, i;
    if (!v || v.power === 'magic') return;
    var e = { power: v.power, who: who, slot: slot };
    if (v.secs) this.until[v.power] = this.t + v.secs;
    if (v.power === 'coins' && who === 'pirate') this.openChest('pirate', 'big');   // his treasure is always the big chest
    else if (v.power === 'coins') { e.coins = v.coins; this.bonus(v.coins); }
    if (v.power === 'royal') { e.coins = 40; this.bonus(40); }
    if (v.power === 'stars') { e.stars = v.stars; this.stats.stars += v.stars; }
    if (v.power === 'cook') {                        // everything cooking turns golden, and stays so a moment
      this.spots.forEach(function (s) { if (s) s.time = Math.max(Math.min(s.time, cfg.cook.golden / self.kit.speed), cfg.cook.golden / self.kit.speed); });
      this.irons.forEach(function (s) { if (s) { s.closed = true; s.time = cfg.waffle.ready / self.kit.speed / self.kit.iron; } });
      this.until.cool = this.t + v.secs;
    }
    if (v.power === 'fill') {
      ['lemon', 'cocoa'].forEach(function (kind) {
        var a = self.drinks(kind);
        for (var i = 0; i < a.length; i++) { delete self.pouring[kind + i]; a[i] = 0.95; }
      });
    }
    if (v.power === 'toppings') {                    // every plate gets the topping someone is waiting for
      this.match().orders.forEach(function (o) {
        if (o.plate !== undefined) self.plates[o.plate].tops = parse(o.want).tops.slice();
      });
      this.plates.forEach(function (p) { if (p && !p.tops.length && self.kit.toppings.length) p.tops.push(self.kit.toppings[0]); });
    }
    if (v.power === 'boo') {                         // the one who has waited longest gets their whole order
      var other = null;
      this.slots.forEach(function (c, j) { if (c && !c.soldOut && c.who !== 'unicorn' && (other === null || c.left < self.slots[other].left)) other = j; });
      if (other !== null) {
        var held = this.hand;
        e.target = other;
        this.slots[other].items.filter(function (it) { return !it.done; }).forEach(function (it) { self.serve(other, it, { kind: 'magic' }); });
        this.hand = held;
      }
    }
    if (v.power === 'beam' || v.power === 'jars') {
      var keys = v.power === 'jars' ? ['lemon', 'cocoa'] : ['batter', 'lemon'].concat(this.kit.toppings);
      if (this.stock) keys.forEach(function (k) { if (k !== 'cocoa' || self.kit.cocoa) self.stock[k] = (self.stock[k] || 0) + v.packs; });
      else { e.coins = 20; this.bonus(20); }
    }
    if (v.power === 'rescue') {                      // burnt food gone, and a pancake on every empty plate
      for (i = 0; i < this.spots.length; i++) if (this.stageOf(i) === 'burnt') this.spots[i] = null;
      for (i = 0; i < this.irons.length; i++) if (this.ironStage(i) === 'burnt') this.irons[i] = null;
      for (i = 0; i < this.plates.length; i++) if (!this.plates[i]) this.plates[i] = { base: 'pancake', tops: [] };
    }
    if (v.power === 'rush') {                        // a few more people come in: more to earn
      var last = this.plan.length ? this.plan[this.plan.length - 1].at : this.t;
      for (i = 0; i < v.extra; i++) this.plan.push({ at: Math.max(this.t, last) + 4 * (i + 1), who: PEOPLE[Math.floor(this.luck() * PEOPLE.length)], want: ['pancake'] });
    }
    this.emit('power', e);
  };

  /* The next useful tap, used by the pointing hand and by the test player.
     While something is pouring the answer is 'stop:lemon0' once it is at the line. */
  P.hint = function () {
    var self = this, i, stages = this.spots.map(function (s, j) { return self.stageOf(j); });
    var irons = this.irons.map(function (s, j) { return self.ironStage(j); });
    var held = Object.keys(this.pouring)[0];
    if (held) return this.drinks(held.slice(0, -1))[+held.slice(-1)] >= 0.9 ? 'stop:' + held : null;
    for (i = 0; i < stages.length; i++) if (stages[i] === 'burnt') return 'griddle' + i;
    if (irons.indexOf('burnt') >= 0) return 'iron' + irons.indexOf('burnt');

    var m = this.match(), orders = m.orders, free = this.plates.indexOf(null);
    function topFor(o) {                             // the topping this order's plate or glass still needs
      if (isDrink(o.want)) {
        var w = parse(o.want), g = self.glassFor(o.want);
        if (g < 0) return null;
        return w.tops.filter(function (t) { return (self.drinkTops[w.base + g] || []).indexOf(t) < 0 && self.has(t); })[0] || null;
      }
      if (o.plate === undefined) return null;
      return self.missing(self.plates[o.plate], o.want).filter(function (t) { return self.has(t); })[0] || null;
    }

    var short = { pancake: 0, waffle: 0 }, drinks = { lemon: 0, cocoa: 0 };
    orders.forEach(function (o) {
      if (isDrink(o.want)) drinks[parse(o.want).base]++;
      else if (o.plate === undefined) short[parse(o.want).base]++;
    });
    var cooking = this.spots.filter(Boolean).length, ironing = this.irons.filter(Boolean).length;
    var pour = short.pancake > cooking && cooking < this.spots.length ? 'griddle' + this.spots.indexOf(null)
      : short.waffle > ironing && irons.indexOf('empty') >= 0 ? 'iron' + irons.indexOf('empty') : null;

    if (this.holding('batter') && pour) return pour;
    if (this.hand && this.hand.kind !== 'batter') {
      var kind = this.wantOf(this.hand);
      var same = orders.filter(function (o) { return o.want === kind; })[0];
      if (same) return 'customer' + same.slot;
      if (this.hand.kind !== 'plate') {
        var held2 = this.hand;
        var odd = orders.filter(function (o) { return isDrink(o.want) && self.glassFor(o.want) === held2.i && parse(o.want).base === held2.kind && topFor(o); })[0];
        return odd ? topFor(odd) : held2.kind + held2.i;
      }
      var at = this.hand.i;
      var mine = orders.filter(function (o) { return o.plate === at; })[0];
      if (mine && topFor(mine)) return topFor(mine);
      return free < 0 && !m.taken[at] ? 'bin' : 'plate' + at;
    }
    for (i = 0; i < orders.length; i++) if (this.readyFor(orders[i].want)) return 'customer' + orders[i].slot;
    if (free >= 0) {
      for (i = 0; i < stages.length; i++) if (stages[i] === 'dark') return 'griddle' + i;
      if (irons.indexOf('dark') >= 0) return 'iron' + irons.indexOf('dark');
      for (i = 0; i < stages.length; i++) if (stages[i] === 'golden') return 'griddle' + i;
      if (irons.indexOf('ready') >= 0) return 'iron' + irons.indexOf('ready');
    }
    if (irons.indexOf('filled') >= 0) return 'iron' + irons.indexOf('filled');
    for (i = 0; i < orders.length; i++) if (topFor(orders[i])) return topFor(orders[i]);

    if (pour && this.has('batter')) return 'batter';
    for (var kinds = ['lemon', 'cocoa'], k = 0; k < 2; k++) {       // fill a glass someone is waiting for
      var a = this.drinks(kinds[k]);
      if (!drinks[kinds[k]]) continue;
      for (i = 0; i < a.length; i++) if (a[i] > 0 || this.has(kinds[k])) return kinds[k] + i;
    }
    if (free < 0 && short.pancake + short.waffle > 0) {
      for (i = 0; i < this.plates.length; i++) if (!m.taken[i]) return 'plate' + i;
    }
    return null;
  };

  P.act = function (id) {
    if (!id) return;
    if (id === 'batter') return this.tapBatter();
    if (id === 'bin') return this.tapBin();
    if (this.cfg.toppings.indexOf(id) >= 0) return this.tapTop(id);
    var m = /^(stop:)?(griddle|iron|plate|customer|lemon|cocoa)(\d)$/.exec(id);
    if (!m) return;
    var i = +m[3];
    if (m[1]) return this.release(m[2], i);
    if (m[2] === 'lemon' || m[2] === 'cocoa') return this.press(m[2], i);
    if (m[2] === 'griddle') return this.tapSpot(i);
    if (m[2] === 'iron') return this.tapIron(i);
    if (m[2] === 'plate') return this.tapPlate(i);
    return this.tapCustomer(i);
  };

  var api = { chestPrize: chestPrize, Shop: Shop, level: level, kit: kit, plan: plan, parse: parse, isDrink: isDrink, plateKey: plateKey };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Logic = api;
})(this);
