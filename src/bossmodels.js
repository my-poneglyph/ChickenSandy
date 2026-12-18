/* Ten of the twelve bosses, built in code (the dragon and the Shadow Rooster
   are in bosses.js with the machinery that moves them all).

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

  /* --------------------------------------------- 1. THE HENHOUSE HERD */
  function hen(p, x, y, z, s, hex, o) {
    o = o || {};
    var g = add(p, new THREE.Group()); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = o.ry || 0;
    var F = { color: hex, tex: 'fluff', rough: 0.9 }, D = { color: CS.shade(hex, -24), tex: 'fluff', rough: 0.9 };
    var COMB = { color: 0xe03a3a, rough: 0.5 }, BEAK = { color: 0xf0a02a, rough: 0.4 };
    add(g, CS.ball(0.62, 0.56, 0.66, F, 0, 0.62, 0));
    add(g, CS.ball(0.4, 0.4, 0.3, { color: CS.shade(hex, 18), tex: 'fluff', rough: 0.9 }, 0, 0.58, 0.42));
    [-0.3, 0, 0.3].forEach(function (a) { var t = add(g, CS.ball(0.12, 0.42, 0.1, D, a * 0.7, 1.0, -0.62)); t.rotation.x = -0.6; t.rotation.z = -a; });
    [-1, 1].forEach(function (k) {
      add(g, CS.ball(0.14, 0.34, 0.42, D, k * 0.58, 0.64, -0.04)).rotation.z = k * 0.2;
      add(g, CS.cyl(0.05, 0.05, 0.3, BEAK, k * 0.22, 0.1, 0.05, 8));
      [-0.1, 0, 0.1].forEach(function (f) { add(g, CS.ball(0.04, 0.03, 0.15, BEAK, k * 0.22 + f, 0.02, 0.16)); });
    });
    var h = add(g, new THREE.Group()); h.position.set(0, 1.22, 0.3);
    add(h, CS.ball(0.36, 0.36, 0.34, F, 0, 0, 0));
    [-0.12, 0.02, 0.16].forEach(function (cz, i) { add(h, CS.ball(0.07, 0.13 + (i === 1 ? 0.05 : 0), 0.1, COMB, 0, 0.38, -cz)); });
    add(h, CS.ball(0.07, 0.12, 0.05, COMB, 0, -0.2, 0.32));
    var b = add(h, CS.cone(0.09, 0.24, BEAK, 0, -0.02, 0.42, 8)); b.rotation.x = Math.PI / 2;
    [-1, 1].forEach(function (k) {
      add(h, CS.ball(0.07, 0.09, 0.04, INK, k * 0.15, 0.07, 0.3)); add(h, CS.ball(0.025, 0.03, 0.02, WHITE, k * 0.15 - 0.02, 0.11, 0.335));
      var br = add(h, CS.box(0.15, 0.035, 0.05, D, k * 0.15, 0.2, 0.31)); br.rotation.z = k * 0.4;
    });
    return { g: g, h: h };
  }
  LOOKS.herd = function () {
    var R = rig(), g = R.g, P = R.P, flock = [];
    var COL = 0xc8743a;
    var F = { color: COL, tex: 'fluff', rough: 0.9 }, D = { color: 0x9a5226, tex: 'fluff', rough: 0.9 }, L = { color: 0xe8a060, tex: 'fluff', rough: 0.9 };
    var COMB = { color: 0xe03a3a, rough: 0.5 }, BEAK = { color: 0xf0a02a, rough: 0.4 };
    // Big Bertha
    [-1, 1].forEach(function (s) {
      add(g, CS.cyl(0.12, 0.14, 0.6, BEAK, s * 0.5, 0.3, 0.1, 10));
      [-0.24, 0, 0.24].forEach(function (f) { add(g, CS.ball(0.09, 0.07, 0.34, BEAK, s * 0.5 + f, 0.06, 0.4)); });
    });
    var body = P.body = pivot(g, 0, 0.5, 0);
    add(body, CS.ball(1.45, 1.3, 1.35, F, 0, 1.25, -0.05));
    add(body, CS.ball(1.0, 1.0, 0.6, L, 0, 1.2, 0.85));
    for (var i = 0; i < 7; i++) { var t = add(body, CS.ball(0.2, 0.85, 0.14, i % 2 ? D : F, (i - 3) * 0.22, 2.3, -1.25)); t.rotation.x = -0.55; t.rotation.z = -(i - 3) * 0.16; }
    // an apron, because she runs the place
    add(body, CS.ball(0.82, 0.72, 0.5, { color: 0xfff4e0, rough: 0.9 }, 0, 0.95, 1.05));
    [0, 1, 2, 3, 4].forEach(function (k) { add(body, CS.ball(0.09, 0.09, 0.05, { color: 0xe8546a, rough: 0.7 }, (k - 2) * 0.28, 0.95 + (k % 2) * 0.28, 1.55 - Math.abs(k - 2) * 0.07)); });
    ['armL', 'armR'].forEach(function (id, k) {
      var s = k ? 1 : -1, a = P[id] = pivot(body, s * 1.28, 1.85, 0);
      add(a, CS.ball(0.28, 0.8, 0.7, D, s * 0.05, -0.6, -0.05));
      [0, 1, 2].forEach(function (f) { add(a, CS.ball(0.12, 0.4, 0.2, F, s * 0.06, -1.15, 0.3 - f * 0.3)); });
    });
    var head = P.head = pivot(body, 0, 2.95, 0.4);
    add(body, CS.ball(0.75, 0.8, 0.7, F, 0, 2.3, 0.2));
    add(head, CS.ball(0.74, 0.7, 0.7, F, 0, 0.1, 0));
    [[-0.42, 0.2], [-0.16, 0.28], [0.12, 0.32], [0.38, 0.24]].forEach(function (c) { add(head, CS.ball(0.13, c[1], 0.19, COMB, 0, 0.84, c[0] * -1)); });
    eyes(head, 0.3, 0.2, 0.52, 0.2, { brow: D });
    var bk = add(head, CS.cone(0.24, 0.6, BEAK, 0, 0.0, 0.92, 10)); bk.rotation.x = Math.PI / 2;
    var jaw = P.jaw = pivot(head, 0, -0.12, 0.5);
    var lo = add(jaw, CS.cone(0.19, 0.46, { color: 0xd08418, rough: 0.4 }, 0, -0.02, 0.32, 10)); lo.rotation.x = Math.PI / 2;
    [-1, 1].forEach(function (s) { add(head, CS.ball(0.12, 0.24, 0.1, COMB, s * 0.11, -0.4, 0.62)); });
    P.mouth = pivot(head, 0, -0.06, 1.0);
    // ...and the flock, round her feet and up on her back
    [[-2.1, 0, 0.5, 1.0, 0xffffff, 0.2], [2.1, 0, 0.6, 0.95, 0x6a4a38, -0.2], [-2.6, 0, -0.8, 0.85, 0xe8b04a, 0.4], [2.7, 0, -0.7, 0.9, 0xf4e4c8, -0.4],
     [-1.15, 0, 1.5, 0.72, 0xe8b04a, 0.1], [1.2, 0, 1.55, 0.68, 0xffffff, -0.1], [0.75, 3.3, -0.75, 0.55, 0xffe26a, 0.1], [-0.9, 3.1, -0.7, 0.6, 0x6a4a38, 0.3]]
      .forEach(function (h) { flock.push(hen(g, h[0], h[1], h[2], h[3], h[4], { ry: h[5] })); });
    flock.forEach(function (f, n) { f.y = f.g.position.y; f.ph = n * 1.3; });
    return { group: g, parts: P, scale: 1.1, arrive: 'drop', lightColor: 0xffd08a, lightY: 3.2,
      anim: function (B, t, dt) {
        var hot = B.state === 'roar' || B.state === 'happy' || B.state === 'eat';
        flock.forEach(function (f) {
          f.g.position.y = f.y + Math.abs(Math.sin(t * (hot ? 9 : 2.2) + f.ph)) * (hot ? 0.35 : 0.05);
          f.h.rotation.x = Math.max(0, Math.sin(t * 2.6 + f.ph)) * 0.45; f.h.rotation.y = Math.sin(t * 1.1 + f.ph) * 0.4;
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
    for (var i = 0; i < 7; i++) { var y = -1.2 + i * 0.4, r = Math.sqrt(Math.max(0.05, 1 - y * y / 2.4)); add(body, CS.ball(1.62 * r, 0.32, 1.5 * r, { color: STRIPE[i], rough: 0.12 }, 0, 1.45 + y, 0)); }
    add(body, CS.ball(1.46, 1.38, 1.36, PINK, 0, 1.45, 0));
    for (var d = 0; d < 26; d++) { var a = d * 2.4, v = -0.9 + (d / 26) * 1.8, rr = Math.sqrt(1 - v * v * 0.8); add(body, CS.ball(0.1, 0.1, 0.1, { color: STRIPE[(d * 2) % 7], rough: 0.15 }, Math.sin(a) * 1.48 * rr, 1.45 + v * 1.3, Math.cos(a) * 1.4 * rr)); }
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
    var SK = { color: 0xff8248, rough: 0.55 }, SK_D = { color: 0xe05c28, rough: 0.6 }, SPOT = { color: 0xffd08a, rough: 0.5 };
    // she stands on two of her arms
    [-1, 1].forEach(function (s) {
      for (var i = 0; i < 6; i++) { var k = i / 5, r = 0.75 - k * 0.45; add(g, CS.ball(r, r * 0.9, r * 0.72, SK, s * (0.5 + k * 1.1), 1.9 - k * 1.7, 0)); if (i > 0) add(g, CS.ball(0.13, 0.13, 0.08, SPOT, s * (0.5 + k * 1.1), 1.9 - k * 1.7, r * 0.68)); }
    });
    var body = P.body = pivot(g, 0, 2.0, 0);
    add(body, CS.ball(1.35, 1.25, 0.85, SK, 0, 0.55, 0));
    for (var d = 0; d < 14; d++) { var a = d * 2.4, rr = 0.35 + d * 0.06; add(body, CS.ball(0.1, 0.1, 0.06, SPOT, Math.sin(a) * rr, 0.5 + Math.cos(a) * rr * 0.9, -0.8 + rr * 0.1)); }
    ['armL', 'armR'].forEach(function (id, k) {
      var s = k ? 1 : -1, a = P[id] = pivot(body, s * 0.95, 0.95, 0);
      for (var i = 0; i < 6; i++) { var u = i / 5, r = 0.6 - u * 0.36; add(a, CS.ball(r, r, r * 0.75, SK, s * u * 0.6, -u * 1.75, 0)); if (i) add(a, CS.ball(0.11, 0.11, 0.07, SPOT, s * u * 0.6, -u * 1.75, r * 0.7)); }
      for (var b = 0; b < 8; b++) add(a, CS.ball(0.1, 0.1, 0.1, { color: 0xfff8f0, rough: 0.1 }, s * 0.42 + Math.sin(b * 0.785) * 0.3, -1.2, Math.cos(b * 0.785) * 0.3));
    });
    // pearls, and a feather boa of seaweed
    for (var p = 0; p < 13; p++) { var pa = -1.2 + p * 0.2; add(body, CS.ball(0.13, 0.13, 0.13, { color: 0xfff8f0, rough: 0.08 }, Math.sin(pa) * 0.85, 0.95 - Math.cos(pa) * 0.42, 0.72 + Math.cos(pa) * 0.12)); }
    for (var w = 0; w < 12; w++) add(body, CS.ball(0.24, 0.2, 0.22, { color: w % 2 ? 0x3a9a6a : 0x58c088, tex: 'fluff', rough: 0.9 }, -1.3 + w * 0.236, 1.35 - Math.abs(w - 5.5) * 0.07, 0.35 + Math.sin(w) * 0.1));
    var head = P.head = pivot(body, 0, 1.5, 0.05);
    for (var i = 0; i < 5; i++) { var u = i / 4, r = 0.95 - u * 0.62; add(head, CS.ball(r, r * 0.72, r * 0.78, SK, 0, 0.1 + u * 1.75, 0)); }
    eyes(head, 0.36, 0.34, 0.62, 0.25, { lash: true, iris: 0x2a9ac0 });
    [-1, 1].forEach(function (s) { var sh = add(head, CS.ball(0.27, 0.12, 0.12, { color: 0x4ac0d8, rough: 0.4 }, s * 0.36, 0.62, 0.66)); sh.rotation.z = -s * 0.15; add(head, CS.ball(0.16, 0.1, 0.06, { color: 0xff5a7a, rough: 0.7 }, s * 0.66, 0.02, 0.6)); });
    var LIP = { color: 0xd8204a, rough: 0.2 };
    maw(P, head, 0.34, -0.12, 0.72, LIP);
    add(head, CS.ball(0.34, 0.09, 0.16, LIP, 0, -0.06, 0.82)); add(head, CS.ball(0.045, 0.045, 0.03, INK, 0.42, -0.06, 0.76));
    // tiara of shells
    [-2, -1, 0, 1, 2].forEach(function (k) { var s = add(head, CS.ball(0.12, 0.28 - Math.abs(k) * 0.04, 0.08, k % 2 ? { color: 0xffd0e0, rough: 0.2 } : GOLD, k * 0.2, 1.14 - Math.abs(k) * 0.08, 0.62 - Math.abs(k) * 0.06)); s.rotation.z = -k * 0.28; });
    return { group: g, parts: P, scale: 1.1, arrive: 'rise', lightColor: 0x8af0ff, lightY: 3.4, puff: 0x9fe8f8, pose: { lz: -0.35, rz: 0.35 } };
  };

  /* ------------------------------------------------ 4. OLD MIREBELLY */
  LOOKS.swamp = function () {
    var R = rig(), g = R.g, P = R.P;
    var MUD = { color: 0x6a5230, rough: 0.35 }, MUD_D = { color: 0x4e3a20, rough: 0.4 }, MOSS = { color: 0x7aa040, tex: 'fluff', rough: 1 };
    for (var i = 0; i < 10; i++) { var a = i / 10 * 6.283; add(g, CS.ball(0.7 + hash(i) * 0.3, 0.32, 0.6, i % 2 ? MUD : MUD_D, Math.sin(a) * 1.7, 0.14, Math.cos(a) * 1.3)); }
    var body = P.body = pivot(g, 0, 0.2, 0);
    add(body, CS.ball(2.0, 1.35, 1.6, MUD, 0, 1.0, 0)); add(body, CS.ball(1.65, 1.4, 1.35, MUD, 0, 2.0, 0));
    add(body, CS.ball(1.15, 1.05, 0.7, { color: 0x8a7046, rough: 0.35 }, 0, 1.35, 1.1));
    for (var d = 0; d < 9; d++) add(body, CS.ball(0.14, 0.3, 0.14, MUD_D, Math.sin(d * 0.9 + 0.3) * 1.75, 1.0 - hash(d) * 0.4, Math.cos(d * 0.9 + 0.3) * 1.35));
    for (var m = 0; m < 14; m++) { var ma = m * 2.4; add(body, CS.ball(0.42, 0.24, 0.4, MOSS, Math.sin(ma) * 1.25, 2.8 + hash(m) * 0.25, Math.cos(ma) * 0.95 - 0.1)); }
    // reeds and a lily growing on his back
    for (var r = 0; r < 7; r++) { var rx = -1.0 + r * 0.33; var st = add(body, CS.cyl(0.04, 0.05, 1.3, { color: 0x7a9a3a }, rx, 3.4, -0.7, 6)); st.rotation.z = (r - 3) * -0.07; if (r % 2) add(body, CS.ball(0.09, 0.26, 0.09, { color: 0x6a4224 }, rx + (r - 3) * 0.05, 4.05, -0.7)); }
    ['armL', 'armR'].forEach(function (id, k) {
      var s = k ? 1 : -1, a = arm(P, id, body, s, 1.65, 2.3, 0.2, MUD, 1.7, 0.42, MUD_D);
      add(a, CS.ball(0.5, 0.3, 0.45, MOSS, 0, 0.05, 0)); [-0.2, 0, 0.2].forEach(function (x) { add(a, CS.ball(0.13, 0.28, 0.13, MUD_D, x, -1.98, 0.22)); });
    });
    var head = P.head = pivot(body, 0, 3.05, 0.45);
    add(head, CS.ball(1.15, 0.78, 0.95, MUD, 0, 0.1, 0));
    // eyes up on stalks, like something that waits under water
    [-1, 1].forEach(function (s) { add(head, CS.ball(0.36, 0.42, 0.34, MUD, s * 0.55, 0.75, 0.2)); });
    eyes(head, 0.55, 0.86, 0.42, 0.26, { iris: 0xc8d83a, brow: MOSS, tilt: 0.25 });
    maw(P, head, 0.85, -0.12, 0.55, MUD_D, { teeth: true });
    [-1, 1].forEach(function (s) { add(head, CS.ball(0.07, 0.05, 0.05, INK, s * 0.16, 0.28, 0.9)); });
    add(head, CS.cyl(0.6, 0.6, 0.06, { color: 0x5a9a3a, rough: 0.5 }, 0.1, 0.98, -0.2, 16)); for (var l = 0; l < 7; l++) { var pe = add(head, CS.ball(0.1, 0.24, 0.06, { color: 0xffb0d4, rough: 0.5 }, 0.1 + Math.sin(l * 0.9) * 0.18, 1.18, -0.2 + Math.cos(l * 0.9) * 0.18)); pe.rotation.set(Math.cos(l * 0.9) * 0.6, 0, -Math.sin(l * 0.9) * 0.6); }
    add(head, CS.ball(0.1, 0.1, 0.1, GOLD, 0.1, 1.16, -0.2));
    napkin(body, 1.0, 0.75, 0, 2.5, 1.22, -0.2);
    return { group: g, parts: P, scale: 1.08, arrive: 'rise', lightColor: 0xc8ff8a, lightY: 3.2, puff: 0x8a9a5a, pose: { lz: -0.2, rz: 0.2 },
      anim: function (B, t, dt, k) { if (Math.random() < dt * 1.6) { var p = B.g.position; k.cloud(p.x + (Math.random() - 0.5) * 3, 0.4, p.z + 1.2, 1, { color: 0xa8b870, size: 0.3, spread: 0.3, rise: 0.8, life: 1.2, opacity: 0.4 }); } } };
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

  /* ---------------------------------------------- 7. QUEEN NEFERTITBIT */
  LOOKS.sphinx = function () {
    var R = rig(), g = R.g, P = R.P;
    var SAND = { color: 0xe0b06a, tex: 'grain', rough: 0.8 }, SAND_D = { color: 0xc08c48, tex: 'grain', rough: 0.85 }, LAP = { color: 0x2a5ac0, rough: 0.35 }, TEAL = { color: 0x2aa8a0, rough: 0.35 };
    add(g, CS.box(4.0, 0.5, 3.2, SAND_D, 0, 0.25, 0)); add(g, CS.box(3.6, 0.2, 2.9, GOLD, 0, 0.58, 0));
    add(g, CS.ball(1.35, 1.1, 1.5, SAND, 0, 1.45, -0.5)); [-1, 1].forEach(function (s) { add(g, CS.ball(0.6, 0.62, 0.85, SAND, s * 1.15, 1.1, -0.6)); });
    var tail = P.tail = pivot(g, 1.2, 1.1, -1.4); for (var t = 0; t < 7; t++) add(tail, CS.ball(0.14, 0.2, 0.14, t === 6 ? LAP : SAND, 0.3 + Math.sin(t * 0.5) * 0.5, t * 0.28, -0.2));
    var body = P.body = pivot(g, 0, 0.7, 0.2);
    add(body, CS.ball(1.05, 1.35, 0.95, SAND, 0, 1.3, 0.1));
    // the great collar
    [[1.12, LAP, 2.12], [1.0, GOLD, 2.22], [0.88, TEAL, 2.32], [0.76, GOLD, 2.42]].forEach(function (c) { add(body, CS.ball(c[0], 0.14, c[0] * 0.92, c[1], 0, c[2], 0.12)); });
    ['armL', 'armR'].forEach(function (id, k) { var s = k ? 1 : -1, a = arm(P, id, body, s, 0.92, 1.7, 0.45, SAND, 1.55, 0.34, SAND); add(a, CS.cyl(0.37, 0.37, 0.16, GOLD, 0, -0.95, 0.04, 16)); add(a, CS.cyl(0.36, 0.36, 0.1, LAP, 0, -1.1, 0.05, 16)); [-0.16, 0, 0.16].forEach(function (x) { add(a, CS.ball(0.11, 0.1, 0.16, SAND_D, x, -1.6, 0.42)); }); });
    var head = P.head = pivot(body, 0, 3.05, 0.2);
    add(head, CS.ball(0.8, 0.84, 0.74, { color: 0xecc080, rough: 0.6 }, 0, 0.12, 0.06));
    // the striped headcloth
    for (var i = 0; i < 9; i++) { var m = i % 2 ? LAP : GOLD, y = 0.95 - i * 0.24, w = 0.72 + Math.min(i, 5) * 0.11; [-1, 1].forEach(function (s) { if (i > 1) add(head, CS.box(0.3, 0.25, 0.75, m, s * (w + 0.08), y, -0.12)); }); add(head, CS.ball(w + 0.16, 0.16, 0.82, m, 0, y, -0.3)); }
    add(head, CS.cyl(0.86, 0.86, 0.18, GOLD, 0, 0.72, 0.02, 24)); strut(head, [0, 0.74, 0.84], [0, 1.2, 0.95], 0.09, 0.06, GOLD); add(head, CS.ball(0.16, 0.2, 0.1, TEAL, 0, 1.24, 0.95));
    eyes(head, 0.32, 0.26, 0.66, 0.2, { iris: 0x2a8a60, lash: true }); [-1, 1].forEach(function (s) { var k = add(head, CS.box(0.5, 0.05, 0.06, INK, s * 0.46, 0.46, 0.68)); k.rotation.z = s * 0.12; k = add(head, CS.box(0.34, 0.045, 0.06, INK, s * 0.62, 0.2, 0.62)); k.rotation.z = -s * 0.25; add(head, CS.cone(0.22, 0.4, { color: 0xecc080, rough: 0.7 }, s * 0.55, 1.1, -0.1, 4)); });
    add(head, CS.ball(0.12, 0.09, 0.1, { color: 0x8a4a3a, rough: 0.4 }, 0, 0.02, 0.8)); maw(P, head, 0.3, -0.24, 0.72, { color: 0xecc080, rough: 0.6 }); add(head, CS.ball(0.26, 0.06, 0.1, { color: 0xc83a4a, rough: 0.3 }, 0, -0.18, 0.82));
    napkin(body, 0.85, 0.65, 0, 2.1, 1.05, -0.2);
    return { group: g, parts: P, scale: 1.08, arrive: 'drop', lightColor: 0xffe08a, lightY: 3.6, puff: 0xf0d090, anim: function (B, t) { P.tail.rotation.z = Math.sin(t * 1.2) * 0.18; P.tail.rotation.y = Math.sin(t * 0.8) * 0.3; } };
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
    scoop(head, 1.14, 0.15, 0xffb8d0, 10); eyes(head, 0.4, 0.28, 0.86, 0.25, { brow: STEEL }); [-1, 1].forEach(function (s) { add(head, CS.ball(0.17, 0.11, 0.07, { color: 0xff7aa0, rough: 0.7 }, s * 0.74, 0.02, 0.82)); });
    maw(P, head, 0.4, -0.18, 0.92, { color: 0xffb8d0, rough: 0.45 });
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
    function bolt(p, x, y, z, s, rz) { var b = add(p, new THREE.Group()); b.position.set(x, y, z); b.scale.setScalar(s); b.rotation.z = rz || 0; [[0.12, 0.5, -0.4], [0, 0, 0.95], [-0.12, -0.5, -0.4]].forEach(function (k, i) { var m = add(b, CS.box(i === 1 ? 0.5 : 0.16, i === 1 ? 0.15 : 0.75, 0.1, Z, k[0], k[1], 0, 0)); m.rotation.z = i === 1 ? 0.2 : k[2]; }); return b; }
    [-1, 1].forEach(function (s) { add(g, CS.ball(0.5, 0.75, 0.55, FUR, s * 0.68, 1.0, -0.05)); add(g, CS.cyl(0.2, 0.22, 0.6, FUR_D, s * 0.72, 0.45, 0.05, 12)); add(g, CS.ball(0.32, 0.2, 0.42, HOOF, s * 0.72, 0.16, 0.14)); });
    var body = P.body = pivot(g, 0, 1.1, 0);
    add(body, CS.ball(1.3, 1.35, 1.12, FUR, 0, 1.1, 0)); for (var i = 0; i < 16; i++) { var a = i * 2.4; add(body, CS.ball(0.4, 0.34, 0.36, i % 2 ? FUR : FUR_D, Math.sin(a) * 1.08, 0.5 + (i % 5) * 0.4, Math.cos(a) * 0.9 - 0.15)); }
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
      var pts = [[0.34, 0.65, 0.05], [0.6, 1.15, -0.1], [0.95, 1.5, -0.35], [1.4, 1.6, -0.55], [1.75, 1.4, -0.6]]; for (var h = 0; h < 4; h++) strut(head, [s * pts[h][0], pts[h][1], pts[h][2]], [s * pts[h + 1][0], pts[h + 1][1], pts[h + 1][2]], 0.24 - h * 0.05, 0.19 - h * 0.05, HORN);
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
    add(head, CS.ball(0.13, 0.12, 0.13, { color: 0xffb8a8, rough: 0.6 }, 0, -0.02, 0.78)); maw(P, head, 0.27, -0.28, 0.66, { color: 0xffd0b8, rough: 0.6 }); add(head, CS.ball(0.24, 0.06, 0.09, { color: 0xe0508a, rough: 0.3 }, 0, -0.22, 0.74));
    add(head, CS.torus(0.42, 0.06, 0, GOLD, 0, 1.28, -0.1)).rotation.x = Math.PI / 2; [-0.26, 0, 0.26].forEach(function (x) { add(head, CS.cone(0.08, x ? 0.28 : 0.42, GOLD, x, 1.48, 0.25, 5)); });
    napkin(body, 0.7, 0.5, 0, 2.6, 0.72, -0.35);
    return { group: g, parts: P, scale: 1.12, arrive: 'fly', float: true, lightColor: 0xffc0ff, lightY: 3.8, puff: 0xffd8ff,
      anim: function (B, t, dt, k) { var f = Math.sin(t * (B.state === 'arrive' ? 26 : 11)) * 0.28; P.wingL.rotation.y = 0.35 + f; P.wingR.rotation.y = -0.35 - f; P.star.rotation.z = t * 1.4; if (Math.random() < dt * 7) { var w = k.worldOf(P.star); CS.fx.spawn(w.x, w.y, w.z, { color: CS.pick([0xfff0a0, 0xffc0f4, 0xc0f0ff]), life: 1.2, vy: 0.4, g: -0.5 }); } } };
  };

  /* ------------------------------------------------ 12. EMPEROR ZORP */
  LOOKS.alien = function () {
    var R = rig(), g = R.g, P = R.P;
    var SK = { color: 0x5ad88a, rough: 0.25 }, SK_D = { color: 0x38a868, rough: 0.3 }, ROBE = { color: 0x5a2ab8, rough: 0.5 }, ROBE_D = { color: 0x3a1880, rough: 0.55 }, CHROME = { color: 0xc8c4e8, rough: 0.2, metal: 0.6 };
    // tentacles for feet, under a flying saucer of a collar
    P.tents = []; for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283, t = pivot(g, Math.sin(a) * 0.95, 1.0, Math.cos(a) * 0.85); t.rotation.y = a; for (var k = 0; k < 5; k++) { add(t, CS.ball(0.34 - k * 0.05, 0.26, 0.36 - k * 0.04, k % 2 ? SK_D : SK, 0, -0.15 - k * 0.17, 0.12 + k * 0.28)); } P.tents.push(t); }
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
