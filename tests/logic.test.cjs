// Node tests for the pure game logic. Run: node tests/logic.test.cjs
'use strict';
const assert = require('node:assert');
require('../game/logic.js');
const L = globalThis.KalaLogic; // logic.js is a classic browser script

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('ok -', name); }

check('every beacon stands on land', () => {
  for (const b of L.BEACONS) assert.ok(L.isLand(b.x, b.y), b.id + ' not on land');
});
check('elder and village plaza are on land, open sea is water', () => {
  assert.ok(L.isLand(L.ELDER.x, L.ELDER.y));
  assert.ok(L.isWater(1700, 900), 'channel north of atoll should be sailable');
  assert.ok(!L.isLand(1700, 900));
  assert.ok(!L.isWater(900, 1850), 'village centre must block boats');
});
check('every island dock boat floats in sailable water', () => {
  for (const isl of L.ISLANDS) {
    const p = L.boatPoint(isl);
    assert.ok(L.isWater(p.x, p.y), isl.id + ' boat point not in water');
    const d = L.dockPoint(isl);
    assert.ok(L.dist(d.x, d.y, p.x, p.y) < 120, isl.id + ' dock too far from boat');
  }
});
check('islands do not overlap into one landmass', () => {
  for (const a of L.ISLANDS) for (const b of L.ISLANDS) {
    if (a === b) continue;
    assert.ok(L.ellipseDist(a, b.cx, b.cy) > 1.15, a.id + ' swallows ' + b.id);
  }
});
check('quest chain completes in order and ignores wrong events', () => {
  let stage = 0;
  assert.strictEqual(L.advanceQuest(stage, 'light:village'), 0, 'cannot skip elder');
  stage = L.advanceQuest(stage, 'talk-elder');
  for (const b of L.BEACONS) {
    assert.strictEqual(L.objectiveFor(stage).beaconId, b.id);
    assert.strictEqual(L.advanceQuest(stage, 'light:ruins'), b.id === 'ruins' ? stage + 1 : stage);
    stage = L.advanceQuest(stage, 'light:' + b.id);
  }
  assert.strictEqual(stage, 7);
  assert.strictEqual(L.litCount(stage), 6);
  stage = L.advanceQuest(stage, 'talk-elder');
  assert.strictEqual(stage, 8, 'returning to elder finishes the game');
});
check('routes go via docks on foot and by boat, never across land', () => {
  const foot = L.routeWaypoints(900, 1900, 2, false); // village -> lighthouse
  assert.ok(foot.length >= 4, 'foot route should include dock waypoints');
  const last = foot[foot.length - 1];
  assert.strictEqual(last.x, L.BEACONS[1].x);
  const boat = L.routeWaypoints(1200, 1400, 2, true);
  assert.strictEqual(boat.length, 3, 'boat route lands at the target dock first');
  assert.ok(Math.abs(boat[1].x - L.dockPoint(L.ISLANDS[1]).x) < 1);
  const same = L.routeWaypoints(900, 1900, 1, false); // village lantern
  assert.strictEqual(same.length, 2);
  const local = L.routeWaypoints(1405, 1748, 2, false, true);
  assert.strictEqual(local.length, 2, 'in-world route ends at own dock');
  assert.ok(Math.abs(local[1].x - L.dockPoint(L.ISLANDS[0]).x) < 1);
});
check('stamina drains sprinting and regens resting, clamped 0..100', () => {
  assert.ok(L.stepStamina(50, true, true, 1) < 50);
  assert.ok(L.stepStamina(50, false, false, 1) > 50);
  assert.strictEqual(L.stepStamina(1, true, true, 10), 0);
  assert.strictEqual(L.stepStamina(99, false, false, 10), 100);
});
check('day-night darkness peaks at midnight, zero at noon', () => {
  assert.strictEqual(L.darkness(0.25), 0);
  assert.ok(L.darkness(0.75) > 0.55);
  assert.ok(L.darkness(0.5) > 0.4 && L.darkness(0.5) < 0.7, 'dusk is dim, not black');
});
check('seeded RNG is deterministic and in [0,1)', () => {
  const a = L.mulberry32(42), b = L.mulberry32(42);
  for (let i = 0; i < 100; i++) { const v = a(); assert.strictEqual(v, b()); assert.ok(v >= 0 && v < 1); }
});
check('save round-trips and corrupt saves are rejected', () => {
  const s = { x: 1234.6, y: 987.2, stage: 4, shells: 9, taken: [1, 5, 9], hp: 73, playSeconds: 612 };
  const back = L.parseSave(L.serializeSave(s));
  assert.strictEqual(back.stage, 4); assert.strictEqual(back.shells, 9);
  assert.deepStrictEqual(back.taken, [1, 5, 9]);
  assert.strictEqual(L.parseSave('not json'), null);
  assert.strictEqual(L.parseSave('{"v":2}'), null);
  assert.strictEqual(L.parseSave(null), null);
});
check('shell spawn sampling can always find land (rejection sampling works)', () => {
  const rng = L.mulberry32(7);
  let found = 0;
  for (let i = 0; i < 4000 && found < 24; i++) {
    const isl = L.ISLANDS[Math.floor(rng() * L.ISLANDS.length)];
    const x = isl.cx + (rng() * 2 - 1) * isl.rx * 0.9;
    const y = isl.cy + (rng() * 2 - 1) * isl.ry * 0.9;
    if (L.isLand(x, y)) found++;
  }
  assert.strictEqual(found, 24);
});


