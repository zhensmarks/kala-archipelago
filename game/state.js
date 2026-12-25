// Kala Archipelago — state and world population.
(function () {
'use strict';
var L = window.KalaLogic;
var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d');
if (!ctx) { document.getElementById('fallback').hidden = false; window.KalaGame = {}; return; }
var params = new URLSearchParams(location.search);
var SCENE = params.get('scene') || ''; // staging cover|village|boat|map|beacon
var W = 1280, H = 800, G;
var GOLD = '#ffd166';
function fill(colour) { ctx.fillStyle = colour; }
function pen(colour, width) { ctx.strokeStyle = colour; if (width) ctx.lineWidth = width; }
function beginPath() { ctx.beginPath(); }
function rgba(r, g, b, a) { return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
function resize() {
  W = window.innerWidth; H = window.innerHeight; canvas.width = W; canvas.height = H;
  if (G) { G.W = W; G.H = H; }
}
window.addEventListener('resize', resize); resize();
var SAVE_KEY = 'kala-archipelago-save-v1';
var state = {
  mode: 'title', prevMode: 'play', // title|play|pause|help|map|dialog|win|journal
  stage: 0, shells: 0, taken: {}, lit: {}, hp: 100, stamina: 100,
  dayT: 0.16, weather: 'clear', weatherT: 50, // dayT: 0 dawn, .25 noon, .5 dusk
  time: 0, playSeconds: 0, toast: '', toastT: 0, banner: '', bannerT: 0,
  chapter: '', chapterSub: '', chapterT: 0, currentsSeen: {},
  dialog: null, hurtT: 0, won: false, clickTarget: null, muted: false,
  visited: { village: true }, hopT: 0, shakeT: 0, cargo: null, deliveries: 0,
  currentId: '', seen: {}, lookouts: {}, spent: 0, restored: {}, errands: {}
};
var player = { x: 900, y: 1960, vx: 0, vy: 0, dir: 1, face: -Math.PI / 2, walk: 0, moving: false, inBoat: null, speed: 0 };
var camera = { x: player.x, y: player.y, zoom: 1 };
var mouse = { x: W / 2, y: H / 2, down: false }, keys = {};
var particles = [], birds = [], clouds = [], stars = [];
var rngAmbient = L.mulberry32(20261225);
for (var si = 0; si < 140; si++) stars.push({ x: rngAmbient(), y: rngAmbient() * 0.7, r: rngAmbient() * 1.4 + 0.4, tw: rngAmbient() * 6.28 });
for (var ci = 0; ci < 9; ci++) clouds.push({ x: rngAmbient() * L.WORLD.w, y: rngAmbient() * L.WORLD.h, s: 0.7 + rngAmbient() * 1.1, v: 6 + rngAmbient() * 8 });
for (var bi = 0; bi < 5; bi++) birds.push({ x: rngAmbient() * L.WORLD.w, y: rngAmbient() * L.WORLD.h, a: rngAmbient() * 6.28, v: 34 + rngAmbient() * 22, flap: rngAmbient() * 6.28 });
var turtles = [ { x: 1520, y: 980, a: 0.4, ph: 0 }, { x: 2280, y: 1620, a: 2.6, ph: 2 },
  { x: 620, y: 1420, a: 5.6, ph: 4 }, { x: 2050, y: 760, a: 1.2, ph: 1 } ];
var butterflies = [];
for (var fi = 0; fi < 14; fi++) butterflies.push({
  hx: 0, hy: 0, x: 0, y: 0, ph: rngAmbient() * 6.28, c: ['#ff8fab', '#ffd166', '#c9b8ff', '#7fd8e8'][fi % 4] });
var LANTERNS = [[820, 1785], [985, 1785], [820, 1925], [985, 1925], [900, 1695],
  [1150, 1760], [700, 1850], [1085, 1990], [760, 1995]];
L.ISLANDS.forEach(function (isl) {
  var dp = L.dockPoint(isl);
  LANTERNS.push([dp.x - Math.cos(isl.dockAngle) * 60, dp.y - Math.sin(isl.dockAngle) * 60]); });
var critters = [ { id: 'crab', x: 2070, y: 1260, hx: 2070, hy: 1260, ph: 0 },
{ id: 'kid', x: 760, y: 520, hx: 760, hy: 520, ph: 2 },
{ id: 'frog', x: 2470, y: 650, hx: 2470, hy: 650, ph: 4 },
{ id: 'moth', x: 900, y: 1660, hx: 900, hy: 1660, ph: 1 } ]; function creatureSpot(id) {
if (id === 'gull') return birds[0]; if (id === 'turtle') return turtles[0];
if (id === 'jelly') return jellies[0]; if (id === 'butterfly') return butterflies[0];
for (var i = 0; i < critters.length; i++) if (critters[i].id === id) return critters[i]; return null; }
var HOUSES = [ [700, 1700, 86, '#b5533c', '#f3e2c2'], [1085, 1690, 92, '#2e7d74', '#f6ead0'],
  [655, 1925, 80, '#c98a2d', '#f3e2c2'], [1120, 1945, 88, '#7a4a8c', '#efe3cc'],
  [760, 2055, 84, '#b5533c', '#f6ead0'], [1045, 2075, 78, '#2e7d74', '#f3e2c2'],
  [520, 1810, 76, '#c98a2d', '#efe3cc'], [1275, 1835, 80, '#b5533c', '#f6ead0'],
  [1660, 1475, 72, '#2e7d74', '#f3e2c2'], [1955, 1440, 70, '#c98a2d', '#f6ead0'],
  [700, 700, 74, '#8c4a3a', '#e8d8bc'], [2580, 820, 72, '#3f6d4e', '#e6dcc0'],
  [2870, 760, 68, '#3f6d4e', '#efe3cc'], [2560, 2050, 70, '#6d5a8c', '#e8dcc0'],
  [2900, 2020, 74, '#6d5a8c', '#efe3cc'], [1740, 2265, 66, '#b5533c', '#f3e2c2'] ];
var STALLS = [ [985, 1835, '#d94f4f'], [1025, 1905, '#2e9d8f'], [790, 1935, '#e8a13a'],
  [715, 1845, '#7a4a8c'], [960, 1685, '#2e9d8f'] ];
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
  return { x: p.x, y: p.y, a: isl.dockAngle + Math.PI / 2, island: isl.id, vx: 0, vy: 0 }; });
var npcBoat = { t: 0.25, x: 1500, y: 1500, a: 0 };
var LAVA = [[1030, 560, 46], [1120, 700, 38], [900, 660, 34], [1250, 560, 30]], jellies = [];
(function () {
  var r = L.mulberry32(99);
  var spots = [[1500, 1050], [1250, 1250], [2150, 1000], [2300, 1500], [1500, 1950], [700, 1350]];
  spots.forEach(function (s, i) { jellies.push({ x: s[0], y: s[1], ph: r() * 6.28, r: 20 + r() * 8, id: i }); }); })();
// 24 glow shells, seeded stable
var shells = [];
(function () {
  var r = L.mulberry32(4242), guard = 0;
  while (shells.length < 24 && guard++ < 6000) {
    var isl = L.ISLANDS[Math.floor(r() * L.ISLANDS.length)];
    var x = isl.cx + (r() * 2 - 1) * isl.rx * 0.88, y = isl.cy + (r() * 2 - 1) * isl.ry * 0.88;
    if (!L.isLand(x, y)) continue; if (L.dist(x, y, 900, 1850) < 150) continue;
    var ok = true;
    for (var i = 0; i < shells.length; i++) if (L.dist(x, y, shells[i].x, shells[i].y) < 170) { ok = false; break; }
    if (ok) shells.push({ x, y, id: shells.length, ph: r() * 6.28 }); } })();
var trees = [], rocks = [], flowers = [];
(function () {
  L.ISLANDS.forEach(function (isl) {
    var r = L.mulberry32(isl.seed * 131), n = Math.round(isl.rx * isl.ry / 9000);
    for (var i = 0; i < n; i++) {
      var x = isl.cx + (r() * 2 - 1) * isl.rx * 0.94, y = isl.cy + (r() * 2 - 1) * isl.ry * 0.94;
      var d = L.ellipseDist(isl, x, y); if (d > 0.97) continue;
      var clear = true;
      HOUSES.forEach(function (h) { if (L.dist(x, y, h[0], h[1]) < 95) clear = false; });
      L.BEACONS.forEach(function (b) { if (L.dist(x, y, b.x, b.y) < 110) clear = false; });
      if (L.dist(x, y, 900, 1850) < 190) clear = false; if (!clear) continue;
      var kind = isl.kind === 'mangrove' ? 'mangrove'
        : isl.kind === 'volcano' ? (d < 0.45 ? 'pine' : 'leafy') : d > 0.78 ? 'palm' : (r() < 0.35 ? 'palm' : 'leafy');
      trees.push({ x, y, s: 0.8 + r() * 0.55, kind, ph: r() * 6.28 }); }
    for (var j = 0; j < 14; j++) {
      var fx = isl.cx + (r() * 2 - 1) * isl.rx * 0.85, fy = isl.cy + (r() * 2 - 1) * isl.ry * 0.85;
      if (L.isLand(fx, fy)) flowers.push({ x: fx, y: fy, c: ['#ff8fab', '#ffd166', '#f6f0ff', '#ff7b54'][Math.floor(r() * 4)] }); }
    for (var k = 0; k < 7; k++) {
      var a = r() * 6.28, p = L.shorePoint(isl, a, 0.99 + r() * 0.05);
      rocks.push({ x: p.x, y: p.y, s: 0.6 + r() * 1.1, ph: r() * 6.28 }); } });
  trees.sort(function (a, b) { return a.y - b.y; });
  butterflies.forEach(function (bf, i) {
    var f = flowers[(i * 37) % Math.max(1, flowers.length)] || { x: 900, y: 1850 };
    bf.hx = bf.x = f.x; bf.hy = bf.y = f.y; }); })();
window.KalaGame = G = { L, canvas, ctx, params, SCENE, W, H, SAVE_KEY, state, player, camera, mouse, keys, particles, birds, clouds, stars, rngAmbient, turtles, butterflies, LANTERNS, critters, creatureSpot, HOUSES, STALLS, NPCS, boats, npcBoat, LAVA, jellies, shells, trees, rocks, flowers, labelQueue: [], audioUnlocked: false, GOLD, fill, pen, beginPath, rgba };
})();
