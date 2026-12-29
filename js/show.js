/* Small moments every one of the three games shares: a rare friend's entrance, the first bite, opening time. */
(function (root) {
  'use strict';
  // what flies out around each rare friend as they arrive: a shape and two colors
  var FLAIR = {
    robot: ['\u25A0', '#7fd8ff', '#c9d3de'], turtle: ['\u25CF', '#9be38a', '#4fae5c'], pirate: ['\u25C9', '#ffd23f', '#e8a317'],
    popstar: ['\u266A', '#ff5fb0', '#8f6bff'], snowman: ['\u2744', '#e8f7ff', '#9fdcff'], fairy: ['\u2726', '#ffc7ee', '#fff3a8'],
    magician: ['\u2605', '#b388ff', '#ffd23f'], dragon: ['\u25B2', '#ff7a2f', '#ffd23f'], ghost: ['\u25CF', '#ffffff', '#c9d6ff'],
    astronaut: ['\u2605', '#ffffff', '#8fb8ff'], dino: ['\u25B2', '#63c35a', '#b5e36b'], beekeeper: ['\u2B22', '#ffc421', '#ffe58a'],
    alien: ['\u25CF', '#8dff7a', '#4fe0d0'], painter: ['\u25CF', '#ff4d6d', '#36c5f0'], queen: ['\u2666', '#ffd23f', '#d94fb0'],
    hero: ['\u26A1', '#ffe14a', '#ff5a4d'], clockman: ['\u25D4', '#ffe9a0', '#c98f52'], mermaid: ['\u25CB', '#7fe3e0', '#ffffff'],
    crab: ['\u25CB', '#bfeeff', '#ff7a5c'], seal: ['\u25CF', '#bfe9ff', '#6fb6e8'], parrot: ['\u25C6', '#35c46a', '#ff5a4d'],
    surfmonkey: ['\u223F', '#3fc6f0', '#ffffff'], chefpanda: ['\u2665', '#ff6b7a', '#ffffff'], lanternfox: ['\u25CF', '#ffb02e', '#ff5a3c'],
    nightowl: ['\u263E', '#c9b6ff', '#ffe9a0'], moonbunny: ['\u263E', '#fff3a8', '#c9d6ff'], mixup: ['?', '#ff5fb0', '#46c96b'],
    unicorn: ['\u2605', '#ff8ad1', '#8fe3ff']
  };
  function box(parent, cls, x, y, html) {
    var d = document.createElement('div');
    d.className = cls;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    if (html) d.innerHTML = html;
    parent.appendChild(d);
    return d;
  }
  function burst(parent, x, y, mark, a, b, n, reach, cls) {
    var html = '';
    for (var i = 0; i < n; i++) {
      var an = i / n * 6.283 + 0.3, r = reach * (0.6 + 0.4 * ((i * 7) % 5) / 4);
      html += '<i style="color:' + (i % 2 ? a : b) + ';--dx:' + Math.round(Math.cos(an) * r) + 'px;--dy:' + Math.round(Math.sin(an) * r) + 'px;animation-delay:' + (i % 3 * 0.06) + 's">' + mark + '</i>';
    }
    var node = box(parent, 'burst ' + (cls || ''), x, y, html);
    setTimeout(function () { node.remove(); }, 1300);
  }
  function entrance(parent, who, x, y) {
    var f = FLAIR[who] || FLAIR.magician;
    box(parent, 'halo', x, y).style.color = f[1];
    var halo = parent.lastChild;
    setTimeout(function () { halo.remove(); }, 1100);
    burst(parent, x, y, f[0], f[1], f[2], 16, 150, 'wide');
    setTimeout(function () { if (parent.isConnected) burst(parent, x, y - 40, f[0], f[2], f[1], 10, 100); }, 500);
  }
  /* The plate lands in front of them and goes in three bites, with crumbs and a happy heart. */
  function bite(parent, html, x, y) {
    setTimeout(function () {
      if (!parent.isConnected) return;
      var food = box(parent, 'bite', x, y, html);
      [260, 520, 780].forEach(function (ms) {
        setTimeout(function () { if (food.isConnected) burst(parent, x, y, '\u25CF', '#e8a85a', '#c9783a', 7, 52, 'crumbs'); }, ms);
      });
      setTimeout(function () { burst(parent, x, y - 90, '\u2665', '#ff4f7b', '#ff86a5', 3, 46, 'hearts'); }, 820);
      setTimeout(function () { food.remove(); }, 1150);
    }, 400);
  }
  /* Shutters roll up and the sign swings in. Nothing waits for it: fingers go straight through. */
  function opening(parent, word, sides) {
    var d = document.createElement('div');
    if (sides === 'lanterns') {                       // the night market lights up one lantern at a time
      var html = '<i class="veil"></i>';
      for (var i = 0; i < 9; i++) html += '<i class="lamp" style="left:' + (6 + i * 11) + '%;top:' + (4 + (i % 2) * 7) + '%;animation-delay:' + (i * 0.08) + 's"></i>';
      d.innerHTML = html + '<b class="opensign">' + word + '</b>';
      d.className = 'opening lanterns';
    } else {
      d.className = 'opening' + (sides === 2 ? ' two' : '');
      d.innerHTML = '<i class="shutter"></i>' + (sides === 2 ? '<i class="shutter right"></i>' : '') + '<b class="opensign">' + word + '</b>';
    }
    parent.appendChild(d);
    setTimeout(function () { d.remove(); }, 1350);
  }
  /* The start of a round: one big card over the customers, gone before anything can burn. */
  function round(parent, big, small, kind) {
    Array.prototype.forEach.call(parent.querySelectorAll('.banner'), function (n) { n.remove(); });
    var d = document.createElement('div');
    d.className = 'banner roundcard ' + (kind || '');
    d.innerHTML = '<i class="rays"></i><b>' + big + '</b><span>' + small + '</span>';
    parent.appendChild(d);
    setTimeout(function () { d.remove(); }, 2100);
  }
  /* The hours of one night, with the one you have reached lit up. */
  function night(hours, n) {
    var at = (n - 1) % hours.length, html = '';
    for (var i = 0; i < hours.length; i++) html += '<i class="' + (i < at ? 'had' : i === at ? 'now' : '') + '"><u></u>' + hours[i].replace('Midnight', '12 am') + '</i>';
    return '<div class="nightstrip">' + html + '</div>';
  }
  root.SHOW = { entrance: entrance, bite: bite, opening: opening, burst: burst, round: round, night: night };
})(typeof window !== 'undefined' ? window : this);