// --- v2 systems ---
check('shell upgrades unlock at 6/12/18 and scale the voyage', () => {
  const none = L.upgradesFor(0);
  assert.ok(!none.sails && none.boatSpeed === 1 && none.next.id === 'sails');
  const mid = L.upgradesFor(12);
  assert.ok(mid.sails && mid.lantern && !mid.boots);
  assert.ok(mid.boatSpeed > 1.2 && mid.shellMagnet > 80 && mid.next.id === 'boots');
  const all = L.upgradesFor(24);
  assert.ok(all.boots && all.sprintDrain === 0.5 && all.next === null);
});
check('fast travel hops between lit beacons and wraps', () => {
  assert.strictEqual(L.nextLitBeacon(['village'], 'village'), null);
  assert.strictEqual(L.nextLitBeacon(['village', 'atoll'], 'village').id, 'atoll');
  assert.strictEqual(L.nextLitBeacon(['village', 'atoll'], 'atoll').id, 'village');
  assert.strictEqual(L.nextLitBeacon(['village', 'lighthouse', 'ruins'], 'lighthouse').id, 'ruins');
});
check('journal achievements derive from voyage stats', () => {
  const fresh = L.achievementsFor({ lit: 0, shells: 0, visited: 1, won: false });
  assert.ok(fresh.every(a => !a.done));
  const done = L.achievementsFor({ lit: 6, shells: 24, visited: 7, won: true, deliveries: 3, seen: 8, lookouts: 7, restored: 7, errands: 3, photos: 7, whaleRides: 2 });
  assert.ok(done.every(a => a.done));
  const mid = L.achievementsFor({ lit: 3, shells: 12, visited: 4, won: false });
  assert.deepStrictEqual(mid.filter(a => a.done).map(a => a.id),
    ['first-light', 'halfway', 'shells-12']);
});
check('save round-trips visited islands and drops unknown ids', () => {
  const s = { x: 900, y: 1900, stage: 3, shells: 7, taken: [], lit: ['village'],
              visited: ['village', 'atoll', 'atlantis'], hp: 90, playSeconds: 60 };
  const back = L.parseSave(L.serializeSave(s));
  assert.deepStrictEqual(back.visited, ['village', 'atoll']);
  const old = L.parseSave('{"v":1,"stage":2,"taken":[]}');
  assert.deepStrictEqual(old.visited, []);
});


