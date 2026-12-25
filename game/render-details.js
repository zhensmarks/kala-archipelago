// Kala Archipelago — detail rendering: fonts, labels, route, currents, glitter, props, critters.
(function () {
  'use strict';
  var G = window.KalaGame;
  if (!G.ctx) return;
  var L = G.L, ctx = G.ctx, state = G.state, player = G.player, critters = G.critters;
  var FONT_DISPLAY = 'Georgia, "Iowan Old Style", "Times New Roman", serif';
  var FONT_UI = 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  Object.assign(G, { FONT_DISPLAY, FONT_UI });
  function font(weight, size, family) { return weight + ' ' + size + 'px ' + (family || FONT_UI); }
  G.labelQueue = [];
  function queueLabel(x, y, text, colour, prio, small) {
    G.labelQueue.push({ x: x, y: y, text: text, colour: colour, prio: prio, small: !!small }); }
  function drawLabelPill(x, y, text, colour, small) {
    ctx.font = font(600, small ? 12.5 : 13.5);
    var w = ctx.measureText(text).width + 20, h = small ? 22 : 25;
    x = L.clamp(x, w / 2 + 6, G.W - w / 2 - 6); y = L.clamp(y, h / 2 + 6, G.H - h / 2 - 6);
    ctx.fillStyle = 'rgba(8,32,48,0.88)';
    roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,130,0.60)'; ctx.lineWidth = 1.3;
    roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.stroke();
    ctx.fillStyle = colour; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5); ctx.textBaseline = 'alphabetic';
    return { x: x - w / 2, y: y - h / 2, w: w, h: h };
  }
  function labelPill(x, y, text, colour) { drawLabelPill(x, y, text, colour, false); }
  function flushLabels() {
    var items = G.labelQueue; G.labelQueue = [];
    items.sort(function (a, b) { return b.prio - a.prio; });
    // HUD panels are label keep-out zones.
    var kept = [
      { x: 8, y: 8, w: 400, h: 216 },
      { x: G.W / 2 - 168, y: 8, w: 336, h: 52 },
      { x: G.W - 266, y: 8, w: 258, h: 216 }
    ];
    items.forEach(function (it) {
      ctx.font = font(600, it.small ? 12.5 : 13.5);
      var w = ctx.measureText(it.text).width + 20, h = it.small ? 22 : 25;
      var cx = L.clamp(it.x, w / 2 + 6, G.W - w / 2 - 6);
      var cy = L.clamp(it.y, h / 2 + 6, G.H - h / 2 - 6);
      var rect = { x: cx - w / 2 - 3, y: cy - h / 2 - 3, w: w + 6, h: h + 6 };
      var clash = kept.some(function (k) {
        return rect.x < k.x + k.w && rect.x + rect.w > k.x &&
               rect.y < k.y + k.h && rect.y + rect.h > k.y;
      });
      if (clash) return;
      kept.push(rect);
      drawLabelPill(it.x, it.y, it.text, it.colour, it.small);
    });
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function glowAt(x, y, r, colour) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, colour); g.addColorStop(1, 'rgba(255,205,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }
  function drawRoute() { if (state.stage >= 8) return;
    var pts = L.routeWaypoints(player.x, player.y, state.stage, !!player.inBoat, true);
    var offset = (state.time * 46) % 38;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      var len = L.dist(a.x, a.y, b.x, b.y);
      if (len < 1) continue;
      var ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
      for (var d = offset; d < len; d += 38) {
        var x = a.x + ux * d, y = a.y + uy * d;
        if (!G.onScreen(x, y, 30)) continue;
        var s = G.toScreen(x, y);
        var fade = 0.55 + 0.45 * Math.sin(state.time * 3 - d * 0.02);
        ctx.fillStyle = 'rgba(120,70,10,' + (0.45 * fade) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y + 2, 7.6, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(255,205,80,' + (0.95 * fade) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y, 6.4, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(255,248,220,' + fade + ')';
        ctx.beginPath(); ctx.arc(s.x - 1.5, s.y - 1.5, 2.2, 0, 6.2832); ctx.fill();
      }
    }
    var obj = L.objectiveFor(state.stage);
    var os = G.toScreen(obj.x, obj.y);
    if (os.x > -60 && os.x < G.W + 60 && os.y > -60 && os.y < G.H + 60) {
      var bobY = Math.sin(state.time * 2.6) * 5;
      ctx.save(); ctx.translate(os.x, os.y - 118 + bobY);
      ctx.fillStyle = 'rgba(255,205,80,0.30)'; ctx.beginPath();
      ctx.arc(0, 0, 26 + Math.sin(state.time * 3) * 4, 0, 6.2832); ctx.fill();
      drawStar(0, 0, 15, 6.5, '#ffd166', '#a86e10'); ctx.restore();
    } else if (state.mode === 'play') {
      var ang = Math.atan2(os.y - G.H / 2, os.x - G.W / 2);
      var ex = G.W / 2 + Math.cos(ang) * (Math.min(G.W, G.H) / 2 - 70);
      var ey = G.H / 2 + Math.sin(ang) * (Math.min(G.W, G.H) / 2 - 70);
      ex = L.clamp(ex, 110, G.W - 110); ey = L.clamp(ey, 210, G.H - 150);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
      ctx.fillStyle = 'rgba(8,32,48,0.85)'; ctx.beginPath();
      ctx.arc(0, 0, 21, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ffd166'; ctx.beginPath();
      ctx.moveTo(11, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2.5, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
      var metres = Math.round(L.dist(player.x, player.y, obj.x, obj.y) / 10);
      queueLabel(ex, ey + 46, obj.label + ' · ' + metres + 'm', '#ffe9a8', 60); // clear of the disc
    }
  }
  function drawStar(x, y, rOut, rIn, fill, stroke) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 ? rIn : rOut, a = i / 10 * 6.2832 - Math.PI / 2;
      var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = 1.8; ctx.stroke();
  }
  function drawCurrents() {
    L.CURRENTS.forEach(function (cur) {
      var dx = cur.x2 - cur.x1, dy = cur.y2 - cur.y1;
      var len = Math.sqrt(dx * dx + dy * dy), ux = dx / len, uy = dy / len;
      var px = -uy, py = ux;
      var flow = (state.time * 55) % 64;
      for (var d = flow - 64; d < len; d += 64) {
        [-0.45, 0, 0.45].forEach(function (lane) {
          var wx = cur.x1 + ux * d + px * cur.width * lane;
          var wy = cur.y1 + uy * d + py * cur.width * lane;
          if (L.nearestIsland(wx, wy).dist < 1.04 || !G.onScreen(wx, wy, 40)) return;
          var s = G.toScreen(wx, wy);
          var fade = lane === 0 ? 0.58 : 0.32;
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(uy, ux));
          ctx.strokeStyle = 'rgba(190,240,250,' + fade + ')';
          ctx.lineWidth = lane === 0 ? 3.4 : 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(-11, -9); ctx.lineTo(4, 0); ctx.lineTo(-11, 9);
          ctx.stroke(); ctx.restore();
        });
      }
    });
  }
  function drawWaterGlitter() {
    var sun = L.sunElevation(state.dayT), warm = Math.abs(sun) < 0.45;
    var col = warm ? '255,190,90' : (sun < 0 ? '210,228,255' : '255,246,216');
    var bandX = G.W * (state.dayT < 0.5 ? 0.7 : 0.34);
    var r = L.mulberry32(777);
    for (var i = 0; i < 90; i++) {
      var gx = bandX + (r() - 0.5) * 300, gy = r() * G.H;
      var wp = G.screenToWorld(gx, gy);
      if (L.nearestIsland(wp.x, wp.y).dist < 1.08) continue;
      var tw = Math.sin(state.time * 3 + i * 1.7);
      if (tw < 0.1) continue;
      ctx.strokeStyle = 'rgba(' + col + ',' + (0.16 + tw * 0.3) + ')';
      ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      var gl = 7 + r() * 15;
      ctx.beginPath(); ctx.moveTo(gx - gl, gy); ctx.lineTo(gx + gl, gy); ctx.stroke();
    }
  }
  function drawCargoCrates() { // destination stack glows
    L.ISLANDS.forEach(function (isl) {
      var cp = L.cargoPoint(isl);
      if (!G.onScreen(cp.x, cp.y, 90)) return;
      var s = G.toScreen(cp.x, cp.y);
      var isDest = state.cargo && state.cargo.to === isl.id;
      var offer = state.cargo ? null : L.cargoOffer(isl.id, state.deliveries);
      if (isDest) glowAt(s.x, s.y - 12, 62, 'rgba(255,205,90,0.4)');
      ctx.fillStyle = 'rgba(40,30,20,0.28)';
      ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 14, 30, 9, 0, 0, 6.2832); ctx.fill();
      [[-17, -8, 26], [4, -8, 26], [-7, -30, 24]].forEach(function (bx, bi) {
        ctx.fillStyle = bi === 2 ? '#c49a63' : '#b08552';
        ctx.fillRect(s.x + bx[0], s.y + bx[1], bx[2], bx[2] - 4);
        ctx.strokeStyle = '#7d5a36'; ctx.lineWidth = 2;
        ctx.strokeRect(s.x + bx[0], s.y + bx[1], bx[2], bx[2] - 4); ctx.beginPath();
        ctx.moveTo(s.x + bx[0], s.y + bx[1]); ctx.lineTo(s.x + bx[0] + bx[2], s.y + bx[1] + bx[2] - 4);
        ctx.moveTo(s.x + bx[0] + bx[2], s.y + bx[1]); ctx.lineTo(s.x + bx[0], s.y + bx[1] + bx[2] - 4);
        ctx.stroke();
      });
      if (isDest) {
        queueLabel(s.x, s.y - 58, 'Deliver: ' + state.cargo.goods, '#ffe9a8', 44);
      } else if (offer && L.dist(player.x, player.y, cp.x, cp.y) < 260) {
        queueLabel(s.x, s.y - 58,
          offer.goods + ' → ' + L.islandById(offer.to).name.split(' · ')[0], '#fff3d6', 26, true);
      }
    });
  }
  function drawWindmill() {
    var s = G.toScreen(1800, 2105); if (!G.onScreen(1800, 2105, 220)) return;
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(40,35,25,0.28)'; ctx.beginPath();
    ctx.ellipse(8, 14, 46, 14, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#f6ead0'; ctx.beginPath();
    ctx.moveTo(-26, 12); ctx.lineTo(-16, -86); ctx.lineTo(16, -86); ctx.lineTo(26, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.beginPath();
    ctx.moveTo(0, -86); ctx.lineTo(16, -86); ctx.lineTo(26, 12); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b5533c'; ctx.beginPath();
    ctx.moveTo(-22, -86); ctx.lineTo(0, -112); ctx.lineTo(22, -86); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d4a2f'; ctx.fillRect(-7, -16, 14, 28);
    G.ellipse(ctx, 0, -58, 7, 8, '#ffe9a8');
    ctx.save(); ctx.translate(0, -92); ctx.rotate(state.time * 0.5);
    for (var i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2);
      ctx.fillStyle = 'rgba(255,250,235,0.95)'; ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(10, -14); ctx.lineTo(13, -62); ctx.lineTo(2, -66);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a623d'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -68); ctx.stroke();
      ctx.restore();
    }
    G.ellipse(ctx, 0, 0, 7, 7, '#8a623d'); ctx.restore(); ctx.restore();
    if (L.dist(player.x, player.y, 1800, 2105) < 320) queueLabel(s.x, s.y - 178, 'Mistral Windmill', '#fff3d6', 20);
  }
  function drawLookouts() {
    L.LOOKOUTS.forEach(function (lo) {
      if (!G.onScreen(lo.x, lo.y, 120)) return;
      var s = G.toScreen(lo.x, lo.y), done = !!state.lookouts[lo.island];
      ctx.save(); ctx.translate(s.x, s.y);
      G.ellipse(ctx, 3, 8, 30, 9, 'rgba(30,35,45,0.22)');
      ctx.strokeStyle = '#6d4a2f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      [[-16, 6, -11, -34], [16, 6, 11, -34], [0, 8, 0, -34]].forEach(function (g) {
        ctx.beginPath(); ctx.moveTo(g[0], g[1]); ctx.lineTo(g[2], g[3]); ctx.stroke();
      });
      ctx.fillStyle = '#8a623d'; ctx.fillRect(-24, -42, 48, 9);
      ctx.fillStyle = '#a87c4f'; ctx.fillRect(-24, -42, 48, 3);
      ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(20, -42); ctx.lineTo(20, -84); ctx.stroke();
      var wnd = L.windAt(state.time);
      ctx.fillStyle = done ? '#ffd166' : '#e8e3d5'; ctx.beginPath(); ctx.moveTo(20, -84);
      ctx.lineTo(20 + wnd.x * 26, -78 + wnd.y * 10 + Math.sin(state.time * 6 + lo.x) * 3);
      ctx.lineTo(20, -70); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(-6, -50); ctx.rotate(-0.5);
      ctx.fillStyle = '#33526e'; ctx.fillRect(-4, -4, 30, 8);
      ctx.fillStyle = '#e8c95a'; ctx.fillRect(22, -5, 6, 10); ctx.restore(); ctx.restore();
      if (L.dist(player.x, player.y, lo.x, lo.y) < 300)
        queueLabel(s.x, s.y - 104, done ? 'Lookout \u2726' : 'Lookout', '#fff3d6', 34, true);
    });
  }
  function drawRestores() { L.RESTORES.forEach(function (rs) {
    if (!G.onScreen(rs.x, rs.y, 160)) return;
    var s = G.toScreen(rs.x, rs.y), done = !!state.restored[rs.island];
    var cols = ['#ff8fab', '#ffd166', '#7fd8e8'];
    ctx.save(); ctx.translate(s.x, s.y); G.ellipse(ctx, 0, 10, 46, 12, 'rgba(30,35,45,0.20)');
    if (done) glowAt(0, -56, 125, 'rgba(255,205,110,0.36)');
    ctx.strokeStyle = done ? '#6d4a2f' : '#7a7468'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(done ? 0 : 7, -84); ctx.stroke();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-44, -80); ctx.lineTo(44, -80); ctx.stroke();
    [-32, 0, 32].forEach(function (lx, i) {
      var ly = -62 + Math.sin(state.time * 1.6 + rs.x + i) * 2;
      ctx.strokeStyle = 'rgba(90,60,35,0.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(lx, -80); ctx.lineTo(lx, ly - 10); ctx.stroke();
      if (done) glowAt(lx, ly, 36, 'rgba(255,214,130,0.5)');
      G.ellipse(ctx, lx, ly, 10, 12, done ? cols[i] : '#9a9484');
      G.ellipse(ctx, lx, ly, 5, 6.5, done ? '#fff3c4' : '#7d7768'); });
    if (done) for (var fi = 0; fi < 8; fi++) { var fa = fi / 8 * 6.2832 + rs.x;
      G.ellipse(ctx, Math.cos(fa) * 42, 8 + Math.sin(fa) * 10, 4, 3, cols[fi % 3]); }
    ctx.restore(); if (L.dist(player.x, player.y, rs.x, rs.y) < 330)
      queueLabel(s.x, s.y - 116, done ? '✦ ' + rs.name
        : 'Old lanterns — restore (' + L.RESTORE_COST + ' shells)', '#fff3d6', 36, true);
  }); }
  function drawCritters() {
    critters.forEach(function (c) {
      if (!G.onScreen(c.x, c.y, 80)) return;
      var s = G.toScreen(c.x, c.y), hop = Math.abs(Math.sin(state.time * 3 + c.ph));
      ctx.save(); ctx.translate(s.x, s.y - (c.id === 'frog' ? hop * 9 : c.id === 'moth' ? 26 + hop * 8 : 0));
      if (c.id === 'crab') {
        G.ellipse(ctx, 0, 4, 17, 5, 'rgba(30,35,45,0.2)'); G.ellipse(ctx, 0, 0, 15, 9, '#e8542e');
        G.ellipse(ctx, 0, -3, 10, 6, '#f06a2e');
        [-1, 1].forEach(function (g) {
          G.ellipse(ctx, g * 19, -6 - hop * 3, 7, 6, '#e8542e');
          ctx.strokeStyle = '#c73e1d'; ctx.lineWidth = 2.6;
          for (var i = 0; i < 3; i++) {
            ctx.beginPath(); ctx.moveTo(g * 12, 3 + i * 3);
            ctx.lineTo(g * (22 + i * 3), 9 + i * 3); ctx.stroke();
          }
          G.ellipse(ctx, g * 5, -11, 2.6, 2.6, '#fff6e0'); G.ellipse(ctx, g * 5, -11, 1.3, 1.3, '#24384c');
        });
      } else if (c.id === 'kid') {
        G.ellipse(ctx, 0, 12, 18, 5, 'rgba(30,35,45,0.22)'); G.ellipse(ctx, 0, 0, 17, 11, '#f3e2c2');
        G.ellipse(ctx, 15, -9, 8, 7, '#f6ead0');
        ctx.strokeStyle = '#8a623d'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(11, -16, 6, 3.4, 5.6); ctx.stroke();
        G.ellipse(ctx, 18, -10, 1.6, 1.6, '#24384c');
        ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 4;
        [-11, 11].forEach(function (lx) {
          ctx.beginPath(); ctx.moveTo(lx, 8); ctx.lineTo(lx, 19); ctx.stroke();
        });
        G.ellipse(ctx, -18, -4 + hop * 3, 5, 4, '#f6ead0');
      } else if (c.id === 'frog') {
        G.ellipse(ctx, 0, 8, 15, 4.5, 'rgba(30,35,45,0.2)'); G.ellipse(ctx, 0, 0, 14, 9, '#35a862');
        G.ellipse(ctx, 0, 3, 9, 5.5, '#cfe3a8');
        [-7, 7].forEach(function (ox) {
          G.ellipse(ctx, ox, -9, 4.4, 4.4, '#35a862'); G.ellipse(ctx, ox, -10, 2.2, 2.2, '#fff6e0');
          G.ellipse(ctx, ox, -10, 1.1, 1.1, '#24384c');
        });
      } else {
        var flap = Math.abs(Math.sin(state.time * 16 + c.ph)) * 0.8 + 0.2;
        glowAt(0, 0, 26, 'rgba(255,220,130,0.4)');
        ctx.fillStyle = '#c9b8ff';
        [-1, 1].forEach(function (g) {
          ctx.beginPath();
          ctx.ellipse(g * 7 * flap, -2, 8 * flap + 1, 5.5, g * 0.5, 0, 6.2832); ctx.fill();
        });
        G.ellipse(ctx, 0, 0, 2.4, 6, '#4a3a7d');
      }
      ctx.restore(); });
    L.WILDLIFE.forEach(function (w) {
      if (state.seen[w.id]) return;
      var spot = G.creatureSpot(w.id);
      if (!spot || !G.onScreen(spot.x, spot.y, 90)) return;
      if (L.dist(player.x, player.y, spot.x, spot.y) > 460) return;
      var s = G.toScreen(spot.x, spot.y), rr = 26 + Math.sin(state.time * 3) * 4;
      ctx.strokeStyle = 'rgba(255,233,168,0.85)'; ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 6]); ctx.lineDashOffset = -state.time * 18;
      ctx.beginPath(); ctx.ellipse(s.x, s.y - 6, rr, rr * 0.55, 0, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ffe9a8'; ctx.font = font(700, 20, FONT_DISPLAY); ctx.textAlign = 'center';
      ctx.fillText('?', s.x, s.y - 44 + Math.sin(state.time * 3) * 3);
    });
  }
  Object.assign(G, { font, queueLabel, drawLabelPill, labelPill, flushLabels, roundRect,
    glowAt, drawRoute, drawStar, drawCurrents, drawWaterGlitter, drawCargoCrates,
    drawWindmill, drawLookouts, drawRestores, drawCritters });
})();
