(function () {
'use strict';
var G = window.KalaGame;
if (!G.ctx) return;
var { L, SCENE, SAVE_KEY, state, player, boats } = G;
function save() {
  if (SCENE) return; try {
    localStorage.setItem(SAVE_KEY, L.serializeSave({
      x: player.x, y: player.y, stage: state.stage, shells: state.shells,
      taken: Object.keys(state.taken).map(Number), lit: Object.keys(state.lit),
      visited: Object.keys(state.visited), hp: state.hp, playSeconds: state.playSeconds,
      deliveries: state.deliveries, cargo: state.cargo,
      seen: Object.keys(state.seen), lookouts: Object.keys(state.lookouts),
      spent: state.spent, restored: Object.keys(state.restored), errands: state.errands,
      photos: Object.keys(state.photos), whaleRides: state.whaleRides
    }));
  } catch (e) { }
}
function loadSave() {
  try {
    var s = L.parseSave(localStorage.getItem(SAVE_KEY)); if (!s) return false;
    player.x = s.x; player.y = s.y; state.stage = s.stage;
    state.shells = s.shells; state.hp = s.hp; state.playSeconds = s.playSeconds;
    s.taken.forEach(function (id) { state.taken[id] = true; });
    (s.lit || []).forEach(function (id) { state.lit[id] = true; });
    state.visited = { village: true };
    (s.visited || []).forEach(function (id) { state.visited[id] = true; });
    state.deliveries = s.deliveries || 0; state.cargo = s.cargo || null;
    state.seen = {}; (s.seen || []).forEach(function (id) { state.seen[id] = true; });
    state.lookouts = {}; (s.lookouts || []).forEach(function (id) { state.lookouts[id] = true; });
    state.spent = s.spent || 0; state.restored = {};
    (s.restored || []).forEach(function (id) { state.restored[id] = true; });
    state.errands = s.errands || {};
    state.photos = {}; (s.photos || []).forEach(function (id) { state.photos[id] = true; });
    state.whaleRides = s.whaleRides || 0;
    if (state.stage >= 8) state.won = true; return true;
  } catch (e) { return false; }
}
function newGame() {
  player.x = 900; player.y = 1960; player.inBoat = null; player.onWhale = false;
  G.whale.mode = 'orbit';
  state.stage = 0; state.shells = 0; state.taken = {}; state.lit = {}; state.hp = 100;
  state.stamina = 100; state.playSeconds = 0; state.won = false; state.dayT = 0.16;
  state.visited = { village: true }; state.cargo = null; state.deliveries = 0; state.currentId = '';
  state.seen = {}; state.lookouts = {}; state.spent = 0; state.restored = {}; state.errands = {};
  state.photos = {}; state.whaleRides = 0; state.flashT = 0; state.photoCardT = 0;
  boats.forEach(function (b, i) { var p = L.boatPoint(L.ISLANDS[i]); b.x = p.x; b.y = p.y; }); save();
}
Object.assign(G, { save, loadSave, newGame });
})();