// --- strait currents + harbour cargo ---
check('currents push along their ribbon and fade at the edge', () => {
  for (const cur of L.CURRENTS) {
    const mx = (cur.x1 + cur.x2) / 2, my = (cur.y1 + cur.y2) / 2;
    const at = L.currentAt(mx, my);
    assert.ok(at && at.id === cur.id, cur.id + ' centre should drift');
    assert.ok(at.mag > cur.speed * 0.9, cur.id + ' centre near full speed');
    const dx = cur.x2 - cur.x1, dy = cur.y2 - cur.y1, len = Math.hypot(dx, dy);
    assert.ok(Math.abs(at.ux - dx / len) < 1e-9 && Math.abs(at.uy - dy / len) < 1e-9);
  }
  assert.strictEqual(L.currentAt(900, 1850), null, 'village plaza has no current');
  assert.strictEqual(L.currentAt(1700, 900), null, 'open channel north of atoll is calm');
});
check('cargo offers rotate destinations and crates stand on land', () => {
  const seen = new Set();
  for (let d = 0; d < 6; d++) {
    const offer = L.cargoOffer('village', d);
    assert.ok(offer.to !== 'village' && offer.goods === 'lantern oil');
    seen.add(offer.to);
  }
  assert.strictEqual(seen.size, 6, 'six deliveries visit every other isle');
  for (const isl of L.ISLANDS) {
    const p = L.cargoPoint(isl);
    assert.ok(L.isLand(p.x, p.y), isl.id + ' cargo crates must stand on land');
    assert.ok(L.cargoOffer(isl.id, 0).goods, isl.id + ' has goods');
  }
  assert.strictEqual(L.cargoOffer('atlantis', 0), null);
});
check('save round-trips cargo and deliveries, drops bogus cargo', () => {
  const s = { x: 900, y: 1900, stage: 3, shells: 7, taken: [], lit: ['village'],
              visited: ['village'], hp: 90, playSeconds: 60, deliveries: 2,
              cargo: { from: 'village', to: 'atoll', goods: 'lantern oil' } };
  const back = L.parseSave(L.serializeSave(s));
  assert.strictEqual(back.deliveries, 2);
  assert.deepStrictEqual(back.cargo, s.cargo);
  const bogus = L.parseSave(JSON.stringify({ v: 1, stage: 1, taken: [],
    cargo: { from: 'village', to: 'village' } }));
  assert.strictEqual(bogus.cargo, null);
});

// --- field guide, lookouts, wind (human-reference polish) ---
check('field guide lists one creature per habitat, ids unique', () => {
  assert.strictEqual(L.WILDLIFE.length, 8);
  const ids = new Set(L.WILDLIFE.map(w => w.id));
  assert.strictEqual(ids.size, 8);
  for (const w of L.WILDLIFE) assert.ok(w.name && w.habitat, w.id + ' needs name+habitat');
  assert.strictEqual(L.sightingCount(['gull', 'crab', 'dragon']), 2, 'unknown sightings dropped');
  assert.strictEqual(L.wildlifeById('dragon'), null);
});
check('every island has a lookout standing on land', () => {
  assert.strictEqual(L.LOOKOUTS.length, L.ISLANDS.length);
  for (const isl of L.ISLANDS) {
    const lo = L.lookoutFor(isl.id);
    assert.ok(lo && L.isLand(lo.x, lo.y), isl.id + ' lookout must stand on land');
  }
  assert.strictEqual(L.lookoutFor('atlantis'), null);
});
check('wind veers slowly, tailwind fills the sail, headwind fights it', () => {
  const w0 = L.windAt(0), w1 = L.windAt(120);
  assert.ok(Math.abs(Math.hypot(w0.x, w0.y) - 1) < 1e-9, 'wind is a unit vector');
  assert.ok(Math.abs(w0.angle - w1.angle) > 0.3, 'wind direction changes over minutes');
  assert.ok(Math.abs(L.windAt(10).angle - L.windAt(11).angle) < 0.1, 'but veers gently');
  assert.ok(L.windBoost(w0, w0.x, w0.y) > 1.2, 'running before the wind is fastest');
  assert.ok(L.windBoost(w0, -w0.x, -w0.y) < 0.8, 'beating against it is slowest');
  assert.ok(Math.abs(L.windBoost(w0, -w0.y, w0.x) - 1) < 1e-9, 'beam reach is neutral');
  assert.ok(w0.name, 'wind has a compass name for the HUD');
});
check('save round-trips sightings and lookouts, drops unknown ids', () => {
  const s = { x: 900, y: 1900, stage: 3, shells: 7, taken: [], lit: ['village'],
              visited: ['village'], hp: 90, playSeconds: 60,
              seen: ['gull', 'crab', 'dragon'], lookouts: ['village', 'atlantis'] };
  const back = L.parseSave(L.serializeSave(s));
  assert.deepStrictEqual(back.seen, ['gull', 'crab']);
  assert.deepStrictEqual(back.lookouts, ['village']);
  const old = L.parseSave('{"v":1,"stage":2,"taken":[]}');
  assert.deepStrictEqual(old.seen, []); assert.deepStrictEqual(old.lookouts, []);
});

