/* The trips away from the shop: the beach stall and the night market.
   They borrow the two-player games' pictures (tools/tripart.py) and their food rules. */
(function (root) {
  'use strict';
  var FLAVS = { van: 1, straw: 1, choco: 1 }, ADD = { jelly: 1, pop: 1 };
  var TOPS = ['cream', 'berry', 'blue', 'choc'];
  var HIGH = { two: 2, three: 3 };

  function parts(want) { return want.split('+'); }
  function isCone(want) { return want.indexOf('waffle+') === 0 && FLAVS[parts(want)[1]] === 1; }
  function isFloat(want) { return FLAVS[parts(want)[1]] === 1 && /^(lemon|cocoa)\+/.test(want); }
  function isBun(want) { return /^waffle\+(two|three)$/.test(want); }
  function isAddin(want) { return ADD[parts(want)[1]] === 1; }
  function tall(t) { return HIGH[t] || 1; }
  function any(a, rnd) { return a[Math.floor(rnd() * a.length)]; }

  /* stage 1, 2 or 3: how much of that stall's food has been shown to the player's */
  function flavours(stage) { return stage < 2 ? ['van', 'straw'] : ['van', 'straw', 'choco']; }
  function toppings(kind, stage) { return (kind === 'beach' ? ['cream', 'berry', 'blue', 'choc'] : ['cream', 'blue', 'berry', 'choc']).slice(0, stage + 1); }

  /* The kitchen for a trip, made from the player's own: the player's upgrades come along. */
  function kit(o, kind, stage) {
    o.trip = kind;
    o.tripStage = stage;
    o.toppings = toppings(kind, stage).sort(function (a, b) { return TOPS.indexOf(a) - TOPS.indexOf(b); });
    o.sweets = { ice: false, muffin: false, smoothie: false };
    o.sweet = o.cupcake = false;
    if (!o.cocoas) { o.cocoas = 1; o.cups += 1; }          // the second jug rides along
    o.cocoa = true;
    if (!o.irons) { o.irons = 1; o.cookers += 1; }
    o.waffle = true;
    o.cookers = Math.min(4, o.cookers);                  // one row: the tubs sit where a second would go
    return o;
  }

  function extras(want, rnd) {                             // none, one or two different toppings
    var r = rnd(), n = r < 0.25 ? 0 : r < 0.75 ? 1 : 2, from = want.slice(), got = [];
    while (got.length < n && from.length) got.push(from.splice(Math.floor(rnd() * from.length), 1)[0]);
    return TOPS.filter(function (t) { return got.indexOf(t) >= 0; });
  }
  function food(k, rnd) {
    var stage = k.tripStage;
    if (k.trip === 'beach') {
      if (rnd() < 0.55) return ['pancake'].concat(extras(k.toppings, rnd)).join('+');
      var r = rnd(), high = stage < 2 ? 1 : stage < 3 ? (r < 0.65 ? 1 : 2) : (r < 0.45 ? 1 : r < 0.8 ? 2 : 3), out = ['waffle'];
      for (var i = 0; i < high; i++) out.push(any(flavours(stage), rnd));
      return out.join('+');
    }
    if (rnd() < 0.6) return ['pancake'].concat(extras(k.toppings, rnd)).join('+');
    var q = rnd(), tier = stage < 2 ? 1 : stage < 3 ? (q < 0.65 ? 1 : 2) : (q < 0.45 ? 1 : q < 0.8 ? 2 : 3);
    return tier === 1 ? 'waffle' : tier === 2 ? 'waffle+two' : 'waffle+three';
  }
  function drink(k, rnd) {
    var base = rnd() < 0.6 ? 'lemon' : 'cocoa';
    if (k.tripStage >= 3 && rnd() < 0.4) return base + '+' + (k.trip === 'beach' ? any(['van', 'straw', 'choco'], rnd) : any(['jelly', 'pop'], rnd));
    return base;
  }

  /* ---------- the stall's own moves ---------- */
  function beach(shop) {
    var hint = shop.hint, canAdd = shop.canAdd, canMake = shop.canMake, fits = shop.fits, missing = shop.missing, wantOf = shop.wantOf,
      readyFor = shop.readyFor, platePrice = shop.platePrice, plateCost = shop.plateCost, act = shop.act, cupKey = shop.cupKey;
    shop.flavours = flavours(shop.kit.tripStage);
    shop.noIron = true;
    function key(p) { return ['waffle'].concat(p.tops).join('+'); }
    function startsWith(list, tops) { return tops.every(function (t, i) { return list[i] === t; }); }
    shop.canMake = function (want) { return isCone(want) || isFloat(want) || canMake.call(this, want); };
    shop.fits = function (p, w) { if (w.base === 'waffle' || p.base === 'waffle') return p.base === w.base && startsWith(w.tops, p.tops); return fits.call(this, p, w); };
    shop.missing = function (p, want) { return isCone(want) ? want.split('+').slice(1 + p.tops.length) : missing.call(this, p, want); };
    shop.wantOf = function (give) { var p = give.kind === 'plate' && this.plates[give.i]; return p && p.base === 'waffle' ? key(p) : wantOf.call(this, give); };
    shop.readyFor = function (want) {
      if (!isCone(want)) return readyFor.call(this, want);
      for (var i = 0; i < this.plates.length; i++) if (this.plates[i] && this.plates[i].base === 'waffle' && key(this.plates[i]) === want) return { kind: 'plate', i: i };
      return null;
    };
    shop.cupKey = function (i) { var c = this.cups[i]; return c && FLAVS[c.tops[0]] ? c.kind + '+' + c.tops[0] : cupKey.call(this, i); };
    shop.platePrice = function (p) {
      if (FLAVS[p.tops[0]] && (p.base === 'lemon' || p.base === 'cocoa')) return this.cfg.price[p.base] + 4;
      return p.base === 'waffle' ? this.cfg.price.waffle + 3 * Math.max(0, p.tops.length - 1) : platePrice.call(this, p);
    };
    shop.plateCost = function (p) { return p.cone ? this.cfg.cost.waffle * (p.tops.length || 1) : plateCost.call(this, p); };
    shop.canAdd = function (base, tops, t) { return base === 'pancake' && canAdd.call(this, base, tops, t); };   // sauces are for hot dogs
    /* A scoop goes on the cone in the player's hand; else on the cone someone is waiting for; else it starts a new one. */
    shop.tub = function (f) {
      var self = this, i = -1, fresh = false;
      if (this.hand && this.hand.kind === 'mix') this.hand = null;
      var held = this.holding('plate') && this.plates[this.hand.i];
      var cup = -1, early = false;                         // a full slush somebody is waiting for takes a scoop
      if (this.holding('cup')) {
        if (!this.isFull(this.hand.i) || this.cups[this.hand.i].tops.length) return this.emit('bounce', { top: 'scoop_' + f });
        cup = this.hand.i;
      } else if (!held) this.match().orders.some(function (o) {
        if (isCone(o.want)) return o.plate === undefined ? o.want.split('+')[1] === f : self.missing(self.plates[o.plate], o.want)[0] === f;
        if (!isFloat(o.want) || o.want.split('+')[1] !== f) return false;
        var c = self.cupFor(o.want);
        if (c < 0) { early = true; return false; }
        if (self.cups[c].tops.length) return false;
        cup = c;
        return true;
      });
      if (cup >= 0) {
        this.cups[cup].tops.push(f);
        return this.emit('cupReady', { i: cup });
      }
      if (early && !this.match().orders.some(function (o) { return isCone(o.want) && o.plate === undefined && o.want.split('+')[1] === f; })) return this.emit('bounce', { top: 'scoop_' + f });
      if (held && held.base === 'waffle') {
        if (held.tops.length >= 3) return this.emit('bounce', { top: 'scoop_' + f });
        i = this.hand.i;
      } else this.match().orders.some(function (o) {
        if (!isCone(o.want)) return false;
        if (o.plate === undefined) { if (o.want.split('+')[1] !== f) return false; fresh = true; return true; }
        if (self.missing(self.plates[o.plate], o.want)[0] !== f) return false;
        i = o.plate;
        return true;
      });
      if (i < 0 || fresh) {
        i = this.plates.indexOf(null);
        if (i < 0) return this.emit('platesFull');
        this.plates[i] = { base: 'waffle', tops: [], cone: true };
        this.stats.waffles++;
      }
      this.plates[i].tops.push(f);
      this.emit('coneDrop', { plate: i });
    };
    shop.act = function (id) { if (id && id.indexOf('scoop_') === 0) return this.tub(id.slice(6)); return act.call(this, id); };
    shop.hint = function () {
      var h = hint.call(this);
      if (h && FLAVS[h]) return 'scoop_' + h;
      if (h && /^(stop:|customer|chef)/.test(h)) return h;
      if (!this.hand && !Object.keys(this.pouring).length) {
        var orders = this.match().orders;
        for (var k = 0; k < orders.length; k++) {
          var o = orders[k];
          if (!isCone(o.want)) continue;
          if (o.plate === undefined) { if (this.plates.indexOf(null) >= 0) return 'scoop_' + o.want.split('+')[1]; continue; }
          var next = this.missing(this.plates[o.plate], o.want)[0];
          if (next) return 'scoop_' + next;
        }
      }
      return h === 'wafflemix' ? null : h;
    };
  }

  function night(shop) {
    var hint = shop.hint, canAdd = shop.canAdd, canMake = shop.canMake, fits = shop.fits, missing = shop.missing, wantOf = shop.wantOf,
      readyFor = shop.readyFor, platePrice = shop.platePrice, plateCost = shop.plateCost, act = shop.act, cupKey = shop.cupKey, tapCooker = shop.tapCooker;
    shop.flavours = shop.kit.tripStage >= 3 ? ['jelly', 'pop'] : undefined;
    function bunKey(p) { return ['waffle'].concat(p.tops).join('+'); }
    shop.canMake = function (want) { return isBun(want) || isAddin(want) || canMake.call(this, want); };
    shop.canAdd = function (base, tops, t) { return base === 'pancake' && canAdd.call(this, base, tops, t); };
    shop.fits = function (p, w) { if (w.base === 'waffle' || p.base === 'waffle') return p.base === w.base && tall(p.tops[0]) <= tall(w.tops[0]); return fits.call(this, p, w); };
    shop.missing = function (p, want) { if (!isBun(want)) return missing.call(this, p, want); return tall(p.tops[0]) < tall(parts(want)[1]) ? ['more'] : []; };
    shop.wantOf = function (give) { var p = give.kind === 'plate' && this.plates[give.i]; return p && p.base === 'waffle' ? bunKey(p) : wantOf.call(this, give); };
    shop.readyFor = function (want) {
      if (!isBun(want)) return readyFor.call(this, want);
      for (var i = 0; i < this.plates.length; i++) if (this.plates[i] && this.plates[i].base === 'waffle' && bunKey(this.plates[i]) === want) return { kind: 'plate', i: i };
      return null;
    };
    shop.cupKey = function (i) { var c = this.cups[i]; return c && ADD[c.tops[0]] ? c.kind + '+' + c.tops[0] : cupKey.call(this, i); };
    shop.platePrice = function (p) {
      if (ADD[p.tops[0]]) return this.cfg.price[p.base] + 4;
      return p.base === 'waffle' ? this.cfg.price.waffle + 4 * (tall(p.tops[0]) - 1) : platePrice.call(this, p);
    };
    shop.plateCost = function (p) { return p.cone ? this.cfg.cost.waffle * tall(p.tops[0]) : plateCost.call(this, p); };
    /* a hot basket goes on top of the stack in hand, or the stack somebody is waiting for */
    shop.tapCooker = function (i) {
      var self = this, c = this.cookers[i];
      if (c && c.food === 'waffle') {
        var st = this.stageOf(i);
        if (st === 'ready' || st === 'dark') {
          var j = -1, held = this.holding('plate') && this.plates[this.hand.i];
          if (held && held.base === 'waffle' && tall(held.tops[0]) < 3) j = this.hand.i;
          else this.match().orders.some(function (o) {          // a stack waiting for more comes first
            if (!isBun(o.want) || o.plate === undefined || !self.missing(self.plates[o.plate], o.want).length) return false;
            j = o.plate; return true;
          });
          if (j >= 0) {
            var p = this.plates[j];
            p.tops = [tall(p.tops[0]) === 1 ? 'two' : 'three']; p.cone = true;
            this.cookers[i] = null;
            this.stats.waffles++;
            return this.emit('flip', { plate: j, spot: i, base: 'waffle' });
          }
        }
      }
      return tapCooker.call(this, i);
    };
    shop.addIn = function (f) {
      var self = this, cup = -1;
      if (this.hand && this.hand.kind === 'mix') this.hand = null;
      if (this.holding('cup')) { if (this.isFull(this.hand.i) && !this.cups[this.hand.i].tops.length) cup = this.hand.i; }
      else this.match().orders.some(function (o) {
        if (!isAddin(o.want) || parts(o.want)[1] !== f) return false;
        var c = self.cupFor(o.want);
        if (c < 0 || self.cups[c].tops.length) return false;
        cup = c; return true;
      });
      if (cup < 0) return this.emit('bounce', { top: 'scoop_' + f });
      this.cups[cup].tops.push(f);
      this.emit('cupReady', { i: cup });
    };
    shop.act = function (id) { if (id && id.indexOf('scoop_') === 0) return this.addIn(id.slice(6)); return act.call(this, id); };
    shop.hint = function () {
      var h = hint.call(this);
      if (h && ADD[h]) return 'scoop_' + h;
      var self = this;
      var stacking = (!this.hand || (this.hand.kind === 'mix' && this.hand.food === 'waffle')) && this.match().orders.some(function (o) { return isBun(o.want) && o.plate !== undefined && self.missing(self.plates[o.plate], o.want).length; });
      if (h === 'more' || (stacking && !(h && /^(stop:|customer|chef)/.test(h)))) {
        var empty = -1;
        for (var i = 0; i < this.cookers.length; i++) {
          var c = this.cookers[i];
          if (!c) { if (empty < 0) empty = i; continue; }
          var st = this.stageOf(i);
          if (c.food === 'waffle' && (st === 'open' || st === 'ready' || st === 'dark' || st === 'burnt')) return 'cook' + i;
        }
        if (empty >= 0) return this.holding('mix') && this.hand.food === 'waffle' ? 'cook' + empty : 'wafflemix';
        return h === 'more' ? null : h;
      }
      return h;
    };
  }

  function dress(shop) {
    if (shop.kit.trip === 'beach') beach(shop); else if (shop.kit.trip === 'night') night(shop); else return;
    var price = shop.platePrice, extra = ((shop.cfg.trips || {})[shop.kit.trip] || {}).pay || 0;
    shop.platePrice = function (p) { return price.call(this, p) + extra; };          // holiday prices at a stall
  }

  /* ---------- swipes: scoops, add-ins, pulled noodles, and hot dogs turned on the grill ---------- */
  var TURN = 2;                                            // coins for a well-timed turn
  function canTurn(shop, i) {
    var c = shop.cookers[i];
    if (!shop.kit || shop.kit.trip !== 'beach' || !c || c.food !== 'pancake' || c.turned) return false;
    var at = c.time / shop.times('pancake').ready;
    return at > 0.3 && at < 1;
  }
  function swipe(shop, id, view) {
    var trip = shop.kit && shop.kit.trip;
    if (!trip) return null;
    if (id.indexOf('scoop_') === 0) {
      var f = id.slice(6);
      return { roll: 'k_tub_' + f + '_roll', still: 'k_tub_' + f, hint: root.TEXT.trips.swipeTub, go: function () { root.Sound.play('scoop'); shop.act(id); } };
    }
    if (id === 'pancakemix' && trip === 'night') return { roll: 'k_mix_pancake_pull', still: 'k_mix_pancake', hint: root.TEXT.trips.swipeNoodle, go: function () { root.Sound.play('pull'); shop.act(id); } };
    var m = /^cook(\d)$/.exec(id);
    if (m && canTurn(shop, +m[1])) {
      var i = +m[1];
      return { hint: root.TEXT.trips.swipeDog, go: function () {
        shop.cookers[i].turned = true;
        shop.bonus(TURN);
        root.Sound.play('flip');
        var at = view.middle(id);
        view.float(root.TEXT.trips.turned.replace('{n}', TURN), at[0], at[1] - 60, 'note');
      } };
    }
    return null;
  }

  /* ---------- the pictures ---------- */
  var art = root.TRIPART || {}, on = '', base = null, visitors = {};
  var WHO = { beach: ['crab', 'seal', 'parrot', 'surfmonkey'], night: ['chefpanda', 'lanternfox', 'moonbunny', 'nightowl'] };
  (function () {                                           // the visitors' pictures are found whichever screen is up
    Object.keys(art).forEach(function (kind) {
      art[kind].has.forEach(function (n) { var who = n.split('_')[0]; if (WHO[kind].indexOf(who) >= 0) visitors[n] = art[kind].dir + n; });
    });
  })();
  function src(name) {
    var colon = name.indexOf(':');
    if (colon > 0) return art[name.slice(0, colon)].dir + name.slice(colon + 1) + '.webp';
    var own = on && art[on] && art[on].has.indexOf(name) >= 0;
    return (own ? art[on].dir + name : visitors[name] || 'assets/' + name) + '.webp';
  }
  /* Dress the kitchen for a trip, or '' for home: the pictures, and where each one sits. */
  function skin(kind) {
    if (!root.STAGE) return;
    if (!base) { base = {}; Object.keys(root.STAGE).forEach(function (n) { base[n] = root.STAGE[n]; }); }
    Object.keys(root.STAGE).forEach(function (n) { if (!base[n]) delete root.STAGE[n]; else root.STAGE[n] = base[n]; });
    on = kind;
    if (kind) Object.keys(art[kind].stage).forEach(function (n) { root.STAGE[n] = art[kind].stage[n]; });
  }

  var TRIPS = { kit: kit, food: food, drink: drink, dress: dress, swipe: swipe, canTurn: canTurn, src: src, skin: skin, isCone: isCone };
  root.TRIPS = TRIPS;
  root.ART_SRC = src;
  if (typeof module !== 'undefined') module.exports = TRIPS;
})(typeof window !== 'undefined' ? window : globalThis);
