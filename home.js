/* The opening screen: the story game, and the games for two. It sits on top of the story game's
   own title screen, and goes away when "story" is picked. Each game keeps its own save. */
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
  function card(cls, pic, title, line, extra, chip, button) {
    return '<button class="hcard ' + cls + '"' + (button ? '' : ' disabled') + '><img src="home/card_' + pic + '.webp" alt="">' +
      '<span class="htxt"><b>' + title + '</b><em>' + line + '</em>' + extra + '<u>' + chip + '</u></span>' +
      '<span class="hgo">' + (button || 'Soon') + '</span></button>';
  }
  function open() {
    var s = story();
    if (!root) { root = document.createElement('div'); root.id = 'home'; document.body.appendChild(root); }
    root.innerHTML = '<img class="hlogo" src="home/title.webp" alt="Cooking City"><div class="hcards">' +
      card('story', 'story', esc(s.name), 'Your shop. Keep building it up!', s.bar, '1 player &middot; your story', 'Play') +
      card('night', 'night', 'Never Closing Time', 'Cook together all night long', '', '2 players &middot; a team', 'Play') +
      card('beach', 'beach', 'Shop Wars', 'Who runs the best stall on the beach?', '', '2 players &middot; versus', 'Play') +
      '</div>';
    root.querySelector('.story').addEventListener('click', function () { root.remove(); root = null; });
    root.querySelector('.night').addEventListener('click', function () { location.href = 'market/index.html'; });
    root.querySelector('.beach').addEventListener('click', function () { location.href = 'wars/index.html'; });
  }
  // a way back, from the story game's title screen
  function wayBack() {
    var t = stage.querySelector('.screen.title');
    if (!t || t.querySelector('.tohome')) return;
    var b = document.createElement('button');
    b.className = 'plain tohome';
    b.textContent = 'All games';
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); setTimeout(open, 50); });
    t.appendChild(b);
  }
  new MutationObserver(wayBack).observe(stage, { childList: true, subtree: true });
  wayBack();
  open();
})();