// --- restoration: permanent mending paid from shells held ---
check('every isle has one restoration site standing on land', () => {
  assert.strictEqual(L.RESTORES.length, L.ISLANDS.length);
  for (const isl of L.ISLANDS) {
    const rs = L.restoreFor(isl.id);
    assert.ok(rs && rs.name && L.isLand(rs.x, rs.y), isl.id + ' site on land');
  }
  assert.strictEqual(L.restoreFor('atlantis'), null);
});
check('mending spends shells held, trading against upgrades', () => {
  assert.strictEqual(L.heldShells(9, 2), 7);
  assert.strictEqual(L.heldShells(1, 4), 0, 'held never negative');
  assert.ok(L.heldShells(5, 0) >= L.RESTORE_COST, 'five held can mend');
  assert.ok(L.heldShells(5, 4) < L.RESTORE_COST, 'one shell in hand is not enough');
  assert.ok(L.upgradesFor(L.heldShells(7, 0)).sails, 'sails at 6 held');
  assert.ok(!L.upgradesFor(L.heldShells(7, 2)).sails, 'mending can delay sails');
  const ach = L.achievementsFor({ restored: 3 });
  assert.ok(ach.find(a => a.id === 'isle-mender').done, 'Isle Mender at 3');
});
check('save round-trips mended lanterns, clamps bogus spending', () => {
  const s = { x: 900, y: 1900, stage: 3, shells: 9, taken: [], lit: [],
              visited: ['village'], hp: 90, playSeconds: 60,
              spent: 4, restored: ['village', 'lighthouse', 'atlantis'] };
  const back = L.parseSave(L.serializeSave(s));
  assert.deepStrictEqual(back.restored, ['village', 'lighthouse']);
  assert.strictEqual(back.spent, 4);
  const bogus = L.parseSave(JSON.stringify({ v: 1, stage: 1, taken: [],
    shells: 3, spent: 99, restored: [] }));
  assert.strictEqual(bogus.spent, 0, 'spending without mending is dropped');
  const old = L.parseSave('{"v":1,"stage":2,"taken":[]}');
  assert.deepStrictEqual(old.restored, []); assert.strictEqual(old.spent, 0);
});

