/* Eleven of the twelve bosses, built in code (the dragon is in bosses.js 
   with the machinery that moves them all).

   Every builder fills in the same few pivots -- body, head, jaw, armL, armR,
   mouth -- so one set of reactions drives a flock of hens, a starfish and an
   ice cream cone alike, and returns an `anim` for whatever is only its own.
   They are villains in the way a hungry toddler is a villain: big, round,
   cross, and entirely fixable with lunch.                                  */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var K = CS.bossKit, LOOKS = CS.bossLooks;
  var add = K.add, glow = K.glow, strut = K.strut, pivot = K.pivot, napkin = K.napkin;

  var WHITE = { color: 0xffffff, rough: 0.35 }, INK = { color: 0x1e1828, rough: 0.12 };
  var GOLD = { color: 0xf2bf3e, rough: 0.3, metal: 0.6, emissive: 0x3a2600 };
  var MOUTH = { color: 0x5a1422, rough: 0.6 }, TONGUE = { color: 0xe8687a, rough: 0.5 };

  function rig() { var g = new THREE.Group(); return { g: g, P: {} }; }
  function hash(n) { var s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); }

  /* Big cartoon eyes with a frown: `s` across, set either side of x. */
  function eyes(p, x, y, z, s, o) {
    o = o || {};
    [-1, 1].forEach(function (k) {
      add(p, CS.ball(s, s * 1.12, s * 0.5, WHITE, k * x, y, z));
      add(p, CS.ball(s * 0.55, s * 0.66, s * 0.3, o.iris ? { color: o.iris, rough: 0.2 } : INK, k * (x - s * 0.12), y - s * 0.08, z + s * 0.4));
      if (o.iris) add(p, CS.ball(s * 0.3, s * 0.4, s * 0.2, INK, k * (x - s * 0.12), y - s * 0.08, z + s * 0.56));
      add(p, CS.ball(s * 0.17, s * 0.19, s * 0.1, WHITE, k * (x - s * 0.12) - s * 0.16, y + s * 0.2, z + s * 0.68));
      if (o.brow) { var b = add(p, CS.box(s * 1.7, s * 0.38, s * 0.5, o.brow, k * x, y + s * 1.12, z + s * 0.25)); b.rotation.z = k * (o.tilt == null ? 0.32 : o.tilt); }
      if (o.lash) [0, 1, 2].forEach(function (l) { var m = add(p, CS.cone(s * 0.07, s * 0.6, INK, k * (x + s * (0.45 + l * 0.28)), y + s * (1.0 - l * 0.22), z + s * 0.2, 5)); m.rotation.z = -k * (0.5 + l * 0.3); });
    });
  }
  /* An upper lip with a jaw that drops out from under it. */
  function maw(P, head, w, y, z, jawMat, o) {
    o = o || {};
    add(head, CS.ball(w * 0.92, w * 0.3, w * 0.4, MOUTH, 0, y, z - w * 0.14));
    var jaw = P.jaw = pivot(head, 0, y, z - w * 0.5);
    add(jaw, CS.ball(w, w * 0.34, w * 0.62, jawMat, 0, -w * 0.2, w * 0.42));
    add(jaw, CS.ball(w * 0.55, w * 0.1, w * 0.4, TONGUE, 0, w * 0.08, w * 0.5));
    if (o.teeth) for (var i = 0; i < 4; i++) add(jaw, CS.cone(w * 0.09, w * 0.24, { color: 0xfff6e0, rough: 0.4 }, (i - 1.5) * w * 0.4, w * 0.12, w * 0.9 - Math.abs(i - 1.5) * w * 0.14, 6));
    P.mouth = pivot(head, 0, y - w * 0.1, z + w * 0.5);
    return jaw;
  }
  function arm(P, id, body, s, x, y, z, mat, len, r, hand) {
    var a = P[id] = pivot(body, s * x, y, z);
    add(a, CS.ball(r, len * 0.36, r, mat, 0, -len * 0.3, 0));
    add(a, CS.ball(r * 0.9, len * 0.34, r * 0.9, mat, 0, -len * 0.72, 0.06));
    add(a, CS.ball(r * 1.15, r, r * 1.15, hand || mat, 0, -len, 0.12));
    return a;
  }
  function cutlery(a, which, y) {
    var f = K[which](a);
    f.position.set(0, y, 0.2); f.rotation.x = 0.9; f.scale.setScalar(0.75);
  }

  /* --------------------------------------------------------- soft faces
     Faces drawn onto a round head instead of stuck on in lumps: each piece
     is laid on the head's own curve and turned to face straight out of it,
     so it reads as painted on. `E` is the head as an ellipsoid,
     [[centre x, y, z], [radii x, y, z]], in the head's own space. Every
     feature goes in a group of its own, so CS.melt never fuses two of them. */
  var NV = new THREE.Vector3();
  function onHead(p, E, m, x, y, lift, spin) {
    var c = E[0], r = E[1], u = (x - c[0]) / r[0], w = (y - c[1]) / r[1], q = Math.sqrt(Math.max(0.03, 1 - u * u - w * w));
    var n = new THREE.Vector3(u / r[0], w / r[1], q / r[2]).normalize();
    p.add(m); m.position.set(x, y, c[2] + r[2] * q).addScaledVector(n, lift || 0);
    m.updateWorldMatrix(true, false); m.lookAt(m.getWorldPosition(NV).add(n)); if (spin) m.rotateZ(spin);
    return m;
  }
  /* A line drawn on the face, thick or thin along its length: pts are
     [x, y, radius]. The beads it is made of melt into one smooth stroke. */
  function stroke(p, E, pts, mat, lift) {
    var c = new THREE.CatmullRomCurve3(pts.map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); })), r = 1;
    pts.forEach(function (q) { r = Math.min(r, q[2]); });
    var n = Math.min(70, Math.max(4, Math.ceil(c.getLength() / (r * 0.55)))), g = add(p, new THREE.Group());
    for (var i = 0; i <= n; i++) { var v = c.getPoint(i / n); onHead(g, E, CS.ball(v.z, v.z, v.z * 0.5, mat, 0, 0, 0), v.x, v.y, lift); }
    return g;
  }
  /* Big shining eyes: a glossy dark oval, a lighter glow low in it, two
     catchlights and a little four-pointed twinkle that comes and goes. */
  function sparkleEyes(p, E, x, y, w, h, o) {
    o = o || {};
    var f = add(p, new THREE.Group()), stars = [];
    (o.side ? [o.side] : [-1, 1]).forEach(function (s) {
      var X = s * x;
      onHead(f, E, CS.ball(w, h, w * 0.3, { color: o.dark || 0x2a1a30, rough: 0.08 }, 0, 0, 0), X, y, 0.0);
      onHead(f, E, CS.ball(w * 0.6, h * 0.3, w * 0.1, { color: o.iris || 0x8a4a2a, rough: 0.1, opacity: 0.85 }, 0, 0, 0), X, y - h * 0.5, w * 0.2);
      onHead(f, E, CS.ball(w * 0.4, w * 0.44, w * 0.1, { color: 0xffffff, rough: 0.1, emissive: 0x666666 }, 0, 0, 0), X - s * w * 0.3, y + h * 0.34, w * 0.3);
      onHead(f, E, CS.ball(w * 0.17, w * 0.17, w * 0.06, { color: 0xffffff, rough: 0.1, emissive: 0x666666 }, 0, 0, 0), X + s * w * 0.36, y - h * 0.38, w * 0.3);
      var tw = onHead(f, E, new THREE.Group(), X + s * w * 0.5, y + h * 0.62, w * 0.36);
      [0, 1].forEach(function (k) { var b = add(tw, CS.ball(w * 0.035, w * 0.17, w * 0.02, { color: 0xffffff, basic: true }, 0, 0, 0)); b.rotation.z = k * Math.PI / 2; });
      stars.push(tw);
      if (o.lash) [0, 1].forEach(function (l) { var a = 0.45 + l * 0.45; stroke(f, E, [[X + s * w * Math.cos(a) * 0.95, y + h * Math.sin(a) * 0.95, w * 0.07], [X + s * w * (Math.cos(a) * 1.25 + 0.12), y + h * (Math.sin(a) * 1.25 + 0.05), w * 0.03]], { color: o.dark || 0x2a1a30, rough: 0.3 }, w * 0.1); });
    });
    return function (t) { stars.forEach(function (tw, i) { var k = Math.max(0, Math.sin(t * 2.2 + i * 1.7)); tw.scale.setScalar(0.2 + k * 0.9); tw.rotation.z = 0.78 + Math.sin(t) * 0.3; }); };
  }
  /* A soft smile that parts when there is talking or eating to be done.
     o: w (half its width), line (its colour), smile (how far it curves),
     lip (a fuller lower lip, its colour), tongue. Returns talk(jaw angle). */
  function softMouth(P, head, E, y, o) {
    var f = add(head, new THREE.Group()), w = o.w, s = o.smile == null ? w * 0.22 : o.smile, LINE = { color: o.line || 0x6a2430, rough: 0.45 };
    var hole = onHead(add(f, new THREE.Group()), E, CS.ball(w * 0.62, w * 0.5, w * 0.08, { color: 0x5a1422, rough: 0.7 }, 0, 0, 0), 0, y - s - w * 0.06, w * 0.02);
    var tongue = onHead(add(f, new THREE.Group()), E, CS.ball(w * 0.36, w * 0.2, w * 0.06, { color: o.tongue || 0xf07a8a, rough: 0.5 }, 0, 0, 0), 0, y - s - w * 0.2, w * 0.06);
    var HY = hole.scale.y, TY = tongue.scale.y, ty = tongue.position.y;
    stroke(f, E, [[-w, y + s * 0.15, w * 0.045], [-w * 0.55, y - s * 0.65, w * 0.075], [0, y - s, w * 0.085], [w * 0.55, y - s * 0.65, w * 0.075], [w, y + s * 0.15, w * 0.045]], LINE, w * 0.1);
    var lip = null, ly = 0;
    if (o.lip) { lip = onHead(add(f, new THREE.Group()), E, CS.ball(w * 0.48, w * 0.15, w * 0.07, { color: o.lip, rough: 0.3 }, 0, 0, 0), 0, y - s - w * 0.2, w * 0.03); ly = lip.position.y; }
    P.jaw = pivot(head, 0, y, E[0][2] + E[1][2] * 0.8); P.mouth = pivot(head, 0, y - s, E[0][2] + E[1][2] + 0.05);
    function talk(v) {
      var k = Math.max(0, Math.min(1, (v - 0.1) / 0.55));
      hole.visible = tongue.visible = k > 0.02;
      hole.scale.y = HY * k; tongue.scale.y = TY * k; tongue.position.y = ty - k * w * 0.1;
      if (lip) lip.position.y = ly - k * w * 0.55;
    }
    talk(0);
    return talk;
  }
  /* A cat's mouth: a small nose, a line down from it and a soft 'w' under
     that, over two round whisker pads. It opens to a small 'o' to talk. */
  function catMouth(P, head, E, y, o) {
    var f = add(head, new THREE.Group()), k = o.k || 1, LINE = { color: 0x6a3428, rough: 0.5 };
    [-1, 1].forEach(function (s) {
      var pad = onHead(add(f, new THREE.Group()), E, CS.ball(0.13 * k, 0.095 * k, 0.05 * k, o.pad, 0, 0, 0), s * 0.1 * k, y - 0.1 * k, -0.005);
      for (var d = 0; d < 3; d++) onHead(f, E, CS.ball(0.011 * k, 0.011 * k, 0.006, LINE, 0, 0, 0), s * (0.09 + d * 0.035) * k, y - (0.08 + (d % 2) * 0.03) * k, 0.04 * k);
      stroke(f, E, [[0, y - 0.075 * k, 0.012 * k], [s * 0.035 * k, y - 0.115 * k, 0.014 * k], [s * 0.085 * k, y - 0.12 * k, 0.013 * k], [s * 0.125 * k, y - 0.095 * k, 0.009 * k]], LINE, 0.045 * k);
    });
    stroke(f, E, [[0, y - 0.01 * k, 0.012 * k], [0, y - 0.078 * k, 0.012 * k]], LINE, 0.045 * k);
    var nose = add(f, new THREE.Group()), NOSE = { color: o.nose, rough: 0.35 };                                          // a soft little triangle
    onHead(nose, E, CS.ball(0.06 * k, 0.03 * k, 0.025 * k, NOSE, 0, 0, 0), 0, y + 0.022 * k, 0.03 * k); onHead(nose, E, CS.ball(0.026 * k, 0.026 * k, 0.022 * k, NOSE, 0, 0, 0), 0, y - 0.004 * k, 0.03 * k);
    var hole = onHead(add(f, new THREE.Group()), E, CS.ball(0.05 * k, 0.045 * k, 0.012, { color: 0x5a1422, rough: 0.7 }, 0, 0, 0), 0, y - 0.15 * k, 0.04 * k), HY = hole.scale.y;
    P.jaw = pivot(head, 0, y, E[0][2] + E[1][2] * 0.8); P.mouth = pivot(head, 0, y - 0.1 * k, E[0][2] + E[1][2] + 0.05);
    function talk(v) { var a = Math.max(0, Math.min(1, (v - 0.1) / 0.55)); hole.visible = a > 0.02; hole.scale.y = HY * a; }
    talk(0);
    return talk;
  }
  /* Almond eyes lined in kohl, the old way: a heavy lid brushed with lapis,
     the line drawn out past the corner into a long wing, a slit of a pupil
     like a cat's, and a fine high brow. `s` is the side, -1 or 1. */
  function kohlEye(p, E, s, x, y, o) {
    o = o || {};
    var f = add(p, new THREE.Group()), a = 0.2, ca = Math.cos(a), sa = Math.sin(a), K = { color: 0x16101a, rough: 0.3 };
    function at(ex, ey) { return [s * x + s * (ex * ca - ey * sa), y + ex * sa + ey * ca]; }
    function put(m, ex, ey, lift, spin) { var q = at(ex, ey); return onHead(add(f, new THREE.Group()), E, m, q[0], q[1], lift, s * (a + (spin || 0))); }
    function line(pts, lift) { stroke(f, E, pts.map(function (q) { var v = at(q[0], q[1]); return [v[0], v[1], q[2]]; }), K, lift); }
    put(CS.ball(0.25, 0.13, 0.02, { color: o.shadow || 0x2a6ab8, rough: 0.35, metal: 0.25 }, 0, 0, 0), 0.03, 0.09, 0.0, 0.08);         // lapis shadow
    put(CS.ball(0.1, 0.035, 0.02, { color: 0xf2c34e, rough: 0.25, metal: 0.5 }, 0, 0, 0), -0.06, 0.13, 0.012, 0.15);                   // and gold up under the brow
    put(CS.ball(0.17, 0.085, 0.03, { color: 0xfffaf0, rough: 0.3 }, 0, 0, 0), 0, 0, 0.01);
    put(CS.ball(0.075, 0.075, 0.02, { color: o.iris || 0x58b060, rough: 0.12 }, 0, 0, 0), -0.01, -0.005, 0.025);
    put(CS.ball(0.019, 0.062, 0.012, K, 0, 0, 0), -0.01, -0.005, 0.034, -a * 0.5);                                                       // a cat's pupil
    put(CS.ball(0.02, 0.02, 0.008, { color: 0xffffff, basic: true }, 0, 0, 0), -0.04, 0.025, 0.045);
    put(CS.ball(0.17, 0.05, 0.03, { color: o.lid || 0x2a5aa8, rough: 0.35, metal: 0.2 }, 0, 0, 0), 0, 0.052, 0.028);                    // the heavy lid
    line([[-0.17, 0.0, 0.009], [-0.1, 0.01, 0.014], [0.0, 0.006, 0.019], [0.1, 0.004, 0.02], [0.18, 0.02, 0.016], [0.25, 0.055, 0.01], [0.31, 0.1, 0.005]], 0.052);
    line([[-0.15, -0.035, 0.005], [-0.07, -0.072, 0.008], [0.04, -0.078, 0.009], [0.14, -0.05, 0.009], [0.2, -0.012, 0.007], [0.26, 0.03, 0.004]], 0.035);
    [[0.08, 0.035, 0.12, 0.085], [0.14, 0.03, 0.2, 0.075], [0.19, 0.045, 0.26, 0.11]].forEach(function (l) { line([[l[0], l[1], 0.008], [l[2], l[3], 0.004]], 0.05); });
    line([[-0.16, 0.2, 0.008], [-0.04, 0.245, 0.013], [0.1, 0.25, 0.012], [0.22, 0.21, 0.008], [0.28, 0.16, 0.004]], 0.02);
    put(CS.ball(0.018, 0.018, 0.01, { color: 0xf2c34e, rough: 0.2, metal: 0.6 }, 0, 0, 0), -0.19, -0.01, 0.03);                       // a speck of gold at the inner corner
  }

  /* --------------------------------------------- 1. THE HENHOUSE HERD */
  function hen(p, x, y, z, s, hex, o) {
    var m = CS.models.hen({ hex: hex, pattern: o.pat || 0 }), g = add(p, new THREE.Group());
    g.position.set(x, y, z); g.rotation.y = o.ry || 0;
    m.group.scale.setScalar(1.5 * s); g.add(m.group);
    return { g: g, m: m };
  }
  LOOKS.herd = function () {
    var R = rig(), g = R.g, P = R.P, flock = [];
    // Big Bertha: the same bird as the rest of them, and about four times the size
    var big = CS.models.hen({ hex: 0xc46a30, neck: 0xe39a52, hex3: 0x6a3418, pattern: 1, neckPattern: 1, eyes: 'cross', fine: true, comb: 0.1, wattle: 0.95, plump: 1.16, head: 1.45, up: -0.07 });
    big.group.scale.setScalar(3.9); add(g, big.group);
    ['body', 'head', 'jaw', 'mouth', 'tail'].forEach(function (k) { P[k] = big.parts[k]; });
    P.armL = big.parts.wingL; P.armR = big.parts.wingR;
    // an apron, because she runs the place
    var ap = add(P.body, new THREE.Group()); ap.position.set(0, 0.44, 0.06); ap.rotation.x = 0.12;
    add(ap, CS.shell(0.318, 0.31, 0.31, { color: 0xfff6e4, rough: 0.9, side: true }, Math.PI / 2 - 0.85, 1.7, 1.0, 1.35));
    add(ap, CS.shell(0.322, 0.314, 0.314, { color: 0xe8546a, rough: 0.9, side: true }, Math.PI / 2 - 0.87, 1.74, 2.28, 0.09));
    for (var i = 0; i < 14; i++) {
      var a = Math.PI / 2 + ((i % 5) - 2) * 0.32 + (Math.floor(i / 5) % 2) * 0.16, th = 1.25 + Math.floor(i / 5) * 0.36;
      add(ap, CS.ball(0.017, 0.017, 0.007, { color: 0xe8546a, rough: 0.8 }, -0.321 * Math.cos(a) * Math.sin(th), 0.313 * Math.cos(th), 0.313 * Math.sin(a) * Math.sin(th))).rotation.y = Math.PI / 2 - a;
    }
    // ...and the flock, round her feet and up on her back
    [[-2.1, 0, 0.5, 1.0, 0xfbf8f0, 0.2], [2.1, 0, 0.6, 0.95, 0x5a4038, -0.2, 1], [-2.6, 0, -0.8, 0.85, 0xe0a848, 0.4, 1], [2.7, 0, -0.7, 0.9, 0xe8e4dc, -0.4, 2],
     [-1.25, 0, 1.6, 0.72, 0xb8582a, 0.5, 3], [1.3, 0, 1.65, 0.68, 0xfffdf8, -0.5], [0.5, 2.5, -0.5, 0.5, 0xf0c460, 0.5], [-0.5, 2.5, -0.6, 0.52, 0x4a3a38, -0.5, 2]]
      .forEach(function (h) { flock.push(hen(g, h[0], h[1], h[2], h[3], h[4], { ry: h[5], pat: h[6] || 0 })); });
    flock.forEach(function (f, n) { f.y = f.g.position.y; f.ph = n * 1.3; });
    return { group: g, parts: P, scale: 1.1, arrive: 'drop', lightColor: 0xffd08a, lightY: 3.2,
      anim: function (B, t, dt) {
        var hot = B.state === 'roar' || B.state === 'happy' || B.state === 'eat';
        flock.forEach(function (f) {
          f.g.position.y = f.y + Math.abs(Math.sin(t * (hot ? 9 : 2.2) + f.ph)) * (hot ? 0.35 : 0.05);
          f.m.act(hot ? 'flap' : 'peck', t + f.ph * 2.7, dt);
        });
      } };
  };

  /* --------------------------------------------- 2. KING GOBSTOPPER */
  LOOKS.candy = function () {
    var R = rig(), g = R.g, P = R.P;
    var PINK = { color: 0xff5a9a, rough: 0.12 }, STRIPE = [0xff5a9a, 0xffffff, 0xffc83a, 0xffffff, 0x5ac8ff, 0xffffff, 0x8ae07a];
    var CANE = { color: 0xffffff, rough: 0.2 }, RED = { color: 0xe8304a, rough: 0.2 };
    [-1, 1].forEach(function (s) { add(g, CS.ball(0.55, 0.38, 0.7, { color: 0x7a4428, rough: 0.35 }, s * 0.7, 0.3, 0.2)); add(g, CS.ball(0.5, 0.12, 0.62, { color: 0xffe4f0, rough: 0.5 }, s * 0.7, 0.58, 0.2)); });
    var body = P.body = pivot(g, 0, 0.6, 0);
    // layers: a gobstopper, sucked down to show its colours
    for (var i = 0; i < 9; i++) add(body, CS.shell(1.62, 1.5, 1.5, { color: STRIPE[i % 7], rough: 0.12 }, 0, 6.2832, i * 0.34907, 0.35)).position.y = 1.45;
    for (var d = 0; d < 26; d++) { var a = d * 2.4, v = -0.9 + (d / 26) * 1.8, rr = Math.sqrt(1 - v * v * 0.8); add(body, CS.ball(0.1, 0.1, 0.1, { color: STRIPE[(d * 2) % 7], rough: 0.15 }, Math.sin(a) * 1.62 * rr, 1.45 + v * 1.34, Math.cos(a) * 1.5 * rr)); }
    // the royal cape of candyfloss
    [[-1.2, 2.5], [-0.7, 2.75], [0, 2.8], [0.7, 2.75], [1.2, 2.5]].forEach(function (c) { add(body, CS.ball(0.42, 0.34, 0.5, { color: 0xffc8e4, tex: 'fluff', rough: 1 }, c[0], c[1], 0.1)); });
    add(body, CS.shell(1.7, 2.0, 1.5, { color: 0xa85aff, rough: 0.8, side: true }, Math.PI, Math.PI, 0.35, 1.35)).position.set(0, 1.0, -0.2);
    ['armL', 'armR'].forEach(function (id, k) {
      var s = k ? 1 : -1, a = P[id] = pivot(body, s * 1.45, 2.1, 0.2);
      for (var c = 0; c < 6; c++) add(a, CS.cyl(0.17, 0.17, 0.24, c % 2 ? CANE : RED, 0, -0.1 - c * 0.23, 0, 12));
      var h = add(a, CS.torus(0.24, 0.16, Math.PI, RED, 0, -1.4, 0.24)); h.rotation.set(Math.PI, Math.PI / 2, 0);
      if (k) { add(a, CS.cyl(0.05, 0.05, 1.9, CANE, 0, -0.9, 0.5, 8)); add(a, CS.ball(0.5, 0.5, 0.18, { color: 0xffc83a, rough: 0.15 }, 0, 0.3, 0.5)); add(a, CS.torus(0.3, 0.06, 0, CANE, 0, 0.3, 0.66)); }
    });
    var head = P.head = pivot(body, 0, 3.15, 0.1);
    add(head, CS.ball(0.95, 0.82, 0.86, { color: 0xffb0d0, rough: 0.25 }, 0, 0.2, 0));
    eyes(head, 0.36, 0.34, 0.66, 0.24, { brow: { color: 0xa85aff, rough: 0.6 } });
    [-1, 1].forEach(function (s) { add(head, CS.ball(0.2, 0.14, 0.1, { color: 0xff7aa8, rough: 0.6 }, s * 0.62, 0.02, 0.62)); });
    // a moustache of liquorice
    [-1, 1].forEach(function (s) { var m = add(head, CS.ball(0.3, 0.1, 0.12, { color: 0x3a1a2a, rough: 0.25 }, s * 0.28, -0.04, 0.84)); m.rotation.z = -s * 0.3; add(head, CS.torus(0.1, 0.04, 4.5, { color: 0x3a1a2a, rough: 0.25 }, s * 0.6, 0.0, 0.76)); });
    maw(P, head, 0.42, -0.24, 0.7, { color: 0xffb0d0, rough: 0.25 });
    var T = { color: 0xe8a040, rough: 0.12, emissive: 0x3a1c00 };
    add(head, CS.cyl(0.6, 0.55, 0.34, T, 0, 1.0, 0, 20));
    for (var c2 = 0; c2 < 8; c2++) { var ca = c2 / 8 * 6.283; add(head, CS.cone(0.13, 0.42, T, Math.sin(ca) * 0.54, 1.34, Math.cos(ca) * 0.54, 6)); add(head, CS.ball(0.1, 0.1, 0.1, { color: STRIPE[(c2 * 2) % 7 | 0], rough: 0.1 }, Math.sin(ca) * 0.54, 1.6, Math.cos(ca) * 0.54)); }
    return { group: g, parts: P, scale: 1.05, arrive: 'drop', lightColor: 0xff9ac8, lightY: 3.4, puff: 0xffc0e0 };
  };

  /* ------------------------------------------------- 3. STELLA MARIS */
  LOOKS.starfish = function () {
    var R = rig(), g = R.g, P = R.P;
    var SK = { color: 0xff8a3a, rough: 0.5 }, DOT = { color: 0xffc47e, rough: 0.45 }, PEARL = { color: 0xfff8f0, rough: 0.08 };
    var C = 2.05, BODY = [[0, 0, 0], [1.18, 1.18, 0.95]];
    // one plump, five-pointed star: the middle, the point on top and the two
    // she stands on all melt into one soft body; every point ends in a round tip
    var body = P.body = pivot(g, 0, C, 0);
    add(body, CS.ball(1.18, 1.18, 0.86, SK, 0, 0, 0));
    function point(p, ang, len, r0, r1, x0, y0) {
      var dx = Math.cos(ang), dy = Math.sin(ang);
      for (var i = 0; i <= 8; i++) { var u = i / 8, r = r0 + (r1 - r0) * Math.pow(u, 0.8); add(p, CS.ball(r, r, r * 0.74, SK, x0 + dx * len * u, y0 + dy * len * u, 0)); }
      // a row of pale freckles down the middle of the point, like a real starfish
      for (var d = 0; d < 3; d++) { var v = 0.42 + d * 0.2, rr = r0 + (r1 - r0) * Math.pow(v, 0.8); add(p, CS.ball(0.075 - d * 0.01, 0.075 - d * 0.01, 0.03, DOT, x0 + dx * len * v, y0 + dy * len * v, rr * 0.72)); }
    }
    point(body, Math.PI / 2, 1.85, 0.92, 0.36, 0, 0.1);
    point(body, Math.PI * 1.3, 1.9, 0.92, 0.42, -0.1, -0.1);
    point(body, -Math.PI * 0.3, 1.9, 0.92, 0.42, 0.1, -0.1);
    // the other two points are her arms, and wave about as arms do
    ['armL', 'armR'].forEach(function (id, k) {
      var s = k ? 1 : -1, a = P[id] = pivot(body, s * 0.55, 0.2, 0), ang = k ? 0.32 : Math.PI - 0.32;
      point(a, ang, 1.75, 0.8, 0.36, 0, 0);
    });
    // the face sits right in the middle of her, as a starfish's should
    var head = P.head = pivot(body, 0, 0, 0);
    var twinkle = sparkleEyes(head, BODY, 0.38, 0.22, 0.23, 0.31, { dark: 0x2a1424, iris: 0x7a3a2a, lash: true });
    [-1, 1].forEach(function (s) { onHead(add(head, new THREE.Group()), BODY, CS.ball(0.19, 0.11, 0.03, { color: 0xff5a6a, rough: 0.7, opacity: 0.75 }, 0, 0, 0), s * 0.66, -0.16, 0.01); });
    var talk = softMouth(P, head, BODY, -0.24, { w: 0.2, line: 0x7a2418, smile: 0.06, tongue: 0xff7a8a });
    // a tiara of shells, set at the foot of her top point
    var tia = add(head, new THREE.Group());
    [-2, -1, 0, 1, 2].forEach(function (k) {
      var sh = onHead(add(tia, new THREE.Group()), BODY, CS.ball(0.1, 0.2 - Math.abs(k) * 0.035, 0.06, k % 2 ? { color: 0xffd6e6, rough: 0.25 } : GOLD, 0, 0, 0), k * 0.15, 0.86 - Math.abs(k) * 0.07, 0.02, -k * 0.3);
      if (!k) onHead(add(tia, new THREE.Group()), BODY, CS.ball(0.06, 0.07, 0.04, { color: 0x4ac8e8, rough: 0.1 }, 0, 0, 0), 0, 0.84, 0.08);
    });
    return { group: g, parts: P, scale: 1.08, arrive: 'rise', lightColor: 0x8af0ff, lightY: 3.4, puff: 0x9fe8f8, pose: { lz: 0.1, rz: -0.1 },
      anim: function (B, t) { talk(P.jaw.rotation.x); twinkle(t); P.head.rotation.set(0, P.head.rotation.y * 0.12, 0); } };
  };

  /* ------------------------------------------------ 4. OLD MIREBELLY */
  LOOKS.swamp = function () {
    var R = rig(), g = R.g, P = R.P;
    var SKIN = { color: 0xa8e05a, rough: 0.42 }, SKIN_D = { color: 0x86c440, rough: 0.45 }, BELLY = { color: 0xf4f6c0, rough: 0.5 }, PAD = { color: 0x6aae4a, rough: 0.5 };
    // he sits on a lily pad the size of a pond, in a ring of soft mud
    var lp = add(g, CS.cyl(2.6, 2.6, 0.12, PAD, 0, 0.08, 0, 40)); lp.scale.z = 0.86;
    add(g, CS.box(0.9, 0.14, 0.5, { color: 0x6a5232, rough: 0.6 }, 0, 0.05, 2.15)).rotation.y = 0.1;
    for (var v = 0; v < 8; v++) { var va = v / 8 * 6.283; add(g, CS.box(2.3, 0.02, 0.03, { color: 0x86c060, rough: 0.5 }, Math.cos(va) * 1.15, 0.15, Math.sin(va) * 1.0)).rotation.y = -va; }
    [[-1.9, 1.3, 0.3], [2.1, 1.0, -0.2], [1.6, -1.6, 0.6]].forEach(function (f, i) { for (var k = 0; k < 8; k++) { var fa = k * 0.785; var pe = add(g, CS.ball(0.09, 0.22, 0.05, { color: i % 2 ? 0xfff0f6 : 0xffb6d6, rough: 0.5 }, f[0] + Math.sin(fa) * 0.12, 0.3, f[1] + Math.cos(fa) * 0.12)); pe.rotation.set(Math.cos(fa) * 0.9, 0, -Math.sin(fa) * 0.9); } add(g, CS.ball(0.08, 0.08, 0.08, { color: 0xffe066, rough: 0.4 }, f[0], 0.32, f[1])); });
    var body = P.body = pivot(g, 0, 0.2, 0);
    // one round, sat-down frog: a pear of a body, a pale tummy, big back legs folded at his sides
    add(body, CS.ball(1.75, 1.45, 1.5, SKIN, 0, 1.3, -0.1)); add(body, CS.ball(1.5, 1.1, 1.3, SKIN, 0, 2.35, 0.05));
    add(body, CS.ball(1.25, 1.2, 0.8, BELLY, 0, 1.3, 0.85));
    [-1, 1].forEach(function (s) {
      add(body, CS.ball(0.95, 0.75, 1.15, SKIN, s * 1.35, 0.7, -0.15));                                  // haunch
      for (var t = 0; t < 4; t++) add(body, CS.ball(0.26, 0.12, 0.42, SKIN, s * (1.35 + (t - 1.5) * 0.3), 0.1, 1.05 + Math.abs(t - 1.5) * -0.12));      // long webbed toes
      for (var t2 = 0; t2 < 4; t2++) add(body, CS.ball(0.13, 0.11, 0.13, SKIN_D, s * (1.35 + (t2 - 1.5) * 0.32), 0.12, 1.42 - Math.abs(t2 - 1.5) * 0.12));
      // a few darker freckles over his back
      [[0.5, 2.7, -0.6], [1.0, 2.1, -0.85], [0.3, 1.6, -1.35], [1.45, 1.2, -0.85]].forEach(function (q, i) { add(body, CS.ball(0.17 - i * 0.02, 0.17 - i * 0.02, 0.07, SKIN_D, s * q[0], q[1], q[2])); });
    });
    ['armL', 'armR'].forEach(function (id, k) {
      var s = k ? 1 : -1, a = arm(P, id, body, s, 1.2, 2.2, 0.55, SKIN, 1.25, 0.3, SKIN);
      [-0.24, 0, 0.24].forEach(function (x) { add(a, CS.ball(0.12, 0.1, 0.12, SKIN_D, x, -1.32, 0.3)); });                 // round toe pads
    });
    // a wide, round head with the eyes up on top, the way frogs wear them
    var head = P.head = pivot(body, 0, 3.0, 0.3), HEAD = [[0, 0.1, 0], [1.45, 0.95, 1.15]];
    add(head, CS.ball(1.45, 0.95, 1.15, SKIN, 0, 0.1, 0));
    var DOME = [[0, 0, 0], [0.55, 0.55, 0.5]], twinkle = [];
    [-1, 1].forEach(function (s) {
      var d = add(head, new THREE.Group()); d.position.set(s * 0.68, 0.82, 0.35);
      add(d, CS.ball(0.55, 0.55, 0.5, SKIN, 0, 0, 0));
      twinkle.push(sparkleEyes(d, DOME, 0, 0.04, 0.33, 0.37, { dark: 0x1e1a2a, iris: 0x8ad86a, side: s }));
    });
    [-1, 1].forEach(function (s) { onHead(add(head, new THREE.Group()), HEAD, CS.ball(0.26, 0.15, 0.04, { color: 0xff8a9a, rough: 0.7, opacity: 0.8 }, 0, 0, 0), s * 0.95, -0.02, 0.01); });
    [-1, 1].forEach(function (s) { onHead(add(head, new THREE.Group()), HEAD, CS.ball(0.045, 0.035, 0.02, { color: 0x3a6a2a, rough: 0.5 }, 0, 0, 0), s * 0.18, 0.42, 0.01); });          // nostrils
    var talk = softMouth(P, head, HEAD, 0.05, { w: 0.72, line: 0x3a6a2a, smile: 0.13, tongue: 0xff8aa0 });
    // his lily-pad crown, with the pink water lily still on it
    add(head, CS.cyl(0.6, 0.6, 0.06, { color: 0x5a9a3a, rough: 0.5 }, 0.0, 1.02, -0.35, 16)).rotation.x = -0.15;
    for (var l = 0; l < 7; l++) { var pe = add(head, CS.ball(0.1, 0.24, 0.06, { color: 0xffb0d4, rough: 0.5 }, Math.sin(l * 0.9) * 0.18, 1.22, -0.35 + Math.cos(l * 0.9) * 0.18)); pe.rotation.set(Math.cos(l * 0.9) * 0.6, 0, -Math.sin(l * 0.9) * 0.6); }
    add(head, CS.ball(0.1, 0.1, 0.1, GOLD, 0, 1.2, -0.35));
    napkin(body, 1.0, 0.75, 0, 2.15, 1.28, -0.2);
    return { group: g, parts: P, scale: 1.04, arrive: 'rise', lightColor: 0xd8ff9a, lightY: 3.2, puff: 0xb8d890, pose: { lz: -0.2, rz: 0.2 },
      anim: function (B, t, dt, k) {
        talk(P.jaw.rotation.x); twinkle[0](t); twinkle[1](t + 1.3);
        if (Math.random() < dt * 1.2) { var p = B.g.position; k.cloud(p.x + (Math.random() - 0.5) * 3, 0.4, p.z + 1.2, 1, { color: 0xd8ecb0, size: 0.3, spread: 0.3, rise: 0.8, life: 1.2, opacity: 0.35 }); }
      } };
  };

  /* The Big Frog, after Madame Gossamer has had a word with him: the same
     frog, polished up, with a glass dome on his back to sit in, lily-pad
     wings, a ring of lights and two rockets where his back legs were. He
     faces +z; `seat` is where Biscuit's feet go. */
  CS.models.frogship = function () {
    var g = new THREE.Group(), hull = add(g, new THREE.Group()), fire = add(g, new THREE.Group()), i;
    var SKIN = { color: 0x9ad84e, rough: 0.2 }, SKIN_D = { color: 0x74b83a, rough: 0.25 }, BELLY = { color: 0xf4f6c0, rough: 0.3 }, PAD = { color: 0x4f9a44, rough: 0.3 }, COPPER = { color: 0xd88a4a, rough: 0.25, metal: 0.7 }, TRIM = { color: 0xf2bf3e, rough: 0.22, metal: 0.75, emissive: 0x3a2600 };
    var skin = add(hull, new THREE.Group());
    add(skin, CS.ball(1.25, 0.78, 1.3, SKIN, 0, 0.95, -0.1)); add(skin, CS.ball(0.98, 0.62, 0.8, SKIN, 0, 1.16, 0.82));
    [-1, 1].forEach(function (s) { add(skin, CS.ball(0.56, 0.5, 0.72, SKIN, s * 0.92, 0.66, -0.66)); add(skin, CS.ball(0.36, 0.36, 0.33, SKIN, s * 0.5, 1.68, 0.95)); });
    CS.melt(skin);
    add(hull, CS.ball(1.0, 0.6, 1.1, BELLY, 0, 0.72, 0.12));
    var HEAD = [[0, 1.16, 0.82], [0.98, 0.62, 0.8]], P = {}, tw = [];
    [-1, 1].forEach(function (s) {
      var d = add(hull, new THREE.Group()); d.position.set(s * 0.5, 1.68, 0.95);
      tw.push(sparkleEyes(d, [[0, 0, 0], [0.37, 0.37, 0.34]], 0, 0.03, 0.22, 0.25, { dark: 0x1e1a2a, iris: 0x8ad86a, side: s }));
      onHead(add(hull, new THREE.Group()), HEAD, CS.ball(0.17, 0.1, 0.03, { color: 0xff8a9a, rough: 0.6, opacity: 0.85 }, 0, 0, 0), s * 0.66, 1.16, 0.01);
      onHead(add(hull, new THREE.Group()), HEAD, CS.ball(0.03, 0.024, 0.014, { color: 0x3a6a2a, rough: 0.5 }, 0, 0, 0), s * 0.12, 1.44, 0.01);
      // a lily-pad wing, with a rib or two, set into his side
      var wing = add(hull, new THREE.Group()); wing.position.set(s * 1.5, 0.95, -0.2); wing.rotation.set(0.05, 0, s * 0.2);
      add(wing, CS.cyl(0.72, 0.74, 0.08, PAD, 0, 0, 0, 36)).scale.z = 0.86; add(wing, CS.torus(0.72, 0.035, 0, TRIM, 0, 0.02, 0)).rotation.x = Math.PI / 2;
      for (i = 0; i < 7; i++) { var a = i * 0.898; add(wing, CS.box(0.62, 0.02, 0.03, { color: 0x8ad070, rough: 0.35 }, Math.cos(a) * 0.34, 0.05, Math.sin(a) * 0.3)).rotation.y = -a; }
      // a rocket for each back leg
      var jet = add(hull, new THREE.Group()); jet.position.set(s * 0.86, 0.34, -0.95); jet.rotation.x = 0.55;
      add(jet, CS.cyl(0.24, 0.36, 0.5, COPPER, 0, 0, 0, 22)); add(jet, CS.torus(0.35, 0.05, 0, TRIM, 0, -0.24, 0)).rotation.x = Math.PI / 2; add(jet, CS.torus(0.25, 0.04, 0, TRIM, 0, 0.2, 0)).rotation.x = Math.PI / 2;
      var f = add(fire, new THREE.Group()); f.position.set(s * 0.86, 0.14, -1.07); f.rotation.x = 0.55;
      [[0.27, 1.5, 0xff7a1e], [0.17, 1.0, 0xffe07a], [0.09, 0.6, 0xffffff]].forEach(function (q) { var m = add(f, CS.cone(q[0], q[1], { color: q[2], basic: true }, 0, -q[1] / 2, 0, 14)); m.rotation.x = Math.PI; });
    });
    softMouth(P, hull, HEAD, 1.12, { w: 0.5, line: 0x3a6a2a, smile: 0.1, tongue: 0xff8aa0 });
    // front toes, tucked up like landing gear
    [-1, 1].forEach(function (s) { for (i = -1; i < 2; i++) add(hull, CS.ball(0.1, 0.08, 0.2, SKIN_D, s * 0.5 + i * 0.16, 0.22, 0.95 - Math.abs(i) * 0.05)); });
    var ring = add(hull, CS.torus(1.27, 0.06, 0, TRIM, 0, 0.92, -0.1)); ring.rotation.x = Math.PI / 2; ring.scale.y = 1.04;
    for (i = 0; i < 18; i++) { var b = i / 18 * 6.283; if (Math.cos(b) > 0.55) continue; add(hull, CS.ball(0.06, 0.06, 0.06, { color: [0xffe07a, 0xff8ad0, 0x8af0ff][i % 3], basic: true }, Math.sin(b) * 1.31, 0.92, -0.1 + Math.cos(b) * 1.36)); }
    add(hull, CS.torus(0.72, 0.07, 0, TRIM, 0, 1.72, -0.38)).rotation.x = Math.PI / 2; add(hull, CS.cyl(0.7, 0.7, 0.05, { color: 0xc8607a, rough: 0.8 }, 0, 1.72, -0.38, 30));
    // the water lily he has always worn, up on the front of the dome's collar
    for (i = 0; i < 7; i++) { var pe = add(hull, CS.ball(0.06, 0.15, 0.04, { color: 0xffb0d4, rough: 0.4 }, Math.sin(i * 0.9) * 0.11, 1.83, 0.42 + Math.cos(i * 0.9) * 0.11)); pe.rotation.set(Math.cos(i * 0.9) * 0.6, 0, -Math.sin(i * 0.9) * 0.6); }
    add(hull, CS.ball(0.07, 0.07, 0.07, GOLD, 0, 1.82, 0.42));
    CS.bake(hull); CS.bake(fire);
    var glass = add(g, CS.models.bubble(0.8)); glass.position.set(0, 2.16, -0.38); glass.scale.y = 1.08;
    fire.children.forEach(function (f) { f.traverse(function (o) { o.castShadow = false; }); });
    return { group: g, parts: P, fire: fire, glass: glass, seat: new THREE.Vector3(0, 1.75, -0.38),
      tick: function (t, on) { tw[0](t); tw[1](t + 1.3); fire.visible = on > 0.02; fire.children.forEach(function (f, k) { f.scale.set(1, Math.max(0.01, on) * (0.85 + Math.sin(t * 41 + k) * 0.16 + Math.sin(t * 67) * 0.1), 1); }); } };
  };

  /* ------------------------------------------------ COUNT PLUMWING
     A fruit bat, and mostly fluff: a head as big as the rest of him, ears
     bigger still, and two very small fangs he is very proud of. */
  LOOKS.bat = function () {
    var R = rig(), g = R.g, P = R.P;
    var FUR = { color: 0x9a5ce6, tex: 'fluff', rough: 0.92 }, FUR_L = { color: 0xe2c8ff, tex: 'fluff', rough: 0.92 }, DARK = { color: 0x6a38b4, rough: 0.75 };
    var SKIN = { color: 0x8248d2, rough: 0.6, side: true }, PINK = { color: 0xffa6cc, rough: 0.75 }, CAPE = { color: 0x35205c, rough: 0.7, side: true }, LINING = { color: 0xe0457e, rough: 0.7, side: true };
    var body = P.body = pivot(g, 0, 0.55, 0);
    add(body, CS.ball(1.12, 1.15, 1.0, FUR, 0, 1.05, 0)); add(body, CS.ball(0.95, 0.75, 0.85, FUR, 0, 0.6, 0.02)); add(body, CS.ball(0.8, 0.86, 0.5, FUR_L, 0, 0.92, 0.62));
    P.feet = [-1, 1].map(function (s) {
      var f = pivot(body, s * 0.42, 0.05, 0.25); add(f, CS.ball(0.27, 0.2, 0.36, DARK, 0, -0.05, 0.12)); [-0.13, 0, 0.13].forEach(function (x) { add(f, CS.ball(0.085, 0.085, 0.12, DARK, x, -0.1, 0.42)); });
      return f;
    });
    // the wings: a long arm, three fingers and a skin that sags between them
    P.wings = [-1, 1].map(function (s) {
      var w = pivot(body, s * 0.62, 1.75, -0.6), tips = [[s * 1.35, 1.35, 0], [s * 2.75, 0.75, -0.05], [s * 2.55, -0.55, 0], [s * 1.5, -1.25, 0.05], [s * 0.15, -1.15, 0.05]];
      K.membrane(w, [[0, 0, 0]].concat(tips), SKIN);
      strut(w, [0, 0, 0], tips[0], 0.13, 0.1, FUR); strut(w, tips[0], tips[1], 0.1, 0.035, FUR);
      [2, 3].forEach(function (k) { strut(w, [0, 0, 0.02], tips[k], 0.07, 0.03, DARK); });
      add(w, CS.ball(0.13, 0.13, 0.13, FUR, tips[0][0], tips[0][1], 0)); add(w, CS.ball(0.05, 0.05, 0.05, DARK, tips[1][0], tips[1][1], tips[1][2]));
      return w;
    });
    // the cape, with a collar he has ironed specially
    add(body, CS.shell(1.3, 1.6, 1.2, CAPE, Math.PI, Math.PI, 0.35, 1.3)).position.set(0, 0.75, -0.02);
    [-1, 1].forEach(function (s) {
      var c = add(body, CS.ball(0.42, 0.62, 0.07, CAPE, s * 0.82, 2.1, 0.02)); c.rotation.set(0.1, s * 0.75, -s * 0.5);
      var l = add(body, CS.ball(0.35, 0.54, 0.05, LINING, s * 0.79, 2.1, 0.07)); l.rotation.set(0.1, s * 0.75, -s * 0.5);
    });
    ['armL', 'armR'].forEach(function (id, k) {
      var s = k ? 1 : -1, a = arm(P, id, body, s, 0.98, 1.5, 0.35, FUR, 0.85, 0.2, FUR);
      if (k) cutlery(a, 'fork', -0.85);
      else {                                              // and a golden fruit, always
        var f = P.fruit = pivot(a, 0, -0.98, 0.48), GF = { color: 0xffc62e, rough: 0.2, metal: 0.35, emissive: 0x5a3a00 };
        add(f, CS.ball(0.33, 0.31, 0.33, GF, 0, 0, 0)); add(f, CS.ball(0.21, 0.25, 0.21, GF, 0, 0.26, 0));
        strut(f, [0, 0.46, 0], [0.05, 0.66, 0], 0.035, 0.025, { color: 0x6a4428, rough: 0.8 }); add(f, CS.ball(0.17, 0.03, 0.09, { color: 0x6ac04a, rough: 0.5 }, 0.2, 0.64, 0)).rotation.z = 0.3;
      }
    });
    var head = P.head = pivot(body, 0, 2.75, 0.12), E = [[0, 0.1, 0], [1.42, 1.18, 1.15]];
    add(head, CS.ball(1.42, 1.18, 1.15, FUR, 0, 0.1, 0));
    [[-0.2, 1.24, 0.3], [0.14, 1.32, 0.34], [0.4, 1.2, 0.24]].forEach(function (t) { add(head, CS.ball(0.17, t[2], 0.15, FUR, t[0], t[1], 0.3)).rotation.z = -t[0] * 0.9; });
    P.ears = [-1, 1].map(function (s) {
      var e = pivot(head, s * 0.82, 0.86, -0.1); e.rotation.z = -s * 0.42;
      add(e, CS.ball(0.52, 0.98, 0.22, FUR, 0, 0.62, 0)); add(e, CS.ball(0.36, 0.76, 0.1, PINK, 0, 0.6, 0.16));
      return e;
    });
    var twinkle = sparkleEyes(head, E, 0.55, 0.12, 0.27, 0.34, { dark: 0x24123c, iris: 0xc07aff, lash: false });
    [-1, 1].forEach(function (s) {
      onHead(add(head, new THREE.Group()), E, CS.ball(0.22, 0.13, 0.03, { color: 0xff8fc0, rough: 0.8 }, 0, 0, 0), s * 0.92, -0.24, 0.0);
      stroke(head, E, [[s * 0.38, 0.66, 0.03], [s * 0.55, 0.73, 0.045], [s * 0.72, 0.66, 0.03]], DARK, 0.02);
    });
    onHead(add(head, new THREE.Group()), E, CS.ball(0.12, 0.08, 0.07, { color: 0xff7fae, rough: 0.35 }, 0, 0, 0), 0, -0.1, 0.03);
    var talk = softMouth(P, head, E, -0.34, { w: 0.3, line: 0x4a1f6a, smile: 0.09 });
    [-1, 1].forEach(function (s) { var f = onHead(add(head, new THREE.Group()), E, CS.cone(0.055, 0.17, { color: 0xffffff, rough: 0.3 }, 0, 0, 0, 10), s * 0.17, -0.5, 0.03); f.rotateX(Math.PI); });
    napkin(body, 0.8, 0.6, 0, 1.72, 0.98, -0.2);
    P.eyes = pivot(head, 0, -0.35, 1.25);
    return { group: g, parts: P, scale: 1.0, arrive: 'fly', float: true, lightColor: 0xd0a0ff, lightY: 3.6, puff: 0xe0c8ff,
      anim: function (B, t, dt, k) {
        talk(P.jaw.rotation.x); twinkle(t);
        var fast = B.state === 'arrive' || B.state === 'happy' || B.state === 'roar', f = Math.sin(t * (fast ? 13 : 4.2)) * (fast ? 0.55 : 0.3);
        P.wings.forEach(function (w, i) { var s = i ? 1 : -1; w.rotation.y = s * (0.25 + f); w.rotation.z = s * (0.08 + f * 0.25); });
        P.ears.forEach(function (e, i) { var s = i ? 1 : -1, tw = Math.max(0, Math.sin(t * 1.3 + i * 2.1) - 0.86) * 5; e.rotation.z = -s * (0.42 + (B.state === 'sulk' ? 0.55 : 0) + Math.sin(t * 24) * 0.1 * tw); });
        P.feet.forEach(function (o, i) { o.rotation.x = 0.25 + Math.sin(t * 2.4 + i * 2.6) * 0.3; });
        if (B.state !== 'sulk' && Math.random() < dt * 3) { var w = k.worldOf(P.fruit); if (w) CS.fx.spawn(w.x + (Math.random() - 0.5) * 0.7, w.y + Math.random() * 0.4, w.z + 0.3, { color: 0xffe08a, life: 0.9, vy: 0.5, size: 0.09, g: -0.3 }); }
      } };
  };

  /* -------------------------------------------------- 6. MAYOR CLUBB */
  LOOKS.mayor = function () {
    var R = rig(), g = R.g, P = R.P;
    var BUN = { color: 0xffffff, tex: 'bun', emissive: 0x1a0c00, rough: 0.45 }, CRUMB = { color: 0xf2d09a, rough: 0.8 };
    var LET = { color: 0x6fbf3a, rough: 0.6 }, TOM = { color: 0xd8402e, rough: 0.35 }, CHK = { color: 0xd98a2c, tex: 'breading', rough: 0.7 }, SUIT = { color: 0x2a2a38, rough: 0.5 };
    [-1, 1].forEach(function (s) { add(g, CS.cyl(0.2, 0.2, 0.7, SUIT, s * 0.55, 0.42, 0, 12)); add(g, CS.ball(0.32, 0.2, 0.46, { color: 0x14141c, rough: 0.15 }, s * 0.55, 0.14, 0.14)); add(g, CS.ball(0.25, 0.1, 0.3, WHITE, s * 0.55, 0.32, 0.06)); });
    var body = P.body = pivot(g, 0, 0.75, 0);
    add(body, CS.cyl(1.5, 1.35, 0.5, BUN, 0, 0.25, 0, 28)); add(body, CS.cyl(1.5, 1.5, 0.06, CRUMB, 0, 0.52, 0, 28));
    function leaf(y, r) { for (var i = 0; i < 12; i++) { var a = i / 12 * 6.283; add(body, CS.ball(0.42, 0.1, 0.36, i % 2 ? LET : { color: 0x86d04a, rough: 0.6 }, Math.sin(a) * r, y + (i % 2) * 0.05, Math.cos(a) * r)); } }
    function nugget(y) { add(body, CS.ball(1.5, 0.3, 1.48, CHK, 0, y, 0)); for (var i = 0; i < 12; i++) { var a = i * 0.524 + 0.2; add(body, CS.ball(0.3, 0.2, 0.3, CHK, Math.sin(a) * 1.35, y - 0.04 + hash(i) * 0.12, Math.cos(a) * 1.35)); } }
    nugget(0.78); leaf(1.04, 1.28); [0, 1, 2].forEach(function (k) { add(body, CS.cyl(0.72, 0.72, 0.12, TOM, Math.sin(k * 2.1) * 0.7, 1.18, Math.cos(k * 2.1) * 0.7, 18)); });
    add(body, CS.cyl(1.48, 1.48, 0.36, BUN, 0, 1.46, 0, 28));
    nugget(1.86); leaf(2.1, 1.26); add(body, CS.box(2.2, 0.08, 2.2, { color: 0xffc23a, rough: 0.4 }, 0, 2.22, 0)).rotation.y = 0.5;
    // bow tie and the chain of office
    [-1, 1].forEach(function (s) { var b = add(body, CS.cone(0.24, 0.44, { color: 0xc8302e, rough: 0.5 }, s * 0.24, 1.48, 1.52, 4)); b.rotation.z = s * Math.PI / 2; b.scale.z = 0.4; }); add(body, CS.ball(0.12, 0.12, 0.1, { color: 0x8a1a1a }, 0, 1.48, 1.56));
    for (var c = 0; c < 11; c++) { var ca = -1 + c * 0.2; add(body, CS.ball(0.1, 0.1, 0.07, GOLD, Math.sin(ca) * 1.2, 1.2 - Math.cos(ca) * 0.5, Math.cos(ca) * 0.9 + 0.75)); } add(body, CS.cyl(0.26, 0.26, 0.08, GOLD, 0, 0.5, 1.6, 18)).rotation.x = Math.PI / 2;
    ['armL', 'armR'].forEach(function (id, k) { var s = k ? 1 : -1, a = arm(P, id, body, s, 1.5, 1.7, 0.2, SUIT, 1.35, 0.17, WHITE); if (k) { add(a, CS.cyl(0.06, 0.06, 2.6, { color: 0x3a2418, rough: 0.2 }, 0, -1.2, 0.3, 10)); add(a, CS.ball(0.16, 0.16, 0.16, GOLD, 0, 0.12, 0.3)); } });
    var head = P.head = pivot(body, 0, 2.3, 0);
    add(head, CS.shell(1.6, 1.25, 1.55, BUN, 0, Math.PI * 2, 0, Math.PI / 2)).position.y = 0.05; add(head, CS.cyl(1.56, 1.56, 0.08, CRUMB, 0, 0.05, 0, 28));
    for (var se = 0; se < 22; se++) { var sa = se * 2.4, sr = 0.45 + se * 0.035; add(head, CS.ball(0.07, 0.035, 0.05, { color: 0xfff2d0, rough: 0.5 }, Math.sin(sa) * sr, 0.1 + 1.2 * Math.sqrt(Math.max(0, 1 - sr * sr / 2.4)), Math.cos(sa) * sr - 0.1)).rotation.y = sa; }
    eyes(head, 0.42, 0.5, 1.2, 0.24, { brow: { color: 0x8a4a1c, rough: 0.7 } });
    add(head, CS.torus(0.32, 0.04, 0, GOLD, 0.42, 0.48, 1.42)); strut(head, [0.7, 0.4, 1.4], [1.15, -0.5, 1.2], 0.015, 0.015, GOLD);
    [-1, 1].forEach(function (s) { var m = add(head, CS.ball(0.38, 0.13, 0.16, WHITE, s * 0.32, 0.12, 1.5)); m.rotation.z = -s * 0.22; });
    var jaw = P.jaw = pivot(head, 0, 0.0, 0.7); add(jaw, CS.ball(0.5, 0.14, 0.5, MOUTH, 0, -0.08, 0.5)); add(jaw, CS.ball(0.3, 0.07, 0.3, TONGUE, 0, -0.01, 0.66));
    P.mouth = pivot(head, 0, 0, 1.5);
    add(head, CS.cyl(0.62, 0.58, 0.95, SUIT, 0, 1.7, -0.05, 24)); add(head, CS.cyl(0.98, 0.98, 0.08, SUIT, 0, 1.24, -0.05, 28)); add(head, CS.cyl(0.6, 0.6, 0.16, { color: 0xf0b03a, rough: 0.5 }, 0, 1.38, -0.05, 24)); strut(head, [0, 1.6, 0], [0, 2.4, 0], 0.02, 0.02, { color: 0xe8c890 }); add(head, CS.ball(0.14, 0.18, 0.14, { color: 0x7a9a3a, rough: 0.3 }, 0, 2.42, 0));
    return { group: g, parts: P, scale: 1.08, arrive: 'drop', lightColor: 0xffc46a, lightY: 3.4, puff: 0xffe0a0 };
  };

  /* A band of a headcloth: one long curve over the crown, behind the ears and
     out over the shoulders, open in front for the face. t0, t1: how far down. */
  function drape(t0, t1) {
    var A = 44, P = [], U = [], I = [];
    for (var j = 0; j <= 4; j++) for (var i = 0; i <= A; i++) {
      var t = t0 + (t1 - t0) * j / 4, gap = 0.62 + 0.18 * Math.sin(t * 3.1), a = 3.14159 + (i / A - 0.5) * 2 * (3.14159 - gap * Math.min(1, Math.max(0, t - 0.12) * 7));
      var r = 1.02 * Math.sqrt(1 - Math.pow(1 - Math.min(1, t * 2.6), 2)) + 0.34 * Math.pow(t, 1.4) + Math.sin(a * 9) * 0.018 * t, y = 1.06 - 2.25 * Math.pow(t, 1.25);
      P.push(Math.sin(a) * r, y, Math.cos(a) * r * 0.88 - 0.04); U.push(i / A, t);
      if (i < A && j < 4) { var q = j * (A + 1) + i; I.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.userData.baked = true;
    return g;
  }
  /* A horn, or anything else that tapers along a bend: melts into one. */
  function horn(p, pts, r0, r1, m) {
    var c = new THREE.CatmullRomCurve3(pts.map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); })), n = 16;
    for (var i = 0; i <= n; i++) { var v = c.getPoint(i / n), r = r0 + (r1 - r0) * i / n; add(p, CS.ball(r, r, r, m, v.x, v.y, v.z)); }
  }

  /* ---------------------------------------------- 7. QUEEN NEFERTITBIT */
  LOOKS.sphinx = function () {
    var R = rig(), g = R.g, P = R.P;
    var SAND = { color: 0xe0b06a, tex: 'grain', rough: 0.8 }, SAND_D = { color: 0xc08c48, tex: 'grain', rough: 0.85 }, LAP = { color: 0x2a5ac0, rough: 0.35 }, TEAL = { color: 0x2aa8a0, rough: 0.35 };
    add(g, CS.cyl(2.15, 2.35, 0.5, SAND_D, 0, 0.25, 0, 40)).scale.z = 0.84; add(g, CS.cyl(1.95, 2.0, 0.2, GOLD, 0, 0.58, 0, 40)).scale.z = 0.84;
    add(g, CS.ball(1.35, 1.1, 1.5, SAND, 0, 1.45, -0.5)); [-1, 1].forEach(function (s) { add(g, CS.ball(0.6, 0.62, 0.85, SAND, s * 1.15, 1.1, -0.6)); });
    var tail = P.tail = pivot(g, 1.2, 1.1, -1.4); horn(tail, [0, 1, 2, 3, 4, 5].map(function (t) { return [0.3 + Math.sin(t * 0.55) * 0.5, t * 0.3, -0.2]; }), 0.17, 0.11, SAND); add(tail, CS.ball(0.17, 0.26, 0.17, LAP, 0.48, 1.7, -0.2));
    var body = P.body = pivot(g, 0, 0.7, 0.2);
    add(body, CS.ball(1.05, 1.35, 0.95, SAND, 0, 1.3, 0.1));
    // the great collar
    [[1.12, LAP, 2.12], [1.0, GOLD, 2.22], [0.88, TEAL, 2.32], [0.76, GOLD, 2.42]].forEach(function (c) { add(body, CS.ball(c[0], 0.14, c[0] * 0.92, c[1], 0, c[2], 0.12)); });
    ['armL', 'armR'].forEach(function (id, k) { var s = k ? 1 : -1, a = arm(P, id, body, s, 0.92, 1.7, 0.45, SAND, 1.55, 0.34, SAND); add(a, CS.cyl(0.37, 0.37, 0.16, GOLD, 0, -0.95, 0.04, 16)); add(a, CS.cyl(0.36, 0.36, 0.1, LAP, 0, -1.1, 0.05, 16)); [-0.16, 0, 0.16].forEach(function (x) { add(a, CS.ball(0.11, 0.1, 0.16, SAND_D, x, -1.6, 0.42)); }); });
    var head = P.head = pivot(body, 0, 3.05, 0.2);
    add(head, CS.ball(0.8, 0.84, 0.74, { color: 0xecc080, rough: 0.6 }, 0, 0.12, 0.06));
    // the striped headcloth
    for (var i = 0; i < 12; i++) add(head, new THREE.Mesh(drape(i / 12, (i + 1) / 12), CS.mat({ color: (i % 2 ? LAP : GOLD).color, rough: 0.4, metal: i % 2 ? 0 : 0.3, side: true })));
    add(head, CS.cyl(0.86, 0.86, 0.18, GOLD, 0, 0.72, 0.02, 24)); strut(head, [0, 0.74, 0.84], [0, 1.2, 0.95], 0.09, 0.06, GOLD); add(head, CS.ball(0.16, 0.2, 0.1, TEAL, 0, 1.24, 0.95));
    // a queen's face: almond eyes lined in kohl, and a cat's mouth
    var EGG = [[0, 0.12, 0.06], [0.8, 0.84, 0.74]];
    [-1, 1].forEach(function (s) { kohlEye(head, EGG, s, 0.3, 0.3); add(head, CS.cone(0.22, 0.4, { color: 0xecc080, rough: 0.7 }, s * 0.55, 1.1, -0.1, 4)); });
    var talk = catMouth(P, head, EGG, 0.0, { nose: 0xd8807a });
    napkin(body, 0.85, 0.65, 0, 2.1, 1.05, -0.2);
    return { group: g, parts: P, scale: 1.08, arrive: 'drop', lightColor: 0xffe08a, lightY: 3.6, puff: 0xf0d090, anim: function (B, t) { talk(P.jaw.rotation.x); P.tail.rotation.z = Math.sin(t * 1.2) * 0.18; P.tail.rotation.y = Math.sin(t * 0.8) * 0.3; } };
  };

  /* ------------------------------------------------ 8. SIR SCOOPS-A-LOT */
  LOOKS.cone = function () {
    var R = rig(), g = R.g, P = R.P;
    var WAF = { color: 0xe0a050, rough: 0.7 }, WAF_D = { color: 0xb87830, rough: 0.75 }, ICE = { color: 0xd8f0fc, rough: 0.15 }, STEEL = { color: 0xb8d4e8, rough: 0.25, metal: 0.5 };
    [-1, 1].forEach(function (s) { add(g, CS.ball(0.45, 0.3, 0.62, STEEL, s * 0.6, 0.24, 0.15)); add(g, CS.cyl(0.18, 0.2, 0.7, WAF_D, s * 0.5, 0.6, 0, 10)); });
    var body = P.body = pivot(g, 0, 0.75, 0);
    var co = add(body, CS.cone(1.3, 2.5, WAF, 0, 1.0, 0, 28)); co.rotation.x = Math.PI;
    for (var i = 0; i < 9; i++) { var a = i / 9 * 6.283; [0.42, -0.42].forEach(function (k) { strut(body, [Math.sin(a) * 1.28, 2.2, Math.cos(a) * 1.28], [Math.sin(a + k) * 0.5, 0.75, Math.cos(a + k) * 0.5], 0.045, 0.035, WAF_D); }); }
    add(body, CS.cyl(1.38, 1.3, 0.3, WAF_D, 0, 2.25, 0, 28));
    function scoop(p, r, y, hex, n) { var M = { color: hex, rough: 0.45 }; add(p, CS.ball(r, r * 0.86, r, M, 0, y, 0)); for (var i = 0; i < n; i++) { var a = i / n * 6.283 + y; add(p, CS.ball(r * 0.26, r * (0.2 + hash(i + y) * 0.22), r * 0.24, M, Math.sin(a) * r * 0.88, y - r * 0.46, Math.cos(a) * r * 0.88)); } }
    scoop(body, 1.42, 2.95, 0x9ae0c8, 12); for (var c = 0; c < 12; c++) { var ca = c * 2.4; add(body, CS.box(0.14, 0.1, 0.12, { color: 0x5a3220, rough: 0.4 }, Math.sin(ca) * 1.22, 3.1 + hash(c) * 0.5, Math.cos(ca) * 1.2)).rotation.y = ca; }
    ['armL', 'armR'].forEach(function (id, k) {
      var s = k ? 1 : -1, a = arm(P, id, body, s, 1.4, 2.75, 0.25, STEEL, 1.4, 0.2, ICE); add(a, CS.ball(0.36, 0.28, 0.36, STEEL, 0, 0, 0));
      if (k) { var l = add(a, CS.cone(0.16, 2.6, ICE, 0, -0.9, 0.95, 8)); l.rotation.x = Math.PI / 2 - 0.3; }
      else { add(a, CS.cyl(0.72, 0.72, 0.12, { color: 0xf2d09a, rough: 0.6 }, 0, -1.2, 0.36, 24)).rotation.x = Math.PI / 2; add(a, CS.torus(0.72, 0.08, 0, STEEL, 0, -1.2, 0.38)); add(a, CS.ball(0.2, 0.2, 0.1, { color: 0xe8203a, rough: 0.15 }, 0, -1.2, 0.46)); }
    });
    var head = P.head = pivot(body, 0, 4.0, 0);
    scoop(head, 1.14, 0.15, 0xffb8d0, 10); eyes(head, 0.4, 0.28, 1.04, 0.25, { brow: STEEL }); [-1, 1].forEach(function (s) { add(head, CS.ball(0.17, 0.11, 0.07, { color: 0xff7aa0, rough: 0.7 }, s * 0.76, 0.02, 0.96)); });
    P.jaw = pivot(head, 0, -0.18, 0.9); P.mouth = pivot(head, 0, -0.25, 1.2);           // no mouth: he is a knight, and knights do not chatter
    scoop(head, 0.84, 1.12, 0xfff4dc, 9); for (var sp = 0; sp < 16; sp++) { var sa = sp * 2.4; add(head, CS.box(0.16, 0.05, 0.05, { color: [0xff5a8a, 0x5ac8ff, 0xffd03a, 0x7ad86a][sp % 4], rough: 0.4 }, Math.sin(sa) * 0.62, 1.5 - (sp % 5) * 0.07, Math.cos(sa) * 0.62)).rotation.set(0, sa, 0.5); }
    add(head, CS.ball(0.32, 0.31, 0.32, { color: 0xe8183a, rough: 0.08 }, 0, 1.98, 0)); var stem = add(head, CS.cyl(0.03, 0.03, 0.5, { color: 0x5a8a34 }, 0.1, 2.4, 0, 6)); stem.rotation.z = -0.4;
    var waf = add(head, CS.box(0.12, 1.0, 0.5, WAF, -0.75, 1.6, -0.2)); waf.rotation.z = 0.5;
    return { group: g, parts: P, scale: 0.95, arrive: 'drop', lightColor: 0xb0e8ff, lightY: 3.8, puff: 0xe8f8ff,
      anim: function (B, t, dt, k) { if (Math.random() < dt * 2) { var p = B.g.position; k.cloud(p.x + (Math.random() - 0.5) * 2, 2.6, p.z + 0.9, 1, { color: 0xe8f8ff, size: 0.4, spread: 0.4, rise: -0.5, life: 1.6, opacity: 0.35 }); } } };
  };

  /* --------------------------------------------------- 9. BILLY VOLTAGE */
  LOOKS.goat = function () {
    var R = rig(), g = R.g, P = R.P;
    var FUR = { color: 0xe8e4f4, tex: 'fluff', rough: 0.95 }, FUR_D = { color: 0xb8b0d8, tex: 'fluff', rough: 0.95 }, HORN = { color: 0x5a5478, rough: 0.35 }, HOOF = { color: 0x34304a, rough: 0.4 };
    var Z = P.zap = glow(0xfff06a);
    function bolt(p, x, y, z, s, rz) { var b = add(p, new THREE.Group()); b.position.set(x, y, z); b.scale.setScalar(s); b.rotation.z = rz || 0; [[0.28, 0.85, -0.12, 0.02, 0.02, 0.12], [-0.12, 0.02, 0.2, 0.07, 0.12, 0.11], [0.2, 0.07, -0.3, -0.9, 0.11, 0.01]].forEach(function (q) { var dx = q[2] - q[0], dy = q[3] - q[1], m = add(b, CS.cyl(q[5], q[4], Math.sqrt(dx * dx + dy * dy) + 0.05, Z, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 0, 14)); m.rotation.z = Math.atan2(-dx, dy); m.scale.z = 0.6; }); return b; }
    [-1, 1].forEach(function (s) { add(g, CS.ball(0.5, 0.75, 0.55, FUR, s * 0.68, 1.0, -0.05)); add(g, CS.cyl(0.2, 0.22, 0.6, FUR_D, s * 0.72, 0.45, 0.05, 12)); add(g, CS.ball(0.32, 0.2, 0.42, HOOF, s * 0.72, 0.16, 0.14)); });
    var body = P.body = pivot(g, 0, 1.1, 0);
    add(body, CS.ball(1.3, 1.35, 1.12, FUR, 0, 1.1, 0)); for (var i = 0; i < 16; i++) { var a = i * 2.4; add(body, CS.ball(0.4, 0.34, 0.36, FUR, Math.sin(a) * 1.08, 0.5 + (i % 5) * 0.4, Math.cos(a) * 0.9 - 0.15)); }
    bolt(body, 0, 1.15, 1.22, 1.15);
    // copper coils round the middle: he ate them, they stayed
    [0.1, 0.28, 0.46].forEach(function (y) { add(body, CS.torus(1.28, 0.07, 0, { color: 0xc87a4a, rough: 0.25, metal: 0.7 }, 0, y + 0.1, 0)).rotation.x = Math.PI / 2; });
    ['armL', 'armR'].forEach(function (id, k) { var s = k ? 1 : -1, a = arm(P, id, body, s, 1.2, 1.9, 0.2, FUR, 1.45, 0.3, HOOF); add(a, CS.cyl(0.33, 0.33, 0.14, { color: 0x5a48c0, rough: 0.5 }, 0, -1.05, 0.06, 16)); cutlery(a, k ? 'fork' : 'knife', -1.45); });
    add(body, CS.ball(0.78, 0.7, 0.7, FUR, 0, 2.35, 0.12));
    var head = P.head = pivot(body, 0, 3.0, 0.35);
    add(head, CS.ball(0.78, 0.74, 0.72, FUR, 0, 0.1, 0)); add(head, CS.ball(0.46, 0.38, 0.5, { color: 0xd8c8d8, rough: 0.8 }, 0, -0.16, 0.62)); [-1, 1].forEach(function (s) { add(head, CS.ball(0.06, 0.05, 0.04, INK, s * 0.15, -0.02, 1.08)); });
    P.eyeMat = glow(0xffe84a);
    [-1, 1].forEach(function (s) {
      var e = add(head, new THREE.Mesh(CS.ball(1, 1, 1).geometry, P.eyeMat)); e.position.set(s * 0.34, 0.26, 0.58); e.scale.set(0.19, 0.2, 0.1); add(head, CS.box(0.2, 0.06, 0.05, INK, s * 0.33, 0.25, 0.68)); var b = add(head, CS.box(0.42, 0.13, 0.2, FUR_D, s * 0.34, 0.5, 0.6)); b.rotation.z = s * 0.4;
      var ear = add(head, CS.ball(0.4, 0.14, 0.2, FUR_D, s * 0.95, 0.1, -0.05)); ear.rotation.z = -s * 0.3;
      // horns, swept back, ringed, crackling at the tips
      var pts = [[0.34, 0.65, 0.05], [0.6, 1.15, -0.1], [0.95, 1.5, -0.35], [1.4, 1.6, -0.55], [1.75, 1.4, -0.6]]; horn(head, pts.map(function (q) { return [s * q[0], q[1], q[2]]; }), 0.25, 0.075, HORN);
      var tip = add(head, new THREE.Mesh(CS.ball(1, 1, 1).geometry, Z)); tip.position.set(s * 1.78, 1.36, -0.6); tip.scale.setScalar(0.15);
    });
    [[-0.2, 0.8, 0.3], [0, 0.95, 0.15], [0.22, 0.82, 0.25]].forEach(function (c) { var m = add(head, CS.cone(0.16, 0.6, FUR, c[0], c[1], c[2], 6)); m.rotation.z = -c[0] * 1.6; });
    maw(P, head, 0.32, -0.36, 0.78, { color: 0xd8c8d8, rough: 0.8 }); add(P.jaw, CS.cone(0.2, 0.75, FUR, 0, -0.45, 0.3, 8)).rotation.x = Math.PI;
    P.sparks = add(g, new THREE.Group()); [[-1.9, 3.6, 0.4], [1.95, 3.2, 0.5], [-1.5, 5.6, 0], [1.6, 5.5, 0]].forEach(function (s, n) { bolt(P.sparks, s[0], s[1], s[2], 0.8, n * 0.7).userData.n = n; });
    return { group: g, parts: P, scale: 1.02, arrive: 'drop', lightColor: 0xfff08a, lightY: 3.8, eyeHex: 0xffe84a, puff: 0xfff6b0,
      anim: function (B, t) { var hot = B.state === 'roar' || B.state === 'happy'; P.sparks.children.forEach(function (b) { b.visible = Math.sin(t * (hot ? 30 : 13) + (b.userData.n || 0) * 2.1) > (hot ? -0.2 : 0.72); }); Z.color.copy(CS.linear(0xfff06a)).multiplyScalar(0.8 + Math.sin(t * 21) * 0.2); } };
  };

  /* -------------------------------------------- 11. MADAME GOSSAMER */
  LOOKS.fairy = function () {
    var R = rig(), g = R.g, P = R.P;
    var SKIN = { color: 0xffd8c0, rough: 0.6 }, GOWN = { color: 0xd88af0, rough: 0.45 }, GOWN_L = { color: 0xf4c0ff, rough: 0.45 }, HAIR = { color: 0xe8f0ff, tex: 'fluff', rough: 0.9 }, WING = { color: 0xc8f0ff, rough: 0.1, opacity: 0.55 };
    var body = P.body = pivot(g, 0, 0.4, 0);
    // a gown like an upturned peony
    [[1.75, 0.5, 0.35], [1.6, 0.5, 0.75], [1.4, 0.5, 1.15], [1.15, 0.5, 1.55]].forEach(function (t, i) { for (var k = 0; k < 12; k++) { var a = k / 12 * 6.283 + i * 0.26; add(body, CS.ball(0.5, 0.42, 0.34, i % 2 ? GOWN_L : GOWN, Math.sin(a) * t[0] * 0.78, t[2], Math.cos(a) * t[0] * 0.72)); } });
    add(body, CS.ball(1.3, 1.1, 1.2, GOWN, 0, 1.1, 0)); add(body, CS.ball(0.95, 0.85, 0.82, GOWN, 0, 2.15, 0.02)); add(body, CS.torus(0.85, 0.12, 0, GOLD, 0, 1.78, 0)).rotation.x = Math.PI / 2; add(body, CS.ball(0.18, 0.2, 0.1, { color: 0xff7ac0, rough: 0.1 }, 0, 1.78, 0.92));
    add(body, CS.ball(0.82, 0.34, 0.6, HAIR, 0, 2.72, 0.05));        // a fluffy stole
    ['wingL', 'wingR'].forEach(function (id, k) { var s = k ? 1 : -1, w = P[id] = pivot(body, s * 0.35, 2.3, -0.65); add(w, CS.ball(0.95, 1.5, 0.05, WING, s * 1.25, 0.95, 0)).rotation.z = -s * 0.75; add(w, CS.ball(0.65, 1.0, 0.05, WING, s * 1.0, -0.65, 0)).rotation.z = -s * 2.1; add(w, CS.ball(0.35, 0.7, 0.06, { color: 0xffc8f4, rough: 0.1, opacity: 0.6 }, s * 1.3, 1.0, 0.03)).rotation.z = -s * 0.75; });
    ['armL', 'armR'].forEach(function (id, k) {
      var s = k ? 1 : -1, a = arm(P, id, body, s, 0.92, 2.5, 0.15, SKIN, 1.35, 0.19, SKIN); add(a, CS.ball(0.42, 0.36, 0.42, GOWN_L, 0, 0, 0));
      if (k) { strut(a, [0, -1.3, 0.15], [0.1, -0.4, 1.7], 0.05, 0.04, { color: 0xfffaf0, rough: 0.3 }); var st = P.star = pivot(a, 0.11, -0.28, 1.85); for (var i = 0; i < 5; i++) { var c = add(st, CS.cone(0.17, 0.42, GOLD, Math.sin(i * 1.257) * 0.24, Math.cos(i * 1.257) * 0.24, 0, 4)); c.rotation.z = -i * 1.257; } add(st, new THREE.Mesh(CS.ball(0.22, 0.22, 0.14).geometry, glow(0xfff6b0))).scale.set(0.2, 0.2, 0.14); }
    });
    var head = P.head = pivot(body, 0, 3.35, 0.15);
    add(head, CS.ball(0.82, 0.78, 0.74, SKIN, 0, 0.1, 0));
    [[0, 0.9, -0.15, 0.62], [0.5, 0.65, -0.1, 0.46], [-0.5, 0.65, -0.1, 0.46], [0.78, 0.2, -0.12, 0.38], [-0.78, 0.2, -0.12, 0.38], [0, 1.45, -0.15, 0.42], [0, 0.35, -0.5, 0.75]].forEach(function (h) { add(head, CS.ball(h[3], h[3] * 0.9, h[3], HAIR, h[0], h[1], h[2])); });
    eyes(head, 0.3, 0.18, 0.62, 0.18, { iris: 0x8a5ad8, lash: true }); [-1, 1].forEach(function (s) { add(head, CS.torus(0.27, 0.03, 0, GOLD, s * 0.3, 0.17, 0.76)); add(head, CS.ball(0.17, 0.12, 0.08, { color: 0xff9ab0, rough: 0.8 }, s * 0.55, -0.08, 0.58)); var ear = add(head, CS.cone(0.12, 0.4, SKIN, s * 0.92, 0.2, 0.05, 6)); ear.rotation.z = -s * 1.1; });
    add(head, CS.ball(0.13, 0.12, 0.13, { color: 0xffb8a8, rough: 0.6 }, 0, -0.02, 0.78));
    var talk = softMouth(P, head, [[0, 0.1, 0], [0.82, 0.78, 0.74]], -0.29, { w: 0.2, lips: 0xe0608e, smile: 0.035 });
    add(head, CS.torus(0.42, 0.06, 0, GOLD, 0, 1.28, -0.1)).rotation.x = Math.PI / 2; [-0.26, 0, 0.26].forEach(function (x) { add(head, CS.cone(0.08, x ? 0.28 : 0.42, GOLD, x, 1.48, 0.25, 5)); });
    napkin(body, 0.7, 0.5, 0, 2.6, 0.72, -0.35);
    return { group: g, parts: P, scale: 1.12, arrive: 'fly', float: true, lightColor: 0xffc0ff, lightY: 3.8, puff: 0xffd8ff,
      anim: function (B, t, dt, k) { talk(P.jaw.rotation.x); var f = Math.sin(t * (B.state === 'arrive' ? 26 : 11)) * 0.28; P.wingL.rotation.y = 0.35 + f; P.wingR.rotation.y = -0.35 - f; P.star.rotation.z = t * 1.4; if (Math.random() < dt * 7) { var w = k.worldOf(P.star); CS.fx.spawn(w.x, w.y, w.z, { color: CS.pick([0xfff0a0, 0xffc0f4, 0xc0f0ff]), life: 1.2, vy: 0.4, g: -0.5 }); } } };
  };

  /* ------------------------------------------------ 12. EMPEROR ZORP */
  LOOKS.alien = function () {
    var R = rig(), g = R.g, P = R.P;
    var SK = { color: 0x5ad88a, rough: 0.25 }, SK_D = { color: 0x38a868, rough: 0.3 }, ROBE = { color: 0x5a2ab8, rough: 0.5 }, ROBE_D = { color: 0x3a1880, rough: 0.55 }, CHROME = { color: 0xc8c4e8, rough: 0.2, metal: 0.6 };
    // tentacles for feet, under a flying saucer of a collar
    P.tents = []; for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283, t = pivot(g, Math.sin(a) * 0.95, 1.0, Math.cos(a) * 0.85); t.rotation.y = a; for (var k = 0; k < 5; k++) { add(t, CS.ball(0.34 - k * 0.05, 0.26, 0.36 - k * 0.04, SK, 0, -0.15 - k * 0.17, 0.12 + k * 0.28)); } P.tents.push(t); }
    var body = P.body = pivot(g, 0, 0.8, 0);
    add(body, CS.ball(1.4, 1.25, 1.25, ROBE, 0, 1.05, 0)); add(body, CS.ball(1.0, 0.95, 0.55, SK, 0, 1.0, 0.88)); for (var b = 0; b < 4; b++) add(body, CS.ball(0.62 - b * 0.08, 0.07, 0.12, SK_D, 0, 0.5 + b * 0.32, 1.42 - Math.abs(b - 1.5) * 0.07));
    for (var s1 = 0; s1 < 20; s1++) { var sa = 1.0 + s1 * 0.22; add(body, CS.ball(0.06, 0.06, 0.06, { color: 0xfff4b0, rough: 0.4, emissive: 0x6a5a20 }, Math.sin(sa) * 1.36, 0.6 + hash(s1) * 1.0, Math.cos(sa) * 1.22)); }
    add(body, CS.cyl(1.2, 1.75, 0.28, CHROME, 0, 2.1, 0, 28)); var L = P.lights = []; for (var l = 0; l < 10; l++) { var la = l / 10 * 6.283, gm = glow(0xff6ab0); L.push(gm); var bulb = add(body, new THREE.Mesh(CS.ball(1, 1, 1).geometry, gm)); bulb.position.set(Math.sin(la) * 1.62, 2.06, Math.cos(la) * 1.62); bulb.scale.setScalar(0.13); }
    add(body, CS.shell(1.8, 2.3, 1.6, { color: 0x3a1880, rough: 0.6, side: true }, Math.PI, Math.PI, 0.3, 1.4)).position.set(0, 0.5, -0.15);
    ['armL', 'armR'].forEach(function (id, k) { var s = k ? 1 : -1, a = arm(P, id, body, s, 1.2, 1.85, 0.25, SK, 1.6, 0.21, SK); add(a, CS.ball(0.42, 0.34, 0.42, ROBE_D, 0, 0, 0)); [-0.18, 0, 0.18].forEach(function (x) { add(a, CS.ball(0.07, 0.22, 0.07, SK, x, -1.82, 0.22)); add(a, CS.ball(0.1, 0.1, 0.1, SK_D, x, -2.0, 0.26)); }); cutlery(a, k ? 'fork' : 'knife', -1.6); });
    var head = P.head = pivot(body, 0, 2.95, 0.1);
    add(head, CS.ball(1.35, 1.0, 1.05, SK, 0, 0.45, 0)); add(head, CS.ball(0.85, 0.6, 0.75, SK, 0, -0.2, 0.15)); [[-0.9, 1.05], [0.6, 1.25], [0.95, 0.9], [-0.35, 1.32]].forEach(function (p) { add(head, CS.ball(0.17, 0.12, 0.14, SK_D, p[0], p[1], 0.35)); });
    // three eyes, the middle one biggest
    [[0, 0.72, 0.4, 0.86], [-0.68, 0.42, 0.28, 0.82], [0.68, 0.42, 0.28, 0.82]].forEach(function (e) { add(head, CS.ball(e[2], e[2], e[2] * 0.5, WHITE, e[0], e[1], e[3])); add(head, CS.ball(e[2] * 0.6, e[2] * 0.66, e[2] * 0.3, { color: 0x8a3ad8, rough: 0.1 }, e[0] * 0.96, e[1] - 0.03, e[3] + e[2] * 0.38)); add(head, CS.ball(e[2] * 0.32, e[2] * 0.42, e[2] * 0.2, INK, e[0] * 0.95, e[1] - 0.03, e[3] + e[2] * 0.54)); add(head, CS.ball(e[2] * 0.13, e[2] * 0.15, e[2] * 0.08, WHITE, e[0] * 0.95 - e[2] * 0.18, e[1] + e[2] * 0.2, e[3] + e[2] * 0.66)); });
    [-1, 1].forEach(function (s) { var br = add(head, CS.box(0.56, 0.12, 0.2, SK_D, s * 0.62, 0.8, 0.92)); br.rotation.z = s * 0.35; strut(head, [s * 0.75, 1.15, 0], [s * 1.25, 1.95, 0.1], 0.06, 0.04, SK_D); var tp = add(head, new THREE.Mesh(CS.ball(1, 1, 1).geometry, L[s > 0 ? 0 : 5])); tp.position.set(s * 1.28, 2.02, 0.1); tp.scale.setScalar(0.2); });
    maw(P, head, 0.5, -0.22, 0.72, SK_D, { teeth: true });
    for (var c = 0; c < 7; c++) { var ca = -1.2 + c * 0.4; add(head, CS.cone(0.13, c % 2 ? 0.4 : 0.62, GOLD, Math.sin(ca) * 0.62, 1.5 + (c % 2 ? 0 : 0.1), Math.cos(ca) * 0.5 - 0.1, 5)); } add(head, CS.torus(0.62, 0.1, 0, GOLD, 0, 1.3, -0.08)).rotation.x = Math.PI / 2;
    napkin(body, 0.95, 0.7, 0, 2.0, 1.42, -0.25); P.eyes = pivot(head, 0, 0.72, 1.1);
    return { group: g, parts: P, scale: 1.02, arrive: 'fly', float: true, lightColor: 0x8affc8, lightY: 3.6, puff: 0x9affd0,
      anim: function (B, t) { P.tents.forEach(function (q, i) { q.rotation.x = Math.sin(t * 2 + i * 0.8) * 0.16; }); L.forEach(function (m, i) { m.color.copy(CS.linear([0xff6ab0, 0xfff07a, 0x7dffd0][(i + Math.floor(t * 4)) % 3])); }); } };
  };
})(window.CS);
