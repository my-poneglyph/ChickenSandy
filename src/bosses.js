/* The bosses: one at the end of every island.

   The fifth spot on each island belongs to whoever has to be fed before the
   way on opens (see each world's `boss` in worlds.js for who they are and
   what they want). This file is everything about the one standing in the
   dining room: how they arrive, breathe, watch the chef, chomp a course,
   roar when one goes cold and celebrate when they are full; the hunger meter
   in the HUD; the glares, splats and beams that put a station out of action;
   and the camera work for the reveal and the victory.

   Two of the models live here, the dragon and the Shadow Rooster; the other
   ten are in bossmodels.js and register themselves in CS.bossLooks. Like
   everything else they are built in code from smooth primitives, then baked
   so a boss costs a few dozen draw calls rather than a few hundred. Each is
   about five and a half units tall -- around five times a customer -- so it
   stands head and shoulders over the kitchen's back wall, watching you cook.

   A builder returns { group, parts, scale, arrive: 'drop'|'fly'|'rise',
   lightColor, lightY, pose, float, eyeHex, puff, anim(b, t, dt, kit) }.     */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var scene = null, light = null, hud = null;
  var B = null;                 // the boss on the floor, or null
  var flights = [];             // plates arcing from the window into its mouth
  var stones = [];              // stations put out of action
  var beams = [];               // and the glare itself, fading
  var cine = { on: false };     // the reveal / victory camera

  function add(p, m) { p.add(m); return m; }

  /* A material of its own (not from the shared cache), for glowing parts
     whose colour or strength is animated per boss. */
  function glow(hex) { return new THREE.MeshBasicMaterial({ color: CS.linear(hex) }); }

  /* A cylinder from point a to point b: bones, struts, staves. */
  var UP = new THREE.Vector3(0, 1, 0);
  function strut(parent, a, b, r0, r1, m) {
    var va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]);
    var dir = vb.clone().sub(va), len = dir.length();
    var mesh = CS.cyl(r1, r0, len, m, 0, 0, 0, 10);
    mesh.position.copy(va).add(vb).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
    parent.add(mesh);
    return mesh;
  }

  /* A flat membrane through a fan of points -- a dragon's wing. */
  function membrane(parent, pts, m) {
    // each panel bellies out like a sail, and is scooped between the fingers
    var pos = [], N = 7, O = pts[0];
    function at(b, c, n, u, v) {
      var k = u * (1 - 0.2 * 4 * v * (1 - v) * u), q = Math.sin(v * Math.PI) * Math.sin(u * 2.2) * 0.2;
      return [0, 1, 2].map(function (a) { return O[a] + (b[a] + (c[a] - b[a]) * v - O[a]) * k + n[a] * q; });
    }
    for (var i = 1; i < pts.length - 1; i++) {
      var b = pts[i], c = pts[i + 1], n = new THREE.Vector3(b[0] - O[0], b[1] - O[1], b[2] - O[2]).cross(new THREE.Vector3(c[0] - O[0], c[1] - O[1], c[2] - O[2])).normalize();
      if (n.z > 0) n.negate();
      n = [n.x, n.y, n.z];
      for (var j = 0; j < N; j++) for (var k = 0; k < N; k++) {
        var p = at(b, c, n, j / N, k / N), q = at(b, c, n, (j + 1) / N, k / N), r = at(b, c, n, (j + 1) / N, (k + 1) / N), s = at(b, c, n, j / N, (k + 1) / N);
        pos = pos.concat(p, q, r, p, r, s);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    geo.computeVertexNormals();
    var mesh = new THREE.Mesh(geo, CS.mat(m));
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  /* Giant cutlery, for the bosses who brought their own. Built standing up
     along +y from the fist that holds it. */
  var SILVER = { color: 0xd8dde6, rough: 0.2, metal: 0.9 };
  function fork(parent) {
    var g = add(parent, new THREE.Group());
    add(g, CS.cyl(0.07, 0.08, 1.5, SILVER, 0, 0.55, 0, 10));
    add(g, CS.box(0.42, 0.14, 0.08, SILVER, 0, 1.33, 0));
    [-0.15, 0, 0.15].forEach(function (x) { add(g, CS.box(0.06, 0.55, 0.06, SILVER, x, 1.65, 0)); });
    return g;
  }
  function knife(parent) {
    var g = add(parent, new THREE.Group());
    add(g, CS.cyl(0.08, 0.09, 0.9, { color: 0x5a3a22, rough: 0.7 }, 0, 0.3, 0, 10));
    add(g, CS.box(0.08, 1.15, 0.3, SILVER, 0, 1.3, 0.04));
    return g;
  }
  /* A napkin tucked in at the neck. Every one of them wears one. */
  function napkin(parent, w, h, x, y, z, tilt) {
    var g = add(parent, new THREE.Group());
    g.position.set(x, y, z);
    g.rotation.x = tilt;
    // a triangle of linen, point down, with a red-checked border
    [[1, 0xc8402e, 0], [0.84, 0xf6f0e2, 0.012]].forEach(function (l) {
      var t = add(g, CS.cone(w * 0.58 * l[0], h * l[0], { color: l[1], rough: 0.9 }, 0, -h * l[0] / 2, l[2], 3));
      t.rotation.x = Math.PI; t.scale.z = 0.08;
    });
    for (var c = 0; c < 5; c++) {
      add(g, CS.box(w * 0.07, w * 0.07, 0.02, { color: 0xc8402e, rough: 0.9 }, (c - 2) * w * 0.14, -h * 0.12, 0.03));
    }
    [-1, 1].forEach(function (s) { add(g, CS.ball(0.13, 0.1, 0.1, { color: 0xf6f0e2, rough: 0.9 }, s * 0.12, 0.02, 0.02)); });
    return g;
  }

  /* An arm on a shoulder pivot, hanging down -y. `parts` gets the pivot. */
  function pivot(parent, x, y, z) {
    var g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  /* ============================================================== DRAGON */
  function dragon() {
    var g = new THREE.Group(), P = {};
    var SCALE = { color: 0xc23a22, rough: 0.45, metal: 0.1 }, SCALE_D = { color: 0x8f2414, rough: 0.5 };
    var BELLY = { color: 0xf0b44a, rough: 0.5 }, HORN = { color: 0xefe3c2, rough: 0.4 };
    var WING = { color: 0xa3281c, rough: 0.6, side: true }, CLAW = { color: 0x2a1e1a, rough: 0.3 };
    var DARK = { color: 0x1e1010, rough: 0.3 };
    P.eyeMat = glow(0xffb21e);

    [-1, 1].forEach(function (s) {
      add(g, CS.ball(0.78, 0.72, 0.98, SCALE, s * 0.86, 0.72, -0.1));
      add(g, CS.ball(0.4, 0.22, 0.72, SCALE_D, s * 0.92, 0.18, 0.55));
      [-0.18, 0, 0.18].forEach(function (x) {
        var c = add(g, CS.cone(0.07, 0.28, CLAW, s * 0.92 + x, 0.14, 1.25, 8));
        c.rotation.x = Math.PI / 2;
      });
    });

    // the tail curls round the right side on the floor
    var tail = P.tail = pivot(g, 0.2, 0, -0.9);
    var tp = [[0, 0.5, 0], [0.7, 0.4, -0.45], [1.45, 0.34, -0.45], [2.05, 0.3, -0.05], [2.35, 0.27, 0.6], [2.25, 0.25, 1.25]];
    tp.forEach(function (p, i) {
      var r = 0.5 * (1 - i * 0.13);
      if (i < tp.length - 1) {
        var sp = add(tail, CS.cone(0.09, 0.3, SCALE_D, p[0], p[1] + r * 0.8, p[2], 6));
        sp.rotation.z = -0.3;
      }
    });
    var bend = new THREE.CatmullRomCurve3(tp.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    for (var tb = 0; tb <= 18; tb++) { var bp = bend.getPoint(tb / 18), br = 0.52 - tb / 18 * 0.36; add(tail, CS.ball(br, br, br, SCALE, bp.x, bp.y, bp.z)); }
    var spade = add(tail, CS.cone(0.32, 0.6, SCALE_D, 2.2, 0.25, 1.75, 4));
    spade.rotation.x = Math.PI / 2; spade.scale.z = 0.3;

    var body = P.body = pivot(g, 0, 1.0, 0);
    add(body, CS.ball(1.15, 1.45, 1.05, SCALE, 0, 1.2, 0));
    for (var i = 0; i < 6; i++) {
      var y = 0.35 + i * 0.32, k = (y - 1.2) / 1.45;
      var zr = 1.05 * Math.sqrt(Math.max(0, 1 - k * k));
      add(body, CS.ball(0.72 - Math.abs(k) * 0.3, 0.17, 0.28, BELLY, 0, y, zr - 0.12));
    }
    for (var j = 0; j < 6; j++) {
      var sy = 0.5 + j * 0.42, sk = (sy - 1.2) / 1.45;
      var bz = -1.05 * Math.sqrt(Math.max(0, 1 - sk * sk));
      var spine = add(body, CS.cone(0.13, 0.42, SCALE_D, 0, sy, bz - 0.05, 6));
      spine.rotation.x = -1.1;
    }
    napkin(body, 0.95, 0.75, 0, 2.3, 0.82, -0.45);

    ['armL', 'armR'].forEach(function (id, i) {
      var s = i ? 1 : -1;
      var a = P[id] = pivot(body, s * 0.82, 1.9, 0.55);
      add(a, CS.ball(0.2, 0.42, 0.2, SCALE, 0, -0.34, 0.05));
      add(a, CS.ball(0.17, 0.36, 0.17, SCALE, 0, -0.8, 0.18));
      add(a, CS.ball(0.2, 0.15, 0.22, SCALE_D, 0, -1.12, 0.26));
      if (i) { var f = fork(a); f.position.set(0, -1.12, 0.3); f.rotation.x = 0.9; f.scale.setScalar(0.75); }
    });

    // wings: an arm bone to the elbow, three fingers fanning out, and the
    // membrane stretched between them
    ['wingL', 'wingR'].forEach(function (id, i) {
      var s = i ? 1 : -1;
      var w = P[id] = pivot(body, s * 0.6, 2.25, -0.75);
      var elbow = [s * 1.6, 1.05, -0.3];
      var tips = [[s * 3.0, 2.1, -0.6], [s * 3.35, 0.7, -0.7], [s * 2.7, -0.55, -0.6]];
      strut(w, [0, 0, 0], elbow, 0.12, 0.09, SCALE_D);
      tips.forEach(function (t) { strut(w, elbow, t, 0.07, 0.03, SCALE_D); });
      membrane(w, [elbow, [0, 0, 0], tips[0], tips[1], tips[2], [s * 0.4, -0.85, -0.3]], WING);
      add(w, CS.cone(0.08, 0.3, HORN, elbow[0], elbow[1] + 0.2, elbow[2], 6));
    });

    var neck = pivot(body, 0, 2.45, 0.2);
    add(neck, CS.ball(0.52, 0.55, 0.5, SCALE, 0, 0.2, 0.05));
    add(neck, CS.ball(0.46, 0.5, 0.45, SCALE, 0, 0.7, 0.3));
    add(neck, CS.ball(0.3, 0.42, 0.22, BELLY, 0, 0.5, 0.42));
    var head = P.head = pivot(neck, 0, 1.25, 0.55);
    add(head, CS.ball(0.62, 0.5, 0.66, SCALE, 0, 0, 0));
    add(head, CS.ball(0.42, 0.32, 0.62, SCALE, 0, -0.08, 0.62));
    [-1, 1].forEach(function (s) {
      add(head, CS.ball(0.05, 0.04, 0.03, DARK, s * 0.14, 0.06, 1.18));
      var eye = add(head, new THREE.Mesh(CS.ball(1, 1, 1).geometry, P.eyeMat));
      eye.position.set(s * 0.34, 0.17, 0.44); eye.scale.set(0.13, 0.1, 0.08);
      add(head, CS.box(0.03, 0.14, 0.02, DARK, s * 0.34, 0.17, 0.52));
      var brow = add(head, CS.box(0.3, 0.1, 0.3, SCALE_D, s * 0.32, 0.32, 0.4)); brow.rotation.z = s * 0.35;
      var horn = add(head, CS.cone(0.13, 0.95, HORN, s * 0.3, 0.42, -0.35, 10));
      horn.rotation.x = -1.05; horn.rotation.z = -s * 0.2;
      var frill = add(head, CS.cone(0.1, 0.42, SCALE_D, s * 0.6, 0.0, -0.2, 6));
      frill.rotation.z = -s * 1.4;
    });
    add(head, CS.ball(0.3, 0.1, 0.48, { color: 0x5a1010, rough: 0.6 }, 0, -0.24, 0.55));
    var jaw = P.jaw = pivot(head, 0, -0.22, 0.12);
    add(jaw, CS.ball(0.38, 0.13, 0.62, SCALE_D, 0, -0.06, 0.45));
    for (var t = 0; t < 5; t++) {
      [-1, 1].forEach(function (s) {
        add(jaw, CS.cone(0.035, 0.12, HORN, s * (0.24 - t * 0.03), 0.06, 0.25 + t * 0.17, 5));
      });
    }
    P.mouth = pivot(head, 0, -0.2, 0.95);
    P.nose = pivot(head, 0, 0.06, 1.2);
    return { group: g, parts: P, scale: 1.08, arrive: 'fly', lightColor: 0xff8a3a, lightY: 3.0 };
  }

  /* ============================================================= ROOSTER */
  function rooster() {
    var g = new THREE.Group(), P = {};
    var PLUME = { color: 0x2b2340, rough: 0.4, metal: 0.35 }, PLUME_L = { color: 0x46386a, rough: 0.45, metal: 0.25 };
    var IRID = { color: 0x2f8a5e, rough: 0.3, metal: 0.55 }, COMB = { color: 0xd8283a, rough: 0.5 };
    var BEAK = { color: 0xf0b030, rough: 0.35 }, LEG = { color: 0xc9b26a, rough: 0.6 };
    var CAPE_OUT = { color: 0x1a1422, rough: 0.7, side: true }, CAPE_IN = { color: 0x8a1424, rough: 0.7, side: true };
    var GOLD = { color: 0xf2bf3e, rough: 0.3, metal: 0.85 };
    P.eyeMat = glow(0x7dff6a);

    [-1, 1].forEach(function (s) {
      strut(g, [s * 0.45, 1.2, 0], [s * 0.5, 0.15, 0.1], 0.12, 0.1, LEG);
      [-0.45, 0, 0.45].forEach(function (a) {
        strut(g, [s * 0.5, 0.1, 0.1], [s * 0.5 + Math.sin(a) * 0.5, 0.05, 0.1 + Math.cos(a) * 0.5], 0.06, 0.04, LEG);
      });
      strut(g, [s * 0.5, 0.35, 0.05], [s * 0.5, 0.3, -0.3], 0.05, 0.02, LEG);
    });

    var body = P.body = pivot(g, 0, 1.1, 0);
    add(body, CS.ball(1.15, 1.2, 1.05, PLUME, 0, 1.05, -0.1));
    add(body, CS.ball(0.9, 0.95, 0.72, PLUME_L, 0, 1.2, 0.45));
    var tail = P.tail = pivot(body, 0, 1.3, -0.95);
    var H = CS.plumage, C = new CS.nature.Cards(), NIGHT = 0x4a3c74, i;
    for (i = 0; i < 15; i++) {                                    // sickle feathers, arching over and down
      var fa = (i - 7) * 0.17, hi = i % 2;
      H.feather(C, [Math.sin(fa) * 0.15, 0, hi * 0.06], [Math.sin(fa) * 1.1, 1, -0.75 + Math.abs(fa) * 0.3], [Math.sin(fa) * 0.4, 0.6, 1], 0.26, 2.7 - Math.abs(fa) * 0.5 - hi * 0.4, 0, H.lin([0x3fae7a, 0x5a4a94, 0x2f8a8e][i % 3]), -0.32, 6);
    }
    add(tail, H.mesh(C.geometry(), CS.nature.plume()));
    H.coat(body, [0, 1.05, -0.1], [1.16, 1.21, 1.06], NIGHT, { rows: 11, a0: 0.5, a1: 2.8, w: 0.14, len: 0.36 });
    H.coat(body, [0, 1.2, 0.45], [0.91, 0.96, 0.73], 0x6a58a4, { rows: 9, a0: 0.4, a1: 2.6, w: 0.12, len: 0.3, skip: function (a) { return Math.abs(a) > 1.5; } });
    H.coat(body, [0, 2.3, 0.25], [0.57, 0.64, 0.52], 0x3f9a78, { rows: 7, a0: 0.5, a1: 2.9, w: 0.085, len: 0.3 });
    var cape = add(body, CS.shell(1.32, 1.5, 1.2, CAPE_OUT, Math.PI, Math.PI, 0.25, 1.35));
    cape.position.set(0, 1.25, -0.05);
    var lining = add(body, CS.shell(1.26, 1.44, 1.14, CAPE_IN, Math.PI, Math.PI, 0.25, 1.35));
    lining.position.set(0, 1.25, -0.05);
    [-1, 1].forEach(function (s) {
      var c = add(body, CS.cone(0.3, 1.0, CAPE_IN, s * 0.62, 2.4, -0.3, 4));
      c.rotation.z = -s * 0.35; c.rotation.x = -0.2; c.scale.z = 0.25;
    });
    napkin(body, 0.85, 0.65, 0, 2.05, 0.92, -0.4);

    ['armL', 'armR'].forEach(function (id, i) {
      var s = i ? 1 : -1;
      var w = P[id] = pivot(body, s * 1.02, 1.6, -0.05);
      add(w, CS.ball(0.32, 0.85, 0.85, PLUME, 0, -0.38, -0.1));
      var wc = new CS.nature.Cards();
      for (var k = 0; k < 8; k++) H.feather(wc, [s * 0.12, -0.85 + k * 0.02, 0.5 - k * 0.15], [s * 0.05, -1, -0.1 - k * 0.1], [s, 0.2, 0], 0.15, 0.75, 0, H.lin(k % 2 ? 0x3fae7a : 0x2f8a6e), 0.06, 3);
      add(w, H.mesh(wc.geometry(), CS.nature.plume()));
      H.coat(w, [0, -0.38, -0.1], [0.33, 0.86, 0.86], NIGHT, { rows: 9, a0: 0.3, a1: 2.7, w: 0.12, len: 0.32 });
    });

    add(body, CS.ball(0.55, 0.62, 0.5, PLUME_L, 0, 2.3, 0.25));
    var head = P.head = pivot(body, 0, 2.95, 0.42);
    add(head, CS.ball(0.52, 0.5, 0.5, PLUME, 0, 0, 0));
    H.coat(head, [0, 0, 0], [0.53, 0.51, 0.51], NIGHT, { rows: 8, a0: 0.3, a1: 2.7, w: 0.06, len: 0.17, skip: function (a, t) { return Math.abs(a) < 0.75 && t > 0.9; } });
    [[-0.28, 0.42, 0.16], [-0.1, 0.55, 0.2], [0.08, 0.62, 0.22], [0.25, 0.55, 0.2], [0.4, 0.4, 0.15]].forEach(function (c) {
      add(head, CS.ball(c[2], c[2] * 1.15, 0.1, COMB, 0, c[1], c[0]));
    });
    var crown = add(head, CS.torus(0.32, 0.05, 0, GOLD, 0, 0.38, -0.28)); crown.rotation.x = Math.PI / 2 - 0.3;
    for (var cpt = 0; cpt < 5; cpt++) {
      var ca = cpt / 5 * Math.PI * 2;
      add(head, CS.cone(0.05, 0.16, GOLD, Math.sin(ca) * 0.3, 0.5, -0.28 + Math.cos(ca) * 0.3, 4));
    }
    [-1, 1].forEach(function (s) {
      var e = add(head, new THREE.Mesh(CS.ball(1, 1, 1).geometry, P.eyeMat));
      e.position.set(s * 0.28, 0.12, 0.36); e.scale.set(0.1, 0.09, 0.06);
      var lid = add(head, CS.box(0.22, 0.06, 0.12, PLUME, s * 0.28, 0.22, 0.38)); lid.rotation.z = s * 0.4;
    });
    add(head, CS.torus(0.13, 0.025, 0, GOLD, 0.28, 0.12, 0.43));        // a monocle
    strut(head, [0.4, 0.05, 0.42], [0.55, -0.6, 0.35], 0.01, 0.01, GOLD);
    var beak = add(head, CS.cone(0.17, 0.52, BEAK, 0, -0.02, 0.66, 10)); beak.rotation.x = Math.PI / 2;
    var jaw = P.jaw = pivot(head, 0, -0.1, 0.36);
    var low = add(jaw, CS.cone(0.12, 0.38, BEAK, 0, -0.02, 0.2, 10)); low.rotation.x = Math.PI / 2; low.scale.y = 0.6;
    [-1, 1].forEach(function (s) { add(head, CS.ball(0.1, 0.18, 0.08, COMB, s * 0.08, -0.38, 0.42)); });
    P.mouth = pivot(head, 0, -0.06, 0.8);
    P.eyes = pivot(head, 0, 0.12, 0.42);
    return { group: g, parts: P, scale: 1.14, arrive: 'drop', lightColor: 0x9dff8a, lightY: 3.8, eyeHex: 0x7dff6a };
  }

  /* Shared with bossmodels.js, which adds its ten to LOOKS. */
  var LOOKS = CS.bossLooks = { dragon: dragon, rooster: rooster };
  CS.bossKit = { add: add, glow: glow, strut: strut, membrane: membrane, fork: fork, knife: knife, napkin: napkin, pivot: pivot, SILVER: SILVER };

  /* ----------------------------------------------------------- the HUD */
  function buildHud() {
    if (hud) return hud;
    var el = document.createElement('div');
    el.id = 'bossHud';
    el.className = 'hidden';
    // the cam is a clear window onto the canvas underneath: the portrait is
    // drawn there, so only the meter below it gets a panel's background
    el.innerHTML = '<div class="bcam"></div><div class="binfo panel"><div class="bname"></div>' +
      '<div class="bmeter"><i></i></div><div class="bcount"></div></div>';
    document.getElementById('hud').appendChild(el);
    hud = { el: el, cam: el.querySelector('.bcam'), name: el.querySelector('.bname'), fill: el.querySelector('.bmeter i'),
      count: el.querySelector('.bcount'), meter: el.querySelector('.bmeter') };
    return hud;
  }

  function showHud() {
    var h = buildHud();
    if (!B) { h.el.classList.add('hidden'); return; }
    h.el.classList.remove('hidden');
    h.name.textContent = B.def.fullName.toUpperCase() + ' · HUNGER';
    h.el.style.setProperty('--boss', B.def.css);
    var f = B.fed / B.need;
    h.fill.style.width = (Math.min(1, f) * 100).toFixed(1) + '%';
    h.count.textContent = B.full ? 'FULL!' : B.fed + ' / ' + B.need + ' COURSES';
  }

  function bumpHud(cls) {
    if (!hud) return;
    hud.el.classList.remove('fed', 'angry');
    void hud.el.offsetWidth;          // restart the animation
    hud.el.classList.add(cls);
  }

  /* --------------------------------------------------------- reactions */
  function say(lines, kind) {
    if (!lines || !lines.length) return;
    CS.ui.toast(B.def.name.toUpperCase() + ': "' + CS.pick(lines) + '"', kind);
  }

  function setState(s, dur) { B.state = s; B.st = 0; B.dur = dur || 0; }

  function worldOf(obj) { return obj.getWorldPosition(new THREE.Vector3()); }

  /* A burst of big soft puffs: dust on landing, smoke, fire, wisps. */
  function cloud(x, y, z, n, o) {
    for (var i = 0; i < n; i++) {
      CS.steam.puff(x + (Math.random() - 0.5) * (o.spread || 1), y + Math.random() * (o.lift || 0.3),
        z + (Math.random() - 0.5) * (o.spread || 1),
        { color: o.color, size: o.size || 0.8, life: o.life || 1.4, rise: o.rise == null ? 0.6 : o.rise,
          opacity: o.opacity || 0.7, grow: o.grow || 2.2, drift: 0.4 });
    }
  }

  function landed() {
    var p = B.g.position;
    B.shake = Math.max(B.shake, 1.0);
    cloud(p.x, 0.2, p.z + 0.6, 14, { color: 0xb8a68a, size: 1.0, spread: 4.5, life: 1.6, rise: 0.4 });
    CS.audio.bossStomp();
    setTimeout(function () { if (B) { CS.audio.bossRoar(B.def.look); setState('roar', 1.6); B.shake = Math.max(B.shake, 0.6); } }, 380);
  }

  /* ------------------------------------------------------------ module */
  CS.bosses = {
    init: function (sc, opts) {
      scene = sc;
      // one light for whichever boss is in, made once and never removed:
      // adding or taking away a light recompiles every material in the scene
      if (!(opts && opts.lowSpec)) {
        light = new THREE.PointLight(0xffffff, 0, 14, 2);
        scene.add(light);
      }
    },

    /* Bring the boss for a boss day in. It arrives at once, during the
       reveal on the day card, so you meet it before you have to feed it. */
    spawn: function (def) {
      CS.bosses.clear();
      var m = LOOKS[def.look]();
      CS.melt(m.group);
      CS.bake(m.group);
      var root = new THREE.Group();
      root.add(m.group);
      m.group.scale.setScalar(m.scale);
      var shadow = CS.models.blobShadow();
      shadow.scale.set(5.5, 1, 4.2);
      shadow.position.y = 0.02;
      root.add(shadow);
      CS.noMirror(root);
      // layer 2 is the boss cam's: it sees the boss and nothing else, lit by
      // the same lights as the kitchen so it looks the same in both
      root.traverse(function (o) { o.layers.enable(2); });
      scene.traverse(function (o) { if (o.isLight) o.layers.enable(2); });
      var top = new THREE.Box3().setFromObject(m.group).max.y;
      var x = CS.DOOR_X, z = CS.OZ - 5.0;
      root.position.set(x, 0, z);
      scene.add(root);
      B = {
        def: def, g: root, model: m.group, m: m, parts: m.parts, shadow: shadow,
        state: 'arrive', st: 0, dur: 0, t: 0, y: 0, vy: 0,
        fed: 0, need: def.courses, full: false, shake: 0, top: top,
        yaw: 0, jaw: 0, glareT: def.glare ? 9 : 0, impatient: 0
      };
      // where it starts from depends on how it travels
      if (m.arrive === 'rise') B.y = -6.5;
      else B.y = m.arrive === 'fly' ? 13 : 16;
      m.group.position.y = B.y;
      if (light) { light.color.copy(CS.linear(m.lightColor)); light.position.set(x, m.lightY, z + 1.6); }
      showHud();
    },

    clear: function () {
      if (B) { scene.remove(B.g); CS.dispose(B.g); }
      B = null;
      flights.forEach(function (f) { scene.remove(f.m); CS.dispose(f.m); });
      flights.length = 0;
      CS.bosses.unstone();
      beams.forEach(function (b) { scene.remove(b.m); });
      beams.length = 0;
      if (light) light.intensity = 0;
      cine.on = false;
      showHud();
    },

    active: function () { return !!B; },
    boss: function () { return B ? B.def : null; },
    full: function () { return !!(B && B.full); },
    fed: function () { return B ? B.fed : 0; },
    need: function () { return B ? B.need : 0; },

    /* How many more courses the rail may ask for: plates already flying
       through the window count as eaten. */
    remaining: function () { return B ? B.need - B.fed - flights.length : 0; },

    ordered: function () {
      if (B && B.state === 'idle' && Math.random() < 0.5) { setState('point', 0.9); }
    },

    /* A course went out of the window: the plate arcs over the counter and
       into the boss's mouth, and only counts once it lands. */
    feed: function (order, plate, from) {
      if (!B) return;
      var m = CS.models.item(plate);
      m.scale.setScalar(1.6);
      CS.noMirror(m);
      var a = from ? new THREE.Vector3(from.x, from.topY + 0.5, from.z) : worldOf(B.parts.mouth);
      m.position.copy(a);
      scene.add(m);
      flights.push({ m: m, a: a, t: 0, dur: 0.75 });
      if (B.state === 'idle' || B.state === 'point') setState('gape', 0.75);
    },

    /* A course went cold on the rail. */
    anger: function () {
      if (!B || B.full) return;
      B.fed = Math.max(0, B.fed - 1);
      setState('roar', 1.6);
      B.shake = Math.max(B.shake, 0.85);
      CS.audio.bossRoar(B.def.look);
      say(B.def.roars, 'bad');
      bumpHud('angry');
      showHud();
    },

    /* The camera for the reveal (on the day card) and the victory lap: a
       slow sway in front of the boss from high in the kitchen, looking up
       at it over the back wall. null when the normal cameras are in charge. */
    showcase: function (on) { cine.on = !!on && !!B; },

    /* Closing time and it is still hungry. */
    sulk: function () { if (B && !B.full) { setState('sulk'); CS.audio.bossRoar(B.def.look); } },

    /* Framed so the whole boss sits in the top half of the screen, clear of
       the card along the bottom: high enough that its feet just show over
       the kitchen's back wall, looking down past them. */
    cinematic: function (time) {
      if (!cine.on || !B) return null;
      var p = B.g.position, a = Math.sin(time * 0.3) * 0.32;
      var r = 19;
      return {
        x: p.x + Math.sin(a) * r, y: 8.5, z: p.z + Math.cos(a) * r,
        lx: p.x, ly: -2.0, lz: p.z
      };
    },

    /* How hard to shake the camera this frame. */
    shake: function () { return B ? B.shake : 0; },

    /* The boss cam in the hunger panel: from the play camera the boss is
       behind the kitchen's back wall, so the HUD carries a live portrait of
       its head and shoulders -- chomping, roaring, glaring -- drawn by
       game.js with a camera that sees only layer 2. */
    portrait: function () {
      if (!B || !hud || hud.el.classList.contains('hidden')) return null;
      var p = B.g.position, ly = B.top - 1.7 + Math.max(0, B.model.position.y);
      return { el: hud.cam, x: p.x, y: ly + 0.35, z: p.z + 8.5, lx: p.x, ly: ly, lz: p.z };
    },

    isStoned: function (st) { return !!st.stoned; },

    unstone: function () {
      stones.forEach(function (s) { s.st.stoned = 0; scene.remove(s.m); });
      stones.length = 0;
    },

    /* `ctx`: stations, the chef (player), and whether the shift is running.
       Runs every frame, behind menus too, so the boss is alive on the day
       card and the result screen. */
    update: function (dt, ctx) {
      updateBeams(dt);
      if (!B) return;
      B.t += dt; B.st += dt;
      B.shake = Math.max(0, B.shake - dt * 1.8);
      var P = B.parts, def = B.def, m = B.m;

      /* ---- arriving ---- */
      if (B.state === 'arrive') {
        if (m.arrive === 'rise') {
          B.y = Math.min(0, B.y + dt * 4.2);
          if (Math.random() < dt * 30) cloud(B.g.position.x, 0.1, B.g.position.z, 1, { color: m.puff || 0x6ff0ff, size: 0.9, spread: 3, opacity: 0.5, rise: 1.4 });
          if (B.y >= 0) { B.y = 0; B.shake = 0.5; CS.audio.bossRoar(def.look); setState('roar', 1.6); }
        } else {
          var gr = m.arrive === 'fly' ? 9 : 34;
          B.vy -= gr * dt;
          if (m.arrive === 'fly') B.vy = Math.max(B.vy, -7);       // wings out, coming in to land
          B.y += B.vy * dt;
          if (B.y <= 0) { B.y = 0; B.vy = 0; setState('idle'); landed(); }
        }
      } else if (B.dur && B.st >= B.dur) {
        setState(B.full ? 'happy' : 'idle');
      }

      /* ---- watching the chef: the head turns to follow Biscuit round the kitchen ---- */
      var want = 0;
      if (ctx.player) {
        want = Math.atan2(ctx.player.x - B.g.position.x, ctx.player.z - B.g.position.z);
        want = CS.clamp(want, -0.75, 0.75);
      }
      if (B.state === 'happy') want = Math.sin(B.t * 2) * 0.5;
      if (B.state === 'sulk') want = -0.55;
      B.yaw += (want - B.yaw) * Math.min(1, dt * 2.5);
      P.head.rotation.y = B.yaw;
      P.head.rotation.x = 0.18 + (B.state === 'roar' ? -0.35 : 0);

      /* ---- breathing ---- */
      var br = Math.sin(B.t * 1.6);
      P.body.scale.set(1 - br * 0.012, 1 + br * 0.022, 1 - br * 0.012);

      /* ---- impatience: a course on the rail is about to go cold ---- */
      var urgent = 0;
      CS.orders.list.forEach(function (o) { if (o.boss && o.left / o.limit < 0.3) urgent = 1; });
      B.impatient += (urgent - B.impatient) * Math.min(1, dt * 3);

      /* ---- jaw, arms and the whole body, by state ---- */
      var jaw = 0.04 + Math.max(0, Math.sin(B.t * 0.7)) * 0.04;
      var lx = Math.sin(B.t * 1.1) * 0.08, rx = -Math.sin(B.t * 1.1) * 0.08;
      var lz = -0.12, rz = 0.12, bounce = 0, spin = 0;
      if (B.impatient > 0.1 && B.state === 'idle') {
        // drumming on its belly, glaring at the window
        rx = -0.9 - Math.abs(Math.sin(B.t * 7)) * 0.5 * B.impatient;
        lx = -0.9 - Math.abs(Math.cos(B.t * 7)) * 0.5 * B.impatient;
      }
      switch (B.state) {
        case 'arrive':
          lx = rx = -2.2; lz = -0.6; rz = 0.6;
          break;
        case 'point':
          rx = -1.6 + Math.sin(B.st * 8) * 0.1;
          break;
        case 'gape':
          jaw = 0.65; lx = rx = -1.2;
          break;
        case 'eat':
          jaw = Math.abs(Math.sin(B.st * 15)) * 0.55;
          lx = -1.4 - Math.sin(B.st * 15) * 0.2; rx = -1.4 + Math.sin(B.st * 15) * 0.2;
          bounce = Math.abs(Math.sin(B.st * 7.5)) * 0.08;
          break;
        case 'roar':
          var k = Math.min(1, B.st * 5) * Math.min(1, (B.dur - B.st) * 3);
          jaw = 0.9 * k; lx = rx = -2.5 * k; lz = -0.7 * k; rz = 0.7 * k;
          if (Math.random() < dt * 14) {
            var mp = worldOf(P.mouth);
            if (def.look === 'dragon') {
              cloud(mp.x, mp.y + 0.2, mp.z + 0.4, 1, { color: CS.pick([0xff7a1e, 0xffb23a, 0xff4a1a]), size: 0.6, spread: 0.5, rise: 3.2, life: 0.9, opacity: 0.9 });
            } else {
              cloud(mp.x, mp.y, mp.z + 0.3, 1, { color: m.puff || 0xf4efe4, size: 0.4, spread: 0.6, rise: 1.6, life: 0.7, opacity: 0.45 });
            }
          }
          break;
        case 'sulk':
          // arms folded, looking away: it is not leaving, and it is not impressed
          lx = rx = -1.35; lz = 0.55; rz = -0.55; jaw = 0.02;
          break;
        case 'glare':
          jaw = 0.2; P.head.rotation.x = 0.3;
          break;
        case 'happy':
          bounce = Math.abs(Math.sin(B.st * 5)) * 0.45;
          lx = rx = -2.6 + Math.sin(B.st * 10) * 0.3; lz = -0.5; rz = 0.5;
          jaw = 0.35 + Math.sin(B.st * 10) * 0.2;
          spin = Math.sin(B.st * 2.5) * 0.25;
          if (Math.random() < dt * 8) {
            var hp = B.g.position;
            CS.fx.burst(hp.x + (Math.random() - 0.5) * 4, 4 + Math.random() * 2, hp.z + 1, 3,
              { color: CS.pick([0xffd464, 0xff9db2, 0xfff2c8]), life: 1.2, vy: 2.5, g: -2 });
          }
          break;
      }
      B.jaw += (jaw - B.jaw) * Math.min(1, dt * 14);
      P.jaw.rotation.x = B.jaw;
      function ease(o, k, v) { o.rotation[k] += (v - o.rotation[k]) * Math.min(1, dt * 9); }
      var pose = m.pose || {};
      ease(P.armL, 'x', lx + (pose.lx || 0)); ease(P.armR, 'x', rx + (pose.rx || 0));
      ease(P.armL, 'z', lz + (pose.lz || 0)); ease(P.armR, 'z', rz + (pose.rz || 0));

      var hover = m.float ? 0.25 + Math.sin(B.t * 1.4) * 0.18 : 0;
      B.model.position.y = B.y + bounce + hover;
      B.model.rotation.y = spin;
      var sh = Math.max(0.25, 1 - Math.max(0, B.y + hover) / 12);
      B.shadow.scale.set(5.5 * sh, 1, 4.2 * sh);

      /* ---- the look's own details ---- */
      var eyeK = 0.85 + Math.sin(B.t * 3) * 0.15;
      if (def.look === 'dragon') {
        var flap = B.state === 'arrive' ? Math.sin(B.t * 9) * 0.7 : (B.state === 'roar' || B.state === 'happy' ? Math.sin(B.t * 6) * 0.45 : Math.sin(B.t * 0.9) * 0.08);
        P.wingL.rotation.z = -0.15 + flap; P.wingR.rotation.z = 0.15 - flap;
        P.wingL.rotation.y = 0.35; P.wingR.rotation.y = -0.35;
        P.tail.rotation.y = Math.sin(B.t * 0.8) * 0.12;
        if (Math.random() < dt * 1.2) {
          var n = worldOf(P.nose);
          cloud(n.x, n.y, n.z, 1, { color: 0x4a4048, size: 0.35, spread: 0.2, rise: 1.0, life: 1.6, opacity: 0.5 });
        }
      } else if (def.look === 'rooster') {
        P.tail.rotation.y = Math.sin(B.t * 0.7) * 0.1;
        if (B.state === 'glare') eyeK = 2.2;
      }
      if (m.anim) m.anim(B, B.t, dt, { cloud: cloud, worldOf: worldOf });
      if (P.eyeMat) P.eyeMat.color.copy(CS.linear(m.eyeHex || (def.look === 'dragon' ? 0xffb21e : 0xffe27a))).multiplyScalar(eyeK);
      if (light) light.intensity = B.state === 'roar' ? 1.4 : 0.55;

      /* ---- courses flying in through the window ---- */
      for (var i = flights.length - 1; i >= 0; i--) {
        var f = flights[i];
        f.t += dt;
        var u = Math.min(1, f.t / f.dur), to = worldOf(P.mouth);
        f.m.position.lerpVectors(f.a, to, u);
        f.m.position.y += Math.sin(u * Math.PI) * 2.6;
        f.m.rotation.y += dt * 9;
        f.m.scale.setScalar(1.6 * (1 - u * 0.55));
        if (u >= 1) {
          scene.remove(f.m); CS.dispose(f.m);
          flights.splice(i, 1);
          B.fed++;
          CS.fx.burst(to.x, to.y, to.z + 0.3, 14, { color: CS.pick([0xf0b53c, 0xd99a4e, 0x6fbf3a]), life: 0.7, vy: 1.6 });
          CS.audio.bossChomp();
          if (B.fed >= B.need) {
            B.full = true;
            setState('happy');
            CS.audio.bossRoar(def.look);
            B.shake = 0.5;
          } else {
            setState('eat', 1.1);
            if (Math.random() < 0.6) say(def.cheers, 'tip');
          }
          bumpHud('fed');
          showHud();
        }
      }

      /* ---- glares, splats and tractor beams ---- */
      if (def.glare && ctx.playing && !B.full && B.state !== 'arrive') {
        B.glareT -= dt;
        if (B.glareT <= 0) {
          B.glareT = def.glare.every * (0.85 + Math.random() * 0.3);
          glare(ctx.stations);
        }
      }
      for (var s = stones.length - 1; s >= 0; s--) {
        var stn = stones[s];
        stn.st.stoned -= dt;
        // the stone shivers as it is about to crack
        stn.m.position.x = stn.st.x + (stn.st.stoned < 1.2 ? Math.sin(B.t * 60) * 0.03 : 0);
        if (stn.st.stoned <= 0 || !ctx.playing) {
          stn.st.stoned = 0;
          scene.remove(stn.m);
          CS.fx.burst(stn.st.x, stn.st.topY + 0.3, stn.st.z, 16, { color: stn.hex, life: 0.7, vy: 2.0 });
          CS.audio.stoneCrack();
          stones.splice(s, 1);
        }
      }
    }
  };

  /* Put one station out of action -- stone, caramel, mud, ice, it depends
     whose island this is: never the window or the bin, and never a
     fryer with something in it -- burning a basket you could not reach
     would be cruel, not hard. */
  var GLARE_TYPES = ['counter', 'crate', 'plates', 'buns', 'topping', 'sauce', 'cups', 'fryer'];
  function glare(stations) {
    var pick = stations.filter(function (st) {
      if (GLARE_TYPES.indexOf(st.type) < 0 || st.stoned) return false;
      if (st.type === 'fryer' && (st.item || st.cook)) return false;
      return true;
    });
    if (!pick.length) return;
    var st = CS.pick(pick);
    var G = B.def.glare, hue = G.beam || 0x7dff6a;
    setState('glare', 0.9);
    CS.audio.glare();
    var eye = worldOf(B.parts.eyes || B.parts.mouth);
    var to = new THREE.Vector3(st.x, st.topY + 0.3, st.z);
    var dir = to.clone().sub(eye), len = dir.length();
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, len, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: CS.linear(hue), transparent: true, opacity: 0.85, depthWrite: false }));
    beam.position.copy(eye).add(to).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(UP, dir.normalize());
    CS.noMirror(beam);
    scene.add(beam);
    beams.push({ m: beam, t: 0 });

    var h = Math.max(0.6, st.topY + 0.12);
    var rock = CS.box(CS.TILE * 0.98, h, CS.TILE * 0.98, { color: G.block || 0x8f8a85, rough: G.block ? 0.4 : 1.0, opacity: G.block ? 0.8 : 0.88 }, st.x, h / 2, st.z);
    rock.castShadow = false;
    scene.add(rock);
    st.stoned = G.dur;
    stones.push({ st: st, m: rock, hex: G.block || 0x9a948c });
    CS.fx.burst(st.x, st.topY + 0.4, st.z, 18, { color: hue, life: 0.6, vy: 2.2 });
    var nm = st.def && st.def.name ? st.def.name : st.type;
    CS.ui.toast(B.def.name.toUpperCase() + ' ' + (G.verb || 'TURNED THE') + ' ' + nm.toUpperCase() + ' ' + (G.tail || 'TO STONE!'), 'bad');
  }

  function updateBeams(dt) {
    for (var i = beams.length - 1; i >= 0; i--) {
      var b = beams[i];
      b.t += dt;
      b.m.material.opacity = Math.max(0, 0.85 * (1 - b.t / 0.6));
      if (b.t >= 0.6) { scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); beams.splice(i, 1); }
    }
  }
})(window.CS);