// --- neighbour errands riding cargo / field guide / restoration ---
check('three errands point at real systems and places', () => {
  assert.strictEqual(L.ERRANDS.length, 3);
  const sella = L.errandForNpc('Sella');
  assert.strictEqual(sella.goods, L.CARGO_GOODS[sella.from]);
  assert.ok(L.islandById(sella.from) && L.islandById(sella.to));
  assert.ok(L.wildlifeById(L.errandForNpc('Pip').creature));
  assert.ok(L.restoreFor(L.errandForNpc('Ivo').island));
  assert.strictEqual(L.errandForNpc('Mara'), null);
});
check('errand status flips to ready when its system condition lands', () => {
  const pip = L.errandForNpc('Pip'), ivo = L.errandForNpc('Ivo');
  assert.strictEqual(L.errandStatus(pip, 0, { seen: ['moth'] }), 0, 'unasked stays unasked');
  assert.strictEqual(L.errandStatus(pip, 1, { seen: [] }), 1);
  assert.strictEqual(L.errandStatus(pip, 1, { seen: ['moth'] }), 2);
  assert.strictEqual(L.errandStatus(ivo, 1, { restored: ['lighthouse'] }), 2);
  assert.strictEqual(L.errandStatus(ivo, 3, {}), 3);
  assert.strictEqual(L.errandStatus(ivo, 99, {}), 3, 'bogus status clamped');
});
check('harbour board marks Cinderpeak crates for Sella only while she waits', () => {
  const offer = L.cargoOffer('volcano', 2);
  const marked = L.errandCargo({ 'sella-ember': 1 }, offer);
  assert.deepStrictEqual(marked, { from: 'volcano', to: 'village', goods: 'ember stones' });
  assert.strictEqual(L.errandCargo({}, offer), offer, 'no errand, normal rotation');
  assert.strictEqual(L.errandCargo({ 'sella-ember': 3 }, offer), offer, 'done, normal rotation');
  const other = L.cargoOffer('atoll', 0);
  assert.strictEqual(L.errandCargo({ 'sella-ember': 1 }, other), other, 'other crates untouched');
  const ach = L.achievementsFor({ errands: 3 });
  assert.ok(ach.find(a => a.id === 'good-neighbour').done, 'Good Neighbour at 3');
});
check('save round-trips errands and drops bogus ones', () => {
  const s = { x: 900, y: 1900, stage: 3, shells: 9, taken: [], lit: [],
              visited: ['village'], hp: 90, playSeconds: 60,
              errands: { 'sella-ember': 3, 'pip-moth': 1, 'bogus': 2, 'ivo-lanterns': 9 } };
  const back = L.parseSave(L.serializeSave(s));
  assert.deepStrictEqual(back.errands, { 'sella-ember': 3, 'pip-moth': 1, 'ivo-lanterns': 3 });
  const old = L.parseSave('{"v":1,"stage":2,"taken":[]}');
  assert.deepStrictEqual(old.errands, {});
});

check('seven photo spots stand on land, one per island', () => {
  assert.strictEqual(L.PHOTOS.length, 7);
  const seen = new Set();
  for (const ph of L.PHOTOS) {
    assert.ok(L.isLand(ph.x, ph.y), ph.island + ' photo spot not on land');
    assert.ok(!seen.has(ph.island), 'duplicate photo island ' + ph.island);
    seen.add(ph.island);
    assert.strictEqual(L.photoFor(ph.island), ph);
  }
  assert.strictEqual(seen.size, 7);
});
check('sky-whale orbit circles the archipelago inside the world', () => {
  for (let t = 0; t < 400; t += 7) {
    const w = L.whaleOrbit(t);
    assert.ok(w.x > 200 && w.x < L.WORLD.w - 200, 'whale x in world at t=' + t);
    assert.ok(w.y > 200 && w.y < L.WORLD.h - 200, 'whale y in world at t=' + t);
  }
  const a = L.whaleOrbit(0), b = L.whaleOrbit(90);
  assert.ok(L.dist(a.x, a.y, b.x, b.y) > 800, 'whale actually travels its circle');
});
check('sky-whale answers only from lit isles (Mistral excepted)', () => {
  assert.ok(!L.whaleCanCall([], 'village'));
  assert.ok(L.whaleCanCall(['village'], 'village'));
  assert.ok(!L.whaleCanCall(['village'], 'atoll'));
  assert.ok(L.whaleCanCall([], 'turtle'), 'beacon-less Mistral Steps always answers');
});
check('photo and whale achievements + save round-trip', () => {
  const ach = L.achievementsFor({ photos: 7, whaleRides: 1 });
  assert.ok(ach.find(a => a.id === 'shutterbug').done, 'Seven Views at 7 photos');
  assert.ok(ach.find(a => a.id === 'whale-rider').done, 'Sky-Whale Rider at 1 ride');
  assert.ok(!L.achievementsFor({ photos: 6 }).find(a => a.id === 'shutterbug').done);
  const s = { x: 900, y: 1900, stage: 3, shells: 9, taken: [], lit: [],
              visited: ['village'], hp: 90, playSeconds: 60,
              photos: ['village', 'bogus', 'ruins'], whaleRides: 3 };
  const back = L.parseSave(L.serializeSave(s));
  assert.deepStrictEqual(back.photos, ['village', 'ruins']);
  assert.strictEqual(back.whaleRides, 3);
  const old = L.parseSave('{"v":1,"stage":2,"taken":[]}');
  assert.deepStrictEqual(old.photos, []);
  assert.strictEqual(old.whaleRides, 0);
});

console.log('\n' + passed + ' tests passed');
