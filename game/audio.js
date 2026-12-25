// Kala Archipelago — audio.
(function () {
'use strict';
var G = window.KalaGame;
if (!G.ctx) return;
var { state } = G;
var audioCtx = null;
function beep(freq, dur, type, gain) {
  if (state.muted || !G.audioUnlocked) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.06, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* optional */ }
}
function chime(notes) { notes.forEach(function (n, i) { setTimeout(function () { beep(n, 0.35, 'sine', 0.07); }, i * 110); }); }
function fanfare() {
  chime([392, 523, 659, 784, 1046, 1318]);
  [262, 330, 392].forEach(function (n) { beep(n, 1.6, 'triangle', 0.035); });
}
function splash() { beep(220, 0.18, 'triangle', 0.05); setTimeout(function () { beep(330, 0.14, 'sine', 0.04); }, 70); }
Object.assign(G, { beep, chime, fanfare, splash });
})();
