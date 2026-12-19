/* The cast of the story: Princess Chicken Sandy, the chef's cape, and the
   bubble she is kept in.

   CS.models.princess() is the princess herself: a small, soft golden hen in a
   rose gown, used in the films (film.js), floating in her bubble over the far
   end of the map, and walking at Biscuit's side once she is home. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  function add(p, m) { p.add(m); return m; }

  /* ---------------------------------------------------------- the princess */
  /* A flounce: cloth hung in folds from a waist (r0, y0) to a hem (r1, y1),
     gathered tight at the top and swinging wide at the bottom. */
  function flounce(r0, y0, r1, y1, folds, deep, ph, t0, off) {
    var A = folds * 8, H = 8, P = [], U = [], I = [];
    for (var j = 0; j <= H; j++) for (var i = 0; i <= A; i++) {
      var t = (t0 || 0) + j / H * (1 - (t0 || 0)), a = i / A * 6.28318, w = Math.sin(a * folds + ph), r = r0 + (r1 - r0) * Math.sin(t * 1.4) / 0.985 + (off || 0) + (w * 0.7 + Math.sin(a * folds * 2 + ph) * 0.2) * deep * (0.15 + t * 0.85);
      P.push(Math.sin(a) * r, y0 + (y1 - y0) * t + w * deep * 0.22 * t, Math.cos(a) * r * 0.93); U.push(i / A * 4, t);
      if (i < A && j < H) { var q = j * (A + 1) + i; I.push(q, q + A + 1, q + A + 2, q, q + A + 2, q + 1); }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    return g;
  }
  CS.models.princess = function () {
    var g = new THREE.Group(), P = {}, H = CS.plumage;
    var GOWN = { color: 0xe8628f, rough: 0.5, side: true }, DEEP = { color: 0xc8457a, rough: 0.5, side: true }, PALE = { color: 0xffa8c4, rough: 0.5, side: true }, LACE = { color: 0xfff6f2, rough: 0.86, side: true };
    var GOLD = { color: 0xf2bf3e, rough: 0.22, metal: 0.75, emissive: 0x2a1a00 }, GEM = { color: 0x58d0f0, rough: 0.05, emissive: 0x0a3a50 }, PEARL = { color: 0xfffaf2, rough: 0.12 };
    var hen = { hex: 0xfad08c, neck: 0xffd795, hex3: 0xffd9a0, pattern: 0, fine: true, eyes: 'sweet', up: -0.268, head: 1.76 };
    function cloth(geo, m) { return add(g, H.mesh(geo, CS.mat(m))); }

    // the gown: three flounces, each with a deep band of lace at its hem
    [[0.43, 0.36, 0.72, 0.03, 15, 0.062, GOWN, 0], [0.4, 0.55, 0.61, 0.25, 14, 0.052, PALE, 1], [0.35, 0.71, 0.52, 0.45, 13, 0.042, GOWN, 2]].forEach(function (f) {
      cloth(flounce(f[0], f[1], f[2], f[3], f[4], f[5], f[7]), f[6]);
      var k = 0.8, r = f[0] + (f[2] - f[0]) * Math.sin(k * 1.4) / 0.985, y = f[1] + (f[3] - f[1]) * k;
      cloth(flounce(f[0], f[1], f[2], f[3], f[4], f[5], f[7], k, 0.007), LACE);
      for (var i = 0; i < f[4]; i++) { var a = (i / f[4]) * 6.28318 + (1.5708 - f[7]) / f[4], R = r + f[5] * 0.72; add(g, CS.ball(0.013, 0.013, 0.012, PEARL, Math.sin(a) * R, y + 0.012, Math.cos(a) * R * 0.93)); }
    });
    var body = P.body = new THREE.Group(); body.position.y = 0.6; g.add(body);
    var bod = add(body, new THREE.Group()); bod.scale.set(0.82, 0.88, 0.82);       // dainty shoulders, and everything laced to them
    add(bod, CS.ball(0.485, 0.39, 0.46, GOWN, 0, 0.17, 0));
    [[0, PALE], [0.72, LACE]].forEach(function (f) { add(bod, H.mesh(flounce(0.37, 0.485, 0.5, 0.31, 16, 0.024, 0, f[0], f[0] ? 0.005 : 0), CS.mat(f[1]))); });      // a soft frill off the shoulder
    for (var q = 0; q < 4; q++) [-1, 1].forEach(function (s) { add(bod, CS.cyl(0.006, 0.006, 0.12, GOLD, 0, 0.12 + q * 0.05, 0.458 - Math.abs(q * 0.05 - 0.05) * 0.06, 6)).rotation.z = s * 0.95; });
    [-1, 1].forEach(function (s) {                                                 // the bow, with its tails flying
      add(bod, CS.ball(0.17, 0.1, 0.06, DEEP, s * 0.17, 0.12, -0.44)).rotation.z = s * 0.4;
      add(bod, CS.box(0.11, 0.42, 0.02, DEEP, s * 0.09, -0.1, -0.5)).rotation.set(0.25, 0, s * 0.18);
    });
    add(bod, CS.ball(0.06, 0.06, 0.05, GOLD, 0, 0.12, -0.46));

    ['wingL', 'wingR'].forEach(function (id, k) {
      var s = k ? 1 : -1, w = P[id] = new THREE.Group(), in_ = new THREE.Group();
      w.position.set(s * 0.335, 0.36, 0.04); w.scale.setScalar(0.86); body.add(w);
      H.softArm(in_, s, hen.neck, hen.hex3); w.add(in_); w.userData.arm = in_;
      // one sleeve all the way: puffed at the shoulder, gathered in, and down past
      // the elbow to a lace cuff, so the arm is always plainly inside it
      add(in_, H.mesh(H.bentGeo(H.loft([[0, 0.15, 0.02, 0.02], [0, 0.115, 0.115, 0.12], [0, 0.0, 0.165, 0.17], [0, -0.11, 0.125, 0.125], [0.004, -0.2, 0.1, 0.1], [0.008, -0.3, 0.098, 0.096], [0.01, -0.355, 0.108, 0.104]]), s), CS.mat(PALE)));
      [[0.104, 0.022, -0.125], [0.094, 0.02, -0.355]].forEach(function (q) { var c = add(in_, CS.torus(q[0], q[1], 0, LACE, 0, q[2], 0.005)); c.rotation.x = Math.PI / 2; H.bentPart(c, s); });
    });
    /* Pose her arms, each [x, y, z] at the shoulder; left out, they are folded
       at her waist. A raised arm turns over, so that the elbow bends upward. */
    P.arms = function (l, r) {
      [[P.wingL, l || [-1.05, 0, 0.2]], [P.wingR, r || [-1.05, 0, -0.2]]].forEach(function (q) {
        q[0].rotation.set(q[1][0], q[1][1], q[1][2]); q[0].userData.arm.rotation.y = Math.abs(q[1][2]) > 1.2 ? Math.PI : 0;
      });
    };
    var tl = H.tail(hen); tl.scale.setScalar(1.2); tl.position.set(0, 0.17, -0.3); body.add(tl); P.tail = tl;

    var head = P.head = new THREE.Group(); head.position.set(0, 0.42, 0); body.add(head);
    var nk = H.neckHead(hen); nk.g.scale.setScalar(1.95); nk.g.position.set(0, 0.06, -0.12); head.add(nk.g); P.jaw = nk.jaw; P.skull = nk.skull; P.eyes = nk.eyes; P.lids = nk.lids;
    for (var p = 0; p < 17; p++) { var pa = (p - 8) * 0.17; add(head, CS.ball(0.02, 0.02, 0.02, PEARL, Math.sin(pa) * 0.285, 0.065 - Math.cos(pa) * 0.075, 0.005 + Math.cos(pa) * 0.305)); }
    add(head, CS.ball(0.032, 0.042, 0.02, GEM, 0, -0.055, 0.335)); add(head, CS.torus(0.036, 0.008, 0, GOLD, 0, -0.055, 0.33));
    // the tiara, set in front of her comb, and a pearl at each ear
    var ti = nk.skull.add(new THREE.Group()).children.slice(-1)[0]; ti.position.set(0, 0.078, 0.034); ti.rotation.x = 0.16; ti.scale.setScalar(0.95);
    add(ti, CS.torus(0.058, 0.005, 0, GOLD, 0, 0, 0)).rotation.x = Math.PI / 2;
    [-3, -2, -1, 0, 1, 2, 3].forEach(function (k) {
      var an = k * 0.34, h = 0.034 - Math.abs(k) * 0.006, x = Math.sin(an) * 0.058, z = Math.cos(an) * 0.058;
      add(ti, CS.cone(0.0075, h, GOLD, x, h / 2, z, 8)); add(ti, CS.ball(0.006, 0.006, 0.006, k ? PEARL : GEM, x, h + 0.003, z));
    });
    add(ti, CS.ball(0.0095, 0.012, 0.006, GEM, 0, 0.016, 0.062));
    // each pearl sits in a gold cup, pressed well into the down
    [-1, 1].forEach(function (s) { add(nk.skull, CS.ball(0.007, 0.0125, 0.0125, GOLD, s * 0.0955, -0.026, 0.014)); add(nk.skull, CS.ball(0.0095, 0.0105, 0.0105, PEARL, s * 0.1, -0.026, 0.014)); });
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    CS.bake(g);
    return { group: g, parts: P };
  };

  /* Biscuit's adventuring cape, hung on a chef model. */
  CS.models.cape = function (chef) {
    var c = CS.shell(0.52, 0.62, 0.54, { color: 0xc8303a, rough: 0.75, side: true }, Math.PI + 0.35, Math.PI - 0.7, 0.75, 1.15);
    c.position.set(0, 0.36, -0.03);
    chef.parts.body.add(c);
    return c;
  };

  CS.models.bubble = function (r) {
    var g = new THREE.Group();
    var m = CS.ball(r, r, r, { color: 0xc8f4ff, rough: 0.05, opacity: 0.26, emissive: 0x2a5a78 }, 0, 0, 0);
    m.castShadow = false; m.receiveShadow = false; g.add(m);
    var s = CS.ball(r * 0.22, r * 0.12, r * 0.05, { color: 0xffffff, basic: true, opacity: 0.75 }, -r * 0.45, r * 0.55, r * 0.66);
    s.rotation.z = 0.7; s.castShadow = false; g.add(s);
    return g;
  };

})(window.CS);
