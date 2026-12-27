/* Draws one shop on its own 768 x 1024 board and turns taps into moves.
   Everything belongs to the instance, so two of these can run side by side. */
(function (root) {
  'use strict';
  var TEXT = root.TEXT, Sound = root.Sound, Logic = root.Logic, VISITORS = root.VISITORS;
  var SLOT_X = [96, 288, 480, 672];
  // Everything has one spot on the counter for ever, listed in the order she gets them: [x, y] of its middle.
  var AT = {
    plate: [[384, 543], [280, 543], [488, 543], [176, 543], [592, 543]],
    pan: [[316, 668], [452, 668], [316, 800], [452, 800]],
    lemon: [[184, 710], [64, 710]],
    cocoa: [[584, 710], [704, 710]],
    iron: [[184, 860], [584, 860], [64, 860], [704, 860]],
    food: { batter: [72, 952], cream: [176, 952], berry: [280, 952], blue: [384, 952], choc: [488, 952], banana: [592, 952], sprinkle: [696, 952] },
    cooktop: [384, 734], tray: [384, 952], bin: [712, 552]
  };
  var GLASS_DOWN = 47;                               // the glass stands this far in front of its jar

  /* A piece of the 3D counter, its own middle at (x, y) inside a box that starts at (ox, oy). */
  function piece(parent, name, x, y, ox, oy, cls) {
    var img = document.createElement('img');
    img.className = 'piece ' + (cls || '');
    img.alt = '';
    img.draggable = false;
    img._at = [x - (ox || 0), y - (oy || 0)];
    parent.appendChild(img);
    setPiece(img, name);
    return img;
  }
  function setPiece(img, name) {
    if (img.dataset.n === name) return;
    var b = root.STAGE[name];
    img.dataset.n = name;
    img.src = 'assets/' + name + '.webp';
    img.style.cssText = 'left:' + (img._at[0] + b[0]) + 'px;top:' + (img._at[1] + b[1]) + 'px;width:' + b[2] + 'px;height:' + b[3] + 'px';
  }
  function drinkFrame(v) { return v <= 0 ? 0 : v > 1 ? 7 : v >= root.CONFIG.pour.good ? 6 : Math.max(1, Math.min(5, Math.round(v / 0.15))); }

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
  /* Walking. People come in from the front door at the left and leave by the nearer side, behind the counter.
     How someone moves says who they are: [seconds, hop height, hops, how they travel]. */
  var DOOR = -110;                                   // just off the left edge, past the door
  var GAITS = {
    plain: [0.9, 14, 4], sad: [1.5, 4, 3], mad: [0.8, 22, 5], unicorn: [1.6, 30, 3, 'float'],
    turtle: [2.4, 4, 7], robot: [1.3, 0, 6, 'steps'], dino: [1.2, 30, 4, 'stomp'], dragon: [1.1, 0, 0, 'swoop'],
    hero: [0.8, 0, 0, 'swoop'], astronaut: [1.8, 26, 1.5, 'float'], ghost: [1.8, 24, 2, 'fade'], fairy: [1.4, 30, 3, 'float'],
    alien: [1.1, 0, 0, 'beam'], mermaid: [1.5, 20, 2, 'float'], popstar: [1.3, 20, 4, 'twirl'], queen: [1.9, 3, 5],
    magician: [1.0, 0, 0, 'beam'], clockman: [1.1, 8, 8, 'steps'], pirate: [1.2, 16, 4], snowman: [1.3, 8, 4],
    beekeeper: [1.3, 22, 4, 'float'], painter: [1.0, 18, 3], mixup: [1.0, 20, 6]
  };
  /* The moves from `dx` pixels away to standing still (backwards when leaving). */
  function path(gait, dx, lean) {
    var how = gait[3], hop = gait[1], hops = gait[2], out = [], n = 24;
    for (var k = 0; k <= n; k++) {
      var p = k / n, x = dx * (1 - p), y = -Math.abs(Math.sin(p * Math.PI * hops)) * hop, turn = Math.sin(p * Math.PI * hops) * lean,
        size = 1, seen = 1;
      if (how === 'steps') { x = dx * (1 - Math.min(1, Math.ceil(p * hops) / hops)); turn = 0; }
      if (how === 'float') { y = -Math.sin(p * Math.PI * hops) * hop * (1 - p) - (1 - p) * 20; turn *= 0.3; }
      if (how === 'swoop') { y = -240 * Math.pow(1 - p, 2); turn = (1 - p) * (dx < 0 ? 18 : -18); }
      if (how === 'fade') { seen = p; y = -Math.sin(p * Math.PI * hops) * hop; turn = 0; }
      if (how === 'beam') { x = 0; y = -60 * (1 - p); size = 0.2 + 0.8 * p; seen = Math.min(1, p * 1.6); turn = how === 'beam' ? (1 - p) * 360 : 0; }
      if (how === 'twirl') turn = (1 - p) * 360;
      out.push({ transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + turn.toFixed(1) + 'deg) scale(' + size.toFixed(2) + ')',
        opacity: seen });
    }
    return out;
  }
  function walkIn(node, slot, who) {
    var person = node.querySelector('.person'), gait = GAITS[who] || GAITS.plain;
    if (node._walk) node._walk.cancel();
    node.classList.add('walking');
    if (!person.animate) { node.classList.remove('walking'); return; }
    node._walk = person.animate(path(gait, DOOR - SLOT_X[slot], 4), { duration: gait[0] * 1000, easing: 'linear' });
    node._walk.onfinish = function () { node.classList.remove('walking'); };
    if (gait[3] === 'stomp') Sound.play('soft');
  }
  /* Returns how long until they are out of sight, in milliseconds. */
  function walkOut(node, slot, who, mood) {
    var person = node.querySelector('.person');
    var gait = mood === 'happy' ? GAITS[who] || GAITS.plain : GAITS[mood];
    var wait = mood === 'happy' ? 850 : 600, time = Math.max(700, gait[0] * 800);
    var away = slot < 2 ? DOOR - SLOT_X[slot] : 900 - SLOT_X[slot];
    if (node._walk) node._walk.cancel();
    node.classList.remove('walking', 'waiting');
    if (!person.animate) return wait;
    var frames = path(gait, away, mood === 'mad' ? 9 : 4).reverse();
    node._walk = person.animate(frames, { duration: time, delay: wait, easing: 'linear', fill: 'forwards' });
    return wait + time;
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
    var a = want.split('+');                          // a drink with something in it is its own mixed drink
    return a[0] === 'lemon' || a[0] === 'cocoa' ? 's_order_' + a[0] + (a[1] ? '_' + a[1] : '') : 'p_' + a.join('_');
  }
  /* Anything past the first thing in a drink is shown beside it. */
  function orderHtml(want) {
    var a = want.split('+');
    return pic(orderPic(want)) + (Logic.isDrink(want) && a.length > 2
      ? '<span class="adds">' + a.slice(2).map(function (t) { return pic('s_' + t); }).join('') + '</span>' : '');
  }
  function plateName(p) { return orderPic(Logic.plateKey(root.CONFIG, p)); }
  /* Confetti or coins raining down, with a flashing sign if there is something to shout. Only for show. */
  var BRIGHT = ['#ff4d6d', '#ffb703', '#ffe63b', '#4cd964', '#36c5f0', '#b388ff'];
  function party(parent, kind, count, banner) {
    if (banner) Array.prototype.forEach.call(document.querySelectorAll('.shout'), function (n) { n.remove(); });   // one sign at a time
    var box = el(parent, 'party'), html = '';
    if (document.querySelector('.party i, .party img')) count = 0;                        // one shower at a time
    for (var i = 0; i < count; i++) {
      var style = 'left:' + Math.round(Math.random() * 740) + 'px;animation-delay:' + (Math.random() * 0.7).toFixed(2) + 's;animation-duration:' +
        (1.3 + Math.random()).toFixed(2) + 's';
      html += kind === 'coin' ? '<img src="assets/coin.webp" alt="" style="' + style + '">'
        : '<i style="' + style + ';background:' + BRIGHT[i % BRIGHT.length] + '"></i>';
    }
    if (banner) html += '<div class="shout">' + banner + '</div>';
    box.innerHTML = html;
    setTimeout(function () { box.remove(); }, 2800);
  }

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
    if (!shop.practice) {                             // morning to sunset, seen through the window
      this.sky = el(b, 'daysky', 310, 106, 308, 236, '<i></i>');
      this.skyAt = -1;
    }
    if (themed('lights')) el(b, 'layer', 0, 112, 768, 70, lights(look.lights));
    // the window stays clear so faces and orders stand out: things stand low along the counter, tall ones at the sides
    if (themed('art')) el(b, 'layer far', 178, 196, 92, 76, pic('art_' + look.art, 'fill'));
    /* Laid out like a room, and all of it above the counter so nothing is cut off: furniture along the wall,
       small things on two little shelves under the picture. Sizes are against each other, the fridge tallest. */
    function stand(name, x, w, h, bottom, extra) { el(b, 'layer stand far', x, bottom - h, w, h, pic(name, 'fill') + (extra || '')); }
    var FLOOR = 446, HIGH = 306, LOW = 342;
    if (up.music || up.clover || up.tipjar) el(b, 'shelf far', 164, HIGH - 2, 128, 8);
    if (up.register || up.warm) el(b, 'shelf far', 164, LOW - 2, 128, 8);
    if (up.music) stand('radio', 170, 40, 34, HIGH);
    if (up.clover) stand('clover', 218, 26, 34, HIGH);
    if (up.tipjar) stand('tipjar', 254, 30, 34, HIGH);
    if (up.register) stand('register', 180, 38, 32, LOW);
    if (up.warm) stand('warmer', 232, 42, 32, LOW);
    // furniture: the tall ones at the back, the tank on the window sill behind the sofa
    if (up.fridge) stand('fridge', 628, 136, 214, FLOOR);
    if (up.balloons) el(b, 'layer far', 702, 140, 62, 98, pic('balloons', 'fill floaty'));     // tied to the top of the fridge
    if (up.jukebox) stand('jukebox', 532, 98, 164, FLOOR);
    if (up.aquarium) stand('aquarium', 408, 100, 92, 362);
    if (up.seat) stand('seat', 160, 116, 98, FLOOR);
    if (up.sofa) stand('sofa', 280, 196, 118, FLOOR);
    if (themed('plant')) stand('plant_' + look.plant, 476, 56, 104, FLOOR);

    this.customers = [];
    for (var i = 0; i < 4; i++) {
      var c = this.target('customer' + i, 'customer', SLOT_X[i] - 94, 122, 188, 350);
      c.innerHTML = '<div class="person">' + pic('grandma') + '</div><div class="bubble"><div class="wants"></div><div class="hearts"></div></div><div class="say"></div>';
      this.customers.push(c);
    }
    el(b, 'layer', 0, 434, 768, 590, pic('counter' + (themed('counter') ? '_' + themed('counter') : ''), 'fill'));
    el(b, 'sign', 224, 446, 320, 46).textContent = o.shopName || TEXT.nameDefault;

    piece(b, 's_cook_4', AT.cooktop[0], AT.cooktop[1]);
    piece(b, 's_tray_7', AT.tray[0], AT.tray[1]);

    this.stockBadges = {};
    function badge(node, key, id) {
      if (!shop.stock) return;
      var n = el(node, 'stock');
      self.stockBadges[id || key] = { node: n, key: key };
    }
    function box(id, cls, x, y, w, h) { return self.target(id, cls, x, y, w, h); }

    this.plates = shop.plates.map(function (_, i) {
      var at = AT.plate[i], s = box('plate' + i, 'slot', at[0] - 52, 496, 104, 104);
      piece(s, 's_plate', at[0], at[1], at[0] - 52, 496);
      s.insertAdjacentHTML('beforeend', pic('p_pancake', 'food'));
      return s;
    });

    this.drinkBoxes = { lemon: [], cocoa: [] };
    ['lemon', 'cocoa'].forEach(function (kind) {
      var mouth = kind === 'lemon' ? 'glass' : 'mug';
      shop.drinks(kind).forEach(function (_, i) {
        var at = AT[kind][i], ox = at[0] - 56, oy = 600;
        var s = box(kind + i, 'station ' + kind, ox, oy, 112, 170);
        piece(s, 's_jar_' + kind, at[0], at[1], ox, oy);
        var cup = piece(s, 's_' + mouth + '_0', at[0], at[1] + GLASS_DOWN, ox, oy);
        var stream = el(s, 'stream', 51, at[1] + 2 - oy, 10, 40, '<i></i>');
        badge(s, kind, kind + i);
        self.drinkBoxes[kind].push({ box: s, cup: cup, mouth: mouth, stream: stream });
      });
    });

    this.spots = shop.spots.map(function (_, i) {
      var at = AT.pan[i], ox = at[0] - 66, oy = at[1] - 66;
      var s = box('griddle' + i, 'griddle' + (up.fast ? ' quick' : ''), ox, oy, 132, 128);
      piece(s, 's_pan', at[0], at[1], ox, oy, 'body');
      el(s, 'glow');
      s.cake = piece(s, 's_cake_raw', at[0], at[1] - 9, ox, oy, 'cake');
      s.insertAdjacentHTML('beforeend', '<div class="steam s1"></div><div class="steam s2"></div><div class="steam s3"></div>' +
        '<svg class="spark" viewBox="0 0 80 80"><path d="M30 6l6 18 18 6-18 6-6 18-6-18-18-6 18-6z"/><path d="M62 44l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/></svg>' +
        (i === 0 ? pips(up.fast) : ''));
      return s;
    });

    this.irons = shop.irons.map(function (_, i) {
      var at = AT.iron[i], ox = at[0] - 58, oy = 772;
      var s = box('iron' + i, 'iron', ox, oy, 116, 120);
      s.body = piece(s, 's_iron_open', at[0], at[1], ox, oy, 'body');
      s.insertAdjacentHTML('beforeend', '<span class="light"></span><div class="steam s1"></div><div class="steam s2"></div>' + (i === 0 ? pips(up.iron) : ''));
      return s;
    });

    ['batter'].concat(kit.toppings).forEach(function (t) {
      var at = AT.food[t], ox = at[0] - 52, oy = 904;
      var s = box(t, 'food ' + t, ox, oy, 104, 104);
      piece(s, 's_' + t, at[0], at[1], ox, oy);
      badge(s, t);
    });
    var bin = box('bin', 'trash', AT.bin[0] - 52, 496, 104, 108);
    piece(bin, 's_bin', AT.bin[0], AT.bin[1], AT.bin[0] - 52, 496);

    var wear = look.wear || {};
    var bed = wear.bed || 'cushion';
    el(b, 'layer bedspot ' + bed, 4, 540, 122, 60, pic(bed, 'fill'));
    var r = this.target('rosy', 'rosy', 8, 488, 112, 104, petHtml(wear));
    this.rosy = r;
    this.rosyImg = r.querySelector('.pet');
    ['', 'happy', 'perk', 'cover', 'nap'].forEach(function (m) {     // so a new face never flickers in
      petLayers(wear, m).forEach(function (n) { new Image().src = 'assets/' + n + '.webp'; });
    });
    for (var n = 0; n < 8; n++) ['glass_', 'mug_'].forEach(function (m) { new Image().src = 'assets/s_' + m + n + '.webp'; });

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

    if (!shop.practice) {                             // how many customers are still to go today
      this.leftChip = el(b, 'leftchip', 8, 440, 204, 52,
        '<svg viewBox="0 0 36 36"><circle cx="18" cy="11" r="8"/><path d="M4 34c0-9 6-14 14-14s14 5 14 14z"/></svg><b></b><span></span>');
      this.paintLeft();
    }
    if (shop.goal && !shop.practice) this.goalChip = el(b, 'goalchip', 556, 440, 204, 52);
    if (shop.special && !shop.practice) {
      var sky = el(b, 'weather ' + shop.special, 0, 0, 768, 434), bits = '';
      var n = shop.special === 'rain' ? 46 : shop.special === 'parade' || shop.special === 'sweet' ? 22 : 0;
      for (var w = 0; w < n; w++) bits += '<i style="left:' + Math.round(Math.random() * 760) + 'px;animation-delay:-' + (Math.random() * 3).toFixed(2) + 's;background:' + BRIGHT[w % BRIGHT.length] + '"></i>';
      if (shop.special === 'birthday') bits = pic('balloons', 'left') + pic('balloons', 'right');
      if (shop.special === 'animals') bits = '<b></b><b></b><b></b><b></b><b></b><b></b>';
      sky.innerHTML = bits;
    }
    this.aura = el(b, 'aura', 0, 0, 768, 1024);
    if (!shop.practice) this.streakChip = el(b, 'streakchip', 224, 440, 320, 52, pic('s_chest_light') + '<b></b><u><i></i></u>');
    this.fx = el(b, 'fx', 0, 0, 768, 1024);
    this.hand = el(this.fx, 'hand', 0, 0, 90, 110, ShopView.HAND);

    this.fingers = {};                               // which glass each finger is holding
    this.lift = function (e) {
      var id = self.fingers[e.pointerId];
      if (!id) return;
      delete self.fingers[e.pointerId];
      self.shop.act('stop:' + id);
      self.handle(self.shop.drain());
    };
    addEventListener('pointerup', this.lift);
    addEventListener('pointercancel', this.lift);
    b.addEventListener('pointerdown', function (e) { self.press(e); });
  };

  /* Stops every pour, for when the game is paused under her finger. */
  V.letGo = function () {
    var self = this;
    Object.keys(this.fingers).forEach(function (p) { self.lift({ pointerId: p }); });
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
    var id = node.dataset.id;
    this.holdToPour(e, id);
    this.tap(id);
    if (this.shop.pouring[id]) this.fingers[e.pointerId] = id;
  };

  /* The shortcut once there is a waffle maker: hold an empty griddle or iron and the batter goes in. */
  V.holdToPour = function (e, id) {
    var shop = this.shop, self = this, m = /^(griddle|iron)(\d)$/.exec(id);
    if (!m || shop.practice || !shop.irons.length || (shop.hand && shop.hand.kind === 'batter')) return;
    function empty() { return m[1] === 'griddle' ? !shop.stageOf(+m[2]) : +m[2] < shop.irons.length && shop.ironStage(+m[2]) === 'empty'; }
    if (!empty()) return;
    var node = this.targets[id];
    node.classList.add('filling');
    function stop() {
      clearTimeout(timer);
      node.classList.remove('filling');
      removeEventListener('pointerup', stop);
      removeEventListener('pointercancel', stop);
    }
    var timer = setTimeout(function () {
      stop();
      if (!self.board.isConnected || !empty()) return;
      shop.act('batter');
      if (shop.hand && shop.hand.kind === 'batter') shop.act(id);
      self.handle(shop.drain());
    }, 550);
    addEventListener('pointerup', stop);
    addEventListener('pointercancel', stop);
  };

  V.tap = function (id) {
    anim(this.targets[id], 'squash', 220);
    Sound.play('tap');
    if (id === 'pause' || id === 'help') this.letGo();
    if (id === 'mute' || id === 'pause' || id === 'help') { if (this.opts.onMenu) this.opts.onMenu(id, this); return; }
    if (id === 'rosy') {
      Sound.play('bark');
      this.chat(this.someone(), 'rosy', 'giggle');
      this.react('happy', 1.2, 3);
      this.float('<svg class="love" viewBox="0 0 24 22"><path d="' + HEART + '"/></svg>', 60, 500);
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

  /* A little stream of coins or stars up to where they are counted. */
  V.stream = function (html, from, to, n, node, landed) {
    var self = this;
    for (var i = 0; i < n; i++) (function (i) {
      setTimeout(function () {
        var d = el(self.fx, 'flyer home', from[0] - 24 + (i % 3 - 1) * 26, from[1] - 24, 48, 48, html);
        d.style.setProperty('--dx', (to[0] - from[0] - (i % 3 - 1) * 26) + 'px');
        d.style.setProperty('--dy', (to[1] - from[1]) + 'px');
        setTimeout(function () { d.remove(); anim(node, 'bump', 260); Sound.play('count'); if (landed) landed(i); }, 640);
      }, 260 + i * 90);
    })(i);
  };

  V.paintCoins = function () {
    this.coins.querySelector('b').textContent = (this.opts.baseCoins || 0) + this.shop.stats.moneyIn - (this.held || 0) - Math.max(0, this.flying || 0);
  };
  /* Coins float up to her wallet, which counts each one as it lands. */
  V.earn = function (coins, from, n) {
    var self = this, got = 0;
    n = Math.max(1, Math.min(n, coins));
    this.flying = (this.flying || 0) + coins;
    this.stream(pic('coin'), from, [56, 56], n, this.coins, function (i) {
      var share = Math.round(coins * (i + 1) / n) - got;
      got += share;
      self.flying -= share;
      self.paintCoins();
    });
  };

  /* Serving fast, one after another: how close she is to a chest. */
  V.paintStreak = function () {
    var s = this.shop.streak(), chip = this.streakChip;
    chip.classList.toggle('on', s.count >= 2);
    if (s.count < 2) return;
    var words = TEXT.streakGo.replace('{n}', s.need - s.count);
    if (chip.dataset.w !== words) {
      chip.dataset.w = words;
      chip.querySelector('b').textContent = words;
      anim(chip, 'bump', 260);
    }
    chip.querySelector('i').style.width = s.left * 100 + '%';
  };

  /* A chest: each tap shakes it, the last one opens it. Its coins and stars fly up into her wallet. */
  function chestBox(parent, got, opts) {
    var taps = root.CONFIG.chest.taps[got.tier], left = taps, opened = false, born = Date.now(), last = 0, idle = null;
    function sprite(name) {                            // the two pictures share one middle, so the box stays put
      var b = root.STAGE['s_' + name], k = 2.15;
      return '<img src="assets/s_' + name + '.webp" alt="" draggable="false" style="left:' + (384 + b[0] * k) + 'px;top:' + (640 + b[1] * k) +
        'px;width:' + b[2] * k + 'px;height:' + b[3] * k + 'px">';
    }
    var dots = '';
    for (var i = 0; i < taps; i++) dots += '<i></i>';
    var box = el(parent, 'chestover size-' + got.tier, 0, 0, 768, 1024,
      '<div class="wallet"><div class="pill coins">' + pic('coin') + '<b>' + opts.coins + '</b></div>' +
      (got.stars ? '<div class="pill stars"><span class="star">&#9733;</span><b>' + opts.stars + '</b></div>' : '') + '</div>' +
      '<h2>' + TEXT.chestName[got.tier] + '</h2>' + (opts.why ? '<p class="why">' + opts.why + '</p>' : '') +
      '<div class="glowring"></div><div class="chest">' + sprite('chest_' + got.tier) + '</div>' +
      '<b class="say">' + TEXT.chestTap + '</b><div class="dots">' + dots + '</div><div class="fx"></div>');
    var chest = box.querySelector('.chest'), say = box.querySelector('.say'), fx = box.querySelector('.fx');

    /* coins or stars float from the chest into the wallet, which counts them as they land */
    function pour(kind, html, from, total, n) {
      var pill = box.querySelector('.wallet .pill.' + kind), num = pill.querySelector('b');
      var to = [pill.offsetLeft + pill.parentNode.offsetLeft + 30, pill.offsetTop + pill.parentNode.offsetTop + 31];
      n = Math.min(n, total);
      for (var i = 0; i < n; i++) (function (i) {
        setTimeout(function () {
          var x = 384 + (Math.random() - 0.5) * 220, y = 570 + (Math.random() - 0.5) * 80;
          flyHome(fx, html, [x, y], to, function () {
            num.textContent = from + Math.round(total * (i + 1) / n);
            anim(pill, 'bump', 200);
            Sound.play(kind === 'stars' ? 'starland' : 'land', 1 + i / n);
          });
        }, i * 80);
      })(i);
    }
    function open() {
      opened = true;
      clearTimeout(idle);
      box.classList.add('open');
      chest.innerHTML = sprite('chest_' + got.tier + '_open');
      box.querySelector('.dots').remove();
      say.innerHTML = '+' + got.coins + ' ' + pic('coin') + (got.stars ? ' +' + got.stars + ' <em>&#9733;</em>' : '');
      Sound.play('chest_' + got.tier);
      party(fx, 'coin', { light: 24, medium: 40, big: 70 }[got.tier]);
      if (got.buff) el(box, 'buff', 0, 850, 768, 60, '<span>' + TEXT.visitors[VISITORS.list.filter(function (v) { return v.power === got.buff; })[0].id].power + '</span>');
      pour('coins', pic('coin'), opts.coins, got.coins, { light: 10, medium: 16, big: 24 }[got.tier]);
      if (got.stars) setTimeout(function () { pour('stars', '<b class="bigstar">&#9733;</b>', opts.stars, got.stars, got.stars); }, 500);
      if (opts.opened) opts.opened(box);
    }
    function tap() {
      // a moment first, so a finger that was busy cooking does not open it unseen
      if (opened || Date.now() - born < 600 || Date.now() - last < 220) return;
      last = Date.now();
      left--;
      if (!left) return open();
      box.querySelectorAll('.dots i')[taps - left - 1].className = 'on';
      say.textContent = left === 1 ? TEXT.chestLast : TEXT.chestMore;
      chest.style.setProperty('--shake', (taps - left));
      chest.classList.remove('shake'); void chest.offsetWidth; chest.classList.add('shake');
      Sound.play('knock', 1 + (taps - left) * 0.22);
      var burst = el(fx, 'stars', 304, 560, 160, 160, '<i></i><i></i><i></i><i></i><i></i><i></i>');
      setTimeout(function () { burst.remove(); }, 700);
    }
    box.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); tap(); });
    box.addEventListener('click', function (e) { e.stopPropagation(); });
    idle = setTimeout(function () { if (!opened && box.isConnected) open(); }, 20000);   // never left waiting for good
    Sound.play('chest_here');
    return box;
  }

  /* One coin or star floating from here to there. */
  function flyHome(parent, html, from, to, done) {
    var d = el(parent, 'flyer home', from[0] - 24, from[1] - 24, 48, 48, html);
    d.style.setProperty('--dx', (to[0] - from[0]) + 'px');
    d.style.setProperty('--dy', (to[1] - from[1]) + 'px');
    setTimeout(function () { d.remove(); if (done) done(); }, 640);
  }

  /* The shop waits while she opens it, so nothing burns and nobody leaves. A second chest waits its turn. */
  V.chest = function (got) {
    var self = this;
    if (this.frozen) { (this.chestsWaiting = this.chestsWaiting || []).push(got); return; }
    this.letGo();
    Sound.sizzle(null);
    this.frozen = true;
    var coins = (this.opts.baseCoins || 0) + this.shop.stats.moneyIn - got.coins;
    var stars = (this.opts.baseStars || 0) + this.shop.stats.stars - got.stars;
    this.held = got.coins;                             // counted on screen only once the chest is open
    this.coins.querySelector('b').textContent = coins;
    chestBox(this.board, got, { coins: coins, stars: stars, why: TEXT.chestWhy[got.src], opened: function (box) {
      setTimeout(function () {
        box.remove();
        self.held = 0;
        self.coins.querySelector('b').textContent = coins + got.coins;
        anim(self.coins, 'bump', 260);
        self.frozen = false;
        if (got.buff) (self.buffsWaiting = self.buffsWaiting || []).push(got.buff);
        if (self.chestsWaiting && self.chestsWaiting.length) return self.chest(self.chestsWaiting.shift());
        (self.buffsWaiting || []).splice(0).forEach(function (kind) { self.shop.buff(kind); });   // the clock is running again
        self.handle(self.shop.drain());
      }, got.tier === 'big' ? 4200 : 3400);
    } });
  };

  V.paintLeft = function () {
    var shop = this.shop, left = shop.plan.length - shop.next + shop.slots.filter(Boolean).length;
    if (left === this.leftShown) return left;
    this.leftShown = left;
    this.leftChip.querySelector('b').textContent = left;
    this.leftChip.querySelector('span').textContent = left === 1 ? TEXT.personLeft : TEXT.peopleLeft;
    return left;
  };
  V.countDown = function (happy) {
    var chip = this.leftChip, before = this.leftShown, left = this.paintLeft();
    if (left === before) return;
    chip.classList.remove('yay', 'boo');
    void chip.offsetWidth;                            // so the pop plays again
    chip.classList.add(happy ? 'yay' : 'boo');
    this.float((happy ? '&#10003; ' : '') + '&minus;' + (before - left), 110, 420, 'tally-' + (happy ? 'yay' : 'boo'));
    Sound.play(happy ? 'oneDone' : 'oneLost');
    if (left === 1) party(this.fx, 'confetti', 16, TEXT.lastOne);
  };

  V.mistake = function (kind) {
    this.mistakes = this.lastMistake === kind ? this.mistakes + 1 : 1;
    this.lastMistake = kind;
  };

  V.middle = function (id) {
    var t = this.targets[id];
    return [parseFloat(t.style.left) + parseFloat(t.style.width) / 2, parseFloat(t.style.top) + parseFloat(t.style.height) / 2];
  };

  /* A waiting customer, picked at random. */
  V.someone = function (ok) {
    var self = this, list = [];
    this.shop.slots.forEach(function (c, i) {
      var node = self.customers[i];
      if (c && !node.leaving && !c.soldOut && (!ok || ok(c, node))) list.push(i);
    });
    return list.length ? list[Math.floor(Math.random() * list.length)] : -1;
  };

  /* One customer says one line, with a noise to match. Small talk waits its turn; reactions do not. */
  V.say = function (slot, line, secs, pitch) {
    var c = this.customers[slot];
    c.querySelector('.say').textContent = line;
    c.sayUntil = this.clock + secs;
    this.chatAt = this.clock + secs;
    Sound.chat(line, pitch || 1.1);
  };

  V.chat = function (slot, kind, noise, now) {
    var c = this.customers[slot];
    if (!c || this.shop.practice || (!now && (this.clock < (this.chatAt || 0) || document.querySelector('.shout')))) return false;   // no jokes over a big sign
    var lines = TEXT.chat[kind], line;
    do { line = lines[Math.floor(Math.random() * lines.length)]; } while (lines.length > 1 && line === this.lastLine);
    this.lastLine = line;
    var say = c.querySelector('.say'), joke = kind === 'joke';
    say.textContent = line;
    c.sayUntil = this.clock + (joke ? 6 : 2.4);
    this.chatAt = this.clock + (joke ? 7 : 4);
    // the same person always has the same voice
    var h = 0;
    String(c.who).split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) % 997; });
    var pitch = 0.8 + (h % 60) / 100;
    if (joke) setTimeout(function () { Sound.play(noise); setTimeout(function () { Sound.play('giggle', pitch); }, 500); }, 3800);
    else Sound.play(noise, pitch);
    Sound.chat(line, pitch);
    return true;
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
          c.sayUntil = 0; c.warned = 0; c.joked = false;
          c.leaving = false;
          clearTimeout(c._gone);
          c.querySelector('.say').textContent = e.soldOut ? TEXT.soldOut : '';
          c.classList.remove('leave', 'gone');
          c.classList.toggle('unicorn', e.who === 'unicorn');
          c.classList.toggle('rare', !!e.rare);
          if (e.who === 'unicorn') {
            Sound.play('magic');
            Sound.unicorn();                              // its own minute of music
            party(self.fx, 'confetti', 60, TEXT.unicorn);
            self.react('spin', 1.6, 5);
          } else if (e.rare) {
            Sound.play('v_' + e.who);
            party(self.fx, 'confetti', 34, TEXT.isHere.replace('{n}', TEXT.visitors[e.who].name));
            self.react('spin', 1.4, 4);
          }
          c.classList.toggle('soldout', !!e.soldOut);
          walkIn(c, e.slot, e.who);
          if (e.rare) self.say(e.slot, TEXT.visitors[e.who].hello, 4.5, 1.25);
          else if (self.compliment && !e.soldOut) {              // someone notices what is new
            self.compliment = false;
            c.querySelector('.say').textContent = TEXT.newThing;
            c.sayUntil = self.clock + 2.6;
          } else if (!e.soldOut && e.temper) self.chat(e.slot, e.temper, e.temper === 'patient' ? 'hi' : 'gasp');   // so she learns who is who
          else if (!e.soldOut && Math.random() < 0.3) self.chat(e.slot, 'hello', 'hi');
          self.visits = self.visits || {};
          if (self.visits[e.who] && !e.rare) { Sound.play('bark'); self.react('spin', 1.2, 3); }   // hello again!
          self.visits[e.who] = true;
          break;
        case 'chest': self.chest(e); break;
        case 'topDrink': Sound.play('squirt'); anim(self.drinkBoxes[e.key][e.i].box, 'squash', 220); break;
        case 'power':
          var px = e.slot === undefined ? 384 : SLOT_X[e.slot];      // a chest's bonus has no customer
          var v = VISITORS.byId[e.who], words = TEXT.visitors[e.who];
          Sound.play('power_' + e.power);
          party(self.fx, e.coins || e.power === 'double' || e.power === 'honey' || e.power === 'colors' ? 'coin' : 'confetti', 30, words.power);
          if (e.coins) {
            self.float(pic('coin') + '+' + e.coins, px, 210, 'combo');
            self.earn(e.coins, [px, 250], 8);
          }
          if (e.stars) {
            self.float('&#9733; +' + e.stars, px, 210, 'combo');
            self.stream('<b class="bigstar">&#9733;</b>', [px, 250], [172, 56], Math.min(8, e.stars), self.level);
          }
          if (v.secs) self.showPower(e.power, v.secs);
          if (e.who === 'dino') anim(self.board, 'stomp', 800);
          if (e.target !== undefined) self.puffStars(SLOT_X[e.target], 250);
          self.react('spin', 1.8, 6);
          break;
        case 'powerEnd': self.hidePower(e.power); Sound.play('soft'); good = false; break;
        case 'magic':
          Sound.play('shower');
          party(self.fx, 'coin', 36, TEXT.magic);
          self.react('spin', 2, 6);
          e.slots.forEach(function (i) { self.puffStars(SLOT_X[i], 250); });
          break;
        case 'pour': Sound.play('pour'); anim(self.spots[e.spot].cake, 'plop', 400); break;
        case 'pourStart': Sound.play('pour'); break;
        case 'pourStop': if (!e.full) { Sound.play('soft'); good = false; } break;
        case 'spill':
          Sound.play('splash');
          var cup = self.middle(e.key + e.i);
          self.float(TEXT.spill, cup[0] < 384 ? Math.max(90, cup[0]) : Math.min(678, cup[0]), cup[1], 'note');
          self.chat(self.someone(), 'spill', 'gasp', true);
          good = false;
          break;
        case 'stage':
        case 'iron':
          if (e.stage === 'bubbles') Sound.play('sniff');
          if (e.stage === 'golden' || e.stage === 'ready') {
            Sound.play('ding');
            self.react('perk', 1.6, 2);
            if (e.type === 'stage') anim(self.spots[e.spot].cake, 'bounce', 900); else anim(self.irons[e.iron], 'squash', 220);
          }
          if (e.stage === 'burnt') {
            self.chat(self.someone(), 'burnt', 'gasp', true);
            Sound.play('smoke');
            self.react('cover', 2.6, 5);
            var at = self.middle(e.type === 'iron' ? 'iron' + e.iron : 'griddle' + e.spot);
            self.puff(at[0], at[1]);
          }
          good = false;
          break;
        case 'ironPour': Sound.play('pour'); break;
        case 'lid': Sound.play('pop'); anim(self.irons[e.iron], 'squash', 220); break;
        case 'ironWait': anim(self.irons[e.iron], 'wiggle', 400); Sound.play('soft'); good = false; break;
        case 'wiggle': anim(self.spots[e.spot].cake, 'wiggle', 400); Sound.play('soft'); good = false; break;
        case 'flip':
          Sound.play('flip');
          self.fly(e.base === 'waffle' ? 'waffle' : 's_cake_pancake', self.middle(e.base === 'waffle' ? 'iron' + e.iron : 'griddle' + e.spot),
            AT.plate[e.plate], 'arc', 130);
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
          self.chat(self.someone(), 'bin', 'gasp', true);
          var drink = typeof e.from === 'string' && /^(lemon|cocoa)/.exec(e.from);
          var from = typeof e.from === 'number' ? AT.plate[e.from] : drink ? self.middle(e.from)
            : self.middle(e.from.indexOf('iron') === 0 ? e.from : 'griddle' + e.from.slice(4));
          self.fly(drink ? 's_order_' + drink[1] : typeof e.from === 'number' ? 's_cake_pancake' : 's_cake_burnt', from, AT.bin, 'arc', 100);
          if (!self.shop.practice) self.float(pic('coin') + '&minus;' + e.coins, from[0], from[1], 'cost');
          break;
        case 'serve':
          Sound.play('coin');
          var x = SLOT_X[e.slot];
          self.fly(orderPic(e.want), e.from.kind === 'plate' ? AT.plate[e.from.i] : e.from.kind === 'magic' ? [384, 200] : self.middle(e.from.kind + e.from.i),
            [x, 330], 'arc', 130);
          if (!self.shop.practice) {
            var again = self.clock - (c.floatAt || -9) < 1;
            c.floatAt = self.clock;
            self.float(pic('coin') + '+' + (e.coins + e.tip + e.combo), x, again ? 330 : 260);
          }
          if (e.combo) self.float(TEXT.combo, x, 200, 'combo');
          if (!self.shop.practice) {
            self.earn(e.coins + e.tip + e.combo, [x, 300], Math.min(8, 2 + Math.floor((e.coins + e.tip + e.combo) / 3)));
            if (e.done) {                                       // quick serves in a row pop higher and higher
              self.chain = self.clock - (self.servedAt || -99) < 8 ? (self.chain || 0) + 1 : 0;
              self.servedAt = self.clock;
              Sound.play('rise', Math.pow(2, Math.min(self.chain, 8) / 6));
              self.puffStars(x, 270);
              self.stream('<b class="bigstar">&#9733;</b>', [x, 260], [172, 56], 3, self.level);
            }
          }
          if (e.done && e.from.kind !== 'magic' && !self.shop.practice) {    // quick ones in a row get louder
            self.streak = e.combo ? (self.streak || 0) + 1 : 0;
            if (self.streak) Sound.play('jackpot', 1 + Math.min(self.streak - 1, 4) * 0.12);
            if (self.streak >= 2) party(self.fx, 'confetti', 20 + 10 * Math.min(self.streak, 5), TEXT.roll.replace('{n}', self.streak + 1));
          }
          if (VISITORS.byId[c.who]) { if (e.done) self.say(e.slot, TEXT.visitors[c.who].bye, 2.5, 1.25); }
          else if (e.from.kind === 'magic') { if (e.done) self.chat(e.slot, 'unicorn', 'giggle', true); }
          else if (!e.done) self.chat(e.slot, 'more', 'hi', true);
          else if (e.combo) self.chat(e.slot, 'fast', 'giggle', true);
          else self.chat(e.slot, 'yum', 'yum', true);
          break;
        case 'wrong':
          Sound.play('wrong');
          anim(c, 'shake', 700);
          c.wrongUntil = self.clock + 1.8;
          self.chat(e.slot, 'wrong', 'grr', true);
          self.mistake('wrong');
          good = false;
          break;
        case 'leave':
          c.leaving = true;
          if (self.leftChip) self.countDown(e.happy);
          if (e.who === 'unicorn') { Sound.stopUnicorn(); c.querySelector('.say').textContent = TEXT.visitors.unicorn.bye; }
          if (e.happy) {
            Sound.play('happy');
            self.react(e.who === 'banker' ? 'happy' : 'spin', 1.4, 3);
            setPic(c.querySelector('.person img'), e.who + '_happy');
            anim(c, 'dance', 1000);
          } else {
            Sound.play('shrug');
            var mad = !e.soldOut && Math.random() < 0.35;
            setPic(c.querySelector('.person img'), e.who + (mad ? '_angry' : '_sad'));
            if (e.soldOut) { c.querySelector('.say').textContent = TEXT.soldOut; c.sayUntil = self.clock + 3; }
            else self.chat(e.slot, mad ? 'mad' : 'sad', mad ? 'grr' : 'aww', true);
          }
          c.classList.add('leave');
          var away = walkOut(c, e.slot, e.who, e.happy ? 'happy' : mad ? 'mad' : 'sad');
          clearTimeout(c._gone);
          c._gone = setTimeout(function () { if (c.leaving) c.classList.add('gone'); }, away);
          good = false;
          break;
        case 'platesFull':
          self.plates.forEach(function (p) { anim(p, 'wiggle', 400); });
          self.float(TEXT.full, 384, 500, 'note');
          Sound.play('soft');
          self.mistake('full');
          good = false;
          break;
        case 'griddleEmpty':
          if (self.shop.irons.length && !self.shop.practice && self.clock > (self.tipAt || 0)) {
            self.float(TEXT.holdTip, 384, 500, 'note');
            self.tipAt = self.clock + 20;
          }
          // falls through
        case 'needPlate':
        case 'griddleBusy':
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

  /* While a visitor's power lasts, the screen glows its colour and a bar runs down. */
  V.showPower = function (power, secs) {
    this.hidePower(power);
    var d = el(this.aura, 'glowing ' + power);
    d.dataset.p = power;
    d.innerHTML = '<div class="timer"><i style="animation-duration:' + secs + 's"></i></div>';
    d.style.setProperty('--row', this.aura.children.length - 1);
    this.board.classList.add('p-' + power);
  };
  V.hidePower = function (power) {
    var d = this.aura.querySelector('[data-p="' + power + '"]');
    if (d) d.remove();
    this.board.classList.remove('p-' + power);
  };

  V.puffStars = function (x, y) {
    var d = el(this.fx, 'stars', x - 80, y - 80, 160, 160, '<i></i><i></i><i></i><i></i><i></i><i></i>');
    setTimeout(function () { d.remove(); }, 1400);
  };

  V.puff = function (x, y) {
    var d = el(this.fx, 'puff', x - 80, y - 90, 160, 120, '<i></i><i></i><i></i>');
    setTimeout(function () { d.remove(); }, 1400);
  };

  V.update = function (dt) {
    var shop = this.shop, self = this;
    if (this.frozen) return;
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

    // customers: the one who has waited longest (as they see it) is ringed, when there is a choice
    var next = -1, low = 0.75, waitingCount = 0;
    shop.slots.forEach(function (c, i) {
      if (!c || c.soldOut || shop.practice || c.who === 'unicorn') return;
      waitingCount++;
      if (c.left / c.patience < low) { low = c.left / c.patience; next = i; }
    });
    if (waitingCount < 2) next = -1;
    self.customers.forEach(function (node, i) { node.classList.toggle('next', i === next); });
    shop.slots.forEach(function (c, i) {
      var node = self.customers[i];
      node.classList.toggle('empty', !c && !node.leaving);
      if (!c) return;
      var share = c.left / c.patience;
      var waiting = !c.soldOut && !shop.practice;
      var mood = self.clock < (node.wrongUntil || 0) || (waiting && share < 0.2) ? '_angry' : waiting && share < 0.45 ? '_impatient' : '';
      // grumble once, then lose it once
      if (waiting && share < 0.45 && !node.warned) { node.warned = 1; self.chat(i, 'wait', 'hmm'); }
      if (waiting && share < 0.2 && node.warned < 2) { node.warned = 2; self.chat(i, 'angry', 'grr', true); }
      setPic(node.querySelector('.person img'), c.who + mood);
      node.classList.toggle('waiting', !!mood);
      var key = c.items.map(function (it) { return it.want + (it.done ? '!' : ''); }).join();
      var wants = node.querySelector('.wants');
      wants.classList.toggle('three', c.items.length > 2);
      if (wants.dataset.k !== key) {
        wants.dataset.k = key;
        wants.innerHTML = c.items.map(function (it) {
          return '<span class="want' + (it.done ? ' done' : '') + '">' + orderHtml(it.want) + '</span>';
        }).join('');
      }
      var h = shop.practice ? 3 : shop.hearts(c), hearts = node.querySelector('.hearts');
      if (hearts.dataset.h !== String(h)) {
        hearts.dataset.h = String(h);
        hearts.innerHTML = [0, 1, 2].map(function (k) { return heart(h - k >= 1 ? 1 : h - k >= 0.5 ? 0.5 : 0); }).join('');
      }
    });

    var hurry = !shop.practice && shop.slots.some(function (c) { return c && !c.soldOut && c.who !== 'unicorn' && c.left / c.patience < 0.2; });
    if (hurry && this.clock - (this.tickAt || 0) >= 1) { this.tickAt = this.clock; Sound.play('tick'); }

    if (this.sky) {
      var phase = Math.min(4, Math.floor(shop.next / Math.max(1, shop.plan.length) * 5));
      if (phase !== this.skyAt) { this.skyAt = phase; this.sky.dataset.t = phase; }
    }

    if (this.leftChip) this.paintLeft();

    // speech bubbles fade, and someone who is happy to wait tells a joke now and then
    this.customers.forEach(function (node) {
      if (node.sayUntil && self.clock > node.sayUntil && !node.leaving) { node.sayUntil = 0; node.querySelector('.say').textContent = ''; }
    });
    if (!shop.practice && !shop.closed && this.clock > (this.jokeAt || 12)) {
      var who = this.someone(function (c, node) { return c.left / c.patience > 0.6 && !node.joked; });
      if (who >= 0 && this.chat(who, 'joke', 'rimshot')) { this.customers[who].joked = true; this.jokeAt = this.clock + 22 + Math.random() * 14; }
    }

    // griddle spots
    var worst = null, rank = { raw: 1, bubbles: 2, golden: 3, dark: 4, burnt: 0.5 };
    this.spots.forEach(function (node, i) {
      var stage = shop.stageOf(i);
      if (stage && (!worst || rank[stage] > rank[worst])) worst = stage;
      if (node.dataset.stage !== (stage || '')) {
        node.dataset.stage = stage || '';
        if (stage) setPiece(node.cake, 's_cake_' + (stage === 'golden' ? 'pancake' : stage));
      }
    });
    this.irons.forEach(function (node, i) {
      var st = shop.ironStage(i);
      if (node.dataset.stage !== st) {
        node.dataset.stage = st;
        setPiece(node.body, st === 'empty' ? 's_iron_open' : st === 'filled' ? 's_iron_filled' : 's_iron_closed');
      }
      var as = { cooking: 'bubbles', ready: 'golden', dark: 'dark' }[st];
      if (as && (!worst || rank[as] > rank[worst])) worst = as;
    });
    Sound.sizzle(worst);

    // plates, glasses, what is picked up
    shop.plates.forEach(function (p, i) {
      var node = self.plates[i];
      node.classList.toggle('full', !!p && !node.dataset.wait);
      if (p) setPic(node.querySelector('img.food'), plateName(p));
      node.classList.toggle('held', !!(shop.hand && shop.hand.kind === 'plate' && shop.hand.i === i));
    });
    var batter = !!(shop.hand && shop.hand.kind === 'batter');        // show where it can go
    this.targets.batter.classList.toggle('held', batter);
    this.spots.forEach(function (node, i) { node.classList.toggle('open', batter && !shop.stageOf(i)); });
    this.irons.forEach(function (node, i) { node.classList.toggle('open', batter && shop.ironStage(i) === 'empty'); });
    ['lemon', 'cocoa'].forEach(function (kind) {
      self.drinkBoxes[kind].forEach(function (d, i) {
        var v = shop.drinks(kind)[i], pouring = !!shop.pouring[kind + i], full = shop.isFull(kind, i);
        var mixed = (shop.drinkTops[kind + i] || [])[0];
        setPiece(d.cup, mixed && v > 0 ? 's_mix_' + kind + '_' + mixed : 's_' + d.mouth + '_' + drinkFrame(v));
        d.box.classList.toggle('pouring', pouring);
        d.box.classList.toggle('ready', full);
        d.box.classList.toggle('held', !!(shop.hand && shop.hand.kind === kind && shop.hand.i === i));
        var tops = (shop.drinkTops[kind + i] || []).join();
        if (d.tops !== tops) {
          d.tops = tops;
          if (!d.adds) d.adds = el(d.box, 'adds');
          d.adds.innerHTML = tops ? tops.split(',').slice(1).map(function (t) { return pic('s_' + t); }).join('') : '';
        }
        if (pouring) {                                // the stream ends at the surface
          var deep = d.mouth === 'glass' ? 0.14 + 1.38 * v : 0.14 + v;
          d.stream.style.height = Math.max(8, Math.round(45 - deep * 22.2)) + 'px';
        }
      });
    });
    Object.keys(this.stockBadges).forEach(function (k) {
      var b = self.stockBadges[k], n = shop.stock[b.key] || 0;
      if (b.node.textContent !== String(n)) b.node.textContent = n;
      b.node.classList.toggle('none', !n);
    });

    // top bar
    if (!shop.practice) {
      this.paintCoins();
      if (this.streakChip) this.paintStreak();
      var stars = (this.opts.baseStars || 0) + shop.stats.stars, L = root.CONFIG.levels;
      var n = Logic.level(root.CONFIG, stars);
      var lo = L[n - 1], hi = L[n] || lo + 100;
      this.level.querySelector('i').style.width = Math.min(100, (stars - lo) / (hi - lo) * 100) + '%';
      this.level.querySelector('.lv').textContent = TEXT.levelWord + ' ' + n;
    }

    if (this.goalChip) {
      var g = shop.goal, got = shop.goalChest ? g.need : Math.min(g.need, root.Career.progress(g, shop)), done = got >= g.need;
      if (done && !shop.goalChest) { shop.goalChest = true; shop.openChest('goal'); }      // the prize, straight away
      if (this.goalChip.dataset.v !== got + '') {
        this.goalChip.dataset.v = got;
        this.goalChip.innerHTML = '<span>' + TEXT.goals[g.kind].replace('{n}', g.need) + '</span><b>' + got + '/' + g.need + '</b>';
        this.goalChip.classList.toggle('done', done);
        if (done && g.kind !== 'noburn' && !this.cheered) {
          this.cheered = true;
          Sound.play('goal');
          party(this.fx, 'confetti', 40, TEXT.goalDone);
        }
      }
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
    var soft = !want && !shop.closed && this.idle > 4 ? shop.hint() : null, glow = soft && this.targets[soft];
    if (glow !== this.glowing) {
      if (this.glowing) this.glowing.classList.remove('glow');
      if (glow) glow.classList.add('glow');
      this.glowing = glow;
    }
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
    removeEventListener('pointerup', this.lift);
    removeEventListener('pointercancel', this.lift);
    Sound.sizzle(null);
    Sound.stopUnicorn();
    this.board.remove();
  };

  root.ShopView = ShopView;
  root.UI = { chestBox: chestBox, flyHome: flyHome, party: party, el: el, pic: pic, anim: anim, petHtml: petHtml, orderPic: orderPic, lights: lights };
})(this);
