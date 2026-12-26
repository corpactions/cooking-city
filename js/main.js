/* Screens, saving and the day's flow. */
(function (root) {
  'use strict';
  var TEXT = root.TEXT, CONFIG = root.CONFIG, Logic = root.Logic, Sound = root.Sound, ShopView = root.ShopView;
  var el = root.UI.el, pic = root.UI.pic;
  var KEY = 'cookingcity.save';
  var COLORS = ['#e4574f', '#f08c2e', '#3f9a5a', '#2f8fb0', '#7b5cc0', '#e0589a'];
  var stage = document.getElementById('stage');
  var params = new URLSearchParams(location.search);

  /* ---------- saving ---------- */
  function fresh() {
    return { v: 1, coins: 0, stars: 0, day: 1, daysPlayed: 0, name: '', color: COLORS[0], muted: false,
      named: false, seen: {}, history: [], bestKept: 0 };
  }
  function migrate(s) {                              // older saves gain any new fields
    var f = fresh();
    if (!s || typeof s !== 'object' || !(s.v >= 1)) return f;
    Object.keys(f).forEach(function (k) { if (s[k] === undefined || typeof s[k] !== typeof f[k]) s[k] = f[k]; });
    if (!/^#[0-9a-f]{6}$/i.test(s.color)) s.color = f.color;
    return s;
  }
  function load() {
    try { return migrate(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return fresh(); }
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
        Sound.play('pop'); fn(n, e); });
    });
  }
  var backdrop = '<div class="backdrop">' + pic('bg_wall', 'wall') + pic('counter', 'front') + '</div>';
  var SPEAKER = '<button class="speak" data-say><svg viewBox="0 0 76 76"><path d="M18 30h10l14-12v40L28 46H18z"/><path class="ln" d="M50 29q7 9 0 18M57 23q12 15 0 30"/></svg></button>';
  var GO = '<svg viewBox="0 0 40 40" class="ico"><path d="M11 7l22 13-22 13z"/></svg>';
  var CHECK = '<svg viewBox="0 0 40 40" class="ico"><path class="ln" d="M8 21l8 9 17-19"/></svg>';

  var AGAIN = '<svg viewBox="0 0 40 40" class="ico"><path class="ln" d="M31 14a13 13 0 1 0 2 9M32 6v9h-9"/></svg>';
  var COPY = '<svg viewBox="0 0 40 40" class="ico"><path class="ln" d="M15 13h17v21H15zM9 27V6h17"/></svg>';
  var TRASH = '<svg viewBox="0 0 40 40" class="ico"><path class="ln" d="M8 11h24M16 11V6h8v5M12 11l2 23h12l2-23"/></svg>';

  function installNeeded() {
    if (params.has('guide')) return true;
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    return ios && !standalone && !params.has('test');
  }

  function guide() {
    show('guide', backdrop + '<div class="sheet"><img class="appicon" src="icons/apple-touch-icon.png" alt="">' +
      '<h1>' + TEXT.guideTitle + '</h1>' +
      '<div class="step"><svg viewBox="0 0 60 60"><path class="ln" d="M20 24h-7v28h34V24h-7M30 38V8M20 17L30 7l10 10"/></svg><p>' + TEXT.guideShare + '</p></div>' +
      '<div class="step"><svg viewBox="0 0 60 60"><rect class="ln" x="9" y="9" width="42" height="42" rx="10"/><path class="ln" d="M30 19v22M19 30h22"/></svg><p>' + TEXT.guideAdd + '</p></div>' +
      '<div class="step"><svg viewBox="0 0 60 60"><path class="ln" d="M12 31l12 13 24-28"/></svg><p>' + TEXT.guideDone + '</p></div>' +
      '<button class="plain" data-here>' + GO + TEXT.guideHere + '</button></div>');
    on('[data-here]', title);
  }

  function title() {
    stopDay();
    var s = show('title', backdrop + pic('logo', 'logo') + pic('rosy_happy', 'bigrosy') +
      '<button class="big" data-play>' + GO + TEXT.play + '</button>' +
      '<button class="grown" data-grown><i></i><span>' + TEXT.grownUp + '</span></button>');
    on('[data-play]', function () {
      Sound.unlock();
      Sound.room(true);
      save.named ? morning() : naming();
    });
    var g = s.querySelector('[data-grown]'), timer = null;
    g.addEventListener('pointerdown', function () { g.classList.add('holding'); timer = setTimeout(grownUps, 3000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      g.addEventListener(ev, function () { clearTimeout(timer); g.classList.remove('holding'); });
    });
  }

  function naming() {
    var s = show('naming', backdrop + '<div class="sheet"><h1>' + TEXT.nameShop + '</h1>' +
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
      morning();
    });
  }

  function paint() {
    document.documentElement.style.setProperty('--shop', save.color);
    Sound.setMuted(save.muted);
  }

  function morning() {
    stopDay();
    show('morning', backdrop + '<div class="sheet"><h1>' + TEXT.dayWord + ' ' + save.day + '</h1>' +
      '<svg class="sun" viewBox="0 0 120 120"><circle cx="60" cy="60" r="26"/><g class="rays"><path class="ln" d="M60 8v16M60 96v16M8 60h16M96 60h16M23 23l12 12M85 85l12 12M97 23L85 35M35 85L23 97"/></g></svg>' +
      '<p>' + TEXT.hint1 + '</p><div class="supplies">' + pic('batter') + pic('cream') + pic('jug') + CHECK + '</div>' +
      '<p>' + TEXT.supplies + '</p><button class="big" data-open>' + GO + TEXT.open + '</button></div>');
    on('[data-open]', function () { teach(startDay); });
  }

  /* ---------- teaching: card, try it, then for real ---------- */
  var LESSONS = {
    pancake: { text: 'cardPancake', art: ['batter', 'pancake', 'pancake_plate'], who: 'grandma', want: 'pancake' },
    cream: { text: 'cardCream', art: ['cream', 'plate_cream'], who: 'boy', want: 'cream' },
    lemon: { text: 'cardLemon', art: ['jug', 'lemonade'], who: 'girl', want: 'lemon',
      force: function (shop) { return !shop.hand && shop.glass >= 1 && shop.slots.some(Boolean) ? 'lemon' : shop.hint(); } },
    bin: { text: 'cardBin', art: ['plate_cream', 'bin'], who: 'man', want: 'pancake',
      setup: function (shop) { shop.plates[0] = { cream: true }; },
      force: function (shop) { return shop.hand ? 'bin' : 'plate0'; }, doneOn: 'bin' }
  };

  var EXTRA = {
    stars: { text: 'cardStars', art: ['grandma_happy', 'coin'] },
    sheet: { text: 'cardSheet', art: ['coin', 'batter'] }
  };

  function pending() {
    var list = ['pancake', 'cream', 'lemon'];
    if (save.daysPlayed >= 1) list.push('bin');
    return list.filter(function (k) { return !save.seen[k]; });
  }

  function teach(then) {
    var key = pending()[0];
    if (!key) return then();
    card(key, function () {
      tryIt(key, function () {
        save.seen[key] = true;
        store();
        teach(then);
      });
    });
  }

  function artRow(art) {
    return '<div class="artrow">' + art.map(function (a) { return pic(a); }).join('<svg viewBox="0 0 40 40" class="arrow"><path class="ln" d="M6 20h28M22 8l12 12-12 12"/></svg>') + '</div>';
  }

  function card(key, next) {
    var L = LESSONS[key];
    stopDay();
    show('card', backdrop + '<div class="sheet"><div class="badge">' + TEXT.newBadge + '</div>' + artRow(L.art) +
      '<p class="lesson">' + TEXT[L.text] + '</p>' + SPEAKER + '<button class="big" data-ok>' + CHECK + TEXT.gotIt + '</button></div>');
    on('[data-say]', function () { Sound.say(TEXT[L.text]); });
    on('[data-ok]', next);
    Sound.play('happy');
  }

  function sheetCard(next) {
    show('card', backdrop + '<div class="sheet"><div class="badge">' + TEXT.newBadge + '</div>' + artRow(['coin', 'batter']) +
      '<p class="lesson">' + TEXT.cardSheet + '</p>' + SPEAKER + '<button class="big" data-ok>' + CHECK + TEXT.gotIt + '</button></div>');
    on('[data-say]', function () { Sound.say(TEXT.cardSheet); });
    on('[data-ok]', function () { save.seen.sheet = true; store(); next(); });
    Sound.play('happy');
  }

  function tryIt(key, next) {
    var L = LESSONS[key];
    clear();
    var shop = new Logic.Shop(CONFIG, 1, { practice: true, customers: [{ at: 0.2, who: L.who, want: [L.want] }] });
    if (L.setup) L.setup(shop);
    var done = false;
    view = new ShopView(stage, shop, {
      shopName: save.name, muted: save.muted, onMenu: menu,
      onEvent: function (e) {
        if (done || !(L.doneOn ? e.type === L.doneOn : e.type === 'leave' && e.happy)) return;
        done = true;
        var mine = view;
        setTimeout(function () {
          if (view !== mine) return;
          stopDay();
          show('cheer', backdrop + '<div class="sheet">' + pic('rosy_happy', 'midrosy') + '<h1>' + TEXT.great + '</h1></div>');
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
    var scale = 1, h = save.history.slice(-CONFIG.adjust.afterDays);
    if (h.length === CONFIG.adjust.afterDays) {      // quiet help after hard days, a bit faster after great ones
      if (h.every(function (d) { return d === 'hard'; })) scale = CONFIG.adjust.slower;
      if (h.every(function (d) { return d === 'great'; })) scale = CONFIG.adjust.faster;
    }
    day = new Logic.Shop(CONFIG, 1, { patienceScale: scale });
    view = makeView(day);
    paused = false;
    Sound.play('bell');
  }

  function makeView(shop) {
    return new ShopView(stage, shop, {
      shopName: save.name, muted: save.muted, baseCoins: save.coins, baseStars: save.stars, onMenu: menu,
      onClosed: function () {
        if (save.seen.sheet) return closing();
        var shop = day;
        stopDay();
        day = shop;
        sheetCard(closing);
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
    else if (id === 'help') book();
  }

  function pause() {
    if (!view || view.shop.practice) return;
    paused = true;
    Sound.sizzle(null);
    show('pause', '<div class="sheet"><h1>' + TEXT.paused + '</h1>' + pic('rosy_nap', 'midrosy') +
      '<button class="big" data-resume>' + GO + TEXT.resume + '</button>' +
      '<button class="plain" data-restart>' + AGAIN + TEXT.restartDay + '</button></div>');
    on('[data-resume]', resume);
    on('[data-restart]', startDay);
  }
  function resume() { clear(); paused = false; }

  function book() {
    paused = true;
    Sound.sizzle(null);
    var pages = [['pancake', 'bookPancake'], ['cream', 'bookCream'], ['lemon', 'bookLemon']];
    if (save.seen.bin) pages.push(['bin', 'bookBin']);
    pages.push(['stars', 'bookStars']);
    if (save.seen.sheet) pages.push(['sheet', 'bookSheet']);
    var at = 0;
    function page() {
      var key = pages[at][0], L = LESSONS[key] || EXTRA[key];
      show('book', '<div class="sheet"><h2>' + TEXT.help + '</h2><h1>' + TEXT[pages[at][1]] + '</h1>' + artRow(L.art) +
        (key === 'pancake' ? '<div class="colors">' + pic('raw') + pic('bubbles') + pic('pancake') + pic('dark') + pic('burnt') + '</div><p>' + TEXT.bookGold + '</p>' : '') +
        '<p class="lesson">' + TEXT[L.text] + '</p>' + SPEAKER +
        '<div class="row"><button class="turn" data-prev><svg viewBox="0 0 40 40" class="ico"><path d="M29 7L7 20l22 13z"/></svg></button>' + (LESSONS[key] ? '<button class="plain" data-try>' + GO + TEXT.tryIt + '</button>' : '') + '<button class="turn" data-next>' + GO + '</button></div>' +
        '<button class="big" data-close>' + CHECK + TEXT.close + '</button></div>');
      on('[data-say]', function () { Sound.say(TEXT[L.text]); });
      on('[data-prev]', function () { at = (at + pages.length - 1) % pages.length; page(); });
      on('[data-next]', function () { at = (at + 1) % pages.length; page(); });
      on('[data-close]', resume);
      on('[data-try]', function () {
        var held = view;
        held.board.style.display = 'none';
        view = null;
        tryIt(key, function () { clear(); view = held; held.board.style.display = ''; paused = false; });
      });
    }
    page();
  }

  /* ---------- closing time ---------- */
  function bankerLine(st) {
    var B = TEXT.banker;
    if (st.burnt > 1) return B.burntMany.replace('{n}', st.burnt).replace('{c}', st.burnt * CONFIG.cost.pancake);
    if (st.burnt === 1) return B.burntOne;
    if (st.missed > 1) return B.missedMany.replace('{n}', st.missed);
    if (st.missed === 1) return B.missedOne;
    if (st.wasted > 0) return B.binned.replace('{c}', st.wasted);
    if (st.leftover > 0) return B.leftover.replace('{c}', st.leftover);
    if (st.wrong > 0) return B.wrong;
    if (st.served >= CONFIG.days[1].customers.length) return B.perfect;
    if (st.lemons >= 3) return B.lemons.replace('{n}', st.lemons);
    return B.plain;
  }

  function closing() {
    var st = day.stats;
    stopDay();
    var kept = st.moneyIn - st.food;
    var coinsBefore = save.coins, starsBefore = save.stars;
    var levelBefore = Logic.level(CONFIG, starsBefore);
    var leftover = st.food;                          // food bought today, used or not
    var gift = Math.max(0, -(save.coins + kept));      // never below zero: a neighbor helps
    save.coins += kept + gift;
    save.stars += st.stars;
    save.daysPlayed++;
    var total = CONFIG.days[1].customers.length;
    var perfect = st.served === total && st.wasted === 0 && st.burnt === 0 && st.leftover === 0;
    save.history = save.history.concat(st.missed >= 3 ? 'hard' : perfect ? 'great' : 'ok').slice(-5);
    var best = perfect && kept > save.bestKept;        // the best day yet
    save.bestKept = Math.max(save.bestKept, kept);
    store();
    var levelNow = Logic.level(CONFIG, save.stars);

    function row(cls, icon, sign, label, value) {
      return '<div class="line ' + cls + '"><span class="op">' + sign + '</span>' + icon + '<span class="label">' + label +
        '</span><b data-count="' + value + '">0</b></div>';
    }
    var s = show('closing', backdrop + '<div class="sheet clip"><div class="clamp"></div><h1>' + TEXT.closed + '</h1>' +
      row('in', pic('coin'), '', TEXT.moneyIn, st.moneyIn) +
      row('out', pic('batter'), '&minus;', TEXT.onFood, leftover) +
      row('keep', '<svg viewBox="0 0 60 60" class="jar"><path d="M16 14h28v6l5 7v25q0 5-5 5H16q-5 0-5-5V27l5-7z"/><circle cx="30" cy="40" r="10"/></svg>', '=', TEXT.keep, kept) +
      (gift ? row('in', pic('coin'), '+', TEXT.gift, gift) : '') +
      '<div class="tally"><span>&#9733; ' + TEXT.stars + ' +' + st.stars + '</span><span>' + pic('coin') + ' ' + TEXT.jar + ' ' + save.coins + '</span></div>' +
      (levelNow > levelBefore ? '<div class="levelup">' + TEXT.levelWord + ' ' + levelNow + '!</div>' : '') +
      '</div><div class="banker' + (best ? ' dancing' : '') + '">' + pic(perfect ? 'banker_happy' : 'banker') +
      '<p>' + bankerLine(st) + '</p></div>' +
      pic(perfect ? 'rosy_happy' : 'rosy', 'closerosy' + (best ? ' dancing' : '')) +
      (best ? '<div class="papers">' + new Array(15).join('<i></i>') + '</div>' : '') +
      '<div class="row bottom"><button class="big" data-again>' + GO + TEXT.again + '</button><button class="plain" data-done>' + CHECK + TEXT.done + '</button></div>');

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
    Sound.play(perfect || levelNow > levelBefore ? 'levelup' : 'bell');
    Array.prototype.forEach.call(s.querySelectorAll('[data-again],[data-done]'), function (b) { b.addEventListener('click', function () { at = nums.length; }); });
    s.querySelector('.banker').addEventListener('click', function () {   // a tap skips him
      this.classList.add('hush');
      nums.forEach(function (n) { n.textContent = n.dataset.count; });
      at = nums.length;
    });
    on('[data-again]', morning);
    on('[data-done]', title);
  }

  /* ---------- grown-up corner ---------- */
  function grownUps() {
    var code = btoa(unescape(encodeURIComponent(JSON.stringify(save))));
    var s = show('grownups', '<div class="sheet"><h1>' + TEXT.adultTitle + '</h1><h2>' + TEXT.saveCode + '</h2>' +
      '<textarea rows="5">' + code + '</textarea><div class="row"><button class="plain" data-copy>' + COPY + TEXT.copy +
      '</button><button class="plain" data-restore>' + AGAIN + TEXT.restore + '</button></div><p class="msg"></p>' +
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
        save = migrate(got);
        store();
        paint();
        title();
      } catch (e) { msg.textContent = TEXT.badCode; }
    });
    on('[data-reset]', function (b) {
      if (!sure) { sure = true; b.innerHTML = TRASH + TEXT.resetSure; return; }
      save = fresh();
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
  document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js');

  paint();
  fit();
  requestAnimationFrame(frame);
  installNeeded() ? guide() : title();

  if (params.has('test')) {
    root.__game = {
      advance: advance,
      get save() { return save; },
      get view() { return view; },
      get day() { return day; }
    };
  }
})(this);
