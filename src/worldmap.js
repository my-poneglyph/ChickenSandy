/* The map of Biscuit's journey.

   Three continents in a rolling ocean, drawn by the main renderer in place of
   the kitchen, with three bosses on each: home (farm, city and swamp), the
   sweet south-east (beach, candy and graveyard) and the high north (desert,
   ice and thunder). Roads run between the lands of a continent, and boats sail
   between continents and out to the volcano, which has an island to itself. A
   rainbow climbs from there to the clouds, and the last land is another world,
   right across the galaxy: the Big Frog of the Bog, in his spaceship form,
   does the flying. Small islands with nobody on them are scattered between.
   The trees, lamps and landmarks are the same ones that stand outside the
   shop in each place (see scenery.js), and there are five plates in each.
   Biscuit runs about in it as he pleases, with the camera at his back: over
   the hills, round the trees, through the shallows and up the rainbow. A plate
   opens when the one before it has been cooked, and country you have not
   reached yet is under a bank of fog, too thick to walk into, which blows away
   the first time the way to it opens. There are golden eggs to find, a chest
   in every land, and locals to talk to (what they say is in wander.js).

   Positions are measured in "steps": plate 1 is at u = 1, plate 60 at
   u = 60, and curve(u) says where in the world any u is. The road is painted along it,
   and the boat and the frog travel on it.

   At the far end, in a bubble among the stars, is the reason for all this. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var R = 9.2;                                  // how far from its middle a place's plates and planting reach
  var N, hash;
  /* Where each place is, how high it stands, how hilly it is, how you get
     there from the one before, and what its ponds hold. */
  var LAY = {
    farm: { x: -52, z: 5, y: 0.1, hill: 1.1, pool: 0x5fa8c8 },
    city: { x: -35, z: 24, y: 0.5, hill: 3.0 },
    swamp: { x: -16, z: 7, y: -0.25, hill: 0.4, pool: 0x5a7a3a, pools: 3 },
    beach: { x: 27, z: 9, y: -0.1, hill: 0.8, by: 'boat', r: 10 },
    candy: { x: 46, z: 25, y: 0.2, hill: 1.3, pool: 0x7a4020, cocoa: true },
    forest: { x: 52, z: 0, y: 0.6, hill: 1.7, pool: 0x7ad0e8 },
    desert: { x: 38, z: -42, y: 0.5, hill: 1.9, by: 'boat', pool: 0x4ab8b0 },
    ice: { x: 15, z: -55, y: 1.1, hill: 3.2, pool: 0xb8e4f8 },
    thunder: { x: -5, z: -39, y: 2.6, hill: 4.2 },
    fire: { x: -48, z: -42, y: 1.5, hill: 3.2, by: 'boat', pool: 'lava', pools: 3 },
    clouds: { x: -26, z: -70, y: 10, by: 'rainbow', sky: true },
    galaxy: { x: 32, z: -104, y: 28, by: 'frog', sky: true }
  };
  /* The rest of the dry land: what fills out each continent and gives it
     capes and bays, [x, z, size]; and the small islands, which also have a
     land whose grass they borrow. */
  var CAPES = [[-34, 8, 8], [-64, -4, 5], [-60, 17, 5], [-20, 20, 5], [-46, 34, 4], [-27, -5, 4.5],
    [42, 11, 8], [62, 14, 5.5], [31, 23, 5], [63, -8, 5], [58, 32, 4.5], [38, -2, 4.5],
    [17, -42, 9], [27, -58, 6], [3, -56, 6.5], [50, -50, 5.5], [-9, -52, 5], [26, -31, 4], [49, -34, 4.5],
    [-59, -50, 5], [-44, -54, 5], [-57, -33, 4]];
  var ISLETS = [[-31, -20, 5, 'farm'], [-23, -25.5, 2.6, 'beach'], [6, -15, 4.2, 'beach'], [14, -19.5, 2.2, 'beach'], [5, 27, 4.4, 'forest'], [-2, 33, 2.4, 'beach'], [12, 35, 2.6, 'beach'],
    [-66, -20, 3.4, 'beach'], [66, -22, 3.6, 'desert'], [61, -29, 2.2, 'beach'], [22, -14, 2.4, 'forest'], [-66, 34, 3, 'farm'], [-59, 38, 2, 'beach'], [66, 35, 2.6, 'candy'], [-32, -61, 2.6, 'fire']];
  var SEA = -1;
  var sky, skyU, beam, mini;
  var scene, cam, hemi, sun, sea, chef, shadow, princess, bubble, pin, boat, ship, nebula, trail;
  var isles = [], plates = [], built = false, act = null;
  var yaw = 0, walkT = 0, idle = 0, t = 0;
  var zoom = 0, zoomK = 0, reveal = null, look = null, fresh = true;
  var bg = new THREE.Color(), seaC = new THREE.Color(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), focus = new THREE.Vector3();

  function ease(k) { return k * k * (3 - 2 * k); }
  function smooth(a, b, v) { return ease(CS.clamp((v - a) / (b - a), 0, 1)); }

  /* -------------------------------------------------------------- layout */
  var road = [], ponds = [];
  function lay() {
    CS.WORLDS.forEach(function (w, i) {
      var L = LAY[w.id];
      isles.push({ i: i, w: w, id: w.id, x: L.x, z: L.z, y: L.y, L: L, sky: !!L.sky, by: L.by, r: L.r || 11.5, ponds: [] });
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
    for (i = 0; i < CAPES.length; i++) sum += Math.exp(-0.5 * (Math.hypot(x - CAPES[i][0], z - CAPES[i][1]) - CAPES[i][2]));
    var d = -Math.log(sum) / 0.5 + (fbm(x * 0.11 + 3, z * 0.11) - 0.5) * 11 + (vn(x * 0.55, z * 0.55) - 0.5) * 1.6;
    return rd < 4 ? Math.min(d, (rd - 4) * 1.6 - 1 + Math.max(0, d) * smooth(2.4, 4, rd)) : d;
  }
  /* The same for the small islands: { d, k: which one }. */
  function isletGap(x, z) {
    var best = { d: 99, k: 0 };
    ISLETS.forEach(function (q, k) { var d = Math.hypot(x - q[0], z - q[1]) - q[2] + (vn(x * 0.4 + 7, z * 0.4) - 0.5) * 3.2; if (d < best.d) { best.d = d; best.k = k; } });
    return best;
  }
  function offshore(x, z) { return Math.min(shoreGap(x, z, roadGap(x, z)), isletGap(x, z).d); }
  /* The sea bed: a pale shelf to paddle over, and then the drop-off. */
  function bed(d) { return -1.09 - Math.min(1, d / 3.2) * 1.12 - smooth(2.8, 6, d) * 4; }
  function land(x, z) {
    var rd = roadGap(x, z), d = shoreGap(x, z, rd), w = 0, y = 0, h = 0, i, s, q = isletGap(x, z);
    if (q.d < d) return q.d > 0 ? bed(q.d) : CS.lerp(-1.09, 0.5 + fbm(x * 0.3, z * 0.3) * 1.5, smooth(0, -3.2, q.d));
    if (d > 0) return bed(d);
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
    y = CS.lerp(-1.09, y, smooth(0, -3.4, d));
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
    isles.forEach(function (s) { s.ponds.forEach(function (p) { p.lava = s.L.pool === 'lava'; }); ponds = ponds.concat(s.ponds); });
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
    } else if (w.by === 'frog') { w.a = 3.3 / Math.hypot(b[0] - e[0], b[1] - e[1]); w.z = 1 - w.a; }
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
    // the frog: straight up, over, and down again
    var q = CS.clamp((k - w.a) / (w.z - w.a), 0, 1), m = k < w.a || k > w.z ? k : CS.lerp(w.a, w.z, ease(CS.clamp((q - 0.1) / 0.8, 0, 1)));
    return out.set(CS.lerp(w.e[0], w.b[0], m), CS.lerp(y0, n.y, q) + Math.sin(q * Math.PI) * 9 + 0.1, CS.lerp(w.e[1], w.b[1], m));
  }
  /* Where step v is. */
  function curve(v, out) {
    v = CS.clamp(v, 1, CS.LEVEL_COUNT);
    var i = CS.clamp(Math.floor((v - 1) / CS.SPOTS), 0, 11), f = v - (i * CS.SPOTS + 1), s = isles[i];
    if (f > 4 && i < 11) return span(i, f - 4, out);
    var p = bez(s, Math.min(1, f / 4));
    return out.set(p[0], (s.sky ? s.y : land(p[0], p[1])) + 0.1, p[1]);
  }
  /* The country from above, painted once: every place's own ground running
     into its neighbours' with a ragged edge, sand wherever it meets the sea,
     and the road, cobble by cobble. */
  var X0 = -76, Z0 = -78, WW = 152, DD = 124, MINI = 1.4;
  function css(h, a) { return 'rgba(' + (h >> 16 & 255) + ',' + (h >> 8 & 255) + ',' + (h & 255) + ',' + a + ')'; }
  function paintLand(steps, done) {
    var px = CS.platform.mobile ? 13 : 26, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = WW * px; c.height = DD * px;
    function tile(ctx, id, size) {
      var im = N.groundMap(id, CS.scenery.turf(id)).image, m = document.createElement('canvas'), n = Math.round(size * px);
      m.width = m.height = n; m.getContext('2d').drawImage(im, 0, 0, n, n);
      return ctx.createPattern(m, 'repeat');
    }
    var spots;
    steps.push(function () {
    x.fillStyle = tile(x, 'beach', 9); x.fillRect(0, 0, c.width, c.height);
    spots = isles.map(function () { return []; });
    });
    // row by row, a handful of rows to a step
    var rows = [];
    for (var gz = Z0; gz < Z0 + DD; gz += 1.3) rows.push(gz);
    while (rows.length) (function (some) { steps.push(function () { some.forEach(sow); }); })(rows.splice(0, 16));
    function sow(gz) { for (var gx = X0; gx < X0 + WW; gx += 1.3) {
      var qx = gx + (rnd(gx, gz) - 0.5) * 1.1, qz = gz + (rnd(gz, gx) - 0.5) * 1.1;
      var sd = shoreGap(qx, qz, roadGap(qx, qz)), it = isletGap(qx, qz);
      if (it.d < -0.7 && it.d < sd) { var like = ISLETS[it.k][3]; spots[isles.filter(function (s) { return s.id === like; })[0].i].push([qx, qz, 1.3 + rnd(qx, qz) * 0.7]); continue; }
      if (sd > -0.9) continue;
      var wx = qx + (fbm(qx * 0.25, qz * 0.25) - 0.5) * 9, wz = qz + (fbm(qx * 0.25 + 40, qz * 0.25) - 0.5) * 9, bi = 0, bd = 1e9;
      isles.forEach(function (s) { var e = s.sky ? 1e9 : Math.hypot(wx - s.x, wz - s.z); if (e < bd) { bd = e; bi = s.i; } });
      spots[bi].push([qx, qz, 1.75 + rnd(qx, qz) * 0.9]);
    } }
    var cut = document.createElement('canvas'), y = cut.getContext('2d');
    CS.WORLDS.forEach(function (_, si) { steps.push(function () {
      var s = isles[si], l = spots[s.i]; if (!l.length || s.w.id === 'beach') return;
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
    }); });
    // the road
    steps.push(function () {
    var P = new THREE.Vector3(), way = [], n = 0;
    for (var k = 1; k <= isles[10].w.first - 0.01; k += 0.02) {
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
    // a little one, for the corner of the screen
    mini = document.createElement('canvas'); mini.width = Math.round(WW * MINI); mini.height = Math.round(DD * MINI);
    var mc = mini.getContext('2d'); mc.fillStyle = '#4aa4c4'; mc.fillRect(0, 0, mini.width, mini.height); mc.drawImage(c, 0, 0, mini.width, mini.height);
    for (var my = 0; my < mini.height; my++) for (var mx = 0; mx < mini.width; mx++) { var mg = ground(X0 + mx / MINI, Z0 + my / MINI); if (mg < SEA) { mc.fillStyle = mg > -2.3 ? '#7ad4d6' : mg > -4.5 ? '#3f9fc4' : '#2f7fb0'; mc.fillRect(mx, my, 1, 1); } }
    var tx = CS.srgb(new THREE.CanvasTexture(c)); tx.anisotropy = 16;
    done(tx);
    });
  }
  function mesh(pos, uv, idx, mat) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return new THREE.Mesh(g, mat);
  }
  function planLand(steps) {
    var st = CS.platform.mobile ? 1.15 : 0.82, A = Math.round(WW / st), B = Math.round(DD / st), pos = [], uv = [], idx = [], i, j, H = [];
    steps.push(dig);
    for (j = 0; j <= B; j += 20) (function (from, to) {
      steps.push(function () {
        for (var j = from; j < to; j++) for (var i = 0; i <= A; i++) {
          var x = X0 + i / A * WW, z = Z0 + j / B * DD, y = land(x, z);
          H.push(y); pos.push(x, y, z); uv.push(i / A, 1 - j / B);
        }
      });
    })(j, Math.min(B + 1, j + 20));
    steps.push(function () { GX = A; GZ = B; GH = H; });
    paintLand(steps, function (painted) {
    // and, over the edges of it, the shallows: a skin of water that knows how deep it is and how far out, for the light to go down into and the surf to run up
    var sp = [], su = [], si = [], map = {};
    function v(q) { if (map[q] == null) { map[q] = sp.length / 3; sp.push(pos[q * 3], SEA + 0.03, pos[q * 3 + 2]); su.push(offshore(pos[q * 3], pos[q * 3 + 2]), SEA - H[q]); } return map[q]; }
    for (j = 0; j < B; j++) for (i = 0; i < A; i++) {
      var a = j * (A + 1) + i, b = a + 1, c = a + A + 1, d = c + 1, hi = Math.max(H[a], H[b], H[c], H[d]), lo = Math.min(H[a], H[b], H[c], H[d]);
      if (hi > -2.6) idx.push(a, c, b, b, c, d);
      if (hi > -6.2 && lo < SEA + 0.1) si.push(v(a), v(c), v(b), v(b), v(c), v(d));
    }
    var m = mesh(pos, uv, idx, N.terrain(painted));
    m.receiveShadow = true; scene.add(m);
    var w = mesh(sp, su, si, N.shallows()); w.renderOrder = 1; scene.add(w);
    });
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
  function grid(x, z) { return ground(x, z); }
  function buildIsle(s) {
    var w = s.w, L = w.look, kit = CS.scenery.kit(w.id), b = new CS.scenery.Bag(), k, low = CS.platform.mobile, oy = s.sky ? s.y : 0;
    var g = s.g = new THREE.Group();
    g.position.set(s.x, oy, s.z);
    function ground(x, z) { return s.sky ? bump(x + s.x, z + s.z) : grid(x + s.x, z + s.z); }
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
    outline(s, b, 0);
    range(s, b, mx, mz, mine, ground);
    // the planting fills in round both, thinning out into the country
    var put = 0, most = low ? 44 : 96;
    for (k = 0; k < 420 && put < most; k++) {
      var an = k * 2.4, rr = Math.sqrt(hash(k * 3 + s.i * 11)) * (s.sky ? R : k % 3 ? R * 1.25 : 18), px = Math.sin(an) * rr, pz = Math.cos(an) * rr, cl = gap(px, pz);
      if (Math.hypot(px - mx, pz - mz) < 3.3 || cl < 1.35 || !mine(px, pz) || s.range.some(function (q) { return Math.hypot(px + s.x - q.x, pz + s.z - q.z) < q.r * 0.95; })) continue;
      var n = put % 6, wild = rr > R, piece = 'bush';
      if ((n === 0 || wild && n === 2) && (pz < 3.5 || cl > 4)) piece = 'tree';
      else if ((n === 1 || wild && n === 5) && pz < (wild ? 4 : -2) && cl > 2.2) piece = 'tall';
      else if (n === 3 && !wild) piece = 'prop';
      else if (n === 4 && cl < 3) piece = 'lamp';
      var from = b.paint.length, leaves = b.leaf.length;
      stand(b, kit[piece], px, ground(px, pz) - 0.05, pz, piece === 'bush' ? 0.55 : 0.52, put + s.i);
      outline(s, b, from, true, leaves);
      put++;
    }
    CS.scenery.meadow(b, w.id, low ? 200 : 1000, 0.62, function (i) {
      var an = i * 2.4 + 1, rr = Math.sqrt(hash(i * 1.7 + s.i)) * (s.sky ? R : 14), x = Math.sin(an) * rr, z = Math.cos(an) * rr;
      return gap(x, z) < 0.95 || Math.hypot(x - mx, z - mz) < 1.6 || !mine(x, z) ? null : [x, ground(x, z) - 0.03, z];
    });
    if (s.i) approach(s, b);
    if (s.L.cocoa) s.ponds.forEach(function (p) {          // poured in from whichever side has most room, of those that face the road
      var best = -99, x = p.x - s.x, z = p.z - s.z, top = p.y - 0.2, from = b.paint.length;
      for (k = -4; k <= 4; k++) {
        var t = k * 0.2, sx = p.x - Math.sin(t) * (p.r + 0.3), sz = p.z - Math.cos(t) * (p.r + 0.3), room = Math.min(clear(s, sx, sz) - 2, Math.hypot(sx - s.mark.x, sz - s.mark.z) - 3.8, 1) - Math.abs(t) * 0.2;
        if (room > best) { best = room; p.turn = t; }
      }
      b.at(x, z, 1, p.turn, function () {
        CS.scenery.cocoaFall(b, p.r, p.rim = function (a) {
          function bank(w) { for (var d = p.r * 0.6; d < p.r + 1 && ground(x + Math.sin(w) * d, z + Math.cos(w) * d) < top + 0.02;) d += 0.05; return d; }
          for (var w = a + p.turn, d = bank(w), j = -2; j < 3; j++) d = Math.min(d, bank(w + j * 0.2) + Math.abs(j) * 0.14);      // straight across any little gully
          return [d, 0, ground(x + Math.sin(w) * d * 1.13, z + Math.cos(w) * d * 1.13) - top];
        });
      }, top);
      outline(s, b, from);
    });
    b.bake(g, true, 8).forEach(function (m) { if (!low) m.castShadow = true; });
    s.ponds.forEach(function (p, n) {
      var lava = s.L.pool === 'lava', T = p.turn || 0, m = lava ? N.lava(0xff6a1a) : s.L.cocoa ? N.cocoa([p.x - Math.sin(T) * (p.r - 1.8), p.z - Math.cos(T) * (p.r - 1.8)]) : N.sea({ foam: 0.2 });
      if (s.L.cocoa) {
        var fall = new THREE.Mesh(CS.scenery.pour(p.r), N.cocoa());
        fall.position.set(p.x - s.x, p.y - 0.2, p.z - s.z); fall.rotation.y = T; fall.receiveShadow = true; g.add(fall);
      } else if (!lava) { m.color.copy(CS.linear(s.L.pool)); m.roughness = w.id === 'ice' ? 0.12 : 0.22; }
      var d = new THREE.Mesh(new THREE.CircleGeometry(p.r + 1.1, p.rim ? 60 : 26), m);
      if (p.rim) for (var e = d.geometry.attributes.position, v = 1; v < e.count; v++) {      // no further than its bank of cream
        var ea = Math.atan2(e.getX(v), -e.getY(v)), er = p.rim(ea - T)[0] + 0.08;
        e.setXY(v, Math.sin(ea) * er, -Math.cos(ea) * er);
      }
      d.rotation.x = -Math.PI / 2; d.position.set(p.x - s.x, p.y - 0.2, p.z - s.z); g.add(d);
      if (lava) g.add(N.plumeOf(p.x - s.x, p.y, p.z - s.z, 0.8, 4, { lit: 0xc88a70, dim: 0x3a2028, alpha: 0.45, n: 7, seed: n }));
    });
    weather(s, low);
    scene.add(g);
    // the fog over a place not reached yet: no two banks alike
    s.cloud = N.bank(14.5, s.i + 3, low ? 28 : 54, { lit: 0xffffff, dim: w.id === 'galaxy' ? 0x7a70b8 : 0x93a6cc, gain: 1.2, order: 6 });
    s.cloud.position.set(s.x, s.y + 0.6, s.z);
    scene.add(s.cloud);
    // and round the edge of it, a rolling wall of the stuff, down at Biscuit's height
    if (s.sky) return;
    var wall = [], ring = low ? 34 : 60;
    for (k = 0; k < ring * 2; k++) {
      var wa = k / ring * 6.283 + hash(k) * 0.08, wr = 11.6 + hash(k * 3 + s.i) * 1.5 - (k >= ring ? 1.2 : 0), wx = Math.sin(wa) * wr, wz = Math.cos(wa) * wr;
      wall.push([wx, Math.max(grid(wx + s.x, wz + s.z), SEA) - s.y - 0.6 + (k >= ring ? 2.1 : 0.6) + hash(k * 7) * 0.7, wz, 1.9 + hash(k * 5) * 0.9, 0.95]);
    }
    s.wall = N.fog(wall, { lit: 0xffffff, dim: 0xa8b6d6, gain: 1.2, order: 6 });
    s.wall.position.copy(s.cloud.position); scene.add(s.wall);
  }
  /* A range of mountains, for the lands that are made of them: as many as will
     fit round the edges without standing in anybody's road. */
  function range(s, b, mx, mz, mine, ground) {
    s.range = [];
    var want = { thunder: 9, ice: 9, fire: 5 }[s.id] || 0;
    for (var k = 0; k < 500 && s.range.length < want; k++) {
      var a = k * 2.4 + s.i, d = 6.5 + hash(k * 3 + s.i) * 11, z = 0.36 + hash(k * 7 + s.i) * 0.2 - Math.floor(k / 170) * 0.09, r = 6.4 * z, x = s.x + Math.sin(a) * d, y = s.z + Math.cos(a) * d;
      if (roadGap(x, y) < r + 0.9 || Math.hypot(x - s.mark.x, y - s.mark.z) < r + 3.6 || !mine(x - s.x, y - s.z)) continue;
      if (s.range.some(function (q) { return Math.hypot(q.x - x, q.z - y) < (q.r + r) * 0.72; }) || s.ponds.some(function (p) { return Math.hypot(p.x - x, p.z - y) < p.r + r; })) continue;
      var foot = 9, wet = 0;
      for (var n = 0; n < 8; n++) { var h = ground(x - s.x + Math.sin(n * 0.785) * r * 0.8, y - s.z + Math.cos(n * 0.785) * r * 0.8); foot = Math.min(foot, h); if (h < SEA + 0.2) wet++; }
      if (wet > 1) continue;
      s.range.push({ x: x, z: y, r: r });
      var from = b.paint.length;
      b.at(x - s.x, y - s.z, z, 0, function (bag) { CS.mountain(bag, k, s.id); }, Math.max(foot, SEA - 0.4) - 0.35);
      outline(s, b, from, true, b.leaf.length);
    }
  }
  /* The small islands: a few trees and stones each, and nobody home. */
  function buildIslets() {
    var b = new CS.scenery.Bag(), low = CS.platform.mobile, g = new THREE.Group();
    ISLETS.forEach(function (q, n) {
      var kit = CS.scenery.kit(q[3]), most = Math.round(q[2] * 2), put = 0;
      for (var k = 0; k < 40 && put < most; k++) {
        var a = k * 2.4 + n, d = Math.sqrt(hash(k + n * 9)) * q[2] * 0.8, x = q[0] + Math.sin(a) * d, z = q[1] + Math.cos(a) * d, y = ground(x, z);
        if (y < SEA + 0.4) continue;
        stand(b, kit[put % 3 === 2 ? 'bush' : put % 3 === 1 && q[2] > 3 ? 'prop' : 'tree'], x, y - 0.05, z, 0.62, put + n); put++;
      }
      if (!low) CS.scenery.meadow(b, q[3], Math.round(q[2] * 22), 0.62, function (i) {
        var a = i * 2.4, d = Math.sqrt(hash(i * 1.7 + n)) * q[2], x = q[0] + Math.sin(a) * d, z = q[1] + Math.cos(a) * d, y = ground(x, z);
        return y < SEA + 0.6 ? null : [x, y - 0.03, z];
      });
    });
    b.bake(g, true, 14).forEach(function (m) { if (!low) m.castShadow = true; });
    scene.add(g);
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
      for (k = 0; k < 9; k++) [0, 1].forEach(function (f) { at(Math.abs(f - k / 8 * 0.06)); l.push([P.x + (hash(k + f * 4) - 0.5) * 2, P.y - 0.25, P.z, (f ? 0.9 : 0.4) + hash(k * 3 + f) * (f || 0.4), f ? 0.75 : 0.4]); });
      s.g.add(N.fog(l, { dim: 0xc8b8f0 }));
    } else if (w.by === 'frog') {
      [w.a, w.z].forEach(function (e, j) {             // a lily pad with landing lights, at both ends
        var i = j ? s : isles[s.i - 1], x = CS.lerp(w.e[0], w.b[0], e) - s.x, z = CS.lerp(w.e[1], w.b[1], e) - s.z, y = i.y - s.y;
        b.cyl(1.75, 1.6, 0.2, 0x4f9a44, x, y + 0.02, z, { seg: 34 }); b.ring(1.72, 0.07, 0, 0x8ad070, x, y + 0.12, z, { rx: 1.5708 });
        for (k = 0; k < 8; k++) b.box(1.4, 0.02, 0.06, 0x8ad070, x + Math.cos(k * 0.785) * 0.85, y + 0.13, z + Math.sin(k * 0.785) * 0.85, { ry: -k * 0.785 });
        for (k = 0; k < 10; k++) b.ball(0.08, 0.08, 0.08, k % 2 ? 0xff8ad0 : 0xffe07a, x + Math.sin(k * 0.628) * 1.7, y + 0.2, z + Math.cos(k * 0.628) * 1.7, { glow: true });
      });
      // the worlds he passes on the way, seen only from out there
      var b2 = new CS.scenery.Bag();
      [[0.24, -9, -5, 2.6, 0xff9a6a, 0xffd0a0, 1], [0.4, 10, -3, 3.6, 0x6ab8e8, 0xc0ecff, 0], [0.55, -12, 5, 4.4, 0xb07ae0, 0xe8c8ff, 1], [0.7, 11, -7, 2.4, 0x7ad8a0, 0xd8ffd0, 0], [0.8, -9, -4, 1.8, 0xf07aa0, 0xffd0e0, 0]].forEach(function (q, n) {
        at(q[0]); var x = P.x + Math.cos(ry) * q[1], z = P.z - Math.sin(ry) * q[1], y = P.y + q[2];
        b2.move(x, y, z, function (c) {
          c.ball(q[3], q[3], q[3], q[4], 0, 0, 0, { k: 'icing' });
          for (var j = 0; j < 4; j++) { var h = -0.6 + j * 0.4, r = Math.sqrt(1 - h * h) * q[3]; c.ring(r * 0.985, q[3] * 0.045, 0, CS.shade(q[5], -j * 12), 0, h * q[3], 0, { rx: 1.5708 }); }
          if (q[6]) { c.ring(q[3] * 1.55, q[3] * 0.09, 0, q[5], 0, 0, 0, { rx: 1.5708 }); c.ring(q[3] * 1.8, q[3] * 0.05, 0, q[4], 0, 0, 0, { rx: 1.5708 }); }
        }, function (o, t) { o.rotation.set(0.35, t * 0.1 + n, 0.2); });
      });
      s.passing = new THREE.Group(); b2.bake(s.passing); s.g.add(s.passing);
    }
  }

  /* ------------------------------------------------------- boat and frog */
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
    // the Big Frog of the Bog, spaceship form: Biscuit rides under the glass on his back
    var F = CS.models.frogship();
    ship = F.group; ship.rotation.order = 'YXZ'; ship.userData.f = F; ship.userData.on = 0;
    ship.scale.setScalar(0.82); ship.traverse(function (o) { if (o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial) shade(o); });
    var puffs = []; for (k = 0; k < PUFFS; k++) puffs.push([0, -50, 0, 0.1, 0]);
    trail = N.fog(puffs, { lit: 0xffffff, dim: 0xb0a4d8, order: 6 });
    trail.userData.n = 0; trail.userData.wait = 0; trail.userData.age = puffs.map(function () { return 9; });
    // space itself, seen through a hole in the sky
    nebula = new THREE.Mesh(new THREE.CircleGeometry(1, 48), N.nebula(0x0a0620, 0x5a3ac0));
    nebula.rotation.x = -Math.PI / 2; nebula.renderOrder = 3; nebula.frustumCulled = false; nebula.userData.k = 0;
    [boat, ship, trail, nebula].forEach(function (o) { scene.add(o); });
  }
  /* k = 0 is a solid bank of fog, k = 1 is blown clean away. */
  function part(s, k) { s.cloud.userData.u.csPart.value = k; if (s.wall) s.wall.userData.u.csPart.value = k; }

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
      } else if (open) {                           // a sandwich, grander at every stop
        p.tall = CS.scenery.snack(b, CS.worldOf(n).id, CS.spotOf(n), 0.145);
      } else {                                     // a padlock
        b.box(0.46, 0.36, 0.2, 0x6a6a78, 0, 0.34, 0);
        b.ring(0.15, 0.05, Math.PI, 0x6a6a78, 0, 0.5, 0);
      }
      // what is on the plate comes off it while Biscuit is standing there
      p.top = new THREE.Group(); g.add(p.top);
      b.bake(p.top, true);
      if (done) { var sp = starSprite(st.done[n]); sp.position.set(0, boss ? 1.75 : 1.1, 0); p.top.add(sp); p.star = sp; }
      scene.add(g);
    }
    p.g.visible = CS.worldIndexOf(n) <= CS.worldIndexOf(st.reached);
  }

  /* --------------------------------------------------------------- build */
  /* It is a big drawing, so it is made in a dozen or two short steps: a few
     at a time behind the front page, or all at once if somebody cannot wait. */
  var steps = null, waiters = [];
  function step() { var f = steps.shift(); if (f) f(); if (!steps.length) built = true; }
  function build() { if (built) return; if (!steps) plan(); while (steps.length) step(); }
  function plan() {
    steps = [setUp, lay];
    // each kind of ground is a picture of its own, painted once and kept
    CS.WORLDS.forEach(function (w) { steps.push(function () { N.groundMap(w.id, CS.scenery.turf(w.id)); }); });
    planLand(steps);
    CS.WORLDS.forEach(function (w, i) { steps.push(function () { buildIsle(isles[i], i); }); });
    steps.push(buildIslets, buildRides, finish);
  }
  function setUp() {
    hash = CS.scenery.hash; N = CS.nature;
    scene = new THREE.Scene();
    scene.environment = N.sky || null;
    cam = new THREE.PerspectiveCamera(38, 1, 0.25, 1800);
    hemi = new THREE.HemisphereLight(CS.linear(0xfff6e6), CS.linear(0x8a90a8), 0.74);
    sun = new THREE.DirectionalLight(CS.linear(0xffe6bc), 1.15);
    scene.add(hemi); scene.add(sun); scene.add(sun.target);
    if (!CS.platform.mobile) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
      var sc = sun.shadow.camera;
      sc.left = sc.bottom = -17; sc.right = sc.top = 17; sc.near = 1; sc.far = 90;
    }
    scene.background = bg;
    scene.fog = new THREE.Fog(0xffffff, 40, 95);
    sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), N.sea({ foam: 0.5, swell: true }));
    sea.material.color = seaC; sea.rotation.x = -Math.PI / 2; sea.position.set(0, SEA, -40);
    scene.add(sea);
    // the kitchen's sky, with colours of its own: haze is painted on last, just as
    // it is, so the sky has to be too or there is a seam along the horizon
    sky = N.dome();
    var sm = sky.material, su = {}; for (var k in sm.uniforms) su[k] = sm.uniforms[k];
    skyU = { csTop: { value: new THREE.Color() }, csLow: { value: bg }, csPuff: { value: new THREE.Color(0xffffff) }, csAmt: { value: 1 }, csStar: { value: 0 } };
    for (k in skyU) su[k] = skyU[k];
    sky.material = new THREE.ShaderMaterial({ uniforms: su, vertexShader: sm.vertexShader, fragmentShader: sm.fragmentShader.replace('#include <tonemapping_fragment>', '').replace('#include <encodings_fragment>', ''), side: THREE.BackSide, depthWrite: false });
    scene.add(sky);
  }
  function finish() {
    for (var n = 1; n <= CS.LEVEL_COUNT; n++) {
      plates[n] = { at: curve(n, new THREE.Vector3()) };
      plates[n].at.y -= 0.04;
    }
    chef = CS.models.chef(); CS.models.cape(chef); chef.parts.tail.visible = false;      /* tucked under the cape */ chef.group.scale.setScalar(SIZE);
    shadow = CS.models.blobShadow();
    princess = CS.models.princess();
    bubble = CS.models.bubble(1.35);
    var pb = new CS.scenery.Bag();
    pb.cone(0.28, 0.6, 0xff4a5a, 0, 0, 0, { rx: Math.PI, glow: true, seg: 12 });
    pb.ball(0.3, 0.2, 0.3, 0xff4a5a, 0, 0.32, 0, { glow: true });
    pin = new THREE.Group(); pb.bake(pin);
    [chef.group, shadow, princess.group, bubble, pin].forEach(function (o) { scene.add(o); });
    // the light over the newest plate: a soft shaft, always turned to face you
    var bc = document.createElement('canvas'), bx = bc.getContext('2d'); bc.width = 64; bc.height = 128;
    var bg1 = bx.createLinearGradient(0, 0, 64, 0); [[0, 0], [0.3, 0.22], [0.5, 1], [0.7, 0.22], [1, 0]].forEach(function (s) { bg1.addColorStop(s[0], 'rgba(255,226,140,' + s[1] + ')'); });
    bx.fillStyle = bg1; bx.fillRect(0, 0, 64, 128); bx.globalCompositeOperation = 'destination-in';
    var bg2 = bx.createLinearGradient(0, 0, 0, 128); bg2.addColorStop(0, 'rgba(0,0,0,0)'); bg2.addColorStop(0.6, 'rgba(0,0,0,0.7)'); bg2.addColorStop(0.96, 'rgba(0,0,0,1)'); bg2.addColorStop(1, 'rgba(0,0,0,0)'); bx.fillStyle = bg2; bx.fillRect(0, 0, 64, 128);
    beam = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 20), new THREE.MeshBasicMaterial({ map: CS.srgb(new THREE.CanvasTexture(bc)), transparent: true, depthWrite: false, fog: false }));
    beam.geometry.translate(0, 9.8, 0); beam.renderOrder = 6;
    scene.add(beam);
    buildDust();
    hide();
  }

  /* ------------------------------------------------------ what is underfoot
     `floor` is the height Biscuit would stand at: the ground as it is drawn,
     or a pier, the rainbow, a plate or a raft of cloud if he is near enough
     to its level to step up on it.                                          */
  var GX = 0, GZ = 0, GH = null;
  function ground(x, z) {
    var a = (x - X0) / WW * GX, b = (z - Z0) / DD * GZ, i = Math.floor(a), j = Math.floor(b);
    if (i < 0 || j < 0 || i >= GX || j >= GZ) return -6.2;
    a -= i; b -= j;
    var k = j * (GX + 1) + i, A = GH[k], B = GH[k + 1], C = GH[k + GX + 1], D = GH[k + GX + 2];
    return a + b < 1 ? A + (B - A) * a + (C - A) * b : D + (C - D) * (1 - a) + (B - D) * (1 - b);
  }
  function rim(s, x, z) {
    var dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz) || 1;
    return d < 11.2 * (0.92 + (vn(dx / d * 1.6 + 5, dz / d * 1.6 + s.i) - 0.5) * 0.34) - 0.1;
  }
  function known(i) { return i <= CS.worldIndexOf(CS.econ.state.reached); }
  function floor(x, z, y) {
    var h = ground(x, z), i, s, w, q;
    function up(v) { if (v > h && v <= y + 0.55) h = v; }
    for (i = 1; i < 12; i++) {
      s = isles[i];
      if (!known(i)) continue;
      if (s.sky && rim(s, x, z)) up(s.y + bump(x, z) + (clear(s, x, z) < 0.5 ? 0.08 : 0));
      if (s.by !== 'boat' && s.by !== 'rainbow' && s.by !== 'frog') continue;
      w = crossing(i - 1);
      var dx = w.b[0] - w.e[0], dz = w.b[1] - w.e[1], l = Math.hypot(dx, dz), k = ((x - w.e[0]) * dx + (z - w.e[1]) * dz) / l / l, o = ((x - w.e[0]) * dz - (z - w.e[1]) * dx) / l;
      if (s.by === 'boat') {
        if (Math.abs(o) < 0.78 && (k > w.a - 0.045 && k < w.a + 0.12 || k > w.z - 0.12 && k < w.z + 0.045)) up(Math.max(DECK, land(x, z) + 0.1) - 0.04);
      } else if (s.by === 'rainbow') {
        if (Math.abs(o) < 0.95 && k > 0 && k < 1) up(span(i - 1, k, tmp3).y - 0.08 - o * o * 0.12);
      } else [w.a, w.z].forEach(function (e, n) {
        q = Math.hypot(x - CS.lerp(w.e[0], w.b[0], e), z - CS.lerp(w.e[1], w.b[1], e));
        if (q < 1.75) up((n ? s.y : isles[i - 1].y) + 0.12);
      });
    }
    for (i = 1; i <= CS.LEVEL_COUNT; i++) {
      q = plates[i];
      if (Math.abs(q.at.x - x) < 1.4 && Math.abs(q.at.z - z) < 1.4 && Math.hypot(q.at.x - x, q.at.z - z) < (CS.isBossLevel(i) ? 1.35 : 0.92)) up(q.at.y + 0.14);
    }
    return h;
  }
  /* The water he would float in, if the floor is far enough under it. */
  function water(x, z) {
    for (var i = 0; i < ponds.length; i++) {
      var p = ponds[i];
      if (Math.hypot(x - p.x, z - p.z) < p.r + 1.1) return { y: p.y - 0.2, lava: p.lava };
    }
    return { y: SEA, sea: true };
  }

  /* --------------------------------------------------- what is in the way
     Every trunk, boulder and wall that was planted left its outline here:
     a circle, or a box for anything long and straight.                      */
  var solid = {}, CELL = 3;
  function keep(c) {
    var r = c.r || 0, x0 = c.r ? c.x - r : c.x0, x1 = c.r ? c.x + r : c.x1, z0 = c.r ? c.z - r : c.z0, z1 = c.r ? c.z + r : c.z1;
    for (var i = Math.floor((x0 - 0.4) / CELL); i <= Math.floor((x1 + 0.4) / CELL); i++) for (var j = Math.floor((z0 - 0.4) / CELL); j <= Math.floor((z1 + 0.4) / CELL); j++) (solid[i + ',' + j] = solid[i + ',' + j] || []).push(c);
  }
  var box = new THREE.Box3(), box2 = new THREE.Box3();
  /* Outline what was added to bag `b` since `from`. whole: treat it all as
     one thing (a tree); otherwise each piece stands for itself (a castle). */
  function outline(s, b, from, whole, leaves) {
    var oy = s.sky ? s.y : 0, any = false;
    function put(B, lens) {
      var sx = B.max.x - B.min.x, sz = B.max.z - B.min.z, cx = (B.max.x + B.min.x) / 2 + s.x, cz = (B.max.z + B.min.z) / 2 + s.z, c = { y0: B.min.y + oy, y1: B.max.y + oy, lens: lens };
      if (Math.max(sx, sz) < 0.1) return;
      if (Math.max(sx, sz) < 1.6 * Math.min(sx, sz) || whole) { c.x = cx; c.z = cz; c.r = Math.min(sx, sz) * 0.44; }
      else { c.x0 = cx - sx * 0.47; c.x1 = cx + sx * 0.47; c.z0 = cz - sz * 0.47; c.z1 = cz + sz * 0.47; }
      keep(c);
    }
    box2.makeEmpty();
    for (var i = from; i < b.paint.length; i++) {
      var m = b.paint[i]; m.updateMatrix();
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      box.copy(m.geometry.boundingBox).applyMatrix4(m.matrix);
      var g = (s.sky ? bump(s.x, s.z) : ground((box.min.x + box.max.x) / 2 + s.x, (box.min.z + box.max.z) / 2 + s.z));
      if (box.max.y < g + 0.3) continue;                                    // low enough to step on
      if (box.min.y > g + 0.45) { if (Math.max(box.max.x - box.min.x, box.max.z - box.min.z) > 0.7) put(box, true); continue; }      // over his head: only the camera minds
      if (whole) { box2.union(box); any = true; } else put(box);
    }
    if (any) put(box2);
    // a crown of leaves is nothing to him, but the camera should stay out of it
    box2.makeEmpty(); any = false;
    for (i = leaves; whole && i < b.leaf.length; i++) {
      m = b.leaf[i]; m.updateMatrix();
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      box2.union(box.copy(m.geometry.boundingBox).applyMatrix4(m.matrix)); any = true;
    }
    if (any && box2.max.y - box2.min.y > 0.9) put(box2, true);
  }
  /* Push a spot out of anything solid; r is how wide the one pushing is. */
  function shove(p, r) {
    for (var n = 0; n < 2; n++) {
      var l = solid[Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL)];
      if (!l) return;
      for (var i = 0; i < l.length; i++) {
        var c = l[i], dx, dz, d;
        if (c.lens || p.y > c.y1 - 0.08 || p.y + 0.8 < c.y0) continue;
        if (c.r) {
          dx = p.x - c.x; dz = p.z - c.z; d = Math.hypot(dx, dz);
          if (d < c.r + r) { if (d < 1e-4) { dx = 1; d = 1; } p.x = c.x + dx / d * (c.r + r); p.z = c.z + dz / d * (c.r + r); }
        } else if (p.x > c.x0 - r && p.x < c.x1 + r && p.z > c.z0 - r && p.z < c.z1 + r) {
          var a = p.x - c.x0 + r, b = c.x1 + r - p.x, e = p.z - c.z0 + r, f = c.z1 + r - p.z, m = Math.min(a, b, e, f);
          if (m === a) p.x = c.x0 - r; else if (m === b) p.x = c.x1 + r; else if (m === e) p.z = c.z0 - r; else p.z = c.z1 + r;
        }
      }
    }
  }
  function blocked(x, z, r, y) {
    var p = { x: x, y: y, z: z }; shove(p, r);
    return Math.hypot(p.x - x, p.z - z) > 0.01;
  }

  /* ------------------------------------------------- folk, eggs and chests */
  var EGG = 3, HOARD = 15;            // dollars an egg is worth, and the chest three of them open
  var eggs = [], chests = [], folk = [];
  function has(k) { return CS.econ.state.seen.indexOf(k) >= 0; }
  function mark(k) { if (!has(k)) CS.econ.state.seen.push(k); }
  function eggsIn(i) { return [0, 1, 2].filter(function (k) { return has('egg' + i + '-' + k); }).length; }
  /* Everywhere in a land that can be walked to from its road, as a set of
     half-step squares. Nothing is ever hidden outside it. */
  function walkable(s, far) {
    var seen = {}, list = [], st = 0.5;
    function h(x, z) { return s.sky ? s.y + bump(x, z) : ground(x, z); }
    s.pts.forEach(function (q) { list.push([Math.round((q[0] - s.x) / st), Math.round((q[1] - s.z) / st)]); });
    while (list.length) {
      var c = list.pop(), id = c[0] + ',' + c[1], x = s.x + c[0] * st, z = s.z + c[1] * st, y = h(x, z);
      if (seen[id]) continue;
      seen[id] = true;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var a = x + d[0] * st, b = z + d[1] * st, e = h(a, b);
        if (seen[(c[0] + d[0]) + ',' + (c[1] + d[1])] || Math.hypot(a - s.x, b - s.z) > far || e - y > st * 1.5 || !s.sky && e < SEA - 0.3 || blocked(a, b, 0.3, e + 0.05)) return;
        list.push([c[0] + d[0], c[1] + d[1]]);
      });
    }
    return function (x, z) { return seen[Math.round((x - s.x) / st) + ',' + Math.round((z - s.z) / st)]; };
  }
  function hide() {
    isles.forEach(function (s) {
      var far = s.sky ? 8.4 : 8.1, spots = [], x, z, y, k, n, can = walkable(s, far + 1);
      for (n = 0; n < 700; n++) {
        var a = n * 2.399 + s.i, d = Math.sqrt((n + 0.5) / 700) * far;
        x = s.x + Math.sin(a) * d; z = s.z + Math.cos(a) * d; y = s.sky ? s.y + bump(x, z) : ground(x, z);
        if (!s.sky && y < SEA + 0.35 || !can(x, z) || blocked(x, z, 0.5, y + 0.1)) continue;
        if (!s.sky && (Math.abs(ground(x + 0.5, z) - ground(x - 0.5, z)) > 1.1 || Math.abs(ground(x, z + 0.5) - ground(x, z - 0.5)) > 1.1)) continue;
        if (s.ponds.some(function (p) { return Math.hypot(p.x - x, p.z - z) < p.r + 1.3; })) continue;
        spots.push({ x: x, y: y, z: z, road: clear(s, x, z), mark: Math.hypot(x - s.mark.x, z - s.mark.z), plate: plates.reduce(function (m, q) { return Math.min(m, Math.hypot(q.at.x - x, q.at.z - z)); }, 99) });
      }
      var used = [];
      function pick(score) {
        var best = null, bv = -1e9;
        spots.forEach(function (p) {
          var v = score(p);
          used.forEach(function (o) { if (Math.hypot(o.x - p.x, o.z - p.z) < 2.6) v -= 99; });
          if (v > bv) { bv = v; best = p; }
        });
        used.push(best);
        return best;
      }
      var c = pick(function (p) { return (p.road < 1.7 ? -50 : 0) - p.road - Math.abs(p.mark - 3.4) * 1.5; });
      chests.push(chest(s, c));
      [function (p) { return p.road - (p.mark < 2 ? 9 : 0) - Math.abs(p.mark - 3) * 0.8; },       // round the back of the landmark
        function (p) { return p.road + p.mark * 0.5; },                                             // out in the wilds
        function (p) { return (p.road < 1.5 ? -9 : 0) + p.y * 2.2 + p.road * 0.3; }                 // up high
      ].forEach(function (f, k) { eggs.push(egg(s, pick(f), k)); });
      for (k = 0; k < 3; k++) {
        var q = s.pts[5 + k * 8];
        folk.push({ s: s, k: k, home: pick(function (p) { return -Math.hypot(p.x - q[0], p.z - q[1]) - (p.road < 1.5 ? 20 : 0) - (p.plate < 2.6 ? 20 : 0); }) });
      }
    });
  }
  function egg(s, p, k) {
    var g = new THREE.Group(), b = new CS.scenery.Bag(), e = { g: g, s: s, k: k, id: 'egg' + s.i + '-' + k, x: p.x, y: p.y, z: p.z };
    b.still = true;
    b.ball(0.17, 0.23, 0.17, 0xffc83a, 0, 0, 0, { k: 'gloss' }); b.ball(0.175, 0.05, 0.175, 0xfff2b0, 0, 0.02, 0, { k: 'gloss' });
    for (var n = 0; n < 4; n++) b.ball(0.028, 0.028, 0.028, 0xfff6c8, Math.sin(n * 1.571) * 0.34, Math.cos(n * 2.1) * 0.14, Math.cos(n * 1.571) * 0.34, { glow: true });
    b.bake(g); scene.add(g);
    return e;
  }
  function chest(s, p) {
    var g = new THREE.Group(), lid = new THREE.Group(), b = new CS.scenery.Bag(), W = 0xb0703a, G = 0xf2c14e;
    b.still = true;
    b.box(0.86, 0.4, 0.56, W, 0, 0.2, 0, { k: 'plank' }); b.box(0.9, 0.06, 0.6, G, 0, 0.05, 0, { k: 'gloss' });
    [-0.3, 0.3].forEach(function (x) { b.box(0.08, 0.42, 0.6, G, x, 0.21, 0, { k: 'gloss' }); });
    b.ball(0.32, 0.08, 0.18, 0xffe07a, 0, 0.36, 0, { glow: true });
    b.bake(g, true);
    b.box(0.88, 0.2, 0.58, W, 0, 0.1, 0.28, { k: 'plank', round: 0.09 }); b.box(0.1, 0.22, 0.62, G, 0, 0.1, 0.28, { k: 'gloss' }); b.ball(0.08, 0.09, 0.05, 0xfff0b0, 0, 0.02, 0.6, { k: 'gloss' });
    b.bake(lid, true);
    lid.position.set(0, 0.4, -0.28); g.add(lid);
    // it faces the road
    var q = s.pts.reduce(function (m, o) { return Math.hypot(o[0] - p.x, o[1] - p.z) < Math.hypot(m[0] - p.x, m[1] - p.z) ? o : m; });
    g.position.set(p.x, p.y - 0.03, p.z); g.rotation.y = Math.atan2(q[0] - p.x, q[1] - p.z); g.scale.setScalar(0.85);
    scene.add(g); keep({ x: p.x, z: p.z, r: 0.36, y0: p.y - 1, y1: p.y + 0.5 });
    return { g: g, lid: lid, s: s, id: 'chest' + s.i, x: p.x, y: p.y, z: p.z, open: 0 };
  }
  /* The locals are dressed the first time Biscuit gets near them. */
  function dress(f) {
    var w = f.s.w, c = CS.models.customer(CS.folkIndex(w.folk[f.k]), 7 + f.k * 5 + f.s.i);
    f.g = c.group; f.parts = c.parts; f.x = f.home.x; f.z = f.home.z; f.y = f.home.y; f.yaw = f.k * 2; f.wait = 1 + f.k; f.t = f.k * 2;
    if (f.parts.mark) f.parts.mark.visible = false;
    f.g.scale.setScalar(0.62);
    f.shadow = CS.models.blobShadow(); f.shadow.scale.setScalar(0.5);
    scene.add(f.g); scene.add(f.shadow);
  }
  function stroll(f, dt) {
    var d = Math.hypot(f.home.x - P.x, f.home.z - P.z) + Math.abs(f.home.y - P.y) * 0.5, on = known(f.s.i) && d < 26 && zoomK < 0.5;
    if (on && !f.g) dress(f);
    if (!f.g) return;
    f.g.visible = f.shadow.visible = on;
    if (!on) return;
    f.t += dt;
    var near = Math.hypot(f.x - P.x, f.z - P.z) < 2.2 && !trip, go = false, want = f.yaw, p = f.parts;
    if (near) want = Math.atan2(P.x - f.x, P.z - f.z);
    else if ((f.wait -= dt) < 0) {
      if (!f.to) { var a = hash(f.t + f.k) * 6.28; f.to = [f.home.x + Math.sin(a) * 0.8, f.home.z + Math.cos(a) * 0.8]; }
      var dx = f.to[0] - f.x, dz = f.to[1] - f.z, l = Math.hypot(dx, dz);
      if (l < 0.1 || f.wait < -4) { f.to = null; f.wait = 1.5 + hash(f.t) * 4; }
      else {
        var q = { x: f.x + dx / l * dt * 0.7, y: f.y, z: f.z + dz / l * dt * 0.7 };
        shove(q, 0.25); f.x = q.x; f.z = q.z; want = Math.atan2(dx, dz); go = true;
      }
    }
    f.y = f.s.sky ? f.s.y + bump(f.x, f.z) : Math.max(ground(f.x, f.z), SEA - 0.1);
    f.yaw += wrap(want - f.yaw) * Math.min(1, dt * 6);
    var sw = go ? Math.sin(f.t * 10) : 0;
    f.g.position.set(f.x, f.y + (go ? Math.abs(sw) * 0.05 : Math.abs(Math.sin(f.t * 2)) * 0.015), f.z); f.g.rotation.set(0, f.yaw, sw * 0.05);
    p.legL.rotation.x = sw * 0.7; p.legR.rotation.x = -sw * 0.7;
    if (p.armR) p.armR.rotation.z = near ? 2.3 + Math.sin(f.t * 9) * 0.35 : 0.1; if (p.armL) p.armL.rotation.z = -0.1;
    if (near && !f.met) CS.audio.voice(p.species.look, 0.5);
    f.met = near;
    f.shadow.position.set(f.x, f.y + 0.03, f.z);
  }

  /* ------------------------------------------------------- Biscuit himself
     The same waddle, flap, glide and dash as in the kitchen, but smaller
     against a much bigger world, and steered from behind.                   */
  var SIZE = 0.62, RUN = 5.4, SPRINT = 8.2, GRAV = 17, HOP = 5.9, FLAP = 4.9, FLAPS = 2, FALL = 1.5;
  var P = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, on: true, flaps: 2, dash: 0, cool: 0, squash: 0, swim: false };
  var safe = { x: 0, y: 0, z: 0, t: 0 }, held = false, trip = null, auto = null, warping = 0;
  var spot = 1, near = 0, aim = null, talk = null, where = 0, fogT = 0;
  var farK = 1, farX = 0, farZ = 0;             // the whole map: how much of it is in view, and where
  var camYaw = 0, tilt = 0.36, reach = 1, boom = 1, drag = null, dragT = 9;
  var tmp3 = new THREE.Vector3();
  function wrap(a) { return ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; }
  function at() { return spot; }
  function busy() { return !!reveal || !!trip || warping > 0; }

  /* Which land is this? */
  function landAt(x, z, y) {
    var best = 0, bd = 1e9;
    isles.forEach(function (s) {
      var d = Math.hypot(x - s.x, z - s.z);
      if (s.sky) d = y > s.y - 2.5 && d < 13 ? 0 : 1e9;
      if (d < bd) { bd = d; best = s.i; }
    });
    return best;
  }
  function place(n) {
    var p = plates[n].at, q = n < CS.LEVEL_COUNT ? curve(n + 0.35, tmp2) : isles[11];
    P.x = p.x; P.z = p.z; P.y = floor(P.x, P.z, p.y + 0.3); P.vx = P.vz = P.vy = 0; P.on = true; P.flaps = FLAPS;
    yaw = Math.atan2(q.x - p.x, q.z - p.z); camYaw = wrap(yaw + Math.PI);
    safe.x = P.x; safe.y = P.y; safe.z = P.z;
    spot = n; auto = null; trip = null; look = null; fresh = true; Q.t = 0;
    where = landAt(P.x, P.z, P.y); title();
  }
  /* Can he move from where he is to (x, z)? */
  function open(x, z) {
    var r = CS.worldIndexOf(CS.econ.state.reached), i, s, d;
    for (i = r + 1; i < 12; i++) {
      s = isles[i]; if (s.sky) continue;
      d = Math.hypot(x - s.x, z - s.z);
      if (d < 15 && d < Math.hypot(P.x - s.x, P.z - s.z)) {
        if (fogT <= 0) { fogT = 5; CS.audio.error(); CS.ui.toast('The fog is too thick. Feed ' + CS.WORLDS[r].boss.name + ' to clear it', 'info'); }
        return false;
      }
    }
    var f = floor(x, z, P.y), h = f - P.y, l = Math.hypot(x - P.x, z - P.z);
    if (!P.on) return h < 0.3;
    if (h > 0.05 && h / Math.max(l, 0.02) > 1.9 && f > SEA + 0.1) return false;                // too steep to climb
    return !(f < SEA - 1.5 && P.y < SEA + 1.2);                                                // out of his depth
  }
  function travel(dx, dz) {
    if (open(P.x + dx, P.z + dz)) { P.x += dx; P.z += dz; }
    else if (Math.abs(dx) > 1e-5 && open(P.x + dx, P.z)) { P.x += dx; P.vz *= 0.5; }
    else if (Math.abs(dz) > 1e-5 && open(P.x, P.z + dz)) { P.z += dz; P.vx *= 0.5; }
    else { P.vx *= 0.3; P.vz *= 0.3; }
    shove(P, 0.24);
    // nor through the frog, wherever he is parked
    var rx = P.x - ship.position.x, rz = P.z - ship.position.z, rd = Math.hypot(rx, rz);
    if (ship.visible && rd < 1.3 && rd > 0.01 && Math.abs(P.y - ship.position.y) < 2) { P.x += rx / rd * (1.3 - rd); P.z += rz / rd * (1.3 - rd); }
  }
  function run(dt, ix, iz) {
    var len = Math.min(1, Math.hypot(ix, iz)), mx = 0, mz = 0;
    if (len > 0.12) {
      auto = null;
      var f = Math.hypot(ix, iz), a = ix / f * len, b = iz / f * len;
      mx = Math.cos(camYaw) * a + Math.sin(camYaw) * b; mz = -Math.sin(camYaw) * a + Math.cos(camYaw) * b;
    } else if (auto) {                    // sent there with a tap
      var ax = auto.x - P.x, az = auto.z - P.z, al = Math.hypot(ax, az);
      auto.t += dt;
      if (al < 0.4 || auto.t > 0.8 && Math.hypot(P.vx, P.vz) < 0.6 || auto.t > 12) auto = null;
      else { mx = ax / al; mz = az / al; len = 1; }
    }
    if (len <= 0.12 && !auto) len = 0;
    P.cool = Math.max(0, P.cool - dt); fogT -= dt;
    P.dash = Math.max(0, P.dash - dt);
    var top = P.swim ? 2.6 : P.dash > 0 ? SPRINT * 1.25 : RUN, k = Math.min(1, dt * (P.on ? 13 : 5));
    if (P.dash > 0 && len === 0) { mx = Math.sin(yaw); mz = Math.cos(yaw); }
    P.vx += (mx * top - P.vx) * k; P.vz += (mz * top - P.vz) * k;
    var speed = Math.hypot(P.vx, P.vz);
    // in small steps, so a sprint cannot carry him through a fence
    var steps = Math.ceil(speed * dt / 0.12) || 1;
    for (var n = 0; n < steps && speed > 0.01; n++) travel(P.vx * dt / steps, P.vz * dt / steps);
    if (speed > 0.3) yaw += wrap(Math.atan2(P.vx, P.vz) - yaw) * Math.min(1, dt * 13);

    // up and down
    var g = floor(P.x, P.z, P.y), w = water(P.x, P.z), was = P.on, wet = g < w.y - 0.2;
    if (wet) g = w.y - 0.2;
    if (P.on && P.y - g < 0.42 && P.vy <= 0) { P.y = g; P.vy = 0; }
    else {
      P.vy -= GRAV * dt;
      if (held && P.vy < -FALL) P.vy = -FALL;
      P.y += P.vy * dt; P.on = false;
      if (P.y <= g && P.vy <= 0) { P.squash = Math.min(0.4, 0.1 - P.vy * 0.03); P.y = g; P.vy = 0; P.on = true; P.flaps = FLAPS; }
    }
    P.swim = P.on && wet;
    if (P.on && !was) { if (wet) CS.audio.drop(); else CS.audio.land(); puff(4); }
    if (P.swim && w.lava) { P.vy = 7; P.on = P.swim = false; P.flaps = FLAPS; CS.audio.burn(); CS.ui.toast('Hot hot hot!', 'bad'); }
    if (P.swim && w.sea && ground(P.x, P.z) < SEA - 1.55) {                                    // fell in the deep
      CS.audio.drop(); CS.ui.toast('Splash! A passing gull fishes you out', 'info');
      warp(function () { P.x = safe.x; P.y = safe.y; P.z = safe.z; P.vx = P.vz = P.vy = 0; P.on = true; });
    }
    safe.t += dt;
    if (P.on && !P.swim && safe.t > 0.4) {
      safe.t = 0;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(function (d) { return Math.abs(floor(P.x + d[0], P.z + d[1], P.y) - P.y) < 1; })) { safe.x = P.x; safe.y = P.y; safe.z = P.z; }
    }
    return speed;
  }
  function jump() {
    if (busy()) return;
    if (P.on) { P.vy = P.swim ? HOP * 0.8 : HOP; P.on = false; P.swim = false; CS.audio.jump(); puff(3); }
    else if (P.flaps > 0) { P.flaps--; P.vy = FLAP; CS.audio.flap(); flapT = 0.3; }
  }
  function dash() {
    if (busy() || P.cool > 0 || P.swim) return;
    P.dash = 0.42; P.cool = 0.95; CS.audio.dash(); puff(5);
  }
  var flapT = 0, puffT = 0;
  function animate(dt, speed) {
    var A = chef.parts, g = chef.group, run = P.on && speed > 0.4, was = Math.floor(walkT / Math.PI);
    walkT += dt * (run ? 5 + speed * 1.9 : 0); idle = run ? 0 : idle + dt; flapT -= dt;
    if (run && Math.floor(walkT / Math.PI) !== was) { if (!P.swim) CS.audio.land(); if (P.dash > 0 || (puffT = (puffT + 1) % 3) === 0) puff(1); }
    var sw = run ? Math.sin(walkT) : 0, big = CS.lerp(SIZE, 2.4, ease(zoomK));
    P.squash = Math.max(0, P.squash - dt * 2);
    g.scale.set(big * (1 + P.squash * 0.35), big * (1 - P.squash * 0.5), big * (1 + P.squash * 0.35));
    g.position.set(P.x, P.y + (run ? Math.abs(sw) * 0.06 : Math.abs(Math.sin(idle * 2.2)) * 0.015), P.z);
    g.rotation.set(P.dash > 0 ? 0.3 : run ? 0.07 : 0, yaw, sw * 0.06);
    A.legL.rotation.x = P.on ? sw * 0.85 : 0.6; A.legR.rotation.x = P.on ? -sw * 0.85 : 0.35;
    var up = !P.on ? (flapT > 0 ? 1.1 + Math.sin(t * 46) * 0.7 : held && P.vy < 0 ? 1.25 + Math.sin(t * 16) * 0.16 : 0.8) : run ? 0.25 + Math.abs(sw) * 0.35 : P.swim ? 0.5 + Math.sin(t * 5) * 0.2 : 0.05;
    A.wingL.rotation.z = -up; A.wingR.rotation.z = up;
    A.head.rotation.z = Math.sin(t * 1.5) * 0.04;
    var f = floor(P.x, P.z, P.y), w = water(P.x, P.z).y;
    shadow.visible = !P.swim; shadow.position.set(P.x, Math.max(f, w) + 0.04, P.z); shadow.scale.setScalar(big * 0.95 * CS.clamp(1.1 - (P.y - f) * 0.12, 0.45, 1));
    ripple.visible = P.swim;
    if (P.swim) { var rk = (t * 1.1) % 1; ripple.position.set(P.x, P.y + 0.225, P.z); ripple.scale.setScalar(0.35 + rk * 0.6); ripple.material.opacity = 0.55 * (1 - rk); }
  }

  /* Dust at his heels: a handful of soft puffs, used over and over. */
  var dust = null, ripple = null, DUST = 14;
  function buildDust() {
    var l = []; for (var i = 0; i < DUST; i++) l.push([0, -50, 0, 0.1, 0]);
    dust = N.fog(l, { lit: 0xfff4e0, dim: 0xd8c4a0, order: 6 }); dust.userData.age = l.map(function () { return 9; }); dust.userData.n = 0;
    ripple = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
    ripple.rotation.x = -Math.PI / 2; ripple.renderOrder = 3;
    scene.add(dust); scene.add(ripple);
  }
  function puff(n) {
    var D = dust.userData, a = dust.geometry.attributes.aP;
    while (n--) { D.n = (D.n + 1) % DUST; D.age[D.n] = 0; a.setXYZ(D.n, P.x + (Math.random() - 0.5) * 0.4, P.y + 0.08, P.z + (Math.random() - 0.5) * 0.4); }
  }
  function drawDust(dt) {
    var D = dust.userData, a = dust.geometry.attributes.aP, q = dust.geometry.attributes.aQ; dust.visible = false;
    for (var i = 0; i < DUST; i++) { D.age[i] += dt; var k = D.age[i] / 0.6; if (k < 1) dust.visible = true; a.setW(i, 0.16 + k * 0.32); q.setY(i, Math.max(0, 1 - k) * 0.8); }
    a.needsUpdate = q.needsUpdate = true;
  }

  /* ------------------------------------------------------ boat and frog */
  function moor(i, far, out) {
    var w = crossing(i), a = Math.atan2(w.b[0] - w.e[0], w.b[1] - w.e[1]);
    span(i, far ? w.z - 0.055 : w.a + 0.055, out);
    out.x += Math.cos(a) * 1.4; out.z -= Math.sin(a) * 1.4;
    return a;
  }
  /* The nearest place to climb aboard something, as { i, far, d }. */
  function dock(by) {
    var best = null;
    for (var i = 0; i < 11; i++) {
      if (isles[i + 1].by !== by || !known(i + 1)) continue;
      [false, true].forEach(function (far) {
        if (by === 'boat') moor(i, far, tmp3); else span(i, far ? crossing(i).z : crossing(i).a, tmp3);
        var d = Math.hypot(tmp3.x - P.x, tmp3.z - P.z) + Math.abs(tmp3.y - P.y) * 0.4;
        if (!best || d < best.d) best = { i: i, far: far, d: d };
      });
    }
    return best;
  }
  function board(by) {
    var h = dock(by), w = crossing(h.i), pad = by === 'boat' ? 0.09 : 0.002;
    trip = { by: by, i: h.i, dir: h.far ? -1 : 1, k: h.far ? w.z - pad : w.a + pad, end: h.far ? w.a + pad : w.z - pad, len: Math.hypot(w.b[0] - w.e[0], w.b[1] - w.e[1]), w: w };
    CS.audio.fanfare(); if (by === 'frog') CS.audio.dash();
  }
  function ferry(dt) {
    var T = trip, w = T.w;
    T.k += T.dir * dt * (T.by === 'boat' ? 3.5 : 8.5) / T.len;
    if ((T.end - T.k) * T.dir <= 0) {
      T.k = T.dir > 0 ? w.z + (T.by === 'boat' ? 0.02 : w.a * 0.72) : w.a - (T.by === 'boat' ? 0.02 : w.a * 0.72);
      span(T.i, T.k, tmp); trip = null;
      P.x = tmp.x; P.z = tmp.z; P.y = floor(P.x, P.z, tmp.y + 0.6); P.vx = P.vz = P.vy = 0; P.on = true; P.flaps = FLAPS;
      safe.x = P.x; safe.y = P.y; safe.z = P.z; CS.audio.land();
      return;
    }
    span(T.i, T.k, tmp);
    P.x = tmp.x; P.y = tmp.y; P.z = tmp.z;
    yaw += wrap(Math.atan2((w.b[0] - w.e[0]) * T.dir, (w.b[1] - w.e[1]) * T.dir) - yaw) * Math.min(1, dt * 4);
  }
  function drawRides(dt) {
    var T = trip, fly = T && T.by === 'frog', h = dock('boat'), i, r = T ? (T.k - T.w.a) / (T.w.z - T.w.a) : 0;
    boat.visible = !!h && !fly;
    if (T && !fly) { boat.position.set(P.x, 0, P.z); boat.rotation.y = yaw; }
    else if (h) boat.rotation.y = moor(h.i, h.far, boat.position);
    boat.position.y = SEA + 0.06 + Math.sin(t * 1.7) * 0.06; boat.rotation.z = Math.sin(t * 1.3) * 0.06; boat.rotation.x = Math.sin(t * 1.1 + 1) * 0.04;

    var F = ship.userData.f, k = Math.min(1, dt * 4), lean = 0;
    h = dock('frog');
    ship.visible = !!h;
    if (fly) {
      ship.position.copy(tmp); lean = Math.sin(r * Math.PI) * 0.22; ship.rotation.y = yaw; ship.rotation.z = Math.sin(t * 1.3) * 0.1 * Math.sin(r * Math.PI);
    } else if (h) {
      span(h.i, h.far ? crossing(h.i).z : crossing(h.i).a, ship.position);
      ship.position.y += Math.abs(Math.sin(t * 1.6)) * 0.04; ship.rotation.z = 0;
      if (h.d < 6) ship.rotation.y += wrap(Math.atan2(P.x - ship.position.x, P.z - ship.position.z) - ship.rotation.y) * Math.min(1, dt * 2.5);      // he likes to see who is coming
    }
    ship.rotation.x = CS.lerp(ship.rotation.x, lean, k); ship.position.y += 0.08;
    F.tick(t, ship.userData.on = CS.lerp(ship.userData.on, fly ? 1 : 0, k));
    // smoke: old puffs swell and thin out, and the oldest is born again at the tail
    var Pa = trail.geometry.attributes.aP, Qa = trail.geometry.attributes.aQ, A = trail.userData;
    A.wait -= dt;
    if (fly && A.wait <= 0) { A.wait = 0.085; A.n = (A.n + 1) % PUFFS; A.age[A.n] = 0; Pa.setXYZ(A.n, ship.position.x + (hash(t) - 0.5) * 0.4, ship.position.y - 0.4, ship.position.z); }
    trail.visible = false;
    for (i = 0; i < PUFFS; i++) { A.age[i] += dt; var a = A.age[i] / 1.9; if (a < 1) trail.visible = true; Pa.setW(i, 0.5 + a * 1.7); Qa.setY(i, Math.max(0, 1 - a) * 0.9); }
    Pa.needsUpdate = Qa.needsUpdate = true;
    if (!T) return;
    var g = chef.group, bob = Math.abs(Math.sin(t * 2.2)) * 0.02;
    if (fly) { g.position.copy(F.seat).multiplyScalar(0.82).applyEuler(ship.rotation).add(ship.position); g.rotation.set(ship.rotation.x, yaw, ship.rotation.z); } else g.position.set(P.x, boat.position.y + 0.06 + bob, P.z);
    shadow.visible = ripple.visible = false;
    chef.parts.legL.rotation.x = chef.parts.legR.rotation.x = 0;
    chef.parts.wingL.rotation.z = -0.9 - Math.sin(t * 9) * 0.35; chef.parts.wingR.rotation.z = -chef.parts.wingL.rotation.z;
  }

  /* The princess: far off in her bubble, or right behind Biscuit. */
  var Q = { x: 0, y: 0, z: 0, yaw: 0, t: 0, walk: 0 };
  function placePrincess(dt) {
    var g = princess.group, A = princess.parts, home = CS.econ.state.rescued;
    bubble.visible = !home;
    if (home) {
      var dx = P.x - Q.x, dz = P.z - Q.z, d = Math.hypot(dx, dz), go = false;
      if (!Q.t || d > 9 || trip) {
        Q.t = 1; Q.x = P.x - Math.sin(yaw) * (trip ? 0.75 : 1.2); Q.z = P.z - Math.cos(yaw) * (trip ? 0.75 : 1.2); Q.yaw = yaw;
        if (trip && trip.by === 'frog') { Q.x = P.x; Q.z = P.z; }
        Q.y = P.y;
      } else if (d > 1.25) { var m = Math.min(d - 1.2, dt * Math.max(3, d * 3.4)); Q.x += dx / d * m; Q.z += dz / d * m; go = m > dt * 0.4; Q.yaw += wrap(Math.atan2(dx, dz) - Q.yaw) * Math.min(1, dt * 9); }
      if (trip) Q.y = trip.by === 'boat' ? boat.position.y + 0.06 : P.y;
      else { var f = floor(Q.x, Q.z, Math.max(Q.y, P.y)), w = water(Q.x, Q.z).y - 0.2; Q.y += (Math.max(f, w, P.y - 2.5) - Q.y) * Math.min(1, dt * 14); }
      Q.walk += go ? dt * 12 : 0;
      g.scale.setScalar(CS.lerp(0.56, 2.2, ease(zoomK)));
      g.position.set(Q.x, Q.y + (go ? Math.abs(Math.sin(Q.walk)) * 0.05 : 0), Q.z); g.rotation.set(0, Q.yaw, go ? Math.sin(Q.walk) * 0.06 : 0);
      A.arms();          // wings folded at her waist
    } else {
      var z = isles[11], y = z.y + 7.2 + Math.sin(t * 0.8) * 0.4;
      g.scale.setScalar(1.5); g.position.set(z.x, y - 1.4, z.z + 3);
      g.rotation.set(0, where === 11 && !trip ? Math.atan2(P.x - z.x, P.z - z.z - 3) : Math.sin(t * 0.5) * 0.5, 0);
      bubble.position.set(z.x, y, z.z + 3); bubble.scale.setScalar(1.5);
      A.arms(null, [-0.4, 0, 2.1 + Math.sin(t * 5) * 0.3]);
    }
    A.head.rotation.z = Math.sin(t * 1.2) * 0.07;
  }

  /* -------------------------------------------------- what he can do here
     The nearest thing worth pressing USE for: { d, word, go }.              */
  function look4() {
    var best = null, st = CS.econ.state;
    function offer(d, r, word, go, o) { if (d < r && (!best || d / r < best.d)) best = { d: d / r, word: word, go: go, plate: o && o.plate, f: o && o.f }; }
    near = 0;
    if (busy() || zoomK > 0.3) return null;
    for (var n = 1; n <= CS.LEVEL_COUNT; n++) {
      var p = plates[n].at, d = Math.hypot(p.x - P.x, p.z - P.z);
      if (d > (CS.isBossLevel(n) ? 1.6 : 1.25) || Math.abs(p.y - P.y) > 1.6 || !plates[n].g.visible) continue;
      near = n; if (n <= st.reached) spot = n;
      (function (n) {
        offer(d, 1.6, n > st.reached ? 'LOCKED' : 'COOK', function () {
          if (n > st.reached) { CS.audio.error(); CS.ui.toast('Cook ' + CS.levelTag(st.reached) + ' first', 'info'); } else act.cook(n);
        }, { plate: n });
      })(n);
    }
    folk.forEach(function (f) { if (f.g && f.g.visible) offer(Math.hypot(f.x - P.x, f.z - P.z) + Math.abs(f.y - P.y), 1.5, 'TALK', function () { chat(f); }, { f: f }); });
    chests.forEach(function (c) {
      if (!has(c.id) && known(c.s.i)) offer(Math.hypot(c.x - P.x, c.z - P.z) + Math.abs(c.y - P.y), 1.4, 'OPEN', function () { pry(c); });
    });
    var h = dock('boat'); if (h) offer(h.d, 2.3, 'SAIL', function () { board('boat'); });
    h = dock('frog'); if (h) offer(h.d, 2.0, 'FLY', function () { board('frog'); });
    return best;
  }
  function use() {
    if (busy()) return;
    if (zoom) { flyTo(pick); return; }
    if (talk) { talk.k++; if (talk.k >= talk.lines.length) talk = null; else CS.audio.page(); card(true); return; }
    if (aim) aim.go();
  }
  function chat(f) {
    var w = f.s.w;
    talk = { f: f, who: w.folk[f.k], lines: CS.CHATTER[w.id][f.k], k: 0 };
    CS.audio.voice(f.parts.species.look, 0.8); card(true);
  }
  function pry(c) {
    var n = eggsIn(c.s.i);
    if (n < 3) { CS.audio.error(); CS.ui.toast('Three egg-shaped locks. You have ' + n + ' of 3 golden eggs', 'info'); return; }
    mark(c.id); CS.econ.state.wallet += HOARD; CS.econ.save();
    CS.audio.fanfare(); CS.audio.coins(); CS.platform.haptic('medium');
    CS.ui.toast('Treasure! ' + CS.money(HOARD) + ' for the shop', 'good'); title();
  }
  function gather(dt) {
    eggs.forEach(function (e) {
      var on = known(e.s.i) && !has(e.id) && zoomK < 0.5, d = Math.hypot(e.x - P.x, e.z - P.z);
      e.g.visible = on && d < 40;
      if (!on || d > 40) return;
      e.g.position.set(e.x, e.y + 0.42 + Math.sin(t * 2 + e.k) * 0.06, e.z); e.g.rotation.y = t * 1.6 + e.k;
      if (d > 0.62 || Math.abs(e.y + 0.3 - P.y) > 1.1 || busy()) return;
      mark(e.id); CS.econ.state.wallet += EGG; CS.econ.save();
      var n = eggsIn(e.s.i);
      CS.audio.ding(); CS.audio.coins(); CS.platform.haptic('light'); puff(6);
      CS.ui.toast('Golden egg! ' + n + ' of 3 (+' + CS.money(EGG) + ')', 'good');
      if (n === 3) setTimeout(function () { if (act) { CS.audio.reveal(); CS.ui.toast('Somewhere nearby, a chest goes click', 'tip'); } }, 900);
      title();
    });
    chests.forEach(function (c) {
      c.g.visible = known(c.s.i);
      c.open += ((has(c.id) ? 1 : 0) - c.open) * Math.min(1, dt * 5);
      c.lid.rotation.x = -c.open * 1.9;
      if (!has(c.id) && eggsIn(c.s.i) === 3) c.lid.rotation.x = -0.05 - Math.abs(Math.sin(t * 5)) * 0.07;       // rattling to be let open
    });
  }

  /* ----------------------------------------------------------- the panels */
  var el = null, pick = 1;
  function q(id) { return el.querySelector(id); }
  function dom() {
    if (el) return;
    el = document.createElement('div');
    el.id = 'map'; el.className = 'hidden';
    el.innerHTML =
      '<div class="mtop">' +
        '<div class="mleft"><div class="mtitle"><small id="mNo"></small><b id="mName"></b><span id="mTag"></span></div>' +
        '<canvas id="mMini" width="213" height="174" aria-label="Small map"></canvas></div>' +
        '<div class="mquest"><b id="mQuest"></b><i><em id="mBar"></em></i><span id="mPurse"></span></div>' +
      '</div>' +
      '<div class="mtools">' +
        '<button class="btn" id="mZoom">WHOLE MAP</button><button class="btn" id="mShop">SHOP</button>' +
        '<button class="btn" id="mStory">STORY</button><button class="btn" id="mMenu">MENU</button>' +
      '</div>' +
      '<div class="mhello" id="mHello"><small></small><b></b></div>' +
      '<button class="mact hidden" id="mAct"><i>E</i><span></span></button>' +
      '<div class="mbot">' +
        '<button class="btn mside" id="mPrev" aria-label="The land before">&#9666;</button>' +
        '<div class="minfo hidden" id="mInfo"></div>' +
        '<button class="btn mside" id="mNext" aria-label="Next land">&#9656;</button>' +
      '</div>' +
      '<div class="mfade" id="mFade"></div>';
    document.body.appendChild(el);
    // a button that keeps the focus would answer to the space bar, which is for jumping
    el.addEventListener('click', function () { if (document.activeElement) document.activeElement.blur(); });
    q('#mPrev').onclick = function () { hop(-1); };
    q('#mNext').onclick = function () { hop(1); };
    q('#mZoom').onclick = function () { setZoom(zoom ? 0 : 1); };
    q('#mMini').onclick = function () { setZoom(1); };
    q('#mAct').onclick = use;
    q('#mShop').onclick = function () { if (!busy()) act.shop(); };
    q('#mMenu').onclick = function () { if (!busy()) act.menu(); };
    q('#mStory').onclick = function () { if (!busy()) act.story(where); };
  }
  function setZoom(z) {
    if (z && busy()) return;
    zoom = z; talk = null; farK = 1; farX = farZ = 0; pick = CS.worldOf(spot).index === where ? spot : Math.min(CS.WORLDS[where].first, CS.econ.state.reached);
    el.classList.toggle('far', !!z); q('#mZoom').textContent = z ? 'BACK' : 'WHOLE MAP'; card(true);
  }
  /* On the whole map: look at the land before or after. */
  function hop(d) {
    var i = CS.worldIndexOf(pick) + d, w = CS.WORLDS[i];
    if (!w) return;
    if (w.first > CS.econ.state.reached) { CS.audio.error(); CS.ui.toast('Still under the fog. Feed ' + CS.WORLDS[i - 1].boss.name + ' first', 'info'); return; }
    pick = Math.min(w.first, CS.econ.state.reached); CS.audio.page(); card(true);
  }
  function flyTo(n) {
    CS.audio.spell();
    warp(function () { setZoom(0); zoomK = 0; place(n); title(); });
  }
  /* A blink of white cloud, with `fn` done while nobody can see. */
  function warp(fn) {
    if (warping > 0) return;
    warping = 0.75; q('#mFade').classList.add('on');
    setTimeout(function () { if (act) fn(); q('#mFade').classList.remove('on'); }, 330);
  }
  function stars(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += '<span class="' + (i < n ? 'on' : '') + '">&#9733;</span>';
    return '<span class="mstars">' + s + '</span>';
  }
  function title() {
    var st = CS.econ.state, w = CS.WORLDS[where], f = CS.econ.feathers(), n = eggsIn(where);
    q('#mNo').textContent = 'LAND ' + (where + 1) + ' OF 12';
    q('#mName').textContent = w.name;
    q('#mTag').innerHTML = has('chest' + where) ? 'Golden eggs: all found' : 'Golden eggs: ' + n + ' of 3';
    q('#mQuest').innerHTML = '&#9829; ' + (st.rescued ? CS.PRINCESS + ' is safe!' : 'Rescue ' + CS.PRINCESS);
    q('#mBar').style.width = (f / 12 * 100) + '%';
    q('#mPurse').innerHTML = f + '/12 golden feathers &#183; ' + CS.money(st.wallet);
  }
  function hello() {
    var h = q('#mHello'), w = CS.WORLDS[where];
    h.firstChild.textContent = w.kind; h.lastChild.textContent = w.name;
    h.classList.remove('on'); void h.offsetWidth; h.classList.add('on');
  }
  /* The card at the foot of the screen: a level, a land, or a conversation. */
  var cardFor = null;
  function card(force) {
    var st = CS.econ.state, box = q('#mInfo'), n = zoom ? pick : near, key = zoom ? 'z' + pick : talk ? 't' + talk.who + talk.k : n ? 'p' + n : '';
    if (key === cardFor && !force) return;
    cardFor = key;
    box.classList.toggle('hidden', !key); box.classList.toggle('mtalk', !zoom && !!talk);
    if (!key) return;
    var w = CS.worldOf(n || 1);
    if (zoom) {
      box.innerHTML = '<div class="mline"><small>LAND ' + (w.index + 1) + '</small><b>' + w.name + '</b><button class="btn" id="mCook">GO HERE &#9656;</button></div>';
      q('#mCook').onclick = function () { flyTo(pick); };
      q('#mPrev').disabled = w.index === 0; q('#mNext').disabled = w.index === 11;
      return;
    }
    if (talk) {
      box.innerHTML = '<div class="mline"><b>' + talk.who + '</b></div><p>' + talk.lines[talk.k] + '</p><button class="btn" id="mCook">' + (talk.k < talk.lines.length - 1 ? 'NEXT' : 'BYE') + '</button>';
      q('#mCook').onclick = use;
      return;
    }
    var lv = CS.levelFor(n), done = CS.econ.done(n), b = lv.boss, shut = n > st.reached;
    box.innerHTML =
      '<div class="mline"><small>' + lv.code + (b ? ' &#183; &#9819; BOSS' : '') + '</small><b>' + lv.name + '</b>' +
        (done ? stars(st.done[n]) : shut ? '' : '<em>NEW</em>') + '</div>' +
      (shut ? '<p>Not open yet. Cook ' + CS.levelTag(st.reached) + ' first.</p>' :
        '<p>' + (b ? b.title + '. ' + b.quirk.text : w.perk.text || lv.tag) + '</p>' +
        '<button class="big" id="mCook">' + (b ? 'FEED ' + (b.pron || 'them').toUpperCase() : done ? 'COOK AGAIN' : 'COOK HERE') + ' &#9656;</button>' +
        (done && n < st.reached ? '<span class="mhint">Next up: ' + CS.levelTag(st.reached) + '. Follow the light.</span>' : ''));
    if (!shut) q('#mCook').onclick = function () { if (!busy()) act.cook(n); };
  }
  function prompt() {
    var b = q('#mAct'), word = aim && !talk ? aim.word : '', pad = document.getElementById('tUse'), say = talk ? 'NEXT' : word || 'USE';
    b.classList.toggle('hidden', !word || !!aim.plate || CS.platform.coarse);
    if (word && b.lastChild.textContent !== word) b.lastChild.textContent = word;
    if (pad && pad.textContent !== say) pad.textContent = say;
  }

  /* ------------------------------------------------------- the small map */
  var miniBase = null, miniT = 0, miniR = -1;
  function drawMini(dt) {
    var c = q('#mMini'), x = c.getContext('2d'), st = CS.econ.state, r = CS.worldIndexOf(st.reached), k = MINI;
    function X(v) { return Math.min(c.width - 16, (v - X0) * k); } function Z(v) { return (v - Z0) * k; }
    if (miniR !== r) {
      miniR = r; miniBase = document.createElement('canvas'); miniBase.width = c.width; miniBase.height = c.height;
      var y = miniBase.getContext('2d');
      y.drawImage(mini, 0, 0);
      isles.forEach(function (s) {
        if (s.sky && s.i <= r) { y.fillStyle = s.i === 11 ? '#8a7ae0' : '#fff4ff'; y.beginPath(); y.arc(X(s.x), Math.max(16, Z(s.z)), 17, 0, 7); y.fill(); }
        if (s.i > r) for (var n = 0; n < 9; n++) {
          var a = n * 2.4, d = n ? 13 : 0, px = X(s.x) + Math.sin(a) * d, pz = Math.max(16, Z(s.z)) + Math.cos(a) * d, g = y.createRadialGradient(px, pz, 2, px, pz, 19);
          g.addColorStop(0, 'rgba(236,242,252,0.95)'); g.addColorStop(1, 'rgba(236,242,252,0)'); y.fillStyle = g; y.fillRect(px - 20, pz - 20, 40, 40);
        }
      });
    }
    miniT -= dt; if (miniT > 0) return; miniT = 0.08;
    x.drawImage(miniBase, 0, 0);
    for (var n = 1; n <= CS.LEVEL_COUNT; n++) {
      if (!plates[n].g.visible) continue;
      var p = plates[n].at, now = n === st.reached, R = now ? 5 + Math.sin(t * 5) * 1.8 : 2.6;
      x.fillStyle = now ? '#ff4a5a' : CS.econ.done(n) ? '#5ac86a' : '#9a9aa8'; x.strokeStyle = '#fff'; x.lineWidth = now ? 2 : 1;
      x.beginPath(); x.arc(X(p.x), Math.max(6, Z(p.z)), R, 0, 7); x.fill(); x.stroke();
    }
    x.save(); x.translate(CS.clamp(X(P.x), 7, c.width - 7), CS.clamp(Z(P.z), 8, c.height - 8)); x.rotate(Math.PI - yaw);
    x.fillStyle = '#ffd24a'; x.strokeStyle = '#14203d'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, -10); x.lineTo(7, 7); x.lineTo(0, 3); x.lineTo(-7, 7); x.closePath(); x.stroke(); x.fill(); x.restore();
  }

  /* ----------------------------------------------- mouse, finger and wheel */
  function onPlate(px, py, w, h) {
    var best = 0, bd = Math.max(34, Math.min(w, h) * 0.06);
    for (var n = 1; n <= CS.LEVEL_COUNT; n++) {
      if (!plates[n].g.visible) continue;
      tmp2.copy(plates[n].at).project(cam);
      if (tmp2.z > 1 || !zoom && Math.hypot(plates[n].at.x - P.x, plates[n].at.z - P.z) > 24) continue;
      var d = Math.hypot((tmp2.x + 1) / 2 * w - px, (1 - tmp2.y) / 2 * h - py);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  /* A tap: go to that plate, or cook if Biscuit is already standing on it. */
  function tap(px, py, w, h) {
    if (busy()) return;
    var n = onPlate(px, py, w, h), reached = CS.econ.state.reached;
    if (!n) return;
    if (zoom) { pick = Math.min(n, reached); card(true); CS.audio.page(); return; }
    if (n === near) { if (aim && aim.plate) aim.go(); return; }
    auto = { x: plates[n].at.x, z: plates[n].at.z, t: 0 };
  }
  function attach(c) {
    c.addEventListener('pointerdown', function (e) {
      if (!act || drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
      try { c.setPointerCapture(e.pointerId); } catch (err) {}
    });
    c.addEventListener('pointermove', function (e) {
      if (!act || !drag || drag.id !== e.pointerId) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(dx) + Math.abs(dy);
      if (drag.far < 7 || reveal) return;
      if (zoom) { slide(dx, dy); return; }
      camYaw = wrap(camYaw - dx * 0.0065); tilt = CS.clamp(tilt + dy * 0.004, 0.06, 1.15); dragT = 0;
    });
    function up(e) {
      if (!drag || drag.id !== e.pointerId) return;
      var d = drag, b = c.getBoundingClientRect(); drag = null;
      if (act && e.type === 'pointerup' && d.far < 7) tap(e.clientX - b.left, e.clientY - b.top, b.width, b.height);
    }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', function (e) { if (act) { pinch(e.deltaY > 0 ? 1.1 : 0.91, 0, 0); e.preventDefault(); } }, { passive: false });
  }

  /* Pinch or wheel, one long pull from Biscuit's tail feathers to all twelve
     lands: back away from him, and past NEAR_MAX it opens into the whole map.
     Come in again and the map closes round him. `ratio` over 1 is further out. */
  var NEAR_MAX = 3.2, FAR_MIN = 0.28;
  function pinch(ratio, dx, dy) {
    if (!act || busy()) return;
    if (zoom) {
      farK = Math.min(1, farK * ratio);
      if (farK < FAR_MIN) { setZoom(0); reach = NEAR_MAX * 0.75; return; }
      slide(dx, dy);
      return;
    }
    reach = Math.max(0.6, reach * ratio);
    if (reach > NEAR_MAX) { reach = 1.6; setZoom(1); }
  }
  /* Push the whole map about under a finger. */
  function slide(dx, dy) {
    var h = Math.max(1, CS.platform.size().h), k = 2 * (look ? look.d : 238) * Math.tan(19 * Math.PI / 180) / h, room = 1.15 - farK;
    farX = CS.clamp(farX - dx * k, -70 * room, 70 * room);
    farZ = CS.clamp(farZ - dy * k / Math.sin(0.92), -72 * room, 72 * room);
  }

  /* ----------------------------------------------------------- the camera
     Behind Biscuit and a little above. It swings round after him as he
     turns, stays wherever it is dragged to for a moment, keeps out of
     hillsides, and comes in close if a big thing would hide him.            */
  var lift = 0;
  /* How far along the way to the lens it is before something is in the way. */
  function sight(cy, pitch, dist) {
    for (var n = 1; n <= 14; n++) {
      var f = n / 14, x = P.x + Math.sin(cy) * Math.cos(pitch) * dist * f, y = P.y + 0.75 + Math.sin(pitch) * dist * f, z = P.z + Math.cos(cy) * Math.cos(pitch) * dist * f, l = solid[Math.floor(x / CELL) + ',' + Math.floor(z / CELL)];
      if (y < ground(x, z) + 0.2) return f - 0.08;
      for (var i = 0; l && i < l.length; i++) {
        var c = l[i];
        if (y > c.y1 + 0.2 || y < c.y0 - 0.2 || c.y1 < P.y + 1.1) continue;
        if (c.r ? c.r > 0.42 && Math.hypot(c.x - x, c.z - z) < c.r + 0.25 : x > c.x0 - 0.25 && x < c.x1 + 0.25 && z > c.z0 - 0.25 && z < c.z1 + 0.25) return f - 0.08;
      }
    }
    return 1;
  }
  function follow(dt, vp, speed) {
    var ez, tall, dist, pitch, s, cy = camYaw;
    zoomK += (zoom - zoomK) * Math.min(1, dt * 3.4); if (Math.abs(zoom - zoomK) < 0.002) zoomK = zoom;
    ez = ease(zoomK);
    dragT += dt;
    if (dragT > 1.1 && !drag && (speed > 1 || trip)) {
      var df = wrap(yaw + Math.PI - camYaw), k = trip ? 2.2 : Math.abs(df) > 2.5 ? 0 : 1.7 * Math.abs(Math.sin(df)) + 0.15;
      camYaw = wrap(camYaw + df * Math.min(1, dt * k * (trip ? 1 : speed / RUN)));
      if (!trip && dragT > 2.5) tilt += (0.36 - tilt) * Math.min(1, dt * 0.8);
    }
    cam.aspect = vp.w / Math.max(1, vp.h);
    tall = cam.aspect < 1 ? 1 + (1 - cam.aspect) * 0.45 : 1;
    focus.set(P.x, P.y + 0.75, P.z);
    dist = 6.6 * tall * reach; pitch = tilt + Math.max(0, reach - 1.2) * 0.26;       // from further back, look down on more of it
    if (trip) { dist = trip.by === 'frog' ? 11 : 9.5; pitch = 0.42; if (trip.by === 'frog') focus.y += 1.6; }
    if (reveal) { s = isles[reveal.i]; focus.set(s.x, s.y + 1, s.z); dist = 27 * (cam.aspect < 1 ? 1 + (1 - cam.aspect) * 0.75 : 1); pitch = 0.6; }
    // anything big between him and the lens? then look over it, or failing that come in close
    if (!reveal && !trip && zoomK < 0.5) {
      var best = null;
      [0, 0.28, 0.56].forEach(function (up) {
        var c = sight(cy, Math.min(1.2, pitch + up), dist), v = c - up * 0.5;
        if (!best || v > best.v + 0.02) best = { v: v, c: c, up: up };
      });
      lift += (best.up - lift) * Math.min(1, dt * 3.5);
      var now = Math.max(0.24, sight(cy, pitch + lift, dist));
      boom += (now - boom) * Math.min(1, dt * (now < boom ? 16 : 1.8));
      pitch += lift; dist *= boom;
    } else { boom = 1; lift = 0; }
    var low = CS.platform.size().h < 480 ? 1 : 0;       // a phone on its side: keep the south clear of the card
    dist = CS.lerp(dist, 238 * Math.max(1 + low * 0.14, 1.16 / cam.aspect) * farK, ez); pitch = CS.lerp(pitch, 0.92, ez); cy *= 1 - ez;
    focus.set(CS.lerp(focus.x, -2 + farX, ez), CS.lerp(focus.y, 2, ez), CS.lerp(focus.z, -33 + low * 17 + farZ, ez));
    if (!look) { look = focus.clone(); look.d = dist; }
    var kk = Math.min(1, dt * (reveal ? 2.2 : ez > 0.01 && ez < 0.99 ? 8 : 11));
    look.x += (focus.x - look.x) * kk; look.z += (focus.z - look.z) * kk; look.y += (focus.y - look.y) * Math.min(1, dt * (reveal ? 2.2 : 6));
    look.d += (dist - look.d) * Math.min(1, dt * (reveal ? 2.2 : 9)); dist = look.d;
    cam.position.set(look.x + Math.sin(cy) * Math.cos(pitch) * dist, look.y + Math.sin(pitch) * dist, look.z + Math.cos(cy) * Math.cos(pitch) * dist);
    var low = Math.max(ground(cam.position.x, cam.position.z), SEA) + 0.5;
    if (where > 9 && P.y > 6) low = Math.max(low, isles[where].y + 0.4);
    if (cam.position.y < low) cam.position.y = low;
    cam.lookAt(look.x, look.y, look.z);
    cam.fov = CS.lerp(52, 38, ez); cam.near = CS.lerp(0.25, 12, ez); cam.updateProjectionMatrix();
    return { ez: ez, dist: dist };
  }

  /* The sky, sea and haze of wherever Biscuit is standing. */
  var top = new THREE.Color(), tmpC = new THREE.Color(), hsl = {};
  function weatherOf(i, ez, dist, dt) {
    var L = isles[i].w.look, kk = fresh ? 1 : Math.min(1, dt * 1.6), dark = L.cave || L.space || L.storm, D = skyU, low = new THREE.Color(L.clear);
    fresh = false;
    if (ez > 0.5) low = CS.linear(0x9fd0e8);
    else if (L.cave) low.lerp(tmpC.setHex(0x9a6a80), 0.45);
    else if (i === 9) low.lerp(tmpC.setHex(0xc06a4a), 0.45);
    else if (!L.space) low.lerp(tmpC.setHex(0xffffff), dark ? 0.12 : i === 2 || i === 5 ? 0.22 : 0.42);
    bg.lerp(low, kk);
    top.setHex(L.clear); top.getHSL(hsl); top.setHSL(hsl.h, Math.min(1, hsl.s * 1.2), hsl.l * (dark || i === 9 ? 0.7 : 0.78));
    D.csTop.value.lerp(top, kk);
    D.csPuff.value.lerp(tmpC.setHex(L.cave ? 0x7a5068 : L.space ? 0x3a2a80 : L.storm ? 0x7a7ca8 : i === 9 ? 0xc87858 : 0xffffff), kk);
    D.csAmt.value = CS.lerp(D.csAmt.value, L.space ? 0.35 : L.cave ? 0.5 : 0.9, kk); D.csStar.value = CS.lerp(D.csStar.value, L.space || L.cave ? 1 : L.storm ? 0.3 : 0, kk);
    sky.position.copy(cam.position); sky.visible = ez < 0.5;
    seaC.lerp(CS.linear(0x1f78b4).lerp(CS.linear(L.sea), ez > 0.5 || L.seaGlow || L.cave || L.space ? 0 : 0.15), kk);
    // out past the sky, space closes in below: from soon after the frog takes off
    var z = isles[11], nk = nebula.userData.k = CS.lerp(nebula.userData.k, i === 11 && ez < 0.5 ? 1 : 0, kk);
    nebula.position.set(CS.lerp(z.x, look.x, nk), CS.lerp(z.y - 9, Math.min(z.y, look.y) - 10, nk), CS.lerp(z.z, look.z, nk)); nebula.scale.setScalar(CS.lerp(26, 150, nk));
    if (z.passing) { z.passing.visible = nk > 0.3; if (nk > 0.3) CS.scenery.animate(z.passing, t); }
    nebula.visible = z.g.visible || i > 9 || ez > 0.02;
    var back = reveal || trip ? 0 : Math.max(0, dist - 12) * (1 - ez), far = (CS.platform.mobile ? 62 : 84) + back * 1.5;       // stood back for a better view: the haze stands back too
    scene.fog.color.copy(bg);
    scene.fog.near = CS.lerp(reveal ? dist + 10 : 20 + back, dist + 90, ez); scene.fog.far = CS.lerp(reveal ? dist + 95 : far, dist + 420, ez);
    // no use drawing what the haze has swallowed
    isles.forEach(function (s) { if (s.wall) s.wall.visible = s.cloud.visible && ez < 0.5 && Math.hypot(s.x - look.x, s.z - look.z) < 46; });
    isles.forEach(function (s, n) { s.g.visible = known(n) && (ez > 0.02 || !!reveal || Math.hypot(s.x - look.x, s.z - look.z) < far + 14); });
    sun.target.position.copy(look);
    sun.position.set(look.x - 14, look.y + 30, look.z + 14);
  }

  CS.worldmap = {
    scene: function () { return scene; },
    camera: function () { return cam; },
    isOpen: function () { return !!act; },
    attach: attach,
    pinch: pinch,
    letGo: function () { drag = null; },
    /* for the console and for tests */
    debug: function () { return { reach: reach, zoom: zoom, farK: farK, farX: farX, farZ: farZ, P: P, isles: isles, plates: plates, eggs: eggs, chests: chests, folk: folk, floor: floor, water: water, blocked: blocked, clear: clear, crossing: crossing, span: span, place: place, trip: function () { return trip; }, aim: function () { return aim; }, look: function (y, p) { camYaw = y; if (p != null) tilt = p; dragT = -9; }, near: function () { return near; } }; },

    /* a: { cook(n), shop(), menu(), story(i), arrive(i) } */
    /* It is a big drawing, so it is made the first time it is wanted. */
    ready: function () { return built; },
    /* Draw it up bit by bit and call done() when it is ready to be seen. */
    warm: function (done) {
      if (done) waiters.push(done);
      if (waiters.busy) return;
      if (!steps) plan();
      waiters.busy = true;
      (function next() {
        if (built) { waiters.busy = false; waiters.splice(0).forEach(function (f) { f(); }); return; }
        step(); setTimeout(next, 12);
      })();
    },
    show: function (a) {
      build(); dom();
      act = a;
      var st = CS.econ.state, r = CS.worldIndexOf(st.reached);
      // a place never seen before: hold the fog on it for a moment, then part it
      reveal = r > 0 && !has('r' + r) ? { i: r, t: 0 } : null;
      for (var n = 1; n <= CS.LEVEL_COUNT; n++) dressPlate(n);
      isles.forEach(function (s, i) {
        s.g.visible = i <= r;
        s.cloud.visible = i > r || (!!reveal && i === r);
        part(s, 0);
      });
      zoom = zoomK = 0; tilt = 0.36; boom = 1; held = false; talk = null; aim = null; warping = 0; dragT = 9; drag = null; miniR = -1;
      place(CS.clamp(st.at, 1, st.reached));
      el.classList.remove('hidden'); el.classList.remove('far'); q('#mZoom').textContent = 'WHOLE MAP';
      var pad = document.getElementById('touch'); if (pad) el.appendChild(pad);           // the same thumb controls as the kitchen
      title(); card(true);
      if (!has('roam') && !reveal && has('a0')) {
        mark('roam'); CS.econ.save();
        talk = { who: 'Biscuit', k: 0, x: P.x, z: P.z, lines: CS.platform.coarse ?
          ['A whole world, and every bit of it for running about in! Use your left thumb to go, and drag on the right to look around. Pinch with two fingers to see more of it.', 'JUMP, then JUMP again to flap, and hold it to glide. USE does whatever I am standing next to.', 'The tall light shows where to cook next. And I have heard there are golden eggs hidden in every land!'] :
          ['A whole world, and every bit of it for running about in! WASD to run, drag the mouse to look around, and roll the wheel to see more of it.', 'SPACE to jump, again to flap, and hold it to glide. SHIFT to dash. E does whatever I am standing next to.', 'The tall light shows where to cook next. And I have heard there are golden eggs hidden in every land!'] };
        card(true);
      }
    },
    hide: function () {
      if (!act) return;
      CS.econ.state.at = at();
      act = null; held = false;
      el.classList.add('hidden');
      var pad = document.getElementById('touch'), use = document.getElementById('tUse');
      if (pad) document.getElementById('hud').appendChild(pad);
      if (use) use.textContent = 'USE';
      CS.touch.release();
    },
    /* What the keys and the thumb buttons do out here. */
    press: function (what) {
      if (!act) return;
      if (what === 'jump') jump(); else if (what === 'dash') dash(); else if (what === 'use') use();
      else if (what === 'map') setZoom(zoom ? 0 : 1); else if (what === 'back') { if (zoom) setZoom(0); else if (talk) { talk = null; card(true); } }
      else if (what === 'cam') { camYaw = wrap(yaw + Math.PI); tilt = 0.36; dragT = 9; }
    },
    cook: function () { use(); },

    update: function (dt, ix, iz, vp, glide) {
      t += dt; warping = Math.max(0, warping - dt); held = glide;
      var speed = 0, st = CS.econ.state, n;
      if (trip) ferry(dt);
      else if (!reveal && !zoom && !warping) speed = run(dt, ix, iz);
      else { P.vx = P.vz = 0; if (P.on) P.y = Math.max(floor(P.x, P.z, P.y), water(P.x, P.z).y - 0.2); }
      animate(dt, speed);
      drawRides(dt); drawDust(dt); placePrincess(dt);

      // somewhere new?
      var i = trip ? ((trip.k - trip.w.a) / (trip.w.z - trip.w.a) > 0.6 ? trip.i + 1 : trip.i) : landAt(P.x, P.z, P.y);
      if (i !== where && known(i)) { where = i; CS.audio.setWorld(i); title(); hello(); }

      // a tall light stands on the newest plate, and a pin bounces over it
      var rp = plates[st.reached].at, off = Math.hypot(rp.x - P.x, rp.z - P.z);
      pin.visible = !reveal && off > 1.2;
      pin.position.set(rp.x, rp.y + Math.max(1.9, (plates[st.reached].tall || 0) + 0.75) + Math.abs(Math.sin(t * 3)) * 0.35, rp.z); pin.rotation.y = t * 2; pin.scale.setScalar(CS.lerp(0.62, 2.6, ease(zoomK)));
      beam.visible = pin.visible && zoomK < 0.5; beam.position.set(rp.x, rp.y, rp.z); beam.rotation.y = camYaw; beam.material.opacity = (0.72 + Math.sin(t * 2.4) * 0.12) * CS.clamp((off - 1) / 4, 0, 1);
      for (n = 1; n <= CS.LEVEL_COUNT; n++) {
        var pd = Math.hypot(plates[n].at.x - P.x, plates[n].at.z - P.z);      // off the plate for Biscuit, and not drawn once the haze has it
        plates[n].top.visible = zoomK > 0.02 || !!reveal || !!trip || pd < 75 && (pd > 1.1 || P.y - plates[n].at.y > 1.4);
      }
      for (n = 1; n <= CS.LEVEL_COUNT; n++) if (plates[n].star) { var sk = CS.lerp(0.5, 1, zoomK); plates[n].star.scale.set(1.8 * sk, 0.6 * sk, 1); plates[n].star.position.y = (CS.isBossLevel(n) ? 1.45 : plates[n].tall + 0.2) + zoomK * 0.35; }
      folk.forEach(function (f) { stroll(f, dt); });
      gather(dt);

      // sails turn, ducks paddle, butterflies go about their day: near enough to see, anyway
      isles.forEach(function (s) {
        if (s.g.visible && (zoomK > 0.2 || Math.hypot(s.x - P.x, s.z - P.z) < 38)) { CS.scenery.animate(s.g, t); CS.life.update(s.life, t); }
      });
      if (reveal) {
        var s = isles[reveal.i];
        reveal.t += dt;
        if (reveal.t > 1.2 && !reveal.on) {
          reveal.on = true;
          CS.audio.reveal();
          CS.ui.toast(s.w.name.toUpperCase() + ' DISCOVERED!', 'tip');
        }
        part(s, ease(CS.clamp((reveal.t - 1.2) / 1.9, 0, 1)));
        i = reveal.i;
        if (reveal.t > 4) {
          s.cloud.visible = false;
          for (var k = 1; k <= reveal.i; k++) mark('r' + k);
          CS.econ.save();
          reveal = null; miniR = -1; fresh = true;
        }
      } else if (!trip && P.on && !has('a' + i) && known(i) && Math.hypot(P.x - isles[i].x, P.z - isles[i].z) < 8.5) {
        // somewhere new: Biscuit has something to say
        mark('a' + i); spot = Math.min(CS.WORLDS[i].first, st.reached); st.at = spot;
        CS.econ.save();
        act.arrive(i);
        return;
      }
      if (talk && (talk.f ? Math.hypot(talk.f.x - P.x, talk.f.z - P.z) > 2.6 : Math.hypot(talk.x - P.x, talk.z - P.z) > 9)) talk = null;
      aim = look4(); card(); prompt();

      var v = follow(dt, vp, speed);
      if (trip && trip.by === 'frog') i = (trip.k - trip.w.a) / (trip.w.z - trip.w.a) > 0.16 ? 11 : 10;       // it is dark almost as soon as he leaves
      weatherOf(i, v.ez, v.dist, dt);
      drawMini(dt);
    }
  };
})(window.CS);
