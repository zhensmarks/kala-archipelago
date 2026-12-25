// Kala Archipelago — staging, boot, self-test, and the main frame loop.
(function () {
'use strict';
var G = window.KalaGame;
if (!G.ctx) return;
var L = G.L, params = G.params, SCENE = G.SCENE, state = G.state,
  player = G.player, camera = G.camera, boats = G.boats, NPCS = G.NPCS;
function stageScene(name) {
  state.weather = 'clear';
  if (name === 'cover' || name === 'village') {
    // Transformation frame: storm-dark sea in the foreground, the relit
    // Gullspire lighthouse beaming gold at left, dark Cinderpeak still
    // smoking at right — the archipelago half relit, half dark.
    state.mode = 'play'; state.stage = 3; state.weather = 'rain';
    state.time = 10.33; // lighthouse beam thrown north-east, diagonal
    state.lit = { village: true, lighthouse: true };
    state.shells = 13; state.spent = 2;
    state.restored = { village: true }; state.dayT = 0.56;
    state.visited = { village: true, lighthouse: true, turtle: true };
    state.seen = { gull: true, turtle: true, jelly: true };
    state.lookouts = { village: true, lighthouse: true };
    var cb = boats[2]; player.inBoat = cb;
    player.x = cb.x = 820; player.y = cb.y = 1280;
    cb.a = -0.62; player.face = -0.62; player.dir = 1; player.moving = true;
    state.cargo = null; state.deliveries = 1;
    camera.x = 760; camera.y = 860; camera.zoom = 0.54;
    G.chapter('RELIGHT THE BEACONS', '2 of 6 · the isles are still dark');
    G.toast('Storm squall — the sail pulls hard!');
  } else if (name === 'boat') {
    // Currents + wind system: mid-strait, both pushing the same way.
    state.mode = 'play'; state.stage = 5; state.time = 221; // wind veered north-east
    state.lit = { village: true, lighthouse: true, atoll: true, volcano: true };
    state.shells = 16; state.spent = 4; state.restored = { village: true, lighthouse: true };
    state.dayT = 0.21;
    state.visited = { village: true, lighthouse: true, atoll: true, volcano: true, turtle: true };
    state.seen = { gull: true, turtle: true, jelly: true, crab: true };
    state.lookouts = { village: true, lighthouse: true, atoll: true };
    var b = boats[2]; player.inBoat = b;
    player.x = b.x = 2100; player.y = b.y = 1030; b.a = -0.66; player.face = -0.66; player.dir = 1;
    state.cargo = { from: 'atoll', to: 'mangrove', goods: 'tide pearls' };
    state.deliveries = 1;
    camera.x = 2220; camera.y = 930; camera.zoom = 0.78;
    G.chapter('SAIL THE CURRENTS', 'Mangrove Current + north-east wind');
    G.toast('Mangrove Current + north-east wind — full sail!');
  } else if (name === 'guide' || name === 'map') {
    // Field guide + lookout: observe the Ember Kid under Cinderpeak's post.
    state.mode = 'play'; state.stage = 4;
    state.lit = { village: true, lighthouse: true, atoll: true };
    state.shells = 13; state.spent = 2; state.restored = { village: true }; state.dayT = 0.2;
    state.visited = { village: true, lighthouse: true, atoll: true, volcano: true, turtle: true };
    state.seen = { gull: true, turtle: true, crab: true, butterfly: true, jelly: true };
    state.lookouts = { village: true, lighthouse: true, volcano: true };
    state.errands = { 'sella-ember': 1 };
    player.x = 792; player.y = 548; player.dir = -1; player.face = -2.2;
    camera.x = 860; camera.y = 520; camera.zoom = 0.92;
    G.chapter('FIELD GUIDE', '5/8 · the Ember Kid is near');
    G.toast('Lookout stamped — Cinderpeak charted ✦');
  } else if (name === 'beacon') {
    // Restoration + errands at night: mended star lanterns, Keeper, pillar.
    state.mode = 'dialog'; state.stage = 7;
    state.lit = { village: true, lighthouse: true, atoll: true, volcano: true, mangrove: true, ruins: true };
    state.shells = 22; state.spent = 6;
    state.restored = { village: true, lighthouse: true, ruins: true };
    state.dayT = 0.76; // night
    state.visited = { village: true, lighthouse: true, atoll: true, volcano: true,
      mangrove: true, ruins: true, turtle: true };
    player.x = 2585; player.y = 1985; player.dir = 1; player.face = -0.5;
    state.deliveries = 3;
    state.errands = { 'sella-ember': 3, 'pip-moth': 3, 'ivo-lanterns': 3 };
    state.seen = { gull: true, turtle: true, jelly: true, butterfly: true, crab: true, moth: true };
    state.lookouts = { village: true, lighthouse: true, atoll: true, volcano: true, mangrove: true };
    camera.x = 2620; camera.y = 1830; camera.zoom = 0.8;
    G.chapter('RESTORE THE ISLES', '3/7 · all six beacons relit');
    G.openDialog(NPCS[7]); // linesAfter + mended-lantern reaction, as in play
    G.burst(2720, 1750, '#ffd166', 40, 140);
  } else if (name === 'journal' || name === 'help' || name === 'pause' || name === 'win') {
    state.mode = name; state.stage = name === 'win' ? 8 : 4;
    state.lit = { village: true, lighthouse: true, atoll: true };
    if (name === 'win') state.lit = { village: true, lighthouse: true, atoll: true,
      volcano: true, mangrove: true, ruins: true };
    state.shells = 15; state.spent = 4; state.restored = { village: true, lighthouse: true };
    state.dayT = 0.2; state.playSeconds = 754;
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
  for (var i = 0; i < 36; i++) G.update(1 / 60); // settle ambient life
  // Re-pin framing: currents/camera drift during settle must not move the shot.
  if (name === 'cover') {
    player.x = player.inBoat.x = 820; player.y = player.inBoat.y = 1280;
    camera.x = 760; camera.y = 860; camera.zoom = 0.54;
    state.time = 10.33;
    G.chapter('RELIGHT THE BEACONS', '2 of 6 · the isles are still dark');
    state.chapterT = 4.0;
    G.toast('Storm squall — the sail pulls hard!');
  } else if (name === 'boat') {
    player.x = player.inBoat.x = 2100; player.y = player.inBoat.y = 1030;
    camera.x = 2220; camera.y = 930; camera.zoom = 0.78;
    G.chapter('SAIL THE CURRENTS', 'Mangrove Current + north-east wind');
    state.chapterT = 4.0;
    G.toast('Mangrove Current + north-east wind — full sail!');
  } else if (name === 'guide') {
    player.x = 792; player.y = 548; camera.x = 860; camera.y = 520; camera.zoom = 0.92;
    G.chapter('FIELD GUIDE', '5/8 · the Ember Kid is near');
    state.chapterT = 4.0;
    G.toast('Lookout stamped — Cinderpeak charted ✦');
  } else if (name === 'beacon') {
    player.x = 2585; player.y = 1985; camera.x = 2620; camera.y = 1830; camera.zoom = 0.8;
    G.chapter('RESTORE THE ISLES', '3/7 · all six beacons relit');
    state.chapterT = 4.0;
  }
  if (name === 'boat' || name === 'cover') { // foam wake
    for (var wi = 0; wi < 9; wi++) {
      G.particles.push({ kind: 'wake',
        x: player.x - Math.cos(player.face) * (34 + wi * 30),
        y: player.y - Math.sin(player.face) * (34 + wi * 30) + Math.sin(wi * 1.4) * 7,
        r: 7 + wi * 2.6, t: wi * 0.07, life: 1.15 });
    }
    player.moving = true;
  }

  if (name === 'cover' || name === 'village' || name === 'boat' || name === 'guide') { state.toastT = 3.6; }
}
var hadSave = false;
if (SCENE) stageScene(SCENE);
else {
  hadSave = G.loadSave();
  state.mode = 'title';
  camera.x = L.clamp(player.x + 110, G.W / 2 - 120, L.WORLD.w - G.W / 2 + 120);
  camera.y = L.clamp(player.y - 140, G.H / 2 - 100, L.WORLD.h - G.H / 2 + 100);
  if (!hadSave) { player.x = 900; player.y = 1960; camera.x = 1010; camera.y = 1820; }
}
window.__kala = { state, player, boats, interact: G.interact,
  lightBeacon: G.lightBeacon, fastTravel: G.fastTravel, logic: L, version: '3.0.0' };
if (params.get('test') === '1') runSelfTest();
function runSelfTest() {
  var results = [];
  function check(name, cond) { results.push((cond ? 'PASS' : 'FAIL') + ' ' + name); }
  try {
    G.newGame(); state.mode = 'play';
    player.x = L.ELDER.x + 40; player.y = L.ELDER.y;
    G.interact(); check('dialog opens with Mara', state.mode === 'dialog');
    var guard = 0;
    while (state.mode === 'dialog' && guard++ < 8) G.advanceDialog();
    check('quest advances after Mara', state.stage === 1);
    L.BEACONS.forEach(function (b) {
      player.inBoat = null; player.x = b.x + 30; player.y = b.y + 30;
      G.interact();
    });
    check('all six beacons lit', Object.keys(state.lit).length === 6);
    check('stage reaches return-to-Mara', state.stage === 7);
    var dock = L.dockPoint(L.ISLANDS[0]);
    player.x = dock.x; player.y = dock.y;
    G.interact(); check('boards the Skiff at the dock', !!player.inBoat);
    player.x = player.inBoat.x = L.boatPoint(L.ISLANDS[0]).x;
    player.y = player.inBoat.y = L.boatPoint(L.ISLANDS[0]).y;
    G.interact(); check('steps ashore again', !player.inBoat && L.isLand(player.x, player.y));
    player.x = 900; player.y = 1960; G.keys['w'] = true;
    for (var i = 0; i < 240; i++) G.update(1 / 60);
    G.keys['w'] = false;
    check('walking moves the player and stays on land', player.y < 1960 && L.isLand(player.x, player.y));
    state.stage = 7; // return to Mara
    player.x = L.ELDER.x + 40; player.y = L.ELDER.y;
    G.interact(); guard = 0;
    while (state.mode === 'dialog' && guard++ < 8) G.advanceDialog();
    check('win screen after returning to Mara', state.mode === 'win' && state.stage === 8);
    player.inBoat = null; // fast travel (F)
    player.x = L.BEACONS[0].x + 30; player.y = L.BEACONS[0].y + 30;
    G.fastTravel();
    check('fast travel rides beacon light onward',
      L.dist(player.x, player.y, L.BEACONS[1].x, L.BEACONS[1].y) < 120);
    player.inBoat = null; state.cargo = null; state.deliveries = 0;
    var crate = L.cargoPoint(L.ISLANDS[0]);
    player.x = crate.x; player.y = crate.y;
    G.interact();
    check('cargo loads at the dock', !!state.cargo && state.cargo.to === 'lighthouse');
    var destCrate = L.cargoPoint(L.islandById(state.cargo.to));
    player.x = destCrate.x; player.y = destCrate.y; state.hp = 40;
    G.interact();
    check('cargo delivers and the harbour feeds you',
      !state.cargo && state.deliveries === 1 && state.hp === 100);
    state.mode = 'play'; // current drift
    player.inBoat = boats[0];
    player.x = boats[0].x = 1675; player.y = boats[0].y = 1735;
    var driftX = player.x, driftY = player.y;
    for (var di = 0; di < 60; di++) G.update(1 / 60);
    check('current carries the idle Skiff',
      player.x > driftX + 12 && player.y < driftY - 12);
    player.inBoat = null;
    state.shells = 13;
    check('shell upgrades active in game state',
      L.upgradesFor(state.shells).sails && L.upgradesFor(state.shells).lantern);
    check('discovery tracked visited islands', Object.keys(state.visited).length >= 1);
    player.inBoat = null; state.mode = 'play'; // field guide
    var crab = G.creatureSpot('crab');
    player.x = crab.x + 30; player.y = crab.y;
    G.interact();
    check('observing a creature stamps the field guide', !!state.seen.crab);
    var lo = L.lookoutFor('village'); // lookout stamp
    player.x = lo.x + 20; player.y = lo.y;
    G.interact();
    check('lookout charts the island and stamps the journal',
      !!state.lookouts.village && !!state.visited.village);
    player.inBoat = null; state.mode = 'play'; // restoration spends held shells
    state.shells = 5; state.spent = 0; state.restored = {};
    ['village', 'lighthouse', 'atoll'].forEach(function (id) {
      var rs = L.restoreFor(id); player.x = rs.x + 24; player.y = rs.y; G.interact(); });
    check('restoring lanterns spends shells and stays mended',
      !!state.restored.village && !!state.restored.lighthouse && state.spent === 4);
    check('mending stops when shells in hand run out', !state.restored.atoll);
    state.mode = 'play'; // neighbour errands + islander reactions
    var talkTo = function (npc) { player.x = npc.x; player.y = npc.y; G.interact();
      var lines = state.dialog ? state.dialog.lines : [];
      guard = 0; while (state.mode === 'dialog' && guard++ < 8) G.advanceDialog();
      return lines; };
    check('islander reacts to mended lanterns',
      talkTo(NPCS[1]).some(function (l) { return l.indexOf('glow again') >= 0; }));
    talkTo(NPCS[2]); // accept Sella errand
    state.cargo = null;
    var crate = L.cargoPoint(L.islandById('volcano'));
    player.x = crate.x; player.y = crate.y; G.interact();
    check('Sella errand accepted, Cinderpeak crate marked for her',
      state.errands['sella-ember'] === 1 && !!state.cargo &&
      state.cargo.goods === 'ember stones' && state.cargo.to === 'village');
    crate = L.cargoPoint(L.islandById('village'));
    player.x = crate.x; player.y = crate.y; G.interact();
    var shellsBefore = state.shells; talkTo(NPCS[2]);
    check('ember delivery + report gifts Sella shell',
      state.errands['sella-ember'] === 3 && state.shells === shellsBefore + 1);
    state.seen.moth = true; talkTo(NPCS[6]); talkTo(NPCS[3]);
    check('moth news + mended lanterns finish Pip/Ivo errands',
      state.errands['pip-moth'] === 3 && state.errands['ivo-lanterns'] === 3);
    var wnd = L.windAt(state.time);
    check('tailwind beats headwind', L.windBoost(wnd, wnd.x, wnd.y) >
      L.windBoost(wnd, -wnd.x, -wnd.y));
    G.save(); // save round-trip
    var back = L.parseSave(localStorage.getItem(G.SAVE_KEY));
    check('save persists stage and lit beacons', !!back && back.stage === 8 && back.lit.length === 6);
    check('save persists field guide and lookouts',
      !!back && back.seen.indexOf('crab') >= 0 && back.lookouts.indexOf('village') >= 0);
    check('save persists mended lanterns and shells spent',
      !!back && back.restored.indexOf('village') >= 0 && back.spent === 4);
    check('save persists finished errands',
      !!back && back.errands['sella-ember'] === 3 && back.errands['ivo-lanterns'] === 3);
    localStorage.removeItem(G.SAVE_KEY);
    G.newGame(); state.mode = 'title';
  } catch (err) {
    results.push('FAIL exception: ' + err.message);
  }
  var div = document.createElement('div');
  div.id = 'test-results'; div.textContent = results.join('\n');
  document.body.appendChild(div);
  document.title = results.some(function (r) { return r.indexOf('FAIL') === 0; }) ? 'KALA TEST FAIL' : 'KALA TEST PASS';
}
var lastTs = 0;
function frame(ts) {
  var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts; G.update(dt); G.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
