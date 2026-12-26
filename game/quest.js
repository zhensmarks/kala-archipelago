(function () {
'use strict';
var G = window.KalaGame;
if (!G.ctx) return;
var { L, state, player, camera, NPCS, boats, rngAmbient } = G;
function screenToWorld(sx, sy) {
  return { x: camera.x + (sx - G.W / 2) / camera.zoom, y: camera.y + (sy - G.H / 2) / camera.zoom };
}
function toast(msg) { state.toast = msg; state.toastT = 3.6; }
function banner(msg) { state.banner = msg; state.bannerT = 3.2; }
function chapter(title, sub) {
  state.chapter = title; state.chapterSub = sub || ''; state.chapterT = 4.2;
  state.bannerT = 0;
}
function spawnRing(x, y) { G.particles.push({ kind: 'ring', x, y, t: 0, life: 0.6 }); }
function burst(x, y, colour, n, speed) {
  for (var i = 0; i < n; i++) {
    var a = rngAmbient() * 6.28, v = (0.3 + rngAmbient() * 0.7) * (speed || 90);
    G.particles.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: 0.7 + rngAmbient() * 0.7, c: colour });
  }
}
function nearestCreature(maxD) { var best = null, bestD = maxD; L.WILDLIFE.forEach(function (w) {
if (state.seen[w.id]) return; var spot = G.creatureSpot(w.id); if (!spot) return;
var d = L.dist(player.x, player.y, spot.x, spot.y);
if (d < bestD) { bestD = d; best = { kind: 'observe', creature: w, spot,
label: 'Observe the ' + w.name }; } }); return best; }
function nearestInteractable() {
  if (player.onWhale) {
    var near = L.nearestIsland(player.x, player.y);
    var lo = L.lookoutFor(near.island.id);
    var canLand = L.isLand(player.x, player.y) || L.dist(player.x, player.y, lo.x, lo.y) < 620;
    return { kind: 'whale-land', label: canLand
      ? 'Land the sky-whale on ' + near.island.name.split(' · ')[0]
      : 'Sky-whale — fly over an isle to land (E)' };
  }
  if (player.inBoat) {
    var sea = nearestCreature(130); if (sea) return sea;
    for (var a = 0; a < 16; a++) {
      var ang = a / 16 * 6.28;
      var x = player.x + Math.cos(ang) * 78, y = player.y + Math.sin(ang) * 78;
      if (L.isLand(x, y)) return { kind: 'disembark', x, y, label: 'Step ashore' };
    }
    return null;
  }
  var best = null, bestD = 92;
  NPCS.forEach(function (n) {
    var d = L.dist(player.x, player.y, n.x, n.y);
    if (d < bestD) { bestD = d; best = { kind: 'npc', npc: n, label: 'Talk to ' + n.name }; } });
  L.BEACONS.forEach(function (b, i) {
    var d = L.dist(player.x, player.y, b.x, b.y), lit = !!state.lit[b.id];
    if (d < 105 && d < bestD + 20) {
      bestD = d;
      best = lit ? { kind: 'beacon-lit', beacon: b, label: b.name + ' — burning bright' }
                 : { kind: 'beacon', beacon: b, index: i, label: 'Relight the ' + b.name };
    }
  });
  boats.forEach(function (b) {
    var d = L.dist(player.x, player.y, b.x, b.y);
    if (d < 110 && d < bestD + 30) { bestD = d; best = { kind: 'boat', boat: b, label: 'Board the Skiff' }; } });
  L.ISLANDS.forEach(function (isl) {
    var cp = L.cargoPoint(isl), d = L.dist(player.x, player.y, cp.x, cp.y);
    if (d >= 88 || d >= bestD - 18) return;
    if (state.cargo && state.cargo.to === isl.id) {
      bestD = d; best = { kind: 'cargo-deliver', island: isl, label: 'Deliver ' + state.cargo.goods };
    } else if (!state.cargo) {
      var offer = L.errandCargo(state.errands, L.cargoOffer(isl.id, state.deliveries)); bestD = d;
      best = { kind: 'cargo-pickup', island: isl, offer,
               label: 'Load cargo: ' + offer.goods + ' → ' + L.islandById(offer.to).name.split(' · ')[0] };
    } });
  L.LOOKOUTS.forEach(function (lo) {
    var d = L.dist(player.x, player.y, lo.x, lo.y);
    if (d < 86 && d < bestD) {
      bestD = d;
      var canCall = state.lookouts[lo.island] &&
        L.whaleCanCall(Object.keys(state.lit), lo.island) && G.whale.mode === 'orbit';
      best = { kind: 'lookout', lookout: lo,
        label: canCall ? 'Call the sky-whale'
          : state.lookouts[lo.island] ? 'Look out over ' + L.islandById(lo.island).name.split(' · ')[0]
          : 'Climb the lookout' };
    } });
  L.PHOTOS.forEach(function (ph) {
    var d = L.dist(player.x, player.y, ph.x, ph.y);
    if (d < 78 && d < bestD + 10) { bestD = d;
      best = { kind: 'photo', photo: ph,
        label: (state.photos[ph.island] ? 'Photo again: ' : 'Take a photo: ') + ph.name }; } });
  L.RESTORES.forEach(function (rs) { if (state.restored[rs.island]) return;
    var d = L.dist(player.x, player.y, rs.x, rs.y);
    if (d >= 88 || d >= bestD) return; bestD = d;
    var held = L.heldShells(state.shells, state.spent);
    best = { kind: 'restore', site: rs, label: held >= L.RESTORE_COST
      ? 'Restore the ' + rs.name + ' (' + L.RESTORE_COST + ' shells)'
      : 'Old lanterns — need ' + L.RESTORE_COST + ' shells held (' + held + ')' }; });
  var critter = nearestCreature(105);
  if (critter && (!best || L.dist(player.x, player.y, critter.spot.x, critter.spot.y) < bestD - 6)) best = critter;
  return best;
}
function interact() {
  var it = nearestInteractable(); if (!it) return;
  if (it.kind === 'npc') openDialog(it.npc);
  else if (it.kind === 'boat') {
    player.inBoat = it.boat; player.x = it.boat.x; player.y = it.boat.y;
    state.clickTarget = null; state.hopT = 0.45; G.splash();
    burst(player.x, player.y + 10, '#bfeaf2', 16, 70);
    toast('Aboard the Skiff — WASD to sail, E to step ashore');
  } else if (it.kind === 'disembark') {
    player.inBoat = null; player.x = it.x; player.y = it.y; state.clickTarget = null;
    state.hopT = 0.45; G.splash(); burst(player.x, player.y + 8, '#ffe9a8', 10, 55);
  } else if (it.kind === 'cargo-pickup') {
    state.cargo = it.offer; burst(player.x, player.y - 16, '#ffe9a8', 18, 80); G.chime([659, 880]);
    toast('Cargo loaded: ' + it.offer.goods + ' for ' + L.islandById(it.offer.to).name + ' — sail it there!');
  } else if (it.kind === 'cargo-deliver') {
    var goods = state.cargo.goods; state.cargo = null; state.deliveries++;
    state.hp = 100; state.stamina = 100;
    burst(player.x, player.y - 20, '#ffd166', 42, 130); G.fanfare(); banner('Cargo delivered!');
    var sella = L.ERRANDS[0];
    if (state.errands[sella.id] === 1 && goods === sella.goods && it.island.id === sella.to) {
      state.errands[sella.id] = 2;
      toast('Ember stones ashore — Sella at the forge will want to hear this!');
    } else toast(goods + ' delivered — the harbour feeds you. Deliveries: ' +
          state.deliveries + (state.deliveries === 3 ? ' · Harbour Runner!' : ''));
  } else if (it.kind === 'observe') { state.seen[it.creature.id] = true;
  var nSeen = L.sightingCount(Object.keys(state.seen));
  burst(it.spot.x, it.spot.y - 18, '#c9f2c0', 26, 95); G.chime([880, 1174]);
  chapter('FIELD GUIDE', nSeen + '/8 · ' + it.creature.name);
  toast('Field guide: ' + it.creature.name + ' of ' + it.creature.habitat +
  ' — ' + nSeen + ' of 8 observed' + (nSeen === 4 ? ' · Field Naturalist!' : '') +
  (it.creature.id === 'moth' && state.errands['pip-moth'] === 1
    ? ' Pip will want this news!' : ''));
  } else if (it.kind === 'whale-land') { landWhale();
  } else if (it.kind === 'photo') { var ph = it.photo, fresh = !state.photos[ph.island];
  state.photos[ph.island] = true; state.flashT = 0.35;
  state.photoCard = ph.name; state.photoCardT = 4.5;
  var nPhotos = Object.keys(state.photos).length;
  burst(ph.x, ph.y - 40, '#ffffff', 22, 80); G.chime([1568, 2093]);
  chapter('PHOTO SPOTS', nPhotos + '/7 · ' + ph.name);
  toast(fresh ? 'Photo taken: ' + ph.name + ' — ' + nPhotos + ' of 7 views' +
    (nPhotos === 7 ? ' · Seven Views!' : '') : ph.name + ' — framed again, ' + nPhotos + '/7.');
  } else if (it.kind === 'lookout') { var isl = L.islandById(it.lookout.island), first = !state.lookouts[isl.id];
  if (!first && L.whaleCanCall(Object.keys(state.lit), isl.id) && G.whale.mode === 'orbit') {
    G.whale.mode = 'coming'; G.whale.tx = it.lookout.x; G.whale.ty = it.lookout.y;
    G.chime([392, 587, 784]); banner('The sky-whale answers!');
    toast('A vast shadow turns toward ' + isl.name.split(' · ')[0] + ' — hold on…');
  } else {
  state.lookouts[isl.id] = true; state.visited[isl.id] = true; state.hopT = 0.45;
  burst(it.lookout.x, it.lookout.y - 60, '#ffe9a8', 24, 90); G.chime([659, 880, 1046]); banner(isl.name);
  toast(first ? 'Charted from the lookout — ' + Object.keys(state.lookouts).length +
  ' of 7 lookouts' + (L.whaleCanCall(Object.keys(state.lit), isl.id)
    ? ' · press E again to call the sky-whale' : ' · light this beacon to call the sky-whale')
  : 'The whole strait in view — light this beacon to call the sky-whale.'); }
  } else if (it.kind === 'restore') { var rs = it.site;
    if (L.heldShells(state.shells, state.spent) < L.RESTORE_COST) {
      toast('Mending needs ' + L.RESTORE_COST + ' glow shells in hand.');
    } else { state.spent += L.RESTORE_COST; state.restored[rs.island] = true;
      var nMended = Object.keys(state.restored).length;
      burst(rs.x, rs.y - 46, '#ffd166', 46, 140); burst(rs.x, rs.y - 20, '#ff8fab', 24, 90);
      spawnRing(rs.x, rs.y + 8); G.fanfare();
      chapter('RESTORE THE ISLES', nMended + '/7 · ' + rs.name);
      toast('The ' + rs.name + ' glow again — mended for good. ' +
        L.heldShells(state.shells, state.spent) + ' shells still in hand' +
        (rs.island === 'lighthouse' && state.errands['ivo-lanterns'] === 1
          ? ' — tell Ivo!' : nMended === 3 ? ' · Isle Mender!' : '.')); }
  } else if (it.kind === 'beacon') lightBeacon(it.beacon, it.index);
  else if (it.kind === 'beacon-lit') {
    var nxt = L.nextLitBeacon(Object.keys(state.lit), it.beacon.id);
    toast(nxt ? it.beacon.name + ' burns bright — press F to ride its light to ' + nxt.name
              : it.beacon.name + ' burns bright over the water.');
  }
  G.save();
}
function mountWhale() {
  player.onWhale = true; player.inBoat = null; state.clickTarget = null;
  player.x = G.whale.x; player.y = G.whale.y; state.hopT = 0.5;
  state.whaleRides++;
  chapter('RIDE THE SKY-WHALE', 'WASD to fly · E to land on an isle');
  toast('Aboard the sky-whale — the whole archipelago below you!');
  G.fanfare(); G.save();
}
function landWhale() {
  var near = L.nearestIsland(player.x, player.y), lo = L.lookoutFor(near.island.id);
  if (!L.isLand(player.x, player.y)) {
    if (L.dist(player.x, player.y, lo.x, lo.y) >= 620) {
      toast('Too far out to sea — fly over an isle, then press E to land.'); return; }
    player.x = lo.x + 30; player.y = lo.y + 36;
  }
  player.onWhale = false; state.clickTarget = null; state.hopT = 0.5;
  state.visited[near.island.id] = true;
  G.whale.mode = 'leave';
  burst(player.x, player.y - 24, '#bfeaf2', 30, 100); G.chime([784, 587]);
  banner(near.island.name);
  toast('The sky-whale sets you down and circles away. Call it again from any lit lookout.');
  G.save();
}
function fastTravel() {
  if (player.onWhale) { toast('You are already flying — land with E first.'); return; }
  if (player.inBoat) { toast('Step ashore first — beacon light carries walkers.'); return; }
  var here = null;
  L.BEACONS.forEach(function (b) {
    if (state.lit[b.id] && L.dist(player.x, player.y, b.x, b.y) < 130) here = b; });
  if (!here) { toast('Stand by a lit beacon and press F to ride its light.'); return; }
  var dest = L.nextLitBeacon(Object.keys(state.lit), here.id);
  if (!dest) { toast('Light a second beacon before the light can carry you.'); return; }
  burst(player.x, player.y - 20, '#ffd166', 36, 130);
  player.x = dest.x + 46; player.y = dest.y + 42; state.clickTarget = null;
  state.hopT = 0.5; state.shakeT = 0.25; burst(player.x, player.y - 20, '#fff3c4', 36, 130);
  banner(dest.name); G.chime([784, 1046, 1318]); toast('The light carries you to ' + dest.name + '.');
  camera.x = player.x; camera.y = player.y; G.save();
}
function catchUpQuest() {
  var guard = 0;
  while (state.stage >= 1 && state.stage <= 6 && state.lit[L.BEACONS[state.stage - 1].id] && guard++ < 8) {
    var nx = L.advanceQuest(state.stage, 'light:' + L.BEACONS[state.stage - 1].id);
    if (nx === state.stage) break; state.stage = nx; }
}
function lightBeacon(beacon, index) {
  state.lit[beacon.id] = true;
  burst(beacon.x, beacon.y - 40, '#ffd166', 70, 190); burst(beacon.x, beacon.y - 40, '#fff3c4', 36, 110);
  burst(beacon.x, beacon.y - 90, '#ff8fab', 26, 150);
  spawnRing(beacon.x, beacon.y + 10); spawnRing(beacon.x, beacon.y + 10);
  state.shakeT = 0.35; G.fanfare();
  var before = state.stage;
  state.stage = L.advanceQuest(state.stage, 'light:' + beacon.id); catchUpQuest();
  chapter('RELIGHT THE BEACONS',
    Object.keys(state.lit).length + ' of 6 · ' + beacon.name);
  if (state.stage !== before) {
    toast(state.stage >= 7 ? 'All six beacons burn! Return to Mara.' : 'New objective: ' + L.QUESTS[state.stage].text);
  } else toast(beacon.name + ' lit early — the isles notice.');
  G.save();
}
function errandStats() { return { seen: Object.keys(state.seen),
  restored: Object.keys(state.restored) }; }
