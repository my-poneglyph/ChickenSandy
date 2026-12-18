/* What the Twelve Isles look like.

   Two things live here, both keyed by a world's id (see worlds.js):

     KITS     the trees, bushes, lamps, stalls and landmarks of each island,
              built in code out of the usual smooth primitives. grounds.js
              plants them full size round the shop and worldmap.js plants the
              very same pieces in miniature on the map, so the island you
              walk onto is the island you end up cooking on.
     PAINT    each island's view as a flat picture: what shows through the
              kitchen window, and the backdrop behind the story cards.

   Every piece is drawn at the origin; Bag.at() stamps it somewhere. A Bag
   collects loose tinted meshes and bakes them into at most three -- plain,
   stony and glowing -- so a whole island is a handful of draw calls.      */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  function hash(n) { var s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); }
  function of(list, i) { return list[((Math.floor(i) % list.length) + list.length) % list.length]; }

  /* ------------------------------------------------------------- the bag */
  var MAT = null;
  function mats() {
    if (!MAT) {
      MAT = {
        // a shade under full brightness, so the lit kitchen is what the eye goes to
        paint: CS.mat({ color: 0xe4e4e4, rough: 0.82, vc: true }),
        stone: CS.mat({ color: 0xd4d4d4, tex: 'grain', rough: 0.88, vc: true }),
        glow: CS.mat({ color: 0xffffff, basic: true, vc: true })
      };
    }
    return MAT;
  }

  var low = null;      // a lighter sphere than the models use: scenery has hundreds
  function ballMesh() {
    if (!low) low = new THREE.SphereGeometry(1, 14, 10);
    return new THREE.Mesh(low, undefined);
  }

  function Bag() { this.paint = []; this.stone = []; this.glow = []; }
  Bag.prototype.push = function (m, hex, o) {
    o = o || {};
    m.userData.tint = CS.linear(hex);
    if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
    this[o.glow ? 'glow' : (o.stone ? 'stone' : 'paint')].push(m);
    return m;
  };
  Bag.prototype.box = function (w, h, d, hex, x, y, z, o) {
    var b = { round: o && o.round != null ? o.round : 0.04 };
    return this.push(CS.box(w, h, d, b, x, y, z), hex, o);
  };
  Bag.prototype.ball = function (rx, ry, rz, hex, x, y, z, o) {
    var m = ballMesh();
    m.position.set(x || 0, y || 0, z || 0);
    this.push(m, hex, o);
    m.scale.set(rx, ry, rz);
    return m;
  };
  Bag.prototype.cyl = function (rt, rb, h, hex, x, y, z, o) {
    return this.push(CS.cyl(rt, rb, h, {}, x, y, z, (o && o.seg) || 10), hex, o);
  };
  Bag.prototype.cone = function (r, h, hex, x, y, z, o) {
    return this.push(CS.cone(r, h, {}, x, y, z, (o && o.seg) || 9), hex, o);
  };
  Bag.prototype.ring = function (R, tube, arc, hex, x, y, z, o) {
    return this.push(CS.torus(R, tube, arc, {}, x, y, z), hex, o);
  };
  /* Draw something at the origin, then stand it at (x, z), turned and sized. */
  Bag.prototype.at = function (x, z, s, ry, fn, y) {
    var self = this, names = ['paint', 'stone', 'glow'];
    var from = names.map(function (n) { return self[n].length; });
    fn(this);
    var M = new THREE.Matrix4().compose(new THREE.Vector3(x, y || 0, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0),
      new THREE.Vector3(s, s, s));
    names.forEach(function (n, k) {
      for (var i = from[k]; i < self[n].length; i++) {
        var m = self[n][i];
        m.updateMatrix();
        m.matrix.premultiply(M);
        m.matrix.decompose(m.position, m.quaternion, m.scale);
      }
    });
    return this;
  };
  /* Bake it all down and hang it on `root`. */
  Bag.prototype.bake = function (root, receive) {
    var M = mats(), out = [], self = this;
    ['paint', 'stone', 'glow'].forEach(function (n) {
      if (!self[n].length) return;
      var m = CS.merge(self[n], M[n]);
      m.castShadow = false;
      m.receiveShadow = !!receive && n !== 'glow';
      m.geometry.userData.baked = true;        // so CS.dispose() frees it
      root.add(m);
      out.push(m);
    });
    this.paint = []; this.stone = []; this.glow = [];
    return out;
  };

  /* ------------------------------------------------------- shared pieces */
  function leafy(c, i, greens, trunk) {
    c.cyl(0.16, 0.24, 1.5, trunk || 0x7a5232, 0, 0.75, 0, { seg: 8 });
    [[0, 2.1, 0, 1.0], [0.55, 1.75, 0.2, 0.75], [-0.5, 1.8, -0.15, 0.8], [0.05, 2.65, -0.1, 0.7]].forEach(function (b, k) {
      c.ball(b[3], b[3] * 0.9, b[3], of(greens, i + k), b[0], b[1], b[2]);
    });
  }
  function firs(c, hex, snow) {
    c.cyl(0.13, 0.18, 0.9, 0x6a4428, 0, 0.45, 0, { seg: 8 });
    [[1.1, 1.3, 1.2], [0.85, 1.1, 2.0], [0.55, 0.9, 2.7]].forEach(function (k) {
      c.cone(k[0], k[1], hex, 0, k[2], 0);
      if (snow) c.cone(k[0] * 0.72, k[1] * 0.6, 0xffffff, 0, k[2] + k[1] * 0.22, 0);
    });
  }
  function clump(c, hexes, i, extra) {
    var h = of(hexes, i);
    c.ball(0.62, 0.48, 0.55, h, 0, 0.36, 0);
    c.ball(0.4, 0.34, 0.4, CS.shade(h, 12), 0.42, 0.28, 0.1);
    if (extra) extra(c, h);
  }
  function bedOf(c, i, edge, soil, fn) {
    c.box(3.2, 0.24, 0.9, edge, 0, 0.12, 0, { stone: true });
    c.box(3.0, 0.06, 0.7, soil, 0, 0.25, 0, { round: 0 });
    for (var k = 0; k < 7; k++) fn(c, -1.32 + k * 0.44, (hash(k + i * 7) - 0.5) * 0.35, k);
  }
  function flower(c, x, z, hex, h) {
    h = h || 0.4;
    c.ball(0.12, 0.12, 0.12, 0x4f8a34, x, h, z);
    c.ball(0.1, 0.08, 0.1, hex, x, h + 0.13, z);
  }
  function post(c, hex, glowHex, shape) {
    c.cyl(0.07, 0.1, 2.6, hex, 0, 1.3, 0, { seg: 8 });
    c.cyl(0.22, 0.26, 0.12, hex, 0, 0.06, 0, { seg: 8 });
    c.ball(0.2, 0.23, 0.2, glowHex, 0, 2.76, 0, { glow: true });
    if (shape !== 'bare') c.cone(0.28, 0.2, hex, 0, 3.02, 0, { seg: 6 });
  }
  function stallOf(c, wood, stripe, cream, goods) {
    [[-1.3, -0.7], [1.3, -0.7], [-1.3, 0.7], [1.3, 0.7]].forEach(function (p) { c.box(0.14, 2.3, 0.14, wood, p[0], 1.15, p[1]); });
    c.box(2.8, 0.9, 1.0, CS.shade(wood, 18), 0, 0.45, 0.4);
    for (var i = 0; i < 6; i++) c.box(0.48, 0.08, 1.9, i % 2 ? cream : stripe, -1.2 + i * 0.48, 2.35, 0.1, { rx: 0.18, round: 0.02 });
    for (var k = 0; k < 9; k++) c.ball(0.13, 0.13, 0.13, of(goods, k), -1.0 + k * 0.25, 0.98, 0.25 + (k % 2) * 0.2);
  }
  function fenceRun(c, len, hex) {
    var n = Math.round(len / 1.1);
    for (var i = 0; i <= n; i++) c.box(0.14, 0.8, 0.14, hex, -len / 2 + len * i / n, 0.4, 0);
    [0.3, 0.6].forEach(function (y) { c.box(len, 0.08, 0.06, hex, 0, y, 0, { round: 0 }); });
  }
  function rock(c, hex, i, s) {
    s = s || 1;
    c.ball(0.9 * s, 0.6 * s, 0.7 * s, hex, 0, 0.3 * s, 0, { stone: true, ry: hash(i) * 3 });
    c.ball(0.5 * s, 0.4 * s, 0.5 * s, CS.shade(hex, -14), 0.7 * s, 0.2 * s, 0.3 * s, { stone: true });
  }
  function mushroom(c, h, r, cap, spots, glow) {
    c.cyl(r * 0.28, r * 0.36, h, 0xf3e6cf, 0, h / 2, 0);
    c.ball(r, r * 0.62, r, cap, 0, h, 0, { glow: glow });
    c.cyl(r * 0.96, r * 0.8, 0.06, 0xf8f0e0, 0, h - 0.04, 0, { seg: 14 });
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * 6.28, k = 0.55;
      c.ball(r * 0.15, r * 0.08, r * 0.15, spots, Math.sin(a) * r * k, h + r * 0.5, Math.cos(a) * r * k, { glow: glow });
    }
  }
  function mountain(c, r, h, hex, cap, capHex) {
    c.cone(r, h, hex, 0, h / 2, 0, { stone: true, seg: 7 });
    if (cap) c.cone(r * cap, h * cap, capHex, 0, h * (1 - cap / 2) + 0.05, 0, { stone: true, seg: 7 });
  }

  /* ---------------------------------------------------------- the kits
     tree     a middling plant, about 3 tall       lamp   a light on a post
     tall     what stands behind, 3 to 5 tall      stall  something by the path
     bush     a low clump against the shop walls   centre the thing in the middle
     bed      a 3.2 x 0.9 bed                      prop   small scattered things
     landmark the big one on the horizon, up to 18 tall                    */
  var K = CS.KITS = {};

  K.farm = {
    tree: function (c, i) {
      leafy(c, i, [0x5a9a3a, 0x6aaa44, 0x4c8a30]);
      if (i % 2) [[0.6, 2.2, 0.6], [-0.6, 2.0, 0.5], [0.1, 2.6, 0.6], [0.5, 1.6, 0.8]].forEach(function (a) { c.ball(0.12, 0.12, 0.12, 0xd8402f, a[0], a[1], a[2]); });
    },
    tall: function (c, i) { leafy(c, i, [0x4f8a34, 0x5c9a3c, 0x447a2e]); },
    bush: function (c, i) {
      clump(c, [0x5a9640, 0x4c8436, 0x66a648], i);
      [0, 1, 2].forEach(function (k) { c.ball(0.08, 0.08, 0.08, of([0xffffff, 0xffb0c8, 0xf6d24a], i + k), -0.3 + k * 0.3, 0.72 - k % 2 * 0.1, 0.3); });
    },
    bed: function (c, i) { bedOf(c, i, 0xc8a27a, 0x5a3e2a, function (c, x, z, k) { flower(c, x, z, of([0xe8546a, 0xf3c33c, 0xffffff, 0xb07ae0, 0xff8a3c], k + i)); }); },
    lamp: function (c) { post(c, 0x7a5232, 0xffd27a); },
    stall: function (c, i) {
      if (i % 2) { stallOf(c, 0x8a5a33, 0xc8503e, 0xfaf3e6, [0xd6402f, 0xf3c33c, 0x6fbf3a, 0xe8892a]); return; }
      // a hay cart
      c.box(2.4, 0.2, 1.4, 0x9a6a3c, 0, 0.7, 0); c.ball(1.15, 0.75, 0.7, 0xe8c860, 0, 1.0, 0);
      [-0.8, 0.8].forEach(function (x) { c.ring(0.45, 0.07, 0, 0x6a4428, x, 0.45, 0.78); c.box(0.8, 0.06, 0.06, 0x6a4428, x, 0.45, 0.78); });
      c.box(0.1, 0.1, 1.6, 0x7a5232, 1.2, 0.7, 1.2, { ry: 0.3 });
    },
    centre: function (c) {          // the duck pond and its well
      c.cyl(2.3, 2.4, 0.2, 0xa9a090, 0, 0.1, 0, { seg: 22, stone: true }); c.cyl(2.05, 2.05, 0.06, 0x5ab0d8, 0, 0.22, 0, { seg: 22 });
      [[0.6, 0.5, 1], [-0.7, 0.2, -1], [0.1, -0.8, 1]].forEach(function (d) {
        c.ball(0.26, 0.18, 0.34, 0xffffff, d[0], 0.36, d[1]); c.ball(0.14, 0.14, 0.14, 0xffffff, d[0], 0.62, d[1] + 0.24); c.cone(0.05, 0.14, 0xf0902a, d[0], 0.6, d[1] + 0.44, { rx: 1.57 });
      });
      [0, 1, 2].forEach(function (k) { c.cyl(0.02, 0.03, 1.0, 0x6a9a3a, 1.7 - k * 0.15, 0.6, -0.9 + k * 0.2, { seg: 5 }); c.ball(0.05, 0.16, 0.05, 0x7a4a2a, 1.7 - k * 0.15, 1.1, -0.9 + k * 0.2); });
    },
    prop: function (c, i) {
      if (i % 3 === 0) { c.cyl(0.55, 0.55, 1.0, 0xe8c860, 0, 0.55, 0, { rz: 1.5708, seg: 14 }); }
      else if (i % 3 === 1) { fenceRun(c, 3.3, 0xfaf3e6); }
      else {          // a scarecrow, or a row of sunflowers
        [-0.6, 0, 0.6].forEach(function (x, k) { c.cyl(0.04, 0.05, 1.5, 0x5a8a34, x, 0.75, 0, { seg: 6 }); c.ball(0.34, 0.34, 0.06, 0xf6c22a, x, 1.6, 0.04); c.ball(0.16, 0.16, 0.08, 0x6a4020, x, 1.6, 0.08); });
      }
    },
    landmark: function (c) {        // the red barn, its silo and the windmill
      c.box(9, 5, 7, 0xc2402e, 0, 2.5, 0); c.box(9.2, 0.3, 7.2, 0xfaf3e6, 0, 0.5, 0);
      c.box(5.4, 0.35, 7.8, 0x7a4a3a, -2.4, 6.3, 0, { rz: 0.62 }); c.box(5.4, 0.35, 7.8, 0x7a4a3a, 2.4, 6.3, 0, { rz: -0.62 });
      c.box(5.4, 4.0, 6.8, 0xc2402e, 0, 5.2, 0, { rz: 0.7854 });
      c.box(2.6, 3.2, 0.2, 0xfaf3e6, 0, 1.7, 3.5); c.box(2.2, 2.8, 0.26, 0x9a2e20, 0, 1.6, 3.5);
      c.box(0.2, 3.6, 0.3, 0xfaf3e6, 0, 1.6, 3.5, { rz: 0.66 }); c.box(0.2, 3.6, 0.3, 0xfaf3e6, 0, 1.6, 3.5, { rz: -0.66 });
      c.box(1.1, 1.1, 0.2, 0xffd88a, 0, 5.6, 3.5, { glow: true });
      c.cyl(1.6, 1.6, 9, 0xd8d4cc, 7.2, 4.5, -1, { seg: 18, stone: true }); c.ball(1.65, 1.3, 1.65, 0x8a98a8, 7.2, 9, -1);
      c.cyl(0.9, 1.7, 8, 0xf2e8d4, -10, 4, 0, { seg: 12 }); c.cone(1.4, 1.6, 0xb5482f, -10, 8.7, 0, { seg: 12 });
      for (var k = 0; k < 4; k++) c.box(0.8, 5.0, 0.1, 0xfffaf0, -10 + Math.sin(k * 1.5708 + 0.4) * 2.5, 7.6 + Math.cos(k * 1.5708 + 0.4) * 2.5, 1.7, { rz: -(k * 1.5708 + 0.4) });
    }
  };

  var SWEETS = [0xff6a9a, 0xffc83a, 0x7ad87a, 0x6ac0ff, 0xc08aff, 0xff9a4a];
  function lolly(c, i, h, r) {
    c.cyl(0.09, 0.09, h, 0xffffff, 0, h / 2, 0, { seg: 8 });
    c.ball(r, r, r * 0.35, of(SWEETS, i), 0, h + r * 0.7, 0);
    c.ring(r * 0.62, r * 0.12, 0, 0xffffff, 0, h + r * 0.7, 0, { sz: 3.2 });
    c.ball(r * 0.26, r * 0.26, r * 0.42, 0xffffff, 0, h + r * 0.7, 0);
  }
  function cane(c, h, hook) {
    for (var k = 0; k < 8; k++) c.cyl(0.16, 0.16, h / 8, k % 2 ? 0xffffff : 0xe8304a, 0, h / 16 + k * h / 8, 0, { seg: 10 });
    c.ring(0.5, 0.16, Math.PI, 0xe8304a, 0.5, h, 0);
    if (hook) c.ball(0.22, 0.26, 0.22, 0xfff0a0, 1.0, h - 0.35, 0, { glow: true });
  }
  K.candy = {
    tree: function (c, i) { if (i % 3 === 2) cane(c, 2.6); else lolly(c, i, 1.8, 0.85); },
    tall: function (c, i) {          // cotton-candy trees
      c.cyl(0.14, 0.2, 2.0, 0xfff4e0, 0, 1.0, 0, { seg: 8 });
      [[0, 2.5, 1.1], [0.6, 2.1, 0.8], [-0.6, 2.2, 0.8], [0, 3.3, 0.75]].forEach(function (b) { c.ball(b[2], b[2] * 0.85, b[2], of([0xffa8d0, 0xa8d8ff, 0xd8b8ff], i), b[0], b[1], 0); });
    },
    bush: function (c, i) {          // gumdrops
      [[0, 0, 0.5], [0.6, 0.15, 0.36], [-0.5, 0.2, 0.32]].forEach(function (g, k) { c.ball(g[2], g[2] * 1.3, g[2], of(SWEETS, i + k), g[0], 0.1, g[1]); });
    },
    bed: function (c, i) { bedOf(c, i, 0xffe0b0, 0x7a4630, function (c, x, z, k) { c.cyl(0.03, 0.03, 0.4, 0xffffff, x, 0.45, z, { seg: 5 }); c.ball(0.15, 0.15, 0.07, of(SWEETS, k + i), x, 0.72, z); }); },
    lamp: function (c) { cane(c, 2.5, true); },
    stall: function (c, i) {
      // a cupcake the size of a shed
      c.cyl(1.2, 0.85, 1.2, of([0xff9ac0, 0x9ad0ff], i), 0, 0.6, 0, { seg: 14 });
      c.ball(1.35, 0.6, 1.35, 0xfff4f8, 0, 1.4, 0); c.ball(1.0, 0.55, 1.0, 0xffe4f0, 0, 1.9, 0); c.ball(0.6, 0.5, 0.6, 0xfff4f8, 0, 2.4, 0);
      c.ball(0.26, 0.26, 0.26, 0xe8203a, 0, 2.95, 0);
      for (var k = 0; k < 10; k++) c.box(0.2, 0.06, 0.06, of(SWEETS, k), Math.sin(k * 2.4) * 1.0, 1.85 - k % 3 * 0.1, Math.cos(k * 2.4) * 1.0, { ry: k });
    },
    centre: function (c) {           // a chocolate fountain
      c.cyl(2.1, 2.2, 0.5, 0xffd0e4, 0, 0.25, 0, { seg: 22 }); c.cyl(1.9, 1.9, 0.06, 0x6a3a20, 0, 0.5, 0, { seg: 22 });
      c.cyl(0.4, 0.5, 1.3, 0x7a4428, 0, 1.0, 0); c.cyl(1.1, 0.7, 0.24, 0xffd0e4, 0, 1.5, 0, { seg: 18 }); c.cyl(1.0, 1.0, 0.05, 0x6a3a20, 0, 1.64, 0, { seg: 18 });
      c.cyl(0.3, 0.35, 0.8, 0x7a4428, 0, 2.0, 0); c.ball(0.5, 0.4, 0.5, 0x8a5030, 0, 2.45, 0);
    },
    prop: function (c, i) {
      if (i % 3 === 0) { c.ball(0.5, 0.5, 0.5, of(SWEETS, i), 0, 0.5, 0); c.cone(0.4, 0.5, of(SWEETS, i), 0.7, 0.5, 0, { rz: 1.57 }); c.cone(0.4, 0.5, of(SWEETS, i), -0.7, 0.5, 0, { rz: -1.57 }); }
      else if (i % 3 === 1) { c.ring(0.6, 0.28, 0, 0xe0a860, 0, 0.75, 0); c.ring(0.6, 0.3, 0, 0xff8ab8, 0, 0.75, 0.06, { sz: 0.7 }); }
      else lolly(c, i, 1.0, 0.5);
    },
    landmark: function (c) {         // the gingerbread palace, iced
      c.box(9, 6, 6, 0xb8743a, 0, 3, 0); c.cone(7, 5, 0xfff4f8, 0, 8.4, 0, { seg: 4, ry: 0.785 });
      c.box(1.8, 3, 0.3, 0x7a4424, 0, 1.5, 3); c.ball(1.0, 1.0, 0.2, 0xffe070, 0, 4.4, 3, { glow: true });
      [-3, 3].forEach(function (x) { c.box(1.4, 1.4, 0.2, 0xffe070, x, 3.2, 3.02, { glow: true }); });
      for (var k = 0; k < 9; k++) c.ball(0.4, 0.4, 0.4, of(SWEETS, k), -4.4 + k * 1.1, 6.1, 3.1);
      [-6, 6].forEach(function (x, i) { c.cyl(1.4, 1.6, 9, 0xffb8d8, x, 4.5, -1, { seg: 14 }); c.cone(2.1, 4, of(SWEETS, i + 3), x, 11, -1, { seg: 14 }); c.ball(0.5, 0.5, 0.5, 0xffffff, x, 13.1, -1); });
      c.at(-10.5, 1, 2.4, 0, function () { lolly(c, 0, 2.6, 1.1); }); c.at(10.5, 1, 2.2, 0, function () { lolly(c, 3, 2.4, 1.2); });
    }
  };

  function palm(c, i, h) {
    h = h || 3.2;
    var lean = (hash(i) - 0.5) * 0.9;
    for (var k = 0; k < 6; k++) c.cyl(0.14, 0.18, h / 6 + 0.06, k % 2 ? 0xa87a4a : 0x9a6c3e, lean * Math.pow(k / 5, 2), h / 12 + k * h / 6, 0, { seg: 8 });
    for (var f = 0; f < 7; f++) {
      var a = f / 7 * 6.28;
      [0.5, 1.05].forEach(function (d, j) { c.ball(0.5, 0.07, 0.22, j ? 0x4aa04a : 0x3c9040, lean + Math.cos(a) * d, h + 0.12 - j * 0.28, -Math.sin(a) * d, { ry: a, rz: 0 }); });
    }
    [0, 2, 4].forEach(function (a) { c.ball(0.15, 0.15, 0.15, 0x6a4424, lean + Math.cos(a) * 0.2, h - 0.12, Math.sin(a) * 0.2); });
  }
  function shell(c, hex) { for (var k = 0; k < 5; k++) c.ball(0.12, 0.34, 0.1, k % 2 ? hex : CS.shade(hex, 20), (k - 2) * 0.15, 0.28 - Math.abs(k - 2) * 0.04, 0, { rz: -(k - 2) * 0.32 }); }
  K.beach = {
    tree: function (c, i) { palm(c, i); },
    tall: function (c, i) { palm(c, i + 3, 4.2); },
    bush: function (c, i) { if (i % 2) { clump(c, [0x7ab85a, 0x68a850], i); return; } rock(c, 0xd8c8a8, i, 0.6); c.at(0.5, 0.5, 0.7, 0.3, function () { shell(c, of([0xffa08a, 0xffd0a0, 0xf8b0d0], i)); }); },
    bed: function (c, i) { bedOf(c, i, 0xf0e0c0, 0xe8cc98, function (c, x, z, k) { c.at(x, z, 0.6, k, function () { if (k % 2) shell(c, of([0xff9a8a, 0xffc890, 0xc8a0f0], k)); else { for (var s = 0; s < 5; s++) c.ball(0.1, 0.06, 0.24, 0xff8a5a, Math.sin(s * 1.257) * 0.18, 0.1, Math.cos(s * 1.257) * 0.18, { ry: s * 1.257 }); } }, 0.26); }); },
    lamp: function (c) { c.cyl(0.07, 0.1, 2.5, 0xa8844a, 0, 1.25, 0, { seg: 8 }); c.cyl(0.22, 0.1, 0.4, 0x6a4a2a, 0, 2.6, 0); c.cone(0.2, 0.5, 0xffa030, 0, 2.95, 0, { glow: true }); c.cone(0.11, 0.3, 0xffe080, 0, 2.95, 0.08, { glow: true }); },
    stall: function (c, i) {
      if (i % 2) { stallOf(c, 0xc8a070, 0x2a9ab8, 0xffffff, [0xffa030, 0x7ad04a, 0xff6a6a]); return; }
      // parasol and deckchairs
      c.cyl(0.06, 0.06, 2.4, 0xf6f0e0, 0, 1.2, 0, { seg: 8 });
      c.cone(1.7, 0.8, of([0xe8546a, 0xf0a030], i / 2), 0, 2.5, 0, { seg: 10 }); c.cone(1.2, 0.58, 0xffffff, 0, 2.66, 0, { seg: 10 });
      [-1, 1].forEach(function (s) { c.box(0.7, 0.08, 1.2, 0x3ab0d0, s * 1.0, 0.4, 0.4, { rx: 0.1 }); c.box(0.7, 0.08, 1.0, 0x3ab0d0, s * 1.0, 0.75, -0.45, { rx: -0.95 }); c.box(0.06, 0.4, 1.1, 0xf6f0e0, s * 1.38, 0.2, 0.2); });
    },
    centre: function (c) {           // the sandcastle
      c.cyl(2.1, 2.4, 0.4, 0xe8c888, 0, 0.2, 0, { seg: 20, stone: true });
      c.box(1.6, 1.1, 1.6, 0xf0d49a, 0, 0.9, 0, { stone: true });
      [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(function (p) { c.cyl(0.36, 0.42, 1.6, 0xecce92, p[0], 1.1, p[1], { stone: true }); c.cone(0.42, 0.5, 0xf6dca8, p[0], 2.1, p[1], { stone: true }); });
      c.cyl(0.5, 0.6, 1.2, 0xf0d49a, 0, 1.9, 0, { stone: true }); c.cone(0.6, 0.8, 0xf6dca8, 0, 2.9, 0, { stone: true });
      c.cyl(0.02, 0.02, 0.7, 0x8a5a33, 0, 3.5, 0, { seg: 5 }); c.box(0.4, 0.24, 0.03, 0xe8546a, 0.2, 3.7, 0);
    },
    prop: function (c, i) {
      if (i % 3 === 0) { for (var k = 0; k < 6; k++) c.ball(0.5 - Math.abs(k - 2.5) * 0.02, 0.5, 0.5, of([0xe8546a, 0xffffff, 0xf6c83a, 0xffffff, 0x3a90d8, 0xffffff], k), 0, 0.5, 0, { ry: k }); c.ball(0.52, 0.52, 0.52, 0xffffff, 0, 0.5, 0); c.ball(0.4, 0.53, 0.53, 0xe8546a, 0.06, 0.5, 0.02); }
      else if (i % 3 === 1) { c.box(0.6, 2.4, 0.12, of([0xf0a030, 0x3ab0d0], i), 0, 1.2, 0, { rx: -0.15, round: 0.06 }); c.box(0.12, 2.3, 0.14, 0xffffff, 0, 1.2, 0.02, { rx: -0.15 }); }
      else { rock(c, 0xc8b898, i, 0.8); }
    },
    landmark: function (c) {         // the lighthouse, and a ship at the pier
      c.ball(6, 2.4, 4.5, 0xc8b898, 0, 0, 0, { stone: true });
      for (var k = 0; k < 5; k++) c.cyl(1.9 - k * 0.2, 2.1 - k * 0.2, 2.6, k % 2 ? 0xe04a3a : 0xffffff, 0, 3 + k * 2.6, 0, { seg: 18 });
      c.cyl(1.7, 1.7, 0.3, 0x3a3a44, 0, 14.9, 0, { seg: 18 }); c.cyl(0.9, 0.9, 1.6, 0xfff0a0, 0, 15.9, 0, { glow: true, seg: 12 }); c.cone(1.4, 1.2, 0xe04a3a, 0, 17.2, 0, { seg: 14 });
      c.box(10, 0.3, 2, 0xa8784a, 11, 0.9, 1); for (var p = 0; p < 5; p++) c.cyl(0.18, 0.18, 2, 0x8a5e38, 7 + p * 2, 0.4, 2);
      c.ball(3.2, 1.3, 1.4, 0x9a5a30, 14, 0.9, -2.5); c.cyl(0.14, 0.18, 6, 0x7a4a2a, 14, 4, -2.5); c.box(3, 3.4, 0.1, 0xffffff, 14.2, 4.8, -2.4); c.box(0.9, 0.5, 0.06, 0xf0a030, 14.4, 7, -2.5);
    }
  };

  function deadTree(c, i, h) {
    c.cyl(0.14, 0.34, h, 0x5a4a36, 0, h / 2, 0, { seg: 7, rz: (hash(i) - 0.5) * 0.2 });
    [[0.5, 0.7, -0.9], [-0.5, 0.82, 0.9], [0.35, 0.95, -0.5]].forEach(function (b) {
      c.cyl(0.05, 0.1, h * 0.4, 0x5a4a36, b[0] * h * 0.3, h * b[1], 0, { seg: 6, rz: b[2] });
      c.cone(0.4, 1.0, 0x7a8f4e, b[0] * h * 0.44, h * b[1] - 0.2, 0, { rx: Math.PI, seg: 6 });
    });
  }
  function reeds(c, i) { for (var k = 0; k < 6; k++) { var x = (hash(i * 3 + k) - 0.5) * 1.1, z = (hash(i + k * 5) - 0.5) * 0.7, h = 0.8 + hash(k + i) * 0.6; c.cyl(0.025, 0.035, h, 0x6a8a3a, x, h / 2, z, { seg: 5 }); c.ball(0.07, 0.2, 0.07, 0x6a4224, x, h + 0.1, z); } }
  function lily(c, s, hex) { c.cyl(0.6 * s, 0.6 * s, 0.05, 0x5a9a3a, 0, 0, 0, { seg: 14 }); if (hex) for (var k = 0; k < 6; k++) c.ball(0.1 * s, 0.08 * s, 0.24 * s, hex, Math.sin(k * 1.047) * 0.16 * s, 0.12 * s, Math.cos(k * 1.047) * 0.16 * s, { ry: k * 1.047 }); }
  K.swamp = {
    tree: function (c, i) { deadTree(c, i, 3.0); },
    tall: function (c, i) { if (i % 2) deadTree(c, i, 4.4); else leafy(c, i, [0x5c7a3a, 0x4e6c30, 0x6a8844], 0x4e4030); },
    bush: function (c, i) { if (i % 2) reeds(c, i); else { clump(c, [0x6a8a44, 0x5a7a38], i); c.at(-0.6, 0.4, 0.4, 0, function () { mushroom(c, 0.6, 0.5, 0xc8a04a, 0xfff0c0); }); } },
    bed: function (c, i) { bedOf(c, i, 0x6a5a3e, 0x4a6a58, function (c, x, z, k) { c.at(x, z, 0.45, k, function () { if (k % 3 === 2) reeds(c, k); else lily(c, 1, of([0xffb0d0, 0xffffff, 0xd8a0f0], k)); }, 0.3); }); },
    lamp: function (c) { c.cyl(0.08, 0.14, 2.6, 0x5a4a36, 0, 1.3, 0, { seg: 7, rz: 0.06 }); c.cyl(0.04, 0.04, 0.7, 0x5a4a36, 0.3, 2.5, 0, { rz: 1.57 }); c.ball(0.2, 0.24, 0.2, 0xc8ff7a, 0.55, 2.15, 0, { glow: true }); },
    stall: function (c, i) {          // a stilt hut
      [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]].forEach(function (p) { c.cyl(0.08, 0.1, 1.4, 0x5a4630, p[0], 0.7, p[1], { seg: 6 }); });
      c.box(2.6, 0.16, 1.9, 0x7a6040, 0, 1.4, 0); c.box(2.0, 1.2, 1.4, 0x8a6e48, 0, 2.05, 0); c.cone(1.9, 1.2, 0x9a8a4a, 0, 3.2, 0, { seg: 4, ry: 0.785 });
      c.box(0.5, 0.5, 0.1, 0xffe080, 0.4, 2.1, 0.72, { glow: true }); c.box(0.5, 0.9, 0.1, 0x4a3826, -0.5, 1.95, 0.72);
    },
    centre: function (c) {
      c.cyl(2.5, 2.5, 0.08, 0x5a7a4a, 0, 0.04, 0, { seg: 22 });
      [[1, 0.6, 1, 0xffa0c8], [-1, 0.2, 0.8, 0], [0.1, -1.2, 1.1, 0xffffff], [-0.4, 1.4, 0.7, 0]].forEach(function (l) { c.at(l[0], l[1], l[2], l[0], function () { lily(c, 1, l[3]); }, 0.1); });
      c.at(2.1, -0.8, 1, 0, function () { reeds(c, 3); }); c.at(-2.2, 0.6, 1, 1, function () { reeds(c, 8); });
      // a frog on the log
      c.cyl(0.3, 0.34, 2.2, 0x6a5238, 0, 0.3, 0.1, { rz: 1.5 }); c.ball(0.3, 0.24, 0.28, 0x6ab04a, 0.2, 0.75, 0.1); [-0.12, 0.12].forEach(function (x) { c.ball(0.09, 0.09, 0.09, 0x6ab04a, 0.2 + x, 0.98, 0.2); c.ball(0.04, 0.04, 0.03, 0x1e1828, 0.2 + x, 1.0, 0.28); });
    },
    prop: function (c, i) { if (i % 3 === 0) reeds(c, i); else if (i % 3 === 1) mushroom(c, 0.8, 0.6, 0x9a5aa0, 0xe8c8f0); else { c.cyl(1.2, 1.2, 0.06, 0x56764a, 0, 0.03, 0, { seg: 18 }); lily(c, 0.8, 0); c.ball(0.08, 0.08, 0.08, 0xd8ff8a, 0.4, 1.2, 0.2, { glow: true }); c.ball(0.06, 0.06, 0.06, 0xd8ff8a, -0.5, 0.9, 0, { glow: true }); } },
    landmark: function (c) {         // a giant hollow willow with lit windows
      c.cyl(1.8, 3.4, 10, 0x5c4a34, 0, 5, 0, { seg: 10, stone: true });
      [[0, 11, 4.2], [3.2, 9.6, 3], [-3.4, 9.8, 3.2], [0.4, 13, 3]].forEach(function (b, i) { c.ball(b[2], b[2] * 0.7, b[2], of([0x5a7a3a, 0x4c6c30, 0x688a44], i), b[0], b[1], 0); });
      for (var k = 0; k < 14; k++) { var a = k / 14 * 6.28; c.cone(0.5, 4.5, 0x6e8e48, Math.cos(a) * 5.2, 7.0, Math.sin(a) * 3.4, { rx: Math.PI, seg: 5 }); }
      c.box(1.5, 2.4, 0.4, 0x3a2c1e, 0, 1.2, 3.2); [[0.9, 4.6], [-0.9, 6.6]].forEach(function (w) { c.ball(0.5, 0.6, 0.3, 0xe8ff9a, w[0], w[1], 2.4, { glow: true }); });
      c.at(8, 1, 2.2, 0, function () { mushroom(c, 2, 1.6, 0x9a5aa0, 0xe8c8f0); }); c.at(-8, 1, 1.6, 0, function () { deadTree(c, 2, 5); });
    }
  };

  K.forest = {
    tree: function (c, i) { if (i % 3 === 0) mushroom(c, 2.2, 1.2, of([0x6ad8e8, 0xb88af8, 0x7af0b8], i), 0xffffff, true); else leafy(c, i, [0x3a6a6a, 0x4a5a9a, 0x3a7a5a], 0x4a3a54); },
    tall: function (c, i) { firs(c, of([0x2e5a5a, 0x3a4a86, 0x2e6a4c], i)); },
    bush: function (c, i) { if (i % 2) c.at(0, 0, 0.8, 0, function () { mushroom(c, 0.5, 0.5, of([0x7af0e8, 0xd09aff], i / 2), 0xffffff, true); c.at(0.6, 0.2, 0.6, 0, function () { mushroom(c, 0.5, 0.5, 0x7af0e8, 0xffffff, true); }); }); else clump(c, [0x3a7068, 0x465a94], i); },
    bed: function (c, i) { bedOf(c, i, 0x5a6470, 0x2e4040, function (c, x, z, k) { c.cyl(0.02, 0.03, 0.5, 0x4a8a6a, x, 0.5, z, { seg: 5 }); c.ball(0.09, 0.11, 0.09, of([0x8af8ff, 0xe0a8ff, 0xfff0a0], k + i), x, 0.8, z, { glow: true }); }); },
    lamp: function (c) { c.cyl(0.08, 0.13, 2.5, 0x4a3a54, 0, 1.25, 0, { seg: 7 }); c.ring(0.35, 0.05, Math.PI, 0x4a3a54, 0.35, 2.5, 0); c.ball(0.22, 0.26, 0.22, 0x9af0ff, 0.7, 2.3, 0, { glow: true }); },
    stall: function (c, i) {          // a toadstool cottage
      c.cyl(0.9, 1.1, 1.7, 0xf0e4d0, 0, 0.85, 0, { seg: 14 }); c.ball(1.7, 1.1, 1.7, of([0xb04a7a, 0x5a6ad0], i), 0, 1.8, 0);
      [0, 1, 2, 3, 4].forEach(function (k) { c.ball(0.24, 0.1, 0.24, 0xfff4f8, Math.sin(k * 1.26) * 1.1, 2.55, Math.cos(k * 1.26) * 1.1); });
      c.box(0.6, 1.0, 0.15, 0x5a3a2a, 0, 0.5, 1.05); c.ball(0.2, 0.2, 0.1, 0xffe890, 0.62, 1.1, 0.85, { glow: true });
    },
    centre: function (c) {            // the moon pool in its standing stones
      c.cyl(1.9, 2.1, 0.3, 0x5a6470, 0, 0.15, 0, { seg: 22, stone: true }); c.cyl(1.7, 1.7, 0.05, 0x9ae8ff, 0, 0.31, 0, { seg: 22, glow: true });
      for (var k = 0; k < 7; k++) { var a = k / 7 * 6.28 + 0.3; c.box(0.55, 1.6 + hash(k) * 0.7, 0.4, 0x8a96a0, Math.sin(a) * 2.6, 0.9, Math.cos(a) * 2.6, { ry: a, stone: true, round: 0.12 }); c.box(0.1, 0.5, 0.03, 0x9af8ff, Math.sin(a) * 2.4, 1.0, Math.cos(a) * 2.4, { ry: a, glow: true }); }
    },
    prop: function (c, i) { if (i % 3 === 0) c.at(0, 0, 1, 0, function () { mushroom(c, 1.0, 0.7, 0xd09aff, 0xffffff, true); }); else if (i % 3 === 1) rock(c, 0x6a7a84, i, 1); else [0, 1, 2, 3].forEach(function (k) { c.ball(0.07, 0.07, 0.07, 0xc8fff0, (hash(i + k) - 0.5) * 2, 0.8 + hash(k * 3 + i) * 1.4, (hash(i * 2 + k) - 0.5) * 2, { glow: true }); }); },
    landmark: function (c) {          // the old heart-tree, with the moon caught in it
      c.cyl(1.4, 2.8, 11, 0x5a4868, 0, 5.5, 0, { seg: 10, stone: true });
      [[0, 13, 4.4], [4, 11.4, 3.2], [-4.2, 11.6, 3.4], [2, 15.6, 3], [-2, 15.4, 2.8]].forEach(function (b, i) { c.ball(b[2], b[2] * 0.8, b[2], of([0x4a5aa0, 0x3a7a78, 0x5a4a98], i), b[0], b[1], 0); });
      c.ball(1.5, 1.5, 1.5, 0xfff6d0, 0, 9.4, 2.4, { glow: true });
      for (var k = 0; k < 12; k++) c.ball(0.2, 0.2, 0.2, of([0x9af8ff, 0xf0b8ff], k), Math.sin(k * 2.4) * 5.4, 11 + (k % 5), Math.cos(k * 2.4) * 3.6, { glow: true });
      c.at(-9, 1, 2.6, 0, function () { mushroom(c, 2.4, 1.5, 0x7af0e8, 0xffffff, true); }); c.at(9, 1, 2.2, 0, function () { mushroom(c, 2.8, 1.4, 0xd09aff, 0xffffff, true); });
    }
  };

  var NEON = [0xff5a8a, 0x5af0ff, 0xffd24a, 0x8aff6a, 0xc08aff];
  function sandwich(c, s) {
    c.cyl(1.0 * s, 0.9 * s, 0.4 * s, 0xe0a050, 0, 0.2 * s, 0, { seg: 18 });
    c.cyl(1.12 * s, 1.12 * s, 0.14 * s, 0x6fbf3a, 0, 0.46 * s, 0, { seg: 9 });
    c.ball(1.08 * s, 0.26 * s, 1.08 * s, 0xd88a2a, 0, 0.66 * s, 0);
    c.cyl(0.95 * s, 0.95 * s, 0.12 * s, 0xd6402f, 0, 0.88 * s, 0, { seg: 16 });
    c.ball(1.05 * s, 0.6 * s, 1.05 * s, 0xe8ac5c, 0, 0.95 * s, 0);
    for (var k = 0; k < 9; k++) c.ball(0.06 * s, 0.04 * s, 0.06 * s, 0xfff2d0, Math.sin(k * 2.4) * (0.3 + k * 0.05) * s, (1.5 - k * 0.015) * s, Math.cos(k * 2.4) * (0.3 + k * 0.05) * s);
  }
  function block(c, w, h, d, hex, i) {
    c.box(w, h, d, hex, 0, h / 2, 0, { stone: true }); c.box(w + 0.3, 0.3, d + 0.3, CS.shade(hex, 26), 0, h, 0, { stone: true });
    for (var y = 1.0; y < h - 0.6; y += 1.3) for (var x = -w / 2 + 0.7; x < w / 2 - 0.3; x += 1.1) if (hash(i * 7 + y * 3 + x * 5) > 0.3) c.box(0.5, 0.7, 0.1, of([0xffe090, 0xffc060, 0xffe8b0], x * 3 + y), x, y, d / 2 + 0.02, { glow: true, round: 0 });
    c.box(w * 0.7, 0.16, 0.12, of(NEON, i), 0, h - 0.35, d / 2 + 0.1, { glow: true });
  }
  K.city = {
    tree: function (c, i) {           // pillars of rock, or a lettuce tree in a tub
      if (i % 2) { c.cyl(0.6, 0.5, 0.6, 0x9a4a38, 0, 0.3, 0); c.cyl(0.1, 0.12, 1.2, 0x7a5232, 0, 1.1, 0); [[0, 2.1, 0.8], [0.5, 1.8, 0.55], [-0.5, 1.85, 0.55]].forEach(function (b) { c.ball(b[2], b[2] * 0.85, b[2], 0x7fcc48, b[0], b[1], 0); }); }
      else { c.cone(0.9, 4.5, 0x5a5060, 0, 2.2, 0, { stone: true, seg: 7 }); c.cone(0.6, 2.2, 0x6a6070, 0.7, 1.1, 0.3, { stone: true, seg: 7 }); }
    },
    tall: function (c, i) { block(c, 3 + hash(i) * 1.2, 4 + hash(i * 3) * 4, 2.6, of([0xa85a48, 0x8a4a5a, 0x9a6a48, 0x6a5878], i), i); },
    bush: function (c, i) { if (i % 2) { c.box(1.3, 0.5, 0.6, 0x8c4a38, 0, 0.25, 0, { stone: true }); [-0.35, 0, 0.35].forEach(function (x) { c.ball(0.28, 0.26, 0.26, 0x7fcc48, x, 0.62, 0); }); } else { c.cyl(0.3, 0.3, 0.8, 0xc8302e, 0, 0.4, 0); c.ball(0.3, 0.2, 0.3, 0xc8302e, 0, 0.82, 0); c.cyl(0.14, 0.14, 0.7, 0xe0b040, 0, 0.55, 0, { rz: 1.57 }); } },
    bed: function (c, i) { bedOf(c, i, 0x8c4a38, 0x4a3a34, function (c, x, z, k) { if (k % 2) { c.cyl(0.14, 0.14, 0.1, 0x93ad36, x, 0.36, z, { rx: 1.2 }); } else { c.ball(0.2, 0.16, 0.2, 0x7fcc48, x, 0.38, z); } }); },
    lamp: function (c) { c.cyl(0.07, 0.1, 2.8, 0x2c2a38, 0, 1.4, 0, { seg: 8 }); [-0.34, 0.34].forEach(function (x, k) { c.cyl(0.03, 0.03, 0.36, 0x2c2a38, x / 2, 2.7, 0, { rz: 1.57 }); c.ball(0.18, 0.18, 0.18, k ? 0xffd27a : 0xffb05a, x, 2.8, 0, { glow: true }); }); },
    stall: function (c, i) { stallOf(c, 0x5a3a34, of([0xd8542a, 0xe0a030], i), 0xffe8b0, [0xe08a2a, 0xd9a35a, 0x6fbf3a]); c.box(2.2, 0.5, 0.1, of(NEON, i), 0, 2.9, 0.6, { glow: true }); c.box(2.0, 0.34, 0.12, 0x2a1c28, 0, 2.9, 0.62); },
    centre: function (c) {            // the Founders' Sandwich, on its plinth
      c.cyl(2.0, 2.2, 0.5, 0x8c8894, 0, 0.25, 0, { seg: 20, stone: true }); c.cyl(1.5, 1.6, 0.6, 0xa8a4b0, 0, 0.8, 0, { seg: 20, stone: true });
      c.at(0, 0, 1, 0, function () { sandwich(c, 1.3); }, 1.1); c.ring(2.1, 0.06, 0, 0xffd24a, 0, 0.55, 0, { rx: 1.5708, glow: true });
    },
    prop: function (c, i) { if (i % 3 === 0) { c.box(0.9, 0.7, 0.9, 0xa8784a, 0, 0.35, 0); c.box(0.7, 0.6, 0.7, 0xb8885a, 0.1, 1.0, 0, { ry: 0.4 }); } else if (i % 3 === 1) c.cone(0.7, 1.8, 0x5a5060, 0, 0.9, 0, { stone: true, seg: 7 }); else { c.at(0, 0, 0.7, 0, function () { sandwich(c, 0.8); }); } },
    landmark: function (c) {          // City Hall: a sandwich tower, with the skyline either side
      [[-11, 0, 5, 10], [-6.5, -2, 4, 14], [7, -2, 4.4, 13], [11.5, 0, 5, 9]].forEach(function (b, i) { c.at(b[0], b[1], 1, 0, function () { block(c, b[2], b[3], 4, of([0x8a4a5a, 0xa85a48, 0x6a5878, 0x9a6a48], i), i + 2); }); });
      block(c, 6, 6, 5, 0xc07a5c, 1); c.at(0, 0, 1, 0, function () { sandwich(c, 3.2); }, 6.2); c.at(0, 0, 1, 0, function () { sandwich(c, 2.4); }, 10.4);
      c.cyl(0.12, 0.12, 4, 0x2c2a38, 0, 15.6, 0); c.ball(0.5, 0.5, 0.5, 0xff5a5a, 0, 17.6, 0, { glow: true });
      // the cavern wall behind it all, with crystals
      for (var k = -5; k <= 5; k++) c.cone(4.5, 17 + hash(k + 9) * 5, 0x3c3244, k * 6, 8, -10, { stone: true, seg: 6 });
      [-14, 15, -3].forEach(function (x, k) { c.cone(0.6, 3, of(NEON, k + 1), x, 1.5, 3, { glow: true, seg: 5, rz: (k - 1) * 0.2 }); });
    }
  };

  function cactus(c, h, flowerHex) {
    c.cyl(0.36, 0.4, h, 0x5a9a4a, 0, h / 2, 0, { seg: 12 }); c.ball(0.36, 0.36, 0.36, 0x5a9a4a, 0, h, 0);
    [[-1, 0.55], [1, 0.42]].forEach(function (a) { c.cyl(0.18, 0.18, 0.7, 0x529044, a[0] * 0.55, h * a[1], 0, { rz: 1.57 }); c.cyl(0.18, 0.18, 0.8, 0x5a9a4a, a[0] * 0.85, h * a[1] + 0.4, 0); c.ball(0.18, 0.18, 0.18, 0x5a9a4a, a[0] * 0.85, h * a[1] + 0.8, 0); });
    if (flowerHex) c.ball(0.18, 0.14, 0.18, flowerHex, 0, h + 0.38, 0);
  }
  K.desert = {
    tree: function (c, i) { if (i % 2) palm(c, i, 3.0); else cactus(c, 2.4, of([0xff6a9a, 0xffd04a], i / 2)); },
    tall: function (c, i) { if (i % 3 === 0) cactus(c, 3.4); else { c.ball(4.2, 1.9, 2.6, of([0xf4c680, 0xe8b870], i), 0, 0, 0, { stone: true }); } },
    bush: function (c, i) { if (i % 2) { c.ball(0.4, 0.46, 0.4, 0x6aa854, 0, 0.36, 0); c.ball(0.14, 0.12, 0.14, 0xff6a9a, 0, 0.84, 0); c.ball(0.28, 0.32, 0.28, 0x5a9a4a, 0.55, 0.26, 0.1); } else rock(c, 0xd8a868, i, 0.7); },
    bed: function (c, i) { bedOf(c, i, 0xe0b87c, 0xc89858, function (c, x, z, k) { c.ball(0.15, 0.2, 0.15, 0x6aa854, x, 0.42, z); c.ball(0.07, 0.06, 0.07, of([0xff6a9a, 0xffd04a, 0xffffff], k + i), x, 0.64, z); }); },
    lamp: function (c) { c.cyl(0.07, 0.12, 2.3, 0xb07a44, 0, 1.15, 0, { seg: 8 }); c.cyl(0.36, 0.16, 0.34, 0xc89040, 0, 2.45, 0); c.cone(0.22, 0.6, 0xffa030, 0, 2.9, 0, { glow: true }); },
    stall: function (c, i) {           // a caravan tent
      c.cone(1.9, 2.0, of([0x2a8a8a, 0xc84a5a], i), 0, 2.1, 0, { seg: 8 }); c.cyl(1.55, 1.7, 1.2, 0xfff0cc, 0, 0.6, 0, { seg: 8 }); c.box(0.8, 1.1, 0.2, 0x6a3a2a, 0, 0.55, 1.55); c.ball(0.16, 0.16, 0.16, 0xf2c14e, 0, 3.2, 0);
      [-1.2, 1.2].forEach(function (x, k) { c.cyl(0.26, 0.2, 0.6, of([0xb85a3a, 0xd88a4a], k), x, 0.3, 1.9); });
    },
    centre: function (c) {             // the oasis
      c.cyl(2.5, 2.6, 0.12, 0xe8c890, 0, 0.06, 0, { seg: 22 }); c.cyl(2.0, 2.0, 0.06, 0x3ac0d0, 0, 0.14, 0, { seg: 22 });
      c.at(1.9, -0.9, 0.9, 0, function () { palm(c, 2, 3); }); c.at(-2.0, -0.5, 0.75, 0, function () { palm(c, 5, 3); }); c.at(-1.8, 1.2, 0.8, 0, function () { reeds(c, 4); });
    },
    prop: function (c, i) { if (i % 3 === 0) rock(c, 0xd8a868, i, 1.1); else if (i % 3 === 1) { c.cyl(0.4, 0.45, 1.5, 0xf0d09a, 0, 0.75, 0, { stone: true }); c.box(1.1, 0.25, 1.1, 0xf6dca8, 0, 1.6, 0, { stone: true }); } else { c.ball(0.36, 0.3, 0.34, 0xfff4e0, 0, 0.3, 0); [-0.14, 0.14].forEach(function (x) { c.ball(0.08, 0.08, 0.05, 0x3a2a1e, x, 0.34, 0.3); }); [-1, 1].forEach(function (s) { c.ring(0.28, 0.06, 2.2, 0xfff4e0, s * 0.5, 0.5, 0); }); } },
    landmark: function (c) {            // the pyramids
      c.cone(9, 13, 0xe8bc78, 0, 6.5, 0, { seg: 4, ry: 0.785, stone: true }); c.cone(2.1, 3.0, 0xf6d24a, 0, 11.6, 0, { seg: 4, ry: 0.785 });
      c.cone(6, 8.5, 0xdcae6a, 11, 4.2, -3, { seg: 4, ry: 0.785, stone: true }); c.cone(4.5, 6, 0xdcae6a, -11, 3, -1, { seg: 4, ry: 0.785, stone: true });
      [-3, 3].forEach(function (x) { c.box(1.2, 6, 1.2, 0xf0d09a, x, 3, 8, { stone: true }); c.cone(0.9, 1.4, 0xf6d24a, x, 6.7, 8, { seg: 4, ry: 0.785 }); });
    }
  };

  function crystal(c, hex, h, i) { c.cone(h * 0.24, h, hex, 0, h / 2, 0, { seg: 5, ry: i }); c.cone(h * 0.16, h * 0.62, CS.shade(hex, 18), h * 0.24, h * 0.28, h * 0.08, { seg: 5, rz: -0.35 }); c.cone(h * 0.14, h * 0.5, CS.shade(hex, -14), -h * 0.2, h * 0.22, 0, { seg: 5, rz: 0.4 }); }
  function snowman(c) { c.ball(0.6, 0.55, 0.6, 0xffffff, 0, 0.5, 0); c.ball(0.44, 0.42, 0.44, 0xffffff, 0, 1.25, 0); c.ball(0.32, 0.31, 0.32, 0xffffff, 0, 1.85, 0); c.cone(0.06, 0.34, 0xf0802a, 0, 1.85, 0.42, { rx: 1.57 }); [-0.11, 0.11].forEach(function (x) { c.ball(0.04, 0.05, 0.03, 0x1e1828, x, 1.95, 0.29); }); c.ring(0.34, 0.08, 0, 0xc8302e, 0, 1.56, 0, { rx: 1.57 }); c.cyl(0.24, 0.24, 0.36, 0x2c2a38, 0, 2.28, 0); c.cyl(0.38, 0.38, 0.05, 0x2c2a38, 0, 2.11, 0); }
  K.ice = {
    tree: function (c, i) { if (i % 3 === 2) crystal(c, 0x9ad8f4, 2.8, i); else firs(c, 0x4a8a8a, true); },
    tall: function (c, i) { if (i % 3 === 1) c.at(0, 0, 1, 0, function () { mountain(c, 2.6, 4.6, 0xa8d0ea, 0.45, 0xffffff); }); else firs(c, 0x3e7a80, true); },
    bush: function (c, i) { if (i % 2) crystal(c, 0xa8e4ff, 1.0, i); else { c.ball(0.8, 0.42, 0.6, 0xffffff, 0, 0.2, 0); c.ball(0.45, 0.34, 0.4, 0xf0f8ff, 0.5, 0.2, 0.15); } },
    bed: function (c, i) { bedOf(c, i, 0xb4d4ea, 0xffffff, function (c, x, z, k) { c.at(x, z, 0.55 + hash(k) * 0.2, k, function () { crystal(c, of([0xa8e4ff, 0xc8c0ff, 0xb0f0f0], k), 0.8, k); }, 0.22); }); },
    lamp: function (c) { c.cyl(0.08, 0.14, 2.5, 0xd8ecf8, 0, 1.25, 0, { seg: 6 }); c.ball(0.22, 0.28, 0.22, 0xb0f0ff, 0, 2.7, 0, { glow: true }); c.cone(0.3, 0.3, 0xffffff, 0, 3.0, 0); },
    stall: function (c, i) {            // an igloo
      c.ball(1.6, 1.5, 1.6, 0xf0f8ff, 0, 0, 0, { stone: true }); c.ball(0.75, 0.9, 0.7, 0xe4f2fc, 0, 0, 1.5, { stone: true }); c.ball(0.45, 0.62, 0.3, 0x3a5a80, 0, 0, 2.05);
      [0.45, 0.85, 1.2].forEach(function (y) { var r = 1.6 * Math.sqrt(1 - y * y / 2.25); c.ring(r, 0.03, 0, 0xb4d4ea, 0, y, 0, { rx: 1.5708 }); });
    },
    centre: function (c) {              // the skating pond and its snowman
      c.cyl(2.5, 2.6, 0.2, 0xffffff, 0, 0.1, 0, { seg: 22 }); c.cyl(2.1, 2.1, 0.06, 0xa8dcf4, 0, 0.2, 0, { seg: 22 }); c.at(0.3, -0.3, 0.95, 0.2, function () { snowman(c); }, 0.15);
    },
    prop: function (c, i) { if (i % 3 === 0) snowman(c); else if (i % 3 === 1) crystal(c, 0xb0c8ff, 1.5, i); else { c.ball(1.4, 0.5, 1.0, 0xffffff, 0, 0.1, 0); } },
    landmark: function (c) {            // the ice palace, under the berg
      mountain(c, 9, 15, 0xa4cce8, 0.42, 0xffffff); c.at(11, -2, 1, 0, function () { mountain(c, 6.5, 10, 0xb4d8ee, 0.45, 0xffffff); }); c.at(-11, -2, 1, 0, function () { mountain(c, 7, 11, 0x98c4e2, 0.45, 0xffffff); });
      [[-4, 8], [0, 11], [4, 8]].forEach(function (t, i) { c.cyl(1.2, 1.5, t[1], 0xd8f0fc, t[0], t[1] / 2, 7, { seg: 8 }); c.cone(1.7, 3.4, 0x7ac8f0, t[0], t[1] + 1.7, 7, { seg: 8 }); c.box(0.6, 1.2, 0.1, 0xe0fbff, t[0], t[1] * 0.6, 8.35, { glow: true }); });
      c.box(8, 4.5, 2, 0xc8e6f6, 0, 2.2, 7); c.ball(0.9, 1.6, 0.3, 0x5a8ab0, 0, 0.6, 8.6);
    }
  };

  function bolt(c, s) { c.box(0.34 * s, 1.5 * s, 0.14 * s, 0xfff06a, 0.1 * s, 2.5 * s, 0, { rz: -0.35, glow: true, round: 0 }); c.box(0.95 * s, 0.24 * s, 0.14 * s, 0xfff06a, 0.02 * s, 1.75 * s, 0, { rz: 0.15, glow: true, round: 0 }); c.box(0.26 * s, 1.5 * s, 0.14 * s, 0xfff06a, -0.12 * s, 0.95 * s, 0, { rz: -0.35, glow: true, round: 0 }); }
  K.thunder = {
    tree: function (c, i) { if (i % 2) { c.cone(1.1, 3.4, 0x6a6c80, 0, 1.7, 0, { seg: 6, stone: true, ry: i }); c.cone(0.7, 2.0, 0x7a7c92, 0.9, 1.0, 0.3, { seg: 6, stone: true }); } else { deadTree(c, i, 3.0); } },
    tall: function (c, i) { mountain(c, 2.4 + hash(i), 5 + hash(i * 2) * 2, of([0x666880, 0x5a5c74], i), 0.3, 0xb8bcd8); },
    bush: function (c, i) { if (i % 2) rock(c, 0x7c7e94, i, 0.7); else { c.ball(0.55, 0.4, 0.5, 0x8a96a8, 0, 0.3, 0); c.cone(0.13, 0.8, 0xc0a8ff, 0.4, 0.4, 0.2, { glow: true, seg: 5 }); } },
    bed: function (c, i) { bedOf(c, i, 0x6a6c80, 0x4a4c60, function (c, x, z, k) { c.cone(0.12, 0.4 + hash(k) * 0.3, of([0xc0a8ff, 0xfff08a, 0x9ac8ff], k), x, 0.5, z, { glow: true, seg: 5 }); }); },
    lamp: function (c) { c.cyl(0.06, 0.12, 2.7, 0x50526a, 0, 1.35, 0, { seg: 6 }); [0, 1, 2].forEach(function (k) { c.ring(0.2 - k * 0.04, 0.04, 0, 0xc87a4a, 0, 2.1 + k * 0.18, 0, { rx: 1.5708 }); }); c.ball(0.22, 0.22, 0.22, 0xfff08a, 0, 2.85, 0, { glow: true }); },
    stall: function (c, i) {           // a weather station with a lightning rod
      c.box(2.0, 1.6, 1.6, 0x7a6a78, 0, 0.8, 0); c.box(2.5, 0.2, 2.1, 0x5a48c0, 0, 1.75, 0, { rx: 0.15 }); c.box(0.5, 0.5, 0.1, 0xfff0a0, 0.45, 1.0, 0.82, { glow: true }); c.box(0.5, 1.0, 0.1, 0x3a3450, -0.45, 0.5, 0.82); c.cyl(0.04, 0.06, 2.0, 0xc87a4a, 0.7, 2.7, -0.3); c.ball(0.16, 0.16, 0.16, 0xfff08a, 0.7, 3.75, -0.3, { glow: true });
    },
    centre: function (c) { c.cyl(2.0, 2.2, 0.4, 0x6a6c80, 0, 0.2, 0, { seg: 18, stone: true }); c.cyl(1.2, 1.4, 0.4, 0x7c7e94, 0, 0.6, 0, { seg: 18, stone: true }); c.at(0, 0, 1, 0, function () { bolt(c, 0.95); }, 0.6); },
    prop: function (c, i) { if (i % 3 === 0) rock(c, 0x72748a, i, 1.3); else if (i % 3 === 1) { [[0, 0.8], [0.7, 0.6], [-0.7, 0.6]].forEach(function (b) { c.ball(b[1], b[1] * 0.7, b[1] * 0.8, 0x9a9cb8, b[0], 2.6, 0); }); c.at(0.1, 0, 0.5, 0, function () { bolt(c, 1); }, 0.6); } else c.cone(0.3, 1.4, 0xc0a8ff, 0, 0.7, 0, { glow: true, seg: 5 }); },
    landmark: function (c) {           // the mountain itself, wearing its storm
      mountain(c, 10, 14, 0x5c5e76, 0.28, 0xd0d4ea); c.at(10, -1, 1, 0.4, function () { mountain(c, 6.5, 9, 0x666880, 0.28, 0xd0d4ea); }); c.at(-10.5, 0, 1, 0.8, function () { mountain(c, 7, 10, 0x54566e, 0.28, 0xd0d4ea); });
      for (var k = 0; k < 9; k++) c.ball(3 - hash(k) * 1.2, 1.2, 2, of([0x7a7c98, 0x8c8eaa, 0x6a6c86], k), -11 + k * 2.8, 14.5 + hash(k * 3) * 1.6, 1.5);
      c.at(-5, 4, 2.6, 0, function () { bolt(c, 1.4); }, 5); c.at(6, 4, 2.2, 0, function () { bolt(c, 1.4); }, 6);
    }
  };

  function flame(c, s) { c.cone(0.4 * s, 1.1 * s, 0xff7a1e, 0, 0.55 * s, 0, { glow: true }); c.cone(0.24 * s, 0.7 * s, 0xffd23c, 0, 0.36 * s, 0.14 * s, { glow: true }); }
  K.fire = {
    tree: function (c, i) { deadTree.call(null, { cyl: c.cyl.bind(c), cone: function () {} }, i, 2.8); c.cyl(0.06, 0.1, 0.8, 0xff6a1a, 0, 0.5, 0.26, { glow: true }); c.at(0, 0, 0.8, 0, function () { flame(c, 1); }, 2.8); },
    tall: function (c, i) { mountain(c, 2.4, 4.6 + hash(i) * 2, of([0x4c3838, 0x5a403c], i), 0.22, 0xff7a2a); },
    bush: function (c, i) { rock(c, 0x5a4644, i, 0.7); if (i % 2) c.at(0.2, 0.4, 0.5, 0, function () { flame(c, 1); }); else c.ball(0.3, 0.08, 0.2, 0xff6a1a, 0.1, 0.62, 0.2, { glow: true }); },
    bed: function (c, i) { c.box(3.2, 0.24, 0.9, 0x4c3838, 0, 0.12, 0, { stone: true }); c.box(3.0, 0.06, 0.7, 0xff6a1a, 0, 0.25, 0, { glow: true, round: 0 }); for (var k = 0; k < 5; k++) c.ball(0.2, 0.1, 0.16, 0x4a3434, -1.2 + k * 0.6, 0.28, (hash(k + i) - 0.5) * 0.4); },
    lamp: function (c) { c.cyl(0.09, 0.14, 2.2, 0x3c2c2e, 0, 1.1, 0, { seg: 7 }); c.cyl(0.4, 0.18, 0.36, 0x2c2226, 0, 2.35, 0); c.at(0, 0, 0.75, 0, function () { flame(c, 1); }, 2.45); },
    stall: function (c, i) {            // a forge
      c.box(2.4, 1.2, 1.4, 0x5a4644, 0, 0.6, 0, { stone: true }); c.box(1.2, 0.7, 0.2, 0xff7a1e, 0, 0.6, 0.66, { glow: true }); c.cyl(0.5, 0.8, 2.2, 0x4c3a3a, 0, 2.2, -0.2, { stone: true }); c.ball(0.4, 0.14, 0.4, 0xff9a3a, 0, 3.3, -0.2, { glow: true }); c.box(0.9, 0.3, 0.4, 0x34353b, 1.6, 0.8, 0.7); c.box(0.4, 0.7, 0.4, 0x7a5232, 1.6, 0.35, 0.7);
    },
    centre: function (c) {              // a lava spring
      c.cyl(2.0, 2.4, 0.5, 0x4c3838, 0, 0.25, 0, { seg: 16, stone: true }); c.cyl(1.7, 1.7, 0.06, 0xff6a1a, 0, 0.5, 0, { seg: 18, glow: true }); c.cone(0.9, 1.4, 0x5a4240, 0, 0.9, 0, { stone: true, seg: 8 }); c.ball(0.4, 0.3, 0.4, 0xffb03a, 0, 1.6, 0, { glow: true }); c.ball(0.16, 0.16, 0.16, 0xffd23c, 0.3, 2.2, 0, { glow: true }); c.ball(0.12, 0.12, 0.12, 0xffd23c, -0.25, 2.5, 0.1, { glow: true });
    },
    prop: function (c, i) { if (i % 3 === 0) rock(c, 0x4e3c3c, i, 1.2); else if (i % 3 === 1) { c.box(2.4, 0.06, 0.4, 0xff6a1a, 0, 0.03, 0, { glow: true, ry: i }); c.box(1.4, 0.06, 0.3, 0xffa03a, 0.4, 0.035, 0.3, { glow: true, ry: i + 0.7 }); } else flame(c, 1.1); },
    landmark: function (c) {            // the volcano
      c.cyl(3, 11, 14, 0x4c3636, 0, 7, 0, { seg: 12, stone: true }); c.cyl(2.7, 2.7, 0.3, 0xff8a2a, 0, 14.0, 0, { seg: 12, glow: true }); c.ring(3, 0.5, 0, 0x5c4240, 0, 14, 0, { rx: 1.5708 });
      [[-0.5, 0], [0.9, 0.5], [0.1, -0.5]].forEach(function (f, k) { c.cyl(0.45, 0.9, 13, k ? 0xff6a1a : 0xff9a3a, f[0] * 4.4, 7.2, 6.6 - Math.abs(f[0]) * 2.4, { rx: -0.52, rz: f[0] * -0.35, glow: true, seg: 7 }); });
      for (var k = 0; k < 5; k++) c.ball(2.2 - k * 0.15, 1.4, 1.8, 0x5a4a50, (hash(k) - 0.5) * 5, 16.5 + k * 0.9, 0);
      c.at(12, 0, 1, 0, function () { mountain(c, 5, 7, 0x4c3838, 0.2, 0xff7a2a); }); c.at(-12, 0, 1, 0, function () { mountain(c, 5.5, 8, 0x4c3838, 0.2, 0xff7a2a); });
    }
  };

  var PASTEL = [0xffb8d8, 0xffe0a8, 0xc8f0c0, 0xb8dcff, 0xd8c0ff];
  function puff(c, hex, s) { [[0, 0.5, 0, 0.8], [0.7, 0.35, 0.1, 0.55], [-0.7, 0.38, 0, 0.6], [0.2, 0.85, -0.1, 0.5]].forEach(function (b) { c.ball(b[3] * s, b[3] * 0.8 * s, b[3] * s, hex, b[0] * s, b[1] * s, b[2] * s); }); }
  function rainbow(c, R) { [0xff7a8a, 0xffb05a, 0xffe87a, 0x8ae08a, 0x7ac0ff, 0xb89aff].forEach(function (h, k) { c.ring(R - k * R * 0.055, R * 0.03, Math.PI, h, 0, 0, 0); }); }
  K.clouds = {
    tree: function (c, i) { c.cyl(0.1, 0.16, 1.7, 0xfff4e0, 0, 0.85, 0, { seg: 8 }); c.at(0, 0, 1.15, 0, function () { puff(c, of(PASTEL, i), 1); }, 1.5); for (var k = 0; k < 4; k++) c.ball(0.09, 0.09, 0.09, 0xfff6b0, Math.sin(k * 1.9) * 1.0, 2.1 + k * 0.28, Math.cos(k * 1.9) * 0.8, { glow: true }); },
    tall: function (c, i) { c.at(0, 0, 2.0, 0, function () { puff(c, of([0xffffff, 0xfdf0ff, 0xf0f6ff], i), 1); }); },
    bush: function (c, i) { c.at(0, 0, 0.75, 0, function () { puff(c, of([0xffffff, 0xffe8f6, 0xe8f2ff], i), 1); }); },
    bed: function (c, i) { c.ball(1.7, 0.4, 0.55, 0xffffff, 0, 0.1, 0); for (var k = 0; k < 7; k++) { c.cyl(0.02, 0.02, 0.4, 0x8ad0a0, -1.2 + k * 0.4, 0.6, (hash(k) - 0.5) * 0.4, { seg: 5 }); c.ball(0.13, 0.1, 0.13, of(PASTEL, k + i), -1.2 + k * 0.4, 0.84, (hash(k) - 0.5) * 0.4); } },
    lamp: function (c) { c.cyl(0.05, 0.08, 2.5, 0xf0d890, 0, 1.25, 0, { seg: 8 }); c.ring(0.32, 0.05, 4.8, 0xf0d890, 0, 2.75, 0); c.ball(0.2, 0.2, 0.12, 0xfff6b0, 0, 2.75, 0, { glow: true }); },
    stall: function (c, i) {            // a fairy house on a cloud
      c.at(0, 0, 1.2, 0, function () { puff(c, 0xffffff, 1); }); c.cyl(0.75, 0.8, 1.4, of(PASTEL, i + 1), 0, 1.8, 0, { seg: 12 }); c.cone(1.2, 1.5, of(PASTEL, i + 3), 0, 3.2, 0, { seg: 12 }); c.ball(0.14, 0.14, 0.14, 0xfff0a0, 0, 4.0, 0, { glow: true }); c.ball(0.2, 0.24, 0.1, 0xfff6c0, 0.2, 2.0, 0.76, { glow: true });
    },
    centre: function (c) {              // the wishing well
      c.cyl(1.2, 1.25, 1.0, 0xfff0f8, 0, 0.5, 0, { seg: 18, stone: true }); c.cyl(1.0, 1.0, 0.05, 0xa8e8ff, 0, 0.96, 0, { seg: 18, glow: true }); [-1.05, 1.05].forEach(function (x) { c.cyl(0.07, 0.07, 1.9, 0xf0d890, x, 1.7, 0); }); c.cone(1.7, 1.1, 0xc8a0f0, 0, 3.1, 0, { seg: 8 }); c.at(0, -1.2, 1, 0, function () { rainbow(c, 2.6); });
    },
    prop: function (c, i) { if (i % 3 === 0) puff(c, of(PASTEL, i), 0.7); else if (i % 3 === 1) c.at(0, 0, 1, 0.4, function () { rainbow(c, 1.6); }); else [0, 1, 2].forEach(function (k) { c.ball(0.12, 0.12, 0.12, 0xfff0a0, (k - 1) * 0.7, 1.0 + k % 2 * 0.6, 0, { glow: true }); }); },
    landmark: function (c) {            // the pearl castle, under its rainbow
      c.at(0, 0, 5.5, 0, function () { puff(c, 0xffffff, 1); }); c.at(-9, 0, 4, 0, function () { puff(c, 0xfdf0ff, 1); }); c.at(9, 0, 4, 0, function () { puff(c, 0xf0f6ff, 1); });
      [[-3.6, 6, 0xffb8d8], [0, 9, 0xc8a0f0], [3.6, 6, 0xa8d0ff]].forEach(function (t) { c.cyl(1.2, 1.4, t[1], 0xfffaff, t[0], 3.5 + t[1] / 2, 1, { seg: 14 }); c.cone(1.8, 3.4, t[2], t[0], 5.2 + t[1], 1, { seg: 14 }); c.box(0.5, 1.1, 0.1, 0xfff2b0, t[0], 4.4 + t[1] * 0.5, 2.32, { glow: true }); });
      c.at(0, -3, 1, 0, function () { rainbow(c, 13); }, 2);
    }
  };

  function planet(c, r, hex, ringHex, y) { c.ball(r, r, r, hex, 0, y, 0); c.ball(r * 0.3, r * 0.22, r * 0.1, CS.shade(hex, -24), -r * 0.35, y + r * 0.3, r * 0.86); c.ball(r * 0.2, r * 0.15, r * 0.1, CS.shade(hex, -24), r * 0.35, y - r * 0.2, r * 0.9); if (ringHex) c.ring(r * 1.5, r * 0.12, 0, ringHex, 0, y, 0, { rx: 1.25, sz: 0.3 }); }
  function crater(c, r) { c.ring(r, r * 0.16, 0, 0x9a8cd0, 0, 0.03, 0, { rx: 1.5708, stone: true }); c.cyl(r * 0.9, r * 0.9, 0.03, 0x6a5c9c, 0, 0.02, 0, { seg: 18 }); }
  K.galaxy = {
    tree: function (c, i) { if (i % 2) { crystal(c, of([0x8a6aff, 0x5ae8d0, 0xff7ad0], i), 2.4, i); c.ball(0.1, 0.1, 0.1, 0xffffff, 0.4, 2.2, 0.3, { glow: true }); } else { c.cyl(0.1, 0.18, 1.8, 0x5ae8a0, 0, 0.9, 0, { seg: 8 }); c.ball(0.9, 0.75, 0.9, 0xb07aff, 0, 2.2, 0); [0, 1, 2, 3].forEach(function (k) { c.ball(0.18, 0.18, 0.18, 0x7dffd0, Math.sin(k * 1.6) * 0.75, 2.4, Math.cos(k * 1.6) * 0.75, { glow: true }); }); } },
    tall: function (c, i) { if (i % 2) c.at(0, 0, 1, 0, function () { planet(c, 1.2, of([0xff9a5a, 0x5ac8ff, 0xff7ab8], i), i % 3 ? 0xffe0a0 : 0, 4); }); else crystal(c, of([0x6a5ae0, 0x3ad0c8], i), 4.2, i); },
    bush: function (c, i) { if (i % 2) crystal(c, of([0xc08aff, 0x7af0e0], i), 0.9, i); else { c.ball(0.5, 0.36, 0.44, 0x8a7ac0, 0, 0.2, 0, { stone: true }); c.ball(0.14, 0.14, 0.14, 0x7dffd0, 0.3, 0.6, 0.1, { glow: true }); } },
    bed: function (c, i) { bedOf(c, i, 0x7a6cb0, 0x3a2e60, function (c, x, z, k) { c.cyl(0.02, 0.02, 0.4, 0x5ae8a0, x, 0.46, z, { seg: 5 }); c.ball(0.11, 0.11, 0.11, of([0x7dffd0, 0xff8ae0, 0xffe87a], k + i), x, 0.74, z, { glow: true }); }); },
    lamp: function (c) { c.cyl(0.06, 0.1, 2.5, 0xb0a8d8, 0, 1.25, 0, { seg: 8 }); c.ball(0.22, 0.22, 0.22, 0x7dffe8, 0, 2.7, 0, { glow: true }); c.ring(0.36, 0.035, 0, 0xffffff, 0, 2.7, 0, { rx: 1.3 }); },
    stall: function (c, i) {            // a rocket, or a moon buggy
      if (i % 2) { c.cyl(0.6, 0.75, 2.2, 0xf4f0ff, 0, 1.7, 0, { seg: 14 }); c.cone(0.62, 1.2, 0xff5a7a, 0, 3.4, 0, { seg: 14 }); [0, 2.1, 4.2].forEach(function (a) { c.box(0.12, 1.0, 0.8, 0xff5a7a, Math.sin(a) * 0.9, 0.7, Math.cos(a) * 0.9, { ry: a }); }); c.ball(0.28, 0.28, 0.12, 0x7dffe8, 0, 2.2, 0.62, { glow: true }); }
      else { c.ball(1.3, 0.5, 0.9, 0xe8e4f8, 0, 0.8, 0); c.ball(0.6, 0.6, 0.55, 0x8ae0ff, 0, 1.2, 0); [[-0.8, 0.7], [0.8, 0.7], [-0.8, -0.7], [0.8, -0.7]].forEach(function (w) { c.cyl(0.36, 0.36, 0.24, 0x3c3462, w[0], 0.36, w[1], { rx: 1.5708, seg: 14 }); }); c.cyl(0.02, 0.02, 1, 0xb0a8d8, -0.7, 1.6, 0); c.ball(0.1, 0.1, 0.1, 0xff5a7a, -0.7, 2.1, 0, { glow: true }); }
    },
    centre: function (c) { crater(c, 2.0); c.at(0, 0, 1, 0, function () { planet(c, 0.8, 0xffb05a, 0xffe8a0, 1.6); }); c.cone(0.5, 0.9, 0x7a6cb0, 0, 0.45, 0, { stone: true }); },
    prop: function (c, i) { if (i % 3 === 0) crater(c, 1.0); else if (i % 3 === 1) rock(c, 0x7a6cb0, i, 1); else { [0, 1, 2].forEach(function (k) { c.ball(0.09, 0.09, 0.09, 0xffffff, (k - 1) * 0.8, 1.2 + hash(i + k), 0, { glow: true }); }); } },
    landmark: function (c) {            // Zorp's mothership, parked over a ringed world
      c.at(-10, -5, 1, 0, function () { planet(c, 4.5, 0xff8ab0, 0xffe0a0, 8); }); c.at(12, -6, 1, 0, function () { planet(c, 3, 0x5ac8ff, 0, 12); });
      c.ball(7.5, 1.4, 5, 0x8a80c8, 0, 9, 0); c.ball(6, 1.0, 4, 0x6a60a8, 0, 8.3, 0); c.ball(3, 2.4, 2.6, 0x9affe0, 0, 10, 0, { glow: false });
      for (var k = 0; k < 10; k++) { var a = k / 10 * 6.28; c.ball(0.36, 0.36, 0.36, of([0xff6ab0, 0xfff07a, 0x7dffd0], k), Math.sin(a) * 6.9, 8.9, Math.cos(a) * 4.6, { glow: true }); }
      c.cone(3.6, 8, 0x4ad8a8, 0, 4, 0, { seg: 16, glow: false });
      for (var s = 0; s < 22; s++) c.ball(0.16, 0.16, 0.16, 0xffffff, (hash(s) - 0.5) * 46, 4 + hash(s * 3) * 14, -8 + hash(s * 5) * 6, { glow: true });
    }
  };

  /* ---------------------------------------------------------- the pictures
     One painter per island, over a shared sky. `m` is 'day', 'dusk' or
     'night'; shapes are simple silhouettes, because they are always seen
     either through a small window or behind someone more important. */
  var SKY = {
    farm: ['#7fc0ee', '#cfeaf7', '#f7f0d4'], candy: ['#ff9ccc', '#ffd0e6', '#fff2d8'], beach: ['#3ab8e0', '#a8e8f4', '#fff4d4'],
    swamp: ['#6a8a5a', '#a8b878', '#d8d898'], forest: ['#2a3068', '#5a5aa0', '#9a90c8'], city: ['#1a1020', '#4a2838', '#a85a3a'],
    desert: ['#f8a85a', '#ffd08a', '#fff0c0'], ice: ['#5aa0d8', '#b0dcf4', '#f0faff'], thunder: ['#2a2a48', '#5a5a80', '#9a94b0'],
    fire: ['#2a0e12', '#8a2a1a', '#ff8a3a'], clouds: ['#8ab8f8', '#d8c8ff', '#ffe4f4'], galaxy: ['#05030f', '#1e1048', '#5a2a8a']
  };
  var FIXED = { city: 1, galaxy: 1, fire: 1 };     // no sun gets in: these look the same at any hour

  function mixHex(a, b, t) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }
  function hills(x, W, H, y, amp, col, k) {
    x.fillStyle = col; x.beginPath(); x.moveTo(0, H);
    for (var i = 0; i <= 24; i++) x.lineTo(W * i / 24, y - Math.sin(i / 24 * Math.PI * (k || 2) + (k || 2)) * amp);
    x.lineTo(W, H); x.fill();
  }
  function tri(x, cx, by, w, h, col) { x.fillStyle = col; x.beginPath(); x.moveTo(cx - w, by); x.lineTo(cx, by - h); x.lineTo(cx + w, by); x.fill(); }
  function dot(x, cx, cy, r, col) { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill(); }
  function rect(x, a, b, w, h, col) { x.fillStyle = col; x.fillRect(a, b, w, h); }
  function puffs(x, cx, cy, s, col) { [[0, 0, 1], [1, 0.2, 0.75], [-1, 0.25, 0.8], [0.45, -0.45, 0.7]].forEach(function (p) { dot(x, cx + p[0] * s, cy + p[1] * s, p[2] * s, col); }); }
  function stars(x, W, H, n, top) { for (var i = 0; i < n; i++) rect(x, hash(i) * W, hash(i * 3.3) * H * (top || 0.6), i % 5 ? 1.6 : 3, i % 5 ? 1.6 : 3, 'rgba(255,255,240,' + (0.4 + (i % 3) * 0.2) + ')'); }

  /* u: a unit that scales with the picture; b: the horizon; q(col): the
     colour as this hour of the day sees it. */
  var ART = {
    farm: function (x, W, H, u, b, q) {
      hills(x, W, H, b, u * 3, q(CS.isThanksgiving ? '#d09a48' : '#8fc46a'), 2);
      rect(x, W * 0.58, b - u * 9, u * 13, u * 9, q('#c2402e')); tri(x, W * 0.58 + u * 6.5, b - u * 9, u * 8, u * 6, q('#7a4a3a')); rect(x, W * 0.58 + u * 4.5, b - u * 5, u * 4, u * 5, q('#faf3e6'));
      rect(x, W * 0.58 + u * 14, b - u * 12, u * 4, u * 12, q('#d8d4cc')); dot(x, W * 0.58 + u * 16, b - u * 12, u * 2, q('#8a98a8'));
      tri(x, W * 0.24, b, u * 2.6, u * 24, q('#f2e8d4')); x.strokeStyle = q('#fffaf0'); x.lineWidth = u * 1.1;
      for (var k = 0; k < 4; k++) { var a = k * 1.5708 + 0.5; x.beginPath(); x.moveTo(W * 0.24, b - u * 13); x.lineTo(W * 0.24 + Math.cos(a) * u * 8, b - u * 13 + Math.sin(a) * u * 8); x.stroke(); }
      hills(x, W, H, b + u * 5, u * 2, q(CS.isThanksgiving ? '#b8742e' : '#74ac52'), 3);
      for (var i = 0; i < 14; i++) dot(x, W * hash(i * 7), b + u * 7 + hash(i) * u * 8, u * 0.7, q(of(['#f6d24a', '#ffffff', '#ff9ab8'], i)));
    },
    candy: function (x, W, H, u, b, q) {
      hills(x, W, H, b, u * 4, q('#ffb8dc'), 2.4);
      [[0.16, 16, '#ff6a9a'], [0.34, 11, '#7ac8ff'], [0.82, 18, '#ffc83a'], [0.66, 10, '#a88aff']].forEach(function (l) { rect(x, W * l[0] - u * 0.5, b - u * l[1], u, u * l[1] + u * 3, q('#ffffff')); dot(x, W * l[0], b - u * l[1], u * 4.4, q(l[2])); x.strokeStyle = q('#ffffff'); x.lineWidth = u * 0.8; x.beginPath(); x.arc(W * l[0], b - u * l[1], u * 2.4, 0, 5); x.stroke(); });
      rect(x, W * 0.46, b - u * 8, u * 11, u * 9, q('#b8743a')); tri(x, W * 0.46 + u * 5.5, b - u * 8, u * 7.5, u * 7, q('#fff4f8')); rect(x, W * 0.46 + u * 4, b - u * 4, u * 3, u * 5, q('#7a4424'));
      hills(x, W, H, b + u * 5, u * 2, q('#fff0f6'), 3.4);
      for (var i = 0; i < 9; i++) { dot(x, W * (i + 0.5) / 9, b + u * 8 + hash(i) * u * 4, u * 1.6, q(of(['#ff6a9a', '#ffc83a', '#7ad87a', '#6ac0ff', '#c08aff'], i))); }
    },
    beach: function (x, W, H, u, b, q) {
      rect(x, 0, b - u * 4, W, H, q('#2fa8c8')); for (var i = 0; i < 8; i++) rect(x, hash(i) * W, b - u * 3 + i * u, u * 8, u * 0.5, q('#8fe0f0'));
      rect(x, W * 0.74, b - u * 20, u * 4, u * 17, q('#ffffff')); rect(x, W * 0.74, b - u * 15, u * 4, u * 3, q('#e04a3a')); rect(x, W * 0.74, b - u * 9, u * 4, u * 3, q('#e04a3a')); tri(x, W * 0.74 + u * 2, b - u * 20, u * 3, u * 3, q('#e04a3a'));
      hills(x, W, H, b + u * 4, u * 1.6, q('#f6dca0'), 1.6);
      [[0.14, 1], [0.92, -1]].forEach(function (p) { x.strokeStyle = q('#9a6c3e'); x.lineWidth = u * 1.5; x.beginPath(); x.moveTo(W * p[0], b + u * 8); x.quadraticCurveTo(W * p[0], b - u * 4, W * p[0] + p[1] * u * 4, b - u * 12); x.stroke(); for (var f = 0; f < 6; f++) { var a = f / 6 * 6.28; x.strokeStyle = q('#3c9040'); x.lineWidth = u * 1.5; x.beginPath(); x.moveTo(W * p[0] + p[1] * u * 4, b - u * 12); x.quadraticCurveTo(W * p[0] + p[1] * u * 4 + Math.cos(a) * u * 5, b - u * 15, W * p[0] + p[1] * u * 4 + Math.cos(a) * u * 8, b - u * 9 + Math.sin(a) * u * 3); x.stroke(); } });
    },
    swamp: function (x, W, H, u, b, q) {
      hills(x, W, H, b, u * 2, q('#5a6e3e'), 3);
      for (var i = 0; i < 6; i++) { var tx = W * (i + 0.5) / 6 + (hash(i) - 0.5) * u * 6, h = u * (14 + hash(i * 3) * 10); x.strokeStyle = q('#4a3e2e'); x.lineWidth = u * 1.5; x.beginPath(); x.moveTo(tx, b + u * 6); x.lineTo(tx, b - h); x.moveTo(tx, b - h * 0.5); x.lineTo(tx + u * 5, b - h * 0.8); x.moveTo(tx, b - h * 0.6); x.lineTo(tx - u * 4, b - h * 0.9); x.stroke(); dot(x, tx, b - h, u * 4, q('#62803e')); }
      rect(x, 0, b + u * 4, W, H, q('#4e6e4a')); for (var k = 0; k < 8; k++) { x.fillStyle = q('#6aa04a'); x.beginPath(); x.ellipse(W * hash(k * 5), b + u * 7 + hash(k) * u * 8, u * 3, u, 0, 0, 6.28); x.fill(); }
      rect(x, 0, b - u * 2, W, u * 3, 'rgba(230,236,190,0.28)'); rect(x, 0, b + u * 2, W, u * 2, 'rgba(230,236,190,0.22)');
      for (var f = 0; f < 10; f++) dot(x, W * hash(f * 11), b - u * 8 * hash(f * 2), u * 0.5, '#e8ff9a');
    },
    forest: function (x, W, H, u, b, q) {
      dot(x, W * 0.72, H * 0.24, u * 5.5, '#fff6d8');
      for (var r = 0; r < 3; r++) for (var i = 0; i < 9; i++) { var tx = W * (i + r * 0.33) / 8.5; tri(x, tx, b + u * (4 + r * 3), u * (5 - r * 0.4), u * (22 - r * 5 + hash(i + r) * 4), q(['#3a4478', '#2e4a66', '#244a4c'][r])); }
      rect(x, 0, b + u * 8, W, H, q('#24463e'));
      for (var k = 0; k < 7; k++) { var mx = W * (k + 0.4) / 7; rect(x, mx - u * 0.6, b + u * 6, u * 1.2, u * 5, '#e8e0f0'); x.fillStyle = of(['#7af0e8', '#d09aff'], k); x.beginPath(); x.arc(mx, b + u * 6.4, u * 2.6, Math.PI, 0); x.fill(); }
      for (var f = 0; f < 16; f++) dot(x, W * hash(f * 7), b - u * 10 * hash(f * 3), u * 0.45, '#c8fff0');
    },
    city: function (x, W, H, u, b, q) {
      for (var s = 0; s < 11; s++) { x.fillStyle = '#2a1a28'; x.beginPath(); x.moveTo(W * s / 10 - u * 5, 0); x.lineTo(W * s / 10, u * (7 + hash(s) * 9)); x.lineTo(W * s / 10 + u * 5, 0); x.fill(); }
      for (var i = 0; i < 9; i++) { var h = u * (10 + hash(i * 5) * 16), w = u * 7.4, l = W * i / 9; rect(x, l, b - h + u * 4, w, h + u * 6, of(['#7a3e4a', '#9a5040', '#5a4a68', '#8a5e40'], i)); for (var y = 0; y < h / (u * 3) - 1; y++) for (var c = 0; c < 2; c++) if (hash(i * 9 + y * 3 + c) > 0.35) rect(x, l + u * (1.3 + c * 3), b - h + u * (6 + y * 3), u * 1.6, u * 1.7, '#ffd880'); rect(x, l + u, b - h + u * 4.6, w - u * 2, u * 0.6, of(['#ff5a8a', '#5af0ff', '#ffd24a', '#8aff6a'], i)); }
      // the sandwich over City Hall
      var sx = W * 0.5, sy = b - u * 20; rect(x, sx - u * 6, sy + u * 5, u * 12, u * 2.4, '#e0a050'); rect(x, sx - u * 6.8, sy + u * 3.8, u * 13.6, u * 1.4, '#6fbf3a'); rect(x, sx - u * 6.4, sy + u * 1.8, u * 12.8, u * 2.2, '#d88a2a'); x.fillStyle = '#e8ac5c'; x.beginPath(); x.ellipse(sx, sy + u * 2, u * 6.4, u * 5, 0, Math.PI, 0); x.fill();
      rect(x, 0, b + u * 8, W, H, '#4a3a44');
    },
    desert: function (x, W, H, u, b, q) {
      tri(x, W * 0.66, b + u * 2, u * 13, u * 17, q('#e0a85e')); x.fillStyle = q('#c88c48'); x.beginPath(); x.moveTo(W * 0.66, b - u * 15); x.lineTo(W * 0.66 + u * 13, b + u * 2); x.lineTo(W * 0.66 + u * 4, b + u * 2); x.fill(); tri(x, W * 0.4, b + u * 2, u * 8, u * 10, q('#d89c54'));
      hills(x, W, H, b + u, u * 3, q('#f0c07a'), 2.2); hills(x, W, H, b + u * 6, u * 3, q('#e4ae66'), 3);
      [[0.12, 9], [0.9, 7]].forEach(function (p) { rect(x, W * p[0], b - u * p[1] + u * 6, u * 2.2, u * p[1], q('#5a9a4a')); rect(x, W * p[0] - u * 2.4, b - u * p[1] + u * 8, u * 1.4, u * 3.4, q('#5a9a4a')); rect(x, W * p[0] - u * 2.4, b - u * p[1] + u * 10.4, u * 3, u * 1.3, q('#5a9a4a')); });
    },
    ice: function (x, W, H, u, b, q, m) {
      for (var a = 0; a < 3; a++) { x.strokeStyle = ['rgba(120,255,200,0.35)', 'rgba(140,200,255,0.35)', 'rgba(210,150,255,0.3)'][a]; x.lineWidth = u * 4; x.beginPath(); for (var i = 0; i <= 20; i++) x.lineTo(W * i / 20, H * (0.14 + a * 0.07) + Math.sin(i * 0.6 + a) * u * 2.4); x.stroke(); }
      [[0.2, 10, 16], [0.52, 13, 21], [0.82, 11, 17]].forEach(function (p) { tri(x, W * p[0], b + u * 3, u * p[1], u * p[2], q('#9ccbe8')); tri(x, W * p[0], b + u * 3 - u * p[2] * 0.55, u * p[1] * 0.45, u * p[2] * 0.45, q('#ffffff')); });
      hills(x, W, H, b + u * 3, u * 2, q('#f4faff'), 2.6);
      for (var k = 0; k < 6; k++) { var tx = W * (k + 0.3) / 6; tri(x, tx, b + u * 8, u * 2.6, u * 8, q('#4a8a8a')); tri(x, tx, b + u * 3.4, u * 1.4, u * 4, q('#ffffff')); }
      for (var s = 0; s < 30; s++) dot(x, W * hash(s), H * hash(s * 2.2), u * 0.5, '#ffffff');
    },
    thunder: function (x, W, H, u, b, q) {
      for (var i = 0; i < 7; i++) puffs(x, W * i / 6, H * 0.14 + hash(i) * u * 4, u * 5, '#4a4a68');
      [[0.2, 12, 18], [0.5, 17, 27], [0.82, 13, 20]].forEach(function (p) { tri(x, W * p[0], b + u * 6, u * p[1], u * p[2], q('#4e506a')); tri(x, W * p[0], b + u * 6 - u * p[2] * 0.72, u * p[1] * 0.28, u * p[2] * 0.28, q('#c8cce4')); });
      [[0.34, 0.2], [0.7, 0.18]].forEach(function (l) { x.strokeStyle = '#fff28a'; x.lineWidth = u * 1.1; x.beginPath(); x.moveTo(W * l[0], H * l[1]); x.lineTo(W * l[0] - u * 3, H * l[1] + u * 7); x.lineTo(W * l[0] + u, H * l[1] + u * 7); x.lineTo(W * l[0] - u * 2.4, H * l[1] + u * 15); x.stroke(); });
      hills(x, W, H, b + u * 6, u * 2, q('#6a7080'), 2.5);
    },
    fire: function (x, W, H, u, b) {
      x.fillStyle = '#3c2424'; x.beginPath(); x.moveTo(W * 0.5 - u * 22, b + u * 5); x.lineTo(W * 0.5 - u * 5, b - u * 19); x.lineTo(W * 0.5 + u * 5, b - u * 19); x.lineTo(W * 0.5 + u * 22, b + u * 5); x.fill();
      rect(x, W * 0.5 - u * 5, b - u * 19.6, u * 10, u * 1.6, '#ffb03a'); x.strokeStyle = '#ff7a1e'; x.lineWidth = u * 2; x.beginPath(); x.moveTo(W * 0.5, b - u * 18); x.quadraticCurveTo(W * 0.5 - u * 4, b - u * 8, W * 0.5 + u * 3, b + u * 5); x.stroke();
      for (var p = 0; p < 4; p++) puffs(x, W * 0.5 + (p - 1.5) * u * 4, b - u * 24 - p % 2 * u * 3, u * 3.4, 'rgba(70,50,56,0.85)');
      tri(x, W * 0.12, b + u * 5, u * 9, u * 12, '#4a2c2a'); tri(x, W * 0.9, b + u * 5, u * 10, u * 14, '#4a2c2a'); rect(x, 0, b + u * 4, W, H, '#ff6a1a'); hills(x, W, H, b + u * 7, u * 1.6, '#3a2626', 5);
      for (var k = 0; k < 22; k++) dot(x, W * hash(k * 3), b * hash(k * 5), u * 0.5, '#ffc04a');
    },
    clouds: function (x, W, H, u, b, q) {
      ['#ff8a9a', '#ffc07a', '#fff08a', '#9ae8a0', '#8ac8ff', '#c0a0ff'].forEach(function (c, k) { x.strokeStyle = c; x.globalAlpha = 0.8; x.lineWidth = u * 1.5; x.beginPath(); x.arc(W * 0.5, b + u * 6, u * (24 - k * 1.45), Math.PI, 0); x.stroke(); }); x.globalAlpha = 1;
      [[0.4, 13, '#ffb8d8'], [0.5, 19, '#c8a0f0'], [0.6, 13, '#a8d0ff']].forEach(function (t) { rect(x, W * t[0] - u * 2, b - u * t[1] + u * 6, u * 4, u * t[1], q('#fffaff')); tri(x, W * t[0], b - u * t[1] + u * 6, u * 3, u * 6, q(t[2])); rect(x, W * t[0] - u * 0.6, b - u * t[1] + u * 10, u * 1.2, u * 2.4, '#fff0a8'); });
      for (var i = 0; i < 8; i++) puffs(x, W * i / 7, b + u * 6 + hash(i) * u * 2, u * 5.5, q(of(['#ffffff', '#fdf0ff', '#f0f6ff'], i))); rect(x, 0, b + u * 9, W, H, q('#ffffff'));
      for (var s = 0; s < 12; s++) dot(x, W * hash(s * 3), b * hash(s), u * 0.5, '#fff6c0');
    },
    galaxy: function (x, W, H, u, b) {
      stars(x, W, H, 130, 0.9); var g = x.createRadialGradient(W * 0.4, H * 0.4, 2, W * 0.4, H * 0.4, u * 22); g.addColorStop(0, 'rgba(255,140,220,0.5)'); g.addColorStop(1, 'rgba(90,60,200,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      dot(x, W * 0.78, H * 0.3, u * 6, '#ff9a5a'); x.strokeStyle = '#ffe0a0'; x.lineWidth = u * 1.1; x.beginPath(); x.ellipse(W * 0.78, H * 0.3, u * 10.5, u * 2.6, -0.3, 0, 6.28); x.stroke(); dot(x, W * 0.14, H * 0.22, u * 3, '#5ac8ff'); dot(x, W * 0.3, H * 0.5, u * 1.6, '#ff7ab8');
      hills(x, W, H, b + u * 5, u * 2, '#6a5c9c', 2); [[0.2, 2.4], [0.55, 3.4], [0.84, 2]].forEach(function (c) { x.fillStyle = '#4e4280'; x.beginPath(); x.ellipse(W * c[0], b + u * 8, u * c[1], u * c[1] * 0.35, 0, 0, 6.28); x.fill(); });
    }
  };

  var DIM = { day: 0, dusk: 0.28, night: 0.62 };
  var TURF = { farm: 0x8cc458, candy: 0xff9cc6, beach: 0xffd98c, swamp: 0x6f8a44, forest: 0x4c9464, city: 0x66525e,
    desert: 0xf0b862, ice: 0xd4ecfc, thunder: 0x767a96, fire: 0x64342e, clouds: 0xffdcf2, galaxy: 0x7450cc };

  CS.scenery = {
    Bag: Bag,
    kit: function (id) { return K[id] || K.farm; },
    hash: hash,
    planet: planet, puff: puff,
    /* The colour of the ground seen from a long way off: on the map, and on
       the story cards, where there is no grass texture to do the work. */
    turf: function (id) { return TURF[id] || TURF.farm; },

    /* Paint island `id` into a W x H canvas as it looks at that hour. */
    paint: function (x, W, H, mode, id) {
      id = SKY[id] ? id : 'farm';
      if (FIXED[id]) mode = 'day';
      var s = SKY[id], u = H / 60, b = H * 0.72, dim = DIM[mode] || 0;
      var sky = mode === 'night' ? ['#0b1030', '#1c2a5a', '#3a3f6a'] : mode === 'dusk' ? ['#4a4f8f', '#e88a5a', '#f6c37a'] : s;
      if (mode !== 'day') sky = sky.map(function (c, i) { return mixHex(c, s[i], 0.25); });
      var g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, sky[0]); g.addColorStop(0.6, sky[1]); g.addColorStop(0.85, sky[2]); g.addColorStop(1, sky[2]);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      if (mode === 'night') { stars(x, W, H, 60); dot(x, W * 0.78, H * 0.2, u * 5, '#fff6d8'); dot(x, W * 0.78 + u * 2.4, H * 0.2 - u * 1.4, u * 4.3, sky[0]); }
      else if (mode === 'dusk') dot(x, W * 0.2, H * 0.6, u * 6, '#ffe8a8');
      else if (!FIXED[id] && id !== 'forest' && id !== 'thunder' && id !== 'swamp') {
        dot(x, W * 0.15, H * 0.18, u * 5, '#fff6c8');
        puffs(x, W * 0.38, H * 0.2, u * 3.4, 'rgba(255,255,255,0.85)'); puffs(x, W * 0.86, H * 0.3, u * 2.8, 'rgba(255,255,255,0.85)');
      }
      var q = dim ? function (c) { return mixHex(c, mode === 'night' ? '#141c40' : '#7a4048', dim); } : function (c) { return c; };
      ART[id](x, W, H, u, b, q, mode);
    }
  };
})(window.CS);
