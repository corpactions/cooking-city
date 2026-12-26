/* The rules of one shop, with no screen or sound, so one or two can run at once
   and a computer player can test them. Actions add to `events`; the screen reads them. */
(function (root) {
  'use strict';

  function Shop(config, day, opts) {
    opts = opts || {};
    this.cfg = config;
    this.practice = !!opts.practice;               // "Try it": no timers, no coins at risk
    this.patience = Math.max(config.patienceFloor, config.patience * (opts.patienceScale || 1));
    this.plan = opts.customers || config.days[day].customers.slice();
    this.next = 0;
    this.t = 0;
    this.lastServe = -99;
    this.slots = [];
    for (var i = 0; i < config.customerSlots; i++) this.slots.push(null);
    this.plates = [];
    for (var j = 0; j < config.plateSlots; j++) this.plates.push(null);
    this.griddle = null;                             // { time }
    this.glass = 0;                                  // 0 empty .. 1 full
    this.hand = null;                                // { kind:'plate', i } or { kind:'lemon' }
    this.closed = false;
    this.events = [];
    this.stats = { moneyIn: 0, food: 0, stars: 0, served: 0, missed: 0, wrong: 0, burnt: 0,
      binned: 0, wasted: 0, leftover: 0, lemons: 0, pancakes: 0, tips: 0 };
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

  P.stage = function () {
    if (!this.griddle) return null;
    var t = this.griddle.time, c = this.cfg.cook;
    return t >= c.burnt ? 'burnt' : t >= c.dark ? 'dark' : t >= c.golden ? 'golden' : t >= c.bubbles ? 'bubbles' : 'raw';
  };

  P.spend = function (coins) { if (!this.practice) this.stats.food += coins; };

  P.tick = function (dt) {
    if (this.closed) return;
    this.t += dt;
    var cfg = this.cfg;

    while (this.next < this.plan.length && this.plan[this.next].at <= this.t) {
      var free = this.slots.indexOf(null);
      if (free < 0) break;
      var p = this.plan[this.next++];
      // fill from the middle outwards so a lone customer is easy to see
      var order = [1, 2, 0, 3];
      for (var k = 0; k < order.length; k++) if (!this.slots[order[k]]) { free = order[k]; break; }
      this.slots[free] = { who: p.who, items: p.want.map(function (w) { return { want: w, done: false }; }), left: this.patience };
      this.emit('arrive', { slot: free, who: p.who });
    }

    if (this.griddle) {
      var before = this.stage();
      this.griddle.time += dt;
      if (this.practice) this.griddle.time = Math.min(this.griddle.time, cfg.cook.golden + 0.5);
      var after = this.stage();
      if (after !== before) {
        this.emit('stage', { stage: after });
        if (after === 'burnt' && !this.practice) this.stats.burnt++;
      }
    }

    if (this.glass < 1) {
      this.glass = Math.min(1, this.glass + dt / cfg.lemonFill);
      if (this.glass === 1) this.emit('lemonReady');
    }

    for (var i = 0; i < this.slots.length; i++) {
      var c = this.slots[i];
      if (!c || this.practice) continue;
      c.left -= dt;
      if (c.left <= 0) this.leaveSad(i);
    }

    if (!this.practice && this.next >= this.plan.length && this.slots.every(function (s) { return !s; })) {
      var left = this.griddle && this.stage() !== 'burnt' ? cfg.cost.pancake : 0;
      this.plates.forEach(function (p) { if (p) left += cfg.cost.pancake + (p.cream ? cfg.cost.cream : 0); });
      this.stats.leftover = left;
      this.closed = true;
      this.emit('closed');
    }
  };

  P.leaveSad = function (i) {
    var c = this.slots[i];
    this.slots[i] = null;
    this.stats.missed++;
    this.emit('leave', { slot: i, who: c.who, happy: false });
  };

  P.hearts = function (c) { return Math.max(0, Math.ceil(c.left / this.patience * 6) / 2); };

  P.tapBatter = function () {
    if (this.griddle) return this.emit('griddleBusy');
    this.griddle = { time: 0 };
    this.spend(this.cfg.cost.pancake);
    this.emit('pour');
  };

  P.tapGriddle = function () {
    var s = this.stage();
    if (!s) return this.emit('griddleEmpty');
    if (s === 'raw' || s === 'bubbles') return this.emit('wiggle');
    if (s === 'burnt') return this.scrapeBurnt();
    var i = this.plates.indexOf(null);
    if (i < 0) return this.emit('platesFull');
    this.plates[i] = { cream: false };
    this.griddle = null;
    this.stats.pancakes++;
    this.emit('flip', { plate: i });
  };

  P.scrapeBurnt = function () {
    this.griddle = null;
    this.stats.binned++;
    this.stats.wasted += this.practice ? 0 : this.cfg.cost.pancake;
    this.emit('bin', { from: 'griddle', coins: this.cfg.cost.pancake });
  };

  P.tapCream = function () {
    var i = -1;
    if (this.hand && this.hand.kind === 'plate' && !this.plates[this.hand.i].cream) i = this.hand.i;
    for (var k = 0; i < 0 && k < this.plates.length; k++) if (this.plates[k] && !this.plates[k].cream) i = k;
    if (i < 0) return this.emit('needPlate');
    this.plates[i].cream = true;
    this.spend(this.cfg.cost.cream);
    this.emit('cream', { plate: i });
  };

  P.tapPlate = function (i) {
    if (!this.plates[i]) return this.emit('nothing');
    var same = this.hand && this.hand.kind === 'plate' && this.hand.i === i;
    this.hand = same ? null : { kind: 'plate', i: i };
    this.emit('select');
  };

  P.tapLemon = function () {
    if (this.glass < 1) return this.emit('pouring');
    this.hand = this.hand && this.hand.kind === 'lemon' ? null : { kind: 'lemon' };
    this.emit('select');
  };

  P.tapBin = function () {
    if (this.stage() === 'burnt') return this.scrapeBurnt();   // clear the smoke first, keep good plates
    if (this.hand && this.hand.kind === 'plate') {
      var p = this.plates[this.hand.i];
      var coins = this.cfg.cost.pancake + (p.cream ? this.cfg.cost.cream : 0);
      var from = this.hand.i;
      this.plates[from] = null;
      this.hand = null;
      this.stats.binned++;
      this.stats.wasted += this.practice ? 0 : coins;
      return this.emit('bin', { from: from, coins: coins });
    }
    this.hand = null;
    this.emit('binEmpty');
  };

  P.kindOfPlate = function (p) { return p.cream ? 'cream' : 'pancake'; };

  /* A ready item for this order, or null. */
  P.readyFor = function (want) {
    if (want === 'lemon') return this.glass >= 1 ? { kind: 'lemon' } : null;
    for (var i = 0; i < this.plates.length; i++)
      if (this.plates[i] && this.kindOfPlate(this.plates[i]) === want) return { kind: 'plate', i: i };
    return null;
  };

  P.tapCustomer = function (slot) {
    var c = this.slots[slot];
    if (!c) return this.emit('nothing');
    var pending = c.items.filter(function (it) { return !it.done; });
    var item = null, give = this.hand;
    if (give) {
      var kind = give.kind === 'lemon' ? 'lemon' : this.kindOfPlate(this.plates[give.i]);
      item = pending.filter(function (it) { return it.want === kind; })[0];
    } else {
      for (var k = 0; k < pending.length && !item; k++) {
        give = this.readyFor(pending[k].want);
        if (give) item = pending[k];
      }
      // only a plate with the wrong topping is ready: offer that one
      if (!item && pending.some(function (it) { return it.want !== 'lemon'; }) && this.plates.some(Boolean))
        give = { kind: 'plate' };
    }
    if (!item) {
      if (!give) return this.emit('notReady', { slot: slot });
      this.hand = null;
      this.stats.wrong++;
      if (!this.practice) c.left -= this.patience * this.cfg.wrongFoodHearts / 3;
      this.emit('wrong', { slot: slot });
      if (c.left <= 0) this.leaveSad(slot);
      return;
    }
    this.serve(slot, item, give);
  };

  P.serve = function (slot, item, give) {
    var c = this.slots[slot], cfg = this.cfg, coins;
    if (give.kind === 'lemon') {
      this.glass = 0;
      this.spend(cfg.cost.lemon);
      this.stats.lemons++;
      coins = cfg.price.lemon;
    } else {
      var p = this.plates[give.i];
      this.plates[give.i] = null;
      coins = cfg.price.pancake + (p.cream ? cfg.price.cream : 0);
    }
    this.hand = null;
    item.done = true;
    var done = c.items.every(function (it) { return it.done; });
    var tip = 0, combo = 0;
    if (done && !this.practice) {
      if (c.left / this.patience >= cfg.tipIfPatienceAbove) tip = cfg.tip;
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
    var stage = this.stage(), self = this, i;
    var orders = [];
    this.slots.forEach(function (c, slot) {
      if (c) c.items.forEach(function (it) { if (!it.done) orders.push({ want: it.want, slot: slot, left: c.left }); });
    });
    orders.sort(function (a, b) { return a.left - b.left; });

    if (stage === 'burnt') return 'griddle';
    if (this.hand) {
      var kind = this.hand.kind === 'lemon' ? 'lemon' : this.kindOfPlate(this.plates[this.hand.i]);
      var match = orders.filter(function (o) { return o.want === kind; })[0];
      if (match) return 'customer' + match.slot;
      if (this.hand.kind === 'lemon') return 'lemon';
      // nobody wants this plate: bin it if there is no room, otherwise put it back down
      return this.plates.indexOf(null) < 0 ? 'bin' : 'plate' + this.hand.i;
    }
    for (i = 0; i < orders.length; i++) if (self.readyFor(orders[i].want)) return 'customer' + orders[i].slot;
    if ((stage === 'golden' || stage === 'dark') && this.plates.indexOf(null) >= 0) return 'griddle';

    var plain = this.plates.filter(function (p) { return p && !p.cream; }).length;
    var needCream = orders.filter(function (o) { return o.want === 'cream'; }).length;
    var needPlain = orders.filter(function (o) { return o.want === 'pancake'; }).length;
    if (needCream && plain) return 'cream';
    var coming = (this.griddle ? 1 : 0) + plain;
    if (needCream + needPlain > coming && !this.griddle) return 'batter';
    if (this.plates.indexOf(null) < 0 && needCream + needPlain > 0) {
      var spare = needPlain ? 'cream' : 'pancake';
      for (i = 0; i < this.plates.length; i++) if (this.kindOfPlate(this.plates[i]) === spare) return 'plate' + i;
      return 'plate0';
    }
    return null;
  };

  P.act = function (id) {
    if (id === 'batter') return this.tapBatter();
    if (id === 'griddle') return this.tapGriddle();
    if (id === 'cream') return this.tapCream();
    if (id === 'lemon') return this.tapLemon();
    if (id === 'bin') return this.tapBin();
    if (id && id.indexOf('plate') === 0) return this.tapPlate(+id.slice(5));
    if (id && id.indexOf('customer') === 0) return this.tapCustomer(+id.slice(8));
  };

  /* Level from total stars. */
  function level(config, stars) {
    var n = 1;
    while (n < config.levels.length && stars >= config.levels[n]) n++;
    return n;
  }

  var api = { Shop: Shop, level: level };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Logic = api;
})(this);
