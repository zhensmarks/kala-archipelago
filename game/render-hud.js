(function () {
'use strict';
var G = window.KalaGame;
if (!G.ctx) return;
var { L, ctx, state, player, fill, pen, beginPath, rgba, GOLD, ellipse, font, roundRect, drawStar } = G;
function panel(x, y, w, h, alpha) {
fill(rgba(7, 34, 52, alpha || 0.86));
roundRect(x, y, w, h, 14); ctx.fill();
pen('rgba(255,217,130,0.75)', 2);
roundRect(x, y, w, h, 14); ctx.stroke(); }
function wrapText(text, x, y, maxW, lineH) {
var words = text.split(' '), line = '', yy = y;
for (var i = 0; i < words.length; i++) {
var test = line ? line + ' ' + words[i] : words[i];
if (ctx.measureText(test).width > maxW && line) {
ctx.fillText(line, x, yy); line = words[i]; yy += lineH;
} else line = test; }
if (line) ctx.fillText(line, x, yy);
return yy; }
function dayPhase() {
var phase = state.dayT < 0.06 || state.dayT > 0.94 ? 'Dawn'
: state.dayT < 0.4 ? 'Day' : state.dayT < 0.58 ? 'Dusk' : 'Night';
var wx = state.weather === 'rain' ? ' · Rain' : state.weather === 'cloudy' ? ' · Cloudy' : '';
return (phase === 'Night' ? '☾ ' : '☀ ') + phase + wx; }
function drawQuestTracker() {
var x = 16, y = 14, w = 384, pad = 16;
var quest = L.QUESTS[Math.min(state.stage, 7)];
var objective = state.stage >= 8
? 'Free-roam: sail anywhere, find every glow shell.' : quest.text;
ctx.font = font(600, 18);
var words = objective.split(' '), lines = 1, line = '';
words.forEach(function (word) {
var test = line ? line + ' ' + word : word;
if (ctx.measureText(test).width > w - pad * 2 && line) { lines++; line = word; } else line = test; });
var errandRow = null;
L.ERRANDS.forEach(function (e) {
var st = L.errandStatus(e, state.errands[e.id], G.errandStats());
if (!errandRow && (st === 1 || st === 2)) errandRow = { e, st }; });
var h = 34 + 28 + lines * 23 + 14 + 26 + 24 + 12 + (state.cargo ? 24 : 0) +
(errandRow ? 24 : 0);
panel(x, y, w, h);
ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
fill(GOLD); ctx.font = font(700, 11.5);
if ('letterSpacing' in ctx) ctx.letterSpacing = '2.4px';
ctx.fillText('KALA ARCHIPELAGO', x + pad, y + 24);
if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
ctx.textAlign = 'right'; fill('rgba(223,233,242,0.88)');
ctx.font = font(600, 12.5);
ctx.fillText(dayPhase(), x + w - pad, y + 24);
ctx.textAlign = 'left'; fill('#fff6e0');
ctx.font = font(700, 21, G.FONT_DISPLAY);
ctx.fillText(state.stage >= 8 ? 'The Lantern Isles Shine' : quest.title, x + pad, y + 52);
fill('#ffe9a8'); ctx.font = font(600, 18);
var endY = wrapText(objective, x + pad, y + 78, w - pad * 2, 23);
var gy = endY + 16;
pen('rgba(255,217,130,0.28)', 1);
beginPath(); ctx.moveTo(x + pad, gy); ctx.lineTo(x + w - pad, gy); ctx.stroke();
var litN = Object.keys(state.lit).length;
for (var i = 0; i < 6; i++) {
var px = x + pad + 8 + i * 22, py = gy + 17;
if (state.lit[L.BEACONS[i].id]) drawStar(px, py, 8, 3.6, GOLD, '#a86e10');
else drawStar(px, py, 8, 3.6, 'rgba(160,175,195,0.45)', 'rgba(220,230,240,0.65)'); }
ctx.font = font(600, 14); fill('#dfe9f2');
ctx.textBaseline = 'middle';
ctx.fillText(litN + ' of 6 beacons', x + pad + 142, gy + 18);
ctx.textAlign = 'right'; fill('#ffe9a8');
ctx.fillText('Shells ' + L.heldShells(state.shells, state.spent) + ' held', x + w - pad, gy + 18);
var up = L.upgradesFor(L.heldShells(state.shells, state.spent));
var shortName = { sails: 'Sails', lantern: 'Lantern', boots: 'Boots' };
var owned = L.UPGRADES.filter(function (u) { return up[u.id]; })
.map(function (u) { return u.icon + ' ' + shortName[u.id]; }).join('   ');
var ownedText = owned || ('Next: ' + up.next.icon + ' ' + up.next.name +
' at ' + up.next.shells + ' shells');
var guideText = 'Guide ' + L.sightingCount(Object.keys(state.seen)) +
'/8 · Mended ' + Object.keys(state.restored).length +
'/7 · Photos ' + Object.keys(state.photos).length + '/7';
ctx.textAlign = 'left'; ctx.font = font(600, 13);
if (ctx.measureText(ownedText).width + ctx.measureText(guideText).width >
w - pad * 2 - 14) ctx.font = font(600, 11.5);
fill(owned ? '#a8e3c8' : 'rgba(223,233,242,0.78)');
ctx.fillText(ownedText, x + pad, gy + 42);
ctx.textAlign = 'right'; fill('rgba(223,233,242,0.88)');
ctx.fillText(guideText, x + w - pad, gy + 42);
if (state.cargo) {
ctx.textAlign = 'left'; ctx.font = font(600, 13.5);
fill(GOLD);
ctx.fillText('▣ Cargo: ' + state.cargo.goods + ' → ' +
L.islandById(state.cargo.to).name.split(' · ')[0], x + pad, gy + 66);
ctx.textAlign = 'right'; fill('rgba(223,233,242,0.88)');
ctx.fillText('Deliveries ' + state.deliveries, x + w - pad, gy + 66); }
if (errandRow) { ctx.textAlign = 'left'; ctx.font = font(600, 13.5); fill('#ffb3c8');
ctx.fillText('✿ Errand: ' + errandRow.e.title +
(errandRow.st === 2 ? ' — tell ' + errandRow.e.npc + '!' : ''),
x + pad, gy + 66 + (state.cargo ? 24 : 0)); }
ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
function drawCompass() {
var w = 300, x = G.W / 2 - w / 2, y = 14;
if (G.W < 1180) return;
panel(x, y, w, 32, 0.78);
var heading = Math.atan2(Math.cos(player.face), -Math.sin(player.face));
var dirs = [['N', 0], ['NE', 0.785], ['E', 1.571], ['SE', 2.356],
['S', 3.142], ['SW', -2.356], ['W', -1.571], ['NW', -0.785]];
ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
var ox = null;
if (state.stage < 8) {
var obj = L.objectiveFor(state.stage);
var oa = Math.atan2(obj.x - player.x, -(obj.y - player.y));
var orel = L.clamp(G.shortAngle(oa - heading), -1.02, 1.02);
ox = G.W / 2 + orel / 1.25 * (w / 2 - 24);
fill('rgba(7,34,52,0.92)');
beginPath(); ctx.arc(ox, y + 16, 10.5, 0, 6.2832); ctx.fill();
drawStar(ox, y + 16, 8, 3.6, GOLD, '#a86e10'); }
dirs.forEach(function (d) {
var rel = G.shortAngle(d[1] - heading);
if (Math.abs(rel) > 1.25) return;
var cx = G.W / 2 + rel / 1.25 * (w / 2 - 24);
if (ox !== null && Math.abs(cx - ox) < 20) return;
ctx.font = d[0].length === 1 ? font(700, 15, G.FONT_DISPLAY) : font(600, 11.5);
fill(d[0] === 'N' ? '#ff9d7a' : '#dfe9f2');
ctx.globalAlpha = 1 - Math.abs(rel) / 1.6;
ctx.fillText(d[0], cx, y + 17);
ctx.globalAlpha = 1; });
fill(GOLD); beginPath();
ctx.moveTo(G.W / 2 - 5, y + 32); ctx.lineTo(G.W / 2 + 5, y + 32); ctx.lineTo(G.W / 2, y + 24);
ctx.closePath(); ctx.fill();
var wnd = L.windAt(state.time); var wrel = G.shortAngle(Math.atan2(wnd.x, -wnd.y) - heading);
ctx.save(); ctx.translate(x + w - 17, y + 16); ctx.rotate(wrel);
pen('#b8d97a', 2.2); ctx.lineCap = 'round';
beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -7);
ctx.moveTo(-4, -3); ctx.lineTo(0, -8); ctx.lineTo(4, -3); ctx.stroke(); ctx.restore();
ctx.textBaseline = 'alphabetic'; }
function drawMinimap() {
var w = 232, h = 164, foot = 24;
var x = G.W - w - 22, y = 20;
panel(x - 6, y - 6, w + 12, h + foot + 12, 0.88);
var sx = w / L.WORLD.w, sy = h / L.WORLD.h;
ctx.save();
roundRect(x, y, w, h, 9); ctx.clip();
var sea = ctx.createLinearGradient(x, y, x + w, y + h);
sea.addColorStop(0, '#0d6d8c'); sea.addColorStop(1, '#083f66');
fill(sea); ctx.fillRect(x, y, w, h);
ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
L.ISLANDS.forEach(function (isl) {
G.blobPath(ctx, isl, 1.03);
fill(G.PALETTES[isl.kind].grass); ctx.fill();
if (L.beaconById(isl.id)) {
fill(state.lit[isl.id] ? 'rgba(255,209,102,0.34)' : 'rgba(62,76,98,0.62)');
ctx.fill(); }
pen(G.PALETTES[isl.kind].sand, 26); ctx.stroke();
if (!state.visited[isl.id]) {
G.blobPath(ctx, isl, 1.12);
fill('rgba(210,225,238,0.55)'); ctx.fill(); } });
ctx.restore();
if (state.stage < 8) {
var pts = L.routeWaypoints(player.x, player.y, state.stage, !!player.inBoat);
pen(GOLD, 2.6); ctx.setLineDash([6, 5]);
ctx.lineDashOffset = -state.time * 22;
beginPath();
pts.forEach(function (p, i) {
var mx = x + p.x * sx, my = y + p.y * sy;
if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my); });
ctx.stroke(); ctx.setLineDash([]);
var obj = L.objectiveFor(state.stage);
drawStar(x + obj.x * sx, y + obj.y * sy, 9, 4, GOLD, '#a86e10'); }
L.BEACONS.forEach(function (b) {
ellipse(ctx, x + b.x * sx, y + b.y * sy, 5.5, 5.5, state.lit[b.id] ? GOLD : '#8d99a8');
pen(state.lit[b.id] ? '#a86e10' : '#39434f', 1.6);
beginPath(); ctx.arc(x + b.x * sx, y + b.y * sy, 5.5, 0, 6.2832); ctx.stroke(); });
if (state.cargo) {
var dest = L.cargoPoint(L.islandById(state.cargo.to));
fill('#ffb03a');
ctx.fillRect(x + dest.x * sx - 4.5, y + dest.y * sy - 4.5, 9, 9);
pen('#7d4a10', 1.6);
ctx.strokeRect(x + dest.x * sx - 4.5, y + dest.y * sy - 4.5, 9, 9); }
L.PHOTOS.forEach(function (ph) {
ellipse(ctx, x + ph.x * sx, y + ph.y * sy, 3.4, 3.4,
state.photos[ph.island] ? '#a8e3c8' : '#ffffff'); });
ellipse(ctx, x + G.whale.x * sx, y + G.whale.y * sy, 7, 4, '#7fd8e8');
pen('#08304a', 1.4);
beginPath(); ctx.ellipse(x + G.whale.x * sx, y + G.whale.y * sy, 7, 4, 0, 0, 6.2832); ctx.stroke();
var px = x + player.x * sx, py = y + player.y * sy;
ctx.save(); ctx.translate(px, py); ctx.rotate(player.face);
fill('#ffffff'); beginPath();
ctx.moveTo(9, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill();
pen('#08304a', 1.6); ctx.stroke();
ctx.restore(); ctx.restore();
ctx.textBaseline = 'middle'; fill('#ffe9a8');
ctx.font = font(700, 13, G.FONT_DISPLAY); ctx.textAlign = 'left';
ctx.fillText('N ↑', x + 2, y + h + foot / 2 + 1);
ctx.font = font(600, 12.5); fill('rgba(223,233,242,0.92)');
ctx.textAlign = 'right';
ctx.fillText('M — full chart', x + w - 2, y + h + foot / 2 + 1);
ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
function drawBars() {
var rows = [];
if (state.hp < 99.5) rows.push({ label: 'Health', v: state.hp, c: state.hp > 30 ? '#e8544e' : '#ff2e2e' });
if (state.stamina < 99.5) rows.push({ label: 'Stamina', v: state.stamina, c: '#4ecb71' });
if (!rows.length) return;
var x = 16, bw = 150, rh = 22;
var y = G.H - 16 - rows.length * rh;
fill('rgba(7,34,52,0.82)');
roundRect(x, y - 4, 76 + bw + 12, rows.length * rh + 8, 10); ctx.fill();
pen('rgba(255,217,130,0.45)', 1.2);
roundRect(x, y - 4, 76 + bw + 12, rows.length * rh + 8, 10); ctx.stroke();
rows.forEach(function (r, i) {
var ry = y + i * rh + rh / 2;
ctx.font = font(600, 12.5);
fill('#dfe9f2'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
ctx.fillText(r.label, x + 12, ry);
fill('rgba(255,255,255,0.18)');
roundRect(x + 76, ry - 4, bw, 8, 4); ctx.fill();
if (r.v > 0) {
fill(r.c);
roundRect(x + 76, ry - 4, Math.max(8, bw * r.v / 100), 8, 4); ctx.fill(); } });
ctx.textBaseline = 'alphabetic'; }
function drawControlsHint() {
if (state.stage !== 0 || state.mode !== 'play') return;
ctx.font = font(600, 13);
var hint = 'WASD move · E interact · M chart · H help';
var hw = ctx.measureText(hint).width + 28;
fill('rgba(7,34,52,0.78)');
roundRect(G.W - hw - 16, G.H - 44, hw, 28, 14); ctx.fill();
pen('rgba(255,217,130,0.5)', 1.2);
roundRect(G.W - hw - 16, G.H - 44, hw, 28, 14); ctx.stroke();
fill('#dfe9f2'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
ctx.fillText(hint, G.W - hw / 2 - 16, G.H - 29);
ctx.textBaseline = 'alphabetic'; }
function centrePill(text, centreY, size, weight, colour, strokeColour) {
ctx.font = font(weight, size);
var w = ctx.measureText(text).width + 40, h = size + 20;
fill('rgba(7,34,52,0.90)');
roundRect(G.W / 2 - w / 2, centreY - h / 2, w, h, h / 2); ctx.fill();
pen(strokeColour, 1.8);
roundRect(G.W / 2 - w / 2, centreY - h / 2, w, h, h / 2); ctx.stroke();
fill(colour); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
ctx.fillText(text, G.W / 2, centreY + 0.5);
ctx.textBaseline = 'alphabetic';
return h; }
function drawHUD() {
drawQuestTracker(); drawCompass(); drawMinimap();
drawBars(); drawControlsHint();
if (player.onWhale) centrePill('✦ SKY-WHALE · WASD fly · E land', 62, 16, 700, '#bfeaf2', '#7fd8e8');
if (state.flashT > 0) { fill('rgba(255,255,255,' + Math.min(0.85, state.flashT * 2.4) + ')');
ctx.fillRect(0, 0, G.W, G.H); }
if (state.photoCardT > 0 && state.photoCard) {
var cw = 252, ch = 158, cx2 = G.W - cw - 26, cy2 = G.H - ch - 26;
ctx.save(); ctx.translate(cx2 + cw / 2, cy2 + ch / 2); ctx.rotate(-0.035);
fill('#fffaf0'); roundRect(-cw / 2, -ch / 2, cw, ch, 8); ctx.fill();
pen('rgba(120,90,55,0.55)', 1.6); roundRect(-cw / 2, -ch / 2, cw, ch, 8); ctx.stroke();
var sky = ctx.createLinearGradient(0, -ch / 2 + 12, 0, ch / 2 - 44);
sky.addColorStop(0, '#7fd8e8'); sky.addColorStop(0.62, '#ffd166'); sky.addColorStop(1, '#0d6d8c');
fill(sky); ctx.fillRect(-cw / 2 + 12, -ch / 2 + 12, cw - 24, ch - 56);
ellipse(ctx, 62, -ch / 2 + 40, 17, 17, '#fff3c4');
fill('#2e7d9c'); beginPath(); ctx.ellipse(-38, -ch / 2 + 52, 52, 15, -0.12, 0, 6.2832); ctx.fill();
fill('#1f5d7d'); beginPath(); ctx.moveTo(-88, -ch / 2 + 48);
ctx.lineTo(-116, -ch / 2 + 34); ctx.lineTo(-108, -ch / 2 + 58); ctx.closePath(); ctx.fill();
fill('#3d9950'); beginPath(); ctx.ellipse(-70, ch / 2 - 52, 74, 20, 0, Math.PI, 0); ctx.fill();
fill('#4a3520'); ctx.font = font(700, 16.5, G.FONT_DISPLAY); ctx.textAlign = 'center';
ctx.fillText('📷 ' + state.photoCard, 0, ch / 2 - 24);
ctx.font = font(600, 12.5); fill('#7d6248');
ctx.fillText(Object.keys(state.photos).length + ' of 7 views · Lantern Isles', 0, ch / 2 - 6);
ctx.restore(); }
var promptH = 0;
if (state.mode === 'play') {
var it = G.nearestInteractable();
if (it) promptH = centrePill('E — ' + it.label, G.H - 52, 17, 700, '#fff6e0', GOLD); }
if (state.toastT > 0 && state.toast) {
ctx.globalAlpha = Math.min(1, state.toastT / 0.6);
var toastY = promptH ? G.H - 52 - promptH / 2 - 34 : G.H - 52;
centrePill(state.toast, toastY, 16, 600, '#ffe9a8', 'rgba(255,217,130,0.65)');
ctx.globalAlpha = 1; }
if (state.bannerT > 0 && state.banner) {
ctx.globalAlpha = Math.min(1, state.bannerT / 0.5);
ctx.font = font(700, 40, G.FONT_DISPLAY); ctx.textAlign = 'center';
fill('rgba(30,18,2,0.75)');
ctx.fillText(state.banner, G.W / 2 + 2, 104 + 2);
fill(GOLD);
ctx.fillText(state.banner, G.W / 2, 104);
ctx.globalAlpha = 1; }
if (state.chapterT > 0 && state.chapter) drawChapter(); }
function drawChapter() {
var a = Math.min(1, state.chapterT / 0.6, (4.2 - state.chapterT) / 0.35 + 0.2);
ctx.globalAlpha = Math.max(0, a);
ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
ctx.font = font(700, 40, G.FONT_DISPLAY);
var tw = ctx.measureText(state.chapter).width;
var cx = G.W / 2 + 84;
fill('rgba(4,20,32,0.40)');
roundRect(cx - tw / 2 - 30, 78, tw + 60, 124, 18); ctx.fill();
fill('rgba(4,20,32,0.72)');
ctx.fillText(state.chapter, cx + 3, 141);
fill('#ffe9a8');
ctx.fillText(state.chapter, cx, 138);
if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
var ry = 158, half = tw / 2 - 6;
pen('rgba(255,209,102,0.9)', 2.4); ctx.lineCap = 'round';
beginPath();
ctx.moveTo(cx - half, ry); ctx.lineTo(cx - 14, ry);
ctx.moveTo(cx + 14, ry); ctx.lineTo(cx + half, ry);
ctx.stroke();
drawStar(cx, ry, 9, 4, GOLD, '#a86e10');
if (state.chapterSub) {
ctx.font = font(600, 19);
fill('rgba(4,20,32,0.72)');
ctx.fillText(state.chapterSub, cx + 2, 188);
fill('#fff6e0');
ctx.fillText(state.chapterSub, cx, 186); }
ctx.globalAlpha = 1; }
function drawDialog() {
var d = state.dialog; if (!d) return;
var w = Math.min(760, G.W - 80), x = G.W / 2 - w / 2, y = G.H - 196;
panel(x, y, w, 118, 0.93);
ellipse(ctx, x + 52, y + 56, 34, 34, '#0d4a66');
pen(GOLD, 2.4);
beginPath(); ctx.arc(x + 52, y + 56, 34, 0, 6.2832); ctx.stroke();
ctx.save();
beginPath(); ctx.arc(x + 52, y + 56, 32, 0, 6.2832); ctx.clip();
G.drawPersonAt(x + 52, y + 82, { c: d.npc.c, hat: d.npc.hat }, 1, 0, false, false);
ctx.restore();
ctx.textAlign = 'left';
fill(GOLD);
ctx.font = font(700, 19, G.FONT_DISPLAY);
ctx.fillText(d.npc.name + ' · ' + d.npc.role, x + 104, y + 36);
fill('#fff6e0');
ctx.font = font(500, 18);
wrapText((d.lines || d.npc.lines)[d.line], x + 104, y + 66, w - 132, 25);
fill('rgba(223,233,242,0.85)');
ctx.font = font(600, 13); ctx.textAlign = 'right';
ctx.fillText('E / click ▸  (' + (d.line + 1) + '/' + (d.lines || d.npc.lines).length + ')', x + w - 18, y + 104); }
Object.assign(G, { panel, wrapText, dayPhase, drawQuestTracker, drawCompass,
drawMinimap, drawBars, drawControlsHint, centrePill, drawHUD, drawDialog });
})();
