/* The map of the Twelve Isles.

   A little world of its own, drawn by the main renderer in place of the
   kitchen: twelve islands in miniature, built from the same trees, lamps and
   landmarks that stand outside the shop on each (see scenery.js), strung
   together by bridges, with five plates on every one. Sandy waddles from
   plate to plate. A plate opens when the one before it has been cooked, and
   an island you have not reached yet is under a bank of cloud, which rolls
   back the first time the way to it opens.

   Positions are measured in "steps": plate 1 is at u = 1, plate 60 at
   u = 60, and curve(u) says where in the world any u is, so walking is just
   sliding u along and never has to think about bridges.

   At the far end, in a bubble above the clouds, is the reason for all this. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var R = 9.2;                                  // an island's radius
  var RISE = { swamp: -0.3, forest: 0.4, desert: 0.5, ice: 0.6, thunder: 2.2, fire: 1.2, clouds: 5, galaxy: 8 };
  var scene, cam, hemi, sun, sea, chef, shadow, princess, bubble, pin;
  var isles = [], plates = [], built = false, act = null;
  var u = 1, goal = 1, yaw = 0, walkT = 0, idle = 0, t = 0;
  var zoom = 0, zoomK = 0, reveal = null, look = null, fresh = true;
  var bg = new THREE.Color(), seaC = new THREE.Color(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), focus = new THREE.Vector3();
  var hash;

  function ease(k) { return k * k * (3 - 2 * k); }
  function turn(want, rate) {
    yaw += (((want - yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, rate);
  }

  /* -------------------------------------------------------------- layout
     Four rows of three, back and forth like a snake, nudged off the grid. */
  function lay() {
    CS.WORLDS.forEach(function (w, i) {
      var row = Math.floor(i / 3), c = i % 3, col = row % 2 ? 2 - c : c;
      isles.push({ i: i, w: w, y: RISE[w.id] || 0,
        x: (col - 1) * 27 + (hash(i + 3) - 0.5) * 5,
        z: -row * 27 + (hash(i * 7 + 1) - 0.5) * 5 - (c === 1 ? 2.5 : 0) });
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
    });
  }
  function bez(s, k) {
    var a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k;
    return [s.x + s.a[0] * a + s.c[0] * b + s.b[0] * c, s.z + s.a[1] * a + s.c[1] * b + s.b[1] * c];
  }
  /* Where step v is. */
  function curve(v, out) {
    v = CS.clamp(v, 1, CS.LEVEL_COUNT);
    var i = CS.clamp(Math.floor((v - 1) / CS.SPOTS), 0, 11), f = v - (i * CS.SPOTS + 1), s = isles[i];
    if (f <= 4 || i === 11) {
      var p = bez(s, Math.min(1, f / 4));
      return out.set(p[0], s.y + 0.1, p[1]);
    }
    var k = f - 4, n = isles[i + 1], e = bez(s, 1), b = bez(n, 0);
    return out.set(CS.lerp(e[0], b[0], k), CS.lerp(s.y, n.y, k) + Math.sin(k * Math.PI) * 0.7 + 0.14, CS.lerp(e[1], b[1], k));
  }

  /* ---------------------------------------------------------- an island */
  function buildIsle(s) {
    var w = s.w, L = w.look, kit = CS.scenery.kit(w.id), turf = CS.scenery.turf(w.id), b = new CS.scenery.Bag(), k, p;
    var g = s.g = new THREE.Group();
    g.position.set(s.x, s.y, s.z);
    b.cyl(R, R * 0.96, 0.5, turf, 0, -0.25, 0, { seg: 40 });
    if (w.id === 'clouds') {
      for (k = 0; k < 24; k++) {
        var ca = k * 2.4, cr = R * (0.45 + hash(k) * 0.6);
        b.ball(2.2, 1.3, 2.2, k % 3 ? 0xffffff : 0xffe0f4, Math.sin(ca) * cr, -1.5 - hash(k + 4) * 0.8, Math.cos(ca) * cr);
      }
    } else if (w.id === 'galaxy') {
      b.cone(R * 0.92, 7, CS.shade(turf, -50), 0, -4, 0, { seg: 14, rx: Math.PI });
      for (k = 0; k < 9; k++) {
        var rr0 = 0.5 + hash(k) * 0.8;
        b.ball(rr0, rr0, rr0, CS.shade(turf, -20), Math.sin(k * 0.7) * (R + 2), -1 + hash(k * 3) * 2, Math.cos(k * 0.7) * (R + 2));
      }
    } else {
      b.cyl(R * 1.1, R * 1.24, 0.7, w.id === 'beach' ? 0xffe8b8 : CS.shade(L.path, 14), 0, -0.6, 0, { seg: 40 });
      b.cyl(R * 1.1, R * 1.2, 2.4 + s.y, CS.shade(turf, -60), 0, -2.14 - s.y / 2, 0, { seg: 32, stone: true });
      b.cyl(R * 1.27, R * 1.27, 0.04, 0xdff4ff, 0, -0.95 - s.y, 0, { seg: 40 });       // the ring of surf
    }

    // the paving, plate to plate
    var pts = [];
    for (k = 0; k <= 26; k++) {
      p = bez(s, k / 26); p = [p[0] - s.x, p[1] - s.z];
      pts.push(p);
      b.cyl(0.62, 0.66, 0.08, k % 2 ? L.path : CS.shade(L.path, 16), p[0], 0.03, p[1], { seg: 12 });
    }
    function clear(x, z) {
      return pts.reduce(function (d, q) { return Math.min(d, Math.hypot(q[0] - x, q[1] - z)); }, 99);
    }
    // the landmark goes wherever the path is not, and as far back as it can
    var best = null;
    for (k = 0; k < 24; k++) {
      var a = k / 24 * 6.283, x = Math.sin(a) * 4.6, z = Math.cos(a) * 4.6;
      var score = Math.min(clear(x, z), 5.5) - z * 0.16;
      if (!best || score > best.s) best = { s: score, x: x, z: z };
    }
    b.at(best.x, best.z, 0.3, best.x * -0.05, function (bag) { kit.landmark(bag, 0); });
    // and the planting fills in round both
    var put = 0;
    for (k = 0; k < 160 && put < 46; k++) {
      var an = k * 2.4, rr = Math.sqrt(hash(k * 3 + s.i * 11)) * R * 0.95, px = Math.sin(an) * rr, pz = Math.cos(an) * rr;
      if (Math.hypot(px - best.x, pz - best.z) < 3.3 || clear(px, pz) < 1.3) continue;
      var n = put % 6, piece = n === 0 && pz < 3.5 ? 'tree' : n === 1 && pz < -2 && clear(px, pz) > 2.2 ? 'tall' : n === 3 ? 'prop' : n === 4 ? 'lamp' : 'bush';
      plant(b, kit[piece], px, pz, piece === 'bush' ? 0.55 : 0.52, put + s.i);
      put++;
    }
    if (s.i) bridge(s, b);
    b.bake(g, true).forEach(function (m) { if (!CS.platform.mobile) m.castShadow = true; });
    scene.add(g);
    buildClouds(s);
  }
  function plant(b, fn, x, z, size, n) {
    b.at(x, z, size, hash(n) * 6, function (bag) { fn(bag, n); });
  }

  /* The way here from the island before: planks, or a rainbow if it is up in
     the sky. It belongs to this island, so it clears with this island's cloud. */
  function bridge(s, b) {
    var p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), n0 = s.i * CS.SPOTS, N = 22, path = s.w.look.path;
    var sky = s.w.id === 'clouds' || s.w.id === 'galaxy';
    for (var k = 1; k < N; k++) {
      curve(n0 + k / N, p0); curve(n0 + (k + 0.1) / N, p1);
      var ry = Math.atan2(p1.x - p0.x, p1.z - p0.z), x = p0.x - s.x, y = p0.y - s.y, z = p0.z - s.z;
      if (sky) {
        b.ball(0.85, 0.22, 0.6, [0xff9ab0, 0xffd08a, 0xfff6a0, 0xa8f0b8, 0xa0d8ff, 0xd0b0ff][k % 6], x, y - 0.18, z, { ry: ry, glow: s.w.id === 'galaxy' });
        continue;
      }
      b.box(1.5, 0.12, 0.5, CS.shade(path, k % 2 ? -40 : -18), x, y - 0.1, z, { ry: ry });
      if (k % 4 === 1) [-1, 1].forEach(function (e) {
        b.cyl(0.07, 0.07, 0.8, CS.shade(path, -60), x + Math.cos(ry) * 0.8 * e, y + 0.2, z - Math.sin(ry) * 0.8 * e, { seg: 6 });
      });
    }
  }

  function buildClouds(s) {
    var g = s.cloud = new THREE.Group();
    s.puffs = [];
    g.position.set(s.x, s.y, s.z);
    s.cloudMat = new THREE.MeshStandardMaterial({ color: CS.linear(0xf4f6ff), roughness: 1, emissive: CS.linear(0x5a6488), transparent: true, opacity: 1 });
    for (var n = 0; n < 9; n++) {
      var list = [], rr = Math.sqrt(n / 9) * R, cx = Math.sin(n * 2.4) * rr, cz = Math.cos(n * 2.4) * rr;
      for (var k = 0; k < 6; k++) {
        var r = 1.9 + hash(n * 7 + k) * 1.9, m = CS.ball(r, r * 0.72, r, { color: 0xffffff },
          (hash(n + k * 5) - 0.5) * 6, 0.6 + hash(n * 3 + k) * 2.2, (hash(n * 5 + k * 2) - 0.5) * 6);
        list.push(m);
      }
      var mesh = CS.merge(list, s.cloudMat);
      mesh.castShadow = false; mesh.receiveShadow = false;
      mesh.userData.x = cx; mesh.userData.z = cz; mesh.userData.ph = n;
      g.add(mesh); s.puffs.push(mesh);
    }
    scene.add(g);
  }
  /* k = 0 is a solid bank of cloud, k = 1 is blown clean away. */
  function part(s, k) {
    s.puffs.forEach(function (p) {
      var x = p.userData.x, z = p.userData.z, l = Math.hypot(x, z);
      p.position.set(x + (l > 1 ? x / l : 0.7) * k * 16, Math.sin(t * 0.5 + p.userData.ph) * 0.2 + k * 2.5, z + (l > 1 ? z / l : 0.7) * k * 16);
      p.scale.setScalar(1 - k * 0.4);
    });
    s.cloudMat.opacity = 1 - k;
  }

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
      // what is on the plate comes off it while Sandy is standing there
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
    hash = CS.scenery.hash;
    scene = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(38, 1, 0.5, 500);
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
    sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ roughness: 0.45 }));
    sea.material.color = seaC; sea.rotation.x = -Math.PI / 2; sea.position.y = -1.0;
    scene.add(sea);
    lay();
    isles.forEach(buildIsle);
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
  /* A tap: walk to that plate, or cook if Sandy is already standing on it. */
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
  /* Straight to the next or last island. */
  function hop(d) {
    var i = CS.worldIndexOf(goal) + d;
    if (i < 0 || i > 11 || reveal) return;
    var w = CS.WORLDS[i], reached = CS.econ.state.reached;
    if (w.first > reached) {
      CS.audio.error();
      CS.ui.toast('Still under the clouds. Feed ' + CS.WORLDS[i - 1].boss.name + ' first', 'info');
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
        '<button class="btn mside" id="mPrev" aria-label="Island before">&#9666;</button>' +
        '<div class="minfo" id="mInfo"></div>' +
        '<button class="btn mside" id="mNext" aria-label="Next island">&#9656;</button>' +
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
    q('#mNo').textContent = 'ISLAND ' + (w.index + 1) + ' OF 12';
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
    var d = goal - u, moving = Math.abs(d) > 0.001, P = chef.parts, g = chef.group;
    if (moving) {
      // a bridge is longer than a garden path, so step length follows the ground
      var e = Math.sign(d) * Math.min(0.02, Math.abs(d));
      curve(u, tmp); curve(u + e, tmp2);
      var dx = tmp2.x - tmp.x, dz = tmp2.z - tmp.z, per = Math.max(1.2, Math.hypot(dx, dz) / Math.abs(e));
      var hurry = Math.abs(d) > 4 ? 2.6 : 1;
      u += Math.sign(d) * Math.min(Math.abs(d), 6.2 * hurry * dt / per);
      if (Math.abs(goal - u) < 0.002) u = goal;
      turn(Math.atan2(dx, dz), dt * 12);
      var was = Math.floor(walkT / Math.PI);
      walkT += dt * 13 * Math.min(1.6, hurry);
      if (Math.floor(walkT / Math.PI) !== was) CS.audio.land();
      idle = 0;
    } else {
      idle += dt;
      turn(0, dt * 4);
    }
    curve(u, tmp);
    var sw = moving ? Math.sin(walkT) : 0, lift = moving ? Math.abs(sw) * 0.1 : 0.1 + Math.abs(Math.sin(idle * 2.2)) * 0.03;
    g.position.set(tmp.x, tmp.y + 0.3 + lift, tmp.z);
    g.rotation.set(0, yaw, sw * 0.07);
    P.legL.rotation.x = sw * 0.8; P.legR.rotation.x = -sw * 0.8;
    P.wingL.rotation.z = moving ? -0.3 - Math.abs(sw) * 0.4 : -0.05; P.wingR.rotation.z = -P.wingL.rotation.z;
    P.head.rotation.z = Math.sin(t * 1.5) * 0.04;
    shadow.position.set(tmp.x, tmp.y + 0.05, tmp.z);
    return moving;
  }

  /* The princess: far off in her bubble, or right here at Sandy's side. */
  function placePrincess(moving) {
    var g = princess.group, P = princess.parts, home = CS.econ.state.rescued;
    bubble.visible = !home;
    if (home) {
      if (u < 1.4) { curve(1, tmp2); tmp2.x -= 1.6; } else curve(u - 0.38, tmp2);
      g.scale.setScalar(0.95);
      g.position.set(tmp2.x, tmp2.y + 0.02 + (moving ? Math.abs(Math.sin(walkT * 0.9)) * 0.08 : 0), tmp2.z);
      g.rotation.set(0, yaw, moving ? Math.sin(walkT * 0.9) * 0.06 : 0);
      P.wingL.rotation.x = P.wingR.rotation.x = -0.4; P.wingR.rotation.z = 0;
    } else {
      var z = isles[11], y = z.y + 7.2 + Math.sin(t * 0.8) * 0.4;
      g.scale.setScalar(1.5); g.position.set(z.x, y - 1.4, z.z + 3); g.rotation.set(0, Math.sin(t * 0.5) * 0.5, 0);
      bubble.position.set(z.x, y, z.z + 3); bubble.scale.setScalar(1.5);
      P.wingR.rotation.z = 2.2 + Math.sin(t * 5) * 0.4;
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
      // an island never seen before: hold the cloud on it for a moment, then part it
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

      isles.forEach(function (s) { if (s.cloud.visible) part(s, 0); });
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
        // the first plate of somewhere new: Sandy has something to say
        st.seen.push('a' + i); st.at = at();
        CS.econ.save();
        act.arrive(i);
        return;
      }

      // ---- camera: behind and above Sandy, or high enough to see everything
      zoomK += (zoom - zoomK) * Math.min(1, dt * 3);
      cam.aspect = vp.w / Math.max(1, vp.h);
      var ez = ease(zoomK), tall = cam.aspect < 1 ? 1 + (1 - cam.aspect) * 0.75 : 1;
      var dist = CS.lerp((reveal ? 27 : 21) * tall, 152 * Math.max(1, 0.98 / cam.aspect), ez), pitch = CS.lerp(0.72, 0.98, ez);
      focus.set(CS.lerp(focus.x, 0, ez), CS.lerp(focus.y, 0, ez), CS.lerp(focus.z, -35, ez));
      if (!look) look = focus.clone();
      look.lerp(focus, Math.min(1, dt * (reveal ? 2.2 : 4.5)));
      cam.position.set(look.x, look.y + Math.sin(pitch) * dist, look.z + Math.cos(pitch) * dist);
      cam.lookAt(look.x, look.y + 0.3, look.z);
      cam.updateProjectionMatrix();

      // ---- the weather of wherever Sandy is standing
      var L = isles[i].w.look, kk = fresh ? 1 : Math.min(1, dt * 1.8);
      fresh = false;
      bg.lerp(CS.linear(ez > 0.5 ? 0x9fd0e8 : L.clear), kk);
      seaC.lerp(CS.linear(ez > 0.5 ? 0x4aa0c4 : L.sea).multiplyScalar(0.72), kk);
      scene.fog.color.copy(bg);
      scene.fog.near = dist + CS.lerp(14, 60, ez); scene.fog.far = dist + CS.lerp(75, 260, ez);
      sun.target.position.copy(look);
      sun.position.set(look.x - 14, look.y + 30, look.z + 14);
      panels();
    }
  };
})(window.CS);
