/* The story: Princess Brioche, and the little chef who is coming to get her.

   Two things live here. CS.models.princess() is the princess herself: a plump
   golden hen in a rose gown, used on the story cards, floating in her bubble
   over the far end of the map, and walking at Sandy's side once she is home.
   CS.story.play() turns a list of [who, line, picture] from worlds.js into a
   little picture book: a live scene at the top of a card, with the island
   painted behind it and whoever is speaking in front, and the words below.  */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  function add(p, m) { p.add(m); return m; }

  /* ---------------------------------------------------------- the princess */
  /* A flounce: cloth hung in folds from a waist (r0, y0) to a hem (r1, y1),
     gathered tight at the top and swinging wide at the bottom. */
  function flounce(r0, y0, r1, y1, folds, deep, ph, t0, off) {
    var A = folds * 8, H = 8, P = [], U = [], I = [];
    for (var j = 0; j <= H; j++) for (var i = 0; i <= A; i++) {
      var t = (t0 || 0) + j / H * (1 - (t0 || 0)), a = i / A * 6.28318, w = Math.sin(a * folds + ph), r = r0 + (r1 - r0) * Math.sin(t * 1.4) / 0.985 + (off || 0) + (w * 0.7 + Math.sin(a * folds * 2 + ph) * 0.2) * deep * (0.15 + t * 0.85);
      P.push(Math.sin(a) * r, y0 + (y1 - y0) * t + w * deep * 0.22 * t, Math.cos(a) * r * 0.93); U.push(i / A * 4, t);
      if (i < A && j < H) { var q = j * (A + 1) + i; I.push(q, q + A + 1, q + A + 2, q, q + A + 2, q + 1); }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    return g;
  }
  CS.models.princess = function () {
    var g = new THREE.Group(), P = {}, H = CS.plumage;
    var GOWN = { color: 0xe8628f, rough: 0.5, side: true }, DEEP = { color: 0xc8457a, rough: 0.5, side: true }, PALE = { color: 0xffa8c4, rough: 0.5, side: true }, LACE = { color: 0xfff6f2, rough: 0.86, side: true };
    var GOLD = { color: 0xf2bf3e, rough: 0.22, metal: 0.75, emissive: 0x2a1a00 }, GEM = { color: 0x58d0f0, rough: 0.05, emissive: 0x0a3a50 }, PEARL = { color: 0xfffaf2, rough: 0.12 };
    var hen = { hex: 0xfad08c, neck: 0xffd795, hex3: 0xf2bb70, pattern: 0, fine: true, eyes: 'sweet', plump: 1.16, up: -0.15, head: 1.66 };
    function cloth(geo, m) { return add(g, H.mesh(geo, CS.mat(m))); }

    // the gown: three flounces, each with a deep band of lace at its hem
    [[0.5, 0.36, 0.82, 0.03, 14, 0.075, GOWN, 0], [0.47, 0.55, 0.7, 0.25, 13, 0.062, PALE, 1], [0.42, 0.72, 0.6, 0.45, 12, 0.05, GOWN, 2]].forEach(function (f) {
      cloth(flounce(f[0], f[1], f[2], f[3], f[4], f[5], f[7]), f[6]);
      var k = 0.8, r = f[0] + (f[2] - f[0]) * Math.sin(k * 1.4) / 0.985, y = f[1] + (f[3] - f[1]) * k;
      cloth(flounce(f[0], f[1], f[2], f[3], f[4], f[5], f[7], k, 0.007), LACE);
      for (var i = 0; i < f[4]; i++) { var a = (i / f[4]) * 6.28318 + (1.5708 - f[7]) / f[4], R = r + f[5] * 0.72; add(g, CS.ball(0.013, 0.013, 0.012, PEARL, Math.sin(a) * R, y + 0.012, Math.cos(a) * R * 0.93)); }
    });
    var body = P.body = new THREE.Group(); body.position.y = 0.62; g.add(body);
    add(body, CS.ball(0.485, 0.39, 0.46, GOWN, 0, 0.17, 0));                        // plump, and laced in about it
    [[0, PALE], [0.72, LACE]].forEach(function (f) { add(body, H.mesh(flounce(0.37, 0.485, 0.5, 0.31, 16, 0.024, 0, f[0], f[0] ? 0.005 : 0), CS.mat(f[1]))); });      // a soft frill off the shoulder
    for (var q = 0; q < 4; q++) [-1, 1].forEach(function (s) { add(body, CS.cyl(0.006, 0.006, 0.12, GOLD, 0, 0.12 + q * 0.05, 0.458 - Math.abs(q * 0.05 - 0.05) * 0.06, 6)).rotation.z = s * 0.95; });
    [-1, 1].forEach(function (s) {                                                 // the bow, with its tails flying
      add(body, CS.ball(0.17, 0.1, 0.06, DEEP, s * 0.17, 0.12, -0.44)).rotation.z = s * 0.4;
      add(body, CS.box(0.11, 0.42, 0.02, DEEP, s * 0.09, -0.1, -0.5)).rotation.set(0.25, 0, s * 0.18);
    });
    add(body, CS.ball(0.06, 0.06, 0.05, GOLD, 0, 0.12, -0.46));

    ['wingL', 'wingR'].forEach(function (id, k) {
      var s = k ? 1 : -1, w = P[id] = new THREE.Group(), in_ = new THREE.Group();
      w.position.set(s * 0.37, 0.4, 0.05); body.add(w);
      H.softWing(in_, s, hen.neck, hen.hex3); in_.rotation.set(-0.35, s * 0.15, s * 0.2); w.add(in_);
      add(w, CS.ball(0.155, 0.14, 0.165, PALE, 0, 0.0, 0)); add(w, CS.torus(0.11, 0.028, 0, LACE, s * 0.01, -0.07, 0)).rotation.x = Math.PI / 2;      // puffed sleeves
    });
    var tl = H.tail(hen); tl.scale.setScalar(1.45); tl.position.set(0, 0.2, -0.36); body.add(tl); P.tail = tl;

    var head = P.head = new THREE.Group(); head.position.set(0, 0.42, 0); body.add(head);
    var nk = H.neckHead(hen); nk.g.scale.setScalar(1.95); nk.g.position.set(0, 0.06, -0.12); head.add(nk.g); P.jaw = nk.jaw;
    for (var p = 0; p < 17; p++) { var pa = (p - 8) * 0.17; add(head, CS.ball(0.026, 0.026, 0.026, PEARL, Math.sin(pa) * 0.4, 0.11 - Math.cos(pa) * 0.07, -0.07 + Math.cos(pa) * 0.475)); }
    add(head, CS.ball(0.045, 0.06, 0.026, GEM, 0, -0.02, 0.45)); add(head, CS.torus(0.05, 0.01, 0, GOLD, 0, -0.02, 0.445));
    // the tiara, set in front of her comb, and a pearl at each ear
    var ti = nk.skull.add(new THREE.Group()).children.slice(-1)[0]; ti.position.set(0, 0.078, 0.034); ti.rotation.x = 0.16; ti.scale.setScalar(0.95);
    add(ti, CS.torus(0.058, 0.005, 0, GOLD, 0, 0, 0)).rotation.x = Math.PI / 2;
    [-3, -2, -1, 0, 1, 2, 3].forEach(function (k) {
      var an = k * 0.34, h = 0.034 - Math.abs(k) * 0.006, x = Math.sin(an) * 0.058, z = Math.cos(an) * 0.058;
      add(ti, CS.cone(0.0075, h, GOLD, x, h / 2, z, 8)); add(ti, CS.ball(0.006, 0.006, 0.006, k ? PEARL : GEM, x, h + 0.003, z));
    });
    add(ti, CS.ball(0.0095, 0.012, 0.006, GEM, 0, 0.016, 0.062));
    [-1, 1].forEach(function (s) { add(nk.skull, CS.ball(0.0105, 0.013, 0.0105, PEARL, s * 0.106, -0.03, 0.012)); });
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    CS.bake(g);
    return { group: g, parts: P };
  };

  /* Sandy's adventuring cape, hung on a chef model. */
  CS.models.cape = function (chef) {
    var c = CS.shell(0.52, 0.62, 0.54, { color: 0xc8303a, rough: 0.75, side: true }, Math.PI + 0.35, Math.PI - 0.7, 0.75, 1.15);
    c.position.set(0, 0.36, -0.03);
    chef.parts.body.add(c);
    return c;
  };

  CS.models.bubble = function (r) {
    var g = new THREE.Group();
    var m = CS.ball(r, r, r, { color: 0xc8f4ff, rough: 0.05, opacity: 0.26, emissive: 0x2a5a78 }, 0, 0, 0);
    m.castShadow = false; m.receiveShadow = false; g.add(m);
    var s = CS.ball(r * 0.22, r * 0.12, r * 0.05, { color: 0xffffff, basic: true, opacity: 0.75 }, -r * 0.45, r * 0.55, r * 0.66);
    s.rotation.z = 0.7; s.castShadow = false; g.add(s);
    return g;
  };

  function ufo() {
    var g = new THREE.Group(), b = new CS.scenery.Bag();
    b.ball(1.5, 0.36, 1.5, 0xc8c4e8, 0, 0, 0);
    b.ball(0.75, 0.6, 0.75, 0x7dffd0, 0, 0.3, 0, { glow: true });
    for (var i = 0; i < 10; i++) {
      b.ball(0.12, 0.12, 0.12, i % 2 ? 0xff6ab0 : 0xfff07a, Math.sin(i * 0.628) * 1.36, -0.08, Math.cos(i * 0.628) * 1.36, { glow: true });
    }
    b.bake(g);
    var beam = CS.cone(1.0, 2.6, { color: 0xb8ffe8, basic: true, opacity: 0.35 }, 0, -1.45, 0, 24);
    beam.castShadow = false; g.add(beam);
    return g;
  }

  /* ------------------------------------------------------------- the stage
     One small renderer of its own, made the first time a story is told and
     kept, with the island painted on a flat canvas behind it. */
  var W = 720, H = 320, st = null;
  function stage() {
    if (st) return st;
    st = { pic: document.createElement('canvas'), cast: {} };
    st.pic.width = W; st.pic.height = H;
    st.r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    st.r.setPixelRatio(1); st.r.setSize(W, H, false); st.r.setClearColor(0x000000, 0);
    st.r.outputEncoding = THREE.sRGBEncoding;
    st.r.toneMapping = THREE.ACESFilmicToneMapping; st.r.toneMappingExposure = 1.0;
    var sc = st.sc = new THREE.Scene();
    sc.environment = CS.nature.env(st.r);
    st.hemi = new THREE.HemisphereLight(CS.linear(0xfff4e4), CS.linear(0x8a6a5a), 0.95); sc.add(st.hemi);
    st.key = new THREE.DirectionalLight(CS.linear(0xffe4b8), 1.35); st.key.position.set(-3, 5, 6); sc.add(st.key);
    st.cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 60);
    st.cam.position.set(0, 1.35, 7.6); st.cam.lookAt(0, 1.05, 0);
    st.ground = CS.ball(9, 1.2, 4, { color: 0xffffff }, 0, -1.2, -0.6);
    sc.add(st.ground);
    // the thought bubble Sandy thinks of the princess in
    var l = [], hash = CS.scenery.hash;
    for (var i = 0; i < 26; i++) {
      var a = i * 2.4, d = Math.sqrt(hash(i * 3 + 1));
      l.push([Math.sin(a) * d * 0.95, Math.cos(a) * d * 0.66, -hash(i) * 0.2, 0.5 + hash(i * 5) * 0.35, 1]);
    }
    l.push([-1.3, -0.72, 0, 0.26, 1], [-1.34, -0.7, 0, 0.2, 1], [-1.6, -0.95, 0, 0.15, 1], [-1.62, -0.94, 0, 0.12, 1]);
    st.puff = CS.nature.fog(l, { lit: 0xffffff, dim: 0xd8c8f0, gain: 1.5, order: 1 }); sc.add(st.puff);
    st.lawn = new THREE.Group(); sc.add(st.lawn);
    return st;
  }

  function actor(id) {
    var c = st.cast;
    if (c[id]) return c[id];
    if (id === 'sandy') {
      var s = CS.models.chef(); CS.models.cape(s);
      // the trusty pan, for holding up at the sky
      var pan = new THREE.Group();
      var dish = CS.cyl(0.2, 0.17, 0.06, { color: 0x34343e, rough: 0.35, metal: 0.4 }, 0, 0.42, 0, 20);
      dish.rotation.x = 1.2; pan.add(dish);
      pan.add(CS.cyl(0.025, 0.025, 0.34, { color: 0x7a4a2a }, 0, 0.1, 0, 8));
      pan.position.set(0.1, -0.34, 0.1); pan.rotation.x = Math.PI;
      s.parts.wingR.add(pan); s.pan = pan;
      c[id] = s;
    } else if (id === 'princess') c[id] = CS.models.princess();
    else if (id === 'ufo') c[id] = { group: ufo(), parts: {} };
    else {
      var m = CS.bossLooks[id]();          // a boss, at story-book size
      CS.bake(m.group);
      var g = new THREE.Group();
      m.group.scale.setScalar(0.31 * (m.scale || 1)); g.add(m.group);
      c[id] = { group: g, parts: m.parts, boss: m };
    }
    c[id].id = id;
    st.sc.add(c[id].group);
    return c[id];
  }

  var LAY = { 1: [0], 2: [-0.82, 0.82] };
  var show = null;       // the page on show: { acts, o, t, ... }

  /* The ground underfoot, and whatever grows on it. */
  function ground(world) {
    if (st.world === world) return;
    st.world = world;
    st.ground.material = CS.nature.ground(world, CS.scenery.turf(world), 1 / 3);
    while (st.lawn.children.length) { var m = st.lawn.children[0]; st.lawn.remove(m); m.geometry.dispose(); }
    var b = new CS.scenery.Bag(), hash = CS.scenery.hash;
    CS.scenery.meadow(b, world, 170, 0.5, function (i) {
      var x = (hash(i * 1.7) - 0.5) * 9, z = -2.6 + hash(i * 2.9) * 4.6;
      if (z > -0.5 && z < 0.9 && Math.abs(x) < 1.9) return null;                 // not up through anybody
      return [x, -1.2 + 1.2 * Math.sqrt(Math.max(0, 1 - x * x / 81 - (z + 0.6) * (z + 0.6) / 16)) - 0.02, z];
    });
    b.bake(st.lawn);
  }

  function setPage(who, line, o, def) {
    o = o || {};
    var world = o.world || def.world || 'farm', cast = o.cast;
    var moony = /swoon|sigh|wobble|falls over|faint|gulp|blush/i.test(line);
    if (!cast) cast = who === 'sandy' || !who ? ['sandy'] : who === 'princess' ? ['princess'] : [def.boss || 'sandy'];
    for (var k in st.cast) st.cast[k].group.visible = false;
    var xs = LAY[cast.length] || LAY[2];
    var dreaming = !o.cast && who === 'sandy';        // alone, Sandy is always thinking of somebody
    show = { t: 0, o: o, who: who, moony: moony, abduct: cast.indexOf('ufo') >= 0 };
    show.acts = cast.map(function (id, i) {
      var a = actor(id);
      a.group.visible = true; a.x = dreaming ? -1.0 : xs[i];
      a.group.position.set(a.x, 0, 0); a.group.rotation.set(0, 0, 0);
      a.group.scale.setScalar(id === 'sandy' ? 1.12 : id === 'princess' ? 1.22 : 1);
      return a;
    });
    show.dream = dreaming ? actor('princess') : null;
    st.puff.visible = !!show.dream;
    if (show.dream) {
      st.puff.position.set(1.0, 1.42, -0.9); st.puff.scale.setScalar(0.92);
      var d = show.dream.group;
      d.visible = true; d.scale.setScalar(0.78); d.rotation.set(0, -0.25, 0); d.position.set(0.97, 0.76, -0.3);
    }
    CS.scenery.paint(st.pic.getContext('2d'), W, H, o.night ? 'night' : 'day', world);
    ground(world);
    st.hemi.intensity = o.night ? 0.5 : 0.95; st.key.intensity = o.night ? 0.7 : 1.35;
    if (show.abduct) st.cast.ufo.group.scale.setScalar(0.62);
  }

  var NOWHERE = new THREE.Vector3(0, -50, 0);
  var STILL = { cloud: function () {}, worldOf: function () { return NOWHERE; } };

  function animate(dt) {
    var s = show;
    if (!s) return;
    s.t += dt;
    var t = s.t, lovely = s.o.swoon || s.o.hearts || s.moony;
    s.acts.forEach(function (a) {
      var g = a.group, P = a.parts;
      var talking = s.who === a.id || (a.boss && s.who && s.who !== 'sandy' && s.who !== 'princess');
      if (a.id === 'ufo') {
        g.position.set(0, 2.25 + Math.sin(t * 1.6) * 0.05, 0); g.rotation.y = t * 0.8;
      } else if (a.id === 'princess' && s.abduct) {
        g.scale.setScalar(0.62); g.rotation.y = Math.sin(t) * 0.5;
        g.position.set(0, 0.35 + Math.min(0.8, t * 0.14) + Math.sin(t * 2) * 0.03, 0);
        P.wingL.rotation.z = -1.1 + Math.sin(t * 8) * 0.3; P.wingR.rotation.z = 1.1 - Math.sin(t * 8) * 0.3;
      } else if (a.id === 'princess') {
        var drift = s.o.sparkle && s.o.world === 'galaxy' ? Math.max(0, 1.2 - t * 0.6) : 0;     // down out of her bubble
        g.position.y = Math.abs(Math.sin(t * 1.6)) * 0.03 + drift;
        g.rotation.y = (a.x > 0 ? -0.45 : 0.15) + Math.sin(t * 0.9) * 0.12;
        P.head.rotation.set(talking ? Math.sin(t * 7) * 0.04 : 0, 0, Math.sin(t * 1.1) * 0.09);
        P.wingL.rotation.set(-0.5, 0, -0.15);
        P.wingR.rotation.set(talking ? -1.2 + Math.sin(t * 3) * 0.2 : -0.5, 0, 0.15);
      } else if (a.id === 'sandy') {
        a.pan.visible = !!s.o.hero; P.spoon.visible = !s.o.hero;
        g.rotation.set(0, (s.acts.length > 1 ? 0.5 : s.dream ? 0.45 : 0.1) + Math.sin(t * 0.8) * 0.06, 0);
        g.position.y = 0;
        [P.body, P.wingL, P.wingR, P.head, P.legL, P.legR].forEach(function (q) { q.rotation.set(0, 0, 0); });
        if (s.o.hero) {
          P.wingR.rotation.x = -2.7; P.wingL.rotation.z = -0.7; P.head.rotation.x = -0.2;
          g.position.y = Math.abs(Math.sin(t * 2.4)) * 0.06;
        } else if (s.o.swoon && t > 1.6) {                 // and over we go
          var f = Math.min(1, (t - 1.6) * 1.8); f *= f;
          g.rotation.x = -1.35 * f; g.position.y = 0.32 * f;
          P.legL.rotation.x = -0.3 * f + Math.sin(t * 3) * 0.1; P.legR.rotation.x = -0.6 * f;
        } else if (lovely) {
          g.rotation.z = Math.sin(t * 2.2) * 0.11; P.wingL.rotation.x = P.wingR.rotation.x = -1.5;
          P.head.rotation.z = Math.sin(t * 2.2 + 0.6) * 0.16;
        } else {
          g.position.y = Math.abs(Math.sin(t * 3)) * 0.035;
          P.wingR.rotation.x = talking ? -0.9 + Math.sin(t * 5) * 0.35 : -0.1;
          P.head.rotation.z = Math.sin(t * 1.4) * 0.05;
        }
      } else {                                             // a boss having its say
        P.jaw.rotation.x = talking && t < 4 ? Math.abs(Math.sin(t * 9)) * 0.3 : 0.05;
        P.head.rotation.z = Math.sin(t * 1.2) * 0.06;
        P.armL.rotation.x = Math.sin(t * 2) * 0.2 - 0.2; P.armR.rotation.x = -0.4 - Math.sin(t * 2.3) * 0.25;
        if (a.boss.anim) a.boss.anim({ state: 'idle', t: t, g: { position: NOWHERE } }, t, 0, STILL);
      }
    });
    if (s.dream) {
      var D = s.dream.parts;
      s.dream.group.rotation.z = Math.sin(t * 1.3) * 0.05;
      D.head.rotation.set(0, 0, Math.sin(t * 1.1) * 0.1);
      D.wingR.rotation.set(-0.5, 0, 1.6 + Math.sin(t * 4) * 0.3); D.wingL.rotation.set(-0.5, 0, -0.15);
    }
    st.r.render(st.sc, st.cam);
  }

  /* ------------------------------------------------------------ the reader */
  function stageDirections(s) { return s.replace(/\*([^*]+)\*/g, '<i>$1</i>'); }
  var playing = null, last = 0;

  function frame(now) {
    if (!playing) return;
    requestAnimationFrame(frame);
    var dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    animate(dt);
  }

  function page(i) {
    var p = playing;
    if (i >= p.lines.length) { stop(); return; }
    p.i = i;
    var l = p.lines[i], o = l[2] || {}, q = function (c) { return p.card.querySelector(c); };
    setPage(l[0], l[1], o, p.def);
    CS.audio.page();
    var big = o.hearts || show.moony, fx = '', n;
    if (big) setTimeout(function () { if (playing === p && p.i === i) CS.audio.heart(); }, 350);
    var hearts = big ? 12 : show.dream ? 4 : 0;
    for (n = 0; n < hearts; n++) {
      fx += '<b style="left:' + (o.hearts ? 18 + (n * 37) % 66 : 24 + (n * 13) % 22) + '%;animation-delay:' + (n * 0.33).toFixed(2) +
        's;font-size:' + (14 + (n * 7) % 15) + 'px">&#9829;</b>';
    }
    if (o.sparkle) for (n = 0; n < 14; n++) {
      fx += '<b class="spk" style="left:' + (8 + (n * 41) % 86) + '%;top:' + (6 + (n * 29) % 66) + '%;animation-delay:' + (n * 0.21).toFixed(2) + 's">&#10022;</b>';
    }
    q('.stfx').innerHTML = fx;
    var who = l[0] === 'sandy' ? 'Sandy' : l[0] === 'princess' ? CS.PRINCESS : l[0];
    q('.stwho').textContent = who || ' ';
    q('.stwho').className = 'stwho' + (who ? '' : ' none') + (l[0] === 'princess' ? ' pr' : '');
    q('.sttext').innerHTML = stageDirections(l[1]);
    q('.stdots').innerHTML = p.lines.map(function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('');
    q('#stNext').innerHTML = i === p.lines.length - 1 ? (p.def.end || 'ONWARD &#9656;') : 'NEXT &#9656;';
  }

  function stop() {
    var p = playing;
    if (!p) return;
    playing = null; show = null;
    // the bosses are only passing through; Sandy and the princess stay
    for (var k in st.cast) if (st.cast[k].boss) {
      st.sc.remove(st.cast[k].group); CS.dispose(st.cast[k].group); delete st.cast[k];
    }
    CS.ui.hideScreen();
    if (p.done) p.done();
  }

  CS.story = {
    /* lines: [[who, text, picture], ...]. def: { world, boss, title, end }. */
    play: function (lines, def, done) {
      if (!lines || !lines.length) { if (done) done(); return; }
      stage();
      var card = CS.ui.showScreen(
        '<div class="stpic"><div class="stfx"></div></div>' +
        '<div class="stname">' + (def.title || '') + '</div>' +
        '<div class="stwho"></div><p class="sttext"></p><div class="stdots"></div>' +
        '<div class="krow"><button class="btn" id="stSkip">SKIP</button><button class="big" id="stNext">NEXT</button></div>', 'storycard');
      var pic = card.querySelector('.stpic');
      pic.insertBefore(st.r.domElement, pic.firstChild);
      pic.insertBefore(st.pic, pic.firstChild);
      CS.ui.setHudVisible(false);
      playing = { lines: lines, def: def, done: done, card: card, i: 0 };
      card.querySelector('#stNext').onclick = function () { CS.story.next(); };
      card.querySelector('#stSkip').onclick = stop;
      last = performance.now();
      page(0);
      requestAnimationFrame(frame);
    },
    next: function () { if (playing) page(playing.i + 1); },
    active: function () { return !!playing; }
  };
})(window.CS);
