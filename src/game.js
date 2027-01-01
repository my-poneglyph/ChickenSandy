/* Main loop: renderer, camera, the chef, input, station ticking and scoring. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var T = CS.TILE;
  var PLAYER_R = 0.42;
  var HAND_R = 0.40;
  var BASE_SPEED = 6.4, SPEED = BASE_SPEED;
  var BASE_REACH = 2.9, REACH = BASE_REACH;

  var renderer, scene, camera, clock;
  var world, stations, chef, heldMesh = null, highlight, chefShadow;
  var camTarget = new THREE.Vector3(0, 0.6, -1.5);
  var pixelStep = 2, sharp = 1;       // `sharp` drops below 1 on a machine that cannot keep up, see pace.js

  var keys = {}, mouse = new THREE.Vector2(), raycaster = new THREE.Raycaster();
  var pendingClick = null;
  var touchX = 0, touchY = 0;      // on-screen thumbstick, -1..1

  /* ---------------------------------------------------------- abilities */
  var BASE_GRAVITY = 24, GRAVITY = BASE_GRAVITY;
  var JUMP_V = 7.0;         // ~1.0 units of hop, enough to clear a counter
  var FLAP_V = 5.2;
  var MAX_FLAPS = 2;      // raised by the Extra Flap skill, see applySkills()
  var GLIDE_FALL = 2.3;     // holding jump turns a fall into a flutter
  var DASH_SPEED = 17;
  var DASH_TIME = 0.20;
  var BASE_DASH_CD = 0.95, DASH_CD = BASE_DASH_CD;

  /* Feather Frenzy, the chef's one active power: `t` counts down while it
     is running, `cd` while it recharges. */
  var FR = { t: 0, cd: 0 };

  /* The powers won from bosses (CS.POWERS): the same two clocks each. */
  var PW = { fruit: { t: 0, cd: 0 }, freeze: { t: 0, cd: 0 } };
  function powerLength(id) { return CS.econ.has(CS.POWERS[id].trophy) ? CS.POWERS[id].base + CS.econ.skill(id) : 0; }

  /* Re-read Biscuit's skills into the movement constants. Called whenever a
     day starts, since the shop between days is where ranks are bought. */
  function applySkills() {
    var E = CS.econ;
    SPEED = BASE_SPEED * (1 + E.skill('feet'));
    DASH_CD = BASE_DASH_CD / (1 + E.skill('dash')) * CS.perk('dash');
    GRAVITY = BASE_GRAVITY * CS.perk('gravity');      // some islands are lighter than others
    MAX_FLAPS = 2 + E.skill('flap');
    REACH = BASE_REACH + E.skill('reach');
  }
  function frenzyLength() {
    var r = CS.econ.skillRank('frenzy');
    return r ? CS.FRENZY.base + CS.econ.skill('frenzy') : 0;
  }

  var P = {
    x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0,
    yaw: 0, walk: 0, grounded: true,
    flaps: MAX_FLAPS, flapT: 0, flapPhase: 0,
    dashT: 0, dashCd: 0, dashX: 0, dashZ: 0,
    squash: 0, lean: 0, bank: 0, blink: 0, blinkT: 2,
    stepT: 0, airT: 0
  };

  /* ------------------------------------------------------------- cameras
     overview : whole kitchen, fixed. Best for reading the room.
     close    : third-person follow at the same angle — the chef is the star.
     behind   : true over-the-shoulder; movement becomes camera-relative.
     mobile   : the only view on a phone, and the only one framed for a tall
                screen. The desktop three all fit the room by its WIDTH, and a
                portrait viewport has so little horizontal field of view that
                holding that width means retreating to ~53 units — which is
                what shrank every station plaque to an unreadable smudge. This
                one frames the chef and the tiles around her instead and lets
                the kitchen scroll past.                                      */
  var CAMS = {
    // `dist` is recomputed per aspect ratio in onResize; these are safe
    // starting values so nothing is ever undefined before the first fit.
    overview: { pitch: 0.88, fit: true, follow: 0.14, lift: 1.0, name: 'Overview',
                needW: CS.MAP_W * CS.TILE + 9, needD: CS.MAP_H * CS.TILE + 6, pad: 5.5, k: 0.94, dist: 34 },
    close:    { pitch: 0.84, follow: 1.0, lift: 1.15, name: 'Close',
                needW: 21, needD: 17, pad: 3.0, k: 0.97, dist: 19 },
    behind:   { pitch: 0.58, follow: 1.0, lift: 1.35, name: 'Behind', spin: true,
                needW: 15, needD: 12, pad: 2.5, k: 0.97, dist: 11 },
    mobile:   { pitch: CS.CAM_PITCH_MOBILE, follow: 1.0, lift: 0.9, name: 'Kitchen',
                exact: true, needW: 11, needD: 11, pad: 1.6, k: 1.0, dist: 28,
                // how far past the room edge the view may stray, as a fraction
                // of what it can see: a sliver of dark at the very bottom sits
                // behind the thumb buttons, and buying that slack is what lets
                // the camera actually follow the chef up and down the kitchen
                edgeW: 0.78, edgeD: 0.80,
                // nudge the framing forward so the chef rides above the
                // JUMP/DASH/USE cluster instead of behind it
                bias: 1.4 }
  };
  var CAM_ORDER = ['close', 'overview', 'behind'];
  var camMode = 'close';
  var camDist = 36, fitDist = 36, camYaw = 0;

  /* Where the player has pulled the view to: a pinch (or the wheel) for how
     far back it stands, a drag for where it looks, up over the counter into
     the dining room mostly. The zoom stays where it is put; the look eases
     back to Biscuit as soon as he is sent walking again. */
  var V = { zoom: 1, x: 0, z: 0, hot: 0, drag: null };
  var ZOOM_IN = 0.55, FURTHEST = 62;

  function zoomView(ratio) {
    V.zoom = CS.clamp(V.zoom * ratio, ZOOM_IN, Math.max(1.2, Math.min(2.6, FURTHEST / CAMS[camMode].dist)));
    V.hot = 0.35;
  }
  function slideView(dx, dy) {
    var k = 2 * camDist * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, CS.platform.size().h);
    var r = -dx * k, d = -dy * k / Math.sin(CAMS[camMode].pitch);        // across, and down, the screen
    V.x += Math.cos(camYaw) * r + Math.sin(camYaw) * d;
    V.z += -Math.sin(camYaw) * r + Math.cos(camYaw) * d;
    V.hot = 0.35;
  }

  var S = {
    phase: 'menu',          // menu | story | map | shop | editor | intro | play | pause | over
    n: 1, level: null,
    time: 120,
    combo: 1, bestCombo: 1,
    held: null, target: null
  };

  /* ------------------------------------------------------------- helpers */
  function setPixelStep(n) {
    pixelStep = n;
    renderer.setPixelRatio(sharp / n);
    // chunky pixels are for when they were asked for; a softened picture is scaled smoothly
    renderer.domElement.style.imageRendering = n === 1 && sharp < 1 ? 'auto' : '';
    var vp = CS.platform.size();
    renderer.setSize(vp.w, vp.h);
    CS.ui.setPixLabel(n);
  }

  /* Distance at which a needW x needD patch of floor fills the view at this
     aspect ratio. Used for all three camera modes so none of them ever crops
     on a narrow window. */
  function fitFor(cm) {
    var vf = camera.fov * Math.PI / 180;
    var vExtent = cm.needD * Math.sin(cm.pitch) + cm.pad;
    var distV = (vExtent / 2) / Math.tan(vf / 2);
    var hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    var distH = (cm.needW / 2) / Math.tan(hf / 2);
    var d = Math.max(distV, distH) * cm.k;
    // An `exact` camera never retreats so far that it sees past the back of
    // the shop -- on a tall screen that void is most of the picture, and it is
    // what made the phone build look like a letterboxed postage stamp.
    if (cm.exact) {
      var halfDepth = (CS.MAP_H * T + 7.5) / 2;
      d = Math.min(d, halfDepth * Math.sin(cm.pitch) / Math.tan(vf / 2));
    }
    return d;
  }

  /* ------------------------------------------------------ see-through HUD
     Kit moved down the bottom of the kitchen ends up under the held-item
     card, the hint line, the fryer gauges or the thumb buttons. A few times
     a second, check whether the chef or the station he is working sits
     under any of those panels, and if so fade that panel right back so the
     food underneath can be seen. It comes back the moment he moves away. */
  var PEEK_IDS = ['leftstack', 'hint', 'fryers', 'pad', 'tickets', 'topbar', 'bossHud'];
  var peekEls = null, peekT = 0, peekV = new THREE.Vector3();

  function peekThrough(dt) {
    peekT -= dt;
    if (peekT > 0) return;
    peekT = 0.12;
    if (!peekEls) {
      peekEls = PEEK_IDS.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    }
    var pts = [];
    if (S.phase === 'play') {
      var vp = CS.platform.size();
      var spot = function (x, y, z) {
        peekV.set(x, y, z).project(camera);
        if (peekV.z > 1) return;
        pts.push({ x: (peekV.x + 1) / 2 * vp.w, y: (1 - peekV.y) / 2 * vp.h });
      };
      spot(P.x, P.y + 0.9, P.z);
      spot(P.x, P.y + 0.1, P.z);
      if (S.target) spot(S.target.x, (S.target.topY || 1) + 0.2, S.target.z);
    }
    peekEls.forEach(function (el) {
      var r = el.getBoundingClientRect(), pad = 18, hit = false;
      if (r.width > 0) {
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          if (p.x > r.left - pad && p.x < r.right + pad && p.y > r.top - pad && p.y < r.bottom + pad) hit = true;
        }
      }
      if (hit !== el.classList.contains('peek')) el.classList.toggle('peek', hit);
    });
  }

  /* The kitchen you own, in world space. */
  function kitchenBox() {
    var b = CS.layout.bounds;
    var x0 = CS.OX + b.c0 * T, x1 = CS.OX + (b.c1 + 1) * T;
    var z0 = CS.OZ + b.r0 * T, z1 = CS.OZ + (b.r1 + 1) * T;
    return { x0: x0, x1: x1, z0: z0, z1: z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
  }

  var lastW = 0, lastH = 0;

  function onResize() {
    var vp = CS.platform.size();
    if (vp.w < 2 || vp.h < 2) return;      // viewport not measurable yet
    var w = vp.w, h = vp.h;
    lastW = w; lastH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // the overview frames the kitchen you own, not the whole map, so the
    // compact kitchen fills the screen instead of sitting in a corner of it
    var kb = kitchenBox();
    CAMS.overview.needW = kb.x1 - kb.x0 + 7;
    CAMS.overview.needD = kb.z1 - kb.z0 + 8;
    for (var k in CAMS) if (CAMS.hasOwnProperty(k)) CAMS[k].dist = fitFor(CAMS[k]);
    fitDist = CAMS.overview.dist;
    renderer.setSize(w, h);
  }

  function setCamMode(m) {
    camMode = m;
    CS.ui.setCamLabel(CAMS[m].name);
  }

  /* Phones get the single fixed view; anything wider gets the three desktop
     angles back. CS.platform.mobile can flip mid-session on a tablet that is
     rotated or a window that is dragged, so keep the two in step. */
  function syncCamModes() {
    var phone = CS.platform.mobile;
    var want = phone ? ['mobile'] : ['close', 'overview', 'behind'];
    if (want.length === CAM_ORDER.length) return;
    CAM_ORDER = want;
    if (CAM_ORDER.indexOf(camMode) < 0) setCamMode(CAM_ORDER[0]);
  }
  function cycleCam() {
    if (CAM_ORDER.length < 2) return;      // phones have one view and keep it
    setCamMode(CAM_ORDER[(CAM_ORDER.indexOf(camMode) + 1) % CAM_ORDER.length]);
  }

  /* -------------------------------------------------------- the chef rig */
  function placePlayer(col, row) {
    var p = CS.tileToWorld(col, row);
    P.x = p.x; P.z = p.z; P.y = 0;
    P.vx = P.vz = P.vy = 0; P.yaw = 0;
    P.grounded = true; P.flaps = MAX_FLAPS;
    P.dashT = 0; P.dashCd = 0; P.squash = 0;
    chef.group.position.set(P.x, 0, P.z);
  }

  /* Collision height of a tile: 0 for open floor, the station's top surface
     for furniture, effectively infinite for walls. */
  function tileH(col, row) {
    if (row < 0 || row >= CS.MAP_H || col < 0 || col >= CS.MAP_W) return 99;
    return world.heights[row][col];
  }

  /* Highest surface the chef could be standing on right now. */
  function groundUnder() {
    var col = Math.floor((P.x - CS.OX) / T);
    var row = Math.floor((P.z - CS.OZ) / T);
    var best = 0;
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        var c = col + dc, r = row + dr;
        var h = tileH(c, r);
        if (h <= 0 || h > 90) continue;       // floor, or a wall you can't stand on
        if (h > P.y + 0.3) continue;          // still below its lip
        var p = CS.tileToWorld(c, r);
        var nx = CS.clamp(P.x, p.x - T / 2, p.x + T / 2);
        var nz = CS.clamp(P.z, p.z - T / 2, p.z + T / 2);
        var ddx = P.x - nx, ddz = P.z - nz;
        if (ddx * ddx + ddz * ddz < PLAYER_R * PLAYER_R) best = Math.max(best, h);
      }
    }
    return best;
  }

  function moveAndCollide(dx, dz) {
    // resolve one axis at a time so sliding along counters feels smooth
    P.x += dx; resolveAxis('x');
    P.z += dz; resolveAxis('z');
  }

  function resolveAxis(axis) {
    var col = Math.floor((P.x - CS.OX) / T);
    var row = Math.floor((P.z - CS.OZ) / T);
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        var c = col + dc, r = row + dr;
        // you only collide with things whose top is above your feet
        if (tileH(c, r) <= P.y + 0.06) continue;
        var p = CS.tileToWorld(c, r);
        var minX = p.x - T / 2, maxX = p.x + T / 2;
        var minZ = p.z - T / 2, maxZ = p.z + T / 2;
        var nx = CS.clamp(P.x, minX, maxX);
        var nz = CS.clamp(P.z, minZ, maxZ);
        var ddx = P.x - nx, ddz = P.z - nz;
        var d2 = ddx * ddx + ddz * ddz;
        if (d2 >= PLAYER_R * PLAYER_R) continue;

        if (d2 > 0.000001) {
          var d = Math.sqrt(d2);
          var push = PLAYER_R - d;
          if (axis === 'x') P.x += (ddx / d) * push;
          else P.z += (ddz / d) * push;
        } else {
          // dead centre inside a tile: shove out the shortest way
          if (axis === 'x') P.x += (P.x < p.x ? -1 : 1) * (T / 2 + PLAYER_R);
          else P.z += (P.z < p.z ? -1 : 1) * (T / 2 + PLAYER_R);
        }
      }
    }
  }

  /* ---------------------------------------------------- station targeting */
  function findTarget() {
    var best = null, bestScore = -1e9;
    var fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    for (var i = 0; i < stations.length; i++) {
      var st = stations[i];
      var dx = st.x - P.x, dz = st.z - P.z;
      var d = Math.sqrt(dx * dx + dz * dz);
      if (d > REACH) continue;
      var dot = d > 0.001 ? (dx / d) * fx + (dz / d) * fz : 1;
      if (dot < -0.1) continue;
      var score = dot * 2.0 - d * 0.55;
      if (score > bestScore) { bestScore = score; best = st; }
    }
    return best;
  }

  /* ------------------------------------------------------- item rendering */
  function setStationItem(st, item) {
    st.item = item;
    while (st.slot.children.length) { CS.dispose(st.slot.children[0]); st.slot.remove(st.slot.children[0]); }
    if (item) {
      var m = CS.models.item(item, { inPan: st.type === 'fryer' });
      m.scale.setScalar(1.5);            // oversized so the food reads from here
      if (st.type === 'fryer') m.position.y = -0.09;
      st.slot.add(m);
    }
  }

  function refreshHeld() {
    if (heldMesh) { chef.parts.hands.remove(heldMesh); CS.dispose(heldMesh); heldMesh = null; }
    if (S.held) {
      heldMesh = CS.models.item(S.held);
      heldMesh.scale.setScalar(1.15);
      heldMesh.position.set(0, 0, 0.14);
      chef.parts.hands.add(heldMesh);
    }
    // he puts the wooden spoon away while his wings are full
    if (chef.parts.spoon) chef.parts.spoon.visible = !S.held;
    CS.ui.setHeld(S.held);
    setInspectItem(S.held);
  }

  /* ------------------------------------------- plate inspector (corner inset)
     A second tiny scene rendered into a scissored viewport, so the player can
     actually see the sandwich they have stacked up. */
  var inspect = { scene: null, cam: null, obj: null, el: null };

  function initInspect() {
    inspect.scene = new THREE.Scene(); inspect.scene.environment = CS.nature.sky;
    inspect.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    inspect.cam.position.set(0, 1.35, 2.75);
    inspect.cam.lookAt(0, 0.52, 0);
    inspect.scene.add(new THREE.AmbientLight(0xffe6c8, 0.95));
    var key = new THREE.DirectionalLight(0xfff2d8, 0.95); key.position.set(2, 4, 3);
    inspect.scene.add(key);
    var rim = new THREE.DirectionalLight(0xffb060, 0.4); rim.position.set(-3, 1.5, -2);
    inspect.scene.add(rim);
    inspect.el = document.getElementById('plateview');
  }

  function setInspectItem(item) {
    if (!inspect.scene) return;
    if (inspect.obj) { inspect.scene.remove(inspect.obj); CS.dispose(inspect.obj); inspect.obj = null; }
    if (!item) { inspect.el.classList.add('hidden'); return; }
    inspect.el.classList.remove('hidden');
    var g = CS.models.item(item);
    var box = new THREE.Box3().setFromObject(g);
    var size = new THREE.Vector3();
    box.getSize(size);
    var maxd = Math.max(size.x, size.y, size.z) || 1;
    var s = 1.2 / maxd;
    g.scale.setScalar(s);
    g.position.y = -box.min.y * s;
    var holder = new THREE.Group();
    holder.add(g);
    inspect.scene.add(holder);
    inspect.obj = holder;
  }

  function renderInspect() {
    if (!inspect.obj || inspect.el.classList.contains('hidden')) return;
    var r = inspect.el.getBoundingClientRect();
    var w = r.width - 8, h = r.height - 8;
    if (w < 12 || h < 12) return;
    var vpH = CS.platform.size().h;
    var x = r.left + 4;
    var y = vpH - r.bottom + 4;
    inspect.cam.aspect = w / h;
    inspect.cam.updateProjectionMatrix();
    renderer.setScissorTest(true);
    renderer.setViewport(x, y, w, h);
    renderer.setScissor(x, y, w, h);
    renderer.render(inspect.scene, inspect.cam);   // clear is scissored to the inset
    renderer.setScissorTest(false);
    var vp = CS.platform.size();
    renderer.setViewport(0, 0, vp.w, vp.h);
  }

  function setHeld(item) { S.held = item; refreshHeld(); }

  /* ---------------------------------------------------------- the till */
  /* `hand` is the helper doing the serving, if it was not the chef -- a
     runner carries plates out of the window too, and their plate is in
     their own arms rather than Biscuit's wings. */
  function serve(plate, hand) {
    var o = CS.orders.findMatch(plate);
    if (!o) {
      CS.audio.error();
      CS.ui.toast('That is not on any ticket!', 'bad');
      return;
    }
    /* The menu price is the menu price -- being quick does not make a
       sandwich cost more. What speed earns you is the tip, and the room to
       serve the next customer before they give up. */
    var took = CS.econ.sale(o);
    var left = o.left / o.limit;
    S.combo = Math.min(CS.COMBO.max, S.combo + CS.COMBO.step);
    S.bestCombo = Math.max(S.bestCombo, S.combo);
    if (!hand) setHeld(null);
    CS.orders.complete(o, true);
    CS.audio.cash();
    var sv = stations.filter(function (s) { return s.type === 'serve'; })[0];
    if (o.boss) CS.bosses.feed(o, plate, sv);     // over the counter and into its mouth
    CS.ui.toast(CS.money(took) + '   ' + (o.boss ? 'COURSE ' + o.course : 'ORDER #' + String(o.id).padStart(2, '0')) +
      ' UP!' + (hand ? '  (' + hand.name + ')' : ''), 'good');

    // every order out of the window is experience for the chef
    var extras = o.sandwich ? o.sandwich.toppings.length + o.sandwich.sauces.length + (o.sandwich.double ? 2 : 0) : 0;
    extras += (o.fries ? 1 : 0) + o.cups.length;
    earnXP(CS.XP.perOrder + extras * CS.XP.perExtra);

    if (sv) CS.fx.burst(sv.x, sv.topY + 0.5, sv.z, 16, { color: 0xffd464, life: 0.8, vy: 2.2 });

    /* ---- the tip ----
       A customer served with time to spare leaves something on the counter.
       Below TIP.minLeft nobody tips, and the chance and the size both climb
       with how much of their patience was still on the clock -- so tipping is
       the reward for a shop that keeps ahead of its queue, not a lottery. */
    var T = CS.TIP;
    if (left > T.minLeft && (CS.tutorial.active() || Math.random() < (left - T.minLeft) / (1 - T.minLeft) * T.chance)) {
      // happy dining rooms and complimentary slushies both sweeten the tip
      var tip = Math.round(o.price * T.share * left * S.combo * (1 + CS.econ.skill('tips')) *
        CS.econ.mod('tips') * CS.perk('tips') * (o.slushie ? CS.SLUSHIE.tip : 1) *
        (PW.fruit.t > 0 ? CS.POWERS.fruit.tips : 1) * 100) / 100;
      if (tip < 0.05) tip = 0.05;
      earnXP(CS.XP.perTip);
      var nCoins = tip >= T.bigTip ? 3 : (tip >= T.bigTip / 2 ? 2 : 1);
      CS.econ.tip(tip);
      if (sv) CS.orders.tipBurst(sv.x, sv.topY, sv.z, nCoins);
      setTimeout(function () {
        CS.ui.toast(CS.money(tip) + '   ' + o.critter.name.toUpperCase() + ' LEFT A TIP', 'tip');
      }, 260);
    }
  }

  function earnXP(n) {
    var ups = CS.econ.gainXP(n);
    if (ups) {
      CS.audio.levelUp();
      CS.fx.burst(P.x, P.y + 1.6, P.z, 22, { color: 0xffe27a, life: 1.0, vy: 2.6 });
      setTimeout(function () {
        CS.ui.toast('LEVEL UP!  Biscuit is level ' + CS.econ.state.chef.level +
          ' -- spend the skill point in the shop', 'tip');
      }, 500);
    }
    CS.ui.setChef(CS.econ.state.chef);
  }

  function onExpire(o) {
    var lost = CS.econ.walkout();
    S.combo = 1;
    if (o.boss) {
      // a cold course: the boss roars, the kitchen shakes, and it is hungrier
      CS.bosses.anger(o);
      CS.ui.toast('Course ' + o.course + ' went cold! -' + CS.money(lost), 'bad');
      return;
    }
    CS.audio.fail();
    CS.ui.toast('Order #' + String(o.id).padStart(2, '0') + ' walked out! -' +
      CS.money(lost), 'bad');
  }

  function puff(st, color, n) {
    CS.fx.burst(st.x, st.topY + 0.3, st.z, n || 6, { color: color, life: 0.55, vy: 1.4, size: 0.09 });
  }

  /* ------------------------------------------------------------- fryers */
  function updateFryers(dt) {
    for (var i = 0; i < stations.length; i++) {
      var st = stations[i];
      if (st.type !== 'fryer') continue;

      var cooking = !!st.cook;
      if (st.glow) {
        var want = cooking ? (st.cook.stage === 'burnt' ? 0.55 : 0.30 + Math.sin(performance.now() / 160) * 0.10) : 0.0;
        st.glow.material.opacity += (want - st.glow.material.opacity) * Math.min(1, dt * 6);
        st.glow.material.color.copy(CS.linear(cooking && st.cook.stage === 'burnt' ? 0x3a2a1e : 0xff9a2e));
      }
      if (st.coals) {
        // coals breathe gently, and flare up while the pan is working
        var heat = 0.72 + Math.sin(performance.now() / 220 + st.col) * 0.12 + (cooking ? 0.28 : 0);
        st.coals.material.color.setRGB(Math.min(1, heat), Math.min(1, heat * 0.42), heat * 0.09);
      }
      if (!cooking) { if (st.bar) st.bar.visible = false; continue; }

      var c = st.cook, d = c.def;
      // under the golden fruit it all cooks faster, and nothing burns
      var gold = PW.fruit.t > 0;
      c.t += !gold ? dt : c.stage === 'cooking' ? dt * CS.POWERS.fruit.cook : 0;

      // the pan sits proud of the wall, and its slot follows it out
      var px = st.slot.position.x, pz = st.slot.position.z;
      if (c.stage === 'cooking') {
        if (c.t >= d.cook) {
          c.stage = 'done';
          setStationItem(st, { k: d.done, hotAt: clock.elapsedTime });
          CS.audio.ding();
          CS.fx.burst(px, st.topY + 0.4, pz, 12, { color: 0xfff0b0, life: 0.7, vy: 1.8 });
          for (var b = 0; b < 5; b++) {
            CS.steam.puff(px + (Math.random() - 0.5) * 0.8, st.topY + 0.3, pz + (Math.random() - 0.5) * 0.8,
              { size: 0.42, life: 1.4, rise: 1.6, opacity: 0.7 });
          }
        } else {
          // sizzle: oil spatter low down, and a steady column of steam that
          // thickens as the basket gets closer to done
          if (Math.random() < dt * 10) {
            CS.fx.spawn(px + (Math.random() - 0.5) * 1.1, st.topY + 0.05, pz + (Math.random() - 0.5) * 1.1,
              { color: 0xffe08a, life: 0.4, vy: 1.1, size: 0.06, g: -3.0 });
          }
          if (Math.random() < dt * (6 + 8 * (c.t / d.cook))) {
            CS.steam.puff(px + (Math.random() - 0.5) * 0.9, st.topY + 0.15, pz + (Math.random() - 0.5) * 0.9,
              { size: 0.42, life: 1.8, rise: 1.0, opacity: 0.85 });
          }
        }
      } else if (c.stage === 'done') {
        // nothing burns while the tutorial is still explaining it
        if (CS.tutorial.active()) c.t = Math.min(c.t, d.cook + d.grace * 0.4);
        if (c.t >= d.cook + d.grace) {
          c.stage = 'burnt';
          setStationItem(st, { k: d.burnt });
          CS.econ.ledger.burnt++;
          CS.audio.burn();
          CS.ui.toast('Something is burning!', 'bad');
        } else if (Math.random() < dt * 7) {
          // still steaming, and it starts to go grey as the grace runs out
          var over = (c.t - d.cook) / d.grace;
          var grey = Math.round(255 - over * 90);
          CS.steam.puff(px + (Math.random() - 0.5) * 0.8, st.topY + 0.3, pz + (Math.random() - 0.5) * 0.8,
            { size: 0.44, life: 1.7, rise: 1.1, opacity: 0.8 + over * 0.15,
              color: (grey << 16) | (grey << 8) | grey });
        }
      } else if (Math.random() < dt * 8) {
        CS.steam.puff(px + (Math.random() - 0.5) * 0.8, st.topY + 0.35, pz + (Math.random() - 0.5) * 0.8,
          { color: 0x3c3548, size: 0.38, life: 2.0, rise: 1.4, opacity: 0.7, grow: 2.6 });
      }

      // floating progress bar. It lives in the kitchen's own root group, not
      // the scene: the kitchen is torn down and rebuilt between days, and a
      // bar hung on the scene outlived its fryer and floated there for good.
      if (!st.bar) {
        st.bar = CS.models.bar(1.1);
        st.bar.position.set(st.x, st.topY + 1.5, st.z);
        world.root.add(st.bar);
      }
      st.bar.visible = true;
      st.bar.quaternion.copy(camera.quaternion);
      if (c.stage === 'cooking') st.bar.userData.set(c.t / d.cook, 0x6fbf3a);
      else if (c.stage === 'done') st.bar.userData.set(1 - (c.t - d.cook) / d.grace, 0xf0a63c);
      else st.bar.userData.set(1, 0xc0392b);
    }
  }

  /* --------------------------------------------------------------- steam
     Anything fresh out of the oil steams for a while afterwards, wherever it
     ends up: on a counter, on a plate, in the chef's wings or a hand's arms.
     The plume thins out as it cools. */
  var HOT_FOR = 14;
  var steamAt = new THREE.Vector3();

  function steamFrom(item, x, y, z, dt) {
    if (!item || !item.hotAt) return;
    var age = clock.elapsedTime - item.hotAt;
    if (age < 0 || age > HOT_FOR) return;
    var k = 1 - age / HOT_FOR;
    if (Math.random() < dt * (1.0 + 4.0 * k)) {
      CS.steam.puff(x + (Math.random() - 0.5) * 0.35, y, z + (Math.random() - 0.5) * 0.35,
        { size: 0.26 + 0.12 * k, life: 1.6, rise: 0.75, opacity: 0.45 + 0.4 * k, grow: 1.8 });
    }
  }

  function updateSteam(dt) {
    for (var i = 0; i < stations.length; i++) {
      var st = stations[i];
      if (!st.item || st.type === 'fryer') continue;
      steamFrom(st.item, st.slot.position.x, st.topY + 0.45, st.slot.position.z, dt);
    }
    if (S.held && heldMesh) {
      heldMesh.getWorldPosition(steamAt);
      steamFrom(S.held, steamAt.x, steamAt.y + 0.35, steamAt.z, dt);
    }
    CS.staff.carried(function (item, mesh) {
      mesh.getWorldPosition(steamAt);
      steamFrom(item, steamAt.x, steamAt.y + 0.3, steamAt.z, dt);
    });
  }

  /* --------------------------------------------------------- chef rig
     One place that poses every moving part, blending between standing,
     walking, sprinting, airborne and flapping. */
  function animateChef(dt, speed) {
    var pt = chef.parts;
    var t = clock.elapsedTime;
    var run = CS.clamp(speed / SPEED, 0, 1);
    var dashing = P.dashT > 0;
    var air = !P.grounded;

    P.squash += (0 - P.squash) * Math.min(1, dt * 9);
    P.flapT = Math.max(0, P.flapT - dt);
    if (P.flapT > 0) P.flapPhase += dt * 26;

    // body position: walk bob on the ground, real height in the air
    var bob = air ? 0 : Math.abs(Math.sin(P.walk * 2)) * 0.05;
    chef.group.position.set(P.x, P.y + bob, P.z);
    chef.group.rotation.y = P.yaw;
    chef.group.rotation.z = P.bank;

    // squash on landing, stretch on the way up
    var stretch = air ? CS.clamp(P.vy * 0.018, -0.10, 0.12) : 0;
    var sy = 1 - P.squash + stretch;
    var sxz = 1 + P.squash * 0.55 - stretch * 0.5;
    var base = 1.25;
    chef.group.scale.set(base * sxz, base * sy, base * sxz);

    // shadow sits on the ground and fades with altitude
    var gy = groundUnder();
    chefShadow.position.set(P.x, gy + 0.03, P.z);
    var lift = CS.clamp((P.y - gy) / 2.2, 0, 1);
    chefShadow.material.opacity = 0.9 - lift * 0.65;
    chefShadow.scale.setScalar(1.5 * (1 - lift * 0.35));

    // lean into the run, harder while dashing
    var leanWant = -run * 0.16 - (dashing ? 0.30 : 0) + (air ? 0.10 : 0);
    P.lean += (leanWant - P.lean) * Math.min(1, dt * 10);
    pt.body.rotation.x = P.lean;
    pt.body.rotation.z = air ? 0 : Math.sin(P.walk * 2) * 0.045;

    // legs: swing when walking, tuck when airborne
    var sw = Math.sin(P.walk * 2) * run;
    if (air) {
      var tuck = -0.75 - (P.vy > 0 ? 0.35 : 0);
      pt.legL.rotation.x += (tuck - pt.legL.rotation.x) * Math.min(1, dt * 12);
      pt.legR.rotation.x += (tuck * 0.7 - pt.legR.rotation.x) * Math.min(1, dt * 12);
    } else {
      pt.legL.rotation.x = sw * (dashing ? 1.3 : 0.95);
      pt.legR.rotation.x = -sw * (dashing ? 1.3 : 0.95);
    }

    // wings: flapping, swept back in a dash, otherwise counter-swinging
    var carry = S.held ? 0.75 : 0;
    if (P.flapT > 0) {
      var f = Math.sin(P.flapPhase);
      pt.wingL.rotation.z = 0.35 + f * 1.15;
      pt.wingR.rotation.z = -0.35 - f * 1.15;
      pt.wingL.rotation.x = -0.25; pt.wingR.rotation.x = -0.25;
    } else if (air) {
      var spread = 0.55 + Math.sin(t * 9) * 0.10;     // gliding, held out
      pt.wingL.rotation.z += (spread - pt.wingL.rotation.z) * Math.min(1, dt * 10);
      pt.wingR.rotation.z += (-spread - pt.wingR.rotation.z) * Math.min(1, dt * 10);
      pt.wingL.rotation.x += (-0.15 - pt.wingL.rotation.x) * Math.min(1, dt * 10);
      pt.wingR.rotation.x += (-0.15 - pt.wingR.rotation.x) * Math.min(1, dt * 10);
    } else if (dashing) {
      pt.wingL.rotation.z += (-0.25 - pt.wingL.rotation.z) * Math.min(1, dt * 14);
      pt.wingR.rotation.z += (0.25 - pt.wingR.rotation.z) * Math.min(1, dt * 14);
      pt.wingL.rotation.x = -1.15; pt.wingR.rotation.x = -1.15;
    } else {
      pt.wingL.rotation.z += (0.06 - pt.wingL.rotation.z) * Math.min(1, dt * 10);
      pt.wingR.rotation.z += (-0.06 - pt.wingR.rotation.z) * Math.min(1, dt * 10);
      pt.wingL.rotation.x = -sw * 0.55 - carry;
      pt.wingR.rotation.x = sw * 0.55 - carry;
    }

    // head: bob with the stride, plus a slow idle sway when standing still
    var idle = 1 - run;
    pt.head.rotation.x = Math.sin(P.walk * 4) * 0.06 * run + Math.sin(t * 1.7) * 0.035 * idle - P.lean * 0.8;
    pt.head.rotation.y = Math.sin(t * 0.9) * 0.16 * idle;
    pt.head.position.y = (pt.headY || 0.60) + Math.sin(t * 2.3) * 0.012 * idle;

    // tail counter-sways, and lifts in the air
    pt.tail.rotation.x = (air ? -0.35 : 0) + Math.sin(P.walk * 2 + 0.6) * 0.14 * run;
    pt.tail.rotation.y = Math.sin(t * 1.3) * 0.12 * idle;

    // blink
    P.blinkT -= dt;
    if (P.blinkT <= 0) { P.blinkT = 2.4 + Math.random() * 3.2; P.blink = 0.16; }
    P.blink = Math.max(0, P.blink - dt);
    pt.eyes.scale.y = P.blink > 0 ? 0.15 : 1;

    // beak opens a crack while sprinting (out of breath)
    pt.jaw.rotation.x = 0.10 + run * 0.28 + (dashing ? 0.25 : 0);

    // the toque wobbles a beat behind the head
    pt.hat.rotation.z = -P.bank * 0.5 + Math.sin(P.walk * 2 - 0.7) * 0.05 * run;
    pt.hat.rotation.x = -P.lean * 0.35;

    if (heldMesh) {
      heldMesh.rotation.y += dt * 0.6;
      heldMesh.position.y = Math.sin(t * 3.1) * 0.015;
    }
  }

  function tryJump() {
    if (P.grounded) {
      P.vy = JUMP_V;
      P.grounded = false;
      P.flaps = MAX_FLAPS;
      P.squash = -0.10;
      CS.audio.jump();
      CS.fx.burst(P.x, P.y + 0.05, P.z, 5,
        { color: 0xd8c39a, life: 0.35, vy: 1.2, size: 0.08, g: -2 });
    } else if (P.flaps > 0) {
      P.flaps--;
      P.vy = FLAP_V;
      P.flapT = 0.42;
      P.flapPhase = 0;
      CS.audio.flap();
      // shed a couple of feathers
      for (var i = 0; i < 4; i++) {
        CS.fx.spawn(P.x + (Math.random() - 0.5) * 0.7, P.y + 0.5, P.z + (Math.random() - 0.5) * 0.7,
          { color: 0xfaf8f1, life: 1.0, vy: 0.4, size: 0.08, g: -0.8 });
      }
    }
  }

  /* Feather Frenzy: a burst of speed, and for as long as it lasts the queue
     forgets to be impatient. Long recharge, so it is for the moment the rail
     fills up rather than for every ticket. */
  function tryFrenzy() {
    var len = frenzyLength();
    if (!len) { CS.ui.toast('Learn Feather Frenzy in the shop first', 'info'); CS.audio.error(); return; }
    if (FR.t > 0 || FR.cd > 0) { CS.audio.error(); return; }
    FR.t = len;
    FR.cd = CS.FRENZY.cooldown * CS.econ.mod('frenzyCool');
    CS.audio.spell();
    CS.ui.toast('FEATHER FRENZY!', 'tip');
    for (var i = 0; i < 14; i++) {
      CS.fx.spawn(P.x + (Math.random() - 0.5) * 1.2, P.y + 0.4 + Math.random() * 0.8, P.z + (Math.random() - 0.5) * 1.2,
        { color: i % 2 ? 0xffe27a : 0xfaf8f1, life: 1.1, vy: 1.6, size: 0.1, g: -1.0 });
    }
  }

  /* The golden fruit and the never-melt cherry. */
  function tryPower(id) {
    var D = CS.POWERS[id], p = PW[id], len = powerLength(id);
    if (!len) { CS.ui.toast('Feed ' + D.from + ' to win this power', 'info'); CS.audio.error(); return; }
    if (p.t > 0 || p.cd > 0) { CS.audio.error(); return; }
    p.t = len; p.cd = D.cooldown;
    CS.audio[id === 'fruit' ? 'bite' : 'freeze']();
    CS.ui.toast(D.on, 'tip');
    CS.fx.burst(P.x, P.y + 1.4, P.z, 26, { color: D.spark, life: 1.0, vy: 2.6 });
  }
  function updatePowers(dt) {
    for (var id in PW) {
      var p = PW[id], D = CS.POWERS[id], len = powerLength(id);
      if (p.t > 0) {
        p.t -= dt;
        if (Math.random() < dt * 16) {
          // gold dust off the fryers, or snow over the counter where the queue stands
          var at = null;
          if (id === 'fruit') { var f = stations.filter(function (s) { return s.type === 'fryer'; }); at = f.length ? CS.pick(f) : null; }
          else at = stations.filter(function (s) { return s.type === 'serve'; })[0];
          if (at) CS.fx.spawn(at.x + (Math.random() - 0.5) * (id === 'fruit' ? 1.3 : 6), at.topY + (id === 'fruit' ? 0.4 : 1.6), at.z + (Math.random() - 0.5) * 1.2,
            { color: D.spark, life: 1.0, vy: id === 'fruit' ? 1.3 : -0.3, size: 0.09, g: -0.5 });
        }
        if (p.t <= 0) CS.ui.toast(D.off, 'info');
      } else if (p.cd > 0) p.cd -= dt;
      CS.ui.setPower(id, len > 0, p.t > 0 ? p.t / len : 1 - p.cd / D.cooldown, p.t > 0);
    }
    CS.ui.setGlow(PW.fruit.t > 0, PW.freeze.t > 0);
  }

  /* -------------------------------------------------------- collisions
     Biscuit and his helpers are solid to each other. Every overlapping pair is
     pushed apart, half each, plus a little sideways slip so two of them
     meeting head-on in a one-tile aisle step round each other instead of
     wedging. Helpers are kept off solid tiles; the chef's own tile collision
     runs straight after. While he is up in the air he sails over them. */
  function solidAt(x, z) {
    return CS.isSolid(Math.floor((x - CS.OX) / T), Math.floor((z - CS.OZ) / T));
  }

  function nudgeHand(h, dx, dz) {
    var l = Math.hypot(dx, dz);
    if (l < 1e-6) return;
    var ex = dx / l * HAND_R * 0.75, ez = dz / l * HAND_R * 0.75;
    if (!solidAt(h.x + dx + ex, h.z + dz + ez)) { h.x += dx; h.z += dz; return; }
    if (!solidAt(h.x + dx + ex, h.z)) h.x += dx;
    else if (!solidAt(h.x, h.z + dz + ez)) h.z += dz;
  }

  function separateCharacters() {
    var hs = CS.staff.hands, bodies = [], i, j;
    for (i = 0; i < hs.length; i++) bodies.push({ h: hs[i], r: HAND_R });
    if (P.y < 0.7) bodies.push({ h: null, r: PLAYER_R });
    var chefMoved = false;
    for (i = 0; i < bodies.length; i++) {
      for (j = i + 1; j < bodies.length; j++) {
        var a = bodies[i], b = bodies[j];
        var ax = a.h ? a.h.x : P.x, az = a.h ? a.h.z : P.z;
        var bx = b.h ? b.h.x : P.x, bz = b.h ? b.h.z : P.z;
        var dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz), min = a.r + b.r;
        if (d >= min) continue;
        if (d < 1e-4) { dx = 1; dz = 0; d = 1; }
        var nx = dx / d, nz = dz / d, over = min - d;
        var px = nx * over * 0.5 - nz * over * 0.25;
        var pz = nz * over * 0.5 + nx * over * 0.25;
        if (a.h) nudgeHand(a.h, -px, -pz); else { P.x -= px; P.z -= pz; chefMoved = true; }
        if (b.h) nudgeHand(b.h, px, pz); else { P.x += px; P.z += pz; chefMoved = true; }
      }
    }
    if (chefMoved) { resolveAxis('x'); resolveAxis('z'); }
    for (i = 0; i < hs.length; i++) {
      hs[i].group.position.x = hs[i].x;
      hs[i].group.position.z = hs[i].z;
    }
  }

  function tryDash() {
    if (P.dashCd > 0 || P.dashT > 0) return;
    var dx = Math.sin(P.yaw), dz = Math.cos(P.yaw);
    var sp = Math.hypot(P.vx, P.vz);
    if (sp > 0.5) { dx = P.vx / sp; dz = P.vz / sp; }   // dash where you are going
    P.dashX = dx; P.dashZ = dz;
    P.dashT = DASH_TIME;
    P.dashCd = DASH_CD;
    CS.audio.dash();
    CS.fx.burst(P.x - dx * 0.3, P.y + 0.3, P.z - dz * 0.3, 8,
      { color: 0xe8dcc0, life: 0.4, vy: 0.9, size: 0.1, g: -1.5 });
  }

  /* Compact status of every fryer for the HUD strip. */
  function fryerRows() {
    var rows = [];
    for (var i = 0; i < stations.length; i++) {
      var st = stations[i];
      if (st.type !== 'fryer') continue;
      if (!st.cook) {
        rows.push({ label: CS.WORDS.fryer + ' ' + (rows.length + 1), t: 0, color: '#6fbf3a', empty: true });
        continue;
      }
      var c = st.cook, d = c.def;
      var name = d.label;
      if (c.stage === 'cooking') rows.push({ label: name, t: c.t / d.cook, color: '#6fbf3a' });
      else if (c.stage === 'done') rows.push({ label: name + ' READY', t: 1 - (c.t - d.cook) / d.grace, color: '#f0a63c' });
      else rows.push({ label: 'BURNT', t: 1, color: '#c0392b' });
    }
    return rows;
  }

  /* -------------------------------------------------------------- input */
  function bindInput() {
    window.addEventListener('keydown', function (e) {
      var k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].indexOf(k) >= 0) e.preventDefault();
      if (keys[k]) return;    // ignore auto-repeat; jump and dash are on press
      keys[k] = true;

      if (k === 'escape') {
        if (S.phase === 'play') pause();
        else if (S.phase === 'pause') resume();
      }
      if (k === 'm') toggleMute();
      if (k === ' ' || k === 'enter') {
        // a focused button already answers to these by itself
        var onButton = document.activeElement && document.activeElement.tagName === 'BUTTON';
        if (!onButton && S.phase === 'story') { CS.story.next(); return; }
      }
      if (S.phase === 'map') {
        var does = { ' ': 'jump', shift: 'dash', e: 'use', f: 'use', enter: 'use', q: 'cam', tab: 'map', escape: 'back' }[k];
        if (does) { e.preventDefault(); CS.worldmap.press(does); return; }
      }
      if (k === 'p') setPixelStep(pixelStep % 3 + 1);
      if (k === 'c') cycleCam();
      if (S.phase === 'play') {
        if (k === 'enter' && CS.tutorial.next()) return;
        if (k === 'e' || k === 'f' || k === 'enter') interact();
        if (k === ' ') tryJump();
        if (k === 'shift') tryDash();
        if (k === 'q') tryFrenzy();
        if (k === 'r') tryPower('fruit');
        if (k === 't') tryPower('freeze');
      }
    });
    window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', function () { keys = {}; });

    // Click-to-use is a mouse convenience; on touch the USE button owns it and
    // stray taps must not fire interactions.
    renderer.domElement.addEventListener('pointerdown', function (e) {
      if (S.phase !== 'play' || CS.platform.coarse || e.pointerType === 'touch') return;
      var r = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      pendingClick = true;
    });

    /* Dragging the kitchen about: one finger clear of the stick, or the
       right mouse button (the left one works the stations). */
    var cv = renderer.domElement;
    cv.addEventListener('pointerdown', function (e) {
      if (S.phase !== 'play' || V.drag || (e.pointerType !== 'touch' && e.button === 0)) return;
      V.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    });
    cv.addEventListener('pointermove', function (e) {
      var d = V.drag;
      if (!d || d.id !== e.pointerId || S.phase !== 'play') return;
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY; d.far += Math.abs(dx) + Math.abs(dy);
      if (d.far > 7) slideView(dx, dy);
    });
    ['pointerup', 'pointercancel'].forEach(function (evt) {
      cv.addEventListener(evt, function (e) { if (V.drag && V.drag.id === e.pointerId) V.drag = null; });
    });
    cv.addEventListener('wheel', function (e) {
      if (S.phase !== 'play') return;
      zoomView(e.deltaY > 0 ? 1.1 : 0.91);
      e.preventDefault();
    }, { passive: false });

    CS.worldmap.attach(renderer.domElement);        // dragging looks around out on the map

    document.getElementById('btnMute').onclick = toggleMute;
    document.getElementById('btnCam').onclick = cycleCam;
    document.getElementById('btnPix').onclick = function () { setPixelStep(pixelStep % 3 + 1); };
    document.getElementById('btnHelp').onclick = function () {
      if (S.phase === 'play') pause(); else if (S.phase === 'pause') resume();
    };
    window.addEventListener('resize', onResize);
  }

  function toggleMute() {
    CS.audio.setMuted(!CS.audio.isMuted());
    CS.ui.setMuteLabel(CS.audio.isMuted());
  }

  /* The kitchen's meshes are merged by material at build time, so a click
     cannot be traced back to a station through the mesh it hit. Instead the
     ray is met with the plane of the worktops (y = 1) and the click goes to
     whichever station is nearest that point. */
  var pickPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
  var pickAt = new THREE.Vector3();

  function handleClick() {
    pendingClick = null;
    raycaster.setFromCamera(mouse, camera);
    if (!raycaster.ray.intersectPlane(pickPlane, pickAt)) return;
    var best = null, bestD = T * 0.75;
    for (var i = 0; i < stations.length; i++) {
      var s = stations[i];
      var dd = Math.hypot(s.x - pickAt.x, s.z - pickAt.z);
      if (dd < bestD) { bestD = dd; best = s; }
    }
    if (best) {
      var st = best;
      var d = Math.hypot(st.x - P.x, st.z - P.z);
      if (d > REACH + 0.4) { CS.ui.toast('Too far away', 'info'); return; }
      var res = CS.resolve(st, S.held);
      if (res.ok) res.run(); else if (res.text) CS.ui.toast(res.text, 'info');
      return;
    }
  }

  function interact() {
    if (!S.target) return;
    var res = CS.resolve(S.target, S.held);
    if (res.ok) res.run();
    else { CS.audio.error(); if (res.text) CS.ui.toast(res.text, 'info'); }
  }

  /* --------------------------------------------------------- game states */
  function reset() {
    S.level = S.level || CS.levelFor(S.n);
    S.time = S.level.seconds;
    CS.orders.reset(S.level);      // first: the island's perks are read off the level
    applySkills();
    FR.t = 0; FR.cd = 0;
    for (var pw in PW) PW[pw].t = PW[pw].cd = 0;
    S.lastCall = false;
    CS.ui.setChef(CS.econ.state.chef);
    S.combo = 1; S.bestCombo = 1;
    S.target = null;
    setHeld(null);
    stations.forEach(function (st) {
      if (st.item) setStationItem(st, null);
      st.cook = null;
      if (st.bar) st.bar.visible = false;
    });
    CS.econ.open(S.level);
    S.victoryT = 0;
    CS.bosses.unstone();
    CS.staff.spawn();
    CS.ui.clearTickets();
    CS.fx.clear();
    CS.steam.clear();
    placePlayer(CS.SPAWN.col, CS.SPAWN.row);
    V.x = V.z = 0; V.drag = null;
  }

  /* Tear the shop down and put it back up from the current CS.MAP. Called
     after the editor, or after a wing has been bought: both move walls, and
     everything downstream (collision heights, the station list, where the
     staff think the fryers are) is derived from the build. */
  function rebuildKitchen() {
    world = CS.world.rebuild(scene, world, { lowSpec: CS.platform.mobile });
    stations = world.stations;
    stations.forEach(function (st) { st.group.userData.station = st; });
    CS.grounds.sync();          // a wing you just bought clears its garden
    CS.pace.stale();
    S.target = null;
    CS.staff.clear();
    CS.bosses.clear();
    placePlayer(CS.SPAWN.col, CS.SPAWN.row);
    onResize();                 // a renovated kitchen is a different size to frame
  }

  /* Move the shop to island `i`: the sky, the sea, the grounds and the
     stonework all belong to it, so they are put back up from scratch. */
  function moveTo(i) {
    if (CS.here().index === i) return;
    CS.setHere(i);
    CS.audio.setWorld(i);
    CS.grounds.build(scene);
    rebuildKitchen();
  }

  /* ----------------------------------------------------- the campaign
     Biscuit walks the map, and stops on a plate to cook there. Serve somebody
     and the next plate opens; feed the boss at the end of an island and the
     clouds lift off the one after. Any plate already open can be cooked again
     as often as you like, and the money from it is just as good. */
  function openMap() {
    if (!CS.worldmap.ready()) {          // the first look at it takes a moment to draw up
      S.phase = 'story';
      CS.ui.hideScreen();
      CS.ui.showLoading('UNROLLING THE MAP');
      CS.worldmap.warm(openMap);
      return;
    }
    curtain('UNROLLING THE MAP', showMap);
  }
  function showMap() {
    S.phase = 'map';
    CS.pace.stale();
    CS.tutorial.stop();
    CS.touch.release();
    CS.bosses.clear();
    CS.bosses.showcase(false);
    CS.staff.clear();
    CS.ui.hideScreen();
    CS.ui.setHudVisible(false);
    highlight.visible = false;
    CS.audio.setWorld(CS.worldIndexOf(CS.econ.state.at));
    CS.audio.startMusic('calm');
    CS.worldmap.show({
      cook: function (n) {
        leaveMap(); CS.econ.save();
        curtain('SETTING UP THE KITCHEN', function () { moveTo(CS.worldIndexOf(n)); rebuildKitchen(); showIntro(n); });
      },
      shop: function () { leaveMap(); moveTo(CS.worldIndexOf(CS.econ.state.at)); openShop(); },
      menu: function () { leaveMap(); CS.econ.save(); quitRun(); },
      arrive: function (i) { leaveMap(); tell('arrive', i, openMap); },
      // the story so far, from wherever Biscuit is standing
      story: function (i) {
        leaveMap();
        tell(i ? 'arrive' : 'prologue', i, function () {
          if (CS.econ.done(CS.WORLDS[i].last)) tell('meet', i, function () { tell('clue', i, i === 11 ? function () { tell('finale', i, openMap); } : openMap); });
          else openMap();
        });
      }
    });
  }
  function leaveMap() { CS.worldmap.hide(); S.phase = 'story'; }

  /* Do something slow behind the loading screen: put it up, let it be seen,
     do the work, get the graphics card ready for whatever is on stage now, and
     lift it once the first frame of the result is drawn. Nothing is drawn in
     the meantime, or the page would stop dead waiting for the card. */
  var veiled = false;
  function curtain(label, work) {
    CS.touch.release();
    veiled = true;
    CS.ui.showLoading(label);
    nextPaint(function () {
      try { work(); } catch (err) { veiled = false; CS.ui.hideLoading(); throw err; }
      var map = S.phase === 'map';
      if (S.phase === 'story') { lift(); return; }        // the films look after themselves
      CS.pace.warm(renderer, map ? CS.worldmap.scene() : scene, map ? CS.worldmap.camera() : camera, lift);
    });
  }
  function lift() {
    veiled = false;
    nextPaint(function () { if (!veiled && !CS.story.loading()) CS.ui.hideLoading(); });
  }
  /* After the browser has had a chance to paint. A hidden tab never gets an
     animation frame, so do not wait on one for ever. */
  function nextPaint(fn) {
    var done = false;
    function once() { if (done) return; done = true; fn(); }
    requestAnimationFrame(function () { setTimeout(once, 0); });
    setTimeout(once, 120);
  }

  /* Play one of the story's scenes, then carry on with `next`. */
  function tell(what, i, next) {
    var w = CS.WORLDS[i], lines = what === 'prologue' ? CS.PROLOGUE : what === 'finale' ? CS.FINALE : w[what];
    S.phase = 'story';
    CS.audio.startMusic('calm');
    CS.story.play(lines, {
      world: w.id, boss: w.boss.look,
      title: what === 'prologue' ? 'Once upon a lunchtime' : what === 'finale' ? 'Happily ever after' : w.name,
      end: what === 'prologue' ? 'TO THE RESCUE! &#9656;' : what === 'meet' ? 'TO THE FEAST! &#9656;' : 'ONWARD &#9656;'
    }, next);
  }

  /* From the front page: the story first, if this shop has not heard it. */
  function begin() {
    if (CS.econ.state.seen.indexOf('p') >= 0) { openMap(); return; }
    tell('prologue', 0, function () {
      CS.econ.state.seen.push('p');
      CS.econ.save();
      openMap();
    });
  }
  function freshStart() {
    CS.econ.reset();
    moveTo(0);
    rebuildKitchen();
    begin();
  }

  function showIntro(n) {
    S.n = n;
    S.level = CS.levelFor(n);
    // the first time Biscuit reaches a boss, their tale comes first
    var w = S.level.world, seen = CS.econ.state.seen;
    if (S.level.boss && seen.indexOf('m' + w.index) < 0 && w.meet && w.meet.length) {
      tell('meet', w.index, function () { seen.push('m' + w.index); CS.econ.save(); curtain('SOMEBODY IS HUNGRY', function () { showIntro(n); }); });
      return;
    }
    S.phase = 'intro';
    CS.ui.setLevel(S.level);
    if (S.level.boss) {
      // the boss arrives while you read its card: the camera swings round
      // to watch it land, and the drums come in
      CS.bosses.spawn(S.level.boss);
      CS.bosses.showcase(true);
      CS.audio.startMusic('boss');
      CS.ui.showBossIntro(S.level, function () { startDay(); }, openMap);
      return;
    }
    CS.audio.startMusic('calm');       // the tune carries on under the card
    CS.ui.showLevelIntro(S.level, function () { startDay(); }, openMap,
      n === 1 && CS.econ.done(1) ? function () { CS.tutorial.replay(); startDay(); } : null);
  }

  function startDay() {
    reset();
    S.phase = 'play';
    CS.ui.hideScreen();
    CS.ui.setHudVisible(true);
    CS.ui.setLevel(S.level);
    CS.audio.resume();
    var boss = S.level.boss;
    CS.bosses.showcase(false);
    if (boss && !CS.bosses.active()) CS.bosses.spawn(boss);     // a retry from the shop
    CS.audio.startMusic(boss ? 'boss' : 'shift');
    if (CS.tutorial.begin(S.level)) return;
    CS.ui.toast(boss ? 'FEED ' + boss.fullName.toUpperCase() + '!  ' + boss.courses + ' COURSES'
      : S.level.code + ' -- ' + S.level.name, 'good');
  }

  function pause() {
    S.phase = 'pause';
    CS.touch.release();
    CS.ui.showPause(resume, quitRun);
  }
  function resume() { S.phase = 'play'; CS.ui.hideScreen(); }

  function endDay() {
    S.phase = 'over';
    CS.tutorial.stop();
    CS.touch.release();
    CS.audio.stopMusic();
    CS.staff.clear();

    /* Anything still in your wings, or sitting out on a counter when the
       shutters come down, was bought and not sold. */
    if (S.held) { CS.econ.waste(S.held); setHeld(null); }
    stations.forEach(function (st) {
      if (st.item) { CS.econ.waste(st.item); setStationItem(st, null); }
      st.cook = null;
      if (st.bar) st.bar.visible = false;
    });
    FR.t = 0; CS.orders.frozen = false;
    for (var pw in PW) PW[pw].t = 0;
    CS.ui.setGlow(false, false);

    // a day that paid its way is worth a chunk of experience on top
    if (CS.econ.takings() >= CS.econ.ledger.rent + CS.econ.wages()) earnXP(CS.XP.perDay);

    var boss = S.level.boss;
    if (boss) {
      CS.bosses.unstone();
      var won = CS.bosses.full(), trophy = null, gift = null;
      var ate = CS.bosses.fed(), need = CS.bosses.need();
      if (won) { var got = CS.econ.beatBoss(boss); trophy = got.trophy; gift = got.gift; earnXP(boss.xp); }
      var BL = CS.econ.settle();
      CS.audio.startMusic('calm');
      CS.audio[won ? 'victory' : 'over']();
      // the boss stays in the dining room behind the card: delighted, or sulking
      CS.bosses.showcase(true);
      if (!won) CS.bosses.sulk();
      var i = S.level.world.index, first = won && !CS.econ.done(S.n);
      // three stars for a feast with nothing sent back cold, two for a slip or two
      if (won) CS.econ.finish(S.n, BL.missed === 0 ? 3 : BL.missed <= 2 ? 2 : 1);
      CS.ui.showBossResult(S.level, BL, { won: won, trophy: trophy, gift: gift, ate: ate, need: need, first: first },
        function () {
          if (!first) { openMap(); return; }
          tell('clue', i, function () {
            if (i < CS.WORLDS.length - 1) { openMap(); return; }
            CS.econ.state.rescued = true;
            CS.econ.save();
            CS.audio.victory();
            tell('finale', i, openMap);
          });
        }, again, openShop);
      return;
    }

    var L = CS.econ.settle();
    var opened = L.served > 0 && CS.econ.finish(S.n, CS.econ.stars(L));
    CS.audio[L.passed ? 'victory' : 'over']();
    CS.ui.showLevelResult(S.level, L, opened, openMap, again, openShop);
    CS.tutorial.afterShift();
  }
  function again() { rebuildKitchen(); showIntro(S.n); }

  /* ------------------------------------------------------------ the shop
     Everything between shifts happens here: spend the profit, then walk back
     out onto the map. The editor hands control straight back. */
  function openShop() {
    S.phase = 'shop';
    // back in the shop the town theme plays on, gently; the first tap on
    // START is also what lets the browser make sound at all
    CS.audio.startMusic('calm');
    rebuildKitchen();
    CS.shop.show(
      openMap,
      function () {
        S.phase = 'editor';
        CS.editor.open(function () {
          rebuildKitchen();
          openShop();
        });
      });
    CS.tutorial.shop();
  }

  function quitRun() {
    S.phase = 'over';
    CS.tutorial.stop();
    CS.audio.startMusic('calm');
    CS.staff.clear();
    CS.bosses.clear();
    CS.ui.showQuit(openMap, freshStart);
  }

  /* ----------------------------------------------------------- the loop */
  function update(dt) {
    if (S.phase === 'play') {
      // movement
      var ix = 0, iz = 0;
      if (keys['a'] || keys['arrowleft']) ix -= 1;
      if (keys['d'] || keys['arrowright']) ix += 1;
      if (keys['w'] || keys['arrowup']) iz -= 1;
      if (keys['s'] || keys['arrowdown']) iz += 1;
      // the thumbstick is analogue, so its magnitude carries through as speed
      if (ix === 0 && iz === 0 && (touchX || touchY)) { ix = touchX; iz = touchY; }
      var len = Math.hypot(ix, iz);
      if (len > 1) { ix /= len; iz /= len; len = 1; }

      // Movement is relative to the camera. With camYaw 0 (overview/close)
      // this is exactly screen-space WASD; in behind-view it rotates with you.
      var fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
      var rgtX = Math.cos(camYaw), rgtZ = -Math.sin(camYaw);
      var mx = rgtX * ix + fwdX * (-iz);
      var mz = rgtZ * ix + fwdZ * (-iz);

      // ---- dash overrides steering for its short burst
      P.dashCd = Math.max(0, P.dashCd - dt);
      if (P.dashT > 0) {
        P.dashT -= dt;
        P.vx = P.dashX * DASH_SPEED;
        P.vz = P.dashZ * DASH_SPEED;
        if (Math.random() < dt * 60) {
          CS.fx.spawn(P.x + (Math.random() - 0.5) * 0.5, P.y + 0.1, P.z + (Math.random() - 0.5) * 0.5,
            { color: 0xd8c39a, life: 0.35, vy: 0.8, size: 0.09, g: -1.2 });
        }
      } else {
        var sp = SPEED * (FR.t > 0 ? CS.FRENZY.speed : 1);
        var targetVx = mx * sp, targetVz = mz * sp;
        var airK = P.grounded ? 1 : 0.55;        // less bite in the air
        var accel = (len > 0 ? 18 : 22) * airK;
        P.vx += (targetVx - P.vx) * Math.min(1, dt * accel);
        P.vz += (targetVz - P.vz) * Math.min(1, dt * accel);
      }
      moveAndCollide(P.vx * dt, P.vz * dt);

      // ---- vertical: gravity, gliding, landing
      var wasAir = !P.grounded;
      P.vy -= GRAVITY * dt;
      if (!P.grounded && keys[' '] && P.vy < -GLIDE_FALL) P.vy = -GLIDE_FALL;
      P.y += P.vy * dt;

      var g = groundUnder();
      if (P.y <= g && P.vy <= 0) {
        P.y = g;
        if (wasAir) {
          P.squash = Math.min(0.55, 0.12 + Math.abs(P.vy) * 0.05);
          CS.audio.land();
          CS.fx.burst(P.x, g + 0.05, P.z, 5,
            { color: 0xd8c39a, life: 0.35, vy: 1.1, size: 0.08, g: -2 });
        }
        P.vy = 0;
        P.grounded = true;
        P.flaps = MAX_FLAPS;
        P.airT = 0;
      } else {
        P.grounded = false;
        P.airT += dt;
      }

      var speed = Math.hypot(P.vx, P.vz);
      if (speed > 0.4) {
        var want = Math.atan2(P.vx, P.vz);
        var diff = ((want - P.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        P.yaw += diff * Math.min(1, dt * 14);
        P.bank += (CS.clamp(-diff * 2.2, -0.35, 0.35) - P.bank) * Math.min(1, dt * 8);
      } else {
        P.bank += (0 - P.bank) * Math.min(1, dt * 8);
      }
      P.walk += dt * speed * 1.9;

      // footstep puffs while running on the ground
      if (P.grounded && speed > 2.5) {
        P.stepT -= dt * speed;
        if (P.stepT <= 0) {
          P.stepT = 3.2;
          CS.fx.spawn(P.x - P.vx * 0.05, P.y + 0.04, P.z - P.vz * 0.05,
            { color: 0xcfb894, life: 0.3, vy: 0.7, size: 0.07, g: -1.6 });
        }
      }

      animateChef(dt, speed);

      // targeting + hint
      S.target = findTarget();
      if (S.target) {
        highlight.visible = true;
        highlight.position.set(S.target.x, S.target.topY + 0.04, S.target.z);
        highlight.scale.setScalar(T * 1.0 + Math.sin(performance.now() / 220) * 0.05);
        CS.ui.setHint(CS.resolve(S.target, S.held));
      } else {
        highlight.visible = false;
        CS.ui.setHint(null);
      }

      if (pendingClick) handleClick();

      updateFryers(dt);

      // Feather Frenzy: a running burst, then a long recharge
      if (FR.t > 0) {
        FR.t -= dt;
        if (Math.random() < dt * 14) {
          CS.fx.spawn(P.x + (Math.random() - 0.5) * 0.8, P.y + 0.3 + Math.random() * 0.9, P.z + (Math.random() - 0.5) * 0.8,
            { color: 0xffe27a, life: 0.6, vy: 0.9, size: 0.08, g: -0.6 });
        }
        if (FR.t <= 0) CS.ui.toast('Frenzy over', 'info');
      } else if (FR.cd > 0) {
        FR.cd -= dt;
      }
      var lesson = CS.tutorial.active();     // the first lesson holds every clock
      updatePowers(dt);
      CS.orders.frozen = FR.t > 0 || PW.freeze.t > 0 || lesson;

      var progress = 1 - S.time / S.level.seconds;
      CS.orders.update(dt, progress, onExpire);
      CS.staff.update(dt, stations, camera);
      separateCharacters();
      updateSteam(dt);
      CS.ui.renderTickets(CS.orders.list);

      if (!lesson) S.time -= dt;
      if (S.time < CS.LAST_CALL && !S.lastCall && !S.victoryT) {
        S.lastCall = true;
        if (CS.staff.hands.some(function (h) { return h.jobs.indexOf('chicken') >= 0 || h.jobs.indexOf('fries') >= 0; })) CS.ui.toast('Last call! Your helpers will not start cooking anything new', 'info');
      }
      // wages are a share of the takings, so what the day owes moves with it
      var took = CS.econ.takings();
      CS.ui.setClock(S.time);
      CS.ui.setScore(took);
      CS.ui.setCombo(S.combo);
      CS.ui.setTarget(took, CS.econ.ledger.rent + CS.econ.wagesFor(took));
      CS.ui.setFryers(fryerRows());
      CS.ui.setMoves(1 - P.dashCd / DASH_CD, P.grounded ? MAX_FLAPS : P.flaps, MAX_FLAPS, !P.grounded);
      CS.ui.setPower('frenzy', frenzyLength() > 0,
        FR.t > 0 ? FR.t / frenzyLength() : 1 - FR.cd / (CS.FRENZY.cooldown * CS.econ.mod('frenzyCool')), FR.t > 0);

      /* The boss is full: no more courses, the rail clears, the camera
         swings round for its celebration, then the shutters come down. */
      if (S.level.boss && CS.bosses.full() && !S.victoryT) {
        S.victoryT = 4.0;
        CS.orders.halted = true;
        CS.orders.list.slice().forEach(function (o) { CS.orders.complete(o, true); });
        CS.bosses.showcase(true);
        CS.ui.toast(S.level.boss.fullName.toUpperCase() + ' IS FULL!', 'tip');
      }
      if (S.victoryT > 0) {
        S.time += dt;                  // the clock stops while it celebrates
        S.victoryT -= dt;
        if (S.victoryT <= 0) endDay();
      } else if (S.time <= 0) endDay();
    } else {
      // keep the kitchen alive behind menus
      CS.orders.update(0, 0, function () {});
    }

    CS.bosses.update(dt, { stations: stations, player: P, playing: S.phase === 'play' });
    CS.fx.update(dt);
    CS.steam.update(dt);
    CS.world.tick(clock.elapsedTime);
    CS.dining.update(dt, S.phase === 'play');
    CS.grounds.update(dt, camera);   // strollers keep walking behind menus too

    // ---- camera
    var cm = CAMS[camMode];
    var tx, tz;
    if (cm.fit) {
      // whole-kitchen framing, nudged gently toward the chef
      var kc = kitchenBox();
      tx = kc.cx + (P.x - kc.cx) * cm.follow;
      tz = kc.cz - 1.6 + (P.z - kc.cz) * (cm.follow * 0.64);
    } else {
      tx = P.x; tz = P.z;
    }
    // belt and braces: never let a bad frame poison the camera with NaN
    if (!isFinite(camDist)) camDist = cm.dist;
    V.hot = Math.max(0, V.hot - dt);
    camDist += (cm.dist * V.zoom - camDist) * Math.min(1, dt * (V.hot > 0 ? 14 : 4));
    if (!isFinite(camTarget.x) || !isFinite(camTarget.z)) camTarget.set(0, 0.6, -1.5);

    var wantYaw = cm.spin ? P.yaw + Math.PI : 0;
    var dyaw = ((wantYaw - camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    camYaw += dyaw * Math.min(1, dt * 4.5);

    // Keep the framing inside the shop so a close camera never drifts off
    // into empty space when the chef works a wall.
    var vfv = camera.fov * Math.PI / 180;
    var hfv = 2 * Math.atan(Math.tan(vfv / 2) * camera.aspect);
    // Overview frames the room, so it keeps a full margin. The follow cameras
    // care about the chef first: a tall phone screen sees only a slice of the
    // kitchen, and a full margin would shove him into the corner of the frame.
    var marg = cm.fit ? 1 : 0.5;
    var hw = camDist * Math.tan(hfv / 2) * 0.80 * marg;
    var hd = camDist * Math.tan(vfv / 2) / Math.max(0.35, Math.sin(cm.pitch)) * 0.62 * marg;
    // The phone camera uses the real visible rectangle rather than the tuned
    // fractions above, so the kitchen always fills the screen edge to edge.
    if (cm.exact) {
      hw = camDist * Math.tan(hfv / 2) * cm.edgeW;
      hd = camDist * Math.tan(vfv / 2) / Math.sin(cm.pitch) * cm.edgeD;
    }
    if (cm.spin) { hw = hd = Math.max(hw, hd); }
    // keep to the kitchen you own (plus the dining room behind it), with a
    // little extra room at the bottom so the front wall can scroll up clear
    // of the panels along the bottom of the screen
    var kbx = kitchenBox();
    var x0 = kbx.x0 - 1.5, x1 = kbx.x1 + 1.5;
    var z0 = CS.OZ - 7.5, z1 = kbx.z1 + 3.0;
    tx = (x1 - x0 > hw * 2) ? CS.clamp(tx, x0 + hw, x1 - hw) : (x0 + x1) / 2;
    tz = (z1 - z0 > hd * 2) ? CS.clamp(tz, z0 + hd, z1 - hd) : (z0 + z1) / 2;
    if (cm.bias) tz += cm.bias;

    // then wherever the player has dragged it to, as far as the shop goes
    if (V.x || V.z) {
      if (V.hot <= 0 && !V.drag && Math.hypot(P.vx, P.vz) > 1) {
        var ease = Math.exp(-dt * 2.6);
        V.x *= ease; V.z *= ease;
        if (Math.hypot(V.x, V.z) < 0.02) V.x = V.z = 0;
      }
      var room = CS.dining.extent();
      V.x = CS.clamp(tx + V.x, Math.min(tx, room.x0 + 3), Math.max(tx, room.x1 - 3, kbx.x1 - 3)) - tx;
      V.z = CS.clamp(tz + V.z, Math.min(tz, room.back + 4.5), Math.max(tz, kbx.z1)) - tz;
      tx += V.x; tz += V.z;
    }

    var lerpK = Math.min(1, dt * (V.hot > 0 ? 16 : cm.fit ? 2.2 : 6.5));
    camTarget.x += (tx - camTarget.x) * lerpK;
    camTarget.z += (tz - camTarget.z) * lerpK;

    var pitch = cm.pitch;
    var horiz = Math.cos(pitch) * camDist;
    camera.position.set(
      camTarget.x + Math.sin(camYaw) * horiz,
      camTarget.y + Math.sin(pitch) * camDist,
      camTarget.z + Math.cos(camYaw) * horiz
    );
    camera.lookAt(camTarget.x, camTarget.y + cm.lift, camTarget.z);

    /* A boss's reveal and victory take the camera for a moment, easing
       between the cinematic and the play camera rather than cutting. */
    var cine = CS.bosses.cinematic(clock.elapsedTime);
    cineK += ((cine ? 1 : 0) - cineK) * Math.min(1, dt * 1.6);
    if (cineK > 0.001) {
      if (cine) lastCine = cine;
      var c = lastCine, e = cineK * cineK * (3 - 2 * cineK);
      lookAtV.set(camTarget.x, camTarget.y + cm.lift, camTarget.z);
      camera.position.set(
        camera.position.x + (c.x - camera.position.x) * e,
        camera.position.y + (c.y - camera.position.y) * e,
        camera.position.z + (c.z - camera.position.z) * e);
      lookAtV.set(lookAtV.x + (c.lx - lookAtV.x) * e, lookAtV.y + (c.ly - lookAtV.y) * e, lookAtV.z + (c.lz - lookAtV.z) * e);
      camera.lookAt(lookAtV);
    }
    // and when it stamps, roars or lands, the whole kitchen shakes
    var sh = CS.bosses.shake();
    if (sh > 0.001) {
      var a = sh * sh * 0.35;
      camera.position.x += (Math.random() - 0.5) * a;
      camera.position.y += (Math.random() - 0.5) * a;
      camera.rotation.z += (Math.random() - 0.5) * a * 0.04;
    }
  }
  var cineK = 0, lastCine = null, lookAtV = new THREE.Vector3();

  /* The walking keys or the thumbstick, as a direction across the screen. */
  function steer() {
    var x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
    var y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
    return x || y ? [x, y] : [touchX, touchY];
  }

  /* Screens where nothing is being steered do not need drawing flat out. */
  var CALM = { menu: 1, shop: 1, editor: 1, pause: 1, over: 1 };
  var lastFrame = 0;

  function loop() {
    requestAnimationFrame(loop);
    var now = performance.now(), gap = now - lastFrame;
    // half speed behind a card; and a 120Hz phone is only made hot by 120
    if (gap < (CALM[S.phase] ? 29 : CS.platform.mobile ? 10 : 0)) return;
    lastFrame = now;
    if (veiled) { clock.getDelta(); return; }
    if (S.phase === 'play' || S.phase === 'map') CS.pace.note(gap);
    // Self-healing viewport: Telegram expands the webview after load, and a
    // backgrounded tab reports 0x0, so re-fit whenever the size really changes.
    var vp = CS.platform.size();
    if (vp.w > 1 && (vp.w !== lastW || vp.h !== lastH)) {
      onResize();
      renderer.setSize(vp.w, vp.h);
    }
    var dt = Math.min(0.05, clock.getDelta());
    CS.nature.tick(dt);
    // a story card covers the screen, and the map is a scene of its own
    if (S.phase === 'story') return;
    if (S.phase === 'map') {
      var m = steer();
      CS.worldmap.update(dt, m[0], m[1], CS.platform.size(), !!keys[' ']);
      if (S.phase === 'map') {
        renderer.shadowMap.autoUpdate = CS.pace.shadows(now);
        renderer.render(CS.worldmap.scene(), CS.worldmap.camera());
      }
      return;
    }
    update(dt);
    if (inspect.obj) inspect.obj.rotation.y += dt * 0.7;
    var fresh = CS.pace.shadows(now);
    if (CS.pace.mirror(now, fresh)) CS.mirror.render(renderer, scene, camera);
    renderer.shadowMap.autoUpdate = fresh;
    renderer.render(scene, camera);
    peekThrough(dt);
    CS.tutorial.update(dt);
    renderInspect();
    renderBossCam();
  }

  /* The boss cam: a second camera that sees only layer 2 -- the boss --
     drawn into the hunger panel the same scissored way as the plate
     inspector. The shadow maps are left as the main pass drew them. */
  var bossCam = null;
  function renderBossCam() {
    if (S.phase !== 'play' && S.phase !== 'pause') return;
    var pv = CS.bosses.portrait();
    if (!pv) return;
    var r = pv.el.getBoundingClientRect();
    if (r.width < 12 || r.height < 12) return;
    if (!bossCam) {
      bossCam = new THREE.PerspectiveCamera(28, 1, 0.5, 80);
      bossCam.layers.set(2);
    }
    bossCam.aspect = r.width / r.height;
    bossCam.updateProjectionMatrix();
    bossCam.position.set(pv.x, pv.y, pv.z);
    bossCam.lookAt(pv.lx, pv.ly, pv.lz);
    var vpH = CS.platform.size().h, y = vpH - r.bottom;
    var auto = renderer.shadowMap.autoUpdate, bg = scene.background;
    renderer.shadowMap.autoUpdate = false;
    scene.background = null;              // the panel's own dark backdrop
    renderer.setScissorTest(true);
    renderer.setViewport(r.left, y, r.width, r.height);
    renderer.setScissor(r.left, y, r.width, r.height);
    renderer.render(scene, bossCam);
    renderer.setScissorTest(false);
    scene.background = bg;
    renderer.shadowMap.autoUpdate = auto;
    var vp = CS.platform.size();
    renderer.setViewport(0, 0, vp.w, vp.h);
  }

  /* ------------------------------------------------------------- startup */
  /* Built in stages with a breath between each, so the loading screen can
     move along instead of the whole page freezing until it is all done. */
  function init() {
    var stages = [
      [0.45, 'LIGHTING THE STOVES', setStage],
      [0.55, 'BUILDING THE KITCHEN', setKitchen],
      [0.72, 'PLANTING THE ISLAND', setIsland],
      [0.88, 'WAKING BISCUIT', setChef],
      [0.9, 'TYING APRON STRINGS', null],
      [1, 'NEARLY READY', firstLook]
    ];
    (function next() {
      var s = stages.shift();
      if (!s) { opened(); return; }
      CS.ui.progress(s[0], s[1]);
      if (!s[2]) {          // the graphics card has been at it since the kitchen went up: wait for it to finish
        CS.pace.settled(renderer, next, function (k) { CS.ui.progress(s[0] + k * 0.08); });
        return;
      }
      nextPaint(function () { try { s[2](); if (s[2] === setChef) tasting(); else if (scene.children.length) CS.pace.ask(renderer, scene, camera); } catch (err) { failed(err); return; } next(); });
    })();
  }

  /* One of everything that turns up later -- food, a guest, a helper, a wisp of
     steam -- put on stage just long enough for the graphics card to learn how
     to draw it, so that none of it makes the game catch its breath mid-shift. */
  function tasting() {
    var all = new THREE.Group();
    ['rawChicken', 'friedChicken', 'burntChicken', 'rawFries', 'cookedFries', 'burntFries', 'cup'].forEach(function (k) {
      all.add(CS.models.item({ k: k, sauce: 'ketchup' }));
    });
    var dinner = CS.newPlate();
    dinner.sandwich = { chicken: true, toppings: ['lettuce', 'tomato', 'cheese'].filter(function (t) { return CS.ING[t]; }), sauces: ['ketchup'] };
    all.add(CS.models.item(dinner), CS.models.customer(CS.folkOf(CS.here())[0], 3).group, CS.models.thoughtBubble().group);
    var wisp = new THREE.Sprite(new THREE.SpriteMaterial({ map: CS.models.puffTexture(), transparent: true, depthWrite: false }));
    all.add(wisp);
    scene.add(all);
    CS.pace.ask(renderer, scene, camera);
    scene.remove(all);
    all.remove(wisp);
    inspect.scene.add(all);            // and the same again for the picture of what he is holding
    CS.pace.ask(renderer, inspect.scene, inspect.cam);
    inspect.scene.remove(all);
    CS.dispose(all);           // the shapes can go; the wisp's material stays, or its shader would go with it
  }

  var lowSpec = false;
  function setStage() {
    var host = document.getElementById('app');
    renderer = new THREE.WebGLRenderer({ antialias: !CS.platform.mobile, powerPreference: 'high-performance' });
    renderer.debug.checkShaderErrors = false;
    // Colour-managed and tone-mapped: every colour is authored in sRGB and
    // converted to linear on the way in (CS.linear), lit in linear light, then
    // filmic-tone-mapped back out -- which is what gives the soft, warm light.
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    lowSpec = CS.platform.mobile;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = lowSpec ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x2a2638);
    CS.daylight.renderer = renderer;     // night darkens the sky past the grounds
    host.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.environment = CS.nature.sky = CS.nature.env(renderer);   // a soft sky for metal, glass and water to mirror
    camera = new THREE.PerspectiveCamera(45, 1, 0.5, 140);
    camera.layers.enable(1);      // layer 1 is "seen, but not in the floor": see mirror.js
    clock = new THREE.Clock();

  }

  function setKitchen() {
    // The save has to land before the world is built: it is what decides how
    // big the kitchen is and where everything in it stands.
    CS.econ.load();
    CS.setHere(CS.worldIndexOf(CS.econ.state.at));
    CS.audio.setWorld(CS.here().index);

    world = CS.world.build(scene, { lowSpec: lowSpec });
    stations = world.stations;
    stations.forEach(function (st) { st.group.userData.station = st; });

    CS.fx.init(scene);
    CS.steam.init(scene);
    CS.mirror.auto(lowSpec);
    CS.orders.init(scene);
    CS.staff.init(scene);
    CS.bosses.init(scene, { lowSpec: lowSpec });
  }

  function setIsland() {
    // the island outside: put up again only when the shop moves, see moveTo()
    CS.grounds.build(scene, { lowSpec: lowSpec });
  }

  function setChef() {
    chef = CS.models.chef();
    chef.group.scale.setScalar(1.25);
    scene.add(chef.group);

    chefShadow = CS.models.blobShadow();
    scene.add(chefShadow);

    highlight = CS.models.highlight();
    highlight.visible = false;
    scene.add(highlight);

    initInspect();
    CS.ui.setMuteLabel(false);
    bindInput();
    // Phones used to render at half resolution, which on a 3x screen meant a
    // 6x upscale and station plaques you could not read. Render at CSS
    // resolution like the desktop; PIXEL in the pause menu still backs it off
    // for a phone that cannot keep up.
    setPixelStep(1);
    var polished = CS.mirror.enabled();
    CS.pace.init(polished ? 0 : 1, function (r) {
      CS.mirror.setEnabled(polished && r.mirror);
      if (sharp !== r.res) { sharp = r.res; setPixelStep(pixelStep); }
    });
    onResize();
    placePlayer(CS.SPAWN.col, CS.SPAWN.row);
    refreshHeld();

    // One fixed perspective on a phone: the desktop angles are framed for a
    // wide screen, and cycling them on a portrait viewport only ever made the
    // kitchen smaller.
    if (CS.platform.mobile) { CAM_ORDER = ['mobile']; camMode = 'mobile'; }
    setCamMode(camMode);
    CS.touch.init();
    CS.platform.onResize(function () { syncCamModes(); onResize(); });
    S.n = CS.econ.state.at;
    S.level = CS.levelFor(S.n);
    CS.ui.setLevel(S.level);
  }

  /* Draw it all once out of sight, so the graphics card has its programs and
     pictures ready before anybody is looking. */
  function firstLook() {
    update(0);
    renderer.render(scene, camera);
  }

  function opened() {
    CS.ui.hideLoading();
    // while the front page is being read, draw up the map ready for when it is wanted
    setTimeout(function () {
      CS.worldmap.warm(function () { if (!veiled) CS.pace.ask(renderer, CS.worldmap.scene(), CS.worldmap.camera()); });
    }, 600);
    // a shop worth carrying on is one that has actually traded
    var saved = CS.econ.state.career.days > 0 ? CS.econ.state : null;
    CS.ui.showStart(begin, freshStart, saved, function () { CS.tutorial.replay(); moveTo(0); rebuildKitchen(); S.n = 1; S.level = CS.levelFor(1); startDay(); });
    loop();
  }

  CS.game = {
    setHeld: setHeld,
    refreshHeld: refreshHeld,
    setStationItem: setStationItem,
    serve: serve,
    puff: puff,
    toast: function (m, t) { CS.ui.toast(m, t); },
    state: S,
    stations: function () { return stations; },
    player: P,

    /* ---- entry points shared by the keyboard and the on-screen controls ---- */
    setMoveAxis: function (x, y) { touchX = x; touchY = y; },
    /* two fingers: `ratio` over 1 is further away, dx/dy how far they slid */
    canPinch: function () { return S.phase === 'play' || S.phase === 'map'; },
    pinch: function (ratio, dx, dy) {
      if (S.phase === 'map') { CS.worldmap.pinch(ratio, dx, dy); return; }
      if (S.phase !== 'play') return;
      zoomView(ratio); slideView(dx, dy);
    },
    letGo: function () { V.drag = null; CS.worldmap.letGo(); },
    setJumpHeld: function (down) { keys[' '] = !!down; },
    press: function (what) {
      // settings work from any screen; actions only while the shift is running
      if (what === 'pause') {
        if (S.phase === 'play') pause();
        else if (S.phase === 'pause') resume();
        return;
      }
      if (what === 'cam') { cycleCam(); return; }
      if (what === 'mute') { toggleMute(); return; }
      if (what === 'pixel') { setPixelStep(pixelStep % 3 + 1); return; }
      if (S.phase === 'map') { CS.worldmap.press(what); return; }
      if (S.phase !== 'play') return;
      if (what === 'use') interact();
      else if (what === 'jump') tryJump();
      else if (what === 'dash') tryDash();
      else if (what === 'power') tryFrenzy();
      else if (PW[what]) tryPower(what);
    },
    /* debug helpers: CS.game.teleport(col, row) drops the chef on a tile,
       CS.game.debug exposes the three.js objects for poking from the console */
    teleport: placePlayer,
    rebuildKitchen: function () { rebuildKitchen(); },
    openMap: function () { openMap(); },
    /* straight to a level, for trying things out: CS.game.jump(37) */
    jump: function (n) {
      CS.tryLevel = n; CS.worldmap.hide();
      curtain('SETTING UP THE KITCHEN', function () { moveTo(CS.worldIndexOf(n)); rebuildKitchen(); showIntro(n); });
    },
    debug: function () { return { scene: scene, camera: camera, chef: chef, player: P, cams: CAMS, view: V }; }
  };

  function failed(err) {
    document.getElementById('loading').innerHTML =
      '<div style="max-width:600px;text-align:center;line-height:1.8">COULD NOT START<br><br>' +
      String(err && err.message ? err.message : err) + '</div>';
    document.getElementById('loading').classList.remove('hidden');
    throw err;
  }

  window.addEventListener('DOMContentLoaded', function () {
    try {
      CS.platform.init();
      CS.ui.init();
      init();
    } catch (err) { failed(err); }
  });
})(window.CS);


