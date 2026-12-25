// KALA ARCHIPELAGO — pure world logic (no DOM).
(function (root) {
'use strict';
var WORLD = { w: 3400, h: 2500 };
// Ellipse islands; dockAngle: centre to dock.
var ISLANDS = [
{ id: 'village', name: 'Emberfall Isle · Lanternwick', cx: 900, cy: 1850, rx: 620, ry: 420, kind: 'village', dockAngle: -0.35, seed: 11 },
{ id: 'lighthouse', name: 'Gullspire Rock', cx: 380, cy: 1120, rx: 290, ry: 230, kind: 'rock', dockAngle: 0.65, seed: 23 },
{ id: 'atoll', name: 'Tideglass Atoll', cx: 1800, cy: 1350, rx: 440, ry: 310, kind: 'atoll', dockAngle: Math.PI, seed: 37 },
{ id: 'volcano', name: 'Cinderpeak', cx: 950, cy: 500, rx: 560, ry: 380, kind: 'volcano', dockAngle: 0.95, seed: 41 },
{ id: 'mangrove', name: 'Verdant Crown', cx: 2720, cy: 650, rx: 560, ry: 400, kind: 'mangrove', dockAngle: 2.45, seed: 53 },
{ id: 'ruins', name: 'Nocturne Isle', cx: 2720, cy: 1900, rx: 580, ry: 420, kind: 'ruins', dockAngle: -2.45, seed: 67 },
{ id: 'turtle', name: 'Mistral Steps', cx: 1800, cy: 2180, rx: 370, ry: 230, kind: 'cay', dockAngle: -Math.PI / 2, seed: 71 } ];
// Six beacons, quest order.
var BEACONS = [
{ id: 'village', island: 'village', name: 'Lanternwick Lantern', x: 900, y: 1760, kind: 'lantern' },
{ id: 'lighthouse', island: 'lighthouse', name: 'Gullspire Beacon', x: 380, y: 1060, kind: 'lighthouse' },
{ id: 'atoll', island: 'atoll', name: 'Drowned Gate Beacon', x: 1800, y: 1270, kind: 'shrine' },
{ id: 'volcano', island: 'volcano', name: 'Ashen Beacon', x: 1210, y: 640, kind: 'shrine' },
{ id: 'mangrove', island: 'mangrove', name: 'Mother Mangrove Beacon', x: 2720, y: 590, kind: 'tower' },
{ id: 'ruins', island: 'ruins', name: 'The First Lantern', x: 2720, y: 1820, kind: 'ruins' } ];
var ELDER = { x: 812, y: 1846, island: 'village' };
// Quest chain; target via objectiveFor(stage).
var QUESTS = [
{ title: 'Relight the Lantern Isles', text: 'Meet Mara the ferryman in Lanternwick' },
{ title: 'First Light', text: 'Relight the Lanternwick lantern (E)' },
{ title: 'The Dark Shore', text: 'Sail to Gullspire Rock — relight its beacon' },
{ title: 'The Drowned Gate', text: 'Sail to Tideglass Atoll — wake the Drowned Gate' },
{ title: 'Ashes and Embers', text: 'Cross Cinderpeak — relight the Ashen Beacon' },
{ title: 'The Mother Mangrove', text: 'Sail to Verdant Crown — light the Mother Mangrove' },
{ title: 'The First Lantern', text: 'Nocturne Isle: wake the First Lantern' },
{ title: 'The Lantern Isles', text: 'Return to Mara in Lanternwick' } ];
function byId(list, id, key) {
for (var i = 0; i < list.length; i++) if (list[i][key || 'id'] === id) return list[i];
return null; }
function islandById(id) { return byId(ISLANDS, id); }
function beaconById(id) { return byId(BEACONS, id); }
// Normalised ellipse distance: <1 inside.
function ellipseDist(island, x, y) {
var dx = (x - island.cx) / island.rx, dy = (y - island.cy) / island.ry;
return Math.sqrt(dx * dx + dy * dy); }
function nearestIsland(x, y) { var best = null, bestD = Infinity;
for (var i = 0; i < ISLANDS.length; i++) { var d = ellipseDist(ISLANDS[i], x, y);
if (d < bestD) { bestD = d; best = ISLANDS[i]; } }
return { island: best, dist: bestD }; }
// Walkable: just inside sand rim. Sailable: outside beach rings.
function isLand(x, y) {
if (x < 20 || y < 20 || x > WORLD.w - 20 || y > WORLD.h - 20) return false;
return nearestIsland(x, y).dist <= 0.985; }
function isWater(x, y) {
if (x < 30 || y < 30 || x > WORLD.w - 30 || y > WORLD.h - 30) return false;
return nearestIsland(x, y).dist >= 0.90; }
function shorePoint(island, angle, scale) { return {
x: island.cx + Math.cos(angle) * island.rx * scale,
y: island.cy + Math.sin(angle) * island.ry * scale }; }
function dockPoint(island) { return shorePoint(island, island.dockAngle, 1.0); }
function boatPoint(island) { return shorePoint(island, island.dockAngle, 1.13); }
// Golden-route target per stage.
function objectiveFor(stage) {
if (stage >= 1 && stage <= 6) { var b = BEACONS[stage - 1];
return { x: b.x, y: b.y, island: b.island, label: b.name, beaconId: b.id }; }
return { x: ELDER.x, y: ELDER.y, island: ELDER.island, label: 'Mara the ferryman' }; }
// Route waypoints to objective.
function routeWaypoints(px, py, stage, inBoat, localOnly) {
var obj = objectiveFor(stage), pts = [{ x: px, y: py }], here = nearestIsland(px, py);
var onObjectiveIsland = here.island && here.island.id === obj.island && here.dist <= 1.05;
if (inBoat && !onObjectiveIsland) { // via objective dock
var target = ISLANDS.filter(function (i) {
return ellipseDist(i, obj.x, obj.y) <= 1.05; })[0];
if (target) pts.push(dockPoint(target)); }
if (!inBoat && !onObjectiveIsland) {
if (here.dist <= 1.05) pts.push(dockPoint(here.island));
if (localOnly) return pts; // in-world: own dock only
var target2 = islandById(obj.island);
if (target2) pts.push(dockPoint(target2)); }
pts.push({ x: obj.x, y: obj.y }); return pts; }
// event: 'talk-elder' | 'light:<beaconId>'.
function advanceQuest(stage, event) {
if (stage === 0 && event === 'talk-elder') return 1;
if (stage >= 1 && stage <= 6 && event === 'light:' + BEACONS[stage - 1].id) return stage + 1;
if (stage === 7 && event === 'talk-elder') return 8; // finished
return stage; }
function litCount(stage) { return Math.max(0, Math.min(6, stage - 1)); }
// Deterministic RNG (stable terrain/staging).
function mulberry32(seed) { var a = seed >>> 0;
return function () { a |= 0; a = (a + 0x6D2B79F5) | 0;
var t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function dist(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }
// Stamina: sprint drains, else regens.
function stepStamina(value, sprinting, moving, dt) {
if (sprinting && moving) value -= 26 * dt; else value += (moving ? 9 : 16) * dt;
return clamp(value, 0, 100); }
// t in [0,1): 0 dawn, .25 noon.
function sunElevation(t) { return Math.sin(t * Math.PI * 2); }
function darkness(t) { return clamp(0.62 - sunElevation(t) * 0.85, 0, 0.62); }
// Glow-shell upgrades (permanent).
var UPGRADES = [
{ id: 'sails', shells: 6, name: 'Swift Sails', icon: '⛵' },
{ id: 'lantern', shells: 12, name: 'Bright Lantern', icon: '🏮' },
{ id: 'boots', shells: 18, name: 'Sure Boots', icon: '🥾' } ];
function upgradesFor(shells) {
var got = {};
UPGRADES.forEach(function (u) { got[u.id] = shells >= u.shells; });
got.boatSpeed = got.sails ? 1.28 : 1;
got.lanternRadius = got.lantern ? 1.7 : 1;
got.shellMagnet = got.lantern ? 92 : 34;
got.sprintDrain = got.boots ? 0.5 : 1;
got.sprintSpeed = got.boots ? 1.14 : 1;
got.next = null;
for (var i = 0; i < UPGRADES.length; i++) {
if (shells < UPGRADES[i].shells) { got.next = UPGRADES[i]; break; } }
return got; }
// Next lit beacon in quest order.
function nextLitBeacon(litIds, currentId) {
var lit = BEACONS.filter(function (b) { return litIds.indexOf(b.id) >= 0; });
if (lit.length < 2) return null;
var idx = -1;
lit.forEach(function (b, i) { if (b.id === currentId) idx = i; });
return lit[(idx + 1) % lit.length]; }
// Journal achievements from stats.
function achievementsFor(stats) {
var lit = stats.lit || 0, shells = stats.shells || 0;
var visited = stats.visited || 0, won = !!stats.won; return [
{ id: 'harbour-runner', name: 'Harbour Runner', desc: 'Deliver 3 cargo crates between isles', done: (stats.deliveries || 0) >= 3 },
{ id: 'first-light', name: 'First Light', desc: 'Relight your first beacon', done: lit >= 1 },
{ id: 'halfway', name: 'Halfway Home', desc: 'Three beacons burning', done: lit >= 3 },
{ id: 'keeper', name: 'Keeper of Isles', desc: 'All six beacons relit', done: lit >= 6 },
{ id: 'shells-12', name: 'Shell Hunter', desc: 'Find 12 glow shells', done: shells >= 12 },
{ id: 'shells-24', name: 'Every Last Shell', desc: 'Find all 24 glow shells', done: shells >= 24 },
{ id: 'explorer', name: 'Chartmaker', desc: 'Set foot on all 7 islands', done: visited >= 7 },
{ id: 'naturalist', name: 'Field Naturalist', desc: 'Observe 4 creatures for the field guide', done: (stats.seen || 0) >= 4 },
{ id: 'far-sighted', name: 'Far Sighted', desc: 'Look out from 3 island lookouts', done: (stats.lookouts || 0) >= 3 },
{ id: 'isle-mender', name: 'Isle Mender', desc: 'Restore the old lanterns on 3 isles', done: (stats.restored || 0) >= 3 },
{ id: 'good-neighbour', name: 'Good Neighbour', desc: 'Finish all 3 neighbour errands', done: (stats.errands || 0) >= 3 },
{ id: 'voyage', name: 'The Sea Remembers', desc: 'Finish the voyage to Mara', done: won } ]; }
// Strait currents (chevron ribbons).
var CURRENTS = [
{ id: 'lantern', name: 'Lantern Current', x1: 1600, y1: 1830, x2: 1750, y2: 1640, width: 105, speed: 62 },
{ id: 'gullspire', name: 'Gullspire Drift', x1: 680, y1: 1260, x2: 650, y2: 1500, width: 95, speed: 54 },
{ id: 'cinder', name: 'Cinder Current', x1: 1520, y1: 700, x2: 1580, y2: 1060, width: 110, speed: 66 },
{ id: 'mangrove', name: 'Mangrove Current', x1: 2100, y1: 1060, x2: 2330, y2: 880, width: 105, speed: 60 },
{ id: 'mistral', name: 'Mistral Current', x1: 2220, y1: 2160, x2: 2340, y2: 2040, width: 95, speed: 56 },
{ id: 'nocturne', name: 'Nocturne Current', x1: 2220, y1: 1500, x2: 2330, y2: 1660, width: 95, speed: 58 } ];
// Drift vector, or null outside currents.
function currentAt(x, y) { var best = null;
CURRENTS.forEach(function (cur) {
var dx = cur.x2 - cur.x1, dy = cur.y2 - cur.y1, len2 = dx * dx + dy * dy;
var t = clamp(((x - cur.x1) * dx + (y - cur.y1) * dy) / len2, 0, 1);
var d = dist(x, y, cur.x1 + dx * t, cur.y1 + dy * t);
if (d > cur.width) return;
var len = Math.sqrt(len2), mag = cur.speed * Math.cos(d / cur.width * Math.PI / 2);
if (!best || mag > best.mag) best = { id: cur.id, name: cur.name, mag: mag,
x: dx / len * mag, y: dy / len * mag, ux: dx / len, uy: dy / len }; });
return best; }
// Harbour cargo goods per island.
var CARGO_GOODS = { village: 'lantern oil', lighthouse: 'lamp wicks', atoll: 'tide pearls',
volcano: 'ember stones', mangrove: 'glowcap mushrooms',
ruins: 'star charts', turtle: 'windmill flour' };
function cargoOffer(fromId, deliveries) { var from = islandById(fromId);
if (!from) return null;
var step = 1 + ((deliveries || 0) % (ISLANDS.length - 1));
var to = ISLANDS[(ISLANDS.indexOf(from) + step) % ISLANDS.length];
return { from: fromId, to: to.id, goods: CARGO_GOODS[fromId] }; }
// Cargo crates: land beside dock.
function cargoPoint(island) { var base = shorePoint(island, island.dockAngle, 0.93);
var px = Math.cos(island.dockAngle + Math.PI / 2);
var py = Math.sin(island.dockAngle + Math.PI / 2);
return { x: base.x + px * 52, y: base.y + py * 52 }; }
// Field guide: one creature per habitat.
var WILDLIFE = [ { id: 'gull', name: 'Lantern Gull', habitat: 'open sky' },
{ id: 'turtle', name: 'Strait Turtle', habitat: 'the straits' },
{ id: 'jelly', name: 'Rosy Jellyfish', habitat: 'warm channels' },
{ id: 'butterfly', name: 'Meadow Skipper', habitat: 'flower meadows' },
{ id: 'crab', name: 'Tideglass Crab', habitat: 'sandy shores' },
{ id: 'kid', name: 'Ember Kid', habitat: 'Cinderpeak slopes' },
{ id: 'frog', name: 'Mangrove Frog', habitat: 'Verdant Crown roots' },
{ id: 'moth', name: 'Dusk Moth', habitat: 'lantern light at dusk' } ];
function wildlifeById(id) { return byId(WILDLIFE, id); }
function sightingCount(seenIds) {
return (seenIds || []).filter(function (id) { return !!wildlifeById(id); }).length; }
// Lookout post per island.
var LOOKOUTS = [ { island: 'village', x: 1190, y: 1630 }, { island: 'lighthouse', x: 480, y: 980 },
{ island: 'atoll', x: 1800, y: 1100 }, { island: 'volcano', x: 800, y: 420 },
{ island: 'mangrove', x: 2560, y: 470 }, { island: 'ruins', x: 2880, y: 1740 },
{ island: 'turtle', x: 1800, y: 2030 } ];
function lookoutFor(islandId) { return byId(LOOKOUTS, islandId, 'island'); }
// Wind: slow veering breeze.
var WIND_DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
function windAt(t) { var a = 0.7 + Math.sin(t / 47) * 1.35 + Math.sin(t / 13.7) * 0.22;
var idx = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
return { angle: a, x: Math.cos(a), y: Math.sin(a), name: WIND_DIRS[idx] }; }
// Sail multiplier: 1.24 running with wind.
function windBoost(wind, hx, hy) { return 1 + (hx * wind.x + hy * wind.y) * 0.24; }
// Restoration: one old lantern post per isle, mended for good.
// Paid from shells held, so mending trades against upgrades.
var RESTORE_COST = 2, RESTORES = [
{ island: 'village', x: 1245, y: 1865, name: 'harbour lanterns' },
{ island: 'lighthouse', x: 300, y: 1180, name: 'dock lanterns' },
{ island: 'atoll', x: 1680, y: 1330, name: 'tide lanterns' },
{ island: 'volcano', x: 760, y: 610, name: 'ember lanterns' },
{ island: 'mangrove', x: 2500, y: 700, name: 'root lanterns' },
{ island: 'ruins', x: 2520, y: 1920, name: 'star lanterns' },
{ island: 'turtle', x: 1660, y: 2080, name: 'mill lanterns' } ];
function restoreFor(id) { return byId(RESTORES, id, 'island'); }
function heldShells(shells, spent) { return Math.max(0, (shells || 0) - (spent || 0)); }
// Neighbour errands riding cargo/field-guide/restoration: helping
// means crossing the straits. Status 0/1/2/3 = unasked/active/
// ready/done; each gifts a shell (24 shore + 3 gifts = 27).
var ERRANDS = [
{ id: 'sella-ember', npc: 'Sella', home: 'Lanternwick', kind: 'cargo',
from: 'volcano', to: 'village', goods: 'ember stones', title: 'Ember for the Forge',
short: 'load ember stones at Cinderpeak, deliver to Lanternwick' },
{ id: 'pip-moth', npc: 'Pip', home: 'Mistral Steps', kind: 'observe',
creature: 'moth', title: 'Moths over Lanternwick',
short: 'observe a Dusk Moth in lantern light, report back' },
{ id: 'ivo-lanterns', npc: 'Ivo', home: 'Gullspire Rock', kind: 'restore',
island: 'lighthouse', title: 'Dock Lanterns for Ivo',
short: 'mend the Gullspire dock lanterns (2 shells held)' } ];
function errandForNpc(name) { return byId(ERRANDS, name, 'npc'); }
// Effective status: observing/mending flips an active errand to ready.
function errandStatus(errand, stored, stats) {
var s = clamp(Math.floor(+stored || 0), 0, 3);
if (s !== 1 || !errand) return s;
stats = stats || {};
if (errand.kind === 'observe' && (stats.seen || []).indexOf(errand.creature) >= 0) return 2;
if (errand.kind === 'restore' && (stats.restored || []).indexOf(errand.island) >= 0) return 2;
return 1; }
// While Sella waits, the harbour board marks Cinderpeak crates for her.
function errandCargo(stored, offer) {
if (!offer) return offer;
var e = ERRANDS[0];
if (offer.from === e.from && ((stored || {})[e.id] || 0) === 1)
return { from: e.from, to: e.to, goods: e.goods };
return offer; }
// Save shape (localStorage), round-trip tested.
function serializeSave(s) {
return JSON.stringify({
v: 1, x: Math.round(s.x), y: Math.round(s.y), stage: s.stage,
shells: s.shells, taken: s.taken, lit: s.lit || [], visited: s.visited || [],
hp: Math.round(s.hp), playSeconds: Math.round(s.playSeconds),
deliveries: s.deliveries || 0, cargo: s.cargo || null,
seen: s.seen || [], lookouts: s.lookouts || [],
spent: s.spent || 0, restored: s.restored || [], errands: s.errands || {} }); }
function validIds(list, lookup) {
return (Array.isArray(list) ? list : []).filter(function (id) { return !!lookup(id); }); }
function parseSave(text) {
try {
var s = JSON.parse(text);
if (!s || s.v !== 1 || typeof s.stage !== 'number' || !Array.isArray(s.taken)) return null;
if (!Array.isArray(s.lit)) s.lit = [];
s.visited = validIds(s.visited, islandById);
s.stage = clamp(Math.floor(s.stage), 0, 8);
s.x = clamp(+s.x || 900, 40, WORLD.w - 40);
s.y = clamp(+s.y || 1900, 40, WORLD.h - 40);
s.shells = Math.max(0, Math.floor(+s.shells || 0));
s.hp = clamp(+s.hp || 100, 1, 100);
s.playSeconds = Math.max(0, +s.playSeconds || 0);
s.deliveries = Math.max(0, Math.floor(+s.deliveries || 0));
if (!s.cargo || !islandById(s.cargo.from) || !islandById(s.cargo.to) ||
s.cargo.from === s.cargo.to) s.cargo = null;
else s.cargo = { from: s.cargo.from, to: s.cargo.to, goods: CARGO_GOODS[s.cargo.from] };
s.seen = validIds(s.seen, wildlifeById);
s.lookouts = validIds(s.lookouts, lookoutFor);
s.restored = validIds(s.restored, restoreFor);
s.spent = clamp(Math.floor(+s.spent || 0), 0,
Math.min(s.shells, s.restored.length * RESTORE_COST));
var err = {};
ERRANDS.forEach(function (e) {
var v = s.errands && clamp(Math.floor(+s.errands[e.id] || 0), 0, 3);
if (v) err[e.id] = v; });
s.errands = err;
return s;
} catch (e) { return null; } }
var api = { WORLD, ISLANDS, BEACONS, QUESTS, ELDER, islandById, beaconById,
ellipseDist, nearestIsland, isLand, isWater, shorePoint, dockPoint, boatPoint,
objectiveFor, routeWaypoints, advanceQuest, litCount, mulberry32, clamp, dist,
stepStamina, sunElevation, darkness, UPGRADES, upgradesFor, nextLitBeacon,
achievementsFor, CURRENTS, currentAt, CARGO_GOODS, cargoOffer, cargoPoint,
WILDLIFE, wildlifeById, sightingCount, LOOKOUTS, lookoutFor, windAt, windBoost,
RESTORE_COST, RESTORES, restoreFor, heldShells, ERRANDS, errandForNpc,
errandStatus, errandCargo, serializeSave, parseSave };
root.KalaLogic = api;
if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
