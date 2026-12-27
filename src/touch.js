/* On-screen controls for phones and Telegram: a floating thumbstick on the
   left, action buttons on the right. Everything routes through the same
   CS.game entry points the keyboard uses, so there is only one code path for
   movement, jumping and interacting.

   Two fingers on the glass are a pinch: spread them to come in close, squeeze
   them to see more, and slide them together to move the view. It works in the
   kitchen and out on the map (CS.game.pinch sorts out which). A thumb that is
   already walking Biscuit about is not half of a pinch, so looking around
   with the other hand still works on the move. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var STICK_R = 52;          // px of travel before the stick is at full tilt
  var stick, nub, zone;
  var active = null;         // pointerId currently driving the stick
  var ox = 0, oy = 0;
  var tilted = false;        // is that thumb actually steering?

  function showStick(x, y) {
    ox = x; oy = y;
    stick.style.left = x + 'px';
    stick.style.top = y + 'px';
    stick.style.opacity = '1';
    nub.style.transform = 'translate(-50%,-50%)';
  }

  function moveStick(x, y) {
    var dx = x - ox, dy = y - oy;
    var len = Math.hypot(dx, dy);
    if (len > STICK_R) { dx = dx / len * STICK_R; dy = dy / len * STICK_R; len = STICK_R; }
    nub.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
    // dead zone stops the chef drifting when a thumb just rests on the glass
    var mag = len / STICK_R;
    tilted = mag >= 0.16;
    if (!tilted) { CS.game.setMoveAxis(0, 0); return; }
    CS.game.setMoveAxis(dx / STICK_R, dy / STICK_R);
  }

  function endStick() {
    active = null; tilted = false;
    stick.style.opacity = '0';
    CS.game.setMoveAxis(0, 0);
  }

  /* A button that fires on press, optionally reporting hold state too. */
  function bindButton(el, onDown, onUp) {
    if (!el) return;
    var held = null;
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (held !== null) return;
      held = e.pointerId;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      el.classList.add('down');
      onDown();
    });
    function release(e) {
      if (held === null || (e && e.pointerId !== held)) return;
      held = null;
      el.classList.remove('down');
      if (onUp) onUp();
    }
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
  }

  /* ------------------------------------------------------------ pinching
     Listened for on the way down (capture), so once two fingers make a pinch
     neither the stick nor the look-around drag hears any more about them. */
  var fingers = {}, pinch = null;
  function onGlass(t) {
    return !!t && !!t.closest && (!!t.closest('#stickZone') || (t.tagName === 'CANVAS' && !!t.closest('#app')));
  }
  function spread() {
    var a = fingers[pinch.a], b = fingers[pinch.b];
    return { d: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  function pinchDown(e) {
    if (e.pointerType !== 'touch') return;
    if (e.isPrimary) { fingers = {}; pinch = null; }        // nobody else is touching: start clean
    if (!onGlass(e.target) || !CS.game.canPinch()) return;
    if (pinch) { e.stopPropagation(); return; }
    var ids = Object.keys(fingers), first = ids.length ? fingers[ids[0]] : null, now = performance.now();
    fingers[e.pointerId] = { x: e.clientX, y: e.clientY, t: now, stick: !!e.target.closest('#stickZone') };
    if (!first || tilted) return;
    if (now - first.t > 500 && first.stick !== fingers[e.pointerId].stick) return;   // a resting thumb, and a look round
    pinch = { a: ids[0], b: e.pointerId };
    pinch.was = spread();
    if (active !== null) endStick();
    CS.game.letGo();
    e.preventDefault(); e.stopPropagation();
  }
  function pinchMove(e) {
    var f = fingers[e.pointerId];
    if (!f) return;
    f.x = e.clientX; f.y = e.clientY;
    if (!pinch) return;
    var s = spread(), w = pinch.was;
    CS.game.pinch(w.d / s.d, s.x - w.x, s.y - w.y);
    pinch.was = s;
    e.preventDefault(); e.stopPropagation();
  }
  function pinchUp(e) {
    if (!fingers[e.pointerId]) return;
    delete fingers[e.pointerId];
    pinch = null;
  }

  CS.touch = {
    init: function () {
      window.addEventListener('pointerdown', pinchDown, true);
      window.addEventListener('pointermove', pinchMove, true);
      window.addEventListener('pointerup', pinchUp, true);
      window.addEventListener('pointercancel', pinchUp, true);

      zone = document.getElementById('stickZone');
      stick = document.getElementById('stick');
      nub = document.getElementById('nub');
      if (!zone) return;

      zone.addEventListener('pointerdown', function (e) {
        if (active !== null) return;
        e.preventDefault();
        active = e.pointerId;
        try { zone.setPointerCapture(e.pointerId); } catch (err) {}
        showStick(e.clientX, e.clientY);
        moveStick(e.clientX, e.clientY);
      });
      zone.addEventListener('pointermove', function (e) {
        if (e.pointerId !== active) return;
        e.preventDefault();
        moveStick(e.clientX, e.clientY);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (evt) {
        zone.addEventListener(evt, function (e) {
          if (e.pointerId !== active) return;
          endStick();
        });
      });

      bindButton(document.getElementById('tUse'), function () {
        CS.game.press('use');
        CS.platform.haptic('light');
      });
      // hold to glide, so jump behaves exactly like the space bar
      bindButton(document.getElementById('tJump'), function () {
        CS.game.setJumpHeld(true);
        CS.game.press('jump');
        CS.platform.haptic('light');
      }, function () {
        CS.game.setJumpHeld(false);
      });
      bindButton(document.getElementById('tDash'), function () {
        CS.game.press('dash');
        CS.platform.haptic('medium');
      });
      bindButton(document.getElementById('tPause'), function () { CS.game.press('pause'); });
      bindButton(document.getElementById('tPower'), function () { CS.game.press('power'); });
      bindButton(document.getElementById('tFruit'), function () { CS.game.press('fruit'); });
      bindButton(document.getElementById('tFreeze'), function () { CS.game.press('freeze'); });
    },

    /* Let go of everything when the game is paused or a screen opens. */
    release: function () {
      if (active !== null) endStick();
      fingers = {}; pinch = null;
      CS.game.setJumpHeld(false);
    }
  };
})(window.CS);
