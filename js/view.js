/* Draws one shop on its own 768 x 1024 board and turns taps into moves.
   Everything belongs to the instance, so two of these can run side by side. */
(function (root) {
  'use strict';
  var TEXT = root.TEXT, Sound = root.Sound, Logic = root.Logic;
  var SLOT_X = [96, 288, 480, 672];
  var PLATE_X = [186, 324, 462];
  var SPOTS = {                                       // where the griddle spots go
    1: [[184, 620, 400, 242]],
    2: [[180, 660, 204, 150], [390, 660, 204, 150]],
    3: [[180, 624, 204, 126], [390, 624, 204, 126], [285, 754, 204, 126]],
    4: [[180, 624, 204, 126], [390, 624, 204, 126], [180, 754, 204, 126], [390, 754, 204, 126]]
  };
  var TOPS = { 1: [[214, 866, 148, 148]], 2: [[188, 874, 144, 140], [352, 874, 144, 140]],
    3: [[162, 884, 132, 130], [302, 884, 132, 130], [442, 884, 132, 130]],
    4: [[154, 886, 105, 128], [261, 886, 105, 128], [368, 886, 105, 128], [475, 886, 105, 128]] };
  var TOP_ART = { cream: 'cream', berry: 'strawberries', blue: 'blue_bowl', choc: 'choc_bowl' };

  function el(parent, cls, x, y, w, h, html) {
    var d = document.createElement('div');
    d.className = cls;
    if (x !== undefined) d.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    if (html) d.innerHTML = html;
    parent.appendChild(d);
    return d;
  }
  function pic(name, cls) { return '<img class="' + (cls || '') + '" src="assets/' + name + '.webp" alt="" draggable="false">'; }
  function setPic(img, name) {
    if (img.dataset.n === name) return;
    img.dataset.n = name;
    img.src = 'assets/' + name + '.webp';
  }
  function anim(node, cls, ms) {
    node.classList.remove(cls);
    void node.offsetWidth;                          // restart the animation
    node.classList.add(cls);
    clearTimeout(node['_' + cls]);
    node['_' + cls] = setTimeout(function () { node.classList.remove(cls); }, ms || 600);
  }
  /* Rosy is the puppy in her fur colour with everything she is wearing drawn on top. */
  function petLayers(wear, mood) {
    var end = mood ? '_' + mood : '';
    return ['pet_' + (wear.fur || 'gold') + end].concat(root.Career.LAYERS.filter(function (s) { return wear[s]; })
      .map(function (s) { return 'wear_' + s + '_' + wear[s] + end; }));
  }
  function petHtml(wear, mood, cls) {
    return '<div class="pet ' + (cls || '') + '">' + petLayers(wear, mood).map(function (n) { return pic(n); }).join('') + '</div>';
  }
  function setPet(node, wear, mood) {
    var key = petLayers(wear, mood).join();
    if (node.dataset.k === key) return;
    node.dataset.k = key;
    node.innerHTML = petLayers(wear, mood).map(function (n) { return pic(n); }).join('');
  }
  function orderPic(want) {
    return want === 'lemon' ? 'lemonade' : want === 'cocoa' ? 'cocoa' : 'p_' + want.split('+').join('_');
  }
  function plateName(p) { return orderPic(Logic.plateKey(root.CONFIG, p)); }
  /* String of little lights for the lights decoration. */
  function lights(theme) {
    if (!theme || theme === 'cozy') return '';
    var cols = theme === 'rainbow' ? ['#ff5d6c', '#ffb22e', '#ffe63b', '#5fd66b', '#4fb3ff', '#b384ff'] : ['#fff6c2', '#7fe3ff', '#ffc98a'];
    var html = '<svg class="lights" viewBox="0 0 768 70" width="768" height="70"><path d="M0 8Q96 52 192 10Q288 52 384 10Q480 52 576 10Q672 52 768 8" fill="none" stroke="#3b2a22" stroke-width="3"/>';
    for (var i = 0; i < 24; i++) {
      var x = 16 + i * 32, t = (x % 192) / 192, y = 10 + Math.sin(t * Math.PI) * 24 + 8;
      var c = cols[i % cols.length];
      html += theme === 'beach'
        ? '<circle cx="' + x + '" cy="' + y + '" r="10" fill="' + c + '" stroke="#c9874a" stroke-width="3"/>'
        : '<path d="M' + x + ' ' + (y - 9) + 'q11 12 0 22q-11-10 0-22z" fill="' + c + '"/>';
    }
    return html + '</svg>';
  }

  var HEART = 'M12 21C4 15 1 11 1 6.8 1 3.5 3.6 1 6.6 1 9 1 11 2.5 12 4.5 13 2.5 15 1 17.4 1 20.4 1 23 3.5 23 6.8 23 11 20 15 12 21Z';
  function heart(fill) {                             // 1 full, 0.5 half, 0 empty
    var half = fill === 0.5 ? '<path d="M12 4.5C11 2.5 9 1 6.6 1 3.6 1 1 3.5 1 6.8 1 11 4 15 12 21Z" fill="#ff5470"/>' : '';
    return '<svg viewBox="0 0 24 22"><path d="' + HEART + '" fill="' + (fill === 1 ? '#ff5470' : '#ecd9d2') + '"/>' + half +
      '<path d="' + HEART + '" fill="none" stroke="' + (fill ? '#d62f55' : '#c4a69c') + '" stroke-width="1.6"/></svg>';
  }

  /* opts: shopName, muted, baseCoins, baseStars, onMenu, onEvent, onClosed,
     look { wall, counter, art, plant, lights, up, wear, toys, tricks }, compliment */
  function ShopView(parent, shop, opts) {
    this.shop = shop;
    this.opts = opts || {};
    this.look = this.opts.look || { up: {}, wear: {}, toys: [], tricks: [] };
    this.targets = {};
    this.idle = 0;
    this.quiet = 0;
    this.mistakes = 0;
    this.lastMistake = '';
    this.force = null;                               // tutorial override for the pointing hand
    this.rosyUntil = 0;
    this.rosyRank = 0;
    this.trick = 0;
    this.compliment = !!this.opts.compliment;
    this.clock = 0;
    this.build(parent);
  }
  var V = ShopView.prototype;

  V.target = function (id, cls, x, y, w, h, html) {
    var d = el(this.board, 'target ' + cls, x, y, w, h, html);
    d.dataset.id = id;
    this.targets[id] = d;
    return d;
  };

  V.build = function (parent) {
    var b = this.board = el(parent, 'board');
    function pips(n) { return n ? '<span class="pips">' + new Array(n + 1).join('<i></i>') + '</span>' : ''; }
    var o = this.opts, self = this, shop = this.shop, kit = shop.kit, look = this.look, up = look.up || {};
    function themed(spot) { return look[spot] && look[spot] !== 'cozy' ? look[spot] : ''; }
    el(b, 'layer', 0, 0, 768, 520, pic('bg_wall' + (themed('wall') ? '_' + themed('wall') : ''), 'fill'));
    if (themed('lights')) el(b, 'layer', 0, 112, 768, 70, lights(look.lights));
    if (themed('art')) el(b, 'layer', 306, 132, 132, 108, pic('art_' + look.art, 'fill'));
    if (up.seat) el(b, 'layer', 6, 262, 190, 132, pic('seat', 'fill'));
    if (up.music) el(b, 'layer', 208, 348, 100, 84, pic('radio', 'fill'));
    if (themed('plant')) el(b, 'layer', 318, 300, 84, 132, pic('plant_' + look.plant, 'fill'));
    if (up.warm) el(b, 'layer', 414, 350, 90, 82, pic('warmer', 'fill') + pips(up.warm));
    if (up.fridge) el(b, 'layer', 662, 214, 98, 174, pic('fridge', 'fill'));
    if (up.sofa) el(b, 'layer', 534, 300, 228, 132, pic('sofa', 'fill'));

    this.customers = [];
    for (var i = 0; i < 4; i++) {
      var c = this.target('customer' + i, 'customer', SLOT_X[i] - 94, 122, 188, 350);
      c.innerHTML = '<div class="person">' + pic('grandma') + '</div><div class="bubble"><div class="wants"></div><div class="hearts"></div></div><div class="say"></div>';
      this.customers.push(c);
    }
    el(b, 'layer', 0, 434, 768, 590, pic('counter' + (themed('counter') ? '_' + themed('counter') : ''), 'fill'));
    el(b, 'sign', 224, 446, 320, 46).textContent = o.shopName || TEXT.nameDefault;

    this.plates = [];
    for (var p = 0; p < 3; p++) {
      var s = this.target('plate' + p, 'slot', PLATE_X[p], 504, 120, 112);
      s.innerHTML = pic('p_pancake', 'food');
      this.plates.push(s);
    }

    this.stockBadges = {};
    function badge(node, key) {
      if (!shop.stock) return;
      var n = el(node, 'stock');
      self.stockBadges[key] = n;
    }

    var batter = this.target('batter', 'pad', 14, 504, 154, 150, pic('batter', 'art'));
    badge(batter, 'batter');

    var grow = 1 + (up.jug || 0) * 0.07;
    var lm = this.target('lemon', 'pad', 600, 504, 156, 154, '<div class="jugbox" style="scale:' + grow + '">' + pic('jug', 'jug') +
      '<div class="glass">' + pic('glass_empty', 'empty') + '<div class="fillwrap">' + pic('lemonade', 'full') + '</div></div></div>' + pips(up.jug));
    this.glass = lm.querySelector('.fillwrap');
    badge(lm, 'lemon');

    if (kit.cocoa) {
      var cm = this.target('cocoa', 'pad', 596, 662, 138, 138, pic('cocoa_pot', 'pot') +
        '<div class="mug">' + pic('mug_empty', 'empty') + '<div class="fillwrap">' + pic('cocoa', 'full') + '</div></div>');
      this.mug = cm.querySelector('.fillwrap');
      badge(cm, 'cocoa');
    }

    this.spots = [];
    var where = SPOTS[shop.spots.length];
    for (var g = 0; g < shop.spots.length; g++) {
      var w = where[g];
      var sp = this.target('griddle' + g, 'griddle' + (up.fast ? ' quick' : ''), w[0], w[1], w[2], w[3],
        pic('griddle', 'body') + '<div class="glow"></div>' + pic('raw', 'cake') +
        '<div class="steam s1"></div><div class="steam s2"></div><div class="steam s3"></div>' +
        '<svg class="spark" viewBox="0 0 80 80"><path d="M30 6l6 18 18 6-18 6-6 18-6-18-18-6 18-6z"/><path d="M62 44l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/></svg>' +
        (g === 0 ? pips(up.fast) : ''));
      sp.cake = sp.querySelector('.cake');
      this.spots.push(sp);
    }

    if (kit.waffle) {
      var iron = this.target('iron', 'iron', 8, 660, 166, 162, pic('iron_open', 'body') + '<span class="light"></span>' +
        '<div class="steam s1"></div><div class="steam s2"></div>');
      this.iron = iron;
      badge(iron, 'batter2');
      if (this.stockBadges.batter2) this.stockBadges.batter2.style.display = 'none';
    }

    var tops = kit.toppings, spread = TOPS[tops.length];
    tops.forEach(function (t, k) {
      var q = spread[k];
      var pad = self.target(t, 'pad', q[0], q[1], q[2], q[3], pic(TOP_ART[t], 'art'));
      badge(pad, t);
    });
    this.target('bin', 'pad small', 24, 832, 116, 116, pic('bin', 'art'));

    var wear = look.wear || {};
    el(b, 'layer', 562, 924, 204, 98, pic(wear.bed || 'cushion', 'fill'));
    var toys = look.toys || [];
    if (toys.length) this.toy = el(b, 'layer toy', 724, 934 - 46 * toys.length, 42, 46 * toys.length,
      toys.map(function (k) { return pic('toy_' + k); }).join(''));
    var r = this.target('rosy', 'rosy', 580, 836, 170, 176, petHtml(wear));
    this.rosy = r;
    this.rosyImg = r.querySelector('.pet');
    ['', 'happy', 'perk', 'cover', 'nap'].forEach(function (m) {     // so a new face never flickers in
      petLayers(wear, m).forEach(function (n) { new Image().src = 'assets/' + n + '.webp'; });
    });

    this.coins = el(b, 'pill coins', 12, 26, 132, 62, pic('coin') + '<b>0</b>');
    this.level = el(b, 'pill level', 150, 26, 244, 62,
      '<svg class="star" viewBox="0 0 36 36"><path d="M18 2l4.7 10 11 1.3-8 7.6 2.1 11L18 26.4 8.2 31.9l2.1-11-8-7.6 11-1.3z"/></svg><div class="bar"><i></i></div><span class="lv"></span>');
    this.target('help', 'round', 400, 6, 112, 112, '<span class="q">?</span>');
    this.target('mute', 'round', 521, 6, 112, 112, '');
    this.target('pause', 'round', 642, 6, 112, 112,
      '<svg viewBox="0 0 76 76"><rect x="23" y="20" width="11" height="36" rx="4"/><rect x="42" y="20" width="11" height="36" rx="4"/></svg>');
    this.showMute(!!o.muted);
    if (this.shop.practice) {
      this.coins.style.display = this.level.style.display = 'none';
      this.targets.help.style.display = this.targets.pause.style.display = 'none';
      el(b, 'pill practice', 150, 26, 360, 62).textContent = TEXT.practice;
    }

    this.fx = el(b, 'fx', 0, 0, 768, 1024);
    this.hand = el(this.fx, 'hand', 0, 0, 90, 110, ShopView.HAND);

    b.addEventListener('pointerdown', function (e) { self.press(e); });
  };

  ShopView.HAND = '<svg viewBox="0 0 90 110"><path d="M32 8c7 0 11 5 11 11v30l6-3c5-2 10 0 12 4 4-2 10-1 12 4 6-1 11 3 11 10v15c0 18-12 30-31 30-15 0-22-6-29-17L11 70c-4-6-1-12 4-13s9 2 12 7l-6-45c-1-6 4-11 11-11z" fill="#fff" stroke="#6b3a1c" stroke-width="5" stroke-linejoin="round"/></svg>';

  V.showMute = function (m) {
    this.targets.mute.innerHTML = '<svg viewBox="0 0 76 76"><path d="M18 30h10l14-12v40L28 46H18z"/>' + (m
      ? '<path class="ln" d="M50 30l16 16M66 30L50 46"/>'
      : '<path class="ln" d="M50 29q7 9 0 18M57 23q12 15 0 30"/>') + '</svg>';
  };

  /* Where on the board a pointer landed; a near miss still counts. */
  V.press = function (e) {
    e.preventDefault();
    var node = e.target.closest ? e.target.closest('.target') : null;
    if (!node) {
      var best = 34, list = this.targets;
      Object.keys(list).forEach(function (id) {
        var r = list[id].getBoundingClientRect();
        if (!r.width) return;
        var dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
        var d = Math.hypot(dx, dy);
        if (d < best) { best = d; node = list[id]; }
      });
    }
    if (!node) return;
    this.tap(node.dataset.id);
  };

  V.tap = function (id) {
    anim(this.targets[id], 'squash', 220);
    Sound.play('tap');
    if (id === 'mute' || id === 'pause' || id === 'help') { if (this.opts.onMenu) this.opts.onMenu(id, this); return; }
    if (id === 'rosy') {
      Sound.play('bark');
      this.react('happy', 1.2, 3);
      this.float('<svg class="love" viewBox="0 0 24 22"><path d="' + HEART + '"/></svg>', 665, 850);
      return;
    }
    this.shop.act(id);
    this.handle(this.shop.drain());
  };

  /* One small reaction at a time, so the puppy never distracts from the cooking. */
  V.react = function (mood, secs, rank) {
    if (this.clock < this.rosyUntil && rank < this.rosyRank) return;
    this.rosyRank = rank;
    this.rosyUntil = this.clock + secs;
    var sprite = { happy: 'happy', perk: 'perk', cover: 'cover', nap: 'nap', spin: 'happy' }[mood] || '';
    setPet(this.rosyImg, this.look.wear || {}, sprite);
    var move = mood;
    var tricks = this.look.tricks || [];
    if (tricks.length && (mood === 'happy' || mood === 'spin') && this.rosyMood !== mood) {
      this.trick = (this.trick + 1) % (tricks.length + 1);   // learned tricks take turns with the old one
      if (this.trick) move = tricks[this.trick - 1];
    }
    this.rosyMood = mood;
    this.rosyImg.className = 'pet ' + move;
    if (this.toy) this.toy.classList.toggle('playing', mood === 'spin' && rank <= 1);
  };

  V.float = function (html, x, y, cls) {
    var d = el(this.fx, 'float ' + (cls || ''), x - 80, y - 30, 160, 60, html);
    setTimeout(function () { d.remove(); }, 1100);
  };

  V.fly = function (name, from, to, cls, w, done) {
    var d = el(this.fx, 'flyer', from[0] - w / 2, from[1] - w / 2, w, w, pic(name));
    d.style.setProperty('--dx', (to[0] - from[0]) + 'px');
    d.style.setProperty('--dy', (to[1] - from[1]) + 'px');
    d.classList.add(cls);
    setTimeout(function () { d.remove(); if (done) done(); }, 430);
  };

  V.mistake = function (kind) {
    this.mistakes = this.lastMistake === kind ? this.mistakes + 1 : 1;
    this.lastMistake = kind;
  };

  V.middle = function (id) {
    var t = this.targets[id];
    return [parseFloat(t.style.left) + parseFloat(t.style.width) / 2, parseFloat(t.style.top) + parseFloat(t.style.height) / 2];
  };

  V.handle = function (events) {
    var self = this;
    events.forEach(function (e) {
      var c = e.slot !== undefined ? self.customers[e.slot] : null;
      var good = true;
      switch (e.type) {
        case 'arrive':
          Sound.play('bell');
          c.who = e.who;
          c.leaving = false;
          c.querySelector('.say').textContent = e.soldOut ? TEXT.soldOut : '';
          c.classList.remove('leave', 'gone');
          c.classList.toggle('soldout', !!e.soldOut);
          anim(c, 'enter', 500);
          if (self.compliment && !e.soldOut) {              // someone notices what is new
            self.compliment = false;
            c.querySelector('.say').textContent = TEXT.newThing;
            setTimeout(function () { if (!c.leaving) c.querySelector('.say').textContent = ''; }, 2600);
          }
          self.visits = self.visits || {};
          if (self.visits[e.who]) { Sound.play('bark'); self.react('spin', 1.2, 3); }   // hello again!
          self.visits[e.who] = true;
          break;
        case 'pour': Sound.play('pour'); anim(self.spots[e.spot].cake, 'plop', 400); break;
        case 'stage':
        case 'iron':
          if (e.stage === 'bubbles') Sound.play('sniff');
          if (e.stage === 'golden' || e.stage === 'ready') {
            Sound.play('ding');
            self.react('perk', 1.6, 2);
            if (e.type === 'stage') anim(self.spots[e.spot].cake, 'bounce', 900); else anim(self.iron, 'squash', 220);
          }
          if (e.stage === 'burnt') {
            Sound.play('smoke');
            self.react('cover', 2.6, 5);
            var at = self.middle(e.type === 'iron' ? 'iron' : 'griddle' + e.spot);
            self.puff(at[0], at[1]);
          }
          good = false;
          break;
        case 'ironPour': Sound.play('pour'); break;
        case 'lid': Sound.play('pop'); anim(self.iron, 'squash', 220); break;
        case 'ironWait': anim(self.iron, 'wiggle', 400); Sound.play('soft'); good = false; break;
        case 'wiggle': anim(self.spots[e.spot].cake, 'wiggle', 400); Sound.play('soft'); good = false; break;
        case 'flip':
          Sound.play('flip');
          self.fly(e.base === 'waffle' ? 'waffle' : 'pancake', self.middle(e.base === 'waffle' ? 'iron' : 'griddle' + e.spot),
            [PLATE_X[e.plate] + 60, 560], 'arc', 150);
          self.plates[e.plate].dataset.wait = '1';
          setTimeout(function () { self.plates[e.plate].dataset.wait = ''; anim(self.plates[e.plate], 'squash', 220); }, 400);
          break;
        case 'top': Sound.play('squirt'); anim(self.plates[e.plate], 'squash', 220); break;
        case 'select': Sound.play('pop'); break;
        case 'lemonReady': Sound.play('lemon'); good = false; break;
        case 'soldOut':
          Sound.play('soft');
          self.float(TEXT.soldOut, 384, 500, 'note');
          good = false;
          break;
        case 'bin':
          Sound.play('bin');
          var from = typeof e.from === 'number' ? [PLATE_X[e.from] + 60, 560]
            : self.middle(e.from === 'iron' ? 'iron' : 'griddle' + e.from.slice(4));
          self.fly(typeof e.from === 'number' ? 'pancake' : 'burnt', from, [82, 884], 'arc', 120);
          if (!self.shop.practice) self.float(pic('coin') + '&minus;' + e.coins, from[0], from[1], 'cost');
          break;
        case 'serve':
          Sound.play('coin');
          var x = SLOT_X[e.slot];
          self.fly(orderPic(e.want), e.from.kind === 'plate' ? [PLATE_X[e.from.i] + 60, 560] : self.middle(e.from.kind),
            [x, 330], 'arc', 130);
          if (!self.shop.practice) {
            var again = self.clock - (c.floatAt || -9) < 1;
            c.floatAt = self.clock;
            self.float(pic('coin') + '+' + (e.coins + e.tip + e.combo), x, again ? 330 : 260);
          }
          if (e.combo) self.float(TEXT.combo, x, 200, 'combo');
          break;
        case 'wrong':
          Sound.play('wrong');
          anim(c, 'shake', 700);
          c.wrongUntil = self.clock + 1.2;
          self.mistake('wrong');
          good = false;
          break;
        case 'leave':
          c.leaving = true;
          if (e.happy) {
            Sound.play('happy');
            self.react(e.who === 'banker' ? 'happy' : 'spin', 1.4, 3);
            setPic(c.querySelector('.person img'), e.who + '_happy');
            anim(c, 'dance', 1000);
          } else {
            Sound.play('shrug');
            var lines = TEXT.leaveLines;
            c.querySelector('.say').textContent = e.soldOut ? TEXT.soldOut : lines[Math.floor(Math.random() * lines.length)];
          }
          c.classList.add('leave');
          setTimeout(function () { if (c.leaving) c.classList.add('gone'); }, e.happy ? 1100 : 1900);
          good = false;
          break;
        case 'platesFull':
          self.plates.forEach(function (p) { anim(p, 'wiggle', 400); });
          self.float(TEXT.full, 384, 500, 'note');
          Sound.play('soft');
          self.mistake('full');
          good = false;
          break;
        case 'needPlate':
        case 'griddleBusy':
        case 'griddleEmpty':
        case 'notReady':
        case 'pouring':
        case 'nothing':
        case 'binEmpty':
          Sound.play('soft');
          self.mistake(e.type);
          good = false;
          break;
        default: good = false;
      }
      if (good) { self.idle = 0; self.quiet = 0; }
      if (good && e.type !== 'select') self.mistakes = 0;
      if (self.opts.onEvent) self.opts.onEvent(e, self);
    });
  };

  V.puff = function (x, y) {
    var d = el(this.fx, 'puff', x - 80, y - 90, 160, 120, '<i></i><i></i><i></i>');
    setTimeout(function () { d.remove(); }, 1400);
  };

  V.update = function (dt) {
    var shop = this.shop, self = this;
    this.clock += dt;
    this.idle += dt;
    this.quiet += dt;
    shop.tick(dt);
    this.handle(shop.drain());
    // counted on the shop's own clock, so a pause or a practice round cannot lose it
    if (shop.closed && this.opts.onClosed) {
      this.closedFor = (this.closedFor || 0) + dt;
      if (this.closedFor >= 1.5) { this.opts.onClosed(); return; }
    }

    // customers
    shop.slots.forEach(function (c, i) {
      var node = self.customers[i];
      node.classList.toggle('empty', !c && !node.leaving);
      if (!c) return;
      var share = c.left / c.patience;
      var mood = self.clock < (node.wrongUntil || 0) || (share < 0.34 && !c.soldOut) ? '_impatient' : '';
      setPic(node.querySelector('.person img'), c.who + mood);
      node.classList.toggle('waiting', !!mood);
      var key = c.items.map(function (it) { return it.want + (it.done ? '!' : ''); }).join();
      var wants = node.querySelector('.wants');
      if (wants.dataset.k !== key) {
        wants.dataset.k = key;
        wants.innerHTML = c.items.map(function (it) {
          return '<span class="want' + (it.done ? ' done' : '') + '">' + pic(orderPic(it.want)) + '</span>';
        }).join('');
      }
      var h = shop.practice ? 3 : shop.hearts(c), hearts = node.querySelector('.hearts');
      if (hearts.dataset.h !== String(h)) {
        hearts.dataset.h = String(h);
        hearts.innerHTML = [0, 1, 2].map(function (k) { return heart(h - k >= 1 ? 1 : h - k >= 0.5 ? 0.5 : 0); }).join('');
      }
    });

    // griddle spots
    var worst = null, rank = { raw: 1, bubbles: 2, golden: 3, dark: 4, burnt: 0.5 };
    this.spots.forEach(function (node, i) {
      var stage = shop.stageOf(i);
      if (stage && (!worst || rank[stage] > rank[worst])) worst = stage;
      if (node.dataset.stage !== (stage || '')) {
        node.dataset.stage = stage || '';
        if (stage) setPic(node.cake, stage === 'golden' ? 'pancake' : stage);
      }
    });
    if (this.iron) {
      var st = shop.ironStage();
      if (this.iron.dataset.stage !== st) {
        this.iron.dataset.stage = st;
        setPic(this.iron.querySelector('.body'), st === 'empty' ? 'iron_open' : st === 'filled' ? 'iron_filled' : 'iron_closed');
      }
      var as = { cooking: 'bubbles', ready: 'golden', dark: 'dark' }[st];
      if (as && (!worst || rank[as] > rank[worst])) worst = as;
    }
    Sound.sizzle(worst);

    // plates, glasses, what is picked up
    shop.plates.forEach(function (p, i) {
      var node = self.plates[i];
      node.classList.toggle('full', !!p && !node.dataset.wait);
      if (p) setPic(node.querySelector('img'), plateName(p));
      node.classList.toggle('held', !!(shop.hand && shop.hand.kind === 'plate' && shop.hand.i === i));
    });
    this.glass.style.height = (shop.glass * 100) + '%';
    this.targets.lemon.classList.toggle('ready', shop.glass >= 1);
    this.targets.lemon.classList.toggle('held', !!(shop.hand && shop.hand.kind === 'lemon'));
    if (this.mug) {
      this.mug.style.height = (shop.mug * 100) + '%';
      this.targets.cocoa.classList.toggle('ready', shop.mug >= 1);
      this.targets.cocoa.classList.toggle('held', !!(shop.hand && shop.hand.kind === 'cocoa'));
    }
    Object.keys(this.stockBadges).forEach(function (k) {
      var node = self.stockBadges[k], n = shop.stock[k === 'batter2' ? 'batter' : k] || 0;
      if (node.textContent !== String(n)) node.textContent = n;
      node.classList.toggle('none', !n);
    });

    // top bar
    if (!shop.practice) {
      this.coins.querySelector('b').textContent = (this.opts.baseCoins || 0) + shop.stats.moneyIn;
      var stars = (this.opts.baseStars || 0) + shop.stats.stars, L = root.CONFIG.levels;
      var n = Logic.level(root.CONFIG, stars);
      var lo = L[n - 1], hi = L[n] || lo + 100;
      this.level.querySelector('i').style.width = Math.min(100, (stars - lo) / (hi - lo) * 100) + '%';
      this.level.querySelector('.lv').textContent = TEXT.levelWord + ' ' + n;
    }

    // Rosy when nothing else is going on
    if (this.clock >= this.rosyUntil) {
      if (worst && worst !== 'burnt') this.react('sniff', 0.5, 0);
      else if (this.quiet > 14) this.react('nap', 0.5, 0);
      else if (this.quiet > 7 && this.quiet % 12 < 1) { this.react('spin', 1, 1); }
      else this.react('sit', 0.2, 0);
    }

    // the pointing hand: always while teaching, otherwise only when the player seems stuck
    var want = null;
    if (this.force) want = this.force(shop);
    else if (shop.practice) want = shop.hint();
    else if (this.idle > root.CONFIG.stuckSeconds || this.mistakes >= 2) want = shop.hint();
    var t = want && this.targets[want];
    if (t) {
      this.hand.style.display = 'block';
      var x = parseFloat(t.style.left) + parseFloat(t.style.width) / 2;
      var y = parseFloat(t.style.top) + parseFloat(t.style.height) * (want.indexOf('customer') === 0 ? 0.62 : 0.55);
      this.hand.style.left = Math.min(678, x - 32) + 'px';
      this.hand.style.top = Math.min(914, y) + 'px';
    } else this.hand.style.display = 'none';
  };

  V.destroy = function () {
    Sound.sizzle(null);
    this.board.remove();
  };

  root.ShopView = ShopView;
  root.UI = { el: el, pic: pic, anim: anim, petHtml: petHtml, orderPic: orderPic, lights: lights };
})(this);
