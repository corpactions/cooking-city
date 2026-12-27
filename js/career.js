/* Everything that happens between days: the save, supplies, upgrades, decorating and
   closing time. No screen or sound here, so a computer player can test it. */
(function (root) {
  'use strict';
  var Logic = typeof module !== 'undefined' ? require('./logic.js') : root.Logic;

  var COLOR = '#e4574f';
  var THEMES = ['rainbow', 'beach'];
  var SPOTS = ['wall', 'counter', 'art', 'plant', 'lights'];
  var SET_PRIZE = { rainbow: 'hat.flowers', beach: 'hat.sunhat' };
  var LAYERS = ['back', 'paws', 'bow', 'glasses', 'hat'];   // drawn over the puppy in this order

  function fresh() {
    return { v: 1, coins: 0, stars: 0, day: 1, daysPlayed: 0, name: '', color: COLOR, muted: false,
      named: false, seen: {}, history: [], bestKept: 0,
      up: {}, pet: { own: {}, wear: {} }, owned: {}, use: {}, stock: {}, age: {}, spent: 0, pin: '' };
  }

  /* Older saves gain any new fields. A player who has finished day 1 carries on at day 2. */
  function migrate(s) {
    var f = fresh();
    if (!s || typeof s !== 'object' || !(s.v >= 1)) return f;
    var fromDayOne = s.up === undefined;
    Object.keys(f).forEach(function (k) {
      var want = f[k], got = s[k];
      if (got === undefined || got === null || typeof got !== typeof want || Array.isArray(got) !== Array.isArray(want)) s[k] = want;
    });
    if (!s.pet.own || !s.pet.wear) s.pet = f.pet;
    if (fromDayOne && s.daysPlayed >= 1) s.day = 2;
    if (!/^#[0-9a-f]{6}$/i.test(s.color)) s.color = f.color;
    return s;
  }

  function levelOf(cfg, save) { return Logic.level(cfg, save.stars); }
  function waffleOn(cfg, save) { return save.day >= cfg.unlock.waffle && levelOf(cfg, save) >= cfg.waffleLevel; }
  function on(cfg, save, what) { return save.day >= cfg.unlock[what]; }

  function kit(cfg, save) {
    return Logic.kit(cfg, save.up, { day: save.day, waffle: waffleOn(cfg, save), level: levelOf(cfg, save) });
  }

  /* The morning's news. A day that brings a new food stays ordinary.
     Settled the first time it is asked, so it cannot change after she has shopped for it. */
  function hint(cfg, save) {
    if (!save.news || save.news.day !== save.day) save.news = { day: save.day, is: forecast(cfg, save) };
    return save.news.is;
  }
  function forecast(cfg, save) {
    if (!on(cfg, save, 'hints') || (waffleOn(cfg, save) && !save.seen.waffle)) return 'sunny';
    if (!save.seen.hints) return 'hot';
    var names = ['sunny', 'hot', 'trip', 'sunny', 'hot', 'trip'];
    if (save.up.cocoa) names.push('chilly', 'chilly');
    return names[(save.day * 7 + 3) % names.length];
  }

  function patienceScale(cfg, save) {
    var h = save.history.slice(-cfg.adjust.afterDays);
    if (h.length < cfg.adjust.afterDays) return 1;       // quiet help after hard days, a bit faster after great ones
    if (h.every(function (d) { return d === 'hard'; })) return cfg.adjust.slower;
    if (h.every(function (d) { return d === 'great'; })) return cfg.adjust.faster;
    return 1;
  }

  function shop(cfg, save, extra) {
    var opts = { kit: kit(cfg, save), hint: hint(cfg, save), patienceScale: patienceScale(cfg, save) };
    if (on(cfg, save, 'supplies')) {
      opts.stock = {};
      cfg.stockKeys.forEach(function (k) { opts.stock[k] = save.stock[k] || 0; });
    }
    Object.keys(extra || {}).forEach(function (k) { opts[k] = extra[k]; });
    return new Logic.Shop(cfg, save.day, opts);
  }

  /* ---------- supplies ---------- */
  function sells(cfg, save) {                            // what she can stock up on today
    var k = kit(cfg, save), list = ['batter', 'lemon'].concat(k.toppings);
    if (k.cocoa) list.push('cocoa');
    return cfg.stockKeys.filter(function (key) { return list.indexOf(key) >= 0; });
  }
  function packCost(cfg, key) { return cfg.stockCost[key] * cfg.pack; }

  function buy(cfg, save, key) {
    var cost = packCost(cfg, key);
    if (save.coins < cost) return false;
    save.coins -= cost;
    save.spent += cost;
    save.stock[key] = (save.stock[key] || 0) + cfg.pack;
    save.age[key] = 0;
    return true;
  }
  /* A pack bought this morning can go back. */
  function putBack(cfg, save, key, bought) {
    var cost = packCost(cfg, key);
    if (!(bought[key] > 0) || (save.stock[key] || 0) < cfg.pack) return false;
    bought[key]--;
    save.coins += cost;
    save.spent -= cost;
    save.stock[key] -= cfg.pack;
    return true;
  }
  /* If she cannot afford to open, a neighbor brings a free basic basket. */
  function neighbor(cfg, save) {
    if (!on(cfg, save, 'supplies') || (save.stock.batter || 0) >= cfg.pack || save.coins >= packCost(cfg, 'batter')) return false;
    Object.keys(cfg.neighborBasket).forEach(function (k) {
      save.stock[k] = Math.max(save.stock[k] || 0, cfg.neighborBasket[k]);
      save.age[k] = 0;
    });
    return true;
  }

  /* ---------- upgrades ---------- */
  function item(cfg, save, id) {                         // 'kitchen.spot'
    var a = id.split('.'), def = a[0] === 'kitchen' && cfg.kitchen[a[1]];
    if (!def) return null;
    var have = save.up[a[1]] || 0;
    return { id: id, group: a[0], key: a[1], have: have, max: def.prices.length, price: def.prices[have],
      done: have >= def.prices.length };
  }

  function upgrade(cfg, save, id) {
    var it = item(cfg, save, id);
    if (!it || it.done || save.coins < it.price) return false;
    save.coins -= it.price;
    save.up[it.key] = it.have + 1;
    if (cfg.stockCost[it.key] && on(cfg, save, 'supplies')) {   // a new topping or drink comes with a first pack
      save.stock[it.key] = (save.stock[it.key] || 0) + cfg.pack;
      save.age[it.key] = 0;
    }
    if (save.pin === id) save.pin = '';
    return true;
  }

  /* ---------- Rosy ---------- */
  function petItem(cfg, save, id) {                      // 'hat.crown'
    var a = id.split('.'), price = cfg.pet[a[0]] && cfg.pet[a[0]][a[1]];
    if (price === undefined) return null;
    var owned = !!save.pet.own[id] || id === 'fur.gold';          // the fur she came with
    var stacks = a[0] === 'toy' || a[0] === 'trick';
    return { id: id, slot: a[0], kind: a[1], price: price, owned: owned, prize: price === 0 && !owned,
      worn: stacks ? owned : (save.pet.wear[a[0]] || (a[0] === 'fur' ? 'gold' : '')) === a[1] };
  }
  /* Buying also puts it on. */
  function petBuy(cfg, save, id) {
    var it = petItem(cfg, save, id);
    if (!it || it.owned || it.prize || save.coins < it.price) return false;
    save.coins -= it.price;
    save.pet.own[id] = true;
    if (it.slot !== 'toy' && it.slot !== 'trick') save.pet.wear[it.slot] = it.kind;
    if (save.pin === 'pet.' + id) save.pin = '';
    return true;
  }
  /* Puts on something she owns, or takes it off again. */
  function petWear(cfg, save, id) {
    var it = petItem(cfg, save, id);
    if (!it || !it.owned || it.slot === 'toy' || it.slot === 'trick') return false;
    save.pet.wear[it.slot] = it.worn ? '' : it.kind;
    return true;
  }
  function petList(save, slot) {                         // the toys or tricks she has, in order
    return Object.keys(save.pet.own).filter(function (id) { return id.indexOf(slot + '.') === 0; }).map(function (id) { return id.split('.')[1]; });
  }

  /* What she is saving up for, in the shop or for Rosy. */
  function goal(cfg, save) {
    if (!save.pin) return null;
    if (save.pin.indexOf('pet.') === 0) {
      var p = petItem(cfg, save, save.pin.slice(4));
      return p && !p.owned ? { key: p.kind, price: p.price } : null;
    }
    var it = item(cfg, save, save.pin);
    return it && !it.done ? { key: it.key, price: it.price } : null;
  }

  /* A few things on sale each day: the cheapest one, anything she is saving for, and a surprise. */
  function offers(cfg, save) {
    var pool = Object.keys(cfg.kitchen).map(function (k) { return item(cfg, save, 'kitchen.' + k); }).filter(function (it) {
      return !it.done && (it.key !== 'fridge' || save.day >= cfg.kitchen.fridge.from);
    });
    pool.sort(function (a, b) { return a.price - b.price; });
    var list = [];
    function take(it) { if (it && list.length < cfg.offers && list.indexOf(it) < 0) list.push(it); }
    take(pool.filter(function (it) { return it.id === save.pin; })[0]);
    take(pool[0]);
    for (var i = 0; i < pool.length * 2 && list.length < cfg.offers; i++) take(pool[(save.day * 3 + i * 5) % pool.length]);
    pool.forEach(take);
    return list.sort(function (a, b) { return a.price - b.price; });
  }

  /* ---------- decorating ---------- */
  function decorPrice(cfg, spot, theme) { return theme === 'cozy' ? 0 : cfg.decor[spot][theme]; }
  function owns(save, spot, theme) { return theme === 'cozy' || !!save.owned[spot + '.' + theme]; }
  function complete(save, theme) { return SPOTS.every(function (s) { return save.owned[s + '.' + theme]; }); }

  /* Buys if needed, then puts it up. Returns 'bought', 'set' (that finished a set), 'used' or ''. */
  function decorate(cfg, save, spot, theme) {
    var result = 'used';
    if (!owns(save, spot, theme)) {
      var price = decorPrice(cfg, spot, theme);
      if (save.coins < price) return '';
      save.coins -= price;
      save.owned[spot + '.' + theme] = true;
      result = complete(save, theme) ? 'set' : 'bought';
    }
    save.use[spot] = theme;
    if (result === 'set') {                              // Rosy gets something to match
      save.pet.own[SET_PRIZE[theme]] = true;
      save.pet.wear.hat = SET_PRIZE[theme].split('.')[1];
    }
    return result;
  }

  /* ---------- closing time ---------- */
  function close(cfg, save, sh) {
    var st = sh.stats, stocked = !!sh.stock;
    var food = stocked ? save.spent : st.food;
    var kept = st.moneyIn - food;
    var levelBefore = levelOf(cfg, save);
    save.coins += stocked ? st.moneyIn : kept;          // stocked days were paid for in the morning
    var gift = Math.max(0, -save.coins);                // never below zero: a neighbor helps
    save.coins += gift;
    save.stars += st.stars;
    save.daysPlayed++;

    var spoiled = 0;
    if (stocked) {
      var nights = (save.up.fridge || 0);
      cfg.stockKeys.forEach(function (k) {
        var n = sh.stock[k] || 0;
        if (cfg.spoils[k] && n > 0) {
          save.age[k] = (save.age[k] || 0) + 1;
          if (save.age[k] >= cfg.spoils[k] + nights) { spoiled += n * cfg.stockCost[k]; n = 0; }
        }
        save.stock[k] = n;
      });
    }

    var total = sh.plan.length;
    var perfect = st.served === total && st.wasted === 0 && st.burnt === 0 && st.leftover === 0 && !spoiled;
    save.history = save.history.concat(st.missed >= 3 ? 'hard' : perfect ? 'great' : 'ok').slice(-5);
    var best = perfect && kept > save.bestKept;
    save.bestKept = Math.max(save.bestKept, kept);
    var day = save.day;
    save.day++;
    save.spent = 0;
    return { day: day, moneyIn: st.moneyIn, food: food, kept: kept, gift: gift, stars: st.stars, spoiled: spoiled,
      perfect: perfect, best: best, total: total, levelBefore: levelBefore, levelNow: levelOf(cfg, save) };
  }

  var api = { fresh: fresh, migrate: migrate, levelOf: levelOf, waffleOn: waffleOn, on: on, kit: kit, hint: hint, shop: shop,
    patienceScale: patienceScale, sells: sells, packCost: packCost, buy: buy, putBack: putBack, neighbor: neighbor,
    item: item, upgrade: upgrade, offers: offers, decorPrice: decorPrice, owns: owns, decorate: decorate, petItem: petItem, petBuy: petBuy, petWear: petWear, petList: petList, goal: goal, close: close,
    THEMES: THEMES, SPOTS: SPOTS, LAYERS: LAYERS, SET_PRIZE: SET_PRIZE };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Career = api;
})(this);
