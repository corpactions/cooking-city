/* The rules of one shop, with no screen or sound, so one or two can run at once
   and a computer player can test them. Actions add to `events`; the screen reads them. */
(function (root) {
  'use strict';

  function level(config, stars) {
    var n = 1;
    while (n < config.levels.length && stars >= config.levels[n]) n++;
    return n;
  }

  /* An order for a plate is written "pancake+cream+berry"; drinks are "lemon" and "cocoa". */
  function parse(want) { var a = want.split('+'); return { base: a[0], tops: a.slice(1) }; }
  function isDrink(want) { return want === 'lemon' || want === 'cocoa'; }
  function plateKey(cfg, p) {
    return [p.base].concat(cfg.toppings.filter(function (t) { return p.tops.indexOf(t) >= 0; })).join('+');
  }

  /* What the upgrades she owns do, for one day in the shop. */
  function kit(config, up, extra) {
    var k = config.kitchen;
    up = up || {};
    var o = {
      spots: 1 + (up.spot || 0),
      speed: 1 + (up.fast || 0) * k.fast.speed,
      warm: (up.warm || 0) * k.warm.seconds,
      lemonFill: config.lemonFill - (up.jug || 0) * k.jug.fill,
      cocoaFill: config.cocoaFill,
      patience: 1 + (up.sofa || 0) * k.sofa.patience + (up.seat || 0) * k.seat.patience + (up.music || 0) * k.music.patience,
      toppings: ['cream'],
      cocoa: !!up.cocoa,
      waffle: false,
      level: 1
    };
    extra = extra || {};
    Object.keys(extra).forEach(function (key) { o[key] = extra[key]; });
    if (extra.day >= config.unlock.berry) o.toppings.push('berry');
    if (up.blue) o.toppings.push('blue');
    if (up.choc) o.toppings.push('choc');
    return o;
  }

  /* A repeatable random number, so a day looks the same if she starts it again. */
  function random(seed) {
    var s = (seed % 2147483646) + 1;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  var PEOPLE = ['grandma', 'boy', 'girl', 'man', 'woman', 'cat'];

  /* Who comes in on a day, and what they ask for. */
  function plan(config, day, k, hint, seed) {
    if (config.days[day]) return config.days[day].customers.slice();
    var row = config.plan[day] || config.plan[7], rnd = random(day * 977 + (seed || 0) * 131);
    var h = config.hints[hint] || config.hints.sunny;
    var count = row[0] + h.extra, length = row[1], list = [];
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function share(table) { var best = 0; Object.keys(table).forEach(function (d) { if (day >= +d) best = table[d]; }); return best; }
    function food() {
      var base = k.waffle && rnd() < 0.4 ? 'waffle' : 'pancake';
      var tops = [];
      if (rnd() < 0.62) tops.push(pick(k.toppings));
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
    var last = '';
    for (var i = 0; i < count; i++) {
      var who = pick(PEOPLE.filter(function (p) { return p !== last; }));
      last = who;
      if (i === Math.floor(count * 0.6)) who = 'banker';
      var want = [one()];
      if (i > 1 && rnd() < share(config.twoItemShare)) want.push(isDrink(want[0]) ? food() : drink());
      list.push({ at: Math.round((1 + i * (length - 16) / count) * 10) / 10, who: who, want: want });
    }
    // on the day something is new, the first customer asks for just that
    if (day === config.unlock.berry) list[0].want = ['pancake+berry'];
    return list;
  }

  function Shop(config, day, opts) {
    opts = opts || {};
    this.cfg = config;
    this.day = day;
    this.kit = opts.kit || kit(config, {}, { day: day });
    this.practice = !!opts.practice;                 // "Try it": no timers, no coins at risk
    this.patience = Math.max(config.patienceFloor, config.patience * (opts.patienceScale || 1) * this.kit.patience);
    this.plan = opts.customers || plan(config, day, this.kit, opts.hint, opts.seed);
    this.stock = opts.stock || null;                 // null: food is paid for as it is used
    this.next = 0;
    this.t = 0;
    this.lastServe = -99;
    this.slots = [];
    for (var i = 0; i < config.customerSlots; i++) this.slots.push(null);
    this.plates = [];
    for (var j = 0; j < config.plateSlots; j++) this.plates.push(null);
    this.spots = [];
    for (var s = 0; s < this.kit.spots; s++) this.spots.push(null);
    this.iron = null;                                // { closed, time }
    this.glass = 0;                                  // 0 empty .. 1 full
    this.mug = 0;
    this.hand = null;                                // { kind:'plate', i } or { kind:'lemon' | 'cocoa' }
    this.closed = false;
    this.events = [];
    this.stats = { moneyIn: 0, food: 0, stars: 0, served: 0, missed: 0, wrong: 0, burnt: 0, burntCost: 0, soldOut: 0,
      binned: 0, wasted: 0, leftover: 0, lemons: 0, pancakes: 0, waffles: 0, tips: 0 };
  }

  var P = Shop.prototype;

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

  P.ironStage = function () {
    var s = this.iron;
    if (!s) return 'empty';
    if (!s.closed) return 'filled';
    var w = this.cfg.waffle, ready = w.ready / this.kit.speed, dark = ready + w.window + this.kit.warm;
    return s.time >= dark + w.darkFor ? 'burnt' : s.time >= dark ? 'dark' : s.time >= ready ? 'ready' : 'cooking';
  };

  P.canMake = function (want) {
    if (isDrink(want)) return this.has(want);
    var self = this, w = parse(want);
    var made = this.plates.some(function (p) { return p && self.fits(p, w); });
    var cooking = w.base === 'pancake' ? this.spots.some(Boolean) : !!this.iron;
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
    var patience = this.patience + (p.want.length - 1) * this.cfg.patiencePerItem;
    var c = { who: p.who, items: p.want.map(function (w) { return { want: w, done: false }; }), left: patience, patience: patience };
    var self = this;
    if (!this.practice && !p.want.every(function (w) { return self.canMake(w); })) {
      c.soldOut = true;
      c.left = this.cfg.soldOutSeconds;
      this.stats.soldOut++;
    }
    this.slots[free] = c;
    this.emit('arrive', { slot: free, who: p.who, soldOut: !!c.soldOut });
    return true;
  };

  P.tick = function (dt) {
    if (this.closed) return;
    this.t += dt;
    var cfg = this.cfg, i;

    while (this.next < this.plan.length && this.plan[this.next].at <= this.t) if (!this.arrive()) break;

    for (i = 0; i < this.spots.length; i++) {
      if (!this.spots[i]) continue;
      var before = this.stageOf(i);
      this.spots[i].time += dt;
      if (this.practice) this.spots[i].time = Math.min(this.spots[i].time, cfg.cook.golden / this.kit.speed + 0.5);
      var after = this.stageOf(i);
      if (after !== before) {
        this.emit('stage', { stage: after, spot: i });
        if (after === 'burnt' && !this.practice) { this.stats.burnt++; this.stats.burntCost += cfg.cost.pancake; }
      }
    }
    if (this.iron && this.iron.closed) {
      var was = this.ironStage();
      this.iron.time += dt;
      if (this.practice) this.iron.time = Math.min(this.iron.time, cfg.waffle.ready / this.kit.speed + 0.5);
      var now = this.ironStage();
      if (now !== was) {
        this.emit('iron', { stage: now });
        if (now === 'burnt' && !this.practice) { this.stats.burnt++; this.stats.burntCost += cfg.cost.waffle; }
      }
    }

    if (this.glass < 1 && this.has('lemon')) {
      this.glass = Math.min(1, this.glass + dt / this.kit.lemonFill);
      if (this.glass === 1) this.emit('lemonReady');
    }
    if (this.kit.cocoa && this.mug < 1 && this.has('cocoa')) {
      this.mug = Math.min(1, this.mug + dt / this.kit.cocoaFill);
      if (this.mug === 1) this.emit('lemonReady');
    }

    for (i = 0; i < this.slots.length; i++) {
      var c = this.slots[i];
      if (!c || this.practice) continue;
      c.left -= dt;
      if (c.left <= 0) this.leaveSad(i);
    }

    if (!this.practice && this.next >= this.plan.length && this.slots.every(function (s) { return !s; })) {
      var self = this, left = 0;
      this.spots.forEach(function (s, j) { if (s && self.stageOf(j) !== 'burnt') left += cfg.cost.pancake; });
      if (this.iron && this.ironStage() !== 'burnt') left += cfg.cost.waffle;
      this.plates.forEach(function (p) { if (p) left += self.plateCost(p); });
      this.stats.leftover = left;
      this.closed = true;
      this.emit('closed');
    }
  };

  P.leaveSad = function (i) {
    var c = this.slots[i];
    this.slots[i] = null;
    this.stats.missed++;
    this.emit('leave', { slot: i, who: c.who, happy: false, soldOut: c.soldOut });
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

  P.tapBatter = function () {
    var i = this.spots.indexOf(null);
    if (i < 0) return this.emit('griddleBusy');
    if (!this.use('batter', this.cfg.cost.pancake)) return;
    this.spots[i] = { time: 0 };
    this.emit('pour', { spot: i });
  };

  P.tapSpot = function (i) {
    var s = this.stageOf(i);
    if (!s) return this.emit('griddleEmpty', { spot: i });
    if (s === 'raw' || s === 'bubbles') return this.emit('wiggle', { spot: i });
    if (s === 'burnt') return this.scrape(i);
    var j = this.plates.indexOf(null);
    if (j < 0) return this.emit('platesFull');
    this.plates[j] = { base: 'pancake', tops: [] };
    this.spots[i] = null;
    this.stats.pancakes++;
    this.emit('flip', { plate: j, spot: i, base: 'pancake' });
  };

  /* The waffle iron: tap to pour, tap to close the lid, tap to open when the light says so. */
  P.tapIron = function () {
    if (!this.kit.waffle) return this.emit('nothing');
    var s = this.ironStage();
    if (s === 'empty') {
      if (!this.use('batter', this.cfg.cost.waffle)) return;
      this.iron = { closed: false, time: 0 };
      return this.emit('ironPour');
    }
    if (s === 'filled') { this.iron.closed = true; return this.emit('lid'); }
    if (s === 'cooking') return this.emit('ironWait');
    if (s === 'burnt') return this.scrapeIron();
    var j = this.plates.indexOf(null);
    if (j < 0) return this.emit('platesFull');
    this.plates[j] = { base: 'waffle', tops: [] };
    this.iron = null;
    this.stats.waffles++;
    this.emit('flip', { plate: j, base: 'waffle' });
  };

  P.lose = function (coins, from) {
    this.stats.binned++;
    this.stats.wasted += this.practice ? 0 : coins;
    this.emit('bin', { from: from, coins: coins });
  };
  P.scrape = function (i) { this.spots[i] = null; this.lose(this.cfg.cost.pancake, 'spot' + i); };
  P.scrapeIron = function () { this.iron = null; this.lose(this.cfg.cost.waffle, 'iron'); };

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
    var i = -1;
    if (this.hand && this.hand.kind === 'plate' && open(this.plates[this.hand.i])) i = this.hand.i;
    if (i < 0) {                                     // the plate someone is waiting for
      this.match().orders.some(function (o) {
        if (o.plate === undefined || self.missing(self.plates[o.plate], o.want).indexOf(t) < 0) return false;
        i = o.plate;
        return true;
      });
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

  P.tapDrink = function (kind) {
    var full = kind === 'lemon' ? this.glass >= 1 : this.kit.cocoa && this.mug >= 1;
    if (!full) return this.emit(this.has(kind) ? 'pouring' : 'soldOut', { key: kind });
    this.hand = this.hand && this.hand.kind === kind ? null : { kind: kind };
    this.emit('select');
  };

  P.tapBin = function () {
    for (var i = 0; i < this.spots.length; i++) if (this.stageOf(i) === 'burnt') return this.scrape(i);  // smoke first
    if (this.ironStage() === 'burnt') return this.scrapeIron();
    if (this.hand && this.hand.kind === 'plate') {
      var from = this.hand.i, coins = this.plateCost(this.plates[from]);
      this.plates[from] = null;
      this.hand = null;
      return this.lose(coins, from);
    }
    this.hand = null;
    this.emit('binEmpty');
  };

  P.wantOf = function (give) {
    return give.kind === 'plate' ? plateKey(this.cfg, this.plates[give.i]) : give.kind;
  };

  /* A ready item for this order, or null. */
  P.readyFor = function (want) {
    if (want === 'lemon') return this.glass >= 1 ? { kind: 'lemon' } : null;
    if (want === 'cocoa') return this.mug >= 1 ? { kind: 'cocoa' } : null;
    for (var i = 0; i < this.plates.length; i++)
      if (this.plates[i] && plateKey(this.cfg, this.plates[i]) === want) return { kind: 'plate', i: i };
    return null;
  };

  P.tapCustomer = function (slot) {
    var c = this.slots[slot];
    if (!c || c.soldOut) return this.emit('nothing');
    var pending = c.items.filter(function (it) { return !it.done; });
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

  P.serve = function (slot, item, give) {
    var c = this.slots[slot], cfg = this.cfg, coins;
    if (give.kind === 'plate') {
      var p = this.plates[give.i];
      this.plates[give.i] = null;
      coins = this.platePrice(p);
    } else {
      if (!this.use(give.kind, cfg.cost[give.kind])) return;
      if (give.kind === 'lemon') { this.glass = 0; this.stats.lemons++; } else this.mug = 0;
      coins = cfg.price[give.kind];
    }
    this.hand = null;
    item.done = true;
    var done = c.items.every(function (it) { return it.done; });
    var tip = 0, combo = 0;
    if (done && !this.practice) {
      if (c.left / c.patience >= cfg.tipIfPatienceAbove) tip = cfg.tip;
      if (this.t - this.lastServe <= cfg.comboSeconds) combo = cfg.comboBonus;
      this.lastServe = this.t;
      this.stats.stars++;
      this.stats.served++;
      this.stats.tips += tip + combo;
    }
    if (!this.practice) this.stats.moneyIn += coins + tip + combo;
    this.emit('serve', { slot: slot, want: item.want, coins: coins, tip: tip, combo: combo, done: done, from: give });
    if (done) {
      this.slots[slot] = null;
      this.emit('leave', { slot: slot, who: c.who, happy: true });
    }
  };

  /* The next useful tap, used by the pointing hand and by the test player. */
  P.hint = function () {
    var self = this, i, stages = this.spots.map(function (s, j) { return self.stageOf(j); });
    var iron = this.kit.waffle ? this.ironStage() : 'empty';
    for (i = 0; i < stages.length; i++) if (stages[i] === 'burnt') return 'griddle' + i;
    if (iron === 'burnt') return 'iron';

    var m = this.match(), orders = m.orders, free = this.plates.indexOf(null);
    function topFor(o) {                             // the topping this order's plate still needs
      if (o.plate === undefined) return null;
      return self.missing(self.plates[o.plate], o.want).filter(function (t) { return self.has(t); })[0] || null;
    }

    if (this.hand) {
      var kind = this.wantOf(this.hand);
      var same = orders.filter(function (o) { return o.want === kind; })[0];
      if (same) return 'customer' + same.slot;
      if (this.hand.kind !== 'plate') return this.hand.kind;
      var held = this.hand.i;
      var mine = orders.filter(function (o) { return o.plate === held; })[0];
      if (mine && topFor(mine)) return topFor(mine);
      return free < 0 && !m.taken[held] ? 'bin' : 'plate' + held;
    }
    for (i = 0; i < orders.length; i++) if (this.readyFor(orders[i].want)) return 'customer' + orders[i].slot;
    if (free >= 0) {
      for (i = 0; i < stages.length; i++) if (stages[i] === 'dark') return 'griddle' + i;
      if (iron === 'dark') return 'iron';
      for (i = 0; i < stages.length; i++) if (stages[i] === 'golden') return 'griddle' + i;
      if (iron === 'ready') return 'iron';
    }
    if (iron === 'filled') return 'iron';
    for (i = 0; i < orders.length; i++) if (topFor(orders[i])) return topFor(orders[i]);

    var short = { pancake: 0, waffle: 0 };
    orders.forEach(function (o) {
      if (!isDrink(o.want) && o.plate === undefined) short[parse(o.want).base]++;
    });
    var cooking = this.spots.filter(Boolean).length;
    if (short.pancake > cooking && cooking < this.spots.length && this.has('batter')) return 'batter';
    if (this.kit.waffle && short.waffle > 0 && iron === 'empty' && this.has('batter')) return 'iron';
    if (free < 0 && short.pancake + short.waffle > 0) {
      for (i = 0; i < this.plates.length; i++) if (!m.taken[i]) return 'plate' + i;
    }
    return null;
  };

  P.act = function (id) {
    if (!id) return;
    if (id === 'batter') return this.tapBatter();
    if (id === 'iron') return this.tapIron();
    if (id === 'lemon' || id === 'cocoa') return this.tapDrink(id);
    if (id === 'bin') return this.tapBin();
    if (this.cfg.toppings.indexOf(id) >= 0) return this.tapTop(id);
    var m = /^(griddle|plate|customer)(\d)$/.exec(id);
    if (!m) return;
    if (m[1] === 'griddle') return this.tapSpot(+m[2]);
    if (m[1] === 'plate') return this.tapPlate(+m[2]);
    return this.tapCustomer(+m[2]);
  };

  var api = { Shop: Shop, level: level, kit: kit, plan: plan, parse: parse, isDrink: isDrink, plateKey: plateKey };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Logic = api;
})(this);
