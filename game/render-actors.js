// Kala Archipelago — actor rendering: screen transform, sun shadows, boat, person, beacons.
(function () {
'use strict';
var G = window.KalaGame;
if (!G.ctx) return;
var { L, ctx, state, player, camera, fill, pen, beginPath, rgba, GOLD, ellipse } = G;
function toScreen(x, y) {
return { x: (x - camera.x) * camera.zoom + G.W / 2,
y: (y - camera.y) * camera.zoom + G.H / 2 }; }
function onScreen(x, y, m) {
var s = toScreen(x, y);
return s.x > -m && s.x < G.W + m && s.y > -m && s.y < G.H + m; }
// Shadows lean away from the one sun.
function sunShadow() {
var elev = L.sunElevation(state.dayT);
var az = state.dayT * Math.PI * 2; // east -> west
var len = elev > 0 ? 4 + (1 - elev) * 15 : 5;
return { x: -Math.cos(az) * len, y: 4 + Math.abs(Math.sin(az)) * len * 0.35,
alpha: elev > 0 ? 0.3 : 0.18 }; }
function drawBoatShape(x, y, angle, sailColour, withSailor, hasCargo) {
var s = toScreen(x, y), bobY = Math.sin(state.time * 1.9 + x * 0.013) * 2.4;
ctx.save(); ctx.translate(s.x, s.y + bobY + 16); ctx.scale(1.18, -0.62);
ctx.globalAlpha = 0.16 + L.darkness(state.dayT) * 0.14;
fill(sailColour); beginPath();
ctx.moveTo(2, -56); ctx.quadraticCurveTo(30, -34, 26, -8); ctx.lineTo(2, -8);
ctx.closePath(); ctx.fill();
ctx.restore(); ctx.globalAlpha = 1; var shd = sunShadow();
ctx.save(); ctx.translate(s.x, s.y + bobY); ctx.scale(1.18, 1.18);
fill(rgba(10, 50, 70, shd.alpha));
beginPath(); ctx.ellipse(4 + shd.x, 12 + shd.y * 0.4, 44, 15, 0, 0, 6.2832); ctx.fill();
ctx.rotate(angle);
fill('#8a5a36'); beginPath();
ctx.moveTo(42, 0); ctx.quadraticCurveTo(18, 17, -30, 14);
ctx.quadraticCurveTo(-42, 8, -42, 0); ctx.quadraticCurveTo(-42, -8, -30, -14);
ctx.quadraticCurveTo(18, -17, 42, 0); ctx.closePath(); ctx.fill();
fill('#a87448'); beginPath();
ctx.moveTo(36, 0); ctx.quadraticCurveTo(14, 12, -28, 10);
ctx.quadraticCurveTo(-36, 5, -36, 0); ctx.quadraticCurveTo(-36, -5, -28, -10);
ctx.quadraticCurveTo(14, -12, 36, 0); ctx.closePath(); ctx.fill();
pen('#6d4525', 2.5);
beginPath(); ctx.moveTo(42, 0); ctx.quadraticCurveTo(18, 17, -30, 14); ctx.stroke();
beginPath(); ctx.moveTo(42, 0); ctx.quadraticCurveTo(18, -17, -30, -14); ctx.stroke();
fill('#7d5736'); ctx.fillRect(-24, -10, 7, 20); ctx.fillRect(8, -10, 7, 20);
ellipse(ctx, -32, 0, 7, 6, '#c49a63');
if (hasCargo) {
fill('#c49a63'); ctx.fillRect(-30, -11, 19, 22);
pen('#7d5a36', 2); ctx.strokeRect(-30, -11, 19, 22);
beginPath();
ctx.moveTo(-30, -11); ctx.lineTo(-11, 11);
ctx.moveTo(-11, -11); ctx.lineTo(-30, 11); ctx.stroke(); }
// Mast/sail upright in screen space, for readability.
ctx.restore();
ctx.save(); ctx.translate(s.x, s.y + bobY); ctx.scale(1.18, 1.18);
pen('#6d4525', 4); ctx.lineCap = 'round';
beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -58); ctx.stroke();
var billow = Math.sin(state.time * 1.7 + x * 0.01) * 5;
fill(sailColour); beginPath();
ctx.moveTo(2, -56);
ctx.quadraticCurveTo(30 + billow, -34, 26, -8);
ctx.lineTo(2, -8); ctx.closePath(); ctx.fill();
fill('rgba(217,79,79,0.85)'); beginPath();
ctx.moveTo(2, -56); ctx.quadraticCurveTo(18 + billow * 0.6, -42, 16, -30);
ctx.lineTo(2, -30); ctx.closePath(); ctx.fill();
G.drawStar(13 + billow * 0.4, -22, 7.5, 3.2, '#e8a13a', '#a86e10');
var flut = Math.sin(state.time * 7 + x * 0.02) * 3;
fill('#d94f4f'); beginPath();
ctx.moveTo(0, -58); ctx.quadraticCurveTo(13, -56 + flut, 24, -51 + flut);
ctx.quadraticCurveTo(12, -49, 0, -48); ctx.closePath(); ctx.fill();
pen('rgba(109,69,37,0.7)', 1.6);
beginPath(); ctx.moveTo(0, -58); ctx.lineTo(38, 2); ctx.stroke();
beginPath(); ctx.moveTo(0, -58); ctx.lineTo(-38, 2); ctx.stroke();
ellipse(ctx, -36, -6, 5, 6, GOLD);
pen('#6d4525', 1.6);
beginPath(); ctx.moveTo(-36, -16); ctx.lineTo(-36, -11); ctx.stroke();
if (withSailor) drawPersonAt(-8, 2, { c: '#14707d', hat: '#e8c95a', scarf: '#d94f4f' }, 1, 0, false, true);
ctx.restore(); }
function drawPersonAt(x, y, look, dir, walk, moving, seated) {
var bob = moving ? Math.abs(Math.sin(walk)) * 3 : Math.sin(state.time * 2 + x * 0.05) * 0.8;
ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3);
var psh = sunShadow();
fill(rgba(30, 40, 30, psh.alpha)); beginPath();
ctx.ellipse(2 + psh.x * 0.8, 16 + psh.y * 0.3, 15 + Math.abs(psh.x) * 0.5, 6, 0, 0, 6.2832);
ctx.fill();
if (!seated) {
var step = moving ? Math.sin(walk) * 8 : 0;
pen('#4a3a5e', 6); ctx.lineCap = 'round';
beginPath(); ctx.moveTo(-3, 4 - bob); ctx.lineTo(-3 + step, 15); ctx.stroke();
beginPath(); ctx.moveTo(4, 4 - bob); ctx.lineTo(4 - step, 15); ctx.stroke(); }
fill(look.c); beginPath();
ctx.moveTo(-10, 8 - bob); ctx.quadraticCurveTo(-11, -12 - bob, 0, -14 - bob);
ctx.quadraticCurveTo(11, -12 - bob, 10, 8 - bob);
ctx.quadraticCurveTo(0, 12 - bob, -10, 8 - bob); ctx.closePath(); ctx.fill();
fill('rgba(255,255,255,0.20)'); ctx.fillRect(-10, -2 - bob, 20, 4);
if (look.scarf) {
fill(look.scarf); beginPath();
ctx.moveTo(-7, -13 - bob); ctx.lineTo(7, -13 - bob); ctx.lineTo(3, -4 - bob); ctx.lineTo(-3, -4 - bob);
ctx.closePath(); ctx.fill();
var flutter = Math.sin(state.time * 6 + x * 0.1) * 3;
beginPath();
ctx.moveTo(-dir * 6, -12 - bob);
ctx.quadraticCurveTo(-dir * 18, -10 - bob + flutter, -dir * 22, -2 - bob + flutter);
ctx.lineTo(-dir * 8, -4 - bob); ctx.closePath(); ctx.fill(); }
pen(look.c, 5.5); ctx.lineCap = 'round';
var swing = moving ? Math.sin(walk) * 6 : 0;
beginPath(); ctx.moveTo(-8, -9 - bob); ctx.lineTo(-13, 2 - bob + swing); ctx.stroke();
beginPath(); ctx.moveTo(8, -9 - bob); ctx.lineTo(14, 1 - bob - swing); ctx.stroke();
if (look.lantern) {
pen('#6d4525', 2);
beginPath(); ctx.moveTo(14, 1 - bob - swing); ctx.lineTo(17, 7 - bob); ctx.stroke();
ellipse(ctx, 17, 12 - bob, 6, 7, GOLD);
ellipse(ctx, 17, 12 - bob, 3, 4, '#fff3c4');
pen('#8a623d', 1.6);
ctx.strokeRect(11.5, 5.5 - bob, 11, 13); }
fill('#5a4030'); ctx.fillRect(-9, 2 - bob, 18, 4);
ellipse(ctx, 8, 7 - bob, 4, 4.6, '#c49a63');
ellipse(ctx, 0, -21 - bob, 8.5, 9, '#e8b48c');
ellipse(ctx, -5.5, -18 - bob, 2.6, 1.8, 'rgba(255,140,140,0.55)');
ellipse(ctx, 6.5, -18 - bob, 2.6, 1.8, 'rgba(255,140,140,0.55)');
fill(look.hat); beginPath();
ctx.ellipse(0, -27 - bob, 14, 4.5, 0, 0, 6.2832); ctx.fill(); beginPath();
ctx.ellipse(0, -30 - bob, 8, 6, 0, Math.PI, 6.2832); ctx.fill();
fill('#3a2a20'); ellipse(ctx, dir * 3.5 - 3, -21 - bob, 1.4, 1.9, '#3a2a20');
ellipse(ctx, dir * 3.5 + 3.4, -21 - bob, 1.4, 1.9, '#3a2a20');
pen('#a86a4a', 1.3); ctx.lineCap = 'round';
beginPath(); ctx.arc(dir * 1.5, -16.5 - bob, 3, 0.25, Math.PI - 0.6); ctx.stroke();
fill(look.hair || '#5a3a26');
beginPath(); ctx.ellipse(-dir * 6, -25 - bob, 4, 6, dir * 0.4, 0, 6.2832); ctx.fill();
ctx.restore(); }
function drawBeacon(b) {
var s = toScreen(b.x, b.y), lit = !!state.lit[b.id];
var pulse = 0.75 + Math.sin(state.time * 2.4 + b.x * 0.01) * 0.25;
ctx.save(); ctx.translate(s.x, s.y);
var bsh = sunShadow();
fill(rgba(30, 35, 45, bsh.alpha)); beginPath();
ctx.ellipse(8 + bsh.x * 1.6, 16 + bsh.y * 0.4, 52 + Math.abs(bsh.x), 16, 0, 0, 6.2832);
ctx.fill();
ellipse(ctx, 0, 12, 46, 17, '#9aa3ad'); ellipse(ctx, 0, 8, 40, 14, '#b6bfc9');
var crystal = lit ? GOLD : '#7d8aa0';
if (b.kind === 'lighthouse') {
for (var i = 0; i < 5; i++) {
fill(i % 2 ? '#e8542e' : '#f6ead0');
var wTop = 17 - i * 1.6, wBot = 19 - i * 1.6, yTop = -118 + i * 24;
beginPath();
ctx.moveTo(-wTop, yTop); ctx.lineTo(wTop, yTop);
ctx.lineTo(wBot, yTop + 24); ctx.lineTo(-wBot, yTop + 24);
ctx.closePath(); ctx.fill(); }
fill('#33526e'); ctx.fillRect(-16, -132, 32, 15);
ellipse(ctx, 0, -124, 9, 8, crystal);
fill('#24384c'); beginPath();
ctx.moveTo(-20, -132); ctx.lineTo(0, -150); ctx.lineTo(20, -132); ctx.closePath(); ctx.fill();
fill('#4a3a2a'); ctx.fillRect(-6, -22, 12, 24);
if (lit) {
var ba = G.SCENE === 'cover' ? -0.62 : state.time * 0.55; // staged diagonal
ctx.save(); ctx.translate(0, -124); ctx.rotate(ba);
var grad = ctx.createLinearGradient(0, 0, 460, 0);
grad.addColorStop(0, 'rgba(255,190,60,0.88)');
grad.addColorStop(0.55, 'rgba(255,205,90,0.40)');
grad.addColorStop(1, 'rgba(255,205,90,0)');
fill(grad);
beginPath(); ctx.moveTo(0, 0); ctx.lineTo(460, -27); ctx.lineTo(460, 27); ctx.closePath(); ctx.fill();
ctx.rotate(Math.PI);
beginPath(); ctx.moveTo(0, 0); ctx.lineTo(460, -27); ctx.lineTo(460, 27); ctx.closePath(); ctx.fill();
ctx.restore(); }
} else if (b.kind === 'lantern') {
fill('#6d4a2f'); ctx.fillRect(-5, -64, 10, 72);
fill('#8a623d'); ctx.fillRect(-30, -70, 60, 8);
[-24, 0, 24].forEach(function (ox, idx) {
var big = idx === 1;
pen('#6d4525', 2);
beginPath(); ctx.moveTo(ox, -62); ctx.lineTo(ox, -54); ctx.stroke();
ellipse(ctx, ox, big ? -38 : -42, big ? 15 : 10, big ? 17 : 12, lit ? GOLD : '#a8b4c4');
ellipse(ctx, ox, big ? -38 : -42, big ? 8 : 5, big ? 10 : 7, lit ? '#fff3c4' : '#c4cedd');
pen('#7d3a2e', 2.4);
ctx.strokeRect(ox - (big ? 15 : 10), (big ? -55 : -54), big ? 30 : 20, big ? 34 : 24);
fill('#b5533c'); beginPath();
ctx.moveTo(ox - (big ? 19 : 13), big ? -55 : -54);
ctx.lineTo(ox, big ? -68 : -64);
ctx.lineTo(ox + (big ? 19 : 13), big ? -55 : -54);
ctx.closePath(); ctx.fill(); });
} else if (b.kind === 'tower') {
pen('#4a3a2a'); ctx.lineCap = 'round';
for (var ri = -3; ri <= 3; ri++) {
ctx.lineWidth = 7;
beginPath(); ctx.moveTo(0, -30);
ctx.quadraticCurveTo(ri * 22, 2, ri * 30, 16); ctx.stroke(); }
fill('#5a4632'); beginPath();
ctx.moveTo(-17, 10); ctx.quadraticCurveTo(-11, -70, -6, -104);
ctx.lineTo(8, -104); ctx.quadraticCurveTo(13, -60, 18, 10);
ctx.closePath(); ctx.fill();
ellipse(ctx, 0, -128, 86, 46, '#1f7a45');
ellipse(ctx, -48, -108, 52, 34, '#2f9d5c');
ellipse(ctx, 50, -110, 50, 32, '#35a862');
ellipse(ctx, -14, -148, 42, 24, 'rgba(255,255,255,0.16)');
for (var li = 0; li < 7; li++) {
var lx = -66 + li * 22, ly = -96 + Math.sin(li * 2.1) * 12;
pen('rgba(60,45,30,0.8)', 1.6);
beginPath(); ctx.moveTo(lx, ly - 16); ctx.lineTo(lx, ly - 6); ctx.stroke();
ellipse(ctx, lx, ly, 6, 7, lit ? GOLD : '#a8b4c4'); }
ellipse(ctx, 0, -52, 13, 16, crystal);
ellipse(ctx, 0, -52, 7, 9, lit ? '#fff3c4' : '#c4cedd');
} else if (b.kind === 'ruins') { // First Lantern
[-52, -34, 36, 54].forEach(function (ox, idx) {
var ph = [58, 92, 78, 48][idx];
fill('#8d84b8'); ctx.fillRect(ox - 8, 10 - ph, 16, ph);
fill('#a79fd0'); ctx.fillRect(ox - 10, 6 - ph, 20, 8);
fill('rgba(0,0,0,0.18)'); ctx.fillRect(ox + 2, 10 - ph, 6, ph); });
fill('#6d639e'); beginPath();
ctx.moveTo(-13, 10); ctx.lineTo(-7, -96); ctx.lineTo(7, -96); ctx.lineTo(13, 10); ctx.closePath(); ctx.fill();
ellipse(ctx, 0, -112, 16, 20, crystal);
ellipse(ctx, 0, -112, 9, 12, lit ? '#fff3c4' : '#c4cedd');
pen('#4a3a7d', 3);
beginPath(); ctx.moveTo(-18, -96); ctx.lineTo(0, -140); ctx.lineTo(18, -96); ctx.stroke();
if (lit) {
var ba2 = -state.time * 0.4;
ctx.save(); ctx.translate(0, -112); ctx.rotate(ba2);
var grad2 = ctx.createLinearGradient(0, 0, 300, 0);
grad2.addColorStop(0, 'rgba(255,225,150,0.5)'); grad2.addColorStop(1, 'rgba(255,225,150,0)');
fill(grad2);
beginPath(); ctx.moveTo(0, 0); ctx.lineTo(300, -30); ctx.lineTo(300, 30); ctx.closePath(); ctx.fill();
ctx.restore(); }
} else { // shrine: Drowned Gate / Ashen brazier
var stone = b.id === 'volcano' ? '#4a3436' : '#7d94a8';
var stone2 = b.id === 'volcano' ? '#63464a' : '#9db4c6';
[-34, 34].forEach(function (ox) {
fill(stone); ctx.fillRect(ox - 10, -78, 20, 88);
fill(stone2); ctx.fillRect(ox - 13, -86, 26, 10);
fill('rgba(0,0,0,0.20)'); ctx.fillRect(ox + 3, -78, 7, 88); });
fill(stone2); ctx.fillRect(-48, -100, 96, 16);
fill(stone); ctx.fillRect(-48, -88, 96, 5);
if (b.id === 'volcano') {
ellipse(ctx, 0, -34, 22, 12, '#3a2622');
var flame = 1 + Math.sin(state.time * 9) * 0.14;
ellipse(ctx, 0, -52 * flame, 13, 22 * flame, lit ? '#f06a2e' : '#6e5a52');
ellipse(ctx, 0, -48 * flame, 8, 15 * flame, lit ? '#ffb03a' : '#8a766c');
ellipse(ctx, 0, -42 * flame, 4, 8 * flame, lit ? '#fff3c4' : '#a89288');
} else {
ellipse(ctx, 0, -58, 15, 19, crystal);
ellipse(ctx, 0, -58, 8, 11, lit ? '#fff3c4' : '#c4cedd');
pen('rgba(94,220,205,0.8)', 3);
beginPath(); ctx.arc(0, -58, 27 + Math.sin(state.time * 2) * 3, 0, 6.2832); ctx.stroke(); } }
ctx.restore();
var obj = L.objectiveFor(state.stage);
var isObjective = obj.beaconId === b.id && state.stage < 8;
if (L.dist(player.x, player.y, b.x, b.y) < 340 || isObjective) {
G.queueLabel(s.x, s.y - (b.kind === 'lighthouse' ? 168 : 158),
b.name + (lit ? '  ✦' : ''), lit ? '#ffe9a8' : '#dfe9f2', isObjective ? 50 : 30); }
if (lit) {
G.glowAt(s.x, s.y - 70, 140 * pulse, 'rgba(255,205,90,0.24)');
var pillar = ctx.createLinearGradient(0, s.y - 460, 0, s.y - 40);
pillar.addColorStop(0, 'rgba(255,220,140,0)');
pillar.addColorStop(1, rgba(255, 220, 140, 0.34 + 0.12 * pulse));
fill(pillar); beginPath();
ctx.moveTo(s.x - 9, s.y - 46); ctx.lineTo(s.x - 30, s.y - 460);
ctx.lineTo(s.x + 30, s.y - 460); ctx.lineTo(s.x + 9, s.y - 46);
ctx.closePath(); ctx.fill();
for (var oi = 0; oi < 5; oi++) {
var oa = state.time * 1.4 + oi * 1.257;
ellipse(ctx, s.x + Math.cos(oa) * 34, s.y - 78 + Math.sin(oa * 1.7) * 26,
2.6, 2.6, 'rgba(255,240,190,0.9)'); }
} else { // dark beacon: smoke column
var wnd2 = L.windAt(state.time);
for (var pi = 0; pi < 6; pi++) {
var pt = (state.time * 0.14 + pi / 6 + b.x * 0.001) % 1;
ctx.globalAlpha = 0.34 * (1 - pt);
ellipse(ctx, s.x + wnd2.x * pt * 130 + Math.sin(pt * 9 + b.y) * 7,
s.y - 92 - pt * 215, 9 + pt * 24, (9 + pt * 24) * 0.66, '#5a6675'); }
ctx.globalAlpha = 1; } }
Object.assign(G, { toScreen, onScreen, sunShadow, drawBoatShape, drawPersonAt, drawBeacon });
})();
