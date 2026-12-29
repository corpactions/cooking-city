/* Draws one shop on its own 768 x 1024 board and turns taps into moves.
   Everything belongs to the instance, so two of these can run side by side. */
(function (root) {
  'use strict';
  var TEXT = root.TEXT, Sound = root.Sound, Logic = root.Logic, VISITORS = root.VISITORS;
  var SLOT_X = [96, 288, 480, 672];
  /* Even, centred places for n things between two edges, no further apart than `most`. */
  function spread(n, left, right, most) {
    var gap = Math.min(most, (right - left) / n), xs = [];
    for (var i = 0; i < n; i++) xs.push((left + right) / 2 + (i - (n - 1) / 2) * gap);
    return { xs: xs, gap: gap };
  }
  var ART = { tacomix: 'k_mix_taco', pancakemix: 'k_mix_pancake', wafflemix: 'k_mix_waffle', muffinmix: 'k_mix_muffin', jug_soda: 'k_jug_soda', jug_lemonade: 'k_jug_lemonade', flip: 'k_jug_flip', jug_lemon: 'k_jug_juice', jug_cocoa: 'k_jug_cocoa', jug_milk: 'k_jug_milk' };
  var STOCK_OF = { pancakemix: 'batter', wafflemix: 'batter', jug_lemon: 'lemon', jug_cocoa: 'cocoa' };
  var COOKING = {
    pancake: { raw: 'raw', bubbles: 'raw', ready: 'pancake', dark: 'dark', burnt: 'burnt' },
    waffle: { open: 'waffle_raw', cooking: 'waffle_shut', ready: 'waffle', dark: 'waffle_dark', burnt: 'waffle_burnt' },
    muffin: { cooking: 'muffin_bake', ready: 'muffin', burnt: 'muffin_burnt' },
    taco: { raw: 'taco_raw', bubbles: 'taco_raw', ready: 'taco', dark: 'taco_dark', burnt: 'taco_burnt' }
  };
  var BLEND = { berry: 'berry', blue: 'purple', banana: 'banana', choc: 'choco' };
  var LIFT = 9;                                      // a glass stands this far up on its coaster

  /* Where everything goes today: it is laid out for what the player owns, so it is large when there is little. */
  function layout(shop) {
    var kit = shop.kit, at = { plate: [], cook: [], cup: [], ing: {}, bin: [708, 592] };
    var n = shop.plates.length, rows = n <= 5 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)];
    at.pk = rows.length === 1 ? 0.80 : 0.575;
    var pg = rows.length === 1 ? 136 : 104, wide = [];
    rows.forEach(function (c, r) {
      var y = rows.length === 1 ? 573 : [540, 606][r];
      spread(c, 124, 644, pg).xs.forEach(function (x) { at.plate.push([x, y]); wide.push(x); });
    });
    at.platePanel = [Math.min.apply(null, wide) - pg / 2 - 4, 503, Math.max.apply(null, wide) + pg / 2 + 4, 643];

    var cooks = shop.cookers.length, cups = shop.cups.length, two = cooks > 3 && !shop.flavours, top = Math.ceil(cooks / 2), left = Math.ceil(cups / 2);
    var crow = two ? [top, cooks - top] : [cooks], ys = two ? [698, 800] : [shop.flavours ? 704 : 758];
    var cols = crow[0] + (left ? 1 : 0) + (cups - left ? 1 : 0), s = spread(cols, 6, 762, two ? 150 : 176);
    at.ck = Math.min(two ? 0.9 : 1.12, s.gap / 136);
    crow.forEach(function (c, r) { for (var j = 0; j < c; j++) at.cook.push([s.xs[j + (left ? 1 : 0)], ys[r]]); });
    [[0, left, s.xs[0]], [left, cups, s.xs[cols - 1]]].forEach(function (side) {
      var count = side[1] - side[0];
      for (var i = 0; i < count; i++) at.cup.push([side[2], count === 1 ? (two ? 765 : 774) : [722, 824][i]]);
    });
    at.cupk = [];
    for (var c = 0; c < cups; c++) at.cupk.push((c < left ? left : cups - left) === 1 ? 1.02 : 0.80);

    var back = shop.mixes().map(function (f) { return f + 'mix'; }).concat(kit.truck ? [] : ['jug_lemon'], kit.cocoa ? ['jug_cocoa'] : [], kit.sweets.smoothie ? ['jug_milk'] : []);
    if (shop.noIron) back = back.filter(function (f) { return f !== 'wafflemix'; });
    if (kit.truck) back = ['jug_soda', 'flip'].concat(back);     // the drinks first, so all the food sits together
    var front = kit.toppings.slice(), one = back.length + front.length <= (kit.trip ? 8 : kit.truck ? 7 : 6);
    var lines = one ? [back.concat(front)] : [back, front].filter(function (l) { return l.length; });
    var across = [], half = 72;
    lines.forEach(function (names, r) {
      var sp = spread(names.length, 22, 742, one ? 150 : 122);
      at.ik = Math.min(one ? 1.02 : 0.66, sp.gap / (one && kit.trip ? 106 : 116));
      names.forEach(function (id, i) { at.ing[id] = [sp.xs[i], one ? 950 : [919, 983][r], at.ik, sp.gap, one ? 0 : [886, 952][r]]; across.push(sp.xs[i]); });
      if (!one) half = Math.max(half, sp.gap / 2 - 1);
    });
    (shop.flavours || []).forEach(function (f, i) { at.ing['scoop_' + f] = [384 + (i - (shop.flavours.length - 1) / 2) * 150, 818, 0.95, 150, 0]; });
    at.ingPanel = [Math.max(kit.trip ? 8 : -99, Math.min.apply(null, across) - half), 866, Math.min(kit.trip ? 760 : 999, Math.max.apply(null, across) + half), 1016];
    return at;
  }

  /* A piece of the 3D counter, its own middle at (x, y) inside a box that starts at (ox, oy). */
  function piece(parent, name, x, y, ox, oy, cls, k) {
    var img = document.createElement('img');
    img.className = 'piece ' + (cls || '');
    img.alt = '';
    img.draggable = false;
    img._at = [x - (ox || 0), y - (oy || 0)];
    img._k = k || 1;
    parent.appendChild(img);
    setPiece(img, name);
    return img;
  }
  function setPiece(img, name) {
    if (img.dataset.n === name) return;
    var b = root.STAGE[name], k = img._k;
    img.dataset.n = name;
    img.src = root.ART_SRC(name);
    img.style.cssText = 'left:' + (img._at[0] + b[0] * k) + 'px;top:' + (img._at[1] + b[1] * k) + 'px;width:' + b[2] * k + 'px;height:' + b[3] * k + 'px';
  }
  function el(parent, cls, x, y, w, h, html) {
    var d = document.createElement('div');
    d.className = cls;
    if (x !== undefined) d.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    if (html) d.innerHTML = html;
    parent.appendChild(d);
    return d;
  }
  function pic(name, cls) { return '<img class="' + (cls || '') + '" src="' + root.ART_SRC(name) + '" alt="" draggable="false">'; }
  function setPic(img, name) {
    if (img.dataset.n === name) return;
    img.dataset.n = name;
    img.src = root.ART_SRC(name);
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
    beekeeper: [1.3, 22, 4, 'float'], painter: [1.0, 18, 3], mixup: [1.0, 20, 6], crab: [1.7, 6, 9, 'steps'], seal: [1.6, 26, 3], parrot: [1.3, 0, 0, 'swoop'],
    surfmonkey: [1.3, 34, 3, 'float'], chefpanda: [1.4, 24, 4, 'stomp'], lanternfox: [1.6, 18, 2, 'fade'], nightowl: [1.4, 0, 0, 'swoop'], moonbunny: [1.3, 60, 3]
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
  /* Someone on the move passes behind those already standing at the counter. */
  function behind(node) {
    var first = node.parentNode.querySelector('.customer');
    if (first && first !== node) node.parentNode.insertBefore(node, first);
  }
  function walkIn(node, slot, who) {
    behind(node);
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
    behind(node);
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
  function orderPic(want) { return 'p_' + want.split('+').join('_'); }
  function orderHtml(want) { return pic(orderPic(want)); }
  function plateName(p) { return orderPic(p.cone ? [p.base].concat(p.tops).join('+') : Logic.plateKey(root.CONFIG, p)); }

  /* ---------- the room behind the customers, the same in the shop and between days ----------
     A soft wall, what the player has bought set out on one long shelf, and the big things in the gaps. */
  var SHELF = [['register', 'register'], ['music', 'radio'], ['tipjar', 'tipjar'], ['warm', 'warmer'], ['clover', 'clover'], ['goldbell', 'goldbell'], ['piggy', 'piggy'],
    ['cookbook', 'cookbook'], ['eggtimer', 'eggtimer'], ['mixer', 'mixer'], ['juicer', 'juicer'], ['popper', 'popper'], ['trophy', 'trophy']];
  var SHELF_SIZE = { goldbell: 0.82, eggtimer: 0.84, clover: 0.94, tipjar: 0.95, piggy: 0.86, cookbook: 0.92, radio: 1.12, popper: 1.05 };
  /* wall, art, plant, lights are theme names; up is what the player owns. Returns the things the player can tap, by upgrade. */
  function room(parent, look, drop) {
    var up = look.up || {}, things = {};
    function themed(spot) { return look[spot] && look[spot] !== 'cozy' ? look[spot] : ''; }
    function stand(key, name, cx, w, h, bottom, cls) {
      var d = el(parent, 'layer stand ' + (cls || 'soft'), cx - w / 2, bottom - h, w, h, pic(name, 'fill'));
      if (key) things[key] = d;
      return d;
    }
    el(parent, 'layer wallpaper', 0, 0, 768, 520 + (drop || 0), pic('bg_wall' + (themed('wall') ? '_' + themed('wall') : ''), 'fill'));
    if (drop) parent = el(parent, 'room', 0, drop, 768, 520);      // the same room, hung lower between days
    if (themed('lights')) el(parent, 'layer', 0, 62, 768, 60, lights(look.lights));
    if (themed('art')) stand(null, 'art_' + look.art, 384, 96, 76, 262);
    if (themed('plant')) stand(null, 'plant_' + look.plant, 34, 74, 120, 446);
    if (up.jukebox) stand('jukebox', 'jukebox', 192, 96, 158, 446);
    if (up.sofa) stand('sofa', 'sofa', 384, 190, 110, 446);
    if (up.aquarium) stand('aquarium', 'aquarium', 384, 92, 84, 350);
    if (up.fridge) stand('fridge', 'fridge', 576, 116, 190, 446);
    if (up.balloons) stand('balloons', 'balloons', 632, 58, 92, 292, 'soft floaty');
    if (up.seat) stand('seat', 'seat', 712, 108, 92, 446);
    var mine = SHELF.filter(function (t) { return up[t[0]]; });
    el(parent, 'layer shelfboard', 0, 0, 768, 520, pic('shelf', 'fill'));
    var gap = Math.min(96, 712 / Math.max(1, mine.length));
    mine.forEach(function (t, i) {
      var k = SHELF_SIZE[t[1]] || 1, w = Math.min(70, gap * 0.84) * k;
      things[t[0]] = stand(null, t[1], 384 + (i - (mine.length - 1) / 2) * gap, w, 62 * k, 154, 'onshelf');
    });
    return things;
  }
  /* Confetti or coins raining down, with a flashing sign if there is something to shout. Only for show. */
  var BRIGHT = ['#ff4d6d', '#ffb703', '#ffe63b', '#4cd964', '#36c5f0', '#b388ff'];
  function party(parent, kind, count, banner) {
    if (banner) Array.prototype.forEach.call(document.querySelectorAll('.shout'), function (n) { n.remove(); });   // one sign at a time
    var box = el(parent, 'party'), html = '';
    if (document.querySelector('.party i, .party img')) count = 0;                        // one shower at a time
    for (var i = 0; i < count; i++) {
      var style = 'left:' + Math.round(Math.random() * 740) + 'px;animation-delay:' + (Math.random() * 0.7).toFixed(2) + 's;animation-duration:' +
        (1.3 + Math.random()).toFixed(2) + 's';
      html += kind === 'coin' ? '<img src="' + root.ART_SRC('coin') + '" alt="" style="' + style + '">'
        : '<i style="' + style + ';background:' + BRIGHT[i % BRIGHT.length] + '"></i>';
    }
    if (banner && !document.querySelector('.announce.trick')) {   // a Chef's warning keeps the space to itself
      Array.prototype.forEach.call(document.querySelectorAll('.announce'), function (n) { n.remove(); });
      html += '<div class="shout">' + banner + '</div>';
    }
    box.innerHTML = html;
    setTimeout(function () { box.remove(); }, 2800);
  }

  /* String of little lights for the lights decoration. */
  function lights(theme) {
    if (!theme || theme === 'cozy') return '';
    var cols = { rainbow: ['#ff5d6c', '#ffb22e', '#ffe63b', '#5fd66b', '#4fb3ff', '#b384ff'], winter: ['#ffffff', '#a6d8ff', '#cfe8ff'],
      ocean: ['#7fe3ff', '#ffffff', '#ffc98a'], farm: ['#ffd36b', '#ff8a5c', '#fff0b0'], castle: ['#ffe36b', '#d8b4ff', '#ff9ad0'],
      sakura: ['#ffffff', '#ff9fc0', '#ffe36b'] }[theme] || ['#fff6c2', '#7fe3ff', '#ffc98a'];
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
    var o = this.opts, self = this, shop = this.shop, kit = shop.kit, look = this.look;
    if (shop.truck) {                                  // out on the road: a new view from the window, none of the shop's things
      look = this.look = { up: {}, wear: look.wear, toys: look.toys, tricks: look.tricks, wall: 'truck_' + shop.truck, counter: 'fair' };
      b.classList.add('truckday');
    }
    var up = look.up || {};
    function themed(spot) { return look[spot] && look[spot] !== 'cozy' ? look[spot] : ''; }
    if (shop.trip && shop.trip !== 'truck') {          // the beach or the night market: their own backdrop, nothing of the shop's
      look = this.look = { up: {}, wear: look.wear, toys: look.toys, tricks: look.tricks };
      b.classList.add('tripday', 'trip-' + shop.trip);
    }
    var things = room(b, look);
    if (shop.truck) el(b, 'truckframe', 0, 0, 768, 434, '<div class="awning"></div><i></i><i></i>');
    this.customers = [];
    for (var i = 0; i < 4; i++) {
      var c = this.target('customer' + i, 'customer', SLOT_X[i] - 94, 172, 188, 272);
      c.innerHTML = '<div class="person">' + pic('grandma') + '</div><div class="bubble"><div class="wants"></div><div class="hearts"></div></div><div class="say"></div>';
      this.customers.push(c);
    }
    el(b, 'layer', 0, 434, 768, 590, pic('counter' + (themed('counter') ? '_' + themed('counter') : ''), 'fill'));
    el(b, 'layer', 0, 484, 768, 540, pic('k_worktop_' + (shop.truck ? 'cozy' : themed('counter') || 'cozy'), 'fill'));
    el(b, 'sign', 224, 446, 320, 46).textContent = shop.truck ? TEXT.truck.sign : shop.trip && TEXT.trips[shop.trip] ? TEXT.trips[shop.trip].sign : o.shopName || TEXT.nameDefault;

    var at = this.at = layout(shop);
    if (shop.helper) {                                 // Mr. Dill, on the shop's sign
      var sign = b.querySelector('.sign');
      sign.textContent = TEXT.helper.sign;
      sign.classList.add('helped');
      el(b, 'dillbadge', 214, 427, 80, 80, pic('dill_face'));
    }
    this.stockBadges = {};
    function box(id, cls, x, y, w, h) { return self.target(id, cls, x, y, w, h); }
    function panel(r) { el(b, 'inlay', r[0], r[1], r[2] - r[0], r[3] - r[1]); }
    function shade(x, y, rx) { el(b, 'shade', x - rx + 4, y - rx * 0.77 + 7, rx * 2 + 2, rx * 1.54 + 4); }
    panel(at.platePanel);
    panel(at.ingPanel);

    this.plates = shop.plates.map(function (_, i) {
      var p = at.plate[i], k = at.pk, w = 62 * k * 1.3;
      shade(p[0], p[1], 62 * k);
      var h = at.platePanel && at.pk < 0.7 ? 66 : w * 1.64, oy = p[1] - h / 2;
      var s = box('plate' + i, 'slot', p[0] - w, oy, w * 2, h);
      s.food = piece(s, 'k_plate', p[0], p[1], p[0] - w, oy, 'food', k);
      return s;
    });

    this.cookers = shop.cookers.map(function (_, i) {
      var p = at.cook[i], k = at.ck, w = 66 * k, ox = p[0] - w, oy = p[1] - w;
      shade(p[0], p[1], 60 * k);
      var two = shop.cookers.length > 3 && !shop.flavours, h = two ? 102 : w * 1.9;
      if (two) oy = p[1] - 51;
      var s = box('cook' + i, 'cooker' + (up.fast ? ' quick' : ''), ox, oy, w * 2, h);
      s.body = piece(s, 'k_cook_empty', p[0], p[1], ox, oy, 'body', k);
      s.insertAdjacentHTML('beforeend', '<div class="glow"></div><div class="steam s1"></div><div class="steam s2"></div><div class="steam s3"></div>' +
        '<svg class="spark" viewBox="0 0 80 80"><path d="M30 6l6 18 18 6-18 6-6 18-6-18-18-6 18-6z"/><path d="M62 44l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/></svg><span class="light"></span>' +
        (i === 0 ? pips(up.fast) : ''));
      return s;
    });

    this.cups = shop.cups.map(function (_, i) {
      var p = at.cup[i], k = at.cupk[i], w = 54 * k, ox = p[0] - w, oy = p[1] - 104 * k;
      shade(p[0], p[1], 46 * k);
      var h = 150 * k;
      if (shop.cups.length > 2) { oy = p[1] - 70; h = 102; }
      var s = box('cup' + i, 'station cup', ox, oy, w * 2, h);
      piece(s, 'k_cupbase', p[0], p[1], ox, oy, 'base', k);
      var empty = kit.truck ? 'k_fill_soda_0' : 'k_fill_empty';
      var glass = piece(s, empty, p[0], p[1] - LIFT * k, ox, oy, 'glass', k);
      var y = p[1] - LIFT * k - oy;
      var rig = pourRig(s, w, y, k, kit.truck);
      var front = piece(s, empty, p[0], p[1] - LIFT * k, ox, oy, 'glassfront', k);  // the near wall, so the drink falls inside
      if (kit.truck) sodaFront(front);
      var glow = null;
      if (shop.helper) {
        glow = el(b, 'helpglow', p[0] - 100 * k, p[1] - 165 * k, 200 * k, 220 * k);
        b.insertBefore(glow, s);
      }
      return { box: s, glass: glass, pour: rig, k: k, y: y, w: w, glow: glow };
    });

    Object.keys(at.ing).forEach(function (id) {
      var p = at.ing[id], k = p[2], w = 58 * k, ox = p[0] - w, oy = p[1] - w * 1.25, jug = id.indexOf('jug_') === 0;
      shade(p[0], p[1], 46 * k * (jug ? 0.9 : 1));
      var bw = Math.min(w * 2, p[3] - 2), h = w * 2.05;
      ox = p[0] - bw / 2;
      if (p[4]) { oy = p[4]; h = 64; }
      var s = box(id, 'food ' + (jug ? 'jug ' : '') + id, ox, oy, bw, h);
      piece(s, id.indexOf('scoop_') === 0 ? 'k_tub_' + id.slice(6) : ART[id] || 'k_top_' + (id === 'pinkice' ? 'pink' : id), p[0], p[1], ox, oy, '', id === 'jug_soda' && kit.truck ? k * 1.14 : k);
      var key = STOCK_OF[id] || id;
      if (shop.stock && shop.stocked(key)) self.stockBadges[id] = { node: el(s, 'stock'), key: key };
      if (id === 'jug_soda' && kit.truck) {             // the same fountain with the other tap lit, shown when the player flips
        var other = box('jug_lemonade', 'food jug jug_lemonade', ox, oy, bw, h);
        piece(other, ART.jug_lemonade, p[0], p[1], ox, oy, '', k * 1.14);
      }
    });

    // the decorating bar takes the tray's place while a cupcake is in the player's hand
    this.deco = null;
    if (kit.cupcake) {
      var parts = [el(b, 'decobar', 0, 858, 768, 166)];
      [['frost_fpink', 'fpink'], ['frost_fblue', 'fblue'], ['frost_fyellow', 'fyellow'], ['deco_cherry', 'cherry'], ['deco_star', 'star'], ['deco_candle', 'candle']].forEach(function (d, i) {
        var t = self.target(d[0], 'decokey ' + d[1], (i < 3 ? 24 + i * 118 : 396 + (i - 3) * 118), 870, 108, 140);
        t.innerHTML = '<i></i>' + pic('k_' + d[0]) + '<span>' + TEXT.deco[d[1]] + '</span>';
        parts.push(t);
      });
      parts.forEach(function (n) { n.style.display = 'none'; });
      this.deco = { parts: parts, on: false };
    }

    shade(at.bin[0], at.bin[1], 40);
    var bin = box('bin', 'trash', at.bin[0] - 56, 504, 112, 120);
    piece(bin, 'k_bin', at.bin[0], at.bin[1], at.bin[0] - 56, 504, '', 0.84);

    // tapping something the player has bought says what it does
    Object.keys(things).forEach(function (key) { if (TEXT.does[key] && !shop.practice) self.asInfo(things[key], 'thing:' + key); });
    (look.fresh || []).forEach(function (key) { if (things[key]) things[key].classList.add('arrives'); });

    var wear = look.wear || {};
    var bed = wear.bed || 'cushion';
    el(b, 'layer bedspot ' + bed, 4, 540, 122, 60, pic(bed, 'fill'));
    var r = this.target('rosy', 'rosy', 8, 488, 112, 104, petHtml(wear));
    this.rosy = r;
    this.rosyImg = r.querySelector('.pet');
    ['', 'happy', 'perk', 'cover', 'nap'].forEach(function (m) {     // so a new face never flickers in
      petLayers(wear, m).forEach(function (n) { new Image().src = root.ART_SRC(n); });
    });
    ['raw', 'pancake', 'dark', 'burnt', 'waffle', 'waffle_shut', 'waffle_raw', 'waffle_dark', 'waffle_burnt', 'muffin', 'muffin_bake', 'muffin_raw', 'muffin_burnt', 'taco_raw', 'taco', 'taco_dark', 'taco_burnt'].forEach(function (n) { new Image().src = root.ART_SRC('k_cook_' + n); });

    this.coins = el(b, 'pill coins', 10, 8, 144, 56, pic('coin') + '<b>0</b>');
    this.level = el(b, 'pill level', 164, 8, 300, 56,
      '<svg class="star" viewBox="0 0 36 36"><path d="M18 2l4.7 10 11 1.3-8 7.6 2.1 11L18 26.4 8.2 31.9l2.1-11-8-7.6 11-1.3z"/></svg><div class="bar"><i></i></div><span class="lv"></span>');
    this.target('help', 'round', 508, 2, 72, 72, '<span class="q">?</span>');
    this.target('mute', 'round', 594, 2, 72, 72, '');
    this.target('pause', 'round', 680, 2, 72, 72,
      '<svg viewBox="0 0 76 76"><rect x="23" y="20" width="11" height="36" rx="4"/><rect x="42" y="20" width="11" height="36" rx="4"/></svg>');
    this.showMute(!!o.muted);
    if (this.shop.practice) {
      this.coins.style.display = this.level.style.display = 'none';
      this.targets.help.style.display = this.targets.pause.style.display = 'none';
      el(b, 'pill practice', 204, 8, 360, 56).textContent = TEXT.practice;
    }

    if (!shop.practice) {                             // how many customers are still to go today
      this.leftChip = el(b, 'leftchip', 8, 440, 204, 52,
        '<svg viewBox="0 0 36 36"><circle cx="18" cy="11" r="8"/><path d="M4 34c0-9 6-14 14-14s14 5 14 14z"/></svg><b></b><span></span>');
      this.paintLeft();
    }
    if (!shop.practice) {
      if (this.leftChip) this.asInfo(this.leftChip, 'left');
    }
    if (shop.goal && !shop.practice) this.goalChip = el(b, 'goalchip', 556, 440, 204, 52);
    if (this.goalChip) this.asInfo(this.goalChip, 'goal');
    if (shop.challenge && !shop.practice) this.trialChip = el(b, 'goalchip trial', 556, 440, 204, 52);
    if (this.trialChip) this.asInfo(this.trialChip, 'battle');
    if (shop.special && !shop.practice) {
      var sky = el(b, 'weather ' + shop.special, 0, 0, 768, 434), bits = '';
      var n = shop.special === 'rain' ? 46 : shop.special === 'parade' || shop.special === 'sweet' ? 22 : 0;
      for (var w = 0; w < n; w++) bits += '<i style="left:' + Math.round(Math.random() * 760) + 'px;animation-delay:-' + (Math.random() * 3).toFixed(2) + 's;background:' + BRIGHT[w % BRIGHT.length] + '"></i>';
      if (shop.special === 'birthday') bits = pic('balloons', 'left') + pic('balloons', 'right');
      if (shop.special === 'animals') bits = '<b></b><b></b><b></b><b></b><b></b><b></b>';
      sky.innerHTML = bits;
    }
    this.aura = el(b, 'aura', 0, 0, 768, 1024);
    if (!shop.practice) this.streakChip = el(b, shop.helper ? 'streakchip narrow' : 'streakchip', shop.helper ? 300 : 224, 440, shop.helper ? 254 : 320, 52, pic('s_chest_light') + '<b></b><u><i></i></u>');
    if (this.streakChip) this.asInfo(this.streakChip, 'streak');
    this.fx = el(b, 'fx', 0, 0, 768, 1024);
    this.hand = el(this.fx, 'hand', 0, 0, 90, 110, ShopView.HAND);

    this.fingers = {};                               // which cup each finger is pouring
    this.pipers = {};                                // which fingers are squeezing a bag
    this.lift = function (e) {
      if (self.pipers[e.pointerId]) {
        delete self.pipers[e.pointerId];
        self.shop.act('stop:frost');
        self.handle(self.shop.drain());
      }
      var cup = self.fingers[e.pointerId];
      if (cup === undefined) return;
      delete self.fingers[e.pointerId];
      self.shop.act('stop:cup' + cup);
      self.handle(self.shop.drain());
    };
    addEventListener('pointerup', this.lift);
    addEventListener('pointercancel', this.lift);
    b.addEventListener('pointerdown', function (e) { self.press(e); });
  };

  /* Stops every pour, for when the game is paused under the player's finger. */
  V.letGo = function () {
    var self = this;
    Object.keys(this.fingers).concat(Object.keys(this.pipers)).forEach(function (p) { self.lift({ pointerId: p }); });
  };

  ShopView.HAND = '<svg viewBox="0 0 90 110"><path d="M32 8c7 0 11 5 11 11v30l6-3c5-2 10 0 12 4 4-2 10-1 12 4 6-1 11 3 11 10v15c0 18-12 30-31 30-15 0-22-6-29-17L11 70c-4-6-1-12 4-13s9 2 12 7l-6-45c-1-6 4-11 11-11z" fill="#fff" stroke="#6b3a1c" stroke-width="5" stroke-linejoin="round"/></svg>';

  V.showMute = function (m) {
    this.targets.mute.innerHTML = '<svg viewBox="0 0 76 76"><path d="M18 30h10l14-12v40L28 46H18z"/>' + (m
      ? '<path class="ln" d="M50 30l16 16M66 30L50 46"/>'
      : '<path class="ln" d="M50 29q7 9 0 18M57 23q12 15 0 30"/>') + '</svg>';
  };

  V.asInfo = function (node, key) {
    node.classList.add('target', 'infochip');
    node.dataset.id = 'info:' + key;
    this.targets['info:' + key] = node;
  };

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
    var id = node.dataset.id, before = Object.keys(this.shop.pouring);
    var sw = this.opts.swipe ? this.opts.swipe(id, this) : root.TRIPS.swipe(this.shop, id, this);
    if (sw) return this.swipe(e, id, sw);
    this.holdToPour(e, id);
    this.tap(id);
    var began = Object.keys(this.shop.pouring).filter(function (c) { return before.indexOf(c) < 0; })[0];
    if (began !== undefined) this.fingers[e.pointerId] = +began;
    if (id.indexOf('frost_') === 0 && this.shop.piping) this.pipers[e.pointerId] = true;
  };

  /* The shortcut once there is more than one mix: hold an empty cooker and pancake batter goes in. */
  V.holdToPour = function (e, id) {
    var shop = this.shop, self = this, m = /^cook(\d)$/.exec(id);
    if (!m || shop.practice || shop.mixes().length < 2 || shop.holding('mix') || shop.stageOf(+m[1])) return;
    var node = this.targets[id];
    node.classList.add('filling');
    function stop(ev) {
      if (ev && ev.pointerId !== e.pointerId) return;
      clearTimeout(timer);
      node.classList.remove('filling');
      removeEventListener('pointerup', stop);
      removeEventListener('pointercancel', stop);
    }
    var timer = setTimeout(function () {
      stop();
      if (!self.board.isConnected || shop.stageOf(+m[1])) return;
      shop.act('pancakemix');
      if (shop.holding('mix')) shop.act(id);
      self.handle(shop.drain());
    }, 550);
    addEventListener('pointerup', stop);
    addEventListener('pointercancel', stop);
  };

  V.swipe = function (e, id, sw) {
    var self = this, node = this.targets[id], img = node.querySelector('img.piece'), done = false;
    var far = node.getBoundingClientRect().width * 0.4, x0 = e.clientX, y0 = e.clientY, mid = this.middle(id);
    anim(node, 'squash', 220);
    this.idle = 0;
    function move(ev) {
      if (done || ev.pointerId !== e.pointerId || Math.sqrt(Math.pow(ev.clientX - x0, 2) + Math.pow(ev.clientY - y0, 2)) < far) return;
      done = true;
      if (sw.roll && img) { setPiece(img, sw.roll); setTimeout(function () { setPiece(img, sw.still); }, 420); }
      if (sw.go) sw.go(); else self.shop.act(id);
      self.handle(self.shop.drain());
    }
    function up(ev) {
      if (ev.pointerId !== e.pointerId) return;
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      if (!done && self.board.isConnected) { Sound.play('soft'); self.float(sw.hint, mid[0], mid[1] - 70, 'note'); }
    }
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  };

  V.tap = function (id) {
    anim(this.targets[id], 'squash', 220);
    Sound.play('tap');
    if (id.indexOf('info:') === 0) { this.tip(id.slice(5)); return; }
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
    if (cls === 'note') {                            // a pill behind the words, kept on the screen
      var half = Math.min(370, html.length * 8 + 30);
      x = Math.max(half, Math.min(768 - half, x));
      html = '<b>' + html + '</b>';
    }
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

  /* The pour: a pitcher tips over the cup and a ribbon of drink falls to the surface, splashing where it lands. */
  var POUR_JUG = { lemon: 'juice', cocoa: 'cocoa', milk: 'milk', soda: 'soda', lemonade: 'lemonade' };
  // each pouring picture: where its spout tip is (across, down), its height for its width, and its width on screen
  var POUR_TIP = { soda: [0.5, 0.767, 1.444, 32], lemonade: [0.5, 0.767, 1.444, 32] }, PITCHER = [0.046, 0.663, 0.914, 72];
  function pourRig(box, w, y, k, soda) {                          // soda: the truck’s fountain glass, seen more from the side
    var sx = soda ? w : w + 9 * k, sy = y - (soda ? 87 : 118) * k;    // where the tip of the spout is
    var jug = document.createElement('img');
    jug.className = 'pourjug';
    jug.alt = '';
    jug.src = root.ART_SRC('pour_juice');
    placeJug(jug, soda ? 'soda' : 'lemon', sx, sy, k);
    var drops = '';
    // bubbles lie on the drink's surface, seen at the same slant: the far ones smaller and fainter than the near ones
    [[-12, -7, 1.2, 0.6], [11, -8, 1, 0.55], [-10, 4, 1.8, 0.9], [11, 3, 2, 1], [2, 8, 1.5, 0.85]].forEach(function (p, n) {
      drops += '<g opacity="' + p[3] + '"><ellipse class="drop d' + n + '" cx="' + p[0] * k + '" cy="' + p[1] * k + '" rx="' + p[2] * 1.25 * k + '" ry="' + p[2] * 0.95 * k + '"/></g>';
    });
    function rings(name) { return '<ellipse class="ring ' + name + '" rx="' + 13 * k + '" ry="' + 9 * k + '"/>'; }
    // the near wall of the glass, a faint sheen over everything that is down inside it
    var rimY = y - 51.2 * k, wall = 'M' + (w - 34 * k) + ' ' + rimY + 'A' + 34 * k + ' ' + 26.6 * k + ' 0 0 0 ' + (w + 34 * k) + ' ' + rimY +
      'L' + (w + 26 * k) + ' ' + (y + 5 * k) + 'Q' + w + ' ' + (y + 19 * k) + ' ' + (w - 26 * k) + ' ' + (y + 5 * k) + 'Z';
    box.insertAdjacentHTML('beforeend', '<svg class="pourfx" width="' + (w * 2) + '" height="10">' +
      '<path class="soft"/><path class="body"/><path class="shade"/><path class="glint"/><path class="spec"/>' +
      '<g class="splash"><ellipse class="pool" rx="' + 7 * k + '" ry="' + 4.5 * k + '"/>' + rings('r1') + rings('r2') + drops + '</g>' +
      (soda ? '' : '<path class="wall" d="' + wall + '"/>') + '</svg>');
    box.appendChild(jug);
    var svg = box.querySelector('.pourfx');
    return { svg: svg, jug: jug, lines: svg.querySelectorAll('path'), splash: svg.querySelector('.splash'), sx: sx, sy: sy, soda: soda, was: false };
  }
  /* The pitchers are drawn already tipped, so each is hung by its spout tip (art/blender/pourers.py). */
  function placeJug(jug, kind, sx, sy, k) {
    var t = POUR_TIP[kind] || PITCHER, jw = t[3] * k;
    jug.style.cssText = 'left:' + (sx - t[0] * jw) + 'px;top:' + (sy - t[1] * jw * t[2]) + 'px;width:' + jw + 'px;height:' + (jw * t[2]) + 'px';
  }
  /* The falling drink: a thread as it leaves the lip of the spout, filling out as it drops, with a slow ripple running
     down it. The same curve is drawn again, narrower and shifted, for the soft shading and the shine. */
  function ribbon(x0, y0, cx, cy, x1, y1, k, clock, wide, shift) {
    var left = [], right = [];
    for (var i = 0; i <= 20; i++) {
      var t = i / 20, u = 1 - t;
      var x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
      var dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy), n = Math.sqrt(dx * dx + dy * dy) || 1;
      var ripple = 1 + 0.13 * t * Math.sin(i * 1.15 - clock * 17);
      var half = (t < 0.3 ? 1.1 + (t / 0.3) * 2.7 : 3.8 - (t - 0.3) * 1.5) * k * ripple;
      var nx = -dy / n, ny = dx / n;
      x += nx * half * shift; y += ny * half * shift;
      left.push((x + nx * half * wide).toFixed(1) + ' ' + (y + ny * half * wide).toFixed(1));
      right.unshift((x - nx * half * wide).toFixed(1) + ' ' + (y - ny * half * wide).toFixed(1));
    }
    return 'M' + left.concat(right).join('L') + 'Z';
  }
  var SURFACE = [17.2, 29.6, 42.9];                  // how far above the glass's foot, measured on the fill pictures
  var SODA_SURFACE = [29.7, 48.3, 66.9];             // the same for the fountain glass (art/blender/soda.py)

  /* The front of the fountain glass, drawn again over the stream: everything below the near edge of its rim. */
  function sodaFront(img) {
    var box = root.STAGE.k_fill_soda_0, pts = [];
    function at(x, y) { pts.push(((x - box[0]) / box[2] * 100).toFixed(1) + '% ' + ((y - box[1]) / box[3] * 100).toFixed(1) + '%'); }
    for (var i = 0; i <= 12; i++) { var t = Math.PI * i / 12; at(30.6 * Math.cos(t), -76.5 + 11.4 * Math.sin(t)); }
    at(-33, -60); at(-21, -18); at(-22, 0); at(0, 8); at(22, 0); at(21, -18); at(33, -60);
    img.style.clipPath = img.style.webkitClipPath = 'polygon(' + pts.join(',') + ')';
  }
  var LAYERS_OF_DRINK = [[1.3, 0], [1, 0], [0.34, -0.55], [0.3, 0.42], [0.11, 0.3]];    // soft edge, body, shade, glint, spark
  function pourStep(d, pouring, c, clock) {
    var q = d.pour;
    if (!pouring) {
      if (q.was) anim(d.box, 'dripping', 450);                    // one last drop
      q.was = false;
      return;
    }
    if (!q.was) {
      q.svg.dataset.kind = c.kind;
      q.jug.src = root.ART_SRC('pour_' + (POUR_JUG[c.kind] || 'juice'));
      placeJug(q.jug, c.kind, q.sx, q.sy, d.k);
      q.was = true;
    }
    // the middle of the drink's surface in the picture on show (part, half, full)
    var end = Math.round(d.y - (q.soda ? SODA_SURFACE : SURFACE)[c.fill >= root.CONFIG.pour.good ? 2 : c.fill >= 0.4 ? 1 : 0] * d.k);
    LAYERS_OF_DRINK.forEach(function (l, i) {                              // redrawn each time, so the ripple moves
      q.lines[i].setAttribute('d', ribbon(q.sx, q.sy, d.w + (q.soda ? 0 : d.k), q.sy + 3 * d.k, d.w, end, d.k, clock, l[0], l[1]));
    });
    q.splash.setAttribute('transform', 'translate(' + d.w + ' ' + end + ')');
  }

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

  /* A short explanation, with a picture. The shop stops until the player taps Got it. */
  var GOAL_ART = root.GOAL_ART = { quick: 'grandma_happy', lemons: 'p_lemon', pancakes: 'p_pancake', topped: 'p_pancake_cream_berry', happy: 'grandma_happy',
    noburn: 'k_cook_burnt', stars: 'trophy', coins: 'coin', waffles: 'p_waffle', everyone: 'grandma_happy' };
  var TIP_ART = { battle: 'trophy', goal: 's_chest_light', streak: 's_chest_medium', left: 'grandma_happy', melt: 'p_melt', burnt: 'k_cook_burnt', unicorn: 'unicorn_happy',
    sold: 'k_bin', trick_ice: 'boss_happy', trick_flour: 'boss_happy', trick_snatch: 'boss_happy', trick_dark: 'boss_happy', trick_rush: 'boss_happy', regular: 'grandma_happy',
    secret: 's_chest_secret', rarity: 's_chest_big', trophy: 'trophy' };
  function tipHtml(key) {
    var thing = key.indexOf('thing:') === 0 && key.slice(6);
    var t = thing ? [TEXT.things[thing], TEXT.does[thing]] : TEXT.tips[key];
    return '<div class="sheet tipbox"><h1>' + t[0] + '</h1>' + pic(thing ? SHELF.filter(function (s) { return s[0] === thing; }).map(function (s) { return s[1]; })[0] || thing : TIP_ART[key], 'face') + '<p class="lesson">' + t[1] + '</p>' +
      '<button class="speak" data-say><svg viewBox="0 0 76 76"><path d="M18 30h10l14-12v40L28 46H18z"/><path class="ln" d="M50 29q7 9 0 18M57 23q12 15 0 30"/></svg></button><button class="big" data-ok>&#10003; ' + TEXT.gotIt + '</button></div>';
  }
  /* first: only the first time it happens. Returns true if the card went up. */
  V.tip = function (key, first) {
    if (this.frozen || this.shop.practice || !this.opts.tips) return false;
    if (first && this.opts.tips.seen(key)) return false;
    var tips = this.opts.tips;
    this.meet({ html: function () { return tipHtml(key); }, done: function () { tips.done(key); }, sound: 'tip' });
    return true;
  };

  /* The shop waits while the player reads who has come and what serving them does. */
  V.meet = function (intro, who) {
    var self = this;
    this.letGo();
    Sound.sizzle(null);
    this.frozen = true;
    var box = el(this.board, 'meet', 0, 0, 768, 1024, intro.html(who));
    box.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    box.querySelector('[data-say]').addEventListener('click', function (e) { e.stopPropagation(); Sound.say(box.querySelector('.lesson').textContent); });
    box.querySelector('[data-ok]').addEventListener('click', function (e) {
      e.stopPropagation();
      Sound.play('pop');
      box.remove();
      self.frozen = false;
      intro.done();
      if (self.chestsWaiting && self.chestsWaiting.length) self.chest(self.chestsWaiting.shift());
    });
    Sound.play(intro.sound || 'magic');
  };

  /* Rivals and the Master Chef speak from one banner above the orders: one at a time, so it never piles up
     and never covers an order or the kitchen. */
  V.announce = function (cls, face, name, line, ms) {
    Array.prototype.forEach.call(this.board.querySelectorAll('.announce'), function (n) { n.remove(); });
    Array.prototype.forEach.call(this.fx.querySelectorAll('.shout'), function (n) { n.remove(); });
    var d = el(this.board, 'announce ' + cls, 8, 74, 752, 94, pic(face) + '<div><b>' + name + '</b><p>' + line + '</p></div>');
    setTimeout(function () { d.remove(); }, ms);
    return d;
  };

  /* The Master Chef: a warning first, then the trick itself. Nothing here can be missed or is unfair. */
  V.trickWarn = function (kind) {
    Sound.play('doom');
    this.announce('trick boss', 'boss_happy', TEXT.tricks[kind][0], TEXT.tricks[kind][1], 4200);
  };
  V.trick_ = function (kind) {
    var self = this;
    if (kind === 'ice') { Sound.play('power_freeze'); this.cookers[this.shop.iced.spot].dataset.iced = this.shop.iced.taps; }
    if (kind === 'rush') Sound.play('bell');
    if (kind === 'dark') {
      var dark = el(this.board, 'blackout', 0, 0, 768, 1024);
      Sound.play('shrug');
      setTimeout(function () { dark.remove(); }, 4500);
    }
    if (kind === 'flour') {
      Sound.play('splash');
      for (var i = 0; i < 3; i++) (function (i) {
        var s = el(self.board, 'splat', 40 + i * 240 + Math.random() * 60, 640 + Math.random() * 150, 200, 180);
        s.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); Sound.play('pop'); s.remove(); });
        setTimeout(function () { s.remove(); }, 9000);
      })(i);
    }
    if (kind === 'snatch') {
      this.chefAway();
      this.chefHand = this.target('chef', 'chefhand', 299, 272, 170, 168, pic('boss_happy') + '<b>' + TEXT.shoo + '</b>');
    }
  };
  V.chefAway = function () {
    if (this.chefHand) { this.chefHand.remove(); this.chefHand = null; delete this.targets.chef; }
  };

  /* A rival pops up with their own jingle and something to say. The kitchen carries on behind them. */
  V.rivalSays = function (who, line, mood) {
    var self = this;
    if (this.board.querySelector('.announce.trick')) {   // a warning matters more: say this afterwards
      setTimeout(function () { if (self.board.isConnected) self.rivalSays(who, line, mood); }, 1500);
      return;
    }
    var face = who === 'boss' ? 'boss' : 'rival_' + who;
    this.announce(who, face + (mood || ''), TEXT.rivals[who].name, line, 3200);
    Sound.play('rival_' + who);
  };
  V.paintBattle = function () {
    var shop = this.shop, C = shop.challenge, st = shop.stats, lost = st.missed, gone = st.burnt + st.melted;
    var done = C.item ? Math.min(C.need, st.items[C.item]) : 0, key = done + ' ' + lost + ' ' + gone;
    if (!this.helloAt) this.helloAt = this.clock + 1.2;
    if (this.clock >= this.helloAt && !this.saidHello) { this.saidHello = true; this.rivalSays(C.rival, TEXT.rivals[C.rival].intro); }
    if (C.item && this.clock >= this.helloAt + 3.4) this.tip('battle', true);
    if (this.trialChip.dataset.v === key) return;
    var before = this.trialDone || 0;
    this.trialChip.dataset.v = key;
    this.trialDone = done;
    var face = C.rival === 'boss' ? 'boss' : 'rival_' + C.rival;
    this.trialChip.innerHTML = pic(face) + '<span>' + (C.item ? '<em>' + TEXT.items[C.item] + ' <b>' + done + '/' + C.need + '</b></em><u><i style="width:' + done / C.need * 100 + '%"></i></u>' : '') +
      '<small>' + TEXT.challengeChip + ' ' + lost + '/' + C.allow + ' &middot; ' + TEXT.spoilChip + ' ' + gone + '/' + C.spoil + '</small></span>';
    this.trialChip.classList.toggle('bad', lost > C.allow || gone > C.spoil);
    if (done > before) anim(this.trialChip, 'bump', 260);
    if (!C.item) return;
    if (done >= C.need && before < C.need) { this.rivalSays(C.rival, TEXT.rivals[C.rival].beaten, '_happy'); party(this.fx, 'confetti', 40); }
    else if (done * 2 >= C.need && before * 2 < C.need) this.rivalSays(C.rival, TEXT.rivals[C.rival].half);
  };

  V.paintCoins = function () {
    this.coins.querySelector('b').textContent = (this.opts.baseCoins || 0) + this.shop.stats.moneyIn - (this.held || 0) - Math.max(0, this.flying || 0);
  };
  /* Coins float up to the player's wallet, which counts each one as it lands. */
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

  /* Serving fast, one after another: how close the player is to a chest. */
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

  /* A chest: each tap shakes it, the last one opens it. Its coins and stars fly up into the player's wallet. */
  function chestBox(parent, got, opts) {
    var ready = false, shut = false;
    var taps = root.CONFIG.chest.taps[got.tier], left = taps, opened = false, born = Date.now(), last = 0, idle = null;
    function sprite(name) {                            // the two pictures share one middle, so the box stays put
      var b = root.STAGE['s_' + name], k = 2.15;
      return '<img src="' + root.ART_SRC('s_' + name) + '" alt="" draggable="false" style="left:' + (384 + b[0] * k) + 'px;top:' + (640 + b[1] * k) +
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
      party(fx, 'coin', { light: 24, medium: 40, big: 70, secret: 100 }[got.tier]);
      if (got.item) {
        var a2 = got.item.split('.'), worn = {};
        worn[a2[0]] = a2[1];
        box.classList.add('hasitem');                    // "Secret item!" takes the title's place
        el(box, 'secretgot', 0, 130, 768, 330, '<b>' + TEXT.secretFound + '</b>' + petHtml(worn, 'happy', 'secretpet') + '<span>' + TEXT.pet[a2[1] === 'galaxy' ? a2[0] + 'galaxy' : a2[1]] + '</span>');
        Sound.play('secretReveal');
      }
      if (got.buff) el(box, 'buff', 0, 850, 768, 60, '<span>' + TEXT.visitors[VISITORS.list.filter(function (v) { return v.power === got.buff; })[0].id].power + '</span>');
      pour('coins', pic('coin'), opts.coins, got.coins, { light: 10, medium: 16, big: 24, secret: 30 }[got.tier]);
      if (got.stars) setTimeout(function () { pour('stars', '<b class="bigstar">&#9733;</b>', opts.stars, got.stars, got.stars); }, 500);
      var coinTime = Math.min(got.coins, { light: 10, medium: 16, big: 24, secret: 30 }[got.tier]) * 80 + 640;
      var starTime = got.stars ? 500 + got.stars * 80 + 640 : 0;
      setTimeout(function () {                           // the last coin and star are home
        ready = true;
        if (opts.close && !opts.button) el(box, 'tapclose', 0, 940, 768, 50, TEXT.tapClose);
      }, Math.max(coinTime, starTime) + 150);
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
    box.addEventListener('click', function (e) {
      e.stopPropagation();
      if (ready && !shut && opts.close) { shut = true; Sound.play('pop'); opts.close(); }
    });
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

  /* The shop waits while the player opens it, so nothing burns and nobody leaves. A second chest waits its turn. */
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
    var box, gone = false;
    function finish() {
      if (gone) return;
      gone = true;
        box.remove();
        self.held = 0;
        self.coins.querySelector('b').textContent = coins + got.coins;
        anim(self.coins, 'bump', 260);
        self.frozen = false;
        if (got.buff) (self.buffsWaiting = self.buffsWaiting || []).push(got.buff);
        if (self.chestsWaiting && self.chestsWaiting.length) return self.chest(self.chestsWaiting.shift());
        (self.buffsWaiting || []).splice(0).forEach(function (kind) { self.shop.buff(kind); });   // the clock is running again
        self.handle(self.shop.drain());
    }
    box = chestBox(this.board, got, { coins: coins, stars: stars, why: TEXT.chestWhy[got.src], close: finish, opened: function () {
      setTimeout(finish, got.tier === 'big' || got.tier === 'secret' ? 5200 : 4200);      // or sooner, with a tap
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
    this.float((happy ? '&#10003; ' : '') + '&minus;' + (before - left), 110, 398, 'tally-' + (happy ? 'yay' : 'boo'));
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
          if (e.party) {
            Sound.play('fanfare');
            party(self.fx, 'confetti', 40, TEXT.partyHello);
          }
          var mine = self.shop.slots[e.slot];
          if (mine && !e.soldOut && mine.items.some(function (it) { return it.dish; }) && self.shop.dishName) {
            c.querySelector('.say').textContent = TEXT.dishAsk.replace('{name}', self.shop.dishName);
            c.sayUntil = self.clock + 4;
          }
          c.classList.toggle('rare', !!e.rare);
          if (e.rare && root.SHOW && !self.shop.practice) root.SHOW.entrance(self.fx, e.who, SLOT_X[e.slot], 330);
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
          var tag = c.querySelector('.regular');
          if (tag) tag.remove();
          if (e.regular) el(c, 'regular').innerHTML = '<svg viewBox="0 0 24 22"><path d="' + HEART + '"/></svg>' + e.regular.name + ' <b>' + e.regular.hearts + '</b>';
          if (e.regular && self.opts.regularIntro && !self.newRegular) self.newRegular = { who: e.who, name: e.regular.name, at: self.clock + 1.8 };
          walkIn(c, e.slot, e.who);
          if (e.rare) self.say(e.slot, TEXT.visitors[e.who].hello, 4.5, 1.25);
          // the very first rare friend is introduced, once they have walked in
          if (e.rare && self.opts.intro && !self.shop.practice && !self.newFriend) self.newFriend = { who: e.who, at: self.clock + 1.6 };
          else if (self.compliment && !e.soldOut) {              // someone notices what is new
            self.compliment = false;
            c.querySelector('.say').textContent = TEXT.newThing;
            c.sayUntil = self.clock + 2.6;
          } else if (!e.soldOut && e.temper) self.chat(e.slot, e.temper, e.temper === 'patient' ? 'hi' : 'gasp');   // so the player learns who is who
          else if (!e.soldOut && Math.random() < 0.3) self.chat(e.slot, 'hello', 'hi');
          self.visits = self.visits || {};
          if (self.visits[e.who] && !e.rare) { Sound.play('bark'); self.react('spin', 1.2, 3); }   // hello again!
          self.visits[e.who] = true;
          break;
        case 'chest': self.chest(e); break;
        case 'scoop': Sound.play('plop'); anim(self.plates[e.plate], 'squash', 220); break;
        case 'blendStart': Sound.play('blend'); break;
        case 'blendDone': Sound.play('ding'); anim(self.cups[e.i].box, 'bounce', 700); self.sparkle(self.middle('cup' + e.i)); break;
        case 'stack': Sound.play('stack'); anim(self.plates[e.plate], 'bounce', 700); self.sparkle(self.at.plate[e.plate]); break;
        case 'bounce':
          Sound.play('boing');
          anim(self.targets[e.top], 'wiggle', 400);
          self.float(TEXT.noMatch, self.middle(e.top)[0], 850, 'note');
          good = false;
          break;
        case 'melted': Sound.play('splash'); self.float(TEXT.melted, self.at.plate[e.plate][0], 500, 'note'); good = false; break;
        case 'trickWarn': if (!self.tip('trick_' + e.kind, true)) self.trickWarn(e.kind); else self.pendingWarn = e.kind; good = false; break;
        case 'trick': self.trick_(e.kind); good = false; break;
        case 'crack':
          Sound.play('knock', 1.6);
          anim(self.cookers[e.spot], 'wiggle', 300);
          self.cookers[e.spot].dataset.iced = e.left || '';
          break;
        case 'shoo':
          self.chefAway();
          if (!e.empty) { Sound.play('happy'); self.float(TEXT.shooed, 384, 440, 'combo'); self.react('spin', 1.4, 4); }
          break;
        case 'snatched':
          self.chefAway();
          Sound.play('shrug');
          self.float(TEXT.snatched, self.at.plate[e.plate][0], 500, 'note');
          good = false;
          break;
        case 'topDrink': Sound.play('squirt'); anim(self.cups[e.i].box, 'squash', 220); self.sparkle(self.middle('cup' + e.i), e.top); break;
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
        case 'pour': Sound.play(e.food === 'pancake' || e.food === 'taco' ? 'pour' : 'pour_' + e.food); anim(self.cookers[e.spot], 'squash', 220); break;
        case 'pourStart': Sound.play('pour'); if (self.shop.helping(e.i)) self.dillSays(); break;
        case 'pourStop': if (!e.full) { Sound.play('soft'); good = false; } break;
        case 'spill':
          Sound.play('splash');
          var cup = self.middle('cup' + e.i);
          self.float(TEXT.spill, cup[0] < 384 ? Math.max(90, cup[0]) : Math.min(678, cup[0]), cup[1], 'note');
          self.chat(self.someone(), 'spill', 'gasp', true);
          good = false;
          break;
        case 'stage':
          if (e.stage === 'bubbles') Sound.play('sniff');
          if (e.stage === 'ready') {
            Sound.play(e.food === 'muffin' ? 'muffinUp' : 'ding');
            self.react('perk', 1.6, 2);
            anim(self.cookers[e.spot], 'bounce', 900);
          }
          if (e.stage === 'burnt') {
            self.chat(self.someone(), 'burnt', 'gasp', true);
            Sound.play('smoke');
            self.react('cover', 2.6, 5);
            var smoke = self.middle('cook' + e.spot);
            self.puff(smoke[0], smoke[1]);
          }
          good = false;
          break;
        case 'lid': Sound.play('lid'); anim(self.cookers[e.spot], 'squash', 220); break;
        case 'wiggle': anim(self.cookers[e.spot], 'wiggle', 400); Sound.play('soft'); good = false; break;
        case 'flip':
          Sound.play('flip');
          self.fly('p_' + e.base, self.middle('cook' + e.spot), self.at.plate[e.plate], 'arc', 120);
          self.plates[e.plate].dataset.wait = '1';
          setTimeout(function () { self.plates[e.plate].dataset.wait = ''; anim(self.plates[e.plate], 'squash', 220); self.sparkle(self.at.plate[e.plate]); }, 400);
          break;
        case 'coneDrop':
          self.fly(plateName(self.shop.plates[e.plate]), self.middle('scoop_' + self.shop.plates[e.plate].tops.slice(-1)[0]), self.at.plate[e.plate], 'arc', 120);
          self.plates[e.plate].dataset.wait = '1';
          setTimeout(function () { self.plates[e.plate].dataset.wait = ''; anim(self.plates[e.plate], 'squash', 220); self.sparkle(self.at.plate[e.plate]); }, 400);
          break;
        case 'top': Sound.play('squirt'); anim(self.plates[e.plate], 'squash', 220); self.sparkle(self.at.plate[e.plate], e.top); break;
        case 'select': Sound.play('pop'); break;
        case 'pipeStart': Sound.play('squirt'); break;
        case 'frosted': Sound.play('ding'); anim(self.plates[e.plate], 'squash', 220); self.puffStars.apply(self, self.at.plate[e.plate]); break;
        case 'swap': Sound.play('pop'); anim(self.targets['jug_' + e.side], 'squash', 220); break;
        case 'cupReady': Sound.play('lemon'); self.sparkle(self.middle('cup' + e.i)); good = false; break;
        case 'ranOut':
          Sound.play('soft');
          c.querySelector('.say').textContent = TEXT.soldOut;
          c.sayUntil = self.clock + 3;
          c.classList.add('soldout');
          good = false;
          break;
        case 'soldOut':
          Sound.play('soft');
          self.float(TEXT.soldOut, 384, 500, 'note');
          good = false;
          break;
        case 'bin':
          Sound.play('bin');
          self.chat(self.someone(), 'bin', 'gasp', true);
          var from = typeof e.from === 'number' ? self.at.plate[e.from] : self.middle(e.from);
          self.fly(typeof e.from === 'number' ? 'p_pancake' : e.from.indexOf('cup') === 0 ? (self.shop.kit.truck ? 'k_fill_soda_2' : 'k_fill_juice_2') : 'k_cook_burnt', from, self.at.bin, 'arc', 100);
          if (!self.shop.practice) self.float(pic('coin') + '&minus;' + e.coins, from[0], from[1], 'cost');
          break;
        case 'serve':
          Sound.play('coin');
          var x = SLOT_X[e.slot];
          self.fly(orderPic(e.want), e.from.kind === 'plate' ? self.at.plate[e.from.i] : e.from.kind === 'magic' ? [384, 200] : self.middle('cup' + e.from.i),
            [x, 330], 'arc', 130);
          if (root.SHOW && !self.shop.practice && e.from.kind !== 'magic') root.SHOW.bite(self.fx, pic(orderPic(e.want)), x, 370);
          if (Logic.isMenu(e.want) && root.MENU.big[e.want] && !self.shop.practice) { Sound.play('bigRecipe'); party(self.fx, 'confetti', 44, TEXT.bigNames[root.MENU.big[e.want]]); }
          if (!self.shop.practice) {
            var again = self.clock - (c.floatAt || -9) < 1;
            c.floatAt = self.clock;
            self.float(pic('coin') + '+' + (e.coins + e.tip + e.combo), x, again ? 330 : 260);
          }
          if (e.combo) self.float(TEXT.combo, x, 200, 'combo');
          if (!self.shop.practice) {
            self.earn(e.coins + e.tip + e.combo, [x, 300], Math.min(8, 2 + Math.floor((e.coins + e.tip + e.combo) / 3)));
            if (e.done && !e.partial) {                         // quick serves in a row pop higher and higher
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
        case 'cookerEmpty':
          if (self.shop.mixes().length > 1 && !self.shop.practice && self.clock > (self.tipAt || 0)) {
            self.float(TEXT.holdTip, 384, 500, 'note');
            self.tipAt = self.clock + 20;
          }
          // falls through
        case 'needPlate':
        case 'cookersBusy':
        case 'cupsFull':
        case 'cupEmpty':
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

  var SPARK = { cream: '#fff7ea', berry: '#ff4d6d', blue: '#5b6fe0', choc: '#a5662f', banana: '#ffe063', sprinkle: '#ff8fd0', vanilla: '#ffe9a8', pinkice: '#ff9fbe', beans: '#a5533b', lettuce: '#7ecb4a', tomato: '#ff5a4a', cheese: '#ffc93c' };
  /* Mr. Dill has something to say about the work: a line now and then, never twice running, in his own low voice. */
  V.dillSays = function () {
    if (this.dillQuiet > this.clock) return;
    this.dillQuiet = this.clock + 16;
    var lines = TEXT.helper.says;
    this.dillLine = this.dillLine === undefined ? 0 : (this.dillLine + 1) % lines.length;
    var line = lines[this.dillLine], bubble = el(this.fx, 'dillsay', 8, 366, 330, 62);
    bubble.textContent = line;
    Sound.play('hmm', 0.62);
    Sound.chat(line, 0.35);
    setTimeout(function () { bubble.remove(); }, 2600);
  };

  V.paintDeco = function () {
    var shop = this.shop, at = shop.decorating(), on = at >= 0, self = this;
    if (on !== this.deco.on) {
      this.deco.on = on;
      this.deco.parts.forEach(function (n) { n.style.display = on ? '' : 'none'; });
      Object.keys(this.at.ing).forEach(function (id) { if (self.targets[id]) self.targets[id].style.display = on ? 'none' : ''; });
    }
    if (!on) return;
    var frosted = shop.plates[at].base === 'cupcake', f = shop.piping;
    ['fpink', 'fblue', 'fyellow'].forEach(function (c) {
      var t = self.targets['frost_' + c], mine = f && f.color === c;
      t.classList.toggle('dim', frosted);
      t.classList.toggle('held', !!(mine && f.on));
      t.firstChild.style.height = (mine ? Math.round(f.fill * 100) : 0) + '%';
    });
    ['cherry', 'star', 'candle'].forEach(function (c) { self.targets['deco_' + c].classList.toggle('dim', !frosted); });
  };

  V.sparkle = function (at, top) {
    var bits = '';
    for (var i = 0; i < 7; i++) bits += '<i style="--a:' + Math.round(i * 51 + Math.random() * 30) + 'deg;background:' + (SPARK[top] && top !== 'sprinkle' ? SPARK[top] : BRIGHT[i % BRIGHT.length]) + '"></i>';
    var d = el(this.fx, 'burst', at[0] - 2, at[1] - 8, 4, 4, bits);
    setTimeout(function () { d.remove(); }, 650);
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
    if (this.pendingWarn) { this.trickWarn(this.pendingWarn); this.pendingWarn = null; }
    this.clock += dt;
    if (shop.kit.trip === 'beach') this.cookers.forEach(function (c, i) { c.classList.toggle('canturn', root.TRIPS.canTurn(shop, i)); });
    this.idle += dt;
    this.quiet += dt;
    shop.tick(dt);
    this.handle(shop.drain());
    if (this.newFriend && this.opts.intro && !this.frozen && this.clock >= this.newFriend.at) {
      var friend = this.opts.intro;
      this.opts.intro = null;                            // once is enough
      return this.meet(friend, this.newFriend.who);
    }
    if (this.newRegular && this.opts.regularIntro && !this.frozen && this.clock >= this.newRegular.at) {
      var usual = this.opts.regularIntro, them = this.newRegular;
      this.opts.regularIntro = null;
      return this.meet(usual, them);
    }
    // the first time something has run out, say what the crossed picture means
    if (this.opts.outIntro && !this.frozen && !shop.practice) {
      var gone = shop.slots.some(function (c) { return c && (c.soldOut || c.items.some(function (it) { return it.out; })); });
      if (!gone) this.outAt = null;
      else if (this.outAt == null) this.outAt = this.clock + 1.5;
      else if (this.clock >= this.outAt) {
        var out = this.opts.outIntro;
        this.opts.outIntro = null;
        return this.meet(out);
      }
    }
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
      var key = c.items.map(function (it) { return it.want + (it.done ? '!' : it.out ? '?' : ''); }).join();
      var wants = node.querySelector('.wants');
      // a party's long list shows the next three, and how many are left
      var todo = c.party ? c.items.filter(function (it) { return !it.done; }) : c.items, shown = c.party ? todo.slice(0, 3) : todo;
      node.classList.toggle('host', !!c.party);
      wants.classList.toggle('three', shown.length > 2);
      if (wants.dataset.k !== key) {
        wants.dataset.k = key;
        wants.innerHTML = shown.map(function (it) {
          return '<span class="want' + (it.done ? ' done' : it.out ? ' out' : '') + (it.dish ? ' dish' : '') + '">' + orderHtml(it.want) +
            (it.out && !it.done ? '<b class="sign">' + TEXT.soldSign + '</b>' : '') + (it.dish ? '<b class="dishtag">\u2605</b>' : '') + '</span>';
        }).join('') + (c.party ? '<b class="more">' + TEXT.partyLeft.replace('{n}', todo.length) + '</b>' : '');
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

    var worst = null, rank = { raw: 1, bubbles: 2, golden: 3, dark: 4, burnt: 0.5 };
    this.cookers.forEach(function (node, i) {
      var stage = shop.stageOf(i), c = shop.cookers[i], key = c ? c.food + ':' + stage : '';
      var as = stage === 'cooking' ? 'bubbles' : stage === 'ready' ? 'golden' : stage === 'open' ? null : stage;
      if (as && (!worst || rank[as] > rank[worst])) worst = as;
      if (node.dataset.k === key) return;
      node.dataset.k = key;
      node.dataset.stage = stage || '';
      node.dataset.food = c ? c.food : '';
      setPiece(node.body, c ? 'k_cook_' + COOKING[c.food][stage] : 'k_cook_empty');
    });
    Sound.sizzle(worst);

    if (!shop.practice && this.opts.tips) {
      if (shop.stats.melted) this.tip('melt', true);
      if (shop.stats.burnt) this.tip('burnt', true);
      if (shop.slots.some(function (c) { return c && c.who === 'unicorn'; })) this.tip('unicorn', true);
      if (this.streakChip && this.streakChip.classList.contains('on')) this.tip('streak', true);
      if (this.frozen) return;
    }
    // plates, cups, what is picked up
    shop.plates.forEach(function (p, i) {
      var node = self.plates[i], on = p && !node.dataset.wait;
      node.classList.toggle('full', !!on);
      setPiece(node.food, on ? plateName(p) : 'k_plate');
      node.classList.toggle('held', !!(shop.holding('plate') && shop.hand.i === i));
    });
    if (this.deco) this.paintDeco();
    var mix = shop.holding('mix') ? shop.hand.food : '';               // show where it can go
    ['pancake', 'waffle', 'muffin', 'taco'].forEach(function (f) { var t = self.targets[f + 'mix']; if (t) t.classList.toggle('held', mix === f); });
    this.cookers.forEach(function (node, i) { node.classList.toggle('open', !!mix && !shop.stageOf(i)); });
    var pouringKinds = {};
    this.cups.forEach(function (d, i) {
      var c = shop.cups[i], pouring = !!shop.pouring[i], full = shop.isFull(i), name = shop.kit.truck ? 'k_fill_soda_0' : 'k_fill_empty';
      if (pouring) pouringKinds[c.kind] = true;
      var liquid = c && (c.kind === 'lemon' ? 'juice' : c.kind);
      if (c && c.blend) name = 'k_blend_' + (BLEND[c.tops[0]] || 'berry') + '_' + (Math.floor(self.clock * 8) % 2);
      else if (c && (c.tops.length || (full && c.kind !== 'milk'))) name = orderPic(shop.cupKey(i));
      else if (c) name = 'k_fill_' + liquid + '_' + (c.fill >= root.CONFIG.pour.good ? 3 : c.fill >= 0.4 ? 2 : 1);
      setPiece(d.glass, name);
      d.box.classList.toggle('pouring', pouring);
      d.box.classList.toggle('blending', !!(c && c.blend));
      d.box.classList.toggle('ready', full && !(c.kind === 'milk' && !c.tops.length));
      d.box.classList.toggle('fruit', !!(full && c.kind === 'milk' && !c.tops.length));
      d.box.classList.toggle('held', !!(shop.holding('cup') && shop.hand.i === i));
      pourStep(d, pouring, c, self.clock);
      if (d.glow) d.glow.classList.toggle('on', shop.helping(i));
    });
    if (shop.kit.truck) ['soda', 'lemonade'].forEach(function (k) { var t = self.targets['jug_' + k]; if (t) t.style.display = shop.side === k ? '' : 'none'; });
    ['lemon', 'cocoa', 'milk', 'soda', 'lemonade'].forEach(function (k) { var t = self.targets['jug_' + k]; if (t) t.classList.toggle('pouring', !!pouringKinds[k]); });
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

    if (shop.trip && !shop.practice && !this.toldGoal && this.clock >= 1.2) {          // what today's stamp takes
      this.toldGoal = true;
      var words = shop.trip === 'truck' ? root.TEXT.truck : root.TEXT.trips[shop.trip];
      this.announce('goal', shop.trip === 'beach' ? 'crab' : shop.trip === 'night' ? 'chefpanda' : 'truck', words.stampTitle, words.stampGoal.replace('{n}', shop.plan.length - shop.stampLimit), 4200);
    }
    if (this.goalChip && !this.toldGoal && this.clock >= 1.2) {          // said out loud as the day starts
      this.toldGoal = true;
      this.announce('goal', GOAL_ART[shop.goal.kind], TEXT.goalTitle + ': ' + TEXT.goalWin, TEXT.goals[shop.goal.kind].replace('{n}', shop.goal.need), 4200);
    }
    if (this.goalChip) {
      var g = shop.goal, got = shop.goalChest ? g.need : Math.min(g.need, root.Career.progress(g, shop)), done = got >= g.need;
      if (done && !shop.goalChest) { shop.goalChest = true; shop.openChest('goal'); }      // the prize, straight away
      if (this.goalChip.dataset.v !== got + '') {
        this.goalChip.dataset.v = got;
        this.goalChip.innerHTML = pic('s_chest_light', 'box') + pic(GOAL_ART[g.kind], 'what') + '<span><em>' + TEXT.goalShort[g.kind] + '</em><u><i style="width:' + got / g.need * 100 +
          '%"></i></u></span><b>' + got + '/' + g.need + '</b>';
        if (got > (this.goalHad || 0) && !done) {                      // every step counts, and says so
          anim(this.goalChip, 'bump', 500);
          Sound.play('sticker');
          this.float(got + ' / ' + g.need, 660, 420, 'note');
        }
        this.goalHad = got;
        this.goalChip.classList.toggle('done', done);
        if (done && g.kind !== 'noburn' && !this.cheered) {
          this.cheered = true;
          Sound.play('goal');
          party(this.fx, 'confetti', 40, TEXT.goalDone);
        }
      }
    }

    if (this.trialChip) this.paintBattle();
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
    var soft = !want && !shop.closed && this.idle > 4 ? shop.hint() : null;
    var glow = soft && this.targets[soft];
    if (glow !== this.glowing) {
      if (this.glowing) this.glowing.classList.remove('glow');
      if (glow) glow.classList.add('glow');
      this.glowing = glow;
    }
    var t = want && this.targets[want.replace('stop:', '')];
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
  root.UI = { chestBox: chestBox, flyHome: flyHome, party: party, el: el, pic: pic, anim: anim, petHtml: petHtml, orderPic: orderPic, lights: lights, room: room };
})(this);
