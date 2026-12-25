// Kala Archipelago — screen rendering: title, chart overlay, panels, draw dispatch.
(function () {
'use strict';
var G = window.KalaGame;
if (!G.ctx) return;
var { L, ctx, state, player, fill, pen, beginPath, GOLD, ellipse, font, roundRect, drawStar, panel, wrapText } = G;
function drawTitle() {
var grad = ctx.createLinearGradient(0, 0, G.W * 0.72, 0);
grad.addColorStop(0, 'rgba(5,28,44,0.92)');
grad.addColorStop(0.62, 'rgba(5,28,44,0.78)');
grad.addColorStop(1, 'rgba(5,28,44,0)');
fill(grad); ctx.fillRect(0, 0, G.W, G.H);
ctx.textAlign = 'left';
var x = 64, y = Math.max(96, G.H * 0.16);
fill(GOLD); ctx.font = font(700, 15);
if ('letterSpacing' in ctx) ctx.letterSpacing = '3.2px';
ctx.fillText('AN OPEN-WORLD ISLAND ADVENTURE', x, y);
if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
fill('#fff6e0'); ctx.font = font(700, 86, G.FONT_DISPLAY);
ctx.fillText('KALA', x, y + 84);
ctx.font = font(700, 64, G.FONT_DISPLAY);
ctx.fillText('ARCHIPELAGO', x, y + 150);
fill(GOLD);
ctx.font = 'italic ' + font(600, 27, G.FONT_DISPLAY);
ctx.fillText('— The Lantern Isles —', x + 4, y + 192);
fill('#e8f0f6'); ctx.font = font(500, 18);
wrapText('A storm snuffed out the six beacons. Walk the shores, sail the straits, ' +
'and relight the Lantern Isles — island by island, lantern by lantern.',
x + 4, y + 232, 470, 27);
var cy = y + 318;
ctx.font = font(600, 16); fill('#ffe9a8');
['WASD / Arrows — walk & sail', 'E — talk, board the Skiff, relight beacons',
'Shift — sprint      M — chart      H — help'].forEach(function (line) {
ctx.fillText(line, x + 4, cy); cy += 27; });
var pulse = 0.72 + Math.sin(state.time * 3) * 0.28;
ctx.globalAlpha = pulse; fill(GOLD);
ctx.font = font(700, 24, G.FONT_DISPLAY);
ctx.fillText(state.stage > 0 || state.shells > 0 ? '▶  Press Enter to continue your voyage' : '▶  Press Enter or click to set sail', x + 4, cy + 26);
ctx.globalAlpha = 1;
if (state.stage > 0 || state.shells > 0) {
fill('rgba(223,233,242,0.9)');
ctx.font = font(600, 15);
ctx.fillText('Beacons lit: ' + Object.keys(state.lit).length + '/6 · Glow shells: ' + state.shells +
'/24 · Press N for a new voyage', x + 4, cy + 56); } }
function drawMapOverlay() {
fill('rgba(4,22,36,0.72)'); ctx.fillRect(0, 0, G.W, G.H);
var w = Math.min(1060, G.W - 70), h = Math.min(700, G.H - 60);
var x = G.W / 2 - w / 2, y = G.H / 2 - h / 2;
fill('#f3e2bc');
roundRect(x, y, w, h, 18); ctx.fill();
pen('#a87c4f', 4);
roundRect(x, y, w, h, 18); ctx.stroke();
pen('rgba(168,124,79,0.55)', 1.6);
roundRect(x + 12, y + 12, w - 24, h - 24, 12); ctx.stroke();
fill('#5a4028'); ctx.textAlign = 'center';
ctx.font = font(700, 32, G.FONT_DISPLAY);
ctx.fillText('Chart of the Lantern Isles', G.W / 2, y + 52);
var mx = x + 44, my = y + 76, mw = w - 88, mh = h - 168;
var sx = mw / L.WORLD.w, sy = mh / L.WORLD.h;
ctx.save();
roundRect(mx, my, mw, mh, 12); ctx.clip();
var sea = ctx.createLinearGradient(mx, my, mx + mw, my + mh);
sea.addColorStop(0, '#2e8aa8'); sea.addColorStop(1, '#175f86');
fill(sea); ctx.fillRect(mx, my, mw, mh);
ctx.save(); ctx.translate(mx + mw - 58, my + 58);
pen('rgba(255,246,224,0.85)', 2);
beginPath(); ctx.arc(0, 0, 34, 0, 6.2832); ctx.stroke();
for (var ci = 0; ci < 8; ci++) {
var ca = ci * Math.PI / 4, len = ci % 2 ? 22 : 34;
beginPath(); ctx.moveTo(0, 0);
ctx.lineTo(Math.cos(ca) * len, Math.sin(ca) * len); ctx.stroke(); }
fill('#fff6e0'); ctx.font = font(700, 16, G.FONT_DISPLAY);
ctx.fillText('N', 0, -42);
ctx.restore();
ctx.save(); ctx.translate(mx, my); ctx.scale(sx, sy);
L.ISLANDS.forEach(function (isl) {
G.blobPath(ctx, isl, 1.05);
fill(G.PALETTES[isl.kind].sand); ctx.fill();
G.blobPath(ctx, isl, 0.96);
fill(G.PALETTES[isl.kind].grass); ctx.fill();
if (!state.visited[isl.id]) {
G.blobPath(ctx, isl, 1.14);
fill('rgba(226,236,246,0.66)'); ctx.fill(); } });
ctx.restore();
// Fog over uncharted isles.
L.ISLANDS.forEach(function (isl) {
if (state.visited[isl.id]) return;
var fx = mx + isl.cx * sx, fy = my + isl.cy * sy;
fill('rgba(240,247,252,0.55)');
[[-34, 6, 38, 13], [6, -6, 46, 16], [38, 8, 32, 12]].forEach(function (pu) {
beginPath(); ctx.ellipse(fx + pu[0], fy + pu[1], pu[2], pu[3], 0, 0, 6.2832); ctx.fill(); }); });
// Currents as chevrons.
pen('rgba(190,240,250,0.85)', 2.6);
ctx.lineCap = 'round'; ctx.lineJoin = 'round';
L.CURRENTS.forEach(function (cur) {
var dx = cur.x2 - cur.x1, dy = cur.y2 - cur.y1;
var len = Math.sqrt(dx * dx + dy * dy), ux = dx / len, uy = dy / len;
for (var d = 30; d < len; d += 62) {
var cwx = cur.x1 + ux * d, cwy = cur.y1 + uy * d;
if (L.nearestIsland(cwx, cwy).dist < 1.03) continue;
var ax = mx + cwx * sx, ay = my + cwy * sy;
ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(uy, ux));
beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(3, 0); ctx.lineTo(-7, 6); ctx.stroke();
ctx.restore(); } });
if (state.cargo) {
var cdest = L.cargoPoint(L.islandById(state.cargo.to));
fill('#ffb03a');
ctx.fillRect(mx + cdest.x * sx - 7, my + cdest.y * sy - 7, 14, 14);
pen('#7d4a10', 2);
ctx.strokeRect(mx + cdest.x * sx - 7, my + cdest.y * sy - 7, 14, 14); }
ctx.font = font(400, 19);
ctx.fillText('▲', mx + 950 * sx, my + 470 * sy); // Cinderpeak
ctx.fillText('♜', mx + 380 * sx, my + 1090 * sy); // Gullspire
ctx.fillText('⚓', mx + 900 * sx, my + 1850 * sy); // Lanternwick
ctx.fillText('♣', mx + 2720 * sx, my + 650 * sy); // Mother Mangrove
ctx.fillText('✦', mx + 2720 * sx, my + 1900 * sy); // First Lantern
if (state.stage < 8) {
var pts = L.routeWaypoints(player.x, player.y, state.stage, !!player.inBoat);
pen(GOLD, 4); ctx.setLineDash([11, 8]);
ctx.lineDashOffset = -state.time * 30;
beginPath();
pts.forEach(function (p, i) {
if (i === 0) ctx.moveTo(mx + p.x * sx, my + p.y * sy);
else ctx.lineTo(mx + p.x * sx, my + p.y * sy); });
ctx.stroke(); ctx.setLineDash([]);
var obj = L.objectiveFor(state.stage);
drawStar(mx + obj.x * sx, my + obj.y * sy, 15, 6.5, GOLD, '#a86e10'); }
ctx.textAlign = 'center';
L.BEACONS.forEach(function (b) {
var bx = mx + b.x * sx, by = my + b.y * sy;
ellipse(ctx, bx, by, 8, 8, state.lit[b.id] ? GOLD : '#8d99a6');
pen('#5a4028', 2);
beginPath(); ctx.arc(bx, by, 8, 0, 6.2832); ctx.stroke(); });
// Lookout pennants: gold once climbed.
L.LOOKOUTS.forEach(function (lo) {
var lx2 = mx + lo.x * sx, ly2b = my + lo.y * sy;
fill(state.lookouts[lo.island] ? GOLD : 'rgba(255,246,224,0.75)');
beginPath(); ctx.moveTo(lx2, ly2b - 9); ctx.lineTo(lx2 + 11, ly2b - 4);
ctx.lineTo(lx2, ly2b + 1); ctx.closePath(); ctx.fill();
pen('#5a4028', 1.8);
beginPath(); ctx.moveTo(lx2, ly2b - 10); ctx.lineTo(lx2, ly2b + 7); ctx.stroke(); });
L.ISLANDS.forEach(function (isl) {
var lx = mx + isl.cx * sx, ly = my + isl.cy * sy + isl.ry * sy * 0.62;
ctx.font = font(700, 16.5, G.FONT_DISPLAY);
fill('rgba(40,28,14,0.85)');
ctx.fillText(isl.name, lx + 1, ly + 1);
fill('#fff6e0');
ctx.fillText(isl.name, lx, ly); });
var px = mx + player.x * sx, py = my + player.y * sy;
ctx.save(); ctx.translate(px, py); ctx.rotate(player.face);
fill('#ffffff'); beginPath();
ctx.moveTo(14, 0); ctx.lineTo(-9, -9); ctx.lineTo(-4, 0); ctx.lineTo(-9, 9); ctx.closePath(); ctx.fill();
pen('#08304a', 2.2); ctx.stroke();
ctx.restore();
G.labelPill(px, py - 30, 'YOU', '#ffffff');
ctx.restore();
var ly2 = y + h - 40;
ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
ctx.font = font(600, 15); fill('#5a4028');
ellipse(ctx, x + 58, ly2, 7.5, 7.5, GOLD);
fill('#5a4028'); ctx.fillText('Beacon lit', x + 74, ly2);
ellipse(ctx, x + 196, ly2, 7.5, 7.5, '#8d99a6');
fill('#5a4028'); ctx.fillText('Beacon dark', x + 212, ly2);
drawStar(x + 352, ly2, 10, 4.6, GOLD, '#a86e10');
fill('#5a4028');
ctx.fillText('Objective: ' + (state.stage < 8 ? L.objectiveFor(state.stage).label : 'free-roam'), x + 370, ly2);
ctx.textAlign = 'right';
ctx.fillText('» current · Fog = uncharted · M — close', x + w - 40, ly2);
ctx.textBaseline = 'alphabetic'; }
function drawPanelOverlay(title, lines, footer) {
fill('rgba(4,22,36,0.66)'); ctx.fillRect(0, 0, G.W, G.H);
var w = Math.min(680, G.W - 60), lineH = lines.length > 24 ? 20.5 : lines.length > 20 ? 22.5 : lines.length > 16 ? 25 : 31;
var h = Math.min(G.H - 40, 128 + lines.length * lineH);
var x = G.W / 2 - w / 2, y = G.H / 2 - h / 2;
panel(x, y, w, h, 0.96);
ctx.textAlign = 'center'; fill(GOLD);
ctx.font = font(700, 34, G.FONT_DISPLAY);
ctx.fillText(title, G.W / 2, y + 56);
pen('rgba(255,217,130,0.28)', 1);
beginPath(); ctx.moveTo(x + 36, y + 74); ctx.lineTo(x + w - 36, y + 74); ctx.stroke();
ctx.textAlign = 'left'; fill('#fff6e0');
ctx.font = font(500, lines.length > 24 ? 14.5 : lines.length > 16 ? 15.5 : 17);
lines.forEach(function (line, i) {
if (line) ctx.fillText(line, x + 40, y + 102 + i * lineH); });
ctx.textAlign = 'center';
fill('rgba(223,233,242,0.9)');
ctx.font = font(600, 14.5);
ctx.fillText(footer, G.W / 2, y + h - 24); }
function draw() {
G.drawWorld();
if (state.mode === 'title') { drawTitle(); return; }
var overlay = state.mode === 'map' || state.mode === 'journal' ||
state.mode === 'pause' || state.mode === 'help' || state.mode === 'win';
if (!overlay) G.drawHUD();
if (state.mode === 'dialog') G.drawDialog();
if (state.mode === 'journal') {
var ach = L.achievementsFor({
lit: Object.keys(state.lit).length, shells: state.shells,
visited: Object.keys(state.visited).length, won: state.won,
deliveries: state.deliveries,
seen: L.sightingCount(Object.keys(state.seen)),
lookouts: Object.keys(state.lookouts).length,
restored: Object.keys(state.restored).length,
errands: L.ERRANDS.filter(function (e) { return state.errands[e.id] === 3; }).length });
var upJ = L.upgradesFor(L.heldShells(state.shells, state.spent));
var lines = ach.map(function (a) {
return (a.done ? '✦ ' : '○ ') + a.name + ' — ' + a.desc; });
L.UPGRADES.forEach(function (u) {
lines.push(u.icon + '  ' + u.name + (upJ[u.id] ? ' — unlocked ✓'
: ' — at ' + u.shells + ' shells held')); });
lines.push('Isles charted: ' + Object.keys(state.visited).length + '/7 · Beacons: ' +
Object.keys(state.lit).length + '/6 · Shells: ' +
L.heldShells(state.shells, state.spent) + ' held · ' + state.shells + ' gathered');
lines.push('Lanterns mended: ' + Object.keys(state.restored).length + '/7' +
(state.spent ? ' (' + state.spent + ' spent)' : '') +
' · Cargo deliveries: ' + state.deliveries +
(state.cargo ? ' · carrying ' + state.cargo.goods + ' → ' +
L.islandById(state.cargo.to).name.split(' · ')[0] : ''));
lines.push('Field guide — ' + L.sightingCount(Object.keys(state.seen)) +
'/8 observed (walk up close, press E):');
for (var wi = 0; wi < L.WILDLIFE.length; wi += 2) {
var pair = [L.WILDLIFE[wi], L.WILDLIFE[wi + 1]].map(function (w) {
return (state.seen[w.id] ? '✓ ' : '○ ') + w.name; });
lines.push('   ' + pair[0] + '      ' + pair[1]); }
L.ERRANDS.forEach(function (e) {
var st = L.errandStatus(e, state.errands[e.id], G.errandStats());
lines.push((st === 3 ? '✦ ' : st === 2 ? '▸ ' : st === 1 ? '○ ' : '· ') +
'✿ ' + e.title + ': ' + (st === 3 ? 'done — ' + e.npc + ' is grateful'
: st === 2 ? 'tell ' + e.npc + ' in ' + e.home
: st === 1 ? e.short : 'ask ' + e.npc + ' in ' + e.home)); });
lines.push('Stamps: ' + L.ISLANDS.map(function (isl) {
return (state.lookouts[isl.id] ? '✦' : '○') + isl.name.split(' ')[0]; }).join(' '));
drawPanelOverlay('Captain\'s Journal', lines, 'J / Esc — back to the isles'); }
if (state.mode === 'map') drawMapOverlay();
if (state.mode === 'pause') drawPanelOverlay('Paused', [
'The tide waits for no one — except you.',
'Beacons lit: ' + Object.keys(state.lit).length + '/6 · Glow shells gathered: ' + state.shells,
'Progress saves automatically on this device.'
], 'Esc / P — resume · M — chart · J — journal · H — help');
if (state.mode === 'help') drawPanelOverlay('How to Play', [
'WASD / Arrow keys — walk and sail (or click to move)',
'E — talk, board the Skiff, step ashore, relight beacons',
'Shift — sprint (watch stamina) · M — chart of the isles',
'Follow the golden route to your objective — or ignore it',
'and explore: every island is reachable from the start.',
'Mind Cinderpeak lava and jellyfish in the straits.',
'Glow shells held unlock upgrades (6/12/18). J — journal.',
'Mend each isle\'s old lanterns (E, 2 shells held) — lit for good.',
'F beside a lit beacon rides its light to the next beacon.',
'Chevron currents carry the Skiff — ride them, do not fight them.',
'Load cargo crates at a dock (E), deliver them to the named isle.',
'Neighbours ask errands (Sella, Pip, Ivo) — help crosses the',
'straits via cargo, field guide, mending. Journal J.',
'Wind fills the sail: follow the leaves + green compass arrow.',
'Observe creatures up close (E) for the field guide; climb each',
'island lookout (E) to chart it. Dark beacons smoulder smoke.',
'Chart fog lifts as you land on each island. Sound: 0 to mute.'
], 'H / Esc — back to the isles');
if (state.mode === 'win') {
var mins = Math.floor(state.playSeconds / 60), secs = Math.floor(state.playSeconds % 60);
drawPanelOverlay('✦ The Lantern Isles Shine Again ✦', [
'All six beacons burn, and the sea remembers the way home.',
'Voyage time: ' + mins + 'm ' + secs + 's · Glow shells gathered: ' + state.shells,
state.shells >= 24 ? 'Every glow shell found — a true Keeper of the Isles!'
: 'The isles are yours: free-roam and find the remaining shells.'
], 'Enter / click — keep exploring'); } }
Object.assign(G, { drawTitle, drawMapOverlay, drawPanelOverlay, draw });
})();
