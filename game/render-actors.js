// Kala Archipelago — actor rendering: screen transform, sun shadows, boat, person, beacons.
(function () {
  'use strict';
  var G = window.KalaGame;
  if (!G.ctx) return;
  var L = G.L, ctx = G.ctx, state = G.state, player = G.player, camera = G.camera;
  function toScreen(x, y) {
    return { x: (x - camera.x) * camera.zoom + G.W / 2,
             y: (y - camera.y) * camera.zoom + G.H / 2 };
  }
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
    ctx.fillStyle = sailColour; ctx.beginPath();
    ctx.moveTo(2, -56); ctx.quadraticCurveTo(30, -34, 26, -8); ctx.lineTo(2, -8);
    ctx.closePath(); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1; var shd = sunShadow();
    ctx.save(); ctx.translate(s.x, s.y + bobY); ctx.scale(1.18, 1.18);
    ctx.fillStyle = 'rgba(10,50,70,' + shd.alpha + ')';
    ctx.beginPath(); ctx.ellipse(4 + shd.x, 12 + shd.y * 0.4, 44, 15, 0, 0, 6.2832); ctx.fill();
    ctx.rotate(angle);
    ctx.fillStyle = '#8a5a36'; ctx.beginPath();
    ctx.moveTo(42, 0); ctx.quadraticCurveTo(18, 17, -30, 14);
    ctx.quadraticCurveTo(-42, 8, -42, 0); ctx.quadraticCurveTo(-42, -8, -30, -14);
    ctx.quadraticCurveTo(18, -17, 42, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a87448'; ctx.beginPath();
    ctx.moveTo(36, 0); ctx.quadraticCurveTo(14, 12, -28, 10);
    ctx.quadraticCurveTo(-36, 5, -36, 0); ctx.quadraticCurveTo(-36, -5, -28, -10);
    ctx.quadraticCurveTo(14, -12, 36, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6d4525'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(42, 0); ctx.quadraticCurveTo(18, 17, -30, 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(42, 0); ctx.quadraticCurveTo(18, -17, -30, -14); ctx.stroke();
    ctx.fillStyle = '#7d5736'; ctx.fillRect(-24, -10, 7, 20); ctx.fillRect(8, -10, 7, 20);
    G.ellipse(ctx, -32, 0, 7, 6, '#c49a63');
    if (hasCargo) {
      ctx.fillStyle = '#c49a63'; ctx.fillRect(-30, -11, 19, 22);
      ctx.strokeStyle = '#7d5a36'; ctx.lineWidth = 2; ctx.strokeRect(-30, -11, 19, 22);
      ctx.beginPath();
      ctx.moveTo(-30, -11); ctx.lineTo(-11, 11);
      ctx.moveTo(-11, -11); ctx.lineTo(-30, 11); ctx.stroke();
    }
    // Mast/sail upright in screen space, for readability.
    ctx.restore();
    ctx.save(); ctx.translate(s.x, s.y + bobY); ctx.scale(1.18, 1.18);
    ctx.strokeStyle = '#6d4525'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -58); ctx.stroke();
    var billow = Math.sin(state.time * 1.7 + x * 0.01) * 5;
    ctx.fillStyle = sailColour; ctx.beginPath();
    ctx.moveTo(2, -56);
    ctx.quadraticCurveTo(30 + billow, -34, 26, -8);
    ctx.lineTo(2, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(217,79,79,0.85)'; ctx.beginPath();
    ctx.moveTo(2, -56); ctx.quadraticCurveTo(18 + billow * 0.6, -42, 16, -30);
    ctx.lineTo(2, -30); ctx.closePath(); ctx.fill();
    G.drawStar(13 + billow * 0.4, -22, 7.5, 3.2, '#e8a13a', '#a86e10');
    var flut = Math.sin(state.time * 7 + x * 0.02) * 3;
    ctx.fillStyle = '#d94f4f'; ctx.beginPath();
    ctx.moveTo(0, -58); ctx.quadraticCurveTo(13, -56 + flut, 24, -51 + flut);
    ctx.quadraticCurveTo(12, -49, 0, -48); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(109,69,37,0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(38, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(-38, 2); ctx.stroke();
    G.ellipse(ctx, -36, -6, 5, 6, '#ffd166');
    ctx.strokeStyle = '#6d4525'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-36, -16); ctx.lineTo(-36, -11); ctx.stroke();
    if (withSailor) drawPersonAt(-8, 2, { c: '#14707d', hat: '#e8c95a', scarf: '#d94f4f' }, 1, 0, false, true);
    ctx.restore(); }
  function drawPersonAt(x, y, look, dir, walk, moving, seated) {
    var bob = moving ? Math.abs(Math.sin(walk)) * 3 : Math.sin(state.time * 2 + x * 0.05) * 0.8;
    ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3);
    var psh = sunShadow();
    ctx.fillStyle = 'rgba(30,40,30,' + psh.alpha + ')'; ctx.beginPath();
    ctx.ellipse(2 + psh.x * 0.8, 16 + psh.y * 0.3, 15 + Math.abs(psh.x) * 0.5, 6, 0, 0, 6.2832);
    ctx.fill();
    if (!seated) {
      var step = moving ? Math.sin(walk) * 8 : 0;
      ctx.strokeStyle = '#4a3a5e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-3, 4 - bob); ctx.lineTo(-3 + step, 15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4, 4 - bob); ctx.lineTo(4 - step, 15); ctx.stroke();
    }
    ctx.fillStyle = look.c; ctx.beginPath();
    ctx.moveTo(-10, 8 - bob); ctx.quadraticCurveTo(-11, -12 - bob, 0, -14 - bob);
    ctx.quadraticCurveTo(11, -12 - bob, 10, 8 - bob);
    ctx.quadraticCurveTo(0, 12 - bob, -10, 8 - bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(-10, -2 - bob, 20, 4);
    if (look.scarf) {
      ctx.fillStyle = look.scarf; ctx.beginPath();
      ctx.moveTo(-7, -13 - bob); ctx.lineTo(7, -13 - bob); ctx.lineTo(3, -4 - bob); ctx.lineTo(-3, -4 - bob);
      ctx.closePath(); ctx.fill();
      var flutter = Math.sin(state.time * 6 + x * 0.1) * 3;
      ctx.beginPath();
      ctx.moveTo(-dir * 6, -12 - bob);
      ctx.quadraticCurveTo(-dir * 18, -10 - bob + flutter, -dir * 22, -2 - bob + flutter);
      ctx.lineTo(-dir * 8, -4 - bob); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = look.c; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    var swing = moving ? Math.sin(walk) * 6 : 0;
    ctx.beginPath(); ctx.moveTo(-8, -9 - bob); ctx.lineTo(-13, 2 - bob + swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -9 - bob); ctx.lineTo(14, 1 - bob - swing); ctx.stroke();
    if (look.lantern) {
      ctx.strokeStyle = '#6d4525'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(14, 1 - bob - swing); ctx.lineTo(17, 7 - bob); ctx.stroke();
      G.ellipse(ctx, 17, 12 - bob, 6, 7, '#ffd166');
      G.ellipse(ctx, 17, 12 - bob, 3, 4, '#fff3c4');
      ctx.strokeStyle = '#8a623d'; ctx.lineWidth = 1.6;
      ctx.strokeRect(11.5, 5.5 - bob, 11, 13);
    }
    ctx.fillStyle = '#5a4030'; ctx.fillRect(-9, 2 - bob, 18, 4);
    G.ellipse(ctx, 8, 7 - bob, 4, 4.6, '#c49a63');
    G.ellipse(ctx, 0, -21 - bob, 8.5, 9, '#e8b48c');
    G.ellipse(ctx, -5.5, -18 - bob, 2.6, 1.8, 'rgba(255,140,140,0.55)');
    G.ellipse(ctx, 6.5, -18 - bob, 2.6, 1.8, 'rgba(255,140,140,0.55)');
    ctx.fillStyle = look.hat; ctx.beginPath();
    ctx.ellipse(0, -27 - bob, 14, 4.5, 0, 0, 6.2832); ctx.fill(); ctx.beginPath();
    ctx.ellipse(0, -30 - bob, 8, 6, 0, Math.PI, 6.2832); ctx.fill();
    ctx.fillStyle = '#3a2a20'; G.ellipse(ctx, dir * 3.5 - 3, -21 - bob, 1.4, 1.9, '#3a2a20');
    G.ellipse(ctx, dir * 3.5 + 3.4, -21 - bob, 1.4, 1.9, '#3a2a20');
    ctx.strokeStyle = '#a86a4a'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(dir * 1.5, -16.5 - bob, 3, 0.25, Math.PI - 0.6); ctx.stroke();
    ctx.fillStyle = look.hair || '#5a3a26';
    ctx.beginPath(); ctx.ellipse(-dir * 6, -25 - bob, 4, 6, dir * 0.4, 0, 6.2832); ctx.fill();
    ctx.restore(); }
  function drawBeacon(b) {
    var s = toScreen(b.x, b.y), lit = !!state.lit[b.id];
    var pulse = 0.75 + Math.sin(state.time * 2.4 + b.x * 0.01) * 0.25;
    ctx.save(); ctx.translate(s.x, s.y);
    var bsh = sunShadow();
    ctx.fillStyle = 'rgba(30,35,45,' + bsh.alpha + ')'; ctx.beginPath();
    ctx.ellipse(8 + bsh.x * 1.6, 16 + bsh.y * 0.4, 52 + Math.abs(bsh.x), 16, 0, 0, 6.2832);
    ctx.fill();
    G.ellipse(ctx, 0, 12, 46, 17, '#9aa3ad'); G.ellipse(ctx, 0, 8, 40, 14, '#b6bfc9');
    var crystal = lit ? '#ffd166' : '#7d8aa0';
    if (b.kind === 'lighthouse') {
      for (var i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#e8542e' : '#f6ead0';
        var wTop = 17 - i * 1.6, wBot = 19 - i * 1.6, yTop = -118 + i * 24;
        ctx.beginPath();
        ctx.moveTo(-wTop, yTop); ctx.lineTo(wTop, yTop);
        ctx.lineTo(wBot, yTop + 24); ctx.lineTo(-wBot, yTop + 24);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#33526e'; ctx.fillRect(-16, -132, 32, 15);
      G.ellipse(ctx, 0, -124, 9, 8, crystal);
      ctx.fillStyle = '#24384c'; ctx.beginPath();
      ctx.moveTo(-20, -132); ctx.lineTo(0, -150); ctx.lineTo(20, -132); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3a2a'; ctx.fillRect(-6, -22, 12, 24);
      if (lit) {
        var ba = state.time * 0.55;
        ctx.save(); ctx.translate(0, -124); ctx.rotate(ba);
        var grad = ctx.createLinearGradient(0, 0, 330, 0);
        grad.addColorStop(0, 'rgba(255,225,150,0.55)'); grad.addColorStop(1, 'rgba(255,225,150,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(330, -34); ctx.lineTo(330, 34); ctx.closePath(); ctx.fill();
        ctx.rotate(Math.PI);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(330, -34); ctx.lineTo(330, 34); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else if (b.kind === 'lantern') {
      ctx.fillStyle = '#6d4a2f'; ctx.fillRect(-5, -64, 10, 72);
      ctx.fillStyle = '#8a623d'; ctx.fillRect(-30, -70, 60, 8);
      [-24, 0, 24].forEach(function (ox, idx) {
        var big = idx === 1;
        ctx.strokeStyle = '#6d4525'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ox, -62); ctx.lineTo(ox, -54); ctx.stroke();
        G.ellipse(ctx, ox, big ? -38 : -42, big ? 15 : 10, big ? 17 : 12, lit ? '#ffd166' : '#a8b4c4');
        G.ellipse(ctx, ox, big ? -38 : -42, big ? 8 : 5, big ? 10 : 7, lit ? '#fff3c4' : '#c4cedd');
        ctx.strokeStyle = '#7d3a2e'; ctx.lineWidth = 2.4;
        ctx.strokeRect(ox - (big ? 15 : 10), (big ? -55 : -54), big ? 30 : 20, big ? 34 : 24);
        ctx.fillStyle = '#b5533c'; ctx.beginPath();
        ctx.moveTo(ox - (big ? 19 : 13), big ? -55 : -54);
        ctx.lineTo(ox, big ? -68 : -64);
        ctx.lineTo(ox + (big ? 19 : 13), big ? -55 : -54);
        ctx.closePath(); ctx.fill();
      });
    } else if (b.kind === 'tower') {
      ctx.strokeStyle = '#4a3a2a'; ctx.lineCap = 'round';
      for (var ri = -3; ri <= 3; ri++) {
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(0, -30);
        ctx.quadraticCurveTo(ri * 22, 2, ri * 30, 16); ctx.stroke();
      }
      ctx.fillStyle = '#5a4632'; ctx.beginPath();
      ctx.moveTo(-17, 10); ctx.quadraticCurveTo(-11, -70, -6, -104);
      ctx.lineTo(8, -104); ctx.quadraticCurveTo(13, -60, 18, 10);
      ctx.closePath(); ctx.fill();
      G.ellipse(ctx, 0, -128, 86, 46, '#1f7a45');
      G.ellipse(ctx, -48, -108, 52, 34, '#2f9d5c');
      G.ellipse(ctx, 50, -110, 50, 32, '#35a862');
      G.ellipse(ctx, -14, -148, 42, 24, 'rgba(255,255,255,0.16)');
      for (var li = 0; li < 7; li++) {
        var lx = -66 + li * 22, ly = -96 + Math.sin(li * 2.1) * 12;
        ctx.strokeStyle = 'rgba(60,45,30,0.8)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(lx, ly - 16); ctx.lineTo(lx, ly - 6); ctx.stroke();
        G.ellipse(ctx, lx, ly, 6, 7, lit ? '#ffd166' : '#a8b4c4');
      }
      G.ellipse(ctx, 0, -52, 13, 16, crystal);
      G.ellipse(ctx, 0, -52, 7, 9, lit ? '#fff3c4' : '#c4cedd');
    } else if (b.kind === 'ruins') { // First Lantern
      [-52, -34, 36, 54].forEach(function (ox, idx) {
        var ph = [58, 92, 78, 48][idx];
        ctx.fillStyle = '#8d84b8'; ctx.fillRect(ox - 8, 10 - ph, 16, ph);
        ctx.fillStyle = '#a79fd0'; ctx.fillRect(ox - 10, 6 - ph, 20, 8);
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(ox + 2, 10 - ph, 6, ph);
      });
      ctx.fillStyle = '#6d639e'; ctx.beginPath();
      ctx.moveTo(-13, 10); ctx.lineTo(-7, -96); ctx.lineTo(7, -96); ctx.lineTo(13, 10); ctx.closePath(); ctx.fill();
      G.ellipse(ctx, 0, -112, 16, 20, crystal);
      G.ellipse(ctx, 0, -112, 9, 12, lit ? '#fff3c4' : '#c4cedd');
      ctx.strokeStyle = '#4a3a7d'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-18, -96); ctx.lineTo(0, -140); ctx.lineTo(18, -96); ctx.stroke();
      if (lit) {
        var ba2 = -state.time * 0.4;
        ctx.save(); ctx.translate(0, -112); ctx.rotate(ba2);
        var grad2 = ctx.createLinearGradient(0, 0, 300, 0);
        grad2.addColorStop(0, 'rgba(255,225,150,0.5)'); grad2.addColorStop(1, 'rgba(255,225,150,0)');
        ctx.fillStyle = grad2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(300, -30); ctx.lineTo(300, 30); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else { // shrine: Drowned Gate / Ashen brazier
      var stone = b.id === 'volcano' ? '#4a3436' : '#7d94a8';
      var stone2 = b.id === 'volcano' ? '#63464a' : '#9db4c6';
      [-34, 34].forEach(function (ox) {
        ctx.fillStyle = stone; ctx.fillRect(ox - 10, -78, 20, 88);
        ctx.fillStyle = stone2; ctx.fillRect(ox - 13, -86, 26, 10);
        ctx.fillStyle = 'rgba(0,0,0,0.20)'; ctx.fillRect(ox + 3, -78, 7, 88);
      });
      ctx.fillStyle = stone2; ctx.fillRect(-48, -100, 96, 16);
      ctx.fillStyle = stone; ctx.fillRect(-48, -88, 96, 5);
      if (b.id === 'volcano') {
        G.ellipse(ctx, 0, -34, 22, 12, '#3a2622');
        var flame = 1 + Math.sin(state.time * 9) * 0.14;
        G.ellipse(ctx, 0, -52 * flame, 13, 22 * flame, lit ? '#f06a2e' : '#6e5a52');
        G.ellipse(ctx, 0, -48 * flame, 8, 15 * flame, lit ? '#ffb03a' : '#8a766c');
        G.ellipse(ctx, 0, -42 * flame, 4, 8 * flame, lit ? '#fff3c4' : '#a89288');
      } else {
        G.ellipse(ctx, 0, -58, 15, 19, crystal);
        G.ellipse(ctx, 0, -58, 8, 11, lit ? '#fff3c4' : '#c4cedd');
        ctx.strokeStyle = 'rgba(94,220,205,0.8)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, -58, 27 + Math.sin(state.time * 2) * 3, 0, 6.2832); ctx.stroke();
      }
    }
    ctx.restore();
    var obj = L.objectiveFor(state.stage);
    var isObjective = obj.beaconId === b.id && state.stage < 8;
    if (L.dist(player.x, player.y, b.x, b.y) < 340 || isObjective) {
      G.queueLabel(s.x, s.y - (b.kind === 'lighthouse' ? 168 : 158),
        b.name + (lit ? '  ✦' : ''), lit ? '#ffe9a8' : '#dfe9f2', isObjective ? 50 : 30);
    }
    if (lit) {
      G.glowAt(s.x, s.y - 70, 140 * pulse, 'rgba(255,205,90,0.24)');
      var pillar = ctx.createLinearGradient(0, s.y - 330, 0, s.y - 40);
      pillar.addColorStop(0, 'rgba(255,220,140,0)');
      pillar.addColorStop(1, 'rgba(255,220,140,' + (0.20 + 0.1 * pulse) + ')');
      ctx.fillStyle = pillar; ctx.beginPath();
      ctx.moveTo(s.x - 7, s.y - 46); ctx.lineTo(s.x - 22, s.y - 330);
      ctx.lineTo(s.x + 22, s.y - 330); ctx.lineTo(s.x + 7, s.y - 46);
      ctx.closePath(); ctx.fill();
      for (var oi = 0; oi < 5; oi++) {
        var oa = state.time * 1.4 + oi * 1.257;
        G.ellipse(ctx, s.x + Math.cos(oa) * 34, s.y - 78 + Math.sin(oa * 1.7) * 26,
          2.6, 2.6, 'rgba(255,240,190,0.9)');
      }
    } else { // dark beacon: smoke column
      var wnd2 = L.windAt(state.time);
      for (var pi = 0; pi < 6; pi++) {
        var pt = (state.time * 0.14 + pi / 6 + b.x * 0.001) % 1;
        ctx.globalAlpha = 0.34 * (1 - pt);
        G.ellipse(ctx, s.x + wnd2.x * pt * 130 + Math.sin(pt * 9 + b.y) * 7,
          s.y - 92 - pt * 215, 9 + pt * 24, (9 + pt * 24) * 0.66, '#5a6675');
      }
      ctx.globalAlpha = 1;
    }
  }
  Object.assign(G, { toScreen, onScreen, sunShadow, drawBoatShape, drawPersonAt, drawBeacon });
})();
