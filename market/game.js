/* Never Closing Time. Every kitchen is the cafe's own engine; the line at the top is a third shop whose
   customers both kitchens can serve. Rounds get busier until the team runs out of hearts. */
(function () {
  'use strict';
  var stage = document.getElementById('stage');
  var params = new URLSearchParams(location.search);

  function fit() {
    var p = document.getElementById('safe').getBoundingClientRect(), s = Math.min(p.width / 1024, p.height / 768);
    stage.style.transform = 'translate(' + (p.left + (p.width - 1024 * s) / 2) + 'px,' + (p.top + (p.height - 768 * s) / 2) + 'px) scale(' + s + ')';
  }
  addEventListener('resize', fit);
  addEventListener('orientationchange', function () { setTimeout(fit, 250); });
  fit();

  /* ---------- words: the cafe's lines, said about the night's food ---------- */
  var SWAP = [[/orange juice/gi, 'milk tea'], [/lemonade/gi, 'milk tea'], [/hot chocolate/gi, 'fruit tea'], [/cocoa/gi, 'fruit tea'], [/juice/gi, 'tea'],
    [/pancakes/gi, 'noodles'], [/pancake/gi, 'noodle bowl'], [/waffles/gi, 'buns'], [/waffle/gi, 'bun'], [/griddle/gi, 'pot'], [/batter/gi, 'noodles'],
    [/good morning/gi, 'good evening'], [/whipped cream|cream/gi, 'egg'], [/strawberr(y|ies)/gi, 'seaweed'], [/blueberr(y|ies)/gi, 'spring onion'], [/chocolate/gi, 'chili']];
  function reword(o) {
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (typeof v === 'string') SWAP.forEach(function (s) {
        o[k] = o[k].replace(s[0], function (m) { return m[0] === m[0].toUpperCase() ? s[1][0].toUpperCase() + s[1].slice(1) : s[1]; });
      });
      else if (v && typeof v === 'object') reword(v);
    });
  }
  TEXT.chat.joke = TEXT.chat.joke.filter(function (j) { return !/pancake|waffle|batter|orange|juice/i.test(j); });    // puns that break with other food
  reword(TEXT);

  /* ---------- the night's rare visitors ---------- */
  var VIS = {
    lanternfox: { name: 'Lantern Fox', bye: 'Sleep tight, night!', power: 'Time stands still. Nobody gets cross!', sound: 'v_fairy' },
    chefpanda: { name: 'Chef Panda', bye: 'Cooked with love!', power: 'Everything cooking is ready now!', sound: 'v_hero' },
    nightowl: { name: 'Professor Hoot', bye: 'Hoo hoo, delicious!', power: 'Double coins for a while!', sound: 'v_popstar' },
    moonbunny: { name: 'Moon Bunny', bye: 'Hop hop, thank you!', power: 'Every cup fills itself!', sound: 'v_magician' }
  };
  Object.keys(VIS).forEach(function (id) {
    VISITORS.byId[id] = { id: id, at: 1, power: 'magic', orders: 1 };          // the engine treats them as rare; their powers are ours
    TEXT.visitors[id] = { name: VIS[id].name, bye: VIS[id].bye, power: VIS[id].power };
  });

  /* ---------- saved apart from the cafe: only the best night ---------- */
  var KEY = 'cookingcity.market';
  var save = { best: 0, served: 0, seen: {}, muted: false };
  try { var got = JSON.parse(localStorage.getItem(KEY)); if (got) Object.keys(save).forEach(function (k) { if (got[k] !== undefined) save[k] = got[k]; }); } catch (e) { /* first night */ }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private window */ } }

  /* ---------- night sounds, made here ---------- */
  var ac = null, out = null, hissGain = null, noise = null;
  function wakeSound() {
    Sound.unlock();
    Sound.setMuted(save.muted);
    Sound.setParts(false, true);                  // the night market has its own tune
    Sound.room(true);
    if (!ac) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      out = ac.createGain();
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      var d = noise.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      var s = ac.createBufferSource(), f = ac.createBiquadFilter();
      s.buffer = noise; s.loop = true;
      f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 0.8;
      hissGain = ac.createGain(); hissGain.gain.value = 0;
      s.connect(f); f.connect(hissGain); hissGain.connect(out);
      s.start();
    }
    out.gain.value = save.muted ? 0 : 0.8;
    if (ac.state === 'suspended') ac.resume();
  }
  addEventListener('pointerdown', wakeSound, true);
  function tone(f, when, len, vol, type, to) {
    if (!ac || ac.state !== 'running') return;
    var t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + len + 0.05);
  }
  var SFX = {
    pull: function () { tone(330, 0, 0.18, 0.12, 'triangle', 660); tone(660, 0.1, 0.16, 0.08, 'sine', 440); },
    pass: function () { [523, 784, 1047].forEach(function (f, i) { tone(f, i * 0.06, 0.18, 0.13, 'triangle'); }); },
    gong: function () { [98, 147, 196, 247].forEach(function (f, i) { tone(f, i * 0.01, 1.8 - i * 0.25, 0.22 - i * 0.04, 'sine', f * 0.985); }); },
    blub: function () { var f = 180 + Math.random() * 220; tone(f, 0, 0.09, 0.07, 'sine', f * 2.3); },
    cricket: function () { for (var i = 0; i < 4; i++) tone(4300, i * 0.055, 0.035, 0.012, 'triangle'); },
    meow: function () { tone(620, 0, 0.18, 0.14, 'triangle', 940); tone(900, 0.18, 0.3, 0.12, 'triangle', 520); },
    shoo: function () { tone(900, 0, 0.25, 0.14, 'square', 180); },
    heart: function () { tone(330, 0, 0.25, 0.2, 'triangle', 247); tone(220, 0.2, 0.4, 0.2, 'triangle', 165); },
    buy: function () { [659, 880, 1175, 1760].forEach(function (f, i) { tone(f, i * 0.07, 0.25, 0.13, 'triangle'); }); },
    firework: function () { tone(300, 0, 0.5, 0.06, 'sine', 1600); [0, 0.03, 0.07, 0.12].forEach(function (d) { tone(1400 + Math.random() * 1800, 0.5 + d, 0.22, 0.07, 'square'); }); },
    clear: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.1, 0.34, 0.14, 'triangle'); }); }
  };
  var realSizzle = Sound.sizzle;
  Sound.sizzle = function () {};                      // the night has pots and steamers, not a frying pan
  var boilAt = 0, chirpAt = 3;
  var TUNE = [587, 0, 0, 659, 0, 880, 0, 0, 784, 0, 659, 0, 587, 0, 0, 0, 440, 0, 587, 0, 659, 0, 0, 784, 880, 0, 784, 659, 587, 0, 0, 0];
  var BASS = [147, 110, 131, 98], beatIn = 0, beat = 0;
  function music(dt) {
    beatIn -= dt;
    if (beatIn > 0) return;
    beatIn = 0.3;
    var n = TUNE[beat % TUNE.length];
    if (n) { tone(n, 0, 0.55, 0.06, 'sine'); tone(n * 2, 0, 0.12, 0.02, 'triangle'); }
    if (beat % 8 === 0) tone(BASS[Math.floor(beat / 8) % 4], 0, 1.6, 0.08, 'sine');
    if (beat % 4 === 2) tone(1900, 0, 0.05, 0.012, 'square');
    beat++;
  }
  function cookSounds(dt) {
    music(dt);
    var boiling = 0, steaming = 0;
    kitchens.forEach(function (k) {
      k.shop.cookers.forEach(function (s) {
        if (!s) return;
        if (s.food === 'pancake') boiling++; else if (s.closed) steaming++;
      });
    });
    boilAt -= dt;
    if (boiling && boilAt <= 0) { SFX.blub(); boilAt = 0.22 / Math.min(boiling, 3); }
    chirpAt -= dt;
    if (chirpAt <= 0) { SFX.cricket(); chirpAt = 2.5 + Math.random() * 3; }
    if (hissGain) hissGain.gain.value = Math.min(3, steaming) * 0.035;
  }
  function hush() { if (hissGain) hissGain.gain.value = 0; realSizzle(null); }

  /* ---------- the run ---------- */
  var line = null, lineView = null, kitchens = [], run = null, paused = true, playing = false;
  var AUTO_EVENT = params.has('test') ? function () { return window.__nct && window.__nct.force; } : null;

  function newRun(mode) {
    return { mode: mode, round: 0, hearts: 5, coins: 0, served: 0, ups: { spot: 0, irons: 0, taps: 0, plates: 0, fast: 0, warm: 0, jug: 0, sofa: 0, tipjar: 0 },
      event: null, last: null, chain: [], visitor: null, met: 0 };
  }
  function any(a) { return a[Math.floor(Math.random() * a.length)]; }

  function kitFor(round) {
    var u = run.ups;
    var up = { spot: u.spot, irons: 1 + u.irons, cocoa: 1, taps: u.taps, plates: 1 + u.plates, fast: u.fast, warm: u.warm, jug: u.jug, sofa: u.sofa, tipjar: u.tipjar };
    var kit = Logic.kit(CONFIG, up, { level: Math.min(16, 2 + round) });
    kit.toppings = ['cream', 'blue', 'berry', 'choc'].slice(0, round < 2 ? 0 : round === 2 ? 1 : round === 3 ? 2 : 4);
    kit.sweets = { ice: false, muffin: false, smoothie: false };
    kit.sweet = kit.cupcake = false;
    return kit;
  }

  function order(kit) {
    var roll = Math.random(), tea = run.event === 'tea' ? 0.6 : 0.24;
    if (roll < tea) {
      var cup = Math.random() < 0.55 ? 'lemon' : 'cocoa';
      return tubsFor(run.round) && Math.random() < 0.4 ? cup + '+' + any(tubsFor(run.round)) : cup;
    }
    if (Math.random() < 0.34) return bunOrder(run.round);
    var tops = kit.toppings.slice();
    var base = 'pancake';
    if (!tops.length || Math.random() < 0.34) return base;
    var one = base + '+' + any(tops);
    if (run.round < 5 || tops.length < 2 || Math.random() < 0.6) return MENU.list.indexOf(one) >= 0 ? one : base;
    var pairs = MENU.list.filter(function (id) {
      var p = id.split('+');
      return p.length === 3 && p[0] === base && tops.indexOf(p[1]) >= 0 && tops.indexOf(p[2]) >= 0;
    });
    return pairs.length ? any(pairs) : one;
  }

  function customers(kit) {
    var r = run.round, count = Math.min(18, 4 + r), gap = Math.max(3.4, 9.2 - r * 0.56);
    if (run.event === 'rush') gap *= r < 8 ? 0.72 : 0.55;
    var list = [], people = CROWD.people;
    for (var i = 0; i < count; i++) {
      var want = [order(kit)];
      if (r >= 7 && Math.random() < Math.min(0.32, (r - 6) * 0.06)) want.push(order(kit));
      list.push({ at: 0.8 + i * gap, who: any(people), want: want });
    }
    if (run.visitor) {
      var spot = 1 + Math.floor(Math.random() * (count - 2));
      list[spot].who = run.visitor;
      list[spot].want = [order(kit)];
    }
    run.table = null;
    if (r >= 3) {                                        // one table a night that needs both cooks
      var seat = 2 + Math.floor(Math.random() * Math.max(1, count - 3));
      if (seat >= count || list[seat].who === run.visitor) seat = 0;
      var who = any(people);
      while (list.some(function (c) { return c.who === who; })) who = any(people);
      list[seat].who = who;
      list[seat].want = [kit.toppings.length ? 'pancake+' + any(kit.toppings) : 'pancake', bunOrder(r), Math.random() < 0.5 ? 'lemon' : 'cocoa'];
      run.table = { who: who, slot: -1, by: {} };
    }
    return list;
  }

  /* ---------- night kitchen rules: toppings are for noodles only, buns stack in steamer baskets, tea takes jelly ---------- */
  var ADD = { jelly: 1, pop: 1 }, HIGH = { two: 2, three: 3 };
  function tubsFor(r) { return r >= 6 ? ['jelly', 'pop'] : null; }
  function highFor(r) { return r < 3 ? 1 : r < 5 ? 2 : 3; }
  function bunOrder(r) { var n = 1 + Math.floor(Math.pow(Math.random(), 2) * highFor(r)); return n === 1 ? 'waffle' : 'waffle+' + (n === 2 ? 'two' : 'three'); }
  function parts(want) { return want.split('+'); }
  function isBun(want) { return parts(want)[0] === 'waffle'; }
  function isAddin(want) { var p = parts(want); return (p[0] === 'lemon' || p[0] === 'cocoa') && !!ADD[p[1]]; }
  function tall(x) { return HIGH[x] || 1; }
  function nightFood(shop) {
    var hint = shop.hint, canAdd = shop.canAdd, canMake = shop.canMake, fits = shop.fits, missing = shop.missing, wantOf = shop.wantOf,
      readyFor = shop.readyFor, platePrice = shop.platePrice, act = shop.act, cupKey = shop.cupKey, tapCooker = shop.tapCooker;
    shop.flavours = tubsFor(run.round) || undefined;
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
    /* a hot basket goes on top of the stack in hand, or the stack somebody is waiting for */
    shop.tapCooker = function (i) {
      var self = this, c = this.cookers[i];
      if (c && c.food === 'waffle' && !(this.iced && this.iced.spot === i)) {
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
    var plateCost = shop.plateCost;
    shop.plateCost = function (p) { return p.cone ? this.cfg.cost[p.base] * (p.base === 'waffle' ? p.tops.length || 1 : 1) : plateCost.call(this, p); };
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
          if (c.food === 'waffle' && (st === 'open' || st === 'ready' || st === 'dark' || st === 'burnt') && !(this.iced && this.iced.spot === i)) return 'cook' + i;
        }
        if (empty >= 0) return this.holding('mix') && this.hand.food === 'waffle' ? 'cook' + empty : 'wafflemix';
        return h === 'more' ? null : h;
      }
      return h;
    };
  }
  /* noodles are pulled with a swipe; jelly and pearls are swiped too */
  function swipeFor(k, id) {
    if (id === 'pancakemix') return { roll: 'k_mix_pancake_pull', still: 'k_mix_pancake', hint: 'Swipe to pull noodles!', go: function () { SFX.pull(); k.shop.act(id); } };
    if (id.indexOf('scoop_') === 0) return { roll: 'k_tub_' + id.slice(6) + '_roll', still: 'k_tub_' + id.slice(6), hint: 'Swipe the tub!', go: function () { SFX.pull(); k.shop.act(id); } };
    return null;
  }

  /* ---------- the panes ---------- */
  function pane(id, cls) {
    var p = document.createElement('div'); p.id = id; p.className = 'pane ' + (cls || '');
    var i = document.createElement('div'); i.className = 'inner'; p.appendChild(i); stage.appendChild(p);
    return i;
  }
  function makeView(where, shop, name, swipe) {
    return new ShopView(where, shop, { shopName: name, muted: save.muted, baseCoins: run.coins, baseStars: 0, look: { up: {}, wear: {}, toys: {}, tricks: {} }, onMenu: pause, swipe: swipe });
  }
  function quiet(shop) { shop.openChest = function () {}; }      // chests are the team's, shown across the whole screen

  function clearPanes() {
    if (lineView) lineView.destroy();
    kitchens.forEach(function (k) { k.view.destroy(); });
    Array.prototype.forEach.call(stage.querySelectorAll('.pane, #seam, #team, .nt-cat, .weather, .give, .parade, .sky'), function (n) { n.remove(); });
    line = lineView = null; kitchens = [];
  }

  function build() {
    clearPanes();
    var kit = kitFor(run.round);
    var patience = run.event === 'rain' ? 1.35 : 1;
    var dayNo = 2;
    line = new Logic.Shop(CONFIG, dayNo, { kit: kit, customers: customers(kit), patienceScale: patience * Math.max(0.78, 1.52 - run.round * 0.054) });
    quiet(line);
    nightFood(line);
    line.flavours = undefined;
    lineView = makeView(pane('line'), line, 'Never Closing Time');
    var handle = lineView.handle.bind(lineView);
    lineView.handle = function (events) { events.forEach(onLine); handle(events); };
    kitchens = ['left', 'right'].map(function (side, n) {
      var shop = new Logic.Shop(CONFIG, dayNo, { kit: kit, customers: [{ at: 1e9, who: CROWD.people[0], want: ['pancake'] }] });
      quiet(shop);
      nightFood(shop);
      var dill = n === 1 && run.mode === 'dill';
      var k = { shop: shop, side: side, dill: dill, wait: 2, aim: null };
      var name = run.mode === 'dill' ? (dill ? 'Mr. Dill' : 'You') : 'Player ' + (n + 1);
      k.view = makeView(pane(side, 'kitchen' + (dill ? ' dill' : '')), shop, name, function (id) { return swipeFor(k, id); });
      if (!dill) {
        var give = k.give = document.createElement('button');
        give.className = 'give ' + side;
        give.addEventListener('pointerdown', function (e) { e.stopPropagation(); pass(k); });
        stage.appendChild(give);
      }
      var tick = shop.tick.bind(shop), idle = [null, null, null, null];
      shop.tick = function (dt) { this.slots = idle; tick(dt); this.slots = line.slots; };
      shop.slots = line.slots;
      if (dill) k.view.board.parentNode.parentNode.insertAdjacentHTML('beforeend', '<img class="dillface" src="' + NART('dill_face') + '" alt=""><img class="glove" src="' + NART('dill_face') + '" alt="">');
      return k;
    });
    line.tapCustomer = function (slot) {
      var k = server(slot);
      if (!k) return this.emit('notReady', { slot: slot });
      serveFrom(k, slot);
    };
    stage.insertAdjacentHTML('beforeend', '<div id="seam"></div><div id="team"><span id="hearts"></span><b id="round"></b><span id="cash"></span><button id="pausebtn" aria-label="Pause"><i></i><i></i></button></div>');
    document.getElementById('pausebtn').addEventListener('pointerdown', function (e) { e.stopPropagation(); Sound.play('pop'); pause(); });
    paintTeam();
  }

  /* Who serves a tapped customer: the player holding that very dish, then anyone with it ready, then whoever is holding something. */
  function server(slot) {
    var c = line.slots[slot];
    if (!c) return null;
    var wants = c.items.filter(function (it) { return !it.done && !it.out; }).map(function (it) { return it.want; });
    var mine = kitchens.filter(function (k) { return !k.dill; });
    function holds(k) { var h = k.shop.hand; return h && h.kind !== 'mix' && wants.indexOf(k.shop.wantOf(h)) >= 0; }
    function ready(k) { return wants.some(function (w) { return k.shop.readyFor(w); }); }
    function anything(k) { return k.shop.hand && k.shop.hand.kind !== 'mix'; }
    return mine.filter(holds)[0] || mine.filter(ready)[0] || mine.filter(anything)[0] || null;
  }
  function serveFrom(k, slot) {
    k.shop.tapCustomer(slot);
    var own = [];
    k.shop.drain().forEach(function (e) {
      if (e.slot === undefined) return own.push(e);
      line.events.push(e);
    });
    k.view.handle(own);
    if (run.table && run.table.slot === slot && line.events.some(function (ev) { return ev.type === 'serve' && ev.slot === slot; })) tableServed(k);
  }

  function pass(k) {
    var other = kitchens[k.side === 'left' ? 1 : 0], from = k.shop, to = other.shop, h = from.hand;
    if (paused || !h || h.kind === 'mix') return;
    var list = h.kind === 'plate' ? 'plates' : 'cups', j = to[list].indexOf(null);
    if (j < 0) { k.give.classList.remove('full'); void k.give.offsetWidth; k.give.classList.add('full'); Sound.play('soft'); return; }
    to[list][j] = from[list][h.i];
    from[list][h.i] = null;
    from.hand = null;
    SFX.pass();
    var fly = document.createElement('i');
    fly.className = 'passing ' + k.side;
    stage.appendChild(fly);
    setTimeout(function () { fly.remove(); }, 600);
  }
  function paintGive() {
    kitchens.forEach(function (k) {
      if (!k.give) return;
      var h = k.shop.hand, can = !!h && h.kind !== 'mix';
      k.give.classList.toggle('on', can);
      var text = k.side === 'left' ? 'Pass it &#9654;' : '&#9664; Pass it';
      if (k.give.innerHTML !== text) k.give.innerHTML = text;
    });
  }
  function tableArrives() {
    banner('Family table!', 'Each cook serves a dish: a big bonus and a heart back!');
    SFX.gong();
  }
  function tableServed(k) {
    var t = run.table;
    if (!t) return;
    t.by[k.side] = true;
    var c = line.slots[t.slot];
    if (c && c.who === t.who && c.items.some(function (it) { return !it.done && !it.out; })) return;
    if (t.by.left && t.by.right) {
      run.coins += 30 + run.round * 3;
      if (run.hearts < 5) run.hearts++;
      SFX.clear();
      banner('Teamwork!', 'The family table loved it. +' + (30 + run.round * 3));
      paintTeam();
    }
    run.table = null;
  }

  function onLine(e) {
    if (e.type === 'arrive') {                             // tall stacks take longer, so they wait longer
      var c = line.slots[e.slot], more = 0;
      if (c) c.items.forEach(function (it) { if (it.want.indexOf('waffle+') === 0) more += tall(it.want.split('+')[1]) - 1; });
      if (more) { c.patience *= 1 + 0.75 * more; c.left = c.patience; }
    }
    if (e.type === 'arrive' && run.table && e.who === run.table.who) { run.table.slot = e.slot; tableArrives(); }
    if (e.type === 'leave' && !e.happy) {
      run.hearts--;
      SFX.heart();
      paintTeam(true);
    }
    if (e.type === 'arrive' && VIS[e.who]) {
      Sound.play(VIS[e.who].sound);
      if (!save.seen.visitor) {
        save.seen.visitor = true; keep();
        explain(assetPic(e.who + '_happy', 'tall'), 'A rare visitor!', VIS[e.who].name + ' is here. Night visitors have special powers. Serve them to use it!', function () {});
      }
    }
    if (e.type === 'serve' && e.done) {
      run.served++;
      var who = line.slots[e.slot] && line.slots[e.slot].who;
      if (VIS[who]) power(who);
      var t = line.t;
      run.chain.push(t);
      run.chain = run.chain.filter(function (s) { return t - s <= 40; });
      if (run.chain.length >= 6) { run.chain = []; chest(null, 'Six served in a flash!'); }
    }
  }

  function power(who) {
    var v = VIS[who];
    banner(v.name, v.power);
    if (who === 'lanternfox') line.until.freeze = line.t + 15;
    kitchens.forEach(function (k) {
      var s = k.shop;
      if (who === 'chefpanda') {
        s.cookers.forEach(function (c) { if (c) { c.closed = true; c.time = s.times(c.food).ready; } });
        s.until.cool = s.t + 8;
      }
      if (who === 'nightowl') s.until.double = s.t + 20;
      if (who === 'moonbunny') s.cups.forEach(function (c, i) {
        delete s.pouring[i];
        if (!c) s.cups[i] = { kind: i % 2 ? 'cocoa' : 'lemon', fill: 0.95, tops: [], blend: 0 };
        else if (c.fill < 0.95) c.fill = 0.95;
      });
    });
  }

  function money() { return run.coins + kitchens.reduce(function (n, k) { return n + Math.max(0, k.shop.stats.moneyIn); }, 0); }

  function paintTeam(hurt) {
    var h = document.getElementById('hearts');
    if (!h) return;
    var s = '';
    for (var i = 0; i < 5; i++) s += '<i class="' + (i < run.hearts ? 'full' : '') + '">&#10084;</i>';
    h.innerHTML = s;
    if (hurt) { h.classList.remove('hurt'); void h.offsetWidth; h.classList.add('hurt'); }
    document.getElementById('round').textContent = hourName(run.round);
  }

  /* ---------- screens over the top ---------- */
  function over(cls, html) {
    var d = document.createElement('div');
    d.className = 'over ' + cls;
    d.innerHTML = html;
    stage.appendChild(d);
    return d;
  }
  function closeOver(d) { if (d && d.parentNode) d.remove(); }
  function on(d, sel, fn) {
    Array.prototype.forEach.call(d.querySelectorAll(sel), function (n) { n.addEventListener('click', function (e) { e.stopPropagation(); Sound.play('pop'); fn(n); }); });
  }
  function assetPic(name, cls) { return '<img class="' + (cls || '') + '" src="' + NART(name) + '" alt="">'; }
  function hold() {
    paused = true;
    hush();
    kitchens.forEach(function (k) { k.shop.releaseAll(); });
  }
  function resume() { if (!stage.querySelector('.over')) paused = false; }

  var SPEAK = '<button class="hear" data-say aria-label="Read it to me">&#128266;</button>';
  var AUTO = false;                                   // tests press the buttons for themselves
  function explain(picture, title, text, done, go) {
    if (AUTO) return done();
    hold();
    var d = over('card spotlight', '<i class="rays"></i><div class="sheet"><div class="stand">' + picture + '</div><h1>' + title + '</h1><p>' + text + '</p><div class="btns">' + SPEAK +
      '<button class="go" data-ok>' + (go || 'Got it!') + '</button></div></div>');
    on(d, '[data-say]', function () { Sound.say(title + '. ' + text); });
    on(d, '[data-ok]', function () { closeOver(d); done(); resume(); });
  }
  function banner(title, text) {
    Array.prototype.forEach.call(stage.querySelectorAll('.banner'), function (n) { n.remove(); });
    var d = document.createElement('div');
    d.className = 'banner';
    d.innerHTML = '<b>' + title + '</b><span>' + text + '</span>';
    stage.appendChild(d);
    setTimeout(function () { d.remove(); }, 3200);
  }

  function chest(tier, why, then) {
    hold();
    var prize = Logic.chestPrize(CONFIG, Math.min(12, run.round + 2), Math.random(), tier);
    if (AUTO) { run.coins += prize.coins; paused = false; if (then) then(); return; }
    var d = over('chestwrap', '<div class="chestfit"></div>');
    var coins = money(), done = false;
    function close() {
      if (done) return;
      done = true;
      run.coins += prize.coins;
      closeOver(d);
      if (then) then(); else resume();          // the shop that follows stays paused
    }
    root.UI.chestBox(d.firstChild, { tier: prize.tier, coins: prize.coins, stars: 0, src: 'streak' },
      { coins: coins, stars: 0, why: why, close: close, opened: function () { setTimeout(close, 4200); } });
  }
  var root = window;

  /* ---------- what can happen on a night ---------- */
  var EVENTS = {
    rush: { title: 'Tour bus!', text: 'A whole bus just pulled up. Customers come much faster. Share the work!', pic: 'bus' },
    festival: { title: 'Lantern Festival!', text: 'Fireworks! Every dish pays double coins this round.', pic: 'fire' },
    rain: { title: 'Gentle rain', text: 'Everyone is cozy under the awning. They wait longer this round.', pic: 'rain' },
    dark: { title: 'Lights out!', text: 'The power blinked! Cook by lantern light.', pic: 'moon' },
    frost: { title: 'Frosty night', text: 'A pot may freeze over. Tap it three times to crack the ice!', pic: 'ice' },
    cat: { title: 'Sneaky cat!', text: 'A hungry cat wants your plates. Tap the cat to shoo it away!', pic: 'cat' },
    tea: { title: 'Tea party!', text: 'Everybody is thirsty. Keep those cups full!', pic: 'tea' }
  };
  var EVENT_PIC = { bus: 'n12_happy', fire: 'lanternfox_happy', rain: 'n40', moon: 'nightowl', ice: 'k_cook_empty', cat: 'cat', tea: 'p_lemon' };

  var clock = { cat: 0, frost: 0, spark: 0 };
  function eventTick(dt) {
    if (run.event === 'cat') {
      clock.cat -= dt;
      if (clock.cat <= 0 && !stage.querySelector('.nt-cat')) { clock.cat = 9 + Math.random() * 5; sendCat(); }
    }
    if (run.event === 'frost') {
      clock.frost -= dt;
      if (clock.frost <= 0) {
        clock.frost = 8 + Math.random() * 5;
        var k = any(kitchens);
        if (!k.shop.iced) {
          var spot = Math.floor(Math.random() * k.shop.cookers.length);
          k.shop.iced = { spot: spot, taps: 3 };
          k.view.cookers[spot].dataset.iced = 3;
          Sound.play('power_freeze');
        }
      }
    }
    if (run.event === 'festival') {
      clock.spark -= dt;
      if (clock.spark <= 0) { clock.spark = 1.4 + Math.random() * 1.8; firework(); }
    }
    var cat = stage.querySelector('.nt-cat');
    if (cat) {
      cat.left -= dt;
      if (cat.left <= 0) {
        var s = cat.kitchen.shop, i = cat.plate;
        if (s.plates[i]) { s.plates[i] = null; if (s.hand && s.hand.kind === 'plate' && s.hand.i === i) s.hand = null; SFX.meow(); banner('Munch!', 'The cat got a plate.'); }
        cat.remove();
      }
    }
  }
  function sendCat() {
    var full = [];
    kitchens.forEach(function (k) { k.shop.plates.forEach(function (p, i) { if (p) full.push([k, i]); }); });
    if (!full.length) { clock.cat = 2; return; }
    var pick = any(full), k = pick[0], i = pick[1];
    var node = k.view.plates[i].getBoundingClientRect(), box = stage.getBoundingClientRect(), s = box.width / 1024;
    var cat = document.createElement('button');
    cat.className = 'nt-cat';
    cat.innerHTML = assetPic('cat') + '<b>Shoo!</b>';
    cat.style.left = Math.max(4, Math.min(916, (node.left - box.left) / s + node.width / s / 2 - 52)) + 'px';
    cat.style.top = Math.max(412, (node.top - box.top) / s - 78) + 'px';
    cat.left = run.mode === 'dill' && k.dill ? 2.2 : 4;
    cat.kitchen = k; cat.plate = i;
    cat.addEventListener('pointerdown', function (e) { e.stopPropagation(); SFX.shoo(); cat.remove(); });
    stage.appendChild(cat);
    SFX.meow();
  }
  function firework() {
    var d = document.createElement('i');
    d.className = 'weather boom';
    d.style.left = (80 + Math.random() * 860) + 'px';
    d.style.top = (20 + Math.random() * 120) + 'px';
    d.style.color = any(['#ff5d7a', '#ffd23f', '#5fe0ff', '#9dff6a', '#d99bff']);
    stage.appendChild(d);
    SFX.firework();
    setTimeout(function () { d.remove(); }, 1300);
  }
  var HOURS = ['7 pm', '8 pm', '9 pm', '10 pm', '11 pm', 'Midnight', '1 am', '2 am', '3 am', '4 am', '5 am', '6 am'];
  function hourName(r) { return HOURS[(r - 1) % HOURS.length]; }
  function sky() {
    var at = (run.round - 1) % HOURS.length, d = document.createElement('div');
    d.className = 'sky ' + (at < 2 ? 'dusk1' : at < 4 ? 'evening' : at < 8 ? 'deep' : 'dawn');
    document.getElementById('line').appendChild(d);
  }
  function parade() {
    var d = document.createElement('div');
    d.className = 'parade';
    d.innerHTML = Object.keys(VIS).map(function (id) { return assetPic(id + '_happy'); }).join('');
    stage.appendChild(d);
    [0, 0.5, 1, 1.5].forEach(function () {});
    for (var i = 0; i < 5; i++) setTimeout(firework, i * 320);
    setTimeout(function () { d.remove(); }, 5200);
  }
  function weather() {
    sky();
    if (run.round > 1 && (run.round - 1) % 3 === 0) parade();
    if (run.event === 'rain') stage.insertAdjacentHTML('beforeend', '<div class="weather rain"></div>');
    if (run.event === 'dark') stage.insertAdjacentHTML('beforeend', '<div class="weather dusk"></div>');
    if (run.event === 'festival') kitchens.forEach(function (k) { k.shop.until.double = 1e9; });
  }

  /* ---------- rounds ---------- */
  function nextRound() {
    run.round++;
    var pool = Object.keys(EVENTS).filter(function (e) { return e !== run.last; });
    run.event = (AUTO_EVENT && AUTO_EVENT()) || (run.round >= 3 ? any(pool) : null);
    run.last = run.event;
    run.visitor = null;
    if (run.round === 2 || (run.round > 2 && Math.random() < 0.55)) run.visitor = Object.keys(VIS)[run.met++ % 4];
    run.chain = [];
    build();
    clock.cat = 6; clock.frost = 5; clock.spark = 0.5;
    paused = true;
    var steps = [];
    if (run.round === 3) steps.push([assetPic('p_waffle_two'), 'Steamer stacks!', 'Some customers want two baskets. Take a second bun off the pot and it stacks on the first. A family table also visits: both of you serve it!']);
    if (run.round === 5) steps.push([assetPic('p_waffle_three'), 'Three high!', 'A stack can be three baskets tall now. Count them in the picture.']);
    if (run.round === 6) steps.push([assetPic('k_tub_jelly') + assetPic('k_tub_pop'), 'Jelly and pearls!', 'Pour the tea first, then swipe a tub to drop jelly or popping pearls inside.']);
    if (run.round === 2) steps.push([assetPic('k_top_cream'), 'New: egg!', 'Put an egg on noodles when the picture shows one. Tap the plate, then the egg.']);
    if (run.round === 3) steps.push([assetPic('k_top_blue'), 'New: spring onion!', 'Sprinkle it on noodles when the picture shows green.']);
    if (run.round === 4) steps.push([assetPic('k_top_berry') + assetPic('k_top_choc'), 'New: seaweed and chili!', 'Check the picture carefully. Some bowls need them.']);
    if (run.round === 7) steps.push([assetPic('p_pancake_cream_blue') + assetPic('p_lemon'), 'Big orders!', 'Some customers now want two things. Tap them once for each.']);
    if (run.event) steps.push([assetPic(EVENT_PIC[EVENTS[run.event].pic], 'tall'), EVENTS[run.event].title, EVENTS[run.event].text]);
    function show() {
      var s = steps.shift();
      if (s) return explain(s[0], s[1], s[2], show);
      SFX.gong();
      if (run.round === 1) root.SHOW.opening(stage, 'Open!', 'lanterns');
      setTimeout(function () { if (playing) root.SHOW.round(stage, hourName(run.round), 'Round ' + run.round + '. ' + line.plan.length + ' customers. Go!', 'night'); }, run.round === 1 && !AUTO ? 1100 : 0);
      weather();
      if (AUTO) resume(); else setTimeout(resume, 0);
    }
    show();
  }

  function roundOver() {
    hold();
    run.coins = money();
    kitchens.forEach(function (k) { k.shop.stats.moneyIn = k.shop.stats.food = 0; });
    SFX.clear();
    var bonus = 10 + run.round * 5;
    run.coins += bonus;
    function shop() { openShop(bonus); }
    if (run.round % 3 === 0) return chest(run.round % 6 === 0 ? 'big' : 'medium', 'Round ' + run.round + ' cleared!', shop);
    shop();
  }

  var GOODS = [
    { id: 'spot', max: 1, price: 60, pic: 'k_cook_pancake', name: 'Noodle pot', text: 'Cook one more' },
    { id: 'taps', max: 1, price: 60, pic: 'k_fill_juice_2', name: 'Cup stand', text: 'Pour two at once' },
    { id: 'plates', max: 1, price: 45, pic: 'k_plate', name: 'More plates', text: 'Hold more food' },
    { id: 'fast', max: 3, price: 70, pic: 'k_cook_raw', name: 'Hotter fire', text: 'Cook faster' },
    { id: 'warm', max: 2, price: 55, pic: 'k_cook_waffle', name: 'Warm lids', text: 'Burns later' },
    { id: 'jug', max: 2, price: 50, pic: 'k_jug_juice', name: 'Wide spout', text: 'Pour faster' },
    { id: 'sofa', max: 3, price: 65, pic: 'nightowl_happy', name: 'Lanterns', text: 'Longer waits' },
    { id: 'tipjar', max: 3, price: 55, pic: 'coin', name: 'Tip jar', text: 'Bigger tips' },
    { id: 'heart', max: 99, price: 80, pic: null, name: 'Snack', text: 'Get a heart back' }
  ];
  function openShop(bonus) {
    var offers = GOODS.filter(function (g) { return g.id === 'heart' ? run.hearts < 5 : run.ups[g.id] < g.max; });
    offers.sort(function () { return Math.random() - 0.5; });
    var heart = offers.filter(function (g) { return g.id === 'heart'; })[0];
    offers = offers.slice(0, 3);
    if (heart && run.hearts <= 2 && offers.indexOf(heart) < 0) offers[2] = heart;
    var bought = [];
    if (AUTO) {
      offers.forEach(function (g) { var c = price(g); if (run.coins >= c) { run.coins -= c; if (g.id === 'heart') run.hearts++; else run.ups[g.id]++; } });
      return nextRound();
    }
    function price(g) { return Math.round(g.price * (1 + 0.6 * (run.ups[g.id] || 0))); }
    hold();                                     // the finished round must not end a second time behind the shop
    var d = over('shop stalls', '');
    var lamps = '<svg class="wire" width="1024" height="130"><path d="M-10 8 Q512 110 1034 8"/></svg>';
    for (var i = 0; i < 9; i++) {
      var x = 40 + i * 118;
      lamps += '<i class="lamp ' + 'abc'[i % 3] + '" style="left:' + (x - 26) + 'px;top:' + Math.round(8 + 50 * (1 - Math.pow((x - 512) / 512, 2))) + 'px"></i>';
    }
    for (var j = 0; j < 60; j++) lamps += '<i class="star" style="left:' + (j * 173 % 1020) + 'px;top:' + (j * 97 % 260) + 'px"></i>';
    function paint() {
      d.innerHTML = '<div class="booth">' + lamps + '<h1>Round ' + run.round + ' done!</h1><div class="purse">' + assetPic('coin', 'coin') + '<b>' + run.coins + '</b><em>+' + bonus + ' team!</em></div><div class="row3">' +
        offers.map(function (g, i) {
          var cost = price(g), done = bought.indexOf(g.id) >= 0, pips = '';
          if (g.max < 9) for (var k = 0; k < g.max; k++) pips += '<u class="' + (k < run.ups[g.id] ? 'on' : '') + '"></u>';
          return '<div class="stall' + (done ? ' done' : '') + '"><i class="awn"></i><div class="body"><i class="glow"></i>' + (g.pic ? assetPic(g.pic) : '<span class="bigheart">&#10084;</span>') +
            '<h2>' + g.name + '</h2><p>' + g.text + '</p><span class="pips">' + pips + '</span></div>' +
            '<button class="pay" data-buy="' + i + '"' + (done || run.coins < cost ? ' disabled' : '') + '>' + (done ? '&#10003; Yours!' : assetPic('coin', 'coin') + cost) + '</button></div>';
        }).join('') + '</div><button class="go" data-go>&#9654; Round ' + (run.round + 1) + ' &middot; ' + hourName(run.round + 1) + '</button></div>';
      on(d, '[data-buy]', function (n) {
        var g = offers[+n.dataset.buy];
        if (run.coins < price(g) || bought.indexOf(g.id) >= 0) return;
        run.coins -= price(g);
        bought.push(g.id);
        if (g.id === 'heart') run.hearts++; else run.ups[g.id]++;
        SFX.buy();
        paint();
      });
      on(d, '[data-go]', function () { closeOver(d); nextRound(); });
    }
    paint();
    if (root.UI) root.UI.party(d, 'confetti', 40);
  }

  function gameOver() {
    hold();
    playing = false;
    var best = run.round > save.best && run.served > 0;   // serving nobody is not a record
    save.best = Math.max(save.best, run.round);
    save.served = Math.max(save.served, run.served);
    keep();
    SFX.gong();
    var d = over('card finale', '<i class="rays"></i><div class="sheet"><div class="champ">' + assetPic('lanternfox_happy', 'side') + assetPic('nightowl_happy', 'who') + assetPic(best ? 'trophy' : 'lanternfox_happy', best ? 'cup' : 'side flip') + '</div><h1>' + (best ? 'New best night!' : 'What a night!') + '</h1>' + root.SHOW.night(HOURS, run.round) + '<p>You reached <b>round ' + run.round +
      '</b> and served <b>' + run.served + '</b> happy customers.<br>Best ever: round ' + save.best + '.</p><div class="btns"><button class="go" data-again>Play again</button><button class="go soft" data-home>Home</button></div></div>');
    on(d, '[data-again]', function () { closeOver(d); start(run.mode); });
    on(d, '[data-home]', function () { closeOver(d); title(); });
  }

  function start(mode) {
    Array.prototype.forEach.call(stage.querySelectorAll('.over, .banner'), function (n) { n.remove(); });
    run = newRun(mode);
    playing = true;
    nextRound();
  }

  var HOW = [
    ['k_mix_pancake', 'Noodles', 'Swipe across the noodles to pull them, then tap a pot. When they turn golden, tap the pot to fill a bowl. Leave them too long and they burn!'],
    ['k_mix_waffle', 'Buns', 'Tap the buns, then a pot. Tap again to close the lid. When it sparkles, tap to serve them up.'],
    ['k_jug_juice', 'Tea', 'Hold a tea jar to pour. Let go when the cup is nearly full.'],
    ['p_pancake_cream', 'Serving', 'Everyone waits in one line. Get your dish ready, then tap the customer who wants it. Hold a dish and tap Pass it to give it to your partner.']
  ];
  function howTo(done) {
    var i = 0;
    (function step() {
      var h = HOW[i++];
      if (!h) return done();
      explain(assetPic(h[0]), h[1], h[2], step, i === HOW.length ? 'Ready!' : 'Next');
    })();
  }
  function begin(mode) {
    if (save.seen.how) return start(mode);
    howTo(function () { save.seen.how = true; keep(); start(mode); });
  }

  function title() {
    playing = false;
    paused = true;
    hush();
    clearPanes();
    Array.prototype.forEach.call(stage.querySelectorAll('.over, .banner'), function (n) { n.remove(); });
    var d = over('nt-title', '<h1>Never Closing<br>Time</h1><div class="food">' + assetPic('p_pancake_cream_blue') + assetPic('p_lemon') + assetPic('p_waffle') + '</div>' +
      '<p>Run the night market together. How long can you stay open?</p><div class="btns"><button class="go" data-two>2 players</button>' +
      '<button class="go" data-dill>' + assetPic('dill_face', 'face') + 'With Mr. Dill</button></div>' +
      '<div class="btns small"><button class="soft" data-how>How to play</button><button class="soft" data-mute>' + (save.muted ? 'Sound: off' : 'Sound: on') + '</button>' +
      '<button class="soft" data-home>Home</button></div>' + (save.best ? '<p class="best">Best night: round ' + save.best + '</p>' : ''));
    on(d, '[data-two]', function () { closeOver(d); begin('two'); });
    on(d, '[data-dill]', function () {
      closeOver(d);
      if (save.seen.dill) return begin('dill');
      explain(assetPic('dill_face'), 'Mr. Dill is in', 'He runs the right-hand kitchen. He cooks and serves on his own. He will not enjoy it.', function () { save.seen.dill = true; keep(); begin('dill'); });
    });
    on(d, '[data-how]', function () { closeOver(d); howTo(title); });
    on(d, '[data-mute]', function (n) { save.muted = !save.muted; keep(); wakeSound(); n.textContent = save.muted ? 'Sound: off' : 'Sound: on'; });
    on(d, '[data-home]', function () { location.href = '../index.html'; });
  }

  function pause() {
    if (!playing || stage.querySelector('.over')) return;
    hold();
    var d = over('card', '<div class="sheet"><h1>Paused</h1><p>Round ' + run.round + '. ' + run.served + ' served.</p><div class="btns"><button class="go" data-ok>Keep cooking</button>' +
      '<button class="go soft" data-mute>' + (save.muted ? 'Sound: off' : 'Sound: on') + '</button><button class="go soft" data-home>Stop</button></div></div>');
    on(d, '[data-ok]', function () { closeOver(d); resume(); });
    on(d, '[data-mute]', function (n) {
      save.muted = !save.muted; keep(); wakeSound();
      n.textContent = save.muted ? 'Sound: off' : 'Sound: on';
    });
    on(d, '[data-home]', function () { closeOver(d); title(); });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pause(); Sound.pause(); if (ac) ac.suspend(); } else if (ac) { ac.resume(); } });

  /* ---------- Mr. Dill: the cafe's own hint tells him the next move; he makes it at an average player's pace ---------- */
  var IDS = ['pancakemix', 'wafflemix', 'cook0', 'cook1', 'cook2', 'plate0', 'plate1', 'jug_lemon', 'cup0', 'cream', 'blue', 'bin'];
  function dillTick(k, dt) {
    var s = k.shop;
    k.view.idle = 0;                                  // no pointing finger on his side
    var cup = Object.keys(s.pouring)[0];
    if (cup !== undefined) {
      if (k.stopAt === undefined) k.stopAt = 0.82 + Math.random() * 0.14;
      if (s.cups[+cup].fill >= k.stopAt) { s.act('stop:cup' + cup); k.stopAt = undefined; }
      return;
    }
    k.wait -= dt;
    if (k.wait > 0) return;
    k.wait = (k.react || 1.2) * (0.7 + Math.random() * 0.6);
    if (s.iced) { point(k, k.view.targets['cook' + s.iced.spot]); s.tapCooker(s.iced.spot); k.view.handle(s.drain()); return; }
    var id = Math.random() < (k.miss === undefined ? 0.1 : k.miss) ? any(IDS) : s.hint();
    if (!id) return;
    var m = /^customer(\d)$/.exec(id);
    point(k, m ? lineView.customers[+m[1]] : k.view.targets[id.replace('stop:', '')]);
    if (m) serveFrom(k, +m[1]); else s.act(id);
    k.view.handle(s.drain());
  }
  function point(k, node) {
    var glove = stage.querySelector('.glove');
    if (!glove || !node) return;
    var pane = node.closest('.pane');
    var r = node.getBoundingClientRect(), box = pane.getBoundingClientRect(), own = k.view.board.parentNode.parentNode;
    var o = own.getBoundingClientRect(), s = stage.getBoundingClientRect().width / 1024;
    var x = (r.left + r.width / 2 - o.left) / s, y = Math.max(8, (r.top + r.height * 0.55 - Math.max(o.top, box.top)) / s);
    if (pane !== own) y = 8;
    glove.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    glove.classList.remove('tap'); void glove.offsetWidth; glove.classList.add('tap');
  }

  /* ---------- the clock ---------- */
  var ending = 0;
  function step(dt) {
    if (!playing || paused) return;
    lineView.update(dt);
    kitchens.forEach(function (k) { if (!paused) { k.view.update(dt); if (k.dill || k.bot) dillTick(k, dt); } });
    if (paused) return;
    eventTick(dt);
    paintGive();
    cookSounds(dt);
    var cash = document.getElementById('cash');
    if (cash) cash.innerHTML = assetPic('coin', 'coin') + money();
    if (run.hearts <= 0) return gameOver();
    if (line.closed) { ending += dt; if (ending > 1.6) { ending = 0; roundOver(); } } else ending = 0;
  }
  var last = 0;
  requestAnimationFrame(function frame(now) {
    var dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    step(dt);
    requestAnimationFrame(frame);
  });
  if (params.has('test')) window.__nct = {
    at: function (n, mode) { Array.prototype.forEach.call(stage.querySelectorAll('.over, .banner'), function (x) { x.remove(); }); run = newRun(mode); playing = true; run.round = n - 1; nextRound(); },
    state: function () { return { run: run, line: line, kitchens: kitchens, paused: paused, playing: playing }; },
    start: start, step: step, auto: function () { AUTO = true; }, serveFrom: serveFrom, server: server, save: save,
    advance: function (s) { for (var t = 0; t < s; t += 0.1) step(0.1); }
  };
  title();
})();
