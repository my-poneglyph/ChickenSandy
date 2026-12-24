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
  /* Down: fine plush, for the softest birds. The shape is drawn a dozen
     times over, each a hair further out than the last and showing only the
     strands long enough to reach it, so it has a soft fuzzy edge and not one
     feather outline. `reach(p, n)` says how long, and which way it lies. */
  var DOWN = {}, STRANDS = null;
  function strands() {
    if (STRANDS) return STRANDS;
    var c = document.createElement('canvas'), x = c.getContext('2d'), k; c.width = c.height = 256;
    x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
    for (k = 0; k < 3600; k++) {
      var u = hash(k) * 256, v = hash(k + 0.37) * 256, r = 2.2 + hash(k * 1.7) * 2.2, l = Math.round(110 + 145 * hash(k * 2.3));
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
        var X = u + a * 256, Y = v + b * 256; if (X < -6 || X > 262 || Y < -6 || Y > 262) continue;
        var g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, 'rgba(' + l + ',' + l + ',' + l + ',1)'); g.addColorStop(1, 'rgba(' + l + ',' + l + ',' + l + ',0)');
        x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill();
      }
    }
    STRANDS = new THREE.CanvasTexture(c); STRANDS.wrapS = STRANDS.wrapT = THREE.RepeatWrapping;
    return STRANDS;
  }
  function downMat(hex) {
    if (DOWN[hex]) return DOWN[hex];
    var m = DOWN[hex] = new THREE.MeshStandardMaterial({ color: CS.linear(hex), roughness: 1, envMapIntensity: 0.4 });
    m.onBeforeCompile = function (s) {
      s.uniforms.strands = { value: strands() };
      s.vertexShader = 'attribute vec3 tuft;\nvarying vec3 vTuft;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTuft = tuft;');
      s.fragmentShader = 'uniform sampler2D strands;\nvarying vec3 vTuft;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (vTuft.z > 0.01 && texture2D(strands, vTuft.xy).g < vTuft.z * 0.9 + 0.08) discard;\ndiffuseColor.rgb *= 0.88 + 0.16 * vTuft.z;');
    };
    return m;
  }
  function down(geo, hex, density, reach, layers) {
    var S = layers || (CS.platform && CS.platform.mobile ? 6 : 13), p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv, ix = geo.index, P = [], Q = [], T = [], I = [];
    for (var s = 0; s <= S; s++) {
      var t = s / S, at0 = s * p.count;
      for (var i = 0; i < p.count; i++) {
        var a = [p.getX(i), p.getY(i), p.getZ(i)], b = [n.getX(i), n.getY(i), n.getZ(i)], r = reach(a, b);
        P.push(a[0] + (b[0] * t + r[1][0] * t * t) * r[0], a[1] + (b[1] * t + r[1][1] * t * t) * r[0], a[2] + (b[2] * t + r[1][2] * t * t) * r[0]);
        Q.push(b[0], b[1], b[2]); T.push(u.getX(i) * density[0], u.getY(i) * density[1], t);
      }
      for (i = 0; i < ix.count; i++) I.push(ix.getX(i) + at0);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('tuft', new THREE.Float32BufferAttribute(T, 3)); g.setIndex(I);
    g.userData.baked = true;
    var m = new THREE.Mesh(g, downMat(hex)); m.userData.noBake = true;
    return m;
  }
  /* The same, for a crowd: `name` is the shape, kept and shared. */
  var COATS = {};
  function coated(name, make, hex, density, len) {
    var low = CS.platform && CS.platform.mobile, g = COATS[name];
    if (!g) {
      g = make();
      if (!low) { g = down(g, hex, density, function (p, n) { return [len, [0, -0.7, 0]]; }, 7).geometry; g.userData.baked = false; }
      COATS[name] = g;
    }
    var m = new THREE.Mesh(g, low ? CS.mat({ color: hex, tex: 'fluff', rough: 0.95 }) : downMat(hex));
    if (!low) m.userData.noBake = true;
    return m;
  }
  /* A smooth shape through a run of rings [z, y, rx, rz], top to bottom. */
  function loft(rings) {
    var A = 40, H = 20, P = [], U = [], I = [], R = rings.map(function (q) { return new THREE.Vector4(q[0], q[1], q[2], q[3]); });
    function cr(a, b, c, d, t) { return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
    for (var j = 0; j <= H; j++) {
      var f = Math.min(R.length - 1.0001, j / H * (R.length - 1)), k = Math.floor(f), t = f - k, q = ['x', 'y', 'z', 'w'].map(function (e) { return cr(R[Math.max(0, k - 1)][e], R[k][e], R[k + 1][e], R[Math.min(R.length - 1, k + 2)][e], t); });
      for (var i = 0; i <= A; i++) { var a = i / A * 6.28318 + 3.14159; P.push(Math.sin(a) * q[2], q[1], q[0] + Math.cos(a) * q[3]); U.push(i / A, 1 - j / H); if (i < A && j < H) { var o = j * (A + 1) + i; I.push(o, o + A + 1, o + 1, o + 1, o + A + 1, o + A + 2); } }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    return g;
  }

  /* A blush that fades out to nothing at its edge. */
  var ROSY;
  function rosy() {
    if (ROSY) return ROSY;
    var c = document.createElement('canvas'), x = (c.width = c.height = 128, c.getContext('2d')), g = x.createRadialGradient(64, 64, 0, 64, 64, 63);
    g.addColorStop(0, 'rgba(255,132,142,.85)'); g.addColorStop(0.5, 'rgba(255,140,148,.55)'); g.addColorStop(1, 'rgba(255,150,156,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    ROSY = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, envMapIntensity: 0.3 });
    return ROSY;
  }

  /* The Princess's face. Everything on it is round: a wide soft head with
     full cheeks, big dark eyes that rest half smiling, a small beak, and a
     low comb of soft lobes. No whites to the eyes and no points anywhere:
     those are what make a hen look startled or cross. */
  function sweetFace(g, h, o) {
    var R = [0.102, 0.098, 0.1], eyes = [], CORAL = { color: 0xf2909a, rough: 0.7 }, LASH = { color: 0x5a3626, rough: 0.8 }, k;
    // one soft shape, with the cheeks swelling out of it
    function skin(n, out) {
      var d = Math.pow(Math.abs(n[0]) - 0.62, 2) + Math.pow(n[1] + 0.36, 2) + Math.pow(n[2] - 0.7, 2), q = (1 + 0.13 * Math.exp(-d * 5)) * out;
      return [n[0] * R[0] * q, 0.01 + n[1] * R[1] * q, n[2] * R[2] * q];
    }
    function on(a, y, out) { var q = Math.sqrt(1 - y * y); return skin([Math.sin(a) * q, y, Math.cos(a) * q], out); }
    var ball = new THREE.SphereGeometry(1, 44, 32), bp = ball.attributes.position;
    for (k = 0; k < bp.count; k++) { var b = skin([bp.getX(k), bp.getY(k), bp.getZ(k)], 0.97); bp.setXYZ(k, b[0], b[1], b[2]); }
    ball.computeVertexNormals();
    add(h, down(ball, o.neck, [9, 4.5], function (p, n) {                    // short about the face, deeper behind
      var f = CS.clamp((n[2] + 0.35) * 1.1, 0, 1);
      return [0.016 - 0.0075 * f - 0.004 * CS.clamp(-n[1] * 2, 0, 1) * f, [n[0] * 0.3, -0.35, -0.5]];
    }));
    [[0.012, 0.0135], [-0.012, 0.0165], [-0.038, 0.015], [-0.06, 0.0115]].forEach(function (b) {
      add(h, CS.ball(0.0095, b[1] * 1.15, b[1], CORAL, 0, 0.01 + R[1] * Math.sqrt(1 - Math.pow(b[0] / R[2], 2)) + b[1] * 0.45, b[0]));
    });
    var BILL = { color: 0xf6b25e, rough: 0.55 }, beak = add(h, at(0, -0.012, 0.102)), jaw = add(h, at(0, -0.0172, 0.1));
    // a real little bill: broad where it meets the face, curving down to a soft tip
    function bill(w, tall, long, droop, up) {
      var q = new THREE.SphereGeometry(1, 28, 20), a = q.attributes.position;
      for (var i = 0; i < a.count; i++) {
        var x = a.getX(i), y = a.getY(i), z = a.getZ(i), t = (z + 1) / 2, n = 1 - 0.62 * t * t;
        a.setXYZ(i, x * w * n, y * tall * (y * up < 0 ? 0.22 : 1) * n - droop * t * t, z * long);
      }
      q.computeVertexNormals(); return q;
    }
    add(beak, mesh(bill(0.0165, 0.0125, 0.0235, 0.0085, 1), CS.mat(BILL)));
    add(jaw, mesh(bill(0.0115, 0.0068, 0.0165, 0.002, -1), CS.mat({ color: 0xe89a4c, rough: 0.6 })));
    [-1, 1].forEach(function (s) {
      var p = on(s * 0.43, 0.02, 1.03), H = add(h, at(p[0], p[1], p[2])), E = add(H, at(0, 0, 0)), Z = add(H, at(0, 0, 0)); H.rotation.y = s * 0.46; H.scale.setScalar(1.16);
      add(E, CS.ball(0.0165, 0.02, 0.0075, { color: 0x3a2018, rough: 0.12 }, 0, 0, 0));
      add(E, CS.ball(0.0115, 0.0085, 0.004, { color: 0x8a5232, rough: 0.2 }, 0, -0.0095, 0.0042));            // light pooling low in the eye
      add(E, CS.ball(0.0052, 0.0058, 0.002, { color: 0xffffff, basic: true }, -0.005, 0.0075, 0.0075));
      add(E, CS.ball(0.0024, 0.0024, 0.0015, { color: 0xffffff, basic: true }, 0.006, -0.006, 0.0075));
      var lid = add(E, new THREE.Mesh(new THREE.TorusGeometry(0.0182, 0.0017, 6, 18, 2.5), CS.mat(LASH)));     // one soft lash line
      lid.position.set(0, 0.0025, 0.003); lid.rotation.z = 0.32; lid.scale.y = 1.06;
      for (k = 0; k < 3; k++) { var t = 0.28 + k * 0.3, l = add(E, CS.ball(0.0055, 0.0013, 0.0013, LASH, s * Math.cos(t) * 0.0222, 0.0025 + Math.sin(t) * 0.0232, 0.003)); l.rotation.z = s * (t + 0.12); }
      // and the same eye shut: a lash line resting downward, for batting
      var rest = add(Z, new THREE.Mesh(new THREE.TorusGeometry(0.0172, 0.0018, 6, 18, 2.3), CS.mat(LASH))); rest.position.set(0, 0.009, 0.0045); rest.rotation.z = 3.56; rest.scale.y = 0.72;
      for (k = 0; k < 4; k++) { var zt = -0.45 - k * 0.36, zl = add(Z, CS.ball(0.006, 0.0013, 0.0013, LASH, s * Math.cos(zt) * 0.0215, 0.009 + Math.sin(zt) * 0.0168, 0.0055)); zl.rotation.z = s * (zt - 0.05); }
      Z.visible = false; eyes.push({ open: E, shut: Z });
      // the blush is laid on the cheek itself, following every curve of it
      var bg = new THREE.PlaneGeometry(1, 1, 14, 12), ba = bg.attributes.position;
      for (k = 0; k < ba.count; k++) { var bl = on(s * 0.72 + ba.getX(k) * 0.62, -0.3 + ba.getY(k) * 0.42, 1.062); ba.setXYZ(k, bl[0], bl[1], bl[2]); }
      bg.computeVertexNormals(); var B = add(h, mesh(bg, rosy())); B.castShadow = false; B.renderOrder = 2;
    });
    return { g: g, skull: h, jaw: jaw, mouth: add(h, at(0, -0.015, 0.14)), eyes: eyes,
      /* How far her lids are down: 0 wide awake, 1 shut. */
      lids: function (v) { eyes.forEach(function (e) { e.shut.visible = v > 0.8; e.open.visible = !e.shut.visible; e.open.scale.y = 1 - v * 0.85; e.open.position.y = v * -0.004; }); } };
  }

  function neckHead(o) {
    var g = at(0, 0, 0), plump = o.plump || 1, up = o.up || 0, hs = o.head || 1;
    var sweet = o.eyes === 'sweet';
    if (sweet) add(g, down(loft([[0.09, 0.2, 0.085, 0.085], [0.084, 0.1, 0.098, 0.094], [0.074, 0.03, 0.118, 0.112], [0.062, -0.035, 0.16, 0.145], [0.055, -0.11, 0.176, 0.156]]), o.neck, [12, 4], function (p, n) { return [0.02, [n[0] * 0.2, -0.8, 0]]; }));        // a slip of a neck, then soft shoulders
    else swept(g, [[0.135, 0.44 + up, 0.02, 0.02], [0.13, 0.4 + up, 0.072 * hs, 0.08 * hs], [0.115, 0.3 + up * 0.8, 0.084 * plump, 0.088 * plump], [0.075, 0.17 + up * 0.4, 0.115 * plump, 0.12 * plump], [0.02, 0.04, 0.16 * plump, 0.15 * plump], [-0.03, -0.07, 0.17 * plump, 0.15 * plump]],
      { hex: o.neck, hex2: o.hex, rows: o.fine ? 17 : 12, w: o.fine ? 0.021 : 0.026, len: o.fine ? 0.1 : 0.11, pattern: o.pattern === 2 ? 2 : o.neckPattern || 0, lift: 0.1 });
    var h = add(g, at(0, 0.42 + up, sweet ? 0.098 : 0.15)); h.scale.setScalar(hs);
    if (sweet) return sweetFace(g, h, o);
    add(h, CS.ball(0.078, 0.082, 0.098, { color: o.neck, tex: 'fluff', rough: 0.92 }, 0, 0.01, 0));
    var cross_ = o.eyes === 'cross', k;
    var C = new N.Cards(), nc = lin(CS.shade(o.neck, 8));
    for (k = 0; k < 70; k++) {                                              // a close cap of tiny feathers
      var y = 0.96 - k / 70 * 1.5, a = k * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)), n = [Math.sin(a) * q, y, Math.cos(a) * q];
      if (n[2] > 0.55 && Math.abs(n[0]) < 0.62) continue;
      feather(C, [n[0] * 0.077, 0.01 + n[1] * 0.08, n[2] * 0.096], [n[0] * 0.2, -0.25 - y * 0.3, -1], n, 0.017, 0.055, 0, mul(nc, 0.86 + hash(k) * 0.3));
    }
    add(h, mesh(C.geometry(), N.plume()));
    var cb = add(h, new THREE.Mesh(comb(5, o.comb || 0.07), CS.mat(RED))); cb.castShadow = true;
    cb.position.set(0, 0.072, 0.085); cb.rotation.x = 0.1;                                            // the comb runs back from the beak
    // the beak: a hooked upper half, and a lower one that opens
    var beak = add(h, at(0, -0.008, 0.088));
    add(beak, CS.ball(0.03, 0.026, 0.05, BEAK, 0, 0.002, 0.012)); add(beak, CS.cone(0.026, 0.085, BEAK, 0, -0.003, 0.058, 12)).rotation.x = 1.72;
    var jaw = add(h, at(0, -0.026, 0.085)); add(jaw, CS.cone(0.021, 0.075, { color: 0xc98a28, rough: 0.4 }, 0, -0.002, 0.034, 10)).rotation.x = 1.6;
    [-1, 1].forEach(function (s) {
      add(h, CS.ball(0.005, 0.005, 0.008, { color: 0x6a4414, rough: 0.6 }, s * 0.014, 0.012, 0.128));
      add(h, CS.ball(0.014, 0.042, 0.046, RED, s * 0.064, 0.014, 0.038)).rotation.z = -s * 0.1;        // bare red face
      add(h, CS.ball(0.012, 0.026, 0.019, { color: 0xf6ece0, rough: 0.6 }, s * 0.078, -0.03, -0.012));      // ear lobe
      var w = add(h, CS.ball(0.015, 0.05 * (o.wattle || 1), 0.026, RED, s * 0.023, -0.09, 0.08)); w.rotation.z = s * 0.12;
      var E = add(h, new THREE.Group());
      if (cross_) { E.position.set(s * 0.052, 0.036, 0.068); E.rotation.y = s * 0.62; E.scale.setScalar(1.75); }
      else { E.position.set(s * 0.074, 0.028, 0.042); E.rotation.y = s * 1.15; }
      add(E, CS.ball(0.0205, 0.0205, 0.012, { color: cross_ ? 0xffc23a : 0xf09a28, rough: 0.1 }, 0, 0, 0));
      add(E, CS.ball(0.0115, 0.0125, 0.008, INK, 0, 0, 0.0068));
      add(E, CS.ball(0.0046, 0.0046, 0.003, { color: 0xffffff, basic: true }, -0.006, 0.0075, 0.0135)); add(E, CS.ball(0.0022, 0.0022, 0.002, { color: 0xffffff, basic: true }, 0.006, -0.005, 0.0135));
      var lid = add(E, CS.ball(0.022, 0.0085, 0.014, { color: CS.shade(o.neck, -40), rough: 0.7 }, 0, 0.0165, 0.001)); lid.rotation.z = cross_ ? s * 0.42 : -s * 0.1;
      if (cross_) lid.position.y = 0.0135;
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
      feather(C, [s * (0.006 - q * 0.044), y, z], [s * -0.1, -0.22, -1], [-s, (y + 0.075) * 4, 0.1], 0.03, 0.13, 0, mul(c, (o.fine ? 0.86 : 0.66) + hash(k + j * 5) * 0.2));        // and the lining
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
  /* Biscuit's own down, laid over the model in models.js: a yellow coat that
     stops at the apron and the face, soft wings, and a proper tail. */
  function dress(P) {
    var gold = 0xffc935, pale = 0xffe07a, C, k;
    // down, shaved to nothing where the apron and the face go
    function fluff(g, y, r, skip, len) {
      var b = new THREE.SphereGeometry(1, 44, 30); b.scale(r[0], r[1], r[2]);
      var m = down(b, gold, [9, 4.5], function (p, n) {
        var d = unit([p[0] / r[0], p[1] / r[1], p[2] / r[2]]), k = skip(Math.abs(Math.atan2(d[0], d[2])), Math.acos(d[1]));
        return [0.001 + len * CS.clamp(k * 5, 0, 1), [n[0] * 0.2, -0.75, -0.1]];
      }, CS.platform && CS.platform.mobile ? 5 : 10);
      m.position.y = y; add(g, m);
    }
    fluff(P.body, 0.4, [0.468, 0.438, 0.428], function (a, t) { return t > 1.32 && t < 2.42 ? a - 1.0 : t <= 1.32 ? a - 0.62 : t - 2.42; }, 0.05);
    fluff(P.head, 0.2, [0.401, 0.351, 0.371], function (a, t) { return a - (t > 1.95 ? 0.7 : 0.9); }, 0.042);
    [[P.wingL, -1], [P.wingR, 1]].forEach(function (w) { var g = add(w[0], at(w[1] * 0.04, 0.0, 0.02)); g.scale.set(1.35, 1.0, 1.3); softWing(g, w[1], gold, pale); });
    C = new N.Cards();
    for (k = 0; k < 9; k++) { var q = (k - 4) * 0.2; feather(C, [Math.sin(q) * 0.03, 0.0, 0], [Math.sin(q) * 0.75, 1, -0.75 + Math.abs(q) * 0.3], [Math.sin(q) * 0.4, 0.5, 1], 0.05, 0.36 - Math.abs(k - 4) * 0.02, 0, lin(k % 2 ? pale : gold), -0.2, 3); }
    add(P.tail, mesh(C.geometry(), N.plume()));
  }

  /* A soft folded wing for someone in a gown: plump, and feathered all round. */
  function softWing(g, s, hex, tip) {
    var C = new N.Cards(), k;
    var b = new THREE.SphereGeometry(1, 28, 22), p = b.attributes.position;
    for (k = 0; k < p.count; k++) { var y = p.getY(k), f = 1 - 0.25 * Math.max(0, -y); p.setXYZ(k, p.getX(k) * 0.08 * f, y * 0.2 - 0.14, p.getZ(k) * 0.135 * f); }
    b.computeVertexNormals();
    add(g, down(b, hex, [6, 3], function (q, n) { return [0.024, [0, -0.9, -0.2]]; }));
    for (k = 0; k < 7; k++) feather(C, [s * (0.05 - k * 0.004), -0.22, 0.08 - k * 0.03], [s * 0.1, -1, -0.15 - k * 0.06], [s, 0.2, 0], 0.036, 0.22 - Math.abs(k - 3) * 0.016, 0, lin(tip), 0.06, 3);
    add(g, mesh(C.geometry(), N.plume()));
  }

  /* Put an elbow in something that hangs straight down: from `A0` below the
     shoulder it curves smoothly inward, toward the middle of the body. */
  var A0 = 0.15, A1 = 0.4, BEND = 1.0;
  function elbow(s, x, y) {
    var d = -y, n = 24, px = 0, py = 0, th = 0;
    if (d <= A0) return [x, y, 0];
    for (var i = 0; i < n; i++) { var q = A0 + (d - A0) * (i + 0.5) / n; th = BEND * CS.clamp((q - A0) / (A1 - A0), 0, 1); px += Math.sin(th); py += Math.cos(th); }
    th = BEND * CS.clamp((d - A0) / (A1 - A0), 0, 1);
    return [-s * px * (d - A0) / n + x * Math.cos(th), -A0 - py * (d - A0) / n - s * x * Math.sin(th), -s * th];
  }
  function bentGeo(geo, s) {
    var p = geo.attributes.position;
    for (var i = 0; i < p.count; i++) { var q = elbow(s, p.getX(i), p.getY(i)); p.setX(i, q[0]); p.setY(i, q[1]); }
    geo.computeVertexNormals(); return geo;
  }
  function bentPart(m, s) { var q = elbow(s, m.position.x, m.position.y); m.position.x = q[0]; m.position.y = q[1]; m.rotation.order = 'ZYX'; m.rotation.z += q[2]; return m; }

  /* A whole arm: plump at the shoulder, bent at the elbow, slim at the wrist,
     and ending in a small wing-hand with three feather fingers and a thumb. */
  function softArm(g, s, hex, tip) {
    var F = { color: tip, tex: 'fluff', rough: 0.92 };
    add(g, down(bentGeo(loft([[0, 0.02, 0.07, 0.07], [0, -0.12, 0.074, 0.072], [0.004, -0.26, 0.064, 0.062], [0.01, -0.38, 0.054, 0.052], [0.014, -0.48, 0.062, 0.052], [0.014, -0.55, 0.048, 0.04], [0.014, -0.58, 0.01, 0.01]]), s), hex, [7, 7], function () { return [0.016, [-s * 0.4, -0.7, 0]]; }));
    [-1, 0, 1].forEach(function (k) { add(g, CS.ball(0.025, 0.066 - Math.abs(k) * 0.009, 0.024, F, k * 0.034, -0.592 + Math.abs(k) * 0.016, 0.016)).rotation.z = k * 0.2; bentPart(g.children[g.children.length - 1], s); });
    add(g, CS.ball(0.021, 0.046, 0.021, F, s * 0.02, -0.5, 0.06)).rotation.z = s * 0.2; bentPart(g.children[g.children.length - 1], s);
  }

  CS.plumage = { softArm: softArm, bentGeo: bentGeo, bentPart: bentPart, loft: loft, down: down, coated: coated, softWing: softWing, coat: coat, dress: dress, feather: feather, neckHead: neckHead, wing: wing, tail: tail, leg: leg, swept: swept, lin: lin, mul: mul, mesh: mesh, add: add, at: at };
})(window.CS);
