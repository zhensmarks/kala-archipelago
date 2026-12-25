// Kala Archipelago — palet, bentuk dasar, dan terrain yang dibake.
(function () {
  'use strict'; var G = window.KalaGame;
  if (!G.ctx) return;
  var L = G.L, ctx = G.ctx, HOUSES = G.HOUSES, STALLS = G.STALLS,
      LAVA = G.LAVA, rocks = G.rocks, flowers = G.flowers, trees = G.trees;
  var PALETTES = {
    village:  { sand: '#f2d492', grass: '#69b45e', grass2: '#4c9448', patch: '#7cc46a' },
    rock:     { sand: '#e8d9ae', grass: '#8fae6b', grass2: '#6d8f52', patch: '#a3bd7d' },
    atoll:    { sand: '#f7e7bb', grass: '#7cc47a', grass2: '#57a866', patch: '#93d18a' },
    volcano:  { sand: '#4a3a3a', grass: '#6e4a3a', grass2: '#54382e', patch: '#7d5741' },
    mangrove: { sand: '#c9b183', grass: '#2f7d4e', grass2: '#1f6139', patch: '#3f9663' },
    ruins:    { sand: '#9a8fc0', grass: '#5a5a96', grass2: '#45457d', patch: '#6d6dab' },
    cay:      { sand: '#efe3c2', grass: '#a8c686', grass2: '#86a862', patch: '#bcd49a' }
  };
  function blobPath(c, isl, scale) {
    var r = L.mulberry32(isl.seed * 977);
    var harm = [r() * 0.05, r() * 0.04, r() * 0.03], ph = [r() * 6.28, r() * 6.28, r() * 6.28];
    c.beginPath(); for (var i = 0; i <= 72; i++) { var a = i / 72 * 6.2832;
      var wob = 1 + Math.sin(a * 3 + ph[0]) * harm[0] + Math.sin(a * 5 + ph[1]) * harm[1] + Math.sin(a * 8 + ph[2]) * harm[2];
      var x = isl.cx + Math.cos(a) * isl.rx * scale * wob;
      var y = isl.cy + Math.sin(a) * isl.ry * scale * wob;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    } c.closePath();
  }
  function ellipse(c, x, y, rx, ry, fill) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832);
    if (fill) { c.fillStyle = fill; c.fill(); }
  }
  function drawHouse(c, x, y, w, roof, wall) { var h = w * 0.72;
    c.fillStyle = 'rgba(40,30,20,0.25)';
    c.beginPath(); c.ellipse(x + 6, y + h * 0.52, w * 0.58, h * 0.3, 0, 0, 6.2832); c.fill();
    c.fillStyle = wall; c.fillRect(x - w / 2, y - h * 0.1, w, h * 0.62);
    c.strokeStyle = 'rgba(90,60,35,0.55)'; c.lineWidth = 2;
    c.strokeRect(x - w / 2, y - h * 0.1, w, h * 0.62);
    c.fillStyle = roof; c.beginPath();
    c.moveTo(x - w * 0.62, y - h * 0.08); c.lineTo(x, y - h * 0.78); c.lineTo(x + w * 0.62, y - h * 0.08);
    c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath();
    c.moveTo(x, y - h * 0.78); c.lineTo(x + w * 0.62, y - h * 0.08); c.lineTo(x, y - h * 0.08);
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(60,35,25,0.6)'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x - w * 0.62, y - h * 0.08); c.lineTo(x, y - h * 0.78); c.lineTo(x + w * 0.62, y - h * 0.08); c.stroke();
    c.strokeStyle = 'rgba(60,35,25,0.35)'; c.lineWidth = 1.6;
    for (var shI = 1; shI <= 3; shI++) {
      var fy = y - h * 0.08 - shI * h * 0.17, fw = w * 0.62 * (1 - shI * 0.24);
      c.beginPath(); c.moveTo(x - fw, fy); c.lineTo(x + fw, fy); c.stroke();
    }
    c.fillStyle = '#9a6a58'; c.fillRect(x + w * 0.24, y - h * 0.86, 11, 22);
    c.fillStyle = '#7d5546'; c.fillRect(x + w * 0.24 - 2, y - h * 0.9, 15, 6);
    c.fillStyle = '#6d4a2f'; c.beginPath();
    c.moveTo(x - 8, y + h * 0.52); c.lineTo(x - 8, y + h * 0.2);
    c.arc(x, y + h * 0.2, 8, Math.PI, 0); c.lineTo(x + 8, y + h * 0.52);
    c.closePath(); c.fill();
    ellipse(ctx === c ? c : c, x + 4, y + h * 0.36, 1.8, 1.8, '#ffd166');
    c.fillStyle = '#c9b18c'; c.fillRect(x - 13, y + h * 0.52, 26, 5);
    c.fillStyle = '#ffe9a8'; c.fillRect(x - w * 0.36, y + h * 0.08, 13, 13);
    c.fillRect(x + w * 0.36 - 13, y + h * 0.08, 13, 13);
    c.strokeStyle = 'rgba(90,60,35,0.7)'; c.lineWidth = 1.5;
    c.strokeRect(x - w * 0.36, y + h * 0.08, 13, 13); c.strokeRect(x + w * 0.36 - 13, y + h * 0.08, 13, 13);
    c.strokeStyle = 'rgba(90,60,35,0.8)'; c.lineWidth = 1.2; c.beginPath();
    c.moveTo(x - w * 0.36 + 6.5, y + h * 0.08); c.lineTo(x - w * 0.36 + 6.5, y + h * 0.08 + 13);
    c.moveTo(x + w * 0.36 - 6.5, y + h * 0.08); c.lineTo(x + w * 0.36 - 6.5, y + h * 0.08 + 13);
    c.stroke();
    [-w * 0.36, w * 0.36 - 13].forEach(function (ox) {
      c.fillStyle = '#7d5736'; c.fillRect(x + ox - 2, y + h * 0.08 + 13, 17, 5);
      ['#ff8fab', '#ffd166', '#ff7b54'].forEach(function (fc, fi2) {
        ellipse(c, x + ox + 2 + fi2 * 6, y + h * 0.08 + 12, 3, 3, fc);
      });
    });
  }
  function drawStall(c, x, y, colour) {
    c.fillStyle = 'rgba(40,30,20,0.25)';
    c.beginPath(); c.ellipse(x + 4, y + 26, 42, 13, 0, 0, 6.2832); c.fill();
    c.fillStyle = '#8a623d'; c.fillRect(x - 34, y, 68, 24);
    c.fillStyle = '#a87c4f'; c.fillRect(x - 34, y, 68, 7);
    var goods = ['#ff8fab', '#ffd166', '#7cc46a', '#ff7b54', '#f6f0ff'];
    for (var i = 0; i < 7; i++) ellipse(c, x - 26 + i * 9, y + 13 + (i % 2) * 5, 5, 5, goods[i % goods.length]);
    for (var s = 0; s < 6; s++) {
      c.fillStyle = s % 2 ? '#fff6e0' : colour; c.beginPath();
      c.moveTo(x - 42 + s * 14, y - 26); c.lineTo(x - 28 + s * 14, y - 26);
      c.lineTo(x - 24 + s * 14, y - 2); c.lineTo(x - 38 + s * 14, y - 2);
      c.closePath(); c.fill();
    }
    c.strokeStyle = '#6d4a2f'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - 38, y - 2); c.lineTo(x - 38, y + 24);
    c.moveTo(x + 38, y - 2); c.lineTo(x + 38, y + 24); c.stroke();
  }
  function drawTree(c, t) { var s = t.s;
    c.fillStyle = 'rgba(30,50,30,0.28)';
    c.beginPath(); c.ellipse(t.x + 10 * s, t.y + 6 * s, 26 * s, 10 * s, 0, 0, 6.2832); c.fill();
    if (t.kind === 'palm') {
      c.strokeStyle = '#8a623d'; c.lineWidth = 6 * s; c.lineCap = 'round';
      c.beginPath(); c.moveTo(t.x, t.y);
      c.quadraticCurveTo(t.x + 8 * s, t.y - 26 * s, t.x + 18 * s, t.y - 46 * s); c.stroke();
      var tx = t.x + 18 * s, ty = t.y - 46 * s;
      c.strokeStyle = '#2f9d5c'; c.lineWidth = 5 * s;
      for (var i = 0; i < 7; i++) {
        var a = i / 7 * 6.2832 + t.ph;
        c.beginPath(); c.moveTo(tx, ty);
        c.quadraticCurveTo(tx + Math.cos(a) * 26 * s, ty + Math.sin(a) * 12 * s - 12 * s,
                           tx + Math.cos(a) * 40 * s, ty + Math.sin(a) * 20 * s + 8 * s);
        c.stroke();
      }
      ellipse(c, tx - 5 * s, ty + 5 * s, 5 * s, 5 * s, '#6d4a2f'); ellipse(c, tx + 6 * s, ty + 6 * s, 5 * s, 5 * s, '#7d5736');
    } else if (t.kind === 'pine') {
      c.fillStyle = '#5a4030'; c.fillRect(t.x - 3 * s, t.y - 12 * s, 6 * s, 14 * s);
      ['#2e5d43', '#38704f', '#43855c'].forEach(function (col, i) {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(t.x - (30 - i * 7) * s, t.y - (8 + i * 18) * s);
        c.lineTo(t.x, t.y - (44 + i * 18) * s);
        c.lineTo(t.x + (30 - i * 7) * s, t.y - (8 + i * 18) * s);
        c.closePath(); c.fill();
      });
    } else if (t.kind === 'mangrove') {
      c.strokeStyle = '#4a3a2a'; c.lineWidth = 4 * s; c.lineCap = 'round';
      for (var rI = -2; rI <= 2; rI++) {
        c.beginPath(); c.moveTo(t.x, t.y - 16 * s);
        c.quadraticCurveTo(t.x + rI * 12 * s, t.y - 4 * s, t.x + rI * 16 * s, t.y + 8 * s); c.stroke();
      }
      ellipse(c, t.x, t.y - 34 * s, 34 * s, 24 * s, '#1f7a45');
      ellipse(c, t.x - 16 * s, t.y - 26 * s, 22 * s, 16 * s, '#2f9d5c');
      ellipse(c, t.x + 17 * s, t.y - 28 * s, 20 * s, 15 * s, '#35a862');
      ellipse(c, t.x - 6 * s, t.y - 42 * s, 14 * s, 9 * s, 'rgba(255,255,255,0.16)');
    } else {
      c.fillStyle = '#6d4a2f'; c.fillRect(t.x - 4 * s, t.y - 20 * s, 8 * s, 22 * s);
      ellipse(c, t.x, t.y - 38 * s, 32 * s, 26 * s, '#3d9950');
      ellipse(c, t.x - 18 * s, t.y - 28 * s, 21 * s, 17 * s, '#4cab5e');
      ellipse(c, t.x + 18 * s, t.y - 30 * s, 20 * s, 16 * s, '#55b868');
      ellipse(c, t.x - 8 * s, t.y - 48 * s, 15 * s, 10 * s, 'rgba(255,255,255,0.18)');
      var fr = L.mulberry32(Math.floor(t.x * 3 + t.y));
      for (var fi3 = 0; fi3 < 6; fi3++) {
        ellipse(c, t.x + (fr() - 0.5) * 46 * s, t.y - (26 + fr() * 26) * s, 3 * s, 3 * s,
          fr() < 0.5 ? '#ffb03a' : '#ff8fab');
      }
      c.strokeStyle = 'rgba(255,240,190,0.5)'; c.lineWidth = 2.4 * s;
      c.beginPath(); c.arc(t.x, t.y - 38 * s, 30 * s, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
    }
  }
  var terrain = document.createElement('canvas');
  terrain.width = L.WORLD.w; terrain.height = L.WORLD.h;
  (function bakeTerrain() {
    var c = terrain.getContext('2d');
    var sea = c.createLinearGradient(0, 0, L.WORLD.w, L.WORLD.h);
    sea.addColorStop(0, '#0b5e7d'); sea.addColorStop(0.5, '#0a7d96'); sea.addColorStop(1, '#083f66');
    c.fillStyle = sea; c.fillRect(0, 0, L.WORLD.w, L.WORLD.h);
    var r = L.mulberry32(1234);
    for (var i = 0; i < 260; i++) {
      ellipse(c, r() * L.WORLD.w, r() * L.WORLD.h, 60 + r() * 190, 26 + r() * 70,
        r() < 0.5 ? 'rgba(6,60,92,0.20)' : 'rgba(64,190,200,0.13)');
    }
    c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 2; c.lineCap = 'round';
    for (var wI = 0; wI < 700; wI++) {
      var wx = r() * L.WORLD.w, wy = r() * L.WORLD.h, wl = 14 + r() * 30;
      c.beginPath(); c.moveTo(wx, wy);
      c.quadraticCurveTo(wx + wl / 2, wy - 4, wx + wl, wy); c.stroke();
    }
    L.ISLANDS.forEach(function (isl) {
      blobPath(c, isl, 1.16); c.fillStyle = 'rgba(94,220,205,0.34)'; c.fill();
      blobPath(c, isl, 1.09); c.fillStyle = 'rgba(170,240,225,0.40)'; c.fill();
    });
    L.ISLANDS.forEach(function (isl) {
      var pal = PALETTES[isl.kind];
      // South cliff shadow = height.
      c.save(); c.translate(0, 16);
      blobPath(c, isl, 1.05); c.fillStyle = 'rgba(24,52,66,0.38)'; c.fill();
      c.restore();
      blobPath(c, isl, 1.045); c.fillStyle = pal.sand; c.fill();
      blobPath(c, isl, 1.012); c.strokeStyle = 'rgba(190,150,90,0.55)';
      c.lineWidth = 13; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 4;
      blobPath(c, isl, 1.05); c.stroke();
      var g = c.createRadialGradient(isl.cx - isl.rx * 0.3, isl.cy - isl.ry * 0.35, 40, isl.cx, isl.cy, isl.rx);
      g.addColorStop(0, pal.patch); g.addColorStop(0.55, pal.grass); g.addColorStop(1, pal.grass2);
      blobPath(c, isl, 0.985); c.fillStyle = g; c.fill();
      [0.88, 0.74, 0.6].forEach(function (sc2, ci2) {
        c.save(); c.translate(0, 7); blobPath(c, isl, sc2);
        c.strokeStyle = 'rgba(20,50,35,' + (0.16 + ci2 * 0.05) + ')';
        c.lineWidth = 9; c.stroke(); c.restore();
        c.save(); c.translate(0, -3); blobPath(c, isl, sc2);
        c.strokeStyle = 'rgba(255,250,220,' + (0.13 + ci2 * 0.04) + ')';
        c.lineWidth = 5; c.stroke(); c.restore(); blobPath(c, isl, sc2);
        c.fillStyle = 'rgba(255,255,255,' + (0.045 + ci2 * 0.03) + ')'; c.fill();
      });
      c.save(); c.beginPath(); c.rect(isl.cx - isl.rx * 1.2, isl.cy, isl.rx * 2.4, isl.ry * 1.25); c.clip();
      blobPath(c, isl, 1.028); c.strokeStyle = 'rgba(52,64,58,0.55)'; c.lineWidth = 17; c.stroke();
      c.restore(); c.save();
      c.beginPath(); c.rect(isl.cx - isl.rx * 1.2, isl.cy - isl.ry * 1.25, isl.rx * 2.4, isl.ry * 1.25); c.clip();
      blobPath(c, isl, 1.028); c.strokeStyle = 'rgba(255,246,210,0.5)'; c.lineWidth = 7; c.stroke();
      c.restore();
      var rr = L.mulberry32(isl.seed * 31);
      for (var sI = 0; sI < 420; sI++) {
        var sx = isl.cx + (rr() * 2 - 1) * isl.rx * 0.95;
        var sy = isl.cy + (rr() * 2 - 1) * isl.ry * 0.95;
        if (L.ellipseDist(isl, sx, sy) > 0.96) continue;
        c.fillStyle = rr() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)';
        c.fillRect(sx, sy, 3 + rr() * 5, 2 + rr() * 3);
      }
      c.lineCap = 'round'; for (var gI = 0; gI < 520; gI++) {
        var gx2 = isl.cx + (rr() * 2 - 1) * isl.rx * 0.94;
        var gy2 = isl.cy + (rr() * 2 - 1) * isl.ry * 0.94;
        if (L.ellipseDist(isl, gx2, gy2) > 0.95) continue;
        c.strokeStyle = rr() < 0.5 ? 'rgba(30,90,40,0.4)' : 'rgba(190,240,170,0.4)';
        if (isl.kind === 'volcano') c.strokeStyle = 'rgba(255,150,90,0.35)';
        if (isl.kind === 'ruins') c.strokeStyle = 'rgba(200,190,255,0.4)';
        c.lineWidth = 1.8; c.beginPath();
        c.moveTo(gx2, gy2); c.lineTo(gx2 - 3, gy2 - 7 - rr() * 4);
        c.moveTo(gx2 + 3, gy2); c.lineTo(gx2 + 4, gy2 - 9 - rr() * 4);
        c.moveTo(gx2 + 6, gy2); c.lineTo(gx2 + 9, gy2 - 6 - rr() * 3);
        c.stroke();
      }
      for (var mI = 0; mI < 9; mI++) {
        var mx2 = isl.cx + (rr() * 2 - 1) * isl.rx * 0.78;
        var my2 = isl.cy + (rr() * 2 - 1) * isl.ry * 0.78;
        if (L.ellipseDist(isl, mx2, my2) > 0.92) continue;
        var mc = ['#ff8fab', '#ffd166', '#f6f0ff', '#c9b8ff'][Math.floor(rr() * 4)];
        for (var mf = 0; mf < 16; mf++) {
          ellipse(c, mx2 + (rr() - 0.5) * 92, my2 + (rr() - 0.5) * 52,
            2.6 + rr() * 2, 2.6 + rr() * 2, mc);
        }
      }
      for (var bI = 0; bI < 130; bI++) {
        var ba = rr() * 6.2832, bp = L.shorePoint(isl, ba, 0.99 + rr() * 0.045);
        c.fillStyle = rr() < 0.6 ? 'rgba(160,120,70,0.5)' : 'rgba(255,255,255,0.75)';
        c.fillRect(bp.x, bp.y, 2.6, 2);
      }
      var dock = L.dockPoint(isl);
      var beacon = null;
      L.BEACONS.forEach(function (b) { if (b.island === isl.id) beacon = b; });
      var dest = beacon || { x: isl.cx, y: isl.cy };
      c.strokeStyle = isl.kind === 'volcano' ? 'rgba(30,20,18,0.55)' : 'rgba(240,214,160,0.85)';
      c.lineWidth = 30; c.lineCap = 'round';
      c.beginPath(); c.moveTo(dock.x, dock.y);
      c.quadraticCurveTo((dock.x + dest.x) / 2 + 40, (dock.y + dest.y) / 2 - 30, dest.x, dest.y + 26);
      c.stroke();
      c.strokeStyle = 'rgba(120,90,55,0.35)'; c.lineWidth = 2; c.setLineDash([4, 14]);
      c.beginPath(); c.moveTo(dock.x, dock.y);
      c.quadraticCurveTo((dock.x + dest.x) / 2 + 40, (dock.y + dest.y) / 2 - 30, dest.x, dest.y + 26);
      c.stroke(); c.setLineDash([]);
    });
    ellipse(c, 900, 1850, 150, 108, '#d9c39a'); ellipse(c, 900, 1850, 132, 94, '#e6d3ab');
    c.strokeStyle = 'rgba(140,110,70,0.5)'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(900, 1850, 110, 78, 0, 0, 6.2832); c.stroke();
    c.beginPath(); c.ellipse(900, 1850, 70, 50, 0, 0, 6.2832); c.stroke();
    ellipse(c, 900, 1850, 34, 25, '#7fc9d8'); ellipse(c, 900, 1850, 26, 18, '#a5e0ec');
    ellipse(c, 900, 1846, 7, 6, '#eafcff');
    var vol = L.islandById('volcano');
    ellipse(c, 950, 500, 300, 215, '#5a4038'); ellipse(c, 950, 485, 238, 168, '#6e4a3a');
    ellipse(c, 950, 468, 172, 120, '#7d5540'); ellipse(c, 950, 450, 108, 74, '#8c5f45');
    ellipse(c, 950, 438, 62, 40, '#3a2622'); ellipse(c, 950, 438, 46, 28, '#e8542e');
    ellipse(c, 950, 438, 28, 16, '#ffb03a');
    c.strokeStyle = '#ff7b3a'; c.lineWidth = 7; c.lineCap = 'round';
    [[950, 462, 905, 560], [978, 460, 1040, 575], [925, 455, 845, 520]].forEach(function (seg) {
      c.beginPath(); c.moveTo(seg[0], seg[1]);
      c.quadraticCurveTo((seg[0] + seg[2]) / 2 + 18, (seg[1] + seg[3]) / 2, seg[2], seg[3]); c.stroke();
    });
    LAVA.forEach(function (lv) {
      ellipse(c, lv[0], lv[1], lv[2], lv[2] * 0.68, '#c23c1e');
      ellipse(c, lv[0], lv[1], lv[2] * 0.72, lv[2] * 0.48, '#f06a2e');
      ellipse(c, lv[0] - 6, lv[1] - 4, lv[2] * 0.4, lv[2] * 0.26, '#ffb03a');
    });
    ellipse(c, 1880, 1420, 150, 96, 'rgba(94,220,205,0.75)');
    ellipse(c, 1880, 1420, 118, 72, 'rgba(140,235,225,0.85)');
    var rc = L.mulberry32(555);
    for (var cI = 0; cI < 26; cI++) {
      var ca = rc() * 6.28, cd = 0.55 + rc() * 0.4;
      ellipse(c, 1880 + Math.cos(ca) * 150 * cd, 1420 + Math.sin(ca) * 96 * cd, 6 + rc() * 9, 4 + rc() * 6,
        ['#ff8fab', '#ff7b54', '#c9b8ff'][cI % 3]);
    }
    [[2520, 1760], [2920, 1780], [2720, 2060]].forEach(function (p) {
      ellipse(c, p[0], p[1], 74, 46, '#3a3a78'); ellipse(c, p[0], p[1], 58, 35, '#4a4a96');
      for (var sJ = 0; sJ < 14; sJ++) ellipse(c, p[0] + (rc() - 0.5) * 90, p[1] + (rc() - 0.5) * 52, 2, 2, '#fff6c9');
    });
    for (var tI = 0; tI < 4; tI++) {
      c.strokeStyle = 'rgba(255,250,230,' + (0.5 - tI * 0.08) + ')';
      c.lineWidth = 13; c.beginPath();
      c.ellipse(1800, 2180, 300 - tI * 58, 185 - tI * 36, 0, Math.PI * 0.08, Math.PI * 0.92);
      c.stroke();
    }
    ellipse(c, 2720, 650, 300, 200, 'rgba(40,90,60,0.35)');
    ellipse(c, 2560, 780, 170, 100, 'rgba(94,200,190,0.35)');
    L.ISLANDS.forEach(function (isl) {
      var d0 = L.shorePoint(isl, isl.dockAngle, 0.94);
      var d1 = L.shorePoint(isl, isl.dockAngle, 1.16);
      var px = Math.cos(isl.dockAngle + Math.PI / 2), py = Math.sin(isl.dockAngle + Math.PI / 2);
      c.fillStyle = '#9a6f45';
      c.beginPath();
      c.moveTo(d0.x + px * 17, d0.y + py * 17); c.lineTo(d1.x + px * 17, d1.y + py * 17);
      c.lineTo(d1.x - px * 17, d1.y - py * 17); c.lineTo(d0.x - px * 17, d0.y - py * 17);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(80,55,30,0.65)'; c.lineWidth = 2;
      for (var pI = 0; pI <= 7; pI++) {
        var f = pI / 7, mx = d0.x + (d1.x - d0.x) * f, my = d0.y + (d1.y - d0.y) * f;
        c.beginPath(); c.moveTo(mx + px * 17, my + py * 17); c.lineTo(mx - px * 17, my - py * 17); c.stroke();
      }
      [0.15, 0.55, 0.95].forEach(function (f) {
        var mx = d0.x + (d1.x - d0.x) * f, my = d0.y + (d1.y - d0.y) * f;
        ellipse(c, mx + px * 19, my + py * 19, 5, 5, '#6d4a2f');
        ellipse(c, mx - px * 19, my - py * 19, 5, 5, '#6d4a2f');
      });
      c.fillStyle = '#b08552'; c.fillRect(d0.x + px * 26 - 11, d0.y + py * 26 - 11, 22, 22);
      c.strokeStyle = '#7d5a36'; c.strokeRect(d0.x + px * 26 - 11, d0.y + py * 26 - 11, 22, 22);
      c.fillStyle = '#c49a63'; c.fillRect(d0.x + px * 26 - 4, d0.y + py * 26 - 24, 17, 17);
    });
    rocks.forEach(function (rk) {
      ellipse(c, rk.x + 4, rk.y + 5, 17 * rk.s, 8 * rk.s, 'rgba(20,50,70,0.30)');
      ellipse(c, rk.x, rk.y, 16 * rk.s, 12 * rk.s, '#8d99a6');
      ellipse(c, rk.x - 5 * rk.s, rk.y - 5 * rk.s, 9 * rk.s, 6 * rk.s, '#aeb9c4');
    });
    flowers.forEach(function (f) {
      ellipse(c, f.x, f.y, 4, 4, f.c); ellipse(c, f.x + 7, f.y + 3, 3, 3, f.c);
      ellipse(c, f.x - 6, f.y + 4, 3, 3, '#ffffff');
    });
    HOUSES.slice().sort(function (a, b) { return a[1] - b[1]; })
      .forEach(function (h) { drawHouse(c, h[0], h[1], h[2], h[3], h[4]); });
    STALLS.forEach(function (s) { drawStall(c, s[0], s[1], s[2]); });
    c.strokeStyle = '#8a623d'; c.lineCap = 'round';
    [[640, 1990, 760, 1990], [1040, 1990, 1160, 1990], [640, 1760, 700, 1760]].forEach(function (f) {
      c.lineWidth = 3; c.beginPath(); c.moveTo(f[0], f[1] - 12); c.lineTo(f[2], f[3] - 12); c.stroke();
      c.beginPath(); c.moveTo(f[0], f[1] - 4); c.lineTo(f[2], f[3] - 4); c.stroke();
      for (var fx2 = f[0]; fx2 <= f[2]; fx2 += 24) {
        c.fillStyle = '#a87c4f'; c.fillRect(fx2 - 2.5, f[1] - 18, 5, 20);
      }
    });
    [[1010, 1760], [1032, 1772], [745, 1905], [1180, 1880], [660, 2020]].forEach(function (bp2) {
      ellipse(c, bp2[0], bp2[1] + 8, 13, 5, 'rgba(40,30,20,0.25)');
      c.fillStyle = '#9a6f45'; c.fillRect(bp2[0] - 10, bp2[1] - 16, 20, 24);
      c.strokeStyle = '#6d4525'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(bp2[0] - 10, bp2[1] - 8); c.lineTo(bp2[0] + 10, bp2[1] - 8); c.stroke();
      c.beginPath(); c.moveTo(bp2[0] - 10, bp2[1] + 2); c.lineTo(bp2[0] + 10, bp2[1] + 2); c.stroke();
      ellipse(c, bp2[0], bp2[1] - 16, 10, 4, '#b08552');
    });
    c.strokeStyle = 'rgba(90,70,50,0.8)'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(745, 1662); c.quadraticCurveTo(890, 1705, 1040, 1652); c.stroke();
    ['#ff8fab', '#fff6e0', '#7fd8e8', '#ffd166', '#c9b8ff', '#fff6e0'].forEach(function (lc, li2) {
      var lx2 = 790 + li2 * 42, ly2 = 1682 + Math.sin(li2 * 0.9) * 7;
      c.fillStyle = lc; c.fillRect(lx2, ly2, 26, 30);
      c.fillStyle = 'rgba(0,0,0,0.10)'; c.fillRect(lx2, ly2 + 22, 26, 8);
    });
    for (var gr = 0; gr < 4; gr++) {
      c.fillStyle = gr % 2 ? '#5a4632' : '#6d5540'; c.fillRect(820, 2090 + gr * 17, 170, 11);
      for (var gp = 0; gp < 9; gp++) {
        ellipse(c, 832 + gp * 19, 2094 + gr * 17, 5, 4, gr % 2 ? '#7cc46a' : '#ffb03a');
      }
    }
    trees.forEach(function (t) { drawTree(c, t); });
  })();
  Object.assign(G, { PALETTES, terrain, blobPath, ellipse, drawHouse, drawStall, drawTree });
})();
