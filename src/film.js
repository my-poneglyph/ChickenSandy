/* The films: who stands where, what they do, and where the camera is.

   CS.story.play() turns a list of [who, line, picture] from worlds.js into a
   little picture: a live scene at the top of a card, and the words below.
   The scenery comes from sets.js and the cast from story.js and models.js.

   A picture may name a `shot`: one of the directed scenes in SHOTS, which is
   a function of the time since the page turned. Everything in it is worked
   out afresh from that time, every frame, so a scene can be left, replayed or
   skipped at any moment without anything being in the wrong place. Pages
   without a shot get the plain staging in SHOTS.plain.

   Some scenes happen inside somebody's head. Those return a `dream`: a
   second scene, drawn first and then shown in a thought bubble (or over the
   whole picture, until the camera lets on). */
window.CS = window.CS || {};
(function (CS) {
  'use strict';
  var T = CS.sets, hash = CS.scenery.hash, st = null;
  function add(p, m) { p.add(m); return m; }
  function E(t, a, b) { var k = CS.clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }       // ease from a to b
  function L(a, b, k) { return a + (b - a) * k; }
  function hump(t, a, b) { return t > a && t < b ? Math.sin((t - a) / (b - a) * Math.PI) : 0; }
  function low() { return !!(CS.platform && CS.platform.mobile); }

  /* ------------------------------------------------------------- the stage */
  function stage() {
    if (st) return st;
    st = { cast: {}, sets: {}, props: {} };
    st.r = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    st.r.outputEncoding = THREE.sRGBEncoding; st.r.toneMapping = THREE.ACESFilmicToneMapping; st.r.toneMappingExposure = 0.98; st.r.autoClear = false;
    st.r.shadowMap.enabled = true; st.r.shadowMap.type = low() ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    var sc = st.sc = new THREE.Scene(); sc.environment = CS.nature.env(st.r); sc.fog = new THREE.Fog(0xffffff, 12, 95); st.fog = sc.fog;
    st.hemi = add(sc, new THREE.HemisphereLight(0xffffff, 0x8a6a5a, 0.6));
    var k = st.key = add(sc, new THREE.DirectionalLight(0xffffff, 1.35)); k.position.set(-4, 7, 7); k.castShadow = true; k.shadow.mapSize.setScalar(low() ? 1024 : 2048); k.shadow.bias = -0.0006; k.shadow.normalBias = 0.03; k.shadow.radius = 3;
    var q = k.shadow.camera; q.left = -8; q.right = 8; q.top = 8; q.bottom = -5; q.near = 0.5; q.far = 30;
    st.rim = add(sc, new THREE.DirectionalLight(0xffffff, 0.8)); st.rim.position.set(-3, 4, -7);       // the sun itself, behind them
    st.sky = add(sc, T.sky());
    st.cam = new THREE.PerspectiveCamera(26, 1.78, 0.05, 400);
    st.bubble = new T.Bubble(st.r.capabilities.isWebGL2);
    // hearts and sparkles, kept in a drawer
    var s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.5, 0.1, -0.9, 1.15, 0, 0.45); s.bezierCurveTo(0.9, 1.15, 1.5, 0.1, 0, -0.9);
    st.heart = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 4, curveSegments: 14 }); st.heart.translate(0, 0, -0.1);
    st.hearts = []; st.sparks = [];
    for (var i = 0; i < 18; i++) { var m = add(sc, new THREE.Mesh(st.heart, CS.mat({ color: i % 3 ? 0xff5a88 : 0xff9ab8, rough: 0.25, emissive: 0x5a0a20 }))); st.hearts.push(m); st.sparks.push(add(sc, T.flare(0xfff2c0, 0.4))); }
    return st;
  }

  /* ------------------------------------------------------------- the cast */
  /* Biscuit's film face. In the kitchen he only ever beams; up close he
     needs eyes that open, and cheeks that give him away. */
  function makeUp(s) {
    var P = s.parts, h = P.head, f = { open: [], lid: [] }, INK = { color: 0x2a1d1a, rough: 0.5 }, DOWN = { color: 0xf6c437, rough: 0.95, tex: 'fluff' }, i;
    P.face.visible = false;
    function pair(fn) { var g = add(h, new THREE.Group()); [-1, 1].forEach(function (s) { var e = add(g, new THREE.Group()); e.position.set(s * 0.15, 0.25, 0.342); e.rotation.y = s * 0.42; fn(e, s); }); return g; }
    f.happy = pair(function (e) { add(e, CS.torus(0.055, 0.014, Math.PI, INK, 0, 0, 0)); });
    f.open = pair(function (e, s) {
      add(e, CS.ball(0.07, 0.088, 0.03, { color: 0x22140e, rough: 0.08 }, 0, 0.02, 0)); add(e, CS.ball(0.048, 0.036, 0.014, { color: 0x9a5a28, rough: 0.15 }, 0, -0.026, 0.02));
      add(e, CS.ball(0.022, 0.026, 0.008, { color: 0xffffff, basic: true }, -0.02, 0.052, 0.029)); add(e, CS.ball(0.01, 0.01, 0.006, { color: 0xffffff, basic: true }, 0.024, -0.006, 0.032));
    });
    f.lids = pair(function (e, s) { var l = add(e, CS.shell(0.079, 0.097, 0.042, DOWN, 0, 6.2832, 0, 1.45)); l.position.set(0, 0.02, 0); add(e, CS.torus(0.074, 0.008, Math.PI, INK, 0, 0.03, 0.012)).scale.y = 0.06; });
    f.brows = pair(function (e, s) { var b = add(e, CS.torus(0.075, 0.013, 1.7, { color: 0xb07a1c, rough: 0.9 }, 0, 0.075, 0.0)); b.rotation.z = 0.72; b.scale.y = 0.6; });
    f.love = pair(function (e) { var m = add(e, new THREE.Mesh(st.heart, CS.mat({ color: 0xff3a6e, rough: 0.15, emissive: 0x5a0a20 }))); m.scale.setScalar(0.078); m.position.set(0, 0.03, 0.03); });
    f.shades = pair(function (e, s) { add(e, CS.box(0.2, 0.135, 0.035, { color: 0x14121c, rough: 0.06, metal: 0.3, round: 0.05 }, s * -0.004, 0.012, 0.05)); add(e, CS.box(0.06, 0.012, 0.01, { color: 0xb8d0ff, basic: true, round: 0.004 }, -0.04, 0.045, 0.069)).rotation.z = 0.5; });
    add(f.shades, CS.box(0.1, 0.022, 0.03, { color: 0x14121c, rough: 0.1 }, 0, 0.285, 0.41));
    // the blush: two soft blooms on a skin laid over the face, and a second skin for when it spreads
    function skin(fn) {
      var c = document.createElement('canvas'); c.width = 512; c.height = 256; fn(c.getContext('2d')); var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
      var m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 1.5708 - 1.15, 2.3, 0.95, 1.35), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, emissive: 0x5a1020, emissiveIntensity: 0.25, envMapIntensity: 0.2 }));
      m.scale.set(0.409, 0.359, 0.379); m.position.y = 0.2; m.castShadow = false; m.renderOrder = 2; return add(h, m);
    }
    function bloom(x, X, Y, R, a) { var g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, 'rgba(255,84,120,' + a + ')'); g.addColorStop(0.55, 'rgba(255,96,130,' + a * 0.7 + ')'); g.addColorStop(1, 'rgba(255,110,140,0)'); x.save(); x.translate(X, Y); x.scale(1, 0.72); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); x.restore(); }
    f.blush = skin(function (x) { [128, 384].forEach(function (X) { bloom(x, X, 132, 74, 0.95); x.strokeStyle = 'rgba(226,52,92,.75)'; x.lineWidth = 5; x.lineCap = 'round'; for (var k = -1; k < 2; k++) { x.beginPath(); x.moveTo(X + k * 20 + 7, 118); x.lineTo(X + k * 20 - 7, 144); x.stroke(); } }); });
    f.flush = skin(function (x) { bloom(x, 256, 120, 250, 0.75); bloom(x, 128, 120, 120, 0.6); bloom(x, 384, 120, 120, 0.6); });
    s.film = f;
    s.hatY = P.hat.position.y;
  }
  /* The princess's eyes can fill with stars. */
  function starryEyes(p) {
    var s = new THREE.Shape(); for (var i = 0; i < 8; i++) { var r = i % 2 ? 0.26 : 1, a = i * 0.7854; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    var g = new THREE.ShapeGeometry(s), m = new THREE.MeshBasicMaterial({ color: 0xffffff }), pk = new THREE.MeshBasicMaterial({ color: 0xffd0e4 }); p.stars = [];
    p.parts.eyes.forEach(function (e, side) { [[-0.0035, 0.005, 0.0125], [0.0068, -0.0045, 0.0062], [-0.006, -0.0095, 0.005], [0.005, 0.0115, 0.0042]].forEach(function (q, k) { var o = add(e.open, new THREE.Mesh(g, k ? pk : m)); o.position.set(q[0], q[1], 0.0108 - k * 0.0003); o.userData = { r: q[2], k: k + side * 0.5 }; p.stars.push(o); }); });
  }
  /* A cape of real cloth: pinned at the collar, and the wind has the rest. */
  function cloak(s) {
    var g = new THREE.PlaneGeometry(1, 1, 16, 14), m = new THREE.Mesh(g, CS.mat({ color: 0xd8343e, rough: 0.7, side: true, emissive: 0x3a060a }));
    g.userData.baked = true; m.castShadow = true; m.frustumCulled = false; m.position.set(0, 0.66, 0); s.parts.body.add(m);
    return m;
  }
  function billow(m, gust) {
    var p = m.geometry.attributes.position, t = st.now, i = 0;
    for (var b = 0; b <= 14; b++) for (var a = 0; a <= 16; a++, i++) {
      var u = a / 8 - 1, v = b / 14, w = Math.pow(v, 1.25), r = 0.4 + v * 0.16, an = u * (1.5 - v * 0.35), wave = Math.sin(u * 3.2 + v * 4.5 - t * (4 + gust * 5)) * (0.03 + gust * 0.22) * v;
      p.setXYZ(i, Math.sin(an) * r * (1 + v * 0.25) - gust * w * 2.7 + wave * 0.5, -v * Math.max(0.3, 0.82 - gust * 0.9) - u * w * Math.min(0.6, gust * 1.5) + Math.sin(v * 6 - t * 4.5) * (0.02 + gust * 0.12) * v, -Math.cos(an) * r - w * gust * 0.5 + wave);
    }
    p.needsUpdate = true; m.geometry.computeVertexNormals();
  }
  function actor(id) {
    var c = st.cast;
    if (c[id]) return c[id];
    if (id === 'chef') { c[id] = CS.models.chef(); c[id].cape = cloak(c[id]); makeUp(c[id]); }
    else if (id === 'princess') { c[id] = CS.models.princess(); starryEyes(c[id]); }
    else if (id === 'ufo') c[id] = T.ship();
    else if (id === 'frogship') { c[id] = CS.models.frogship(); c[id].hand = true; }       // hand: struck with the set when the story is over
    else if (id.indexOf('hand:') === 0) { var a = CS.models.assistant(id.slice(5)); a.group.scale.setScalar(0.8); c[id] = { group: new THREE.Group(), parts: a.parts, hand: true }; c[id].group.add(a.group); }      // a new helper, come to join
    else {
      var m = CS.bossLooks[id]();          // a boss, at story-book size
      if (CS.melt) CS.melt(m.group);
      CS.bake(m.group); m.group.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
      var g = new THREE.Group(); m.group.scale.setScalar(0.31 * (m.scale || 1)); g.add(m.group);
      c[id] = { group: g, parts: m.parts, boss: m };
    }
    c[id].id = id; st.sc.add(c[id].group);
    return c[id];
  }
  function prop(id) {
    var p = st.props[id];
    if (!p) { p = st.props[id] = T[id](); st.sc.add(p.group || p); }
    (p.group || p).visible = true;
    return p;
  }

  /* Clear the stage and set it: a land at an hour, or 'space', 'cabin', 'dream'. */
  function begin(where, hour) {
    var k;
    for (k in st.cast) st.cast[k].group.visible = false;
    for (k in st.props) (st.props[k].group || st.props[k]).visible = false;
    st.hearts.forEach(function (h) { h.visible = false; }); st.sparks.forEach(function (h) { h.visible = false; });
    for (k in st.sets) st.sets[k].visible = false;
    var g = st.sets[where];
    if (!g) {
      var one = where === 'space' || where === 'cabin' || where === 'dream';
      if (!one) for (k in st.sets) if (st.sets[k].userData.land) { st.sc.remove(st.sets[k]); CS.dispose(st.sets[k]); delete st.sets[k]; }     // one land at a time
      g = st.sets[where] = one ? T[where]() : T.world(where); g.userData.land = !one; st.sc.add(g);
    }
    g.visible = true; g.userData.tick(st.now);
    st.sky.visible = g.userData.land && where !== 'galaxy'; st.sc.fog = st.sky.visible ? st.fog : null;
    st.key.position.set(-4, 7, 7); st.key.target.position.set(0, 0, 0);
    if (st.sky.visible) T.weather(st, where, hour);
    else {
      var d = where === 'dream', c = where === 'cabin';
      st.hemi.color.copy(CS.linear(d ? 0xffe0ec : 0xa8a0ff)); st.hemi.groundColor.copy(CS.linear(d ? 0xff9ac0 : 0x3a2a6a)); st.hemi.intensity = d ? 0.75 : c ? 0.85 : 0.4;
      st.key.color.copy(CS.linear(d ? 0xfff0d8 : c ? 0xffd8f0 : 0xfff0dc)); st.key.intensity = d ? 1.4 : c ? 0.85 : 1.5; st.rim.color.copy(CS.linear(d ? 0xffb0d8 : 0x8af0ff)); st.rim.intensity = d ? 1 : 1.1;
      if (where === 'galaxy' && !g.userData.out) { g.userData.out = true; g.add(T.space().children[0]); }
    }
    return g;
  }
  /* The camera: from, at, how wide. On a tall screen it opens up, so that
     whoever was in the picture still is. */
  function shoot(p, q, fov) {
    var c = st.cam, a = st.asp; c.aspect = a;
    c.fov = a < 1.6 ? 2 * Math.atan(Math.tan(fov * Math.PI / 360) * Math.pow(1.6 / a, 0.85)) * 180 / Math.PI : fov;
    c.position.set(p[0], p[1], p[2]); c.up.set(0, 1, 0); c.lookAt(q[0], q[1], q[2]); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  function glide(A, B, k) { shoot([0, 1, 2].map(function (i) { return L(A[0][i], B[0][i], k); }), [0, 1, 2].map(function (i) { return L(A[1][i], B[1][i], k); }), L(A[2], B[2], k)); }
  var V = new THREE.Vector3();
  function onScreen(x, y, z) { V.set(x, y, z).project(st.cam); return [V.x * 0.5 * st.asp, V.y * 0.5]; }
  function cue(t, at, fn) { if (t >= at && t - st.dt < at) fn(); }

  /* ---------------------------------------------------------------- acting */
  function rot(o, a) { if (a) o.rotation.set(a[0] || 0, a[1] || 0, a[2] || 0); else o.rotation.set(0, 0, 0); }
  function chef(o) {
    var s = actor('chef'), P = s.parts, f = s.film, g = s.group, face = o.face || 'happy';
    g.visible = true; g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); g.scale.setScalar(1.12 * (o.s || 1));
    rot(P.wingL, o.wl || [0, 0, -0.06]); rot(P.wingR, o.wr || [0, 0, 0.06]); rot(P.head, o.head); rot(P.legL, o.ll); rot(P.legR, o.lr); rot(P.body, o.body);
    var sq = 1 + (o.squash || 0); P.body.scale.set(sq, 2 - sq, sq);
    P.spoon.visible = !!o.spoon; s.cape.visible = !!o.cape; if (o.cape) billow(s.cape, o.gust || 0.08);
    P.hat.position.y = s.hatY + (o.hat || 0); P.hat.rotation.set(-0.08, 0, o.tilt || 0);
    P.jaw.rotation.x = o.jaw || 0;
    var open = face === 'open' || face === 'cool' || face === 'wink' || face === 'love', blink = open && !o.stare && face !== 'love' && (st.now * 0.31) % 1 > 0.965;
    f.happy.visible = face === 'happy' || blink; f.open.visible = open && !blink && face !== 'love'; f.love.visible = face === 'love'; f.lids.visible = !blink && (face === 'cool' || face === 'wink'); f.brows.visible = face !== 'happy'; f.shades.visible = face === 'shades';
    f.brows.children.forEach(function (b, i) { b.position.y = 0.25 + (face === 'cool' || face === 'wink' ? (i ? 0.03 : -0.028) : face === 'shades' ? 0.035 : 0.035 + (o.brow || 0)); b.rotation.z = (i ? 1 : -1) * (face === 'cool' ? -0.1 : o.worry || 0); });
    f.happy.children.forEach(function (e) { e.visible = true; });
    if (face === 'wink') { f.happy.visible = true; f.happy.children[0].visible = false; f.open.children[1].visible = f.lids.children[1].visible = false; } else { f.open.children[1].visible = f.lids.children[1].visible = true; }
    f.love.children.forEach(function (e, i) { e.scale.setScalar((o.love == null ? 1 : Math.max(0.01, o.love)) * (1 + 0.14 * Math.sin(st.now * 8 + i * 0.4))); });
    var b = o.blush == null ? 0.5 : o.blush; f.blush.material.opacity = Math.min(1, b); f.flush.material.opacity = CS.clamp(b - 1, 0, 1) * 0.8; f.flush.visible = b > 1;
    return s;
  }
  function princess(o) {
    var p = actor('princess'), P = p.parts, g = p.group, t = st.now, d = o.demure == null ? 1 : o.demure;
    g.visible = true; g.position.set(o.x || 0, o.y || 0, o.z || 0); g.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); g.scale.setScalar(1.08 * (o.s || 1));
    rot(P.head, o.head || [0.07, 0, Math.sin(t * 0.9) * 0.05]);
    P.arms(o.wl || [-1.05 * d, 0, 0.2 * d], o.wr || [-1.05 * d, 0, -0.2 * d]);      // wingtips folded at her waist
    P.body.scale.y = 1 + Math.sin(t * 2.1) * 0.008; P.jaw.rotation.x = o.jaw || 0; P.tail.rotation.x = Math.sin(t * 1.6) * 0.05;
    var n = (t * 0.27) % 1, lid = o.lids == null ? (n > 0.95 ? Math.sin((n - 0.95) / 0.05 * Math.PI) : 0) : o.lids; P.lids(lid);
    p.stars.forEach(function (s) { var k = (o.stars || 0) * (0.65 + 0.45 * Math.sin(t * 4.5 + s.userData.k * 2.1)); s.visible = k > 0.02; s.scale.setScalar(Math.max(0.0001, s.userData.r * k)); s.rotation.z = Math.sin(t * 1.4 + s.userData.k) * 0.35; });
    return p;
  }
  function bat(t, at) { return hump(t, at, at + 0.22) + hump(t, at + 0.3, at + 0.52) + hump(t, at + 0.6, at + 0.95); }     // three flutters of the lashes
  /* Hearts drifting up out of somewhere. */
  function hearts(t, x, y, z, n, size, wide) {
    if (t < 0) return;
    for (var i = 0; i < n; i++) {
      var life = 2.6 + hash(i) * 1.2, u = ((t + hash(i * 3) * life * 0.25 - i * 0.2) / life); if (u < 0) continue; u %= 1;
      var h = st.hearts[i], k = Math.sin(u * Math.PI); h.visible = true; h.scale.setScalar(size * (0.6 + hash(i * 5) * 0.7) * k + 0.0001);
      h.position.set(x + (hash(i * 7) - 0.5) * (wide || 1.2) * (0.5 + u) + Math.sin(t * 2 + i) * 0.07, y + u * 1.7, z + (hash(i * 11) - 0.5) * 0.7); h.rotation.set(0, Math.sin(t * 1.3 + i) * 0.6, Math.sin(t * 2 + i * 2) * 0.25);
    }
  }
  function spark(i, x, y, z, size, hex) { var s = st.sparks[i]; s.visible = size > 0.005; s.position.set(x, y, z); s.scale.setScalar(Math.max(0.001, size)); s.material.rotation = st.now * 0.5; s.material.color.copy(CS.linear(hex || 0xfff2c0)); }
  function twinkles(t, x, y, z, w, h, n) { for (var i = 0; i < n; i++) { var u = t * 0.5 + i * 0.37, c = Math.floor(u); spark(i, x + (hash(i + c * 3.1) - 0.5) * w, y + (hash(i * 2 + c * 1.7) - 0.5) * h, z + (hash(i * 5 + c) - 0.5) * 0.6, 0.15 * Math.min(1.6, w) * Math.pow(Math.sin((u % 1) * Math.PI), 2)); } }
  function cart() { var k = prop('kitchen'); k.position.set(-1.75, 0, -0.75); k.rotation.y = 0.2; k.userData.dish.visible = true; return k; }
  function parked(dt) { var c = prop('coach'); c.group.position.set(3.1, 0, -2.6); c.group.rotation.y = 0.12; c.roll(0, st.now, dt, 0); return c; }

  /* A cutlet going round and round, as it has since breakfast. */
  function frying(x, z, t) {
    var T0 = 1.75, u = (t % T0) / T0, p = prop('pan'), c = st.cutlet || (st.cutlet = add(st.sc, new THREE.Group())), kick = hump(u, 0.12, 0.34);
    if (!c.children.length) { for (var i = 0; i < 9; i++) { var a = i * 2.4, r = 0.11 * Math.sqrt(i / 9); add(c, CS.ball(0.085, 0.042, 0.075, { color: i % 2 ? 0xd8862c : 0xc87422, tex: 'fluff', rough: 0.75 }, Math.sin(a) * r * 1.3, hash(i) * 0.012, Math.cos(a) * r)); } c.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); CS.bake(c); st.props.cutlet = c; }
    p.position.set(x + 0.74, 0.98 + kick * 0.14, z + 0.5); p.rotation.set(-kick * 0.35, 0.86, 0); p.scale.setScalar(1);
    var f = CS.clamp((u - 0.22) / 0.62, 0, 1); c.visible = true; c.position.set(x + 0.74, 1.04 + Math.sin(f * Math.PI) * 1.25, z + 0.5); c.rotation.set(f * 6.2832, 0.3, 0);
    cue(t % T0, T0 * 0.85, function () { CS.audio.page(); });
    return { look: Math.sin(f * Math.PI), kick: kick };
  }

  /* ------------------------------------------------------------- the scenes */
  var SHOTS = {
    /* Morning over the farm, and down to one small cart in front of it. */
    farm: function (t) {
      begin('farm'); cart();
      var f = frying(0.1, 0.1, t);
      chef({ x: 0.1, z: 0.1, ry: 0.16 + Math.sin(t * 0.9) * 0.05, wr: [-1.15 - f.kick * 0.4, 0, 0.3], wl: [-0.3, 0, -0.5 - f.kick * 0.5], head: [-0.22 * f.look, 0.18 * f.look, Math.sin(t * 2) * 0.04], y: f.kick * 0.04, squash: f.kick * 0.04 });
      var k = E(t, 0.4, 5.6);
      glide([[-4.5, 6.4, 5], [-3.2, 6.2, -26], 34], [[0.5, 1.75, 7.4], [-0.5, 1.42, 0], 27], k);
      if (k === 1) shoot([0.5 + Math.sin((t - 5.6) * 0.22) * 0.5, 1.75, 7.4], [-0.5, 1.42, 0], 27);
    },
    /* The royal coach comes over the hill and stops at a field kitchen. */
    coach: function (t, dt) {
      begin('farm'); cart();
      var k = E(t, -1.2, 4.6), x = L(13.5, 2.3, k), going = t < 4.6 ? Math.sin(CS.clamp((t + 1.2) / 5.8, 0, 1) * Math.PI) : 0, c = prop('coach');
      c.group.position.set(x, 0, -1.7); c.group.rotation.y = 0.05; c.roll(-x, t, dt, going);
      cue(t, 4.4, function () { CS.audio.doorbell(); });
      var hop = t > 3 ? Math.abs(Math.sin(t * 5)) * 0.16 * E(t, 3, 3.4) * (1 - E(t, 5.6, 6.2)) : 0;
      chef({ x: -0.75, z: 0.5, y: hop, ry: 0.75, face: t > 2 ? 'open' : 'happy', brow: 0.02, wr: [-0.4, 0, 0.5 + hop * 4], wl: [-0.2, 0, -0.4 - hop * 4], head: [0, 0.25, 0], hat: hop * 0.5, jaw: t > 3 ? 0.25 : 0 });
      if (t < 2.7) shoot([x - 5.0, 0.85, 3.1], [x - 1.1, 0.95, -1.7], 34);               // down by the wheels, rolling along with it
      else glide([[0.6, 1.5, 8.4], [0.9, 1.2, -1], 31], [[0.4, 1.6, 7.6], [0.7, 1.25, -1], 30], E(t, 2.7, 7));
    },
    /* Out she steps. The camera starts, politely, at the hem. */
    reveal: function (t, dt) {
      begin('farm'); parked(dt);
      var c = hump(t, 5.4, 7.2);
      princess({ x: 0.1, z: 0.4, ry: L(-0.7, -0.08, E(t, 0, 4)) + Math.sin(t * 0.7) * 0.05, y: -c * 0.12, head: [0.16 + c * 0.2 - E(t, 3.6, 4.6) * 0.1, 0, Math.sin(t * 0.8) * 0.05 - 0.04], lids: t < 4 ? 1 - E(t, 3.4, 4) : CS.clamp(bat(t, 4.4) + E(t, 5.5, 5.75) * (1 - E(t, 6.7, 6.95)), 0, 1), stars: 0.5 * E(t, 4, 5) });
      twinkles(t, 0.1, 1.3, 0.9, 2.2, 1.8, 9);
      cue(t, 3.5, function () { CS.audio.heart(); });
      var k = E(t, 0.2, 3.8), out = E(t, 4.4, 7);
      glide([[0.5, 0.35, 3.0], [0.1, 0.3, 0.4], 26], [[0.2, 1.5, L(2.9, 6.0, out)], [0.1, L(1.45, 1.06, out), 0.4], 26], k);
    },
    /* What happens inside Biscuit... and then what it looked like from outside. */
    swoon: function (t, dt) {
      var shrink = E(t, 6.6, 8.0);
      function inside() {
        var love = E(t, 1.5, 1.9), fall = E(t, 3.9, 4.7), land = t - 4.7, jolt = land > 0 ? Math.exp(-land * 5) * Math.abs(Math.sin(land * 14)) * 0.16 : 0, w = t > 3 && t < 3.9 ? Math.sin((t - 3) * 9) * 0.1 : 0;
        begin('farm', t > 2.9 ? 'pink' : undefined);
        var kick = land > 0 ? Math.max(0, 1 - land * 0.8) * Math.sin(land * 22) * 0.3 : 0;
        chef({ x: L(0, 0.55, fall), z: 0.1, y: fall * 0.42 + jolt, rz: w + fall * 1.38, rx: -fall * 0.35, ry: 0.06, face: love > 0.02 ? 'love' : 'open', love: love, stare: true, brow: E(t, 0.3, 0.7) * 0.05, jaw: E(t, 0.6, 1.1) * 0.55, blush: E(t, 0.5, 1.4) + E(t, 1.6, 2.7) * 1.1,
          wl: [-0.5 - fall * 1.4, 0, -0.5 - fall * 0.8], wr: [-1.9 + fall * 1.2, 0, -0.35 + fall * 1.3], ll: [-0.3 * fall + kick, 0, 0], lr: [-0.5 * fall - kick, 0, 0], hat: hump(t, 0.35, 0.75) * 0.14 + jolt * 0.8, squash: hump(t, 4.6, 4.95) * 0.12, head: [0, 0, -fall * 0.2 + Math.sin(t * 2.4) * 0.05] });
        hearts(t - 1.9, fall > 0.5 ? -0.5 : 0, fall > 0.5 ? 0.7 : 1.5, 0.4, 18, 0.1, 2);
        var c = E(t, 2.8, 4.1); glide([[0.1, 1.42, 2.75 - E(t, 0, 2.6) * 0.45], [0, 1.36, 0.2], 26], [[0.1, 1.75, 6.3], [-0.2, 0.95, 0], 28], c);
      }
      cue(t, 1.5, function () { CS.audio.heart(); }); cue(t, 4.65, function () { CS.audio.bossStomp(); });
      return { inside: inside, size: L(1, 0.5, shrink), at: [0.235 * st.asp * shrink, 0.18 * shrink], outside: shrink <= 0 ? null : function () {
        begin('farm'); cart(); coolChef(t, -1.05);
        shoot([0.35, 1.5, 5.6], [0.2, 1.5, 0], 28);
        return onScreen(-0.75, 2.1, 0.2);
      } };
    },
    /* ...which is: effortless. */
    cool: function (t, dt) {
      begin('farm'); cart(); parked(dt);
      var her = t > 4.4;
      if (!her) coolChef(t, -0.85); if (t > 1.6 && t < 2.6) spark(0, -0.5, 1.55, 0.7, hump(t, 1.6, 2.4) * 0.6, 0xffffff);
      cue(t, 1.6, function () { CS.audio.coins(); });
      princess({ x: 1.05, z: 0.3, ry: -0.75, head: [0.05 + hump(t, 6.2, 6.8) * 0.2, -0.1, -0.07], lids: her ? CS.clamp(bat(t, 5.1), 0, 1) : undefined, stars: E(t, 3, 4.6) * 0.8 });
      if (!her) glide([[-0.1, 1.5, 6.2], [0.05, 1.22, 0], 27], [[-0.35, 1.45, 5.1], [-0.15, 1.28, 0], 27], E(t, 0, 4.2));
      else { glide([[0.1, 1.6, 2.9], [1.05, 1.45, 0.4], 25], [[0.2, 1.58, 2.6], [1.05, 1.46, 0.4], 25], E(t, 4.4, 8)); twinkles(t, 1.05, 1.7, 0.6, 1.6, 1.2, 5); }
    },
    /* And what she sees, behind those eyelashes. */
    daydream: function (t, dt) {
      var grow = E(t, 3.2, 4.4), u = (t - 3.4), loop = t > 9 ? (t - 9) % 6 : -1;
      function inside() {
        begin('dream'); var s = u, lift = E(s, 2.1, 3.0), slide = E(s, 0.2, 1.1);
        chef({ x: L(-2.4, -0.18, slide), z: 0, ry: L(0.9, 0.12, slide) + Math.sin(s * 1.2) * 0.04, rz: -0.06, face: 'shades', blush: 0.35, cape: true, gust: 0.3 + 0.15 * Math.sin(s * 5), wr: [-1.35, 0, 0.35], wl: [0, 0, -0.85 - 0.06 * Math.sin(s * 3)], head: [-0.06, 0, 0.1 + Math.sin(s * 2.2) * 0.04] });
        var d = prop('sandwich'); d.position.set(L(-1.8, 0.52, slide), 1.02 + Math.sin(s * 2) * 0.02, 0.72); d.rotation.set(0.12, s * 0.5, 0); d.scale.setScalar(1.25);
        var c = prop('cloche'); c.visible = lift < 1; c.position.set(d.position.x + lift * 0.4, 1.05 + lift * 1.6, 0.72); c.rotation.z = -lift * 0.9; c.scale.setScalar(1.25);
        for (var i = 0; i < 6; i++) spark(i, d.position.x + Math.sin(i * 1.05 + s) * 0.5, 1.25 + Math.cos(i * 1.05 + s) * 0.36, 0.8, lift * (0.28 + 0.12 * Math.sin(s * 6 + i)));
        spark(7, -0.36, 1.66, 0.72, hump(s % 3, 1.2, 1.8) * 0.7, 0xffffff);
        shoot([0.1, 1.35, 5.0], [0.06, 1.28, 0], 27);
      }
      cue(t, 5.7, function () { CS.audio.reveal(); });
      return { inside: grow > 0 ? inside : null, size: Math.max(0.02, grow * 0.6), at: [L(-0.02, 0.215, grow) * st.asp, L(0.1, 0.1, grow)], outside: function () {
        begin('farm', 'dusk'); parked(dt);
        var b = bat(t, 1.6) + bat(t, 7.2) + (loop >= 0 ? bat(loop, 1.5) : 0), n = hump(t, 8.2, 8.7) + hump(t, 8.75, 9.2) * 0.7 + (loop >= 0 ? hump(loop, 2.6, 3.1) : 0);
        princess({ x: -0.95 * E(t, 2.6, 4), z: 0.4, ry: 0.28, head: [0.03 + n * 0.26, 0.04, -0.1 + Math.sin(t * 0.9) * 0.03], lids: CS.clamp(b, 0, 1), stars: E(t, 0.3, 1.2) });
        var k = E(t, 2.5, 4.1); glide([[0.36 - t * 0.02, 1.52, 2.15], [0.13, 1.5, 0.6], 19], [[0, 1.6, 4.6], [0, 1.5, 0.3], 27], k);
        if (k < 0.4) twinkles(t, 0.1, 1.55, 1.0, 0.7, 0.5, 6);
        return onScreen(-0.62, 1.85, 0.4);
      } };
    },
    /* Lunch, in the last of the sun. */
    taste: function (t) {
      begin('farm', 'dusk'); cart(); var tb = prop('table'); tb.position.set(0.8, 0, 0.75); tb.scale.setScalar(0.92);
      var dip = hump(t, 0.8, 1.7) + hump(t, 5.6, 6.5), chew = t > 1.7 && t < 3.2 ? Math.sin(t * 15) : 0, wow = E(t, 3.0, 3.5);
      princess({ x: 0.85, z: -0.1, ry: -0.2 - wow * 0.25, rx: dip * 0.2, head: [0.1 + dip * 0.22 + Math.max(0, chew) * 0.05, 0, -0.06 * wow], lids: dip > 0.3 ? 1 : t > 1.7 && t < 3 ? 0.95 : CS.clamp(bat(t, 4.2), 0, 1), stars: wow, jaw: t > 3.4 && t < 5.4 ? Math.abs(Math.sin(t * 8)) * 0.25 : Math.max(0, chew) * 0.2 });
      chef({ x: -0.75, z: 0.25, ry: 0.55, face: 'open', brow: 0.02 + wow * 0.03, worry: 0.15 * (1 - wow), blush: 0.35 + wow * 0.5, wl: [-1.25, 0, 0.5], wr: [-1.25, 0, -0.5], y: wow * Math.abs(Math.sin(t * 5)) * 0.05 * (1 - E(t, 4.2, 5)) });
      cue(t, 3, function () { CS.audio.heart(); }); hearts(t - 3.1, 0.85, 1.9, 0.1, 8, 0.065, 1.1);
      glide([[1.35, 1.5, 3.9], [0.95, 1.2, 0.2], 25], [[0.1, 1.6, 6.2], [0.05, 1.22, 0], 27], E(t, 2.8, 5));
    },
    /* How the sandwich got its name. */
    name: function (t, dt) {
      begin('farm', 'dusk'); parked(dt); var her = t > 5.2, tip = E(t, 2.4, 2.9) * (1 - E(t, 4.0, 4.5));
      if (!her) {
        chef({ x: -0.3, z: 0.3, ry: 0.28, face: t > 3.0 && t < 3.9 ? 'wink' : 'open', blush: 0.75, jaw: t < 2.3 || t > 4.2 ? Math.abs(Math.sin(t * 8)) * 0.25 : 0, wr: [-0.2 - tip * 2.6, 0, 0.15 - tip * 0.35], wl: [0, 0, -0.1], hat: tip * 0.16, tilt: -tip * 0.22, head: [tip * 0.12, 0, 0.05] });
        shoot([0.35 - t * 0.04, 1.5, 4.1], [-0.15, 1.4, 0.2], 26);
      } else {
        var s = t - 5.2; princess({ x: 0.1, z: 0.3, ry: -0.2 + Math.sin(s * 0.9) * 0.05, head: [0.2 - E(s, 1.9, 2.6) * 0.12, 0, 0.1], lids: s < 2.0 ? E(s, 0.3, 0.6) : CS.clamp(1 - E(s, 2.0, 2.4) + bat(s, 3), 0, 1), stars: E(s, 2.2, 3), wl: [-1.5, 0, 0.24], wr: [-1.5, 0, -0.24] });
        cue(t, 5.4, function () { CS.audio.heart(); }); hearts(s - 0.3, 0.1, 1.6, 0.2, 12, 0.075, 2); shoot([-0.15 + s * 0.02, 1.55, 3.3], [0.1, 1.42, 0.3], 26);
      }
    },
    /* That night. */
    abduct: function (t) {
      begin('farm', 'night'); cart();
      var down = E(t, 0.2, 2.6), on = E(t, 2.6, 3.3) * (1 - E(t, 7.6, 8.0)), up = E(t, 3.6, 7.5), off = Math.max(0, t - 8.5), u = actor('ufo'), sy = L(11, 5.0, down) + Math.sin(t * 1.7) * 0.07 + off * off * 3.4;
      u.group.visible = true; u.group.position.set(L(5, 0.9, down) + off * off * 2.4, sy, L(-9, 0, down) - off * off * 6); u.group.rotation.set(0, 0, Math.sin(t * 1.3) * 0.04 - Math.min(0.5, off)); u.group.scale.setScalar(1.12); u.tick(t, on);
      if (on > 0.02) { st.key.color.lerp(CS.linear(0x9affe0), on * 0.6); st.key.position.set(0.9 - 2 * (1 - on), 7, L(7, 2.5, on)); st.key.intensity = 1.2 + on * 0.25; }
      if (up < 1) {
        var y = up * 4.25, f = E(t, 3.4, 4.2);
        princess({ x: L(1.0, 0.9, f), y: y + (f > 0 ? Math.sin(t * 2.4) * 0.05 : 0), z: 0.1, s: 1 - 0.8 * E(up, 0.68, 1), ry: L(-0.5, 0, f) + up * up * 7, rz: Math.sin(t * 2) * 0.14 * f, head: [-0.15 * f, 0, Math.sin(t * 2.2) * 0.1], stars: 0, lids: f > 0.1 && t > 4.6 ? 0.1 : undefined, jaw: t > 3.6 ? 0.35 : 0,
          wl: [-0.6 - f * 1.5, 0, 0.5 - f * 1.3 + Math.sin(t * 9) * 0.2 * f], wr: [-0.6 - f * 1.5, 0, -0.5 + f * 1.3 - Math.sin(t * 9) * 0.2 * f] });
      }
      for (var i = 0; i < 12; i++) { var q = (t * 0.45 + i / 12) % 1; spark(i, 0.9 + Math.sin(i * 2.4 + t) * 0.8 * (1 - q * 0.5), q * 4.3, Math.cos(i * 2.4 + t) * 0.6, on * 0.3 * Math.sin(q * 3.14), 0xb8ffe8); }
      spark(14, 0.9, 4.4, 0, hump(t, 7.3, 8.1) * 4, 0xd8fff0);
      // he runs, he leaps, he is one wingspan short
      var run = E(t, 4.4, 5.8), leap = hump(t, 5.7, 6.5), flat = E(t, 6.3, 6.55) * (1 - E(t, 7.6, 8.2)), step = t > 4.4 && t < 5.8 ? Math.sin(t * 22) : 0;
      chef({ x: L(-4.4, 0.35, run), z: 0.75, y: leap * 1.05 + Math.abs(step) * 0.06 + flat * 0.32, ry: L(1.1, 0.5, E(t, 5.6, 6)) * (1 - E(t, 8, 8.5) * 0.4), rx: flat * 1.25, face: 'open', stare: true, brow: 0.04, worry: 0.45, blush: 0.15, jaw: 0.5, ll: [step * 0.9, 0, 0], lr: [-step * 0.9, 0, 0], wl: [-0.3 - leap * 2.4 - E(t, 8.2, 8.8) * 2.3, 0, -0.3], wr: [-0.3 - leap * 2.4 - E(t, 8.2, 8.8) * 2.3, 0, 0.3], head: [-0.35 * E(t, 7.8, 8.6) - flat * 0.6, 0, 0] });
      cue(t, 2.6, function () { CS.audio.spell(); }); cue(t, 6.4, function () { CS.audio.bossStomp(); }); cue(t, 7.6, function () { CS.audio.reveal(); }); cue(t, 8.6, function () { CS.audio.thunder(); });
      if (t < 2.5) shoot([-0.4, 1.0, 8.5], [0.9, L(6.2, 4.2, down), -2], 38);
      else if (t > 4.7 && t < 5.65) shoot([0.9, L(1.9, 2.3, E(t, 4.7, 5.6)), 4.2], [0.9, L(2.0, 2.8, E(t, 4.7, 5.6)), 0], 34);          // with her, going up
      else glide([[-0.5, 1.3, 10.2], [0.5, 2.5, 0], 35], [[-0.9, 1.05, 9.6], [0.8, 3.4, -1], 37], E(t, 5.6, 9.5));
    },
    /* Up, and out, and away. */
    away: function (t) {
      var g = begin('space'), u = actor('ufo'), k = CS.clamp((t - 0.3) / 6.6, 0, 1), e = k * k * (3 - 2 * k), z = Math.pow(e, 2.4), v = t > 7 ? 0 : 1;
      var x = L(-3.6, 25, z) + Math.sin(e * 3.1) * 3.2, y = L(-2.2, 14.6, z) - Math.sin(e * 3.1) * 0.6, d = L(-6.5, -108, z);
      u.group.visible = v > 0; u.group.position.set(x, y, d); u.group.scale.setScalar(L(0.85, 0.5, z)); u.group.rotation.set(0.42, 0, -0.35 * Math.sin(e * 6.28) - 0.15); u.tick(t, 0); u.glow.material.opacity = 0.5 + z * 0.5; u.glow.scale.setScalar(3.4 + z * 9);
      for (var i = 0; i < 14; i++) {                     // a wake of starlight
        var b = Math.max(0, e - 0.012 * (i + 1)), bz = Math.pow(b, 2.4), s = (1 - i / 14) * (0.9 + z * 7) * v * E(t, 1, 2.2);
        spark(i, L(-3.6, 25, bz) + Math.sin(b * 3.1) * 3.2, L(-2.2, 14.6, bz) - Math.sin(b * 3.1) * 0.6, L(-6.5, -108, bz) - 0.4, s, i % 2 ? 0xff9ad8 : 0x9affea);
      }
      spark(16, 25, 14.6, -107, hump(t, 6.7, 8.2) * 26, 0xffffff); spark(17, 25, 14.6, -107, E(t, 7.4, 8) * (1.6 + Math.sin(t * 5) * 0.5), 0xffe0f4);
      cue(t, 0.6, function () { CS.audio.spell(); }); cue(t, 6.8, function () { CS.audio.reveal(); });
      var a = E(t, 0.6, 4.4), c = E(t, 5.6, 11); glide([[0, 0, 4], [-2.4, -1.2, -10], 42], [[3, 1.5, 0], [16, 9.2, -70], L(42, 30, c)], a);
    },
    /* A round window, and everything she knows on the other side of it. */
    window: function (t) {
      var g = begin('cabin'), u = g.userData.u, close = t > 6.2, s = t - 6.2; g.userData.refl.visible = close; u.breath.value = close ? E(s, 1.0, 1.8) * 0.28 + E(s, 2.2, 4.6) * 0.72 : 0; u.at.value.set(0.36, 0.42);
      var touch = close ? E(s, 1.8, 2.3) * (1 - E(s, 4.6, 5.4)) : E(t, 2.4, 3.6) * 0.8;
      // seen from behind she looks out; seen from outside she is looking at us
      princess({ x: close ? -0.1 : -0.72, z: close ? 0.78 : 0.95, ry: close ? 3.0 : 1.62 + Math.sin(t * 0.4) * 0.06, y: 0.22, head: close ? [0.06 + E(s, 0.2, 0.9) * 0.05 - E(s, 4.8, 5.6) * 0.1, 0, 0.1 + Math.sin(t * 0.6) * 0.04] : [-0.06, 0.1 + Math.sin(t * 0.5) * 0.08, 0.04], lids: close ? CS.clamp(0.18 + hump(s, 0.5, 1.5) * 0.82 + bat(s, 5.8) * 0.82, 0, 1) : undefined, stars: close ? 0.55 + 0.35 * E(s, 4.6, 5.4) : 0,
        wr: [-1.05 - touch * 0.45, 0, -0.2 + touch * (close ? 1.0 : 0.45) + (close && s > 2.2 && s < 4.6 ? Math.sin(s * 5) * 0.08 : 0)] });
      cue(t, 10.8, function () { CS.audio.heart(); });
      if (!close) glide([[2.1, 2.0, 4.9], [0.1, 1.6, 0], 34], [[0.95, 1.75, 3.7], [0.05, 1.62, 0], 31], E(t, 0, 6.2));
      if (!close) { st.key.position.set(5, 5, 3); st.key.intensity = 1.2; } else { st.key.position.set(-2, 3, -6); st.key.intensity = 0.95; st.key.color.copy(CS.linear(0xffe6ee)); glide([[0.5, 1.75, -2.3], [0, 1.66, 0.6], 32], [[0.22, 1.74, -1.75], [-0.02, 1.68, 0.6], 32], E(s, 0, 7)); }
    },
    /* A chicken with a frying pan. */
    hero: function (t) {
      begin('farm', 'night');
      var up = E(t, 1.2, 1.9), p = prop('pan'), s = t % 5.5;
      chef({ x: 0, z: 0, ry: 0.12 + Math.sin(t * 0.6) * 0.05, y: hump(t, 1.2, 1.8) * 0.18, face: 'open', brow: -0.012, worry: -0.28, stare: true, blush: 0.4, cape: true, gust: 0.35 + 0.18 * Math.sin(t * 4.3) + 0.08 * Math.sin(t * 9), wr: [-0.2 - up * 2.8, 0, 0.2], wl: [0, 0, -0.75 * up], jaw: t > 1.9 && t < 5 ? Math.abs(Math.sin(t * 7)) * 0.35 : 0, head: [-0.16 * up, 0.1, 0] });
      p.position.set(L(0.85, 0.66, up), L(0.7, 2.02, up), L(0.3, 0.2, up)); p.rotation.set(L(0, -1.45, up), 0.15, 0.1); p.scale.setScalar(1.15); if (up > 0.95) spark(1, 0.84, 2.3, 0.45, (0.3 + 0.2 * Math.sin(t * 3)) + hump(t, 1.9, 2.5), 0xffffff);
      var f = E(s, 0, 1.1); if (f > 0 && f < 1) for (var i = 0; i < 6; i++) spark(3 + i, L(-9, 5, f) - i * 0.5, L(10.5, 7, f) + i * 0.13, -24, (1 - i / 6) * 1.1 * Math.sin(f * 3.14));        // a shooting star, and then another
      spark(10, 5.4, 9.2, -30, 1.4 + 0.5 * Math.sin(t * 2.2), 0xffc0e4);
      cue(t, 1.5, function () { CS.audio.fanfare(); });
      glide([[1.6, 1.3, 4.6], [0, 1.3, 0], 30], [[-0.7 + Math.sin(t * 0.2) * 0.3, 0.62, 5.6], [0.05, 1.72, 0], 33], E(t, 0.3, 4));
    },

    /* The Big Frog of the Bog gets his ship back, and it is him. */
    frogship: function (t, dt) {
      begin('clouds', t > 1.2 ? 'dusk' : undefined);
      var spin = E(t, 1.0, 4.2), pop = 4.4, after = t - pop, k = E(t, 1.4, 4.2), f, i, z = -0.3;
      // she conducts it all from the side
      var m = actor('fairy'), M = m.parts, up = E(t, 0.3, 1.1) * (1 - E(t, 6, 7)); m.group.visible = true; m.group.position.set(-1.75, 0.1 + Math.sin(t * 1.8) * 0.07, -0.1); m.group.rotation.set(0, 0.55, 0);
      M.armR.rotation.x = -0.4 - up * 1.7 + Math.sin(t * 7) * 0.25 * up; M.armL.rotation.x = -0.2 - up * 0.9; M.jaw.rotation.x = t < 1.2 ? 0.3 : 0.05; M.head.rotation.z = Math.sin(t * 1.2) * 0.06;
      if (m.boss.anim) m.boss.anim({ state: 'idle', t: t, g: { position: NOWHERE } }, t, 0, STILL);
      if (after < 0) {
        f = actor('swamp'); f.group.visible = true; f.group.position.set(0.85, Math.max(0, k * 0.75), z); f.group.rotation.set(0, spin * spin * 25.13, Math.sin(t * 20) * 0.05 * k); f.parts.jaw.rotation.x = k > 0.1 ? 0.5 : 0.05; f.group.scale.set(1 + Math.sin(t * 17) * 0.07 * k, 1 - Math.sin(t * 17) * 0.07 * k, 1);
      } else {
        f = actor('frogship'); f.group.visible = true; var s = 0.62 * (1 + Math.exp(-after * 4) * Math.sin(after * 16) * 0.3) * E(after, 0, 0.18);
        f.group.position.set(0.85, 0.15 + E(after, 0.8, 2) * 0.35 + Math.sin(t * 2) * 0.05, z); f.group.rotation.set(0, -0.5 + Math.sin(t * 0.7) * 0.18, Math.sin(t * 1.4) * 0.05); f.group.scale.setScalar(Math.max(0.01, s)); f.tick(t, E(after, 0.8, 1.4) * 0.6);
      }
      for (i = 0; i < 14; i++) { var q = (t * 0.55 + i / 14) % 1, a = i * 0.9 + t * (3 + k * 5), r = after < 0 ? 1.7 - k * 0.6 : 1.3 + q; spark(i, 0.85 + Math.sin(a) * r, q * 2.6, z + Math.cos(a) * r * 0.7, (after < 0 ? k : 1 - E(after, 1, 3) * 0.7) * 0.34 * Math.sin(q * 3.14), [0xfff2c0, 0xffb0f0, 0xb8ffd0][i % 3]); }
      spark(15, 0.85, 1.2, z + 1, hump(t, pop - 0.45, pop + 0.7) * 6, 0xfff8e0);
      cue(t, 1.0, function () { CS.audio.spell(); }); cue(t, 2.8, function () { CS.audio.spell(); }); cue(t, pop, function () { CS.audio.reveal(); }); cue(t, pop + 0.9, function () { CS.audio.fanfare(); });
      glide([[-0.6, 1.7, 7.0], [-0.4, 1.15, 0], 28], [[0.3, 1.35, 6.0], [0.05, 1.05, 0], 28], E(t, 0.4, 6));
    },
    /* And away he goes, with a chef on his back. */
    voyage: function (t) {
      begin('space');
      var f = actor('frogship'), g = f.group, k = E(t, 0, 3.4), roll = Math.sin(t * 0.9) * 0.14, out = E(t, 6, 10), i;
      g.visible = true; g.rotation.order = 'YXZ'; g.position.set(L(-7, 0, k) + Math.sin(t * 0.7) * 0.25 + out * 1.2, L(-2.4, -0.55, k) + Math.sin(t * 1.3) * 0.12, L(-9, -1.2, k) - out * 2.5); g.rotation.set(0.1 + Math.sin(t * 1.1) * 0.04, L(1.4, 0.75, k), roll); g.scale.setScalar(0.9); f.tick(t, 1);
      var c = chef({ face: t > 3.6 ? 'open' : 'happy', brow: 0.03, jaw: t > 1 && t < 6 ? Math.abs(Math.sin(t * 6)) * 0.3 : 0.1, cape: true, gust: 0.5 + 0.1 * Math.sin(t * 8), wl: [0, 0, -1.6 - Math.sin(t * 7) * 0.3], wr: [0, 0, 1.6 + Math.sin(t * 7 + 1) * 0.3], blush: 0.6 });
      V.copy(f.seat).multiplyScalar(0.9).applyEuler(g.rotation); c.group.position.copy(g.position).add(V); c.group.rotation.set(g.rotation.x, g.rotation.y - 0.2, g.rotation.z); c.group.scale.setScalar(0.5);
      for (i = 0; i < 18; i++) { var u = (t * (0.5 + hash(i) * 0.4) + hash(i * 3)) % 1; spark(i, L(9, -10, u) + hash(i * 5) * 2, (hash(i * 7) - 0.5) * 8, L(-3, -15, hash(i * 11)), 0.2 + hash(i * 13) * 0.4 * Math.sin(u * 3.14), i % 3 ? 0xffffff : 0xffc0f0); }      // the stars going by
      cue(t, 0.2, function () { CS.audio.dash(); }); cue(t, 1.2, function () { CS.audio.fanfare(); });
      glide([[1.8, 0.7, 6.5], [-1.6, -0.3, -2], 38], [[0.7, 0.75, 5.6], [0.05, 0.35, -1.2], 33], k);
    },

    /* Everywhere else: stand them up, and let them talk. */
    plain: function (t, dt, pg) {
      var o = pg.o, who = pg.who, where = o.world || pg.def.world || 'farm', hour = o.night ? 'night' : o.dusk ? 'dusk' : undefined, cast = pg.cast, two = cast.length > 1, lovely = o.swoon || o.hearts || pg.moony;
      function scene() {
        begin(where, hour);
        cast.forEach(function (id, i) {
          var x = pg.dream ? -1.0 : two ? (i ? 0.85 : -0.85) : 0, talking = o.says ? o.says === id : who === id || (who && who !== 'chef' && who !== 'princess' && id !== 'chef' && id !== 'princess'), jaw = talking && t < 4.5 ? Math.abs(Math.sin(t * 8)) * 0.28 : 0;
          if (id === 'chef') {
            var a = { x: x, ry: two ? 0.5 : pg.dream ? 0.4 : 0.1, jaw: jaw, cape: true, y: Math.abs(Math.sin(t * 2.6)) * 0.03, wr: [talking ? -0.9 + Math.sin(t * 4) * 0.35 : -0.1, 0, 0.1], head: [0, 0, Math.sin(t * 1.4) * 0.05], face: 'open', blush: 0.5 };
            if (pg.drop && t > 2.2) { var f = E(t, 2.2, 2.9); a.rz = 1.38 * f; a.rx = -0.35 * f; a.y = 0.5 * f; a.x = x + 0.5 * f; a.face = 'love'; a.blush = 1.8; a.wl = [-1.6, 0, -1.2]; a.wr = [-0.8, 0, 0.9]; cue(t, 2.85, function () { CS.audio.bossStomp(); }); }
            else if (lovely) { a.rz = Math.sin(t * 2.2) * 0.07; a.wl = [-1.4, 0, 0.45]; a.wr = [-1.4, 0, -0.45]; a.blush = 0.8 + E(t, 0.6, 2) * 0.7; a.face = !two && t > 0.8 ? 'love' : 'open'; a.love = E(t, 0.8, 1.2); a.head[2] = Math.sin(t * 2.2 + 0.6) * 0.12; }
            else if (o.hero) { a.wr = [-2.9, 0, 0.2]; a.wl = [0, 0, -0.7]; }
            chef(a);
          } else if (id === 'princess') {
            var drift = o.sparkle && where === 'galaxy' ? (1 - E(t, 0.3, 3)) * 0.75 : 0;
            princess({ x: x, y: drift + Math.abs(Math.sin(t * 1.4)) * 0.015, ry: (two ? -0.5 : 0.1) + Math.sin(t * 0.8) * 0.08, jaw: jaw, stars: lovely || o.sparkle ? 0.85 : 0.3, wr: talking ? [-0.9 + Math.sin(t * 3) * 0.14, 0, -0.2] : undefined });
            if (drift > 0.02) { var b = prop('soap'); b.position.set(x, drift + 1.1, 0.1); b.scale.setScalar(1.35 * (1 + 0.02 * Math.sin(t * 5))); b.visible = t < 2.4; } else if (o.sparkle) twinkles(t, x, 1.2, 0.9, 2.6, 2, 10);
          } else if (id.indexOf('hand:') === 0) {
            // a helper on their first day: bouncing on their toes, waving hello
            var hd = actor(id), hp = hd.parts; hd.group.visible = true; hd.group.position.set(x, Math.abs(Math.sin(t * 3.2)) * 0.07, 0.15); hd.group.rotation.set(0, two ? (i ? -0.45 : 0.45) : 0.15, Math.sin(t * 1.6) * 0.04);
            if (hp.armR) hp.armR.rotation.set(-2.4 + Math.sin(t * 7) * 0.35, 0, 0.3); if (hp.armL) hp.armL.rotation.set(0, 0, -0.2);
          } else {
            var m = actor(id), P = m.parts; m.group.visible = true; m.group.position.set(x, 0, 0); m.group.rotation.set(0, 0, 0);
            P.jaw.rotation.x = jaw || 0.05; P.head.rotation.z = Math.sin(t * 1.2) * 0.06; P.armL.rotation.x = Math.sin(t * 2) * 0.2 - 0.2; P.armR.rotation.x = -0.4 - Math.sin(t * 2.3) * 0.25;
            if (m.boss.anim) m.boss.anim({ state: 'idle', t: t, g: { position: NOWHERE } }, t, 0, STILL);
          }
        });
        if (lovely) hearts(t - 0.6, two ? 0 : pg.dream ? -1 : 0, 1.6, 0.2, 12, 0.08, two ? 2.6 : 1.6);
        // a slow push in; on a pair, toward whoever is talking
        var lean = two && who === cast[0] ? -0.3 : two && who === cast[1] ? 0.3 : 0, k = E(t, 0, 6);
        glide([[-0.3, 1.6, 7.3], [0, 1.2, 0], 27], [[lean * 0.6 + 0.2, 1.5, two || pg.dream ? 6.3 : 5.7], [lean, 1.22, 0], 27], k);
      }
      if (!pg.dream) { scene(); return; }
      var gr = E(t, 0.5, 1.4);
      return { inside: function () { begin('dream'); princess({ ry: -0.15 + Math.sin(t * 0.8) * 0.12, stars: 1, lids: CS.clamp(bat(t % 5, 1.4), 0, 1), wr: [-0.6, 0, 2.2 + Math.sin(t * 5) * 0.3] }); hearts(t, 0, 1.4, -0.3, 10, 0.08, 2.6); shoot([0, 1.35, 3.9], [0, 1.18, 0], 27); },
        size: Math.max(0.02, 0.52 * gr), at: [L(0.02, 0.2, gr) * st.asp, L(0.1, 0.12, gr)], outside: function () { scene(); return onScreen(-0.72, 2.0, 0.2); } };
    }
  };
  var NOWHERE = new THREE.Vector3(0, -50, 0), STILL = { cloud: function () {}, worldOf: function () { return NOWHERE; } };
  T.soap = function () { return CS.models.bubble(1); };

  /* Leaning on the counter, twirling a pan, as if it were any Tuesday. */
  function coolChef(t, x) {
    var p = prop('pan'), wink = t % 6 > 1.5 && t % 6 < 2.3;
    chef({ x: x, z: 0.25, ry: 0.5, rz: -0.1 + Math.sin(t * 1.1) * 0.015, face: wink ? 'wink' : 'cool', blush: 0.2, tilt: 0.06, wr: [-1.5, 0, 0.55], wl: [0.15, 0, -0.75], head: [0.02 + hump(t % 6, 2.6, 3.1) * 0.14, 0.1, 0.08], lr: [0, 0, -0.15] });
    p.position.set(x + 0.98, 1.06 + Math.abs(Math.sin(t * 2.6)) * 0.05, 0.85); p.rotation.set(0.1 * Math.sin(t * 3), t * 7, 0.12); p.scale.setScalar(0.85);
  }

  /* --------------------------------------------------------- the projector */
  var show = null;
  function setPage(who, line, o, def) {
    o = o || {};
    var cast = o.cast || (who === 'chef' || !who ? ['chef'] : who === 'princess' ? ['princess'] : [def.boss || 'chef']), moony = /swoon|sigh|wobble|falls over|faint|gulp|blush/i.test(line);
    show = { t: 0, o: o, who: who, def: def, cast: cast, moony: moony, drop: o.swoon || /swoons|falls over/i.test(line), dream: !o.shot && !o.cast && who === 'chef' };
    if (show.drop) show.dream = false;
  }
  function fit() {
    var el = st.r.domElement, w = Math.max(2, Math.round(el.clientWidth)), h = Math.max(2, Math.round(el.clientHeight)), p = Math.min(window.devicePixelRatio || 1, low() ? 1.5 : 2), key = w + 'x' + h + 'x' + p;
    if (st.size === key) return;
    st.size = key; st.asp = w / h; st.r.setPixelRatio(p); st.r.setSize(w, h, false); st.bubble.rt.setSize(Math.round(w * p), Math.round(h * p)); st.bubble.u.asp.value = st.asp;
  }
  function draw(dt) {
    fit();
    if (!show) return;
    show.t += dt; st.dt = dt; st.now = show.t;
    var d = (SHOTS[show.o.shot] || SHOTS.plain)(show.t, dt, show), r = st.r, b = st.bubble;
    if (!d) { r.setRenderTarget(null); r.clear(); r.render(st.sc, st.cam); return; }
    if (d.inside) { d.inside(); r.setRenderTarget(d.outside ? b.rt : null); r.clear(); r.render(st.sc, st.cam); r.setRenderTarget(null); }
    if (!d.outside) return;
    var h = d.outside(); r.clear(); r.render(st.sc, st.cam);
    if (d.inside) { b.u.size.value = d.size; b.u.at.value.set(d.at[0], d.at[1]); b.u.head.value.set(h[0], h[1]); b.u.t.value = show.t; b.u.amt.value = 1; r.render(b.sc, b.cam); }
  }

  /* ------------------------------------------------------------ the reader */
  function stageDirections(s) { return s.replace(/\*([^*]+)\*/g, '<i>$1</i>'); }
  var playing = null, last = 0;

  /* A new scene is set and handed to the graphics card, and the old picture
     stays up until the card is ready for it, rather than everything stopping. */
  var due = 0;
  function rehearse() {
    var r = st.r, real = r.render;
    r.debug.checkShaderErrors = false;
    r.render = function (sc, cam) { r.compile(sc, cam); };
    try { draw(0); } finally { r.render = real; }
    due = performance.now() + 15000;
  }

  function frame(now) {
    if (!playing) return;
    requestAnimationFrame(frame);
    if (due) {
      if (CS.pace.waiting(st.r) && performance.now() < due) return;
      due = 0; last = now;
      draw(0);
      CS.ui.hideLoading();
      return;
    }
    var dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    draw(dt);
  }

  function page(i) {
    var p = playing;
    if (i >= p.lines.length) { stop(); return; }
    p.i = i;
    var l = p.lines[i], o = l[2] || {}, q = function (c) { return p.card.querySelector(c); };
    setPage(l[0], l[1], o, p.def);
    rehearse();
    CS.audio.page();
    if (!o.shot && (o.hearts || show.moony)) setTimeout(function () { if (playing === p && p.i === i) CS.audio.heart(); }, 350);
    var cut = q('.stcut'); cut.style.animation = 'none'; void cut.offsetWidth; cut.style.animation = '';        // a blink between scenes
    var who = l[0] === 'chef' ? CS.CHEF : l[0] === 'princess' ? CS.PRINCESS : l[0];
    q('.stwho').textContent = who || ' ';
    q('.stwho').className = 'stwho' + (who ? '' : ' none') + (l[0] === 'princess' ? ' pr' : '');
    q('.sttext').innerHTML = stageDirections(l[1]);
    q('.stdots').innerHTML = p.lines.map(function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('');
    q('#stNext').innerHTML = i === p.lines.length - 1 ? (p.def.end || 'ONWARD &#9656;') : 'NEXT &#9656;';
  }

  function stop() {
    var p = playing, k;
    if (!p) return;
    playing = null; show = null; due = 0;
    CS.ui.hideLoading();
    // the bosses are only passing through, and the big sets go back in the van
    for (k in st.cast) if (st.cast[k].boss || st.cast[k].hand) { st.sc.remove(st.cast[k].group); CS.dispose(st.cast[k].group); delete st.cast[k]; }
    for (k in st.sets) { st.sc.remove(st.sets[k]); CS.dispose(st.sets[k]); delete st.sets[k]; }
    CS.ui.hideScreen();
    if (p.done) p.done();
  }

  CS.story = {
    /* lines: [[who, text, picture], ...]. def: { world, boss, title, end }. */
    play: function (lines, def, done) {
      if (!lines || !lines.length) { if (done) done(); return; }
      if (!st) CS.ui.showLoading('OPENING THE STORYBOOK');
      stage();
      var card = CS.ui.showScreen(
        '<div class="stpic"><div class="stcut"></div></div>' +
        '<div class="stname">' + (def.title || '') + '</div>' +
        '<div class="stwho"></div><p class="sttext"></p><div class="stdots"></div>' +
        '<div class="krow"><button class="btn" id="stSkip">SKIP</button><button class="big" id="stNext">NEXT</button></div>', 'storycard');
      var pic = card.querySelector('.stpic');
      pic.insertBefore(st.r.domElement, pic.firstChild);
      CS.ui.setHudVisible(false);
      playing = { lines: lines, def: def, done: done, card: card, i: 0 };
      card.querySelector('#stNext').onclick = function () { CS.story.next(); };
      card.querySelector('#stSkip').onclick = stop;
      last = performance.now();
      page(0);
      requestAnimationFrame(frame);
    },
    next: function () { if (playing) page(playing.i + 1); },
    active: function () { return !!playing; },
    loading: function () { return !!playing && due > 0; },
    /* For looking at: the stage itself, and page i held at time t. */
    set: function () { return st; },
    peek: function (i, t) { if (!playing) return; page(i); for (var k = 0; k < 2; k++) { show.t = t - 0.01; draw(0.005); } }
  };
})(window.CS);
