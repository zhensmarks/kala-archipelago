// KALA ARCHIPELAGO — The Lantern Isles
(function () {
  'use strict';
  var L = window.KalaLogic;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  if (!ctx) { document.getElementById('fallback').hidden = false; return; }

  var params = new URLSearchParams(location.search);
  var SCENE = params.get('scene') || ''; // staging: cover|village|boat|map|beacon
  var W = 1280, H = 800;                 // CSS pixels, resized to window
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W; canvas.height = H;
  }
  window.addEventListener('resize', resize); resize();

  // ------------------------------------------------------------- state
  var SAVE_KEY = 'kala-archipelago-save-v1';
  var state = {
    mode: 'title',            // title | play | pause | help | map | dialog | win | journal
    prevMode: 'play',
    stage: 0, shells: 0, taken: {}, lit: {}, hp: 100, stamina: 100,
    dayT: 0.16,               // day fraction: 0 dawn, .25 noon, .5 dusk
    weather: 'clear', weatherT: 50,
    time: 0, playSeconds: 0, toast: '', toastT: 0,
    banner: '', bannerT: 0, dialog: null, hurtT: 0, won: false,
    clickTarget: null, muted: false, visited: { village: true },
    hopT: 0, shakeT: 0, cargo: null, deliveries: 0, currentId: '',
    seen: {}, lookouts: {}
  };
  var player = { x: 900, y: 1960, vx: 0, vy: 0, dir: 1, face: -Math.PI / 2, walk: 0, moving: false, inBoat: null, speed: 0 };
  var camera = { x: player.x, y: player.y, zoom: 1 }; // zoom eases out at sea
  var mouse = { x: W / 2, y: H / 2, down: false };
  var keys = {};
  var particles = [], birds = [], clouds = [], stars = [];
  var rngAmbient = L.mulberry32(20261225);
  for (var si = 0; si < 140; si++) stars.push({ x: rngAmbient(), y: rngAmbient() * 0.7, r: rngAmbient() * 1.4 + 0.4, tw: rngAmbient() * 6.28 });
  for (var ci = 0; ci < 9; ci++) clouds.push({ x: rngAmbient() * L.WORLD.w, y: rngAmbient() * L.WORLD.h, s: 0.7 + rngAmbient() * 1.1, v: 6 + rngAmbient() * 8 });
  for (var bi = 0; bi < 5; bi++) birds.push({ x: rngAmbient() * L.WORLD.w, y: rngAmbient() * L.WORLD.h, a: rngAmbient() * 6.28, v: 34 + rngAmbient() * 22, flap: rngAmbient() * 6.28 });
  // Sea turtles cruising the straits, butterflies over the meadows.
  var turtles = [
    { x: 1520, y: 980, a: 0.4, ph: 0 }, { x: 2280, y: 1620, a: 2.6, ph: 2 },
    { x: 620, y: 1420, a: 5.6, ph: 4 }, { x: 2050, y: 760, a: 1.2, ph: 1 }
  ];
  var butterflies = [];
  for (var fi = 0; fi < 14; fi++) butterflies.push({
    hx: 0, hy: 0, x: 0, y: 0, ph: rngAmbient() * 6.28,
    c: ['#ff8fab', '#ffd166', '#c9b8ff', '#7fd8e8'][fi % 4] });
  // Lantern posts lining village paths and every dock approach.
  var LANTERNS = [[820, 1785], [985, 1785], [820, 1925], [985, 1925], [900, 1695],
    [1150, 1760], [700, 1850], [1085, 1990], [760, 1995]];
  L.ISLANDS.forEach(function (isl) {
    var dp = L.dockPoint(isl);
    LANTERNS.push([dp.x - Math.cos(isl.dockAngle) * 60, dp.y - Math.sin(isl.dockAngle) * 60]);
  });

  var critters = [ { id: 'crab', x: 2070, y: 1260, hx: 2070, hy: 1260, ph: 0 }, 
  { id: 'kid', x: 760, y: 520, hx: 760, hy: 520, ph: 2 }, 
  { id: 'frog', x: 2470, y: 650, hx: 2470, hy: 650, ph: 4 }, 
  { id: 'moth', x: 900, y: 1660, hx: 900, hy: 1660, ph: 1 } ]; function creatureSpot(id) { 
  if (id === 'gull') return birds[0]; if (id === 'turtle') return turtles[0]; 
  if (id === 'jelly') return jellies[0]; if (id === 'butterfly') return butterflies[0]; 
  for (var i = 0; i < critters.length; i++) if (critters[i].id === id) return critters[i]; return null; } 
  // ------------------------------------------------- world population
  var HOUSES = [
    [700, 1700, 86, '#b5533c', '#f3e2c2'], [1085, 1690, 92, '#2e7d74', '#f6ead0'],
    [655, 1925, 80, '#c98a2d', '#f3e2c2'], [1120, 1945, 88, '#7a4a8c', '#efe3cc'],
    [760, 2055, 84, '#b5533c', '#f6ead0'], [1045, 2075, 78, '#2e7d74', '#f3e2c2'],
    [520, 1810, 76, '#c98a2d', '#efe3cc'], [1275, 1835, 80, '#b5533c', '#f6ead0'],
    [1660, 1475, 72, '#2e7d74', '#f3e2c2'], [1955, 1440, 70, '#c98a2d', '#f6ead0'],
    [700, 700, 74, '#8c4a3a', '#e8d8bc'], [2580, 820, 72, '#3f6d4e', '#e6dcc0'],
    [2870, 760, 68, '#3f6d4e', '#efe3cc'], [2560, 2050, 70, '#6d5a8c', '#e8dcc0'],
    [2900, 2020, 74, '#6d5a8c', '#efe3cc'], [1740, 2265, 66, '#b5533c', '#f3e2c2']
  ];
  // Market stalls with striped awnings around the village plaza.
  var STALLS = [
    [985, 1835, '#d94f4f'], [1025, 1905, '#2e9d8f'], [790, 1935, '#e8a13a'],
    [715, 1845, '#7a4a8c'], [960, 1685, '#2e9d8f']
  ];
  var NPCS = [
    { name: 'Mara', role: 'the ferryman', x: L.ELDER.x, y: L.ELDER.y, c: '#7a4a8c', hat: '#e8c95a', elder: true,
      lines: ['You are awake! The beacons went dark in the storm, every last one.',
              'Take my lantern. Light Lanternwick first, then Gullspire — follow the golden route.',
              'The Skiff waits at every dock. Bring the light back, sailor.'] },
    { name: 'Bram', role: 'fisher', x: 1330, y: 1620, c: '#2e7d74', hat: '#d9b36a',
      lines: ['Board a boat with E at any dock, steer with WASD, hop off with E near shore.',
              'Jellyfish slow a hull something fierce. Mind the pink ones.'] },
    { name: 'Sella', role: 'the smith', x: 1005, y: 1875, c: '#d94f4f', hat: '#f3e2c2',
      lines: ['Cold iron, hot heart. For Cinderpeak, take an ember stone — and do not drop it in the sea.',
              'Glow shells wash up on every shore. Twenty-four of them, they say. Sprint with Shift, mind your breath.'] },
    { name: 'Ivo', role: 'Gullspire keeper', x: 470, y: 1180, c: '#33526e', hat: '#e8e3d5',
      lines: ['Forty years I kept this light. One dark night undid it. Light her again, would you?',
              'From here you can see Cinderpeak smoking. Mind the lava up there.'] },
    { name: 'Nia', role: 'pearl diver', x: 1680, y: 1430, c: '#2e9d8f', hat: '#a8e3d5',
      lines: ['The Drowned Gate hums when the tide is right. Listen — it is humming for you.',
              'Tide pearls glow in the shallows at dusk. Pretty, and easier to spot.'] },
    { name: 'Old Tam', role: 'mangrove keeper', x: 2620, y: 720, c: '#3f7d4e', hat: '#cfe3a8',
      lines: ['The Mother Mangrove remembers every light. Feed her glow, she will feed the beacon.',
              'Mind the roots, little sailor. They tickle. Press M for the chart.'] },
    { name: 'Pip', role: 'the miller', x: 1830, y: 2215, c: '#8c6a3a', hat: '#f6ead0',
      lines: ['No wind in the sails, no light in the tower. Fair trade, eh?',
              'Mistral Steps has no beacon, just the best sunset in the archipelago. Rest — health returns.'] },
    { name: 'The Keeper', role: 'of the First Lantern', x: 2620, y: 1960, c: '#4a3a7d', hat: '#c9b8ff',
      lines: ['Five lights answered. Now wake the first, and the sea will remember the way home.',
              'Nocturne keeps its dusk so the stars can find us.'],
      linesAfter: ['Six lights answered, and the first burns again. The sea remembers the way home.',
              'Sail back to Mara in Lanternwick, Keeper of the Isles.'] }
  ];
  NPCS.forEach(function (n, i) { n.hx = n.x; n.hy = n.y; n.ph = i * 1.7; n.walk = 0; });
  var boats = L.ISLANDS.map(function (isl) {
    var p = L.boatPoint(isl);
    return { x: p.x, y: p.y, a: isl.dockAngle + Math.PI / 2, island: isl.id, vx: 0, vy: 0 };
  });
  // A fisher boat sailing a loop between the village and the atoll.
  var npcBoat = { t: 0.25, x: 1500, y: 1500, a: 0 };
  var LAVA = [[1030, 560, 46], [1120, 700, 38], [900, 660, 34], [1250, 560, 30]];
  var jellies = [];
  (function () {
    var r = L.mulberry32(99);
    var spots = [[1500, 1050], [1250, 1250], [2150, 1000], [2300, 1500], [1500, 1950], [700, 1350]];
    spots.forEach(function (s, i) { jellies.push({ x: s[0], y: s[1], ph: r() * 6.28, r: 20 + r() * 8, id: i }); });
  })();
  // 24 glow shells scattered on land, seeded so the world is stable.
  var shells = [];
  (function () {
    var r = L.mulberry32(4242), guard = 0;
    while (shells.length < 24 && guard++ < 6000) {
      var isl = L.ISLANDS[Math.floor(r() * L.ISLANDS.length)];
      var x = isl.cx + (r() * 2 - 1) * isl.rx * 0.88;
      var y = isl.cy + (r() * 2 - 1) * isl.ry * 0.88;
      if (!L.isLand(x, y)) continue;
      if (L.dist(x, y, 900, 1850) < 150) continue;
      var ok = true;
      for (var i = 0; i < shells.length; i++) if (L.dist(x, y, shells[i].x, shells[i].y) < 170) { ok = false; break; }
      if (ok) shells.push({ x: x, y: y, id: shells.length, ph: r() * 6.28 });
    }
  })();
  var trees = [], rocks = [], flowers = [];
  (function () {
    L.ISLANDS.forEach(function (isl) {
      var r = L.mulberry32(isl.seed * 131);
      var n = Math.round(isl.rx * isl.ry / 9000);
      for (var i = 0; i < n; i++) {
        var x = isl.cx + (r() * 2 - 1) * isl.rx * 0.94;
        var y = isl.cy + (r() * 2 - 1) * isl.ry * 0.94;
        var d = L.ellipseDist(isl, x, y);
        if (d > 0.97) continue;
        var clear = true;
        HOUSES.forEach(function (h) { if (L.dist(x, y, h[0], h[1]) < 95) clear = false; });
        L.BEACONS.forEach(function (b) { if (L.dist(x, y, b.x, b.y) < 110) clear = false; });
        if (L.dist(x, y, 900, 1850) < 190) clear = false; // village plaza
        if (!clear) continue;
        var kind = isl.kind === 'mangrove' ? 'mangrove'
          : isl.kind === 'volcano' ? (d < 0.45 ? 'pine' : 'leafy')
          : d > 0.78 ? 'palm' : (r() < 0.35 ? 'palm' : 'leafy');
        trees.push({ x: x, y: y, s: 0.8 + r() * 0.55, kind: kind, ph: r() * 6.28 });
      }
      for (var j = 0; j < 14; j++) {
        var fx = isl.cx + (r() * 2 - 1) * isl.rx * 0.85;
        var fy = isl.cy + (r() * 2 - 1) * isl.ry * 0.85;
        if (L.isLand(fx, fy)) flowers.push({ x: fx, y: fy, c: ['#ff8fab', '#ffd166', '#f6f0ff', '#ff7b54'][Math.floor(r() * 4)] });
      }
      for (var k = 0; k < 7; k++) {
        var a = r() * 6.28, p = L.shorePoint(isl, a, 0.99 + r() * 0.05);
        rocks.push({ x: p.x, y: p.y, s: 0.6 + r() * 1.1, ph: r() * 6.28 });
      }
    });
    trees.sort(function (a, b) { return a.y - b.y; });
    butterflies.forEach(function (bf, i) {
      var f = flowers[(i * 37) % Math.max(1, flowers.length)] || { x: 900, y: 1850 };
      bf.hx = bf.x = f.x; bf.hy = bf.y = f.y;
    });
  })();

  // ------------------------------------------------------------- audio
  var audioCtx = null, audioUnlocked = false;
  function beep(freq, dur, type, gain) {
    if (state.muted || !audioUnlocked) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(gain || 0.06, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) { /* audio is optional */ }
  }
  function chime(notes) { notes.forEach(function (n, i) { setTimeout(function () { beep(n, 0.35, 'sine', 0.07); }, i * 110); }); }
  function fanfare() { // beacon celebration: rising arpeggio over a warm pad
    chime([392, 523, 659, 784, 1046, 1318]);
    [262, 330, 392].forEach(function (n) { beep(n, 1.6, 'triangle', 0.035); });
  }
  function splash() { beep(220, 0.18, 'triangle', 0.05); setTimeout(function () { beep(330, 0.14, 'sine', 0.04); }, 70); }

  // -------------------------------------------------------- save / load
  function save() {
    if (SCENE) return;
    try {
      localStorage.setItem(SAVE_KEY, L.serializeSave({
        x: player.x, y: player.y, stage: state.stage, shells: state.shells,
        taken: Object.keys(state.taken).map(Number), lit: Object.keys(state.lit),
        visited: Object.keys(state.visited), hp: state.hp, playSeconds: state.playSeconds,
        deliveries: state.deliveries, cargo: state.cargo,
        seen: Object.keys(state.seen), lookouts: Object.keys(state.lookouts)
      }));
    } catch (e) { /* storage may be unavailable */ }
  }
  function loadSave() {
    try {
      var s = L.parseSave(localStorage.getItem(SAVE_KEY));
      if (!s) return false;
      player.x = s.x; player.y = s.y; state.stage = s.stage;
      state.shells = s.shells; state.hp = s.hp; state.playSeconds = s.playSeconds;
      s.taken.forEach(function (id) { state.taken[id] = true; });
      (s.lit || []).forEach(function (id) { state.lit[id] = true; });
      state.visited = { village: true };
      (s.visited || []).forEach(function (id) { state.visited[id] = true; });
      state.deliveries = s.deliveries || 0; state.cargo = s.cargo || null;
      state.seen = {}; (s.seen || []).forEach(function (id) { state.seen[id] = true; });
      state.lookouts = {}; (s.lookouts || []).forEach(function (id) { state.lookouts[id] = true; });
      if (state.stage >= 8) state.won = true;
      return true;
    } catch (e) { return false; }
  }
  function newGame() {
    player.x = 900; player.y = 1960; player.inBoat = null;
    state.stage = 0; state.shells = 0; state.taken = {}; state.lit = {}; state.hp = 100;
    state.stamina = 100; state.playSeconds = 0; state.won = false; state.dayT = 0.16;
    state.visited = { village: true }; state.cargo = null; state.deliveries = 0; state.currentId = '';
    state.seen = {}; state.lookouts = {};
    boats.forEach(function (b, i) { var p = L.boatPoint(L.ISLANDS[i]); b.x = p.x; b.y = p.y; });
    save();
  }

  // -------------------------------------------------------------- input
  window.addEventListener('keydown', function (e) { audioUnlocked = true;
    var k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
    keys[k] = true;
    if (e.repeat) return;
    if (state.mode === 'title') {
      if (k === 'enter' || k === ' ') { state.mode = 'play'; beep(660, 0.15); }
      if (k === 'n') { newGame(); state.mode = 'play'; toast('A new voyage begins'); }
      return;
    }
    if (state.mode === 'win') { if (k === 'enter') { state.mode = 'play'; } return; }
    if (k === 'm' && (state.mode === 'play' || state.mode === 'map')) {
      state.mode = state.mode === 'map' ? 'play' : 'map'; beep(520, 0.08); return;
    }
    if (k === 'h' && (state.mode === 'play' || state.mode === 'help')) {
      state.mode = state.mode === 'help' ? 'play' : 'help'; return;
    }
    if (k === 'j' && (state.mode === 'play' || state.mode === 'journal')) {
      state.mode = state.mode === 'journal' ? 'play' : 'journal'; beep(470, 0.08); return;
    }
    if (k === 'f' && state.mode === 'play') { fastTravel(); return; }
    if ((k === 'escape' || k === 'p')) {
      if (state.mode === 'play') state.mode = 'pause';
      else if (state.mode === 'pause' || state.mode === 'map' || state.mode === 'help' || state.mode === 'journal') state.mode = 'play';
      else if (state.mode === 'dialog') closeDialog();
      return;
    }
    if (k === '0') { state.muted = !state.muted; toast(state.muted ? 'Sound off' : 'Sound on'); return; }
    if (k === 'e' || k === 'enter' || k === ' ') {
      if (state.mode === 'dialog') advanceDialog();
      else if (state.mode === 'play') interact();
    }
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('mousedown', function (e) { audioUnlocked = true;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.down = true;
    if (state.mode === 'title') { state.mode = 'play'; beep(660, 0.15); return; }
    if (state.mode === 'dialog') { advanceDialog(); return; }
    if (state.mode === 'win') { state.mode = 'play'; return; }
    if (state.mode === 'play') {
      var w = screenToWorld(e.clientX, e.clientY);
      state.clickTarget = { x: w.x, y: w.y };
      spawnRing(w.x, w.y);
    }
  });
  window.addEventListener('mouseup', function () { mouse.down = false; });
  function screenToWorld(sx, sy) {
    return { x: camera.x + (sx - W / 2) / camera.zoom,
             y: camera.y + (sy - H / 2) / camera.zoom };
  }

  function toast(msg) { state.toast = msg; state.toastT = 3.6; }
  function banner(msg) { state.banner = msg; state.bannerT = 3.2; }
  function spawnRing(x, y) { particles.push({ kind: 'ring', x: x, y: y, t: 0, life: 0.6 }); }
  function burst(x, y, colour, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = rngAmbient() * 6.28, v = (0.3 + rngAmbient() * 0.7) * (speed || 90);
      particles.push({ kind: 'spark', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: 0.7 + rngAmbient() * 0.7, c: colour });
    }
  }

  // --------------------------------------------------------- interaction
  function nearestCreature(maxD) { var best = null, bestD = maxD; L.WILDLIFE.forEach(function (w) { 
  if (state.seen[w.id]) return; var spot = creatureSpot(w.id); if (!spot) return; 
  var d = L.dist(player.x, player.y, spot.x, spot.y); 
  if (d < bestD) { bestD = d; best = { kind: 'observe', creature: w, spot: spot, 
  label: 'Observe the ' + w.name }; } }); return best; } 
  function nearestInteractable() {
    if (player.inBoat) {
      var sea = nearestCreature(130);
      if (sea) return sea;
      // Can we step ashore?
      for (var a = 0; a < 16; a++) {
        var ang = a / 16 * 6.28;
        var x = player.x + Math.cos(ang) * 78, y = player.y + Math.sin(ang) * 78;
        if (L.isLand(x, y)) return { kind: 'disembark', x: x, y: y, label: 'Step ashore' };
      }
      return null;
    }
    var best = null, bestD = 92;
    NPCS.forEach(function (n) {
      var d = L.dist(player.x, player.y, n.x, n.y);
      if (d < bestD) { bestD = d; best = { kind: 'npc', npc: n, label: 'Talk to ' + n.name }; }
    });
    L.BEACONS.forEach(function (b, i) {
      var d = L.dist(player.x, player.y, b.x, b.y);
      var lit = !!state.lit[b.id];
      if (d < 105 && d < bestD + 20) {
        bestD = d;
        best = lit ? { kind: 'beacon-lit', beacon: b, label: b.name + ' — burning bright' }
                   : { kind: 'beacon', beacon: b, index: i, label: 'Relight the ' + b.name };
      }
    });
    boats.forEach(function (b) {
      var d = L.dist(player.x, player.y, b.x, b.y);
      if (d < 110 && d < bestD + 30) { bestD = d; best = { kind: 'boat', boat: b, label: 'Board the Skiff' }; }
    });
    L.ISLANDS.forEach(function (isl) {
      var cp = L.cargoPoint(isl);
      var d = L.dist(player.x, player.y, cp.x, cp.y);
      if (d >= 88 || d >= bestD - 18) return;
      if (state.cargo && state.cargo.to === isl.id) {
        bestD = d;
        best = { kind: 'cargo-deliver', island: isl,
                 label: 'Deliver ' + state.cargo.goods };
      } else if (!state.cargo) {
        var offer = L.cargoOffer(isl.id, state.deliveries);
        bestD = d;
        best = { kind: 'cargo-pickup', island: isl, offer: offer,
                 label: 'Load cargo: ' + offer.goods + ' → ' +
                        L.islandById(offer.to).name.split(' · ')[0] };
      }
    });
    L.LOOKOUTS.forEach(function (lo) {
      var d = L.dist(player.x, player.y, lo.x, lo.y);
      if (d < 86 && d < bestD) {
        bestD = d;
        best = { kind: 'lookout', lookout: lo,
          label: state.lookouts[lo.island] ? 'Look out over ' + L.islandById(lo.island).name.split(' · ')[0]
                                           : 'Climb the lookout' };
      }
    });
    var critter = nearestCreature(105);
    if (critter && (!best || L.dist(player.x, player.y, critter.spot.x, critter.spot.y) < bestD - 6)) {
      best = critter;
    }
    return best;
  }
  function interact() {
    var it = nearestInteractable();
    if (!it) return;
    if (it.kind === 'npc') openDialog(it.npc);
    else if (it.kind === 'boat') {
      player.inBoat = it.boat; player.x = it.boat.x; player.y = it.boat.y;
      state.clickTarget = null; state.hopT = 0.45; splash();
      burst(player.x, player.y + 10, '#bfeaf2', 16, 70);
      toast('Aboard the Skiff — WASD to sail, E to step ashore');
    } else if (it.kind === 'disembark') {
      player.inBoat = null; player.x = it.x; player.y = it.y; state.clickTarget = null;
      state.hopT = 0.45; splash(); burst(player.x, player.y + 8, '#ffe9a8', 10, 55);
    } else if (it.kind === 'cargo-pickup') {
      state.cargo = it.offer;
      burst(player.x, player.y - 16, '#ffe9a8', 18, 80); chime([659, 880]);
      toast('Cargo loaded: ' + it.offer.goods + ' for ' +
            L.islandById(it.offer.to).name + ' — sail it there!');
    } else if (it.kind === 'cargo-deliver') {
      var goods = state.cargo.goods;
      state.cargo = null; state.deliveries++;
      state.hp = 100; state.stamina = 100;
      burst(player.x, player.y - 20, '#ffd166', 42, 130); fanfare();
      banner('Cargo delivered!');
      toast(goods + ' delivered — the harbour feeds you. Deliveries: ' +
            state.deliveries + (state.deliveries === 3 ? ' · Harbour Runner!' : ''));
    } else if (it.kind === 'observe') { state.seen[it.creature.id] = true; 
    var nSeen = L.sightingCount(Object.keys(state.seen)); 
    burst(it.spot.x, it.spot.y - 18, '#c9f2c0', 26, 95); chime([880, 1174]); banner(it.creature.name); 
    toast('Field guide: ' + it.creature.name + ' of ' + it.creature.habitat + 
    ' — ' + nSeen + ' of 8 observed' + (nSeen === 4 ? ' · Field Naturalist!' : '')); 
    } else if (it.kind === 'lookout') { var isl = L.islandById(it.lookout.island), first = !state.lookouts[isl.id]; 
    state.lookouts[isl.id] = true; state.visited[isl.id] = true; state.hopT = 0.45; 
    burst(it.lookout.x, it.lookout.y - 60, '#ffe9a8', 24, 90); chime([659, 880, 1046]); banner(isl.name); 
    toast(first ? 'Charted from the lookout — ' + Object.keys(state.lookouts).length + 
    ' of 7 lookouts · ' + isl.landmark + ' in view' : isl.landmark + ' — the whole strait in view.'); 
    } else if (it.kind === 'beacon') lightBeacon(it.beacon, it.index);
    else if (it.kind === 'beacon-lit') {
      var nxt = L.nextLitBeacon(Object.keys(state.lit), it.beacon.id);
      toast(nxt ? it.beacon.name + ' burns bright — press F to ride its light to ' + nxt.name
                : it.beacon.name + ' burns bright over the water.');
    }
    save();
  }
  function fastTravel() {
    if (player.inBoat) { toast('Step ashore first — beacon light carries walkers.'); return; }
    var here = null;
    L.BEACONS.forEach(function (b) {
      if (state.lit[b.id] && L.dist(player.x, player.y, b.x, b.y) < 130) here = b;
    });
    if (!here) { toast('Stand by a lit beacon and press F to ride its light.'); return; }
    var dest = L.nextLitBeacon(Object.keys(state.lit), here.id);
    if (!dest) { toast('Light a second beacon before the light can carry you.'); return; }
    burst(player.x, player.y - 20, '#ffd166', 36, 130);
    player.x = dest.x + 46; player.y = dest.y + 42; state.clickTarget = null;
    state.hopT = 0.5; state.shakeT = 0.25;
    burst(player.x, player.y - 20, '#fff3c4', 36, 130);
    banner(dest.name); chime([784, 1046, 1318]);
    toast('The light carries you to ' + dest.name + '.');
    camera.x = player.x; camera.y = player.y;
    save();
  }
  function catchUpQuest() {
    var guard = 0;
    while (state.stage >= 1 && state.stage <= 6 && state.lit[L.BEACONS[state.stage - 1].id] && guard++ < 8) {
      var nx = L.advanceQuest(state.stage, 'light:' + L.BEACONS[state.stage - 1].id);
      if (nx === state.stage) break;
      state.stage = nx;
    }
  }
  function lightBeacon(beacon, index) {
    state.lit[beacon.id] = true;
    burst(beacon.x, beacon.y - 40, '#ffd166', 70, 190);
    burst(beacon.x, beacon.y - 40, '#fff3c4', 36, 110);
    burst(beacon.x, beacon.y - 90, '#ff8fab', 26, 150);
    spawnRing(beacon.x, beacon.y + 10); spawnRing(beacon.x, beacon.y + 10);
    state.shakeT = 0.35;
    fanfare();
    var before = state.stage;
    state.stage = L.advanceQuest(state.stage, 'light:' + beacon.id);
    catchUpQuest();
    banner('Beacon relit!  ' + Object.keys(state.lit).length + ' of 6');
    if (state.stage !== before) {
      toast(state.stage >= 7 ? 'All six beacons burn! Return to Mara.' : 'New objective: ' + L.QUESTS[state.stage].text);
    } else {
      toast(beacon.name + ' lit early — the isles notice.');
    }
    save();
  }
  function openDialog(npc) {
    state.mode = 'dialog';
    var lines = (npc.linesAfter && Object.keys(state.lit).length >= 6)
      ? npc.linesAfter : npc.lines;
    state.dialog = { npc: npc, line: 0, lines: lines };
    beep(580, 0.08, 'triangle');
  }
  function advanceDialog() {
    var d = state.dialog; if (!d) { state.mode = 'play'; return; }
    d.line++;
    if (d.line >= (d.lines || d.npc.lines).length) closeDialog();
    else beep(580, 0.06, 'triangle');
  }
  function closeDialog() {
    var npc = state.dialog && state.dialog.npc;
    state.dialog = null; state.mode = 'play';
    if (npc && npc.elder) {
      var before = state.stage;
      state.stage = L.advanceQuest(state.stage, 'talk-elder'); catchUpQuest();
      if (state.stage !== before && state.stage === 1) {
        banner('Quest: Relight the Lantern Isles');
        toast('Mara gave you the Sailor\'s Lantern.');
        chime([659, 784]);
      } else if (state.stage === 8 && !state.won) {
        state.won = true; state.mode = 'win';
        chime([523, 659, 784, 1046, 1318]);
        burst(player.x, player.y - 30, '#ffd166', 60, 170);
      }
      save();
    }
  }

  // -------------------------------------------------------------- update
  function inputVector() {
    var x = 0, y = 0;
    if (keys['a'] || keys['arrowleft']) x -= 1;
    if (keys['d'] || keys['arrowright']) x += 1;
    if (keys['w'] || keys['arrowup']) y -= 1;
    if (keys['s'] || keys['arrowdown']) y += 1;
    if (x === 0 && y === 0 && state.clickTarget) {
      var dx = state.clickTarget.x - player.x, dy = state.clickTarget.y - player.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < 14) state.clickTarget = null;
      else { x = dx / d; y = dy / d; }
    } else if (x !== 0 || y !== 0) state.clickTarget = null;
    var len = Math.sqrt(x * x + y * y);
    if (len > 1) { x /= len; y /= len; }
    return { x: x, y: y };
  }
  function tryMove(nx, ny, inBoat) {
    var ok = inBoat ? L.isWater(nx, ny) : L.isLand(nx, ny);
    if (ok) { player.x = nx; player.y = ny; return true; }
    // Slide along the shore instead of sticking to it.
    if (inBoat ? L.isWater(nx, player.y) : L.isLand(nx, player.y)) { player.x = nx; return true; }
    if (inBoat ? L.isWater(player.x, ny) : L.isLand(player.x, ny)) { player.y = ny; return true; }
    return false;
  }
  function update(dt) {
    state.time += dt;
    if (state.toastT > 0) state.toastT -= dt;
    if (state.bannerT > 0) state.bannerT -= dt;
    // Ambient life runs even on the title screen.
    birds.forEach(function (b) {
      b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt; b.flap += dt * 9;
      if (b.x < -60) b.x = L.WORLD.w + 60; if (b.x > L.WORLD.w + 60) b.x = -60;
      if (b.y < -60) b.y = L.WORLD.h + 60; if (b.y > L.WORLD.h + 60) b.y = -60;
    });
    clouds.forEach(function (c) {
      c.x += c.v * dt;
      if (c.x > L.WORLD.w + 320) { c.x = -320; c.y = rngAmbient() * L.WORLD.h; }
    });
    npcBoat.t = (npcBoat.t + dt / 95) % 1;
    var nbA = { x: 1420, y: 1560 }, nbB = { x: 1420, y: 1160 }, nbC = { x: 1650, y: 1250 };
    var tt = npcBoat.t, uu = 1 - tt;
    var nbx = uu * uu * nbA.x + 2 * uu * tt * nbB.x + tt * tt * nbC.x;
    var nby = uu * uu * nbA.y + 2 * uu * tt * nbB.y + tt * tt * nbC.y;
    npcBoat.a = Math.atan2(nby - npcBoat.y, nbx - npcBoat.x);
    npcBoat.x = nbx; npcBoat.y = nby;
    jellies.forEach(function (j) { j.ph += dt * 1.6; });
    // Islanders stroll around their posts (Mara keeps hers).
    NPCS.forEach(function (n) {
      if (n.elder || state.mode === 'dialog') return;
      var t = state.time * 0.14 + n.ph;
      var nx = n.hx + Math.cos(t) * 44, ny = n.hy + Math.sin(t * 1.7) * 26;
      if (L.isLand(nx, ny)) {
        n.walk += dt * (Math.abs(nx - n.x) + Math.abs(ny - n.y) > 0.4 ? 7 : 0);
        n.x = nx; n.y = ny;
      }
    });
    turtles.forEach(function (tu) {
      tu.ph += dt;
      tu.a += Math.sin(state.time * 0.11 + tu.ph) * 0.12 * dt;
      var tx2 = tu.x + Math.cos(tu.a) * 17 * dt, ty2 = tu.y + Math.sin(tu.a) * 17 * dt;
      if (L.isWater(tx2, ty2)) { tu.x = tx2; tu.y = ty2; } else tu.a += 2.4 * dt;
    });
    butterflies.forEach(function (bf) {
      bf.x = bf.hx + Math.sin(state.time * 0.7 + bf.ph) * 52;
      bf.y = bf.hy + Math.cos(state.time * 0.9 + bf.ph * 2) * 34 - 14;
    });
    // Field-guide critters amble around their homes.
    critters.forEach(function (c) {
      var t = state.time * 0.35 + c.ph;
      c.x = c.hx + Math.sin(t) * (c.id === 'moth' ? 34 : 46);
      c.y = c.hy + Math.cos(t * 1.6) * (c.id === 'moth' ? 22 : 16);
    });
    // Leaves on the wind: the breeze made visible, everywhere.
    if (rngAmbient() < 0.5 && particles.length < 320) {
      var wnd = L.windAt(state.time);
      particles.push({ kind: 'leaf',
        x: camera.x + (rngAmbient() - 0.5) * 1500 - wnd.x * 500,
        y: camera.y + (rngAmbient() - 0.5) * 950 - wnd.y * 320,
        vx: wnd.x * 95, vy: wnd.y * 95, ph: rngAmbient() * 6.28, t: 0, life: 5 });
    }
    // Cinderpeak breathes a slow smoke plume.
    if (rngAmbient() < 0.3 && particles.length < 300) {
      particles.push({ kind: 'smoke', x: 950 + (rngAmbient() - 0.5) * 36, y: 428,
        vx: 9 + rngAmbient() * 8, vy: -26 - rngAmbient() * 14, r: 12 + rngAmbient() * 12,
        t: 0, life: 3.4 + rngAmbient() * 1.6 });
    }
    if (state.hopT > 0) state.hopT -= dt;
    if (state.shakeT > 0) state.shakeT -= dt;
    particles = particles.filter(function (p) {
      p.t += dt;
      if (p.kind === 'spark') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.vx *= 0.98; }
      if (p.kind === 'wake') { p.r += 26 * dt; }
      if (p.kind === 'mote') { p.x += Math.sin(state.time + p.ph) * 8 * dt; p.y -= 6 * dt; }
      if (p.kind === 'smoke') { p.x += p.vx * dt; p.y += p.vy * dt; p.r += 13 * dt; }
      if (p.kind === 'leaf') { p.x += p.vx * dt; p.y += p.vy * dt + Math.sin(state.time * 3 + p.ph) * 14 * dt; }
      return p.t < p.life;
    });
    if (state.mode !== 'play') { updateCamera(dt); return; }
    state.playSeconds += dt;
    // Discovery: chart fog lifts island by island as you land.
    var nearIsl = L.nearestIsland(player.x, player.y);
    if (nearIsl.dist <= 1.02 && !state.visited[nearIsl.island.id]) {
      state.visited[nearIsl.island.id] = true;
      banner(nearIsl.island.name);
      toast('New island charted — ' + Object.keys(state.visited).length + ' of 7');
      chime([659, 880]); save();
    }
    // Day-night: a full cycle is five minutes.
    if (!SCENE) state.dayT = (state.dayT + dt / 300) % 1;
    // Weather fronts drift through.
    state.weatherT -= dt;
    if (state.weatherT <= 0 && !SCENE) {
      var roll = rngAmbient();
      state.weather = roll < 0.55 ? 'clear' : (roll < 0.8 ? 'cloudy' : 'rain');
      state.weatherT = 45 + rngAmbient() * 50;
      if (state.weather === 'rain') toast('A squall rolls over the isles…');
    }
    // Movement.
    var iv = inputVector();
    var sprint = (keys['shift']) && state.stamina > 1 && !player.inBoat;
    player.moving = (iv.x !== 0 || iv.y !== 0);
    var up = L.upgradesFor(state.shells);
    var speed = player.inBoat ? 235 * up.boatSpeed : (sprint ? 285 * up.sprintSpeed : 178);
    if (player.inBoat && state.weather === 'rain') speed *= 1.18; // squall wind fills the sail
    var current = player.inBoat ? L.currentAt(player.x, player.y) : null;
    if (current && current.id !== state.currentId) {
      toast('The ' + current.name + ' takes the Skiff — ride it!');
    }
    state.currentId = current ? current.id : '';
    if (current && player.moving) {
      speed *= 1 + (iv.x * current.ux + iv.y * current.uy) * 0.3;
    }
    if (player.inBoat && player.moving) {
      speed *= L.windBoost(L.windAt(state.time), iv.x, iv.y);
    }
    if (player.inBoat) {
      jellies.forEach(function (j) {
        if (L.dist(player.x, player.y, j.x, j.y + Math.sin(j.ph) * 8) < j.r + 26) speed *= 0.45;
      });
    }
    player.speed = player.moving ? speed : 0;
    if (player.moving) {
      player.face = Math.atan2(iv.y, iv.x);
      if (iv.x !== 0) player.dir = iv.x > 0 ? 1 : -1;
      player.walk += dt * (sprint ? 13 : 9.5);
      var moved = tryMove(player.x + iv.x * speed * dt, player.y + iv.y * speed * dt, !!player.inBoat);
      if (!moved && state.clickTarget) state.clickTarget = null;
      if (player.inBoat) {
        if (current) tryMove(player.x + current.x * dt, player.y + current.y * dt, true);
        player.inBoat.x = player.x; player.inBoat.y = player.y;
        player.inBoat.a += (shortAngle(player.face) - shortAngle(player.inBoat.a)) * Math.min(1, dt * 4);
        if (rngAmbient() < 0.5) particles.push({ kind: 'wake', x: player.x - Math.cos(player.face) * 26, y: player.y - Math.sin(player.face) * 14, r: 6, t: 0, life: 0.9 });
      }
    }
    if (player.inBoat && current && !player.moving) {
      tryMove(player.x + current.x * dt, player.y + current.y * dt, true);
      player.inBoat.x = player.x; player.inBoat.y = player.y;
    }
    var stamBefore = state.stamina;
    state.stamina = L.stepStamina(state.stamina, sprint, player.moving, dt);
    if (sprint && player.moving && state.stamina < stamBefore) {
      state.stamina += (stamBefore - state.stamina) * (1 - up.sprintDrain);
    }
    // Hazards and healing.
    var hurt = false;
    if (!player.inBoat) LAVA.forEach(function (lv) {
      if (L.dist(player.x, player.y, lv[0], lv[1]) < lv[2]) hurt = true;
    });
    if (hurt) {
      state.hp -= 14 * dt; state.hurtT = 4;
      if (rngAmbient() < 0.4) burst(player.x, player.y - 14, '#ff7b54', 3, 60);
      if (state.hp <= 0) {
        state.hp = 100; player.x = 900; player.y = 1960; player.inBoat = null;
        banner('The tide carries you home'); toast('You wake in Lanternwick, singed but alive.');
        save();
      }
    } else {
      state.hurtT = Math.max(0, state.hurtT - dt);
      if (state.hurtT === 0) state.hp = Math.min(100, state.hp + 3.2 * dt);
    }
    // Glow shells.
    if (!player.inBoat) shells.forEach(function (sh) {
      if (state.taken[sh.id]) return;
      var sd = L.dist(player.x, player.y, sh.x, sh.y);
      if (sd < up.shellMagnet && sd > 30) { // Bright Lantern draws shells in
        sh.x += (player.x - sh.x) * dt * 2.6; sh.y += (player.y - sh.y) * dt * 2.6;
      }
      if (sd < 36) {
        state.taken[sh.id] = true; state.shells++;
        burst(sh.x, sh.y - 8, '#ffe9a8', 18, 90);
        var unlocked = null;
        L.UPGRADES.forEach(function (u) { if (u.shells === state.shells) unlocked = u; });
        if (unlocked) {
          banner(unlocked.icon + ' ' + unlocked.name + ' unlocked!');
          toast(state.shells + ' glow shells — your voyage grows stronger. (J journal)');
          fanfare();
        } else {
          var nx = L.upgradesFor(state.shells).next;
          toast('Glow shell ' + state.shells + '/24' +
            (nx ? ' — ' + (nx.shells - state.shells) + ' more for ' + nx.name : ''));
          chime([880 + state.shells * 18, 1174 + state.shells * 18]);
        }
        save();
      }
    });
    // Fireflies / pollen motes around the player.
    if (rngAmbient() < 0.25 && particles.length < 260) {
      particles.push({ kind: 'mote', x: player.x + (rngAmbient() - 0.5) * 620, y: player.y + (rngAmbient() - 0.5) * 420, ph: rngAmbient() * 6.28, t: 0, life: 3.5 });
    }
    updateCamera(dt);
  }
  function shortAngle(a) { while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; return a; }
  function updateCamera(dt) {
    if (SCENE) return; // staging shots keep their composed framing
    var zoomTarget = state.mode === 'title' ? 0.92 : (player.inBoat ? 0.8 : 1);
    camera.zoom += (zoomTarget - camera.zoom) * (1 - Math.exp(-dt * 2.2));
    var viewW = W / camera.zoom, viewH = H / camera.zoom;
    var look = player.moving ? 64 : 0;
    var tx = L.clamp(player.x + Math.cos(player.face) * look, viewW / 2 - 120, L.WORLD.w - viewW / 2 + 120);
    var ty = L.clamp(player.y + Math.sin(player.face) * look * 0.7, viewH / 2 - 100, L.WORLD.h - viewH / 2 + 100);
    if (viewW >= L.WORLD.w) tx = L.WORLD.w / 2;
    if (viewH >= L.WORLD.h) ty = L.WORLD.h / 2;
    var k = 1 - Math.exp(-dt * 4.2); // frame-rate independent smoothing
    camera.x += (tx - camera.x) * k;
    camera.y += (ty - camera.y) * k;
    if (state.shakeT > 0) {
      camera.x += (rngAmbient() - 0.5) * 7 * state.shakeT;
      camera.y += (rngAmbient() - 0.5) * 7 * state.shakeT;
    }
  }

  // --------------------------------------------------- terrain (baked)
  var PALETTES = {
    village:  { sand: '#f2d492', grass: '#69b45e', grass2: '#4c9448', patch: '#7cc46a' },
    rock:     { sand: '#e8d9ae', grass: '#8fae6b', grass2: '#6d8f52', patch: '#a3bd7d' },
    atoll:    { sand: '#f7e7bb', grass: '#7cc47a', grass2: '#57a866', patch: '#93d18a' },
    volcano:  { sand: '#4a3a3a', grass: '#6e4a3a', grass2: '#54382e', patch: '#7d5741' },
    mangrove: { sand: '#c9b183', grass: '#2f7d4e', grass2: '#1f6139', patch: '#3f9663' },
    ruins:    { sand: '#9a8fc0', grass: '#5a5a96', grass2: '#45457d', patch: '#6d6dab' },
    cay:      { sand: '#efe3c2', grass: '#a8c686', grass2: '#86a862', patch: '#bcd49a' }
  };
  function blobPath(c, isl, scale) {
    var r = L.mulberry32(isl.seed * 977);
    var harm = [r() * 0.05, r() * 0.04, r() * 0.03], ph = [r() * 6.28, r() * 6.28, r() * 6.28];
    c.beginPath();
    for (var i = 0; i <= 72; i++) {
      var a = i / 72 * 6.2832;
      var wob = 1 + Math.sin(a * 3 + ph[0]) * harm[0] + Math.sin(a * 5 + ph[1]) * harm[1] + Math.sin(a * 8 + ph[2]) * harm[2];
      var x = isl.cx + Math.cos(a) * isl.rx * scale * wob;
      var y = isl.cy + Math.sin(a) * isl.ry * scale * wob;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }
  function ellipse(c, x, y, rx, ry, fill) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832);
    if (fill) { c.fillStyle = fill; c.fill(); }
  }
  function drawHouse(c, x, y, w, roof, wall) {
    var h = w * 0.72;
    c.fillStyle = 'rgba(40,30,20,0.25)';
    c.beginPath(); c.ellipse(x + 6, y + h * 0.52, w * 0.58, h * 0.3, 0, 0, 6.2832); c.fill();
    c.fillStyle = wall; c.fillRect(x - w / 2, y - h * 0.1, w, h * 0.62);
    c.strokeStyle = 'rgba(90,60,35,0.55)'; c.lineWidth = 2;
    c.strokeRect(x - w / 2, y - h * 0.1, w, h * 0.62);
    // Roof: two-tone gable with ridge.
    c.fillStyle = roof;
    c.beginPath();
    c.moveTo(x - w * 0.62, y - h * 0.08); c.lineTo(x, y - h * 0.78); c.lineTo(x + w * 0.62, y - h * 0.08);
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.18)';
    c.beginPath();
    c.moveTo(x, y - h * 0.78); c.lineTo(x + w * 0.62, y - h * 0.08); c.lineTo(x, y - h * 0.08);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,35,25,0.6)'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x - w * 0.62, y - h * 0.08); c.lineTo(x, y - h * 0.78); c.lineTo(x + w * 0.62, y - h * 0.08); c.stroke();
    // Roof shingle lines + chimney.
    c.strokeStyle = 'rgba(60,35,25,0.35)'; c.lineWidth = 1.6;
    for (var shI = 1; shI <= 3; shI++) {
      var fy = y - h * 0.08 - shI * h * 0.17, fw = w * 0.62 * (1 - shI * 0.24);
      c.beginPath(); c.moveTo(x - fw, fy); c.lineTo(x + fw, fy); c.stroke();
    }
    c.fillStyle = '#9a6a58'; c.fillRect(x + w * 0.24, y - h * 0.86, 11, 22);
    c.fillStyle = '#7d5546'; c.fillRect(x + w * 0.24 - 2, y - h * 0.9, 15, 6);
    // Door and windows.
    c.fillStyle = '#6d4a2f';
    c.beginPath();
    c.moveTo(x - 8, y + h * 0.52); c.lineTo(x - 8, y + h * 0.2);
    c.arc(x, y + h * 0.2, 8, Math.PI, 0); c.lineTo(x + 8, y + h * 0.52);
    c.closePath(); c.fill();
    ellipse(ctx === c ? c : c, x + 4, y + h * 0.36, 1.8, 1.8, '#ffd166');
    c.fillStyle = '#c9b18c'; c.fillRect(x - 13, y + h * 0.52, 26, 5);
    c.fillStyle = '#ffe9a8';
    c.fillRect(x - w * 0.36, y + h * 0.08, 13, 13);
    c.fillRect(x + w * 0.36 - 13, y + h * 0.08, 13, 13);
    c.strokeStyle = 'rgba(90,60,35,0.7)'; c.lineWidth = 1.5;
    c.strokeRect(x - w * 0.36, y + h * 0.08, 13, 13);
    c.strokeRect(x + w * 0.36 - 13, y + h * 0.08, 13, 13);
    c.strokeStyle = 'rgba(90,60,35,0.8)'; c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x - w * 0.36 + 6.5, y + h * 0.08); c.lineTo(x - w * 0.36 + 6.5, y + h * 0.08 + 13);
    c.moveTo(x + w * 0.36 - 6.5, y + h * 0.08); c.lineTo(x + w * 0.36 - 6.5, y + h * 0.08 + 13);
    c.stroke();
    // Flower boxes under the windows.
    [-w * 0.36, w * 0.36 - 13].forEach(function (ox) {
      c.fillStyle = '#7d5736'; c.fillRect(x + ox - 2, y + h * 0.08 + 13, 17, 5);
      ['#ff8fab', '#ffd166', '#ff7b54'].forEach(function (fc, fi2) {
        ellipse(c, x + ox + 2 + fi2 * 6, y + h * 0.08 + 12, 3, 3, fc);
      });
    });
  }
  function drawStall(c, x, y, colour) {
    c.fillStyle = 'rgba(40,30,20,0.25)';
    c.beginPath(); c.ellipse(x + 4, y + 26, 42, 13, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#8a623d'; c.fillRect(x - 34, y, 68, 24);
    c.fillStyle = '#a87c4f'; c.fillRect(x - 34, y, 68, 7);
    var goods = ['#ff8fab', '#ffd166', '#7cc46a', '#ff7b54', '#f6f0ff'];
    for (var i = 0; i < 7; i++) ellipse(c, x - 26 + i * 9, y + 13 + (i % 2) * 5, 5, 5, goods[i % goods.length]);
    // Striped awning.
    for (var s = 0; s < 6; s++) {
      c.fillStyle = s % 2 ? '#fff6e0' : colour;
      c.beginPath();
      c.moveTo(x - 42 + s * 14, y - 26); c.lineTo(x - 28 + s * 14, y - 26);
      c.lineTo(x - 24 + s * 14, y - 2); c.lineTo(x - 38 + s * 14, y - 2);
      c.closePath(); c.fill();
    }
    c.strokeStyle = '#6d4a2f'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - 38, y - 2); c.lineTo(x - 38, y + 24);
    c.moveTo(x + 38, y - 2); c.lineTo(x + 38, y + 24); c.stroke();
  }
  function drawTree(c, t) {
    var s = t.s;
    c.fillStyle = 'rgba(30,50,30,0.28)';
    c.beginPath(); c.ellipse(t.x + 10 * s, t.y + 6 * s, 26 * s, 10 * s, 0, 0, 6.2832); c.fill();
    if (t.kind === 'palm') {
      c.strokeStyle = '#8a623d'; c.lineWidth = 6 * s; c.lineCap = 'round';
      c.beginPath(); c.moveTo(t.x, t.y);
      c.quadraticCurveTo(t.x + 8 * s, t.y - 26 * s, t.x + 18 * s, t.y - 46 * s); c.stroke();
      var tx = t.x + 18 * s, ty = t.y - 46 * s;
      c.strokeStyle = '#2f9d5c'; c.lineWidth = 5 * s;
      for (var i = 0; i < 7; i++) {
        var a = i / 7 * 6.2832 + t.ph;
        c.beginPath(); c.moveTo(tx, ty);
        c.quadraticCurveTo(tx + Math.cos(a) * 26 * s, ty + Math.sin(a) * 12 * s - 12 * s,
                           tx + Math.cos(a) * 40 * s, ty + Math.sin(a) * 20 * s + 8 * s);
        c.stroke();
      }
      ellipse(c, tx - 5 * s, ty + 5 * s, 5 * s, 5 * s, '#6d4a2f');
      ellipse(c, tx + 6 * s, ty + 6 * s, 5 * s, 5 * s, '#7d5736');
    } else if (t.kind === 'pine') {
      c.fillStyle = '#5a4030'; c.fillRect(t.x - 3 * s, t.y - 12 * s, 6 * s, 14 * s);
      ['#2e5d43', '#38704f', '#43855c'].forEach(function (col, i) {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(t.x - (30 - i * 7) * s, t.y - (8 + i * 18) * s);
        c.lineTo(t.x, t.y - (44 + i * 18) * s);
        c.lineTo(t.x + (30 - i * 7) * s, t.y - (8 + i * 18) * s);
        c.closePath(); c.fill();
      });
    } else if (t.kind === 'mangrove') {
      c.strokeStyle = '#4a3a2a'; c.lineWidth = 4 * s; c.lineCap = 'round';
      for (var rI = -2; rI <= 2; rI++) {
        c.beginPath(); c.moveTo(t.x, t.y - 16 * s);
        c.quadraticCurveTo(t.x + rI * 12 * s, t.y - 4 * s, t.x + rI * 16 * s, t.y + 8 * s); c.stroke();
      }
      ellipse(c, t.x, t.y - 34 * s, 34 * s, 24 * s, '#1f7a45');
      ellipse(c, t.x - 16 * s, t.y - 26 * s, 22 * s, 16 * s, '#2f9d5c');
      ellipse(c, t.x + 17 * s, t.y - 28 * s, 20 * s, 15 * s, '#35a862');
      ellipse(c, t.x - 6 * s, t.y - 42 * s, 14 * s, 9 * s, 'rgba(255,255,255,0.16)');
    } else {
      c.fillStyle = '#6d4a2f'; c.fillRect(t.x - 4 * s, t.y - 20 * s, 8 * s, 22 * s);
      ellipse(c, t.x, t.y - 38 * s, 32 * s, 26 * s, '#3d9950');
      ellipse(c, t.x - 18 * s, t.y - 28 * s, 21 * s, 17 * s, '#4cab5e');
      ellipse(c, t.x + 18 * s, t.y - 30 * s, 20 * s, 16 * s, '#55b868');
      ellipse(c, t.x - 8 * s, t.y - 48 * s, 15 * s, 10 * s, 'rgba(255,255,255,0.18)');
      // Fruit dots and a sunlit rim.
      var fr = L.mulberry32(Math.floor(t.x * 3 + t.y));
      for (var fi3 = 0; fi3 < 6; fi3++) {
        ellipse(c, t.x + (fr() - 0.5) * 46 * s, t.y - (26 + fr() * 26) * s, 3 * s, 3 * s,
          fr() < 0.5 ? '#ffb03a' : '#ff8fab');
      }
      c.strokeStyle = 'rgba(255,240,190,0.5)'; c.lineWidth = 2.4 * s;
      c.beginPath(); c.arc(t.x, t.y - 38 * s, 30 * s, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
    }
  }
  var terrain = document.createElement('canvas');
  terrain.width = L.WORLD.w; terrain.height = L.WORLD.h;
  (function bakeTerrain() {
    var c = terrain.getContext('2d');
    // Sea.
    var sea = c.createLinearGradient(0, 0, L.WORLD.w, L.WORLD.h);
    sea.addColorStop(0, '#0b5e7d'); sea.addColorStop(0.5, '#0a7d96'); sea.addColorStop(1, '#083f66');
    c.fillStyle = sea; c.fillRect(0, 0, L.WORLD.w, L.WORLD.h);
    var r = L.mulberry32(1234);
    for (var i = 0; i < 260; i++) { // deep patches
      ellipse(c, r() * L.WORLD.w, r() * L.WORLD.h, 60 + r() * 190, 26 + r() * 70,
        r() < 0.5 ? 'rgba(6,60,92,0.20)' : 'rgba(64,190,200,0.13)');
    }
    c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 2; c.lineCap = 'round';
    for (var wI = 0; wI < 700; wI++) { // static wave flecks
      var wx = r() * L.WORLD.w, wy = r() * L.WORLD.h, wl = 14 + r() * 30;
      c.beginPath(); c.moveTo(wx, wy);
      c.quadraticCurveTo(wx + wl / 2, wy - 4, wx + wl, wy); c.stroke();
    }
    // Shallow turquoise halo + foam ring around every island.
    L.ISLANDS.forEach(function (isl) {
      blobPath(c, isl, 1.16); c.fillStyle = 'rgba(94,220,205,0.34)'; c.fill();
      blobPath(c, isl, 1.09); c.fillStyle = 'rgba(170,240,225,0.40)'; c.fill();
    });
    L.ISLANDS.forEach(function (isl) {
      var pal = PALETTES[isl.kind];
      // Cliff shadow on the south shore gives the islands height.
      c.save(); c.translate(0, 16);
      blobPath(c, isl, 1.05); c.fillStyle = 'rgba(24,52,66,0.38)'; c.fill();
      c.restore();
      blobPath(c, isl, 1.045); c.fillStyle = pal.sand; c.fill();
      // Wet-sand band.
      blobPath(c, isl, 1.012); c.strokeStyle = 'rgba(190,150,90,0.55)';
      c.lineWidth = 13; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 4;
      blobPath(c, isl, 1.05); c.stroke();
      var g = c.createRadialGradient(isl.cx - isl.rx * 0.3, isl.cy - isl.ry * 0.35, 40, isl.cx, isl.cy, isl.rx);
      g.addColorStop(0, pal.patch); g.addColorStop(0.55, pal.grass); g.addColorStop(1, pal.grass2);
      blobPath(c, isl, 0.985); c.fillStyle = g; c.fill();
      [0.88, 0.74, 0.6].forEach(function (sc2, ci2) {
        c.save(); c.translate(0, 7);
        blobPath(c, isl, sc2);
        c.strokeStyle = 'rgba(20,50,35,' + (0.16 + ci2 * 0.05) + ')';
        c.lineWidth = 9; c.stroke(); c.restore();
        c.save(); c.translate(0, -3);
        blobPath(c, isl, sc2);
        c.strokeStyle = 'rgba(255,250,220,' + (0.13 + ci2 * 0.04) + ')';
        c.lineWidth = 5; c.stroke(); c.restore();
        blobPath(c, isl, sc2);
        c.fillStyle = 'rgba(255,255,255,' + (0.045 + ci2 * 0.03) + ')'; c.fill();
      });
      c.save();
      c.beginPath(); c.rect(isl.cx - isl.rx * 1.2, isl.cy, isl.rx * 2.4, isl.ry * 1.25); c.clip();
      blobPath(c, isl, 1.028);
      c.strokeStyle = 'rgba(52,64,58,0.55)'; c.lineWidth = 17; c.stroke();
      c.restore();
      c.save();
      c.beginPath(); c.rect(isl.cx - isl.rx * 1.2, isl.cy - isl.ry * 1.25, isl.rx * 2.4, isl.ry * 1.25); c.clip();
      blobPath(c, isl, 1.028);
      c.strokeStyle = 'rgba(255,246,210,0.5)'; c.lineWidth = 7; c.stroke();
      c.restore();
      // Grass / ground texture speckles.
      var rr = L.mulberry32(isl.seed * 31);
      for (var sI = 0; sI < 420; sI++) {
        var sx = isl.cx + (rr() * 2 - 1) * isl.rx * 0.95;
        var sy = isl.cy + (rr() * 2 - 1) * isl.ry * 0.95;
        if (L.ellipseDist(isl, sx, sy) > 0.96) continue;
        c.fillStyle = rr() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)';
        c.fillRect(sx, sy, 3 + rr() * 5, 2 + rr() * 3);
      }
      c.lineCap = 'round';
      for (var gI = 0; gI < 520; gI++) {
        var gx2 = isl.cx + (rr() * 2 - 1) * isl.rx * 0.94;
        var gy2 = isl.cy + (rr() * 2 - 1) * isl.ry * 0.94;
        if (L.ellipseDist(isl, gx2, gy2) > 0.95) continue;
        c.strokeStyle = rr() < 0.5 ? 'rgba(30,90,40,0.4)' : 'rgba(190,240,170,0.4)';
        if (isl.kind === 'volcano') c.strokeStyle = 'rgba(255,150,90,0.35)';
        if (isl.kind === 'ruins') c.strokeStyle = 'rgba(200,190,255,0.4)';
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(gx2, gy2); c.lineTo(gx2 - 3, gy2 - 7 - rr() * 4);
        c.moveTo(gx2 + 3, gy2); c.lineTo(gx2 + 4, gy2 - 9 - rr() * 4);
        c.moveTo(gx2 + 6, gy2); c.lineTo(gx2 + 9, gy2 - 6 - rr() * 3);
        c.stroke();
      }
      // Flower meadow drifts.
      for (var mI = 0; mI < 9; mI++) {
        var mx2 = isl.cx + (rr() * 2 - 1) * isl.rx * 0.78;
        var my2 = isl.cy + (rr() * 2 - 1) * isl.ry * 0.78;
        if (L.ellipseDist(isl, mx2, my2) > 0.92) continue;
        var mc = ['#ff8fab', '#ffd166', '#f6f0ff', '#c9b8ff'][Math.floor(rr() * 4)];
        for (var mf = 0; mf < 16; mf++) {
          ellipse(c, mx2 + (rr() - 0.5) * 92, my2 + (rr() - 0.5) * 52,
            2.6 + rr() * 2, 2.6 + rr() * 2, mc);
        }
      }
      // Sand speckle + scattered shells on the beach ring.
      for (var bI = 0; bI < 130; bI++) {
        var ba = rr() * 6.2832, bp = L.shorePoint(isl, ba, 0.99 + rr() * 0.045);
        c.fillStyle = rr() < 0.6 ? 'rgba(160,120,70,0.5)' : 'rgba(255,255,255,0.75)';
        c.fillRect(bp.x, bp.y, 2.6, 2);
      }
      var dock = L.dockPoint(isl);
      var beacon = null;
      L.BEACONS.forEach(function (b) { if (b.island === isl.id) beacon = b; });
      var dest = beacon || { x: isl.cx, y: isl.cy };
      c.strokeStyle = isl.kind === 'volcano' ? 'rgba(30,20,18,0.55)' : 'rgba(240,214,160,0.85)';
      c.lineWidth = 30; c.lineCap = 'round';
      c.beginPath(); c.moveTo(dock.x, dock.y);
      c.quadraticCurveTo((dock.x + dest.x) / 2 + 40, (dock.y + dest.y) / 2 - 30, dest.x, dest.y + 26);
      c.stroke();
      c.strokeStyle = 'rgba(120,90,55,0.35)'; c.lineWidth = 2; c.setLineDash([4, 14]);
      c.beginPath(); c.moveTo(dock.x, dock.y);
      c.quadraticCurveTo((dock.x + dest.x) / 2 + 40, (dock.y + dest.y) / 2 - 30, dest.x, dest.y + 26);
      c.stroke(); c.setLineDash([]);
    });
    // Village plaza: stone circle + fountain.
    ellipse(c, 900, 1850, 150, 108, '#d9c39a');
    ellipse(c, 900, 1850, 132, 94, '#e6d3ab');
    c.strokeStyle = 'rgba(140,110,70,0.5)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(900, 1850, 110, 78, 0, 0, 6.2832); c.stroke();
    c.beginPath(); c.ellipse(900, 1850, 70, 50, 0, 0, 6.2832); c.stroke();
    ellipse(c, 900, 1850, 34, 25, '#7fc9d8');
    ellipse(c, 900, 1850, 26, 18, '#a5e0ec');
    ellipse(c, 900, 1846, 7, 6, '#eafcff');
    // Cinderpeak volcano cone.
    var vol = L.islandById('volcano');
    ellipse(c, 950, 500, 300, 215, '#5a4038');
    ellipse(c, 950, 485, 238, 168, '#6e4a3a');
    ellipse(c, 950, 468, 172, 120, '#7d5540');
    ellipse(c, 950, 450, 108, 74, '#8c5f45');
    ellipse(c, 950, 438, 62, 40, '#3a2622');
    ellipse(c, 950, 438, 46, 28, '#e8542e');
    ellipse(c, 950, 438, 28, 16, '#ffb03a');
    c.strokeStyle = '#ff7b3a'; c.lineWidth = 7; c.lineCap = 'round';
    [[950, 462, 905, 560], [978, 460, 1040, 575], [925, 455, 845, 520]].forEach(function (seg) {
      c.beginPath(); c.moveTo(seg[0], seg[1]);
      c.quadraticCurveTo((seg[0] + seg[2]) / 2 + 18, (seg[1] + seg[3]) / 2, seg[2], seg[3]); c.stroke();
    });
    LAVA.forEach(function (lv) {
      ellipse(c, lv[0], lv[1], lv[2], lv[2] * 0.68, '#c23c1e');
      ellipse(c, lv[0], lv[1], lv[2] * 0.72, lv[2] * 0.48, '#f06a2e');
      ellipse(c, lv[0] - 6, lv[1] - 4, lv[2] * 0.4, lv[2] * 0.26, '#ffb03a');
    });
    // Tideglass lagoon + coral shallows.
    ellipse(c, 1880, 1420, 150, 96, 'rgba(94,220,205,0.75)');
    ellipse(c, 1880, 1420, 118, 72, 'rgba(140,235,225,0.85)');
    var rc = L.mulberry32(555);
    for (var cI = 0; cI < 26; cI++) {
      var ca = rc() * 6.28, cd = 0.55 + rc() * 0.4;
      ellipse(c, 1880 + Math.cos(ca) * 150 * cd, 1420 + Math.sin(ca) * 96 * cd, 6 + rc() * 9, 4 + rc() * 6,
        ['#ff8fab', '#ff7b54', '#c9b8ff'][cI % 3]);
    }
    // Nocturne star pools.
    [[2520, 1760], [2920, 1780], [2720, 2060]].forEach(function (p) {
      ellipse(c, p[0], p[1], 74, 46, '#3a3a78');
      ellipse(c, p[0], p[1], 58, 35, '#4a4a96');
      for (var sJ = 0; sJ < 14; sJ++) ellipse(c, p[0] + (rc() - 0.5) * 90, p[1] + (rc() - 0.5) * 52, 2, 2, '#fff6c9');
    });
    // Mistral terraces.
    for (var tI = 0; tI < 4; tI++) {
      c.strokeStyle = 'rgba(255,250,230,' + (0.5 - tI * 0.08) + ')';
      c.lineWidth = 13;
      c.beginPath();
      c.ellipse(1800, 2180, 300 - tI * 58, 185 - tI * 36, 0, Math.PI * 0.08, Math.PI * 0.92);
      c.stroke();
    }
    // Mangrove mud flats.
    ellipse(c, 2720, 650, 300, 200, 'rgba(40,90,60,0.35)');
    ellipse(c, 2560, 780, 170, 100, 'rgba(94,200,190,0.35)');
    // Docks: planks from shore into the water + posts + crates.
    L.ISLANDS.forEach(function (isl) {
      var d0 = L.shorePoint(isl, isl.dockAngle, 0.94);
      var d1 = L.shorePoint(isl, isl.dockAngle, 1.16);
      var px = Math.cos(isl.dockAngle + Math.PI / 2), py = Math.sin(isl.dockAngle + Math.PI / 2);
      c.fillStyle = '#9a6f45';
      c.beginPath();
      c.moveTo(d0.x + px * 17, d0.y + py * 17); c.lineTo(d1.x + px * 17, d1.y + py * 17);
      c.lineTo(d1.x - px * 17, d1.y - py * 17); c.lineTo(d0.x - px * 17, d0.y - py * 17);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(80,55,30,0.65)'; c.lineWidth = 2;
      for (var pI = 0; pI <= 7; pI++) {
        var f = pI / 7, mx = d0.x + (d1.x - d0.x) * f, my = d0.y + (d1.y - d0.y) * f;
        c.beginPath(); c.moveTo(mx + px * 17, my + py * 17); c.lineTo(mx - px * 17, my - py * 17); c.stroke();
      }
      [0.15, 0.55, 0.95].forEach(function (f) {
        var mx = d0.x + (d1.x - d0.x) * f, my = d0.y + (d1.y - d0.y) * f;
        ellipse(c, mx + px * 19, my + py * 19, 5, 5, '#6d4a2f');
        ellipse(c, mx - px * 19, my - py * 19, 5, 5, '#6d4a2f');
      });
      c.fillStyle = '#b08552'; c.fillRect(d0.x + px * 26 - 11, d0.y + py * 26 - 11, 22, 22);
      c.strokeStyle = '#7d5a36'; c.strokeRect(d0.x + px * 26 - 11, d0.y + py * 26 - 11, 22, 22);
      c.fillStyle = '#c49a63'; c.fillRect(d0.x + px * 26 - 4, d0.y + py * 26 - 24, 17, 17);
    });
    rocks.forEach(function (rk) {
      ellipse(c, rk.x + 4, rk.y + 5, 17 * rk.s, 8 * rk.s, 'rgba(20,50,70,0.30)');
      ellipse(c, rk.x, rk.y, 16 * rk.s, 12 * rk.s, '#8d99a6');
      ellipse(c, rk.x - 5 * rk.s, rk.y - 5 * rk.s, 9 * rk.s, 6 * rk.s, '#aeb9c4');
    });
    flowers.forEach(function (f) {
      ellipse(c, f.x, f.y, 4, 4, f.c);
      ellipse(c, f.x + 7, f.y + 3, 3, 3, f.c);
      ellipse(c, f.x - 6, f.y + 4, 3, 3, '#ffffff');
    });
    HOUSES.slice().sort(function (a, b) { return a[1] - b[1]; })
      .forEach(function (h) { drawHouse(c, h[0], h[1], h[2], h[3], h[4]); });
    STALLS.forEach(function (s) { drawStall(c, s[0], s[1], s[2]); });
    // Village dressing: fences, barrels, laundry lines, garden rows.
    c.strokeStyle = '#8a623d'; c.lineCap = 'round';
    [[640, 1990, 760, 1990], [1040, 1990, 1160, 1990], [640, 1760, 700, 1760]].forEach(function (f) {
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(f[0], f[1] - 12); c.lineTo(f[2], f[3] - 12); c.stroke();
      c.beginPath(); c.moveTo(f[0], f[1] - 4); c.lineTo(f[2], f[3] - 4); c.stroke();
      for (var fx2 = f[0]; fx2 <= f[2]; fx2 += 24) {
        c.fillStyle = '#a87c4f'; c.fillRect(fx2 - 2.5, f[1] - 18, 5, 20);
      }
    });
    [[1010, 1760], [1032, 1772], [745, 1905], [1180, 1880], [660, 2020]].forEach(function (bp2) {
      ellipse(c, bp2[0], bp2[1] + 8, 13, 5, 'rgba(40,30,20,0.25)');
      c.fillStyle = '#9a6f45'; c.fillRect(bp2[0] - 10, bp2[1] - 16, 20, 24);
      c.strokeStyle = '#6d4525'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(bp2[0] - 10, bp2[1] - 8); c.lineTo(bp2[0] + 10, bp2[1] - 8); c.stroke();
      c.beginPath(); c.moveTo(bp2[0] - 10, bp2[1] + 2); c.lineTo(bp2[0] + 10, bp2[1] + 2); c.stroke();
      ellipse(c, bp2[0], bp2[1] - 16, 10, 4, '#b08552');
    });
    // Laundry strung between two village houses.
    c.strokeStyle = 'rgba(90,70,50,0.8)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(745, 1662); c.quadraticCurveTo(890, 1705, 1040, 1652); c.stroke();
    ['#ff8fab', '#fff6e0', '#7fd8e8', '#ffd166', '#c9b8ff', '#fff6e0'].forEach(function (lc, li2) {
      var lx2 = 790 + li2 * 42, ly2 = 1682 + Math.sin(li2 * 0.9) * 7;
      c.fillStyle = lc; c.fillRect(lx2, ly2, 26, 30);
      c.fillStyle = 'rgba(0,0,0,0.10)'; c.fillRect(lx2, ly2 + 22, 26, 8);
    });
    // Garden rows by the south houses.
    for (var gr = 0; gr < 4; gr++) {
      c.fillStyle = gr % 2 ? '#5a4632' : '#6d5540';
      c.fillRect(820, 2090 + gr * 17, 170, 11);
      for (var gp = 0; gp < 9; gp++) {
        ellipse(c, 832 + gp * 19, 2094 + gr * 17, 5, 4, gr % 2 ? '#7cc46a' : '#ffb03a');
      }
    }
    trees.forEach(function (t) { drawTree(c, t); });
  })();

  // --------------------------------------------------------- draw: world
  function toScreen(x, y) {
    return { x: (x - camera.x) * camera.zoom + W / 2,
             y: (y - camera.y) * camera.zoom + H / 2 };
  }
  function onScreen(x, y, m) {
    var s = toScreen(x, y);
    return s.x > -m && s.x < W + m && s.y > -m && s.y < H + m;
  }
  // One sun for the whole world: shadows lean away from it, long at
  function sunShadow() {
    var elev = L.sunElevation(state.dayT);
    var az = state.dayT * Math.PI * 2; // sun travels east -> west
    var len = elev > 0 ? 4 + (1 - elev) * 15 : 5;
    return { x: -Math.cos(az) * len, y: 4 + Math.abs(Math.sin(az)) * len * 0.35,
             alpha: elev > 0 ? 0.3 : 0.18 };
  }
  function drawBoatShape(x, y, angle, sailColour, withSailor, hasCargo) {
    var s = toScreen(x, y);
    var bobY = Math.sin(state.time * 1.9 + x * 0.013) * 2.4;
    ctx.save(); ctx.translate(s.x, s.y + bobY + 16); ctx.scale(1.18, -0.62);
    ctx.globalAlpha = 0.16 + L.darkness(state.dayT) * 0.14;
    ctx.fillStyle = sailColour;
    ctx.beginPath();
    ctx.moveTo(2, -56); ctx.quadraticCurveTo(30, -34, 26, -8); ctx.lineTo(2, -8);
    ctx.closePath(); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1;
    var shd = sunShadow();
    ctx.save(); ctx.translate(s.x, s.y + bobY); ctx.scale(1.18, 1.18);
    ctx.fillStyle = 'rgba(10,50,70,' + shd.alpha + ')';
    ctx.beginPath(); ctx.ellipse(4 + shd.x, 12 + shd.y * 0.4, 44, 15, 0, 0, 6.2832); ctx.fill();
    ctx.rotate(angle);
    // Hull.
    ctx.fillStyle = '#8a5a36';
    ctx.beginPath();
    ctx.moveTo(42, 0); ctx.quadraticCurveTo(18, 17, -30, 14);
    ctx.quadraticCurveTo(-42, 8, -42, 0); ctx.quadraticCurveTo(-42, -8, -30, -14);
    ctx.quadraticCurveTo(18, -17, 42, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a87448';
    ctx.beginPath();
    ctx.moveTo(36, 0); ctx.quadraticCurveTo(14, 12, -28, 10);
    ctx.quadraticCurveTo(-36, 5, -36, 0); ctx.quadraticCurveTo(-36, -5, -28, -10);
    ctx.quadraticCurveTo(14, -12, 36, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6d4525'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(42, 0); ctx.quadraticCurveTo(18, 17, -30, 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(42, 0); ctx.quadraticCurveTo(18, -17, -30, -14); ctx.stroke();
    // Benches + cargo.
    ctx.fillStyle = '#7d5736'; ctx.fillRect(-24, -10, 7, 20); ctx.fillRect(8, -10, 7, 20);
    ellipse(ctx, -32, 0, 7, 6, '#c49a63');
    if (hasCargo) { // the delivery crate rides on deck, visible cargo
      ctx.fillStyle = '#c49a63'; ctx.fillRect(-30, -11, 19, 22);
      ctx.strokeStyle = '#7d5a36'; ctx.lineWidth = 2;
      ctx.strokeRect(-30, -11, 19, 22);
      ctx.beginPath();
      ctx.moveTo(-30, -11); ctx.lineTo(-11, 11);
      ctx.moveTo(-11, -11); ctx.lineTo(-30, 11); ctx.stroke();
    }
    // Mast and sail (drawn upright in screen space for readability).
    ctx.restore();
    ctx.save(); ctx.translate(s.x, s.y + bobY); ctx.scale(1.18, 1.18);
    ctx.strokeStyle = '#6d4525'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -58); ctx.stroke();
    var billow = Math.sin(state.time * 1.7 + x * 0.01) * 5;
    ctx.fillStyle = sailColour;
    ctx.beginPath();
    ctx.moveTo(2, -56);
    ctx.quadraticCurveTo(30 + billow, -34, 26, -8);
    ctx.lineTo(2, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(217,79,79,0.85)';
    ctx.beginPath();
    ctx.moveTo(2, -56); ctx.quadraticCurveTo(18 + billow * 0.6, -42, 16, -30);
    ctx.lineTo(2, -30); ctx.closePath(); ctx.fill();
    // Golden star emblem on the sail + fluttering pennant.
    drawStar(13 + billow * 0.4, -22, 7.5, 3.2, '#e8a13a', '#a86e10');
    var flut = Math.sin(state.time * 7 + x * 0.02) * 3;
    ctx.fillStyle = '#d94f4f';
    ctx.beginPath();
    ctx.moveTo(0, -58); ctx.quadraticCurveTo(13, -56 + flut, 24, -51 + flut);
    ctx.quadraticCurveTo(12, -49, 0, -48); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(109,69,37,0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(38, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(-38, 2); ctx.stroke();
    // Lantern on the stern.
    ellipse(ctx, -36, -6, 5, 6, '#ffd166');
    ctx.strokeStyle = '#6d4525'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-36, -16); ctx.lineTo(-36, -11); ctx.stroke();
    if (withSailor) drawPersonAt(-8, 2, { c: '#14707d', hat: '#e8c95a', scarf: '#d94f4f' }, 1, 0, false, true);
    ctx.restore();
  }
  function drawPersonAt(x, y, look, dir, walk, moving, seated) {
    var bob = moving ? Math.abs(Math.sin(walk)) * 3 : Math.sin(state.time * 2 + x * 0.05) * 0.8;
    ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3);
    var psh = sunShadow();
    ctx.fillStyle = 'rgba(30,40,30,' + psh.alpha + ')';
    ctx.beginPath();
    ctx.ellipse(2 + psh.x * 0.8, 16 + psh.y * 0.3, 15 + Math.abs(psh.x) * 0.5, 6, 0, 0, 6.2832);
    ctx.fill();
    if (!seated) {
      var step = moving ? Math.sin(walk) * 8 : 0;
      ctx.strokeStyle = '#4a3a5e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-3, 4 - bob); ctx.lineTo(-3 + step, 15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, 4 - bob); ctx.lineTo(4 - step, 15); ctx.stroke();
    }
    // Tunic body.
    ctx.fillStyle = look.c;
    ctx.beginPath();
    ctx.moveTo(-10, 8 - bob); ctx.quadraticCurveTo(-11, -12 - bob, 0, -14 - bob);
    ctx.quadraticCurveTo(11, -12 - bob, 10, 8 - bob);
    ctx.quadraticCurveTo(0, 12 - bob, -10, 8 - bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.fillRect(-10, -2 - bob, 20, 4);
    if (look.scarf) {
      ctx.fillStyle = look.scarf;
      ctx.beginPath();
      ctx.moveTo(-7, -13 - bob); ctx.lineTo(7, -13 - bob); ctx.lineTo(3, -4 - bob); ctx.lineTo(-3, -4 - bob);
      ctx.closePath(); ctx.fill();
      var flutter = Math.sin(state.time * 6 + x * 0.1) * 3;
      ctx.beginPath();
      ctx.moveTo(-dir * 6, -12 - bob);
      ctx.quadraticCurveTo(-dir * 18, -10 - bob + flutter, -dir * 22, -2 - bob + flutter);
      ctx.lineTo(-dir * 8, -4 - bob); ctx.closePath(); ctx.fill();
    }
    // Arms; front arm holds a lantern for the player look.
    ctx.strokeStyle = look.c; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    var swing = moving ? Math.sin(walk) * 6 : 0;
    ctx.beginPath(); ctx.moveTo(-8, -9 - bob); ctx.lineTo(-13, 2 - bob + swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -9 - bob); ctx.lineTo(14, 1 - bob - swing); ctx.stroke();
    if (look.lantern) {
      ctx.strokeStyle = '#6d4525'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(14, 1 - bob - swing); ctx.lineTo(17, 7 - bob); ctx.stroke();
      ellipse(ctx, 17, 12 - bob, 6, 7, '#ffd166');
      ellipse(ctx, 17, 12 - bob, 3, 4, '#fff3c4');
      ctx.strokeStyle = '#8a623d'; ctx.lineWidth = 1.6;
      ctx.strokeRect(11.5, 5.5 - bob, 11, 13);
    }
    // Belt + pouch.
    ctx.fillStyle = '#5a4030'; ctx.fillRect(-9, 2 - bob, 18, 4);
    ellipse(ctx, 8, 7 - bob, 4, 4.6, '#c49a63');
    // Head and hat.
    ellipse(ctx, 0, -21 - bob, 8.5, 9, '#e8b48c');
    ellipse(ctx, -5.5, -18 - bob, 2.6, 1.8, 'rgba(255,140,140,0.55)');
    ellipse(ctx, 6.5, -18 - bob, 2.6, 1.8, 'rgba(255,140,140,0.55)');
    ctx.fillStyle = look.hat;
    ctx.beginPath(); ctx.ellipse(0, -27 - bob, 14, 4.5, 0, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -30 - bob, 8, 6, 0, Math.PI, 6.2832); ctx.fill();
    ctx.fillStyle = '#3a2a20';
    ellipse(ctx, dir * 3.5 - 3, -21 - bob, 1.4, 1.9, '#3a2a20');
    ellipse(ctx, dir * 3.5 + 3.4, -21 - bob, 1.4, 1.9, '#3a2a20');
    ctx.strokeStyle = '#a86a4a'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(dir * 1.5, -16.5 - bob, 3, 0.25, Math.PI - 0.6); ctx.stroke();
    // Hair tuft under the hat brim.
    ctx.fillStyle = look.hair || '#5a3a26';
    ctx.beginPath(); ctx.ellipse(-dir * 6, -25 - bob, 4, 6, dir * 0.4, 0, 6.2832); ctx.fill();
    ctx.restore();
  }
  function drawBeacon(b) {
    var s = toScreen(b.x, b.y);
    var lit = !!state.lit[b.id];
    var pulse = 0.75 + Math.sin(state.time * 2.4 + b.x * 0.01) * 0.25;
    ctx.save(); ctx.translate(s.x, s.y);
    var bsh = sunShadow();
    ctx.fillStyle = 'rgba(30,35,45,' + bsh.alpha + ')';
    ctx.beginPath();
    ctx.ellipse(8 + bsh.x * 1.6, 16 + bsh.y * 0.4, 52 + Math.abs(bsh.x), 16, 0, 0, 6.2832);
    ctx.fill();
    // Stone platform.
    ellipse(ctx, 0, 12, 46, 17, '#9aa3ad');
    ellipse(ctx, 0, 8, 40, 14, '#b6bfc9');
    var crystal = lit ? '#ffd166' : '#7d8aa0';
    if (b.kind === 'lighthouse') {
      // Striped tower.
      for (var i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#e8542e' : '#f6ead0';
        var wTop = 17 - i * 1.6, wBot = 19 - i * 1.6, yTop = -118 + i * 24;
        ctx.beginPath();
        ctx.moveTo(-wTop, yTop); ctx.lineTo(wTop, yTop);
        ctx.lineTo(wBot, yTop + 24); ctx.lineTo(-wBot, yTop + 24);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#33526e'; ctx.fillRect(-16, -132, 32, 15);
      ellipse(ctx, 0, -124, 9, 8, crystal);
      ctx.fillStyle = '#24384c';
      ctx.beginPath(); ctx.moveTo(-20, -132); ctx.lineTo(0, -150); ctx.lineTo(20, -132); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3a2a'; ctx.fillRect(-6, -22, 12, 24);
      if (lit) { // rotating beam
        var ba = state.time * 0.55;
        ctx.save(); ctx.translate(0, -124); ctx.rotate(ba);
        var grad = ctx.createLinearGradient(0, 0, 330, 0);
        grad.addColorStop(0, 'rgba(255,225,150,0.55)'); grad.addColorStop(1, 'rgba(255,225,150,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(330, -34); ctx.lineTo(330, 34); ctx.closePath(); ctx.fill();
        ctx.rotate(Math.PI);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(330, -34); ctx.lineTo(330, 34); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else if (b.kind === 'lantern') {
      ctx.fillStyle = '#6d4a2f'; ctx.fillRect(-5, -64, 10, 72);
      ctx.fillStyle = '#8a623d'; ctx.fillRect(-30, -70, 60, 8);
      [-24, 0, 24].forEach(function (ox, idx) {
        var big = idx === 1;
        ctx.strokeStyle = '#6d4525'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ox, -62); ctx.lineTo(ox, -54); ctx.stroke();
        ellipse(ctx, ox, big ? -38 : -42, big ? 15 : 10, big ? 17 : 12, lit ? '#ffd166' : '#a8b4c4');
        ellipse(ctx, ox, big ? -38 : -42, big ? 8 : 5, big ? 10 : 7, lit ? '#fff3c4' : '#c4cedd');
        ctx.strokeStyle = '#7d3a2e'; ctx.lineWidth = 2.4;
        ctx.strokeRect(ox - (big ? 15 : 10), (big ? -55 : -54), big ? 30 : 20, big ? 34 : 24);
        ctx.fillStyle = '#b5533c';
        ctx.beginPath();
        ctx.moveTo(ox - (big ? 19 : 13), big ? -55 : -54);
        ctx.lineTo(ox, big ? -68 : -64);
        ctx.lineTo(ox + (big ? 19 : 13), big ? -55 : -54);
        ctx.closePath(); ctx.fill();
      });
    } else if (b.kind === 'tower') {
      ctx.strokeStyle = '#4a3a2a'; ctx.lineCap = 'round';
      for (var ri = -3; ri <= 3; ri++) {
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(0, -30);
        ctx.quadraticCurveTo(ri * 22, 2, ri * 30, 16); ctx.stroke();
      }
      ctx.fillStyle = '#5a4632';
      ctx.beginPath();
      ctx.moveTo(-17, 10); ctx.quadraticCurveTo(-11, -70, -6, -104);
      ctx.lineTo(8, -104); ctx.quadraticCurveTo(13, -60, 18, 10);
      ctx.closePath(); ctx.fill();
      ellipse(ctx, 0, -128, 86, 46, '#1f7a45');
      ellipse(ctx, -48, -108, 52, 34, '#2f9d5c');
      ellipse(ctx, 50, -110, 50, 32, '#35a862');
      ellipse(ctx, -14, -148, 42, 24, 'rgba(255,255,255,0.16)');
      for (var li = 0; li < 7; li++) {
        var lx = -66 + li * 22, ly = -96 + Math.sin(li * 2.1) * 12;
        ctx.strokeStyle = 'rgba(60,45,30,0.8)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(lx, ly - 16); ctx.lineTo(lx, ly - 6); ctx.stroke();
        ellipse(ctx, lx, ly, 6, 7, lit ? '#ffd166' : '#a8b4c4');
      }
      ellipse(ctx, 0, -52, 13, 16, crystal);
      ellipse(ctx, 0, -52, 7, 9, lit ? '#fff3c4' : '#c4cedd');
    } else if (b.kind === 'ruins') {
      // First Lantern: broken pillar ring + tall spire.
      [-52, -34, 36, 54].forEach(function (ox, idx) {
        var ph = [58, 92, 78, 48][idx];
        ctx.fillStyle = '#8d84b8'; ctx.fillRect(ox - 8, 10 - ph, 16, ph);
        ctx.fillStyle = '#a79fd0'; ctx.fillRect(ox - 10, 6 - ph, 20, 8);
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(ox + 2, 10 - ph, 6, ph);
      });
      ctx.fillStyle = '#6d639e';
      ctx.beginPath(); ctx.moveTo(-13, 10); ctx.lineTo(-7, -96); ctx.lineTo(7, -96); ctx.lineTo(13, 10); ctx.closePath(); ctx.fill();
      ellipse(ctx, 0, -112, 16, 20, crystal);
      ellipse(ctx, 0, -112, 9, 12, lit ? '#fff3c4' : '#c4cedd');
      ctx.strokeStyle = '#4a3a7d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-18, -96); ctx.lineTo(0, -140); ctx.lineTo(18, -96); ctx.stroke();
      if (lit) {
        var ba2 = -state.time * 0.4;
        ctx.save(); ctx.translate(0, -112); ctx.rotate(ba2);
        var grad2 = ctx.createLinearGradient(0, 0, 300, 0);
        grad2.addColorStop(0, 'rgba(255,225,150,0.5)'); grad2.addColorStop(1, 'rgba(255,225,150,0)');
        ctx.fillStyle = grad2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(300, -30); ctx.lineTo(300, 30); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else {
      // Shrine (Drowned Gate arch / Ashen brazier).
      var stone = b.id === 'volcano' ? '#4a3436' : '#7d94a8';
      var stone2 = b.id === 'volcano' ? '#63464a' : '#9db4c6';
      [-34, 34].forEach(function (ox) {
        ctx.fillStyle = stone; ctx.fillRect(ox - 10, -78, 20, 88);
        ctx.fillStyle = stone2; ctx.fillRect(ox - 13, -86, 26, 10);
        ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(ox + 3, -78, 7, 88);
      });
      ctx.fillStyle = stone2; ctx.fillRect(-48, -100, 96, 16);
      ctx.fillStyle = stone; ctx.fillRect(-48, -88, 96, 5);
      if (b.id === 'volcano') {
        ellipse(ctx, 0, -34, 22, 12, '#3a2622');
        var flame = 1 + Math.sin(state.time * 9) * 0.14;
        ellipse(ctx, 0, -52 * flame, 13, 22 * flame, lit ? '#f06a2e' : '#6e5a52');
        ellipse(ctx, 0, -48 * flame, 8, 15 * flame, lit ? '#ffb03a' : '#8a766c');
        ellipse(ctx, 0, -42 * flame, 4, 8 * flame, lit ? '#fff3c4' : '#a89288');
      } else {
        ellipse(ctx, 0, -58, 15, 19, crystal);
        ellipse(ctx, 0, -58, 8, 11, lit ? '#fff3c4' : '#c4cedd');
        ctx.strokeStyle = 'rgba(94,220,205,0.8)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, -58, 27 + Math.sin(state.time * 2) * 3, 0, 6.2832); ctx.stroke();
      }
    }
    ctx.restore();
    // Name label when close, or for the current objective.
    var obj = L.objectiveFor(state.stage);
    var isObjective = obj.beaconId === b.id && state.stage < 8;
    if (L.dist(player.x, player.y, b.x, b.y) < 340 || isObjective) {
      queueLabel(s.x, s.y - (b.kind === 'lighthouse' ? 168 : 158),
        b.name + (lit ? '  ✦' : ''), lit ? '#ffe9a8' : '#dfe9f2', isObjective ? 50 : 30);
    }
    if (lit) {
      glowAt(s.x, s.y - 70, 140 * pulse, 'rgba(255,205,90,0.24)');
      // Vertical pillar of light, visible across the strait.
      var pillar = ctx.createLinearGradient(0, s.y - 330, 0, s.y - 40);
      pillar.addColorStop(0, 'rgba(255,220,140,0)');
      pillar.addColorStop(1, 'rgba(255,220,140,' + (0.20 + 0.1 * pulse) + ')');
      ctx.fillStyle = pillar;
      ctx.beginPath();
      ctx.moveTo(s.x - 7, s.y - 46); ctx.lineTo(s.x - 22, s.y - 330);
      ctx.lineTo(s.x + 22, s.y - 330); ctx.lineTo(s.x + 7, s.y - 46);
      ctx.closePath(); ctx.fill();
      // Orbiting sparkles.
      for (var oi = 0; oi < 5; oi++) {
        var oa = state.time * 1.4 + oi * 1.257;
        ellipse(ctx, s.x + Math.cos(oa) * 34, s.y - 78 + Math.sin(oa * 1.7) * 26,
          2.6, 2.6, 'rgba(255,240,190,0.9)');
      }
    } else {
      // A dark beacon smoulders: a thin smoke column readable from
      var wnd2 = L.windAt(state.time);
      for (var pi = 0; pi < 6; pi++) {
        var pt = (state.time * 0.14 + pi / 6 + b.x * 0.001) % 1;
        ctx.globalAlpha = 0.34 * (1 - pt);
        ellipse(ctx, s.x + wnd2.x * pt * 130 + Math.sin(pt * 9 + b.y) * 7,
          s.y - 92 - pt * 215, 9 + pt * 24, (9 + pt * 24) * 0.66, '#5a6675');
      }
      ctx.globalAlpha = 1;
    }
  }
  // Typography: one display serif for titles, one clean UI sans for
  var FONT_DISPLAY = 'Georgia, "Iowan Old Style", "Times New Roman", serif';
  var FONT_UI = 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  function font(weight, size, family) {
    return weight + ' ' + size + 'px ' + (family || FONT_UI);
  }
  var labelQueue = [];
  function queueLabel(x, y, text, colour, prio, small) {
    labelQueue.push({ x: x, y: y, text: text, colour: colour, prio: prio, small: !!small });
  }
  function drawLabelPill(x, y, text, colour, small) {
    ctx.font = font(600, small ? 12.5 : 13.5);
    var w = ctx.measureText(text).width + 20, h = small ? 22 : 25;
    x = L.clamp(x, w / 2 + 6, W - w / 2 - 6);
    y = L.clamp(y, h / 2 + 6, H - h / 2 - 6);
    ctx.fillStyle = 'rgba(8,32,48,0.88)';
    roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,130,0.60)'; ctx.lineWidth = 1.3;
    roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.stroke();
    ctx.fillStyle = colour; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.textBaseline = 'alphabetic';
    return { x: x - w / 2, y: y - h / 2, w: w, h: h };
  }
  function labelPill(x, y, text, colour) { drawLabelPill(x, y, text, colour, false); }
  function flushLabels() {
    var items = labelQueue; labelQueue = [];
    items.sort(function (a, b) { return b.prio - a.prio; });
    // HUD panels are keep-out zones: a world label never hides under
    var kept = [
      { x: 8, y: 8, w: 400, h: 216 },
      { x: W / 2 - 168, y: 8, w: 336, h: 52 },
      { x: W - 266, y: 8, w: 258, h: 216 }
    ];
    items.forEach(function (it) {
      ctx.font = font(600, it.small ? 12.5 : 13.5);
      var w = ctx.measureText(it.text).width + 20, h = it.small ? 22 : 25;
      var cx = L.clamp(it.x, w / 2 + 6, W - w / 2 - 6);
      var cy = L.clamp(it.y, h / 2 + 6, H - h / 2 - 6);
      var rect = { x: cx - w / 2 - 3, y: cy - h / 2 - 3, w: w + 6, h: h + 6 };
      var clash = kept.some(function (k) {
        return rect.x < k.x + k.w && rect.x + rect.w > k.x &&
               rect.y < k.y + k.h && rect.y + rect.h > k.y;
      });
      if (clash) return;
      kept.push(rect);
      drawLabelPill(it.x, it.y, it.text, it.colour, it.small);
    });
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function glowAt(x, y, r, colour) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour); g.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }
  function drawRoute() {
    if (state.stage >= 8) return;
    var pts = L.routeWaypoints(player.x, player.y, state.stage, !!player.inBoat, true);
    // Golden dotted route, animated toward the objective.
    var offset = (state.time * 46) % 38;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      var len = L.dist(a.x, a.y, b.x, b.y);
      if (len < 1) continue;
      var ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
      for (var d = offset; d < len; d += 38) {
        var x = a.x + ux * d, y = a.y + uy * d;
        if (!onScreen(x, y, 30)) continue;
        var s = toScreen(x, y);
        var fade = 0.55 + 0.45 * Math.sin(state.time * 3 - d * 0.02);
        ctx.fillStyle = 'rgba(120,70,10,' + (0.45 * fade) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y + 2, 7.6, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(255,205,80,' + (0.95 * fade) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y, 6.4, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(255,248,220,' + fade + ')';
        ctx.beginPath(); ctx.arc(s.x - 1.5, s.y - 1.5, 2.2, 0, 6.2832); ctx.fill();
      }
    }
    // Pulsing objective star.
    var obj = L.objectiveFor(state.stage);
    var os = toScreen(obj.x, obj.y);
    if (os.x > -60 && os.x < W + 60 && os.y > -60 && os.y < H + 60) {
      var bobY = Math.sin(state.time * 2.6) * 5;
      ctx.save(); ctx.translate(os.x, os.y - 118 + bobY);
      ctx.fillStyle = 'rgba(255,205,80,0.30)';
      ctx.beginPath(); ctx.arc(0, 0, 26 + Math.sin(state.time * 3) * 4, 0, 6.2832); ctx.fill();
      drawStar(0, 0, 15, 6.5, '#ffd166', '#a86e10');
      ctx.restore();
    } else if (state.mode === 'play') {
      // Edge arrow pointing to the objective.
      var ang = Math.atan2(os.y - H / 2, os.x - W / 2);
      var ex = W / 2 + Math.cos(ang) * (Math.min(W, H) / 2 - 70);
      var ey = H / 2 + Math.sin(ang) * (Math.min(W, H) / 2 - 70);
      ex = L.clamp(ex, 110, W - 110);
      ey = L.clamp(ey, 210, H - 150);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
      ctx.fillStyle = 'rgba(8,32,48,0.85)';
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2.5, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
      var metres = Math.round(L.dist(player.x, player.y, obj.x, obj.y) / 10);
      // Label sits a clear gap below the arrow disc, never under it.
      queueLabel(ex, ey + 46, obj.label + ' · ' + metres + 'm', '#ffe9a8', 60);
    }
  }
  function drawStar(x, y, rOut, rIn, fill, stroke) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 ? rIn : rOut, a = i / 10 * 6.2832 - Math.PI / 2;
      var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = 1.8; ctx.stroke();
  }
  function drawCurrents() {
    L.CURRENTS.forEach(function (cur) {
      var dx = cur.x2 - cur.x1, dy = cur.y2 - cur.y1;
      var len = Math.sqrt(dx * dx + dy * dy), ux = dx / len, uy = dy / len;
      var px = -uy, py = ux;
      var flow = (state.time * 55) % 64;
      for (var d = flow - 64; d < len; d += 64) {
        [-0.45, 0, 0.45].forEach(function (lane) {
          var wx = cur.x1 + ux * d + px * cur.width * lane;
          var wy = cur.y1 + uy * d + py * cur.width * lane;
          if (L.nearestIsland(wx, wy).dist < 1.04 || !onScreen(wx, wy, 40)) return;
          var s = toScreen(wx, wy);
          var fade = lane === 0 ? 0.58 : 0.32;
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(uy, ux));
          ctx.strokeStyle = 'rgba(190,240,250,' + fade + ')';
          ctx.lineWidth = lane === 0 ? 3.4 : 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(-11, -9); ctx.lineTo(4, 0); ctx.lineTo(-11, 9);
          ctx.stroke(); ctx.restore();
        });
      }
    });
  }
  function drawWaterGlitter() {
    var sun = L.sunElevation(state.dayT);
    var warm = Math.abs(sun) < 0.45; // golden hour / dusk
    var col = warm ? '255,190,90' : (sun < 0 ? '210,228,255' : '255,246,216');
    var bandX = W * (state.dayT < 0.5 ? 0.7 : 0.34);
    var r = L.mulberry32(777);
    for (var i = 0; i < 90; i++) {
      var gx = bandX + (r() - 0.5) * 300, gy = r() * H;
      var wp = screenToWorld(gx, gy);
      if (L.nearestIsland(wp.x, wp.y).dist < 1.08) continue;
      var tw = Math.sin(state.time * 3 + i * 1.7);
      if (tw < 0.1) continue;
      ctx.strokeStyle = 'rgba(' + col + ',' + (0.16 + tw * 0.3) + ')';
      ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      var gl = 7 + r() * 15;
      ctx.beginPath(); ctx.moveTo(gx - gl, gy); ctx.lineTo(gx + gl, gy); ctx.stroke();
    }
  }
  // Cargo crates stacked by every dock; the destination stack glows.
  function drawCargoCrates() {
    L.ISLANDS.forEach(function (isl) {
      var cp = L.cargoPoint(isl);
      if (!onScreen(cp.x, cp.y, 90)) return;
      var s = toScreen(cp.x, cp.y);
      var isDest = state.cargo && state.cargo.to === isl.id;
      var offer = state.cargo ? null : L.cargoOffer(isl.id, state.deliveries);
      if (isDest) glowAt(s.x, s.y - 12, 62, 'rgba(255,205,90,0.4)');
      ctx.fillStyle = 'rgba(40,30,20,0.28)';
      ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 14, 30, 9, 0, 0, 6.2832); ctx.fill();
      [[-17, -8, 26], [4, -8, 26], [-7, -30, 24]].forEach(function (bx, bi) {
        ctx.fillStyle = bi === 2 ? '#c49a63' : '#b08552';
        ctx.fillRect(s.x + bx[0], s.y + bx[1], bx[2], bx[2] - 4);
        ctx.strokeStyle = '#7d5a36'; ctx.lineWidth = 2;
        ctx.strokeRect(s.x + bx[0], s.y + bx[1], bx[2], bx[2] - 4);
        ctx.beginPath();
        ctx.moveTo(s.x + bx[0], s.y + bx[1]);
        ctx.lineTo(s.x + bx[0] + bx[2], s.y + bx[1] + bx[2] - 4);
        ctx.moveTo(s.x + bx[0] + bx[2], s.y + bx[1]);
        ctx.lineTo(s.x + bx[0], s.y + bx[1] + bx[2] - 4);
        ctx.stroke();
      });
      if (isDest) {
        queueLabel(s.x, s.y - 58, 'Deliver: ' + state.cargo.goods, '#ffe9a8', 44);
      } else if (offer && L.dist(player.x, player.y, cp.x, cp.y) < 260) {
        queueLabel(s.x, s.y - 58,
          offer.goods + ' → ' + L.islandById(offer.to).name.split(' · ')[0], '#fff3d6', 26, true);
      }
    });
  }
  function drawWindmill() {
    var s = toScreen(1800, 2105);
    if (!onScreen(1800, 2105, 220)) return;
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(40,35,25,0.28)';
    ctx.beginPath(); ctx.ellipse(8, 14, 46, 14, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#f6ead0';
    ctx.beginPath(); ctx.moveTo(-26, 12); ctx.lineTo(-16, -86); ctx.lineTo(16, -86); ctx.lineTo(26, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.beginPath(); ctx.moveTo(0, -86); ctx.lineTo(16, -86); ctx.lineTo(26, 12); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5533c';
    ctx.beginPath(); ctx.moveTo(-22, -86); ctx.lineTo(0, -112); ctx.lineTo(22, -86); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d4a2f'; ctx.fillRect(-7, -16, 14, 28);
    ellipse(ctx, 0, -58, 7, 8, '#ffe9a8');
    // Turning sails.
    ctx.save(); ctx.translate(0, -92); ctx.rotate(state.time * 0.5);
    for (var i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2);
      ctx.fillStyle = 'rgba(255,250,235,0.95)';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(10, -14); ctx.lineTo(13, -62); ctx.lineTo(2, -66);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a623d'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -68); ctx.stroke();
      ctx.restore();
    }
    ellipse(ctx, 0, 0, 7, 7, '#8a623d');
    ctx.restore();
    ctx.restore();
    if (L.dist(player.x, player.y, 1800, 2105) < 320) queueLabel(s.x, s.y - 178, 'Mistral Windmill', '#fff3d6', 20);
  }
  function drawLookouts() { L.LOOKOUTS.forEach(function (lo) { if (!onScreen(lo.x, lo.y, 120)) return; 
  var s = toScreen(lo.x, lo.y), done = !!state.lookouts[lo.island]; ctx.save(); ctx.translate(s.x, s.y); 
  ellipse(ctx, 3, 8, 30, 9, 'rgba(30,35,45,0.22)'); 
  ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 5; ctx.lineCap = 'round'; 
  [[-16, 6, -11, -34], [16, 6, 11, -34], [0, 8, 0, -34]].forEach(function (g) { 
  ctx.beginPath(); ctx.moveTo(g[0], g[1]); ctx.lineTo(g[2], g[3]); ctx.stroke(); }); 
  ctx.fillStyle = '#8a623d'; ctx.fillRect(-24, -42, 48, 9); 
  ctx.fillStyle = '#a87c4f'; ctx.fillRect(-24, -42, 48, 3); ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 3; 
  ctx.beginPath(); ctx.moveTo(20, -42); ctx.lineTo(20, -84); ctx.stroke(); var wnd = L.windAt(state.time); 
  ctx.fillStyle = done ? '#ffd166' : '#e8e3d5'; ctx.beginPath(); ctx.moveTo(20, -84); 
  ctx.lineTo(20 + wnd.x * 26, -78 + wnd.y * 10 + Math.sin(state.time * 6 + lo.x) * 3); 
  ctx.lineTo(20, -70); ctx.closePath(); ctx.fill(); ctx.save(); ctx.translate(-6, -50); ctx.rotate(-0.5); 
  ctx.fillStyle = '#33526e'; ctx.fillRect(-4, -4, 30, 8); 
  ctx.fillStyle = '#e8c95a'; ctx.fillRect(22, -5, 6, 10); ctx.restore(); ctx.restore(); 
  if (L.dist(player.x, player.y, lo.x, lo.y) < 300) 
  queueLabel(s.x, s.y - 104, done ? 'Lookout \u2726' : 'Lookout', '#fff3d6', 34, true); }); } 
  function drawCritters() { critters.forEach(function (c) { if (!onScreen(c.x, c.y, 80)) return; 
  var s = toScreen(c.x, c.y), hop = Math.abs(Math.sin(state.time * 3 + c.ph)); ctx.save(); 
  ctx.translate(s.x, s.y - (c.id === 'frog' ? hop * 9 : c.id === 'moth' ? 26 + hop * 8 : 0)); 
  if (c.id === 'crab') { ellipse(ctx, 0, 4, 17, 5, 'rgba(30,35,45,0.2)'); 
  ellipse(ctx, 0, 0, 15, 9, '#e8542e'); ellipse(ctx, 0, -3, 10, 6, '#f06a2e'); [-1, 1].forEach(function (g) { 
  ellipse(ctx, g * 19, -6 - hop * 3, 7, 6, '#e8542e'); ctx.strokeStyle = '#c73e1d'; ctx.lineWidth = 2.6; 
  for (var i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(g * 12, 3 + i * 3); 
  ctx.lineTo(g * (22 + i * 3), 9 + i * 3); ctx.stroke(); } ellipse(ctx, g * 5, -11, 2.6, 2.6, '#fff6e0'); 
  ellipse(ctx, g * 5, -11, 1.3, 1.3, '#24384c'); }); } else if (c.id === 'kid') { 
  ellipse(ctx, 0, 12, 18, 5, 'rgba(30,35,45,0.22)'); 
  ellipse(ctx, 0, 0, 17, 11, '#f3e2c2'); ellipse(ctx, 15, -9, 8, 7, '#f6ead0'); 
  ctx.strokeStyle = '#8a623d'; ctx.lineWidth = 2.6; 
  ctx.beginPath(); ctx.arc(11, -16, 6, 3.4, 5.6); ctx.stroke(); ellipse(ctx, 18, -10, 1.6, 1.6, '#24384c'); 
  ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 4; [-11, 11].forEach(function (lx) { 
  ctx.beginPath(); ctx.moveTo(lx, 8); ctx.lineTo(lx, 19); ctx.stroke(); }); 
  ellipse(ctx, -18, -4 + hop * 3, 5, 4, '#f6ead0'); } else if (c.id === 'frog') { 
  ellipse(ctx, 0, 8, 15, 4.5, 'rgba(30,35,45,0.2)'); 
  ellipse(ctx, 0, 0, 14, 9, '#35a862'); ellipse(ctx, 0, 3, 9, 5.5, '#cfe3a8'); [-7, 7].forEach(function (ox) { 
  ellipse(ctx, ox, -9, 4.4, 4.4, '#35a862'); ellipse(ctx, ox, -10, 2.2, 2.2, '#fff6e0'); 
  ellipse(ctx, ox, -10, 1.1, 1.1, '#24384c'); }); } else { 
  var flap = Math.abs(Math.sin(state.time * 16 + c.ph)) * 0.8 + 0.2; glowAt(0, 0, 26, 'rgba(255,220,130,0.4)'); 
  ctx.fillStyle = '#c9b8ff'; [-1, 1].forEach(function (g) { ctx.beginPath(); 
  ctx.ellipse(g * 7 * flap, -2, 8 * flap + 1, 5.5, g * 0.5, 0, 6.2832); ctx.fill(); }); 
  ellipse(ctx, 0, 0, 2.4, 6, '#4a3a7d'); } ctx.restore(); }); L.WILDLIFE.forEach(function (w) { 
  if (state.seen[w.id]) return; var spot = creatureSpot(w.id); 
  if (!spot || !onScreen(spot.x, spot.y, 90)) return; 
  if (L.dist(player.x, player.y, spot.x, spot.y) > 460) return; 
  var s = toScreen(spot.x, spot.y), rr = 26 + Math.sin(state.time * 3) * 4; 
  ctx.strokeStyle = 'rgba(255,233,168,0.85)'; ctx.lineWidth = 2.4; 
  ctx.setLineDash([6, 6]); ctx.lineDashOffset = -state.time * 18; 
  ctx.beginPath(); ctx.ellipse(s.x, s.y - 6, rr, rr * 0.55, 0, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]); 
  ctx.fillStyle = '#ffe9a8'; ctx.font = font(700, 20, FONT_DISPLAY); ctx.textAlign = 'center'; 
  ctx.fillText('?', s.x, s.y - 44 + Math.sin(state.time * 3) * 3); }); } 
  function drawWorld() {
    // Terrain slice.
    var viewW = W / camera.zoom, viewH = H / camera.zoom;
    var sx = camera.x - viewW / 2, sy = camera.y - viewH / 2;
    ctx.fillStyle = '#083f66'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(terrain, sx, sy, viewW, viewH, 0, 0, W, H);
    // Animated wave arcs on open water.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    var grid = 150;
    var gx0 = Math.floor(sx / grid) * grid, gy0 = Math.floor(sy / grid) * grid;
    for (var gx = gx0; gx < sx + viewW + grid; gx += grid) {
      for (var gy = gy0; gy < sy + viewH + grid; gy += grid) {
        var hsh = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
        var frac = hsh - Math.floor(hsh);
        var wx = gx + frac * 90, wy = gy + ((frac * 7) % 1) * 90;
        if (L.nearestIsland(wx, wy).dist < 1.12) continue;
        var ph = Math.sin(state.time * 1.8 + frac * 6.28);
        var s = toScreen(wx, wy);
        ctx.globalAlpha = 0.25 + 0.3 * (ph * 0.5 + 0.5);
        ctx.beginPath();
        ctx.moveTo(s.x - 16, s.y);
        ctx.quadraticCurveTo(s.x, s.y - 6 - ph * 2, s.x + 16, s.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // Sun glitter: twinkling sparkles scattered on open water.
    for (var gx3 = gx0; gx3 < sx + viewW + grid; gx3 += 92) {
      for (var gy3 = gy0; gy3 < sy + viewH + grid; gy3 += 92) {
        var h2 = Math.sin(gx3 * 3.7 + gy3 * 9.1) * 24634.6;
        var f2 = h2 - Math.floor(h2);
        var px2 = gx3 + f2 * 70, py2 = gy3 + ((f2 * 5) % 1) * 70;
        if (L.nearestIsland(px2, py2).dist < 1.1) continue;
        var tw = Math.sin(state.time * 2.6 + f2 * 40);
        if (tw < 0.55) continue;
        var sp = toScreen(px2, py2);
        ctx.globalAlpha = (tw - 0.55) * 1.5;
        ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        var gl = 5 + f2 * 6;
        ctx.beginPath();
        ctx.moveTo(sp.x - gl, sp.y); ctx.lineTo(sp.x + gl, sp.y);
        ctx.moveTo(sp.x, sp.y - gl * 0.55); ctx.lineTo(sp.x, sp.y + gl * 0.55);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    // Animated foam scallops breathing around every shore.
    L.ISLANDS.forEach(function (isl) {
      if (!onScreen(isl.cx, isl.cy, Math.max(isl.rx, isl.ry) + 120)) return;
      for (var ring = 0; ring < 2; ring++) {
        var sc = 1.055 + ring * 0.045 + Math.sin(state.time * 1.3 + isl.seed + ring * 2) * 0.008;
        ctx.save();
        ctx.translate(W / 2 - camera.x * camera.zoom, H / 2 - camera.y * camera.zoom);
        ctx.scale(camera.zoom, camera.zoom);
        ctx.strokeStyle = 'rgba(255,255,255,' + (ring ? 0.30 : 0.55) + ')';
        ctx.lineWidth = ring ? 3 : 4.5;
        ctx.setLineDash([26, 20]);
        ctx.lineDashOffset = -state.time * (ring ? 14 : 22) + isl.seed * 7;
        blobPath(ctx, isl, sc); ctx.stroke();
        ctx.restore();
      }
      ctx.setLineDash([]);
    });
    // Cloud shadows.
    clouds.forEach(function (c) {
      if (!onScreen(c.x, c.y, 340)) return;
      var cs = toScreen(c.x, c.y);
      ctx.fillStyle = state.weather === 'clear' ? 'rgba(8,40,60,0.13)' : 'rgba(8,40,60,0.24)';
      ctx.beginPath(); ctx.ellipse(cs.x, cs.y, 190 * c.s, 62 * c.s, 0, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cs.x + 90 * c.s, cs.y + 18, 130 * c.s, 46 * c.s, 0, 0, 6.2832); ctx.fill();
    });
    drawCurrents();
    drawWaterGlitter();
    drawCargoCrates();
    if (state.mode === 'play' || state.mode === 'dialog') drawRoute();
    // Lantern posts with warm glow (stronger at dusk/night).
    var darkNow = L.darkness(state.dayT);
    LANTERNS.forEach(function (lp) {
      if (!onScreen(lp[0], lp[1], 90)) return;
      var ls = toScreen(lp[0], lp[1]);
      ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ls.x, ls.y + 8); ctx.lineTo(ls.x, ls.y - 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ls.x, ls.y - 34); ctx.lineTo(ls.x + 10, ls.y - 34); ctx.stroke();
      var flick = 0.85 + Math.sin(state.time * 7 + lp[0]) * 0.15;
      glowAt(ls.x + 12, ls.y - 24, (44 + darkNow * 66) * flick,
        'rgba(255,200,100,' + (0.14 + darkNow * 0.34) + ')');
      ellipse(ctx, ls.x + 12, ls.y - 24, 6.5, 8, '#ffd166');
      ellipse(ctx, ls.x + 12, ls.y - 24, 3.4, 4.6, '#fff6d8');
      ctx.strokeStyle = '#7d3a2e'; ctx.lineWidth = 1.8;
      ctx.strokeRect(ls.x + 5.5, ls.y - 33, 13, 18);
      ctx.fillStyle = '#b5533c';
      ctx.beginPath(); ctx.moveTo(ls.x + 3, ls.y - 33); ctx.lineTo(ls.x + 12, ls.y - 41);
      ctx.lineTo(ls.x + 21, ls.y - 33); ctx.closePath(); ctx.fill();
    });
    // Festival bunting across Lanternwick plaza.
    (function () {
      var anchors = [[760, 1765, 1045, 1765], [760, 1935, 1045, 1935], [820, 1700, 985, 1700]];
      var cols = ['#ff8fab', '#ffd166', '#7fd8e8', '#ff7b54', '#c9b8ff', '#7cc46a'];
      anchors.forEach(function (an, ai) {
        if (!onScreen((an[0] + an[2]) / 2, an[1], 360)) return;
        var a1 = toScreen(an[0], an[1]), a2 = toScreen(an[2], an[3]);
        var sag = 42 + Math.sin(state.time * 1.6 + ai * 2) * 4;
        ctx.strokeStyle = 'rgba(90,70,50,0.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a1.x, a1.y);
        ctx.quadraticCurveTo((a1.x + a2.x) / 2, (a1.y + a2.y) / 2 + sag * 2, a2.x, a2.y); ctx.stroke();
        for (var bi2 = 1; bi2 < 12; bi2++) {
          var bt = bi2 / 12;
          var bx = a1.x + (a2.x - a1.x) * bt;
          var by = a1.y + (a2.y - a1.y) * bt + Math.sin(bt * Math.PI) * sag * 1.55;
          var sway = Math.sin(state.time * 3 + bi2 * 1.3 + ai) * 3;
          ctx.fillStyle = cols[(bi2 + ai * 2) % cols.length];
          ctx.beginPath();
          ctx.moveTo(bx - 8, by); ctx.lineTo(bx + 8, by);
          ctx.lineTo(bx + sway, by + 17); ctx.closePath(); ctx.fill();
        }
      });
    })();
    // Sea turtles.
    turtles.forEach(function (tu) {
      if (!onScreen(tu.x, tu.y, 80)) return;
      var ts = toScreen(tu.x, tu.y);
      var paddle = Math.sin(state.time * 2.6 + tu.ph) * 0.5;
      ctx.save(); ctx.translate(ts.x, ts.y); ctx.rotate(tu.a);
      ctx.fillStyle = 'rgba(20,70,60,0.35)';
      ctx.beginPath(); ctx.ellipse(3, 7, 27, 13, 0, 0, 6.2832); ctx.fill();
      [[-13, -15, paddle], [13, -15, -paddle], [-13, 15, -paddle], [13, 15, paddle]].forEach(function (fl) {
        ctx.save(); ctx.translate(fl[0], fl[1]); ctx.rotate(fl[2] * 0.6);
        ellipse(ctx, 0, 0, 11, 6, '#3f8a6d'); ctx.restore();
      });
      ellipse(ctx, 0, 0, 25, 17, '#2f7d5c');
      ellipse(ctx, -2, 0, 19, 12.5, '#57a866');
      ctx.strokeStyle = 'rgba(24,70,45,0.65)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(-2, 0, 12, 8, 0, 0, 6.2832); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-21, 0); ctx.lineTo(17, 0); ctx.stroke();
      ellipse(ctx, 29, 0, 7.5, 6.5, '#7cc48a');
      ellipse(ctx, 32, -2.4, 1.5, 1.5, '#24382c');
      ctx.restore();
    });
    // Butterflies.
    butterflies.forEach(function (bf) {
      if (!onScreen(bf.x, bf.y, 50)) return;
      var bs = toScreen(bf.x, bf.y);
      var flap2 = Math.abs(Math.sin(state.time * 13 + bf.ph)) * 0.85 + 0.15;
      ctx.save(); ctx.translate(bs.x, bs.y);
      ctx.fillStyle = bf.c;
      ctx.beginPath(); ctx.ellipse(-6 * flap2, -2, 7 * flap2 + 1, 5, -0.5, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6 * flap2, -2, 7 * flap2 + 1, 5, 0.5, 0, 6.2832); ctx.fill();
      ellipse(ctx, 0, 0, 2, 5, '#4a3a2a');
      ctx.restore();
    });
    // Glow shells.
    shells.forEach(function (sh) {
      if (state.taken[sh.id] || !onScreen(sh.x, sh.y, 60)) return;
      var s = toScreen(sh.x, sh.y);
      var bobY = Math.sin(state.time * 2.4 + sh.ph) * 3;
      glowAt(s.x, s.y - 8 + bobY, 30, 'rgba(255,220,130,0.35)');
      ctx.save(); ctx.translate(s.x, s.y - 8 + bobY); ctx.rotate(Math.sin(state.time + sh.ph) * 0.3);
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.8;
      for (var i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(i * 4.2, -8 + Math.abs(i)); ctx.stroke();
      }
      ctx.restore();
    });
    // Jellyfish.
    jellies.forEach(function (j) {
      var jy = j.y + Math.sin(j.ph) * 8;
      if (!onScreen(j.x, jy, 80)) return;
      var s = toScreen(j.x, jy);
      var squash = 1 + Math.sin(j.ph * 2) * 0.12;
      ctx.save(); ctx.translate(s.x, s.y); ctx.scale(squash, 2 - squash > 1.15 ? 1 : 1 / squash);
      ctx.fillStyle = 'rgba(255,143,171,0.78)';
      ctx.beginPath(); ctx.arc(0, 0, j.r, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,205,225,0.85)';
      ctx.beginPath(); ctx.arc(-j.r * 0.3, -j.r * 0.45, j.r * 0.34, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,143,171,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (var tI = -2; tI <= 2; tI++) {
        ctx.beginPath(); ctx.moveTo(tI * j.r * 0.36, 0);
        ctx.quadraticCurveTo(tI * j.r * 0.36 + Math.sin(state.time * 3 + tI) * 6, 14, tI * j.r * 0.36, 26);
        ctx.stroke();
      }
      ctx.restore();
    });
    // Boats (moored + fisher), beacons, windmill.
    boats.forEach(function (b) {
      if (player.inBoat === b) return;
      if (onScreen(b.x, b.y, 130)) drawBoatShape(b.x, b.y, b.a, '#fff6e0', false);
    });
    if (onScreen(npcBoat.x, npcBoat.y, 140)) drawBoatShape(npcBoat.x, npcBoat.y, npcBoat.a, '#ffe3c2', true);
    L.BEACONS.forEach(function (b) { if (onScreen(b.x, b.y, 260)) drawBeacon(b); });
    drawWindmill();
    drawLookouts();
    drawCritters();
    // NPCs with name labels when near.
    var nearestNpc = null, nearestNpcD = Infinity;
    NPCS.forEach(function (n) {
      var d = L.dist(player.x, player.y, n.x, n.y);
      if (d < nearestNpcD) { nearestNpcD = d; nearestNpc = n; }
    });
    NPCS.forEach(function (n) {
      if (!onScreen(n.x, n.y, 90)) return;
      var s = toScreen(n.x, n.y);
      var dNpc = L.dist(player.x, player.y, n.x, n.y);
      drawPersonAt(s.x, s.y, { c: n.c, hat: n.hat }, player.x >= n.x ? 1 : -1, n.walk || 0, !n.elder, false);
      var questElder = n.elder && (state.stage === 0 || state.stage === 7);
      if (questElder || (n === nearestNpc && dNpc < 300)) {
        queueLabel(s.x, s.y - 76, n.name + ' · ' + n.role, '#fff3d6', questElder ? 46 : 42);
      } else if (dNpc < 300) {
        queueLabel(s.x, s.y - 72, n.name, 'rgba(255,243,214,0.92)', 12, true);
      }
      if (n.elder && state.stage === 0) {
        var bobY = Math.sin(state.time * 3) * 4;
        ctx.fillStyle = '#ffd166';
        ctx.font = font(700, 26, FONT_DISPLAY); ctx.textAlign = 'center';
        ctx.fillText('!', s.x, s.y - 100 + bobY);
      }
    });
    // Player (in boat or on foot).
    if (player.inBoat) {
      drawBoatShape(player.x, player.y, player.inBoat.a, '#fff6e0', true, !!state.cargo);
    } else {
      var ps = toScreen(player.x, player.y);
      var hopY = state.hopT > 0 ? Math.sin((0.45 - state.hopT) / 0.45 * Math.PI) * 17 : 0;
      drawPersonAt(ps.x, ps.y - hopY, { c: '#14707d', hat: '#e8c95a', scarf: '#d94f4f', lantern: true },
        player.dir, player.walk, player.moving, false);
    }
    // Particles.
    particles.forEach(function (p) {
      if (!onScreen(p.x, p.y, 60)) return;
      var s = toScreen(p.x, p.y);
      var fade = 1 - p.t / p.life;
      if (p.kind === 'spark') {
        ctx.globalAlpha = fade; ellipse(ctx, s.x, s.y, 3.4, 3.4, p.c); ctx.globalAlpha = 1;
      } else if (p.kind === 'wake') {
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * fade) + ')'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(s.x, s.y, p.r * 1.7, p.r * 0.7, 0, 0, 6.2832); ctx.stroke();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = 'rgba(255,217,130,' + (0.9 * fade) + ')'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(s.x, s.y, 8 + p.t * 46, 4 + p.t * 22, 0, 0, 6.2832); ctx.stroke();
      } else if (p.kind === 'smoke') {
        ctx.globalAlpha = 0.30 * fade;
        ellipse(ctx, s.x, s.y, p.r, p.r * 0.72, '#cfd6dd');
        ellipse(ctx, s.x - p.r * 0.4, s.y - p.r * 0.3, p.r * 0.6, p.r * 0.45, '#e8edf2');
        ctx.globalAlpha = 1;
      } else if (p.kind === 'leaf') {
        ctx.globalAlpha = 0.55 * fade;
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(state.time * 2 + p.ph);
        ellipse(ctx, 0, 0, 5, 2.4, '#b8d97a'); ctx.restore(); ctx.globalAlpha = 1;
      } else if (p.kind === 'mote') {
        var dark = L.darkness(state.dayT);
        ctx.globalAlpha = (0.25 + dark) * fade * (0.6 + 0.4 * Math.sin(state.time * 4 + p.ph));
        ellipse(ctx, s.x, s.y, 2.6, 2.6, '#ffe9a8');
        ctx.globalAlpha = 1;
      }
    });
    // Birds.
    ctx.strokeStyle = 'rgba(30,45,60,0.85)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    birds.forEach(function (b) {
      if (!onScreen(b.x, b.y, 60)) return;
      var s = toScreen(b.x, b.y);
      var flap = Math.sin(b.flap) * 7;
      ctx.fillStyle = 'rgba(20,50,70,0.20)';
      ctx.beginPath(); ctx.ellipse(s.x + 16, s.y + 42, 15, 5, 0, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = 'rgba(30,45,60,0.9)';
      ctx.beginPath();
      ctx.moveTo(s.x - 16, s.y - flap);
      ctx.quadraticCurveTo(s.x - 5, s.y + 3, s.x, s.y);
      ctx.quadraticCurveTo(s.x + 5, s.y + 3, s.x + 16, s.y - flap);
      ctx.stroke();
      ellipse(ctx, s.x, s.y + 1, 7, 4.4, '#f6f0ff');
      ellipse(ctx, s.x + 7, s.y - 1, 3.6, 3.2, '#ffffff');
      ctx.fillStyle = '#e8a13a';
      ctx.beginPath(); ctx.moveTo(s.x + 10, s.y - 1); ctx.lineTo(s.x + 16, s.y + 0.5);
      ctx.lineTo(s.x + 10, s.y + 2); ctx.closePath(); ctx.fill();
    });
    drawSkyTint();
    // Gentle vignette for depth.
    var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(4,20,34,0)');
    vg.addColorStop(1, 'rgba(4,20,34,0.30)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (state.mode === 'play' || state.mode === 'dialog') flushLabels(); else labelQueue = [];
  }
  function drawSkyTint() {
    var dark = L.darkness(state.dayT);
    var sun = L.sunElevation(state.dayT);
    // Golden-hour wash.
    if (sun > -0.25 && sun < 0.45) {
      ctx.fillStyle = 'rgba(255,150,60,' + (0.16 * (1 - Math.abs(sun - 0.1) / 0.4)) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    if (state.weather === 'rain') { ctx.fillStyle = 'rgba(70,90,110,0.20)'; ctx.fillRect(0, 0, W, H); }
    else if (state.weather === 'cloudy') { ctx.fillStyle = 'rgba(90,110,130,0.10)'; ctx.fillRect(0, 0, W, H); }
    if (dark > 0.02) {
      ctx.fillStyle = 'rgba(10,14,52,' + dark + ')';
      ctx.fillRect(0, 0, W, H);
      // Stars.
      ctx.fillStyle = '#fff6c9';
      stars.forEach(function (st) {
        ctx.globalAlpha = dark * (0.5 + 0.5 * Math.sin(state.time * 2 + st.tw));
        ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, 6.2832); ctx.fill();
      });
      ctx.globalAlpha = 1;
      // Lantern glows push back the dark.
      ctx.globalCompositeOperation = 'lighter';
      var ps = toScreen(player.x, player.y);
      glowAt(ps.x + 16, ps.y - 8, 150 * L.upgradesFor(state.shells).lanternRadius, 'rgba(255,190,80,' + (0.34 * dark + 0.08) + ')');
      L.BEACONS.forEach(function (b) {
        if (!state.lit[b.id] || !onScreen(b.x, b.y, 200)) return;
        var s = toScreen(b.x, b.y);
        glowAt(s.x, s.y - 72, 210, 'rgba(255,200,90,' + (0.40 * dark + 0.10) + ')');
      });
      HOUSES.forEach(function (h) {
        if (!onScreen(h[0], h[1], 80)) return;
        var s = toScreen(h[0], h[1]);
        glowAt(s.x, s.y + 8, 52, 'rgba(255,200,110,' + (0.30 * dark) + ')');
      });
      ctx.globalCompositeOperation = 'source-over';
    }
    // Rain streaks.
    if (state.weather === 'rain') {
      ctx.strokeStyle = 'rgba(200,225,245,0.55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      var rr = L.mulberry32(Math.floor(state.time * 24));
      ctx.beginPath();
      for (var i = 0; i < 130; i++) {
        var rx = rr() * (W + 80) - 40, ry = rr() * H;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 22);
      }
      ctx.stroke();
    }
    // Soft cloud puffs overhead.
    clouds.forEach(function (c) {
      if (!onScreen(c.x, c.y, 380)) return;
      var cs = toScreen(c.x, c.y);
      ctx.fillStyle = state.weather === 'clear' ? 'rgba(255,255,255,0.16)' : 'rgba(230,238,245,0.30)';
      ctx.beginPath(); ctx.ellipse(cs.x, cs.y - 30, 170 * c.s, 44 * c.s, 0, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cs.x + 80 * c.s, cs.y - 52, 110 * c.s, 36 * c.s, 0, 0, 6.2832); ctx.fill();
    });
  }

  // ----------------------------------------------------------- draw: HUD
  function panel(x, y, w, h, alpha) {
    ctx.fillStyle = 'rgba(7,34,52,' + (alpha || 0.86) + ')';
    roundRect(x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,130,0.75)'; ctx.lineWidth = 2;
    roundRect(x, y, w, h, 14); ctx.stroke();
  }
  function wrapText(text, x, y, maxW, lineH) {
    var words = text.split(' '), line = '', yy = y;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, yy); line = words[i]; yy += lineH;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, yy);
    return yy;
  }
  // One calm quest panel: chapter, objective, then a single aligned
  function dayPhase() {
    var phase = state.dayT < 0.06 || state.dayT > 0.94 ? 'Dawn'
      : state.dayT < 0.4 ? 'Day' : state.dayT < 0.58 ? 'Dusk' : 'Night';
    var wx = state.weather === 'rain' ? ' · Rain' : state.weather === 'cloudy' ? ' · Cloudy' : '';
    return (phase === 'Night' ? '☾ ' : '☀ ') + phase + wx;
  }
  function drawQuestTracker() {
    var x = 16, y = 14, w = 384, pad = 16;
    var quest = L.QUESTS[Math.min(state.stage, 7)];
    var objective = state.stage >= 8
      ? 'Free-roam: sail anywhere, find every glow shell.' : quest.text;
    ctx.font = font(600, 18);
    var words = objective.split(' '), lines = 1, line = '';
    words.forEach(function (word) {
      var test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > w - pad * 2 && line) { lines++; line = word; } else line = test;
    });
    var h = 34 + 28 + lines * 23 + 14 + 26 + 24 + 12 + (state.cargo ? 24 : 0);
    panel(x, y, w, h);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    // Eyebrow: game name left, day phase right, one row.
    ctx.fillStyle = '#ffd166';
    ctx.font = font(700, 11.5);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '2.4px';
    ctx.fillText('KALA ARCHIPELAGO', x + pad, y + 24);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(223,233,242,0.88)';
    ctx.font = font(600, 12.5);
    ctx.fillText(dayPhase(), x + w - pad, y + 24);
    ctx.textAlign = 'left';
    // Chapter title (display serif) and objective (UI sans, large).
    ctx.fillStyle = '#fff6e0';
    ctx.font = font(700, 21, FONT_DISPLAY);
    ctx.fillText(state.stage >= 8 ? 'The Lantern Isles Shine' : quest.title, x + pad, y + 52);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = font(600, 18);
    var endY = wrapText(objective, x + pad, y + 78, w - pad * 2, 23);
    // Hairline, then the progress grid.
    var gy = endY + 16;
    ctx.strokeStyle = 'rgba(255,217,130,0.28)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + pad, gy); ctx.lineTo(x + w - pad, gy); ctx.stroke();
    // Row 1: beacon pips + count (one representation), shells right.
    var litN = Object.keys(state.lit).length;
    for (var i = 0; i < 6; i++) {
      var px = x + pad + 8 + i * 22, py = gy + 17;
      if (state.lit[L.BEACONS[i].id]) drawStar(px, py, 8, 3.6, '#ffd166', '#a86e10');
      else drawStar(px, py, 8, 3.6, 'rgba(160,175,195,0.45)', 'rgba(220,230,240,0.65)');
    }
    ctx.font = font(600, 14);
    ctx.fillStyle = '#dfe9f2';
    ctx.textBaseline = 'middle';
    ctx.fillText(litN + ' of 6 beacons lit', x + pad + 142, gy + 18);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Shells ' + state.shells + '/24', x + w - pad, gy + 18);
    var up = L.upgradesFor(state.shells);
    var shortName = { sails: 'Sails', lantern: 'Lantern', boots: 'Boots' };
    var owned = L.UPGRADES.filter(function (u) { return up[u.id]; })
      .map(function (u) { return u.icon + ' ' + shortName[u.id]; }).join('   ');
    ctx.textAlign = 'left';
    ctx.font = font(600, 13);
    ctx.fillStyle = owned ? '#a8e3c8' : 'rgba(223,233,242,0.78)';
    ctx.fillText(owned || ('Next: ' + up.next.icon + ' ' + up.next.name +
      ' at ' + up.next.shells + ' shells'), x + pad, gy + 42);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(223,233,242,0.88)';
    ctx.fillText('Guide ' + L.sightingCount(Object.keys(state.seen)) + '/8 · Isles ' +
      Object.keys(state.visited).length + '/7', x + w - pad, gy + 42);
    if (state.cargo) {
      ctx.textAlign = 'left';
      ctx.font = font(600, 13.5);
      ctx.fillStyle = '#ffd166';
      ctx.fillText('▣ Cargo: ' + state.cargo.goods + ' → ' +
        L.islandById(state.cargo.to).name.split(' · ')[0], x + pad, gy + 66);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(223,233,242,0.88)';
      ctx.fillText('Deliveries ' + state.deliveries, x + w - pad, gy + 66);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
  function drawCompass() {
    var w = 300, x = W / 2 - w / 2, y = 14;
    if (W < 1180) return; // keep narrow windows uncluttered
    panel(x, y, w, 32, 0.78);
    var heading = Math.atan2(Math.cos(player.face), -Math.sin(player.face)); // 0 = north
    var dirs = [['N', 0], ['NE', 0.785], ['E', 1.571], ['SE', 2.356],
                ['S', 3.142], ['SW', -2.356], ['W', -1.571], ['NW', -0.785]];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var ox = null;
    if (state.stage < 8) {
      var obj = L.objectiveFor(state.stage);
      var oa = Math.atan2(obj.x - player.x, -(obj.y - player.y));
      var orel = L.clamp(shortAngle(oa - heading), -1.02, 1.02);
      ox = W / 2 + orel / 1.25 * (w / 2 - 24);
      ctx.fillStyle = 'rgba(7,34,52,0.92)';
      ctx.beginPath(); ctx.arc(ox, y + 16, 10.5, 0, 6.2832); ctx.fill();
      drawStar(ox, y + 16, 8, 3.6, '#ffd166', '#a86e10');
    }
    dirs.forEach(function (d) {
      var rel = shortAngle(d[1] - heading);
      if (Math.abs(rel) > 1.25) return;
      var cx = W / 2 + rel / 1.25 * (w / 2 - 24);
      if (ox !== null && Math.abs(cx - ox) < 20) return; // star owns that spot
      ctx.font = d[0].length === 1 ? font(700, 15, FONT_DISPLAY) : font(600, 11.5);
      ctx.fillStyle = d[0] === 'N' ? '#ff9d7a' : '#dfe9f2';
      ctx.globalAlpha = 1 - Math.abs(rel) / 1.6;
      ctx.fillText(d[0], cx, y + 17);
      ctx.globalAlpha = 1;
    });
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 5, y + 32); ctx.lineTo(W / 2 + 5, y + 32); ctx.lineTo(W / 2, y + 24);
    ctx.closePath(); ctx.fill();
    var wnd = L.windAt(state.time); var wrel = shortAngle(Math.atan2(wnd.x, -wnd.y) - heading); 
    ctx.save(); ctx.translate(x + w - 17, y + 16); ctx.rotate(wrel); 
    ctx.strokeStyle = '#b8d97a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; 
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -7); 
    ctx.moveTo(-4, -3); ctx.lineTo(0, -8); ctx.lineTo(4, -3); ctx.stroke(); ctx.restore(); 
    ctx.textBaseline = 'alphabetic';
  }
  function drawMinimap() {
    var w = 232, h = 164, foot = 24;
    var x = W - w - 22, y = 20;
    panel(x - 6, y - 6, w + 12, h + foot + 12, 0.88);
    var sx = w / L.WORLD.w, sy = h / L.WORLD.h;
    ctx.save();
    roundRect(x, y, w, h, 9); ctx.clip();
    var sea = ctx.createLinearGradient(x, y, x + w, y + h);
    sea.addColorStop(0, '#0d6d8c'); sea.addColorStop(1, '#083f66');
    ctx.fillStyle = sea; ctx.fillRect(x, y, w, h);
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    L.ISLANDS.forEach(function (isl) {
      blobPath(ctx, isl, 1.03);
      ctx.fillStyle = PALETTES[isl.kind].grass; ctx.fill();
      ctx.strokeStyle = PALETTES[isl.kind].sand; ctx.lineWidth = 26; ctx.stroke();
      if (!state.visited[isl.id]) { // chart fog until you land there
        blobPath(ctx, isl, 1.12);
        ctx.fillStyle = 'rgba(210,225,238,0.55)'; ctx.fill();
      }
    });
    ctx.restore();
    if (state.stage < 8) {
      var pts = L.routeWaypoints(player.x, player.y, state.stage, !!player.inBoat);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6; ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -state.time * 22;
      ctx.beginPath();
      pts.forEach(function (p, i) {
        var mx = x + p.x * sx, my = y + p.y * sy;
        if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
      });
      ctx.stroke(); ctx.setLineDash([]);
      var obj = L.objectiveFor(state.stage);
      drawStar(x + obj.x * sx, y + obj.y * sy, 9, 4, '#ffd166', '#a86e10');
    }
    L.BEACONS.forEach(function (b) {
      ellipse(ctx, x + b.x * sx, y + b.y * sy, 4, 4, state.lit[b.id] ? '#ffd166' : '#aeb9c4');
    });
    if (state.cargo) {
      var dest = L.cargoPoint(L.islandById(state.cargo.to));
      ctx.fillStyle = '#ffb03a';
      ctx.fillRect(x + dest.x * sx - 4.5, y + dest.y * sy - 4.5, 9, 9);
      ctx.strokeStyle = '#7d4a10'; ctx.lineWidth = 1.6;
      ctx.strokeRect(x + dest.x * sx - 4.5, y + dest.y * sy - 4.5, 9, 9);
    }
    var px = x + player.x * sx, py = y + player.y * sy;
    ctx.save(); ctx.translate(px, py); ctx.rotate(player.face);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#08304a'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    ctx.restore();
    // Caption row inside the frame.
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = font(700, 13, FONT_DISPLAY); ctx.textAlign = 'left';
    ctx.fillText('N ↑', x + 2, y + h + foot / 2 + 1);
    ctx.font = font(600, 12.5);
    ctx.fillStyle = 'rgba(223,233,242,0.92)';
    ctx.textAlign = 'right';
    ctx.fillText('M — full chart', x + w - 2, y + h + foot / 2 + 1);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }
  function drawBars() {
    var rows = [];
    if (state.hp < 99.5) rows.push({ label: 'Health', v: state.hp, c: state.hp > 30 ? '#e8544e' : '#ff2e2e' });
    if (state.stamina < 99.5) rows.push({ label: 'Stamina', v: state.stamina, c: '#4ecb71' });
    if (!rows.length) return;
    var x = 16, bw = 150, rh = 22;
    var y = H - 16 - rows.length * rh;
    ctx.fillStyle = 'rgba(7,34,52,0.82)';
    roundRect(x, y - 4, 76 + bw + 12, rows.length * rh + 8, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,130,0.45)'; ctx.lineWidth = 1.2;
    roundRect(x, y - 4, 76 + bw + 12, rows.length * rh + 8, 10); ctx.stroke();
    rows.forEach(function (r, i) {
      var ry = y + i * rh + rh / 2;
      ctx.font = font(600, 12.5);
      ctx.fillStyle = '#dfe9f2'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(r.label, x + 12, ry);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      roundRect(x + 76, ry - 4, bw, 8, 4); ctx.fill();
      if (r.v > 0) {
        ctx.fillStyle = r.c;
        roundRect(x + 76, ry - 4, Math.max(8, bw * r.v / 100), 8, 4); ctx.fill();
      }
    });
    ctx.textBaseline = 'alphabetic';
  }
  function drawControlsHint() {
    if (state.stage !== 0 || state.mode !== 'play') return;
    ctx.font = font(600, 13);
    var hint = 'WASD move · E interact · M chart · H help';
    var hw = ctx.measureText(hint).width + 28;
    ctx.fillStyle = 'rgba(7,34,52,0.78)';
    roundRect(W - hw - 16, H - 44, hw, 28, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,130,0.5)'; ctx.lineWidth = 1.2;
    roundRect(W - hw - 16, H - 44, hw, 28, 14); ctx.stroke();
    ctx.fillStyle = '#dfe9f2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(hint, W - hw / 2 - 16, H - 29);
    ctx.textBaseline = 'alphabetic';
  }
  function centrePill(text, centreY, size, weight, colour, stroke) {
    ctx.font = font(weight, size);
    var w = ctx.measureText(text).width + 40, h = size + 20;
    ctx.fillStyle = 'rgba(7,34,52,0.90)';
    roundRect(W / 2 - w / 2, centreY - h / 2, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = 1.8;
    roundRect(W / 2 - w / 2, centreY - h / 2, w, h, h / 2); ctx.stroke();
    ctx.fillStyle = colour; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, centreY + 0.5);
    ctx.textBaseline = 'alphabetic';
    return h;
  }
  function drawHUD() {
    drawQuestTracker();
    drawCompass();
    drawMinimap();
    drawBars();
    drawControlsHint();
    var promptH = 0;
    if (state.mode === 'play') {
      var it = nearestInteractable();
      if (it) promptH = centrePill('E — ' + it.label, H - 52, 17, 700, '#fff6e0', '#ffd166');
    }
    if (state.toastT > 0 && state.toast) {
      ctx.globalAlpha = Math.min(1, state.toastT / 0.6);
      var toastY = promptH ? H - 52 - promptH / 2 - 34 : H - 52;
      centrePill(state.toast, toastY, 16, 600, '#ffe9a8', 'rgba(255,217,130,0.65)');
      ctx.globalAlpha = 1;
    }
    if (state.bannerT > 0 && state.banner) {
      ctx.globalAlpha = Math.min(1, state.bannerT / 0.5);
      ctx.font = font(700, 40, FONT_DISPLAY); ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(30,18,2,0.75)';
      ctx.fillText(state.banner, W / 2 + 2, 104 + 2);
      ctx.fillStyle = '#ffd166';
      ctx.fillText(state.banner, W / 2, 104);
      ctx.globalAlpha = 1;
    }
  }
  function drawDialog() {
    var d = state.dialog; if (!d) return;
    var w = Math.min(760, W - 80), x = W / 2 - w / 2, y = H - 196;
    panel(x, y, w, 118, 0.93);
    // Portrait medallion.
    ellipse(ctx, x + 52, y + 56, 34, 34, '#0d4a66');
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x + 52, y + 56, 34, 0, 6.2832); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(x + 52, y + 56, 32, 0, 6.2832); ctx.clip();
    drawPersonAt(x + 52, y + 82, { c: d.npc.c, hat: d.npc.hat }, 1, 0, false, false);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd166';
    ctx.font = font(700, 19, FONT_DISPLAY);
    ctx.fillText(d.npc.name + ' · ' + d.npc.role, x + 104, y + 36);
    ctx.fillStyle = '#fff6e0';
    ctx.font = font(500, 18);
    wrapText((d.lines || d.npc.lines)[d.line], x + 104, y + 66, w - 132, 25);
    ctx.fillStyle = 'rgba(223,233,242,0.85)';
    ctx.font = font(600, 13); ctx.textAlign = 'right';
    ctx.fillText('E / click ▸  (' + (d.line + 1) + '/' + (d.lines || d.npc.lines).length + ')', x + w - 18, y + 104);
  }
  function drawTitle() {
    var grad = ctx.createLinearGradient(0, 0, W * 0.72, 0);
    grad.addColorStop(0, 'rgba(5,28,44,0.92)');
    grad.addColorStop(0.62, 'rgba(5,28,44,0.78)');
    grad.addColorStop(1, 'rgba(5,28,44,0)');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'left';
    var x = 64, y = Math.max(96, H * 0.16);
    ctx.fillStyle = '#ffd166';
    ctx.font = font(700, 15);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '3.2px';
    ctx.fillText('AN OPEN-WORLD ISLAND ADVENTURE', x, y);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.fillStyle = '#fff6e0';
    ctx.font = font(700, 86, FONT_DISPLAY);
    ctx.fillText('KALA', x, y + 84);
    ctx.font = font(700, 64, FONT_DISPLAY);
    ctx.fillText('ARCHIPELAGO', x, y + 150);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'italic ' + font(600, 27, FONT_DISPLAY);
    ctx.fillText('— The Lantern Isles —', x + 4, y + 192);
    ctx.fillStyle = '#e8f0f6';
    ctx.font = font(500, 18);
    wrapText('A storm snuffed out the six beacons. Walk the shores, sail the straits, ' +
      'and relight the Lantern Isles — island by island, lantern by lantern.',
      x + 4, y + 232, 470, 27);
    var cy = y + 318;
    ctx.font = font(600, 16);
    ctx.fillStyle = '#ffe9a8';
    ['WASD / Arrows — walk & sail', 'E — talk, board the Skiff, relight beacons',
     'Shift — sprint      M — chart      H — help'].forEach(function (line) {
      ctx.fillText(line, x + 4, cy); cy += 27;
    });
    var pulse = 0.72 + Math.sin(state.time * 3) * 0.28;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd166';
    ctx.font = font(700, 24, FONT_DISPLAY);
    ctx.fillText(state.stage > 0 || state.shells > 0 ? '▶  Press Enter to continue your voyage' : '▶  Press Enter or click to set sail', x + 4, cy + 26);
    ctx.globalAlpha = 1;
    if (state.stage > 0 || state.shells > 0) {
      ctx.fillStyle = 'rgba(223,233,242,0.9)';
      ctx.font = font(600, 15);
      ctx.fillText('Beacons lit: ' + Object.keys(state.lit).length + '/6 · Glow shells: ' + state.shells +
        '/24 · Press N for a new voyage', x + 4, cy + 56);
    }
  }
  function drawMapOverlay() {
    ctx.fillStyle = 'rgba(4,22,36,0.72)'; ctx.fillRect(0, 0, W, H);
    var w = Math.min(1060, W - 70), h = Math.min(700, H - 60);
    var x = W / 2 - w / 2, y = H / 2 - h / 2;
    ctx.fillStyle = '#f3e2bc';
    roundRect(x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = '#a87c4f'; ctx.lineWidth = 4;
    roundRect(x, y, w, h, 18); ctx.stroke();
    ctx.strokeStyle = 'rgba(168,124,79,0.55)'; ctx.lineWidth = 1.6;
    roundRect(x + 12, y + 12, w - 24, h - 24, 12); ctx.stroke();
    ctx.fillStyle = '#5a4028'; ctx.textAlign = 'center';
    ctx.font = font(700, 32, FONT_DISPLAY);
    ctx.fillText('Chart of the Lantern Isles', W / 2, y + 52);
    var mx = x + 44, my = y + 76, mw = w - 88, mh = h - 168;
    var sx = mw / L.WORLD.w, sy = mh / L.WORLD.h;
    ctx.save();
    roundRect(mx, my, mw, mh, 12); ctx.clip();
    var sea = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
    sea.addColorStop(0, '#2e8aa8'); sea.addColorStop(1, '#175f86');
    ctx.fillStyle = sea; ctx.fillRect(mx, my, mw, mh);
    // Compass rose.
    ctx.save(); ctx.translate(mx + mw - 58, my + 58);
    ctx.strokeStyle = 'rgba(255,246,224,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, 6.2832); ctx.stroke();
    for (var ci = 0; ci < 8; ci++) {
      var ca = ci * Math.PI / 4, len = ci % 2 ? 22 : 34;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ca) * len, Math.sin(ca) * len); ctx.stroke();
    }
    ctx.fillStyle = '#fff6e0'; ctx.font = font(700, 16, FONT_DISPLAY);
    ctx.fillText('N', 0, -42);
    ctx.restore();
    ctx.save(); ctx.translate(mx, my); ctx.scale(sx, sy);
    L.ISLANDS.forEach(function (isl) {
      blobPath(ctx, isl, 1.05);
      ctx.fillStyle = PALETTES[isl.kind].sand; ctx.fill();
      blobPath(ctx, isl, 0.96);
      ctx.fillStyle = PALETTES[isl.kind].grass; ctx.fill();
      if (!state.visited[isl.id]) {
        blobPath(ctx, isl, 1.14);
        ctx.fillStyle = 'rgba(226,236,246,0.66)'; ctx.fill();
      }
    });
    ctx.restore();
    // Fog puffs + question marks over uncharted isles.
    L.ISLANDS.forEach(function (isl) {
      if (state.visited[isl.id]) return;
      var fx = mx + isl.cx * sx, fy = my + isl.cy * sy;
      ctx.fillStyle = 'rgba(240,247,252,0.55)';
      [[-34, 6, 38, 13], [6, -6, 46, 16], [38, 8, 32, 12]].forEach(function (pu) {
        ctx.beginPath(); ctx.ellipse(fx + pu[0], fy + pu[1], pu[2], pu[3], 0, 0, 6.2832); ctx.fill();
      });
    });
    // Strait currents as chevron arrows on the chart.
    ctx.strokeStyle = 'rgba(190,240,250,0.85)'; ctx.lineWidth = 2.6;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    L.CURRENTS.forEach(function (cur) {
      var dx = cur.x2 - cur.x1, dy = cur.y2 - cur.y1;
      var len = Math.sqrt(dx * dx + dy * dy), ux = dx / len, uy = dy / len;
      for (var d = 30; d < len; d += 62) {
        var cwx = cur.x1 + ux * d, cwy = cur.y1 + uy * d;
        if (L.nearestIsland(cwx, cwy).dist < 1.03) continue;
        var ax = mx + cwx * sx, ay = my + cwy * sy;
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(uy, ux));
        ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(3, 0); ctx.lineTo(-7, 6); ctx.stroke();
        ctx.restore();
      }
    });
    if (state.cargo) {
      var cdest = L.cargoPoint(L.islandById(state.cargo.to));
      ctx.fillStyle = '#ffb03a';
      ctx.fillRect(mx + cdest.x * sx - 7, my + cdest.y * sy - 7, 14, 14);
      ctx.strokeStyle = '#7d4a10'; ctx.lineWidth = 2;
      ctx.strokeRect(mx + cdest.x * sx - 7, my + cdest.y * sy - 7, 14, 14);
    }
    // Landmark glyphs.
    ctx.font = font(400, 19);
    ctx.fillText('▲', mx + 950 * sx, my + 470 * sy);        // Cinderpeak
    ctx.fillText('♜', mx + 380 * sx, my + 1090 * sy);       // Gullspire
    ctx.fillText('⚓', mx + 900 * sx, my + 1850 * sy);       // Lanternwick
    ctx.fillText('♣', mx + 2720 * sx, my + 650 * sy);       // Mother Mangrove
    ctx.fillText('✦', mx + 2720 * sx, my + 1900 * sy);      // First Lantern
    // Route + objective.
    if (state.stage < 8) {
      var pts = L.routeWaypoints(player.x, player.y, state.stage, !!player.inBoat);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.setLineDash([11, 8]);
      ctx.lineDashOffset = -state.time * 30;
      ctx.beginPath();
      pts.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(mx + p.x * sx, my + p.y * sy);
        else ctx.lineTo(mx + p.x * sx, my + p.y * sy);
      });
      ctx.stroke(); ctx.setLineDash([]);
      var obj = L.objectiveFor(state.stage);
      drawStar(mx + obj.x * sx, my + obj.y * sy, 15, 6.5, '#ffd166', '#a86e10');
    }
    // Beacon markers + island labels.
    ctx.textAlign = 'center';
    L.BEACONS.forEach(function (b) {
      var bx = mx + b.x * sx, by = my + b.y * sy;
      ellipse(ctx, bx, by, 8, 8, state.lit[b.id] ? '#ffd166' : '#8d99a6');
      ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by, 8, 0, 6.2832); ctx.stroke();
    });
    // Lookout stamps: pennant triangles, gold once climbed.
    L.LOOKOUTS.forEach(function (lo) {
      var lx2 = mx + lo.x * sx, ly2b = my + lo.y * sy;
      ctx.fillStyle = state.lookouts[lo.island] ? '#ffd166' : 'rgba(255,246,224,0.75)';
      ctx.beginPath(); ctx.moveTo(lx2, ly2b - 9); ctx.lineTo(lx2 + 11, ly2b - 4);
      ctx.lineTo(lx2, ly2b + 1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(lx2, ly2b - 10); ctx.lineTo(lx2, ly2b + 7); ctx.stroke();
    });
    L.ISLANDS.forEach(function (isl) {
      var lx = mx + isl.cx * sx, ly = my + isl.cy * sy + isl.ry * sy * 0.62;
      ctx.font = font(700, 16.5, FONT_DISPLAY);
      ctx.fillStyle = 'rgba(40,28,14,0.85)';
      ctx.fillText(isl.name, lx + 1, ly + 1);
      ctx.fillStyle = '#fff6e0';
      ctx.fillText(isl.name, lx, ly);
    });
    // Player marker.
    var px = mx + player.x * sx, py = my + player.y * sy;
    ctx.save(); ctx.translate(px, py); ctx.rotate(player.face);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-9, -9); ctx.lineTo(-4, 0); ctx.lineTo(-9, 9); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#08304a'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();
    labelPill(px, py - 30, 'YOU', '#ffffff');
    ctx.restore();
    // Legend.
    var ly2 = y + h - 40;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = font(600, 15); ctx.fillStyle = '#5a4028';
    ellipse(ctx, x + 58, ly2, 7.5, 7.5, '#ffd166');
    ctx.fillStyle = '#5a4028'; ctx.fillText('Beacon lit', x + 74, ly2);
    ellipse(ctx, x + 196, ly2, 7.5, 7.5, '#8d99a6');
    ctx.fillStyle = '#5a4028'; ctx.fillText('Beacon dark', x + 212, ly2);
    drawStar(x + 352, ly2, 10, 4.6, '#ffd166', '#a86e10');
    ctx.fillStyle = '#5a4028';
    ctx.fillText('Objective: ' + (state.stage < 8 ? L.objectiveFor(state.stage).label : 'free-roam'), x + 370, ly2);
    ctx.textAlign = 'right';
    ctx.fillText('» current · Fog = uncharted · M — close', x + w - 40, ly2);
    ctx.textBaseline = 'alphabetic';
  }
  function drawPanelOverlay(title, lines, footer) {
    ctx.fillStyle = 'rgba(4,22,36,0.66)'; ctx.fillRect(0, 0, W, H);
    var w = Math.min(680, W - 60), lineH = lines.length > 16 ? 25 : 31;
    var h = Math.min(H - 40, 128 + lines.length * lineH);
    var x = W / 2 - w / 2, y = H / 2 - h / 2;
    panel(x, y, w, h, 0.96);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = font(700, 34, FONT_DISPLAY);
    ctx.fillText(title, W / 2, y + 56);
    ctx.strokeStyle = 'rgba(255,217,130,0.28)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 36, y + 74); ctx.lineTo(x + w - 36, y + 74); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff6e0';
    ctx.font = font(500, lines.length > 16 ? 15.5 : 17);
    lines.forEach(function (line, i) {
      if (line) ctx.fillText(line, x + 40, y + 102 + i * lineH);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(223,233,242,0.9)';
    ctx.font = font(600, 14.5);
    ctx.fillText(footer, W / 2, y + h - 24);
  }
  function draw() {
    drawWorld();
    if (state.mode === 'title') { drawTitle(); return; }
    var overlay = state.mode === 'map' || state.mode === 'journal' ||
      state.mode === 'pause' || state.mode === 'help' || state.mode === 'win';
    if (!overlay) drawHUD();
    if (state.mode === 'dialog') drawDialog();
    if (state.mode === 'journal') {
      var ach = L.achievementsFor({
        lit: Object.keys(state.lit).length, shells: state.shells,
        visited: Object.keys(state.visited).length, won: state.won,
        deliveries: state.deliveries,
        seen: L.sightingCount(Object.keys(state.seen)),
        lookouts: Object.keys(state.lookouts).length });
      var upJ = L.upgradesFor(state.shells);
      var lines = ach.map(function (a) {
        return (a.done ? '✦ ' : '○ ') + a.name + ' — ' + a.desc;
      });
      lines.push('');
      L.UPGRADES.forEach(function (u) {
        lines.push(u.icon + '  ' + u.name + (upJ[u.id] ? ' — unlocked ✓'
          : ' — at ' + u.shells + ' glow shells'));
      });
      lines.push('Isles charted: ' + Object.keys(state.visited).length + '/7 · ' +
        'Beacons: ' + Object.keys(state.lit).length + '/6 · Shells: ' + state.shells + '/24');
      lines.push('Cargo deliveries: ' + state.deliveries +
        (state.cargo ? ' · carrying ' + state.cargo.goods + ' → ' +
          L.islandById(state.cargo.to).name.split(' · ')[0] : ''));
    lines.push('Field guide — ' + L.sightingCount(Object.keys(state.seen)) + 
    '/8 observed (walk up close, press E):'); for (var wi = 0; wi < L.WILDLIFE.length; wi += 2) { 
    var pair = [L.WILDLIFE[wi], L.WILDLIFE[wi + 1]].map(function (w) { 
    return (state.seen[w.id] ? '✓ ' : '○ ') + w.name; }); lines.push('   ' + pair[0] + '      ' + pair[1]); } 
    lines.push('Stamps: ' + L.ISLANDS.map(function (isl) { 
    return (state.lookouts[isl.id] ? '✦' : '○') + isl.name.split(' ')[0]; }).join(' ')); 
      drawPanelOverlay('Captain\'s Journal', lines, 'J / Esc — back to the isles');
    }
    if (state.mode === 'map') drawMapOverlay();
    if (state.mode === 'pause') drawPanelOverlay('Paused', [
      'The tide waits for no one — except you.',
      'Beacons lit: ' + Object.keys(state.lit).length + '/6 · Glow shells: ' + state.shells + '/24',
      'Progress saves automatically on this device.'
    ], 'Esc / P — resume · M — chart · J — journal · H — help');
    if (state.mode === 'help') drawPanelOverlay('How to Play', [
      'WASD / Arrow keys — walk and sail (or click to move)',
      'E — talk, board the Skiff, step ashore, relight beacons',
      'Shift — sprint (watch stamina) · M — chart of the isles',
      'Follow the golden route to your objective — or ignore it',
      'and explore: every island is reachable from the start.',
      'Mind Cinderpeak lava and jellyfish in the straits.',
      'Glow shells unlock upgrades (6/12/18). J — journal & upgrades.',
      'F beside a lit beacon rides its light to the next beacon.',
      'Chevron currents carry the Skiff — ride them, do not fight them.',
      'Load cargo crates at a dock (E), deliver them to the named isle.',
      'Wind fills the sail: follow the leaves + green compass arrow.',
      'Observe creatures up close (E) for the field guide; climb each',
      'island lookout (E) to chart it. Dark beacons smoulder smoke.',
      'Chart fog lifts as you land on each island. Sound: 0 to mute.'
    ], 'H / Esc — back to the isles');
    if (state.mode === 'win') {
      var mins = Math.floor(state.playSeconds / 60), secs = Math.floor(state.playSeconds % 60);
      drawPanelOverlay('✦ The Lantern Isles Shine Again ✦', [
        'All six beacons burn, and the sea remembers the way home.',
        'Voyage time: ' + mins + 'm ' + secs + 's · Glow shells: ' + state.shells + '/24',
        state.shells >= 24 ? 'Every glow shell found — a true Keeper of the Isles!'
                           : 'The isles are yours: free-roam and find the remaining shells.'
      ], 'Enter / click — keep exploring');
    }
  }

  // ---------------------------------------------------- staging & boot
  function stageScene(name) {
    state.weather = 'clear';
    if (name === 'cover' || name === 'village') {
      state.mode = 'play'; state.stage = 2; state.lit = { village: true };
      state.shells = 7; state.dayT = 0.455; // golden hour
      state.visited = { village: true, lighthouse: true, turtle: true };
      state.seen = { gull: true, butterfly: true }; state.lookouts = { village: true };
      player.x = 1405; player.y = 1748; player.dir = 1; player.face = -0.25;
      player.moving = true; player.walk = 2.2;
      camera.x = 1240; camera.y = 1720; camera.zoom = 1;
      toast('The Skiff is yours — sail to Gullspire Rock');
    } else if (name === 'boat') {
      state.mode = 'play'; state.stage = 5;
      state.lit = { village: true, lighthouse: true, atoll: true, volcano: true };
      state.shells = 13; state.dayT = 0.21;
      state.visited = { village: true, lighthouse: true, atoll: true, volcano: true, turtle: true };
      state.seen = { gull: true, turtle: true, jelly: true, crab: true };
      state.lookouts = { village: true, lighthouse: true, atoll: true };
      var b = boats[2]; player.inBoat = b;
      // Riding the Mangrove Current with tide-pearl cargo on deck,
      player.x = b.x = 2130; player.y = b.y = 1010; b.a = -0.66; player.face = -0.66; player.dir = 1;
      state.cargo = { from: 'atoll', to: 'mangrove', goods: 'tide pearls' };
      state.deliveries = 1;
      camera.x = 2290; camera.y = 890; camera.zoom = 0.8;
      toast('Riding the Mangrove Current — Verdant Crown ahead');
    } else if (name === 'map') {
      state.mode = 'map'; state.stage = 4;
      state.lit = { village: true, lighthouse: true, atoll: true };
      state.shells = 8; state.dayT = 0.2;
      state.visited = { village: true, lighthouse: true, atoll: true, turtle: true };
      state.seen = { gull: true, crab: true };
      state.lookouts = { village: true, lighthouse: true, atoll: true };
      player.x = 1800; player.y = 1420; player.face = -0.6;
      state.cargo = { from: 'atoll', to: 'volcano', goods: 'tide pearls' };
      camera.x = player.x; camera.y = player.y; camera.zoom = 1;
    } else if (name === 'beacon') {
      state.mode = 'dialog'; state.stage = 7;
      state.lit = { village: true, lighthouse: true, atoll: true, volcano: true, mangrove: true, ruins: true };
      state.shells = 19; state.dayT = 0.76; // night
      state.visited = { village: true, lighthouse: true, atoll: true, volcano: true,
        mangrove: true, ruins: true, turtle: true };
      player.x = 2720; player.y = 1935; player.dir = -1; player.face = -Math.PI / 2;
      state.deliveries = 3;
      state.seen = { gull: true, turtle: true, jelly: true, butterfly: true, crab: true, moth: true };
      state.lookouts = { village: true, lighthouse: true, atoll: true, volcano: true, mangrove: true };
      camera.x = 2720; camera.y = 1845; camera.zoom = 0.94;
      banner('Beacon relit!  6 of 6');
      state.dialog = { npc: NPCS[7], line: 0, lines: NPCS[7].linesAfter };
      burst(2720, 1750, '#ffd166', 40, 140);
    } else if (name === 'journal' || name === 'help' || name === 'pause' || name === 'win') {
      state.mode = name; state.stage = name === 'win' ? 8 : 4;
      state.lit = { village: true, lighthouse: true, atoll: true };
      if (name === 'win') state.lit = { village: true, lighthouse: true, atoll: true,
        volcano: true, mangrove: true, ruins: true };
      state.shells = 13; state.dayT = 0.2; state.playSeconds = 754;
      state.visited = { village: true, lighthouse: true, atoll: true, turtle: true };
      state.seen = { gull: true, turtle: true, crab: true, butterfly: true };
      state.lookouts = { village: true, lighthouse: true, atoll: true };
      state.deliveries = 2;
      player.x = 900; player.y = 1960; camera.x = 962; camera.y = 1852; camera.zoom = 1;
    } else if (name === 'title') {
      state.mode = 'title'; state.dayT = 0.4;
      player.x = 900; player.y = 1960;
      camera.x = 1010; camera.y = 1820; camera.zoom = 0.92;
    }
    // Settle ambient life deterministically for capture.
    for (var i = 0; i < 36; i++) update(1 / 60);
    if (name === 'boat') { // foam wake trailing the Skiff along its heading
      for (var wi = 0; wi < 9; wi++) {
        particles.push({ kind: 'wake',
          x: player.x - Math.cos(player.face) * (34 + wi * 30),
          y: player.y - Math.sin(player.face) * (34 + wi * 30) + Math.sin(wi * 1.4) * 7,
          r: 7 + wi * 2.6, t: wi * 0.07, life: 1.15 });
      }
      player.moving = true;
    }
    if (name === 'beacon') { state.bannerT = 3.2; }
    if (name === 'cover' || name === 'village' || name === 'boat') { state.toastT = 3.6; }
  }
  var hadSave = false;
  if (SCENE) stageScene(SCENE);
  else {
    hadSave = loadSave();
    state.mode = 'title';
    camera.x = L.clamp(player.x + 110, W / 2 - 120, L.WORLD.w - W / 2 + 120);
    camera.y = L.clamp(player.y - 140, H / 2 - 100, L.WORLD.h - H / 2 + 100);
    if (!hadSave) { player.x = 900; player.y = 1960; camera.x = 1010; camera.y = 1820; }
  }
  window.__kala = { state: state, player: player, boats: boats, interact: interact,
    lightBeacon: lightBeacon, fastTravel: fastTravel, logic: L, version: '3.0.0' };
  if (params.get('test') === '1') runSelfTest();
  function runSelfTest() {
    var results = [];
    function check(name, cond) { results.push((cond ? 'PASS' : 'FAIL') + ' ' + name); }
    try {
      newGame(); state.mode = 'play';
      // Talk to Mara.
      player.x = L.ELDER.x + 40; player.y = L.ELDER.y;
      interact(); check('dialog opens with Mara', state.mode === 'dialog');
      var guard = 0;
      while (state.mode === 'dialog' && guard++ < 8) advanceDialog();
      check('quest advances after Mara', state.stage === 1);
      L.BEACONS.forEach(function (b) {
        player.inBoat = null; player.x = b.x + 30; player.y = b.y + 30;
        interact();
      });
      check('all six beacons lit', Object.keys(state.lit).length === 6);
      check('stage reaches return-to-Mara', state.stage === 7);
      // Board and leave a boat.
      var dock = L.dockPoint(L.ISLANDS[0]);
      player.x = dock.x; player.y = dock.y;
      interact(); check('boards the Skiff at the dock', !!player.inBoat);
      player.x = player.inBoat.x = L.boatPoint(L.ISLANDS[0]).x;
      player.y = player.inBoat.y = L.boatPoint(L.ISLANDS[0]).y;
      interact(); check('steps ashore again', !player.inBoat && L.isLand(player.x, player.y));
      player.x = 900; player.y = 1960; keys['w'] = true;
      for (var i = 0; i < 240; i++) update(1 / 60);
      keys['w'] = false;
      check('walking moves the player and stays on land', player.y < 1960 && L.isLand(player.x, player.y));
      // Return to Mara -> win.
      state.stage = 7;
      player.x = L.ELDER.x + 40; player.y = L.ELDER.y;
      interact(); guard = 0;
      while (state.mode === 'dialog' && guard++ < 8) advanceDialog();
      check('win screen after returning to Mara', state.mode === 'win' && state.stage === 8);
      // Fast travel between lit beacons (F).
      player.inBoat = null;
      player.x = L.BEACONS[0].x + 30; player.y = L.BEACONS[0].y + 30;
      fastTravel();
      check('fast travel rides beacon light onward',
        L.dist(player.x, player.y, L.BEACONS[1].x, L.BEACONS[1].y) < 120);
      player.inBoat = null; state.cargo = null; state.deliveries = 0;
      var crate = L.cargoPoint(L.ISLANDS[0]);
      player.x = crate.x; player.y = crate.y;
      interact();
      check('cargo loads at the dock', !!state.cargo && state.cargo.to === 'lighthouse');
      var destCrate = L.cargoPoint(L.islandById(state.cargo.to));
      player.x = destCrate.x; player.y = destCrate.y; state.hp = 40;
      interact();
      check('cargo delivers and the harbour feeds you',
        !state.cargo && state.deliveries === 1 && state.hp === 100);
      // Strait current drifts an idle Skiff along its ribbon.
      state.mode = 'play';
      player.inBoat = boats[0];
      player.x = boats[0].x = 1675; player.y = boats[0].y = 1735;
      var driftX = player.x, driftY = player.y;
      for (var di = 0; di < 60; di++) update(1 / 60);
      check('current carries the idle Skiff',
        player.x > driftX + 12 && player.y < driftY - 12);
      player.inBoat = null;
      // Journal + upgrades derive from state.
      state.shells = 13;
      check('shell upgrades active in game state',
        L.upgradesFor(state.shells).sails && L.upgradesFor(state.shells).lantern);
      check('discovery tracked visited islands', Object.keys(state.visited).length >= 1);
      // Field guide: observe the Tideglass Crab on its shore.
      player.inBoat = null; state.mode = 'play';
      var crab = creatureSpot('crab');
      player.x = crab.x + 30; player.y = crab.y;
      interact();
      check('observing a creature stamps the field guide', !!state.seen.crab);
      // Lookout: climb Lanternwick's post, chart + stamp.
      var lo = L.lookoutFor('village');
      player.x = lo.x + 20; player.y = lo.y;
      interact();
      check('lookout charts the island and stamps the journal',
        !!state.lookouts.village && !!state.visited.village);
      // Wind really moves the sail number.
      var wnd = L.windAt(state.time);
      check('tailwind beats headwind', L.windBoost(wnd, wnd.x, wnd.y) >
        L.windBoost(wnd, -wnd.x, -wnd.y));
      // Save round-trip through localStorage.
      save();
      var back = L.parseSave(localStorage.getItem(SAVE_KEY));
      check('save persists stage and lit beacons', !!back && back.stage === 8 && back.lit.length === 6);
      check('save persists field guide and lookouts',
        !!back && back.seen.indexOf('crab') >= 0 && back.lookouts.indexOf('village') >= 0);
      localStorage.removeItem(SAVE_KEY);
      newGame(); state.mode = 'title';
    } catch (err) {
      results.push('FAIL exception: ' + err.message);
    }
    var div = document.createElement('div');
    div.id = 'test-results';
    div.textContent = results.join('\n');
    document.body.appendChild(div);
    document.title = results.some(function (r) { return r.indexOf('FAIL') === 0; }) ? 'KALA TEST FAIL' : 'KALA TEST PASS';
  }
  var lastTs = 0;
  function frame(ts) {
    var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
