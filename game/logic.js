// KALA ARCHIPELAGO — pure world logic (no DOM). Loaded by index.html as a
(function (root) {
  'use strict';

  var WORLD = { w: 3400, h: 2500 };

  // Islands are ellipses. dockAngle points from the island centre to its dock
  var ISLANDS = [
    { id: 'village',  name: 'Emberfall Isle · Lanternwick',    cx: 900,  cy: 1850, rx: 620, ry: 420, kind: 'village',  dockAngle: -0.35, seed: 11 },
    { id: 'lighthouse', name: 'Gullspire Rock',  cx: 380,  cy: 1120, rx: 290, ry: 230, kind: 'rock',     dockAngle: 0.65,  seed: 23 },
    { id: 'atoll',    name: 'Tideglass Atoll',         cx: 1800, cy: 1350, rx: 440, ry: 310, kind: 'atoll',    dockAngle: Math.PI, seed: 37 },
    { id: 'volcano',  name: 'Cinderpeak',     cx: 950,  cy: 500,  rx: 560, ry: 380, kind: 'volcano',  dockAngle: 0.95,  seed: 41 },
    { id: 'mangrove', name: 'Verdant Crown', cx: 2720, cy: 650, rx: 560, ry: 400, kind: 'mangrove', dockAngle: 2.45,  seed: 53 },
    { id: 'ruins',    name: 'Nocturne Isle',       cx: 2720, cy: 1900, rx: 580, ry: 420, kind: 'ruins',    dockAngle: -2.45, seed: 67 },
    { id: 'turtle',   name: 'Mistral Steps',         cx: 1800, cy: 2180, rx: 370, ry: 230, kind: 'cay',      dockAngle: -Math.PI / 2, seed: 71 }
  ];

  // The six beacons the player must re-light, in quest order.
  var BEACONS = [
    { id: 'village',    island: 'village',    name: 'Lanternwick Lantern',     x: 900,  y: 1760, kind: 'lantern' },
    { id: 'lighthouse', island: 'lighthouse', name: 'Gullspire Beacon',   x: 380,  y: 1060, kind: 'lighthouse' },
    { id: 'atoll',      island: 'atoll',      name: 'Drowned Gate Beacon',        x: 1800, y: 1270, kind: 'shrine' },
    { id: 'volcano',    island: 'volcano',    name: 'Ashen Beacon',    x: 1210, y: 640,  kind: 'shrine' },
    { id: 'mangrove',   island: 'mangrove',   name: 'Mother Mangrove Beacon',   x: 2720, y: 590,  kind: 'tower' },
    { id: 'ruins',      island: 'ruins',      name: 'The First Lantern',        x: 2720, y: 1820, kind: 'ruins' }
  ];

  var ELDER = { x: 812, y: 1846, island: 'village' };

  // Quest chain. target is resolved by objectiveFor(stage).
  var QUESTS = [
    { title: 'Relight the Lantern Isles', text: 'Meet Mara the ferryman in Lanternwick' },
    { title: 'First Light',        text: 'Relight the Lanternwick lantern (E)' },
    { title: 'The Dark Shore',     text: 'Sail to Gullspire Rock — relight its beacon' },
    { title: 'The Drowned Gate',   text: 'Sail to Tideglass Atoll — wake the Drowned Gate' },
    { title: 'Ashes and Embers',   text: 'Cross Cinderpeak — relight the Ashen Beacon' },
    { title: 'The Mother Mangrove', text: 'Sail to Verdant Crown — light the Mother Mangrove' },
    { title: 'The First Lantern',  text: 'Nocturne Isle: wake the First Lantern' },
    { title: 'The Lantern Isles',  text: 'Return to Mara in Lanternwick' }
  ];

  function islandById(id) {
    for (var i = 0; i < ISLANDS.length; i++) if (ISLANDS[i].id === id) return ISLANDS[i];
    return null;
  }
  function beaconById(id) {
    for (var i = 0; i < BEACONS.length; i++) if (BEACONS[i].id === id) return BEACONS[i];
    return null;
  }

  // Normalised ellipse distance: <1 inside the island outline.
  function ellipseDist(island, x, y) {
    var dx = (x - island.cx) / island.rx, dy = (y - island.cy) / island.ry;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function nearestIsland(x, y) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < ISLANDS.length; i++) {
      var d = ellipseDist(ISLANDS[i], x, y);
      if (d < bestD) { bestD = d; best = ISLANDS[i]; }
    }
    return { island: best, dist: bestD };
  }
  // Walkable land (a touch inside the drawn sand rim).
  function isLand(x, y) {
    if (x < 20 || y < 20 || x > WORLD.w - 20 || y > WORLD.h - 20) return false;
    return nearestIsland(x, y).dist <= 0.985;
  }
  // Sailable water: outside the shallow beach ring of every island.
  function isWater(x, y) {
    if (x < 30 || y < 30 || x > WORLD.w - 30 || y > WORLD.h - 30) return false;
    return nearestIsland(x, y).dist >= 0.90;
  }

  function shorePoint(island, angle, scale) {
    return {
      x: island.cx + Math.cos(angle) * island.rx * scale,
      y: island.cy + Math.sin(angle) * island.ry * scale
    };
  }
  function dockPoint(island) { return shorePoint(island, island.dockAngle, 1.0); }
  function boatPoint(island) { return shorePoint(island, island.dockAngle, 1.13); }

  // Where the golden route should lead for a quest stage.
  function objectiveFor(stage) {
    if (stage <= 0) return { x: ELDER.x, y: ELDER.y, island: ELDER.island, label: 'Mara the ferryman' };
    if (stage >= 1 && stage <= 6) {
      var b = BEACONS[stage - 1];
      return { x: b.x, y: b.y, island: b.island, label: b.name, beaconId: b.id };
    }
    return { x: ELDER.x, y: ELDER.y, island: ELDER.island, label: 'Mara the ferryman' };
  }

  // Dotted-route waypoints from the player to the objective. On foot to
  function routeWaypoints(px, py, stage, inBoat, localOnly) {
    var obj = objectiveFor(stage);
    var pts = [{ x: px, y: py }];
    var here = nearestIsland(px, py);
    var onObjectiveIsland = here.island && here.island.id === obj.island && here.dist <= 1.05;
    if (inBoat && !onObjectiveIsland) {
      // Sail to the objective island's dock first, then walk to the goal:
      var target = ISLANDS.filter(function (i) {
        return ellipseDist(i, obj.x, obj.y) <= 1.05;
      })[0];
      if (target) pts.push(dockPoint(target));
    }
    if (!inBoat && !onObjectiveIsland) {
      if (here.dist <= 1.05) pts.push(dockPoint(here.island));
      // In-world, the golden route leads you to your own dock; the chart
      if (localOnly) return pts;
      var target = islandById(obj.island);
      if (target) pts.push(dockPoint(target));
    }
    pts.push({ x: obj.x, y: obj.y });
    return pts;
  }

  // Advance the quest chain. event: 'talk-elder' | 'light:<beaconId>'.
  function advanceQuest(stage, event) {
    if (stage === 0 && event === 'talk-elder') return 1;
    if (stage >= 1 && stage <= 6 && event === 'light:' + BEACONS[stage - 1].id) return stage + 1;
    if (stage === 7 && event === 'talk-elder') return 8; // finished
    return stage;
  }
  function litCount(stage) { return Math.max(0, Math.min(6, stage - 1)); }

  // Deterministic RNG so terrain, shells and staging shots are stable.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function dist(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }

  // Stamina: drains while sprinting, regens otherwise. Returns new value.
  function stepStamina(value, sprinting, moving, dt) {
    if (sprinting && moving) value -= 26 * dt;
    else value += (moving ? 9 : 16) * dt;
    return clamp(value, 0, 100);
  }

  // Sun elevation for a day fraction t in [0,1): 0 = dawn, .25 = noon,
  function sunElevation(t) { return Math.sin(t * Math.PI * 2); }
  function darkness(t) { return clamp(0.62 - sunElevation(t) * 0.85, 0, 0.62); }


  // Glow-shell upgrades: collecting shells permanently improves the voyage.
  var UPGRADES = [
    { id: 'sails',   shells: 6,  name: 'Swift Sails',    icon: '⛵' },
    { id: 'lantern', shells: 12, name: 'Bright Lantern', icon: '🏮' },
    { id: 'boots',   shells: 18, name: 'Sure Boots',     icon: '🥾' }
  ];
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
      if (shells < UPGRADES[i].shells) { got.next = UPGRADES[i]; break; }
    }
    return got;
  }

  // Fast travel: from a lit beacon, hop to the next lit beacon in quest
  function nextLitBeacon(litIds, currentId) {
    var lit = BEACONS.filter(function (b) { return litIds.indexOf(b.id) >= 0; });
    if (lit.length < 2) return null;
    var idx = -1;
    lit.forEach(function (b, i) { if (b.id === currentId) idx = i; });
    return lit[(idx + 1) % lit.length];
  }

  // Journal achievements, derived from voyage stats. Pure and testable.
  function achievementsFor(stats) {
    var lit = stats.lit || 0, shells = stats.shells || 0;
    var visited = stats.visited || 0, won = !!stats.won;
    return [
      { id: 'harbour-runner', name: 'Harbour Runner', desc: 'Deliver 3 cargo crates between isles', done: (stats.deliveries || 0) >= 3 },
      { id: 'first-light', name: 'First Light',       desc: 'Relight your first beacon',        done: lit >= 1 },
      { id: 'halfway',     name: 'Halfway Home',      desc: 'Three beacons burning',            done: lit >= 3 },
      { id: 'keeper',      name: 'Keeper of Isles',   desc: 'All six beacons relit',            done: lit >= 6 },
      { id: 'shells-12',   name: 'Shell Hunter',      desc: 'Find 12 glow shells',              done: shells >= 12 },
      { id: 'shells-24',   name: 'Every Last Shell',  desc: 'Find all 24 glow shells',          done: shells >= 24 },
      { id: 'explorer',    name: 'Chartmaker',        desc: 'Set foot on all 7 islands',        done: visited >= 7 },
      { id: 'naturalist',  name: 'Field Naturalist',  desc: 'Observe 4 creatures for the field guide', done: (stats.seen || 0) >= 4 },
      { id: 'far-sighted', name: 'Far Sighted',       desc: 'Look out from 3 island lookouts',  done: (stats.lookouts || 0) >= 3 },
      { id: 'voyage',      name: 'The Sea Remembers', desc: 'Finish the voyage to Mara',        done: won }
    ];
  }

  // Named strait currents: visible chevron ribbons on the water that
  var CURRENTS = [
    { id: 'lantern',  name: 'Lantern Current',  x1: 1600, y1: 1830, x2: 1750, y2: 1640, width: 105, speed: 62 },
    { id: 'gullspire', name: 'Gullspire Drift', x1: 680,  y1: 1260, x2: 650,  y2: 1500, width: 95,  speed: 54 },
    { id: 'cinder',   name: 'Cinder Current',   x1: 1520, y1: 700,  x2: 1580, y2: 1060, width: 110, speed: 66 },
    { id: 'mangrove', name: 'Mangrove Current', x1: 2100, y1: 1060, x2: 2330, y2: 880,  width: 105, speed: 60 },
    { id: 'mistral',  name: 'Mistral Current',  x1: 2220, y1: 2160, x2: 2340, y2: 2040, width: 95,  speed: 56 },
    { id: 'nocturne', name: 'Nocturne Current', x1: 2220, y1: 1500, x2: 2330, y2: 1660, width: 95,  speed: 58 }
  ];
  // Drift vector at a point, or null outside every current. Strength
  function currentAt(x, y) {
    var best = null;
    CURRENTS.forEach(function (cur) {
      var dx = cur.x2 - cur.x1, dy = cur.y2 - cur.y1;
      var len2 = dx * dx + dy * dy;
      var t = clamp(((x - cur.x1) * dx + (y - cur.y1) * dy) / len2, 0, 1);
      var px = cur.x1 + dx * t, py = cur.y1 + dy * t;
      var d = dist(x, y, px, py);
      if (d > cur.width) return;
      var fall = Math.cos(d / cur.width * Math.PI / 2);
      var len = Math.sqrt(len2), mag = cur.speed * fall;
      if (!best || mag > best.mag) {
        best = { id: cur.id, name: cur.name, mag: mag,
                 x: dx / len * mag, y: dy / len * mag,
                 ux: dx / len, uy: dy / len };
      }
    });
    return best;
  }

  // Harbour cargo: every dock stacks crates of its island's goods bound
  var CARGO_GOODS = {
    village: 'lantern oil', lighthouse: 'lamp wicks', atoll: 'tide pearls',
    volcano: 'ember stones', mangrove: 'glowcap mushrooms',
    ruins: 'star charts', turtle: 'windmill flour'
  };
  function cargoOffer(fromId, deliveries) {
    var from = islandById(fromId);
    if (!from) return null;
    var idx = ISLANDS.indexOf(from);
    var step = 1 + ((deliveries || 0) % (ISLANDS.length - 1));
    var to = ISLANDS[(idx + step) % ISLANDS.length];
    return { from: fromId, to: to.id, goods: CARGO_GOODS[fromId] };
  }
  // Where an island's cargo crates stand: on land beside its dock.
  function cargoPoint(island) {
    var base = shorePoint(island, island.dockAngle, 0.93);
    var px = Math.cos(island.dockAngle + Math.PI / 2);
    var py = Math.sin(island.dockAngle + Math.PI / 2);
    return { x: base.x + px * 52, y: base.y + py * 52 };
  }

  // Field guide: one signature creature per habitat. Walk (or sail) up
  var WILDLIFE = [ { id: 'gull',      name: 'Lantern Gull',    habitat: 'open sky' }, 
  { id: 'turtle',    name: 'Strait Turtle',   habitat: 'the straits' }, 
  { id: 'jelly',     name: 'Rosy Jellyfish',  habitat: 'warm channels' }, 
  { id: 'butterfly', name: 'Meadow Skipper',  habitat: 'flower meadows' }, 
  { id: 'crab',      name: 'Tideglass Crab',  habitat: 'sandy shores' }, 
  { id: 'kid',       name: 'Ember Kid',       habitat: 'Cinderpeak slopes' }, 
  { id: 'frog',      name: 'Mangrove Frog',   habitat: 'Verdant Crown roots' }, 
  { id: 'moth',      name: 'Dusk Moth',       habitat: 'lantern light at dusk' } ]; function wildlifeById(id) { 
  for (var i = 0; i < WILDLIFE.length; i++) if (WILDLIFE[i].id === id) return WILDLIFE[i]; return null; } 
  function sightingCount(seenIds) { 
  return (seenIds || []).filter(function (id) { return !!wildlifeById(id); }).length; } 
  // Lookouts: a viewing post on every island. Climbing up and looking
  var LOOKOUTS = [ { island: 'village',    x: 1190, y: 1630 }, { island: 'lighthouse', x: 480,  y: 980 }, 
  { island: 'atoll',      x: 1800, y: 1100 }, { island: 'volcano',    x: 800,  y: 420 }, 
  { island: 'mangrove',   x: 2560, y: 470 }, { island: 'ruins',      x: 2880, y: 1740 }, 
  { island: 'turtle',     x: 1800, y: 2030 } ]; function lookoutFor(islandId) { 
  for (var i = 0; i < LOOKOUTS.length; i++) if (LOOKOUTS[i].island === islandId) return LOOKOUTS[i]; 
  return null; } 
  // Wind: a slow veering breeze over the whole archipelago. It is read
  var WIND_DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east']; 
  function windAt(t) { var a = 0.7 + Math.sin(t / 47) * 1.35 + Math.sin(t / 13.7) * 0.22; 
  var idx = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; 
  return { angle: a, x: Math.cos(a), y: Math.sin(a), name: WIND_DIRS[idx] }; } 
  // Sail multiplier for heading (hx,hy) under this wind: 1.24 running
  function windBoost(wind, hx, hy) { return 1 + (hx * wind.x + hy * wind.y) * 0.24; } 
  // Save-game shape (localStorage). Pure so it can be round-trip tested.
  function serializeSave(s) {
    return JSON.stringify({
      v: 1, x: Math.round(s.x), y: Math.round(s.y), stage: s.stage,
      shells: s.shells, taken: s.taken, lit: s.lit || [], visited: s.visited || [],
      hp: Math.round(s.hp), playSeconds: Math.round(s.playSeconds),
      deliveries: s.deliveries || 0, cargo: s.cargo || null,
      seen: s.seen || [], lookouts: s.lookouts || []
    });
  }
  function parseSave(text) {
    try {
      var s = JSON.parse(text);
      if (!s || s.v !== 1 || typeof s.stage !== 'number' || !Array.isArray(s.taken)) return null;
      if (!Array.isArray(s.lit)) s.lit = [];
      if (!Array.isArray(s.visited)) s.visited = [];
      s.visited = s.visited.filter(function (id) { return !!islandById(id); });
      s.stage = clamp(Math.floor(s.stage), 0, 8);
      s.x = clamp(+s.x || 900, 40, WORLD.w - 40);
      s.y = clamp(+s.y || 1900, 40, WORLD.h - 40);
      s.shells = Math.max(0, Math.floor(+s.shells || 0));
      s.hp = clamp(+s.hp || 100, 1, 100);
      s.playSeconds = Math.max(0, +s.playSeconds || 0);
      s.deliveries = Math.max(0, Math.floor(+s.deliveries || 0));
      if (!s.cargo || !islandById(s.cargo.from) || !islandById(s.cargo.to) ||
          s.cargo.from === s.cargo.to) s.cargo = null;
      else s.cargo = { from: s.cargo.from, to: s.cargo.to,
                       goods: CARGO_GOODS[s.cargo.from] };
      if (!Array.isArray(s.seen)) s.seen = [];
      s.seen = s.seen.filter(function (id) { return !!wildlifeById(id); });
      if (!Array.isArray(s.lookouts)) s.lookouts = [];
      s.lookouts = s.lookouts.filter(function (id) { return !!lookoutFor(id); });
      return s;
    } catch (e) { return null; }
  }

  var api = {
    WORLD: WORLD, ISLANDS: ISLANDS, BEACONS: BEACONS, QUESTS: QUESTS, ELDER: ELDER,
    islandById: islandById, beaconById: beaconById, ellipseDist: ellipseDist,
    nearestIsland: nearestIsland, isLand: isLand, isWater: isWater,
    shorePoint: shorePoint, dockPoint: dockPoint, boatPoint: boatPoint,
    objectiveFor: objectiveFor, routeWaypoints: routeWaypoints,
    advanceQuest: advanceQuest, litCount: litCount, mulberry32: mulberry32,
    clamp: clamp, dist: dist, stepStamina: stepStamina,
    sunElevation: sunElevation, darkness: darkness,
    UPGRADES: UPGRADES, upgradesFor: upgradesFor, nextLitBeacon: nextLitBeacon,
    achievementsFor: achievementsFor, CURRENTS: CURRENTS, currentAt: currentAt,
    CARGO_GOODS: CARGO_GOODS, cargoOffer: cargoOffer, cargoPoint: cargoPoint,
    WILDLIFE: WILDLIFE, wildlifeById: wildlifeById, sightingCount: sightingCount,
    LOOKOUTS: LOOKOUTS, lookoutFor: lookoutFor, windAt: windAt, windBoost: windBoost,
    serializeSave: serializeSave, parseSave: parseSave
  };
  root.KalaLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
