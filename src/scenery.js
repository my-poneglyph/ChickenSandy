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
  var N = CS.nature, MAT = null;
  function mats() {
    if (!MAT) {
      MAT = {
        // a shade under full brightness, so the lit kitchen is what the eye goes to
        paint: CS.mat({ color: 0xe4e4e4, rough: 0.82, vc: true, surf: true }),
        glow: CS.mat({ color: 0xffffff, basic: true, vc: true })
      };
    }
    return MAT;
  }

  var geos = {};       // lighter shapes than the models use: scenery has hundreds
  function geo(key, make) { return geos[key] || (geos[key] = make()); }
  function wob(x, y, z, s) { return Math.sin(x * 3.1 + s) * Math.sin(y * 2.7 + s * 1.7) * 0.5 + Math.sin(z * 3.7 + x * 1.9 + s * 2.3) * 0.32 + Math.sin(x * 7.3 + y * 6.1 + z * 5.7 + s) * 0.18; }
  /* A boulder: a ball with its sides knocked off and its surface roughed up. */
  function lumpGeo(v, small) {
    return geo('lump' + v + (small ? 's' : ''), function () {
      var g = small ? new THREE.SphereGeometry(1, 15, 10) : new THREE.SphereGeometry(1, 26, 18), p = g.attributes.position, q = new THREE.Vector3(), cuts = [];
      for (var k = 0; k < 9; k++) cuts.push(new THREE.Vector3(hash(v * 9 + k) - 0.5, hash(v * 5 + k * 3) - 0.35, hash(v * 7 + k * 5) - 0.5).normalize());
      for (var i = 0; i < p.count; i++) {
        q.fromBufferAttribute(p, i);
        cuts.forEach(function (c) { var d = q.dot(c); if (d > 0.82) q.addScaledVector(c, (0.82 - d) * 0.6); });
        q.multiplyScalar(1.12 + wob(q.x * 0.8, q.y * 0.8, q.z * 0.8, v) * 0.13);
        p.setXYZ(i, q.x, q.y, q.z);
      }
      g.computeVertexNormals(); return g;
    });
  }
  /* A mountain, one unit each way: ridges, gullies, and snow (or embers) down
     to a ragged line. `flat` is how wide the crater is. */
  function peakGeo(v, hex, cap, capHex, flat) {
    return geo(['peak', v, hex, cap, capHex, flat].join(), function () {
      var fine = flat > 0, A = fine ? 96 : 40, H = fine ? 40 : 18, pos = [], col = [], uv = [], idx = [], a = CS.linear(hex), b = CS.linear(capHex), c = new THREE.Color();
      for (var j = 0; j <= H; j++) for (var i = 0; i <= A; i++) {
        var t = j / H, an = i % A / A * 6.28318, ridge = Math.abs(Math.sin(an * 2.5 + v + t * 1.3)) * 0.5 + Math.abs(Math.sin(an * 5.5 + v * 2.1 - t * 2)) * 0.3 + Math.sin(an * 12 + v) * 0.1;
        if (fine) ridge += (Math.abs(Math.sin(an * 9.5 + t * 5 + Math.sin(t * 9 + an * 3))) - 0.5) * 0.22 + (hash(i % A * 1.7 + j * 5.3) - 0.5) * 0.12;
        var r = (flat + (1 - flat) * Math.pow(1 - t, 1.25)) * (0.82 + ridge * 0.34 * Math.sin(Math.min(1, t * 1.1 + 0.15) * 3.0)), y = t + (j === H ? 0 : wob(Math.sin(an) * 2, t * 5, Math.cos(an) * 2, v) * 0.05 * (1 - t));
        pos.push(Math.sin(an) * r, y, Math.cos(an) * r); uv.push(i / A, t);
        var k = cap ? CS.clamp((t - (1 - cap) + (ridge - 0.4) * 0.28 + Math.sin(an * 9 + v) * 0.04) * 9, 0, 1) : 0;
        c.copy(a).multiplyScalar((0.72 + ridge * 0.5 + t * 0.15) * (fine ? 0.82 + 0.3 * Math.abs(Math.sin(t * 34 + Math.sin(an * 4) * 1.5)) : 1)).lerp(b, k); col.push(c.r, c.g, c.b);
        if (i < A && j < H) { var q = j * (A + 1) + i; idx.push(q, q + 1, q + A + 2, q, q + A + 2, q + A + 1); }
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      return g;
    });
  }

  /* A proper mountain, one unit each way: a summit with lesser ones on its
     shoulders, sharp ridges running down between gullies, bands of rock,
     scree at the foot, and snow (or embers) lying wherever it is high enough
     and flat enough to settle. `slope` is how tall it will be for its width,
     which is what decides where the snow can lie. */
  function vnoise(x, y, s) {
    var i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    function r(p, q) { var h = Math.sin(p * 127.1 + q * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); }
    return (r(i, j) * (1 - a) + r(i + 1, j) * a) * (1 - b) + (r(i, j + 1) * (1 - a) + r(i + 1, j + 1) * a) * b;
  }
  function massifGeo(v, hex, cap, capHex, slope, big) {
    return geo(['massif', v, hex, cap, capHex, slope, big].join(), function () {
      var low = CS.platform && CS.platform.mobile, A = big ? low ? 64 : 112 : low ? 30 : 46, J = big ? low ? 28 : 50 : low ? 14 : 20, i, j, k, pos = [], col = [], uv = [], idx = [], rid = [];
      var tops = [[0, 0, 1, 1]];
      for (k = 0; k < 4; k++) { var an = v * 1.7 + k * 1.571 + hash(v * 9 + k) * 0.7, e = 0.34 + hash(v * 5 + k * 3) * 0.16; tops.push([Math.sin(an) * e, Math.cos(an) * e, 0.44 + hash(v * 3 + k * 7) * 0.26, 0.6]); }
      function ridged(x, z) { var s = 0, a = 0.55, f = 3.1; for (var o = 0; o < (big ? 4 : 3); o++) { var q = 1 - Math.abs(vnoise(x * f + 20, z * f + 20, v + o) * 2 - 1); s += q * q * a; a *= 0.5; f *= 2.05; } return s; }
      function up(x, z) {
        var wx = x + (vnoise(x * 3 + 9, z * 3 + 9, v + 7) - 0.5) * 0.24, wz = z + (vnoise(x * 3 + 30, z * 3 + 9, v + 8) - 0.5) * 0.24, near = Math.max(0, 1 - Math.hypot(x, z) * 7), h = 0;
        wx += (x - wx) * near; wz += (z - wz) * near;               // the summit stays where it was put
        tops.forEach(function (t) { var d = Math.hypot(wx - t[0], wz - t[1]) / t[3]; if (d < 1) h = Math.max(h, t[2] * Math.pow(1 - d, 0.96)); });
        var R = ridged(x, z), rim = Math.min(1, (1 - Math.hypot(x, z)) * 4);
        rid.last = R;
        var an = Math.atan2(wx, wz), spur = Math.pow(1 - Math.abs(Math.sin(an * 2.5 + v * 1.3 + Math.hypot(x, z) * 1.6)), 1.4);        // long ridges running down from the top
        h *= 1 + (spur - 0.45) * 0.22 * Math.min(1, Math.hypot(x, z) * 4);
        return Math.max(0, h * (0.82 + R * 0.26) + (R - 0.35) * 0.16 * Math.min(1, h * 5) * (1 - h * 0.7)) * rim;
      }
      for (j = 0; j <= J; j++) for (i = 0; i <= A; i++) {
        var a2 = (i % A) / A * 6.28318, r = Math.pow(j / J, 1.15), x = Math.sin(a2) * r, z = Math.cos(a2) * r;
        pos.push(x, up(x, z), z); rid.push(rid.last); uv.push(i / A, j / J);
        if (i < A && j < J) { var q = j * (A + 1) + i; idx.push(q, q + A + 1, q + A + 2, q, q + A + 2, q + 1); }
      }
      var peak = pos[1]; for (i = 1; i < pos.length; i += 3) { peak = Math.max(peak, pos[i]); } for (i = 1; i < pos.length; i += 3) pos[i] /= peak;
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      var nm = g.attributes.normal, base = CS.linear(hex), warm = CS.linear(CS.shade(hex, 26)), dark = CS.linear(CS.shade(hex, -34)), top = CS.linear(capHex), c = new THREE.Color();
      for (i = 0; i < nm.count; i++) {
        var X = pos[i * 3], y = pos[i * 3 + 1], Z = pos[i * 3 + 2], nx = nm.getX(i) * slope, ny = nm.getY(i), nz = nm.getZ(i) * slope, flat = ny / Math.sqrt(nx * nx + ny * ny + nz * nz), wob2 = vnoise(X * 9 + 40, Z * 9 + 40, v);
        var band = Math.sin((y * 15 + wob2 * 1.6 + X * 2) * 2.2) * 0.5 + 0.5;
        c.copy(base).lerp(warm, band * 0.8).lerp(dark, CS.clamp((0.62 - rid[i]) * 1.7, 0, 0.75)).multiplyScalar(0.8 + rid[i] * 0.45);
        if (y < 0.16) c.lerp(warm, (0.16 - y) * 3.5);                                                                          // scree
        var snow = cap ? CS.clamp((y - (1 - cap) + (wob2 - 0.5) * 0.16) * 11, 0, 1) * CS.clamp((flat - 0.24 - (1 - y) * 0.16) * 7 + (y > 0.86 ? 1 : 0), 0, 1) : 0;
        c.lerp(top, snow); col.push(c.r, c.g, c.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      return g;
    });
  }

  /* A crystal, one unit tall: a lopsided prism that thickens and then breaks
     to an off-centre point, cut flat so the light catches each side. */
  function gemGeo(v) {
    return geo('gem' + v, function () {
      var S = 6, R = [[0, 0.72], [0.12, 0.86], [0.62 + hash(v) * 0.1, 1], [0.84, 0.6], [1, 0.03]], P = [], C = [], U = [], lean = (hash(v + 3) - 0.5) * 0.5;
      function at(j, i) { var a = (i % S + (hash(v * 7 + i % S) - 0.5) * 0.6) / S * 6.28318, k = R[j][1] * (0.82 + hash(v * 3 + i % S) * 0.3), t = R[j][0]; if (j > 1 && j < 4) t += (hash(v * 5 + i % S) - 0.5) * 0.11; return [Math.sin(a) * k + (j > 2 ? lean * (j - 2) : 0), t, Math.cos(a) * k, 0.62 + t * 0.6]; }
      for (var j = 0; j < 4; j++) for (var i = 0; i < S; i++) [at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j, i), at(j + 1, i + 1), at(j + 1, i)].forEach(function (p) { P.push(p[0], p[1], p[2]); C.push(p[3], p[3], p[3]); U.push(0, 0); });
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
      return g;
    });
  }

  var LISTS = ['paint', 'glow', 'leaf', 'mover', 'fogs', 'smokes'];
  function Bag() { this.clear(); }
  Bag.prototype.clear = function () { var self = this; LISTS.forEach(function (n) { self[n] = []; }); };
  Bag.prototype.push = function (m, hex, o) {
    o = o || {};
    var d = m.userData;
    d.tint = CS.linear(hex);
    if (!o.glow && !this.still) d.warp = 1;
    if (o.rx || o.ry || o.rz) m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
    if (!o.glow) {
      d.k = N.kindOf(hex, o); d.ls = m.scale.clone();
      if (d.k < 6 || d.k > 7 && d.k !== 10) d.off = (this.paint.length * 0.73) % 7;        // no two planks alike
    }
    this[o.glow ? 'glow' : 'paint'].push(m);
    return m;
  };
  Bag.prototype.box = function (w, h, d, hex, x, y, z, o) {
    var m = this.push(CS.box(w, h, d, { long: 1, round: o && o.round != null ? o.round : Math.min(0.2, Math.min(w, h, d) * 0.36) }, x, y, z), hex, o), k = m.userData.k;
    if (k === N.KIND.shingle) m.userData.sw = 2;                        // the courses run along the ridge
    else if (k === N.KIND.wood && Math.max(w, d) > h) m.userData.sw = w > d ? 1 : 2;      // and grain along the plank
    return m;
  };
  Bag.prototype.ball = function (rx, ry, rz, hex, x, y, z, o) {
    var m = new THREE.Mesh(geo('ball', function () { return new THREE.SphereGeometry(1, 18, 12); }));
    m.position.set(x || 0, y || 0, z || 0);
    this.push(m, hex, o);
    m.scale.set(rx, ry, rz);
    if (m.userData.ls) m.userData.ls.set(rx, ry, rz);
    m.userData.lod = { ball: 1 };
    return m;
  };
  /* A ball that is mostly buried in something. */
  Bag.prototype.pearl = function (rx, ry, rz, hex, x, y, z, o) {
    var m = this.ball(rx, ry, rz, hex, x, y, z, o);
    m.geometry = geo('ball11', function () { return new THREE.SphereGeometry(1, 11, 7); }); m.userData.lod = null;
    return m;
  };
  Bag.prototype.lump = function (rx, ry, rz, hex, x, y, z, v, o) {
    var q = o || {}; q.stone = !q.k;
    var m = this.ball(rx, ry, rz, hex, x, y, z, q);
    var n = Math.floor(hash(v || 0) * 5);
    m.geometry = lumpGeo(n); m.userData.lod = { lump: n };
    return m;
  };
  Bag.prototype.peak = function (r, h, hex, cap, capHex, x, y, z, v, flat) {
    var m = new THREE.Mesh(peakGeo(Math.floor(hash(v || 0) * 4), hex, cap, capHex, flat || 0));
    m.position.set(x, y, z); m.scale.set(r, h, r);
    this.push(m, 0xffffff, { stone: true });
    return m;
  };
  Bag.prototype.massif = function (r, h, hex, cap, capHex, v) {
    var m = new THREE.Mesh(massifGeo(Math.floor(hash(v || 0) * 4), hex, cap, capHex, Math.round(h / r * 2) / 2, r >= 4));
    m.scale.set(r * 1.12, h, r * 1.12); m.rotation.y = 0;
    this.push(m, 0xffffff, { stone: true, ry: hash((v || 0) + 3) * 6.283 });
    return m;
  };
  Bag.prototype.cyl = function (rt, rb, h, hex, x, y, z, o) {
    var m = this.push(CS.cyl(rt, rb, h, {}, x, y, z, (o && o.seg) || 14), hex, o);
    m.userData.lod = { rt: rt, rb: rb, h: h };
    return m;
  };
  Bag.prototype.gem = function (r, h, hex, x, y, z, v, rz) {
    var m = new THREE.Mesh(gemGeo(Math.floor(hash(v) * 6)));
    m.position.set(x, y, z); this.push(m, hex, { rz: rz, ry: hash(v * 2) * 3, k: 'gloss' }); m.scale.set(r, h, r); m.userData.ls.set(r, h, r);
    return m;
  };
  Bag.prototype.cone = function (r, h, hex, x, y, z, o) {
    if (o && o.stone && h > 1.4 && h > r * 1.5) return this.peak(r * 1.1, h, hex, 0, hex, x, y - h / 2, z, x * 3 + h + (o.ry || 0));      // a spire of rock, not a party hat
    return this.push(CS.cone(r, h, {}, x, y, z, (o && o.seg) || 12), hex, o);
  };
  Bag.prototype.ring = function (R, tube, arc, hex, x, y, z, o) {
    var m = this.push(CS.torus(R, tube, arc, {}, x, y, z), hex, o);
    m.userData.warp = 0;                  // a hoop bent out of true just looks broken
    m.userData.lod = { R: R, tube: tube, arc: arc || 6.2832 };
    return m;
  };
  /* Anything with leaves, or a flag: see GROW in nature.js. */
  Bag.prototype.plant = function (kind, hex, x, y, z, s, o) {
    o = o || {};
    var cell = kind === 'flag' ? !!o.point : N.CELL[o.cell || (kind === 'tuft' ? 'grass' : 'broad')];
    var m = new THREE.Mesh(N.plant(kind, Math.abs(Math.floor(o.v || 0)), cell, o.size || 0.8));
    m.position.set(x, y, z);
    if (s.length) m.scale.set(s[0], s[1], s[2]); else m.scale.setScalar(s);
    m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    m.userData.tint = CS.linear(hex); m.userData.sway = o.sway == null ? 1 : o.sway;
    this.leaf.push(m);
    return m;
  };
  /* Something that moves: fn(bag) builds it round its own middle, and
     anim(group, t, seed) turns it about. */
  Bag.prototype.move = function (x, y, z, fn, anim) {
    var b = new Bag(), m = new THREE.Object3D();
    b.still = true;                       // it turns, so it must not be bent out of true
    fn(b); m.position.set(x, y, z);
    m.userData = { bag: b, anim: anim };
    this.mover.push(m);
  };
  Bag.prototype.mist = function (x, y, z, size, d) { var m = new THREE.Object3D(); m.position.set(x, y, z); m.scale.setScalar(size); m.userData.d = d; this.fogs.push(m); };
  Bag.prototype.smoke = function (x, y, z, size, height, style) { var m = new THREE.Object3D(); m.position.set(x, y, z); m.scale.setScalar(size); m.userData = { h: height / size, o: style || {} }; this.smokes.push(m); };
  /* Draw something at the origin, then stand it at (x, z), turned and sized. */
  Bag.prototype.at = function (x, z, s, ry, fn, y) {
    var self = this, from = LISTS.map(function (n) { return self[n].length; });
    fn(this);
    var M = new THREE.Matrix4().compose(new THREE.Vector3(x, y || 0, z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0),
      new THREE.Vector3(s, s, s));
    LISTS.forEach(function (n, k) {
      for (var i = from[k]; i < self[n].length; i++) {
        var m = self[n][i];
        m.updateMatrix();
        m.matrix.premultiply(M);
        m.matrix.decompose(m.position, m.quaternion, m.scale);
        if (m.userData.warp) m.userData.warp *= s;
      }
    });
    return this;
  };
  /* All the leaves of an island as one mesh; each vertex knows how far the
     wind moves it. */
  function mergeLeaves(list) {
    var nv = 0, ni = 0;
    list.forEach(function (m) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; });
    var P = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3), S = new Float32Array(nv), I = new Uint32Array(ni), v = 0, w = 0, nm = new THREE.Matrix3();
    list.forEach(function (m) {
      m.updateMatrix(); nm.getNormalMatrix(m.matrix);
      var g = m.geometry.attributes, p = g.position.array, n = g.normal.array, u = g.uv.array, c = g.color.array, s = g.sway.array, ix = m.geometry.index.array;
      var e = m.matrix.elements, f = nm.elements, t = m.userData.tint, k = m.userData.sway * Math.min(m.scale.x, 2.2), b = v, i;
      for (i = 0; i < g.position.count; i++, v++) {
        var x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], a = n[i * 3], h = n[i * 3 + 1], d = n[i * 3 + 2];
        P[v * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[v * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[v * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        var nx = f[0] * a + f[3] * h + f[6] * d, ny = f[1] * a + f[4] * h + f[7] * d, nz = f[2] * a + f[5] * h + f[8] * d, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        Q[v * 3] = nx / l; Q[v * 3 + 1] = ny / l; Q[v * 3 + 2] = nz / l;
        U[v * 2] = u[i * 2]; U[v * 2 + 1] = u[i * 2 + 1];
        C[v * 3] = c[i * 3] * t.r; C[v * 3 + 1] = c[i * 3 + 1] * t.g; C[v * 3 + 2] = c[i * 3 + 2] * t.b;
        S[v] = s[i] * k;
      }
      for (i = 0; i < ix.length; i++) I[w++] = ix[i] + b;
    });
    var G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    G.setAttribute('color', new THREE.BufferAttribute(C, 3)); G.setAttribute('sway', new THREE.BufferAttribute(S, 1)); G.setIndex(new THREE.BufferAttribute(I, 1));
    G.computeBoundingSphere(); G.userData.baked = true;
    var mesh = new THREE.Mesh(G, N.leaf());
    mesh.customDepthMaterial = N.leafDepth();
    return mesh;
  }
  /* A pearl does not need as many corners as a boulder. Now that everything
     has its final size (`k` is the scale of whatever it will hang on), swap
     what is small for a plainer shape: nobody can count the sides. */
  function lighten(m, k) {
    var L = m.userData.lod, s = m.scale, r = Math.max(s.x, s.y, s.z) * k, n;
    if (!L) return;
    if (L.ball) {
      n = r < 0.06 ? 8 : r < 0.16 ? 11 : 0;
      if (n) m.geometry = geo('ball' + n, function () { return new THREE.SphereGeometry(1, n, n === 8 ? 5 : 7); });
    } else if (L.lump != null) {
      if (r < 0.3) m.geometry = lumpGeo(L.lump, true);
    } else if (L.h) {
      var R = Math.max(L.rt, L.rb) * Math.max(s.x, s.z) * k;
      n = R < 0.05 ? 7 : R < 0.1 ? 10 : 0;
      if (n) m.geometry = geo(['rod', L.rt, L.rb, L.h, n].join(), function () { return new THREE.CylinderGeometry(L.rt, L.rb, L.h, n); });
    } else if (L.tube * r < 0.07) m.geometry = geo(['hoop', L.R, L.tube, L.arc].join(), function () { return new THREE.TorusGeometry(L.R, L.tube, 6, Math.max(5, Math.round(L.arc * 3.6)), L.arc); });
  }
  /* Sort pieces into squares `cell` across, each to be a mesh of its own, so
     that what the camera cannot see need not be drawn. Squares with hardly
     anything in them are lumped together. */
  function tiles(list, cell) {
    if (!cell) return [list];
    var by = {}, out = [], rest = [];
    list.forEach(function (m) { var k = Math.floor(m.position.x / cell) + ',' + Math.floor(m.position.z / cell); (by[k] = by[k] || []).push(m); });
    for (var k in by) {
      if (by[k].reduce(function (n, m) { return n + m.geometry.attributes.position.count; }, 0) > 2500) out.push(by[k]); else rest = rest.concat(by[k]);
    }
    if (rest.length) out.push(rest);
    return out;
  }
  /* Bake it all down and hang it on `root`. Anything that moves is listed in
     root.userData.movers, for CS.scenery.animate(). */
  Bag.prototype.bake = function (root, receive, cell, k) {
    k = k || 1;
    var M = mats(), out = [], self = this, movers = root.userData.movers = root.userData.movers || [];
    function hang(m, rec) { m.castShadow = false; m.receiveShadow = rec; m.geometry.userData.baked = true; m.userData.tile = !!cell; root.add(m); out.push(m); }   // baked: so CS.dispose() frees it
    ['paint', 'glow'].forEach(function (n) {
      self[n].forEach(function (m) { lighten(m, k); });
      if (self[n].length) tiles(self[n], n === 'paint' && cell).forEach(function (l) { hang(CS.merge(l, M[n]), !!receive && n !== 'glow'); });
    });
    if (this.leaf.length) tiles(this.leaf, cell).forEach(function (l) { hang(mergeLeaves(l), !!receive); });
    if (this.fogs.length) root.add(N.fog(this.fogs.map(function (m) { return [m.position.x, m.position.y, m.position.z, m.scale.x, m.userData.d]; }), this.air));
    this.smokes.forEach(function (m) { var s = m.scale.x; root.add(N.plumeOf(m.position.x, m.position.y, m.position.z, s, s * m.userData.h, m.userData.o)); });
    this.mover.forEach(function (m, k) {
      var g = new THREE.Group(), q = new THREE.Group();
      g.position.copy(m.position); g.quaternion.copy(m.quaternion); g.scale.copy(m.scale); g.add(q); root.add(g);
      m.userData.bag.bake(q, receive, 0, k * m.scale.x).forEach(function (x) { out.push(x); });
      movers.push({ o: q, f: m.userData.anim, k: k + m.position.x });
    });
    this.clear();
    return out;
  };

  /* ------------------------------------------------------- shared pieces */
  /* A round head of leaves with a dark heart, so you cannot see through it. */
  function crown(c, r, hex, x, y, z, i, cell, size) {
    if (cell !== 'floss') c.ball(r * 0.66, r * 0.6, r * 0.66, CS.shade(hex, -46), x, y, z, { k: 'plain' }); else c.ball(r * 0.74, r * 0.68, r * 0.74, hex, x, y, z, { k: 'plain' });
    c.plant('canopy', hex, x, y, z, [r * 1.04, r * 0.95, r * 1.04], { v: i, cell: cell || 'broad', size: size, ry: (i || 0) * 1.3 });
  }
  var SPIN = { x: function (v) { return function (o, t) { o.rotation.x = t * v; }; }, y: function (v) { return function (o, t) { o.rotation.y = t * v; }; }, z: function (v) { return function (o, t) { o.rotation.z = t * v; }; } };
  function bob(h, v, turn) { return function (o, t, k) { o.position.y = Math.sin(t * (v || 1) + k) * h; if (turn) o.rotation.y = t * turn; }; }
  function tick(amp, v) { return function (o, t, k) { o.rotation.z = Math.sin(t * (v || 1.3) + k) * amp; }; }
  function leafy(c, i, greens, trunk, cell) {
    var a = hash(i * 3.3) * 6.28;
    trunk = trunk || 0x7a5232;
    c.cyl(0.14, 0.2, 1.1, trunk, 0, 1.25, 0, { seg: 9, k: 'bark' }); c.cyl(0.2, 0.34, 0.8, trunk, 0, 0.4, 0, { seg: 9, k: 'bark' });
    [0, 2.1, 4.2].forEach(function (b) { c.cyl(0.06, 0.1, 1.0, trunk, Math.sin(a + b) * 0.3, 1.75, Math.cos(a + b) * 0.3, { seg: 6, k: 'bark', rx: Math.cos(a + b) * 0.7, rz: -Math.sin(a + b) * 0.7 }); });
    crown(c, 1.12, of(greens, i), 0, 2.35, 0, i, cell);
    [0.2, 2.3, 4.3].forEach(function (b, k) { crown(c, 0.8 - k * 0.07, of(greens, i + k + 1), Math.sin(a + b) * 0.72, 1.92 + k * 0.16, Math.cos(a + b) * 0.72, i + k, cell); });
    crown(c, 0.68, CS.shade(of(greens, i + 1), 14), Math.sin(a) * 0.2, 3.0, Math.cos(a) * 0.2, i + 2, cell);
  }
  function firs(c, hex, snow) {
    c.cyl(0.07, 0.2, 2.6, 0x6a4428, 0, 1.3, 0, { seg: 8, k: 'bark' });
    c.plant('fir', hex, 0, 0.1, 0, [2.5, 3.6, 2.5], { v: hex % 4 });
    if (snow) c.plant('fir', 0xf4faff, 0, 0.2, 0, [2.2, 3.62, 2.2], { v: hex % 4 + 1 });
  }
  function clump(c, hexes, i, extra) {
    var h = of(hexes, i);
    crown(c, 0.62, h, 0, 0.42, 0, i, null, 0.8);
    crown(c, 0.44, CS.shade(h, 12), 0.46, 0.3, 0.12, i + 1, null, 0.8);
    c.plant('tuft', CS.shade(h, 8), -0.5, 0, 0.3, 0.5, { v: i });
    if (extra) extra(c, h);
  }
  function bedOf(c, i, edge, soil, fn) {
    c.cyl(1, 1.05, 0.24, edge, 0, 0.12, 0, { stone: true, sx: 1.66, sz: 0.52, seg: 28 });
    c.ball(1.52, 0.1, 0.42, soil, 0, 0.22, 0, { k: 'bark' });
    for (var k = 0; k < 7; k++) fn(c, -1.32 + k * 0.44, (hash(k + i * 7) - 0.5) * 0.35, k);
  }
  function flower(c, x, z, hex, h) {
    h = h || 0.4;
    c.plant('tuft', 0x5f9a3c, x, h - 0.2, z, [0.5, 0.42, 0.5], { v: x * 7 });
    c.plant('tuft', hex, x, h - 0.04, z, [0.42, 0.34, 0.42], { v: x * 11 + 1, cell: 'flower' });
  }
  function post(c, hex, glowHex, shape) {
    c.cyl(0.07, 0.1, 2.6, hex, 0, 1.3, 0, { seg: 8 });
    c.cyl(0.22, 0.26, 0.12, hex, 0, 0.06, 0, { seg: 8 });
    c.ball(0.2, 0.23, 0.2, glowHex, 0, 2.76, 0, { glow: true });
    if (shape !== 'bare') c.cone(0.28, 0.2, hex, 0, 3.02, 0, { seg: 6 });
  }
  function stallOf(c, wood, stripe, cream, goods) {
    [[-1.3, -0.7], [1.3, -0.7], [-1.3, 0.7], [1.3, 0.7]].forEach(function (p) { c.box(0.14, 2.3, 0.14, wood, p[0], 1.15, p[1]); });
    c.box(2.8, 0.9, 1.0, CS.shade(wood, 18), 0, 0.45, 0.4, { k: 'plank' });
    for (var i = 0; i < 6; i++) c.box(0.48, 0.08, 1.9, i % 2 ? cream : stripe, -1.2 + i * 0.48, 2.35, 0.1, { rx: 0.18, round: 0.02, k: 'cloth' });
    for (var v = 0; v < 6; v++) c.plant('flag', v % 2 ? cream : stripe, -1.2 + v * 0.48, 2.16, 1.04, [0.34, 0.46, 1], { point: true, rz: -1.5708 });
    for (var k = 0; k < 9; k++) c.ball(0.13, 0.13, 0.13, of(goods, k), -1.0 + k * 0.25, 0.98, 0.25 + (k % 2) * 0.2);
  }
  function fenceRun(c, len, hex) {
    var n = Math.round(len / 1.1);
    for (var i = 0; i <= n; i++) c.box(0.14, 0.8, 0.14, hex, -len / 2 + len * i / n, 0.4, 0);
    [0.3, 0.6].forEach(function (y) { c.box(len, 0.08, 0.06, hex, 0, y, 0, { round: 0 }); });
  }
  function rock(c, hex, i, s) {
    s = s || 1;
    c.lump(0.95 * s, 0.7 * s, 0.78 * s, hex, 0, 0.28 * s, 0, i, { ry: hash(i) * 3 });
    c.lump(0.52 * s, 0.44 * s, 0.5 * s, CS.shade(hex, -14), 0.75 * s, 0.18 * s, 0.3 * s, i + 1);
    c.lump(0.24 * s, 0.2 * s, 0.22 * s, CS.shade(hex, 10), -0.7 * s, 0.1 * s, 0.5 * s, i + 2);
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
  CS.mountain = function (c, i, id) {                  // one of a range, for the map: see worldmap.js
    var q = { thunder: [of([0x5c5e76, 0x666880, 0x54566e], i), 0.52, 0xeef0ff], ice: [of([0x8fb4d2, 0xa4cce8, 0x7fa6c8], i), 0.62, 0xffffff], fire: [of([0x4c3838, 0x5a403c], i), 0.3, 0xd8541e] }[id];
    mountain(c, 6.4 + hash(i) * 0.9, 7.6 + hash(i * 2 + 1) * 3.6, q[0], q[1], q[2]);
  };
  function mountain(c, r, h, hex, cap, capHex) {
    c.massif(r, h, hex, cap || 0, capHex || hex, r + h);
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
      c.plant('tuft', of([0xffffff, 0xffb0c8, 0xf6d24a], i), 0, 0.5, 0.25, [1.0, 0.5, 0.7], { cell: 'flower', v: i });
    },
    bed: function (c, i) { bedOf(c, i, 0xc8a27a, 0x5a3e2a, function (c, x, z, k) { flower(c, x, z, of([0xe8546a, 0xf3c33c, 0xffffff, 0xb07ae0, 0xff8a3c], k + i)); }); },
    lamp: function (c) { post(c, 0x7a5232, 0xffd27a); },
    stall: function (c, i) {
      if (i % 2) { stallOf(c, 0x8a5a33, 0xc8503e, 0xfaf3e6, [0xd6402f, 0xf3c33c, 0x6fbf3a, 0xe8892a]); return; }
      // a hay cart
      c.box(2.4, 0.2, 1.4, 0x9a6a3c, 0, 0.7, 0); crown(c, 1.0, 0xf0d070, 0, 1.05, 0, i, 'needle');
      [-0.8, 0.8].forEach(function (x) { c.ring(0.45, 0.07, 0, 0x6a4428, x, 0.45, 0.78); c.box(0.8, 0.06, 0.06, 0x6a4428, x, 0.45, 0.78); });
      c.box(0.1, 0.1, 1.6, 0x7a5232, 1.2, 0.7, 1.2, { ry: 0.3 });
    },
    centre: function (c) {          // the duck pond and its well
      c.cyl(2.3, 2.4, 0.2, 0xa9a090, 0, 0.1, 0, { seg: 22, stone: true }); c.cyl(2.05, 2.05, 0.06, 0x5ab0d8, 0, 0.22, 0, { seg: 22, k: 'gloss' });
      c.move(0, 0.3, 0, function (b) {            // ducks, going round and round
        [[1.2, 0, 1], [0, -1.4, 0.8], [-1.1, 0.7, 0.7], [0.2, 1.5, 0.6]].forEach(function (d) {
          b.at(d[0], d[1], d[2], Math.atan2(d[1], -d[0]) + 3.14, function () {
            b.ball(0.24, 0.17, 0.36, 0xffffff, 0, 0.08, 0); b.cone(0.12, 0.3, 0xffffff, 0, 0.18, -0.34, { rx: -1.1 }); b.cyl(0.07, 0.1, 0.3, 0xffffff, 0, 0.26, 0.24); b.ball(0.12, 0.12, 0.14, 0x2f7a4a, 0, 0.44, 0.27); b.ball(0.07, 0.03, 0.12, 0xf0a02a, 0, 0.42, 0.42);
            [-1, 1].forEach(function (s) { b.ball(0.06, 0.12, 0.26, 0xe4e0d8, s * 0.21, 0.12, -0.03); b.ball(0.02, 0.02, 0.02, 0x1e1828, s * 0.1, 0.47, 0.34); });
          });
        });
      }, function (o, t) { o.rotation.y = -t * 0.22; o.position.y = Math.sin(t * 2) * 0.02; });
      [0, 1, 2].forEach(function (k) { c.cyl(0.02, 0.03, 1.0, 0x6a9a3a, 1.7 - k * 0.15, 0.6, -0.9 + k * 0.2, { seg: 5 }); c.ball(0.05, 0.16, 0.05, 0x7a4a2a, 1.7 - k * 0.15, 1.1, -0.9 + k * 0.2); });
    },
    prop: function (c, i) {
      if (i % 3 === 0) { c.cyl(0.6, 0.6, 1.1, 0xe8c860, 0, 0.58, 0, { rz: 1.5708, seg: 20, k: 'bark' }); [-0.3, 0.3].forEach(function (x) { c.ring(0.605, 0.02, 0, 0x8a5a33, x, 0.58, 0, { ry: 1.5708 }); }); c.plant('tuft', 0xf0d470, 0.2, 0, 0.6, 0.6, { v: i }); }
      else if (i % 3 === 1) { fenceRun(c, 3.3, 0xfaf3e6); }
      else {          // a scarecrow, or a row of sunflowers
        [-0.6, 0, 0.6].forEach(function (x, k) { c.cyl(0.04, 0.05, 1.5, 0x5a8a34, x, 0.75, 0, { seg: 6 }); for (var p = 0; p < 12; p++) c.ball(0.05, 0.17, 0.025, p % 2 ? 0xffd23a : 0xf0a81e, x + Math.sin(p * 0.5236) * 0.24, 1.6 + Math.cos(p * 0.5236) * 0.24, 0.04, { rz: -p * 0.5236 }); c.plant('tuft', 0x6a9a3c, x, 0.4, 0, [0.5, 0.7, 0.5], { v: k }); c.ball(0.16, 0.16, 0.08, 0x6a4020, x, 1.6, 0.08); });
      }
    },
    landmark: function (c) {        // the red barn, its silo and the windmill
      c.box(9, 5, 7, 0xc2402e, 0, 2.5, 0, { k: 'plank' }); c.box(9.2, 0.3, 7.2, 0xfaf3e6, 0, 0.5, 0);
      c.box(5.4, 0.35, 7.8, 0x7a4a3a, -2.4, 6.3, 0, { rz: 0.62, k: 'shingle' }); c.box(5.4, 0.35, 7.8, 0x7a4a3a, 2.4, 6.3, 0, { rz: -0.62, k: 'shingle' });
      c.box(5.4, 4.0, 6.8, 0xc2402e, 0, 5.2, 0, { rz: 0.7854, k: 'plank' });
      c.box(2.6, 3.2, 0.2, 0xfaf3e6, 0, 1.7, 3.5); c.box(2.2, 2.8, 0.26, 0x9a2e20, 0, 1.6, 3.5);
      c.box(0.2, 3.6, 0.3, 0xfaf3e6, 0, 1.6, 3.5, { rz: 0.66 }); c.box(0.2, 3.6, 0.3, 0xfaf3e6, 0, 1.6, 3.5, { rz: -0.66 });
      c.box(1.1, 1.1, 0.2, 0xffd88a, 0, 5.6, 3.5, { glow: true });
      c.cyl(1.6, 1.6, 9, 0xd8d4cc, 7.2, 4.5, -1, { seg: 18, stone: true }); c.ball(1.65, 1.3, 1.65, 0x8a98a8, 7.2, 9, -1);
      c.cyl(0.9, 1.7, 8, 0xf2e8d4, -10, 4, 0, { seg: 16, k: 'brick' }); c.cone(1.4, 1.6, 0xb5482f, -10, 8.7, 0, { seg: 16, k: 'scales' }); c.box(0.8, 1.5, 0.2, 0x7a4a2a, -10, 0.8, 1.6, { k: 'plank' }); c.ball(0.3, 0.3, 0.1, 0xffd88a, -10, 4.2, 1.32, { glow: true });
      c.move(-10, 7.6, 1.6, function (b) {         // sails of canvas on lattice arms
        b.cyl(0.22, 0.22, 0.5, 0x6a4428, 0, 0, 0, { rx: 1.5708 });
        for (var k = 0; k < 4; k++) { var a = k * 1.5708, s = Math.sin(a), q = Math.cos(a); b.box(0.12, 5.0, 0.12, 0x6a4428, s * 2.5, q * 2.5, 0, { rz: -a }); b.box(0.85, 3.8, 0.04, 0xfffaf0, s * 2.9 + q * 0.5, q * 2.9 - s * 0.5, 0.02, { rz: -a, k: 'cloth' }); for (var j = 0; j < 5; j++) b.box(1.0, 0.06, 0.07, 0x8a5a38, s * (1.2 + j * 0.85) + q * 0.45, q * (1.2 + j * 0.85) - s * 0.45, 0.05, { rz: -a }); }
      }, SPIN.z(-0.7));
      for (var f = 0; f < 11; f++) c.plant('flag', of([0xe8546a, 0xf6d24a, 0x5ab0d8, 0xffffff], f), -8.4 + f * 0.82, 6.6 - Math.sin(f / 10 * 3.14) * 1.3, 2.6, [0.6, 0.8, 1], { point: true, rz: -1.5708 });
      c.plant('flag', 0xf6d24a, 7.2, 11.6, -1, [2.2, 1.2, 1], { point: true }); c.cyl(0.06, 0.06, 2, 0x8a98a8, 7.2, 11, -1);
      c.smoke(3.4, 8.2, -2, 1.3, 7, { alpha: 0.5 }); c.box(0.9, 2.6, 0.9, 0x9a5a4a, 3.4, 7.2, -2, { k: 'brick' });
    }
  };

  var SWEETS = [0xff6a9a, 0xffc83a, 0x7ad87a, 0x6ac0ff, 0xc08aff, 0xff9a4a];
  function lolly(c, i, h, r) {
    c.cyl(0.09, 0.09, h, 0xffffff, 0, h / 2, 0, { seg: 8 });
    c.move(0, h + r * 0.7, 0, function (b) {       // a swirl, slowly turning
      b.cyl(r, r, r * 0.34, of(SWEETS, i), 0, 0, 0, { rx: 1.5708, seg: 28, k: 'gloss' }); b.ring(r, r * 0.17, 0, CS.shade(of(SWEETS, i), -16), 0, 0, 0, { k: 'gloss' });
      for (var s = 0; s < 26; s++) { var a = s * 0.5, q = r * (0.08 + s * 0.034); [-1, 1].forEach(function (f) { b.pearl(r * 0.13, r * 0.1, r * 0.05, 0xffffff, Math.cos(a) * q, Math.sin(a) * q, f * r * 0.17, { rz: a + 1.57, k: 'gloss' }); }); }
    }, SPIN.z(0.25));
    c.plant('flag', CS.shade(of(SWEETS, i + 2), 20), 0, h * 0.8, 0.08, [0.7, 0.3, 1]);
  }
  function cane(c, h, hook) {
    for (var k = 0; k < 8; k++) c.cyl(0.16, 0.16, h / 8, k % 2 ? 0xffffff : 0xe8304a, 0, h / 16 + k * h / 8, 0, { seg: 16, k: 'gloss' });
    c.ring(0.5, 0.16, Math.PI, 0xe8304a, 0.5, h, 0, { k: 'gloss' }); for (var q = 0; q < 4; q++) c.ring(0.5, 0.163, 0.32, 0xffffff, 0.5, h, 0, { rz: 0.3 + q * 0.75, k: 'gloss' });
    if (hook) c.ball(0.22, 0.26, 0.22, 0xfff0a0, 1.0, h - 0.35, 0, { glow: true });
  }
  /* ------------------------------------------------- the castle cake
     Candy Land's palace: four tiers of real cake, with ice-cream-cone
     turrets, piped cream along every ledge and fruit wherever it will sit.
     Angles run from the front (0) round to the right. */

  /* A skin of A by J squares; at(u, v) says where each corner goes, and what
     colour it is if it has one. `shut` when it runs all the way round. */
  function skin(A, J, shut, at) {
    var pos = [], uv = [], col = [], idx = [], g = new THREE.BufferGeometry(), i, j;
    for (j = 0; j <= J; j++) for (i = 0; i <= A; i++) {
      var p = at(shut ? i % A / A : i / A, j / J, i, j);
      pos.push(p[0], p[1], p[2]); uv.push(i / A, j / J);
      if (p[3]) col.push(p[3].r, p[3].g, p[3].b);
      if (i < A && j < J) { var q = j * (A + 1) + i; idx.push(q, q + 1, q + A + 2, q, q + A + 2, q + A + 1); }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    if (shut) {                       // no seam down the back
      var n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
      for (j = 0; j <= J; j++) { var s = j * (A + 1), e = s + A; a.fromBufferAttribute(n, s).add(b.fromBufferAttribute(n, e)).normalize(); n.setXYZ(s, a.x, a.y, a.z); n.setXYZ(e, a.x, a.y, a.z); }
    }
    return g;
  }
  var TAU = 6.28318;
  function lite(a, b) { return CS.platform && CS.platform.mobile ? b : a; }
  function tinted(a, b, t) { return CS.linear(a).clone().lerp(CS.linear(b), CS.clamp(t, 0, 1)); }
  /* A squeeze of whipped cream from a star nozzle, one unit across and up. */
  function kissGeo(small) {            // the little ones get by on less; 2 is for those you can walk right up to
    var A = 15, J = small ? 5 : 6;
    return geo('kiss' + small, function () {
      if (small === 2) { A = lite(24, 15); J = lite(8, 5); }
      return skin(A, J, true, function (u, v) {
        var r = v < 0.12 ? 0.8 + v * 1.7 : Math.pow(1 - (v - 0.12) / 0.88, 0.72), a = u * TAU, k = 1 + 0.15 * Math.cos(5 * (a + v * 2.4)) * Math.min(1, (1 - v) * 3);
        return [Math.sin(a) * r * k + v * v * 0.06, v * 1.12, Math.cos(a) * r * k];
      });
    });
  }
  function strawberryGeo() {          // point up, as they sit on a cake
    return geo('strawberry', function () {
      return skin(lite(24, 16), lite(14, 9), true, function (u, v, i, j) {
        var a = u * TAU, r = Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.9)), 0.62) * (1 - v * 0.44), seed = (i + (j % 4 < 2 ? 0 : 2)) % 4 === 0 && j % 2 === 0 && j > 1;
        return [Math.sin(a) * r * 0.92, v * 1.75, Math.cos(a) * r * 0.92, seed ? tinted(0xe02030, 0xffd870, 0.62) : tinted(0xd8142c, 0xf0283a, v)];
      });
    });
  }
  function raspberryGeo() {
    return geo('raspberry', function () {
      return skin(21, 12, true, function (u, v) {
        var a = u * TAU, b = Math.sqrt(Math.abs(Math.sin(a * 3.5 + (Math.floor(v * 3.999) % 2) * 1.5708)) * Math.abs(Math.sin(v * 4 * Math.PI))), w = Math.sin(Math.PI * (0.2 + v * 0.8)), r = Math.pow(Math.max(0, w), 0.6) * (0.84 + b * 0.24);
        return [Math.sin(a) * r, v * 1.6 + b * 0.05, Math.cos(a) * r, tinted(0x8c0c3a, 0xf04a80, b)];
      });
    });
  }
  /* A round slice of fruit, facing +z: what the middle looks like is `kind`. */
  function sliceGeo(kind) {
    return geo('slice' + kind, function () {
      return skin(40, 8, true, function (u, v, i, j) {
        var a = u * TAU, r = j > 6 ? 1 : j / 6 * 0.98, z = j > 7 ? -0.12 : j > 6 ? 0.06 : 0.12, c;
        if (kind === 'kiwi') c = j < 2 ? tinted(0xf4f6c8, 0xe0eca0, j) : j === 3 && i % 3 === 0 ? CS.linear(0x2a2418) : j > 6 ? CS.linear(0x8a6a34) : tinted(0xb4dc50, 0x74b82a, (j - 2) / 4);
        else c = j > 5 ? CS.linear(j > 6 ? 0xf08a18 : 0xfff0c8) : i % 5 === 0 || j < 1 ? CS.linear(0xffe6a8) : tinted(0xffb02e, 0xff9420, hash(i));
        return [Math.sin(a) * r, Math.cos(a) * r, z, c];
      });
    });
  }
  /* An ice-cream cone the wrong way up: crossed ridges, toasted between. */
  function waffleGeo(small) {
    return geo('waffle' + small, function () {
      return skin(small ? 32 : 48, small ? lite(14, 11) : 20, true, function (u, v) {
        var a = u * TAU, t = Math.max(0, v), k = Math.max(Math.pow(Math.abs(Math.cos(a * 4 + v * 9)), 7), Math.pow(Math.abs(Math.cos(a * 4 - v * 9)), 7)), r = (1 - t * 0.97) * (1 + k * 0.05);
        return [Math.sin(a) * r, v, Math.cos(a) * r, tinted(0xc47a2c, 0xf6c470, k)];
      });
    });
  }
  /* The side and top of a tier, edges rounded over; from angle a0, round `arc`. */
  function tierGeo(R, h, a0, arc) {
    return geo(['tier', R, h, a0, arc].join(), function () {
      var e = 0.24, P = [[R - 0.05, 0], [R, 0.12], [R, h * 0.5], [R, h - e], [R - e * 0.3, h - e * 0.3], [R - e, h], [R * 0.5, h], [0.01, h]];
      return skin(64, P.length - 1, arc > 6.28, function (u, v, i, j) { var a = a0 + u * arc; return [Math.sin(a) * P[j][0], P[j][1], Math.cos(a) * P[j][0]]; });
    });
  }
  /* Icing poured over the top of one, running down in drips of all lengths. */
  function dripGeo(R, n, long, a0, arc, v) {
    return geo(['drip', R, n, long, a0, arc, v].join(), function () {
      var w = 0.1;
      return skin(n * 8, 8, arc > 6.28, function (u, q, i, j) {
        var a = a0 + u * arc, d = Math.floor(u * n) % n, f = u * n - Math.floor(u * n), hump = Math.pow(Math.sin(f * Math.PI), 0.7);
        var L = 0.32 + hump * long * (0.3 + hash(d * 3 + v) * 0.7), r = R + w * (0.55 + hump * 0.6), k = 7 - j;
        var p = j === 8 ? [R * 0.4, 0.08] : j === 7 ? [R - 0.3, 0.08] : j === 6 ? [r - 0.06, 0.02] : j === 5 ? [r, -0.14] : j === 4 ? [r, -L * 0.45] : j === 3 ? [r, -L * 0.75] : j === 2 ? [r + 0.06 * hump, -L * 0.92] : j === 1 ? [r - 0.02, -L] : [R - 0.04, -L - 0.03];
        return [Math.sin(a) * p[0], p[1], Math.cos(a) * p[0]];
      });
    });
  }
  function set(c, g, hex, x, y, z, s, o) {
    var m = new THREE.Mesh(g); m.position.set(x, y, z);
    c.push(m, hex, o); m.userData.warp = 0;           // iced with a steady hand
    if (s.length) m.scale.set(s[0], s[1], s[2]); else m.scale.setScalar(s);
    if (m.userData.ls) m.userData.ls.copy(m.scale);
    return m;
  }
  /* Plain rounds with no more corners than a cake needs. */
  function rod(c, r, h, hex, x, y, z, seg, o) { return set(c, geo('rod' + seg, function () { return new THREE.CylinderGeometry(1, 1, 1, seg); }), hex, x, y, z, [r, h, r], o); }
  function dab(c, rx, ry, rz, hex, x, y, z, o) { return set(c, geo('dab', function () { return new THREE.SphereGeometry(1, lite(14, 10), lite(8, 6)); }), hex, x, y, z, [rx, ry, rz], o); }
  var CREAM = 0xfffaf0, VANILLA = 0xffedc4, CHOC = 0x54290f, BERRY = 0xe0315e;
  function kiss(c, x, y, z, r, hex, near) { set(c, kissGeo(near ? 2 : r < 0.55), hex || CREAM, x, y, z, [r, r * 1.15, r], { k: 'gloss', ry: x * 5 + z }); }
  function fruit(c, kind, x, y, z, s) {
    var t = hash(x * 3 + z * 7 + y);
    if (kind === 'straw') set(c, strawberryGeo(), 0xffffff, x, y, z, s, { k: 'gloss', ry: t * 6, rx: (t - 0.5) * 0.3, rz: (hash(t * 9) - 0.5) * 0.3 });
    if (kind === 'straw') [0.5, 2.4].forEach(function (d) { var a = t * 6 + d; dab(c, s * 0.28, s * 0.07, s * 0.62, 0x4fae3e, x + Math.sin(a) * s * 0.95, y + s * 0.12, z + Math.cos(a) * s * 0.95, { ry: a, rx: -0.3, k: 'plain' }); });
    if (kind === 'rasp') set(c, raspberryGeo(), 0xffffff, x, y, z, s * 0.72, { k: 'gloss', ry: t * 6 });
    if (kind === 'blue') { dab(c, s * 0.62, s * 0.56, s * 0.62, 0x4256b0, x, y + s * 0.5, z, { k: 'gloss' }); set(c, geo('crown', function () { return new THREE.TorusGeometry(1, 0.4, 5, 10); }), 0x232c68, x, y + s * 1.03, z, s * 0.18, { rx: 1.5708, k: 'plain' }); }
  }
  function round(n, r, fn, off) { for (var k = 0; k < n; k++) { var a = (k + (off || 0)) / n * TAU; fn(Math.sin(a) * r, Math.cos(a) * r, a, k); } }
  function near(a, b) { return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); }
  /* A wafer-roll turret under a waffle cone, with a pennant. */
  function turret(c, x, y, z, r, h, stripe, flag) {
    rod(c, r, h, CREAM, x, y + h / 2, z, 22, { k: 'gloss' });
    set(c, geo('candystripe', function () {      // one ribbon, wound round and round
      return skin(72, 1, false, function (u, v) { var a = u * TAU * 3.5, w = Math.min(1, u * 9, (1 - u) * 9); return [Math.sin(a) * 1.045, u * 0.86 + 0.065 + (v - 0.5) * 0.13 * w, Math.cos(a) * 1.045]; });
    }), stripe, x, y, z, [r, h, r], { k: 'gloss' });
    set(c, waffleGeo(true), 0xffffff, x, y + h, z, [r * 1.5, r * 3.5, r * 1.5], { k: 'plain' });
    round(9, r * 1.2, function (dx, dz) { kiss(c, x + dx, y + h - r * 0.3, z + dz, r * 0.5); });
    kiss(c, x, y + h + r * 3.12, z, r * 0.4);
    rod(c, 0.05, 1.3, 0xffffff, x, y + h + r * 3.5 + 0.55, z, 8, { k: 'plain' });
    c.plant('flag', flag, x, y + h + r * 3.5 + 0.95, z, [1.5, 0.85, 1], { point: true });
    set(c, geo('win', arched), 0xffe48a, x, y + h * 0.42, z + r * 0.98, [r * 0.34, r * 0.62, 0.1], { k: 'gloss' });
  }
  function arched() {               // an arched pane, one unit across and up, facing +z
    var s = new THREE.Shape(); s.moveTo(-1, 0); s.lineTo(1, 0); s.lineTo(1, 1); s.absarc(0, 1, 1, 0, Math.PI, false);
    return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 14 });
  }
  function castleCake(c) {
    var CUT = [0.6, 1.14], full = TAU + 0.01, open = TAU - (CUT[1] - CUT[0]), k;
    function cut(a) { return near(a, (CUT[0] + CUT[1]) / 2) < 0.33; }
    // a gold cake stand with a lace doily, tall enough for bumpy ground
    rod(c, 7.6, 0.26, 0xf2c04a, 0, 0.13, 0, 56, { k: 'gloss' }); rod(c, 7.2, 1.7, 0xff9cc0, 0, -0.8, 0, 56, { k: 'gloss' });
    round(40, 7.25, function (x, z) { dab(c, 0.34, 0.34, 0.34, CREAM, x, -0.12, z, { k: 'gloss' }); });
    [[8.0, -0.1], [8.6, -0.5], [9.2, -0.9]].forEach(function (t) { rod(c, 1.5, t[1] + 1.65, 0xe6ac58, 0, (t[1] - 1.65) / 2, t[0], 28, { k: 'snow' }); });      // biscuit steps
    rod(c, 6.9, 0.1, 0xffffff, 0, 0.3, 0, 56, { k: 'plain' });
    round(36, 6.85, function (x, z) { rod(c, 0.42, 0.09, 0xffffff, x, 0.3, z, 12, { k: 'plain' }); });

    // ---- bottom tier: vanilla buttercream under dark chocolate, one slice gone
    set(c, tierGeo(5.6, 3.4, CUT[1], open), VANILLA, 0, 0.35, 0, 1, { k: 'gloss' });
    set(c, dripGeo(5.6, 27, 1.5, CUT[1], open, 1), CHOC, 0, 3.75, 0, 1, { k: 'gloss' });
    [[0xe8b765, 0.86], [CREAM, 0.2], [0xe23a5c, 0.16], [0xe8b765, 0.86], [CREAM, 0.2], [0xe23a5c, 0.16], [0xe8b765, 0.86]].reduce(function (y, l) {      // sponge, cream, jam, sponge ...
      var soft = l[1] > 0.5, r = soft ? 4.0 : 4.06, o = { k: soft ? 'snow' : 'gloss' };
      rod(c, r, l[1], l[0], 0, y + l[1] / 2, 0, 40, { k: o.k });
      CUT.forEach(function (a, s) { var t = a + (s ? 0.05 : -0.05) * 0.4; c.box(0.2, l[1], 1.7, l[0], Math.sin(t) * 4.72, y + l[1] / 2, Math.cos(t) * 4.72, { ry: a, round: 0.02, k: o.k }).userData.warp = 0; });
      return y + l[1];
    }, 0.38);
    round(34, 5.72, function (x, z, a, k) { if (near(a, 0) < 0.55 || cut(a)) return; kiss(c, x, 0.3, z, 0.6, k % 2 ? CREAM : 0xffb3cf); });
    round(30, 5.02, function (x, z, a, k) {
      if (cut(a) || near(a, 1.5708) < 0.2 || near(a, -1.5708) < 0.2 || near(a, 2.55) < 0.2 || near(a, -2.55) < 0.2) return;
      kiss(c, x, 3.8, z, 0.64); if (k % 3 !== 2) fruit(c, of(['straw', 'blue', 'straw', 'rasp'], k), x, 4.24, z, k % 2 ? 0.36 : 0.42);
    });
    // iced hearts and pearls round the wall
    [-0.72, -1.15, -1.95, 1.95, 2.6, -2.6, 3.14].forEach(function (a) { var x = Math.sin(a) * 5.6, z = Math.cos(a) * 5.6; set(c, geo('win', arched), 0xffffff, x, 1.0, z, [0.5, 0.75, 0.08], { ry: a, k: 'plain' }); set(c, geo('win', arched), 0xffd76a, x, 1.1, z, [0.36, 0.62, 0.14], { ry: a, k: 'gloss' }); });

    // ---- second tier: a charlotte, walled in sponge fingers tied with a ribbon
    rod(c, 3.85, 2.5, VANILLA, 0, 5.0, 0, 40, { k: 'plain' });
    round(30, 3.92, function (x, z, a, k) { rod(c, 0.4, 2.5, k % 2 ? 0xf2c67c : 0xeab968, x, 5.0, z, 12, { k: 'snow' }); dab(c, 0.4, 0.34, 0.4, 0xfadca0, x, 6.25, z, { k: 'snow' }); });
    rod(c, 4.36, 0.55, BERRY, 0, 4.95, 0, 48, { k: 'gloss' });
    [-1, 1].forEach(function (s) { dab(c, 0.62, 0.42, 0.2, BERRY, s * 0.6, 5.05, 4.45, { rz: s * 0.35, k: 'gloss' }); c.box(0.32, 1.0, 0.1, CS.shade(BERRY, -14), s * 0.34, 4.45, 4.42, { rz: s * 0.3, k: 'gloss' }); }); dab(c, 0.26, 0.26, 0.24, 0xff6a90, 0, 5.02, 4.55, { k: 'gloss' });
    for (k = 0; k < 58; k++) { var ha = k * 2.4, hr = 2.75 + hash(k * 3) * 0.75; if (near(ha, 0.785) > 0.22 && near(ha, -0.785) > 0.22) fruit(c, of(['straw', 'blue', 'rasp', 'blue', 'straw'], k), Math.sin(ha) * hr, 6.2 + hash(k * 7) * 0.12, Math.cos(ha) * hr, k % 5 ? 0.36 : 0.46); }

    // ---- third tier: strawberry buttercream, white drips, slices of fruit
    set(c, tierGeo(2.75, 2.7, 0, full), 0xff7fae, 0, 6.2, 0, 1, { k: 'gloss' });
    set(c, dripGeo(2.75, 17, 1.0, 0, full, 4), CREAM, 0, 8.9, 0, 1, { k: 'gloss' });
    round(9, 2.8, function (x, z, a, k) { set(c, sliceGeo(k % 2 ? 'kiwi' : 'orange'), 0xffffff, x, 7.45, z, 0.46, { ry: a, k: 'gloss' }); }, 0.5);
    round(16, 2.3, function (x, z, a, k) { kiss(c, x, 8.95, z, 0.5); if (k % 2) fruit(c, k % 4 === 1 ? 'rasp' : 'straw', x, 9.32, z, 0.36); });

    // ---- top tier and the great spire
    set(c, tierGeo(1.65, 2.2, 0, full), VANILLA, 0, 8.9, 0, 1, { k: 'gloss' });
    set(c, dripGeo(1.65, 11, 0.9, 0, full, 9), BERRY, 0, 11.1, 0, 1, { k: 'gloss' });
    set(c, geo('win', arched), 0xffd76a, 0, 9.3, 1.62, [0.3, 0.55, 0.1], { k: 'gloss' });
    set(c, waffleGeo(false), 0xffffff, 0, 11.2, 0, [1.5, 4.2, 1.5], { k: 'plain' });
    round(12, 1.38, function (x, z) { kiss(c, x, 11.12, z, 0.36); });
    kiss(c, 0, 14.75, 0, 0.62); dab(c, 0.46, 0.44, 0.46, 0xd8102c, 0.02, 15.65, 0, { k: 'gloss' }); rod(c, 0.03, 0.7, 0x5a8a34, 0.1, 16.2, 0, 6, { rz: -0.25, k: 'plain' });

    // ---- turrets on the ledges
    [[1.5708, 4.95, 3.75, 0.68, 3.9, 0xff5a8c, 0x6ac8ff], [-1.5708, 4.95, 3.75, 0.68, 3.9, 0xff5a8c, 0xffd24a], [2.55, 4.95, 3.75, 0.68, 4.8, 0x6ac0e8, 0xff6a9a], [-2.55, 4.95, 3.75, 0.68, 4.8, 0x6ac0e8, 0xff6a9a],
      [0.785, 3.3, 6.2, 0.52, 2.9, 0x8ad0a0, 0xff6a9a], [-0.785, 3.3, 6.2, 0.52, 2.9, 0x8ad0a0, 0x6ac8ff]].forEach(function (t) { turret(c, Math.sin(t[0]) * t[1], t[2], Math.cos(t[0]) * t[1], t[3], t[4], t[5], t[6]); });
    // ---- the gatehouse: a chocolate-bar door in a biscuit arch
    [-1, 1].forEach(function (s) { turret(c, s * 2.0, 0.3, 5.75, 0.85, 4.3, 0xff5a8c, s > 0 ? 0xffd24a : 0x6ac8ff); });
    set(c, geo('win', arched), 0xe6ac58, 0, 0.35, 5.3, [1.25, 1.55, 0.75], { k: 'snow' }); set(c, geo('win', arched), CHOC, 0, 0.35, 5.4, [0.95, 1.4, 0.75], { k: 'gloss' });
    for (k = 0; k < 6; k++) c.box(0.72, 0.52, 0.12, 0x6e3a18, k % 2 ? 0.42 : -0.42, 0.75 + Math.floor(k / 2) * 0.62, 6.17, { k: 'gloss', round: 0.05 });
    dab(c, 0.1, 0.1, 0.1, 0xffd24a, 0.14, 1.36, 6.3, { k: 'gloss' });
    for (k = 0; k < 7; k++) { var ka = (k / 6 - 0.5) * 2.7; kiss(c, Math.sin(ka) * 1.12, 1.9 + Math.cos(ka) * 1.35, 5.95, 0.24); }
    fruit(c, 'straw', 0, 3.4, 5.9, 0.42);
    // fruit left over on the board
    [[-3.9, 5.2, 'straw', 0.6], [-3.2, 5.9, 'blue', 0.5], [3.7, 5.4, 'straw', 0.62], [4.5, 5.0, 'rasp', 0.6], [5.1, 4.2, 'blue', 0.5], [-5.0, 4.5, 'rasp', 0.6], [6.4, 1.6, 'straw', 0.6], [-6.5, 1.4, 'straw', 0.6]].forEach(function (f) { fruit(c, f[2], f[0], 0.32, f[1], f[3]); });
  }

  /* The sandwiches on the map. Every plate's is a little grander than the one
     before: each land bakes a bun of its own, each shop along its road adds to
     what is inside, the third has a paper flag and the fourth a fancy topper.
     `lay` is read from the bottom up, a letter a layer: c fried chicken,
     l lettuce, h cheese, t tomato, p pickles, o onion ring, b bacon, e egg,
     s sauce and m another slice of bun. */
  var SNACKS = {
    farm: { bun: [0xf0c078, 0xc98238], seed: [0xfff3d6], sauce: 0xf6c84a, flag: 0x7cc04a, lay: ['cl', 'clt', 'chlt', 'chlte'] },
    city: { bun: [0xf2c070, 0xb86a2a], seed: [0xfff3d6, 0x4a3424], sauce: 0xd8402c, flag: 0xe0523a, lay: ['chlmc', 'chlmct', 'chlmcbt', 'chlmchbt'] },
    swamp: { bun: [0xcfd88a, 0x7a9c46], seed: [0xe8f0b0, 0x4a7030], sauce: 0xa8c83a, flag: 0x4a9a5a, lay: ['chpmcl', 'chpmcpl', 'chpmchplt', 'chpmchbplt'] },
    beach: { bun: [0xf8dca0, 0xdca85c], seed: [0xffffff, 0xffc4b0], sauce: 0xff9a7a, flag: 0x3ab4d0, lay: ['chlmcot', 'chlmchotl', 'chlmchbotl', 'chlomchbotl'] },
    candy: { bun: [0xf6cc8c, 0xd89848], ice: 0xff9cc8, seed: [0xffffff, 0x6ad0f0, 0xffe060, 0x9ae07a], sauce: 0xff6aa4, flag: 0xff6aa8, lay: ['chsmchtl', 'chsmchbtl', 'chosmchbtl', 'chosmchsbtl'] },
    forest: { bun: [0xa890c8, 0x5c4686], seed: [0xe8e0ff], sauce: 0x8ae070, flag: 0x8a6ad8, lay: ['chlmcsmct', 'chlmcsmchtl', 'chlmcsmchbtl', 'chlmchsmchbptl'] },
    desert: { bun: [0xf4cc7c, 0xc88a34], band: 0x8a4c20, seed: [0xffe9a8], sauce: 0xe08a2a, flag: 0xe8a838, lay: ['chlmchsmctl', 'chlmchsmchtl', 'chlmchbsmchtl', 'chlmchbsmchotl'] },
    ice: { bun: [0xd8ecf8, 0x8cc0e0], ice: 0xffffff, seed: [0x7ac8f0, 0xbce8ff], sauce: 0x8ad8f8, flag: 0x5ab8e8, lay: ['chlmchsmchtl', 'chlmchbsmchtl', 'chlmchbsmchotl', 'chlmchbsmchostl'] },
    thunder: { bun: [0x9a92c8, 0x4c4680], band: 0xffd83a, seed: [0xfff08a], sauce: 0xffd02a, flag: 0xffc82a, lay: ['chltmchbsmchtl', 'chltmchbsmchotl', 'chltmchbsmchostl', 'chltmchbsmchosbtl'] },
    fire: { bun: [0xb05038, 0x4a2420], ice: 0xf0401c, seed: [0xffc03a, 0xffe890], sauce: 0xff5a1a, flag: 0xff7a2a, lay: ['chsltmchbsmchotl', 'chsltmchbsmchostl', 'chsltmchbsmchosbtl', 'chsltmchbosmchosbtl'] },
    clouds: { bun: [0xfff0f8, 0xf0c0e4], ice: 0xd0b8ff, seed: [0xffffff, 0xffe070, 0x9ae8e0, 0xff9ac8], sauce: 0xff9ad0, flag: 0xc890f0, lay: ['chsltmchbosmchotl', 'chsltmchbosmchostl', 'chsltmchbosmchosbtl', 'chsltmchbosmchosbptl'] },
    galaxy: { bun: [0x7a5cc8, 0x2e2470], ice: 0x6a3ad8, seed: [0xffffff, 0xffe070, 0x8af0ff], glow: true, sauce: 0x5ae8d0, flag: 0xffd24a, lay: ['chsltmchbosmchosbtl', 'chsltmchbosmchosbptl', 'chsltpmchbosmchosbptl', 'chsltpmchbosmchosbhptl'] }
  };
  function crustGeo(id, B) {           // the lid of the bun, toasted darker towards the top
    return geo('crust' + id, function () {
      var P = [[0.3, 0], [0.96, 0], [1.03, 0.14], [1, 0.36], [0.87, 0.64], [0.62, 0.87], [0.32, 0.98], [0.01, 1]];
      return skin(lite(24, 18), 7, true, function (u, v, i, j) {
        var a = u * TAU, c = tinted(B.bun[0], B.bun[1], (j - 0.6) / 3);
        if (B.band && j > 2 && i % lite(4, 3) === 0) c = CS.linear(B.band);
        return [Math.sin(a) * P[j][0], P[j][1], Math.cos(a) * P[j][0], c];
      });
    });
  }
  function glazeGeo() {                // icing over the lid, running down in drips
    return geo('glaze', function () {
      return skin(28, 4, true, function (u, v, i, j) {
        var a = u * TAU, low = 0.5 - 0.17 * Math.sin(a * 7) - 0.08 * Math.sin(a * 3 + 1), h = [low - 0.03, low, 0.73, 0.97, 1.1][j], r = [0.9, 1.07, 0.88, 0.6, 0.01][j];
        if (j < 2) r = (j ? 1.07 : 0.96) * Math.pow(1 - Math.pow(Math.max(0, h - 0.1) / 0.95, 2.2), 0.5);
        return [Math.sin(a) * r, h, Math.cos(a) * r];
      });
    });
  }
  function slabGeo(pale, dark) {      // a slice of bun, rounded at the rim
    return geo(['slab', pale, dark].join(), function () {
      var P = [[0.9, 0], [1, 0.25], [1, 0.72], [0.93, 1], [0.01, 1]];
      return skin(lite(26, 18), 4, true, function (u, v, i, j) { var a = u * TAU; return [Math.sin(a) * P[j][0], P[j][1], Math.cos(a) * P[j][0], tinted(dark, pale, j / 2.4)]; });
    });
  }
  function cutletGeo(v) {             // fried chicken: knobbly, crisp, no two alike
    return geo('cutlet' + v, function () {
      var P = [[0.86, 0], [1.03, 0.3], [1.05, 0.66], [0.9, 1], [0.01, 1]];
      return skin(lite(28, 20), 4, true, function (u, q, i, j) {
        var a = u * TAU, n = hash(i * 7 + j * 3 + v * 11), r = P[j][0] * (1 + 0.06 * Math.sin(a * 3 + v) + (n - 0.5) * 0.13);
        return [Math.sin(a) * r, P[j][1] + (n - 0.5) * 0.16, Math.cos(a) * r, tinted(0xa85a1c, 0xf2ae4c, n * 0.8 + 0.1)];
      });
    });
  }
  function leafGeo() {
    return geo('leaf', function () {
      return skin(lite(44, 30), 3, true, function (u, v, i, j) {
        var a = u * TAU, w = Math.sin(a * 11) * 0.5 + Math.sin(a * 5 + 1) * 0.5, r = [0.7, 1.16 + w * 0.06, 0.95, 0.01][j], y = [0, -0.02 + w * 0.045, 0.03 + w * 0.01, 0.03][j];
        return [Math.sin(a) * r, y, Math.cos(a) * r, j === 1 ? tinted(0x8ed04a, 0xc4ec7a, w * 0.5 + 0.5) : CS.linear(0x58a832)];
      });
    });
  }
  function cheeseGeo() {              // a square slice, its corners melting over the side
    return geo('cheese', function () {
      return skin(24, 3, true, function (u, v, i, j) {
        var a = u * TAU, q = Math.min(1.24, 0.98 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)))), r = [q, q + 0.02, 0.92, 0.01][j], d = Math.max(0, q - 1) * 0.7;
        return [Math.sin(a) * r, [-d - 0.05, -d, 0.03, 0.03][j], Math.cos(a) * r];
      });
    });
  }
  function baconGeo() {
    return geo('bacon', function () {
      return skin(18, 5, false, function (u, v, i, j) {
        var x = (u * 2 - 1) * 1.2, z = [-0.2, 0.2, 0.2, 0.07, -0.07, -0.2][j] + Math.sin(u * 15) * 0.025, y = Math.sin(u * 19) * 0.045 - Math.max(0, Math.abs(x) - 1) * 0.35;
        return [x, y + (j < 2 ? 0 : 0.04), z, CS.linear(j === 3 ? 0xffc4a4 : j === 4 ? 0xd86048 : 0xa83426)];
      });
    });
  }
  function oozeGeo() {
    return geo('ooze', function () {
      return skin(32, 3, true, function (u, v, i, j) {
        var a = u * TAU, n = i % 4, run = n === 2 ? 0.1 + hash(i) * 0.2 : n ? 0.07 : 0.02, r = [1.05, 1.1, 1.05, 0.01][j];
        return [Math.sin(a) * r, [-run - 0.03, -run, 0.03, 0.04][j], Math.cos(a) * r];
      });
    });
  }
  function cut(name, depth, pts) {    // a flat shape with some thickness, facing +z
    return geo(name, function () {
      var s = new THREE.Shape(); pts.forEach(function (p, i) { s[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
      var g = new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g;
    });
  }
  var STAR5 = []; for (var sp5 = 0; sp5 < 10; sp5++) STAR5.push([Math.sin(sp5 * Math.PI / 5) * (sp5 % 2 ? 0.48 : 1), Math.cos(sp5 * Math.PI / 5) * (sp5 % 2 ? 0.48 : 1)]);
  /* What stands on top of the fourth one; y is the crown of the bun. Each says how tall it is. */
  var TOPPERS = {
    farm: function (c, y) {            // a buttercup, just picked
      c.at(0, 0.05, 1, 0, function () {
        round(7, 0.13, function (x, z, a) { dab(c, 0.07, 0.025, 0.11, 0xffd83a, x, 0.05, z, { ry: a, rx: -0.35, k: 'gloss' }); });
        dab(c, 0.075, 0.05, 0.075, 0xf09a20, 0, 0.04, 0, { k: 'plain' });
        [1.2, -1.3].forEach(function (a) { dab(c, 0.06, 0.02, 0.13, 0x5cae3a, Math.sin(a) * 0.19, 0.0, Math.cos(a) * 0.19, { ry: a, rx: 0.25, k: 'plain' }); });
      }, y);
      return 0.14;
    },
    city: function (c, y) {            // a chef's hat
      rod(c, 0.13, 0.15, 0xffffff, 0, y + 0.05, 0, 16, { k: 'plain' }); rod(c, 0.135, 0.035, 0xe0523a, 0, y + 0.01, 0, 16, { k: 'plain' });
      round(5, 0.085, function (x, z) { dab(c, 0.105, 0.09, 0.105, 0xffffff, x, y + 0.17, z, { k: 'plain' }); }); dab(c, 0.12, 0.1, 0.12, 0xffffff, 0, y + 0.22, 0, { k: 'plain' });
      return 0.32;
    },
    swamp: function (c, y) {           // a water lily on its pad
      rod(c, 0.27, 0.025, 0x4c9a44, 0, y, 0, 18, { k: 'gloss' });
      [[8, 0.12, 0.5, 0xff9ac4], [5, 0.06, 0.95, 0xffd0e4]].forEach(function (q) { round(q[0], q[1], function (x, z, a) { dab(c, 0.045, 0.02, 0.1, q[3], x, y + 0.05 + q[2] * 0.06, z, { ry: a, rx: -q[2], k: 'gloss' }); }); });
      dab(c, 0.045, 0.05, 0.045, 0xffd84a, 0, y + 0.08, 0, { k: 'plain' });
      return 0.2;
    },
    beach: function (c, y) {           // a paper parasol
      rod(c, 0.016, 0.44, 0xe8c48a, 0.02, y + 0.16, 0, 6, { rz: -0.22, k: 'plain' });
      set(c, geo('parasol', function () {
        return skin(24, 2, true, function (u, v, i, j) { var a = u * TAU, r = [0.96, 1, 0.01][j] * (j < 2 && i % 3 === 0 ? 1.05 : 1); return [Math.sin(a) * r, [-0.03, 0, 0.5][j], Math.cos(a) * r, CS.linear(Math.floor(i / 3) % 2 ? 0xfff6e0 : 0xff6a6a)]; });
      }), 0xffffff, 0.055, y + 0.28, 0, 0.3, { rz: -0.22, k: 'plain' });
      dab(c, 0.022, 0.03, 0.022, 0xffd24a, 0.095, y + 0.44, 0, { k: 'gloss' });
      return 0.46;
    },
    candy: function (c, y) { kiss(c, 0, y - 0.03, 0, 0.19, CREAM, true); fruit(c, 'straw', 0, y + 0.13, 0, 0.12); return 0.34; },
    forest: function (c, y) {          // a small, friendly ghost
      set(c, geo('boo', function () {
        return skin(24, 7, true, function (u, v, i, j) { var a = u * TAU, r = [0.9, 1.05, 0.9, 0.84, 0.8, 0.66, 0.38, 0.01][j], w = j < 2 ? Math.sin(a * 6) * 0.09 : 0; return [Math.sin(a) * r * (1 + w), [0, 0.1, 0.5, 0.95, 1.35, 1.72, 1.93, 2][j] + (j < 2 ? w : 0), Math.cos(a) * r * (1 + w)]; });
      }), 0xf6f2ff, 0, y - 0.02, 0, [0.16, 0.16, 0.16], { k: 'gloss' });
      [-1, 1].forEach(function (d) { dab(c, 0.019, 0.03, 0.012, 0x2c2444, d * 0.05, y + 0.2, 0.127, { k: 'gloss' }); dab(c, 0.022, 0.012, 0.01, 0xffb0cc, d * 0.085, y + 0.155, 0.112, { ry: d * 0.6, k: 'plain' }); });
      return 0.32;
    },
    desert: function (c, y) {          // a little gold pyramid
      function pyramid(hex, h, r) { set(c, geo('pyramid', function () { var g = new THREE.ConeGeometry(1, 1, 4, 1, true).toNonIndexed(); g.translate(0, 0.5, 0); g.computeVertexNormals(); return g; }), hex, 0, y - 0.05 + h, 0, [r, r * 1.25, r], { k: 'gloss', ry: 0.35 }); }
      pyramid(0xf0b838, 0, 0.27); pyramid(0xfff0b0, 0.215, 0.1);
      return 0.28;
    },
    ice: function (c, y) {             // an ice cream, dropped on its head
      dab(c, 0.2, 0.15, 0.2, 0xffc4d8, 0, y + 0.06, 0, { k: 'gloss' }); round(9, 0.17, function (x, z, a, n) { dab(c, 0.05, 0.03 + hash(n) * 0.02, 0.05, 0xffc4d8, x, y, z, { k: 'gloss' }); });
      set(c, waffleGeo(true), 0xffffff, 0.02, y + 0.12, 0, [0.15, 0.34, 0.15], { rz: -0.14, k: 'plain' });
      return 0.48;
    },
    thunder: function (c, y) {
      set(c, cut('bolt', 0.3, [[0.15, 1.9], [-0.55, 0.85], [-0.08, 0.85], [-0.32, 0], [0.55, 1.15], [0.1, 1.15], [0.5, 1.9]]), 0xffd42a, 0, y - 0.04, 0, 0.24, { k: 'gloss', ry: 0.12 });
      return 0.44;
    },
    fire: function (c, y) {            // a lick of flame
      function lick(hex, x, z, r, h) {
        set(c, geo('lick', function () { return skin(14, 7, true, function (u, v, i, j) { var a = u * TAU, r = [0.5, 0.9, 1, 0.86, 0.6, 0.34, 0.14, 0.01][j]; return [Math.sin(a) * r + Math.sin(v * 5) * 0.22 * v, v, Math.cos(a) * r]; }); }), hex, x, y - 0.03, z, [r, h, r], { glow: true });
      }
      lick(0xff6a1a, 0, 0, 0.15, 0.44); lick(0xff8a22, -0.12, 0.02, 0.09, 0.26); lick(0xff8a22, 0.12, 0.02, 0.09, 0.22); lick(0xffd84a, 0, 0.09, 0.085, 0.24);
      return 0.42;
    },
    clouds: function (c, y) {          // the fairy's wand
      [[-0.11, 0, 0.1], [0.11, 0.02, 0.1], [0, 0.07, 0.12], [0, -0.08, 0.1]].forEach(function (p) { dab(c, p[2], p[2] * 0.75, p[2], 0xffffff, p[0], y + 0.02, p[1], { k: 'plain' }); });
      rod(c, 0.018, 0.3, 0xffffff, 0, y + 0.2, 0, 6, { k: 'gloss' }); set(c, cut('star5', 0.34, STAR5), 0xffd84a, 0, y + 0.42, 0, 0.16, { k: 'gloss' });
      return 0.58;
    },
    galaxy: function (c, y) {          // a planet of one's own, and a star to go on it
      dab(c, 0.19, 0.18, 0.19, 0xff8ac0, 0, y + 0.13, 0, { k: 'gloss' });
      c.ring(0.28, 0.022, 0, 0xffe08a, 0, y + 0.14, 0, { rx: 1.25, ry: 0.25, k: 'gloss' });
      set(c, cut('star5', 0.34, STAR5), 0xffe45a, 0, y + 0.4, 0, 0.13, { glow: true });
      return 0.54;
    }
  };
  /* Stands it at y; says how high it came out. */
  function snack(c, id, spot, y) {
    var B = SNACKS[id], lay = B.lay[spot], R = 0.4 + Math.min(0.08, lay.length * 0.0045), k = 0, n = 0, seen = Math.min(1, 1.33 - lay.length * 0.0275), H;      // the tallest are squashed down a little
    function put(g, hex, h, s, kind, ry) { set(c, g, hex, 0, y, 0, [R * s, h, R * s], { k: kind, ry: ry || 0 }); }
    put(slabGeo(B.bun[0], B.bun[1]), 0xffffff, 0.11, 1, 'plain'); y += 0.105;
    lay.split('').forEach(function (q) {
      var t = n++ * 2.1 + spot;
      if (q === 'c') { put(cutletGeo(k % 3), 0xffffff, 0.12 * seen, 1.04, 'plain', t); k++; y += 0.11 * seen; }
      if (q === 'm') { put(slabGeo(B.bun[0], B.bun[1]), 0xffffff, 0.07 * seen, 0.99, 'plain'); y += 0.066 * seen; }
      if (q === 'l') { put(leafGeo(), 0xffffff, 0.8, 1, 'gloss', t); y += 0.03; }
      if (q === 'h') { put(cheeseGeo(), id === 'galaxy' ? 0xffe45a : 0xffc02e, R, 1, 'gloss', 0.6 + t); y += 0.014; }
      if (q === 's') { put(oozeGeo(), B.sauce, R, 1, 'gloss', t); y += 0.014; }
      if (q === 't') { round(5, R * 0.68, function (x, z) { rod(c, R * 0.43, 0.034, 0xe2402e, x, y + 0.016, z, lite(14, 10), { k: 'gloss' }); }, t); y += 0.032; }
      if (q === 'p') { round(7, R * 0.86, function (x, z, a, i) { rod(c, R * 0.24, 0.03, i % 2 ? 0x7aa82e : 0x94c040, x, y + 0.014, z, 10, { k: 'gloss', rx: 0.12 }); }, t); y += 0.026; }
      if (q === 'o') { c.ring(R * 0.97, 0.042 * seen, 0, 0xe0a040, 0, y + 0.036 * seen, 0, { rx: 1.5708, k: 'plain' }); y += 0.07 * seen; }
      if (q === 'b') { [0.35, 1.9].forEach(function (d) { put(baconGeo(), 0xffffff, R, 1, 'gloss', d + t); }); y += 0.024; }
      if (q === 'e') { dab(c, R * 1.1, 0.03, R * 1.06, 0xfffdf4, 0, y + 0.012, 0.02, { k: 'gloss' }); dab(c, 0.115, 0.07, 0.115, 0xffb422, 0.06, y + 0.03, R * 0.93, { k: 'gloss' }); y += 0.03; }
    });
    H = 0.23; var base = y;
    put(crustGeo(id, B), 0xffffff, H, 1, 'plain');
    if (B.ice) put(glazeGeo(), B.ice, H, 1.02, 'gloss');
    for (var i = 0, many = 7 + spot * 4; i < many; i++) {       // seeds, or sprinkles
      var a = i * 2.4, r = Math.sqrt((i + 1.2) / (many + 1)) * 0.82;
      set(c, geo('seed', function () { return new THREE.SphereGeometry(1, 6, 4); }), B.seed[i % B.seed.length], Math.sin(a) * r * R, base + H * (Math.pow(1 - Math.pow(r, 2.3), 0.5) + (B.ice ? 0.15 : 0.02)), Math.cos(a) * r * R, B.ice ? [0.016, 0.016, 0.034] : [0.016, 0.01, 0.026], B.glow ? { glow: true } : { k: 'plain', ry: i * 1.3, rx: 0 });
    }
    y = base + H * (B.ice ? 1.05 : 1);
    if (spot === 2) {
      rod(c, 0.013, 0.34, 0xf0d8a8, 0, y + 0.13, 0, 6, { k: 'plain' });
      set(c, cut('pennon', 0.06, [[0, 1], [0, 0], [1.7, 0.5]]), B.flag, 0.01, y + 0.13, 0, 0.16, { k: 'plain' });
      y += 0.3;
    }
    if (spot === 3) y += TOPPERS[id](c, y);
    return y;
  }
  /* A chocolate waterfall at the back of a pool R across, pouring down three
     giant biscuits towards +z; y = 0 is the top of the chocolate. `rim(a)`
     says how far off, and how high, the bank is in direction a. */
  var POUR = [[0.74, 1.78, -0.12], [0.73, 1.72, 0.1], [0.71, 1.63, 0.5], [0.67, 1.55, 0.79], [0.61, 1.28, 0.86], [0.56, 1.16, 1.02], [0.53, 1.1, 1.44], [0.49, 1.02, 1.71], [0.44, 0.8, 1.78], [0.41, 0.69, 1.95], [0.38, 0.63, 2.4], [0.36, 0.52, 2.64], [0.34, 0.1, 2.7], [0.3, -0.3, 2.68]];      // half as wide, how far out, how high
  function pour(R) {
    return geo('pour' + R, function () {
      return skin(lite(14, 8), POUR.length - 1, false, function (u, v, i, j) {
        var p = POUR[j], x = u * 2 - 1, round = Math.sqrt(Math.max(0, 1 - x * x * 0.96));
        return [x * p[0] * (1 + Math.sin(j * 1.7 + x * 2) * 0.05), p[2] - (1 - round) * 0.07, p[1] - R + 0.16 * round - 0.06 - x * x * p[0] * p[0] * 0.42 - Math.pow(x, 8) * 0.12];      // wrapped round the biscuit, and tucked in at the sides
      });
    });
  }
  function cocoaFall(c, R, rim) {
    [[1.42, 0.78, -0.9, 0.2], [1.1, 1.7, 0.7, 0], [0.84, 2.62, 1.6, -0.22]].forEach(function (t, k) {      // giant biscuits
      var h = t[1] - t[2], z = t[3] - R;
      rod(c, t[0], h, [0xe2a654, 0xecb765, 0xe2a654][k], 0, t[1] - h / 2, z, 30, { k: 'snow' });
      round(Math.round(t[0] * 13), t[0] * 0.95, function (x, dz, a, n) {        // iced round the edge, but for where it pours
        if (near(a, 0) < 0.62) return;
        kiss(c, x, t[1] - 0.06, z + dz, 0.19 + hash(n + k) * 0.05, CREAM, true);
        if (n % 4 === 1) fruit(c, of(['straw', 'rasp', 'blue'], n), x, t[1] + 0.1, z + dz, 0.17);
      });
      dab(c, 0.1, 0.08, 0.05, CHOC, Math.sin(0.95) * t[0], t[1] - 0.3, z + Math.cos(0.95) * t[0], { ry: 0.95, k: 'gloss' }); dab(c, 0.09, 0.08, 0.05, CHOC, -Math.sin(1.05) * t[0], t[1] - 0.42, z + Math.cos(1.05) * t[0], { ry: -1.05, k: 'gloss' });
    });
    kiss(c, 0, 2.66, -R - 0.45, 0.42, CREAM, true); fruit(c, 'straw', 0, 3.0, -R - 0.45, 0.32);
    [-1, 1].forEach(function (s) { rod(c, 0.1, 1.5, s > 0 ? 0xf0c078 : 0xffb3cf, s * 0.52, 3.0, -R - 0.62, 12, { rz: -s * 0.22, k: 'gloss' }); });      // wafer rolls
    for (var k = 0; k < 30; k++) {                  // a piped bank, with fruit
      var a = k / 30 * TAU, q = rim(a), x = Math.sin(a) * q[0], z = Math.cos(a) * q[0];
      if (near(a, Math.PI) < 0.66) continue;
      kiss(c, x, q[1] - 0.05, z, 0.25 + hash(k) * 0.05, k % 3 === 2 ? 0xffb3cf : CREAM, true);
      if (k % 5 === 2) fruit(c, of(['straw', 'rasp', 'straw', 'blue'], k), x * 1.13, q[2] - 0.02, z * 1.13, 0.2);
    }
    [[-0.9, 0.5, 0], [0.75, 0.95, 2], [0.1, 1.25, 4]].forEach(function (m) {      // marshmallows, afloat
      c.move(m[0], 0.03, m[1], function (b) { b.cyl(0.15, 0.15, 0.2, m[2] === 2 ? 0xffc4da : 0xffffff, 0, 0, 0, { seg: 14 }); }, function (o, t) { o.position.y = Math.sin(t * 1.6 + m[2]) * 0.03; o.rotation.set(0.35 + Math.sin(t * 1.1 + m[2]) * 0.12, t * 0.12 + m[2], 0); });
    });
  }
  K.candy = {
    tree: function (c, i) { if (i % 3 === 2) cane(c, 2.6); else lolly(c, i, 1.8, 0.85); },
    tall: function (c, i) {          // cotton-candy trees
      c.cyl(0.14, 0.2, 2.0, 0xfff4e0, 0, 1.0, 0, { seg: 8 });
      [[0, 2.5, 1.1], [0.6, 2.1, 0.8], [-0.6, 2.2, 0.8], [0, 3.3, 0.75]].forEach(function (b) { crown(c, b[2] * 1.05, of([0xffa8d0, 0xa8d8ff, 0xd8b8ff], i), b[0], b[1], 0, i, 'floss'); });
    },
    bush: function (c, i) {          // gumdrops
      [[0, 0, 0.5], [0.6, 0.15, 0.36], [-0.5, 0.2, 0.32]].forEach(function (g, k) { c.cone(g[2], g[2] * 2.1, of(SWEETS, i + k), g[0], g[2] * 1.0, g[1], { seg: 20, k: 'gloss' }); c.ball(g[2] * 0.52, g[2] * 0.5, g[2] * 0.52, of(SWEETS, i + k), g[0], g[2] * 1.3, g[1], { k: 'gloss' }); c.ball(g[2], g[2] * 0.4, g[2], of(SWEETS, i + k), g[0], 0.1, g[1], { k: 'gloss' }); });
    },
    bed: function (c, i) { bedOf(c, i, 0xffe0b0, 0x7a4630, function (c, x, z, k) { c.cyl(0.03, 0.03, 0.4, 0xffffff, x, 0.45, z, { seg: 5 }); c.ball(0.15, 0.15, 0.07, of(SWEETS, k + i), x, 0.72, z); }); },
    lamp: function (c) { cane(c, 2.5, true); },
    stall: function (c, i) {
      // a cupcake the size of a shed
      c.cyl(1.2, 0.85, 1.2, of([0xff9ac0, 0x9ad0ff], i), 0, 0.6, 0, { seg: 14 });
      for (var f = 0; f < 22; f++) { var fa = f / 22 * 6.283; c.box(0.08, 1.24, 0.08, f % 2 ? 0xffffff : of([0xe87aa8, 0x6ab0e8], i), Math.sin(fa) * 1.03, 0.6, Math.cos(fa) * 1.03, { rx: Math.cos(fa) * 0.28, rz: -Math.sin(fa) * 0.28 }); }
      [[1.35, 1.4], [1.14, 1.75], [0.9, 2.1], [0.62, 2.42], [0.34, 2.7]].forEach(function (w, q) { c.ring(w[0] * 0.72, w[0] * 0.34, 0, q % 2 ? 0xffe4f0 : 0xfff6fa, 0, w[1], 0, { rx: 1.5708 + 0.12, rz: q, k: 'icing' }); c.ball(w[0] * 0.8, 0.3, w[0] * 0.8, 0xfff4f8, 0, w[1], 0, { k: 'icing' }); });
      c.ball(0.26, 0.26, 0.26, 0xe8203a, 0, 2.95, 0);
      for (var k = 0; k < 10; k++) c.box(0.2, 0.06, 0.06, of(SWEETS, k), Math.sin(k * 2.4) * 1.0, 1.85 - k % 3 * 0.1, Math.cos(k * 2.4) * 1.0, { ry: k });
    },
    centre: function (c) {           // a chocolate fountain
      c.cyl(2.1, 2.2, 0.5, 0xffd0e4, 0, 0.25, 0, { seg: 22 }); c.cyl(1.9, 1.9, 0.06, 0x6a3a20, 0, 0.5, 0, { seg: 22, k: 'gloss' }); c.move(0, 0, 0, function (b) { for (var k = 0; k < 14; k++) { var a = k / 14 * 6.283; b.cyl(0.05 + hash(k) * 0.05, 0.09, 1.1, 0x7a4224, Math.sin(a) * 1.08, 1.05, Math.cos(a) * 1.08, { k: 'gloss', seg: 8 }); } }, function (o, t) { o.rotation.y = t * 0.9; o.scale.y = 1 + Math.sin(t * 5) * 0.015; });
      c.cyl(0.4, 0.5, 1.3, 0x7a4428, 0, 1.0, 0); c.cyl(1.1, 0.7, 0.24, 0xffd0e4, 0, 1.5, 0, { seg: 18 }); c.cyl(1.0, 1.0, 0.05, 0x6a3a20, 0, 1.64, 0, { seg: 18 });
      c.cyl(0.3, 0.35, 0.8, 0x7a4428, 0, 2.0, 0); c.ball(0.5, 0.4, 0.5, 0x8a5030, 0, 2.45, 0);
    },
    prop: function (c, i) {
      if (i % 3 === 0) { c.ball(0.5, 0.5, 0.5, of(SWEETS, i), 0, 0.5, 0); c.cone(0.4, 0.5, of(SWEETS, i), 0.7, 0.5, 0, { rz: 1.57 }); c.cone(0.4, 0.5, of(SWEETS, i), -0.7, 0.5, 0, { rz: -1.57 }); }
      else if (i % 3 === 1) { c.ring(0.6, 0.28, 0, 0xe0a860, 0, 0.75, 0); c.ring(0.6, 0.3, 0, 0xff8ab8, 0, 0.75, 0.06, { sz: 0.7 }); }
      else lolly(c, i, 1.0, 0.5);
    },
    landmark: function (c) {         // the castle cake, between two lollies
      c.at(0, -1, 1, 0, castleCake, 1.3);
      c.at(-10.5, 1, 2.4, 0, function () { lolly(c, 0, 2.6, 1.1); }); c.at(10.5, 1, 2.2, 0, function () { lolly(c, 3, 2.4, 1.2); });
    }
  };

  function palm(c, i, h) {
    h = h || 3.2;
    var lean = (hash(i) - 0.5) * 1.1, n = 9;
    for (var k = 0; k < n; k++) c.cyl(0.13 + (n - k) * 0.008, 0.17 + (n - k) * 0.008, h / n + 0.05, k % 2 ? 0xa87a4a : 0x96683a, lean * Math.pow(k / (n - 1), 2), h / n * (k + 0.5), 0, { seg: 9, k: 'bark' });
    c.plant('palm', 0x4ea84a, lean, h, 0, 1.75, { v: i, sway: 1.3 });
    c.plant('palm', 0x3c9040, lean, h - 0.06, 0, 1.45, { v: i + 1, ry: 0.5 });
    [0, 2, 4].forEach(function (a) { c.ball(0.15, 0.17, 0.15, 0x6a4424, lean + Math.cos(a) * 0.2, h - 0.12, Math.sin(a) * 0.2, { k: 'bark' }); });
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
      c.move(0, 2.1, 0, function (b) { b.cone(1.75, 0.8, of([0xe8546a, 0xf0a030], i / 2), 0, 0.62, 0, { seg: 20, k: 'cloth' }); b.cone(1.2, 0.56, 0xffffff, 0, 0.78, 0, { seg: 20, k: 'cloth' }); b.cone(0.62, 0.3, of([0xe8546a, 0xf0a030], i / 2), 0, 0.95, 0, { seg: 20, k: 'cloth' }); }, tick(0.05, 1.1));
      [-1, 1].forEach(function (s) { c.box(0.7, 0.08, 1.2, 0x3ab0d0, s * 1.0, 0.4, 0.4, { rx: 0.1 }); c.box(0.7, 0.08, 1.0, 0x3ab0d0, s * 1.0, 0.75, -0.45, { rx: -0.95 }); c.box(0.06, 0.4, 1.1, 0xf6f0e0, s * 1.38, 0.2, 0.2); });
    },
    centre: function (c) {           // the sandcastle
      c.cyl(2.1, 2.4, 0.4, 0xe8c888, 0, 0.2, 0, { seg: 20, stone: true });
      c.box(1.6, 1.1, 1.6, 0xf0d49a, 0, 0.9, 0, { stone: true });
      [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].forEach(function (p) { c.cyl(0.36, 0.42, 1.6, 0xecce92, p[0], 1.1, p[1], { stone: true }); c.cone(0.42, 0.5, 0xf6dca8, p[0], 2.1, p[1], { stone: true }); });
      c.cyl(0.5, 0.6, 1.2, 0xf0d49a, 0, 1.9, 0, { stone: true }); c.cone(0.6, 0.8, 0xf6dca8, 0, 2.9, 0, { stone: true });
      c.cyl(0.02, 0.02, 0.7, 0x8a5a33, 0, 3.5, 0, { seg: 5 }); c.plant('flag', 0xe8546a, 0, 3.75, 0, [0.8, 0.5, 1], { point: true });
    },
    prop: function (c, i) {
      if (i % 3 === 0) { for (var k = 0; k < 6; k++) c.ball(0.5 - Math.abs(k - 2.5) * 0.02, 0.5, 0.5, of([0xe8546a, 0xffffff, 0xf6c83a, 0xffffff, 0x3a90d8, 0xffffff], k), 0, 0.5, 0, { ry: k }); c.ball(0.52, 0.52, 0.52, 0xffffff, 0, 0.5, 0); c.ball(0.4, 0.53, 0.53, 0xe8546a, 0.06, 0.5, 0.02); }
      else if (i % 3 === 1) { c.box(0.6, 2.4, 0.12, of([0xf0a030, 0x3ab0d0], i), 0, 1.2, 0, { rx: -0.15, round: 0.06 }); c.box(0.12, 2.3, 0.14, 0xffffff, 0, 1.2, 0.02, { rx: -0.15 }); }
      else { rock(c, 0xc8b898, i, 0.8); }
    },
    landmark: function (c) {         // the lighthouse, and a ship at the pier
      c.lump(6, 2.6, 4.5, 0xc8b898, 0, 0, 0, 3); for (var r0 = 0; r0 < 9; r0++) c.lump(1.1, 0.8, 0.9, 0xb0a084, Math.sin(r0 * 0.7) * 6.2, 0.2, Math.cos(r0 * 0.7) * 4.4, r0);
      for (var k = 0; k < 5; k++) c.cyl(1.9 - k * 0.2, 2.1 - k * 0.2, 2.6, k % 2 ? 0xe04a3a : 0xffffff, 0, 3 + k * 2.6, 0, { seg: 24, k: 'brick' });
      c.move(0, 15.9, 0, function (b) { [0, 3.1416].forEach(function (a) { b.cone(0.9, 9, 0xfff2b8, Math.sin(a) * 4.8, 0, Math.cos(a) * 4.8, { rx: -Math.cos(a) * 1.5708, glow: true, seg: 12 }); }); }, SPIN.y(0.6));
      c.cyl(1.7, 1.7, 0.3, 0x3a3a44, 0, 14.9, 0, { seg: 18 }); c.cyl(0.9, 0.9, 1.6, 0xfff0a0, 0, 15.9, 0, { glow: true, seg: 12 }); c.cone(1.4, 1.2, 0xe04a3a, 0, 17.2, 0, { seg: 14 });
      c.box(10, 0.3, 2, 0xa8784a, 11, 0.9, 1); for (var p = 0; p < 5; p++) c.cyl(0.18, 0.18, 2, 0x8a5e38, 7 + p * 2, 0.4, 2);
      c.move(14, 0.9, -2.5, function (b) { b.ball(3.2, 1.3, 1.4, 0x9a5a30, 0, 0, 0, { k: 'plank' }); b.box(4.6, 0.2, 2.0, 0xb07a48, 0, 0.7, 0); b.cyl(0.14, 0.18, 6, 0x7a4a2a, 0, 3.1, 0); b.ball(1.6, 1.8, 0.35, 0xffffff, 0.2, 3.9, 0.2, { k: 'cloth' }); b.plant('flag', 0xf0a030, 0, 6.1, 0, [1.6, 0.9, 1], { point: true }); }, function (o, t) { o.rotation.z = Math.sin(t * 0.9) * 0.06; o.rotation.x = Math.sin(t * 0.7) * 0.05; o.position.y = Math.sin(t * 1.1) * 0.15; });
    }
  };

  function deadTree(c, i, h) {
    c.cyl(0.13, 0.22, h * 0.6, 0x5a4a36, 0, h * 0.7, 0, { seg: 8, k: 'bark', rz: (hash(i) - 0.5) * 0.12 }); c.cyl(0.22, 0.5, h * 0.42, 0x54442f, 0, h * 0.2, 0, { seg: 8, k: 'bark' });
    [[0.5, 0.7, -0.9], [-0.5, 0.82, 0.9], [0.35, 0.95, -0.5]].forEach(function (b, k) {
      c.cyl(0.04, 0.11, h * 0.42, 0x5a4a36, b[0] * h * 0.3, h * b[1], 0, { seg: 6, rz: b[2], k: 'bark' });
      [0.24, 0.46].forEach(function (q, j) { c.plant('drape', j ? 0x869a56 : 0x70864a, b[0] * h * q * 1.1, h * (b[1] + (q - 0.3) * 0.5), (j - 0.5) * 0.2, [0.7, 0.8 + hash(i + k + j) * 0.7, 0.7], { v: i + k + j }); });
    });
    crown(c, h * 0.17, 0x6f8446, 0, h * 1.02, 0, i);
  }
  function reeds(c, i) {
    c.plant('tuft', 0x7a9a44, 0, 0, 0, [1.1, 1.0, 0.9], { v: i }); c.plant('tuft', 0x94ac54, 0.4, 0, 0.1, [0.8, 0.8, 0.8], { v: i + 1 }); c.plant('tuft', 0x688a3a, -0.4, 0, -0.1, [0.8, 0.9, 0.8], { v: i + 2 });
    for (var k = 0; k < 5; k++) { var x = (hash(i * 3 + k) - 0.5) * 1.1, z = (hash(i + k * 5) - 0.5) * 0.7, h = 0.9 + hash(k + i) * 0.6; c.cyl(0.018, 0.025, h, 0x6a8a3a, x, h / 2, z, { seg: 5 }); c.cyl(0.06, 0.06, 0.28, 0x6a4224, x, h + 0.08, z, { seg: 7 }); }
  }
  function lily(c, s, hex) { c.cyl(0.6 * s, 0.6 * s, 0.05, 0x5a9a3a, 0, 0, 0, { seg: 14 }); if (hex) for (var k = 0; k < 6; k++) c.ball(0.1 * s, 0.08 * s, 0.24 * s, hex, Math.sin(k * 1.047) * 0.16 * s, 0.12 * s, Math.cos(k * 1.047) * 0.16 * s, { ry: k * 1.047 }); }
  K.swamp = {
    tree: function (c, i) { deadTree(c, i, 3.0); },
    tall: function (c, i) { if (i % 2) deadTree(c, i, 4.4); else leafy(c, i, [0x5c7a3a, 0x4e6c30, 0x6a8844], 0x4e4030); },
    bush: function (c, i) { if (i % 2) reeds(c, i); else { clump(c, [0x6a8a44, 0x5a7a38], i); c.at(-0.6, 0.4, 0.4, 0, function () { mushroom(c, 0.6, 0.5, 0xc8a04a, 0xfff0c0); }); } },
    bed: function (c, i) { bedOf(c, i, 0x6a5a3e, 0x4a6a58, function (c, x, z, k) { c.at(x, z, 0.45, k, function () { if (k % 3 === 2) reeds(c, k); else lily(c, 1, of([0xffb0d0, 0xffffff, 0xd8a0f0], k)); }, 0.3); }); },
    lamp: function (c) { c.cyl(0.08, 0.14, 2.6, 0x5a4a36, 0, 1.3, 0, { seg: 7, rz: 0.06 }); c.cyl(0.04, 0.04, 0.7, 0x5a4a36, 0.3, 2.5, 0, { rz: 1.57 }); c.ball(0.2, 0.24, 0.2, 0xc8ff7a, 0.55, 2.15, 0, { glow: true }); },
    stall: function (c, i) {          // a stilt hut
      [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]].forEach(function (p) { c.cyl(0.08, 0.1, 1.4, 0x5a4630, p[0], 0.7, p[1], { seg: 6 }); });
      c.box(2.6, 0.16, 1.9, 0x7a6040, 0, 1.4, 0); c.box(2.0, 1.2, 1.4, 0x8a6e48, 0, 2.05, 0, { k: 'plank' }); c.cone(1.9, 1.2, 0x9a8a4a, 0, 3.2, 0, { seg: 4, ry: 0.785, k: 'scales' }); [-1, 0, 1].forEach(function (x) { c.plant('drape', 0x8a9a54, x * 0.8, 2.75, 0.85, [0.6, 0.6, 0.6], { v: x + 2 }); });
      c.box(0.5, 0.5, 0.1, 0xffe080, 0.4, 2.1, 0.72, { glow: true }); c.box(0.5, 0.9, 0.1, 0x4a3826, -0.5, 1.95, 0.72);
    },
    centre: function (c) {
      c.cyl(2.5, 2.5, 0.08, 0x5a7a4a, 0, 0.04, 0, { seg: 22, k: 'gloss' }); c.mist(0, 0.5, 0.6, 2.4, 0.35);
      [[1, 0.6, 1, 0xffa0c8], [-1, 0.2, 0.8, 0], [0.1, -1.2, 1.1, 0xffffff], [-0.4, 1.4, 0.7, 0]].forEach(function (l) { c.at(l[0], l[1], l[2], l[0], function () { lily(c, 1, l[3]); }, 0.1); });
      c.at(2.1, -0.8, 1, 0, function () { reeds(c, 3); }); c.at(-2.2, 0.6, 1, 1, function () { reeds(c, 8); });
      // a frog on the log
      c.cyl(0.3, 0.34, 2.2, 0x6a5238, 0, 0.3, 0.1, { rz: 1.5 }); c.move(0.2, 0.6, 0.1, function (b) { b.ball(0.3, 0.22, 0.28, 0x6ab04a, 0, 0.15, 0, { k: 'gloss' }); [-1, 1].forEach(function (s) { b.ball(0.09, 0.09, 0.09, 0x6ab04a, s * 0.12, 0.38, 0.1); b.ball(0.05, 0.05, 0.03, 0x1e1828, s * 0.12, 0.4, 0.17); b.ball(0.12, 0.08, 0.2, 0x5aa03e, s * 0.26, 0.04, 0.02); }); }, function (o, t) { var h = Math.max(0, Math.sin(t * 1.3)) ; o.position.y = h * h * h * 0.7; o.scale.y = 1 + Math.sin(t * 7) * 0.04; });
    },
    prop: function (c, i) { if (i % 3 === 0) reeds(c, i); else if (i % 3 === 1) mushroom(c, 0.8, 0.6, 0x9a5aa0, 0xe8c8f0); else { c.cyl(1.2, 1.2, 0.06, 0x56764a, 0, 0.03, 0, { seg: 18 }); lily(c, 0.8, 0); c.ball(0.08, 0.08, 0.08, 0xd8ff8a, 0.4, 1.2, 0.2, { glow: true }); c.ball(0.06, 0.06, 0.06, 0xd8ff8a, -0.5, 0.9, 0, { glow: true }); } },
    landmark: function (c) {         // a giant hollow willow with lit windows
      c.cyl(1.6, 2.2, 6, 0x5c4a34, 0, 6.6, 0, { seg: 16, k: 'bark' }); c.cyl(2.2, 3.8, 4, 0x54422e, 0, 1.9, 0, { seg: 16, k: 'bark' }); for (var rt = 0; rt < 7; rt++) c.cone(0.9, 4.2, 0x54422e, Math.sin(rt * 0.9) * 3.4, 0.5, Math.cos(rt * 0.9) * 3.4, { rx: Math.cos(rt * 0.9) * 1.3, rz: -Math.sin(rt * 0.9) * 1.3, k: 'bark' }); c.mist(0, 1.2, 3.5, 5, 0.4); c.mist(-6, 1, 3, 4.5, 0.4); c.mist(6, 1, 3, 4.5, 0.4);
      [[0, 11, 4.2], [3.2, 9.6, 3], [-3.4, 9.8, 3.2], [0.4, 13, 3]].forEach(function (b, i) { crown(c, b[2], of([0x6a8a44, 0x5c7c3a, 0x789a50], i), b[0], b[1], 0, i, null, 2.5); });
      for (var k = 0; k < 14; k++) { var a = k / 14 * 6.28; c.plant('drape', 0x86a656, Math.cos(a) * 4.8, 9.2, Math.sin(a) * 3.2, [2.6, 5.2, 2.6], { v: k }); }
      c.box(1.5, 2.4, 0.4, 0x3a2c1e, 0, 1.2, 3.2); [[0.9, 4.6], [-0.9, 6.6]].forEach(function (w) { c.ball(0.5, 0.6, 0.3, 0xe8ff9a, w[0], w[1], 2.4, { glow: true }); });
      c.at(8, 1, 2.2, 0, function () { mushroom(c, 2, 1.6, 0x9a5aa0, 0xe8c8f0); }); c.at(-8, 1, 1.6, 0, function () { deadTree(c, 2, 5); });
    }
  };

  /* The graveyard is a friendly one: every stone is a little crooked, every
     pumpkin is pleased to see you, and the ghosts are only there for lunch. */
  var STONE = [0x9a96ae, 0x8a88a2, 0xaaa4ba], GOLDEN = 0xffc93a;
  function grave(c, i, s) {
    s = s || 1;
    var hex = of(STONE, i), w = (0.42 + hash(i) * 0.08) * s, h = (0.8 + hash(i * 3) * 0.35) * s, rz = (hash(i * 5) - 0.5) * 0.22;
    c.box(w * 2.7, 0.18 * s, 0.6 * s, CS.shade(hex, -16), 0, 0.09 * s, 0, { stone: true });
    c.box(w * 2, h, 0.26 * s, hex, 0, h / 2, 0, { stone: true, rz: rz });
    c.cyl(w, w, 0.26 * s, hex, -Math.sin(rz) * h * 0.5, h, 0, { rx: 1.5708, stone: true, seg: 20 });
    // a carved heart: these were well loved
    [-1, 1].forEach(function (k) { c.ball(0.1 * s, 0.15 * s, 0.03 * s, 0x5c5674, -Math.sin(rz) * h * 0.4 + k * 0.065 * s, h * 0.92, 0.13 * s, { rz: -k * 0.6 }); });
    c.plant('tuft', 0x5a9a78, w * 1.1, 0, 0.3 * s, [0.6 * s, 0.5 * s, 0.6 * s], { v: i });
    if (i % 2) { c.cyl(0.05 * s, 0.06 * s, 0.2 * s, 0xfff4e0, -w * 1.1, 0.26 * s, 0.25 * s, { seg: 8 }); c.ball(0.045 * s, 0.09 * s, 0.045 * s, 0xffc860, -w * 1.1, 0.43 * s, 0.25 * s, { glow: true }); }
    else c.at(w * 1.35, 0.35 * s, 0.32 * s, 0.3, function () { pumpkin(c, i); });
  }
  function pumpkin(c, i) {
    var hex = of([0xff9030, 0xffa33e, 0xf27e28], i);
    for (var k = 0; k < 7; k++) { var a = k / 7 * 6.283; c.ball(0.36, 0.5, 0.36, k % 2 ? hex : CS.shade(hex, -10), Math.sin(a) * 0.34, 0.46, Math.cos(a) * 0.34, { k: 'gloss' }); }
    c.cyl(0.05, 0.1, 0.28, 0x5a8a3a, 0.03, 1.02, 0, { seg: 7, rz: -0.25 });
    [-1, 1].forEach(function (s) { c.ball(0.09, 0.12, 0.05, 0xffe88a, s * 0.22, 0.58, 0.66, { glow: true, ry: s * 0.3 }); });
    c.ring(0.2, 0.045, Math.PI, 0xffe88a, 0, 0.42, 0.68, { glow: true, rz: Math.PI });
  }
  function ghost(c, s) {
    c.ball(0.5 * s, 0.62 * s, 0.46 * s, 0xf4f0ff, 0, 1.0 * s, 0, { k: 'plain' }); c.cyl(0.49 * s, 0.56 * s, 0.55 * s, 0xf4f0ff, 0, 0.72 * s, 0, { seg: 22, k: 'plain' });
    for (var k = 0; k < 7; k++) { var a = k / 7 * 6.283; c.ball(0.2 * s, 0.17 * s, 0.2 * s, 0xf4f0ff, Math.sin(a) * 0.38 * s, 0.45 * s, Math.cos(a) * 0.38 * s, { k: 'plain' }); }
    [-1, 1].forEach(function (e) {
      c.ball(0.065 * s, 0.1 * s, 0.04 * s, 0x3a2a58, e * 0.17 * s, 1.12 * s, 0.43 * s, { k: 'plain' }); c.ball(0.08 * s, 0.045 * s, 0.03 * s, 0xffa8cc, e * 0.29 * s, 0.98 * s, 0.4 * s, { k: 'plain' });
      c.ball(0.15 * s, 0.1 * s, 0.11 * s, 0xf4f0ff, e * 0.54 * s, 0.92 * s, 0.1 * s, { k: 'plain', rz: e * 0.5 });
    });
    c.ball(0.05 * s, 0.045 * s, 0.03 * s, 0x3a2a58, 0, 0.98 * s, 0.455 * s, { k: 'plain' });
  }
  /* A crooked old tree with nothing on it, or with golden fruit. */
  function crooked(c, i, h, fruit) {
    var BARK = 0x4e3e62, l = (hash(i) - 0.5) * 0.3;
    c.cyl(0.05 * h, 0.12 * h, h * 0.5, BARK, 0, h * 0.24, 0, { seg: 9, k: 'bark', rz: l }); c.cyl(0.03 * h, 0.05 * h, h * 0.42, BARK, -l * h * 0.04, h * 0.66, 0, { seg: 8, k: 'bark', rz: -l });
    [0, 2.1, 4.2].forEach(function (a) { c.cone(0.06 * h, 0.32 * h, BARK, Math.sin(a) * 0.13 * h, 0.05 * h, Math.cos(a) * 0.13 * h, { rx: Math.cos(a) * 1.25, rz: -Math.sin(a) * 1.25, k: 'bark' }); });
    [[1, 0.52, 0.95, 0.34], [-1, 0.6, 1.0, 0.36], [1, 0.74, 0.7, 0.28], [-1, 0.82, 0.6, 0.24]].forEach(function (b, k) {
      var L = b[3] * h, x = b[0] * Math.sin(b[2]) * L / 2, y = b[1] * h + Math.cos(b[2]) * L / 2, z = (hash(i + k) - 0.5) * 0.12 * h;
      c.cyl(0.014 * h, 0.032 * h, L, BARK, x, y, z, { seg: 7, k: 'bark', rz: -b[0] * b[2] });
      var ex = x * 2, ey = b[1] * h + Math.cos(b[2]) * L;                                       // the twig at the end turns up
      c.cyl(0.006 * h, 0.014 * h, L * 0.6, BARK, ex + b[0] * L * 0.08, ey + L * 0.28, z, { seg: 6, k: 'bark', rz: -b[0] * 0.25 });
      if (fruit) { crown(c, 0.17 * h, of([0x7a5ac0, 0x5a4a9e, 0x9468cc], k + i), ex, ey + 0.05 * h, z, i + k); c.ball(0.045 * h, 0.05 * h, 0.045 * h, GOLDEN, ex, ey - 0.06 * h, z + 0.13 * h, { glow: true }); c.ball(0.045 * h, 0.05 * h, 0.045 * h, GOLDEN, ex * 0.7, ey + 0.03 * h, z + 0.165 * h, { glow: true }); }
    });
    if (fruit) crown(c, 0.22 * h, 0x8460cc, 0, h * 0.98, 0, i);
  }
  /* Iron railings with a spike on every bar. */
  function railings(c, len) {
    var n = Math.max(2, Math.round(len / 0.36)), k;
    for (k = 0; k <= n; k++) { var x = -len / 2 + len * k / n; c.cyl(0.03, 0.03, 1.0, 0x3c3454, x, 0.5, 0, { seg: 6 }); c.cone(0.065, 0.18, 0x3c3454, x, 1.08, 0, { seg: 6 }); }
    [0.28, 0.82].forEach(function (y) { c.box(len + 0.1, 0.05, 0.05, 0x3c3454, 0, y, 0, { round: 0 }); });
  }

  K.forest = {
    tree: function (c, i) { if (i % 4 === 0) mushroom(c, 2.2, 1.2, of([0x6ad8e8, 0xb88af8], i / 4), 0xffffff, true); else if (i % 4 === 2) leafy(c, i, [0x5a4a9a, 0x7a5ab4, 0x4a5a9a], 0x4a3a54); else crooked(c, i, 4, i % 4 === 3); },
    tall: function (c, i) { firs(c, of([0x35506a, 0x4a4488, 0x2e5a5a], i)); },
    bush: function (c, i) { if (i % 3 === 0) clump(c, [0x5a4a94, 0x3a6a70], i); else if (i % 3 === 1) grave(c, i, 1.15); else { c.at(-0.2, 0, 0.9, 0.2, function () { pumpkin(c, i); }); c.at(0.7, 0.35, 0.55, -0.4, function () { pumpkin(c, i + 1); }); } },
    bed: function (c, i) { bedOf(c, i, 0x6a6480, 0x342e44, function (c, x, z, k) { c.cyl(0.02, 0.03, 0.5, 0x4a8a6a, x, 0.5, z, { seg: 5 }); c.ball(0.09, 0.11, 0.09, of([0xc89aff, 0xff9ad0, 0xffe08a], k + i), x, 0.8, z, { glow: true }); }); },
    lamp: function (c) {
      c.cyl(0.07, 0.13, 2.5, 0x3c3454, 0, 1.25, 0, { seg: 8 }); c.ring(0.35, 0.05, Math.PI, 0x3c3454, 0.35, 2.5, 0); c.cyl(0.2, 0.16, 0.06, 0x3c3454, 0.7, 2.44, 0, { seg: 8 });
      c.ball(0.2, 0.24, 0.2, 0xffb84a, 0.7, 2.24, 0, { glow: true }); c.cyl(0.14, 0.18, 0.06, 0x3c3454, 0.7, 2.0, 0, { seg: 8 });
    },
    stall: function (c, i) {          // a tiny crypt, with somebody at home
      c.box(2.3, 0.2, 1.9, 0x8a86a0, 0, 0.1, 0, { stone: true }); c.box(1.9, 1.7, 1.5, 0xa49eb8, 0, 1.0, 0, { stone: true });
      [-1, 1].forEach(function (s) { c.cyl(0.13, 0.15, 1.7, 0xc0bad0, s * 0.85, 1.0, 0.85, { stone: true, seg: 12 }); c.box(1.4, 0.16, 2.1, of([0x6a4aa8, 0x4a5aa0], i), s * 0.56, 2.22, 0.05, { rz: -s * 0.6, k: 'shingle' }); });
      c.box(0.8, 1.2, 0.12, 0x4a3458, 0, 0.75, 0.76); c.cyl(0.4, 0.4, 0.12, 0x4a3458, 0, 1.35, 0.76, { rx: 1.5708, seg: 18 }); [-1, 1].forEach(function (s) { c.ball(0.07, 0.09, 0.05, 0xffe88a, s * 0.13, 1.2, 0.83, { glow: true }); });
      c.at(1.45, 0.7, 0.55, -0.3, function () { pumpkin(c, i); }); c.at(-1.45, 0.75, 0.42, 0.3, function () { pumpkin(c, i + 1); });
    },
    centre: function (c) {            // the Count's golden fruit tree, and his guests
      c.cyl(1.7, 1.9, 0.3, 0x7a7490, 0, 0.15, 0, { seg: 22, stone: true }); c.ball(1.5, 0.22, 1.5, 0x4a7a68, 0, 0.3, 0, { k: 'plain' }); c.at(0, 0, 1, 0, function () { crooked(c, 3, 4.4, true); }, 0.35); c.mist(0, 0.4, 0.4, 1.8, 0.3);
      for (var k = 0; k < 5; k++) { var a = (k - 2) * 0.62 + 3.14; c.at(Math.sin(a) * 2.7, Math.cos(a) * 2.7, 0.8, a + 3.14, (function (n) { return function () { grave(c, n * 2 + 1); }; })(k)); }
      c.move(1.9, 0.5, 1.2, function (b) { ghost(b, 0.75); }, bob(0.14, 1.3)); c.move(-2.1, 0.7, 0.8, function (b) { ghost(b, 0.6); }, bob(0.18, 1.1));
    },
    prop: function (c, i) { if (i % 4 === 0) grave(c, i + 1); else if (i % 4 === 1) pumpkin(c, i); else if (i % 4 === 2) railings(c, 2.2); else c.at(0, 0, 1, 0, function () { mushroom(c, 1.0, 0.7, 0xd09aff, 0xffffff, true); }); },
    landmark: function (c) {          // Plumwing Hall on its hill, with the moon behind it
      c.ball(9.5, 2.6, 6.5, 0x4a6e66, 0, 0, 0, { k: 'plain' }); c.cyl(3.6, 3.6, 0.3, 0xfff2c4, 3.4, 14.2, -3.4, { glow: true, rx: 1.5708, seg: 64 });
      var W = 0x857aa6, ROOF = 0x553a92;
      c.box(5.4, 5, 4, W, 0, 4.6, 0, { stone: true }); c.box(3.6, 0.35, 5, ROOF, -1.35, 7.95, 0, { rz: 0.72, k: 'shingle' }); c.box(3.6, 0.35, 5, ROOF, 1.35, 7.95, 0, { rz: -0.72, k: 'shingle' }); c.cone(2.2, 1.8, W, 0, 7.6, 1.75, { seg: 4, ry: 0.785, sz: 0.2 });
      [[-3.5, 8.6, 1.35, 0.04], [3.5, 6.8, 1.15, -0.05]].forEach(function (t, k) {
        c.cyl(t[2], t[2] * 1.08, t[1], W, t[0], 1.4 + t[1] / 2, 0.4, { seg: 18, stone: true, rz: t[3] }); c.cone(t[2] * 1.45, 3.4, ROOF, t[0] - t[3] * t[1] * 0.5, t[1] + 3.0, 0.4, { seg: 18, k: 'shingle', rz: t[3] * 2 });
        c.ball(0.2, 0.2, 0.2, GOLDEN, t[0] - t[3] * t[1] * 0.5 - t[3] * 3.4, t[1] + 4.75, 0.4, { glow: true }); [0.35, 0.68].forEach(function (y) { c.ball(0.34, 0.6, 0.14, 0xffd66a, t[0], 1.4 + t[1] * y, 0.4 + t[2] * 1.0, { glow: true }); });
      });
      // the front looks like a face, if you squint: two round windows and a door
      [-1, 1].forEach(function (s) { c.ball(0.62, 0.78, 0.14, 0xffd66a, s * 1.35, 5.5, 2.1, { glow: true }); c.box(0.09, 1.5, 0.12, 0x4a3a6a, s * 1.35, 5.5, 2.28); c.box(1.2, 0.09, 0.12, 0x4a3a6a, s * 1.35, 5.5, 2.28); });
      c.box(1.5, 1.9, 0.2, 0x4a2e52, 0, 3.0, 2.02); c.cyl(0.75, 0.75, 0.2, 0x4a2e52, 0, 3.95, 2.02, { rx: 1.5708, seg: 20 }); c.ball(0.1, 0.1, 0.1, GOLDEN, 0.5, 3.1, 2.18, { glow: true });
      c.at(-7.4, 1.6, 1.5, 0, function () { crooked(c, 5, 5, true); }, 1.1); c.at(7.6, 1.2, 1.4, 0, function () { crooked(c, 8, 5, false); }, 1.1);
      c.at(-3.4, 5.6, 1.5, 0.1, function () { grave(c, 1); }, 1.0); c.at(3.4, 5.6, 1.4, -0.15, function () { grave(c, 3); }, 1.0); c.at(-1.7, 6.2, 1.1, 0.2, function () { pumpkin(c, 0); }, 0.6); c.at(1.7, 6.2, 1.3, -0.2, function () { pumpkin(c, 1); }, 0.6);
      [[-5.6, 0.25], [5.6, -0.25]].forEach(function (f) { c.at(f[0], 5.0, 1.5, f[1], function () { railings(c, 2.6); }, 0.9); });
      c.move(-5.6, 6.6, 3.2, function (b) { ghost(b, 1.5); }, bob(0.5, 0.9)); c.move(5.9, 7.6, 2.6, function (b) { ghost(b, 1.2); }, bob(0.6, 0.8));
      c.mist(0, 1.4, 5, 5, 0.3); c.mist(-7, 1, 3.5, 4.5, 0.3); c.mist(7, 1, 3.5, 4.5, 0.3);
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
    c.box(w, h, d, hex, 0, h / 2, 0, { k: 'brick' }); if (i % 3 === 1) c.smoke(w * 0.25, h + 0.2, 0, 0.6, 4, { alpha: 0.45, lit: 0xffc8a0, dim: 0x6a5060 }); c.box(w + 0.3, 0.3, d + 0.3, CS.shade(hex, 26), 0, h, 0, { stone: true });
    for (var y = 1.0; y < h - 0.6; y += 1.3) for (var x = -w / 2 + 0.7; x < w / 2 - 0.3; x += 1.1) if (hash(i * 7 + y * 3 + x * 5) > 0.3) c.box(0.5, 0.7, 0.1, of([0xffe090, 0xffc060, 0xffe8b0], x * 3 + y), x, y, d / 2 + 0.02, { glow: true, round: 0 });
    c.box(w * 0.7, 0.16, 0.12, of(NEON, i), 0, h - 0.35, d / 2 + 0.1, { glow: true });
  }
  K.city = {
    tree: function (c, i) {           // pillars of rock, or a lettuce tree in a tub
      if (i % 2) { c.cyl(0.6, 0.5, 0.6, 0x9a4a38, 0, 0.3, 0); c.cyl(0.1, 0.12, 1.2, 0x7a5232, 0, 1.1, 0); [[0, 2.1, 0.8], [0.5, 1.8, 0.55], [-0.5, 1.85, 0.55]].forEach(function (b, k) { crown(c, b[2], 0x8ad850, b[0], b[1], 0, i + k, null, 0.7); }); }
      else { c.cone(0.9, 4.5, 0x5a5060, 0, 2.2, 0, { stone: true, seg: 7 }); c.cone(0.6, 2.2, 0x6a6070, 0.7, 1.1, 0.3, { stone: true, seg: 7 }); }
    },
    tall: function (c, i) { block(c, 3 + hash(i) * 1.2, 4 + hash(i * 3) * 4, 2.6, of([0xa85a48, 0x8a4a5a, 0x9a6a48, 0x6a5878], i), i); },
    bush: function (c, i) { if (i % 2) { c.cyl(0.72, 0.6, 0.5, 0x8c4a38, 0, 0.25, 0, { stone: true, sz: 0.55 }); [-0.35, 0, 0.35].forEach(function (x) { c.ball(0.28, 0.26, 0.26, 0x7fcc48, x, 0.62, 0); }); } else { c.cyl(0.3, 0.3, 0.8, 0xc8302e, 0, 0.4, 0); c.ball(0.3, 0.2, 0.3, 0xc8302e, 0, 0.82, 0); c.cyl(0.14, 0.14, 0.7, 0xe0b040, 0, 0.55, 0, { rz: 1.57 }); } },
    bed: function (c, i) { bedOf(c, i, 0x8c4a38, 0x4a3a34, function (c, x, z, k) { if (k % 2) { c.cyl(0.14, 0.14, 0.1, 0x93ad36, x, 0.36, z, { rx: 1.2 }); } else { c.ball(0.2, 0.16, 0.2, 0x7fcc48, x, 0.38, z); } }); },
    lamp: function (c) { c.cyl(0.07, 0.1, 2.8, 0x2c2a38, 0, 1.4, 0, { seg: 8 }); [-0.34, 0.34].forEach(function (x, k) { c.cyl(0.03, 0.03, 0.36, 0x2c2a38, x / 2, 2.7, 0, { rz: 1.57 }); c.ball(0.18, 0.18, 0.18, k ? 0xffd27a : 0xffb05a, x, 2.8, 0, { glow: true }); }); },
    stall: function (c, i) { stallOf(c, 0x5a3a34, of([0xd8542a, 0xe0a030], i), 0xffe8b0, [0xe08a2a, 0xd9a35a, 0x6fbf3a]); c.box(2.2, 0.5, 0.1, of(NEON, i), 0, 2.9, 0.6, { glow: true }); c.box(2.0, 0.34, 0.12, 0x2a1c28, 0, 2.9, 0.62); },
    centre: function (c) {            // the Founders' Sandwich, on its plinth
      c.cyl(2.0, 2.2, 0.5, 0x8c8894, 0, 0.25, 0, { seg: 20, stone: true }); c.cyl(1.5, 1.6, 0.6, 0xa8a4b0, 0, 0.8, 0, { seg: 20, stone: true });
      c.at(0, 0, 1, 0, function () { sandwich(c, 1.3); }, 1.1); c.ring(2.1, 0.06, 0, 0xffd24a, 0, 0.55, 0, { rx: 1.5708, glow: true }); c.smoke(0, 2.9, 0, 0.5, 2.6, { alpha: 0.4 });
    },
    prop: function (c, i) { if (i % 3 === 0) { c.box(0.9, 0.7, 0.9, 0xa8784a, 0, 0.35, 0); c.box(0.7, 0.6, 0.7, 0xb8885a, 0.1, 1.0, 0, { ry: 0.4 }); } else if (i % 3 === 1) c.cone(0.7, 1.8, 0x5a5060, 0, 0.9, 0, { stone: true, seg: 7 }); else { c.at(0, 0, 0.7, 0, function () { sandwich(c, 0.8); }); } },
    landmark: function (c, far) {          // City Hall: a sandwich tower, with the skyline either side
      [[-11, 0, 5, 10], [-6.5, -2, 4, 14], [7, -2, 4.4, 13], [11.5, 0, 5, 9]].forEach(function (b, i) { c.at(b[0], b[1], 1, 0, function () { block(c, b[2], b[3], 4, of([0x8a4a5a, 0xa85a48, 0x6a5878, 0x9a6a48], i), i + 2); }); });
      block(c, 6, 6, 5, 0xc07a5c, 1); c.at(0, 0, 1, 0, function () { sandwich(c, 3.2); }, 6.2); c.move(0, 10.6, 0, function (b) { sandwich(b, 2.4); }, bob(0.25, 0.9, 0.35));
      c.cyl(0.12, 0.12, 4, 0x2c2a38, 0, 15.6, 0); c.ball(0.5, 0.5, 0.5, 0xff5a5a, 0, 17.6, 0, { glow: true });
      // the cavern wall behind it all, with crystals
      if (!far) for (var k = -5; k <= 5; k++) c.cone(4.5, 17 + hash(k + 9) * 5, 0x3c3244, k * 6, 8, -10, { stone: true, seg: 6 });
      [-14, 15, -3].forEach(function (x, k) { c.cone(0.6, 3, of(NEON, k + 1), x, 1.5, 3, { glow: true, seg: 5, rz: (k - 1) * 0.2 }); });
    }
  };

  function cactus(c, h, flowerHex) {
    c.cyl(0.34, 0.38, h, 0x5a9a4a, 0, h / 2, 0, { seg: 22, k: 'rib' }); c.ball(0.34, 0.36, 0.34, 0x5a9a4a, 0, h, 0, { k: 'rib' });
    [[-1, 0.55], [1, 0.42]].forEach(function (a) { c.cyl(0.18, 0.18, 0.7, 0x529044, a[0] * 0.5, h * a[1], 0, { rz: 1.57, seg: 14, k: 'rib' }); c.ball(0.18, 0.18, 0.18, 0x529044, a[0] * 0.85, h * a[1], 0, { k: 'rib' }); c.cyl(0.18, 0.18, 0.8, 0x5a9a4a, a[0] * 0.85, h * a[1] + 0.4, 0, { seg: 14, k: 'rib' }); c.ball(0.18, 0.18, 0.18, 0x5a9a4a, a[0] * 0.85, h * a[1] + 0.8, 0, { k: 'rib' }); });
    if (flowerHex) c.plant('tuft', flowerHex, 0, h + 0.2, 0, [0.5, 0.35, 0.5], { cell: 'flower', v: h });
    c.plant('tuft', 0xd8b868, 0.5, 0, 0.3, 0.5, { v: h * 3 });
  }
  K.desert = {
    tree: function (c, i) { if (i % 2) palm(c, i, 3.0); else cactus(c, 2.4, of([0xff6a9a, 0xffd04a], i / 2)); },
    tall: function (c, i) { if (i % 3 === 0) cactus(c, 3.4); else { c.lump(4.2, 1.9, 2.6, of([0xf4c680, 0xe8b870], i), 0, 0, 0, i); c.plant('tuft', 0xd0b060, 1.6, 1.0, 1.2, 0.9, { v: i }); } },
    bush: function (c, i) { if (i % 2) { c.ball(0.4, 0.46, 0.4, 0x6aa854, 0, 0.36, 0); c.ball(0.14, 0.12, 0.14, 0xff6a9a, 0, 0.84, 0); c.ball(0.28, 0.32, 0.28, 0x5a9a4a, 0.55, 0.26, 0.1); } else rock(c, 0xd8a868, i, 0.7); },
    bed: function (c, i) { bedOf(c, i, 0xe0b87c, 0xc89858, function (c, x, z, k) { c.ball(0.15, 0.2, 0.15, 0x6aa854, x, 0.42, z); c.ball(0.07, 0.06, 0.07, of([0xff6a9a, 0xffd04a, 0xffffff], k + i), x, 0.64, z); }); },
    lamp: function (c) { c.cyl(0.07, 0.12, 2.3, 0xb07a44, 0, 1.15, 0, { seg: 8 }); c.cyl(0.36, 0.16, 0.34, 0xc89040, 0, 2.45, 0); c.cone(0.22, 0.6, 0xffa030, 0, 2.9, 0, { glow: true }); },
    stall: function (c, i) {           // a caravan tent
      c.cone(1.9, 2.0, of([0x2a8a8a, 0xc84a5a], i), 0, 2.1, 0, { seg: 12, k: 'cloth' }); c.cyl(1.55, 1.7, 1.2, 0xfff0cc, 0, 0.6, 0, { seg: 12, k: 'cloth' }); for (var v = 0; v < 12; v++) c.plant('flag', v % 2 ? 0xffd88a : 0xffffff, Math.sin(v * 0.5236) * 1.82, 1.15, Math.cos(v * 0.5236) * 1.82, [0.36, 0.7, 1], { point: true, rz: -1.5708, ry: 0 }); c.plant('flag', of([0xc84a5a, 0x2a8a8a], i), 0, 3.5, 0, [1.2, 0.6, 1], { point: true }); c.box(0.8, 1.1, 0.2, 0x6a3a2a, 0, 0.55, 1.55); c.ball(0.16, 0.16, 0.16, 0xf2c14e, 0, 3.2, 0);
      [-1.2, 1.2].forEach(function (x, k) { c.cyl(0.26, 0.2, 0.6, of([0xb85a3a, 0xd88a4a], k), x, 0.3, 1.9); });
    },
    centre: function (c) {             // the oasis
      c.cyl(2.5, 2.6, 0.12, 0xe8c890, 0, 0.06, 0, { seg: 22 }); c.cyl(2.0, 2.0, 0.06, 0x3ac0d0, 0, 0.14, 0, { seg: 22, k: 'gloss' });
      c.at(1.9, -0.9, 0.9, 0, function () { palm(c, 2, 3); }); c.at(-2.0, -0.5, 0.75, 0, function () { palm(c, 5, 3); }); c.at(-1.8, 1.2, 0.8, 0, function () { reeds(c, 4); });
    },
    prop: function (c, i) { if (i % 3 === 0) rock(c, 0xd8a868, i, 1.1); else if (i % 3 === 1) { c.cyl(0.4, 0.45, 1.5, 0xf0d09a, 0, 0.75, 0, { stone: true }); c.box(1.1, 0.25, 1.1, 0xf6dca8, 0, 1.6, 0, { stone: true }); } else { c.ball(0.36, 0.3, 0.34, 0xfff4e0, 0, 0.3, 0); [-0.14, 0.14].forEach(function (x) { c.ball(0.08, 0.08, 0.05, 0x3a2a1e, x, 0.34, 0.3); }); [-1, 1].forEach(function (s) { c.ring(0.28, 0.06, 2.2, 0xfff4e0, s * 0.5, 0.5, 0); }); } },
    landmark: function (c) {            // the pyramids
      c.cone(9, 13, 0xe8bc78, 0, 6.5, 0, { seg: 4, ry: 0.785, k: 'brick' }); c.cone(2.1, 3.0, 0xf6d24a, 0, 11.6, 0, { seg: 4, ry: 0.785 });
      c.cone(6, 8.5, 0xdcae6a, 11, 4.2, -3, { seg: 4, ry: 0.785, k: 'brick' }); c.cone(4.5, 6, 0xdcae6a, -11, 3, -1, { seg: 4, ry: 0.785, k: 'brick' }); [-3, 3].forEach(function (x) { c.plant('flag', 0xc84a5a, x, 5.2, 8.7, [2.6, 1.6, 1], { rz: -1.5708 }); });
      [-3, 3].forEach(function (x) { c.box(1.2, 6, 1.2, 0xf0d09a, x, 3, 8, { stone: true }); c.cone(0.9, 1.4, 0xf6d24a, x, 6.7, 8, { seg: 4, ry: 0.785 }); });
    }
  };

  function crystal(c, hex, h, i) {
    [[0, 0, 1, 0, 0.13], [0.22, 0.08, 0.66, -0.35, 0.1], [-0.2, 0, 0.55, 0.4, 0.09], [0.06, 0.2, 0.42, -0.1, 0.07], [-0.1, -0.16, 0.7, 0.15, 0.1]].forEach(function (s, k) {
      var L = s[2] * h, r = s[4] * h, hx = CS.shade(hex, (k % 3 - 1) * 14);
      c.gem(r * 1.15, L, hx, s[0] * h, -0.04 * h, s[1] * h, (i || 0) + k * 1.7, s[3]);
    });
  }
  function snowman(c) { c.ball(0.6, 0.55, 0.6, 0xffffff, 0, 0.5, 0, { k: 'snow' }); c.ball(0.44, 0.42, 0.44, 0xffffff, 0, 1.25, 0, { k: 'snow' }); c.ball(0.32, 0.31, 0.32, 0xffffff, 0, 1.85, 0, { k: 'snow' }); c.plant('flag', 0xc8302e, 0.3, 1.5, 0.05, [0.7, 0.36, 1]); [-1, 1].forEach(function (s) { c.cyl(0.02, 0.03, 0.8, 0x6a4428, s * 0.66, 1.45, 0, { rz: -s * 1.1, seg: 5, k: 'bark' }); }); c.cone(0.06, 0.34, 0xf0802a, 0, 1.85, 0.42, { rx: 1.57 }); [-0.11, 0.11].forEach(function (x) { c.ball(0.04, 0.05, 0.03, 0x1e1828, x, 1.95, 0.29); }); c.ring(0.34, 0.08, 0, 0xc8302e, 0, 1.56, 0, { rx: 1.57 }); c.cyl(0.24, 0.24, 0.36, 0x2c2a38, 0, 2.28, 0); c.cyl(0.38, 0.38, 0.05, 0x2c2a38, 0, 2.11, 0); }
  K.ice = {
    tree: function (c, i) { if (i % 3 === 2) crystal(c, 0x9ad8f4, 2.8, i); else firs(c, 0x4a8a8a, true); },
    tall: function (c, i) { if (i % 3 === 1) c.at(0, 0, 1, 0, function () { mountain(c, 2.6, 4.6, 0xa8d0ea, 0.45, 0xffffff); }); else firs(c, 0x3e7a80, true); },
    bush: function (c, i) { if (i % 2) crystal(c, 0xa8e4ff, 1.0, i); else { c.lump(0.85, 0.5, 0.66, 0xffffff, 0, 0.15, 0, i, { k: 'snow' }); c.lump(0.45, 0.34, 0.4, 0xf0f8ff, 0.55, 0.15, 0.15, i + 1, { k: 'snow' }); c.plant('tuft', 0xd4ecf4, -0.5, 0, 0.4, 0.6, { v: i }); } },
    bed: function (c, i) { bedOf(c, i, 0xb4d4ea, 0xffffff, function (c, x, z, k) { c.at(x, z, 0.55 + hash(k) * 0.2, k, function () { crystal(c, of([0xa8e4ff, 0xc8c0ff, 0xb0f0f0], k), 0.8, k); }, 0.22); }); },
    lamp: function (c) { c.cyl(0.08, 0.14, 2.5, 0xd8ecf8, 0, 1.25, 0, { seg: 6 }); c.ball(0.22, 0.28, 0.22, 0xb0f0ff, 0, 2.7, 0, { glow: true }); c.cone(0.3, 0.3, 0xffffff, 0, 3.0, 0); },
    stall: function (c, i) {            // an igloo
      c.ball(1.6, 1.5, 1.6, 0xf0f8ff, 0, 0, 0, { k: 'brick' }); c.ball(0.75, 0.9, 0.7, 0xe4f2fc, 0, 0, 1.5, { k: 'brick' }); c.smoke(0, 1.45, 0, 0.3, 2, { alpha: 0.5 }); c.ball(0.45, 0.62, 0.3, 0x3a5a80, 0, 0, 2.05);
      [0.45, 0.85, 1.2].forEach(function (y) { var r = 1.6 * Math.sqrt(1 - y * y / 2.25); c.ring(r, 0.03, 0, 0xb4d4ea, 0, y, 0, { rx: 1.5708 }); });
    },
    centre: function (c) {              // the skating pond and its snowman
      c.cyl(2.5, 2.6, 0.2, 0xffffff, 0, 0.1, 0, { seg: 22 }); c.cyl(2.1, 2.1, 0.06, 0xa8dcf4, 0, 0.2, 0, { seg: 22 }); c.at(0.3, -0.3, 0.95, 0.2, function () { snowman(c); }, 0.15);
    },
    prop: function (c, i) { if (i % 3 === 0) snowman(c); else if (i % 3 === 1) crystal(c, 0xb0c8ff, 1.5, i); else { c.lump(1.4, 0.6, 1.0, 0xffffff, 0, 0.05, 0, i, { k: 'snow' }); } },
    landmark: function (c) {            // the ice palace, under the berg
      mountain(c, 9, 15, 0xa4cce8, 0.42, 0xffffff); c.at(11, -2, 1, 0, function () { mountain(c, 6.5, 10, 0xb4d8ee, 0.45, 0xffffff); }); c.at(-11, -2, 1, 0, function () { mountain(c, 7, 11, 0x98c4e2, 0.45, 0xffffff); });
      [[-4, 8], [0, 11], [4, 8]].forEach(function (t, i) { c.cyl(1.2, 1.5, t[1], 0xd8f0fc, t[0], t[1] / 2, 7, { seg: 8, k: 'brick' }); c.cone(1.7, 3.4, 0x7ac8f0, t[0], t[1] + 1.7, 7, { seg: 8, k: 'gloss' }); c.plant('flag', 0x9a8af0, t[0], t[1] + 3.8, 7, [1.8, 1, 1], { point: true }); c.box(0.6, 1.2, 0.1, 0xe0fbff, t[0], t[1] * 0.6, 8.35, { glow: true }); });
      c.box(8, 4.5, 2, 0xc8e6f6, 0, 2.2, 7); c.ball(0.9, 1.6, 0.3, 0x5a8ab0, 0, 0.6, 8.6);
    }
  };

  function bolt(c, s) {                        // one forked stroke, thick at the elbow and fine at both ends
    [[0.42, 3.3, -0.12, 1.95, 0.03, 0.17], [-0.12, 1.95, 0.34, 2.02, 0.17, 0.15], [0.34, 2.02, -0.42, 0.15, 0.15, 0.015]].forEach(function (p) {
      var dx = (p[2] - p[0]) * s, dy = (p[3] - p[1]) * s;
      c.cyl(p[5] * s, p[4] * s, Math.sqrt(dx * dx + dy * dy) + 0.06 * s, 0xfff06a, (p[0] + p[2]) / 2 * s, (p[1] + p[3]) / 2 * s, 0, { rz: Math.atan2(-dx, dy), sz: 0.6, glow: true });
    });
  }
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
    prop: function (c, i) { if (i % 3 === 0) rock(c, 0x72748a, i, 1.3); else if (i % 3 === 1) { [[0, 0.8], [0.7, 0.6], [-0.7, 0.6]].forEach(function (b) { c.mist(b[0], 2.6, 0, b[1] * 1.7, 0.9); }); c.at(0.1, 0, 0.5, 0, function () { bolt(c, 1); }, 0.6); } else c.cone(0.3, 1.4, 0xc0a8ff, 0, 0.7, 0, { glow: true, seg: 5 }); },
    landmark: function (c) {           // the mountain itself, wearing its storm
      mountain(c, 10, 14, 0x5c5e76, 0.28, 0xd0d4ea); c.at(10, -1, 1, 0.4, function () { mountain(c, 6.5, 9, 0x666880, 0.28, 0xd0d4ea); }); c.at(-10.5, 0, 1, 0.8, function () { mountain(c, 7, 10, 0x54566e, 0.28, 0xd0d4ea); });
      for (var k = 0; k < 26; k++) c.mist(-13 + k * 1.04, 12.6 + hash(k * 3) * 3.4, 1.5 + hash(k) * 2, 3.2 + hash(k * 7) * 2.6, 0.95);
      c.move(-2, 15.4, 2, function (b) { b.cyl(0.08, 0.08, 1.6, 0xc87a4a, 0, -0.8, 0); b.box(2.6, 0.12, 0.12, 0xc87a4a, 0, 0, 0); b.cone(0.3, 0.8, 0xc87a4a, 1.5, 0, 0, { rz: -1.5708 }); }, SPIN.y(0.8));
      c.at(-5, 4, 2.6, 0, function () { bolt(c, 1.4); }, 5); c.at(6, 4, 2.2, 0, function () { bolt(c, 1.4); }, 6);
    }
  };

  function flame(c, s) {
    c.move(0, 0, 0, function (b) {
      for (var k = 0; k < 6; k++) { var a = k * 1.05, q = k ? 0.2 : 0, h = (k ? 0.55 + hash(k) * 0.4 : 1.2) * s; b.cone(0.2 * s, h, k % 2 ? 0xff5a14 : 0xff8a1e, Math.sin(a) * q * s, h / 2, Math.cos(a) * q * s, { glow: true, seg: 8, rz: Math.sin(a) * 0.16, rx: -Math.cos(a) * 0.16 }); }
      b.cone(0.22 * s, 0.75 * s, 0xffd23c, 0, 0.38 * s, 0.16 * s, { glow: true, seg: 10 }); b.cone(0.12 * s, 0.42 * s, 0xfff6c0, 0, 0.22 * s, 0.27 * s, { glow: true, seg: 8 });
    }, function (o, t, k) { o.scale.y = 1 + Math.sin(t * 9 + k) * 0.13 + Math.sin(t * 17 + k * 2) * 0.08; o.scale.x = 1 - Math.sin(t * 9 + k) * 0.06; o.rotation.y = t * 1.6; });
  }
  K.fire = {
    tree: function (c, i) { deadTree({ cyl: c.cyl.bind(c), ball: function () {}, plant: function () {} }, i, 2.8); c.cyl(0.06, 0.1, 0.8, 0xff6a1a, 0, 0.5, 0.26, { glow: true }); c.at(0, 0, 0.8, 0, function () { flame(c, 1); }, 2.8); },
    tall: function (c, i) { mountain(c, 2.4, 4.6 + hash(i) * 2, of([0x4c3838, 0x5a403c], i), 0.22, 0xff7a2a); },
    bush: function (c, i) { rock(c, 0x5a4644, i, 0.7); if (i % 2) c.at(0.2, 0.4, 0.5, 0, function () { flame(c, 1); }); else c.ball(0.3, 0.08, 0.2, 0xff6a1a, 0.1, 0.62, 0.2, { glow: true }); },
    bed: function (c, i) { c.cyl(1, 1.05, 0.24, 0x4c3838, 0, 0.12, 0, { stone: true, sx: 1.66, sz: 0.52, seg: 28 }); c.ball(1.5, 0.09, 0.4, 0xff6a1a, 0, 0.22, 0, { glow: true }); for (var k = 0; k < 5; k++) c.ball(0.2, 0.1, 0.16, 0x4a3434, -1.2 + k * 0.6, 0.28, (hash(k + i) - 0.5) * 0.4); },
    lamp: function (c) { c.cyl(0.09, 0.14, 2.2, 0x3c2c2e, 0, 1.1, 0, { seg: 7 }); c.cyl(0.4, 0.18, 0.36, 0x2c2226, 0, 2.35, 0); c.at(0, 0, 0.75, 0, function () { flame(c, 1); }, 2.45); },
    stall: function (c, i) {            // a forge
      c.box(2.4, 1.2, 1.4, 0x5a4644, 0, 0.6, 0, { stone: true }); c.box(1.2, 0.7, 0.2, 0xff7a1e, 0, 0.6, 0.66, { glow: true }); c.cyl(0.5, 0.8, 2.2, 0x4c3a3a, 0, 2.2, -0.2, { stone: true }); c.ball(0.4, 0.14, 0.4, 0xff9a3a, 0, 3.3, -0.2, { glow: true }); c.smoke(0, 3.3, -0.2, 0.5, 3.4, { lit: 0xc89a88, dim: 0x3a2a34, alpha: 0.7 }); c.box(0.9, 0.3, 0.4, 0x34353b, 1.6, 0.8, 0.7); c.box(0.4, 0.7, 0.4, 0x7a5232, 1.6, 0.35, 0.7);
    },
    centre: function (c) {              // a lava spring
      c.cyl(2.0, 2.4, 0.5, 0x4c3838, 0, 0.25, 0, { seg: 16, stone: true }); c.cyl(1.7, 1.7, 0.06, 0xff6a1a, 0, 0.5, 0, { seg: 18, glow: true }); c.cone(0.9, 1.4, 0x5a4240, 0, 0.9, 0, { stone: true, seg: 8 }); c.ball(0.4, 0.3, 0.4, 0xffb03a, 0, 1.6, 0, { glow: true }); c.ball(0.16, 0.16, 0.16, 0xffd23c, 0.3, 2.2, 0, { glow: true }); c.ball(0.12, 0.12, 0.12, 0xffd23c, -0.25, 2.5, 0.1, { glow: true });
    },
    prop: function (c, i) { if (i % 3 === 0) rock(c, 0x4e3c3c, i, 1.2); else if (i % 3 === 1) { c.box(2.4, 0.06, 0.4, 0xff6a1a, 0, 0.03, 0, { glow: true, ry: i }); c.box(1.4, 0.06, 0.3, 0xffa03a, 0.4, 0.035, 0.3, { glow: true, ry: i + 0.7 }); } else flame(c, 1.1); },
    landmark: function (c) {            // the volcano
      c.peak(11, 14.6, 0x584040, 0.12, 0xc04a1e, 0, 0, 0, 2, 0.26); c.cyl(2.7, 2.7, 0.3, 0xff8a2a, 0, 14.0, 0, { seg: 12, glow: true }); c.ring(3, 0.5, 0, 0x5c4240, 0, 14, 0, { rx: 1.5708 });
      [-0.42, 0.14, 0.75].forEach(function (an, k) {         // lava finding its way down the gullies
        for (var j = 0; j < 22 - (k ? 6 - k : 0); j++) {
          var t = 0.97 - j * 0.043, q = an + Math.sin(j * 0.55 + k * 2) * 0.09, rr = 11 * (0.26 + 0.74 * Math.pow(1 - t, 1.25)) * 0.93, s = 0.5 + j * 0.035;
          c.ball(s, 0.62, 0.5, j % 3 === 1 ? 0xffa83a : 0xff6a1a, Math.sin(q) * rr, t * 14.6, Math.cos(q) * rr, { glow: true, ry: q });
        }
      });
      for (var k = 0; k < 5; k++) { c.mist((hash(k) - 0.5) * 5, 15.5 + k * 0.7, 0, 2.6, 0.5); }
      c.smoke(0, 14, 0, 3.4, 13, { lit: 0xd88a68, dim: 0x3a2430, alpha: 0.95, n: 20 });
      c.at(12, 0, 1, 0, function () { mountain(c, 5, 7, 0x4c3838, 0.2, 0xff7a2a); }); c.at(-12, 0, 1, 0, function () { mountain(c, 5.5, 8, 0x4c3838, 0.2, 0xff7a2a); });
    }
  };

  var PASTEL = [0xffb8d8, 0xffe0a8, 0xc8f0c0, 0xb8dcff, 0xd8c0ff];
  function puff(c, hex, s) {
    [[0, 0.5, 0, 0.8], [0.7, 0.35, 0.1, 0.55], [-0.7, 0.38, 0, 0.6], [0.2, 0.85, -0.1, 0.5]].forEach(function (b, k) { crown(c, b[3] * s, hex, b[0] * s, b[1] * s, b[2] * s, k, 'floss', s > 2 ? 2.5 : 0.8); });
    c.mist(0, 0.35 * s, 0.2 * s, 1.5 * s, 0.55);
  }
  function rainbow(c, R) { [0xff7a8a, 0xffb05a, 0xffe87a, 0x8ae08a, 0x7ac0ff, 0xb89aff].forEach(function (h, k) { c.ring(R - k * R * 0.055, R * 0.03, Math.PI, h, 0, 0, 0); }); }
  K.clouds = {
    tree: function (c, i) { c.cyl(0.1, 0.16, 1.7, 0xfff4e0, 0, 0.85, 0, { seg: 8 }); c.at(0, 0, 1.15, 0, function () { puff(c, of(PASTEL, i), 1); }, 1.5); for (var k = 0; k < 4; k++) c.ball(0.09, 0.09, 0.09, 0xfff6b0, Math.sin(k * 1.9) * 1.0, 2.1 + k * 0.28, Math.cos(k * 1.9) * 0.8, { glow: true }); },
    tall: function (c, i) { [[0, 0.7, 0, 1.8], [1.1, 0.5, 0.2, 1.4], [-1.2, 0.6, 0, 1.5], [0.2, 1.8, 0, 1.4], [-0.6, 1.3, 0.3, 1.2]].forEach(function (p) { c.mist(p[0], p[1], p[2], p[3], 0.95); }); c.at(0, 0, 1.2, 0, function () { puff(c, of([0xffe8f6, 0xfdf0ff, 0xf0f6ff], i), 1); }); },
    bush: function (c, i) { c.at(0, 0, 0.75, 0, function () { puff(c, of([0xffffff, 0xffe8f6, 0xe8f2ff], i), 1); }); },
    bed: function (c, i) { for (var k = 0; k < 7; k++) { c.mist(-1.4 + k * 0.45, 0.15, 0.1, 0.7, 0.8); flower(c, -1.2 + k * 0.4, (hash(k) - 0.5) * 0.4, of(PASTEL, k + i), 0.45); } },
    lamp: function (c) { c.cyl(0.05, 0.08, 2.5, 0xf0d890, 0, 1.25, 0, { seg: 8 }); c.ring(0.32, 0.05, 4.8, 0xf0d890, 0, 2.75, 0); c.ball(0.2, 0.2, 0.12, 0xfff6b0, 0, 2.75, 0, { glow: true }); },
    stall: function (c, i) {            // a fairy house on a cloud
      c.at(0, 0, 1.2, 0, function () { puff(c, 0xffffff, 1); }); c.cyl(0.75, 0.8, 1.4, of(PASTEL, i + 1), 0, 1.8, 0, { seg: 18 }); c.cone(1.2, 1.5, of(PASTEL, i + 3), 0, 3.2, 0, { seg: 18, k: 'scales' }); c.ball(0.14, 0.14, 0.14, 0xfff0a0, 0, 4.0, 0, { glow: true }); c.ball(0.2, 0.24, 0.1, 0xfff6c0, 0.2, 2.0, 0.76, { glow: true });
    },
    centre: function (c) {              // the wishing well
      c.cyl(1.2, 1.25, 1.0, 0xfff0f8, 0, 0.5, 0, { seg: 18, stone: true }); c.cyl(1.0, 1.0, 0.05, 0xa8e8ff, 0, 0.96, 0, { seg: 18, glow: true }); [-1.05, 1.05].forEach(function (x) { c.cyl(0.07, 0.07, 1.9, 0xf0d890, x, 1.7, 0); }); c.cone(1.7, 1.1, 0xc8a0f0, 0, 3.1, 0, { seg: 8 }); c.at(0, -1.2, 1, 0, function () { rainbow(c, 2.6); });
    },
    prop: function (c, i) { if (i % 3 === 0) puff(c, of(PASTEL, i), 0.7); else if (i % 3 === 1) c.at(0, 0, 1, 0.4, function () { rainbow(c, 1.6); }); else [0, 1, 2].forEach(function (k) { c.ball(0.12, 0.12, 0.12, 0xfff0a0, (k - 1) * 0.7, 1.0 + k % 2 * 0.6, 0, { glow: true }); }); },
    landmark: function (c) {            // the pearl castle, under its rainbow
      for (var k = 0; k < 44; k++) c.mist((hash(k) - 0.5) * 30, 0.6 + hash(k * 3) * 4.4 * (1 - Math.abs(hash(k) - 0.5) * 1.5), 1 + hash(k * 5) * 5, 2.6 + hash(k * 7) * 2.6, 0.95);
      [[-3.6, 6, 0xffb8d8], [0, 9, 0xc8a0f0], [3.6, 6, 0xa8d0ff]].forEach(function (t) { c.cyl(1.2, 1.4, t[1] + 3, 0xfffaff, t[0], 2 + t[1] / 2, 1, { seg: 20, k: 'brick' }); c.cone(1.8, 3.4, t[2], t[0], 5.2 + t[1], 1, { seg: 20, k: 'scales' }); c.ring(1.35, 0.16, 0, 0xf2cf6a, t[0], 3.5 + t[1], 1, { rx: 1.5708 }); c.plant('flag', t[2], t[0], 7.2 + t[1], 1, [2, 1.1, 1], { point: true }); c.box(0.5, 1.1, 0.1, 0xfff2b0, t[0], 4.4 + t[1] * 0.5, 2.32, { glow: true }); });
      c.at(0, -3, 1, 0, function () { rainbow(c, 13); }, 2);
    }
  };

  function planet(c, r, hex, ringHex, y) {
    c.move(0, y, 0, function (b) {               // banded, pocked, ringed and turning
      b.ball(r, r, r, hex, 0, 0, 0, { stone: true });
      [-0.62, -0.3, 0.05, 0.36, 0.66].forEach(function (h, k) { var q = Math.sqrt(1 - h * h) * r; b.cyl(q * 1.012, q * 1.012, r * (0.09 + k % 2 * 0.06), CS.shade(hex, k % 2 ? 30 : -34), 0, h * r, 0, { seg: 26, stone: true }); });
      for (var k = 0; k < 6; k++) { var a = k * 1.9, h = (hash(k) - 0.5) * 1.1, q = Math.sqrt(1 - h * h) * r; b.ball(r * 0.17, r * 0.13, r * 0.17, CS.shade(hex, -44), Math.sin(a) * q * 0.94, h * r, Math.cos(a) * q * 0.94); }
      if (ringHex) [1.45, 1.66, 1.86].forEach(function (R, k) { b.ring(r * R, r * 0.085, 0, CS.shade(ringHex, -k * 22), 0, 0, 0, { rx: 1.5708, sz: 0.25 }); });
    }, function (o, t) { o.rotation.set(0.3, t * 0.3, 0.16, 'ZXY'); });
  }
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
      c.move(0, 9, 0, function (b) {
        b.ball(6.4, 1.4, 6.4, 0x9a90d4, 0, 0, 0, { k: 'gloss' }); b.ball(5, 1.0, 5, 0x6a60a8, 0, -0.8, 0); b.ball(2.7, 2.3, 2.7, 0x9affe0, 0, 1, 0, { k: 'gloss' }); b.ring(6.2, 0.3, 0, 0xc8c0f4, 0, 0, 0, { rx: 1.5708, k: 'gloss' });
        for (var k = 0; k < 18; k++) { var a = k / 18 * 6.283; b.ball(0.32, 0.32, 0.32, of([0xff6ab0, 0xfff07a, 0x7dffd0], k), Math.sin(a) * 6.1, -0.35, Math.cos(a) * 6.1, { glow: true }); b.box(0.1, 0.05, 3, 0x5a5098, Math.sin(a) * 4.2, 0.98, Math.cos(a) * 4.2, { ry: a, rx: 0.2 }); }
      }, bob(0.4, 0.7, 0.4));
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
    swamp: ['#6a8a5a', '#a8b878', '#d8d898'], forest: ['#2c2468', '#6a50a8', '#c08ac8'], city: ['#1a1020', '#4a2838', '#a85a3a'],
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
  /* A painted cloud: forty faint smudges, heaped in the middle, trailing off
     downwind, and never the same twice. */
  function puffs(x, cx, cy, s, col) {
    var v = cx * 0.37 + cy * 0.71, was = x.globalAlpha;
    for (var i = 0; i < 40; i++) {
      var u = (hash(v + i) + hash(v + i * 2.3) - 1) * 2.1, up = hash(v + i * 1.7) * (1 - Math.abs(u) * 0.42), r = s * (0.3 + hash(v + i * 3.1) * 0.5) * (1 - Math.abs(u) * 0.28);
      x.globalAlpha = was * 0.075;
      for (var k = 1; k <= 4; k++) dot(x, cx + (u + 0.15 * Math.sin(v)) * s, cy + (0.35 - up) * s * 0.8, r * k / 4, col);
    }
    x.globalAlpha = was;
  }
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
      // the castle cake, on the hill
      var cx = W * 0.46 + u * 5.5;
      [[7, 0, 6, '#ffedc4', '#6a3416'], [5.2, 6, 5, '#f0c47a', '#e0315e'], [3.6, 11, 4.4, '#ff86b2', '#fffaf0'], [2.1, 15.4, 3.6, '#ffedc4', '#e0315e']].forEach(function (t, k) {
        rect(x, cx - u * t[0], b - u * (t[1] + t[2]), u * t[0] * 2, u * (t[2] + (k ? 0 : 3)), q(t[3]));
        rect(x, cx - u * t[0], b - u * (t[1] + t[2]), u * t[0] * 2, u * 0.9, q(t[4]));
        for (var d = 0, n = Math.round(t[0] * 1.6); d < n; d++) { var dx = cx - u * t[0] + u * t[0] * 2 * (d + 0.5) / n; dot(x, dx, b - u * (t[1] + t[2] - 1 - hash(d + k) * 0.7), u * 0.62, q(t[4])); dot(x, dx, b - u * (t[1] + t[2] + 0.4), u * 0.75, q('#ffffff')); if (d % 2) dot(x, dx, b - u * (t[1] + t[2] + 1.3), u * 0.5, q(d % 4 === 1 ? '#e02038' : '#46509c')); }
      });
      tri(x, cx, b - u * 19, u * 2.4, u * 6, q('#dc9a48')); dot(x, cx, b - u * 25, u * 0.8, q('#e02038'));
      [-1, 1].forEach(function (s) { rect(x, cx + s * u * 6.4 - u, b - u * 11, u * 2, u * 13, q('#fffaf0')); tri(x, cx + s * u * 6.4, b - u * 11, u * 1.7, u * 4.4, q('#dc9a48')); });
      rect(x, cx - u * 1.4, b - u * 3, u * 2.8, u * 5, q('#6a3416')); dot(x, cx, b - u * 3, u * 1.4, q('#6a3416'));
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
      dot(x, W * 0.72, H * 0.26, u * 8, '#fff2c4');
      for (var r = 0; r < 2; r++) for (var i = 0; i < 9; i++) { var tx = W * (i + r * 0.4) / 8.5; tri(x, tx, b + u * (4 + r * 3), u * (4.6 - r * 0.4), u * (18 - r * 5 + hash(i + r) * 4), q(['#3e3a78', '#33406a'][r])); }
      hills(x, W, H, b + u * 4, u * 2, q('#35505a'), 3);
      // Plumwing Hall
      var hx = W * 0.7, hy = b + u * 5; x.fillStyle = q('#5a4a86'); x.fillRect(hx - u * 5, hy - u * 11, u * 10, u * 11); x.fillRect(hx - u * 8, hy - u * 15, u * 4, u * 15);
      tri(x, hx, hy - u * 10.8, u * 6.4, u * 6, q('#3c2a6a')); tri(x, hx - u * 6, hy - u * 14.8, u * 3.2, u * 6.5, q('#3c2a6a'));
      [[-2.2, -7], [2.2, -7], [-6, -11]].forEach(function (w) { x.fillStyle = '#ffd66a'; x.beginPath(); x.ellipse(hx + u * w[0], hy + u * w[1], u * 0.9, u * 1.3, 0, 0, 6.28); x.fill(); });
      rect(x, 0, b + u * 8, W, H, q('#2c4646'));
      for (var k = 0; k < 6; k++) { var mx = W * (k + 0.45) / 6, gy = b + u * (11 + (k % 2) * 1.5); if (k % 3 === 2) { x.fillStyle = q('#ff9030'); x.beginPath(); x.ellipse(mx, gy - u * 1.6, u * 2.6, u * 2.1, 0, 0, 6.28); x.fill(); [-1, 1].forEach(function (s) { dot(x, mx + s * u * 0.9, gy - u * 2, u * 0.4, '#ffe88a'); }); x.strokeStyle = '#ffe88a'; x.lineWidth = u * 0.4; x.beginPath(); x.arc(mx, gy - u * 1.6, u * 1.1, 0.4, 2.7); x.stroke(); continue; } x.fillStyle = q(of(['#a49eb8', '#8a86a4'], k)); x.beginPath(); x.moveTo(mx - u * 1.9, gy); x.lineTo(mx - u * 1.9, gy - u * 3.4); x.arc(mx, gy - u * 3.4, u * 1.9, Math.PI, 0); x.lineTo(mx + u * 1.9, gy); x.fill(); }
      for (var f = 0; f < 12; f++) dot(x, W * hash(f * 7), b - u * 10 * hash(f * 3), u * 0.4, '#e8c8ff');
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
  var TURF = { farm: 0x8cc458, candy: 0xff9cc6, beach: 0xffd98c, swamp: 0x6f8a44, forest: 0x5a8478, city: 0x66525e,
    desert: 0xf0b862, ice: 0xd4ecfc, thunder: 0x767a96, fire: 0x64342e, clouds: 0xffdcf2, galaxy: 0x7450cc };

  /* What grows between everything else, as tufts: [colours, how thickly, size, cell]. */
  var GRASS = {
    farm: [[0x7cb844, 0x92cc54, 0x68a43a], 1, 0.5], swamp: [[0x7a9240, 0x8ea24c, 0x667e36], 1, 0.75], forest: [[0x4c8474, 0x5a987e, 0x7a68b0], 0.9, 0.55],
    beach: [[0xb8c468, 0xd0c878], 0.22, 0.6], desert: [[0xd8bc68, 0xc8a850], 0.14, 0.55], candy: [[0xff9ecb, 0xffc4e0, 0xc8b0ff], 0.6, 0.45], ice: [[0xe4f4fc, 0xc0dcec], 0.22, 0.45],
    thunder: [[0x8a92a0, 0xa09a80], 0.35, 0.5], clouds: [[0xffd0ee, 0xd8d0ff, 0xfff0c8], 0.5, 0.45], galaxy: [[0x5ae0b8, 0xb088ff, 0xff8ad8], 0.4, 0.5], fire: [[0x7a4a3a, 0xc0562a], 0.18, 0.5], city: [[0x7ab04a], 0.05, 0.4]
  };
  var BLOOM = { farm: [0xffffff, 0xffe04a, 0xff9ac0, 0xb88af0], forest: [0x9af0ff, 0xd8a0ff], swamp: [0xf0f0b0, 0xffb0d0], candy: [0xffffff, 0xffe04a], clouds: [0xffffff, 0xff9ad0, 0x9ad0ff], beach: [0xff9ac0], desert: [0xff6a9a], galaxy: [0xffffff, 0x7dffe8] };
  /* Scatter n tufts with at(i) saying where: [x, y, z], or nothing. */
  function meadow(c, id, n, size, at) {
    var g = GRASS[id] || GRASS.farm, fl = BLOOM[id];
    n = Math.round(n * g[1]);
    for (var i = 0; i < n; i++) {
      var p = at(i); if (!p) continue;
      var s = g[2] * size * (0.7 + hash(i * 1.9) * 0.8);
      c.plant('tuft', of(g[0], i), p[0], p[1], p[2], [s * 1.2, s, s * 1.2], { v: i, ry: i });
      if (fl && i % 5 === 0) c.plant('tuft', of(fl, i / 5), p[0], p[1] + s * 0.35, p[2], [s * 0.8, s * 0.62, s * 0.8], { v: i, cell: 'flower', ry: i });
    }
  }

  CS.scenery = {
    meadow: meadow, crown: crown, lump: rock, leafy: leafy,
    /* Turn the sails, bob the ducks: everything Bag.move() put on `root`. */
    animate: function (root, t) { var m = root.userData.movers; if (m) for (var i = 0; i < m.length; i++) m[i].f(m[i].o, t, m[i].k); },
    Bag: Bag,
    kit: function (id) { return K[id] || K.farm; },
    hash: hash,
    planet: planet, puff: puff, cocoaFall: cocoaFall, pour: pour, snack: snack,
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
