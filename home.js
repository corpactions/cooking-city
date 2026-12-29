/* The main menu: the story game, and the games for two. Picking "story" goes straight into the shop
   (the story game's own title screen stays hidden under this one). Each game keeps its own save. */
(function () {
  if (new URLSearchParams(location.search).has('test')) return;
  var root = document.getElementById('home'), stage = document.getElementById('stage');
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function story() {
    var save = null;
    try { save = JSON.parse(localStorage.getItem('cookingcity.save')); } catch (e) { /* private browsing */ }
    if (!save || !save.named) return { name: 'Your Shop', bar: '' };
    var top = CONFIG.levels.length, level = Math.min(top, Logic.level(CONFIG, save.stars || 0));
    return { name: save.name || TEXT.nameDefault,
      bar: '<div class="hbar">Level ' + level + ' of ' + top + '<span><i style="width:' + Math.round(100 * level / top) + '%"></i></span>Day ' + (save.day || 1) + '</div>' };
  }
  /* Each card is a little window into its game: its own sky, its food, and one button. */
  function card(cls, pic, title, chip, extra) {
    return '<button class="hcard ' + cls + '"><i class="hbg"></i><i class="hfx"></i><img class="hart" src="home/card_' + pic + '.webp" alt="">' +
      '<span class="htxt"><u>' + chip + '</u><b>' + title + '</b>' + extra + '<span class="hgo"><i></i>Play</span></span></button>';
  }
  function open() {
    var s = story();
    if (!root) { root = document.createElement('div'); root.id = 'home'; document.body.appendChild(root); }
    root.innerHTML = '<img class="hlogo" src="home/title.webp" alt="Cooking City"><div class="hcards">' +
      card('story', 'story', esc(s.name), '1 player', s.bar) +
      card('night', 'night', 'Never Closing Time', '2 players &middot; team', '') +
      card('beach', 'beach', 'Shop Wars', '2 players &middot; versus', '') +
      '</div>';
    root.querySelector('.story').addEventListener('click', enter);
    root.querySelector('.night').addEventListener('click', function () { location.href = 'market/index.html'; });
    root.querySelector('.beach').addEventListener('click', function () { location.href = 'wars/index.html'; });
  }
  var wanted = false;                                  // the player picked the story and is still on the player's way in
  function enter() {
    wanted = true;
    if (root) { root.remove(); root = null; }
    onward();
  }
  function onward() {                                   // press the title screen's Play for her
    var play = stage.querySelector('.screen.title [data-play]');
    if (play && wanted) { wanted = false; play.click(); }
    else if (stage.querySelector('.screen.hub, .screen.naming')) wanted = false;
  }
  var HOUSE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 23 24 7l18 16v18a2 2 0 0 1-2 2H29V31H19v12H8a2 2 0 0 1-2-2z" fill="currentColor"/></svg>';
  function watch() {
    if (stage.querySelector('.screen.title')) {          // the game has gone back to its title: show the menu instead
      if (wanted) onward(); else if (!root) open();
      return;
    }
    var hub = stage.querySelector('.screen.hub');
    if (!hub) return;
    wanted = false;
    if (hub.querySelector('.tohome')) return;
    var b = document.createElement('button');
    b.className = 'sidechip tohome';
    b.innerHTML = HOUSE + '<span>Main menu</span>';
    b.addEventListener('click', function (e) { e.stopPropagation(); Sound.play('pop'); open(); });
    hub.appendChild(b);
  }
  new MutationObserver(watch).observe(stage, { childList: true, subtree: true });
  open();
})();
