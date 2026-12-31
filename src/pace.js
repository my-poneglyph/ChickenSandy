/* Keeping the game smooth on whatever it is running on.

   Two jobs. First, not everything needs drawing every frame: the shadows and
   the floor's reflection are each a second look at the whole scene, and at
   thirty a second nobody can tell, so they take turns. Second, watch how long
   frames really take, and if this machine cannot keep up, quietly give up the
   dearest things first -- the reflection, then a little sharpness -- until it
   can. A screen that simply runs at thirty is spotted and left alone. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  // each rung is a cheaper way to draw the same kitchen
  var RUNGS = [
    { mirror: true, hz: 30, res: 1 },
    { mirror: false, hz: 30, res: 1 },
    { mirror: false, hz: 20, res: 0.85 },
    { mirror: false, hz: 15, res: 0.7 },
    { mirror: false, hz: 12, res: 0.6 }
  ];
  var SAMPLE = 45;              // frames looked at before deciding anything
  var SLOW = 21, FINE = 17.6;   // milliseconds a frame

  var top = 0, rung = 0, apply = null;
  var times = [], settle = 0, locked = false, before = 0, from = 0, goodFor = 0, tries = 0;
  var shadowAt = -1e9, mirrorAt = -1e9;

  function go(n) { rung = n; times.length = 0; settle = 20; goodFor = 0; apply(RUNGS[n]); }

  function judge(ms) {
    if (ms > SLOW) {
      goodFor = 0;
      if (rung < RUNGS.length - 1) {
        if (!before) { before = ms; from = rung; }
        go(rung + 1);
      } else {
        // all the way down and no better for it: it was never the drawing
        // (a battery saver, a 30Hz screen), so put the good looks back
        locked = true;
        if (before && ms > before * 0.88) go(from);
      }
      return;
    }
    before = 0;
    goodFor += ms * SAMPLE;
    // a passing hiccup should not cost the whole day its looks
    if (rung > top && ms < FINE && goodFor > 30000 && tries < 2) { tries++; go(rung - 1); }
  }

  CS.pace = {
    /* `first` is the best rung this device should ever try; fn(rung) puts
       one into effect. */
    init: function (first, fn) { top = first; apply = fn; go(first); },
    rung: function () { return rung; },

    /* Tell it how long the last frame took, on screens that are drawn flat out. */
    note: function (ms) {
      if (locked || !apply || ms > 250) return;          // a hidden tab or a loading pause is not a slow frame
      if (settle > 0) { settle--; return; }
      times.push(ms);
      if (times.length < SAMPLE) return;
      var mid = times.sort(function (a, b) { return a - b; })[SAMPLE >> 1];
      times = [];
      judge(mid);
    },

    /* Is it time to redraw the shadows / the reflection? Never both at once. */
    shadows: function (now) {
      if (now - shadowAt < 1000 / RUNGS[rung].hz - 4) return false;
      shadowAt = now;
      return true;
    },
    mirror: function (now, busy) {
      if (now - mirrorAt < (busy ? 60 : 29)) return false;
      mirrorAt = now;
      return true;
    },
    /* Something was just rebuilt, so the last picture of it is no good. */
    stale: function () { shadowAt = mirrorAt = -1e9; }
  };
})(window.CS);
