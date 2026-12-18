/* Hens, done properly.

   A hen is not a ball with a beak. She is an S: a deep breast, a long curve of
   hackle up to a small neat head, a back that sweeps up into a tail held like
   a half-open fan -- and all of it is feathers, laid in rows like tiles, each
   one a little card cut from the painted sheet in nature.js.

   The pieces are built once here and put together three ways: the everyday hen
   (CS.models.hen, for the farm and Big Bertha's flock), Big Bertha herself
   (bossmodels.js) and the Princess (story.js). Plain patterns: 0 plain,
   1 laced (each feather edged dark), 2 barred, 3 speckled.                  */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var N = CS.nature, unit = N.unit, cross = N.cross, hash = N.hash;

  function add(p, m) { p.add(m); return m; }
  function at(x, y, z) { var g = new THREE.Group(); g.position.set(x, y, z); return g; }
  function mesh(g, m) { var q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; g.userData.baked = true; return q; }
  function lin(hex) { var c = CS.linear(hex); return [c.r, c.g, c.b]; }
  function mul(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }

  /* ------------------------------------------------------------- feathers */
  /* One feather: root at b, lying along d, its face towards n. `bend` curls
     the tip towards (or, negative, away from) the face. */
  function feather(C, b, d, n, w, len, pat, c, bend, segs) {
    d = unit(d); var r = unit(cross(n, d)), f = unit(cross(d, r)), prev = null, S = segs || 1;
    for (var i = 0; i <= S; i++) {
      var t = i / S, k = (bend || 0) * t * t * len, p = [0, 1, 2].map(function (a) { return b[a] + d[a] * len * t + f[a] * k; });
      var v = 1 - t * 0.98 - 0.01, col = mul(c, 0.72 + t * 0.34);
      var ids = [-1, 1].map(function (s) { return C.vert([p[0] + r[0] * w * s, p[1] + r[1] * w * s, p[2] + r[2] * w * s], f, (pat + 0.5 + s * 0.46) / 4, v, col); });
      if (prev) C.i.push(prev[0], prev[1], ids[1], prev[0], ids[1], ids[0]);
      prev = ids;
    }
  }

  function smooth(list, u) {          // Catmull-Rom through rows of numbers
    var n = list.length - 1, f = CS.clamp(u, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i;
    var a = list[Math.max(0, i - 1)], b = list[i], c = list[i + 1], d = list[Math.min(n, i + 2)];
    return b.map(function (_, k) { return 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); });
  }
  /* A tube swept along a spine of [z, y, half-width, half-depth], and the
     feathers that tile it from the first end to the last. */
  function swept(g, spine, o) {
    function on(u, a) {
      var p = smooth(spine, u), q = smooth(spine, Math.min(1, u + 0.02)), o2 = smooth(spine, Math.max(0, u - 0.02));
      var t = unit([0, q[1] - o2[1], q[0] - o2[0]]), up = [0, t[2], -t[1]];
      return [Math.sin(a) * Math.max(0.001, p[2]), p[1] + up[1] * Math.cos(a) * Math.max(0.001, p[3]), p[0] + up[2] * Math.cos(a) * Math.max(0.001, p[3])];
    }
    function face(u, a) {
      var p = on(u, a), e = on(Math.min(1, u + 0.01), a), l = on(Math.max(0, u - 0.01), a), k = on(u, a + 0.05), j = on(u, a - 0.05);
      var du = [e[0] - l[0], e[1] - l[1], e[2] - l[2]], da = [k[0] - j[0], k[1] - j[1], k[2] - j[2]], m = unit(cross(da, du)), c = smooth(spine, u);
      if (m[0] * p[0] + m[1] * (p[1] - c[1]) + m[2] * (p[2] - c[0]) < 0) m = mul(m, -1);
      return { p: p, d: unit(du), n: m };
    }
    var A = 22, H = 20, P = [], Q = [], U = [], I = [], i, j;
    for (j = 0; j <= H; j++) for (i = 0; i <= A; i++) {
      var f = face(j / H, i / A * 6.28318); P.push(f.p[0], f.p[1], f.p[2]); Q.push(f.n[0], f.n[1], f.n[2]); U.push(i / A * 2, j / H * 3);
      if (i < A && j < H) { var q = j * (A + 1) + i; I.push(q, q + 1, q + A + 2, q, q + A + 2, q + A + 1); }
    }
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
    add(g, mesh(geo, CS.mat({ color: CS.shade(o.hex, -26), rough: 0.9, side: true })));
    var C = new N.Cards(), rows = o.rows, base = lin(o.hex), end = lin(o.hex2 == null ? o.hex : o.hex2);
    for (j = 0; j < rows; j++) {
      var u = (o.from || 0.02) + (j + 0.5) / rows * ((o.to || 0.97) - (o.from || 0.02)), s = smooth(spine, u), n = Math.max(5, Math.round(6.28 * (s[2] + s[3]) / 2 / (o.w * 1.15)));
      for (i = 0; i < n; i++) {
        var a = (i + (j % 2) * 0.5 + (hash(i + j * 7) - 0.5) * 0.3) / n * 6.28318, e = face(u, a), h = hash(i * 3.1 + j * 1.7), L = o.len * (0.85 + h * 0.35);
        var c = mul(N.mix(base, end, (o.to2 ? CS.clamp(u * o.to2, 0, 1) : u)), 0.84 + h * 0.3 + e.n[1] * 0.06);
        feather(C, [e.p[0] - e.d[0] * L * 0.3 + e.n[0] * 0.003, e.p[1] - e.d[1] * L * 0.3 + e.n[1] * 0.003, e.p[2] - e.d[2] * L * 0.3 + e.n[2] * 0.003],
          [e.d[0] + e.n[0] * (o.lift || 0.16), e.d[1] + e.n[1] * (o.lift || 0.16) - 0.06, e.d[2] + e.n[2] * (o.lift || 0.16)], e.n, o.w * (0.9 + h * 0.3), L, o.pattern, c);
      }
    }
    add(g, mesh(C.geometry(), N.plume()));
  }

  /* --------------------------------------------------------------- pieces */
  var RED = { color: 0xd8222e, rough: 0.42 }, BEAK = { color: 0xe8a838, rough: 0.35 }, SHANK = { color: 0xe0a440, rough: 0.6 }, CLAW = { color: 0xf2e4c4, rough: 0.4 };
  var INK = { color: 0x140e14, rough: 0.06 }, WHITE = { color: 0xffffff, rough: 0.08 };

  var combGeo = {};
  function comb(points, h) {
    var key = points + '|' + h;
    if (combGeo[key]) return combGeo[key];
    var s = new THREE.Shape(), L = 0.2; s.moveTo(0, 0);                      // front of the comb at x = 0, running back
    for (var i = 0; i < points; i++) {
      var x0 = i / points * L, x1 = (i + 1) / points * L, k = h * (0.62 + 0.48 * Math.sin((i + 0.8) / points * 2.7));
      s.bezierCurveTo(x0 - 0.002, k * 0.6, x0 + 0.004, k, x0 + 0.017, k);
      s.bezierCurveTo(x0 + 0.034, k, x1 - 0.004, k * 0.6, x1, i === points - 1 ? k * 0.3 : k * 0.42);
    }
    s.lineTo(L + 0.01, 0.01); s.lineTo(L * 0.9, -0.03); s.lineTo(0, -0.03);
    var g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 5 });
    g.translate(0, 0, -0.006); g.rotateY(Math.PI / 2); g.computeVertexNormals();
    return (combGeo[key] = g);
  }

  /* Head and neck on one pivot at the foot of the neck. o.eyes: 'hen' (set on
     the sides, beady), 'cross' (Bertha) or 'sweet' (the Princess). */
  function neckHead(o) {
    var g = at(0, 0, 0), plump = o.plump || 1, up = o.up || 0, hs = o.head || 1;
    swept(g, [[0.135, 0.44 + up, 0.02, 0.02], [0.13, 0.4 + up, 0.072 * hs, 0.08 * hs], [0.115, 0.3 + up * 0.8, 0.084 * plump, 0.088 * plump], [0.075, 0.17 + up * 0.4, 0.115 * plump, 0.12 * plump], [0.02, 0.04, 0.16 * plump, 0.15 * plump], [-0.03, -0.07, 0.17 * plump, 0.15 * plump]],
      { hex: o.neck, hex2: o.hex, rows: o.fine ? 17 : 12, w: o.fine ? 0.021 : 0.026, len: o.fine ? 0.1 : 0.11, pattern: o.pattern === 2 ? 2 : o.neckPattern || 0, lift: 0.1 });
    var h = add(g, at(0, 0.42 + up, 0.15)); h.scale.setScalar(hs);
    add(h, CS.ball(0.078, 0.082, 0.098, { color: o.neck, tex: 'fluff', rough: 0.92 }, 0, 0.01, 0));
    var sweet = o.eyes === 'sweet', cross_ = o.eyes === 'cross', k;
    var C = new N.Cards(), nc = lin(CS.shade(o.neck, 8));
    for (k = 0; k < 70; k++) {                                              // a close cap of tiny feathers
      var y = 0.96 - k / 70 * 1.5, a = k * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)), n = [Math.sin(a) * q, y, Math.cos(a) * q];
      if (n[2] > 0.55 && Math.abs(n[0]) < 0.62) continue;
      feather(C, [n[0] * 0.077, 0.01 + n[1] * 0.08, n[2] * 0.096], [n[0] * 0.2, -0.25 - y * 0.3, -1], n, 0.017, 0.055, 0, mul(nc, 0.86 + hash(k) * 0.3));
    }
    add(h, mesh(C.geometry(), N.plume()));
    var cb = add(h, new THREE.Mesh(comb(5, o.comb || 0.07), CS.mat(sweet ? { color: 0xe84a66, rough: 0.4 } : RED))); cb.castShadow = true;
    cb.position.set(0, 0.072, 0.085); cb.rotation.x = 0.1;                                            // the comb runs back from the beak
    // the beak: a hooked upper half, and a lower one that opens
    var beak = add(h, at(0, -0.008, 0.088)); if (sweet) beak.scale.set(0.9, 0.95, 0.72);
    add(beak, CS.ball(0.03, 0.026, 0.05, BEAK, 0, 0.002, 0.012)); add(beak, CS.cone(0.026, 0.085, BEAK, 0, -0.003, 0.058, 12)).rotation.x = 1.72;
    var jaw = add(h, at(0, -0.026, 0.085)); add(jaw, CS.cone(0.021, 0.075, { color: 0xc98a28, rough: 0.4 }, 0, -0.002, 0.034, 10)).rotation.x = 1.6;
    [-1, 1].forEach(function (s) {
      add(h, CS.ball(0.005, 0.005, 0.008, { color: 0x6a4414, rough: 0.6 }, s * 0.014, 0.012, 0.128));
      if (!sweet) {
        add(h, CS.ball(0.014, 0.042, 0.046, RED, s * 0.064, 0.014, 0.038)).rotation.z = -s * 0.1;        // bare red face
        add(h, CS.ball(0.012, 0.026, 0.019, { color: 0xf6ece0, rough: 0.6 }, s * 0.078, -0.03, -0.012));      // ear lobe
        var w = add(h, CS.ball(0.015, 0.05 * (o.wattle || 1), 0.026, RED, s * 0.023, -0.09, 0.08)); w.rotation.z = s * 0.12;
      }
      var E = add(h, new THREE.Group());
      if (cross_) { E.position.set(s * 0.052, 0.036, 0.068); E.rotation.y = s * 0.62; E.scale.setScalar(1.75); }
      else if (sweet) { E.position.set(s * 0.054, 0.02, 0.06); E.rotation.y = s * 0.66; E.scale.set(1.9, 2.1, 1.6); }
      else { E.position.set(s * 0.074, 0.028, 0.042); E.rotation.y = s * 1.15; }
      add(E, CS.ball(0.0205, 0.0205, 0.012, sweet ? WHITE : { color: cross_ ? 0xffc23a : 0xf09a28, rough: 0.1 }, 0, 0, 0));
      if (sweet) add(E, CS.ball(0.0165, 0.018, 0.01, { color: 0x7a3f1e, rough: 0.06 }, -s * 0.002, 0, 0.0055));
      add(E, CS.ball(sweet ? 0.011 : 0.0115, sweet ? 0.0125 : 0.0125, 0.008, INK, sweet ? -s * 0.002 : 0, 0, sweet ? 0.0098 : 0.0068));
      add(E, CS.ball(0.0046, 0.0046, 0.003, { color: 0xffffff, basic: true }, -0.006, 0.0075, sweet ? 0.017 : 0.0135)); add(E, CS.ball(0.0022, 0.0022, 0.002, { color: 0xffffff, basic: true }, 0.006, -0.005, sweet ? 0.017 : 0.0135));
      var lid = add(E, CS.ball(0.022, sweet ? 0.0042 : 0.0085, 0.014, { color: sweet ? 0xe88a98 : CS.shade(o.neck, -40), rough: 0.7 }, 0, sweet ? 0.0185 : 0.0165, 0.001)); lid.rotation.z = cross_ ? s * 0.42 : -s * 0.1;
      if (cross_) lid.position.y = 0.0135;
      if (sweet) {
        for (k = 0; k < 4; k++) add(E, CS.cone(0.0017, 0.02, INK, s * (0.006 + k * 0.0056), 0.0245 - k * 0.0035, 0.008 - k * 0.001, 5)).rotation.z = -s * (0.25 + k * 0.32);
        add(h, CS.ball(0.02, 0.012, 0.006, { color: 0xff8f9f, rough: 0.9 }, s * 0.072, -0.025, 0.052)).rotation.y = s * 0.95;
        add(h, CS.ball(0.009, 0.02, 0.013, { color: 0xe84a66, rough: 0.4 }, s * 0.014, -0.066, 0.092)).rotation.z = s * 0.2;
      }
    });
    return { g: g, skull: h, jaw: jaw, mouth: add(h, at(0, -0.015, 0.15)) };
  }

  function wing(o, s) {
    var g = at(0, 0, 0), C = new N.Cards(), big = o.hex3 == null ? CS.shade(o.hex, -22) : o.hex3, c = lin(o.hex), d = lin(big), k, j;
    add(g, CS.ball(0.045, 0.12, 0.2, { color: CS.shade(o.hex, -30), rough: 0.9 }, s * 0.012, -0.075, -0.12)).rotation.x = -0.12;
    for (j = 0; j < 3; j++) for (k = 0; k < 6; k++) feather(C, [s * (-0.02 + k * 0.011), 0.035 - j * 0.05, 0.078 - j * 0.004 - k * 0.006], [s * 0.05, -1, -0.12], [s * (k - 2) * 0.3, 0.2, 1], 0.024, 0.1, o.pattern, mul(c, 0.85 + hash(k + j * 5) * 0.3));
    var n = [s, 0.22, 0.1];
    for (k = 0; k < 9; k++) feather(C, [s * (0.044 - k * 0.002), -0.16 + k * 0.016, -0.12 - k * 0.006], [s * 0.03, -0.3 + k * 0.055, -1], n, 0.034, 0.36 - Math.abs(k - 3) * 0.018, o.pattern === 2 ? 2 : 0, mul(d, 0.85 + (k % 2) * 0.2), -0.1, 3);      // flight feathers
    for (j = 0; j < 7; j++) for (k = 0; k < 8; k++) {                                                                   // coverts, tiled over them
      var z = -0.21 + j * 0.052, y = -0.178 + k * 0.03 + (j % 2) * 0.014, q = Math.sqrt(Math.max(0.05, 1 - Math.pow((y + 0.075) / 0.14, 2) - Math.pow((z + 0.12) / 0.24, 2)));
      feather(C, [s * (0.022 + q * 0.042), y, z], [s * 0.12, -0.22, -1], [s, (y + 0.075) * 4, 0.1], 0.029, 0.13 - j * 0.008, o.pattern, mul(c, 0.82 + hash(k + j * 9) * 0.34));
      feather(C, [s * (0.006 - q * 0.044), y, z], [s * -0.1, -0.22, -1], [-s, (y + 0.075) * 4, 0.1], 0.03, 0.13, 0, mul(c, 0.66 + hash(k + j * 5) * 0.2));        // and the lining
    }
    add(g, mesh(C.geometry(), N.plume()));
    return g;
  }

  function tail(o) {
    var g = at(0, 0, 0), C = new N.Cards(), big = lin(o.hex3 == null ? CS.shade(o.hex, -22) : o.hex3), c = lin(o.hex), k;
    [-1, 1].forEach(function (s) {
      for (k = 0; k < 7; k++) { var e = 1.36 - k * 0.17; feather(C, [s * 0.012, 0.01 + k * -0.006, 0.02 - k * 0.004], [s * (0.07 + k * 0.05), Math.sin(e), -Math.cos(e)], [s, 0.1, -0.15], 0.046, 0.36 - Math.abs(k - 2) * 0.022, o.pattern === 2 ? 2 : 0, mul(big, 0.86 + (k % 2) * 0.24), 0.14, 3); }
      for (k = 0; k < 8; k++) { var f = 1.3 - k * 0.2; feather(C, [s * 0.034, -0.01 - k * 0.012, 0.05], [s * (0.16 + k * 0.05), Math.sin(f), -Math.cos(f)], [s, 0.3, -0.1], 0.034, 0.2, o.pattern, mul(c, 0.85 + hash(k) * 0.3), 0.1, 2); }
    });
    add(g, mesh(C.geometry(), N.plume()));
    return g;
  }

  /* One leg hung from the hip: a feathered thigh, a scaly shank, four toes. */
  function leg(o, s) {
    var g = at(0, 0, 0), C = new N.Cards(), k;
    add(g, CS.ball(0.06, 0.09, 0.07, { color: CS.shade(o.hex, -24), rough: 0.9 }, 0, -0.02, 0));
    for (k = 0; k < 22; k++) { var a = k * 2.4, y = 0.04 - k / 22 * 0.1, n = [Math.sin(a), 0.1, Math.cos(a)]; feather(C, [n[0] * 0.056, y, n[2] * 0.064], [n[0] * 0.1, -1, n[2] * 0.1 - 0.15], n, 0.022, 0.085, o.pattern, mul(lin(o.hex), 0.8 + hash(k) * 0.3)); }
    add(g, mesh(C.geometry(), N.plume()));
    add(g, CS.cyl(0.0155, 0.017, 0.2, SHANK, 0, -0.18, 0, 10));
    for (k = 0; k < 7; k++) add(g, CS.torus(0.0165, 0.0035, 0, { color: 0xc48a30, rough: 0.6 }, 0, -0.11 - k * 0.024, 0)).rotation.x = 1.45;
    [-0.5, 0, 0.5, 3.1].forEach(function (a, i) {
      var L = i === 3 ? 0.05 : i === 1 ? 0.115 : 0.098, d = add(g, new THREE.Group()); d.position.set(0, -0.272, 0.004); d.rotation.y = a + s * 0.08;
      var t = add(d, CS.cyl(0.009, 0.014, L, SHANK, 0, 0, L / 2, 8)); t.rotation.x = Math.PI / 2;
      [0.35, 0.68].forEach(function (q) { add(d, CS.ball(0.0145, 0.011, 0.012, SHANK, 0, 0, L * q)); });
      add(d, CS.cone(0.008, 0.034, CLAW, 0, -0.003, L + 0.013, 8)).rotation.x = 1.75;
    });
    return g;
  }

  var BODY = [[0.3, 0.64, 0.02, 0.02], [0.27, 0.6, 0.11, 0.1], [0.2, 0.5, 0.2, 0.18], [0.07, 0.425, 0.258, 0.228], [-0.1, 0.43, 0.268, 0.23], [-0.25, 0.5, 0.215, 0.185], [-0.37, 0.59, 0.135, 0.125], [-0.45, 0.67, 0.05, 0.05]];

  /* A hen about one unit tall, facing +z, standing at the origin. */
  CS.models.hen = function (o) {
    o = o || {};
    o.hex = o.hex == null ? 0xc8743a : o.hex; o.pattern = o.pattern || 0;
    o.neck = o.neck == null ? CS.shade(o.hex, 16) : o.neck;
    var g = new THREE.Group(), P = {}, body = P.body = add(g, at(0, 0, 0));
    swept(body, BODY, { hex: CS.shade(o.hex, 6), hex2: CS.shade(o.hex, -8), rows: o.fine ? 24 : 16, w: o.fine ? 0.029 : 0.037, len: o.fine ? 0.1 : 0.125, pattern: o.pattern, from: 0.15 });
    var h = neckHead(o);
    P.head = add(body, h.g); P.head.position.set(0, 0.56, 0.17); P.skull = h.skull; P.jaw = h.jaw; P.mouth = h.mouth;
    P.tail = add(body, tail(o)); P.tail.position.set(0, 0.6, -0.36);
    ['wingL', 'wingR'].forEach(function (id, i) { var s = i ? 1 : -1; P[id] = add(body, wing(o, s)); P[id].position.set(s * 0.232, 0.565, 0.115); P[id].rotation.y = s * 0.1; });
    if (!o.noLegs) ['legL', 'legR'].forEach(function (id, i) { var s = i ? 1 : -1; P[id] = add(g, leg(o, s)); P[id].position.set(s * 0.1, 0.285, -0.03); });
    CS.bake(g);
    var mode = 0;
    return { group: g, parts: P,
      /* 'peck' at the ground, 'walk' with that nodding strut, or 'flap'. */
      act: function (what, t, dt) {
        mode += ((what === 'walk' ? 1 : 0) - mode) * Math.min(1, (dt || 0.016) * 6);
        var c = (t * 0.32) % 1, down = what === 'peck' && c < 0.55 ? Math.sin(Math.min(1, c / 0.1) * 1.57) * (c > 0.45 ? (0.55 - c) * 10 : 1) * (0.82 + 0.18 * Math.cos(t * 17)) : 0;
        var st = Math.sin(t * 9), flap = what === 'flap' ? 1 : 0;
        P.head.rotation.x = down * 1.75 + Math.sin(t * 18) * 0.09 * mode; P.head.rotation.y = down ? 0 : Math.sin(t * 0.9) * 0.5 * Math.round(Math.abs(Math.sin(t * 0.43))) * (1 - mode);
        P.body.rotation.x = down * 0.34; P.body.position.y = down * -0.05 + Math.abs(st) * 0.012 * mode; P.body.rotation.z = st * 0.05 * mode;
        P.tail.rotation.x = Math.sin(t * 2.1) * 0.05 - down * 0.2;
        if (P.legL) { P.legL.rotation.x = st * 0.55 * mode; P.legR.rotation.x = -st * 0.55 * mode; }
        P.wingL.rotation.z = -flap * (0.9 + Math.sin(t * 26) * 0.6); P.wingR.rotation.z = -P.wingL.rotation.z;
      } };
  };
  /* Lay feathers over a ball, in rows from a0 to a1 down from the crown.
     skip(round, down) leaves a gap, for a face or an apron; round is 0 at
     the front. */
  function coat(g, c, r, hex, o) {
    var C = new N.Cards(), base = lin(hex), rows = o.rows;
    for (var j = 0; j < rows; j++) {
      var th = o.a0 + (j + 0.5) / rows * (o.a1 - o.a0), n = Math.max(4, Math.round(6.28 * Math.sin(th) * (r[0] + r[2]) / 2 / (o.w * 1.25)));
      for (var i = 0; i < n; i++) {
        var k = hash(i * 3.7 + j * 1.9), a = (i + (j % 2) * 0.5 + (k - 0.5) * 0.35) / n * 6.28318 - 3.14159, t = th + (hash(i + j * 11) - 0.5) * 0.08;
        if (o.skip && o.skip(a, t)) continue;
        var s = Math.sin(t), y = Math.cos(t), x = Math.sin(a) * s, z = Math.cos(a) * s, m = unit([x / r[0], y / r[1], z / r[2]]), d = unit([Math.sin(a) * y * r[0], -s * r[1], Math.cos(a) * y * r[2]]), L = o.len * (0.85 + k * 0.35), f = o.lift || 0.16;
        feather(C, [c[0] + x * r[0] - d[0] * L * 0.35, c[1] + y * r[1] - d[1] * L * 0.35, c[2] + z * r[2] - d[2] * L * 0.35], [d[0] + m[0] * f, d[1] + m[1] * f, d[2] + m[2] * f], m, o.w * (0.9 + k * 0.25), L, 0, mul(base, 0.86 + k * 0.26 + m[1] * 0.05));
      }
    }
    add(g, mesh(C.geometry(), N.plume()));
  }
  /* Sandy's own feathers, laid over the model in models.js: a yellow coat
     that stops at the apron and the face, real wings, and a proper tail. */
  function dress(P) {
    var gold = 0xffc935, pale = 0xffe07a, C, k;
    coat(P.body, [0, 0.4, 0], [0.475, 0.445, 0.435], gold, { rows: 9, a0: 0.75, a1: 2.85, w: 0.058, len: 0.15,
      skip: function (a, t) { a = Math.abs(a); return t > 1.32 && t < 2.42 ? a < 1.02 : t <= 1.32 && a < 0.62; } });
    coat(P.head, [0, 0.2, 0], [0.405, 0.355, 0.375], gold, { rows: 7, a0: 0.75, a1: 2.5, w: 0.05, len: 0.12,
      skip: function (a, t) { return Math.abs(a) < (t > 1.95 ? 0.75 : 0.98); } });
    [[P.wingL, -1], [P.wingR, 1]].forEach(function (w) {
      var s = w[1]; C = new N.Cards();
      for (k = 0; k < 7; k++) feather(C, [s * (0.07 + k * 0.004), -0.2, 0.13 - k * 0.04], [s * 0.3, -1, -0.1 - k * 0.07], [s, 0.3, 0], 0.036, 0.27 - Math.abs(k - 3) * 0.015, 0, mul(lin(k % 2 ? pale : gold), 0.95), 0.1, 3);
      add(w[0], mesh(C.geometry(), N.plume()));
      coat(w[0], [s * 0.04, -0.14, 0.02], [0.112, 0.21, 0.18], gold, { rows: 5, a0: 0.3, a1: 2.3, w: 0.042, len: 0.12 });
    });
    C = new N.Cards();
    for (k = 0; k < 9; k++) { var q = (k - 4) * 0.2; feather(C, [Math.sin(q) * 0.03, 0.0, 0], [Math.sin(q) * 0.75, 1, -0.75 + Math.abs(q) * 0.3], [Math.sin(q) * 0.4, 0.5, 1], 0.05, 0.36 - Math.abs(k - 4) * 0.02, 0, lin(k % 2 ? pale : gold), -0.2, 3); }
    add(P.tail, mesh(C.geometry(), N.plume()));
  }

  CS.plumage = { coat: coat, dress: dress, feather: feather, neckHead: neckHead, wing: wing, tail: tail, leg: leg, swept: swept, lin: lin, mul: mul, mesh: mesh, add: add, at: at };
})(window.CS);
