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
    try {
      var raw = localStorage.getItem(KEY), got = JSON.parse(raw);
      if (got && !(got.season >= 5)) localStorage.setItem(KEY + '.before5', raw);   // kept aside, in case it is ever wanted
      return Career.migrate(got);
    } catch (e) { return Career.fresh(); }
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
  var justBought = [];                                 // upgrades that have not yet flown to their place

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
    offerUpdate();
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
  var GEAR = '<svg viewBox="0 0 40 40" class="cog"><path d="M17 3h6l1 5 3 1 4-3 4 4-3 4 1 3 5 1v6l-5 1-1 3 3 4-4 4-4-3-3 1-1 5h-6l-1-5-3-1-4 3-4-4 3-4-1-3-5-1v-6l5-1 1-3-3-4 4-4 4 3 3-1z"/><circle cx="20" cy="20" r="6"/></svg>';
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
  /* Music and sounds each have a switch; the button in the shop silences both. */
  function musicOn() { return !save.muted && !save.noMusic; }
  function fxOn() { return !save.muted && !save.noFx; }
  function applySound() { Sound.setMuted(save.muted); Sound.setParts(!save.noMusic, !save.noFx); }
  function flip(part) {
    var music = musicOn(), fx = fxOn();
    if (part === 'music') music = !music; else fx = !fx;
    save.muted = !music && !fx;
    save.noMusic = !music;
    save.noFx = !fx;
    applySound();
    store();
  }
  function soundLabel(part) { return part === 'music' ? (musicOn() ? TEXT.musicOn : TEXT.musicOff) : (fxOn() ? TEXT.fxOn : TEXT.fxOff); }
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

  /* The opening picture: the city at sunset, the regulars crowding the counter and breakfast in the air. */
  function opening() {
    function many(n, make) { var out = ''; for (var i = 0; i < n; i++) out += make(i); return out; }
    var stars = many(34, function (i) {                 // scattered the same way every time
      return '<i style="left:' + (i * 211 % 752 + 4) + 'px;top:' + (i * 97 % 300 + 8) + 'px;animation-delay:-' + (i % 7) * 0.4 + 's"></i>';
    });
    function skyline(cls, list) {
      return '<div class="city ' + cls + '">' + list.map(function (b) {
        return '<b style="left:' + b[0] + 'px;width:' + b[1] + 'px;height:' + b[2] + 'px"></b>';
      }).join('') + '</div>';
    }
    var friends = ['dragon_happy', 'bear_happy', 'robot_happy', 'unicorn_happy', 'bunny_happy', 'pirate_happy'];
    var food = ['p_pancake_cream_berry', 'p_lemon', 'p_waffle_choc', 'p_cocoa_cream', 'p_waffle_cream_berry', 'coin', 'coin'];
    return '<div class="dusk"><div class="rays"></div><div class="stars">' + stars + '</div>' +
      skyline('far', [[0, 90, 250], [96, 70, 330], [172, 110, 210], [288, 80, 290], [374, 100, 240], [480, 72, 340], [558, 104, 220], [668, 100, 300]]) +
      skyline('near', [[0, 120, 150], [126, 90, 205], [222, 130, 130], [420, 120, 140], [546, 90, 215], [642, 126, 160]]) +
      '<div class="swag">' + many(17, function (i) { return '<i style="left:' + (i * 46 + 10) + 'px;top:' + Math.round(14 + 26 * Math.sin(Math.PI * (i % 8.5) / 8.5)) + 'px;animation-delay:-' + i % 3 * 0.5 + 's"></i>'; }) + '</div>' +
      '<div class="crowd">' + friends.map(function (f, i) { return pic(f, 'pal p' + i); }).join('') + '</div>' +
      pic('counter' + themed('counter'), 'bar') + '<div class="spotlight"></div>' +
      food.map(function (f, i) { return pic(f, 'treat t' + i); }).join('') +
      many(12, function (i) { return '<u class="glint" style="left:' + (i * 263 % 720 + 24) + 'px;top:' + (i * 151 % 620 + 60) + 'px;animation-delay:-' + i * 0.37 + 's"></u>'; }) +
      '</div>';
  }

  function title() {
    stopDay();
    var s = show('title', opening() + pic('logo', 'logo') + petHtml(save.pet.wear, 'happy', 'bigrosy') +
      '<button class="big" data-play>' + GO + TEXT.play + '</button>');
    on('[data-play]', function () {
      Sound.unlock();
      Sound.room(true);
      if (save.named) hub(); else naming();
    });
  }

  function naming() {
    var s = show('naming', '<div class="sheet full aw"><h1>' + TEXT.nameShop + '</h1>' +
      '<input maxlength="16" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + TEXT.nameDefault + '">' +
      '<i class="podium"></i>' + petHtml(save.pet.wear, 'happy', 'namer') + '<h2>' + TEXT.pickColor + '</h2><div class="swatches">' +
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
    applySound();
  }

  /* ---------- the player's room, as it looks right now ---------- */
  var HUB_DROP = 160;                                 // room for the day's news above the shelf
  function room(look) {
    var up = save.up, html = '', wear = save.pet.wear;
    function put(name, x, top, w, h, cls) {
      html += '<div class="thing ' + (cls || '') + '" style="left:' + x + 'px;top:' + top + 'px;width:' + w + 'px;height:' + h + 'px">' + pic(name) + '</div>';
    }
    function theme(spot) { var t = look.use[spot]; return t && t !== 'cozy' ? t : ''; }
    // the same room as in the shop (drawn into .hubroom once the screen is up), with the counter in front of it
    html += '<div class="hubroom"></div><div class="backdrop">' + pic('counter' + (theme('counter') ? '_' + theme('counter') : ''), 'front') + '</div>';
    var won = save.shelf;                                // presents for the shop
    if (won.lanterns) put('shelf_lanterns', 170, 336, 428, 96, 'fit');
    if (won.frame) {
      put('shelf_frame', 18, 350, 132, 118, 'fit');
      put(save.dish.id ? dishPic(save.dish.id) : 'p_pancake_cream_berry', 45, 382, 78, 66, 'fit');
    }
    if (won.cake) put('shelf_cake', 22, 592, 132, 124, 'fit');
    if (won.whisk) put('shelf_whisk', 160, 594, 70, 120, 'fit');
    if (wear.bed === 'bed3') put('bed3', 214, 434, 320, 308);
    else if (wear.bed === 'bed7' || wear.bed === 'bed8') put(wear.bed, 214, 490, 320, 260);
    else put(wear.bed || 'cushion', 234, 640, 280, 108, /^bed_/.test(wear.bed) ? 'fit' : '');
    html += '<div class="thing petter" style="left:272px;top:' + (wear.bed === 'bed3' ? 502 : 472) + 'px;width:204px;height:228px">' + petHtml(wear) + '</div>';
    // toys in rows of four, so that however many the player has they stay on the screen
    Career.petList(save, 'toy').forEach(function (k, i) { put('toy_' + k, 532 + (i % 4) * 58, 674 - Math.floor(i / 4) * 56, 56, 52, 'fit'); });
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

  /* ---------- the truck's stamp card ---------- */
  var TRIP_PIC = { truck: 'truck', beach: 'beach:p_pancake_cream_berry', night: 'night:p_waffle_two' };
  function tripWords(kind) { return kind === 'truck' ? TEXT.truck : TEXT.trips[kind]; }
  function tripGift(kind) { return kind === 'truck' ? CONFIG.truck.gift : CONFIG.trips[kind].gift; }
  function giftTrip(id) { return ['truck', 'beach', 'night'].filter(function (k) { return tripGift(k) === id; })[0]; }
  function stampCard(kind, n, hat) {                    // hat: show it even though the player has just won it
    var T = CONFIG.truck, gift = tripGift(kind), dots = '';
    for (var i = 0; i < T.stamps; i++) dots += '<i class="' + (i < n ? 'on' : '') + '">&#9733;</i>';
    return '<div class="stampcard"><span>' + tripWords(kind).card + '</span>' + dots + '<em>' + (save.pet.own[gift] && !hat ? pic('s_chest_big') : pic('wear_' + gift.replace('.', '_'), 'hatpic')) + '</em></div>';
  }

  /* ---------- between days ---------- */
  function hub() {
    stopDay();
    Career.welcome(CONFIG, save);
    var gave = Career.neighbor(CONFIG, save);
    if (gave) bought = { day: save.day };
    if (gave) store();
    var C = CONFIG;
    if (save.box) return present();
    // one new idea at a time, each the first time it appears
    if (Career.on(C, save, 'shop') && !save.seen.shop) return card('shop', function () { seen('shop'); shop('kitchen', true); });
    if (Career.on(C, save, 'decorate') && !save.seen.decor) return card('decor', function () { seen('decor'); decorate(true); });
    if (Career.on(C, save, 'supplies') && !save.seen.supplies) return card('supplies', function () { seen('supplies'); supplies(true); });
    var news = Career.hint(C, save);
    if (news !== 'sunny' && !save.seen.hints) return card('hints', function () { seen('hints'); hub(); });

    if (Career.on(C, save, 'goals') && !save.seen.goals) return card('goals', function () { seen('goals'); hub(); });
    if (save.day >= C.visitors.first.day && !save.seen.stickers) return card('stickers', function () { seen('stickers'); hub(); });

    if (Career.on(C, save, 'chart') && (save.books || []).length >= 3 && !save.seen.chart) return card('chart', function () { seen('chart'); hub(); });
    if (Career.on(C, save, 'flyers') && !save.seen.flyers) return card('flyers', function () { seen('flyers'); hub(); });
    var bill = Career.billNews(C, save);                 // rent, taxes and the jar arrive one a day
    if (bill) return card(bill, function () { Career.startBill(save, bill); seen(bill); hub(); });

    var lv = Career.levelOf(C, save);
    var moveTo = lv >= C.themeAt.fair && !save.seen.fair ? 'fair' : lv >= C.themeAt.stand && !save.seen.stand && lv < C.themeAt.fair ? 'stand' : '';
    if (moveTo) return moving(moveTo);
    if (lv >= C.boss.warnFrom && lv < 30 && save.doom < lv) return doomCard(lv);
    var prizes3 = Career.offer(C, save);
    if (prizes3.length) {
      if (!save.seen.gift) return card('gift', function () { seen('gift'); hub(); });
      return giftScreen(prizes3);
    }
    var t = Career.today(C, save);
    var stocked = Career.on(C, save, 'supplies') && !t.trip;      // the trips come stocked
    if (t.challenge && save.tried !== save.day) return challengeCard(t.challenge);
    if (t.party && !save.seen.party) return card('party', function () { seen('party'); hub(); });
    if (Career.on(C, save, 'dish') && !save.seen.dish && !t.challenge && homeKit().toppings.length > 1)
      return card('dish', function () { seen('dish'); dishScreen(); });
    if (t.offer.length && !t.picked) {                  // chosen before buying, so the choice shapes what to buy
      if (!save.seen.pick) return card('pick', function () { seen('pick'); hub(); });
      return pickScreen(t.offer, TEXT.hints[news]);
    }
    var headline = t.special ? TEXT.specials[t.special][0] : TEXT.dayWord + ' ' + save.day;
    var story = t.special ? TEXT.specials[t.special][1] : TEXT.hints[news];
    if (t.picked) {
      var P = TEXT.picks[t.picked];
      headline = P[0];
      story = P[1] + '. ' + P[2] + '.';
    }
    if (t.party) {
      headline = TEXT.partyTitle;
      story = TEXT.partyStory.replace('{n}', t.party);
    }
    if (t.trip) {
      headline = tripWords(t.trip).title;
      story = t.truck ? TEXT.truck.places[t.truck] : TEXT.trips[t.trip].story;
    }
    if (t.challenge) {
      headline = TEXT.rivals[C.challenges[t.challenge].rival || 'boss'].name;
      story = TEXT.winUp;
    }
    var close = C.regulars.list.filter(function (r) { var h = save.regulars[r.id] || 0; return C.regulars.gifts.indexOf(h + 1) >= 0; })[0];
    var had = close ? save.regulars[close.id] || 0 : 0;
    var hearts = close ? '<div class="heartbox">' + pic(close.id + '_happy') + '<b>' + new Array(had + 1).join('<i>&#9829;</i>') + '<i class="no">&#9829;</i></b></div>' : '';
    Sound.pickSong(t.trip === 'beach' || t.trip === 'night' ? t.trip : save.day);
    var buttons = (Career.on(C, save, 'shop') ? '<button class="tile shopt" data-shop>' + pic('warmer') + '<span>' + TEXT.shop + '</span></button>' : '') +
      (Career.on(C, save, 'decorate') ? '<button class="tile decot" data-deco>' + pic('plant_rainbow') + '<span>' + TEXT.decorate + '</span></button>' : '') +
      (stocked ? '<button class="tile foodt" data-food>' + pic('k_mix_pancake') + '<span>' + TEXT.buyFood + '</span></button>' : '') +
      (save.seen.dish ? '<button class="tile disht" data-dish>' + pic(save.dish.id ? 'p_' + save.dish.id.split('+').join('_') : 'p_pancake_cream_berry') + '<span>' + TEXT.myDish + '</span></button>' : '');
    var s = show('hub', room(save) +
      '<div class="news kind-' + (t.challenge ? 'rival' : t.trip ? t.trip : t.special || t.party ? 'party' : 'day') + (t.special ? ' special' : '') + (t.goal || t.challenge ? ' compact' : '') + '">' + (t.trip ? pic(TRIP_PIC[t.trip], 'newspic truckpic') : t.challenge ? pic(faceOf(C.challenges[t.challenge].rival || 'boss'), 'newspic') : t.picked && !t.special && !t.party ? pic(PICK_ART[t.picked][0], 'newspic') : SUNS[t.special === 'rain' ? 'rain' : t.special ? 'fun' : news]) + '<div><h1>' + headline + '</h1><p>' + story + '</p>' +
      (gave ? '<p class="small">' + TEXT.neighbor + '</p>' : '') + billLine() + '</div>' + hearts +
      (t.goal ? '<div class="goalbox">' + pic(root.GOAL_ART[t.goal.kind]) + '<span><b>' + TEXT.goalTitle + '</b>' + TEXT.goals[t.goal.kind].replace('{n}', t.goal.need) + '</span><em>' +
        pic('s_chest_light') + TEXT.goalWin + '</em></div>' : '') +
      (t.challenge ? ruleTiles(t.challenge) : '') + (t.trip ? stampCard(t.trip, t.trip === 'truck' ? save.stamps : (save.cards || {})[t.trip] || 0) : '') + '</div>' +
      '<div class="hubpills">' + coinsPill() + '<button class="levelbtn" data-road>' + levelPill() + '</button>' + (save.seen.stickers ? '<button class="helpdot sticker" data-stickers>&#9733;</button>' : '') + '<button class="helpdot gear" data-settings>' + GEAR + '</button><button class="helpdot" data-book>?</button></div>' +
      ((save.since || {}).jar ? '<button class="sidechip jarchip" data-jar>' + pic(jarPic()) + '<span>' + (save.jarCoins || 0) + '</span></button>' : '') +
      ((save.since || {}).taxes ? '<button class="sidechip citychip" data-city>' + pic('city_park') + '<span>' + TEXT.bills.city + '</span></button>' : '') +
      (save.seen.chart ? '<button class="sidechip chartchip" data-chart>' + CHART + '<span>' + TEXT.money.chip + '</span></button>' : '') +
      (save.seen.flyers && Career.canFlyer(C, save) ? '<button class="sidechip flyerchip' + (save.flyer === save.day ? ' on' : '') + '" data-flyer>' + FLYER + '<span>' +
        (save.flyer === save.day ? TEXT.flyer.ready : TEXT.flyer.chip) + '</span></button>' : '') +
      '<div class="dock"><div class="tiles' + (save.seen.dish ? ' four' : '') + '">' + buttons + '</div><button class="big" data-open>' + GO + (t.trip ? tripWords(t.trip).open : TEXT.open) + '</button></div>');
    root.UI.room(screen.querySelector('.hubroom'), look(), HUB_DROP);
    justBought = [];                                    // they have landed
    pet();
    on('[data-shop]', function () { shop('kitchen'); });
    on('[data-deco]', function () { decorate(); });
    on('[data-food]', function () { supplies(); });
    on('[data-dish]', function () { dishScreen(); });
    on('[data-jar]', function () { Sound.play('pop'); jarScreen(); });
    on('[data-city]', function () { Sound.play('pop'); cityScreen(); });
    on('[data-chart]', function () { Sound.play('pop'); chartScreen(); });
    on('[data-flyer]', function () { Sound.play('pop'); flyerScreen(); });
    on('[data-book]', function () { book(hub); });
    on('[data-settings]', function () { settings(); });
    on('[data-road]', function () { comingNext(hub); });
    on('[data-stickers]', function () { seen('book'); stickers(); });
    if (save.seen.stickers && !save.seen.book && Object.keys(save.met).length) coach('[data-stickers]');     // the player first sticker is in there
    if (t.special) root.UI.party(screen, 'confetti', 36);
    on('[data-open]', function () {
      if (stocked && !(save.stock.batter > 0) && save.coins >= Career.packCost(C, 'batter')) {
        s.querySelector('.news p').textContent = TEXT.needBatter;
        coach('[data-food]');
        return;
      }
      if (stocked && warned !== save.day) {
        var f = Career.feeds(C, save);
        if (f.people - f.fed >= 2 && f.canBuy) return runningOut(f);
      }
      teach(function () { askHelper(askPrice); });
    });
  }
  /* ---------- presents: pick one of three ---------- */
  function giftParts(id) { var a = id.split('.'); return { slot: a[0], kind: a[1], group: ['wear', 'corner', 'shop'].filter(function (g) { return CONFIG.gifts[g].indexOf(id) >= 0; })[0] }; }
  function giftName(id) { var q = giftParts(id); return q.slot === 'shop' ? TEXT.shopGifts[q.kind] : TEXT.pet[q.kind]; }
  function giftArt(id) {
    var q = giftParts(id);
    if (q.slot === 'shop') return pic('shelf_' + q.kind);
    if (q.group === 'corner') return thumb(q.slot, q.kind);
    var wear = { fur: save.pet.wear.fur };
    wear[q.slot] = q.kind;
    return petHtml(wear, '', 'small');
  }
  function giftScreen(ids) {
    var how = ids.length > 1 ? TEXT.giftHow : TEXT.giftHowLast;
    var chosen = '';
    store();
    var BOXES = ['blue', 'orange', 'green'], bits = new Array(40).join('<u></u>');
    show('card gift choose', '<div class="sheet"><i class="rays"></i><div class="bits">' + bits + '</div><h1>' + TEXT.giftTitle + '</h1><p class="how">' + how + '</p><i class="table"></i><i class="cloth"></i>' +
      '<div class="gifts n' + ids.length + '">' + ids.map(function (id, i) {
        return '<button class="giftcard ' + BOXES[i % 3] + '" data-gift="' + id + '"><span class="art">' + giftArt(id) + '</span><span class="box"><i></i></span><b>' + giftName(id) + '</b></button>';
      }).join('') + '</div>' + SPEAKER + '<button class="big wait" data-takeit>' + CHECK + TEXT.giftTake + '</button></div>');
    on('[data-say]', function () { Sound.say(TEXT.giftTitle + ' ' + ids.map(giftName).join(', ') + '. ' + how); });
    on('[data-gift]', function (b) {
      chosen = b.dataset.gift;
      Array.prototype.forEach.call(screen.querySelectorAll('[data-gift]'), function (n) { n.classList.toggle('on', n === b); });
      screen.querySelector('[data-takeit]').classList.remove('wait');
      Sound.play('pop');
    });
    on('[data-takeit]', function () {
      if (!chosen || !Career.takeGift(CONFIG, save, chosen)) { Sound.play('soft'); return; }
      store();
      var q = giftParts(chosen), id = chosen;
      // a hat or a bed is only put on if the player wants: the player may like the one the player has
      if (q.slot !== 'shop' && q.slot !== 'toy') return giftUse(id);
      var mine = screen;
      celebrate(giftArt(id), giftName(id));
      setTimeout(function () { if (screen === mine) hub(); }, 1700);
    });
    Sound.play('fanfare');
  }
  function giftUse(id) {
    var q = giftParts(id);
    show('card gift', backdrop() + '<div class="sheet"><h1>' + giftName(id) + '!</h1><div class="giftbig">' + giftArt(id) + '</div>' +
      '<button class="big" data-use>' + CHECK + TEXT.giftNow + '</button><button class="plain" data-later>' + TEXT.giftLater + '</button></div>');
    on('[data-use]', function () { save.pet.wear[q.slot] = q.kind; store(); Sound.play('jackpot'); hub(); });
    on('[data-later]', function () { Sound.play('pop'); hub(); });
    root.UI.party(screen, 'confetti', 45);
    Sound.play('jackpot');
  }

  /* ---------- pick your day ---------- */
  var PICK_ART = { busy: ['grandma_happy', 'boy_happy', 'cat_happy'], calm: ['grandma_happy'], juice: ['p_lemon'], toppings: ['p_pancake_cream_berry'],
    friend: ['robot_happy'], chest: ['s_chest_medium'], waffles: ['p_waffle'], treats: ['p_pinkice'] };
  function pickScreen(offer, weather) {
    var words = TEXT.pickHow + ' ' + offer.map(function (id) { return TEXT.picks[id].join('. '); }).join('. ');
    show('card pick', '<div class="sheet"><i class="rays"></i><i class="sun"></i><h1>' + TEXT.pickTitle + '</h1><p class="weather2">' + weather + '</p><div class="picks n' + offer.length + '">' +
      offer.map(function (id, i) {
        var P = TEXT.picks[id];
        return '<button class="pickcard ' + (i % 2 ? 'b' : 'a') + '" data-take="' + id + '"><i class="rays"></i><span class="arts n' + PICK_ART[id].length + '">' + PICK_ART[id].map(function (a) { return pic(a); }).join('') + '</span>' +
          '<b>' + P[0] + '</b><i class="good">&#128077; ' + P[1] + '</i><i class="hard">&#9889; ' + P[2] + '</i><u>' + TEXT.pickIt + '</u></button>';
      }).join('') + '</div>' + SPEAKER + '</div>');
    on('[data-say]', function () { Sound.say(words); });
    on('[data-take]', function (b) {
      if (!Career.choose(CONFIG, save, b.dataset.take)) return;
      store();
      Sound.play('levelup');
      b.classList.add('taken');
      var mine = screen;
      setTimeout(function () { if (screen === mine) hub(); }, 700);
    });
    Sound.play('reveal');
  }

  /* ---------- rent, taxes, the city and the rainy-day jar ---------- */
  function jarPic() { var n = save.jarCoins || 0; return 'jar_' + (!n ? 0 : n <= 30 ? 1 : n <= 80 ? 2 : 3); }
  function billLine() {
    var B = TEXT.bills, brk = Career.breakIn(CONFIG, save), rent = Career.rentIn(CONFIG, save);
    var line = brk === 1 ? B.noise.replace('{t}', B.things[Career.broken(CONFIG, save)]) : brk === 0 ? B.breaks.replace('{t}', B.things[Career.broken(CONFIG, save)])
      : rent === 0 ? B.rentToday.replace('{n}', CONFIG.bills.rent) : rent === 1 ? B.rentSoon.replace('{n}', CONFIG.bills.rent) : '';
    return line ? '<p class="small billline">' + line + '</p>' : '';
  }
  function banker(line) { return '<div class="says">' + pic('banker_happy') + '<p>' + line + '</p></div>'; }
  function jarScreen() {
    var B = TEXT.bills, step = CONFIG.bills.jarStep;
    stopDay();
    show('jarpage', '<div class="sheet full aw"><h1>' + B.jarTitle + '</h1><i class="rays"></i><i class="podium"></i>' + pic(jarPic(), 'bigjar') + '<b class="jarcount">' + pic('coin') + ' ' + (save.jarCoins || 0) + '</b>' +
      '<div class="jarrow"><button class="big gold" data-out' + (save.jarCoins > 0 ? '' : ' disabled') + '>&minus; ' + step + '</button>' +
      '<button class="big" data-in' + (save.coins > 0 ? '' : ' disabled') + '>+ ' + step + '</button></div><p>' + B.jarWhy.replace('{n}', CONFIG.bills.repair) + '</p>' + coinsPill('coins') +
      SPEAKER + '<button class="big" data-back>' + CHECK + TEXT.close + '</button></div>');
    on('[data-say]', function () { Sound.say(B.jarTitle + '. ' + B.jarWhy.replace('{n}', CONFIG.bills.repair)); });
    on('[data-in]', function () { if (Career.jarMove(CONFIG, save, 1)) { store(); Sound.play('coin'); } jarScreen(); });
    on('[data-out]', function () { if (Career.jarMove(CONFIG, save, -1)) { store(); Sound.play('pop'); } jarScreen(); });
    on('[data-back]', hub);
  }
  function cityScreen() {
    var B = TEXT.bills, parts = CONFIG.bills.city, n = Career.built(CONFIG, save), every = CONFIG.bills.cityEvery;
    var done = n >= parts.length, share = done ? 1 : ((save.taxPaid || 0) % every) / every;
    stopDay();
    show('citypage', '<div class="sheet full"><i class="hill"></i><h1>' + B.cityTitle + '</h1><p class="why">' + B.cityWhy + '</p><div class="cityview">' +
      parts.map(function (id, i) { return '<figure class="' + (i < n ? 'up' : 'not') + '">' + pic('city_' + id) + '<figcaption>' + B.parts[id] + '</figcaption></figure>'; }).join('') + '</div>' +
      '<div class="nextup">' + pic('banker_happy') + '<p>' + (done ? B.allBuilt : B.next.replace('{p}', B.parts[parts[n]])) + '</p><div class="citybar"><i style="width:' + Math.round(share * 100) + '%"></i></div></div>' +
      SPEAKER + '<button class="big" data-back>' + CHECK + TEXT.close + '</button></div>');
    on('[data-say]', function () { Sound.say(B.cityTitle + '. ' + B.cityWhy + ' ' + B.citySays); });
    on('[data-back]', hub);
  }

  /* ---------- the price of the player's dish, picked each morning from level 24 ---------- */
  var CHART = '<svg viewBox="0 0 48 44"><rect x="4" y="24" width="10" height="16" rx="3" fill="#e8455f"/><rect x="19" y="14" width="10" height="26" rx="3" fill="#f5a623"/>' +
    '<rect x="34" y="4" width="10" height="36" rx="3" fill="#35a35b"/></svg>';
  var FLYER = '<svg viewBox="0 0 48 44"><g transform="rotate(-9 24 22)"><rect x="11" y="3" width="27" height="37" rx="4" fill="#fff" stroke="#8a4b22" stroke-width="3"/>' +
    '<circle cx="24.5" cy="14" r="6" fill="#f5a623"/><path d="M16 26h17M16 33h12" stroke="#2f62c9" stroke-width="3.5" stroke-linecap="round"/></g></svg>';

  /* What the player kept on each of the player's last seven days, with a mark under the days the player paid for help or flyers. */
  function chartScreen() {
    var M = TEXT.money, books = save.books || [];
    var top = Math.max.apply(null, books.map(function (b) { return b.kept; }).concat(1));
    var best = books.filter(function (b) { return b.kept === top; })[0];
    stopDay();
    show('money', '<div class="sheet full aw"><h1>' + M.title + '</h1><p class="why">' + M.how + '</p><div class="mbars">' + books.map(function (b) {
      return '<div class="mbar' + (b === best ? ' best' : '') + '"><b>' + b.kept + '</b><i style="height:' + Math.max(6, Math.round(Math.max(0, b.kept) / top * 260)) + 'px"></i><span>' +
        TEXT.dayWord + '<br>' + b.day + '</span><em>' + (b.dill ? pic('dill_face') : '') + (b.flyers ? FLYER : '') + '</em></div>';
    }).join('') + '</div>' + (best ? '<p class="bestday">' + M.best.replace('{d}', best.day).replace('{c}', best.kept) + '</p>' : '') +
      '<button class="big" data-close>' + CHECK + TEXT.close + '</button></div>');
    on('[data-close]', hub);
  }

  function flyerScreen() {
    var F = TEXT.flyer, ready = save.flyer === save.day;
    stopDay();
    show('flyers', backdrop() + '<div class="sheet"><h1>' + F.ask + '</h1><div class="flyerbig">' + FLYER + '</div><p>' + F.does.replace('{n}', CONFIG.flyer.extra) +
      '</p><p class="dillpay">' + pic('coin') + '<b>' + F.pay.replace('{n}', CONFIG.flyer.cost) + '</b></p><div class="hirerow"><button class="big plain" data-no>' + F.no +
      '</button><button class="big" data-yes>' + CHECK + (ready ? F.keep : F.yes) + '</button></div></div>');
    on('[data-yes]', function () { save.flyer = save.day; store(); Sound.play('happy'); hub(); });
    on('[data-no]', function () { save.flyer = 0; store(); hub(); });
  }

  /* Before the shop opens: is Mr. Dill worth his pay today? */
  function askHelper(then) {
    if (!Career.canHire(CONFIG, save)) return then();
    if (!save.seen.helper) return card('helper', function () { seen('helper'); askHelper(then); });
    if (save.helperAsked === save.day) return then();
    var H = TEXT.helper;
    stopDay();
    show('hire', backdrop() + '<div class="sheet"><h1>' + H.ask + '</h1>' + pic('dill', 'dillbig') + '<p>' + H.does + '</p><p class="dillpay">' +
      pic('coin') + '<b>' + H.pay.replace('{n}', CONFIG.helper.pay) + '</b></p><div class="hirerow"><button class="big plain" data-nohire>' + H.no +
      '</button><button class="big" data-hire>' + CHECK + H.yes + '</button></div></div>');
    function answer(hired) { save.helperAsked = save.day; save.hired = hired ? save.day : 0; store(); if (hired) Sound.play('happy'); then(); }
    on('[data-hire]', function () { answer(true); });
    on('[data-nohire]', function () { answer(false); });
  }

  function askPrice() {
    var info = Career.priceDay(CONFIG, save);
    if (!info) return startDay();
    if (!save.seen.price) return card('price', function () { seen('price'); askPrice(); });
    Career.setPrice(save, 'normal');
    priceScreen(info);
  }
  function priceScreen(info) {
    var pick = Career.priceNow(save), P = TEXT.price;
    var hint = info.party ? P.party : info.special ? P.special.replace('{day}', TEXT.specials[info.special][0].replace('!', '')) : P.ordinary;
    stopDay();
    show('prices', backdrop() + '<div class="sheet"><h1>' + P.title + '</h1>' + pic(dishPic(info.id), 'dishbig') +
      '<h2 class="dishname">' + esc(info.name) + '</h2><p>' + P.ask + '</p><p class="pricehint">' + hint + '</p><div class="pricerow">' +
      ['low', 'normal', 'high'].map(function (k) {
        var c = info.choices[k], many = Math.round(c.want / 2), plates = new Array(many + 1).join(pic(dishPic(info.id)));
        return '<button class="pricepick ' + k + (k === pick ? ' on' : '') + '" data-price="' + k + '"><b>' + P[k] + '</b><span>' + pic('coin') + ' ' + c.coins + '</span><i class="plates">' + plates + '</i><small>' + P.want[many - 1] + '</small></button>';
      }).join('') + '</div>' + SPEAKER + '<button class="big" data-go>' + GO + TEXT.open + '</button></div>');
    on('[data-say]', function () { Sound.say(P.title + '. ' + info.name + '. ' + P.ask.replace(/<[^>]+>/g, '') + ' ' + hint); });
    on('[data-price]', function (b) { Career.setPrice(save, b.dataset.price); Sound.play(b.dataset.price === 'high' ? 'coin' : 'pop'); priceScreen(info); });
    on('[data-go]', function () { store(); startDay(); });
  }

  /* ---------- the player's own dish ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function dishPic(id) { return 'p_' + id.split('+').join('_'); }
  function dishName() {
    function any(a) { return a[Math.floor(Math.random() * a.length)]; }
    return any(TEXT.dishFirst) + ' ' + any(TEXT.dishLast);
  }
  function dishScreen(draft) {
    var kit = homeKit();
    if (!draft) {
      var had = save.dish.id ? save.dish.id.split('+') : ['pancake', kit.toppings[0]];
      draft = { base: had[0], tops: had.slice(1), name: save.dish.name || dishName() };
    }
    var id = [draft.base].concat(MENU.TOPS.filter(function (k) { return draft.tops.indexOf(k) >= 0; })).join('+');
    var bases = ['pancake'].concat(kit.waffle ? ['waffle'] : []);
    show('dishes', '<div class="sheet full aw"><h1>' + TEXT.dishTitle + '</h1><i class="rays"></i><i class="podium"></i>' +
      pic(dishPic(id), 'dishbig') +
      '<div class="picks2">' + bases.map(function (b) { return '<button class="chip' + (draft.base === b ? ' on' : '') + '" data-base="' + b + '">' + pic('p_' + b) + '</button>'; }).join('') + '</div>' +
      '<div class="picks2 tops">' + kit.toppings.map(function (k) { return '<button class="chip' + (draft.tops.indexOf(k) >= 0 ? ' on' : '') + '" data-top="' + k + '">' + pic('k_top_' + (k === 'pinkice' ? 'pink' : k)) + '</button>'; }).join('') + '</div>' +
      '<div class="namerow"><input maxlength="18" autocomplete="off" aria-label="' + TEXT.dishName + '" value="' + esc(draft.name) + '"><button class="plain" data-shuffle aria-label="' + TEXT.dishShuffle + '">&#127922;</button><button class="plain" data-stars aria-label="' + TEXT.recipeStars + '">&#9733;</button></div>' +
      SPEAKER +
      '<button class="big" data-keep>' + CHECK + TEXT.dishSave + '</button></div>');
    var input = screen.querySelector('input');
    input.addEventListener('input', function () {                  // words only: stray symbols would look like a mistake in an order
      var clean = input.value.replace(/[<>\/\\{}\[\]()=_|~^`*#@%+";:]/g, '');
      if (clean !== input.value) input.value = clean;
      draft.name = input.value; });
    on('[data-say]', function () { Sound.say(TEXT.dishHow); });
    on('[data-base]', function (b) { draft.base = b.dataset.base; Sound.play('pop'); dishScreen(draft); });
    on('[data-top]', function (b) {
      var k = b.dataset.top, at = draft.tops.indexOf(k);
      if (at >= 0) { if (draft.tops.length > 1) draft.tops.splice(at, 1); }
      else { draft.tops.push(k); if (draft.tops.length > 2) draft.tops.shift(); }
      Sound.play('plop');
      dishScreen(draft);
    });
    on('[data-shuffle]', function () { draft.name = dishName(); Sound.play('sticker'); dishScreen(draft); });
    on('[data-stars]', function () { recipeScreen(function () { dishScreen(draft); }); });
    on('[data-keep]', function () {
      if (!Career.setDish(CONFIG, save, draft.base, draft.tops, draft.name.trim() || dishName())) { Sound.play('soft'); return; }
      store();
      Sound.play('fanfare');
      hub();
    });
  }
  function starRow(n) {
    return [0, 1, 2].map(function (k) { return '<i class="' + (k < n ? 'on' : '') + '">&#9733;</i>'; }).join('');
  }
  function recipeScreen(back) {
    var top = Object.keys(save.made).filter(function (id) { return id.indexOf('tower+blue') < 0 && id !== 'tower'; })
      .sort(function (a, b) { return save.made[b] - save.made[a]; }).slice(0, 12);
    show('recipes', backdrop() + '<div class="sheet top"><h1>' + TEXT.recipeStars + '</h1><p>' + (top.length ? TEXT.recipeHow : TEXT.recipeNone) + '</p><div class="recipegrid">' +
      top.map(function (id) {
        var n = save.made[id];
        return '<div>' + pic(dishPic(id)) + '<span>' + starRow(Career.recipeStars(CONFIG, n)) + '</span><small>' + (n >= CONFIG.dish.stars[2] ? n : n + ' / ' +
          CONFIG.dish.stars.filter(function (need) { return need > n; })[0]) + '</small></div>';
      }).join('') + '</div><button class="big" data-close>' + CHECK + TEXT.close + '</button></div>');
    on('[data-close]', back);
  }

  /* ---------- new places, the Master Chef and challenge days ---------- */
  function moving(to) {
    save.seen[to] = true;
    ['wall', 'counter'].forEach(function (spot) { save.owned[spot + '.' + to] = true; save.use[spot] = to; });
    store();
    var words = to === 'fair' ? TEXT.movedFair : TEXT.movedStand;
    show('card moved', backdrop() + '<div class="sheet"><div class="badge">' + TEXT.movedBadge + '</div>' + pic('bg_wall_' + to, 'newplace') +
      '<p class="lesson">' + words + '</p>' + SPEAKER + '<button class="big" data-ok>' + CHECK + TEXT.gotIt + '</button></div>');
    on('[data-say]', function () { Sound.say(words); });
    on('[data-ok]', hub);
    Sound.play('fanfare');
    root.UI.party(screen, 'confetti', 70);
  }
  function doomCard(lv) {
    save.doom = lv;
    store();
    var left = 30 - lv, words = TEXT.doomLine[lv];
    show('card doom', backdrop() + '<div class="sheet"><div class="badge">' + TEXT.doomBadge + '</div>' + pic(lv >= 27 ? 'boss_angry' : 'boss_happy', 'doomface') +
      '<h1>' + TEXT.doomTitle[lv] + '</h1><p class="lesson">' + words + '</p><div class="countbig">' + left + '</div><p>' + (left === 1 ? TEXT.doomCountOne : TEXT.doomCount) + '</p>' +
      SPEAKER + '<button class="big" data-ok>' + CHECK + TEXT.iAmReady + '</button></div>');
    on('[data-say]', function () { Sound.say(words); });
    on('[data-ok]', hub);
    Sound.play('doom');
  }
  var NO_TIPS = /[?&]test&notips\b/.test(location.search);      // the automated play tests read nothing
  /* The same short explanations on the screens between days. */
  function popup(key, after) {
    var t = TEXT.tips[key], box = document.createElement('div');
    box.className = 'meet popup';
    box.innerHTML = '<div class="sheet tipbox"><h1>' + t[0] + '</h1>' + pic({ secret: 's_chest_secret', rarity: 's_chest_big', trophy: 'trophy' }[key], 'face') +
      '<p class="lesson">' + t[1] + '</p>' + SPEAKER + '<button class="big" data-ok>' + CHECK + TEXT.gotIt + '</button></div>';
    screen.appendChild(box);
    box.addEventListener('click', function (e) { e.stopPropagation(); });
    box.querySelector('[data-say]').addEventListener('click', function () { Sound.say(t[1]); });
    box.querySelector('[data-ok]').addEventListener('click', function () { Sound.play('pop'); box.remove(); if (after) after(); });
    Sound.play('tip');
  }
  function faceOf(rival) { return rival === 'boss' ? 'boss' : 'rival_' + rival; }
  function battleRules(level) {
    var goal = Career.target(CONFIG, save, level);
    if (!goal.item) return TEXT.challengeHow.boss + ' ' + TEXT.challengeGoal.replace('{n}', goal.allow).replace('{s}', goal.spoil);
    var need = Career.shop(CONFIG, save).challenge;
    return TEXT.battleGoal.replace('{n}', need.need).replace('{what}', TEXT.items[need.item].toLowerCase()).replace('{a}', need.allow).replace('{s}', need.spoil);
  }
  var RIVAL_FOOD = { waffle: 'p_waffle', pancake: 'p_pancake', topped: 'p_pancake_cream_berry', ice: 'p_pinkice', muffin: 'p_muffin', smoothie: 'p_milk_berry' };
  function ruleTiles(level) {
    var goal = Career.target(CONFIG, save, level), need = goal.item ? Career.shop(CONFIG, save).challenge : goal;
    function tile(art, words, n) { return '<div>' + pic(art) + '<b>' + words.replace('{n}', n) + '</b></div>'; }
    return '<div class="rules">' + (goal.item ? tile(RIVAL_FOOD[need.item], TEXT.ruleServe, need.need) : tile('boss_happy', TEXT.ruleTricks, '')) +
      tile('grandma_angry', TEXT.ruleLeave, need.allow) + tile('k_cook_burnt', TEXT.ruleBurn, need.spoil) + '</div>';
  }
  function challengeCard(level) {
    var goal = Career.target(CONFIG, save, level), R = TEXT.rivals[goal.rival], boss = goal.rival === 'boss';
    var words = R.intro + ' ' + battleRules(level);
    show('card battle faceoff ' + goal.rival + (boss ? ' doom' : ''), '<div class="sheet"><div class="half them"><i class="rays"></i></div><div class="half us"><i class="rays"></i></div>' +
      (boss ? '<div class="badge">' + TEXT.challengeBadge + '</div>' : '') +
      '<svg class="bolt" width="768" height="1024"><path d="M-10 652 L200 596 L186 622 L420 548 L404 576 L780 452" fill="none" stroke="#fff" stroke-width="18" stroke-linejoin="round"/></svg>' +
      pic(faceOf(goal.rival), 'vsface') + '<div class="vsname them"><h1>' + R.name + '</h1><h2>' + R.title + '</h2></div>' +
      petHtml(save.pet.wear, 'happy', 'vsrosy') + '<b class="vs">' + TEXT.versus + '</b>' + '<div class="vsname us"><h1>' + esc(save.name) + '</h1></div>' +
      ruleTiles(level) +
      SPEAKER + '<button class="big" data-ok>' + (boss ? TEXT.iAmReady : TEXT.bringItOn) + '</button></div>');
    on('[data-say]', function () { Sound.say(words); });
    on('[data-ok]', function () { save.tried = save.day; store(); hub(); });
    Sound.play('rival_' + goal.rival);
  }
  /* Prizes won today are opened one after another, then on we go. */
  function prizes(list, then) {
    var p = list.shift();
    if (!p) return then();
    var s = show('present', backdrop());
    var won = list.reduce(function (a, q) { return a + q.got.coins; }, p.got.coins);
    var stars = list.reduce(function (a, q) { return a + q.got.stars; }, p.got.stars);
    var gone = false;
    function next() { if (!gone) { gone = true; prizes(list, then); } }
    root.UI.chestBox(s, p.got, { coins: save.coins - won, stars: save.stars - stars, why: p.why, button: true, close: next, opened: function (box) {
      var end = document.createElement('div');
      end.className = 'after';
      end.innerHTML = '<button class="big" data-thanks>' + CHECK + TEXT.gotIt + '</button>';
      box.appendChild(end);
      end.querySelector('[data-thanks]').addEventListener('click', function (e) { e.stopPropagation(); Sound.play('pop'); next(); });
    } });
  }

  /* Once a morning, before people would leave hungry: what is wrong, why it matters, and both ways on. */
  var warned = 0;
  function runningOut(f) {
    warned = save.day;
    var why = TEXT.shortHow.replace('{n}', f.fed).replace('{all}', f.people);
    show('card short', '<div class="sheet full"><i class="rays"></i><i class="pane"></i><h1>' + TEXT.shortTitle + '</h1>' + pic('k_mix_pancake', 'food') +
      '<div class="eats"><b>' + TEXT.shortCount.replace('{n}', f.fed).replace('{all}', f.people) + '</b><span>' + TEXT.shortEat + '</span></div>' +
      '<p class="lesson">' + TEXT.shortLeave.replace('{n}', f.people - f.fed) + '</p>' + SPEAKER + '<div class="row act"><button class="big gold" data-go>' + TEXT.buyFood + '</button>' +
      '<button class="plain" data-anyway>' + TEXT.openAnyway + '</button></div></div>');
    on('[data-say]', function () { Sound.say(why); });
    on('[data-go]', function () { supplies(); coach('[data-pickme]:not([disabled])'); });
    on('[data-anyway]', function () { teach(function () { askHelper(startDay); }); });
  }
  function seen(key) { save.seen[key] = true; store(); }

  /* ---------- the sticker book of rare friends ---------- */
  function stickers() {
    var all = VISITORS.all, met = all.filter(function (id) { return save.met[id]; }).length;
    var card_ = function (id) {
      var got = !!save.met[id];
      return '<button class="friend' + (got ? '' : ' hidden') + '" data-friend="' + id + '">' + pic(got ? id + '_happy' : id) + '<span>' + (got ? TEXT.visitors[id].name : TEXT.secret) + '</span></button>';
    };
    var pages = [];
    for (var p = 0; p < all.length; p += 9) pages.push('<div class="leaf">' + all.slice(p, p + 9).map(card_).join('') + '</div>');
    show('book stickers', backdrop() + '<div class="sheet top"><h1>' + TEXT.stickers + '</h1><p>' + TEXT.stickerCount.replace('{n}', met).replace('{all}', all.length) + '</p>' +
      '<div class="album"><div class="grid">' + pages.join('') + '</div></div>' +
      '<div class="row turns"><button class="plain" data-leaf="-1">' + BACK + '</button><span class="dots">' + pages.map(function () { return '<i></i>'; }).join('') +
      '</span><button class="plain" data-leaf="1">' + GO + '</button></div>' +
      '<p class="about">' + TEXT.stickerHow + '</p><button class="big" data-done>' + CHECK + TEXT.close + '</button></div>');
    var grid = screen.querySelector('.grid'), dots = screen.querySelectorAll('.turns .dots i'), leaf = 0;
    function mark() {
      leaf = Math.round(grid.scrollLeft / grid.clientWidth);
      Array.prototype.forEach.call(dots, function (d, i) { d.className = i === leaf ? 'on' : ''; });
    }
    grid.addEventListener('scroll', mark);
    var first = all.findIndex(function (id) { return save.met[id]; });
    if (first >= 0) grid.scrollLeft = Math.floor(first / 9) * grid.clientWidth;      // opens where the player's stickers are
    mark();
    on('[data-leaf]', function (b) {
      var to = (leaf + (+b.dataset.leaf) + pages.length) % pages.length;
      grid.scrollTo({ left: to * grid.clientWidth, behavior: 'smooth' });
      root.UI.anim(grid.children[to], 'turning', 500);
    });
    on('[data-friend]', function (b) {
      var id = b.dataset.friend, got = !!save.met[id];
      screen.querySelector('.about').textContent = got ? TEXT.stickerHow : TEXT.secret;
      if (got) { Sound.play(id === 'unicorn' ? 'magic' : 'v_' + id); stickerBack(id); }
    });
    on('[data-done]', hub);
  }

  /* the back of a sticker: what that friend does for the player, in as few words as will say it */
  function stickerBack(id) {
    var v = VISITORS.byId[id], kind = id === 'pirate' ? 'chest' : v.power;
    var art = { fast: 'k_cook_pancake', cook: 'k_cook_pancake', fill: 'p_lemonade', jars: 'p_lemonade', toppings: 'k_top_berry', rescue: 'p_pancake', beam: 'k_mix_pancake',
      chest: 's_chest_big', coins: 'coin', double: 'coin', honey: 'coin', colors: 'coin', royal: 'coin' }[kind];
    var mark = { stars: '&#9733;', magic: '&#9733;', cool: '&#10052;', freeze: '&#9200;', boo: '&#9829;', rush: '&#128522;' }[kind] || '';
    var line = TEXT.buffs[kind].replace('{n}', v.coins || v.stars || v.extra);
    var wrap = document.createElement('div');
    wrap.className = 'stickerback';
    wrap.innerHTML = '<div class="back">' + pic(id + '_happy', 'who') + '<h2>' + TEXT.visitors[id].name + '</h2><small>' + TEXT.stickerGet + '</small>' +
      '<div class="buff">' + (art ? pic(art) : '<i class="' + kind + '">' + mark + '</i>') + '<b>' + line + '</b>' +
      (v.secs && kind !== 'cook' ? '<em>' + TEXT.buffSecs.replace('{n}', v.secs) + '</em>' : '') + '</div>' +
      '<button class="big" data-turnback>' + CHECK + TEXT.close + '</button></div>';
    screen.appendChild(wrap);
    Sound.play('flip');
    wrap.addEventListener('click', function (e) { if (e.target === wrap || e.target.closest('[data-turnback]')) wrap.remove(); });
  }

  /* ---------- buying food ---------- */
  var bought = {}, cart = null;
  var lessonStep = 0;                                    // the first visit is walked through: buy, guess, check
  function supplies(teaching, keep) {
    if (teaching) lessonStep = 1;
    if (!keep) cart = null;
    if (lessonStep === 1 && save.coins < Career.packCost(CONFIG, 'batter')) lessonStep = 2;
    if (teaching || !bought.day || bought.day !== save.day) bought = { day: save.day };
    var count = Career.shop(CONFIG, save).plan.length;
    var sells = Career.sells(CONFIG, save);
    var cards = sells.map(function (k) {
      var cost = Career.packCost(CONFIG, k), have = save.stock[k] || 0, low = have <= 2 * CONFIG.pack;
      var art = k === 'batter' ? 'k_mix_pancake' : k === 'lemon' ? 'k_jug_juice' : k === 'cocoa' ? 'k_jug_cocoa' : 'k_top_' + k;
      var picked = cart ? (cart[k] || 0) : 0;
      return '<div class="supply' + (low ? ' low' : '') + '">' + pic(art) + '<div class="count"><b>' + have + '</b><span>' + TEXT.haveWord + '</span></div>' +
        (low ? '<i class="lowtag">' + TEXT.low + '</i>' : '') + '<b class="what">' + TEXT.foods[k] + '</b>' + (CONFIG.spoils[k] ? '<em>' + TEXT.fruit + '</em>' : '') +
        (picked ? '<b class="picked">+' + picked * CONFIG.pack + '</b>' : '') +
        '<button class="turn" data-less="' + k + '"' + ((cart ? picked : bought[k]) > 0 ? '' : ' disabled') + '>&minus;</button>' +
        '<button class="buy" data-more="' + k + '"' + (save.coins - cartCost() >= cost ? '' : ' disabled') + '><span>+' + CONFIG.pack + pic('coin') + cost + '</span></button></div>';
    }).join('');
    show('supplies', '<div class="sheet top' + (sells.length > 9 ? ' many' : '') + '"><div class="row head"><h1>' + TEXT.buyFood + '</h1>' + coinsPill() + '</div>' +
      '<div class="who">' + pic('grandma') + (lessonStep ? '<p class="guide">' + TEXT.buySteps[lessonStep - 1] + '</p>'
        : '<p>' + (cart ? (cartCost() ? TEXT.pickNote : TEXT.pickEnough) : TEXT.customers.replace('{n}', count)) + '</p>') + '</div>' +
      '<div class="pantry">' + cards + '</div>' +
      '<div class="row act">' + (cart ? '<button class="big gold" data-commit' + (cartCost() ? '' : ' disabled') + '>' + TEXT.buyThese + ' ' + pic('coin') + cartCost() + '</button>' +
        '<button class="plain" data-clear>' + TEXT.startOver + '</button>'
        : '<button class="big gold" data-pickme' + (save.picked === save.day ? ' disabled' : '') + '>&#10024; ' + (save.picked === save.day ? TEXT.picked : TEXT.pickForMe) + '</button><button class="big" data-done>' + CHECK + TEXT.doneWord + '</button>') + '</div></div>');
    on('[data-more]', function (b) {
      var k = b.dataset.more;
      if (cart) { if (save.coins - cartCost() >= Career.packCost(CONFIG, k)) { cart[k] = (cart[k] || 0) + 1; supplies(false, true); } return; }
      if (Career.buy(CONFIG, save, k)) { bought[k] = (bought[k] || 0) + 1; store(); Sound.play('coin'); if (lessonStep === 1) lessonStep = 2; supplies(); }
    });
    on('[data-less]', function (b) {
      var k = b.dataset.less;
      if (cart) { if (cart[k] > 0) cart[k]--; supplies(false, true); return; }
      if (Career.putBack(CONFIG, save, k, bought)) { store(); supplies(); }
    });
    on('[data-pickme]', function () { if (save.picked === save.day) return; save.picked = save.day; store(); cart = Career.suggest(CONFIG, save); Sound.play('sticker'); if (lessonStep) lessonStep = 3; supplies(false, true); });
    on('[data-clear]', function () { lessonStep = 0; supplies(); });      // the one guess is used up
    on('[data-commit]', function () {
      Object.keys(cart).forEach(function (k) {
        for (var i = 0; i < cart[k]; i++) if (Career.buy(CONFIG, save, k)) bought[k] = (bought[k] || 0) + 1;
      });
      store();
      Sound.play('coin');
      lessonStep = 0;
      supplies();
      root.UI.party(screen, 'confetti', 24);
    });
    on('[data-done]', function () { lessonStep = 0; hub(); });
    if (lessonStep) coach(['[data-more="batter"]', '[data-pickme]', cartCost() ? '[data-commit]' : '[data-done]'][lessonStep - 1]);
  }

  function cartCost() {
    return cart ? Object.keys(cart).reduce(function (s, k) { return s + cart[k] * Career.packCost(CONFIG, k); }, 0) : 0;
  }

  /* ---------- the upgrade shop ---------- */
  function thingPic(it) {
    return { spot: 'k_cook_empty', irons: 'k_cook_waffle_shut', taps: 'k_cupbase', plates: 'k_plate', fast: 'clock', iron: 'k_cook_waffle', jug: 'k_jug_juice', warm: 'warmer', fridge: 'fridge', sofa: 'sofa', seat: 'seat', music: 'radio',
      cocoa: 'k_jug_cocoa', tipjar: 'tipjar', balloons: 'balloons', register: 'register', clover: 'clover', jukebox: 'jukebox', aquarium: 'aquarium',
      piggy: 'piggy', cookbook: 'cookbook', goldbell: 'goldbell', eggtimer: 'eggtimer', mixer: 'mixer', juicer: 'juicer', popper: 'popper', trophy: 'trophy' }[it.key];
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
    var slid = screen && screen.querySelector('.shelves'), from = slid ? slid.scrollTop : 0;
    show('shop', backdrop() + '<div class="sheet top">' + shopHead('kitchen') + '<div class="shelves">' + items.map(itemCard).join('') + '</div>' +
      '<button class="big" data-done>' + CHECK + TEXT.close + '</button></div>');
    screen.querySelector('.shelves').scrollTop = from;
    on('[data-tab]', function (b) { shop(b.dataset.tab); });
    on('[data-done]', hub);
    on('[data-pin]', function (b) { save.pin = save.pin === b.dataset.pin ? '' : b.dataset.pin; store(); shop('kitchen'); });
    on('[data-buy]', function (b) {
      var id = b.dataset.buy;
      if (!Career.upgrade(CONFIG, save, id)) { Sound.play('soft'); root.UI.anim(b, 'wiggle', 400); return; }
      store();
      var it = Career.item(CONFIG, save, id);
      newThing = TEXT.things[it.key];
      justBought.push(it.key);
      shop('kitchen');
      celebrate(pic(thingPic(it)), TEXT.things[it.key]);
    });
    if (teaching) coach('.item .buy:not(.short)');
  }

  function isGift(id) { return ['wear', 'corner', 'shop'].some(function (g) { return CONFIG.gifts[g].indexOf(id) >= 0; }); }

  /* ---------- dressing up Rosy: try anything on for free, pay only to keep it ---------- */
  function thumb(slot, kind) {
    if (slot === 'bed') return pic(kind);
    if (slot === 'toy') return pic('toy_' + kind);
    if (slot === 'trick') return petHtml(save.pet.wear, 'happy', 'small');
    var wear = {};
    wear.fur = save.pet.wear.fur;
    wear[slot] = kind;
    var hid = CONFIG.secrets.indexOf(slot + '.' + kind) >= 0 && !save.pet.own[slot + '.' + kind];
    if (hid && slot === 'fur') return petHtml(wear, '', 'small mystery');
    if (hid) return '<div class="pet small mystery ' + slot + '">' + pic('wear_' + slot + '_' + kind) + '</div>';
    return petHtml(wear, '', 'small ' + slot);
  }
  /* the round picture on each kind of thing */
  function catFace(k) {
    if (k === 'bed') return pic('bed_teacup');
    if (k === 'toy') return pic('toy_teddy');
    if (k === 'trick') return '&#9733;';
    return pic('kind_' + k);
  }
  function dress(cat, pick) {
    if (!save.seen.pet) return card('pet', function () { seen('pet'); dress(cat, pick); });
    var it = pick && Career.petItem(CONFIG, save, cat + '.' + pick);
    var wear = {};
    Object.keys(save.pet.wear).forEach(function (k) { wear[k] = save.pet.wear[k]; });
    if (it && !it.owned && !it.secret && cat !== 'toy' && cat !== 'trick') wear[cat] = it.kind;      // trying it on
    var toys = Career.petList(save, 'toy');
    if (it && cat === 'toy' && !it.owned) toys = toys.concat(it.kind);
    var cats = Object.keys(CONFIG.pet).map(function (k) {
      return '<button class="cat' + (k === cat ? ' on' : '') + '" data-cat="' + k + '"><i class="face ' + k + '">' + catFace(k) + '</i>' + TEXT.cats[k] + '</button>';
    }).join('');
    var keys = Object.keys(CONFIG.pet[cat]), cards = keys.map(function (k) {
      var x = Career.petItem(CONFIG, save, cat + '.' + k), sale = !x.owned && !x.prize;
      var tag = x.owned ? '<em class="have' + (x.worn ? ' on' : '') + '">' + (x.worn ? CHECK : cat === 'trick' || cat === 'toy' ? CHECK : TEXT.wear) + '</em>'
        : sale ? '' : '<em class="how">' + (x.secret ? TEXT.beatRival : isGift(x.id) ? TEXT.giftTag : giftTrip(x.id) ? tripWords(giftTrip(x.id)).tag : TEXT.prize) + '</em>';
      var name = x.secret && !x.owned ? '???' : TEXT.pet[k === 'galaxy' ? cat + 'galaxy' : k];
      var rar = x.rarity ? '<i class="rar ' + x.rarity + '">' + TEXT.rarity[x.rarity] + '</i>' : '';
      var price = !sale ? '' : (pick === k ? '<button class="cost buy' + (save.coins >= x.price ? '' : ' short') + '" data-get>' + TEXT.buy + ' ' : '<em class="cost' + (save.coins >= x.price ? '' : ' short') + '">') +
        pic('coin') + x.price + (pick === k ? '</button>' : '</em>');
      return '<div class="slot"><div class="wearable ' + (x.rarity || '') + (pick === k ? ' on' : '') + (x.worn ? ' worn' : '') + (x.owned ? ' mine' : '') + '" data-thing="' + k + '" role="button">' +
        rar + thumb(cat, k) + '<span>' + name + '</span>' + tag + '</div>' + price + '</div>';
    });
    var leaves = [];
    for (var p = 0; p < cards.length; p += 3) leaves.push('<div class="leaf">' + cards.slice(p, p + 3).join('') + '</div>');

    var how = '';
    if (it && !it.owned && it.secret) how = TEXT.tips.secret[1];
    else if (it && !it.owned && it.prize && isGift(it.id)) how = TEXT.giftEarn;
    else if (it && !it.owned && giftTrip(it.id)) how = tripWords(giftTrip(it.id)).earn;
    else if (it && !it.owned && it.prize) how = TEXT.prizeHow.replace('{theme}', TEXT.themes[Career.THEMES.filter(function (th) { return Career.SET_PRIZE[th] === cat + '.' + pick; })[0]]);
    var shown = pick || Object.keys(CONFIG.pet[cat]).filter(function (k) { return Career.petItem(CONFIG, save, cat + '.' + k).worn; })[0];
    var shownIt = shown && Career.petItem(CONFIG, save, cat + '.' + shown);
    var label = shownIt && !(shownIt.secret && !shownIt.owned) ? '<b class="wearing">' + TEXT.pet[shown === 'galaxy' ? cat + 'galaxy' : shown] + (shownIt.owned ? ' ' + CHECK : '') + '</b>' : '';
    var pinBtn = it && !it.owned && !it.prize ? '<button class="pin' + (save.pin === 'pet.' + it.id ? ' on' : '') + '" data-pin>' + JAR + '<span>' + TEXT.saveFor + '</span></button>' : '';

    var slid = screen && screen.querySelector('.wearables'), from = slid && slid.dataset.cat === cat ? slid.scrollLeft : null;
    show('dress', '<div class="sheet top">' + shopHead('rosy') +
      '<button class="shut" data-done aria-label="' + TEXT.close + '">&#10005;</button>' +
      '<div class="stagebox"><i class="rays"></i><i class="curtain left"></i><i class="curtain right"></i><i class="valance"></i><i class="round"></i><i class="twinkle">&#10022;</i>' +
      pic(wear.bed || 'cushion', 'bedpic') + '<div class="petter">' + petHtml(wear, it && cat === 'trick' ? 'happy' : '') + '</div>' +
      '<div class="toys">' + toys.map(function (k) { return pic('toy_' + k); }).join('') + '</div>' + label + pinBtn + (how ? '<p class="how">' + how + '</p>' : '') + '</div>' + goalBar() +
      '<div class="cats">' + cats + '</div><div class="wearables" data-cat="' + cat + '">' + leaves.join('') + '</div>' +
      '<button class="turn prev" data-leaf="-1">&#9664;</button><button class="turn next" data-leaf="1">&#9654;</button></div>');
    var tray = screen.querySelector('.wearables'), at = shown ? Math.floor(keys.indexOf(shown) / 3) : 0;
    tray.scrollLeft = from === null ? Math.max(0, at) * tray.clientWidth : from;
    on('[data-leaf]', function (b) {
      var here = Math.round(tray.scrollLeft / tray.clientWidth), to = (here + (+b.dataset.leaf) + leaves.length) % leaves.length;
      tray.scrollTo({ left: to * tray.clientWidth, behavior: 'smooth' });
    });
    if (leaves.length < 2) Array.prototype.forEach.call(screen.querySelectorAll('.turn'), function (b) { b.style.display = 'none'; });
    on('.rar', function (b) { popup(b.classList.contains('secret') ? 'secret' : 'rarity'); });
    if (!save.seen.rarity && !NO_TIPS) { seen('rarity'); popup('rarity'); }
    if (it && cat === 'trick') root.UI.anim(screen.querySelector('.stagebox .petter'), it.kind, 1100);
    pet();
    on('[data-tab]', function (b) { shop(b.dataset.tab); });
    on('[data-done]', hub);
    on('[data-cat]', function (b) { dress(b.dataset.cat); });
    on('[data-thing]', function (b) {
      var k = b.dataset.thing;
      if (Career.petWear(CONFIG, save, cat + '.' + k)) store();      // the player's already: on or off
      dress(cat, k);
      var x = Career.petItem(CONFIG, save, cat + '.' + k);
      if (x.secret && !x.owned) { Sound.play('mystery'); popup('secret'); }
    });
    on('[data-pin]', function () { var id = 'pet.' + it.id; save.pin = save.pin === id ? '' : id; store(); dress(cat, pick); });
    on('[data-get]', function (b) {
      if (!Career.petBuy(CONFIG, save, it.id)) { Sound.play('soft'); root.UI.anim(b, 'wiggle', 400); return; }
      store();
      newThing = TEXT.pet[it.kind === 'galaxy' ? it.slot + 'galaxy' : it.kind];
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
  // the middle of each thing in room(): the star sits right on it (the lights hang lower once a set is bought)
  var SPARK = { wall: [642, 318], lights: [150, 186], art: [384, 350], plant: [66, 512], counter: [150, 556], rosy: [500, 590] };
  function decorate(teaching, spot, choice) {
    var look = { use: {} };
    Career.SPOTS.forEach(function (k) { look.use[k] = save.use[k] || 'cozy'; });
    var tray = '';
    if (spot === 'rosy') return dress('hat');
    if (spot) {
      var chosen = choice || look.use[spot];
      look.use[spot] = chosen;
      var themes = ['cozy'].concat(Career.THEMES.filter(function (t) { return Career.levelOf(CONFIG, save) >= (CONFIG.themeAt[t] || 0); }));
      themes = themes.concat(['stand', 'fair'].filter(function (t) { return (spot === 'wall' || spot === 'counter') && Career.owns(save, spot, t); }));
      tray = themes.map(function (t) {
        var owned = Career.owns(save, spot, t);
        var art = spot === 'wall' ? 'bg_wall' + (t === 'cozy' ? '' : '_' + t) : spot === 'counter' ? 'counter' + (t === 'cozy' ? '' : '_' + t)
          : spot === 'art' && t !== 'cozy' ? 'art_' + t : spot === 'plant' && t !== 'cozy' ? 'plant_' + t : '';
        var swatch = art ? pic(art) : spot === 'lights' && t !== 'cozy' ? '<div class="mini">' + root.UI.lights(t) + '</div>' : '<div class="none"></div>';
        return '<button class="choice' + (chosen === t ? ' on' : '') + '" data-pick="' + t + '">' + swatch + '<span>' + TEXT.themes[t] + '</span>' + (Career.rarity(CONFIG, t === 'cozy' ? 0 : Career.decorPrice(CONFIG, spot, t) || 0) ? '<i class="rar ' + Career.rarity(CONFIG, Career.decorPrice(CONFIG, spot, t)) + '">' + TEXT.rarity[Career.rarity(CONFIG, Career.decorPrice(CONFIG, spot, t))] + '</i>' : '') +
          (owned ? CHECK : '<small>' + pic('coin') + Career.decorPrice(CONFIG, spot, t) + '</small>') + '</button>';
      }).join('');
    }
    var needBuy = spot && !Career.owns(save, spot, look.use[spot]);
    var price = needBuy ? Career.decorPrice(CONFIG, spot, look.use[spot]) : 0;
    var sparks = ['wall', 'lights', 'art', 'plant', 'counter', 'rosy'].map(function (k) {
      var y = SPARK[k][1];
      return '<button class="spot' + (spot === k ? ' on' : '') + '" style="left:' + (SPARK[k][0] - 56) + 'px;top:' + (y - 56) + 'px" data-spot="' + k + '">' +
        '<svg viewBox="-8 -5 80 80"><path d="M32 8l7 20 20 7-20 7-7 20-7-20-20-7 20-7z"/></svg><span>' + TEXT.spots[k] + '</span></button>';
    }).join('');
    var row = screen && screen.querySelector('.tiles'), slid = row && row.dataset.row === spot ? row.scrollLeft : null;
    show('deco', room(look) + sparks + '<h1 class="decotitle">' + TEXT.decorate + '</h1><div class="hubpills">' + coinsPill() + '</div>' +
      '<div class="dock">' + (tray ? '<div class="tiles" data-row="' + spot + '">' + tray + '</div>' : '<p class="hintline">' + TEXT.cardDecor + '</p>') +
      '<div class="row">' + (needBuy ? '<button class="big gold' + (save.coins >= price ? '' : ' short') + '" data-get>' + TEXT.buy + ' ' + pic('coin') + price + '</button>' : '') +
      '<button class="plain" data-done>' + CHECK + TEXT.close + '</button></div></div>');
    root.UI.room(screen.querySelector('.hubroom'), { wall: look.use.wall, art: look.use.art, plant: look.use.plant, lights: look.use.lights, up: save.up }, HUB_DROP);
    row = screen.querySelector('.tiles');
    if (row) {
      var on_ = row.querySelector('.choice.on');
      if (slid !== null) row.scrollLeft = slid;
      else if (on_) row.scrollLeft = on_.offsetLeft - (row.clientWidth - on_.offsetWidth) / 2;
    }
    on('[data-spot]', function (b) { decorate(false, b.dataset.spot); });
    on('.rar', function () { popup('rarity'); });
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
    pancake: { text: 'cardPancake', book: 'bookPancake', art: ['k_mix_pancake', 'k_cook_pancake', 'p_pancake'], who: 'grandma', want: ['pancake'] },
    cream: { text: 'cardCream', book: 'bookCream', art: ['k_top_cream', 'p_pancake_cream'], who: 'boy', want: ['pancake+cream'] },
    lemon: { text: 'cardLemon', book: 'bookLemon', art: ['k_jug_juice', 'p_lemon'], who: 'girl', want: ['lemon'], force: pickUp() },
    bin: { text: 'cardBin', book: 'bookBin', art: ['p_pancake_cream', 'k_bin'], who: 'man', want: ['pancake'],
      setup: function (shop) { shop.plates[0] = { base: 'pancake', tops: ['cream'] }; },
      force: function (shop) { return shop.hand ? 'bin' : 'plate0'; }, doneOn: 'bin' },
    berry: { text: 'cardBerry', book: 'bookBerry', art: ['k_top_berry', 'p_pancake_berry'], who: 'girl', want: ['pancake+berry'] },
    waffle: { text: 'cardWaffle', book: 'bookWaffle', art: ['k_mix_waffle', 'k_cook_waffle_shut', 'p_waffle'], who: 'man', want: ['waffle'] },
    spot: { text: 'cardSpot', book: 'bookSpot', art: ['k_cook_empty', 'k_cook_empty'], who: 'cat', want: ['pancake', 'pancake'] },
    blue: { text: 'cardBlue', book: 'bookBlue', art: ['k_top_blue', 'p_pancake_blue'], who: 'boy', want: ['pancake+blue'] },
    choc: { text: 'cardChoc', book: 'bookChoc', art: ['k_top_choc', 'p_pancake_choc'], who: 'woman', want: ['pancake+choc'] },
    cocoa: { text: 'cardCocoa', book: 'bookCocoa', art: ['k_jug_cocoa', 'p_cocoa'], who: 'grandma', want: ['cocoa'], force: pickUp() },
    banana: { text: 'cardBanana', book: 'bookBanana', art: ['k_top_banana', 'p_pancake_banana'], who: 'girl', want: ['pancake+banana'] },
    sprinkle: { text: 'cardSprinkle', book: 'bookSprinkle', art: ['k_top_sprinkle', 'p_pancake_sprinkle'], who: 'boy', want: ['pancake+sprinkle'] },
    ice: { text: 'cardIce', book: 'bookIce', art: ['k_top_pink', 'p_pinkice'], who: 'girl', want: ['pinkice'] },
    muffin: { text: 'cardMuffin', book: 'bookMuffin', art: ['k_mix_muffin', 'k_cook_muffin', 'p_muffin'], who: 'boy', want: ['muffin'] },
    cupcake: { text: 'cardCupcake', book: 'bookCupcake', art: ['p_muffin', 'k_frost_fpink', 'k_deco_cherry', 'p_cupcake_fpink_cherry'], who: 'girl', want: ['cupcake+fpink+cherry'] },
    smoothie: { text: 'cardSmoothie', book: 'bookSmoothie', art: ['k_jug_milk', 'k_top_berry', 'p_milk_berry'], who: 'woman', want: ['milk+berry'] },
    // the big recipes, each with its own card and a practice go the first morning it can be ordered
    berrycloud: { text: 'cardBerrycloud', book: 'bookBerrycloud', art: ['k_top_cream', 'k_top_berry', 'k_top_blue', 'p_pancake_cream_berry_blue'], who: 'grandma', want: ['pancake+cream+berry+blue'] },
    choconana: { text: 'cardChoconana', book: 'bookChoconana', art: ['k_top_cream', 'k_top_choc', 'k_top_banana', 'p_waffle_cream_choc_banana'], who: 'boy', want: ['waffle+cream+choc+banana'] },
    dream: { text: 'cardDream', book: 'bookDream', art: ['k_top_cream', 'k_top_berry', 'k_top_pink', 'p_waffle_cream_berry_pinkice'], who: 'girl', want: ['waffle+cream+berry+pinkice'] },
    rainbow: { text: 'cardRainbow', book: 'bookRainbow', art: ['k_top_sprinkle', 'k_top_vanilla', 'k_top_pink', 'p_pancake_sprinkle_vanilla_pinkice'], who: 'woman', want: ['pancake+sprinkle+vanilla+pinkice'] },
    split: { text: 'cardSplit', book: 'bookSplit', art: ['k_top_banana', 'k_top_vanilla', 'k_top_pink', 'p_waffle_banana_vanilla_pinkice'], who: 'man', want: ['waffle+banana+vanilla+pinkice'] },
    tower: { text: 'cardTower', book: 'bookTower', art: ['p_pancake', 'p_pancake', 'p_tower', 'p_tower_cream_blue'], who: 'cat', want: ['tower+cream+blue'] },
    truck: { text: 'cardTruck', book: 'bookTruck', art: ['truck', 'k_mix_taco', 'k_jug_flip', 'p_taco_cheese'], who: 'girl', want: ['taco+cheese'], truck: true },
    // the beach and the night market show one more move on each of the first three visits
    beach1: { text: 'cardBeach1', book: 'bookBeach1', art: ['beach:k_tub_van', 'beach:p_waffle_van', 'beach:p_pancake_cream'], who: 'boy', want: ['waffle+van'], trip: 'beach', stage: 1 },
    beach2: { text: 'cardBeach2', book: 'bookBeach2', art: ['beach:k_tub_van', 'beach:k_tub_straw', 'beach:p_waffle_van_straw'], who: 'girl', want: ['waffle+van+straw'], trip: 'beach', stage: 2 },
    beach3: { text: 'cardBeach3', book: 'bookBeach3', art: ['beach:p_lemon', 'beach:k_tub_straw', 'beach:p_lemon_straw'], who: 'grandma', want: ['lemon+straw'], trip: 'beach', stage: 3 },
    night1: { text: 'cardNight1', book: 'bookNight1', art: ['night:k_mix_pancake', 'night:p_pancake', 'night:p_waffle'], who: 'girl', want: ['pancake'], trip: 'night', stage: 1 },
    night2: { text: 'cardNight2', book: 'bookNight2', art: ['night:p_waffle', 'night:p_waffle', 'night:p_waffle_two'], who: 'man', want: ['waffle+two'], trip: 'night', stage: 2 },
    night3: { text: 'cardNight3', book: 'bookNight3', art: ['night:p_lemon', 'night:k_tub_jelly', 'night:p_lemon_jelly'], who: 'woman', want: ['lemon+jelly'], trip: 'night', stage: 3 }
  };
  // show picking a drink up first, then handing it over
  function pickUp() {
    return function (shop) {
      return !shop.hand && shop.isFull(0) && shop.slots.some(Boolean) ? 'cup0' : shop.hint();
    };
  }
  // cards with no cooking to try
  var IDEAS = {
    shop: { text: 'cardShop', book: 'bookShop', art: ['coin', 'k_cook_empty'] },
    decor: { text: 'cardDecor', book: 'bookDecor', art: ['art_rainbow', 'plant_beach'] },
    supplies: { text: 'cardSupplies', book: 'bookSupplies', art: ['coin', 'k_top_berry'] },
    hints: { text: 'cardHints', book: 'bookHints', art: ['k_jug_juice', 'p_lemon'] },
    goals: { text: 'cardGoals', book: 'bookGoals', art: ['s_chest_medium', 'banker_happy'] },
    stickers: { text: 'cardStickers', book: 'bookStickers', art: ['robot_happy', 'pirate_happy', 'fairy_happy'] },
    pet: { text: 'cardPet', book: 'bookPet', art: ['pet_gold_happy', 'toy_duck'] },
    stars: { text: 'cardStars', book: 'bookStars', art: ['grandma_happy', 'coin'] },
    pick: { text: 'cardPick', book: 'bookPick', art: ['grandma_happy', 'p_lemon'] },
    party: { text: 'cardParty', book: 'bookParty', art: ['p_pancake_cream', 'p_lemon', 'p_waffle', 's_chest_medium'] },
    gift: { text: 'cardGift', book: 'bookGift', art: ['pet_gold_happy', 'shelf_cake', 'toy_penguin'] },
    dish: { text: 'cardDish', book: 'bookDish', art: ['k_top_cream', 'k_top_berry', 'p_pancake_cream_berry'] },
    sheet: { text: 'cardSheet', book: 'bookSheet', art: ['coin', 'k_mix_pancake'] },
    price: { text: 'cardPrice', book: 'bookPrice', art: ['p_pancake_cream_berry', 'coin'] },
    rent: { text: 'cardRent', book: 'bookRent', art: ['banker_happy', 'coin'] },
    taxes: { text: 'cardTaxes', book: 'bookTaxes', art: ['coin', 'city_park'] },
    jar: { text: 'cardJar', book: 'bookJar', art: ['coin', 'jar_2'] },
    helper: { text: 'cardHelper', book: 'bookHelper', art: ['dill', 'p_lemon', 'coin'] },
    chart: { text: 'cardChart', book: 'bookChart', art: ['coin', 'jar_2'] },
    flyers: { text: 'cardFlyers', book: 'bookFlyers', art: ['coin', 'grandma_happy'] }
  };
  function lesson(key) { return LESSONS[key] || IDEAS[key]; }

  /* What the player owns, as it is in the shop at home, whatever today is. */
  function homeKit() { return Logic.kit(CONFIG, save.up, { level: Career.levelOf(CONFIG, save) }); }

  function pending() {
    var trip = Career.tripDay(CONFIG, save);             // a trip has its own lessons only
    if (trip) {
      var mine = trip === 'truck' ? 'truck' : trip + Career.tripStage(save, trip);
      return save.seen[mine] ? [] : [mine];
    }
    var list = ['pancake', 'lemon'];
    if (save.daysPlayed >= 1) list.push('bin');
    ['cream', 'berry', 'blue', 'choc', 'banana', 'sprinkle'].forEach(function (k) { if (Career.on(CONFIG, save, k) || save.up[k]) list.push(k); });
    if (Career.waffleOn(CONFIG, save)) list.push('waffle');
    ['spot', 'cocoa'].forEach(function (k) { if (save.up[k]) list.push(k); });
    var sweets = homeKit().sweets;
    ['ice', 'muffin', 'smoothie'].forEach(function (k) { if (sweets[k]) list.push(k); });
    var kit = homeKit();
    if (kit.cupcake) list.push('cupcake');
    Object.keys(CONFIG.bigAt).forEach(function (k) { if (Logic.available(kit, LESSONS[k].want[0])) list.push(k); });
    return list.filter(function (k) { return !save.seen[k]; });
  }

  var taught = '';                                       // a new food practised this morning
  function teach(then) {
    var key = pending()[0];
    if (!key) return then();
    card(key, function () {
      tryIt(key, function () {
        seen(key);
        if (LESSONS[key] && ['pancake', 'lemon', 'bin', 'cream', 'spot'].indexOf(key) < 0) taught = key;
        teach(then);
      });
    });
  }

  function artRow(art) {
    return '<div class="artrow n' + art.length + '">' + art.map(function (a) { return pic(a); }).join(icon('<path class="ln" d="M6 20h28M22 8l12 12-12 12"/>', 'arrow')) + '</div>';
  }

  /* a card says it in a line or two; the speaker button reads the whole lesson */
  function shortLines(key, full) {
    var line = full === TEXT.bookGold ? full : TEXT.short[key] || full;
    return '<p class="lesson' + (line.length > 60 ? ' long' : '') + '">' + line.replace(/(\S+) /g, function (m, w) { return /[.!?]$/.test(w) && !/^(Mr|Mrs|Ms|Dr)\.$/.test(w) ? w + '<br>' : m; }) + '</p>';
  }
  function card(key, next) {
    var L = lesson(key);
    stopDay();
    show('card news11', '<div class="sheet full"><i class="rays"></i><i class="pane"></i><div class="badge">' + TEXT.newBadge + '</div>' + artRow(L.art) +
      shortLines(key, TEXT[L.text]) + SPEAKER + '<button class="big" data-ok>' + CHECK + TEXT.gotIt + '</button></div>');
    on('[data-say]', function () { Sound.say(TEXT[L.text]); });
    on('[data-ok]', next);
    Sound.play('happy');
  }

  function look() {
    return { wall: save.use.wall, counter: save.use.counter, art: save.use.art, plant: save.use.plant, lights: save.use.lights,
      up: save.up, fresh: justBought, wear: save.pet.wear, toys: Career.petList(save, 'toy'), tricks: Career.petList(save, 'trick') };
  }

  function tryIt(key, next) {
    var L = LESSONS[key];
    clear();
    var kit = L.truck ? Logic.kit(CONFIG, save.up, { level: Career.levelOf(CONFIG, save), truck: true })
      : L.trip ? Logic.kit(CONFIG, save.up, { level: Career.levelOf(CONFIG, save), trip: L.trip, tripStage: L.stage }) : homeKit();
    root.TRIPS.skin(L.trip || '');
    var shop = new Logic.Shop(CONFIG, save.day, { practice: true, kit: kit, customers: [{ at: 0.2, who: L.who, want: L.want }] });
    if (L.setup) L.setup(shop);
    if (L.truck) { shop.truck = Career.truckDay(CONFIG, save) || CONFIG.truck.places[0]; shop.trip = 'truck'; }
    if (L.trip) shop.trip = L.trip;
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
    root.TRIPS.skin(day.trip === 'truck' ? '' : day.trip || '');
    if (taught && day.plan.length && Logic.available(day.kit, LESSONS[taught].want[0])) day.plan[0].want = LESSONS[taught].want.slice();
    if (save.patient) day.until.freeze = Infinity;     // cheat menu: nobody leaves
    if (save.noburn) day.until.cool = Infinity;        // cheat menu: nothing burns
    view = makeView(day);
    paused = false;
    root.SHOW.opening(stage, TEXT.openWord);
    Sound.play('bell');
  }

  function makeView(shop) {
    return new ShopView(stage, shop, {
      shopName: save.name, muted: save.muted, baseCoins: save.coins, baseStars: save.stars, look: look(), compliment: !!newThing, onMenu: menu,
      intro: save.seen.rare || Object.keys(save.met).length ? null : {
        html: function (who) {
          var v = TEXT.visitors[who];
          return '<div class="sheet"><div class="badge">' + TEXT.meetBadge + '</div>' + pic(who + '_happy', 'face') +
            '<h1>' + TEXT.isHere.replace('{n}', v.name) + '</h1><p class="lesson">' + TEXT.meetHow + '</p><p class="power">' + v.power + '</p>' +
            SPEAKER + '<button class="big" data-ok>' + CHECK + TEXT.gotIt + '</button></div>';
        },
        done: function () { seen('rare'); }
      },
      tips: NO_TIPS ? null : { seen: function (k) { return !!save.seen['tip_' + k]; }, done: function (k) { seen('tip_' + k); } },
      regularIntro: save.seen.regular ? null : {
        html: function (them) {
          return '<div class="sheet"><div class="badge">' + TEXT.regularBadge + '</div>' + pic(them.who + '_happy', 'face') + '<h1>' + them.name + '</h1>' +
            '<p class="lesson">' + TEXT.regularHow.replace('{n}', them.name) + '</p>' + SPEAKER + '<button class="big" data-ok>' + CHECK + TEXT.gotIt + '</button></div>';
        },
        done: function () { seen('regular'); }
      },
      outIntro: save.seen.out ? null : {
        html: function () {
          return '<div class="sheet"><div class="badge">' + TEXT.newBadge + '</div><h1>' + TEXT.soldOut + '</h1>' +
            '<div class="demo"><span class="want">' + pic('p_pancake') + '</span><span class="want out">' + pic('p_lemon') + '<b class="sign">' + TEXT.soldSign + '</b></span></div>' +
            '<p class="lesson">' + TEXT.outHow + '</p>' + SPEAKER + '<button class="big" data-ok>' + CHECK + TEXT.gotIt + '</button></div>';
        },
        done: function () { seen('out'); }
      },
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
    root.TRIPS.skin('');
    paused = false;
  }

  function menu(id, v) {
    if (id === 'mute') {
      save.muted = !save.muted;
      if (!save.muted && save.noMusic && save.noFx) save.noMusic = save.noFx = false;
      applySound();
      v.showMute(save.muted);
      store();
    } else if (id === 'pause') pause();
    else if (id === 'help') { paused = true; Sound.sizzle(null); book(resume); }
  }

  function parts(s, after) {
    function paint() {
      Array.prototype.forEach.call(s.querySelectorAll('[data-part]'), function (b) {
        var part = b.dataset.part;
        (b.querySelector('span') || b).textContent = soundLabel(part);
        b.classList.toggle('off', part === 'music' ? !musicOn() : !fxOn());
      });
    }
    paint();
    on('[data-part]', function (b) {
      flip(b.dataset.part);
      paint();
      if (after) after();
      Sound.play('ding');
    });
  }

  function pause() {
    if (!view || view.shop.practice) return;
    view.letGo();
    var counting = view.board.querySelector('.countdown');
    if (counting) counting.remove();
    Array.prototype.forEach.call(view.board.querySelectorAll('.announce'), function (n) { n.remove(); });      // a banner must not cover the menu
    paused = true;
    Sound.sizzle(null);
    var st = view.shop.stats;
    function chip(art, value, label) { return '<div class="chip">' + art + '<b>' + value + '</b><span>' + label + '</span></div>'; }
    var s = show('pause', '<div class="sheet full"><i class="rays"></i><h1>' + TEXT.paused + '</h1>' +
      '<div class="medal">' + petHtml(save.pet.wear, 'nap', 'midrosy') + '</div>' +
      '<div class="chips">' + chip(pic('grandma_happy'), st.served + '/' + view.shop.plan.length, TEXT.servedShort) +
      chip(pic('coin'), st.moneyIn, TEXT.earned) + chip('<i class="bigstar">&#9733;</i>', st.stars, st.stars === 1 ? TEXT.pauseStar : TEXT.pauseStars) + '</div>' +
      '<button class="big" data-resume>' + GO + TEXT.resume + '</button>' +
      '<div class="row duo"><button class="tile how" data-how><i>?</i><span>' + TEXT.help + '</span></button>' +
      '<button class="tile snd" data-part="music"><i>&#9835;</i><span>' + soundLabel('music') + '</span></button>' +
      '<button class="tile snd" data-part="fx"><i>&#128276;&#xFE0E;</i><span>' + soundLabel('fx') + '</span></button></div>' +
      '<button class="plain again" data-restart>' + AGAIN + '<span>' + TEXT.restartDay + '</span></button></div>');
    on('[data-resume]', resume);
    on('[data-how]', function () { book(resume); });
    parts(s, function () { view.showMute(save.muted); });
    on('[data-restart]', function (b) {               // asks once more, so a stray tap loses nothing
      if (b.classList.contains('sure')) return startDay();
      b.classList.add('sure');
      b.querySelector('span').textContent = TEXT.sure;
    });
  }
  /* Three, two, one, so nothing burns while the player finds the player's place. */
  function resume() {
    clear();
    if (!view || view.shop.practice) { paused = false; return; }
    paused = true;
    var mine = view, n = 3, node = document.createElement('div');
    node.className = 'countdown';
    node.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    mine.board.appendChild(node);
    (function next() {
      if (view !== mine || !node.isConnected) return;
      if (!n) { node.remove(); paused = false; return; }
      node.innerHTML = '<b>' + n + '</b>';
      Sound.play('three', n === 1 ? 1.5 : 1);
      n--;
      setTimeout(next, 600);
    })();
  }

  /* The picture book of everything unlocked so far. */
  function book(back) {
    var keys = ['pancake', 'cream', 'lemon', 'bin', 'berry', 'waffle', 'spot', 'blue', 'choc', 'cocoa', 'banana', 'sprinkle', 'ice', 'muffin', 'cupcake', 'smoothie', 'helper', 'chart', 'flyers', 'truck', 'beach1', 'beach2', 'beach3', 'night1', 'night2', 'night3', 'berrycloud', 'choconana', 'dream', 'rainbow', 'split', 'tower', 'stars', 'sheet', 'shop', 'pet', 'decor', 'supplies', 'hints', 'goals', 'stickers', 'pick', 'party', 'dish', 'price', 'rent', 'taxes', 'jar', 'gift'];
    var pages = keys.filter(function (k) { return k === 'pancake' || k === 'cream' || k === 'lemon' || k === 'stars' || save.seen[k]; });
    var at = 0;
    function page() {
      var key = pages[at], L = lesson(key), canTry = !!LESSONS[key];
      var steps = key === 'pancake' ? TEXT.bookSteps : [];
      show('book', '<div class="sheet full aw"><h1>' + TEXT[L.book] + '</h1><h2>' + (canTry ? TEXT.help : TEXT.helpOther) + '</h2><div class="steps n' + L.art.length + '">' +
        L.art.map(function (a, i) { return '<figure><span>' + pic(a) + '</span>' + (steps[i] ? '<figcaption>' + (i + 1) + '. ' + steps[i] + '</figcaption>' : '') + '</figure>'; }).join('') + '</div>' +
        '<div class="tip">' + shortLines(key, key === 'pancake' ? TEXT.bookGold : TEXT[L.text]) + '</div>' + SPEAKER +
        '<div class="row"><button class="turn" data-prev>' + BACK + '</button>' + (canTry ? '<button class="plain" data-try>' + GO + TEXT.tryIt + '</button>' : '') +
        '<button class="turn" data-next>' + GO + '</button></div>' +
        '<button class="big" data-close>' + CHECK + TEXT.close + '</button></div>');
      on('[data-say]', function () { Sound.say((key === 'pancake' ? TEXT.bookGold + ' ' : '') + TEXT[L.text]); });
      on('[data-prev]', function () { at = (at + pages.length - 1) % pages.length; page(); });
      on('[data-next]', function () { at = (at + 1) % pages.length; page(); });
      on('[data-close]', back);
      on('[data-try]', function () {
        var held = view;
        if (!held) return tryIt(key, function () { stopDay(); hub(); });
        held.board.style.display = 'none';
        view = null;
        tryIt(key, function () {
          clear();
          root.TRIPS.skin(held.shop.trip === 'truck' ? '' : held.shop.trip || '');    // the stall gets its own pictures back
          view = held; held.board.style.display = ''; paused = false;
        });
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

  var LEVEL_EXTRAS = { 9: ['jukebox', 'chart'], 10: ['aquarium'], 11: ['register'], 16: ['eggtimer'], 18: ['mixer'], 19: ['juicer', 'dill_face'], 20: ['jar_2'], 23: ['popper'] };
  function levelUp(from, to, then) {
    var box = document.createElement('div'), art = '', words = '';
    for (var n = from + 1; n <= to; n++) {
      art += pic(TEXT.levelGifts[n - 1][0]);
      var said = TEXT.levelGifts[n - 1][1].replace(/!$/, ''), cut = said.match(/^(.*?)(,| and )\s*(.*)$/);
      words += '<p>' + (cut ? cut[1] : said) + '!</p>' + (cut ? '<span>+ ' + cut[3].replace(/^(the|your|a|an) /, '').replace(/ and (your |the |a |an )?/g, ' + ') + '</span>' : '');
    }
    box.className = 'meet popup lvup';
    var sides = (to - from === 1 ? LEVEL_EXTRAS[to] || [] : []).map(function (k, i) {
      return k === 'chart' ? '<span class="chart"><i></i><i></i><i></i></span>' : pic(k, 'extra ' + (i ? 'right' : 'left'));
    }).join('');
    box.innerHTML = '<i class="rays"></i><h1>' + TEXT.levelWord + '</h1><b class="lvnum">' + to + '</b><span class="shade"></span><div class="podium"></div><span class="glow"></span>' +
      '<div class="prizeart' + (to - from > 1 ? ' two' : '') + '">' + art + '</div>' + sides + '<div class="lvwhat">' + words + '</div><button class="big" data-yay>' + TEXT.yay + '</button>';
    screen.appendChild(box);
    box.addEventListener('click', function (e) { e.stopPropagation(); });
    box.querySelector('[data-yay]').addEventListener('click', function () { Sound.play('pop'); box.remove(); then(); });
    Sound.play('fanfare');
    setTimeout(function () { Sound.play('levelup'); }, 500);
    root.UI.party(box, 'confetti', 90);
  }
  /* Shrinks a tall sheet until it ends above the given line. Pictures load late, so it is measured again after them. */
  function fitAbove(sheet, bottom) {
    function fit() {
      var k = Math.min(1, (bottom - sheet.offsetTop) / sheet.offsetHeight);
      if (k === 1) return;
      sheet.classList.add('tight');
      k = Math.min(1, (bottom - sheet.offsetTop) / sheet.offsetHeight);
      sheet.style.transformOrigin = '50% 0';
      sheet.style.scale = k.toFixed(3);
    }
    fit();
    Array.prototype.forEach.call(sheet.querySelectorAll('img'), function (i) { if (!i.complete) i.addEventListener('load', fit); });
  }
  function billRows(r, row) {
    var b = r.bills, B = TEXT.bills;
    return (b.rent ? row('out', pic('coin'), '&minus;', B.rent, b.rent) : '') +
      (b.tax ? row('out', pic('city_park'), '&minus;', B.tax, b.tax) : '') +
      (b.repair ? row('out', pic('jar_2'), '&minus;', (b.fromJar ? B.repairJar.replace('{j}', b.fromJar) : B.repair).replace('{t}', B.things[b.thing]), b.repair - b.fromJar) : '') +
      (b.helped ? row('in', pic('coin'), '+', TEXT.gift, b.helped) : '');
  }
  function billNotes(r) {
    var b = r.bills, B = TEXT.bills;
    function line(art, text) { return '<div class="trophyline billnote">' + pic(art) + '<span>' + text + '</span></div>'; }
    return (b.stars ? line('jar_1', B.ready.replace('{n}', b.stars)) : '') +
      (b.built ? line('city_' + b.built, B.built.replace('{p}', B.parts[b.built].toLowerCase())) : '');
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
    var had = Math.max(0, save.coins - Math.max(0, r.trip ? r.kept : r.moneyIn));   // the player's wallet before today
    var share = st.served / Math.max(1, r.total), rating = share >= 0.9 ? 3 : share >= 0.65 ? 2 : 1;
    var medals = [1, 2, 3].map(function (n) { return '<i class="' + (n <= rating ? 'on' : '') + '"><svg viewBox="0 0 100 100"><path d="M50 6 62 37 95 39 69 60 78 92 50 74 22 92 31 60 5 39 38 37Z"/></svg></i>'; }).join('');
    var left = r.kept - r.bills.paid - (r.helper ? r.helper.pay : 0) - (r.flyers ? r.flyers.pay : 0);
    var lamps = ['#ffd23f', '#ff7d9c', '#7be0ff', '#ffd23f', '#a5f08a', '#ff7d9c', '#ffd23f', '#7be0ff'].map(function (c, i) {   // the string of lights
      var x = 40 + i * 98, y = Math.round(34 + 66 * (1 - Math.pow((x - 384) / 384, 2)));
      return '<g fill="' + c + '"><circle cx="' + x + '" cy="' + y + '" r="26" opacity=".28"/><circle cx="' + x + '" cy="' + y + '" r="12"/></g>';
    }).join('');
    var news = r.stickers.length ? '<div class="stickernews">' + r.stickers.map(function (id) { return pic(id + '_happy'); }).join('') + '<span><em>' + TEXT.sticker + '</em><b>' +
      (r.stickers.length === 1 ? TEXT.visitors[r.stickers[0]].name : '') + '</b></span></div>' : '';
    var sky = '';
    for (var k = 0; k < 50; k++) sky += '<u style="left:' + (k * 157) % 760 + 'px;top:' + (k * 89 + (k % 7) * 23) % 300 + 'px"></u>';
    var s = show('closing', '<div class="evening">' + sky + pic('city_skyline', 'skyline') + '<span class="counter"></span><i class="rays"></i><svg width="768" height="140"><path d="M-10 20 Q384 150 780 20" fill="none" stroke="#3a2050" stroke-width="5"/>' + lamps + '</svg></div>' + backdrop() + '<div class="daytop"><div class="rating">' + medals + '</div><h1>' + TEXT.dayDone.replace('{n}', r.day) +
      '</h1></div><div class="sheet clip">' +
      row('in', pic('coin'), '', TEXT.moneyIn, r.moneyIn) +
      row('out', pic(!r.trip ? 'k_mix_pancake' : r.trip.kind === 'truck' ? 'k_mix_taco' : r.trip.kind + ':k_mix_pancake'), '&minus;', TEXT.onFood, r.food) +
      billRows(r, row) +
      (r.helper ? row('out', pic('dill_face'), '&minus;', TEXT.helper.wage, r.helper.pay) : '') +
      (r.flyers ? row('out', FLYER, '&minus;', TEXT.flyer.wage, r.flyers.pay) : '') +
      (left < 0 ? row('keep', JAR, '', r.bills.paid || r.helper || r.flyers ? TEXT.bills.paidOut : TEXT.stocked, -left) : row('keep', pic('jar_3', 'bigjar'), '', TEXT.keep, left)) +
      (r.gift ? row('in', pic('coin'), '+', TEXT.gift, r.gift) : '') +
      '<div class="tally"><span class="starsum">&#9733; ' + TEXT.stars + ' +<b>0</b></span><span class="jarsum">' + pic('coin') + ' ' + TEXT.jar + ' <b>' + had + '</b></span></div>' +
      (r.goalDone ? '<div class="goalwin">&#9733; ' + TEXT.goalDone + '</div>' : '') +
      (r.challenge ? '<div class="trophyline">' + pic(faceOf(r.challenge.rival) + (r.challenge.rival === 'boss' ? (r.challenge.won ? '_sad' : '_happy') : '_happy')) + '<span>' +
        (r.challenge.rival === 'boss' ? (r.challenge.won ? TEXT.bossWon : TEXT.bossLost) : TEXT.rivals[r.challenge.rival][r.challenge.won ? 'win' : 'lose']) + '</span></div>' : '') +
      (r.regular ? '<div class="trophyline">' + pic(r.regular.id + '_happy') + '<span>' + (r.regular.prize ? TEXT.regularGift.replace('{n}', r.regular.name)
        : r.regular.next ? TEXT[r.regular.hearts === 1 ? 'regularHeartOne' : 'regularHeart'].replace('{n}', r.regular.name).replace('{h}', r.regular.hearts).replace('{m}', r.regular.next - r.regular.hearts) : '') + '</span></div>' : '') +
      billNotes(r) +
      (r.helper ? '<div class="trophyline">' + pic('dill_face') + '<span>' + TEXT.helper.poured.replace('{n}', r.helper.drinks) + (r.helper.usual === null ? '' : ' ' +
        (r.helper.usual - r.helper.missed >= 2 ? TEXT.helper.worth : TEXT.helper.notWorth).replace('{n}', r.helper.missed).replace('{u}', r.helper.usual)) + '</span></div>' : '') +
      (r.flyers ? '<div class="trophyline">' + FLYER + '<span>' + TEXT.flyer.came.replace('{n}', r.flyers.more) + (r.flyers.usual === null ? '' : ' ' +
        (r.flyers.missed - r.flyers.usual >= 3 ? TEXT.flyer.tooBusy : TEXT.flyer.paid)) + '</span></div>' : '') +
      (r.priced ? '<div class="trophyline priceline">' + pic(dishPic(r.priced.id)) + '<span>' + TEXT.price.result.replace('{p}', TEXT.price[r.priced.pick]).replace('{n}', r.priced.sold).replace('{c}', r.priced.coins) + '</span></div>' : '') +
      (r.trip ? '<div class="trophyline tripline">' + pic(TRIP_PIC[r.trip.kind]) + '<span>' + (r.trip.won ? tripWords(r.trip.kind).won : r.trip.chest ? tripWords(r.trip.kind).full : r.trip.good ? tripWords(r.trip.kind).good : tripWords(r.trip.kind).missed.replace('{n}', r.trip.need)) + '</span></div>' + stampCard(r.trip.kind, r.trip.won || r.trip.chest ? CONFIG.truck.stamps : r.trip.stamps, r.trip.won) : '') +
      (r.gifts ? '<div class="levelup giftwon">' + TEXT.giftWon + '</div>' : '') +
      (r.recipes.length ? '<div class="newstickers"><span>' + TEXT.recipeNew.replace('{n}', r.recipes.reduce(function (a, q) { return a + q.coins; }, 0)) + '</span>' +
        r.recipes.slice(0, 4).map(function (q) { return pic(dishPic(q.id)); }).join('') + '</div>' : '') +
      (r.levelNow > r.levelBefore ? '<div class="levelup">' + TEXT.levelWord + ' ' + r.levelNow + '!</div>' : '') +
      '</div>' + news + '<div class="banker' + (news ? ' hasnews' : '') + (r.best ? ' dancing' : '') + '">' + pic(r.perfect ? 'banker_happy' : 'banker') +
      '<p>' + line.replace(/(^|\D)1 coins/, '$11 coin') + '</p></div>' +
      petHtml(save.pet.wear, r.perfect ? 'happy' : '', 'closerosy' + (r.best ? ' dancing' : '')) +
      (r.best ? '<div class="papers">' + new Array(15).join('<i></i>') + '</div>' : '') +
      '<div class="row bottom"><button class="plain rest" data-done><i>&#9790;</i><span>' + TEXT.done + '<small>' + TEXT.saved + '</small></span></button>' +
      '<button class="big nextbig" data-next>' + GO + TEXT.nextDay.replace('{n}', save.day) + '</button></div>');

    fitAbove(s.querySelector('.sheet'), 756);           // a day full of news must not hide behind the banker
    var nums = Array.prototype.slice.call(s.querySelectorAll('[data-count]')), at = 0;
    var paid = false;
    function payIn() {                                   // today's coins and stars float home and are counted as they land
      if (paid || screen !== s) return;
      paid = true;
      var fx = root.UI.el(s, 'fx top', 0, 0, 768, 1024), frame = s.getBoundingClientRect(), k = frame.width / 768;
      function mid(node) { var q = node.getBoundingClientRect(); return [(q.left + q.width / 2 - frame.left) / k, (q.top + q.height / 2 - frame.top) / k]; }
      function send(from, span, html, start, total, n, sound) {
        var num = span.querySelector('b');
        n = Math.min(n, total);
        for (var i = 0; i < n; i++) (function (i) {
          setTimeout(function () {
            if (screen !== s) return;
            root.UI.flyHome(fx, html, mid(from), mid(num), function () {
              num.textContent = start + Math.round(total * (i + 1) / n);
              root.UI.anim(span, 'bump', 200);
              Sound.play(sound, 1 + i / n);
            });
          }, i * 80);
        })(i);
        if (!n) num.textContent = start + total;
      }
      send(s.querySelector('.line.in b'), s.querySelector('.jarsum'), pic('coin'), had, save.coins - had, 14, 'land');
      s.querySelector('.starsum b').textContent = r.stars;
      Sound.play('starland');
    }
    function count() {
      if (screen !== s) return;
      if (at >= nums.length) return payIn();
      var n = nums[at], end = +n.dataset.count, now = +n.textContent;
      if (now === end) { at++; setTimeout(count, 250); return; }
      n.textContent = now + (end > now ? 1 : -1) * Math.min(Math.abs(end - now), Math.ceil(Math.abs(end) / 20));
      Sound.play('count');
      setTimeout(count, 55);
    }
    if (r.levelNow > r.levelBefore) levelUp(r.levelBefore, r.levelNow, function () { setTimeout(count, 300); });
    else setTimeout(count, 400);
    if (r.levelNow === r.levelBefore) {
      if (r.perfect) { Sound.play('shower'); root.UI.party(screen, 'coin', 40); }
      else Sound.play('bell');
    }
    s.querySelector('.banker').addEventListener('click', function () {   // a tap skips him
      this.classList.add('hush');
      nums.forEach(function (n) { n.textContent = n.dataset.count; });
      at = nums.length;
      payIn();
    });
    var won = [];
    if (r.challenge && r.challenge.prize) won.push({ got: r.challenge.prize, why: TEXT.challengeWon });
    if (r.regular && r.regular.prize) won.push({ got: r.regular.prize, why: TEXT.regularGift.replace('{n}', r.regular.name) });
    if (r.trip && r.trip.chest) won.push({ got: r.trip.chest, why: tripWords(r.trip.kind).full });
    on('[data-next]', function () { prizes(won.slice(), function () { comingNext(hub); }); });
    on('[data-done]', function () { prizes(won.slice(), title); });
  }

  /* ---------- coming next: a slow roll up the levels to the player's, then on to what the player unlocks ---------- */
  function comingNext(then) {
    stopDay();
    var lv = Career.levelOf(CONFIG, save), top = CONFIG.levels.length, goal = Math.min(lv + 1, top);
    var GAP = 142, TALL = top * GAP + 600;
    function at_(n) { return [n % 2 ? (n % 4 === 1 ? 220 : 244) : (n % 4 === 2 ? 540 : 525), TALL - 224 - (n - 1) * GAP]; }
    function path(to) {
      var d = 'M 60 ' + (TALL + 20) + ' C 60 ' + (TALL - 70) + ' 120 ' + (at_(1)[1] + 20) + ' ' + at_(1).join(' ');
      for (var n = 2; n <= to; n++) {
        var a = at_(n - 1), b = at_(n);
        d += ' C ' + (a[0] + (a[0] < 384 ? -20 : 20)) + ' ' + (a[1] - 100) + ' ' + b[0] + ' ' + (b[1] + 105) + ' ' + b.join(' ');
      }
      return d;
    }
    var rows = '', scenery = '';
    for (var n = top; n >= 1; n--) {
      var g = TEXT.levelGifts[n - 1], p = at_(n), left_ = p[0] < 384, rival = CONFIG.challenges[n];
      var face = rival ? '<img class="boss" src="assets/' + faceOf(rival.rival || 'boss') + '.webp" alt="">' : '';
      rows += '<div class="stop' + (left_ ? ' west' : ' east') + (rival ? ' rival' : '') + (n < lv ? ' had' : n === lv ? ' mine' : ' locked') + (n > goal ? ' far' : '') + '" data-lv="' + n + '" style="top:' + (p[1] - 80) + 'px">' +
        '<div class="node" style="left:' + p[0] + 'px">' + (rival ? '<span class="podium"></span>' + face : pic(g[0], 'art')) + '<b>' + n + '</b>' + (n < lv ? '<i class="tick">' + CHECK + '</i>' : '') +
        (n === goal && n !== lv ? '<span class="gives"><small>' + TEXT.nextUp + '</small>' + g[1] + '</span>' : '') + '</div></div>';
      [[left_ ? 690 : 80, 36], [left_ ? 420 : 400, 118]].forEach(function (t, k) {
        if (k && n % 3) return;
        scenery += '<i class="tree" style="left:' + (t[0] + (n * 17) % 30 - 15) + 'px;top:' + (p[1] + t[1]) + 'px"></i>';
      });
    }
    var left = lv < top ? CONFIG.levels[lv] - save.stars : 0;
    var s = show('road', '<div class="track"><svg class="hills" width="768" height="1024" viewBox="0 0 768 1024"><ellipse cx="640" cy="430" rx="420" ry="190" fill="#8fd6a0"/><ellipse cx="80" cy="520" rx="460" ry="210" fill="#79cb8d"/>' +
      '<ellipse cx="640" cy="740" rx="560" ry="250" fill="#62bd79"/><ellipse cx="120" cy="960" rx="620" ry="270" fill="#4eac68"/></svg><div class="stops" style="height:' + TALL + 'px">' + scenery +
      '<svg width="768" height="' + TALL + '" viewBox="0 0 768 ' + TALL + '"><path class="edge" d="' + path(top) + '"/><path class="way" d="' + path(top) + '"/><path class="dash" d="' + path(top) + '"/><path class="walked" d="' + path(1) + '"/></svg>' +
      rows + '<div class="walker">' + petHtml(save.pet.wear, 'happy', 'roadrosy') + '</div></div></div>' +
      '<p class="togo">&nbsp;</p><button class="big" data-onward>' + GO + TEXT.onward + '</button>');
    var track = s.querySelector('.track'), list = s.querySelector('.stops'), walker = s.querySelector('.walker'), timers = [], landed = false;
    function stop(n) { return list.querySelector('[data-lv="' + n + '"]'); }
    function centre(n) {
      var y = track.clientHeight * 0.78 - at_(n)[1];
      y = Math.max(track.clientHeight - TALL, Math.min(0, y));      // no empty space past either end
      list.style.transform = 'translateY(' + y + 'px)';
    }
    function walk(n) {                                              // Rosy stands beside the stop she has reached
      var p = at_(n);
      walker.style.left = (p[0] < 384 ? p[0] - 205 : p[0] + 70) + 'px';
      walker.style.top = (p[1] - 110) + 'px';
      s.querySelector('.walked').setAttribute('d', path(n));
      root.UI.anim(walker, 'hopping', 500);
    }
    function later(ms, fn) { timers.push(setTimeout(function () { if (screen === s) fn(); }, ms)); }
    function arrive() {
      walk(lv);
      stop(lv).classList.add('here');
      Sound.play('arrive');
    }
    function reveal() {
      if (landed) return;
      landed = true;
      s.querySelector('.togo').classList.add('on');
      s.querySelector('.togo').textContent = '\u2605 ' + (lv >= top ? TEXT.topLevel : left === 1 ? TEXT.oneStar : TEXT.starsToGo.replace('{n}', left)).replace(/!$/, '');
      if (lv < top) {
        var next = stop(goal);
        next.classList.add('next');
        Sound.play('reveal');
        root.UI.party(screen, 'confetti', 36);
      }
    }
    var at = Math.max(1, lv - 4), pace = 620;            // only the last few steps, however high the player is
    for (var had = 1; had < at; had++) stop(had).classList.add('lit');
    list.style.transition = 'none';
    walker.style.transition = 'none';
    centre(at);
    walk(at);
    void list.offsetHeight;
    list.style.transition = '';
    walker.style.transition = '';
    function climb() {
      centre(at);
      walk(at);
      stop(at).classList.add('lit');
      Sound.play('step', Math.pow(2, (at - 1) / 12));
      if (at < lv) { at++; later(pace, climb); }
      else { later(pace, arrive); later(pace + 1300, reveal); }
    }
    later(350, climb);
    track.addEventListener('click', function () {          // a tap jumps to the end
      if (landed) return;
      timers.forEach(clearTimeout);
      for (var n = 1; n <= lv; n++) stop(n).classList.add('lit');
      centre(lv);
      if (!stop(lv).classList.contains('here')) arrive();
      reveal();
    });
    on('.stop.rival .node', function () { popup('trophy'); });
    on('[data-onward]', function () { timers.forEach(clearTimeout); then(); });
  }

  /* ---------- Rosy's present after a hard day ---------- */
  function present() {
    var got = Career.openBox(CONFIG, save);
    store();                                             // it is the player's already, however long the player looks at it
    var s = show('present', backdrop());
    root.UI.chestBox(s, got, { coins: save.coins - got.coins, stars: save.stars - got.stars, why: TEXT.chestWhy.rosy, opened: function (box) {
      var end = document.createElement('div');
      end.className = 'after';
      end.innerHTML = '<button class="big" data-thanks>' + CHECK + TEXT.thanks + '</button>';
      box.appendChild(end);
      end.querySelector('[data-thanks]').addEventListener('click', function (e) { e.stopPropagation(); Sound.play('pop'); hub(); });
    } });
    Sound.play('bark');
  }

  /* ---------- settings, between days ---------- */
  // a press that has to be held, so nothing big happens by a stray tap
  function holdFor(node, ms, done) {
    var timer = null;
    node.style.setProperty('--hold', ms / 1000 + 's');
    node.addEventListener('pointerdown', function () { node.classList.add('holding'); timer = setTimeout(done, ms); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      node.addEventListener(ev, function () { clearTimeout(timer); node.classList.remove('holding'); });
    });
  }
  function holdButton(attr, cls, label) { return '<button class="plain hold ' + cls + '" ' + attr + '><i></i><span>' + label + '</span></button>'; }
  function sheetHead(title) {
    return '<div class="row head"><h1>' + title + '</h1><button class="pill ver hold"><i></i><span>' + TEXT.version.replace('{n}', CONFIG.version) + '</span></button></div>';
  }

  function settings() {
    var s = show('settings', '<div class="sheet full">' + sheetHead(TEXT.adultTitle) +
      '<h2 class="newt">' + TEXT.newTitle + '</h2><div class="item notes"><div>' + TEXT.notes.map(function (n) {
        return '<h3>' + TEXT.version.replace('{n}', n[0]) + '</h3><ul class="now">' + n[1].map(function (line) { return '<li>' + line + '</li>'; }).join('') + '</ul>';
      }).join('') + '</div><i class="more">&#9662;</i></div>' +
      '<div class="row sounds"><button class="plain" data-part="music">' + soundLabel('music') + '</button><button class="plain" data-part="fx">' + soundLabel('fx') + '</button></div>' +
      holdButton('data-reset', 'danger', TRASH + TEXT.reset) +
      '<button class="big" data-close>' + CHECK + TEXT.close + '</button></div>');
    holdFor(s.querySelector('[data-reset]'), 2000, function () {
      save = Career.fresh();
      store();
      location.reload();                             // nothing from the old game stays behind
    });
    holdFor(s.querySelector('.ver'), 3000, grownUps);   // fills while held, like Reset
    parts(s);
    on('[data-close]', hub);
  }

  /* ---------- the secret cheat menu ---------- */
  var CHEATS = {
    coins: function () { save.coins += 500; },
    rich: function () { save.coins += 5000; },
    food: function () { CONFIG.stockKeys.forEach(function (k) { save.stock[k] = 99; save.age[k] = 0; }); },
    kitchen: function () { Object.keys(CONFIG.kitchen).forEach(function (k) { save.up[k] = CONFIG.kitchen[k].prices.length; }); },
    rosy: function () {
      Object.keys(CONFIG.pet).forEach(function (slot) { Object.keys(CONFIG.pet[slot]).forEach(function (k) { save.pet.own[slot + '.' + k] = true; }); });
    },
    decor: function () {
      Career.THEMES.forEach(function (t) { Career.SPOTS.forEach(function (spot) { save.owned[spot + '.' + t] = true; }); });
    },
    stickers: function () { VISITORS.all.forEach(function (id) { save.met[id] = save.met[id] || 1; }); save.seen.stickers = true; },
    patient: function () { save.patient = !save.patient; },
    noburn: function () { save.noburn = !save.noburn; },
    friend: function (id) { save.summon = id; }
  };

  function grownUps() {
    var code = btoa(unescape(encodeURIComponent(JSON.stringify(save))));
    var jump = { day: save.day, level: Career.levelOf(CONFIG, save) }, pick = 0;
    var friends = VISITORS.all.filter(function (id) { return id !== 'unicorn'; });   // the unicorn only comes by luck
    function stepper(key, label) {
      return '<div class="row stepper"><span>' + label + '</span><button class="turn" data-step="' + key + ':-1">' + MINUS + '</button><b data-val="' + key + '">' +
        jump[key] + '</b><button class="turn" data-step="' + key + ':1">' + PLUS + '</button></div>';
    }
    function cheat(key) {
      return '<button class="plain cheat' + (save[key] === true ? ' on' : '') + '" data-cheat="' + key + '">' + TEXT.cheats[key] + '</button>';
    }
    var s = show('settings grownups', backdrop() + '<div class="sheet top">' + sheetHead(TEXT.toolsTitle) +
      '<p class="msg"></p><div class="cheats">' + ['coins', 'rich', 'food', 'kitchen', 'rosy', 'decor', 'stickers', 'patient', 'noburn'].map(cheat).join('') + '</div>' +
      '<h2>' + TEXT.summon + '</h2><div class="row"><button class="turn" data-friendstep="-1">' + BACK + '</button><b class="who">' + TEXT.visitors[friends[0]].name +
      '</b><button class="turn" data-friendstep="1">' + GO + '</button></div><button class="plain" data-summon>' + CHECK + TEXT.bring + '</button>' +
      '<h2>' + TEXT.jumpDay + '</h2>' + stepper('day', TEXT.dayWord) + stepper('level', TEXT.jumpLevel) +
      '<button class="plain" data-jump>' + GO + TEXT.go + '</button>' +
      '<h2>' + TEXT.saveCode + '</h2><textarea rows="3">' + code + '</textarea><div class="row"><button class="plain" data-copy>' + COPY + TEXT.copy +
      '</button><button class="plain" data-restore>' + AGAIN + TEXT.restore + '</button></div>' +
      '<button class="big" data-close>' + CHECK + TEXT.close + '</button></div>');
    function used(note) {
      store();
      s.querySelector('.msg').textContent = note || TEXT.cheated.replace('{n}', save.coins);
      s.querySelector('textarea').value = btoa(unescape(encodeURIComponent(JSON.stringify(save))));
    }
    on('[data-cheat]', function (b) {
      var key = b.dataset.cheat;
      CHEATS[key]();
      b.classList.toggle('on', save[key] === true);
      used();
    });
    on('[data-friendstep]', function (b) {
      pick = (pick + +b.dataset.friendstep + friends.length) % friends.length;
      s.querySelector('.who').textContent = TEXT.visitors[friends[pick]].name;
    });
    on('[data-summon]', function () {
      CHEATS.friend(friends[pick]);
      used(TEXT.coming.replace('{name}', TEXT.visitors[friends[pick]].name));
    });
    var box = s.querySelector('textarea'), msg = s.querySelector('.msg');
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
    on('[data-close]', settings);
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
  document.addEventListener('touchmove', function (e) { if (!(e.target.closest && e.target.closest('.wearables, .shelves, .notes, .grownups .sheet, .deco .tiles'))) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  /* A new version downloads in the background; the player is offered it between days, never in the middle of one. */
  var waiting = null, asked = false;
  function offerUpdate() {
    if (!waiting || !screen || !/\b(title|hub)\b/.test(screen.className) || screen.querySelector('.updatebar')) return;
    var bar = document.createElement('div');
    bar.className = 'updatebar';
    bar.innerHTML = '<span>' + TEXT.updateReady + '</span><button data-update>' + AGAIN + TEXT.update + '</button>';
    screen.appendChild(bar);
    bar.querySelector('button').addEventListener('click', function () {
      asked = true;
      store();
      if (waiting.state === 'installed') waiting.postMessage('update');
      else location.reload();
    });
  }
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    var sw = navigator.serviceWorker;
    var ready = function (worker) { if (worker && sw.controller) { waiting = worker; offerUpdate(); } };
    sw.addEventListener('controllerchange', function () { if (asked) location.reload(); });
    sw.register('sw.js').then(function (reg) {
      ready(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var next = reg.installing, again = !!reg.active;        // the very first install is not an update
        next.addEventListener('statechange', function () { if (again && next.state === 'installed') ready(next); });
      });
      var look = function () { if (!document.hidden) reg.update().catch(function () {}); };
      look();
      document.addEventListener('visibilitychange', look);   // a Home Screen app is often woken, not reopened
    }).catch(function () {});
  }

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