function reactionLine(npc) {
  var isle = L.nearestIsland(npc.x, npc.y).island.id;
  if (state.restored[isle]) return 'And look — our old lanterns glow again, ' +
    'mended by your hands. We walk taller at dusk.';
  if (state.lit[isle]) return 'Our beacon burns again, thanks to you — ' +
    'ships find us now, and so does the morning.';
  return null;
}
var ERRAND_LINES = {
'sella-ember': ['Sailor, a favour? My forge is cold — it wants ember stones. ' +
'Load a crate at Cinderpeak dock and deliver it here; the harbour board marks it for me.',
'Ember stones — Cinderpeak dock, crate for Lanternwick. My forge holds its breath.',
'Ember stones! Feel that heat — the forge sings tonight.',
'Take this glow shell; supper is on me, good neighbour.'],
'pip-moth': ['Tell me truly — do dusk moths still dance round the Lanternwick ' +
'lanterns? Watch one up close at dusk, field-guide style, then bring me the news.',
'No moth news yet? Dusk, Lanternwick, lantern light — they cannot resist it.',
'Still dancing! Ha — the old isle keeps its promises.',
'A glow shell from the mill stores, and eat before you sail.'],
'ivo-lanterns': ['Our dock lanterns have been dark since the storm, sailor — ' +
'boats feel for the pier like blind men. Mend them: two glow shells in hand does it.',
'The dock lanterns, sailor — two shells held, and Gullspire welcomes boats again.',
'A lit pier again! Forty years I waited for a sight half as kind.',
'A glow shell for your trouble; my kettle is always on for you.'] };
function openDialog(npc) {
  state.mode = 'dialog';
  var lines = ((npc.linesAfter && Object.keys(state.lit).length >= 6)
    ? npc.linesAfter : npc.lines).slice();
  var reaction = reactionLine(npc), errand = L.errandForNpc(npc.name), action = null;
  if (errand) {
    var status = L.errandStatus(errand, state.errands[errand.id], errandStats());
    var talk = ERRAND_LINES[errand.id];
    if (status === 0 && L.errandStatus(errand, 1, errandStats()) === 2) {
      lines = [talk[0]].concat(talk.slice(2)); action = 'complete';
    } else if (status === 0) { lines = [lines[0], talk[0]]; action = 'accept'; }
    else if (status === 1) lines = [talk[1]];
    else if (status === 2) { lines = talk.slice(2); action = 'complete'; }
    else lines.push('A good neighbour, you are. The kettle remembers.');
    if (reaction && status !== 2) lines.push(reaction);
  } else if (reaction) lines.push(reaction);
  state.dialog = { npc, line: 0, lines, errand, action }; G.beep(580, 0.08, 'triangle');
}
function advanceDialog() {
  var d = state.dialog; if (!d) { state.mode = 'play'; return; }
  d.line++; if (d.line >= (d.lines || d.npc.lines).length) closeDialog();
  else G.beep(580, 0.06, 'triangle');
}
function closeDialog() {
  var dlg = state.dialog || {}, npc = dlg.npc, errand = dlg.errand, action = dlg.action;
  state.dialog = null; state.mode = 'play';
  if (errand && action === 'accept') {
    state.errands[errand.id] = 1; G.chime([659, 880]);
    banner('Errand: ' + errand.title);
    toast(errand.short + ' (journal J)');
    G.save();
  } else if (errand && action === 'complete') {
    state.errands[errand.id] = 3;
    state.shells++; state.hp = 100; state.stamina = 100;
    burst(player.x, player.y - 24, '#ffd166', 44, 135); G.fanfare();
    banner('Errand complete!  ' + errand.title);
    var doneN = L.ERRANDS.filter(function (e) { return state.errands[e.id] === 3; }).length;
    toast('+1 glow shell from ' + errand.npc + ', and a hearty meal. Errands: ' +
      doneN + ' of 3' + (doneN === 3 ? ' · Good Neighbour!' : ''));
    G.save();
  }
  if (npc && npc.elder) {
    var before = state.stage;
    state.stage = L.advanceQuest(state.stage, 'talk-elder'); catchUpQuest();
    if (state.stage !== before && state.stage === 1) {
      banner('Quest: Relight the Lantern Isles');
      toast('Mara gave you the Sailor\'s Lantern.');
      G.chime([659, 784]);
    } else if (state.stage === 8 && !state.won) {
      state.won = true; state.mode = 'win';
      G.chime([523, 659, 784, 1046, 1318]);
      burst(player.x, player.y - 30, '#ffd166', 60, 170);
    }
    G.save();
  }
}
Object.assign(G, { screenToWorld, toast, banner, chapter, spawnRing, burst, nearestCreature, errandStats,
  nearestInteractable, interact, mountWhale, landWhale, fastTravel, catchUpQuest, lightBeacon, openDialog,
  advanceDialog, closeDialog });
})();
