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
  var storm = null, wild = [], hens = [], clock = 0;       // what moves: lightning, wildlife, the farm's hens
  var N = CS.nature;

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
  function buildLand(lowSpec) {
    // a wobbly coastline, with a lip so it reads as an island and not a rug
    var top = new THREE.Shape(), i, id = look.id;
    function edge(a, grow) {
      var k = 1 + Math.sin(a * 5 + look.seed) * 0.03 + Math.sin(a * 3 + look.seed * 2) * 0.04 + Math.sin(a * 11 + look.seed) * 0.012;
      return [Math.cos(a) * (RX + grow) * k, -Math.sin(a) * (RZ + grow) * k];
    }
    for (i = 0; i < 84; i++) { var p = edge(i / 84 * Math.PI * 2, 0); if (i) top.lineTo(p[0], -p[1]); else top.moveTo(p[0], -p[1]); }
    var geo = new THREE.ShapeGeometry(top);
    geo.userData.baked = true;
    var land = new THREE.Mesh(geo, N.ground(id, CS.scenery.turf(id), 1 / 7.5));
    land.rotation.x = -Math.PI / 2;
    land.position.set(0, -0.08, CZ);
    land.receiveShadow = true;
    root.add(land);

    // the shore: sand (or bare rock) dropping to the waterline
    var rocky = { city: 'city', fire: 'fire', thunder: 'thunder', galaxy: 'galaxy', clouds: 'clouds', candy: 'candy', ice: 'ice' }[id] || 'beach';
    var shore = new THREE.Mesh(N.annulus(edge, -0.4, 4.5, -0.075, -2.2), N.ground(rocky, CS.scenery.turf(rocky), 1 / 6, { color: rocky === 'beach' ? 0xf0f0f0 : 0xb8b8b8, side: THREE.DoubleSide }));
    shore.position.z = CZ; shore.receiveShadow = true;
    root.add(shore);

    var seaGeo = new THREE.CircleGeometry(130, 40), sm;
    seaGeo.userData.baked = true;
    if (look.seaGlow) sm = N.lava(look.sea);
    else if (look.space) sm = N.space(0x0a0620, 0x5a3ac0);
    else { sm = N.sea({ foam: look.cave ? 0.1 : 0.55 }); sm.color.copy(CS.linear(look.sea)); }
    var sea = new THREE.Mesh(seaGeo, sm);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -2.0, CZ);
    root.add(sea);
    if (!look.space && !look.seaGlow && !look.cave) {
      var foam = new THREE.Mesh(N.annulus(edge, 3.7, 9, -1.93, -1.93), N.surf(id === 'candy' ? 0xfff0f8 : 0xffffff));
      foam.material.side = THREE.DoubleSide; foam.position.z = CZ; foam.renderOrder = 2;
      root.add(foam);
    }
    if (!look.cave) root.add(N.dome());

    // mist where there ought to be some: a whole sea of it round the cloud isle
    var M = { clouds: [90, 0xffffff, 0xb8b0e8, 1], swamp: [26, 0xe8f0c8, 0x8a9a70, 0.42], thunder: [34, 0xb0b4d0, 0x50527a, 0.8], forest: [18, 0xc0d8f0, 0x6a78a8, 0.34], ice: [18, 0xffffff, 0xb0c8e4, 0.4], fire: [22, 0x9a6a5a, 0x3a1c20, 0.6] }[id];
    if (M) {
      var list = [], n = lowSpec ? Math.round(M[0] * 0.45) : M[0];
      for (i = 0; i < n; i++) { var a = i * 2.39996, d = id === 'clouds' ? 46 + hash(i) * 36 : 27 + hash(i) * 22; list.push([Math.sin(a) * d, id === 'clouds' ? -2.4 + hash(i * 3) * 1.6 : 0.5 + hash(i * 3) * 1.4, CZ + Math.cos(a) * d, id === 'clouds' ? 8 + hash(i * 5) * 7 : 5 + hash(i * 5) * 4, 0.9]); }
      root.add(N.fog(list, { lit: M[1], dim: M[2], alpha: M[3], bolt: id === 'thunder' ? 1 : 0, seed: 3 }));
    }
    if (id === 'ice') { var au = N.aurora(90, 16, 0x50ffb0, 0x9a70ff); au.position.set(0, 14, CZ - 42); root.add(au); }
  }

  /* How far (x, z) is from the path, for keeping the grass off it. */
  function offPath(x, z) {
    var best = 99;
    segs.forEach(function (g) {
      var dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1], k = CS.clamp(((x - g.a[0]) * dx + (z - g.a[1]) * dz) / (g.len * g.len), 0, 1);
      best = Math.min(best, Math.hypot(x - g.a[0] - dx * k, z - g.a[1] - dz * k));
    });
    return best;
  }
  function buildGrass(lowSpec) {
    CS.scenery.meadow(B, look.id, lowSpec ? 700 : 3400, 1, function (i) {
      var x, z;
      if (i % 3) { var a = hash(i * 1.1) * 6.283, d = Math.sqrt(hash(i * 2.7)) * 41; x = Math.sin(a) * d; z = CZ + Math.cos(a) * d; }
      else {            // thickest along the edge of the path
        var s = pointAt(hash(i * 3.3) * loopLen, {}), e = (PATH_W / 2 + 0.12 + hash(i * 4.1) * hash(i * 5.9) * 2.6) * (i % 2 ? 1 : -1);
        x = s.x + s.nx * e; z = s.z + s.nz * e;
      }
      if (Math.abs(x) < X1 + 0.7 && z > Z0 - 13 && z < Z1 + 0.6) return null;
      if (offPath(x, z) < PATH_W / 2 + 0.1 || Math.hypot(x, z - PS - 6.5) < 2.9 || Math.abs(x - CS.DOOR_X) < 1.5 && z < Z0 && z > PN) return null;
      return [x, -0.1, z];
    });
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
    B.bake(g, false, 14);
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
      CS.detail(m.material);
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

  /* A little life in the air: whatever drifts, falls, flies or flickers here
     and, on Thunder Mountain, the sky going white now and then. */
  var AIR = CS.AIR = {
    farm: [['petal', 46, { vy: -0.35, colors: [0xffffff, 0xffc0d4], size: 0.2 }], ['mote', 40, { vy: 0.1, colors: [0xfff0b0], size: 0.1, blink: 2 }]],
    candy: [['sprinkle', 70, { vy: -0.7, colors: [0xff4a7a, 0xffd02a, 0x5ad86a, 0x4ab0ff, 0xb070ff], size: 0.22, spin: 2 }]],
    beach: [['mote', 40, { vy: 0.05, colors: [0xffffff, 0xfff0c0], size: 0.14, blink: 5, glow: true, wind: [1.2, 0.2] }]],
    swamp: [['ember', 60, { vy: 0.08, colors: [0xd8ff6a, 0xb0ff8a], size: 0.3, blink: 3, glow: true, wobble: 1.4, wind: [0.1, 0] }], ['leaf', 20, { vy: -0.4, colors: [0x9aa04a, 0xb88a3a], size: 0.22 }]],
    forest: [['ember', 70, { vy: 0.1, colors: [0x9af8ff, 0xe0a8ff, 0xb8ffc0], size: 0.32, blink: 3, glow: true, wobble: 1.3, wind: [0.1, 0] }], ['leaf', 34, { vy: -0.5, colors: [0x6a7ab8, 0x58a08a, 0x9a78c0], size: 0.24 }]],
    city: [['ember', 46, { vy: 0.35, colors: [0xffb04a, 0xff7a4a], size: 0.18, blink: 2, glow: true }]],
    desert: [['mote', 130, { vy: -0.05, colors: [0xffe0a0, 0xe8b868], size: 0.11, wind: [5, 0.7], wobble: 1 }]],
    ice: [['flake', 190, { vy: -1.0, size: 0.2, wind: [0.7, 0.2], spin: 0.7 }]],
    thunder: [],
    fire: [['ember', 130, { vy: 1.5, colors: [0xffa03a, 0xff5a1a, 0xffd86a], size: 0.24, glow: true, gain: 1.6, wobble: 0.9 }], ['mote', 60, { vy: -0.35, colors: [0x6a5a5a], size: 0.13 }]],
    clouds: [['star', 60, { vy: 0.15, colors: [0xfff0a0, 0xffc0e8, 0xc0e0ff], size: 0.28, blink: 4, glow: true, spin: 0.4 }], ['petal', 40, { vy: -0.3, colors: [0xffc0e0, 0xe0d0ff], size: 0.2 }]],
    galaxy: [['star', 90, { vy: 0.1, colors: [0xffffff, 0x9affea, 0xffa8f0], size: 0.28, blink: 4, glow: true, spin: 0.3 }]]
  };
  function buildWeather(lowSpec) {
    var box = [-36, -0.2, CZ - 36, 72, 12, 72], hole = [-X1 - 0.3, X1 + 0.3, Z0 - 13, Z1 + 0.2];      // none of it indoors
    (AIR[look.id] || []).forEach(function (a) { a[2].hole = hole; root.add(N.drift(a[0], Math.round(a[1] * (lowSpec ? 0.45 : 1.3)), box, a[2])); });
    if (look.storm) root.add(N.rain(lowSpec ? 260 : 900, [-36, -0.2, CZ - 36, 72, 14, 72], hole));
    wild = CS.life.add(root, look.id, [-27, 0.2, CZ - 28, 54, 10, 56], lowSpec ? 5 : 12, 1); wild.hole = hole;      // nor any birds over the stoves
    storm = look.storm ? { t: 4, on: 0 } : null;

    // the farm's own hens, scratching about beside the path
    hens = [];
    if (look.id === 'farm') [[0xc8743a, 1], [0xf6f0e4, 1], [0x4a3a38, 0], [0xe0a050, 1], [0xffffff, 2]].slice(0, lowSpec ? 3 : 5).forEach(function (h, i) {
      var m = CS.models.hen({ hex: h[0], pattern: h[1] });
      m.group.scale.setScalar(0.95 + hash(i) * 0.2); root.add(m.group);
      hens.push({ m: m, x: -9 + i * 4.3, z: PS + 3.2 + (i % 2) * 2, yaw: i * 2, tx: 0, tz: 0, t: i, go: 0, hx: -9 + i * 4.3, hz: PS + 3.4 + (i % 2) * 1.6 });
    });
  }

  function updateHens(dt) {
    hens.forEach(function (h) {
      h.t -= dt;
      if (h.t <= 0) { h.go = h.go ? 0 : 1; h.t = h.go ? 1.5 + Math.random() * 2 : 2 + Math.random() * 4; h.tx = h.hx + (Math.random() - 0.5) * 5; h.tz = h.hz + (Math.random() - 0.5) * 2.4; }
      var dx = h.tx - h.x, dz = h.tz - h.z, d = Math.hypot(dx, dz), on = h.go && d > 0.15;
      if (on) {
        h.yaw += (((Math.atan2(dx, dz) - h.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 5);
        h.x += Math.sin(h.yaw) * dt * 0.85; h.z += Math.cos(h.yaw) * dt * 0.85;
      }
      h.m.group.position.set(h.x, -0.06, h.z); h.m.group.rotation.y = h.yaw;
      h.m.act(on ? 'walk' : 'peck', clock + h.hx, dt);
    });
  }

  function updateWeather(dt) {
    if (storm) {
      storm.t -= dt; storm.on = Math.max(0, storm.on - dt * 2.6);
      if (storm.t <= 0) { storm.t = 5 + Math.random() * 9; storm.on = 1; if (CS.game && CS.game.state.phase === 'play') CS.audio.thunder(); }
    }
    N.U.flash.value = storm ? storm.on * storm.on : 0;
    updateHens(dt);
    CS.life.update(wild, clock);
    CS.scenery.animate(root, clock);
    plots.forEach(function (p) { if (p.mesh.visible) CS.scenery.animate(p.mesh, clock); });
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
      buildLand(lowSpec);
      buildGrass(lowSpec);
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
      B.bake(root, !lowSpec, 14);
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
      clock += dt;
      if (!root) return;
      updateWalkers(dt);
      updateWeather(dt);
    }
  };
})(window.CS);
