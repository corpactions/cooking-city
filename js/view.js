/* Draws one shop on its own 768 x 1024 board and turns taps into moves.
   Everything belongs to the instance, so two of these can run side by side. */
(function (root) {
  'use strict';
  var TEXT = root.TEXT, Sound = root.Sound;
  var SLOT_X = [96, 288, 480, 672];
  var PLATE_X = [186, 324, 462];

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

  var HEART = 'M12 21C4 15 1 11 1 6.8 1 3.5 3.6 1 6.6 1 9 1 11 2.5 12 4.5 13 2.5 15 1 17.4 1 20.4 1 23 3.5 23 6.8 23 11 20 15 12 21Z';
  function heart(fill) {                             // 1 full, 0.5 half, 0 empty
    var half = fill === 0.5 ? '<path d="M12 4.5C11 2.5 9 1 6.6 1 3.6 1 1 3.5 1 6.8 1 11 4 15 12 21Z" fill="#ff5470"/>' : '';
    return '<svg viewBox="0 0 24 22"><path d="' + HEART + '" fill="' + (fill === 1 ? '#ff5470' : '#ecd9d2') + '"/>' + half +
      '<path d="' + HEART + '" fill="none" stroke="' + (fill ? '#d62f55' : '#c4a69c') + '" stroke-width="1.6"/></svg>';
  }

  function ShopView(parent, shop, opts) {
    this.shop = shop;
    this.opts = opts || {};
    this.targets = {};
    this.idle = 0;
    this.quiet = 0;
    this.mistakes = 0;
    this.lastMistake = '';
    this.force = null;                               // tutorial override for the pointing hand
    this.rosyUntil = 0;
    this.rosyRank = 0;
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
    var o = this.opts, self = this;
    el(b, 'layer', 0, 0, 768, 520, pic('bg_wall', 'fill'));
    this.customers = [];
    for (var i = 0; i < 4; i++) {
      var c = this.target('customer' + i, 'customer', SLOT_X[i] - 94, 122, 188, 350);
      c.innerHTML = '<div class="person">' + pic('grandma') + '</div><div class="bubble"><div class="wants"></div><div class="hearts"></div></div><div class="say"></div>';
      this.customers.push(c);
    }
    el(b, 'layer', 0, 434, 768, 590, pic('counter', 'fill'));
    el(b, 'sign', 224, 446, 320, 46).textContent = o.shopName || TEXT.nameDefault;

    this.plates = [];
    for (var p = 0; p < 3; p++) {
      var s = this.target('plate' + p, 'slot', PLATE_X[p], 504, 120, 112);
      s.innerHTML = pic('pancake_plate', 'food');
      this.plates.push(s);
    }

    this.target('batter', 'pad', 14, 568, 154, 154, pic('batter', 'art'));
    var lm = this.target('lemon', 'pad', 600, 540, 156, 156, pic('jug', 'jug') +
      '<div class="glass">' + pic('glass_empty', 'empty') + '<div class="fillwrap">' + pic('lemonade', 'full') + '</div></div>');
    this.glass = lm.querySelector('.fillwrap');

    var g = this.target('griddle', 'griddle', 184, 620, 400, 242);
    g.innerHTML = pic('griddle', 'body') + '<div class="glow"></div>' + pic('raw', 'cake') +
      '<div class="steam s1"></div><div class="steam s2"></div><div class="steam s3"></div>' +
      '<svg class="spark" viewBox="0 0 80 80"><path d="M30 6l6 18 18 6-18 6-6 18-6-18-18-6 18-6z"/><path d="M62 44l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/></svg>';
    this.cake = g.querySelector('.cake');
    this.griddle = g;

    this.target('cream', 'pad', 214, 866, 148, 148, pic('cream', 'art'));
    this.target('bin', 'pad small', 628, 712, 116, 116, pic('bin', 'art'));

    el(b, 'layer', 566, 930, 196, 90, pic('cushion', 'fill'));
    var r = this.target('rosy', 'rosy', 580, 836, 170, 176, pic('rosy'));
    this.rosy = r;
    this.rosyImg = r.querySelector('img');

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
    this.hand = el(this.fx, 'hand', 0, 0, 90, 110,
      '<svg viewBox="0 0 90 110"><path d="M32 8c7 0 11 5 11 11v30l6-3c5-2 10 0 12 4 4-2 10-1 12 4 6-1 11 3 11 10v15c0 18-12 30-31 30-15 0-22-6-29-17L11 70c-4-6-1-12 4-13s9 2 12 7l-6-45c-1-6 4-11 11-11z" fill="#fff" stroke="#6b3a1c" stroke-width="5" stroke-linejoin="round"/></svg>');

    b.addEventListener('pointerdown', function (e) { self.press(e); });
  };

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
    var sprite = { happy: 'rosy_happy', perk: 'rosy_perk', cover: 'rosy_cover', nap: 'rosy_nap', spin: 'rosy_happy' }[mood] || 'rosy';
    setPic(this.rosyImg, sprite);
    this.rosyImg.className = mood;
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
          c.querySelector('.say').textContent = '';
          c.classList.remove('leave', 'gone');
          anim(c, 'enter', 500);
          self.visits = self.visits || {};
          if (self.visits[e.who]) { Sound.play('bark'); self.react('spin', 1.2, 3); }   // hello again!
          self.visits[e.who] = true;
          break;
        case 'pour': Sound.play('pour'); anim(self.cake, 'plop', 400); break;
        case 'stage':
          if (e.stage === 'bubbles') Sound.play('sniff');
          if (e.stage === 'golden') { Sound.play('ding'); self.react('perk', 1.6, 2); anim(self.cake, 'bounce', 900); }
          if (e.stage === 'burnt') { Sound.play('smoke'); self.react('cover', 2.6, 5); self.puff(384, 700); }
          good = false;
          break;
        case 'wiggle': anim(self.cake, 'wiggle', 400); Sound.play('soft'); good = false; break;
        case 'flip':
          Sound.play('flip');
          self.fly('pancake', [384, 700], [PLATE_X[e.plate] + 60, 560], 'arc', 170);
          self.plates[e.plate].dataset.wait = '1';
          setTimeout(function () { self.plates[e.plate].dataset.wait = ''; anim(self.plates[e.plate], 'squash', 220); }, 400);
          break;
        case 'cream': Sound.play('squirt'); anim(self.plates[e.plate], 'squash', 220); break;
        case 'select': Sound.play('pop'); break;
        case 'lemonReady': Sound.play('lemon'); good = false; break;
        case 'bin':
          Sound.play('bin');
          var from = e.from === 'griddle' ? [384, 700] : [PLATE_X[e.from] + 60, 560];
          self.fly(e.from === 'griddle' ? 'burnt' : 'pancake', from, [686, 750], 'arc', 120);
          if (!self.shop.practice) self.float(pic('coin') + '&minus;' + e.coins, from[0], from[1], 'cost');
          break;
        case 'serve':
          Sound.play('coin');
          var x = SLOT_X[e.slot];
          self.fly(e.from.kind === 'lemon' ? 'lemonade' : (e.want === 'cream' ? 'plate_cream' : 'pancake_plate'),
            e.from.kind === 'lemon' ? [678, 610] : [PLATE_X[e.from.i] + 60, 560], [x, 330], 'arc', 130);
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
            c.querySelector('.say').textContent = lines[Math.floor(Math.random() * lines.length)];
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
      var share = c.left / shop.patience;
      var mood = self.clock < (node.wrongUntil || 0) || share < 0.34 ? '_impatient' : '';
      setPic(node.querySelector('.person img'), c.who + mood);
      node.classList.toggle('waiting', share < 0.34);
      var key = c.items.map(function (it) { return it.want + (it.done ? '!' : ''); }).join();
      var wants = node.querySelector('.wants');
      if (wants.dataset.k !== key) {
        wants.dataset.k = key;
        wants.innerHTML = c.items.map(function (it) {
          var n = it.want === 'lemon' ? 'lemonade' : it.want === 'cream' ? 'plate_cream' : 'pancake_plate';
          return '<span class="want' + (it.done ? ' done' : '') + '">' + pic(n) + '</span>';
        }).join('');
      }
      var h = shop.practice ? 3 : shop.hearts(c), hearts = node.querySelector('.hearts');
      if (hearts.dataset.h !== String(h)) {
        hearts.dataset.h = String(h);
        hearts.innerHTML = [0, 1, 2].map(function (k) { return heart(h - k >= 1 ? 1 : h - k >= 0.5 ? 0.5 : 0); }).join('');
      }
    });

    // griddle
    var stage = shop.stage();
    if (this.griddle.dataset.stage !== (stage || '')) {
      this.griddle.dataset.stage = stage || '';
      if (stage) setPic(this.cake, stage === 'golden' ? 'pancake' : stage);
    }
    Sound.sizzle(stage);

    // plates, glass, what is picked up
    shop.plates.forEach(function (p, i) {
      var node = self.plates[i];
      node.classList.toggle('full', !!p && !node.dataset.wait);
      if (p) setPic(node.querySelector('img'), p.cream ? 'plate_cream' : 'pancake_plate');
      node.classList.toggle('held', !!(shop.hand && shop.hand.kind === 'plate' && shop.hand.i === i));
    });
    this.glass.style.height = (shop.glass * 100) + '%';
    this.targets.lemon.classList.toggle('ready', shop.glass >= 1);
    this.targets.lemon.classList.toggle('held', !!(shop.hand && shop.hand.kind === 'lemon'));

    // top bar
    if (!shop.practice) {
      this.coins.querySelector('b').textContent = (this.opts.baseCoins || 0) + shop.stats.moneyIn;
      var stars = (this.opts.baseStars || 0) + shop.stats.stars, L = root.CONFIG.levels;
      var n = root.Logic.level(root.CONFIG, stars);
      var lo = L[n - 1], hi = L[n] || lo + 100;
      this.level.querySelector('i').style.width = Math.min(100, (stars - lo) / (hi - lo) * 100) + '%';
      this.level.querySelector('.lv').textContent = TEXT.levelWord + ' ' + n;
    }

    // Rosy when nothing else is going on
    if (this.clock >= this.rosyUntil) {
      if (stage && stage !== 'burnt') this.react('sniff', 0.5, 0);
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
  root.UI = { el: el, pic: pic, anim: anim };
})(this);
