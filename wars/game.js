/* Shop Wars. Two stalls side by side on the beach, each the cafe's own engine with its own queue, hearts and coins.
   Unhappy customers walk to the other stall. Rounds get busier until a stall runs out of hearts. */
(function () {
  'use strict';
  var root = window, stage = document.getElementById('stage');
  var params = new URLSearchParams(location.search);

  function fit() {
    var p = document.getElementById('safe').getBoundingClientRect(), s = Math.min(p.width / 1024, p.height / 768);
    stage.style.transform = 'translate(' + (p.left + (p.width - 1024 * s) / 2) + 'px,' + (p.top + (p.height - 768 * s) / 2) + 'px) scale(' + s + ')';
  }
  addEventListener('resize', fit);
  addEventListener('orientationchange', function () { setTimeout(fit, 250); });
  fit();

  /* ---------- words: the cafe's lines, said about beach food ---------- */
  var SWAP = [[/orange juice/gi, 'lemon slush'], [/lemonade/gi, 'lemon slush'], [/hot chocolate/gi, 'cherry slush'], [/cocoa/gi, 'cherry slush'], [/juice/gi, 'slush'],
    [/pancakes/gi, 'hot dogs'], [/pancake/gi, 'hot dog'], [/waffles/gi, 'cones'], [/waffle/gi, 'cone'], [/griddle/gi, 'grill'], [/batter/gi, 'sausages'],
    [/good morning/gi, 'good afternoon'], [/whipped cream|cream/gi, 'yellow sauce'], [/strawberr(y|ies)/gi, 'red sauce'], [/blueberr(y|ies)/gi, 'green sprinkles'], [/chocolate/gi, 'crunch']];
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

  /* ---------- the beach's rare visitors ---------- */
  var VIS = {
    crab: { name: 'Captain Crab', bye: 'Snappy service!', power: 'Pinch! Their grills get splashed.', sound: 'v_pirate' },
    seal: { name: 'Sunny Seal', bye: 'Arf arf, thank you!', power: 'A heart back for you!', sound: 'v_hero' },
    parrot: { name: 'Polly Parrot', bye: 'Polly is happy!', power: 'Your trick meter is full!', sound: 'v_popstar' },
    surfmonkey: { name: 'Surfer Mo', bye: 'Totally tasty!', power: 'Your cups fill themselves!', sound: 'v_magician' }
  };
  Object.keys(VIS).forEach(function (id) {
    VISITORS.byId[id] = { id: id, at: 1, power: 'magic', orders: 1 };
    TEXT.visitors[id] = { name: VIS[id].name, bye: VIS[id].bye, power: VIS[id].power };
  });

  /* ---------- saved apart from everything else ---------- */
  var KEY = 'cookingcity.wars';
  var save = { best: 0, wins: [0, 0], seen: {}, muted: false };
  try { var got = JSON.parse(localStorage.getItem(KEY)); if (got) Object.keys(save).forEach(function (k) { if (got[k] !== undefined) save[k] = got[k]; }); } catch (e) { /* first day */ }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private window */ } }

  /* ---------- beach sounds, made here ---------- */
  var ac = null, out = null, noise = null, surfGain = null;
  function wakeSound() {
    Sound.unlock();
    Sound.setMuted(save.muted);
    Sound.setParts(false, true);                 // the beach has its own band
    Sound.room(true);
    if (!ac) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      out = ac.createGain();
      out.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      var d = noise.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      var s = ac.createBufferSource(), f = ac.createBiquadFilter(), slow = ac.createOscillator(), depth = ac.createGain();
      s.buffer = noise; s.loop = true;
      f.type = 'lowpass'; f.frequency.value = 520;
      surfGain = ac.createGain(); surfGain.gain.value = 0.05;
      slow.frequency.value = 0.14; depth.gain.value = 0.045;         // the waves come and go
      slow.connect(depth); depth.connect(surfGain.gain);
      s.connect(f); f.connect(surfGain); surfGain.connect(out);
      s.start(); slow.start();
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
  function drum(f, when, vol) { tone(f, when, 0.55, vol, 'sine'); tone(f * 2.01, when, 0.25, vol * 0.45, 'sine'); tone(f * 3.9, when, 0.08, vol * 0.2, 'triangle'); }   // a steel drum
  var SFX = {
    scoop: function () { tone(240, 0, 0.22, 0.14, 'sine', 620); drum(784, 0.2, 0.16); },
    horn: function () { [523, 659, 784].forEach(function (f, i) { drum(f, i * 0.09, 0.2); }); drum(1047, 0.3, 0.24); },
    gull: function () { [0, 0.22, 0.4].forEach(function (d) { tone(1500, d, 0.17, 0.09, 'triangle', 900); }); },
    shoo: function () { tone(900, 0, 0.25, 0.14, 'square', 180); },
    heart: function () { tone(330, 0, 0.25, 0.2, 'triangle', 247); tone(220, 0.2, 0.4, 0.2, 'triangle', 165); },
    stolen: function () { tone(400, 0.15, 0.18, 0.13, 'square', 800); tone(800, 0.34, 0.2, 0.13, 'square', 1200); },
    buy: function () { [659, 880, 1175, 1760].forEach(function (f, i) { drum(f, i * 0.07, 0.14); }); },
    send: function () { tone(200, 0, 0.5, 0.12, 'sawtooth', 900); drum(392, 0.45, 0.2); },
    boom: function () { tone(300, 0, 0.5, 0.06, 'sine', 1600); [0, 0.03, 0.07, 0.12].forEach(function (d) { tone(1400 + Math.random() * 1800, 0.5 + d, 0.22, 0.07, 'square'); }); },
    wave: function () { if (!ac || ac.state !== 'running') return; var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
      s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.5); f.frequency.exponentialRampToValueAtTime(200, t + 1.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + 1.6); },
    clear: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { drum(f, i * 0.11, 0.17); }); }
  };
  var realSizzle = Sound.sizzle, sizzles = [];
  Sound.sizzle = function (s) { sizzles.push(s); };    // two grills, one sizzle: the loudest wins
  var slushAt = 0, gullAt = 6;
  var TUNE = [523, 0, 659, 784, 0, 659, 880, 0, 784, 0, 659, 587, 0, 523, 587, 0, 698, 0, 880, 1047, 0, 880, 784, 0, 659, 0, 587, 659, 523, 0, 0, 0];
  var BASS = [131, 131, 175, 196], beatIn = 0, beat = 0;
  function music(dt) {
    beatIn -= dt;
    if (beatIn > 0) return;
    beatIn = run && run.event === 'showdown' ? 0.17 : 0.22;
    var n = TUNE[beat % TUNE.length];
    if (n) drum(n, 0, 0.05);
    if (beat % 4 === 0) tone(BASS[Math.floor(beat / 8) % 4], 0, 0.3, 0.09, 'triangle');
    if (beat % 2) tone(5200, 0, 0.03, 0.008, 'square');
    beat++;
  }
  function cookSounds(dt) {
    music(dt);
    var s = sizzles.filter(Boolean)[0] || null;
    sizzles = [];
    realSizzle(s);
    slushAt -= dt;
    if (slushAt <= 0 && kitchens.some(function (k) { return Object.keys(k.shop.pouring).length; })) { tone(500 + Math.random() * 700, 0, 0.07, 0.05, 'square', 1500); slushAt = 0.09; }
    gullAt -= dt;
    if (gullAt <= 0) { SFX.gull(); gullAt = 9 + Math.random() * 10; }
  }
  function hush() { sizzles = []; realSizzle(null); }

  /* ---------- the match ---------- */
  var kitchens = [], run = null, paused = true, playing = false, AUTO = false;
  var TEST = params.has('test'), UPS = { spot: 0, irons: 0, taps: 0, plates: 0, fast: 0, warm: 0, jug: 0, sofa: 0, tipjar: 0 };
  function any(a) { return a[Math.floor(Math.random() * a.length)]; }
  function side() { return { meter: 0, next: null, hearts: 5, coins: 0, stars: 0, served: 0, ups: Object.assign({}, UPS), chain: [], coming: [] }; }
  function newRun(mode) { return { mode: mode, round: 0, event: null, last: null, visitor: null, met: 0, sides: [side(), side()] }; }
  function nameOf(n) { return run.mode === 'dill' ? ['You', 'Mr. Dill'][n] : 'Player ' + (n + 1); }

  function kitFor(n) {
    var u = run.sides[n].ups;
    var up = { spot: u.spot, irons: 1 + u.irons, cocoa: 1, taps: u.taps, plates: 1 + u.plates, fast: u.fast, warm: u.warm, jug: u.jug, sofa: u.sofa, tipjar: u.tipjar };
    var kit = Logic.kit(CONFIG, up, { level: Math.min(16, 2 + run.round) });
    var r = run.round;
    kit.toppings = ['cream', 'berry', 'blue', 'choc'].slice(0, r < 2 ? 1 : r === 2 ? 2 : r === 3 ? 3 : 4);
    kit.sweets = { ice: false, muffin: false, smoothie: false };
    kit.sweet = kit.cupcake = false;
    return kit;
  }
  function order(tops) {
    var roll = Math.random(), thirst = run.event === 'heat' ? 0.6 : 0.24;
    if (roll < thirst) {
      var slush = Math.random() < 0.55 ? 'lemon' : 'cocoa';
      return run.round >= 6 && Math.random() < 0.4 ? slush + '+' + any(flavoursFor(run.round)) : slush;
    }
    if (Math.random() < 0.38) return coneOrder(run.round);
    var base = 'pancake';
    if (!tops.length || Math.random() < 0.3) return base;
    var one = base + '+' + any(tops);
    if (run.round < 5 || tops.length < 2 || Math.random() < 0.6) return MENU.list.indexOf(one) >= 0 ? one : base;
    var pairs = MENU.list.filter(function (id) {
      var p = id.split('+');
      return p.length === 3 && p[0] === base && tops.indexOf(p[1]) >= 0 && tops.indexOf(p[2]) >= 0;
    });
    return pairs.length ? any(pairs) : one;
  }
  /* Both stalls get the very same queue, so the better cook wins and not the luckier one. */
  function queue(tops) {
    var r = run.round, count = Math.min(16, 4 + r), gap = Math.max(4.2, 10.4 - r * 0.6);
    if (run.event === 'boat') gap *= 0.6;
    if (run.event === 'showdown') gap *= 0.7;
    var list = [];
    for (var i = 0; i < count; i++) {
      var want = [order(tops)];
      if (r >= 7 && Math.random() < Math.min(0.3, (r - 6) * 0.06)) want.push(order(tops));
      list.push({ at: 0.8 + i * gap, who: any(CROWD.people), want: want });
    }
    if (run.visitor) {
      var spot = 1 + Math.floor(Math.random() * (count - 2));
      list[spot].who = run.visitor;
      list[spot].want = [order(tops)];
    }
    return list;
  }

  /* ---------- ice cream: no oven. Each swipe across a tub adds a scoop, stacked in the order shown ---------- */
  var FLAVS = { van: 'vanilla', straw: 'strawberry', choco: 'chocolate' };
  function flavoursFor(r) { return ['van', 'straw', 'choco'].slice(0, r < 2 ? 1 : r < 3 ? 2 : 3); }
  function stackFor(r) { return r < 3 ? 1 : r < 5 ? 2 : 3; }
  function coneOrder(r) {
    var flavs = flavoursFor(r), top = stackFor(r), n = 1 + Math.floor(Math.pow(Math.random(), 1.4) * top), list = ['waffle'];
    for (var i = 0; i < n; i++) list.push(any(flavs));
    return list.join('+');
  }
  function isCone(want) { return want.split('+')[0] === 'waffle'; }
  function isFloat(want) { var p = want.split('+'); return (p[0] === 'lemon' || p[0] === 'cocoa') && !!FLAVS[p[1]]; }
  function iceCream(shop) {
    var hint = shop.hint, canAdd = shop.canAdd, canMake = shop.canMake, fits = shop.fits, missing = shop.missing, wantOf = shop.wantOf,
      readyFor = shop.readyFor, platePrice = shop.platePrice, act = shop.act, cupKey = shop.cupKey;
    shop.flavours = flavoursFor(run.round);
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
    shop.canAdd = function (base, tops, t) { return base === 'pancake' && canAdd.call(this, base, tops, t); };    // sauces are for hot dogs, nothing else
    /* A scoop goes on the cone in the player's hand; else on the cone someone is waiting for; else it starts a new one. */
    shop.scoop_ = function (f) {
      var self = this, i = -1, fresh = false;
      if (this.hand && this.hand.kind === 'mix') this.hand = null;
      var held = this.holding('plate') && this.plates[this.hand.i];
      /* a full slush in the player's hand, or one somebody is waiting for, takes a scoop and becomes a float */
      var cup = -1, early = false;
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
    var plateCost = shop.plateCost;
    shop.plateCost = function (p) { return p.cone ? this.cfg.cost[p.base] * (p.base === 'waffle' ? p.tops.length || 1 : 1) : plateCost.call(this, p); };
    shop.act = function (id) { if (id && id.indexOf('scoop_') === 0) return this.scoop_(id.slice(6)); return act.call(this, id); };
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

  function swipeFor(k, id) {
    if (id.indexOf('scoop_') === 0) {
      var f = id.slice(6);
      return { roll: 'k_tub_' + f + '_roll', still: 'k_tub_' + f, hint: 'Swipe the tub!', go: function () { SFX.scoop(); k.shop.act(id); } };
    }
    var m = /^cook(\d)$/.exec(id);
    if (m && canTurn(k.shop, +m[1])) return { hint: 'Swipe to turn it!', go: function () { turn(k, +m[1]); } };
    return null;
  }
  function canTurn(s, i) {
    var c = s.cookers[i];
    if (!c || c.food !== 'pancake' || c.turned || (s.iced && s.iced.spot === i)) return false;
    var at = c.time / s.times('pancake').ready;
    return at > 0.3 && at < 1;
  }
  function turn(k, i) {
    k.shop.cookers[i].turned = true;
    run.sides[k.n].coins += 2;
    tone(420, 0, 0.12, 0.12, 'square', 760); drum(988, 0.1, 0.13);
    flash(k, 'Nice turn! +2');
  }
  function showTurns() {
    kitchens.forEach(function (k) {
      k.shop.cookers.forEach(function (c, i) { if (k.view.cookers[i]) k.view.cookers[i].classList.toggle('canturn', canTurn(k.shop, i)); });
    });
  }

  /* ---------- the two stalls ---------- */
  function clearPanes() {
    kitchens.forEach(function (k) { k.view.destroy(); });
    Array.prototype.forEach.call(stage.querySelectorAll('.pane, #seam, #top, .gull, .weather, .washed'), function (n) { n.remove(); });
    kitchens = [];
  }
  function build() {
    clearPanes();
    var tops = kitFor(0).toppings, list = queue(tops);
    var patience = Math.max(0.8, 1.36 - run.round * 0.036);
    kitchens = [0, 1].map(function (n) {
      var me = run.sides[n], mine = list.map(function (c) { return { at: c.at, who: c.who, want: c.want.slice() }; });
      mine.sort(function (a, b) { return a.at - b.at; });
      var shop = new Logic.Shop(CONFIG, 2, { kit: kitFor(n), customers: mine, patienceScale: patience });
      var k = { n: n, shop: shop, dill: n === 1 && run.mode === 'dill', wait: 2, stolen: {}, clock: { gull: 7, wave: 5, shade: 0 }, frozen: false };
      shop.openChest = function () {};
      iceCream(shop);
      var p = document.createElement('div');
      p.id = n ? 'right' : 'left'; p.className = 'pane' + (k.dill ? ' dill' : '');
      p.innerHTML = '<div class="inner"></div>';
      stage.appendChild(p);
      k.inner = p.firstChild;
      k.view = new ShopView(k.inner, shop, { shopName: nameOf(n), muted: save.muted, baseCoins: me.coins, baseStars: 0, look: { up: {}, wear: {}, toys: {}, tricks: {} }, onMenu: pause, swipe: function (id) { return swipeFor(k, id); } });
      var handle = k.view.handle.bind(k.view);
      k.view.handle = function (events) { events.forEach(function (e) { heard(k, e); }); handle(events); };
      k.meter = document.createElement('button');
      k.meter.className = 'meter';
      k.meter.addEventListener('pointerdown', function (e) { e.stopPropagation(); fire(k); });
      p.appendChild(k.meter);
      if (k.dill) p.insertAdjacentHTML('beforeend', '<img class="dillface" src="' + NART('dill_face') + '" alt=""><img class="glove" src="' + NART('dill_face') + '" alt="">');
      return k;
    });
    stage.insertAdjacentHTML('beforeend', '<div id="seam"></div><div id="top"><div class="score" id="s0"></div><div class="mid"><b id="round"></b><button id="pausebtn" aria-label="Pause"><i></i><i></i></button></div><div class="score" id="s1"></div><div id="tide"><i></i></div></div>');
    document.getElementById('pausebtn').addEventListener('pointerdown', function (e) { e.stopPropagation(); Sound.play('pop'); pause(); });
    paintTop();
    paintMeters();
  }

  function money(n) { var k = kitchens[n]; return run.sides[n].coins + (k ? Math.max(0, k.shop.stats.moneyIn) : 0); }
  function paintTop(hurt) {
    if (!document.getElementById('top')) return;
    var a = money(0), b = money(1), share = a + b ? Math.max(0.12, Math.min(0.88, a / (a + b))) : 0.5;
    document.querySelector('#tide i').style.width = (share * 100) + '%';
    document.getElementById('round').textContent = 'Round ' + run.round;
    [0, 1].forEach(function (n) {
      var me = run.sides[n], box = document.getElementById('s' + n), hearts = '';
      for (var i = 0; i < 5; i++) hearts += '<i class="' + (i < me.hearts ? 'full' : '') + '">&#10084;</i>';
      var lead = money(n) > money(1 - n);
      var html = '<b class="who">' + nameOf(n) + '</b><span class="hearts' + (hurt === n ? ' hurt' : '') + '">' + hearts + '</span><span class="cash' + (lead ? ' lead' : '') + '">' + assetPic('coin', 'coin') + money(n) +
        '</span><span class="cups">&#9733; ' + me.stars + '</span>';
      if (box.dataset.h !== html) { box.dataset.h = html; box.innerHTML = html; }
    });
  }

  function heard(k, e) {
    var me = run.sides[k.n], them = kitchens[1 - k.n];
    if (e.type === 'leave' && !e.happy) {
      me.hearts--;
      SFX.heart();
      paintTop(k.n);
      if (them && !k.stolen[e.who] && !VIS[e.who]) {             // they try the stall next door
        var s = them.shop;
        s.plan.splice(s.next, 0, { at: s.t + 1.5, who: e.who, want: [order(s.kit.toppings)] });
        s.closed = false;
        them.stolen[e.who] = true;
        SFX.stolen();
        flash(them, 'New customer!');
      }
    }
    if (e.type === 'arrive' && VIS[e.who]) {
      Sound.play(VIS[e.who].sound);
      if (!save.seen.visitor) {
        save.seen.visitor = true; keep();
        setTimeout(function () { if (playing) explain(assetPic(e.who + '_happy', 'tall'), 'A rare visitor!', VIS[e.who].name + ' is here. Each beach visitor has a special power. Serve them before the other stall does!', function () {}); }, 0);
      }
    }
    if (e.type === 'serve' && e.done) {
      me.served++;
      if (me.meter < FULL) {
        me.meter++;
        if (me.meter === FULL) {
          drum(1047, 0, 0.16); drum(1319, 0.1, 0.16);
          if (!save.seen.trick && !k.dill) { save.seen.trick = true; keep(); setTimeout(function () { if (playing && !stage.querySelector('.over')) explain(assetPic('gull', 'tall'), 'Your trick is ready!', 'Tap the glowing button at the top of your stall to send it to the other side.', function () {}); }, 0); }
        }
        paintMeters();
      }
      var c = k.shop.slots[e.slot];
      if (c && VIS[c.who]) power(k, c.who);
      var t = k.shop.t;
      me.chain.push(t);
      me.chain = me.chain.filter(function (s) { return t - s <= 40; });
      if (me.chain.length >= 6) { me.chain = []; chest(k); }
    }
  }
  function power(k, who) {
    var v = VIS[who], s = k.shop;
    flash(k, v.name + ': ' + v.power, true);
    var them = kitchens[1 - k.n], me = run.sides[k.n];
    if (who === 'crab') splash(them);
    if (who === 'seal') { if (me.hearts < 5) me.hearts++; else me.coins += 20; }
    if (who === 'parrot') me.meter = FULL;
    if (who === 'surfmonkey') s.cups.forEach(function (c, i) {
      delete s.pouring[i];
      if (!c) s.cups[i] = { kind: i % 2 ? 'cocoa' : 'lemon', fill: 0.95, tops: [], blend: 0 };
      else if (c.fill < 0.95) c.fill = 0.95;
    });
    grabbed(them, who);
    paintMeters();
  }
  function flash(k, text, big) {
    var d = document.createElement('div');
    d.className = 'flash' + (big ? ' big' : '');
    d.textContent = text;
    Array.prototype.forEach.call(k.inner.parentNode.querySelectorAll('.flash'), function (x) { x.remove(); });    // one message at a time
    k.inner.parentNode.appendChild(d);
    setTimeout(function () { d.remove(); }, 2400);
  }

  /* A streak chest opens on its own side only: that stall waits while the other carries on. */
  function chest(k) {
    var me = run.sides[k.n], prize = Logic.chestPrize(CONFIG, Math.min(12, run.round + 2), Math.random());
    if (AUTO || k.dill) { me.coins += prize.coins; flash(k, 'Streak chest! +' + prize.coins, true); SFX.buy(); return; }
    k.frozen = true;
    k.shop.releaseAll();
    var done = false, wrap = document.createElement('div');
    wrap.className = 'chestbg';
    k.inner.appendChild(wrap);
    function close() {
      if (done) return;
      done = true;
      me.coins += prize.coins;
      wrap.remove();
      k.frozen = false;
      paintTop();
    }
    root.UI.chestBox(wrap, { tier: prize.tier, coins: prize.coins, stars: 0, src: 'streak' },
      { coins: money(k.n), stars: 0, why: 'Six served in a flash!', close: close, opened: function () { setTimeout(close, 3600); } });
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
  function hold() { paused = true; hush(); kitchens.forEach(function (k) { k.view.letGo(); k.shop.releaseAll(); }); }
  function resume() { if (!stage.querySelector('.over')) paused = false; }

  var SPEAK = '<button class="hear" data-say aria-label="Read it to me">&#128266;</button>';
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

  /* ---------- what can happen on the beach (to both stalls) ---------- */
  var EVENTS = {
    boat: { title: 'Tour boat!', text: 'A boat full of hungry people just landed. Customers come much faster!', pic: 'n12_happy' },
    castle: { title: 'Sandcastle contest!', text: 'The whole beach is out. Every dish pays double coins this round.', pic: 'surfmonkey_happy' },
    treasure: { title: 'Treasure washes up!', text: 'A chest appears at both stalls. The first to tap it gets the coins!', pic: 's_chest_light' },
    sunset: { title: 'Sunset', text: 'The sun is going down. Cook by the last light!', pic: 'parrot' },
    wave: { title: 'Big waves!', text: 'A wave may splash a grill. Tap it three times to dry it!', pic: 'k_cook_empty' },
    gulls: { title: 'Seagulls!', text: 'Gulls want your plates. Tap a gull to shoo it away!', pic: 'gull' },
    showdown: { title: 'Showdown!', text: 'Double coins and a rush! Earn the most this round to win a heart back.', pic: 'crab_happy' },
    heat: { title: 'Heat wave!', text: 'Everybody is thirsty. Keep those slushies full!', pic: 'p_cocoa' }
  };
  function sendGull(k) {
    var full = [];
    k.shop.plates.forEach(function (p, i) { if (p) full.push(i); });
    if (!full.length) { k.clock.gull = 2; return; }
    var i = any(full), node = k.view.plates[i].getBoundingClientRect(), box = stage.getBoundingClientRect(), s = box.width / 1024;
    var g = document.createElement('button');
    g.className = 'gull';
    g.innerHTML = assetPic('gull') + '<b>Shoo!</b>';
    g.style.left = Math.max(4, Math.min(916, (node.left - box.left) / s + node.width / s / 2 - 54)) + 'px';
    g.style.top = Math.max(360, (node.top - box.top) / s - 76) + 'px';
    g.left = k.dill ? 2.2 : 4; g.k = k; g.plate = i;
    g.addEventListener('pointerdown', function (e) { e.stopPropagation(); SFX.shoo(); g.remove(); });
    stage.appendChild(g);
    SFX.gull();
  }
  function splash(k) {
    var s = k.shop;
    if (s.iced) return;
    var spot = Math.floor(Math.random() * s.cookers.length);
    s.iced = { spot: spot, taps: 3 };
    k.view.cookers[spot].dataset.iced = 3;
    SFX.wave();
  }
  var spark = 0;
  function happenings(dt) {
    kitchens.forEach(function (k) {
      var gulls = run.event === 'gulls' ? 1 : 0;
      var waves = run.event === 'wave' ? 1 : 0;
      if (k.shadeFor > 0 && (k.shadeFor -= dt) <= 0) Array.prototype.forEach.call(k.inner.parentNode.querySelectorAll('.shade'), function (n) { n.remove(); });
      if (k.dill && run.sides[1].meter >= FULL && (k.fireIn = (k.fireIn === undefined ? 3 : k.fireIn) - dt) <= 0) { k.fireIn = undefined; fire(k); }
      if (gulls && (k.clock.gull -= dt) <= 0) { k.clock.gull = (11 + Math.random() * 6) / gulls; sendGull(k); }
      if (waves && (k.clock.wave -= dt) <= 0) { k.clock.wave = (10 + Math.random() * 6) / waves; splash(k); }
    });
    drift(dt);
    washUp(dt);
    if (run.event === 'castle' && (spark -= dt) <= 0) { spark = 1.4 + Math.random() * 1.8; firework(); }
    Array.prototype.forEach.call(stage.querySelectorAll('.gull'), function (g) {
      g.left -= dt;
      if (g.left > 0) return;
      var s = g.k.shop, i = g.plate;
      if (s.plates[i]) { s.plates[i] = null; if (s.hand && s.hand.kind === 'plate' && s.hand.i === i) s.hand = null; SFX.gull(); flash(g.k, 'The gull got a plate!'); }
      g.remove();
    });
  }
  function firework() {
    var d = document.createElement('i');
    d.className = 'weather boom';
    d.style.left = (80 + Math.random() * 860) + 'px';
    d.style.top = (100 + Math.random() * 130) + 'px';
    d.style.color = any(['#ff5d7a', '#ffd23f', '#1ea7b8', '#ff8a3d', '#ffffff']);
    stage.appendChild(d);
    SFX.boom();
    setTimeout(function () { d.remove(); }, 1300);
  }
  function weather() {
    if (run.event === 'sunset') stage.insertAdjacentHTML('beforeend', '<div class="weather sunset"></div>');
    kitchens.forEach(function (k) {
      if (run.event === 'castle' || run.event === 'showdown') k.shop.until.double = 1e9;
    });
  }

  /* ---------- rounds ---------- */
  var SCOOPS = {
    2: [['k_tub_straw', 'p_waffle_straw'], 'New: strawberry!', 'A pink tub joined the stall. Check which flavour the picture shows.'],
    3: [['k_tub_choco', 'p_waffle_choco_van'], 'Stack them high!', 'Chocolate is here, and some cones want two scoops. Swipe the bottom one first.'],
    5: [['p_waffle_van_straw_choco'], 'Triple scoops!', 'Three scoops, bottom one first. If it goes wrong, bin it and start again.'],
    6: [['p_lemon_straw', 'p_cocoa_van'], 'Slush floats!', 'Pour the slush first, then swipe the tub to drop a scoop on top.']
  };
  var NEWS = {
    2: [['k_top_berry'], 'New: red sauce!', 'Squeeze it on a hot dog when the picture shows red. Tap the tray, then the bottle.'],
    3: [['k_top_blue'], 'New: green sprinkles!', 'Shake them on hot dogs when the picture shows green.'],
    4: [['k_top_choc'], 'New: crunch!', 'Check the picture carefully. Some hot dogs need it.'],
    7: [['p_pancake_cream_berry', 'p_lemon'], 'Big orders!', 'Some customers now want two things. Tap them once for each.']
  };
  var FULL = 4;
  var TRICKS = {
    gull: { name: 'Send a gull!', pic: 'gull', said: 'sent a gull' },
    wave: { name: 'Send a wave!', pic: 'k_cook_empty', said: 'sent a wave' },
    crowd: { name: 'Send a tour!', pic: 'n12_happy', said: 'sent a tour' },
    shade: { name: 'Open umbrella!', pic: 'umbrella', said: 'shaded your stall' }
  };
  function paintMeters() {
    kitchens.forEach(function (k) {
      var me = run.sides[k.n], b = k.meter;
      if (!b) return;
      var full = me.meter >= FULL;
      if (full && !me.next) me.next = any(Object.keys(TRICKS));
      var h = full ? assetPic(TRICKS[me.next].pic) + '<b>' + TRICKS[me.next].name + '</b>'
        : '<b>Trick meter</b><span>' + [0, 1, 2, 3].map(function (i) { return '<i class="' + (i < me.meter ? 'on' : '') + '"></i>'; }).join('') + '</span>';
      b.classList.toggle('full', full);
      if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
    });
  }
  function fire(k) {
    var me = run.sides[k.n], them = kitchens[1 - k.n];
    if (paused || me.meter < FULL || !me.next) return;
    var t = me.next, s = them.shop;
    me.meter = 0; me.next = null;
    SFX.send();
    flash(them, nameOf(k.n) + ' ' + TRICKS[t].said + '!', true);
    if (t === 'gull') sendGull(them);
    if (t === 'wave') splash(them);
    if (t === 'crowd') { extra(them); extra(them); }
    if (t === 'shade') { them.inner.parentNode.insertAdjacentHTML('beforeend', '<div class="shade"></div>'); them.shadeFor = 9; }
    paintMeters();
  }
  /* one more customer walks up to a stall */
  function extra(k) {
    var s = k.shop;
    s.plan.splice(s.next, 0, { at: s.t + 1 + Math.random() * 2, who: any(CROWD.people), want: [order(s.kit.toppings)] });
    s.closed = false;
  }
  /* the other stall served the visitor first: the player waves and goes */
  function grabbed(k, who) {
    var s = k.shop;
    for (var i = s.next; i < s.plan.length; i++) if (s.plan[i].who === who) s.plan[i].who = any(CROWD.people);
    s.slots.forEach(function (c, slot) {
      if (!c || c.who !== who) return;
      s.slots[slot] = null;
      s.emit('leave', { slot: slot, who: who, happy: true });
      flash(k, VIS[who].name + ' was grabbed first!');
    });
    k.view.handle(s.drain());
  }
  /* the crowd drifts to whoever is serving faster */
  function drift(dt) {
    run.driftIn -= dt;
    if (run.driftIn > 0 || run.drifted >= 3) return;
    run.driftIn = 15;
    var a = kitchens[0].shop.stats.served, b = kitchens[1].shop.stats.served;
    if (a === b) return;
    var k = kitchens[a > b ? 0 : 1];
    if (k.shop.closed) return;
    run.drifted++;
    extra(k);
    tone(700, 0, 0.12, 0.09, 'triangle', 1100); drum(880, 0.1, 0.14);
    flash(k, 'The crowd likes you!');
  }
  /* a chest washes up at both stalls: first tap takes it */
  var chestIn = 8;
  function washUp(dt) {
    var here = stage.querySelectorAll('.washed');
    if (run.event !== 'treasure') return;
    if (here.length) {
      chestIn -= dt;
      if (chestIn <= -6) Array.prototype.forEach.call(here, function (n) { n.remove(); });
      return;
    }
    chestIn -= dt;
    if (chestIn > -9) return;
    chestIn = 0;
    SFX.wave();
    kitchens.forEach(function (k) {
      var b = document.createElement('button');
      b.className = 'washed';
      b.innerHTML = assetPic('s_chest_light') + '<b>Grab it!</b>';
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); grab(k); });
      k.inner.parentNode.appendChild(b);
      b.kitchen = k;
    });
  }
  function grab(k) {
    if (!stage.querySelector('.washed')) return;
    Array.prototype.forEach.call(stage.querySelectorAll('.washed'), function (n) { n.remove(); });
    chestIn = 0;
    run.sides[k.n].coins += 15;
    SFX.buy();
    flash(k, 'Treasure! +15', true);
  }

  function nextRound() {
    run.round++;
    var pool = Object.keys(EVENTS).filter(function (e) { return e !== run.last && e !== 'showdown'; });
    run.event = (TEST && root.__wars && root.__wars.force) || (run.round >= 3 ? any(pool) : null);
    if (run.round % 5 === 0) run.event = 'showdown';
    run.last = run.event;
    run.driftIn = 15; run.drifted = 0; chestIn = 0;
    run.visitor = null;
    if (run.round === 2 || (run.round > 2 && Math.random() < 0.55)) run.visitor = Object.keys(VIS)[run.met++ % 4];
    run.sides.forEach(function (s) { s.chain = []; });
    build();
    spark = 0.5;
    paused = true;
    var steps = [];
    if (SCOOPS[run.round]) steps.push([SCOOPS[run.round][0].map(function (p) { return assetPic(p); }).join(''), SCOOPS[run.round][1], SCOOPS[run.round][2]]);
    if (NEWS[run.round]) steps.push([NEWS[run.round][0].map(function (p) { return assetPic(p); }).join(''), NEWS[run.round][1], NEWS[run.round][2]]);
    if (run.event) steps.push([assetPic(EVENTS[run.event].pic, 'tall'), EVENTS[run.event].title, EVENTS[run.event].text]);
    (function show() {
      var s = steps.shift();
      if (s) return explain(s[0], s[1], s[2], show);
      SFX.horn();
      if (run.round === 1) root.SHOW.opening(stage, 'Open!', 2);
      setTimeout(function () { if (playing) root.SHOW.round(stage, 'Round ' + run.round, run.event ? EVENTS[run.event].title : 'Who will earn the most?', run.event === 'showdown' ? 'hot' : ''); }, run.round === 1 && !AUTO ? 1100 : 0);
      weather();
      if (AUTO) resume(); else setTimeout(resume, 0);
    })();
  }

  function roundOver() {
    hold();
    var earned = [0, 1].map(function (n) { return Math.max(0, kitchens[n].shop.stats.moneyIn); });
    var winner = earned[0] === earned[1] ? -1 : earned[0] > earned[1] ? 0 : 1;
    [0, 1].forEach(function (n) {
      var me = run.sides[n];
      me.coins += earned[n] + 10 + run.round * 4 + (winner === n ? 15 : 0);
      kitchens[n].shop.stats.moneyIn = 0;
    });
    if (winner >= 0) run.sides[winner].stars++;
    if (run.event === 'showdown' && winner >= 0 && run.sides[winner].hearts < 5) run.sides[winner].hearts++;
    paintTop();
    SFX.clear();
    openShop(winner, earned);
  }

  var GOODS = [
    { id: 'spot', max: 1, price: 60, pic: 'k_cook_pancake', name: 'One more grill' },
    { id: 'taps', max: 1, price: 60, pic: 'k_fill_juice_3', name: 'Cup stand' },
    { id: 'plates', max: 1, price: 45, pic: 'k_plate', name: 'More trays' },
    { id: 'fast', max: 3, price: 70, pic: 'k_cook_raw', name: 'Hotter grill' },
    { id: 'warm', max: 2, price: 55, pic: 'k_cook_pancake', name: 'Warmer' },
    { id: 'jug', max: 2, price: 50, pic: 'k_jug_juice', name: 'Faster slush' },
    { id: 'sofa', max: 3, price: 65, pic: 'chair', name: 'Beach chairs' },
    { id: 'tipjar', max: 3, price: 55, pic: 'coin', name: 'Tip jar' },
    { id: 'heart', max: 99, price: 80, pic: null, name: 'Heart back' }
  ];
  function price(n, g) { return Math.round(g.price * (1 + 0.6 * (run.sides[n].ups[g.id] || 0))); }
  function offersFor(n) {
    var me = run.sides[n];
    var list = GOODS.filter(function (g) { return g.id === 'heart' ? me.hearts < 5 : me.ups[g.id] < g.max; }).sort(function () { return Math.random() - 0.5; });
    var heart = list.filter(function (g) { return g.id === 'heart'; })[0];
    list = list.slice(0, 3);
    if (heart && me.hearts <= 2 && list.indexOf(heart) < 0) list[2] = heart;
    return list;
  }
  function buy(n, g) { var me = run.sides[n]; me.coins -= price(n, g); if (g.id === 'heart') me.hearts++; else me.ups[g.id]++; }
  function botShop(n, offers) {
    offers.forEach(function (g) { if (run.sides[n].coins >= price(n, g)) buy(n, g); });
  }
  function openShop(winner, earned) {
    var offers = [offersFor(0), offersFor(1)];
    var bought = [[], []], ready = [false, false];
    if (AUTO) { botShop(0, offers[0]); botShop(1, offers[1]); return nextRound(); }
    if (run.mode === 'dill') { botShop(1, offers[1]); ready[1] = true; }
    var d = over('shop beach', '');
    var head = winner < 0 ? 'A tie!' : run.mode === 'dill' ? ['You win!', 'Mr. Dill wins!'][winner] : nameOf(winner) + ' wins!';
    function column(n) {
      var me = run.sides[n], secret = run.mode === 'dill' && n === 1;
      var top = '<i class="awn"></i><div class="body"><h2>' + nameOf(n) + '</h2><div class="money"><span class="purse">' + assetPic('coin', 'coin') + '<b>' + (secret ? '?' : me.coins) + '</b></span><em>+' + earned[n] + '</em></div>';
      if (secret) return '<div class="col c1">' + top + '<div class="secret">' + assetPic('dill', 'who') + '<p>Secret shopping&hellip; &#129323;</p></div><p class="isready">Mr. Dill is ready &#10003;</p></div></div>';
      return '<div class="col c' + n + '">' + top + '<div class="tiles">' + offers[n].map(function (g, i) {
        var got = bought[n].indexOf(g.id) >= 0, cost = price(n, g), can = !got && !ready[n] && me.coins >= cost;
        return '<div class="tile' + (can ? ' can' : '') + (got ? ' done' : '') + '"><i class="glow"></i>' + (g.pic ? assetPic(g.pic) : '<span class="bigheart">&#10084;</span>') + '<b>' + g.name + '</b>' +
          '<button class="pay" data-buy="' + n + ':' + i + '"' + (can ? '' : ' disabled') + '>' + (got ? '&#10003;' : assetPic('coin', 'coin') + cost) + '</button></div>';
      }).join('') + '</div><button class="go' + (ready[n] ? ' soft' : '') + '" data-ready="' + n + '">' + (ready[n] ? 'Waiting&hellip;' : '&#10003; Ready!') + '</button></div></div>';
    }
    function paint() {
      d.innerHTML = '<div class="shore"><i class="rays"></i>' + assetPic(hero(0), 'face left') + assetPic(hero(1), 'face right') + '<h3>Round ' + run.round + '</h3><h1' + (head.length > 9 ? ' class="long"' : '') + '>' + head + '</h1>' + column(0) + column(1) + '</div>';
      on(d, '[data-buy]', function (b) {
        var p = b.dataset.buy.split(':'), n = +p[0], g = offers[n][+p[1]];
        buy(n, g); bought[n].push(g.id); SFX.buy(); paint(); paintTop();
      });
      on(d, '[data-ready]', function (b) {
        ready[+b.dataset.ready] = !ready[+b.dataset.ready];
        if (ready[0] && ready[1]) { closeOver(d); return nextRound(); }
        paint();
      });
    }
    paint();
    if (winner >= 0 && root.UI) root.UI.party(d, 'confetti', 50);
  }

  function gameOver() {
    hold();
    playing = false;
    var a = run.sides[0], b = run.sides[1];
    var winner = a.hearts > b.hearts ? 0 : b.hearts > a.hearts ? 1 : a.coins >= b.coins ? 0 : 1;
    save.best = Math.max(save.best, run.round);
    save.wins[winner]++;
    keep();
    SFX.clear();
    var title = run.mode === 'dill' ? ['You win!', 'Mr. Dill wins!'][winner] : nameOf(winner) + ' wins!';
    var d = over('card finale', '<i class="rays"></i><div class="sheet"><div class="champ">' + assetPic('trophy', 'cup') + assetPic(hero(winner), 'who') + assetPic('trophy', 'cup') + '</div><h1>' + title + '</h1><p>' + nameOf(1 - winner) + ' ran out of hearts in <b>round ' + run.round +
      '</b>.<br>Stars: ' + nameOf(0) + ' ' + a.stars + ', ' + nameOf(1) + ' ' + b.stars + '.</p><div class="btns"><button class="go" data-again>Rematch</button><button class="go soft" data-home>Home</button></div></div>');
    for (var i = 0; i < 5; i++) setTimeout(firework, i * 280);
    if (root.UI) root.UI.party(d, 'confetti', 70);
    on(d, '[data-again]', function () { closeOver(d); start(run.mode); });
    on(d, '[data-home]', function () { closeOver(d); title_(); });
  }

  function start(mode) {
    Array.prototype.forEach.call(stage.querySelectorAll('.over, .banner'), function (n) { n.remove(); });
    run = newRun(mode);
    playing = true;
    faceOff(nextRound);
  }

  /* Who is against whom, before the first round. */
  function faceOff(go) {
    if (AUTO) return go();
    function half(n, art) { return '<div class="half p' + n + '"><i class="rays"></i>' + assetPic(art, 'vsart') + '<h1>' + nameOf(n) + '</h1></div>'; }
    var d = over('card vsover', half(0, 'surfmonkey_happy') + half(1, run.mode === 'dill' ? 'dill' : 'crab_happy') + '<b class="vsbig">VS</b><button class="go" data-ok>Ready!</button>');
    SFX.horn();
    on(d, '[data-ok]', function () { closeOver(d); go(); });
  }
  function hero(n) { return n === 0 ? 'surfmonkey_happy' : run.mode === 'dill' ? 'dill' : 'crab_happy'; }

  var HOW = [
    [['k_mix_pancake', 'k_cook_pancake'], 'Hot dogs', 'Tap the sausages, then a grill. When they turn golden, tap the grill to put one in a bun. Leave them too long and they burn!'],
    [['k_tub_van', 'p_waffle_van'], 'Ice cream', 'Swipe your finger across a tub to scoop. A cone lands on a tray. Stack scoops in the order the picture shows, bottom first!'],
    [['k_jug_juice', 'p_cocoa'], 'Slush', 'Hold a slush machine to pour. Let go when the cup is nearly full.'],
    [['crab_happy'], 'Beat the other stall', 'You each have your own customers. Unhappy ones walk next door. Serve fast to fill your trick meter, and the crowd will like you more!']
  ];
  function howTo(done) {
    var i = 0;
    (function step() {
      var h = HOW[i++];
      if (!h) return done();
      explain(h[0].map(function (p) { return assetPic(p); }).join(''), h[1], h[2], step, i === HOW.length ? 'Ready!' : 'Next');
    })();
  }
  function begin(mode) {
    if (save.seen.how) return start(mode);
    howTo(function () { save.seen.how = true; keep(); start(mode); });
  }

  function title_() {
    playing = false;
    paused = true;
    hush();
    clearPanes();
    Array.prototype.forEach.call(stage.querySelectorAll('.over, .banner'), function (n) { n.remove(); });
    var d = over('wars-title', '<h1>Shop<br>Wars</h1><div class="food">' + assetPic('p_pancake_cream_berry') + assetPic('p_waffle_van_straw_choco') + assetPic('p_cocoa') + '</div>' +
      '<p>Two stalls, one beach. Whose will last longer?</p><div class="btns"><button class="go" data-two>2 players</button>' +
      '<button class="go" data-dill>' + assetPic('dill_face', 'face') + 'Against Mr. Dill</button></div>' +
      '<div class="btns small"><button class="soft" data-how>How to play</button><button class="soft" data-mute>' + (save.muted ? 'Sound: off' : 'Sound: on') + '</button>' +
      '<button class="soft" data-home>Home</button></div>' + (save.best ? '<p class="best">Longest match: ' + save.best + ' rounds</p>' : ''));
    on(d, '[data-two]', function () { closeOver(d); begin('two'); });
    on(d, '[data-dill]', function () {
      closeOver(d);
      if (save.seen.dill) return begin('dill');
      explain(assetPic('dill_face'), 'Mr. Dill has a stall', 'His is the right-hand one. He cooks on his own, and he plays to win.', function () { save.seen.dill = true; keep(); begin('dill'); });
    });
    on(d, '[data-how]', function () { closeOver(d); howTo(title_); });
    on(d, '[data-mute]', function (n) { save.muted = !save.muted; keep(); wakeSound(); n.textContent = save.muted ? 'Sound: off' : 'Sound: on'; });
    on(d, '[data-home]', function () { location.href = '../index.html'; });
  }

  function pause() {
    if (!playing || stage.querySelector('.over')) return;
    hold();
    var d = over('card', '<div class="sheet"><h1>Paused</h1><p>Round ' + run.round + '.</p><div class="btns"><button class="go" data-ok>Keep cooking</button>' +
      '<button class="go soft" data-mute>' + (save.muted ? 'Sound: off' : 'Sound: on') + '</button><button class="go soft" data-home>Stop</button></div></div>');
    on(d, '[data-ok]', function () { closeOver(d); resume(); });
    on(d, '[data-mute]', function (n) { save.muted = !save.muted; keep(); wakeSound(); n.textContent = save.muted ? 'Sound: off' : 'Sound: on'; });
    on(d, '[data-home]', function () { closeOver(d); title_(); });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { pause(); Sound.pause(); if (ac) ac.suspend(); } else if (ac) { ac.resume(); } });

  /* ---------- Mr. Dill: the cafe's own hint tells him the next move; he makes it at an average player's pace ---------- */
  var IDS = ['pancakemix', 'scoop_van', 'cook0', 'cook1', 'cook2', 'plate0', 'plate1', 'jug_lemon', 'cup0', 'cream', 'blue', 'bin'];
  function dillTick(k, dt) {
    var s = k.shop;
    k.view.idle = 0;
    var cup = Object.keys(s.pouring)[0];
    if (cup !== undefined) {
      if (k.stopAt === undefined) k.stopAt = 0.82 + Math.random() * 0.14;
      if (s.cups[+cup].fill >= k.stopAt) { s.act('stop:cup' + cup); k.stopAt = undefined; }
      return;
    }
    k.wait -= dt;
    if (k.wait > 0) return;
    k.wait = (k.react || 1.2) * (0.7 + Math.random() * 0.6);
    var gull = Array.prototype.filter.call(stage.querySelectorAll('.gull'), function (g) { return g.k === k; })[0];
    if (gull && Math.random() < 0.7) { SFX.shoo(); gull.remove(); return; }
    var turnAt = -1;
    s.cookers.forEach(function (c, i) { if (turnAt < 0 && canTurn(s, i)) turnAt = i; });
    if (turnAt >= 0 && Math.random() < 0.5) return turn(k, turnAt);
    if (s.iced) { point(k, k.view.targets['cook' + s.iced.spot]); s.tapCooker(s.iced.spot); k.view.handle(s.drain()); return; }
    var id = Math.random() < (k.miss === undefined ? 0.1 : k.miss) ? any(IDS) : s.hint();
    if (!id) return;
    var m = /^customer(\d)$/.exec(id);
    point(k, m ? k.view.customers[+m[1]] : k.view.targets[id.replace('stop:', '')]);
    if (m) s.tapCustomer(+m[1]); else s.act(id);
    k.view.handle(s.drain());
  }
  function point(k, node) {
    var p = k.inner.parentNode, glove = p.querySelector('.glove');
    if (!glove || !node) return;
    var r = node.getBoundingClientRect(), o = p.getBoundingClientRect(), s = stage.getBoundingClientRect().width / 1024;
    glove.style.transform = 'translate(' + (r.left + r.width / 2 - o.left) / s + 'px,' + (r.top + r.height * 0.55 - o.top) / s + 'px)';
  }

  /* ---------- the clock ---------- */
  var ending = 0;
  function step(dt) {
    if (!playing || paused) return;
    kitchens.forEach(function (k) { if (!paused && !k.frozen) { k.view.update(dt); if (k.dill || k.bot) dillTick(k, dt); } });
    if (paused) return;
    happenings(dt);
    cookSounds(dt);
    paintTop();
    showTurns();
    if (run.sides.some(function (s) { return s.hearts <= 0; })) return gameOver();
    if (kitchens.every(function (k) { return k.shop.closed && !k.frozen; })) { ending += dt; if (ending > 1.6) { ending = 0; roundOver(); } } else ending = 0;
  }
  var last = 0;
  requestAnimationFrame(function frame(now) {
    var dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    step(dt);
    requestAnimationFrame(frame);
  });
  if (TEST) root.__wars = {
    at: function (n, mode) { Array.prototype.forEach.call(stage.querySelectorAll('.over, .banner'), function (x) { x.remove(); }); run = newRun(mode); playing = true; run.round = n - 1; nextRound(); },
    state: function () { return { run: run, kitchens: kitchens, paused: paused, playing: playing }; },
    start: start, step: step, auto: function () { AUTO = true; }, save: save, chest: chest, fire: fire, grab: grab,
    advance: function (s) { for (var t = 0; t < s; t += 0.1) step(0.1); }
  };
  title_();
})();
