/* Keeping the game smooth on whatever it is running on.

   Two jobs. First, not everything needs drawing every frame: the shadows and
   the floor's reflection are each a second look at the whole scene, and at
   thirty a second nobody can tell, so they take turns. Second, watch how long
   frames really take, and if this machine cannot keep up, quietly give up the
   dearest things first -- the reflection, then a little sharpness -- until it
   can. A screen that simply runs at thirty is spotted and left alone. What
   worked is remembered, so the next visit starts smooth instead of finding it
   all out again; a machine that has sped up since climbs back by itself.

   And third, warm(): the graphics card needs a small program written for each
   kind of surface, and on Windows each one takes a tenth of a second or so.
   Left to itself the game stops dead for every one, the first time it is seen.
   warm() asks for the lot at once and waits politely until they are done. */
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
  var AWFUL = 36;               // so far behind that one step will not do
  var KEY = 'chickenSandy.pace';

  var top = 0, rung = 0, apply = null;
  var times = [], settle = 0, locked = false, before = 0, from = 0, goodFor = 0, tries = 0;
  var shadowAt = -1e9, mirrorAt = -1e9;

  function recall() { try { return parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) { return 0; } }
  function keep(n) { try { if (recall() !== n) localStorage.setItem(KEY, n); } catch (e) { /* full or private */ } }

  function go(n) { rung = n; times.length = 0; settle = 20; goodFor = 0; apply(RUNGS[n]); }

  function judge(ms) {
    if (ms > SLOW) {
      goodFor = 0;
      if (rung < RUNGS.length - 1) {
        if (!before) { before = ms; from = rung; }
        go(Math.min(RUNGS.length - 1, rung + (ms > AWFUL ? 2 : 1)));
      } else {
        // all the way down and no better for it: it was never the drawing
        // (a battery saver, a 30Hz screen), so put the good looks back
        locked = true;
        if (before && ms > before * 0.88) go(from);
        keep(rung);
      }
      return;
    }
    before = 0;
    keep(rung);
    goodFor += ms * SAMPLE;
    // a passing hiccup should not cost the whole day its looks
    if (rung > top && ms < FINE && goodFor > 30000 && tries < 2) { tries++; go(rung - 1); }
  }

  CS.pace = {
    /* `first` is the best rung this device should ever try; fn(rung) puts
       one into effect. */
    init: function (first, fn) { top = first; apply = fn; go(CS.clamp(recall(), first, RUNGS.length - 1)); },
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
    /* Get everything in a scene ready to draw without stopping the page, then
       call done(). tick(0..1) hears how it is getting on. */
    warm: function (renderer, scene, camera, done, tick) {
      CS.pace.ask(renderer, scene, camera);
      CS.pace.settled(renderer, done, tick);
    },
    ask: function (renderer, scene, camera) {
      renderer.debug.checkShaderErrors = false;      // asking how each one went means waiting for it
      renderer.compile(scene, camera);
    },
    waiting: function (renderer) {
      var gl = renderer.getContext(), ext = gl.getExtension('KHR_parallel_shader_compile'), n = 0;
      if (ext && !gl.isContextLost()) renderer.info.programs.forEach(function (p) {
        if (p.ready) return;
        if (gl.getProgramParameter(p.program, ext.COMPLETION_STATUS_KHR)) p.ready = true; else n++;
      });
      return n;
    },
    settled: function (renderer, done, tick) {
      var first = 0, until = performance.now() + 20000;
      (function look() {
        var n = CS.pace.waiting(renderer);
        first = Math.max(first, n);
        if (tick) tick(first ? 1 - n / first : 1);
        if (!n || performance.now() > until) done(); else setTimeout(look, 30);
      })();
    },

    /* Something was just rebuilt, so the last picture of it is no good. */
    stale: function () { shadowAt = mirrorAt = -1e9; }
  };
})(window.CS);
