/* All sound is made here with the Web Audio API, so there are no sound files to load. */
(function (root) {
  'use strict';
  var ac = null, master = null, noiseBuf = null, sizzleGain = null, sizzleFilter = null, roomOn = false, roomTimer = null;
  var FX = 1.5;                                   // sound effects sit well above the music
  var muted = false, out = null, musicBus = null, noMusic = false, noFx = false;

  function unlock() {
    if (!ac) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return;
      // play even when the iPad's side switch or mute setting is on, where Safari allows it
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
      ac = new AC();
      out = ac.createGain();                       // everything; then one knob for sounds and one for music
      out.gain.value = muted ? 0 : 0.8;
      var limit = ac.createDynamicsCompressor();   // a safety net, so loud moments never crackle
      limit.threshold.value = -8; limit.knee.value = 6; limit.ratio.value = 8; limit.attack.value = 0.003; limit.release.value = 0.2;
      out.connect(limit);
      limit.connect(ac.destination);
      master = ac.createGain();
      master.gain.value = noFx ? 0 : FX;
      master.connect(out);
      musicBus = ac.createGain();
      musicBus.gain.value = noMusic ? 0 : 1;
      musicBus.connect(out);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume();
  }

  function tone(freq, at, len, type, vol, slide) {
    var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + len + 0.05);
  }

  function hiss(at, len, freq, vol, type, slide) {
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at;
    s.buffer = noiseBuf;
    f.type = type || 'bandpass';
    f.frequency.setValueAtTime(freq, t);
    if (slide) f.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t, Math.random());
    s.stop(t + len + 0.05);
  }

  /* A little cartoon voice: a buzzy note through a mouth-shaped filter. */
  function voice(freq, at, len, to, mouth, vol) {
    var o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to || freq, t + len);
    f.type = 'bandpass';
    f.frequency.value = mouth || 900;
    f.Q.value = 3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(f);
    f.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + len + 0.05);
  }

  /* a little run of notes, for the visitors' own jingles */
  function run(notes, gap, len, type, vol, at) { notes.forEach(function (n, i) { if (n) tone(midi(n), (at || 0) + i * gap, len, type, vol); }); }

  var SOUNDS = {
    splash: function () { hiss(0, 0.45, 1600, 0.22, 'bandpass', 300); hiss(0.08, 0.3, 4000, 0.08, 'highpass'); tone(260, 0, 0.2, 'sine', 0.14, 90); },
    goal: function () { run([72, 76, 79, 84, 0, 79, 84], 0.09, 0.3, 'square', 0.05); run([60, 64, 67, 72], 0.09, 0.5, 'triangle', 0.1); SOUNDS.shower(); },
    sticker: function () { tone(400, 0, 0.1, 'sine', 0.2, 900); run([84, 88, 91, 96], 0.07, 0.3, 'sine', 0.1, 0.1); },
    // each rare friend arrives with their own tune
    v_crab: function () { SOUNDS.v_pirate(); }, v_seal: function () { SOUNDS.v_hero(); }, v_parrot: function () { SOUNDS.v_popstar(); }, v_surfmonkey: function () { SOUNDS.v_magician(); },
    v_chefpanda: function () { SOUNDS.v_hero(); }, v_lanternfox: function () { SOUNDS.v_fairy(); }, v_nightowl: function () { SOUNDS.v_popstar(); }, v_moonbunny: function () { SOUNDS.v_magician(); },
    scoop: function () { tone(240, 0, 0.22, 'sine', 0.16, 620); tone(784, 0.2, 0.4, 'sine', 0.16); },
    pull: function () { tone(330, 0, 0.18, 'triangle', 0.14, 660); tone(660, 0.1, 0.16, 'sine', 0.1, 440); },
    v_mixup: function () { [0, 1, 2, 3, 4, 5, 6].forEach(function (i) { tone(300 + Math.random() * 900, i * 0.08, 0.09, 'sine', 0.14, 1400); }); hiss(0.6, 0.4, 900, 0.16, 'lowpass', 3000); },
    v_robot: function () { run([84, 72, 84, 0, 96, 79, 91], 0.09, 0.07, 'square', 0.06); tone(120, 0.6, 0.4, 'sawtooth', 0.06, 480); },
    v_turtle: function () { run([52, 55, 52, 48], 0.28, 0.35, 'triangle', 0.18); },
    v_pirate: function () { run([62, 67, 67, 67, 69, 71, 71, 71, 72, 71, 69, 67], 0.11, 0.14, 'sawtooth', 0.05); run([43, 0, 0, 50, 0, 0, 43], 0.22, 0.2, 'triangle', 0.14); },
    v_popstar: function () { run([76, 79, 81, 0, 81, 83, 79, 0, 88], 0.1, 0.2, 'square', 0.05); [0, 0.2, 0.4, 0.6].forEach(function (t) { tone(150, t, 0.14, 'sine', 0.2, 45); }); },
    v_snowman: function () { run([96, 91, 93, 88, 91, 84, 96], 0.12, 0.5, 'sine', 0.09); },
    v_fairy: function () { run([84, 86, 88, 91, 93, 96, 98, 100, 103], 0.05, 0.4, 'sine', 0.07); },
    v_magician: function () { hiss(0, 0.6, 500, 0.12, 'bandpass', 5000); run([67, 71, 74, 79], 0.04, 0.6, 'sawtooth', 0.04, 0.6); tone(1800, 0.6, 0.5, 'sine', 0.08, 2600); },
    v_dragon: function () { voice(180, 0, 0.5, 320, 800, 0.5); hiss(0.35, 0.7, 700, 0.2, 'bandpass', 3200); },
    v_ghost: function () { tone(440, 0, 0.7, 'sine', 0.13, 660); tone(660, 0.65, 0.8, 'sine', 0.11, 400); tone(446, 0.02, 0.7, 'sine', 0.08, 668); },
    v_astronaut: function () { for (var i = 3; i > 0; i--) tone(880, (3 - i) * 0.25, 0.1, 'square', 0.06); tone(200, 0.8, 0.9, 'sawtooth', 0.05, 1600); hiss(0.8, 0.9, 400, 0.16, 'lowpass', 3000); },
    v_dino: function () { [0, 0.3, 0.6].forEach(function (t) { tone(80, t, 0.25, 'sine', 0.5, 35); hiss(t, 0.15, 200, 0.2, 'lowpass'); }); voice(90, 0.9, 0.6, 140, 600, 0.55); },
    v_beekeeper: function () { tone(230, 0, 0.7, 'sawtooth', 0.04, 260); tone(236, 0, 0.7, 'sawtooth', 0.04, 250); run([79, 83, 86], 0.12, 0.3, 'sine', 0.12, 0.6); },
    v_alien: function () { [0, 1, 2, 3, 4, 5].forEach(function (i) { tone(i % 2 ? 1500 : 500, i * 0.1, 0.12, 'sine', 0.12, i % 2 ? 400 : 1700); }); },
    v_painter: function () { run([72, 76, 74, 77, 76, 79, 84], 0.09, 0.25, 'triangle', 0.14); },
    v_queen: function () { run([67, 67, 72, 0, 72, 76, 79], 0.14, 0.3, 'sawtooth', 0.05); run([48, 0, 55, 0, 60], 0.2, 0.4, 'triangle', 0.14); },
    v_hero: function () { run([60, 67, 72, 0, 67, 72, 79], 0.1, 0.25, 'sawtooth', 0.06); hiss(0.6, 0.7, 4000, 0.09, 'highpass', 8000); },
    v_clockman: function () { for (var i = 0; i < 8; i++) tone(i % 2 ? 1300 : 1700, i * 0.11, 0.03, 'square', 0.06); run([79, 84, 88], 0.12, 0.6, 'sine', 0.14, 0.95); },
    v_mermaid: function () { run([74, 78, 81, 86, 81, 78, 83], 0.11, 0.5, 'sine', 0.1); hiss(0, 1, 500, 0.07, 'lowpass', 1500); },
    // and each power has its own noise
    power_fast: function () { tone(200, 0, 0.6, 'sawtooth', 0.08, 2000); run([72, 76, 79, 84, 88], 0.05, 0.1, 'square', 0.05, 0.4); },
    power_freeze: function () { run([96, 93, 89, 86, 81], 0.14, 0.7, 'sine', 0.1); },
    power_coins: function () { SOUNDS.shower(); run([72, 76, 79, 84], 0.08, 0.4, 'square', 0.05); },
    power_double: function () { SOUNDS.jackpot(1.1); SOUNDS.v_popstar(); },
    power_cool: function () { hiss(0, 1, 6000, 0.1, 'highpass', 2000); run([91, 96], 0.2, 0.6, 'sine', 0.1); },
    power_toppings: function () { SOUNDS.v_fairy(); SOUNDS.pop(); },
    power_fill: function () { for (var i = 0; i < 12; i++) tone(300 + i * 70, i * 0.05, 0.08, 'sine', 0.14, 420 + i * 80); },
    power_cook: function () { hiss(0, 0.9, 500, 0.24, 'bandpass', 4000); SOUNDS.ding(); },
    power_boo: function () { SOUNDS.v_ghost(); SOUNDS.happy(); },
    power_stars: function () { run([79, 84, 91], 0.16, 0.5, 'triangle', 0.16); SOUNDS.magic(); },
    power_royal: function () { SOUNDS.fanfare(); },
    power_honey: function () { run([67, 71, 74, 79, 83], 0.07, 0.4, 'triangle', 0.14); },
    power_colors: function () { run([60, 64, 67, 72, 76, 79, 84, 88], 0.05, 0.3, 'square', 0.045); },
    power_beam: function () { tone(300, 0, 0.9, 'sine', 0.16, 2400); tone(303, 0, 0.9, 'sine', 0.12, 2420); SOUNDS.pop(); },
    power_rescue: function () { SOUNDS.v_hero(); },
    power_rush: function () { SOUNDS.bell(); run([84, 84, 84], 0.12, 0.08, 'square', 0.07, 0.3); },
    power_jars: function () { SOUNDS.splash(); SOUNDS.v_mermaid(); },
    hi: function (p) { voice(260 * p, 0, 0.1, 330 * p, 900); voice(330 * p, 0.11, 0.16, 300 * p, 1200); },
    giggle: function (p) { [0, 1, 2, 3].forEach(function (i) { voice((390 - i * 18) * p, i * 0.11, 0.08, (330 - i * 18) * p, 1150, 0.32); }); },
    yum: function (p) { voice(220 * p, 0, 0.45, 330 * p, 480, 0.4); voice(330 * p, 0.42, 0.18, 270 * p, 480, 0.3); },
    hmm: function (p) { voice(210 * p, 0, 0.22, 205 * p, 520, 0.34); voice(190 * p, 0.27, 0.3, 240 * p, 520, 0.34); },
    grr: function (p) { voice(120 * p, 0, 0.3, 95 * p, 700, 0.5); voice(150 * p, 0.3, 0.22, 100 * p, 1000, 0.45); hiss(0.5, 0.3, 2600, 0.1, 'bandpass', 900); },
    aww: function (p) { voice(370 * p, 0, 0.3, 320 * p, 850, 0.34); voice(300 * p, 0.3, 0.55, 205 * p, 650, 0.34); },
    gasp: function (p) { voice(250 * p, 0, 0.22, 520 * p, 1300, 0.3); },
    magic: function () { [784, 988, 1175, 1568, 1976, 2349].forEach(function (f, i) { tone(f, i * 0.09, 0.5, 'sine', 0.14); tone(f * 1.005, i * 0.09 + 0.02, 0.5, 'triangle', 0.06); }); },
    // wins: a rising run of bells with coins pouring, higher each time in a row
    jackpot: function (p) {
      [0, 4, 7, 12, 16, 19, 24].forEach(function (n, i) { tone(523 * p * Math.pow(2, n / 12), i * 0.055, 0.22, 'square', 0.045); tone(1046 * p * Math.pow(2, n / 12), i * 0.055 + 0.02, 0.3, 'sine', 0.09); });
      for (var i = 0; i < 9; i++) tone(2100 + Math.random() * 1600, 0.35 + i * 0.045, 0.09, 'square', 0.028);
    },
    shower: function () { for (var i = 0; i < 22; i++) { var t = i * 0.05 + Math.random() * 0.03; tone(1700 + Math.random() * 2200, t, 0.1, 'square', 0.025); hiss(t, 0.03, 7000, 0.04, 'highpass'); } },
    fanfare: function () {
      [[0, 523], [0.14, 523], [0.28, 523], [0.42, 784], [0.7, 698], [0.84, 784], [0.98, 1047]].forEach(function (n, i) {
        var len = i === 6 ? 0.9 : 0.2;
        tone(n[1], n[0], len, 'sawtooth', 0.05); tone(n[1] * 1.26, n[0], len, 'square', 0.025); tone(n[1] / 2, n[0], len, 'triangle', 0.12);
      });
      hiss(0.98, 1.2, 5000, 0.08, 'highpass', 9000);
      for (var i = 0; i < 14; i++) tone(2000 + Math.random() * 2000, 1.1 + i * 0.06, 0.12, 'sine', 0.05);
    },
    rimshot: function () { tone(180, 0, 0.1, 'triangle', 0.3, 90); tone(150, 0.14, 0.1, 'triangle', 0.3, 80); hiss(0.3, 0.45, 6000, 0.16, 'highpass'); },
    tap: function () { tone(520, 0, 0.07, 'sine', 0.16, 340); },
    pop: function () { tone(300, 0, 0.12, 'sine', 0.3, 760); },
    pour: function () { hiss(0, 0.35, 900, 0.18, 'lowpass', 300); tone(220, 0, 0.2, 'sine', 0.1, 130); },
    ding: function () { tone(1318, 0, 0.7, 'sine', 0.25); tone(1976, 0.04, 0.8, 'sine', 0.16); },
    flip: function () { hiss(0, 0.28, 500, 0.2, 'bandpass', 2600); tone(420, 0.3, 0.1, 'sine', 0.2, 190); },
    squirt: function () { hiss(0, 0.3, 3000, 0.16, 'bandpass', 900); },
    lemon: function () { tone(660, 0, 0.1, 'sine', 0.14); tone(880, 0.08, 0.12, 'sine', 0.14); tone(1100, 0.16, 0.14, 'sine', 0.12); },
    coin: function () { tone(988, 0, 0.09, 'square', 0.07); tone(1319, 0.07, 0.3, 'square', 0.07); },
    count: function () { tone(1400, 0, 0.05, 'square', 0.04); },
    happy: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.07, 0.18, 'triangle', 0.16); }); },
    wrong: function () { tone(330, 0, 0.16, 'triangle', 0.2, 260); tone(262, 0.17, 0.26, 'triangle', 0.2, 200); },
    shrug: function () { tone(392, 0, 0.2, 'sine', 0.14, 330); tone(294, 0.2, 0.3, 'sine', 0.14, 262); },
    plop: function () { tone(520, 0, 0.12, 'sine', 0.2, 180); tone(900, 0.05, 0.08, 'sine', 0.08, 1300); },
    doom: function () {                                  // low drums and a falling brass, a cartoon villain arriving
      [0, 0.55, 1.1].forEach(function (t) { tone(70, t, 0.5, 'sine', 0.6, 30); hiss(t, 0.3, 180, 0.35, 'lowpass'); });
      [[46, 0], [45, 0.55], [41, 1.1]].forEach(function (n) { run([n[0]], 0.1, 0.9, 'sawtooth', 0.12, n[1]); run([n[0] + 7], 0.1, 0.9, 'sawtooth', 0.06, n[1]); });
      run([34], 0.1, 1.8, 'sawtooth', 0.14, 1.65); hiss(1.65, 1.6, 300, 0.2, 'lowpass', 60); tone(1400, 1.7, 1.2, 'sine', 0.05, 200);
    },
    rival_waffle: function () { run([67, 67, 67, 72, 0, 76, 79], 0.11, 0.3, 'sawtooth', 0.07); run([48, 0, 0, 55, 0, 60], 0.11, 0.4, 'triangle', 0.14); hiss(0.66, 0.3, 5000, 0.08, 'highpass'); },
    rival_berry: function () { [72, 76, 79, 84, 88, 91, 96].forEach(function (n, i) { run([n], 0.1, 0.6, 'sine', 0.1, i * 0.06); }); run([84, 0, 91], 0.16, 0.5, 'triangle', 0.09, 0.55); },
    rival_scoop: function () { tone(98, 0, 0.6, 'sawtooth', 0.12, 92); tone(147, 0, 0.6, 'sawtooth', 0.06, 140); run([67, 72, 72, 74, 76, 72], 0.13, 0.18, 'square', 0.06, 0.65); tone(1568, 1.5, 0.5, 'sine', 0.12); tone(1568, 1.75, 0.6, 'sine', 0.12); },
    rival_muffin: function () { run([79, 83, 86, 90, 93, 95, 98], 0.055, 0.45, 'sine', 0.09); hiss(0, 0.5, 500, 0.1, 'bandpass', 6000); run([60, 63, 67, 72], 0.14, 0.5, 'triangle', 0.12, 0.45); },
    rival_smoothie: function () { [0, 0.25, 0.5, 0.75].forEach(function (t) { tone(150, t, 0.16, 'sine', 0.45, 45); hiss(t + 0.125, 0.05, 7000, 0.12, 'highpass'); }); tone(300, 1.0, 0.12, 'sawtooth', 0.1, 1200); tone(1200, 1.14, 0.12, 'sawtooth', 0.1, 250); run([72, 75, 79, 82], 0.1, 0.16, 'square', 0.06, 1.3); },
    rival_boss: function () { SOUNDS.doom(); },
    soft: function () { tone(240, 0, 0.1, 'sine', 0.14, 200); },
    smoke: function () { hiss(0, 0.7, 700, 0.22, 'lowpass', 120); },
    bin: function () { hiss(0, 0.12, 1800, 0.18); tone(140, 0.05, 0.2, 'triangle', 0.3, 70); },
    bell: function () { tone(1047, 0, 0.6, 'sine', 0.18); tone(784, 0.18, 0.8, 'sine', 0.16); },
    bark: function () {
      [0, 0.17].forEach(function (at) {
        tone(520, at, 0.11, 'sawtooth', 0.09, 760);
        tone(330, at + 0.03, 0.09, 'square', 0.05, 250);
        hiss(at, 0.06, 1500, 0.06);
      });
    },
    sniff: function () { hiss(0, 0.07, 2400, 0.05); hiss(0.11, 0.07, 2600, 0.05); },
    // the road of levels: a bell for each step, higher every time
    step: function (p) { tone(392 * p, 0, 0.35, 'triangle', 0.16); tone(784 * p, 0.03, 0.45, 'sine', 0.1); tone(1568 * p, 0.06, 0.2, 'sine', 0.04); },
    arrive: function () { run([72, 76, 79, 84], 0.08, 0.5, 'triangle', 0.14); run([48, 55, 60], 0, 0.9, 'sine', 0.1); },
    reveal: function () {
      hiss(0, 0.9, 900, 0.07, 'bandpass', 7000);
      run([67, 71, 74, 79, 83, 86], 0.07, 0.35, 'square', 0.035);
      [72, 76, 79, 84, 88].forEach(function (n) { tone(midi(n), 0.45, 1.5, 'sine', 0.08); tone(midi(n) * 1.004, 0.47, 1.4, 'triangle', 0.04); });
      for (var i = 0; i < 14; i++) tone(2200 + Math.random() * 2200, 0.55 + i * 0.07, 0.12, 'sine', 0.035);
    },
    // the kitchen: each tool has its own voice
    pour_waffle: function () { hiss(0, 0.4, 700, 0.2, 'lowpass', 250); tone(196, 0, 0.22, 'sine', 0.14, 110); tone(587, 0.1, 0.12, 'triangle', 0.1); },
    pour_muffin: function () { tone(300, 0, 0.14, 'sine', 0.22, 140); tone(420, 0.1, 0.14, 'sine', 0.2, 200); run([76, 83], 0.07, 0.2, 'triangle', 0.09, 0.2); },
    lid: function () { tone(210, 0, 0.12, 'triangle', 0.34, 90); hiss(0, 0.08, 2600, 0.16); tone(1900, 0.02, 0.08, 'square', 0.03); hiss(0.14, 0.5, 5200, 0.1, 'highpass'); },
    muffinUp: function () { tone(260, 0, 0.1, 'sine', 0.3, 900); run([79, 84, 88], 0.07, 0.3, 'triangle', 0.14, 0.09); },
    blend: function () { for (var i = 0; i < 14; i++) { tone(150 + i * 16, i * 0.1, 0.11, 'sawtooth', 0.07, 210 + i * 16); hiss(i * 0.1, 0.07, 2000 + i * 180, 0.07, 'bandpass'); } },
    stack: function () { tone(220, 0, 0.1, 'sine', 0.3, 130); tone(330, 0.12, 0.1, 'sine', 0.3, 200); run([72, 76, 79, 84], 0.06, 0.3, 'triangle', 0.12, 0.26); },
    boing: function () { tone(180, 0, 0.14, 'sine', 0.24, 430); tone(430, 0.14, 0.18, 'sine', 0.18, 200); },
    bigRecipe: function () { run([72, 76, 79, 84, 79, 84, 88, 91], 0.075, 0.35, 'triangle', 0.16); run([60, 64, 67, 72], 0, 1.1, 'sine', 0.08, 0.55); dings(0.6, [96, 100, 103, 108]); hiss(0.5, 0.8, 5000, 0.07, 'highpass', 10000); },
    rise: function (p) { tone(380 * p, 0, 0.14, 'sine', 0.26, 900 * p); tone(760 * p, 0.05, 0.16, 'triangle', 0.08); },
    tick: function () { tone(1250, 0, 0.045, 'triangle', 0.09); tone(940, 0.13, 0.045, 'triangle', 0.06); },
    three: function (p) { tone(523 * p, 0, 0.2, 'triangle', 0.18); },
    oneDone: function () { run([79, 86], 0.08, 0.28, 'triangle', 0.13, 0.2); },
    oneLost: function () { tone(294, 0.1, 0.18, 'triangle', 0.18, 247); tone(196, 0.27, 0.32, 'triangle', 0.18, 165); },
    // chests: a knock and a rattle for every shake, then a spinning, dinging, coin-pouring win
    chest_here: function () { [0, 1, 2, 3, 4, 5].forEach(function (i) { tone(midi(72 + i * 3), i * 0.07, 0.2, 'triangle', 0.13); }); },
    knock: function (p) { tone(150 * p, 0, 0.14, 'triangle', 0.3, 70 * p); hiss(0, 0.1, 900 * p, 0.2); for (var i = 0; i < 6; i++) tone((1500 + Math.random() * 900) * p, 0.06 + i * 0.035, 0.07, 'square', 0.03); tone(330 * p, 0.05, 0.25, 'sine', 0.12, 660 * p); },
    chest_light: function () { reels(10); dings(0.55, [84, 88, 91]); coins(0.6, 16); },
    chest_medium: function () { reels(16); dings(0.8, [84, 88, 91, 84, 88, 91, 96]); coins(0.85, 28); },
    chest_secret: function () {                          // a hush, a rising shimmer, then everything at once
      tone(110, 0, 1.3, 'sine', 0.22, 440); [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].forEach(function (i) { tone(midi(60 + i * 4), i * 0.13, 0.5, 'sine', 0.07); });
      hiss(0, 1.3, 400, 0.14, 'bandpass', 8000);
      [[60, 64, 67, 72], [62, 66, 69, 74], [67, 71, 74, 79]].forEach(function (chord, i) { chord.forEach(function (n) { tone(midi(n + 12), 1.35 + i * 0.3, i === 2 ? 1.8 : 0.3, 'sawtooth', 0.03); tone(midi(n), 1.35 + i * 0.3, 0.5, 'triangle', 0.07); }); });
      dings(2.3, [96, 100, 103, 108, 103, 108, 112]); coins(1.5, 70); tone(60, 1.35, 0.6, 'sine', 0.5, 30);
    },
    secretReveal: function () { run([72, 79, 84, 91, 96], 0.12, 0.7, 'triangle', 0.14, 0.3); dings(1.0, [103, 108, 103, 112]); hiss(0.9, 1.0, 6000, 0.08, 'highpass', 11000); },
    tip: function () { run([79, 84], 0.09, 0.35, 'sine', 0.16); run([91], 0.09, 0.5, 'sine', 0.09, 0.18); tone(500, 0, 0.1, 'sine', 0.14, 900); },
    mystery: function () { run([69, 72, 75, 78, 81], 0.1, 0.6, 'sine', 0.09); tone(220, 0, 0.8, 'triangle', 0.1, 330); },
    chest_big: function () {
      reels(24); dings(1.15, [84, 88, 91, 96, 84, 88, 91, 96, 91, 96, 100, 103]); coins(1.2, 55);
      [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79]].forEach(function (chord, i) { chord.forEach(function (n) { tone(midi(n), 1.25 + i * 0.28, i === 3 ? 1.6 : 0.26, 'sawtooth', 0.03); tone(midi(n - 12), 1.25 + i * 0.28, 0.3, 'triangle', 0.07); }); });
      hiss(2.1, 1.3, 5000, 0.08, 'highpass', 9000);
    },
    land: function (p) { tone(1175 * p, 0, 0.09, 'square', 0.045); tone(1760 * p, 0.035, 0.16, 'sine', 0.09); },
    starland: function (p) { tone(1568 * p, 0, 0.22, 'sine', 0.12); tone(2349 * p, 0.04, 0.26, 'triangle', 0.05); },
    levelup: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.11, 0.3, 'triangle', 0.18); }); }
  };

  /* The spinning-wheel sound: blips that climb and slow to a stop. */
  function reels(n) { for (var i = 0, t = 0; i < n; i++) { tone(midi(64 + (i % 4) * 4 + Math.floor(i / 4) * 2), t, 0.07, 'square', 0.05); t += 0.028 + 0.03 * Math.pow(i / n, 3); } }
  function dings(at, notes) { notes.forEach(function (n, i) { tone(midi(n), at + i * 0.09, 0.35, 'sine', 0.15); tone(midi(n + 12), at + i * 0.09, 0.14, 'square', 0.025); }); }
  function coins(at, n) { for (var i = 0; i < n; i++) { var t = at + i * 0.04 + Math.random() * 0.03; tone(1800 + Math.random() * 2000, t, 0.09, 'square', 0.022); } }

  function play(name, pitch) {
    if (!ac || muted || ac.state !== 'running' || !SOUNDS[name]) return;
    SOUNDS[name](pitch || 1);
  }

  /* A customer says a line out loud, unless something else is already being read. */
  function chat(text, pitch) {
    var synth = root.speechSynthesis;
    if (!synth || muted || noFx || !ac || synth.speaking) return;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 1;
    u.pitch = Math.max(0.6, Math.min(1.9, pitch));
    synth.speak(u);
  }

  /* The sizzle is one long sound whose loudness and speed follow the griddle. */
  function sizzle(stage) {
    if (!ac) return;
    if (!sizzleGain) {
      var s = ac.createBufferSource();
      s.buffer = noiseBuf;
      s.loop = true;
      sizzleFilter = ac.createBiquadFilter();
      sizzleFilter.type = 'highpass';
      sizzleFilter.frequency.value = 3500;
      sizzleGain = ac.createGain();
      sizzleGain.gain.value = 0;
      var wob = ac.createOscillator(), depth = ac.createGain();
      wob.frequency.value = 13;
      depth.gain.value = 900;
      wob.connect(depth);
      depth.connect(sizzleFilter.frequency);
      wob.start();
      root.Sound._wob = wob;
      s.connect(sizzleFilter);
      sizzleFilter.connect(sizzleGain);
      sizzleGain.connect(master);
      s.start();
    }
    var level = { raw: 0.05, bubbles: 0.07, golden: 0.085, dark: 0.15, burnt: 0.03 }[stage] || 0;
    sizzleGain.gain.setTargetAtTime(level, ac.currentTime, 0.08);
    root.Sound._wob.frequency.setTargetAtTime(stage === 'dark' ? 27 : 13, ac.currentTime, 0.1);
  }

  /* The soundtracks, made note by note. Two songs: the shop's, and the unicorn's one-minute song. */
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function kick(at, v) { tone(150, at, 0.16, 'sine', v, 45); }
  function snare(at, v) { hiss(at, 0.12, 1900, v, 'bandpass'); tone(210, at, 0.08, 'triangle', v * 0.7, 120); }
  function hat(at, v) { hiss(at, 0.04, 8000, v, 'highpass'); }

  var SONGS = {
    // bouncy pop: drums, walking bass, off-beat chords, a hook that answers itself
    shop: {
      bpm: 112,
      chords: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]],
      hook: [[76, 0, 79, 76, 0, 72, 74, 76], [74, 0, 71, 74, 0, 79, 0, 0], [72, 0, 76, 72, 0, 69, 71, 72], [69, 72, 0, 77, 76, 0, 74, 0],
             [79, 79, 0, 76, 0, 84, 0, 79], [83, 0, 79, 0, 74, 0, 79, 0], [81, 81, 0, 76, 0, 72, 76, 0], [77, 0, 76, 74, 72, 0, 0, 0]],
      step: function (i, at, len) {
        var bar = Math.floor(i / 8), k = i % 8, ch = this.chords[bar % 4], full = bar % 16 >= 4;
        if (k === 0 || k === 4 || (k === 7 && bar % 2)) kick(at, 0.11);
        if (k === 2 || k === 6) snare(at, 0.045);
        hat(at, k % 2 ? 0.022 : 0.012);
        var walk = [0, 0, 12, 0, 7, 0, 12, 10][k];
        tone(midi(ch[0] - 24 + walk), at, len * 0.85, 'triangle', 0.075);
        if (k % 2) ch.forEach(function (n) { tone(midi(n), at, len * 0.5, 'square', 0.008); });
        var n = this.hook[bar % 8][k];
        if (full && n) { tone(midi(n), at, len * 1.3, 'triangle', 0.045); tone(midi(n + 12), at, len * 0.7, 'sine', 0.012); }
      }
    },
    // 32 bars at 128 = one minute: bells, rushing arpeggios, a big last part a step higher
    unicorn: {
      bpm: 128,
      chords: [[62, 66, 69], [64, 68, 71], [61, 64, 68], [66, 69, 73]],
      tune: [[81, 0, 0, 86, 0, 0, 85, 0], [83, 0, 0, 0, 80, 0, 83, 0], [85, 0, 0, 88, 0, 0, 85, 0], [90, 0, 88, 0, 85, 0, 81, 0]],
      step: function (i, at, len) {
        var bar = Math.floor(i / 8), k = i % 8, lift = bar >= 24 ? 2 : 0, ch = this.chords[bar % 4], part = Math.floor(bar / 8);
        var arp = [0, 1, 2, 3, 4, 3, 2, 1];
        for (var h = 0; h < 2; h++) {       // sixteenth-note sparkle
          var j = arp[(k * 2 + h) % 8], n = ch[j % 3] + 12 * Math.floor(j / 3) + 12 + lift;
          tone(midi(n), at + h * len / 2, len * 1.2, 'sine', 0.028);
        }
        if (k === 0) ch.forEach(function (n) { tone(midi(n + lift), at, len * 8, 'triangle', 0.016); });
        if (part >= 1) { if (k % 2 === 0) kick(at, 0.11); if (k === 2 || k === 6) snare(at, 0.04); if (k % 2) hat(at, 0.02); tone(midi(ch[0] - 24 + lift + (k % 2 ? 12 : 0)), at, len * 0.8, 'triangle', 0.06); }
        var m = this.tune[bar % 4][k];
        if (m && part !== 0) { tone(midi(m + lift), at, len * 2.6, 'sine', 0.06); tone(midi(m + lift) * 2.76, at, len, 'sine', 0.009); }
        if (k === 0 && bar % 8 === 0) hiss(at, 1.4, 3000, 0.05, 'highpass', 9000);
        if (bar === 31 && k === 4) [86, 90, 93, 98].forEach(function (n, q) { tone(midi(n), at + q * 0.06, 1.6, 'sine', 0.07); });
      }
    }
  };

  // two more tunes for the shop, so the days do not all sound alike
  function tune(bpm, chords, hook, lead) {
    return { bpm: bpm, chords: chords, hook: hook, step: function (i, at, len) {
      var bar = Math.floor(i / 8), k = i % 8, ch = this.chords[bar % 4];
      if (k === 0 || k === 4 || (k === 5 && bar % 2)) kick(at, 0.1);
      if (k === 2 || k === 6) snare(at, 0.04);
      hat(at, k % 2 ? 0.02 : 0.011);
      tone(midi(ch[0] - 24 + [0, 12, 0, 7, 0, 12, 7, 5][k]), at, len * 0.8, 'triangle', 0.07);
      if (k === 2 || k === 6) ch.forEach(function (n) { tone(midi(n), at, len * 0.9, 'square', 0.008); });
      var n = this.hook[bar % 8][k];
      if (bar % 16 >= 2 && n) tone(midi(n), at, len * 1.2, lead, lead === 'square' ? 0.02 : 0.05);
    } };
  }
  SONGS.skip = tune(122, [[65, 69, 72], [62, 65, 69], [67, 71, 74], [60, 64, 67]],
    [[77, 81, 84, 0, 81, 0, 77, 0], [74, 0, 77, 81, 0, 77, 74, 0], [79, 83, 86, 0, 83, 0, 79, 0], [76, 0, 79, 0, 84, 0, 0, 0],
     [84, 0, 84, 81, 0, 77, 0, 81], [86, 0, 81, 0, 77, 0, 74, 0], [83, 0, 86, 83, 0, 79, 0, 83], [84, 79, 76, 0, 72, 0, 0, 0]], 'triangle');
  SONGS.stroll = tune(104, [[57, 60, 64], [62, 65, 69], [55, 59, 62], [60, 64, 67]],
    [[76, 0, 0, 72, 74, 0, 76, 0], [77, 0, 74, 0, 0, 72, 0, 0], [74, 0, 0, 71, 72, 0, 74, 0], [76, 79, 0, 76, 72, 0, 0, 0],
     [81, 0, 79, 76, 0, 72, 0, 74], [77, 0, 81, 0, 77, 0, 74, 0], [79, 0, 77, 74, 0, 71, 0, 74], [72, 0, 0, 0, 79, 0, 0, 0]], 'square');
  // steel drums for the beach, a slow lantern tune for the night market
  SONGS.beach = tune(126, [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]],
    [[84, 0, 79, 84, 0, 88, 84, 0], [81, 0, 77, 81, 0, 84, 81, 0], [83, 0, 79, 83, 86, 0, 83, 79], [84, 0, 88, 0, 84, 0, 0, 0],
     [88, 86, 84, 0, 79, 0, 84, 0], [86, 84, 81, 0, 77, 0, 81, 0], [86, 0, 83, 0, 79, 83, 86, 0], [84, 0, 79, 0, 72, 0, 0, 0]], 'sine');
  SONGS.night = tune(92, [[57, 60, 64], [62, 65, 69], [52, 55, 59], [57, 60, 64]],
    [[81, 0, 0, 84, 0, 0, 88, 0], [86, 0, 0, 81, 0, 0, 0, 0], [83, 0, 0, 79, 0, 0, 76, 0], [81, 0, 0, 0, 0, 0, 0, 0],
     [88, 0, 86, 0, 84, 0, 81, 0], [86, 0, 0, 89, 0, 0, 86, 0], [83, 0, 79, 0, 83, 0, 0, 0], [81, 0, 76, 0, 69, 0, 0, 0]], 'triangle');
  var shopSong = 'shop';
  function pickSong(n) { shopSong = SONGS[n] ? n : ['shop', 'skip', 'stroll'][n % 3]; }

  var song = null, step = 0, nextAt = 0, timer = null, unicornUntil = 0, unicornBus = null;
  /* The unicorn's song has a volume knob of its own, so it can stop the instant the player goes. */
  function stopUnicorn() {
    unicornUntil = 0;
    if (unicornBus) {
      unicornBus.gain.setValueAtTime(unicornBus.gain.value, ac.currentTime);
      unicornBus.gain.linearRampToValueAtTime(0, ac.currentTime + 0.12);
      unicornBus = null;
    }
  }
  function eighth(name) { return 30 / SONGS[name].bpm; }
  function tick() {
    if (!ac || ac.state !== 'running') return;
    var now = ac.currentTime;
    var want = now < unicornUntil ? 'unicorn' : roomOn ? shopSong : null;
    if (!want) { clearInterval(timer); timer = null; song = null; return; }
    if (want !== song) { song = want; step = 0; nextAt = now + 0.05; }
    if (nextAt < now - 0.5) nextAt = now + 0.05;          // the page was asleep
    while (nextAt < now + 0.3) {
      if (!muted) {
        var usual = master;
        master = song === 'unicorn' && unicornBus ? unicornBus : musicBus;
        SONGS[song].step(step, nextAt - now, eighth(song));
        master = usual;
      }
      step++;
      nextAt += eighth(song);
    }
  }
  function wake() { if (!timer) timer = setInterval(tick, 80); }
  function room(on) {
    if (on === roomOn) return;
    roomOn = on;
    if (on) wake();
  }
  function unicorn() {
    if (!ac) return;
    stopUnicorn();
    unicornBus = ac.createGain();
    unicornBus.connect(musicBus);
    unicornUntil = ac.currentTime + 60;
    song = null;
    wake();
  }
  /* for making a sample to listen to */
  function score(name, from, seconds) {
    for (var i = 0; i * eighth(name) < seconds; i++) SONGS[name].step(i, from + i * eighth(name), eighth(name));
  }

  function setMuted(m) {
    muted = m;
    if (out) out.gain.value = m ? 0 : 0.8;
    if (m && root.speechSynthesis) root.speechSynthesis.cancel();
  }

  function setParts(music, fx) {
    noMusic = !music;
    noFx = !fx;
    if (musicBus) musicBus.gain.value = noMusic ? 0 : 1;
    if (master && !noFx) master.gain.value = FX;
    if (master && noFx) master.gain.value = 0;
  }

  function say(text) {
    if (!root.speechSynthesis) return;
    root.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.9;
    u.pitch = 1.1;
    root.speechSynthesis.speak(u);
  }

  root.Sound = {
    unlock: unlock, play: play, sizzle: sizzle, room: room, setMuted: setMuted, setParts: setParts, say: say, chat: chat, unicorn: unicorn, stopUnicorn: stopUnicorn, pickSong: pickSong, score: score,
    pause: function () { if (ac && ac.state === 'running') ac.suspend(); if (root.speechSynthesis) root.speechSynthesis.cancel(); }
  };
})(this);
