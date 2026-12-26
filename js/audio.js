/* All sound is made here with the Web Audio API, so there are no sound files to load. */
(function (root) {
  'use strict';
  var ac = null, master = null, noiseBuf = null, sizzleGain = null, sizzleFilter = null, roomOn = false, roomTimer = null;
  var muted = false;

  function unlock() {
    if (!ac) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return;
      // play even when the iPad's side switch or mute setting is on, where Safari allows it
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.8;
      master.connect(ac.destination);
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

  var SOUNDS = {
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
    levelup: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, i * 0.11, 0.3, 'triangle', 0.18); }); }
  };

  function play(name) {
    if (!ac || muted || ac.state !== 'running') return;
    SOUNDS[name]();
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

  /* Gentle shop sounds: a slow tune and a little faraway chatter. */
  var step = 0;
  var TUNE = [523, 0, 659, 0, 784, 659, 0, 587, 0, 698, 0, 880, 784, 0, 659, 0];
  var BASS = [131, 175, 147, 196];
  function beat() {
    if (!ac || muted || ac.state !== 'running') return;
    var n = TUNE[step % TUNE.length];
    if (n) tone(n, 0, 0.55, 'sine', 0.035);
    if (step % 4 === 0) tone(BASS[(step / 4) % BASS.length], 0, 1.4, 'triangle', 0.045);
    if (Math.random() < 0.3) {
      var base = 180 + Math.random() * 220, k = 2 + Math.floor(Math.random() * 4);
      for (var i = 0; i < k; i++) hiss(i * 0.11, 0.09, base * (1 + Math.random()), 0.05);
    }
    step++;
  }
  function room(on) {
    if (on === roomOn) return;
    roomOn = on;
    if (on) roomTimer = setInterval(beat, 380);
    else clearInterval(roomTimer);
  }

  function setMuted(m) {
    muted = m;
    if (master) master.gain.value = m ? 0 : 0.8;
    if (m && root.speechSynthesis) root.speechSynthesis.cancel();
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
    unlock: unlock, play: play, sizzle: sizzle, room: room, setMuted: setMuted, say: say,
    pause: function () { if (ac && ac.state === 'running') ac.suspend(); if (root.speechSynthesis) root.speechSynthesis.cancel(); }
  };
})(this);
