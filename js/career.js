/* Everything that happens between days: the save, supplies, upgrades, decorating and
   closing time. No screen or sound here, so a computer player can test it. */
(function (root) {
  'use strict';
  var Logic = typeof module !== 'undefined' ? require('./logic.js') : root.Logic;
  var VISITORS = typeof module !== 'undefined' ? require('./visitors.js') : root.VISITORS;

  var COLOR = '#e4574f';
  var THEMES = ['rainbow', 'beach', 'candy', 'space', 'jungle', 'winter', 'ocean', 'farm', 'castle', 'sakura'];
  var SPOTS = ['wall', 'counter', 'art', 'plant', 'lights'];
  var SET_PRIZE = { rainbow: 'hat.flowers', beach: 'hat.sunhat', candy: 'bow.rainbow', space: 'hat.propeller', jungle: 'hat.cowboy',
    winter: 'hat.winter', ocean: 'glasses.goggles', farm: 'hat.strawberry', castle: 'hat.viking', sakura: 'hat.bunny' };
  var LAYERS = ['back', 'paws', 'apron', 'bow', 'glasses', 'hat'];   // drawn over the puppy in this order

  function fresh() {
    return { v: 1, season: SEASON, coins: 0, stars: 0, day: 1, daysPlayed: 0, name: '', color: COLOR, muted: false,
      named: false, seen: {}, history: [], lostShare: [], hired: 0, helperAsked: 0, flyer: 0, books: [], bestKept: 0,
      lv: 2, curve: 2, picked: 0, stamps: 0, trips: 0, been: {}, tripAt: {}, cards: {}, since: {}, newBill: 0, jarCoins: 0, taxPaid: 0, up: {}, pet: { own: {}, wear: {} }, owned: {}, use: {}, stock: {}, age: {}, spent: 0, pin: '', met: {}, goals: 0, box: false, noMusic: false, noFx: false,
      trophies: {}, regulars: {}, doom: 0, tried: 0, fails: {}, pick: {}, dish: {}, made: {}, gifts: {}, shelf: {}, owed: 0, offer: [], dishServed: 0, threes: 0 };
  }

  /* Versions 4 and 5 each changed the game so much that everyone starts again from day 1: a save from an earlier
     season is set aside. Leave this number alone unless the player is to start over. */
  var SEASON = 5;
  /* Saves gain any new fields. */
  function migrate(s) {
    var f = fresh();
    if (!s || typeof s !== 'object' || !(s.v >= 1) || !(s.season >= SEASON)) return f;
    var fromDayOne = s.up === undefined, old = s.lv !== 2, quick = s.curve !== 2;
    Object.keys(f).forEach(function (k) {
      var want = f[k], got = s[k];
      if (got === undefined || got === null || typeof got !== typeof want || Array.isArray(got) !== Array.isArray(want)) s[k] = want;
    });
    if (!s.pet.own || !s.pet.wear) s.pet = f.pet;
    if (fromDayOne && s.daysPlayed >= 1) s.day = 2;
    if (!/^#[0-9a-f]{6}$/i.test(s.color)) s.color = f.color;
    if (old) carryOver(s);
    if (quick) {                                            // levels the player already passed do not ask for their challenge
      restretch(s); s.curve = 2;
      [5, 10].forEach(function (l) { if (s.stars >= SLOW[l]) s.trophies[l] = s.day; });
    }
    return s;
  }

  /* Levels now take more stars. A save from the quicker scale keeps its level and how far along it was. */
  var QUICK = [0, 7, 16, 40, 65, 105, 155, 220, 285, 360, 440, 530], SLOW = [0, 14, 35, 60, 90, 130, 170, 210, 255, 300, 355, 410];
  function restretch(s) {
    var n = 1;
    while (n < QUICK.length && s.stars >= QUICK[n]) n++;
    if (n >= QUICK.length) { s.stars += SLOW[n - 1] - QUICK[n - 1]; return; }
    s.stars = Math.round(SLOW[n - 1] + (s.stars - QUICK[n - 1]) / (QUICK[n] - QUICK[n - 1]) * (SLOW[n] - SLOW[n - 1]));
  }

  /* A save from before levels ran the game: the player keeps the player's level and everything the player had. */
  var OLD = [0, 34, 85, 130, 190, 270], NEW = [0, 7, 16, 40, 65, 105];
  function carryOver(s) {
    var n = 1;
    while (n < OLD.length && s.stars >= OLD[n]) n++;
    s.stars = NEW[n - 1];                                  // the same level on the new scale
    if (s.day >= 5 && n >= 2 && !s.up.irons) { s.up.irons = 1; s.stars = Math.max(s.stars, NEW[3]); }   // the player has waffles
    s.lv = 2;
  }

  function levelOf(cfg, save) { return Logic.level(cfg, save.stars); }
  function waffleOn(cfg, save) { return (save.up.irons || 0) > 0; }
  function on(cfg, save, what) { return levelOf(cfg, save) >= cfg.unlock[what] && (save.day || 1) >= (cfg.fromDay[what] || 0); }

  function kit(cfg, save) {
    var trip = tripDay(cfg, save), away = trip === 'beach' || trip === 'night';
    return Logic.kit(cfg, save.up, { level: levelOf(cfg, save), truck: trip === 'truck', trip: away ? trip : '', tripStage: away ? tripStage(save, trip) : 0 });
  }

  /* Mr. Dill can be hired on an ordinary day at home, if the player can pay him. */
  function canHire(cfg, save) {
    var t = today(cfg, save);
    return on(cfg, save, 'helper') && !t.trip && !t.challenge && save.coins >= cfg.helper.pay;
  }

  /* Flyers can be printed for an ordinary day at home, if the player can pay for them. */
  function canFlyer(cfg, save) {
    var t = today(cfg, save);
    return on(cfg, save, 'flyers') && !t.trip && !t.challenge && !t.party && !cfg.days[save.day] && save.coins >= cfg.flyer.cost;
  }

  /* How many people the player may lose on a truck trip and still earn a stamp: about what the player loses on a usual day,
     so a slower cook has the same chance at it as a quick one. */
  function stampLimit(cfg, save, total, trip) {
    var T = cfg.truck, last = save.lostShare || [];
    var usual = last.length ? last.reduce(function (a, b) { return a + b; }, 0) / last.length : 0;
    var spare = (cfg.trips[trip] || {}).spare || 0;                 // the newer stalls ask a little less
    return Math.max(T.lost, Math.round(total * Math.min(T.cap, usual + spare)));
  }

  /* Which trip today is: 'truck', 'beach', 'night', or '' at home. A trip the player has not been on comes first,
     then whichever the player has been away from longest. */
  function tripDay(cfg, save) {
    var T = cfg.truck, day = save.day, lv = levelOf(cfg, save);
    if (lv < cfg.unlock.truck || day % T.every !== T.on || cfg.days[day] || due(cfg, save) || day % cfg.party.every === cfg.party.on) return '';
    var last = save.tripAt || {};
    return ['truck', 'beach', 'night'].filter(function (k) { return lv >= cfg.unlock[k]; })
      .map(function (k, i) { return { k: k, at: (last[k] || 0) * 10 + i }; })
      .sort(function (a, b) { return a.at - b.at; })[0].k;
  }
  /* The beach and the night market add a new move on each of the player first three visits. */
  function tripStage(save, trip) { return Math.min(3, ((save.been || {})[trip] || 0) + 1); }

  /* Where the taco truck goes today, or '' on any other day. */
  function truckDay(cfg, save) {
    var T = cfg.truck;
    return tripDay(cfg, save) === 'truck' ? T.places[Math.floor(save.day / T.every) % T.places.length] : '';
  }

  /* The morning's news. A day that brings a new food stays ordinary.
     Settled the first time it is asked, so it cannot change after the player has shopped for it. */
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

  /* What is different about today: a special day, a small goal, and who might drop in.
     The same day always gives the same answer, however often it is asked. */
  function today(cfg, save) {
    var lv = levelOf(cfg, save), day = save.day, seed = day * 131 + 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    rnd(); rnd();
    var special = '';
    if (lv >= cfg.unlock.special && day % 3 === 1) special = cfg.specials[Math.floor(day / 3) % cfg.specials.length];

    var visitors = [], V = cfg.visitors;
    if (day === V.first.day) visitors.push(V.first.who);       // the first rare friend is planned, to show the player how it works
    else if (day > V.first.day && !cfg.days[day]) {
      var chance = V.chance + (save.up.clover || 0) * 0.05;
      var n = rnd() < chance ? 1 : 0;
      if (day - (save.rareDay || V.first.day) >= V.drought) n = Math.max(1, n);     // a long unlucky run ends here
      if (lv >= V.twoFromLevel && rnd() < V.two + (save.up.clover || 0) * 0.05) n++;
      if (special === 'parade') n = Math.max(1, n) + 1;
      var pool = VISITORS.list.filter(function (v) { return !v.trip && v.at <= lv && (!v.drink || on(cfg, save, 'cocoa')); }).map(function (v) { return v.id; });
      for (var i = 0; i < n && pool.length; i++) {
        var unmet = pool.filter(function (id) { return !save.met[id]; });
        var from = unmet.length ? unmet : pool;
        var id = from[Math.floor(rnd() * from.length)];
        visitors.push(id);
        pool.splice(pool.indexOf(id), 1);
      }
    }

    // asked for from the cheat menu: unicorn and professor come by luck, so only the others can be booked
    if (save.summon && !cfg.days[day] && VISITORS.byId[save.summon] && save.summon !== 'unicorn') {
      visitors = [save.summon].concat(visitors.filter(function (id) { return id !== save.summon; }));
    }

    var challenge = due(cfg, save), trip = tripDay(cfg, save), truck = truckDay(cfg, save);
    if (challenge) { special = ''; visitors = []; }
    if (trip) {                                         // out on the road: only friends who eat whatever is cooking
      special = '';
      visitors = visitors.filter(function (id) { var v = VISITORS.byId[id]; return !v.want && !v.drink; });
    }
    if (trip === 'beach' || trip === 'night') {         // one of the friends who only live there
      var locals = VISITORS.list.filter(function (v) { return v.trip === trip; }).map(function (v) { return v.id; });
      var fresh = locals.filter(function (id) { return !save.met[id]; });
      visitors = [fresh.length ? fresh[0] : locals[day % locals.length]];
    }
    var P = cfg.party, party = 0;
    if (!challenge && !cfg.days[day] && lv >= cfg.unlock.party && day % P.every === P.on) {
      party = Math.min(P.most, P.items + Math.floor((lv - cfg.unlock.party) / P.moreEvery));
      special = '';
    }
    var offer = !challenge && !party && !trip && !special && !cfg.days[day] && lv >= cfg.unlock.pick ? offered(cfg, save) : [];
    var picked = save.pick.day === day && offer.indexOf(save.pick.id) >= 0 ? save.pick.id : '';
    if (picked && cfg.pick[picked].visitor) {
      var friend = VISITORS.list.filter(function (v) { return !v.trip && v.at <= lv && !v.drink && visitors.indexOf(v.id) < 0; });
      var unmet = friend.filter(function (v) { return !save.met[v.id]; });
      var from = unmet.length ? unmet : friend;
      if (from.length) visitors.push(from[day % from.length].id);
    }
    var goal = null, G = cfg.goals;
    if (!challenge && !trip && on(cfg, save, 'goals') && !cfg.days[day]) {
      var kinds = ['quick', 'lemons', 'pancakes', 'happy', 'noburn', 'stars', 'coins', 'everyone'];
      if (kit(cfg, save).waffle) kinds.push('waffles');
      if (kit(cfg, save).toppings.length) kinds.push('topped', 'topped');
      var kind = kinds[(day * 3 + Math.floor(day / 5)) % kinds.length];
      var row = cfg.plan[Math.min(lv, Object.keys(cfg.plan).length)];
      var need = kind === 'happy' ? Math.floor(row.count * G.happy) : kind === 'noburn' || kind === 'everyone' ? Math.floor(row.count * 0.5)
        : kind === 'stars' ? row.count : kind === 'coins' ? row.count * G.coins : G[kind];
      goal = { kind: kind, need: need };                      // the prize is a treasure chest
    }
    return { special: special, visitors: visitors, goal: goal, challenge: challenge, party: party, offer: offer, picked: picked, truck: truck, trip: trip };
  }
  /* The two cards on offer this morning: always the same two for the same day. */
  function offered(cfg, save) {
    var k = kit(cfg, save), seed = save.day * 613 + 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    rnd(); rnd();
    var pool = Object.keys(cfg.pick).filter(function (id) {
      var need = cfg.pick[id].needs;
      return !need || (need === 'waffle' ? k.waffle : !!(k.sweets.ice || k.sweets.muffin || k.sweets.smoothie));
    });
    var a = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    return [a, pool[Math.floor(rnd() * pool.length)]];
  }
  function choose(cfg, save, id) {                        // once a day, and it cannot be changed
    var t = today(cfg, save);
    if (t.picked || t.offer.indexOf(id) < 0) return false;
    save.pick = { day: save.day, id: id };
    return true;
  }

  /* ---------- the player's own dish ---------- */
  function dishId(base, tops) { return [base].concat(root_menu().TOPS.filter(function (t) { return tops.indexOf(t) >= 0; })).join('+'); }
  function root_menu() { return typeof module !== 'undefined' ? require('./menu.js') : root.MENU; }
  function setDish(cfg, save, base, tops, name) {
    var k = Logic.kit(cfg, save.up, { level: levelOf(cfg, save) });   // the shop at home, even on a day away
    if (!on(cfg, save, 'dish') || (base !== 'pancake' && base !== 'waffle') || (base === 'waffle' && !k.waffle)) return false;
    if (!tops.length || tops.length > 2 || !tops.every(function (t) { return k.toppings.indexOf(t) >= 0; })) return false;
    var id = dishId(base, tops);
    if (root_menu().list.indexOf(id) < 0) return false;
    save.dish = { id: id, name: String(name || '').trim().slice(0, 18) };
    return true;
  }
  /* Rent, taxes and the rainy-day jar. Each starts the day the player is told about it, one a day. */
  var BILLS = ['rent', 'taxes', 'jar'];
  function billNews(cfg, save) {
    var since = save.since || (save.since = {});
    if (save.newBill === save.day) return '';
    return BILLS.filter(function (k) { return !since[k] && on(cfg, save, k); })[0] || '';
  }
  function startBill(save, key) { (save.since || (save.since = {}))[key] = save.day; save.newBill = save.day; }
  function daysLeft(save, key, every) {                    // 0: today, 1: tomorrow, -1: the player has no such bill yet
    var from = (save.since || {})[key];
    return from ? every - 1 - (save.day - from) % every : -1;
  }
  function rentIn(cfg, save) { return daysLeft(save, 'rent', cfg.bills.every); }
  function breakIn(cfg, save) { return daysLeft(save, 'jar', cfg.bills.breakEvery); }
  function broken(cfg, save) { return cfg.bills.broken[Math.floor((save.day - save.since.jar) / cfg.bills.breakEvery) % cfg.bills.broken.length]; }
  function built(cfg, save) { return Math.min(cfg.bills.city.length, Math.floor((save.taxPaid || 0) / cfg.bills.cityEvery)); }
  function jarMove(cfg, save, way) {                       // way 1 puts coins in, -1 takes them out
    var n = Math.min(cfg.bills.jarStep, way > 0 ? save.coins : save.jarCoins || 0);
    save.coins -= way * n;
    save.jarCoins = (save.jarCoins || 0) + way * n;
    return n;
  }
  /* The bills of the day just played, taken from the jar (repairs only) and the player's coins. */
  function payBills(cfg, save, kept) {
    var B = cfg.bills, out = { rent: 0, tax: 0, repair: 0, fromJar: 0, thing: '', stars: 0, paid: 0, helped: 0, built: '' };
    if (rentIn(cfg, save) === 0) out.rent = B.rent;
    if ((save.since || {}).taxes) out.tax = Math.max(0, Math.floor((kept - out.rent) / B.taxOf));
    if (breakIn(cfg, save) === 0) {
      out.repair = B.repair;
      out.thing = broken(cfg, save);
      out.fromJar = Math.min(save.jarCoins || 0, B.repair);
      save.jarCoins = (save.jarCoins || 0) - out.fromJar;
      if (out.fromJar === B.repair) { out.stars = B.jarStars; save.stars += out.stars; }     // the player was ready for it
    }
    var owed = out.rent + out.tax + out.repair - out.fromJar;
    out.paid = Math.min(owed, save.coins);
    out.helped = owed - out.paid;
    save.coins -= out.paid;
    var had = built(cfg, save);
    save.taxPaid = (save.taxPaid || 0) + out.tax;
    if (built(cfg, save) > had) out.built = B.city[built(cfg, save) - 1];
    return out;
  }

  /* From level 24 the player sets the price of the player's own dish each morning: null on the days there is nothing to set. */
  function priceDay(cfg, save) {
    var d = save.dish;
    if (!on(cfg, save, 'price') || !d || !d.id || tripDay(cfg, save) || !Logic.available(kit(cfg, save), d.id)) return null;
    var t = today(cfg, save);
    if (t.challenge) return null;
    var m = root_menu(), w = d.id.split('+'), price = cfg.price;
    var base = w.reduce(function (sum, x) { return sum + price[x]; }, 0) + cfg.dish.extra, hungry = !!(t.special || t.party), choices = {};
    Object.keys(cfg.pricing).forEach(function (k) {
      var c = cfg.pricing[k];
      choices[k] = { coins: base + c.step, step: c.step, want: hungry && c.hungry ? c.hungry : c.want };
    });
    return { id: d.id, name: d.name, party: !!t.party, special: t.special, hungry: hungry, choices: choices };
  }
  function setPrice(save, pick) { save.price = { day: save.day, pick: pick }; }
  function priceNow(save) { return save.price && save.price.day === save.day ? save.price.pick : 'normal'; }
  function addDish(cfg, save, sh) {
    var d = save.dish;
    if (!d || !d.id || !on(cfg, save, 'dish') || !Logic.available(sh.kit, d.id)) return;
    var info = priceDay(cfg, save), pick = priceNow(save), asks = cfg.dish.asks;
    function plain(c, i) { return i > 1 && !c.party && !c.extra && c.who !== 'banker' && !VISITORS.byId[c.who] && !sh.regulars[c.who]; }
    if (info) {
      var chosen = info.choices[pick], usual = cfg.pricing.normal.want, more = chosen.want - usual;
      sh.priced = { id: d.id, name: d.name, pick: pick, step: chosen.step, sold: 0, coins: 0 };
      var crowd = (typeof module !== 'undefined' ? require('./crowd.js').CROWD : root.CROWD).people;
      for (var e = 0; e < more && sh.plan.length > 2; e++) {      // a low price brings someone extra for it
        var j = Math.floor(sh.plan.length * 0.6), here = sh.plan.map(function (c) { return c.who; });
        var who = crowd.filter(function (p) { return here.indexOf(p) < 0; })[(save.day * 7 + e) % Math.max(1, crowd.length - here.length)] || crowd[0];
        sh.plan.splice(j, 0, { at: Math.round((sh.plan[j - 1].at + sh.plan[j].at) * 5) / 10, who: who, want: [d.id], dishAt: 0, extra: true });
      }
      for (var f = 0; f < -more; f++) {                          // and at a high one somebody who wanted it stays away
        for (var x = Math.floor(sh.plan.length / 2); x < sh.plan.length; x++) if (plain(sh.plan[x], x)) { sh.plan.splice(x, 1); break; }
      }
      asks = Math.min(chosen.want, usual);
    }
    var open = [];
    sh.plan.forEach(function (c, i) { if (plain(c, i)) open.push(i); });
    for (var n = 0; n < asks && open.length; n++) {
      var at = open.splice(Math.floor(open.length * (n + 1) / (asks + 1)), 1)[0], c = sh.plan[at];
      var food = -1;
      c.want.forEach(function (w, j) { if (food < 0 && !Logic.isDrink(w) && !Logic.isSweet(Logic.parse(w).base)) food = j; });
      var want = c.want.slice();
      if (food < 0) food = 0;
      want[food] = d.id;
      sh.plan[at] = { at: c.at, who: c.who, want: want, dishAt: food };
    }
    sh.dishName = d.name;
  }
  function recipeStars(cfg, n) { return cfg.dish.stars.filter(function (need) { return n >= need; }).length; }
  /* The lowest challenge the player has reached and not yet won, or 0. */
  function due(cfg, save) {
    if (cfg.days[save.day]) return 0;
    var lv = levelOf(cfg, save);
    return Object.keys(cfg.challenges).map(Number).sort(function (a, b) { return a - b; })
      .filter(function (l) { return lv >= l && !save.trophies[l]; })[0] || 0;
  }
  /* What it takes to win one, a little kinder each time after the player has lost it `ease` times. */
  function target(cfg, save, level) {
    var rule = cfg.challenges[level], losses = Math.max(0, (save.fails[level] || 0) - cfg.ease + 1), help = losses * cfg.easeStep;
    return { level: level, twist: rule.twist, rival: rule.rival || 'boss', item: rule.item || '', allow: rule.allow + help, spoil: rule.spoil + help, help: help };
  }
  /* Stars wait just under the next level until the challenge is won. */
  function gate(cfg, save) {
    var open = Object.keys(cfg.challenges).map(Number).sort(function (a, b) { return a - b; }).filter(function (l) { return !save.trophies[l]; })[0];
    if (open && open < cfg.levels.length) save.stars = Math.min(save.stars, cfg.levels[open] - 1);
  }
  function progress(goal, sh) {
    var s = sh.stats;
    return { quick: s.quick, lemons: s.lemons, pancakes: s.pancakes + s.waffles, topped: s.topped, happy: s.served,
      noburn: s.burnt ? 0 : s.served, stars: s.stars, coins: s.moneyIn, waffles: s.waffles, everyone: s.missed ? 0 : s.served }[goal.kind];
  }

  function patienceScale(cfg, save) {
    var h = save.history.slice(-cfg.adjust.afterDays);
    if (h.length < cfg.adjust.afterDays) return 1;       // quiet help after hard days, a bit faster after great ones
    if (h.every(function (d) { return d === 'hard'; })) return cfg.adjust.slower;
    if (h.every(function (d) { return d === 'great'; })) {
      var run = save.history.slice(-cfg.adjust.sharpDays);
      return run.length === cfg.adjust.sharpDays && run.every(function (d) { return d === 'great'; }) ? cfg.adjust.sharp : cfg.adjust.faster;
    }
    return 1;
  }

  function shop(cfg, save, extra) {
    var t = today(cfg, save);
    var opts = { kit: kit(cfg, save), hint: t.trip ? 'sunny' : hint(cfg, save), patienceScale: patienceScale(cfg, save), special: t.special, visitors: t.visitors };
    if (t.special === 'rain' && opts.kit.cocoa) opts.hint = 'chilly';
    if (on(cfg, save, 'supplies') && !t.trip) {      // the trips come stocked
      opts.stock = {};
      cfg.stockKeys.forEach(function (k) { opts.stock[k] = save.stock[k] || 0; });
    }
    var rule = t.challenge ? cfg.challenges[t.challenge] : null;
    var perk = t.picked ? cfg.pick[t.picked] : null;
    if (perk) {
      opts.perk = perk;
      if (perk.patience) opts.patienceScale *= perk.patience;
    }
    if (t.party) opts.party = t.party;
    if (rule) {
      opts.plain = true;                              // a rival day: no decorating against the clock
      if (rule.pace) opts.pace = rule.pace;
      if (rule.patience) opts.patienceScale *= rule.patience;
      var lost = Math.max(0, (save.fails[t.challenge] || 0) - cfg.ease + 1);         // and each loss makes the crowd a bit more patient
      opts.patienceScale *= 1 + cfg.easeWait * Math.min(5, lost);
      if (rule.sweetShare) opts.sweetShare = rule.sweetShare;
      if (rule.waffleShare) opts.waffleShare = rule.waffleShare;
      if (rule.item === 'ice' || rule.item === 'muffin' || rule.item === 'smoothie') opts.sweetOnly = rule.item;
      if (rule.two) opts.two = rule.two;
      if (rule.twist === 'boss') opts.boss = true;
    }
    Object.keys(extra || {}).forEach(function (k) { opts[k] = extra[k]; });
    if (t.trip === 'beach' || t.trip === 'night') opts.patienceScale *= cfg.trips[t.trip].patience;
    var flyers = save.flyer === save.day && !rule && !t.trip && !t.party && on(cfg, save, 'flyers');
    if (flyers) opts.flyer = cfg.flyer.extra;
    var sh = new Logic.Shop(cfg, save.day, opts);
    sh.flyers = flyers;
    sh.goal = t.goal;
    sh.truck = t.truck;
    sh.trip = t.trip;
    if (save.hired === save.day && !rule && !t.trip && on(cfg, save, 'helper')) sh.helper = { cup: null, wait: 1 };
    if (sh.trip) sh.stampLimit = stampLimit(cfg, save, sh.plan.length, t.trip);
    sh.challenge = rule ? target(cfg, save, t.challenge) : null;
    if (sh.challenge && sh.challenge.item) {             // never more than the day actually asks for
      var asked = function (item) {
        return sh.plan.reduce(function (n, c) { return n + c.want.filter(function (w) { return Logic.counts(w).indexOf(item) >= 0; }).length; }, 0);
      };
      if (!asked(sh.challenge.item)) sh.challenge.item = 'pancake';          // no waffle iron yet
      var all = asked(sh.challenge.item);
      sh.challenge.need = Math.max(Math.min(3, all), Math.floor(all * cfg.rivalShare) - sh.challenge.help);
    }
    if (!rule && !t.trip) { addRegular(cfg, save, sh); addDish(cfg, save, sh); }
    return sh;
  }

  /* One of the regulars drops in most days, asking for the usual. */
  function addRegular(cfg, save, sh) {
    var R = cfg.regulars, day = save.day;
    if (day < R.fromDay || cfg.days[day]) return;
    var k = sh.kit, ok = R.list.filter(function (r) {
      var p = Logic.parse(r.want);
      return (p.base !== 'waffle' || k.waffle) && p.tops.every(function (t) { return k.toppings.indexOf(t) >= 0; });
    });
    var who = ok[day % ok.length];
    for (var i = 2; who && i < sh.plan.length; i++) {
      var c = sh.plan[i];
      if (c.who === 'banker' || c.party || VISITORS.byId[c.who]) continue;
      sh.plan[i] = { at: c.at, who: who.id, want: [who.want] };
      sh.regulars[who.id] = { name: who.name, hearts: save.regulars[who.id] || 0 };
      return;
    }
  }

  /* ---------- supplies ---------- */
  function sells(cfg, save) {                            // what the player can stock up on today
    var k = kit(cfg, save), list = ['batter', 'lemon'].concat(k.toppings);
    if (k.cocoa) list.push('cocoa');
    return cfg.stockKeys.filter(function (key) { return list.indexOf(key) >= 0; });
  }
  function packCost(cfg, key) { return cfg.stockCost[key] * cfg.pack; }
  function welcome(cfg, save) {
    if (!on(cfg, save, 'supplies')) return;
    sells(cfg, save).forEach(function (k) {
      if (save.seen['got_' + k]) return;
      save.seen['got_' + k] = true;
      save.stock[k] = Math.max(save.stock[k] || 0, k === 'batter' || k === 'lemon' ? cfg.pack * 2 : cfg.pack);
      save.age[k] = 0;
    });
  }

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
  /* How many of today's people the shelves can feed: each order uses up its food in turn. */
  function feeds(cfg, save) {
    var plan = shop(cfg, save).plan, left = {}, fed = 0, short = {};
    sells(cfg, save).forEach(function (k) { left[k] = save.stock[k] || 0; });
    plan.forEach(function (c) {
      var need = {};
      c.want.forEach(function (w) {
        var p = Logic.parse(w), base = Logic.isDrink(w) ? p.base : 'batter';
        if (Logic.isSweet(p.base)) return;
        need[base] = (need[base] || 0) + 1;
        p.tops.forEach(function (t) { need[t] = (need[t] || 0) + 1; });
      });
      var out = Object.keys(need).filter(function (k) { return k in left && left[k] < need[k]; });
      if (out.length) { out.forEach(function (k) { short[k] = true; }); return; }
      Object.keys(need).forEach(function (k) { left[k] -= need[k]; });
      fed++;
    });
    var canBuy = Object.keys(short).some(function (k) { return save.coins >= packCost(cfg, k); });
    return { people: plan.length, fed: fed, canBuy: canBuy };
  }
  /* If the player cannot afford to open, a neighbor brings a free basic basket. */
  function neighbor(cfg, save) {
    if (!on(cfg, save, 'supplies') || (save.stock.batter || 0) >= cfg.pack || save.coins >= packCost(cfg, 'batter')) return false;
    Object.keys(cfg.neighborBasket).forEach(function (k) {
      save.stock[k] = Math.max(save.stock[k] || 0, cfg.neighborBasket[k]);
      save.age[k] = 0;
    });
    return true;
  }

  /* "Pick for me": a shopping list that is about right, not perfect. Mostly the packs the day needs,
     sometimes one too many or too few. The player can change it, and nothing is bought until the player says. */
  function suggest(cfg, save) {
    var need = {}, plan = shop(cfg, save).plan;
    plan.forEach(function (c) {
      c.want.forEach(function (w) {
        var p = Logic.parse(w);
        if (Logic.isDrink(w)) need[p.base] = (need[p.base] || 0) + 1;
        else if (!Logic.isSweet(p.base)) need.batter = (need.batter || 0) + 1;
        p.tops.forEach(function (t) { need[t] = (need[t] || 0) + 1; });
      });
    });
    var cart = {}, money = save.coins, seed = save.day * 977 + 3;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    rnd(); rnd();
    var keys = sells(cfg, save), wanted = {};
    keys.forEach(function (k) {
      var short = (need[k] || 0) - (save.stock[k] || 0);
      var packs = Math.max(0, Math.ceil(short / cfg.pack)), roll = rnd();
      if (roll < 0.12) packs = Math.max(0, packs - 1);
      else if (roll > 0.87) packs += 1;
      wanted[k] = packs;
    });
    for (var round = 0; round < 12; round++) {          // spread the coins: batter and drinks first
      keys.forEach(function (k) {
        var cost = packCost(cfg, k);
        if ((cart[k] || 0) < wanted[k] && money >= cost) { cart[k] = (cart[k] || 0) + 1; money -= cost; }
      });
    }
    return cart;
  }

  /* ---------- upgrades ---------- */
  function item(cfg, save, id) {                         // 'kitchen.spot'
    var a = id.split('.'), def = a[0] === 'kitchen' && cfg.kitchen[a[1]];
    if (!def) return null;
    var have = save.up[a[1]] || 0;
    return { id: id, group: a[0], key: a[1], have: have, max: def.prices.length, price: def.prices[have],
      done: have >= def.prices.length, locked: !!def.at && have < def.prices.length && levelOf(cfg, save) < def.at[have] };
  }

  function upgrade(cfg, save, id) {
    var it = item(cfg, save, id);
    if (!it || it.done || it.locked || save.coins < it.price) return false;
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
  function rarity(cfg, price) { return !price ? '' : price <= cfg.rarity.common ? 'common' : price <= cfg.rarity.rare ? 'rare' : 'ultra'; }
  /* What is in a Secret chest: a big chest's coins, never stars (so it cannot skip a level), and one secret thing. */
  function secretChest(cfg, save) {
    var got = Logic.chestPrize(cfg, levelOf(cfg, save), 0, 'big');
    var left = cfg.secrets.filter(function (id) { return !save.pet.own[id]; });
    var prize = { tier: 'secret', coins: got.coins, stars: 0, item: null };
    if (left.length) {
      var id = prize.item = left[Math.floor(Math.random() * left.length)];
      save.pet.own[id] = true;
      save.pet.wear[id.split('.')[0]] = id.split('.')[1];             // the player puts it straight on
    }
    save.coins += prize.coins;
    return prize;
  }
  function petItem(cfg, save, id) {                      // 'hat.crown'
    var a = id.split('.'), price = cfg.pet[a[0]] && cfg.pet[a[0]][a[1]];
    if (price === undefined) return null;
    var owned = !!save.pet.own[id] || id === 'fur.gold';          // the fur she came with
    var stacks = a[0] === 'toy' || a[0] === 'trick';
    var secret = cfg.secrets.indexOf(id) >= 0;
    return { id: id, slot: a[0], kind: a[1], price: price, owned: owned, prize: price === 0 && !owned, secret: secret,
      rarity: secret ? 'secret' : rarity(cfg, price),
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
  /* Puts on something the player owns, or takes it off again. */
  function petWear(cfg, save, id) {
    var it = petItem(cfg, save, id);
    if (!it || !it.owned || it.slot === 'toy' || it.slot === 'trick') return false;
    save.pet.wear[it.slot] = it.worn ? '' : it.kind;
    return true;
  }
  function petList(save, slot) {                         // the toys or tricks the player has, in order
    return Object.keys(save.pet.own).filter(function (id) { return id.indexOf(slot + '.') === 0; }).map(function (id) { return id.split('.')[1]; });
  }

  /* ---------- presents ---------- */
  function has(save, id) { return id.indexOf('shop.') === 0 ? !!save.shelf[id.slice(5)] : !!save.pet.own[id]; }
  function unwon(cfg, save, kind) { return cfg.gifts[kind].filter(function (id) { return !has(save, id); }); }
  function giftsLeft(cfg, save) { return ['wear', 'corner', 'shop'].reduce(function (n, k) { return n + unwon(cfg, save, k).length; }, 0); }
  /* The three on offer: one of each kind while there is one, and the same three until the player picks. */
  function offer(cfg, save) {
    if (save.owed < 1 || !giftsLeft(cfg, save)) return [];
    var want = Math.min(3, giftsLeft(cfg, save));
    if (save.offer.length === want && save.offer.every(function (id) { return !has(save, id); })) return save.offer;
    var seed = save.day * 379 + giftsLeft(cfg, save) * 53 + 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    rnd(); rnd();
    var piles = ['wear', 'corner', 'shop'].map(function (k) { return unwon(cfg, save, k); }), out = [];
    while (out.length < want) {
      piles.forEach(function (p) { if (out.length < want && p.length) out.push(p.splice(Math.floor(rnd() * p.length), 1)[0]); });
    }
    save.offer = out;
    return out;
  }
  function takeGift(cfg, save, id) {
    if (save.owed < 1 || offer(cfg, save).indexOf(id) < 0) return false;
    if (id.indexOf('shop.') === 0) save.shelf[id.slice(5)] = true; else save.pet.own[id] = true;
    save.owed--;
    save.offer = [];
    return true;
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

  /* A few things on sale each day: the cheapest one, anything the player is saving for, and a surprise. */
  function offers(cfg, save) {
    var pool = Object.keys(cfg.kitchen).map(function (k) { return item(cfg, save, 'kitchen.' + k); }).filter(function (it) {
      return !it.done && !it.locked && (it.key !== 'fridge' || levelOf(cfg, save) >= cfg.kitchen.fridge.from) && (it.key !== 'iron' || waffleOn(cfg, save));
    });
    pool.sort(function (a, b) { return a.price - b.price; });
    var list = [];
    function take(it) { if (it && list.length < cfg.offers && list.indexOf(it) < 0) list.push(it); }
    take(pool.filter(function (it) { return it.id === save.pin; })[0]);
    take(pool[0]);
    pool.filter(function (it) { return cfg.kitchen[it.key].at; }).forEach(take);   // new machines are always on show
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
      save.pet.wear[SET_PRIZE[theme].split('.')[0]] = SET_PRIZE[theme].split('.')[1];
    }
    return result;
  }

  /* ---------- Rosy's present: always a small chest ---------- */
  function openBox(cfg, save) {
    if (!save.box) return null;
    var got = Logic.chestPrize(cfg, levelOf(cfg, save), 0, 'light');
    save.coins += got.coins;
    save.stars += got.stars;
    gate(cfg, save);
    save.box = false;
    return got;
  }

  /* ---------- closing time ---------- */
  function close(cfg, save, sh) {
    var st = sh.stats, stocked = !!sh.stock;
    var food = stocked ? save.spent + st.sweetFood : st.food;
    var kept = st.moneyIn - food;
    var levelBefore = levelOf(cfg, save);
    var goalDone = !!(sh.goal && (sh.goalChest || progress(sh.goal, sh) >= sh.goal.need));
    if (goalDone) save.goals++;
    var fresh = [];                                     // visitors for the player's sticker book
    (sh.met || []).forEach(function (id) { if (!save.met[id]) fresh.push(id); save.met[id] = (save.met[id] || 0) + 1; });
    if ((sh.met || []).length) save.rareDay = save.day;
    save.coins += stocked ? st.moneyIn - st.sweetFood : kept;          // stocked days were paid for in the morning
    var usual = save.lostShare || [];          // what the player loses on a day without him, to judge his pay against
    var helper = sh.helper ? { pay: cfg.helper.pay, drinks: st.helped, missed: st.missed,
      usual: usual.length ? Math.round(sh.plan.length * usual.reduce(function (a, b) { return a + b; }, 0) / usual.length) : null } : null;
    if (helper) save.coins -= helper.pay;
    var flyers = sh.flyers ? { pay: cfg.flyer.cost, more: cfg.flyer.extra, missed: st.missed,
      usual: usual.length ? Math.round((sh.plan.length - cfg.flyer.extra) * usual.reduce(function (a, b) { return a + b; }, 0) / usual.length) : null } : null;
    if (flyers) save.coins -= flyers.pay;
    var gift = Math.max(0, -save.coins);                // never below zero: a neighbor helps
    save.coins += gift;
    save.stars += st.stars;
    save.daysPlayed++;
    var bills = payBills(cfg, save, kept);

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
    var trip = null, T = cfg.truck;                      // a good trip earns a stamp, and a full card a present
    if (sh.trip) {
      var kind = sh.trip, hat = kind === 'truck' ? T.gift : cfg.trips[kind].gift;
      if (kind === 'truck') save.trips++;
      save.been[kind] = (save.been[kind] || 0) + 1;
      save.tripAt[kind] = save.day;
      var card = kind === 'truck' ? save.stamps : save.cards[kind] || 0;
      trip = { kind: kind, place: sh.truck || kind, good: st.served > 0 && st.missed <= sh.stampLimit, need: total - sh.stampLimit, won: '', chest: null };
      if (trip.good && ++card >= T.stamps) {
        card = 0;
        if (!save.pet.own[hat]) { save.pet.own[hat] = true; trip.won = hat; }
        else {
          trip.chest = Logic.chestPrize(cfg, levelOf(cfg, save), 0, 'big');
          save.coins += trip.chest.coins;
          save.stars += trip.chest.stars;
        }
      }
      trip.stamps = card;
      if (kind === 'truck') save.stamps = card; else save.cards[kind] = card;
    }
    var challenge = null;
    if (sh.challenge) {
      var spoiled2 = st.burnt + st.melted;
      var done = sh.challenge.item ? st.items[sh.challenge.item] : 0, need = sh.challenge.need || 0;
      var won = st.missed <= sh.challenge.allow && spoiled2 <= sh.challenge.spoil && st.served > 0 && done >= need;
      challenge = { level: sh.challenge.level, twist: sh.challenge.twist, allow: sh.challenge.allow, spoil: sh.challenge.spoil, missed: st.missed, spoiled: spoiled2, won: won, rival: sh.challenge.rival };
      if (!won) save.fails[sh.challenge.level] = (save.fails[sh.challenge.level] || 0) + 1;
      if (won) {
        save.trophies[sh.challenge.level] = save.day;
        challenge.prize = secretChest(cfg, save);
      }
    }
    var regular = null;
    (sh.regularsServed || []).forEach(function (id) {
      var hearts = save.regulars[id] = (save.regulars[id] || 0) + 1;
      regular = { id: id, name: sh.regulars[id].name, hearts: hearts, next: cfg.regulars.gifts.filter(function (g) { return g > hearts; })[0] || 0 };
      if (cfg.regulars.gifts.indexOf(hearts) >= 0) {
        regular.prize = Logic.chestPrize(cfg, levelOf(cfg, save), 0, hearts >= 10 ? 'big' : 'medium');
        save.coins += regular.prize.coins;
        save.stars += regular.prize.stars;
      }
    });
    var recipes = [];                                    // recipe stars start with the player's own dish, so one card explains both
    Object.keys(on(cfg, save, 'dish') && !sh.trip && sh.made || {}).forEach(function (id) {
      var before = save.made[id] || 0, now = before + sh.made[id];
      save.made[id] = now;
      for (var s = recipeStars(cfg, before); s < recipeStars(cfg, now); s++) {
        save.coins += cfg.dish.coins[s];
        recipes.push({ id: id, stars: s + 1, coins: cfg.dish.coins[s] });
      }
    });
    var G = cfg.gifts, won = st.parties || 0;           // presents: a finished party, the player's dish, and 3-star recipes
    recipes.forEach(function (q) { if (q.stars === 3 && ++save.threes % G.starsPer === 0) won++; });
    if (save.dish.id && sh.made && sh.made[save.dish.id]) {
      var had = save.dishServed;
      save.dishServed += sh.made[save.dish.id];
      won += G.dishAt.filter(function (n) { return had < n && save.dishServed >= n; }).length;
    }
    won = Math.min(won, giftsLeft(cfg, save) - save.owed);
    save.owed += won;
    var perfect = st.served === total && st.wasted === 0 && st.burnt === 0 && st.leftover === 0 && !spoiled;
    if (!sh.trip && !sh.challenge && !sh.helper && !sh.flyers && total) save.lostShare = (save.lostShare || []).concat(st.missed / total).slice(-5);
    save.history = save.history.concat(st.missed >= 3 ? 'hard' : st.missed === 0 && st.burnt <= 1 ? 'great' : 'ok').slice(-5);
    var best = perfect && kept > save.bestKept;
    save.bestKept = Math.max(save.bestKept, kept);
    delete save.summon;
    if (st.missed >= cfg.gift.missed) save.box = true;     // a hard day: Rosy has something for her
    gate(cfg, save);
    var day = save.day;
    save.day++;
    save.spent = 0;
    save.books = (save.books || []).concat({ day: day, kept: kept - bills.paid - (helper ? helper.pay : 0) - (flyers ? flyers.pay : 0),
      dill: !!helper, flyers: !!flyers }).slice(-7);
    return { day: day, moneyIn: st.moneyIn, food: food, kept: kept, gift: gift, stars: st.stars, spoiled: spoiled,
      perfect: perfect, best: best, total: total, levelBefore: levelBefore, levelNow: levelOf(cfg, save), goalDone: goalDone, recipes: recipes, gifts: won, stickers: fresh, challenge: challenge, regular: regular, trip: trip, helper: helper, flyers: flyers, priced: sh.priced || null, bills: bills };
  }

  var api = { fresh: fresh, migrate: migrate, levelOf: levelOf, waffleOn: waffleOn, on: on, kit: kit, hint: hint, shop: shop,
    patienceScale: patienceScale, sells: sells, packCost: packCost, buy: buy, putBack: putBack, neighbor: neighbor, welcome: welcome,
    today: today, truckDay: truckDay, tripDay: tripDay, tripStage: tripStage, stampLimit: stampLimit, canHire: canHire, canFlyer: canFlyer, offer: offer, takeGift: takeGift, giftsLeft: giftsLeft, choose: choose, billNews: billNews, startBill: startBill, rentIn: rentIn, breakIn: breakIn, broken: broken, built: built, jarMove: jarMove, setDish: setDish, priceDay: priceDay, setPrice: setPrice, priceNow: priceNow, recipeStars: recipeStars, rarity: rarity, secretChest: secretChest, due: due, target: target, gate: gate, openBox: openBox, progress: progress, suggest: suggest, feeds: feeds, item: item, upgrade: upgrade, offers: offers, decorPrice: decorPrice, owns: owns, decorate: decorate, petItem: petItem, petBuy: petBuy, petWear: petWear, petList: petList, goal: goal, close: close,
    THEMES: THEMES, SPOTS: SPOTS, LAYERS: LAYERS, SET_PRIZE: SET_PRIZE };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Career = api;
})(this);
