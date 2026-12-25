// Kala Archipelago — input keyboard/mouse dan vektor gerak.
(function () {
'use strict';
var G = window.KalaGame;
if (!G.ctx) return;
var { canvas, state, player, mouse, keys } = G;
window.addEventListener('keydown', function (e) { G.audioUnlocked = true;
  var k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
  keys[k] = true;
  if (e.repeat) return;
  if (state.mode === 'title') {
    if (k === 'enter' || k === ' ') { state.mode = 'play'; G.beep(660, 0.15); }
    if (k === 'n') { G.newGame(); state.mode = 'play'; G.toast('A new voyage begins'); }
    return;
  }
  if (state.mode === 'win') { if (k === 'enter') { state.mode = 'play'; } return; }
  if (k === 'm' && (state.mode === 'play' || state.mode === 'map')) {
    state.mode = state.mode === 'map' ? 'play' : 'map'; G.beep(520, 0.08); return; }
  if (k === 'h' && (state.mode === 'play' || state.mode === 'help')) {
    state.mode = state.mode === 'help' ? 'play' : 'help'; return; }
  if (k === 'j' && (state.mode === 'play' || state.mode === 'journal')) {
    state.mode = state.mode === 'journal' ? 'play' : 'journal'; G.beep(470, 0.08); return; }
  if (k === 'f' && state.mode === 'play') { G.fastTravel(); return; }
  if ((k === 'escape' || k === 'p')) {
    if (state.mode === 'play') state.mode = 'pause';
    else if (state.mode === 'pause' || state.mode === 'map' || state.mode === 'help' || state.mode === 'journal') state.mode = 'play';
    else if (state.mode === 'dialog') G.closeDialog(); return; }
  if (k === '0') { state.muted = !state.muted; G.toast(state.muted ? 'Sound off' : 'Sound on'); return; }
  if (k === 'e' || k === 'enter' || k === ' ') {
    if (state.mode === 'dialog') G.advanceDialog();
    else if (state.mode === 'play') G.interact();
  }
});
window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('mousedown', function (e) { G.audioUnlocked = true;
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.down = true;
  if (state.mode === 'title') { state.mode = 'play'; G.beep(660, 0.15); return; }
  if (state.mode === 'dialog') { G.advanceDialog(); return; }
  if (state.mode === 'win') { state.mode = 'play'; return; }
  if (state.mode === 'play') {
    var w = G.screenToWorld(e.clientX, e.clientY);
    state.clickTarget = { x: w.x, y: w.y }; G.spawnRing(w.x, w.y); }
});
window.addEventListener('mouseup', function () { mouse.down = false; });
function inputVector() {
  var x = 0, y = 0;
  if (keys['a'] || keys['arrowleft']) x -= 1; if (keys['d'] || keys['arrowright']) x += 1;
  if (keys['w'] || keys['arrowup']) y -= 1; if (keys['s'] || keys['arrowdown']) y += 1;
  if (x === 0 && y === 0 && state.clickTarget) {
    var dx = state.clickTarget.x - player.x, dy = state.clickTarget.y - player.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < 14) state.clickTarget = null; else { x = dx / d; y = dy / d; }
  } else if (x !== 0 || y !== 0) state.clickTarget = null;
  var len = Math.sqrt(x * x + y * y); if (len > 1) { x /= len; y /= len; }
  return { x, y };
}
G.inputVector = inputVector;
})();
