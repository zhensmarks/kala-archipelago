(function () {
'use strict'; var G = window.KalaGame;
if (!G.ctx) return;
var L = G.L, SCENE = G.SCENE, state = G.state, player = G.player,
camera = G.camera, keys = G.keys, birds = G.birds, clouds = G.clouds,
turtles = G.turtles, butterflies = G.butterflies, critters = G.critters,
NPCS = G.NPCS, npcBoat = G.npcBoat, LAVA = G.LAVA, jellies = G.jellies,
shells = G.shells, rngAmbient = G.rngAmbient;
function tryMove(nx, ny, inBoat) {
var ok = inBoat ? L.isWater(nx, ny) : L.isLand(nx, ny);
if (ok) { player.x = nx; player.y = ny; return true; }
if (inBoat ? L.isWater(nx, player.y) : L.isLand(nx, player.y)) { player.x = nx; return true; }
if (inBoat ? L.isWater(player.x, ny) : L.isLand(player.x, ny)) { player.y = ny; return true; }
return false;
}
function updateWhale(dt) {
var w = G.whale;
if (w.mode === 'staged') { }
else if (w.mode === 'orbit' || w.mode === 'leave') {
var o = L.whaleOrbit(state.time);
if (w.mode === 'orbit') { w.x = o.x; w.y = o.y; w.a = o.a; }
else {
var dx = o.x - w.x, dy = o.y - w.y, d = Math.sqrt(dx * dx + dy * dy);
if (d < 60) w.mode = 'orbit';
else { w.a = Math.atan2(dy, dx); w.x += dx / d * 340 * dt; w.y += dy / d * 340 * dt; }
}
} else if (w.mode === 'coming') {
var cx = w.tx - w.x, cy = w.ty - w.y, cd = Math.sqrt(cx * cx + cy * cy);
if (cd < 46) { w.mode = 'ride'; if (state.mode === 'play') G.mountWhale(); }
else { w.a = Math.atan2(cy, cx); var sp = Math.min(560, 180 + cd * 0.55);
w.x += cx / cd * sp * dt; w.y += cy / cd * sp * dt; }
} else if (w.mode === 'ride') { w.x = player.x; w.y = player.y; w.a = player.face; }
if (rngAmbient() < 0.12) G.particles.push({ kind: 'mote',
x: w.x + (rngAmbient() - 0.5) * 220, y: w.y - 60 - rngAmbient() * 60,
ph: rngAmbient() * 6.28, t: 0, life: 2.6 });
}
function update(dt) {
state.time += dt;
if (state.toastT > 0) state.toastT -= dt; if (state.bannerT > 0) state.bannerT -= dt;
if (state.chapterT > 0) state.chapterT -= dt;
if (state.flashT > 0) state.flashT -= dt;
if (state.photoCardT > 0) state.photoCardT -= dt;
updateWhale(dt);
birds.forEach(function (b) {
b.x += Math.cos(b.a) * b.v * dt; b.y += Math.sin(b.a) * b.v * dt; b.flap += dt * 9;
if (b.x < -60) b.x = L.WORLD.w + 60; if (b.x > L.WORLD.w + 60) b.x = -60;
if (b.y < -60) b.y = L.WORLD.h + 60; if (b.y > L.WORLD.h + 60) b.y = -60;
});
clouds.forEach(function (c) { c.x += c.v * dt;
if (c.x > L.WORLD.w + 320) { c.x = -320; c.y = rngAmbient() * L.WORLD.h; }
});
npcBoat.t = (npcBoat.t + dt / 95) % 1;
var nbA = { x: 1420, y: 1560 }, nbB = { x: 1420, y: 1160 }, nbC = { x: 1650, y: 1250 };
var tt = npcBoat.t, uu = 1 - tt;
var nbx = uu * uu * nbA.x + 2 * uu * tt * nbB.x + tt * tt * nbC.x;
var nby = uu * uu * nbA.y + 2 * uu * tt * nbB.y + tt * tt * nbC.y;
npcBoat.a = Math.atan2(nby - npcBoat.y, nbx - npcBoat.x);
npcBoat.x = nbx; npcBoat.y = nby; jellies.forEach(function (j) { j.ph += dt * 1.6; });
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
tu.ph += dt; tu.a += Math.sin(state.time * 0.11 + tu.ph) * 0.12 * dt;
var tx2 = tu.x + Math.cos(tu.a) * 17 * dt, ty2 = tu.y + Math.sin(tu.a) * 17 * dt;
if (L.isWater(tx2, ty2)) { tu.x = tx2; tu.y = ty2; } else tu.a += 2.4 * dt;
});
butterflies.forEach(function (bf) {
bf.x = bf.hx + Math.sin(state.time * 0.7 + bf.ph) * 52;
bf.y = bf.hy + Math.cos(state.time * 0.9 + bf.ph * 2) * 34 - 14;
});
critters.forEach(function (c) {
var t = state.time * 0.35 + c.ph;
c.x = c.hx + Math.sin(t) * (c.id === 'moth' ? 34 : 46);
c.y = c.hy + Math.cos(t * 1.6) * (c.id === 'moth' ? 22 : 16);
});
if (rngAmbient() < 0.5 && G.particles.length < 320) {
var wnd = L.windAt(state.time);
G.particles.push({ kind: 'leaf',
x: camera.x + (rngAmbient() - 0.5) * 1500 - wnd.x * 500,
y: camera.y + (rngAmbient() - 0.5) * 950 - wnd.y * 320,
vx: wnd.x * 95, vy: wnd.y * 95, ph: rngAmbient() * 6.28, t: 0, life: 5 });
}
if (rngAmbient() < 0.3 && G.particles.length < 300) {
G.particles.push({ kind: 'smoke', x: 950 + (rngAmbient() - 0.5) * 36, y: 428,
vx: 9 + rngAmbient() * 8, vy: -26 - rngAmbient() * 14, r: 12 + rngAmbient() * 12,
t: 0, life: 3.4 + rngAmbient() * 1.6 });
}
if (state.hopT > 0) state.hopT -= dt; if (state.shakeT > 0) state.shakeT -= dt;
G.particles = G.particles.filter(function (p) {
p.t += dt;
if (p.kind === 'spark') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.vx *= 0.98; }
if (p.kind === 'wake') { p.r += 26 * dt; }
if (p.kind === 'mote') { p.x += Math.sin(state.time + p.ph) * 8 * dt; p.y -= 6 * dt; }
if (p.kind === 'smoke') { p.x += p.vx * dt; p.y += p.vy * dt; p.r += 13 * dt; }
if (p.kind === 'leaf') { p.x += p.vx * dt; p.y += p.vy * dt + Math.sin(state.time * 3 + p.ph) * 14 * dt; }
return p.t < p.life;
});
if (state.mode !== 'play') { updateCamera(dt); return; }
state.playSeconds += dt; var nearIsl = L.nearestIsland(player.x, player.y);
if (!player.onWhale && nearIsl.dist <= 1.02 && !state.visited[nearIsl.island.id]) {
state.visited[nearIsl.island.id] = true; G.banner(nearIsl.island.name);
G.toast('New island charted — ' + Object.keys(state.visited).length + ' of 7');
G.chime([659, 880]); G.save();
}
if (!SCENE) state.dayT = (state.dayT + dt / 300) % 1;
state.weatherT -= dt;
if (state.weatherT <= 0 && !SCENE) { var roll = rngAmbient();
state.weather = roll < 0.55 ? 'clear' : (roll < 0.8 ? 'cloudy' : 'rain');
state.weatherT = 45 + rngAmbient() * 50;
if (state.weather === 'rain') G.toast('A squall rolls over the isles…');
}
var iv = G.inputVector();
var sprint = (keys['shift']) && state.stamina > 1 && !player.inBoat && !player.onWhale;
player.moving = (iv.x !== 0 || iv.y !== 0);
var up = L.upgradesFor(L.heldShells(state.shells, state.spent));
var speed = player.onWhale ? 475 : player.inBoat ? 235 * up.boatSpeed : (sprint ? 285 * up.sprintSpeed : 178);
if (player.inBoat && state.weather === 'rain') speed *= 1.18;
var current = player.inBoat ? L.currentAt(player.x, player.y) : null;
if (current && current.id !== state.currentId) {
G.toast('The ' + current.name + ' takes the Skiff — ride it!');
if (!state.currentsSeen[current.id]) {
state.currentsSeen[current.id] = true;
G.chapter('SAIL THE CURRENTS', current.name);
}
}
state.currentId = current ? current.id : '';
if (current && player.moving) { speed *= 1 + (iv.x * current.ux + iv.y * current.uy) * 0.3; }
if (player.inBoat && player.moving) { speed *= L.windBoost(L.windAt(state.time), iv.x, iv.y); }
if (player.inBoat) { jellies.forEach(function (j) {
if (L.dist(player.x, player.y, j.x, j.y + Math.sin(j.ph) * 8) < j.r + 26) speed *= 0.45;
}); }
player.speed = player.moving ? speed : 0;
if (player.moving) { player.face = Math.atan2(iv.y, iv.x);
if (iv.x !== 0) player.dir = iv.x > 0 ? 1 : -1;
player.walk += dt * (sprint ? 13 : 9.5);
var moved;
if (player.onWhale) {
player.x = L.clamp(player.x + iv.x * speed * dt, 60, L.WORLD.w - 60);
player.y = L.clamp(player.y + iv.y * speed * dt, 60, L.WORLD.h - 60);
moved = true;
} else moved = tryMove(player.x + iv.x * speed * dt, player.y + iv.y * speed * dt, !!player.inBoat);
if (!moved && state.clickTarget) state.clickTarget = null;
if (player.inBoat) {
if (current) tryMove(player.x + current.x * dt, player.y + current.y * dt, true);
player.inBoat.x = player.x; player.inBoat.y = player.y;
player.inBoat.a += (shortAngle(player.face) - shortAngle(player.inBoat.a)) * Math.min(1, dt * 4);
if (rngAmbient() < 0.5) G.particles.push({ kind: 'wake', x: player.x - Math.cos(player.face) * 26, y: player.y - Math.sin(player.face) * 14, r: 6, t: 0, life: 0.9 });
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
} var hurt = false;
if (!player.inBoat && !player.onWhale) LAVA.forEach(function (lv) {
if (L.dist(player.x, player.y, lv[0], lv[1]) < lv[2]) hurt = true;
});
if (hurt) {
state.hp -= 14 * dt; state.hurtT = 4;
if (rngAmbient() < 0.4) G.burst(player.x, player.y - 14, '#ff7b54', 3, 60);
if (state.hp <= 0) {
state.hp = 100; player.x = 900; player.y = 1960; player.inBoat = null;
G.banner('The tide carries you home'); G.toast('You wake in Lanternwick, singed but alive.');
G.save();
}
} else {
state.hurtT = Math.max(0, state.hurtT - dt);
if (state.hurtT === 0) state.hp = Math.min(100, state.hp + 3.2 * dt);
}
if (!player.inBoat && !player.onWhale) shells.forEach(function (sh) {
if (state.taken[sh.id]) return;
var sd = L.dist(player.x, player.y, sh.x, sh.y);
if (sd < up.shellMagnet && sd > 30) {
sh.x += (player.x - sh.x) * dt * 2.6; sh.y += (player.y - sh.y) * dt * 2.6;
}
if (sd < 36) {
state.taken[sh.id] = true; state.shells++;
G.burst(sh.x, sh.y - 8, '#ffe9a8', 18, 90);
var unlocked = null, held = L.heldShells(state.shells, state.spent);
L.UPGRADES.forEach(function (u) { if (u.shells === held) unlocked = u; });
if (unlocked) {
G.banner(unlocked.icon + ' ' + unlocked.name + ' unlocked!');
G.toast(held + ' glow shells in hand — your voyage grows stronger. (J journal)');
G.fanfare();
} else {
var nx = L.upgradesFor(held).next;
G.toast('Glow shell ' + state.shells + '/24 found · ' + held + ' in hand' +
(nx ? ' — ' + (nx.shells - held) + ' more held for ' + nx.name : ''));
G.chime([880 + state.shells * 18, 1174 + state.shells * 18]);
}
G.save();
}
});
if (rngAmbient() < 0.25 && G.particles.length < 260) {
G.particles.push({ kind: 'mote', x: player.x + (rngAmbient() - 0.5) * 620, y: player.y + (rngAmbient() - 0.5) * 420, ph: rngAmbient() * 6.28, t: 0, life: 3.5 });
}
updateCamera(dt);
} function shortAngle(a) { while (a > Math.PI) a -= 6.2832; while (a < -Math.PI) a += 6.2832; return a; }
function updateCamera(dt) {
if (SCENE) return;
var zoomTarget = state.mode === 'title' ? 0.92 : player.onWhale ? 0.6 : (player.inBoat ? 0.8 : 1);
camera.zoom += (zoomTarget - camera.zoom) * (1 - Math.exp(-dt * 2.2));
var viewW = G.W / camera.zoom, viewH = G.H / camera.zoom;
var look = player.moving ? 64 : 0;
var tx = L.clamp(player.x + Math.cos(player.face) * look, viewW / 2 - 120, L.WORLD.w - viewW / 2 + 120);
var ty = L.clamp(player.y + Math.sin(player.face) * look * 0.7, viewH / 2 - 100, L.WORLD.h - viewH / 2 + 100);
if (viewW >= L.WORLD.w) tx = L.WORLD.w / 2;
if (viewH >= L.WORLD.h) ty = L.WORLD.h / 2;
var k = 1 - Math.exp(-dt * 4.2);
camera.x += (tx - camera.x) * k; camera.y += (ty - camera.y) * k;
if (state.shakeT > 0) {
camera.x += (rngAmbient() - 0.5) * 7 * state.shakeT;
camera.y += (rngAmbient() - 0.5) * 7 * state.shakeT;
}
}
Object.assign(G, { tryMove, update, shortAngle, updateCamera });
})();
