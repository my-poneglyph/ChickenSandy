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
  CS.models.princess = function () {
    var g = new THREE.Group(), P = {};
    var F = { color: 0xf8c06a, tex: 'fluff', rough: 0.9 }, FL = { color: 0xffe6b8, tex: 'fluff', rough: 0.9 };
    var CURL = { color: 0xe89a3c, tex: 'fluff', rough: 0.9 }, WHITE = { color: 0xffffff, rough: 0.2 };
    var GOWN = { color: 0xf07aa6, rough: 0.55 }, LACE = { color: 0xfff4f4, rough: 0.8 }, DEEP = { color: 0xd8568a, rough: 0.55 };
    var GOLD = { color: 0xf2bf3e, rough: 0.25, metal: 0.6, emissive: 0x3a2600 }, INK = { color: 0x2a1828, rough: 0.2 };
    var GEM = { color: 0x58d0f0, rough: 0.05, emissive: 0x0a3a50 }, BEAK = { color: 0xf59a3c, rough: 0.4 };

    // the gown: three tiers of skirt, a scalloped hem, a sash, a bow and pearls
    add(g, CS.ball(0.74, 0.34, 0.66, GOWN, 0, 0.26, 0));
    add(g, CS.ball(0.64, 0.32, 0.58, DEEP, 0, 0.44, 0));
    add(g, CS.ball(0.56, 0.32, 0.52, GOWN, 0, 0.58, 0));
    for (var i = 0; i < 16; i++) {
      var a = i / 16 * 6.283;
      add(g, CS.ball(0.15, 0.09, 0.12, LACE, Math.sin(a) * 0.68, 0.07, Math.cos(a) * 0.6));
    }
    for (var j = 0; j < 12; j++) {
      var b = j / 12 * 6.283;
      add(g, CS.ball(0.09, 0.06, 0.08, LACE, Math.sin(b) * 0.6, 0.34, Math.cos(b) * 0.55));
    }
    var body = P.body = new THREE.Group(); body.position.y = 0.62; g.add(body);
    add(body, CS.ball(0.5, 0.42, 0.46, GOWN, 0, 0.2, 0));
    add(body, CS.ball(0.42, 0.28, 0.4, FL, 0, 0.44, 0.02));
    var sash = add(body, CS.torus(0.48, 0.045, 0, GOLD, 0, 0.08, 0));
    sash.rotation.x = Math.PI / 2; sash.scale.y = 0.94;
    [-1, 1].forEach(function (s) { add(body, CS.ball(0.17, 0.1, 0.06, DEEP, s * 0.16, 0.1, -0.46)).rotation.z = s * 0.4; });
    for (var p = -3; p <= 3; p++) add(body, CS.ball(0.034, 0.034, 0.034, LACE, p * 0.085, 0.36 - (9 - p * p) * 0.009, 0.42 - Math.abs(p) * 0.014));
    add(body, CS.ball(0.055, 0.07, 0.03, GEM, 0, 0.22, 0.46));

    ['wingL', 'wingR'].forEach(function (id, k) {
      var s = k ? 1 : -1, w = P[id] = new THREE.Group();
      w.position.set(s * 0.42, 0.42, 0.06); body.add(w);
      add(w, CS.ball(0.17, 0.14, 0.17, GOWN, 0, 0, 0));
      add(w, CS.torus(0.12, 0.03, 0, LACE, 0, -0.07, 0)).rotation.x = Math.PI / 2;
      add(w, CS.ball(0.09, 0.2, 0.13, F, s * 0.02, -0.2, 0.03));
      [-0.06, 0, 0.06].forEach(function (z) { add(w, CS.ball(0.04, 0.09, 0.04, FL, s * 0.03, -0.36, 0.03 + z)); });
    });
    [-0.5, -0.25, 0, 0.25, 0.5].forEach(function (t) {
      add(body, CS.ball(0.07, 0.24, 0.05, t ? F : FL, Math.sin(t) * 0.2, 0.32, -0.5)).rotation.set(-0.5, 0, -t);
    });

    var head = P.head = new THREE.Group(); head.position.set(0, 0.64, 0.03); body.add(head);
    add(head, CS.ball(0.38, 0.35, 0.36, F, 0, 0.2, 0));
    [-1, 1].forEach(function (s) {
      add(head, CS.ball(0.14, 0.12, 0.1, FL, s * 0.24, 0.1, 0.2));          // round cheeks
      add(head, CS.ball(0.07, 0.04, 0.03, { color: 0xff8f9a, rough: 0.9 }, s * 0.25, 0.11, 0.295)).rotation.y = s * 0.6;
      // big bright eyes with a sweep of lashes
      add(head, CS.ball(0.075, 0.095, 0.04, INK, s * 0.145, 0.25, 0.32)).rotation.y = s * 0.4;
      add(head, CS.ball(0.028, 0.034, 0.02, WHITE, s * 0.145 - 0.024, 0.29, 0.353));
      add(head, CS.ball(0.014, 0.016, 0.012, WHITE, s * 0.145 + 0.026, 0.225, 0.357));
      [0, 1, 2].forEach(function (l) {
        add(head, CS.cone(0.012, 0.09, INK, s * (0.19 + l * 0.026), 0.34 - l * 0.03, 0.31 - l * 0.012, 5)).rotation.z = -s * (0.5 + l * 0.32);
      });
      // ringlets, and a pearl at each ear
      [0, 1, 2, 3].forEach(function (c) {
        add(head, CS.ball(0.095 - c * 0.012, 0.08, 0.09, CURL, s * (0.37 + c * 0.012), 0.24 - c * 0.115, -0.04 + (c % 2) * 0.03));
      });
      add(head, CS.ball(0.032, 0.04, 0.032, LACE, s * 0.35, 0.08, 0.1));
    });
    [[0, 0.5, 0, 0.17], [-0.17, 0.46, -0.04, 0.14], [0.17, 0.46, -0.04, 0.14], [0, 0.42, -0.2, 0.2]].forEach(function (c) {
      add(head, CS.ball(c[3], c[3] * 0.8, c[3], CURL, c[0], c[1], c[2]));
    });
    add(head, CS.cone(0.06, 0.13, BEAK, 0, 0.15, 0.4, 12)).rotation.x = Math.PI / 2;
    // the tiara
    var ti = add(head, new THREE.Group()); ti.position.set(0, 0.55, 0.06); ti.rotation.x = 0.12;
    add(ti, CS.torus(0.2, 0.024, 0, GOLD, 0, 0, 0)).rotation.x = Math.PI / 2;
    [-2, -1, 0, 1, 2].forEach(function (k) {
      var an = k * 0.5;
      add(ti, CS.cone(0.035, 0.2 - Math.abs(k) * 0.045, GOLD, Math.sin(an) * 0.2, 0.09 - Math.abs(k) * 0.018, Math.cos(an) * 0.2, 6));
    });
    add(ti, CS.ball(0.035, 0.045, 0.03, GEM, 0, 0.2, 0.2));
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
    st.hemi = new THREE.HemisphereLight(CS.linear(0xfff4e4), CS.linear(0x8a6a5a), 0.95); sc.add(st.hemi);
    st.key = new THREE.DirectionalLight(CS.linear(0xffe4b8), 1.35); st.key.position.set(-3, 5, 6); sc.add(st.key);
    st.cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 60);
    st.cam.position.set(0, 1.35, 7.6); st.cam.lookAt(0, 1.05, 0);
    st.ground = CS.ball(9, 1.2, 4, { color: 0xffffff }, 0, -1.2, -0.6);
    sc.add(st.ground);
    // the thought bubble Sandy thinks of the princess in
    var b = new CS.scenery.Bag();
    [[0, 0, 1.05], [-0.75, -0.1, 0.66], [0.75, -0.05, 0.68], [0.35, 0.55, 0.6], [-0.4, 0.5, 0.62], [0.35, -0.55, 0.6], [-0.4, -0.5, 0.6]]
      .forEach(function (p) { b.ball(p[2], p[2] * 0.82, 0.12, 0xffffff, p[0], p[1], 0, { glow: true }); });
    b.ball(0.16, 0.14, 0.08, 0xffffff, -1.28, -0.65, 0, { glow: true });
    b.ball(0.09, 0.08, 0.06, 0xffffff, -1.55, -0.82, 0, { glow: true });
    st.puff = new THREE.Group(); b.bake(st.puff); sc.add(st.puff);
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
    st.ground.material = CS.mat({ color: CS.scenery.turf(world), rough: 0.9 });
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
