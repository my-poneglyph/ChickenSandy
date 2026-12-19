/* The map of Biscuit's journey.

   One long country, drawn by the main renderer in place of the kitchen. It is
   a single sculpted landscape: farmland runs into sugar fields, marsh into
   forest, dunes into snow, snow into storm and fire, with no edges between
   them but the ones weather makes. Two places are out of walking distance and
   are reached by boat and by rainbow, and the last one is reached by rocket.
   The trees, lamps and landmarks are the same ones that stand outside the
   shop in each place (see scenery.js), and there are five plates in each.
   Biscuit waddles from plate to plate. A plate opens when the one before it has
   been cooked, and country you have not reached yet is under a bank of fog,
   which blows away the first time the way to it opens.

   Positions are measured in "steps": plate 1 is at u = 1, plate 60 at
   u = 60, and curve(u) says where in the world any u is, so walking is just
   sliding u along and never has to think about hills, piers or rockets.

   At the far end, in a bubble among the stars, is the reason for all this. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var R = 9.2;                                  // how far from its middle a place's plates and planting reach
  var N, hash;
  /* Where each place is, how high it stands, how hilly it is, how you get
     there from the one before, and what its ponds hold. */
  var LAY = {
    farm: { x: -25, z: 5, y: 0.1, hill: 1.1, pool: 0x5fa8c8 },
    candy: { x: -2, z: 9, y: 0.2, hill: 1.3, pool: 0x7a4020 },
    beach: { x: 27, z: 3, y: -0.1, hill: 0.8, by: 'boat', r: 10 },
    swamp: { x: 24, z: -24, y: -0.25, hill: 0.4, by: 'boat', pool: 0x5a7a3a, pools: 3 },
    forest: { x: 0, z: -19, y: 0.6, hill: 1.7, pool: 0x7ad0e8 },
    city: { x: -25, z: -25, y: 0.5, hill: 3.0 },
    desert: { x: -31, z: -50, y: 0.5, hill: 1.9, pool: 0x4ab8b0 },
    ice: { x: -6, z: -45, y: 1.1, hill: 3.2, pool: 0xb8e4f8 },
    thunder: { x: 19, z: -50, y: 2.8, hill: 4.2 },
    fire: { x: 27, z: -75, y: 1.5, hill: 3.2, pool: 'lava', pools: 3 },
    clouds: { x: 0, z: -79, y: 8, by: 'rainbow', sky: true },
    galaxy: { x: -22, z: -104, y: 17, by: 'rocket', sky: true }
  };
  var SEA = -1;
  var scene, cam, hemi, sun, sea, chef, shadow, princess, bubble, pin, boat, rocket, nebula, trail;
  var isles = [], plates = [], built = false, act = null;
  var u = 1, goal = 1, yaw = 0, walkT = 0, idle = 0, t = 0;
  var zoom = 0, zoomK = 0, reveal = null, look = null, fresh = true;
  var bg = new THREE.Color(), seaC = new THREE.Color(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), focus = new THREE.Vector3();

  function ease(k) { return k * k * (3 - 2 * k); }
  function smooth(a, b, v) { return ease(CS.clamp((v - a) / (b - a), 0, 1)); }
  function turn(want, rate) {
    yaw += (((want - yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, rate);
  }

  /* -------------------------------------------------------------- layout */
  var road = [], ponds = [];
  function lay() {
    CS.WORLDS.forEach(function (w, i) {
      var L = LAY[w.id];
      isles.push({ i: i, w: w, x: L.x, z: L.z, y: L.y, L: L, sky: !!L.sky, by: L.by, r: L.r || 11.5, ponds: [] });
    });
    isles.forEach(function (s, i) {
      var p = isles[i - 1], n = isles[i + 1], r = R * 0.74;
      var ax = p ? p.x - s.x : -1, az = p ? p.z - s.z : 0.5, bx = n ? n.x - s.x : 0.2, bz = n ? n.z - s.z : -1;
      var al = Math.hypot(ax, az), bl = Math.hypot(bx, bz);
      s.a = [ax / al * r, az / al * r];
      s.b = [bx / bl * r, bz / bl * r];
      // the way through bends toward the camera, leaving room behind for the landmark
      var mx = -(s.a[0] + s.b[0]) * 0.55, mz = -(s.a[1] + s.b[1]) * 0.55 + 6;
      var ml = Math.hypot(mx, mz), mr = Math.min(ml, R * 0.95);
      s.c = [mx / ml * mr, mz / ml * mr];
      s.pts = [];
      for (var k = 0; k <= 26; k++) s.pts.push(bez(s, k / 26));
      // the landmark goes wherever the path is not, and as far back as it can
      var best = null;
      for (k = 0; k < 24; k++) {
        var a = k / 24 * 6.283, x = Math.sin(a) * 4.6, z = Math.cos(a) * 4.6, v = Math.min(clear(s, s.x + x, s.z + z), 5.5) - z * 0.16;
        if (!best || v > best.v) best = { v: v, x: s.x + x, z: s.z + z };
      }
      s.mark = best;
    });
    // the road, as points: what the ground keeps level for
    isles.forEach(function (s, i) {
      road = road.concat(s.sky ? [] : s.pts);
      var n = isles[i + 1];
      if (!n || n.by) return;
      var e = bez(s, 1), b = bez(n, 0);
      for (var k = 1; k < 16; k++) road.push(link(e, b, k / 16, i));
    });
    // ponds, well out of everyone's way
    isles.forEach(function (s) {
      var want = s.L.pool ? s.L.pools || 1 : 0;
      for (var k = 0; k < 60 && s.ponds.length < want; k++) {
        var a = k * 2.4 + s.i, d = 4 + hash(k * 3 + s.i) * 6, x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d, r = 1.5 + hash(k + s.i * 7) * 0.8;
        if (clear(s, x, z) < r + 1.5 || Math.hypot(x - s.mark.x, z - s.mark.z) < r + 3.2) continue;
        if (s.ponds.some(function (p) { return Math.hypot(p.x - x, p.z - z) < p.r + r + 1; })) continue;
        s.ponds.push({ x: x, z: z, r: r });
      }
    });
  }
  function clear(s, x, z) {
    return s.pts.reduce(function (d, q) { return Math.min(d, Math.hypot(q[0] - x, q[1] - z)); }, 99);
  }
  function bez(s, k) {
    var a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k;
    return [s.x + s.a[0] * a + s.c[0] * b + s.b[0] * c, s.z + s.a[1] * a + s.c[1] * b + s.b[1] * c];
  }
  /* The road between two places wanders rather than going straight there. */
  function link(e, b, k, i) {
    var dx = b[0] - e[0], dz = b[1] - e[1], l = Math.hypot(dx, dz) || 1, w = Math.sin(k * Math.PI) * Math.sin(k * 6.283 + i) * l * 0.13;
    return [e[0] + dx * k - dz / l * w, e[1] + dz * k + dx / l * w];
  }

  /* ----------------------------------------------------------- the ground */
  function rnd(p, q) { var s = Math.sin(p * 127.1 + q * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vn(x, z) {
    var i = Math.floor(x), j = Math.floor(z), a = ease(x - i), b = ease(z - j);
    return (rnd(i, j) * (1 - a) + rnd(i + 1, j) * a) * (1 - b) + (rnd(i, j + 1) * (1 - a) + rnd(i + 1, j + 1) * a) * b;
  }
  function fbm(x, z) { return vn(x, z) * 0.55 + vn(x * 2.1 + 5, z * 2.1) * 0.29 + vn(x * 4.3, z * 4.3 + 9) * 0.16; }
  function roadGap(x, z) {
    var b = 1e9;
    for (var k = 0; k < road.length; k++) { var dx = road[k][0] - x, dz = road[k][1] - z, d = dx * dx + dz * dz; if (d < b) b = d; }
    return Math.sqrt(b);
  }
  /* How far out to sea a spot is; less than nothing is inland. */
  function shoreGap(x, z, rd) {
    var sum = Math.exp(-0.5 * (rd - 5));
    for (var i = 0; i < 12; i++) { var s = isles[i]; if (!s.sky) sum += Math.exp(-0.5 * (Math.hypot(x - s.x, z - s.z) - s.r)); }
    // a neck of land runs north from the farm, so the far country joins on to home
    var nk = CS.clamp((5 - z) / 30, 0, 1);
    sum += Math.exp(-0.5 * (Math.hypot(x + 31 + Math.sin(nk * 6) * 2, z - (5 - nk * 30)) - 4.5));
    var d = -Math.log(sum) / 0.5 + (fbm(x * 0.11 + 3, z * 0.11) - 0.5) * 11 + (vn(x * 0.55, z * 0.55) - 0.5) * 1.6;
    return rd < 4 ? Math.min(d, (rd - 4) * 1.6 - 1 + Math.max(0, d) * smooth(2.4, 4, rd)) : d;
  }
  function land(x, z) {
    var rd = roadGap(x, z), d = shoreGap(x, z, rd), w = 0, y = 0, h = 0, i, s;
    if (d > 4.5) return -3.4;
    for (i = 0; i < 12; i++) {
      s = isles[i]; if (s.sky) continue;
      var e = Math.hypot(x - s.x, z - s.z), q = 1 / Math.pow(e + 2, 5);
      w += q; y += s.y * q;
      // low hills in front, high ones behind, and none under the landmark
      h += s.L.hill * q * (1 - 0.55 * smooth(-2, 3, z - s.z)) * smooth(3, 6.5, Math.hypot(x - s.mark.x, z - s.mark.z));
    }
    y /= w; h /= w;
    var f = fbm(x * 0.17 + 9, z * 0.17), ridge = 1 - Math.abs(vn(x * 0.21, z * 0.21 + 4) * 2 - 1);
    y += h * smooth(2.0, 6.5, rd) * smooth(0, -6, d) * (f * 0.75 + ridge * ridge * 0.95 - 0.12);
    y = CS.lerp(-3.4, y, smooth(3.6, -2.8, d));
    for (i = 0; i < ponds.length; i++) {
      var p = ponds[i], g = Math.hypot(x - p.x, z - p.z);
      if (g < p.r + 1.6) y = CS.lerp(p.y - 0.7, y, smooth(p.r * 0.55, p.r + 1.6, g + (vn(x, z) - 0.5) * 0.9));
    }
    return y;
  }
  function dig() {          // sink each pond to the lowest of its banks, so it lies level
    isles.forEach(function (s) {
      s.ponds.forEach(function (p) {
        p.y = land(p.x, p.z);
        for (var k = 0; k < 8; k++) p.y = Math.min(p.y, land(p.x + Math.sin(k * 0.785) * p.r, p.z + Math.cos(k * 0.785) * p.r));
      });
    });
    isles.forEach(function (s) { ponds = ponds.concat(s.ponds); });
  }

  /* How Biscuit gets from place i to the next, and the points along the
     crossing where the ride starts and stops. */
  function crossing(i) {
    var n = isles[i + 1], s = isles[i];
    if (s.way) return s.way;
    var e = bez(s, 1), b = bez(n, 0), w = { e: e, b: b, by: n.by || 'road', a: 0, z: 1 };
    if (w.by === 'boat') {
      var wet = [];
      for (var k = 0; k <= 60; k++) if (land(CS.lerp(e[0], b[0], k / 60), CS.lerp(e[1], b[1], k / 60)) < SEA - 0.55) wet.push(k / 60);
      w.a = wet[0]; w.z = wet[wet.length - 1];
    } else if (w.by === 'rocket') { w.a = 0.1; w.z = 0.9; }
    return (s.way = w);
  }
  var DECK = SEA + 0.42, TIDE = SEA + 0.2;
  function span(i, k, out) {
    var s = isles[i], n = isles[i + 1], w = crossing(i), x = CS.lerp(w.e[0], w.b[0], k), z = CS.lerp(w.e[1], w.b[1], k), y, p;
    if (w.by === 'road') {
      p = link(w.e, w.b, k, i);
      return out.set(p[0], land(p[0], p[1]) + 0.1, p[1]);
    }
    if (w.by === 'boat') {
      y = Math.max(land(x, z) + 0.1, DECK);
      y = CS.lerp(y, TIDE, smooth(w.a, w.a + 0.05, k) * (1 - smooth(w.z - 0.05, w.z, k)));
      return out.set(x, y, z);
    }
    var y0 = s.sky ? s.y : land(w.e[0], w.e[1]);
    if (w.by === 'rainbow') return out.set(x, CS.lerp(y0, n.y, ease(k)) + Math.sin(k * Math.PI) * 3 + 0.12, z);
    // the rocket: straight up, over, and down again
    var q = CS.clamp((k - w.a) / (w.z - w.a), 0, 1), m = k < w.a || k > w.z ? k : CS.lerp(w.a, w.z, ease(CS.clamp((q - 0.1) / 0.8, 0, 1)));
    return out.set(CS.lerp(w.e[0], w.b[0], m), CS.lerp(y0, n.y, q) + Math.sin(q * Math.PI) * 8 + 0.1, CS.lerp(w.e[1], w.b[1], m));
  }
  /* Where step v is. */
  function curve(v, out) {
    v = CS.clamp(v, 1, CS.LEVEL_COUNT);
    var i = CS.clamp(Math.floor((v - 1) / CS.SPOTS), 0, 11), f = v - (i * CS.SPOTS + 1), s = isles[i];
    if (f > 4 && i < 11) return span(i, f - 4, out);
    var p = bez(s, Math.min(1, f / 4));
    return out.set(p[0], (s.sky ? s.y : land(p[0], p[1])) + 0.1, p[1]);
  }
  /* Is step v aboard the boat or the rocket, and if so how far across? */
  function riding(v) {
    var i = Math.floor((v - 1) / CS.SPOTS), k = v - (i * CS.SPOTS + 1) - 4;
    if (k <= 0 || i > 10) return null;
    var w = crossing(i);
    return (w.by === 'boat' || w.by === 'rocket') && k > w.a && k < w.z ? { by: w.by, i: i, k: (k - w.a) / (w.z - w.a) } : null;
  }

  /* The country from above, painted once: every place's own ground running
     into its neighbours' with a ragged edge, sand wherever it meets the sea,
     and the road, cobble by cobble. */
  var X0 = -48, Z0 = -92, WW = 92, DD = 116;
  function css(h, a) { return 'rgba(' + (h >> 16 & 255) + ',' + (h >> 8 & 255) + ',' + (h & 255) + ',' + a + ')'; }
  function paintLand() {
    var px = CS.platform.mobile ? 17 : 32, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = WW * px; c.height = DD * px;
    function tile(ctx, id, size) {
      var im = N.groundMap(id, CS.scenery.turf(id)).image, m = document.createElement('canvas'), n = Math.round(size * px);
      m.width = m.height = n; m.getContext('2d').drawImage(im, 0, 0, n, n);
      return ctx.createPattern(m, 'repeat');
    }
    x.fillStyle = tile(x, 'beach', 9); x.fillRect(0, 0, c.width, c.height);
    var spots = isles.map(function () { return []; });
    for (var gz = Z0; gz < Z0 + DD; gz += 1.3) for (var gx = X0; gx < X0 + WW; gx += 1.3) {
      var qx = gx + (rnd(gx, gz) - 0.5) * 1.1, qz = gz + (rnd(gz, gx) - 0.5) * 1.1;
      if (shoreGap(qx, qz, roadGap(qx, qz)) > -0.9) continue;
      var wx = qx + (fbm(qx * 0.25, qz * 0.25) - 0.5) * 9, wz = qz + (fbm(qx * 0.25 + 40, qz * 0.25) - 0.5) * 9, bi = 0, bd = 1e9;
      isles.forEach(function (s) { var e = s.sky ? 1e9 : Math.hypot(wx - s.x, wz - s.z); if (e < bd) { bd = e; bi = s.i; } });
      spots[bi].push([qx, qz, 1.75 + rnd(qx, qz) * 0.9]);
    }
    var cut = document.createElement('canvas'), y = cut.getContext('2d');
    isles.forEach(function (s) {
      var l = spots[s.i]; if (!l.length || s.w.id === 'beach') return;
      var ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9;
      l.forEach(function (p) { ax = Math.min(ax, p[0] - 3); az = Math.min(az, p[1] - 3); bx = Math.max(bx, p[0] + 3); bz = Math.max(bz, p[1] + 3); });
      ax = Math.floor((ax - X0) * px); az = Math.floor((az - Z0) * px);
      cut.width = Math.ceil((bx - X0) * px) - ax; cut.height = Math.ceil((bz - Z0) * px) - az;
      l.forEach(function (p) {
        var r = p[2] * px, cx = (p[0] - X0) * px - ax, cz = (p[1] - Z0) * px - az, g = y.createRadialGradient(cx, cz, r * 0.35, cx, cz, r);
        g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(cx - r, cz - r, r * 2, r * 2);
      });
      y.globalCompositeOperation = 'source-in'; y.fillStyle = tile(y, s.w.id, 6.5); y.fillRect(0, 0, cut.width, cut.height);
      x.drawImage(cut, ax, az);
    });
    // the road
    var P = new THREE.Vector3(), way = [], n = 0;
    for (var k = 1; k <= 49.99; k += 0.02) {
      var i = Math.floor((k - 1) / CS.SPOTS), f = k - i * CS.SPOTS - 1;
      if (f > 4) { var w = crossing(i); if (w.by === 'boat' && f - 4 > w.a && f - 4 < w.z || w.by === 'rainbow') continue; }
      curve(k, P); way.push([(P.x - X0) * px, (P.z - Z0) * px, isles[f > 4.5 ? i + 1 : i].w.look.path]);
    }
    [[1.25, 0.10, -70], [0.95, 0.3, 0]].forEach(function (q) {
      way.forEach(function (p, n) {
        var r = q[0] * px * (0.86 + hash(n) * 0.28), g = x.createRadialGradient(p[0], p[1], r * 0.6, p[0], p[1], r), h = CS.shade(p[2], q[2]);
        g.addColorStop(0, css(h, q[1])); g.addColorStop(1, css(h, 0)); x.fillStyle = g; x.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
      });
    });
    way.forEach(function (p, n) {
      for (var m = 0; m < 2; m++) {
        var a = hash(n * 3 + m) * 6.28, e = Math.sqrt(hash(n * 5 + m * 2)) * 0.82 * px, cx = p[0] + Math.sin(a) * e, cz = p[1] + Math.cos(a) * e, r = (0.13 + hash(n + m * 9) * 0.12) * px;
        x.fillStyle = css(CS.shade(p[2], -64), 0.5); x.beginPath(); x.ellipse(cx, cz + r * 0.25, r * 1.12, r * 0.9, a, 0, 6.3); x.fill();
        x.fillStyle = css(CS.shade(p[2], Math.round((hash(n * 7 + m) - 0.4) * 46)), 1); x.beginPath(); x.ellipse(cx, cz, r, r * 0.78, a, 0, 6.3); x.fill();
      }
    });
    var tx = CS.srgb(new THREE.CanvasTexture(c)); tx.anisotropy = 8;
    return tx;
  }
  function mesh(pos, uv, idx, mat) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
  function buildLand() {
    dig();
    var st = CS.platform.mobile ? 1.15 : 0.8, A = Math.round(WW / st), B = Math.round(DD / st), pos = [], uv = [], idx = [], i, j, H = [];
    for (j = 0; j <= B; j++) for (i = 0; i <= A; i++) {
      var x = X0 + i / A * WW, z = Z0 + j / B * DD, y = land(x, z);
      H.push(y); pos.push(x, y, z); uv.push(i / A, 1 - j / B);
    }
    // and, over the edges of it, the shallows: a skin of water that knows how deep it is, for the surf to run up
    var sp = [], su = [], si = [], map = {};
    function v(q) { if (map[q] == null) { map[q] = sp.length / 3; sp.push(pos[q * 3], SEA + 0.03, pos[q * 3 + 2]); su.push(0, (SEA - H[q]) / 2.2); } return map[q]; }
    for (j = 0; j < B; j++) for (i = 0; i < A; i++) {
      var a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1, hi = Math.max(H[a], H[b], H[c], H[d]), lo = Math.min(H[a], H[b], H[c], H[d]);
      if (hi > -3.3) { idx.push(a, c, b, b, c, d); if (lo < SEA + 0.1) si.push(v(a), v(c), v(b), v(b), v(c), v(d)); }
    }
    var m = mesh(pos, uv, idx, N.terrain(paintLand()));
    m.receiveShadow = true; scene.add(m);
    var w = mesh(sp, su, si, N.shallows()); w.renderOrder = 1; scene.add(w);
  }
  /* The two places with no country under them: a raft of cloud, and a rock. */
  function buildFloat(s) {
    var id = s.w.id, rock = id === 'galaxy', pos = [], uv = [], idx = [], A = 60, rings = rock ? 22 : 16, RR = 11.2, b, n;
    for (var j = 0; j <= rings; j++) for (var i = 0; i <= A; i++) {
      var a = i % A / A * 6.28318, ca = Math.sin(a), sa = Math.cos(a), k = j / rings, rim = RR * (0.92 + (vn(ca * 1.6 + 5, sa * 1.6 + s.i) - 0.5) * 0.34), r, y;
      if (k < 0.5) { r = rim * k / 0.5; y = bump(s.x + ca * r, s.z + sa * r); }
      else { var q = (k - 0.5) * 2; r = rim * Math.cos(q * 1.5) * (1 + (vn(ca * 4 + 9, sa * 4 + q * 5) - 0.5) * 0.5 * q); y = -Math.pow(q, rock ? 0.8 : 0.6) * (rock ? 8.5 : 2.6) - vn(ca * 5, sa * 5 + q * 7) * q * 1.4; }
      pos.push(ca * r, y, sa * r); uv.push(i / A, k);
      if (i < A && j < rings) { var o = j * (A + 1) + i; idx.push(o, o + A + 1, o + A + 2, o, o + A + 2, o + 1); }
    }
    var m = mesh(pos, uv, idx, N.ground(id, CS.scenery.turf(id), 1 / 6.5, { side: THREE.DoubleSide }));
    var nm = m.geometry.attributes.normal; for (j = 0; j <= rings; j++) { var p0 = j * (A + 1), p1 = p0 + A; tmp.fromBufferAttribute(nm, p0).add(tmp2.fromBufferAttribute(nm, p1)).normalize(); nm.setXYZ(p0, tmp.x, tmp.y, tmp.z); nm.setXYZ(p1, tmp.x, tmp.y, tmp.z); }      // no seam where the ring closes
    m.receiveShadow = true; s.g.add(m);
    if (rock) {                                              // smaller rocks keeping it company
      b = new CS.scenery.Bag();
      for (n = 0; n < 11; n++) (function (n) {
        var an = n * 0.57 + hash(n), d = RR + 1.6 + hash(n * 3) * 3.4, z = 0.35 + hash(n * 5) * 0.75;
        b.move(Math.sin(an) * d, -2 + hash(n * 7) * 4, Math.cos(an) * d, function (c) { c.lump(z, z, z, n % 3 ? 0x7a5ac0 : 0x5a4aa8, 0, 0, 0, n); }, function (o, t, k) { o.rotation.set(t * 0.2 + k, t * 0.13, 0); o.position.y = Math.sin(t * 0.5 + k) * 0.4; });
      })(n);
      b.bake(s.g, true);
    } else {
      var l = [];
      for (n = 0; n < (CS.platform.mobile ? 22 : 50); n++) { var ang = n * 2.4, e = RR * (0.86 + hash(n) * 0.34); l.push([Math.sin(ang) * e, -1.5 - hash(n * 3) * 1.6, Math.cos(ang) * e, 2.1 + hash(n * 5) * 2, 0.9]); }
      for (n = 0; n < 30; n++) l.push([Math.sin(n * 0.21) * RR * (0.92 + hash(n) * 0.12), -0.5, Math.cos(n * 0.21) * RR * (0.92 + hash(n) * 0.12), 1.3 + hash(n * 7) * 1.1, 0.85]);
      s.g.add(N.fog(l, { lit: 0xffffff, dim: 0xc0b4ec, seed: 4 }));
    }
  }
  function bump(x, z) { return (vn(x * 0.6, z * 0.6) - 0.5) * 0.2; }

  /* ------------------------------------------------------------- a place */
  function buildIsle(s) {
    var w = s.w, L = w.look, kit = CS.scenery.kit(w.id), b = new CS.scenery.Bag(), k, low = CS.platform.mobile, oy = s.sky ? s.y : 0;
    var g = s.g = new THREE.Group();
    g.position.set(s.x, oy, s.z);
    function ground(x, z) { return s.sky ? bump(x + s.x, z + s.z) : land(x + s.x, z + s.z); }
    if (s.sky) {
      buildFloat(s);
      s.pts.forEach(function (q, k) { b.cyl(0.6, 0.64, 0.1, k % 2 ? L.path : CS.shade(L.path, 16), q[0] - s.x, 0.04, q[1] - s.z, { seg: 12, stone: true }); });
    }
    function mine(x, z) {                  // is this spot ours, and dry, and nobody's doorstep?
      if (s.sky) return Math.hypot(x, z) < R;
      x += s.x; z += s.z;
      if (isles.some(function (o) { return o !== s && !o.sky && Math.hypot(x - o.x, z - o.z) < Math.hypot(x - s.x, z - s.z); })) return false;
      return land(x, z) > SEA + 0.45 && !s.ponds.some(function (p) { return Math.hypot(x - p.x, z - p.z) < p.r + 0.7; });
    }
    function gap(x, z) { return s.sky ? clear(s, x + s.x, z + s.z) : roadGap(x + s.x, z + s.z); }
    var mx = s.mark.x - s.x, mz = s.mark.z - s.z;
    b.at(mx, mz, 0.3, mx * -0.05, function (bag) { kit.landmark(bag, 1); }, ground(mx, mz) - 0.12);
    // the planting fills in round both, thinning out into the country
    var put = 0, most = low ? 40 : 84;
    for (k = 0; k < 420 && put < most; k++) {
      var an = k * 2.4, rr = Math.sqrt(hash(k * 3 + s.i * 11)) * (s.sky ? R : k % 3 ? R * 1.25 : 15), px = Math.sin(an) * rr, pz = Math.cos(an) * rr, cl = gap(px, pz);
      if (Math.hypot(px - mx, pz - mz) < 3.3 || cl < 1.35 || !mine(px, pz)) continue;
      var n = put % 6, wild = rr > R, piece = 'bush';
      if ((n === 0 || wild && n === 2) && (pz < 3.5 || cl > 4)) piece = 'tree';
      else if ((n === 1 || wild && n === 5) && pz < (wild ? 4 : -2) && cl > 2.2) piece = 'tall';
      else if (n === 3 && !wild) piece = 'prop';
      else if (n === 4 && cl < 3) piece = 'lamp';
      stand(b, kit[piece], px, ground(px, pz) - 0.05, pz, piece === 'bush' ? 0.55 : 0.52, put + s.i);
      put++;
    }
    CS.scenery.meadow(b, w.id, low ? 130 : 620, 0.62, function (i) {
      var an = i * 2.4 + 1, rr = Math.sqrt(hash(i * 1.7 + s.i)) * (s.sky ? R : 14), x = Math.sin(an) * rr, z = Math.cos(an) * rr;
      return gap(x, z) < 0.95 || Math.hypot(x - mx, z - mz) < 1.6 || !mine(x, z) ? null : [x, ground(x, z) - 0.03, z];
    });
    if (s.i) approach(s, b);
    b.bake(g, true).forEach(function (m) { if (!low) m.castShadow = true; });
    s.ponds.forEach(function (p, n) {
      var lava = s.L.pool === 'lava', m = lava ? N.lava(0xff6a1a) : N.sea({ foam: 0.2 });
      if (!lava) { m.color.copy(CS.linear(s.L.pool)); m.roughness = w.id === 'ice' ? 0.12 : 0.22; }
      var d = new THREE.Mesh(new THREE.CircleGeometry(p.r + 1.1, 26), m);
      d.rotation.x = -Math.PI / 2; d.position.set(p.x - s.x, p.y - 0.2, p.z - s.z); g.add(d);
      if (lava) g.add(N.plumeOf(p.x - s.x, p.y, p.z - s.z, 0.8, 4, { lit: 0xc88a70, dim: 0x3a2028, alpha: 0.45, n: 7, seed: n }));
    });
    weather(s, low);
    scene.add(g);
    // the fog over a place not reached yet: no two banks alike
    s.cloud = N.bank(14.5, s.i + 3, low ? 28 : 54, { lit: 0xffffff, dim: w.id === 'galaxy' ? 0x7a70b8 : 0x93a6cc, gain: 1.2, order: 6 });
    s.cloud.position.set(s.x, s.y + 0.6, s.z);
    scene.add(s.cloud);
  }
  function stand(b, fn, x, y, z, size, n) {
    b.at(x, z, size, hash(n) * 6, function (bag) { fn(bag, n); }, y);
  }
  /* What is in the air: wildlife, falling things, mist and northern lights. */
  function weather(s, low) {
    var id = s.w.id, g = s.g, y = s.sky ? 0 : s.y, box = [-11, y, -11, 22, 7, 20], m;
    s.life = CS.life.add(g, id, box, low ? 3 : 7, 0.55);
    (CS.AIR[id] || []).forEach(function (a) {
      var o = {}; for (var q in a[2]) if (q !== 'hole') o[q] = a[2][q];
      o.size = (o.size || 0.2) * 0.7; o.wobble = 0.5;
      if (o.wind) o.wind = [o.wind[0] * 0.4, o.wind[1] * 0.4];
      g.add(N.drift(a[0], Math.round(a[1] * (low ? 0.35 : 0.8)), box, o));
    });
    if (id === 'thunder') { m = N.bank(9, 5, low ? 9 : 18, { lit: 0x9a9ec0, dim: 0x3a3c5c, alpha: 0.55, bolt: 1 }); m.position.set(0, y + 6.5, -4); g.add(m); }
    if (id === 'swamp' || id === 'forest') { m = N.bank(10, s.i, low ? 7 : 14, { lit: id === 'swamp' ? 0xe0f0b8 : 0xc0d4ff, dim: 0x7a8a78, alpha: 0.26 }); m.position.y = y; g.add(m); }
    if (id === 'ice') { m = N.aurora(24, 5, 0x50ffb0, 0x9a70ff); m.position.set(0, 7, -11); g.add(m); }
  }

  /* How you get here from the place before: piers for the boat, a rainbow, or
     a launching pad. It belongs to this place, so it clears with its fog. */
  function approach(s, b) {
    var w = crossing(s.i - 1), P = new THREE.Vector3(), k, oy = s.sky ? s.y : 0, ry = Math.atan2(w.b[0] - w.e[0], w.b[1] - w.e[1]);
    function at(q) { span(s.i - 1, q, P); P.x -= s.x; P.y -= oy; P.z -= s.z; }
    if (w.by === 'boat') {
      [[w.a, -1], [w.z, 1]].forEach(function (e) {
        for (k = -2; k < 8; k++) {
          at(CS.clamp(e[0] + e[1] * k * 0.016, 0, 1));
          var y = Math.max(DECK, land(P.x + s.x, P.z + s.z) + 0.1) - 0.1;
          b.box(1.5, 0.1, 0.36, k % 2 ? 0xa87848 : 0x94683c, P.x, y, P.z, { ry: ry, k: 'plank' });
          if (k % 3 === 1) [-1, 1].forEach(function (d) { b.cyl(0.08, 0.09, 1.9, 0x6a4a2c, P.x + Math.cos(ry) * 0.74 * d, y - 0.35, P.z - Math.sin(ry) * 0.74 * d, { seg: 7, k: 'bark' }); });
        }
        at(e[0] + e[1] * 0.02);
        b.cyl(0.05, 0.05, 1.5, 0x6a4a2c, P.x + 0.9, DECK + 0.5, P.z, { seg: 6 }); b.ball(0.16, 0.2, 0.16, 0xffd27a, P.x + 0.9, DECK + 1.35, P.z, { glow: true });
      });
    } else if (w.by === 'rainbow') {
      var cols = [0xff7a8a, 0xffb05a, 0xffe87a, 0x8ae08a, 0x7ac0ff, 0xb89aff], pos = [], uv = [], col = [], idx = [], n = 60, c, e, q;
      for (k = 0; k <= n; k++) {
        at(k / n);
        for (c = 0; c < 6; c++) for (e = 0; e < 2; e++) {
          var o = (c + e - 3) * 0.3, h = CS.linear(cols[c]);
          pos.push(P.x + Math.cos(ry) * o, P.y - 0.1 - o * o * 0.12, P.z - Math.sin(ry) * o); uv.push(0, 0); col.push(h.r, h.g, h.b);
        }
        if (k < n) for (c = 0; c < 6; c++) { q = k * 12 + c * 2; idx.push(q, q + 1, q + 13, q, q + 13, q + 12); }
      }
      var m = mesh(pos, uv, idx, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
      m.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.g.add(m);
      var l = [];
      for (k = 0; k < 9; k++) [0, 1].forEach(function (f) { at(Math.abs(f - k / 8 * 0.06)); l.push([P.x + (hash(k + f * 4) - 0.5) * 2, P.y - 0.25, P.z, 0.9 + hash(k * 3 + f), 0.75]); });
      s.g.add(N.fog(l, { dim: 0xc8b8f0 }));
    } else if (w.by === 'rocket') {
      [w.a, w.z].forEach(function (e, j) {
        var i = j ? s : isles[s.i - 1], x = CS.lerp(w.e[0], w.b[0], e) - s.x, z = CS.lerp(w.e[1], w.b[1], e) - s.z, y = i.y - s.y;
        b.cyl(1.5, 1.7, 0.34, 0x8a90a8, x, y - 0.05, z, { seg: 22, stone: true }); b.cyl(1.25, 1.25, 0.05, 0xf4c83a, x, y + 0.14, z, { seg: 22 }); b.cyl(1.05, 1.05, 0.06, 0x4a4e64, x, y + 0.145, z, { seg: 22 });
        for (k = 0; k < 8; k++) b.ball(0.08, 0.08, 0.08, k % 2 ? 0xff5a5a : 0xffe07a, x + Math.sin(k * 0.785) * 1.5, y + 0.2, z + Math.cos(k * 0.785) * 1.5, { glow: true });
        if (!j) { b.box(0.16, 4.2, 0.16, 0xd8543a, x - 1.5, y + 2, z - 0.6); for (k = 0; k < 5; k++) b.box(0.5, 0.07, 0.07, 0xd8543a, x - 1.3, y + 0.6 + k * 0.8, z - 0.6); }
      });
    }
  }

  /* ------------------------------------------------------- boat and rocket */
  var PUFFS = 22;
  function buildRides() {
    var b = new CS.scenery.Bag(), k;
    function shade(m) { m.castShadow = !CS.platform.mobile; }
    // a small brave boat with a striped sail
    boat = new THREE.Group();
    var hull = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 9, 0, 6.28318, Math.PI / 2, Math.PI / 2), CS.mat({ color: 0xa85a34, rough: 0.6, side: true }));
    hull.scale.set(0.78, 0.62, 1.5); hull.position.y = 0.34; shade(hull); boat.add(hull);
    for (k = 0; k < 28; k++) { var q = k / 28 * 6.283; b.ball(0.1, 0.07, 0.14, 0xf6e6c4, Math.sin(q) * 0.78, 0.36, Math.cos(q) * 1.5, { ry: q }); }
    b.ball(0.64, 0.04, 1.3, 0xd8a868, 0, 0.0, 0, { k: 'plank' });
    b.cyl(0.05, 0.06, 2.9, 0x7a5230, 0, 1.7, -0.75, { seg: 7, k: 'bark' });
    for (k = 0; k < 5; k++) b.plant('flag', k % 2 ? 0xfff6e4 : 0xe8546a, 0.02, 2.85 - k * 0.36, -0.75, [1.75 - Math.abs(k - 3) * 0.16, 0.37, 1], { v: 0, ry: -0.5, sway: 0.7 });
    b.plant('flag', 0xffd24a, 0.02, 3.15, -0.75, [0.7, 0.4, 1], { point: true, ry: -0.5 });
    b.ball(0.12, 0.14, 0.12, 0xffd27a, 0, 0.75, 1.5, { glow: true });
    b.bake(boat, true).forEach(shade);
    // the rocket: Biscuit rides in the glass nose
    rocket = new THREE.Group();
    var body = rocket.userData.body = new THREE.Group(), fire = rocket.userData.fire = new THREE.Group(); rocket.add(body);
    b.ball(0.62, 1.15, 0.62, 0xf6f2ea, 0, 1.15, 0, { k: 'gloss' }); b.cyl(0.64, 0.64, 0.2, 0xe8483a, 0, 1.15, 0, { seg: 24, k: 'gloss' }); b.cyl(0.6, 0.63, 0.16, 0xf2bf3e, 0, 1.85, 0, { seg: 24, k: 'gloss' });
    b.cone(0.4, 0.5, 0x5a5e74, 0, 0.12, 0, { seg: 18 });
    for (k = 0; k < 4; k++) { var a = k * 1.5708 + 0.785; b.box(0.08, 0.9, 0.62, 0xe8483a, Math.sin(a) * 0.68, 0.45, Math.cos(a) * 0.68, { ry: a, k: 'gloss' }); }
    [0.2, 1.8, 3.4, 5].forEach(function (a) { b.ball(0.14, 0.14, 0.06, 0x9ae0ff, Math.sin(a) * 0.6, 1.42, Math.cos(a) * 0.6, { ry: a, glow: true }); });
    b.bake(body, true).forEach(shade);
    var glass = CS.models.bubble(0.86); glass.position.y = 2.55; body.add(glass); body.add(fire);
    b.cone(0.34, 1.5, 0xff7a1e, 0, -0.75, 0, { rx: Math.PI, glow: true, seg: 14 }); b.cone(0.19, 0.95, 0xfff0a0, 0, -0.46, 0.02, { rx: Math.PI, glow: true, seg: 12 });
    b.bake(fire);
    var puffs = []; for (k = 0; k < PUFFS; k++) puffs.push([0, -50, 0, 0.1, 0]);
    trail = N.fog(puffs, { lit: 0xffffff, dim: 0xb0a4d8, order: 6 });
    trail.userData.n = 0; trail.userData.wait = 0; trail.userData.age = puffs.map(function () { return 9; });
    // space itself, seen through a hole in the sky
    nebula = new THREE.Mesh(new THREE.CircleGeometry(1, 48), N.nebula(0x0a0620, 0x5a3ac0));
    nebula.rotation.x = -Math.PI / 2; nebula.renderOrder = 3; nebula.frustumCulled = false; nebula.userData.k = 0;
    [boat, rocket, trail, nebula].forEach(function (o) { scene.add(o); });
  }
  function drawRides(dt) {
    var r = riding(u), fly = r && r.by === 'rocket', i = r ? r.i : u < 2.5 * CS.SPOTS + 1 ? 1 : 2, w;
    if (r && !fly) { boat.position.copy(tmp); boat.rotation.y = yaw; }
    else if (!r) {            // moored at whichever pier Biscuit is nearer to
      w = crossing(i); span(i, u > (i + 1) * CS.SPOTS + 0.5 ? w.z - 0.055 : w.a + 0.055, boat.position);
      boat.rotation.y = Math.atan2(w.b[0] - w.e[0], w.b[1] - w.e[1]);
      boat.position.x += Math.cos(boat.rotation.y) * 1.4; boat.position.z -= Math.sin(boat.rotation.y) * 1.4;
    }
    boat.position.y = SEA + 0.06 + Math.sin(t * 1.7) * 0.06; boat.rotation.z = Math.sin(t * 1.3) * 0.06; boat.rotation.x = Math.sin(t * 1.1 + 1) * 0.04;
    boat.visible = !fly && isles[i + 1].g.visible;

    var B = rocket.userData.body.rotation, F = rocket.userData.fire, k = Math.min(1, dt * 5), lx = 0, lz = 0; w = crossing(10);
    rocket.visible = isles[11].g.visible;
    if (fly) {
      rocket.position.copy(tmp); curve(u + (goal < u ? -0.01 : 0.01), tmp2); tmp2.sub(tmp);
      var l = Math.sin(r.k * Math.PI) * 0.75 / (tmp2.length() || 1); lx = tmp2.z * l; lz = -tmp2.x * l;
    } else span(10, u > 11 * CS.SPOTS + 0.5 ? w.z : w.a, rocket.position);
    B.x = CS.lerp(B.x, lx, k); B.z = CS.lerp(B.z, lz, k);
    rocket.position.y += 0.1;
    F.visible = !!fly; F.scale.set(1, 0.8 + Math.sin(t * 41) * 0.18 + Math.sin(t * 67) * 0.12, 1);
    // smoke: old puffs swell and thin out, and the oldest is born again at the tail
    var P = trail.geometry.attributes.aP, Q = trail.geometry.attributes.aQ, A = trail.userData;
    A.wait -= dt;
    if (fly && A.wait <= 0) { A.wait = 0.085; A.n = (A.n + 1) % PUFFS; A.age[A.n] = 0; P.setXYZ(A.n, rocket.position.x + (hash(t) - 0.5) * 0.4, rocket.position.y - 0.5, rocket.position.z); }
    trail.visible = false;
    for (i = 0; i < PUFFS; i++) { A.age[i] += dt; var a = A.age[i] / 1.9; if (a < 1) trail.visible = true; P.setW(i, 0.5 + a * 1.7); Q.setY(i, Math.max(0, 1 - a) * 0.9); }
    P.needsUpdate = Q.needsUpdate = true;
    return r;
  }
  /* k = 0 is a solid bank of fog, k = 1 is blown clean away. */
  function part(s, k) { s.cloud.userData.u.csPart.value = k; }

  /* ---------------------------------------------------------- the plates */
  var starTex = {};
  function starSprite(n) {
    if (!starTex[n]) {
      var c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = 192; c.height = 64;
      x.font = 'bold 54px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = 8; x.strokeStyle = '#3a2410';
      for (var i = 0; i < 3; i++) {
        var sx = 36 + i * 60, sy = 34 - (i === 1 ? 4 : 0);
        x.strokeText('★', sx, sy);
        x.fillStyle = i < n ? '#ffd24a' : '#8a8078';
        x.fillText('★', sx, sy);
      }
      starTex[n] = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false });
      starTex[n].map.encoding = THREE.sRGBEncoding;
    }
    var s = new THREE.Sprite(starTex[n]);
    s.scale.set(1.8, 0.6, 1);
    return s;
  }

  function dressPlate(n) {
    var p = plates[n], st = CS.econ.state, boss = CS.isBossLevel(n), done = CS.econ.done(n), open = n <= st.reached;
    var want = (done ? 'd' + st.done[n] : open ? 'o' : 'l');
    if (p.look !== want) {
      if (p.g) { scene.remove(p.g); CS.dispose(p.g); }
      p.look = want;
      var g = p.g = new THREE.Group(), b = new CS.scenery.Bag(), s = boss ? 1.45 : 1;
      g.position.copy(p.at);
      b.cyl(0.95 * s, 0.8 * s, 0.16, done ? 0x5ac86a : open ? 0xffc83a : 0x8a8a98, 0, 0.03, 0, { seg: 26 });
      b.cyl(0.74 * s, 0.74 * s, 0.05, open ? 0xfffaf0 : 0xb0b0bc, 0, 0.12, 0, { seg: 26 });
      b.bake(g, true);
      if (boss) {                                  // a crown on the plate, in the boss's colour
        var hex = open ? parseInt(CS.worldOf(n).boss.css.slice(1), 16) : 0x9a9aa8;
        b.cyl(0.52, 0.46, 0.34, hex, 0, 0.36, 0, { seg: 18 });
        for (var k = 0; k < 6; k++) {
          var a = k / 6 * 6.283, cx = Math.sin(a) * 0.42, cz = Math.cos(a) * 0.42;
          b.cone(0.16, 0.42, hex, cx, 0.7, cz, { seg: 6 });
          b.ball(0.09, 0.09, 0.09, open ? 0xfff2b0 : 0xc0c0cc, cx, 0.95, cz);
        }
      } else if (open) {                           // a sandwich
        b.cyl(0.4, 0.38, 0.12, 0xc98f42, 0, 0.2, 0, { seg: 16 });
        b.cyl(0.46, 0.46, 0.06, 0x6fbf3a, 0, 0.27, 0, { seg: 10 });
        b.ball(0.4, 0.2, 0.4, 0xd9a35a, 0, 0.36, 0);
      } else {                                     // a padlock
        b.box(0.46, 0.36, 0.2, 0x6a6a78, 0, 0.34, 0);
        b.ring(0.15, 0.05, Math.PI, 0x6a6a78, 0, 0.5, 0);
      }
      // what is on the plate comes off it while Biscuit is standing there
      p.top = new THREE.Group(); g.add(p.top);
      b.bake(p.top, true);
      if (done) { var sp = starSprite(st.done[n]); sp.position.set(0, boss ? 1.75 : 1.1, 0); p.top.add(sp); }
      scene.add(g);
    }
    p.g.visible = CS.worldIndexOf(n) <= CS.worldIndexOf(st.reached);
  }

  /* --------------------------------------------------------------- build */
  function build() {
    if (built) return;
    built = true;
    hash = CS.scenery.hash; N = CS.nature;
    scene = new THREE.Scene();
    scene.environment = N.sky || null;
    cam = new THREE.PerspectiveCamera(38, 1, 0.5, 700);
    hemi = new THREE.HemisphereLight(CS.linear(0xfff6e6), CS.linear(0x8a90a8), 0.74);
    sun = new THREE.DirectionalLight(CS.linear(0xffe6bc), 1.15);
    scene.add(hemi); scene.add(sun); scene.add(sun.target);
    if (!CS.platform.mobile) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
      var sc = sun.shadow.camera;
      sc.left = sc.bottom = -22; sc.right = sc.top = 22; sc.near = 1; sc.far = 90;
    }
    scene.background = bg;
    scene.fog = new THREE.Fog(0xffffff, 40, 95);
    sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), N.sea({ foam: 0.5 }));
    sea.material.color = seaC; sea.rotation.x = -Math.PI / 2; sea.position.set(0, SEA, -40);
    scene.add(sea);
    lay();
    buildLand();
    isles.forEach(buildIsle);
    buildRides();
    for (var n = 1; n <= CS.LEVEL_COUNT; n++) {
      plates[n] = { at: curve(n, new THREE.Vector3()) };
      plates[n].at.y -= 0.04;
    }
    chef = CS.models.chef(); CS.models.cape(chef); chef.group.scale.setScalar(1.05);
    shadow = CS.models.blobShadow();
    princess = CS.models.princess();
    bubble = CS.models.bubble(1.35);
    var pb = new CS.scenery.Bag();
    pb.cone(0.28, 0.6, 0xff4a5a, 0, 0, 0, { rx: Math.PI, glow: true, seg: 12 });
    pb.ball(0.3, 0.2, 0.3, 0xff4a5a, 0, 0.32, 0, { glow: true });
    pin = new THREE.Group(); pb.bake(pin);
    [chef.group, shadow, princess.group, bubble, pin].forEach(function (o) { scene.add(o); });
  }

  /* ------------------------------------------------------------- walking */
  function at() { return Math.round(u); }
  function still() { return !reveal && Math.abs(u - goal) < 0.1; }

  function go(n) {
    if (reveal) return;
    var reached = CS.econ.state.reached;
    if (n > reached) {
      goal = reached;
      CS.audio.error();
      CS.ui.toast('Cook ' + CS.levelTag(reached) + ' to open the way', 'info');
      return;
    }
    goal = CS.clamp(n, 1, CS.LEVEL_COUNT);
  }
  /* One plate along, in whichever direction the stick or the keys point. */
  function step(dx, dz) {
    if (Math.abs(u - goal) > 0.35) return;
    var here = goal, best = 0, bd = 0.35;
    curve(here, tmp);
    [1, -1].forEach(function (s) {
      if (here + s < 1 || here + s > CS.LEVEL_COUNT) return;
      curve(here + s * 0.45, tmp2);
      var x = tmp2.x - tmp.x, z = tmp2.z - tmp.z, d = (x * dx + z * dz) / (Math.hypot(x, z) || 1);
      if (d > bd) { bd = d; best = s; }
    });
    if (best) go(here + best);
  }
  /* A tap: walk to that plate, or cook if Biscuit is already standing on it. */
  function tap(px, py, w, h) {
    if (reveal) return;
    var best = 0, bd = Math.max(34, Math.min(w, h) * 0.06);
    for (var n = 1; n <= CS.LEVEL_COUNT; n++) {
      if (!plates[n].g.visible) continue;
      tmp.copy(plates[n].at).project(cam);
      if (tmp.z > 1) continue;
      var d = Math.hypot((tmp.x + 1) / 2 * w - px, (1 - tmp.y) / 2 * h - py);
      if (d < bd) { bd = d; best = n; }
    }
    if (!best) return;
    if (best === at() && still()) act.cook(best); else go(best);
  }
  /* Straight to the next or last place. */
  function hop(d) {
    var i = CS.worldIndexOf(goal) + d;
    if (i < 0 || i > 11 || reveal) return;
    var w = CS.WORLDS[i], reached = CS.econ.state.reached;
    if (w.first > reached) {
      CS.audio.error();
      CS.ui.toast('Still under the fog. Feed ' + CS.WORLDS[i - 1].boss.name + ' first', 'info');
      return;
    }
    go(Math.min(d > 0 ? w.first : w.last, reached));
  }

  /* ---------------------------------------------------------- the panels */
  var el = null, infoFor = null;
  function q(id) { return el.querySelector(id); }
  function dom() {
    if (el) return;
    el = document.createElement('div');
    el.id = 'map'; el.className = 'hidden';
    el.innerHTML =
      '<div class="mtop">' +
        '<div class="mtitle"><small id="mNo"></small><b id="mName"></b><span id="mTag"></span></div>' +
        '<div class="mquest"><b id="mQuest"></b><i><em id="mBar"></em></i><span id="mPurse"></span></div>' +
      '</div>' +
      '<div class="mtools">' +
        '<button class="btn" id="mZoom">WHOLE MAP</button><button class="btn" id="mShop">SHOP</button>' +
        '<button class="btn" id="mStory">STORY</button><button class="btn" id="mMenu">MENU</button>' +
      '</div>' +
      '<div class="mbot">' +
        '<button class="btn mside" id="mPrev" aria-label="The land before">&#9666;</button>' +
        '<div class="minfo" id="mInfo"></div>' +
        '<button class="btn mside" id="mNext" aria-label="Next land">&#9656;</button>' +
      '</div>';
    document.body.appendChild(el);
    q('#mPrev').onclick = function () { hop(-1); };
    q('#mNext').onclick = function () { hop(1); };
    q('#mZoom').onclick = function () { setZoom(zoom ? 0 : 1); };
    q('#mShop').onclick = function () { if (!reveal) act.shop(); };
    q('#mMenu').onclick = function () { if (!reveal) act.menu(); };
    q('#mStory').onclick = function () { if (!reveal) act.story(CS.worldIndexOf(at())); };
  }
  function setZoom(z) { zoom = z; el.classList.toggle('far', !!z); q('#mZoom').textContent = z ? 'CLOSE UP' : 'WHOLE MAP'; }
  function stars(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += '<span class="' + (i < n ? 'on' : '') + '">&#9733;</span>';
    return '<span class="mstars">' + s + '</span>';
  }

  function panels(force) {
    var n = at(), st = CS.econ.state, w = CS.worldOf(n), key = n + '|' + st.reached;
    if (key === infoFor && !force) return;
    infoFor = key;
    q('#mNo').textContent = 'LAND ' + (w.index + 1) + ' OF 12';
    q('#mName').textContent = w.name;
    q('#mTag').textContent = w.tag;
    var f = CS.econ.feathers();
    q('#mQuest').innerHTML = '&#9829; ' + (st.rescued ? CS.PRINCESS + ' is safe!' : 'Rescue ' + CS.PRINCESS);
    q('#mBar').style.width = (f / 12 * 100) + '%';
    q('#mPurse').innerHTML = f + '/12 golden feathers &#183; ' + CS.money(st.wallet);

    var lv = CS.levelFor(n), done = CS.econ.done(n), b = lv.boss, hint = '';
    if (done && n < st.reached) {
      hint = n === st.reached - 1 ? 'The way on is open: walk to ' + CS.levelTag(st.reached) : 'Cook this one again, or walk on';
    }
    q('#mInfo').innerHTML =
      '<div class="mline"><small>' + lv.code + (b ? ' &#183; &#9819; BOSS' : '') + '</small><b>' + lv.name + '</b>' +
        (done ? stars(st.done[n]) : '<em>NEW</em>') + '</div>' +
      '<p>' + (b ? b.title + '. ' + b.quirk.text : w.perk.text || lv.tag) + '</p>' +
      '<button class="big" id="mCook">' +
        (b ? 'FEED ' + (b.pron || 'them').toUpperCase() : done ? 'COOK AGAIN' : 'COOK HERE') + ' &#9656;</button>' +
      (hint ? '<span class="mhint">' + hint + '</span>' : '');
    q('#mCook').onclick = function () { CS.worldmap.cook(); };
    q('#mPrev').disabled = w.index === 0;
    q('#mNext').disabled = w.index === 11;
  }

  /* ---------------------------------------------------------- each frame */
  function walk(dt) {
    var ride = riding(u), d = goal - u, moving = Math.abs(d) > 0.001, P = chef.parts, g = chef.group;
    if (moving) {
      // a bridge is longer than a garden path, so step length follows the ground
      var e = Math.sign(d) * Math.min(0.02, Math.abs(d));
      curve(u, tmp); curve(u + e, tmp2);
      var dx = tmp2.x - tmp.x, dz = tmp2.z - tmp.z, per = Math.max(1.2, Math.hypot(dx, dz, tmp2.y - tmp.y) / Math.abs(e));
      var hurry = ride ? (ride.by === 'rocket' ? 1.5 : 1.15) : Math.abs(d) > 4 ? 2.6 : 1;
      u += Math.sign(d) * Math.min(Math.abs(d), 6.2 * hurry * dt / per);
      if (Math.abs(goal - u) < 0.002) u = goal;
      if (Math.hypot(dx, dz) > 1e-4) turn(Math.atan2(dx, dz), dt * (ride ? 4 : 12));
      var was = Math.floor(walkT / Math.PI);
      walkT += dt * 13 * Math.min(1.6, hurry);
      if (ride) idle += dt;
      else { if (Math.floor(walkT / Math.PI) !== was) CS.audio.land(); idle = 0; }
    } else {
      idle += dt;
      turn(0, dt * 4);
    }
    curve(u, tmp);
    ride = drawRides(dt);
    var steps = moving && !ride, sw = steps ? Math.sin(walkT) : 0, lift = steps ? Math.abs(sw) * 0.1 : 0.1 + Math.abs(Math.sin(idle * 2.2)) * 0.03;
    g.position.set(tmp.x, tmp.y + 0.3 + lift, tmp.z);
    if (ride && ride.by === 'boat') g.position.y = boat.position.y + 0.3 + lift;
    if (ride && ride.by === 'rocket') g.position.set(0, 2.05, 0).applyEuler(rocket.userData.body.rotation).add(rocket.position);
    shadow.visible = !ride;
    g.rotation.set(0, yaw, sw * 0.07);
    P.legL.rotation.x = sw * 0.8; P.legR.rotation.x = -sw * 0.8;
    P.wingL.rotation.z = steps ? -0.3 - Math.abs(sw) * 0.4 : ride ? -0.9 - Math.sin(t * 9) * 0.35 : -0.05; P.wingR.rotation.z = -P.wingL.rotation.z;
    P.head.rotation.z = Math.sin(t * 1.5) * 0.04;
    shadow.position.set(tmp.x, tmp.y + 0.05, tmp.z);
    return moving;
  }

  /* The princess: far off in her bubble, or right here at Biscuit's side. */
  function placePrincess(moving) {
    var g = princess.group, P = princess.parts, home = CS.econ.state.rescued;
    bubble.visible = !home;
    if (home) {
      if (u < 1.4) { curve(1, tmp2); tmp2.x -= 1.6; } else curve(u - 0.38, tmp2);
      var rd = riding(u);
      if (rd) { tmp2.copy(tmp); if (rd.by === 'boat') { tmp2.y = boat.position.y + 0.2; tmp2.x -= Math.sin(yaw) * 0.7; tmp2.z -= Math.cos(yaw) * 0.7; } else tmp2.x += 1.8; }
      g.scale.setScalar(0.95);
      g.position.set(tmp2.x, tmp2.y + 0.02 + (moving ? Math.abs(Math.sin(walkT * 0.9)) * 0.08 : 0), tmp2.z);
      g.rotation.set(0, yaw, moving ? Math.sin(walkT * 0.9) * 0.06 : 0);
      P.wingL.rotation.set(-1.12, 0, 0.5); P.wingR.rotation.set(-1.12, 0, -0.5);          // wings folded at her waist
    } else {
      var z = isles[11], y = z.y + 7.2 + Math.sin(t * 0.8) * 0.4;
      g.scale.setScalar(1.5); g.position.set(z.x, y - 1.4, z.z + 3); g.rotation.set(0, Math.sin(t * 0.5) * 0.5, 0);
      bubble.position.set(z.x, y, z.z + 3); bubble.scale.setScalar(1.5);
      P.wingL.rotation.set(-1.12, 0, 0.5); P.wingR.rotation.set(-0.4, 0, 2.2 + Math.sin(t * 5) * 0.4);
    }
    P.head.rotation.z = Math.sin(t * 1.2) * 0.07;
  }

  CS.worldmap = {
    scene: function () { return scene; },
    camera: function () { return cam; },
    isOpen: function () { return !!act; },

    /* a: { cook(n), shop(), menu(), story(i), arrive(i) } */
    show: function (a) {
      build(); dom();
      act = a;
      var st = CS.econ.state, r = CS.worldIndexOf(st.reached);
      u = goal = CS.clamp(st.at, 1, st.reached);
      // a place never seen before: hold the fog on it for a moment, then part it
      reveal = r > 0 && st.seen.indexOf('r' + r) < 0 ? { i: r, t: 0 } : null;
      for (var n = 1; n <= CS.LEVEL_COUNT; n++) dressPlate(n);
      isles.forEach(function (s, i) {
        s.g.visible = i <= r;
        s.cloud.visible = i > r || (!!reveal && i === r);
        part(s, 0);
      });
      setZoom(0); zoomK = 0; look = null; fresh = true;
      el.classList.remove('hidden');
      panels(true);
    },
    hide: function () {
      if (!act) return;
      CS.econ.state.at = at();
      act = null;
      el.classList.add('hidden');
    },
    step: step, go: go, tap: tap,
    cook: function () { if (act && still()) act.cook(at()); },

    update: function (dt, ix, iz, vp) {
      t += dt;
      if (!reveal && Math.hypot(ix, iz) > 0.4) step(ix, iz);
      var moving = walk(dt), i = CS.worldIndexOf(at()), st = CS.econ.state;
      focus.copy(tmp);
      placePrincess(moving);

      // the pin bounces over the newest plate
      var rp = plates[st.reached].at;
      pin.visible = !reveal && at() !== st.reached;
      pin.position.set(rp.x, rp.y + 2.3 + Math.abs(Math.sin(t * 3)) * 0.5, rp.z);
      pin.rotation.y = t * 2;
      for (var pn = 1; pn <= st.reached; pn++) plates[pn].top.visible = Math.abs(u - pn) > 0.22;

      // sails turn, ducks paddle, butterflies go about their day: near enough to see, anyway
      isles.forEach(function (s) {
        if (s.g.visible && (zoomK > 0.2 || Math.hypot(s.x - focus.x, s.z - focus.z) < 38)) { CS.scenery.animate(s.g, t); CS.life.update(s.life, t); }
      });
      if (reveal) {
        var s = isles[reveal.i];
        reveal.t += dt;
        if (reveal.t > 1 && !reveal.on) {
          reveal.on = true;
          CS.audio.reveal();
          CS.ui.toast(s.w.name.toUpperCase() + ' DISCOVERED!', 'tip');
        }
        part(s, ease(CS.clamp((reveal.t - 1) / 1.9, 0, 1)));
        focus.set(s.x, s.y, s.z);
        i = reveal.i;
        if (reveal.t > 3.8) {
          s.cloud.visible = false;
          for (var k = 1; k <= reveal.i; k++) if (st.seen.indexOf('r' + k) < 0) st.seen.push('r' + k);
          CS.econ.save();
          reveal = null;
          panels(true);
        }
      } else if (!moving && st.seen.indexOf('a' + i) < 0) {
        // the first plate of somewhere new: Biscuit has something to say
        st.seen.push('a' + i); st.at = at();
        CS.econ.save();
        act.arrive(i);
        return;
      }

      // ---- camera: behind and above Biscuit, or high enough to see everything
      zoomK += (zoom - zoomK) * Math.min(1, dt * 3);
      cam.aspect = vp.w / Math.max(1, vp.h);
      var ez = ease(zoomK), tall = cam.aspect < 1 ? 1 + (1 - cam.aspect) * 0.75 : 1;
      var dist = CS.lerp((reveal ? 27 : 21) * tall, 182 * Math.max(1, 0.86 / cam.aspect), ez), pitch = CS.lerp(0.72, 1.02, ez);
      focus.set(CS.lerp(focus.x, -3, ez), CS.lerp(focus.y, 2, ez), CS.lerp(focus.z, -42, ez));
      if (!look) look = focus.clone();
      look.lerp(focus, Math.min(1, dt * (reveal ? 2.2 : 4.5)));
      cam.position.set(look.x, look.y + Math.sin(pitch) * dist, look.z + Math.cos(pitch) * dist);
      cam.lookAt(look.x, look.y + 0.3, look.z);
      cam.updateProjectionMatrix();

      // ---- the weather of wherever Biscuit is standing
      var L = isles[i].w.look, kk = fresh ? 1 : Math.min(1, dt * 1.8);
      fresh = false;
      bg.lerp(CS.linear(ez > 0.5 ? 0x9fd0e8 : L.clear), kk);
      seaC.lerp(CS.linear(0x2c86b4).lerp(CS.linear(L.sea), ez > 0.5 || L.seaGlow || L.cave || L.space ? 0 : 0.3).multiplyScalar(0.8), kk);
      // out past the sky, space closes in below
      var z = isles[11], nk = nebula.userData.k = CS.lerp(nebula.userData.k, i === 11 && ez < 0.5 ? 1 : 0, kk);
      nebula.position.set(CS.lerp(z.x, look.x, nk), CS.lerp(z.y - 9, z.y - 10, nk), CS.lerp(z.z, look.z, nk)); nebula.scale.setScalar(CS.lerp(21, 130, nk));
      nebula.visible = z.g.visible || i > 9 || ez > 0.02;
      scene.fog.color.copy(bg);
      scene.fog.near = dist + CS.lerp(16, 90, ez); scene.fog.far = dist + CS.lerp(95, 420, ez);
      sun.target.position.copy(look);
      sun.position.set(look.x - 14, look.y + 30, look.z + 14);
      panels();
    }
  };
})(window.CS);
