/* Screens, saving and the flow from one day to the next. */
(function (root) {
  'use strict';
  var TEXT = root.TEXT, CONFIG = root.CONFIG, Logic = root.Logic, Career = root.Career, Sound = root.Sound, ShopView = root.ShopView, VISITORS = root.VISITORS;
  var el = root.UI.el, pic = root.UI.pic, petHtml = root.UI.petHtml;
  var KEY = 'cookingcity.save';
  var COLORS = ['#e4574f', '#f08c2e', '#3f9a5a', '#2f8fb0', '#7b5cc0', '#e0589a'];
  var stage = document.getElementById('stage');
  var params = new URLSearchParams(location.search);

  /* ---------- saving ---------- */
  function load() {
    try { return Career.migrate(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return Career.fresh(); }
  }
  var save = load();
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private browsing */ }
  }

  /* ---------- layout ---------- */
  function fit() {
    var probe = document.getElementById('safe').getBoundingClientRect();
    var s = Math.min(probe.width / 768, probe.height / 1024);
    stage.style.transform = 'translate(' + (probe.left + (probe.width - 768 * s) / 2) + 'px,' +
      (probe.top + (probe.height - 1024 * s) / 2) + 'px) scale(' + s + ')';
  }
  addEventListener('resize', fit);
  addEventListener('orientationchange', function () { setTimeout(fit, 200); });

  /* ---------- the running day ---------- */
  var day = null, view = null, paused = false, last = 0;
  var newThing = '';                                   // the latest purchase, for customers and Mr. Banker

  function frame(now) {
    var dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now;
    if (view && !paused) view.update(dt);
    requestAnimationFrame(frame);
  }
  // let tests run the clock without waiting for real time
  function advance(seconds) {
    for (var t = 0; t < seconds; t += 0.1) if (view && !paused) view.update(0.1);
  }

  /* ---------- screens ---------- */
  var screen = null, shownAt = 0;
  function clear() { if (screen) screen.remove(); screen = null; }
  function show(cls, html) {
    clear();
    screen = el(stage, 'screen ' + cls);
    shownAt = Date.now();
    screen.innerHTML = html;
    return screen;
  }
  function on(sel, fn) {
    Array.prototype.forEach.call(screen.querySelectorAll(sel), function (n) {
      n.addEventListener('click', function (e) { e.stopPropagation();
        // a second tap meant for the last screen must not skip a new card
        if (screen.classList.contains('card') && Date.now() - shownAt < 450) return;
        if ((n.hasAttribute('data-buy') || n.hasAttribute('data-get')) && Date.now() - shownAt < 450) return;
        Sound.play('pop'); fn(n, e); });
    });
  }
  function themed(spot) { var t = save.use[spot]; return t && t !== 'cozy' ? '_' + t : ''; }
  function backdrop() { return '<div class="backdrop">' + pic('bg_wall' + themed('wall'), 'wall') + pic('counter' + themed('counter'), 'front') + '</div>'; }
  var SPEAKER = '<button class="speak" data-say><svg viewBox="0 0 76 76"><path d="M18 30h10l14-12v40L28 46H18z"/><path class="ln" d="M50 29q7 9 0 18M57 23q12 15 0 30"/></svg></button>';
  function icon(body, cls) { return '<svg viewBox="0 0 40 40" class="ico ' + (cls || '') + '">' + body + '</svg>'; }
  var GO = icon('<path d="M11 7l22 13-22 13z"/>');
  var BACK = icon('<path d="M29 7L7 20l22 13z"/>');
  var CHECK = icon('<path class="ln" d="M8 21l8 9 17-19"/>');
  var AGAIN = icon('<path class="ln" d="M31 14a13 13 0 1 0 2 9M32 6v9h-9"/>');
  var COPY = icon('<path class="ln" d="M15 13h17v21H15zM9 27V6h17"/>');
  var TRASH = icon('<path class="ln" d="M8 11h24M16 11V6h8v5M12 11l2 23h12l2-23"/>');
  var BAG = icon('<path class="ln" d="M8 14h24l-2 21H10zM14 17V11a6 6 0 0 1 12 0v6"/>');
  var BRUSH = icon('<path d="M24 4l12 12-13 11-10-10z"/><path d="M11 20l9 9c-2 8-9 8-16 7 4-4 1-11 7-16z"/>');
  var BASKET = icon('<path class="ln" d="M5 16h30l-4 19H9zM12 16l6-11M28 16L22 5"/>');
  var MINUS = icon('<path class="ln" d="M9 20h22"/>');
  var PLUS = icon('<path class="ln" d="M9 20h22M20 9v22"/>');
  var JAR = '<svg viewBox="0 0 60 60" class="jar"><path d="M16 14h28v6l5 7v25q0 5-5 5H16q-5 0-5-5V27l5-7z"/><circle cx="30" cy="40" r="10"/></svg>';
  var HEART = '<svg viewBox="0 0 24 22" class="love"><path d="M12 21C4 15 1 11 1 6.8 1 3.5 3.6 1 6.6 1 9 1 11 2.5 12 4.5 13 2.5 15 1 17.4 1 20.4 1 23 3.5 23 6.8 23 11 20 15 12 21Z"/></svg>';
  var STAR = '<svg class="star" viewBox="0 0 36 36"><path d="M18 2l4.7 10 11 1.3-8 7.6 2.1 11L18 26.4 8.2 31.9l2.1-11-8-7.6 11-1.3z"/></svg>';
  var SUNS = {
    sunny: '<svg class="sky" viewBox="0 0 120 120" style="color:#ffb41f"><circle cx="60" cy="60" r="26"/><path class="ln" d="M60 8v16M60 96v16M8 60h16M96 60h16M23 23l12 12M85 85l12 12M97 23L85 35M35 85L23 97"/></svg>',
    hot: '<svg class="sky" viewBox="0 0 120 120" style="color:#f2661f"><circle cx="60" cy="60" r="36"/><path class="ln" d="M60 4v10M60 106v10M4 60h10M106 60h10M20 20l8 8M92 92l8 8M100 20l-8 8M28 92l-8 8"/><path d="M44 54h12v8H44zM64 54h12v8H64z" fill="#fff"/></svg>',
    trip: '<svg class="sky" viewBox="0 0 120 120" style="color:#f4bb35"><rect x="10" y="30" width="100" height="58" rx="14"/><path d="M22 42h18v18H22zM48 42h18v18H48zM74 42h24v18H74z" fill="#bfe6fa"/><circle cx="34" cy="90" r="12" fill="#5c3018"/><circle cx="86" cy="90" r="12" fill="#5c3018"/></svg>',
    chilly: '<svg class="sky" viewBox="0 0 120 120" style="color:#4a8fd4"><path class="ln" d="M60 10v100M17 35l86 50M103 35L17 85M46 16l14 14 14-14M46 104l14-14 14 14"/></svg>'
  };
  SUNS.rain = '<svg class="sky" viewBox="0 0 120 120" style="color:#4a8fd4"><path d="M32 62a22 22 0 0 1 2-44 28 28 0 0 1 52 6 19 19 0 0 1 0 38z"/><path class="ln" d="M40 76l-6 18M64 76l-6 18M88 76l-6 18"/></svg>';
  SUNS.fun = '<svg class="sky" viewBox="0 0 120 120" style="color:#ffb41f"><path d="M60 8l15 33 36 4-27 24 8 36-32-18-32 18 8-36L9 45l36-4z"/></svg>';
  function coinsPill(cls) { return '<div class="pill ' + (cls || '') + '">' + pic('coin') + '<b>' + save.coins + '</b></div>'; }
  function levelPill() {
    var n = Career.levelOf(CONFIG, save), L = CONFIG.levels, lo = L[n - 1], hi = L[n] || lo + 100;
    return '<div class="pill">' + STAR + '<div class="bar"><i style="width:' + Math.min(100, (save.stars - lo) / (hi - lo) * 100) +
      '%"></i></div><span class="lv">' + TEXT.levelWord + ' ' + n + '</span></div>';
  }

  function installNeeded() {
    if (params.has('guide')) return true;
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    return ios && !standalone && !params.has('test');
  }

  function guide() {
    show('guide', backdrop() + '<div class="sheet"><img class="appicon" src="icons/apple-touch-icon.png" alt="">' +
      '<h1>' + TEXT.guideTitle + '</h1>' +
      '<div class="step"><svg viewBox="0 0 60 60"><path class="ln" d="M20 24h-7v28h34V24h-7M30 38V8M20 17L30 7l10 10"/></svg><p>' + TEXT.guideShare + '</p></div>' +
      '<div class="step"><svg viewBox="0 0 60 60"><rect class="ln" x="9" y="9" width="42" height="42" rx="10"/><path class="ln" d="M30 19v22M19 30h22"/></svg><p>' + TEXT.guideAdd + '</p></div>' +
      '<div class="step"><svg viewBox="0 0 60 60"><path class="ln" d="M12 31l12 13 24-28"/></svg><p>' + TEXT.guideDone + '</p></div>' +
      '<button class="plain" data-here>' + GO + TEXT.guideHere + '</button></div>');
    on('[data-here]', title);
  }

  function title() {
    stopDay();
    var s = show('title', backdrop() + pic('logo', 'logo') + petHtml(save.pet.wear, 'happy', 'bigrosy') +
      '<button class="big" data-play>' + GO + TEXT.play + '</button>' +
      '<button class="grown" data-grown><i></i><span>' + TEXT.grownUp + '</span></button>');
    on('[data-play]', function () {
      Sound.unlock();
      Sound.room(true);
      if (save.named) hub(); else naming();
    });
    var g = s.querySelector('[data-grown]'), timer = null;
    g.addEventListener('pointerdown', function () { g.classList.add('holding'); timer = setTimeout(grownUps, 3000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      g.addEventListener(ev, function () { clearTimeout(timer); g.classList.remove('holding'); });
    });
  }

  function naming() {
    var s = show('naming', backdrop() + '<div class="sheet"><h1>' + TEXT.nameShop + '</h1>' +
      '<input maxlength="16" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + TEXT.nameDefault + '">' +
      '<h2>' + TEXT.pickColor + '</h2><div class="swatches">' +
      COLORS.map(function (c) { return '<button style="background:' + c + '" data-c="' + c + '"></button>'; }).join('') +
      '</div><button class="big" data-go>' + CHECK + TEXT.openDoors + '</button></div>');
    var input = s.querySelector('input');
    input.value = save.name;
    function mark() {
      Array.prototype.forEach.call(s.querySelectorAll('[data-c]'), function (b) { b.classList.toggle('on', b.dataset.c === save.color); });
    }
    mark();
    on('[data-c]', function (b) { save.color = b.dataset.c; mark(); });
    on('[data-go]', function () {
      save.name = input.value.trim();
      save.named = true;
      input.blur();
      paint();
      store();
      hub();
    });
  }

  function paint() {
    document.documentElement.style.setProperty('--shop', save.color);
    Sound.setMuted(save.muted);
  }

  /* ---------- her room, as it looks right now ---------- */
  function room(look) {
    var up = save.up, html = '', wear = save.pet.wear;
    function put(name, x, top, w, h, cls) {
      html += '<div class="thing ' + (cls || '') + '" style="left:' + x + 'px;top:' + top + 'px;width:' + w + 'px;height:' + h + 'px">' + pic(name) + '</div>';
    }
    function theme(spot) { var t = look.use[spot]; return t && t !== 'cozy' ? t : ''; }
    html += '<div class="backdrop">' + pic('bg_wall' + (theme('wall') ? '_' + theme('wall') : ''), 'wall') +
      pic('counter' + (theme('counter') ? '_' + theme('counter') : ''), 'front') + '</div>';
    if (theme('lights')) html += '<div class="thing" style="left:0;top:96px">' + root.UI.lights(theme('lights')) + '</div>';
    // every piece has its own patch of floor or wall, so nothing sits through anything else
    if (theme('art')) put('art_' + theme('art'), 16, 236, 128, 104);
    if (up.seat) put('seat', 0, 340, 176, 120);
    if (up.fridge) put('fridge', 640, 236, 116, 206);
    if (up.sofa) put('sofa', 506, 452, 250, 154);
    if (up.music) put('radio', 148, 452, 112, 96);
    if (up.aquarium) put('aquarium', 496, 334, 146, 116);
    if (up.jukebox) put('jukebox', 176, 318, 102, 132);
    if (up.balloons) put('balloons', 500, 240, 100, 150);
    if (up.tipjar) put('tipjar', 690, 590, 64, 80);
    if (up.register) put('register', 30, 630, 108, 84);
    if (up.clover) put('clover', 632, 596, 60, 74);
    if (theme('plant')) put('plant_' + theme('plant'), 12, 448, 122, 178);
    if (up.warm) put('warmer', 128, 582, 100, 86);
    if (wear.bed === 'bed3') put('bed3', 214, 378, 320, 308);
    else if (wear.bed === 'bed7' || wear.bed === 'bed8') put(wear.bed, 214, 440, 320, 260);
    else put(wear.bed || 'cushion', 234, 584, 280, 108);
    html += '<div class="thing petter" style="left:272px;top:' + (wear.bed === 'bed3' ? 446 : 416) + 'px;width:204px;height:228px">' + petHtml(wear) + '</div>';
    Career.petList(save, 'toy').forEach(function (k, i) { put('toy_' + k, 540 + i * 74, 618, 72, 64); });
    return html;
  }
  function pet() {
    var p = screen.querySelector('.petter');
    if (p) p.addEventListener('click', function () {
      Sound.play('bark');
      var moves = ['squash', 'spin'].concat(Career.petList(save, 'trick'));
      root.UI.anim(p, moves[Math.floor(Math.random() * moves.length)], 900);
    });
  }

  /* A pointing hand that shows what to try on a screen. */
  function coach(sel) {
    var node = screen && screen.querySelector(sel);
    if (!node) return;
    var s = stage.getBoundingClientRect(), r = node.getBoundingClientRect(), k = 768 / s.width;
    var hand = el(screen, 'hand coach', Math.min(678, (r.left - s.left + r.width / 2) * k - 32), Math.min(914, (r.top - s.top + r.height * 0.55) * k), 90, 110, ShopView.HAND);
    hand.style.display = 'block';
    screen.addEventListener('pointerdown', function () { hand.remove(); }, { once: true, capture: true });
  }

  /* ---------- between days ---------- */
  function hub() {
    stopDay();
    Career.welcome(CONFIG, save);
    var gave = Career.neighbor(CONFIG, save);
    if (gave) bought = { day: save.day };
    if (gave) store();
    var C = CONFIG;
    // one new idea at a time, each the first time it appears
    if (Career.on(C, save, 'shop') && !save.seen.shop) return card('shop', function () { seen('shop'); shop('kitchen', true); });
    if (Career.on(C, save, 'decorate') && !save.seen.decor) return card('decor', function () { seen('decor'); decorate(true); });
    if (Career.on(C, save, 'supplies') && !save.seen.supplies) return card('supplies', function () { seen('supplies'); supplies(true); });
    var news = Career.hint(C, save);
    if (news !== 'sunny' && !save.seen.hints) return card('hints', function () { seen('hints'); hub(); });

    if (Career.on(C, save, 'goals') && !save.seen.goals) return card('goals', function () { seen('goals'); hub(); });
    if (save.day >= C.visitors.first.day && !save.seen.stickers) return card('stickers', function () { seen('stickers'); hub(); });

    var stocked = Career.on(C, save, 'supplies');
    var t = Career.today(C, save);
    var headline = t.special ? TEXT.specials[t.special][0] : TEXT.dayWord + ' ' + save.day;
    var story = t.special ? TEXT.specials[t.special][1] : TEXT.hints[news];
    Sound.pickSong(save.day);
    var buttons = (Career.on(C, save, 'shop') ? '<button class="tile" data-shop>' + BAG + '<span>' + TEXT.shop + '</span></button>' : '') +
      (Career.on(C, save, 'decorate') ? '<button class="tile" data-deco>' + BRUSH + '<span>' + TEXT.decorate + '</span></button>' : '') +
      (stocked ? '<button class="tile" data-food>' + BASKET + '<span>' + TEXT.buyFood + '</span></button>' : '');
    var s = show('hub', room(save) +
      '<div class="news' + (t.special ? ' special' : '') + '">' + SUNS[t.special === 'rain' ? 'rain' : t.special ? 'fun' : news] + '<div><h1>' + headline + '</h1><p>' + story + '</p>' +
      (t.goal ? '<p class="goaltext">&#9733; ' + TEXT.goals[t.goal.kind].replace('{n}', t.goal.need) + ' <span>' + pic('coin') + t.goal.reward + '</span></p>' : '') +
      (gave ? '<p class="small">' + TEXT.neighbor + '</p>' : '') + '</div></div>' +
      '<div class="hubpills">' + coinsPill() + levelPill() + (save.seen.stickers ? '<button class="helpdot sticker" data-stickers>&#9733;</button>' : '') + '<button class="helpdot" data-book>?</button></div>' +
      '<div class="dock"><div class="tiles">' + buttons + '</div><button class="big" data-open>' + GO + TEXT.open + '</button></div>');
    pet();
    on('[data-shop]', function () { shop('kitchen'); });
    on('[data-deco]', function () { decorate(); });
    on('[data-food]', function () { supplies(); });
    on('[data-book]', function () { book(hub); });
    on('[data-stickers]', function () { seen('book'); stickers(); });
    if (save.seen.stickers && !save.seen.book && Object.keys(save.met).length) coach('[data-stickers]');     // her first sticker is in there
    if (t.special) root.UI.party(screen, 'confetti', 36, headline);
    on('[data-open]', function () {
      if (stocked && !(save.stock.batter > 0) && save.coins >= Career.packCost(C, 'batter')) {
        s.querySelector('.news p').textContent = TEXT.needBatter;
        coach('[data-food]');
        return;
      }
      teach(startDay);
    });
  }
  function seen(key) { save.seen[key] = true; store(); }

  /* ---------- the sticker book of rare friends ---------- */
  function stickers() {
    var all = VISITORS.all, met = all.filter(function (id) { return save.met[id]; }).length;
    show('book stickers', backdrop() + '<div class="sheet top"><h1>' + TEXT.stickers + '</h1><p>' + TEXT.stickerCount.replace('{n}', met).replace('{all}', all.length) + '</p><div class="grid">' +
      all.map(function (id) {
        var got = !!save.met[id];
        return '<button class="friend' + (got ? '' : ' hidden') + '" data-friend="' + id + '">' + pic(got ? id + '_happy' : id) + '<span>' + (got ? TEXT.visitors[id].name : TEXT.secret) + '</span></button>';
      }).join('') + '</div><p class="about"></p><button class="big" data-done>' + CHECK + TEXT.close + '</button></div>');
    on('[data-friend]', function (b) {
      var id = b.dataset.friend, got = !!save.met[id];
      screen.querySelector('.about').textContent = got ? TEXT.visitors[id].power : TEXT.secret;
      if (got) { Sound.play(id === 'unicorn' ? 'magic' : 'v_' + id); root.UI.anim(b, 'jump', 800); }
    });
    on('[data-done]', hub);
  }

  /* ---------- buying food ---------- */
  var bought = {}, cart = null;
  function supplies(teaching, keep) {
    if (!keep) cart = null;
    if (teaching || !bought.day || bought.day !== save.day) bought = { day: save.day };
    var count = Career.shop(CONFIG, save).plan.length;
    var rows = Career.sells(CONFIG, save).map(function (k) {
      var cost = Career.packCost(CONFIG, k);
      var art = 's_' + { lemon: 'jar_lemon', cocoa: 'jar_cocoa' }[k] || '';
      if (art === 's_') art = 's_' + k;
      art = k === 'lemon' ? 's_jar_lemon' : k === 'cocoa' ? 's_jar_cocoa' : 's_' + k;
      var picked = cart ? (cart[k] || 0) : 0;
      return '<div class="supply">' + pic(art) + '<div class="name"><b>' + TEXT.foods[k] + '</b><span>' + TEXT.have.replace('{n}', save.stock[k] || 0) +
        '</span>' + (CONFIG.spoils[k] ? '<em>' + TEXT.fruit + '</em>' : '') + '</div>' +
        (cart ? '<b class="picked' + (picked ? '' : ' zero') + '">+' + picked * CONFIG.pack + '</b>' : '') +
        '<button class="turn" data-less="' + k + '"' + ((cart ? picked : bought[k]) > 0 ? '' : ' disabled') + '>' + MINUS + '</button>' +
        '<button class="buy" data-more="' + k + '"' + (save.coins - cartCost() >= cost ? '' : ' disabled') + '>+' + CONFIG.pack + '<small>' + pic('coin') + cost + '</small></button></div>';
    }).join('');
    show('supplies', backdrop() + '<div class="sheet top' + (Career.sells(CONFIG, save).length > 5 ? ' many' : '') + '"><div class="row head"><h1>' + TEXT.buyFood + '</h1>' + coinsPill() + '</div>' +
      '<p>' + (cart ? (cartCost() ? TEXT.pickNote : TEXT.pickEnough) : TEXT.customers.replace('{n}', count)) + '</p>' + rows +
      '<div class="row act">' + (cart ? '<button class="big gold" data-commit' + (cartCost() ? '' : ' disabled') + '>' + TEXT.buyThese + ' ' + pic('coin') + cartCost() + '</button>' +
        '<button class="plain" data-clear>' + TEXT.startOver + '</button>'
        : '<button class="big gold" data-pickme>&#10024; ' + TEXT.pickForMe + '</button><button class="big" data-done>' + CHECK + TEXT.close + '</button>') + '</div></div>');
    on('[data-more]', function (b) {
      var k = b.dataset.more;
      if (cart) { if (save.coins - cartCost() >= Career.packCost(CONFIG, k)) { cart[k] = (cart[k] || 0) + 1; supplies(false, true); } return; }
      if (Career.buy(CONFIG, save, k)) { bought[k] = (bought[k] || 0) + 1; store(); Sound.play('coin'); supplies(); }
    });
    on('[data-less]', function (b) {
      var k = b.dataset.less;
      if (cart) { if (cart[k] > 0) cart[k]--; supplies(false, true); return; }
      if (Career.putBack(CONFIG, save, k, bought)) { store(); supplies(); }
    });
    on('[data-pickme]', function () { cart = Career.suggest(CONFIG, save); Sound.play('sticker'); supplies(false, true); });
    on('[data-clear]', function () { supplies(); });
    on('[data-commit]', function () {
      Object.keys(cart).forEach(function (k) {
        for (var i = 0; i < cart[k]; i++) if (Career.buy(CONFIG, save, k)) bought[k] = (bought[k] || 0) + 1;
      });
      store();
      Sound.play('coin');
      supplies();
      root.UI.party(screen, 'confetti', 24);
    });
    on('[data-done]', hub);
    if (teaching) coach('[data-more="batter"]');
  }

  function cartCost() {
    return cart ? Object.keys(cart).reduce(function (s, k) { return s + cart[k] * Career.packCost(CONFIG, k); }, 0) : 0;
  }

  /* ---------- the upgrade shop ---------- */
  function thingPic(it) {
    return { spot: 's_pan', irons: 's_iron_open', taps: 's_jar_lemon', plates: 's_plate', fast: 'clock', iron: 's_iron_closed', jug: 's_jar_lemon', warm: 'warmer', fridge: 'fridge', sofa: 'sofa', seat: 'seat', music: 'radio',
      cocoa: 's_jar_cocoa', tipjar: 'tipjar', balloons: 'balloons', register: 'register', clover: 'clover', jukebox: 'jukebox', aquarium: 'aquarium' }[it.key];
  }
  function pips(it) {
    if (it.max < 2) return '';
    var n = it.done ? it.max : it.have + 1, html = '';
    for (var i = 0; i < it.max; i++) html += '<i class="' + (i < it.have ? 'got' : i === it.have ? 'next' : '') + '"></i>';
    return '<span class="steps">' + html + '<em>' + TEXT.steps[n - 1] + '</em></span>';
  }
  function itemCard(it) {
    return '<div class="item' + (it.done ? ' done' : '') + '" data-item="' + it.id + '">' + pic(thingPic(it)) +
      '<div class="name"><b>' + TEXT.things[it.key] + '</b><span>' + TEXT.does[it.key] + '</span>' + pips(it) + '</div><div class="side">' +
      (it.done ? '<div class="got">' + CHECK + TEXT.owned + '</div>'
        : '<button class="buy' + (save.coins >= it.price ? '' : ' short') + '" data-buy="' + it.id + '">' + TEXT.buy + '<small>' + pic('coin') + it.price + '</small></button>' +
          '<button class="pin' + (save.pin === it.id ? ' on' : '') + '" data-pin="' + it.id + '">' + JAR + '<span>' + TEXT.saveFor + '</span></button>') +
      '</div></div>';
  }
  function goalBar() {
    var g = Career.goal(CONFIG, save);
    if (!g) return '';
    return '<div class="goal">' + JAR + '<div><span>' + TEXT.savingFor + ' ' + (TEXT.things[g.key] || TEXT.pet[g.key]) + '</span><div class="bar wide"><i style="width:' +
      Math.min(100, save.coins / g.price * 100) + '%"></i></div></div><b>' + Math.min(save.coins, g.price) + ' / ' + g.price + '</b></div>';
  }
  function shopHead(tab) {   // on Rosy's side the savings card sits beside her instead, so nothing is pushed off the screen
    return '<div class="row head"><h1>' + TEXT.shop + '</h1>' + coinsPill() + '</div>' +
      '<div class="row tabs"><button class="tab' + (tab !== 'rosy' ? ' on' : '') + '" data-tab="kitchen">' + BAG + TEXT.tabKitchen + '</button>' +
      '<button class="tab' + (tab === 'rosy' ? ' on' : '') + '" data-tab="rosy">' + HEART + TEXT.tabRosy + '</button></div>' + (tab === 'rosy' ? '' : goalBar());
  }
  function shop(tab, teaching) {
    if (tab === 'rosy') return dress('hat');
    var items = Career.offers(CONFIG, save);
    show('shop', backdrop() + '<div class="sheet top">' + shopHead('kitchen') + items.map(itemCard).join('') +
      '<button class="big" data-done>' + CHECK + TEXT.close + '</button></div>');
    on('[data-tab]', function (b) { shop(b.dataset.tab); });
    on('[data-done]', hub);
    on('[data-pin]', function (b) { save.pin = save.pin === b.dataset.pin ? '' : b.dataset.pin; store(); shop('kitchen'); });
    on('[data-buy]', function (b) {
      var id = b.dataset.buy;
      if (!Career.upgrade(CONFIG, save, id)) { Sound.play('soft'); root.UI.anim(b, 'wiggle', 400); return; }
      store();
      var it = Career.item(CONFIG, save, id);
      newThing = TEXT.things[it.key];
      shop('kitchen');
      celebrate(pic(thingPic(it)), TEXT.things[it.key]);
    });
    if (teaching) coach('.item .buy:not(.short)');
  }

  /* ---------- dressing up Rosy: try anything on for free, pay only to keep it ---------- */
  function thumb(slot, kind) {
    if (slot === 'bed') return pic(kind);
    if (slot === 'toy') return pic('toy_' + kind);
    if (slot === 'trick') return petHtml(save.pet.wear, 'happy', 'small');
    var wear = {};
    wear.fur = save.pet.wear.fur;
    wear[slot] = kind;
    return petHtml(wear, '', 'small ' + slot);
  }
  function dress(cat, pick) {
    if (!save.seen.pet) return card('pet', function () { seen('pet'); dress(cat, pick); });
    var it = pick && Career.petItem(CONFIG, save, cat + '.' + pick);
    var wear = {};
    Object.keys(save.pet.wear).forEach(function (k) { wear[k] = save.pet.wear[k]; });
    if (it && !it.owned && cat !== 'toy' && cat !== 'trick') wear[cat] = it.kind;      // trying it on
    var toys = Career.petList(save, 'toy');
    if (it && cat === 'toy' && !it.owned) toys = toys.concat(it.kind);
    var cats = Object.keys(CONFIG.pet).map(function (k) {
      return '<button class="cat' + (k === cat ? ' on' : '') + '" data-cat="' + k + '">' + TEXT.cats[k] + '</button>';
    }).join('');
    var things = Object.keys(CONFIG.pet[cat]).map(function (k) {
      var x = Career.petItem(CONFIG, save, cat + '.' + k);
      var tag = x.owned ? (x.worn ? CHECK : '<small>' + (cat === 'trick' || cat === 'toy' ? CHECK : TEXT.wear) + '</small>')
        : x.prize ? '<small>' + TEXT.prize + '</small>' : '<small>' + pic('coin') + x.price + '</small>';
      return '<button class="wearable' + (pick === k ? ' on' : '') + (x.worn ? ' worn' : '') + (x.owned ? ' mine' : '') + '" data-thing="' + k + '">' +
        thumb(cat, k) + '<span>' + TEXT.pet[k] + '</span>' + tag + '</button>';
    }).join('');
    var act = '';
    if (it && !it.owned && !it.prize) act = '<button class="big gold' + (save.coins >= it.price ? '' : ' short') + '" data-get>' + TEXT.buy + ' ' + pic('coin') + it.price + '</button>' +
      '<button class="pin' + (save.pin === 'pet.' + it.id ? ' on' : '') + '" data-pin>' + JAR + '<span>' + TEXT.saveFor + '</span></button>';
    else if (it && !it.owned && it.prize) act = '<p class="small">' + TEXT.prizeHow.replace('{theme}', TEXT.themes[Career.THEMES.filter(function (th) { return Career.SET_PRIZE[th] === cat + '.' + pick; })[0]]) + '</p>';
    var slid = screen && screen.querySelector('.wearables'), from = slid && slid.dataset.cat === cat ? slid.scrollTop : 0;
    show('dress', backdrop() + '<div class="sheet top">' + shopHead('rosy') +
      '<div class="stagebox">' + goalBar() + pic(wear.bed || 'cushion', 'bedpic') + '<div class="petter">' + petHtml(wear, it && cat === 'trick' ? 'happy' : '') + '</div>' +
      '<div class="toys">' + toys.map(function (k) { return pic('toy_' + k); }).join('') + '</div></div>' +
      '<div class="cats">' + cats + '</div><div class="wearables" data-cat="' + cat + '">' + things + '</div>' +
      '<div class="row act">' + act + '<button class="plain" data-done>' + CHECK + TEXT.close + '</button></div></div>');
    screen.querySelector('.wearables').scrollTop = from;
    if (it && cat === 'trick') root.UI.anim(screen.querySelector('.stagebox .petter'), it.kind, 1100);
    pet();
    on('[data-tab]', function (b) { shop(b.dataset.tab); });
    on('[data-done]', hub);
    on('[data-cat]', function (b) { dress(b.dataset.cat); });
    on('[data-thing]', function (b) {
      var k = b.dataset.thing;
      if (Career.petWear(CONFIG, save, cat + '.' + k)) store();      // hers already: on or off
      dress(cat, k);
    });
    on('[data-pin]', function () { var id = 'pet.' + it.id; save.pin = save.pin === id ? '' : id; store(); dress(cat, pick); });
    on('[data-get]', function (b) {
      if (!Career.petBuy(CONFIG, save, it.id)) { Sound.play('soft'); root.UI.anim(b, 'wiggle', 400); return; }
      store();
      newThing = TEXT.pet[it.kind];
      dress(cat, pick);
      celebrate(cat === 'bed' || cat === 'toy' ? thumb(cat, it.kind) : petHtml(save.pet.wear, 'happy'), TEXT.pet[it.kind]);
    });
  }

  /* The new thing drops in with a sound and a sparkle. */
  function celebrate(art, label) {
    Sound.play('jackpot');
    root.UI.party(screen, 'confetti', 45);
    var d = el(screen, 'drop', 0, 0, 768, 1024, '<div>' + art + '<h1>' + label + '!</h1></div>' + new Array(17).join('<i></i>'));
    setTimeout(function () { d.remove(); }, 1600);
  }

  /* ---------- decorating ---------- */
  var SPARK = { wall: [110, 190], lights: [610, 90], art: [80, 312], plant: [74, 540], counter: [690, 660], rosy: [374, 520] };
  function decorate(teaching, spot, choice) {
    var look = { use: {} };
    Career.SPOTS.forEach(function (k) { look.use[k] = save.use[k] || 'cozy'; });
    var tray = '';
    if (spot === 'rosy') return dress('hat');
    if (spot) {
      var chosen = choice || look.use[spot];
      look.use[spot] = chosen;
      var themes = ['cozy'].concat(Career.THEMES.filter(function (t) { return Career.levelOf(CONFIG, save) >= (CONFIG.themeAt[t] || 0); }));
      tray = themes.map(function (t) {
        var owned = Career.owns(save, spot, t);
        var art = spot === 'wall' ? 'bg_wall' + (t === 'cozy' ? '' : '_' + t) : spot === 'counter' ? 'counter' + (t === 'cozy' ? '' : '_' + t)
          : spot === 'art' && t !== 'cozy' ? 'art_' + t : spot === 'plant' && t !== 'cozy' ? 'plant_' + t : '';
        var swatch = art ? pic(art) : spot === 'lights' && t !== 'cozy' ? '<div class="mini">' + root.UI.lights(t) + '</div>' : '<div class="none"></div>';
        return '<button class="choice' + (chosen === t ? ' on' : '') + '" data-pick="' + t + '">' + swatch + '<span>' + TEXT.themes[t] + '</span>' +
          (owned ? CHECK : '<small>' + pic('coin') + Career.decorPrice(CONFIG, spot, t) + '</small>') + '</button>';
      }).join('');
    }
    var needBuy = spot && !Career.owns(save, spot, look.use[spot]);
    var price = needBuy ? Career.decorPrice(CONFIG, spot, look.use[spot]) : 0;
    var sparks = ['wall', 'lights', 'art', 'plant', 'counter', 'rosy'].map(function (k) {
      return '<button class="spot' + (spot === k ? ' on' : '') + '" style="left:' + (SPARK[k][0] - 56) + 'px;top:' + (SPARK[k][1] - 56) + 'px" data-spot="' + k + '">' +
        '<svg viewBox="0 0 80 80"><path d="M32 8l7 20 20 7-20 7-7 20-7-20-20-7 20-7z"/></svg><span>' + TEXT.spots[k] + '</span></button>';
    }).join('');
    show('deco', room(look) + sparks + '<div class="hubpills">' + coinsPill() + '</div>' +
      '<div class="dock">' + (tray ? '<div class="tiles">' + tray + '</div>' : '<p class="hintline">' + TEXT.cardDecor + '</p>') +
      '<div class="row">' + (needBuy ? '<button class="big gold' + (save.coins >= price ? '' : ' short') + '" data-get>' + TEXT.buy + ' ' + pic('coin') + price + '</button>' : '') +
      '<button class="plain" data-done>' + CHECK + TEXT.close + '</button></div></div>');
    on('[data-spot]', function (b) { decorate(false, b.dataset.spot); });
    on('[data-pick]', function (b) {
      var v = b.dataset.pick;
      if (Career.owns(save, spot, v)) { Career.decorate(CONFIG, save, spot, v); store(); }
      decorate(false, spot, v);
    });
    on('[data-get]', function (b) {
      var theme = look.use[spot], done = Career.decorate(CONFIG, save, spot, theme);
      if (!done) { Sound.play('soft'); root.UI.anim(b, 'wiggle', 400); return; }
      store();
      newThing = TEXT.themes[theme] + ' ' + TEXT.spots[spot].toLowerCase();
      decorate(false, spot, theme);
      if (done === 'set') celebrate(petHtml(save.pet.wear, 'happy'), TEXT.setDone);
      else Sound.play('levelup');
    });
    on('[data-done]', hub);
    pet();
    if (teaching) coach('[data-spot="wall"]');
  }

  /* ---------- teaching: card, try it, then for real ---------- */
  var LESSONS = {
    pancake: { text: 'cardPancake', book: 'bookPancake', art: ['s_batter', 's_cake_pancake', 'p_pancake'], who: 'grandma', want: ['pancake'] },
    cream: { text: 'cardCream', book: 'bookCream', art: ['s_cream', 'p_pancake_cream'], who: 'boy', want: ['pancake+cream'] },
    lemon: { text: 'cardLemon', book: 'bookLemon', art: ['s_jar_lemon', 's_order_lemon'], who: 'girl', want: ['lemon'], force: pickUp('lemon') },
    bin: { text: 'cardBin', book: 'bookBin', art: ['p_pancake_cream', 's_bin'], who: 'man', want: ['pancake'],
      setup: function (shop) { shop.plates[0] = { base: 'pancake', tops: ['cream'] }; },
      force: function (shop) { return shop.hand ? 'bin' : 'plate0'; }, doneOn: 'bin' },
    berry: { text: 'cardBerry', book: 'bookBerry', art: ['s_berry', 'p_pancake_berry'], who: 'girl', want: ['pancake+berry'] },
    waffle: { text: 'cardWaffle', book: 'bookWaffle', art: ['s_iron_filled', 's_iron_closed', 'p_waffle'], who: 'man', want: ['waffle'] },
    spot: { text: 'cardSpot', book: 'bookSpot', art: ['s_pan', 's_pan'], who: 'cat', want: ['pancake', 'pancake'] },
    blue: { text: 'cardBlue', book: 'bookBlue', art: ['s_blue', 'p_pancake_blue'], who: 'boy', want: ['pancake+blue'] },
    choc: { text: 'cardChoc', book: 'bookChoc', art: ['s_choc', 'p_pancake_choc'], who: 'woman', want: ['pancake+choc'] },
    cocoa: { text: 'cardCocoa', book: 'bookCocoa', art: ['s_jar_cocoa', 's_order_cocoa'], who: 'grandma', want: ['cocoa'], force: pickUp('cocoa') },
    banana: { text: 'cardBanana', book: 'bookBanana', art: ['s_banana', 'p_pancake_banana'], who: 'girl', want: ['pancake+banana'] },
    sprinkle: { text: 'cardSprinkle', book: 'bookSprinkle', art: ['s_sprinkle', 'p_pancake_sprinkle'], who: 'boy', want: ['pancake+sprinkle'] }
  };
  // show picking a drink up first, then handing it over
  function pickUp(kind) {
    return function (shop) {
      return !shop.hand && shop.isFull(kind, 0) && shop.slots.some(Boolean) ? kind + '0' : shop.hint();
    };
  }
  // cards with no cooking to try
  var IDEAS = {
    shop: { text: 'cardShop', book: 'bookShop', art: ['coin', 's_pan'] },
    decor: { text: 'cardDecor', book: 'bookDecor', art: ['art_rainbow', 'plant_beach'] },
    supplies: { text: 'cardSupplies', book: 'bookSupplies', art: ['coin', 's_berry'] },
    hints: { text: 'cardHints', book: 'bookHints', art: ['s_jar_lemon', 's_order_lemon'] },
    goals: { text: 'cardGoals', book: 'bookGoals', art: ['coin', 'banker_happy'] },
    stickers: { text: 'cardStickers', book: 'bookStickers', art: ['robot_happy', 'pirate_happy', 'fairy_happy'] },
    pet: { text: 'cardPet', book: 'bookPet', art: ['pet_gold_happy', 'toy_duck'] },
    stars: { text: 'cardStars', book: 'bookStars', art: ['grandma_happy', 'coin'] },
    sheet: { text: 'cardSheet', book: 'bookSheet', art: ['coin', 's_batter'] }
  };
  function lesson(key) { return LESSONS[key] || IDEAS[key]; }

  function pending() {
    var list = ['pancake', 'lemon'];
    if (save.daysPlayed >= 1) list.push('bin');
    ['cream', 'berry', 'blue', 'choc', 'banana', 'sprinkle'].forEach(function (k) { if (Career.on(CONFIG, save, k) || save.up[k]) list.push(k); });
    if (Career.waffleOn(CONFIG, save)) list.push('waffle');
    ['spot', 'cocoa'].forEach(function (k) { if (save.up[k]) list.push(k); });
    return list.filter(function (k) { return !save.seen[k]; });
  }

  var taught = '';                                       // a new food practised this morning
  function teach(then) {
    var key = pending()[0];
    if (!key) return then();
    card(key, function () {
      tryIt(key, function () {
        seen(key);
        if (['berry', 'waffle', 'blue', 'choc', 'cocoa', 'banana', 'sprinkle'].indexOf(key) >= 0) taught = key;
        teach(then);
      });
    });
  }

  function artRow(art) {
    return '<div class="artrow n' + art.length + '">' + art.map(function (a) { return pic(a); }).join(icon('<path class="ln" d="M6 20h28M22 8l12 12-12 12"/>', 'arrow')) + '</div>';
  }

  function card(key, next) {
    var L = lesson(key);
    stopDay();
    show('card', backdrop() + '<div class="sheet"><div class="badge">' + TEXT.newBadge + '</div>' + artRow(L.art) +
      '<p class="lesson">' + TEXT[L.text] + '</p>' + SPEAKER + '<button class="big" data-ok>' + CHECK + TEXT.gotIt + '</button></div>');
    on('[data-say]', function () { Sound.say(TEXT[L.text]); });
    on('[data-ok]', next);
    Sound.play('happy');
  }

  function look() {
    return { wall: save.use.wall, counter: save.use.counter, art: save.use.art, plant: save.use.plant, lights: save.use.lights,
      up: save.up, wear: save.pet.wear, toys: Career.petList(save, 'toy'), tricks: Career.petList(save, 'trick') };
  }

  function tryIt(key, next) {
    var L = LESSONS[key];
    clear();
    var kit = Career.kit(CONFIG, save);
    var shop = new Logic.Shop(CONFIG, save.day, { practice: true, kit: kit, customers: [{ at: 0.2, who: L.who, want: L.want }] });
    if (L.setup) L.setup(shop);
    var done = false;
    view = new ShopView(stage, shop, {
      shopName: save.name, muted: save.muted, look: look(), onMenu: menu,
      onEvent: function (e) {
        if (done || !(L.doneOn ? e.type === L.doneOn : e.type === 'leave' && e.happy)) return;
        done = true;
        var mine = view;
        mine.force = function () { return null; };      // nothing left to point at
        setTimeout(function () {
          if (view !== mine) return;
          stopDay();
          show('cheer', backdrop() + '<div class="sheet">' + petHtml(save.pet.wear, 'happy', 'midrosy') + '<h1>' + TEXT.great + '</h1></div>');
          Sound.play('levelup');
          setTimeout(next, 1300);
        }, 1100);
      }
    });
    view.force = L.force || null;
    paused = false;
  }

  /* ---------- the open shop ---------- */
  function startDay() {
    stopDay();
    clear();
    day = Career.shop(CONFIG, save);
    if (taught && day.plan.length) day.plan[0].want = LESSONS[taught].want.slice();
    view = makeView(day);
    paused = false;
    Sound.play('bell');
  }

  function makeView(shop) {
    return new ShopView(stage, shop, {
      shopName: save.name, muted: save.muted, baseCoins: save.coins, baseStars: save.stars, look: look(), compliment: !!newThing, onMenu: menu,
      onClosed: function () {
        if (save.seen.sheet) return closing();
        var shop = day;
        stopDay();
        day = shop;
        card('sheet', function () { seen('sheet'); closing(); });
      }
    });
  }

  function stopDay() {
    if (view) view.destroy();
    view = null;
    paused = false;
  }

  function menu(id, v) {
    if (id === 'mute') {
      save.muted = !save.muted;
      Sound.setMuted(save.muted);
      v.showMute(save.muted);
      store();
    } else if (id === 'pause') pause();
    else if (id === 'help') { paused = true; Sound.sizzle(null); book(resume); }
  }

  function pause() {
    if (!view || view.shop.practice) return;
    view.letGo();
    paused = true;
    Sound.sizzle(null);
    show('pause', '<div class="sheet"><h1>' + TEXT.paused + '</h1>' + petHtml(save.pet.wear, 'nap', 'midrosy') +
      '<button class="big" data-resume>' + GO + TEXT.resume + '</button>' +
      '<button class="plain" data-restart>' + AGAIN + TEXT.restartDay + '</button></div>');
    on('[data-resume]', resume);
    on('[data-restart]', startDay);
  }
  function resume() { clear(); paused = false; }

  /* The picture book of everything unlocked so far. */
  function book(back) {
    var keys = ['pancake', 'cream', 'lemon', 'bin', 'berry', 'waffle', 'spot', 'blue', 'choc', 'cocoa', 'banana', 'sprinkle', 'stars', 'sheet', 'shop', 'pet', 'decor', 'supplies', 'hints', 'goals', 'stickers'];
    var pages = keys.filter(function (k) { return k === 'pancake' || k === 'cream' || k === 'lemon' || k === 'stars' || save.seen[k]; });
    var at = 0;
    function page() {
      var key = pages[at], L = lesson(key), canTry = !!LESSONS[key];
      show('book', '<div class="sheet"><h2>' + TEXT.help + '</h2><h1>' + TEXT[L.book] + '</h1>' + artRow(L.art) +
        (key === 'pancake' ? '<div class="colors">' + pic('s_cake_raw') + pic('s_cake_bubbles') + pic('s_cake_pancake') + pic('s_cake_dark') + pic('s_cake_burnt') + '</div><p>' + TEXT.bookGold + '</p>' : '') +
        '<p class="lesson">' + TEXT[L.text] + '</p>' + SPEAKER +
        '<div class="row"><button class="turn" data-prev>' + BACK + '</button>' + (canTry ? '<button class="plain" data-try>' + GO + TEXT.tryIt + '</button>' : '') +
        '<button class="turn" data-next>' + GO + '</button></div>' +
        '<button class="big" data-close>' + CHECK + TEXT.close + '</button></div>');
      on('[data-say]', function () { Sound.say(TEXT[L.text]); });
      on('[data-prev]', function () { at = (at + pages.length - 1) % pages.length; page(); });
      on('[data-next]', function () { at = (at + 1) % pages.length; page(); });
      on('[data-close]', back);
      on('[data-try]', function () {
        var held = view;
        if (!held) return tryIt(key, function () { stopDay(); hub(); });
        held.board.style.display = 'none';
        view = null;
        tryIt(key, function () { clear(); view = held; held.board.style.display = ''; paused = false; });
      });
    }
    page();
  }

  /* ---------- closing time ---------- */
  function bankerLine(st, r) {
    var B = TEXT.banker;
    if (st.soldOut > 0) return B.soldOut;
    if (st.burnt > 1) return B.burntMany.replace('{n}', st.burnt).replace('{c}', st.burntCost);
    if (st.burnt === 1) return B.burntOne.replace('{c}', st.burntCost);
    if (r.spoiled > 0) return B.spoiled.replace('{c}', r.spoiled);
    if (st.missed > 1) return B.missedMany.replace('{n}', st.missed);
    if (st.missed === 1) return B.missedOne;
    if (st.wasted > 0) return B.binned.replace('{c}', st.wasted);
    if (newThing) return B.bought.replace('{thing}', newThing);
    if (st.leftover > 0 && !day.stock) return B.leftover.replace('{c}', st.leftover);
    if (st.wrong > 0) return B.wrong;
    if (r.perfect) return B.perfect;
    if (st.waffles >= 3) return B.waffle.replace('{n}', st.waffles);
    if (st.lemons >= 3) return B.lemons.replace('{n}', st.lemons);
    return B.plain;
  }

  function closing() {
    var st = day.stats;
    taught = '';
    stopDay();
    var r = Career.close(CONFIG, save, day);
    var line = bankerLine(st, r);
    newThing = '';
    store();

    function row(cls, art, sign, label, value) {
      return '<div class="line ' + cls + '"><span class="op">' + sign + '</span>' + art + '<span class="label">' + label +
        '</span><b data-count="' + value + '">0</b></div>';
    }
    var s = show('closing', backdrop() + '<div class="sheet clip"><div class="clamp"></div><h1>' + TEXT.closed + '</h1>' +
      row('in', pic('coin'), '', TEXT.moneyIn, r.moneyIn) +
      row('out', pic('s_batter'), '&minus;', TEXT.onFood, r.food) +
      (r.kept < 0 ? row('keep', JAR, '', TEXT.stocked, -r.kept) : row('keep', JAR, '=', TEXT.keep, r.kept)) +
      (r.gift ? row('in', pic('coin'), '+', TEXT.gift, r.gift) : '') +
      '<div class="tally"><span>&#9733; ' + TEXT.stars + ' +' + r.stars + '</span><span>' + pic('coin') + ' ' + TEXT.jar + ' ' + save.coins + '</span></div>' +
      (r.reward ? '<div class="goalwin">&#9733; ' + TEXT.goalDone + ' ' + pic('coin') + '+' + r.reward + '</div>' : '') +
      (r.stickers.length ? '<div class="newstickers"><span>' + TEXT.sticker + '</span>' + r.stickers.map(function (id) { return pic(id + '_happy'); }).join('') + '</div>' : '') +
      (r.levelNow > r.levelBefore ? '<div class="levelup">' + TEXT.levelWord + ' ' + r.levelNow + '!</div>' : '') +
      '</div><div class="banker' + (r.best ? ' dancing' : '') + '">' + pic(r.perfect ? 'banker_happy' : 'banker') +
      '<p>' + line.replace(/(^|\D)1 coins/, '$11 coin') + '</p></div>' +
      petHtml(save.pet.wear, r.perfect ? 'happy' : '', 'closerosy' + (r.best ? ' dancing' : '')) +
      (r.best ? '<div class="papers">' + new Array(15).join('<i></i>') + '</div>' : '') +
      '<div class="row bottom"><button class="big" data-next>' + GO + TEXT.nextDay + '</button><button class="plain" data-done>' + CHECK + TEXT.done + '</button></div>');

    var nums = Array.prototype.slice.call(s.querySelectorAll('[data-count]')), at = 0;
    function count() {
      if (screen !== s || at >= nums.length) return;
      var n = nums[at], end = +n.dataset.count, now = +n.textContent;
      if (now === end) { at++; setTimeout(count, 250); return; }
      n.textContent = now + (end > now ? 1 : -1) * Math.min(Math.abs(end - now), Math.ceil(Math.abs(end) / 20));
      Sound.play('count');
      setTimeout(count, 55);
    }
    setTimeout(count, 400);
    if (r.levelNow > r.levelBefore) { Sound.play('fanfare'); root.UI.party(screen, 'confetti', 90); }
    else if (r.perfect) { Sound.play('shower'); root.UI.party(screen, 'coin', 40); }
    else Sound.play('bell');
    s.querySelector('.banker').addEventListener('click', function () {   // a tap skips him
      this.classList.add('hush');
      nums.forEach(function (n) { n.textContent = n.dataset.count; });
      at = nums.length;
    });
    on('[data-next]', hub);
    on('[data-done]', title);
  }

  /* ---------- grown-up corner ---------- */
  function grownUps() {
    var code = btoa(unescape(encodeURIComponent(JSON.stringify(save))));
    var jump = { day: save.day, level: Career.levelOf(CONFIG, save) };
    function stepper(key, label) {
      return '<div class="row stepper"><span>' + label + '</span><button class="turn" data-step="' + key + ':-1">' + MINUS + '</button><b data-val="' + key + '">' +
        jump[key] + '</b><button class="turn" data-step="' + key + ':1">' + PLUS + '</button></div>';
    }
    var s = show('grownups', '<div class="sheet"><h1>' + TEXT.adultTitle + '</h1><h2>' + TEXT.saveCode + '</h2>' +
      '<textarea rows="4">' + code + '</textarea><div class="row"><button class="plain" data-copy>' + COPY + TEXT.copy +
      '</button><button class="plain" data-restore>' + AGAIN + TEXT.restore + '</button></div><p class="msg"></p>' +
      '<h2>' + TEXT.jumpDay + '</h2>' + stepper('day', TEXT.dayWord) + stepper('level', TEXT.jumpLevel) +
      '<button class="plain" data-jump>' + GO + TEXT.go + '</button>' +
      '<button class="plain danger" data-reset>' + TRASH + TEXT.reset + '</button>' +
      '<button class="big" data-close>' + CHECK + TEXT.close + '</button></div>');
    var box = s.querySelector('textarea'), msg = s.querySelector('.msg'), sure = false;
    on('[data-copy]', function () {
      box.select();
      (navigator.clipboard ? navigator.clipboard.writeText(box.value) : Promise.reject()).catch(function () { document.execCommand('copy'); });
      msg.textContent = TEXT.copied;
    });
    on('[data-restore]', function () {
      try {
        var got = JSON.parse(decodeURIComponent(escape(atob(box.value.trim()))));
        if (!(got && got.v >= 1)) throw new Error('not a save');
        save = Career.migrate(got);
        store();
        paint();
        title();
      } catch (e) { msg.textContent = TEXT.badCode; }
    });
    on('[data-step]', function (b) {
      var a = b.dataset.step.split(':'), k = a[0], max = k === 'day' ? 60 : CONFIG.levels.length;
      jump[k] = Math.max(1, Math.min(max, jump[k] + +a[1]));
      s.querySelector('[data-val="' + k + '"]').textContent = jump[k];
    });
    on('[data-jump]', function () {
      save.day = jump.day;
      save.daysPlayed = jump.day - 1;
      if (jump.level !== Career.levelOf(CONFIG, save)) save.stars = CONFIG.levels[jump.level - 1];
      save.spent = 0;
      store();
      title();
    });
    on('[data-reset]', function (b) {
      if (!sure) { sure = true; b.innerHTML = TRASH + TEXT.resetSure; return; }
      save = Career.fresh();
      store();
      paint();
      title();
    });
    on('[data-close]', title);
  }

  /* ---------- the iPad ---------- */
  function hidden() {
    if (!document.hidden) return;
    if (view && !paused && !view.shop.practice) pause();
    Sound.pause();
  }
  document.addEventListener('visibilitychange', hidden);
  addEventListener('pagehide', function () { Sound.pause(); });
  document.addEventListener('pointerdown', function () { Sound.unlock(); }, true);
  document.addEventListener('touchmove', function (e) { if (!(e.target.closest && e.target.closest('.wearables'))) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js');

  paint();
  fit();
  requestAnimationFrame(frame);
  if (installNeeded()) guide(); else title();

  if (params.has('test')) {
    root.__game = {
      advance: advance,
      store: store,
      get save() { return save; },
      get view() { return view; },
      get day() { return day; },
      hub: hub
    };
  }
})(this);
