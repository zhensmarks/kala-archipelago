// Kala Archipelago — world rendering (terrain, sea, islands, actors in scene).
(function () {
'use strict';
var G = window.KalaGame;
if (!G.ctx) return;
var L = G.L, ctx = G.ctx, state = G.state, player = G.player, camera = G.camera,
  birds = G.birds, clouds = G.clouds, stars = G.stars, turtles = G.turtles,
  butterflies = G.butterflies, LANTERNS = G.LANTERNS, HOUSES = G.HOUSES,
  NPCS = G.NPCS, boats = G.boats, npcBoat = G.npcBoat, jellies = G.jellies,
  shells = G.shells;
function drawWorld() {
  var viewW = G.W / camera.zoom, viewH = G.H / camera.zoom;
  var sx = camera.x - viewW / 2, sy = camera.y - viewH / 2;
  ctx.fillStyle = '#083f66'; ctx.fillRect(0, 0, G.W, G.H);
  ctx.drawImage(G.terrain, sx, sy, viewW, viewH, 0, 0, G.W, G.H);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  var grid = 150;
  var gx0 = Math.floor(sx / grid) * grid, gy0 = Math.floor(sy / grid) * grid;
  for (var gx = gx0; gx < sx + viewW + grid; gx += grid) {
    for (var gy = gy0; gy < sy + viewH + grid; gy += grid) {
      var hsh = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
      var frac = hsh - Math.floor(hsh);
      var wx = gx + frac * 90, wy = gy + ((frac * 7) % 1) * 90;
      if (L.nearestIsland(wx, wy).dist < 1.12) continue;
      var ph = Math.sin(state.time * 1.8 + frac * 6.28);
      var s = G.toScreen(wx, wy);
      ctx.globalAlpha = 0.25 + 0.3 * (ph * 0.5 + 0.5); ctx.beginPath();
      ctx.moveTo(s.x - 16, s.y);
      ctx.quadraticCurveTo(s.x, s.y - 6 - ph * 2, s.x + 16, s.y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  for (var gx3 = gx0; gx3 < sx + viewW + grid; gx3 += 92) {
    for (var gy3 = gy0; gy3 < sy + viewH + grid; gy3 += 92) {
      var h2 = Math.sin(gx3 * 3.7 + gy3 * 9.1) * 24634.6;
      var f2 = h2 - Math.floor(h2);
      var px2 = gx3 + f2 * 70, py2 = gy3 + ((f2 * 5) % 1) * 70;
      if (L.nearestIsland(px2, py2).dist < 1.1) continue;
      var tw = Math.sin(state.time * 2.6 + f2 * 40);
      if (tw < 0.55) continue;
      var sp = G.toScreen(px2, py2);
      ctx.globalAlpha = (tw - 0.55) * 1.5;
      ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      var gl = 5 + f2 * 6; ctx.beginPath();
      ctx.moveTo(sp.x - gl, sp.y); ctx.lineTo(sp.x + gl, sp.y);
      ctx.moveTo(sp.x, sp.y - gl * 0.55); ctx.lineTo(sp.x, sp.y + gl * 0.55);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1; L.ISLANDS.forEach(function (isl) {
    if (!G.onScreen(isl.cx, isl.cy, Math.max(isl.rx, isl.ry) + 120)) return;
    for (var ring = 0; ring < 2; ring++) {
      var sc = 1.055 + ring * 0.045 + Math.sin(state.time * 1.3 + isl.seed + ring * 2) * 0.008;
      ctx.save(); ctx.translate(G.W / 2 - camera.x * camera.zoom, G.H / 2 - camera.y * camera.zoom);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.strokeStyle = 'rgba(255,255,255,' + (ring ? 0.30 : 0.55) + ')';
      ctx.lineWidth = ring ? 3 : 4.5; ctx.setLineDash([26, 20]);
      ctx.lineDashOffset = -state.time * (ring ? 14 : 22) + isl.seed * 7;
      G.blobPath(ctx, isl, sc); ctx.stroke();
      ctx.restore();
    }
    ctx.setLineDash([]);
  });
  clouds.forEach(function (c) {
    if (!G.onScreen(c.x, c.y, 340)) return;
    var cs = G.toScreen(c.x, c.y);
    ctx.fillStyle = state.weather === 'clear' ? 'rgba(8,40,60,0.13)' : 'rgba(8,40,60,0.24)';
    ctx.beginPath(); ctx.ellipse(cs.x, cs.y, 190 * c.s, 62 * c.s, 0, 0, 6.2832); ctx.fill(); ctx.beginPath();
    ctx.ellipse(cs.x + 90 * c.s, cs.y + 18, 130 * c.s, 46 * c.s, 0, 0, 6.2832); ctx.fill();
  });
  G.drawCurrents(); G.drawWaterGlitter(); G.drawCargoCrates();
  if (state.mode === 'play' || state.mode === 'dialog') G.drawRoute();
  var darkNow = L.darkness(state.dayT);
  LANTERNS.forEach(function (lp) {
    if (!G.onScreen(lp[0], lp[1], 90)) return;
    var ls = G.toScreen(lp[0], lp[1]);
    ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ls.x, ls.y + 8); ctx.lineTo(ls.x, ls.y - 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ls.x, ls.y - 34); ctx.lineTo(ls.x + 10, ls.y - 34); ctx.stroke();
    var flick = 0.85 + Math.sin(state.time * 7 + lp[0]) * 0.15;
    G.glowAt(ls.x + 12, ls.y - 24, (44 + darkNow * 66) * flick,
      'rgba(255,200,100,' + (0.14 + darkNow * 0.34) + ')');
    G.ellipse(ctx, ls.x + 12, ls.y - 24, 6.5, 8, '#ffd166');
    G.ellipse(ctx, ls.x + 12, ls.y - 24, 3.4, 4.6, '#fff6d8');
    ctx.strokeStyle = '#7d3a2e'; ctx.lineWidth = 1.8;
    ctx.strokeRect(ls.x + 5.5, ls.y - 33, 13, 18);
    ctx.fillStyle = '#b5533c'; ctx.beginPath();
    ctx.moveTo(ls.x + 3, ls.y - 33); ctx.lineTo(ls.x + 12, ls.y - 41);
    ctx.lineTo(ls.x + 21, ls.y - 33); ctx.closePath(); ctx.fill();
  });
  (function () {
    var anchors = [[760, 1765, 1045, 1765], [760, 1935, 1045, 1935], [820, 1700, 985, 1700]];
    var cols = ['#ff8fab', '#ffd166', '#7fd8e8', '#ff7b54', '#c9b8ff', '#7cc46a'];
    anchors.forEach(function (an, ai) {
      if (!G.onScreen((an[0] + an[2]) / 2, an[1], 360)) return;
      var a1 = G.toScreen(an[0], an[1]), a2 = G.toScreen(an[2], an[3]);
      var sag = 42 + Math.sin(state.time * 1.6 + ai * 2) * 4;
      ctx.strokeStyle = 'rgba(90,70,50,0.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y);
      ctx.quadraticCurveTo((a1.x + a2.x) / 2, (a1.y + a2.y) / 2 + sag * 2, a2.x, a2.y); ctx.stroke();
      for (var bi2 = 1; bi2 < 12; bi2++) {
        var bt = bi2 / 12;
        var bx = a1.x + (a2.x - a1.x) * bt;
        var by = a1.y + (a2.y - a1.y) * bt + Math.sin(bt * Math.PI) * sag * 1.55;
        var sway = Math.sin(state.time * 3 + bi2 * 1.3 + ai) * 3;
        ctx.fillStyle = cols[(bi2 + ai * 2) % cols.length]; ctx.beginPath();
        ctx.moveTo(bx - 8, by); ctx.lineTo(bx + 8, by);
        ctx.lineTo(bx + sway, by + 17); ctx.closePath(); ctx.fill();
      }
    });
  })();
  turtles.forEach(function (tu) {
    if (!G.onScreen(tu.x, tu.y, 80)) return;
    var ts = G.toScreen(tu.x, tu.y), paddle = Math.sin(state.time * 2.6 + tu.ph) * 0.5;
    ctx.save(); ctx.translate(ts.x, ts.y); ctx.rotate(tu.a);
    ctx.fillStyle = 'rgba(20,70,60,0.35)'; ctx.beginPath();
    ctx.ellipse(3, 7, 27, 13, 0, 0, 6.2832); ctx.fill();
    [[-13, -15, paddle], [13, -15, -paddle], [-13, 15, -paddle], [13, 15, paddle]].forEach(function (fl) {
      ctx.save(); ctx.translate(fl[0], fl[1]); ctx.rotate(fl[2] * 0.6);
      G.ellipse(ctx, 0, 0, 11, 6, '#3f8a6d'); ctx.restore();
    });
    G.ellipse(ctx, 0, 0, 25, 17, '#2f7d5c'); G.ellipse(ctx, -2, 0, 19, 12.5, '#57a866');
    ctx.strokeStyle = 'rgba(24,70,45,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(-2, 0, 12, 8, 0, 0, 6.2832); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-21, 0); ctx.lineTo(17, 0); ctx.stroke();
    G.ellipse(ctx, 29, 0, 7.5, 6.5, '#7cc48a'); G.ellipse(ctx, 32, -2.4, 1.5, 1.5, '#24382c');
    ctx.restore(); });
  butterflies.forEach(function (bf) {
    if (!G.onScreen(bf.x, bf.y, 50)) return;
    var bs = G.toScreen(bf.x, bf.y), flap2 = Math.abs(Math.sin(state.time * 13 + bf.ph)) * 0.85 + 0.15;
    ctx.save(); ctx.translate(bs.x, bs.y);
    ctx.fillStyle = bf.c;
    ctx.beginPath(); ctx.ellipse(-6 * flap2, -2, 7 * flap2 + 1, 5, -0.5, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6 * flap2, -2, 7 * flap2 + 1, 5, 0.5, 0, 6.2832); ctx.fill();
    G.ellipse(ctx, 0, 0, 2, 5, '#4a3a2a'); ctx.restore();
  });
  shells.forEach(function (sh) {
    if (state.taken[sh.id] || !G.onScreen(sh.x, sh.y, 60)) return;
    var s = G.toScreen(sh.x, sh.y);
    var bobY = Math.sin(state.time * 2.4 + sh.ph) * 3;
    G.glowAt(s.x, s.y - 8 + bobY, 30, 'rgba(255,220,130,0.35)');
    ctx.save(); ctx.translate(s.x, s.y - 8 + bobY); ctx.rotate(Math.sin(state.time + sh.ph) * 0.3);
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath();
    ctx.arc(0, 0, 9, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 1.8;
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(i * 4.2, -8 + Math.abs(i)); ctx.stroke();
    }
    ctx.restore();
  });
  jellies.forEach(function (j) {
    var jy = j.y + Math.sin(j.ph) * 8;
    if (!G.onScreen(j.x, jy, 80)) return;
    var s = G.toScreen(j.x, jy);
    var squash = 1 + Math.sin(j.ph * 2) * 0.12;
    ctx.save(); ctx.translate(s.x, s.y); ctx.scale(squash, 2 - squash > 1.15 ? 1 : 1 / squash);
    ctx.fillStyle = 'rgba(255,143,171,0.78)'; ctx.beginPath();
    ctx.arc(0, 0, j.r, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,205,225,0.85)'; ctx.beginPath();
    ctx.arc(-j.r * 0.3, -j.r * 0.45, j.r * 0.34, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,143,171,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (var tI = -2; tI <= 2; tI++) {
      ctx.beginPath(); ctx.moveTo(tI * j.r * 0.36, 0);
      ctx.quadraticCurveTo(tI * j.r * 0.36 + Math.sin(state.time * 3 + tI) * 6, 14, tI * j.r * 0.36, 26);
      ctx.stroke();
    }
    ctx.restore(); });
  boats.forEach(function (b) {
    if (player.inBoat === b) return;
    if (G.onScreen(b.x, b.y, 130)) G.drawBoatShape(b.x, b.y, b.a, '#fff6e0', false);
  });
  if (G.onScreen(npcBoat.x, npcBoat.y, 140)) G.drawBoatShape(npcBoat.x, npcBoat.y, npcBoat.a, '#ffe3c2', true);
  L.BEACONS.forEach(function (b) { if (G.onScreen(b.x, b.y, 260)) G.drawBeacon(b); });
  G.drawWindmill(); G.drawLookouts(); G.drawRestores(); G.drawCritters();
  var nearestNpc = null, nearestNpcD = Infinity;
  NPCS.forEach(function (n) {
    var d = L.dist(player.x, player.y, n.x, n.y);
    if (d < nearestNpcD) { nearestNpcD = d; nearestNpc = n; }
  });
  NPCS.forEach(function (n) {
    if (!G.onScreen(n.x, n.y, 90)) return;
    var s = G.toScreen(n.x, n.y);
    var dNpc = L.dist(player.x, player.y, n.x, n.y);
    G.drawPersonAt(s.x, s.y, { c: n.c, hat: n.hat }, player.x >= n.x ? 1 : -1, n.walk || 0, !n.elder, false);
    var questElder = n.elder && (state.stage === 0 || state.stage === 7);
    if (questElder || (n === nearestNpc && dNpc < 300)) {
      G.queueLabel(s.x, s.y - 76, n.name + ' · ' + n.role, '#fff3d6', questElder ? 46 : 42);
    } else if (dNpc < 300) {
      G.queueLabel(s.x, s.y - 72, n.name, 'rgba(255,243,214,0.92)', 12, true);
    }
    if (n.elder && state.stage === 0) {
      var bobY = Math.sin(state.time * 3) * 4;
      ctx.fillStyle = '#ffd166';
      ctx.font = G.font(700, 26, G.FONT_DISPLAY); ctx.textAlign = 'center';
      ctx.fillText('!', s.x, s.y - 100 + bobY);
    }
  });
  if (player.inBoat) {
    G.drawBoatShape(player.x, player.y, player.inBoat.a, '#fff6e0', true, !!state.cargo);
  } else {
    var ps = G.toScreen(player.x, player.y);
    var hopY = state.hopT > 0 ? Math.sin((0.45 - state.hopT) / 0.45 * Math.PI) * 17 : 0;
    G.drawPersonAt(ps.x, ps.y - hopY, { c: '#14707d', hat: '#e8c95a', scarf: '#d94f4f', lantern: true },
      player.dir, player.walk, player.moving, false);
  }
  G.particles.forEach(function (p) {
    if (!G.onScreen(p.x, p.y, 60)) return;
    var s = G.toScreen(p.x, p.y);
    var fade = 1 - p.t / p.life;
    if (p.kind === 'spark') {
      ctx.globalAlpha = fade; G.ellipse(ctx, s.x, s.y, 3.4, 3.4, p.c); ctx.globalAlpha = 1;
    } else if (p.kind === 'wake') {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * fade) + ')'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, p.r * 1.7, p.r * 0.7, 0, 0, 6.2832); ctx.stroke();
    } else if (p.kind === 'ring') {
      ctx.strokeStyle = 'rgba(255,217,130,' + (0.9 * fade) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 8 + p.t * 46, 4 + p.t * 22, 0, 0, 6.2832); ctx.stroke();
    } else if (p.kind === 'smoke') {
      ctx.globalAlpha = 0.30 * fade;
      G.ellipse(ctx, s.x, s.y, p.r, p.r * 0.72, '#cfd6dd');
      G.ellipse(ctx, s.x - p.r * 0.4, s.y - p.r * 0.3, p.r * 0.6, p.r * 0.45, '#e8edf2');
      ctx.globalAlpha = 1;
    } else if (p.kind === 'leaf') {
      ctx.globalAlpha = 0.55 * fade;
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(state.time * 2 + p.ph);
      G.ellipse(ctx, 0, 0, 5, 2.4, '#b8d97a'); ctx.restore(); ctx.globalAlpha = 1;
    } else if (p.kind === 'mote') {
      var dark = L.darkness(state.dayT);
      ctx.globalAlpha = (0.25 + dark) * fade * (0.6 + 0.4 * Math.sin(state.time * 4 + p.ph));
      G.ellipse(ctx, s.x, s.y, 2.6, 2.6, '#ffe9a8');
      ctx.globalAlpha = 1;
    }
  });
  ctx.strokeStyle = 'rgba(30,45,60,0.85)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  birds.forEach(function (b) {
    if (!G.onScreen(b.x, b.y, 60)) return;
    var s = G.toScreen(b.x, b.y);
    var flap = Math.sin(b.flap) * 7;
    ctx.fillStyle = 'rgba(20,50,70,0.20)';
    ctx.beginPath(); ctx.ellipse(s.x + 16, s.y + 42, 15, 5, 0, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(30,45,60,0.9)'; ctx.beginPath();
    ctx.moveTo(s.x - 16, s.y - flap);
    ctx.quadraticCurveTo(s.x - 5, s.y + 3, s.x, s.y);
    ctx.quadraticCurveTo(s.x + 5, s.y + 3, s.x + 16, s.y - flap);
    ctx.stroke();
    G.ellipse(ctx, s.x, s.y + 1, 7, 4.4, '#f6f0ff'); G.ellipse(ctx, s.x + 7, s.y - 1, 3.6, 3.2, '#ffffff');
    ctx.fillStyle = '#e8a13a'; ctx.beginPath();
    ctx.moveTo(s.x + 10, s.y - 1); ctx.lineTo(s.x + 16, s.y + 0.5);
    ctx.lineTo(s.x + 10, s.y + 2); ctx.closePath(); ctx.fill();
  });
  drawSkyTint();
  var vg = ctx.createRadialGradient(G.W / 2, G.H / 2, Math.min(G.W, G.H) * 0.42, G.W / 2, G.H / 2, Math.max(G.W, G.H) * 0.78);
  vg.addColorStop(0, 'rgba(4,20,34,0)'); vg.addColorStop(1, 'rgba(4,20,34,0.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, G.W, G.H);
  if (state.mode === 'play' || state.mode === 'dialog') G.flushLabels(); else G.labelQueue = [];
}
function drawSkyTint() {
  var dark = L.darkness(state.dayT), sun = L.sunElevation(state.dayT);
  if (sun > -0.25 && sun < 0.45) {
    ctx.fillStyle = 'rgba(255,150,60,' + (0.16 * (1 - Math.abs(sun - 0.1) / 0.4)) + ')';
    ctx.fillRect(0, 0, G.W, G.H);
  }
  if (state.weather === 'rain') { ctx.fillStyle = 'rgba(70,90,110,0.20)'; ctx.fillRect(0, 0, G.W, G.H); }
  else if (state.weather === 'cloudy') { ctx.fillStyle = 'rgba(90,110,130,0.10)'; ctx.fillRect(0, 0, G.W, G.H); }
  if (dark > 0.02) {
    ctx.fillStyle = 'rgba(10,14,52,' + dark + ')'; ctx.fillRect(0, 0, G.W, G.H);
    ctx.fillStyle = '#fff6c9';
    stars.forEach(function (st) {
      ctx.globalAlpha = dark * (0.5 + 0.5 * Math.sin(state.time * 2 + st.tw));
      ctx.beginPath(); ctx.arc(st.x * G.W, st.y * G.H, st.r, 0, 6.2832); ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    var ps = G.toScreen(player.x, player.y);
    G.glowAt(ps.x + 16, ps.y - 8, 150 * L.upgradesFor(state.shells).lanternRadius, 'rgba(255,190,80,' + (0.34 * dark + 0.08) + ')');
    L.BEACONS.forEach(function (b) {
      if (!state.lit[b.id] || !G.onScreen(b.x, b.y, 200)) return;
      var s = G.toScreen(b.x, b.y);
      G.glowAt(s.x, s.y - 72, 210, 'rgba(255,200,90,' + (0.40 * dark + 0.10) + ')');
    });
    HOUSES.forEach(function (h) {
      if (!G.onScreen(h[0], h[1], 80)) return;
      var s = G.toScreen(h[0], h[1]);
      G.glowAt(s.x, s.y + 8, 52, 'rgba(255,200,110,' + (0.30 * dark) + ')');
    });
    ctx.globalCompositeOperation = 'source-over';
  }
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,225,245,0.55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    var rr = L.mulberry32(Math.floor(state.time * 24)); ctx.beginPath();
    for (var i = 0; i < 130; i++) {
      var rx = rr() * (G.W + 80) - 40, ry = rr() * G.H;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 22);
    }
    ctx.stroke();
  }
  clouds.forEach(function (c) {
    if (!G.onScreen(c.x, c.y, 380)) return;
    var cs = G.toScreen(c.x, c.y);
    ctx.fillStyle = state.weather === 'clear' ? 'rgba(255,255,255,0.16)' : 'rgba(230,238,245,0.30)';
    ctx.beginPath(); ctx.ellipse(cs.x, cs.y - 30, 170 * c.s, 44 * c.s, 0, 0, 6.2832); ctx.fill(); ctx.beginPath();
    ctx.ellipse(cs.x + 80 * c.s, cs.y - 52, 110 * c.s, 36 * c.s, 0, 0, 6.2832); ctx.fill();
  });
}
Object.assign(G, { drawWorld, drawSkyTint });
})();
