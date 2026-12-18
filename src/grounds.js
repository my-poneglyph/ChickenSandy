/* The island around the shop.

   Every world is an island, and this is the piece of it you can see from the
   kitchen: a disc of ground with a path running round the building, beds and
   lamps against the walls, stalls, something in the middle of the square, a
   landmark on the horizon -- and whatever the island floats in past its edge,
   be that sea, lava, strawberry milk or the night sky. A handful of off-duty
   customers stroll the path.

   What each piece looks like comes from CS.KITS in scenery.js; this file only
   decides where things stand, so all twelve islands share one layout and none
   of them can put a tree through the shop: everything sits outside the full
   CS.MAP_W x MAP_H grid, whatever you have bought of it.

   Built when the kitchen lands somewhere new (build() clears the old island
   first), and kept cheap enough for a phone:
     * every static piece is baked into three merged meshes, so a whole
       landscape is about a dozen draw calls;
     * the strollers are the real customer models with each limb's meshes
       baked together, and there are fewer of them on a phone;
     * all of it lives on layer 1 (CS.noMirror), so it is skipped by the
       floor reflection and by the shadow pass.                            */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var T = CS.TILE;
  var root = null, sceneRef = null, optsRef = null;
  var walkers = [];
  var pts = [], segs = [], loopLen = 0;
  var look = null, kit = null;      // the island being built
  var storm = null, sky = [];       // what moves: lightning, and drifting bits

  /* The full grid -- owned or not -- and the dining room north of it. */
  var X1 = CS.OX + CS.MAP_W * T;          // the map is centred, so X0 = -X1
  var Z0 = CS.OZ, Z1 = CS.OZ + CS.MAP_H * T;

  /* The path loop, clockwise seen from above, starting at the south-west
     corner. It hugs the kitchen's sides, then jogs out round the dining
     room's back corners and passes behind the porch. */
  var PS = Z1 + 3.2, PE = X1 + 3.5, PEO = X1 + 8, PJ = Z0 + 1, PJ2 = Z0 - 2, PN = Z0 - 15;
  var PATH_W = 2.3;
  var CZ = (Z0 + Z1) / 2 - 5, RX = 45, RZ = 45;      // the island itself

  var hash = CS.scenery.hash;
  function WALKER() { return CS.mat({ color: 0xdcdcdc, rough: 0.82, vc: true }); }
  var B = null;                     // the bag everything is dropped into

  function put(piece, i, x, z, s, ry) {
    B.at(x, z, s || 1, ry || 0, function (c) { kit[piece](c, i); });
  }

  function bench(x, z, ry) {
    B.at(x, z, 1, ry, function (c) {
      var w = look.wood, d = look.plinth;
      c.box(1.5, 0.1, 0.45, w, 0, 0.46, 0);
      c.box(1.5, 0.35, 0.08, w, 0, 0.75, -0.2);
      [-0.6, 0.6].forEach(function (lx) { c.box(0.1, 0.46, 0.4, d, lx, 0.23, 0); });
    });
  }

  /* ---------------------------------------------------- land and sea */
  function plain(hex, o) {
    var m = CS.mat({ color: hex, rough: 0.95, tex: o && o.tex, basic: o && o.basic }).clone();
    return m;
  }

  function buildLand() {
    // a slightly wobbly disc, with a lip so it reads as an island and not a rug
    var N = 72, top = new THREE.Shape(), i, a, k;
    function edge(a, grow) {
      k = 1 + Math.sin(a * 5 + look.seed) * 0.03 + Math.sin(a * 3 + look.seed * 2) * 0.04;
      return [Math.cos(a) * (RX + grow) * k, Math.sin(a) * (RZ + grow) * k];
    }
    for (i = 0; i < N; i++) { a = i / N * Math.PI * 2; var p = edge(a, 0); if (i) top.lineTo(p[0], p[1]); else top.moveTo(p[0], p[1]); }
    var geo = new THREE.ShapeGeometry(top);
    geo.userData.baked = true;
    var turf = { farm: 1, swamp: 1, forest: 1 }[look.id];
    var m = plain(look.ground);
    // ShapeGeometry's uvs are its x and y, in world units: one repeat per 6
    m.map = (turf ? CS.texRepeat('grass', 1 / 6, 1 / 6) : CS.texRepeat('grain', 1 / 7, 1 / 7));
    var land = new THREE.Mesh(geo, m);
    land.rotation.x = -Math.PI / 2;
    land.position.set(0, -0.08, CZ);
    land.receiveShadow = true;
    root.add(land);

    // the shore: a second ring, paler, dropping to the waterline
    var pos = [], idx = [];
    for (i = 0; i <= N; i++) {
      a = i / N * Math.PI * 2;
      var q = edge(a, 0), r = edge(a, 4.5);
      pos.push(q[0], -0.08, -q[1], r[0], -2.2, -r[1]);
      if (i < N) { k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    var sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sg.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    sg.setIndex(idx); sg.computeVertexNormals();
    sg.userData.baked = true;
    var sm = plain(CS.shade(look.path, look.cave || look.space ? -20 : 14));
    sm.side = THREE.DoubleSide;
    var shore = new THREE.Mesh(sg, sm);
    shore.position.z = CZ;
    root.add(shore);

    var seaGeo = new THREE.CircleGeometry(130, 40);
    seaGeo.userData.baked = true;
    var sea = new THREE.Mesh(seaGeo, plain(look.sea, { basic: look.seaGlow || look.space || look.cave }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -2.0, CZ);
    root.add(sea);
  }

  /* ------------------------------------------------------- the plots
     Land you have not bought yet is the ground inside the map's edge. Rather
     than leave it bare, each plot gets dressed in whatever grows here, and
     sync() hides a plot's dressing the moment the land is yours. Each plot is
     baked on its own, so hiding one is a flip of `visible`. */
  var plots = [];

  function plot(test, dress) {
    var keep = B, g = new THREE.Group();
    B = new CS.scenery.Bag();
    dress();
    B.bake(g, false);
    root.add(g);
    plots.push({ mesh: g, test: test });
    B = keep;
  }

  function fence(x0, z0, x1, z1) {
    var len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.1));
    var hex = look.coping, rot = Math.atan2(-(z1 - z0), x1 - x0);
    for (var i = 0; i <= n; i++) B.box(0.14, 0.8, 0.14, hex, x0 + (x1 - x0) * i / n, 0.4, z0 + (z1 - z0) * i / n);
    [0.3, 0.6].forEach(function (y) { B.box(len, 0.08, 0.06, hex, (x0 + x1) / 2, y, (z0 + z1) / 2, { ry: rot, round: 0 }); });
  }

  function buildPlots() {
    var eX0 = CS.OX + 15 * T, sZ0 = CS.OZ + 11 * T;    // where each wing starts
    // the Back Room: rows of whatever is in season, behind a fence
    plot(function (b) { return b.r1 < 11; }, function () {
      var x0 = -X1 + 0.6, x1 = eX0 - 0.4, i = 0;
      fence(x0, sZ0 + 0.4, x0, Z1 - 0.3);
      fence(x0, Z1 - 0.3, x1, Z1 - 0.3);
      for (var r = 0; r < 2; r++) {
        for (var x = x0 + 2.4; x < x1 - 4.5; x += 3.7) put('bed', i++, x, sZ0 + 1.0 + r * 1.9, 0.95);
      }
      put('prop', 2, x1 - 2.2, sZ0 + 2.2, 0.9);
    });
    // the East Wing: a little grove
    plot(function (b) { return b.c1 < 15; }, function () {
      fence(eX0 + 0.5, CS.OZ + 0.4, X1 - 0.3, CS.OZ + 0.4);
      fence(X1 - 0.3, CS.OZ + 0.4, X1 - 0.3, sZ0 - 0.3);
      var i = 0;
      for (var z = CS.OZ + 3; z < sZ0 - 2; z += 4.6) {
        put('tree', i++, eX0 + 2.6, z, 0.75);
        put('tree', i++, eX0 + 6.4, z + 2.3, 0.7);
      }
      put('prop', 0, eX0 + 6.2, CS.OZ + 2.4, 0.7);
    });
    // the corner where both wings meet
    plot(function (b) { return b.c1 < 15 || b.r1 < 11; }, function () {
      for (var i = 0; i < 4; i++) put('bush', i, eX0 + 1.4 + i * 2.0, sZ0 + 1.0 + (i % 2) * 1.6, 0.9, hash(i) * 3);
      put('prop', 1, eX0 + 4.6, sZ0 + 3.2, 0.7);
    });
  }

  /* ------------------------------------------------------------ the path */
  function buildLoop() {
    pts = [[-PE, PS], [PE, PS], [PE, PJ], [PEO, PJ2], [PEO, PN], [-PEO, PN], [-PEO, PJ2], [-PE, PJ]];
    segs = []; loopLen = 0;
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segs.push({ a: a, b: b, len: len, s0: loopLen });
      loopLen += len;
    }
  }

  /* Point at distance s round the loop, and the inward normal there. */
  function pointAt(s, out) {
    s = ((s % loopLen) + loopLen) % loopLen;
    for (var i = 0; i < segs.length; i++) {
      var g = segs[i];
      if (s <= g.s0 + g.len || i === segs.length - 1) {
        var f = (s - g.s0) / g.len;
        var dx = (g.b[0] - g.a[0]) / g.len, dz = (g.b[1] - g.a[1]) / g.len;
        out.x = g.a[0] + (g.b[0] - g.a[0]) * f;
        out.z = g.a[1] + (g.b[1] - g.a[1]) * f;
        out.nx = dz; out.nz = -dx;           // left of travel = towards the shop
        return out;
      }
    }
    return out;
  }

  function pathMeshes(scene) {
    segs.forEach(function (g, i) {
      var L = g.len + PATH_W;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(L, PATH_W),
        CS.mat({ color: look.path, rough: 0.9 }));
      m.material = m.material.clone();
      m.material.map = CS.tex('stone').clone();
      m.material.map.needsUpdate = true;
      m.material.map.repeat.set(L / 2.2, PATH_W / 2.2);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = Math.atan2(g.b[1] - g.a[1], g.b[0] - g.a[0]) * -1;
      m.position.set((g.a[0] + g.b[0]) / 2, -0.03 - i * 0.002, (g.a[1] + g.b[1]) / 2);
      m.receiveShadow = true;
      m.geometry.userData.baked = true;
      scene.add(m);
    });
    // and a spur from the north path up to the porch, where the queue comes in
    var spur = new THREE.Mesh(new THREE.PlaneGeometry(PATH_W, Math.abs(PN - (Z0 - 12.4)) + PATH_W),
      CS.mat({ color: look.path, tex: 'stone', rep: [1, Math.round(Math.abs(PN - Z0 + 12.4) / 2.2)], rough: 0.9 }));
    spur.rotation.x = -Math.PI / 2;
    spur.position.set(CS.DOOR_X, -0.045, (PN + Z0 - 12.4) / 2);
    spur.geometry.userData.baked = true;
    scene.add(spur);
  }

  /* ---------------------------------------------------------- strollers
     Off-duty customers walking the path. Each limb's meshes are baked into
     one, in place, so the walk cycle still swings the same pivots. */
  function bake(g, mat) {
    var groups = [];
    g.traverse(function (o) {
      if (!o.isMesh) return;
      var hit = null;
      for (var i = 0; i < groups.length; i++) if (groups[i].p === o.parent) hit = groups[i];
      if (!hit) { hit = { p: o.parent, list: [] }; groups.push(hit); }
      hit.list.push(o);
    });
    groups.forEach(function (gr) {
      gr.list.forEach(function (m) {
        m.userData.tint = m.material.color.clone();
        gr.p.remove(m);
      });
      var merged = CS.merge(gr.list, mat);
      merged.castShadow = false;
      merged.receiveShadow = false;
      merged.geometry.userData.baked = true;
      gr.p.add(merged);
    });
  }

  function addWalker(i, n, pace) {
    var folk = CS.folkOf(CS.here()), species = folk[i % folk.length];
    var c = CS.models.customer(species, 11 + i * 7);
    bake(c.group, WALKER());
    if (c.parts.mark) c.parts.mark.visible = false;
    var shadow = CS.models.blobShadow();
    shadow.scale.setScalar(0.9);
    var dir = i % 2 ? 1 : -1;
    var w = {
      group: c.group, parts: c.parts, shadow: shadow,
      s: pace ? hash(i) * pace.len : loopLen * i / n + hash(i) * 6,
      pace: pace || null,
      dir: dir,
      lane: pace ? 0 : (dir > 0 ? 0.45 : -0.45),
      speed: 1.1 + hash(i * 3.1) * 0.7,
      pause: 0, nextPause: 5 + hash(i * 5.7) * 14,
      walk: hash(i) * 6, bob: hash(i * 2) * 6, gait: 1,
      ox: 0, oz: 0, x: 0, z: 0, yaw: 0
    };
    root.add(c.group);
    root.add(shadow);
    walkers.push(w);
  }

  var tmp = { x: 0, z: 0, nx: 0, nz: 0 };

  /* Where a walker is: round the loop, or -- for one pottering about in a
     plot -- back and forth along its own short beat, facing the camera
     whenever it stops. */
  function placeOf(w, out) {
    if (!w.pace) return pointAt(w.s, out);
    var p = w.pace, L = p.len, s = ((w.s % (2 * L)) + 2 * L) % (2 * L);
    var f = s < L ? s / L : 2 - s / L;
    out.x = p.a[0] + (p.b[0] - p.a[0]) * f;
    out.z = p.a[1] + (p.b[1] - p.a[1]) * f;
    out.nx = 0; out.nz = 1;
    return out;
  }

  var ear = null;      // the camera, for how loud a stroller sounds

  /* A stroller who stops to wave says hello in their own voice, quieter
     the further they are from where the camera is looking. */
  function greet(w) {
    if (!ear) return;
    var d = Math.hypot(w.x - ear.position.x, w.z - ear.position.z);
    var v = CS.clamp(1 - (d - 14) / 32, 0, 1) * 0.75;
    if (v > 0.08) CS.audio.voice(w.parts.species.look, v);
  }

  function updateWalkers(dt) {
    var i, w;
    for (i = 0; i < walkers.length; i++) {
      w = walkers[i];
      // a plot you have bought takes its gardener with it
      var here = !w.pace || !w.pace.plot || w.pace.plot.mesh.visible;
      w.group.visible = w.shadow.visible = here;
      if (!here) continue;
      var moving = true;
      if (w.pause > 0) {
        w.pause -= dt;
        moving = false;
        if (w.pause <= 0) w.nextPause = 8 + Math.random() * 16;
      } else {
        w.s += w.dir * w.speed * dt;
        w.nextPause -= dt;
        if (w.nextPause <= 0) { w.pause = 2 + Math.random() * 4; greet(w); }
      }
      placeOf(w, tmp);
      // pushes from bumping into someone fade back to the lane
      w.ox *= Math.max(0, 1 - dt * 1.5);
      w.oz *= Math.max(0, 1 - dt * 1.5);
      var nx = tmp.x + tmp.nx * w.lane + w.ox, nz = tmp.z + tmp.nz * w.lane + w.oz;
      var mx = nx - w.x, mz = nz - w.z, moved = Math.hypot(mx, mz);
      w.x = nx; w.z = nz;

      // face the way they are going; stood still, turn to look at the shop
      var want = moving && moved > 0.0005 ? Math.atan2(mx, mz) : Math.atan2(tmp.nx, tmp.nz);
      var diff = ((want - w.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      w.yaw += diff * Math.min(1, dt * 6);

      w.gait += ((moving ? 1 : 0) - w.gait) * Math.min(1, dt * 8);
      w.walk += moved * 4.4;
      w.bob += dt * 1.9;
      var p = w.parts, sw = Math.sin(w.walk) * 0.8 * w.gait;
      p.legL.rotation.x = sw;
      p.legR.rotation.x = -sw;
      p.armL.rotation.x = -sw * 0.7;
      p.armR.rotation.x = sw * 0.7 - (w.pause > 0 && w.pause < 1.2 ? 1.6 : 0);   // a wave
      if (p.tail && p.species.sway !== 'none') p.tail.rotation.y = Math.sin(w.bob * 1.2) * 0.2;
      w.group.position.set(w.x, Math.abs(Math.sin(w.walk)) * 0.06 * w.gait + Math.sin(w.bob) * 0.015, w.z);
      w.group.rotation.y = w.yaw;
      w.shadow.position.set(w.x, -0.01, w.z);
    }

    // strollers are solid to one another too
    for (i = 0; i < walkers.length; i++) {
      for (var j = i + 1; j < walkers.length; j++) {
        var a = walkers[i], b = walkers[j];
        if (!a.group.visible || !b.group.visible) continue;
        var dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        if (d >= 0.75 || d < 1e-4) continue;
        var over = (0.75 - d) * 0.5, ux = dx / d, uz = dz / d;
        a.ox -= (ux + uz * 0.5) * over; a.oz -= (uz - ux * 0.5) * over;
        b.ox += (ux + uz * 0.5) * over; b.oz += (uz - ux * 0.5) * over;
      }
    }
  }

  /* A little life in the air: motes that drift on their own and, on Thunder
     Mountain, the sky going white now and then. */
  function buildWeather(lowSpec) {
    sky = [];
    var D = { ice: [0xffffff, 60, -1.1], fire: [0xff9a3a, 40, 0.9], clouds: [0xfff6c0, 34, 0.25], forest: [0xb8fff0, 34, 0.2],
      swamp: [0xe8ff9a, 26, 0.15], galaxy: [0xffffff, 50, 0.1], candy: [0xff9ac8, 24, -0.4] }[look.id];
    if (D) {
      var n = lowSpec ? Math.round(D[1] / 2) : D[1], pos = new Float32Array(n * 3);
      for (var i = 0; i < n; i++) { pos[i * 3] = (hash(i) - 0.5) * 60; pos[i * 3 + 1] = hash(i * 2.2) * 12; pos[i * 3 + 2] = CZ + (hash(i * 3.7) - 0.5) * 64; }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.userData.baked = true;
      var p = new THREE.Points(g, new THREE.PointsMaterial({ color: CS.linear(D[0]), size: 0.16, transparent: true, opacity: 0.8, depthWrite: false }));
      p.frustumCulled = false;
      root.add(p);
      sky.push({ p: p, vy: D[2] });
    }
    storm = look.storm ? { t: 4, on: 0 } : null;
  }

  function updateWeather(dt) {
    sky.forEach(function (s) {
      var a = s.p.geometry.attributes.position;
      for (var i = 0; i < a.count; i++) {
        var y = a.getY(i) + s.vy * dt * (0.6 + hash(i) * 0.8);
        if (y < 0) y += 12; else if (y > 12) y -= 12;
        a.setY(i, y);
      }
      a.needsUpdate = true;
    });
    if (storm) {
      storm.t -= dt; storm.on = Math.max(0, storm.on - dt * 2.6);
      if (storm.t <= 0) { storm.t = 5 + Math.random() * 9; storm.on = 1; if (CS.game && CS.game.state.phase === 'play') CS.audio.thunder(); }
    }
  }

  /* ------------------------------------------------------------- module */
  CS.grounds = {
    /* How bright the lightning is this instant, 0..1, for daylight.js. */
    flash: function () { return storm ? storm.on * storm.on : 0; },

    /* Put the kitchen down on the island CS.here() names, clearing away the
       one it was on before. */
    build: function (scene, opts) {
      sceneRef = scene || sceneRef;
      optsRef = opts || optsRef;
      var lowSpec = !!(optsRef && optsRef.lowSpec);
      if (root) {
        sceneRef.remove(root);
        CS.dispose(root);
        walkers.length = 0; plots.length = 0;
      }
      var w = CS.here();
      look = w.look; look.id = w.id; look.seed = w.index * 1.7;
      kit = CS.scenery.kit(w.id);
      root = new THREE.Group();
      sceneRef.add(root);
      B = new CS.scenery.Bag();
      buildLoop();
      buildLand();
      pathMeshes(root);

      // ---- clumps, beds and lamps right against the shop's walls, which is
      // the strip a phone's camera actually sees past the edge
      var ex = X1 + 1.4, sz = Z1 + 1.3, z, x, i = 0;
      for (z = Z0 + 2; z < Z1 - 1; z += 4.4, i++) {
        put('bush', i, ex, z, 0.9); put('bush', i + 1, -ex, z + 2.2, 0.9);
        put('lamp', i, ex + 0.3, z + 2.2); put('lamp', i, -ex - 0.3, z);
      }
      for (x = -X1 + 3, i = 0; x < X1 - 2; x += 6.6, i++) {
        put('bed', i, x, sz);
        put('bush', i, x + 3.6, sz, 0.75);
      }
      for (x = -X1 + 6; x < X1; x += 13) put('lamp', 0, x, PS + PATH_W / 2 + 0.6);

      // benches facing the path
      bench(PE + PATH_W / 2 + 0.8, -2, -Math.PI / 2);
      bench(-PE - PATH_W / 2 - 0.8, 4, Math.PI / 2);
      bench(-8, PS + PATH_W / 2 + 0.8, Math.PI);
      bench(10, PS + PATH_W / 2 + 0.8, Math.PI);

      // ---- beyond the path: the square, its stalls, odds and ends
      put('centre', 0, 0, PS + 6.5);
      put('bed', 1, -6, PS + 6.5, 1, Math.PI / 2);
      put('bed', 2, 6, PS + 6.5, 1, Math.PI / 2);
      put('stall', 1, PEO + 4, -8, 1, -Math.PI / 2);
      put('stall', 0, PEO + 4, 2, 1, -Math.PI / 2);
      put('stall', 2, -PEO - 4, -4, 1, Math.PI / 2);
      put('stall', 3, -PEO - 4, 6, 1, Math.PI / 2);
      put('prop', 0, -PE - 6, PS + 4); put('prop', 1, -PE - 3.4, PS + 6.5, 1, 0.5);
      put('prop', 3, PE + 6, PS + 3.5); put('prop', 2, PE + 8, PS + 6); put('prop', 4, PE + 3.6, PS + 7.4, 1, -0.4);
      put('lamp', 1, PEO + 1.8, -13); put('lamp', 1, -PEO - 1.8, -13);

      // ---- trees: a few near, a band towards the shore, tall ones behind
      [[PE + 6, 10], [PE + 9, -16], [-PE - 7, -12], [-PE - 9, 14], [-14, PS + 9], [15, PS + 10],
       [PEO + 9, 8], [-PEO - 9, -2], [PEO + 8, -20], [-PEO - 8, -20], [24, PS + 9], [-24, PS + 9]]
        .forEach(function (t, k) { put('tree', k, t[0], t[1], 0.95 + hash(k * 1.7) * 0.4, hash(k) * 6); });
      for (var k = 0; k < 10; k++) {
        var px = -30 + k * 6.6 + hash(k) * 2, pz = PN - 4 - hash(k * 3) * 3;
        if (Math.abs(px - CS.DOOR_X) < 3) continue;
        put('tall', k, px, pz, 1.0 + hash(k * 9) * 0.5, 0);
      }
      // ---- and the big thing on the horizon, dead ahead of the dining room,
      // which is where the camera looks when a boss comes to lunch
      put('landmark', 0, CS.DOOR_X, PN - 14, 1.15);

      buildPlots();
      B.bake(root, !lowSpec);
      B = null;
      buildWeather(lowSpec);

      // ---- the strollers: this island's own people
      var n = lowSpec ? 5 : 9;
      for (var wk = 0; wk < n; wk++) addWalker(wk, n);
      // and two pottering about the unbought plots, right where a phone looks
      var eX0 = CS.OX + 15 * T, sZ0 = CS.OZ + 11 * T;
      function beat(a, b, plotIdx) {
        return { a: a, b: b, len: Math.hypot(b[0] - a[0], b[1] - a[1]), plot: plots[plotIdx] };
      }
      addWalker(n, n, beat([-X1 + 3, sZ0 + 1.9], [eX0 - 6.5, sZ0 + 1.9], 0));
      addWalker(n + 1, n, beat([eX0 + 4.5, CS.OZ + 2], [eX0 + 4.5, sZ0 - 1.5], 1));

      CS.noMirror(root);
      CS.grounds.sync();
      return root;
    },

    /* Hide the dressing on any plot you have since bought. Called whenever
       the kitchen is rebuilt, which is what buying a wing does. */
    sync: function () {
      var b = CS.layout.bounds;
      plots.forEach(function (p) { p.mesh.visible = p.test(b); });
    },

    update: function (dt, camera) {
      ear = camera || ear;
      if (!root) return;
      updateWalkers(dt);
      updateWeather(dt);
    }
  };
})(window.CS);
