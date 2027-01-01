/* Customers, tickets and order matching. Owns the 3D queue outside the window. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var scene = null;
  var nextId = 1;

  function ri(n) { return Math.floor(Math.random() * n); }
  function sample(arr, n) { return CS.shuffle(arr.slice()).slice(0, n); }

  function setEq(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (b.indexOf(a[i]) < 0) return false;
    return true;
  }
  function multisetEq(a, b) {
    if (a.length !== b.length) return false;
    var x = a.slice().sort(), y = b.slice().sort();
    for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
  }

  /* ------------------------------------------------- where people stand
     The queue runs from the serving window back towards the front door, so
     an arrival joins the end of it the moment they are through the frame. */
  function queueSpot(i) {
    var p = CS.tileToWorld(CS.SERVE_COL, 0);
    return { x: p.x + (i % 2 ? 0.55 : -0.35), z: CS.OZ - 1.5 - i * 1.75 };
  }

  var WALL_Z = CS.OZ - 9.5;              // the dining room's back wall
  var OUTSIDE_Z = WALL_Z - 2.9;          // out on the porch, hidden by the wall
  var THRESHOLD_Z = WALL_Z + 0.15;       // in the door frame
  var INSIDE_Z = WALL_Z + 1.7;           // one step inside
  var EXIT_X = CS.DOOR_X + 2.3;          // served customers leave down their own
                                         // lane, rather than back through the queue
  var WALK = 2.1, HURRY = 3.4;

  /* Move `g` towards (tx,tz) at a constant speed, turning to face the way it
     is going. Returns the distance actually covered, which is what drives the
     walk cycle -- animating off a timer instead leaves legs paddling while a
     customer stands still. */
  function stepToward(g, tx, tz, speed, dt) {
    var dx = tx - g.position.x, dz = tz - g.position.z;
    var d = Math.hypot(dx, dz);
    if (d < 0.015) return 0;
    var m = Math.min(d, speed * dt);
    g.position.x += dx / d * m;
    g.position.z += dz / d * m;
    var want = Math.atan2(dx, dz);
    var diff = ((want - g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    g.rotation.y += diff * Math.min(1, dt * 8);
    return m;
  }

  /* Turn back to face the serving window once they have stopped. */
  function faceCounter(g, dt) {
    var diff = ((0 - g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    g.rotation.y += diff * Math.min(1, dt * 6);
  }

  function animateCust(c, dt, moved) {
    var p = c.parts, sp = p.species;
    c.walk += moved * 4.4;
    c.bob += dt * 1.9;
    // gait eases between standing and walking so nothing snaps
    c.gait += ((moved > 0.0008 ? 1 : 0) - c.gait) * Math.min(1, dt * 11);
    var sw = Math.sin(c.walk) * 0.8 * c.gait;
    p.legL.rotation.x = sw;
    p.legR.rotation.x = -sw;
    p.armL.rotation.x = -sw * 0.7;
    p.armR.rotation.x = sw * 0.7;
    c.group.position.y = Math.abs(Math.sin(c.walk)) * 0.06 * c.gait
      + Math.sin(c.bob) * 0.016 * (1 - c.gait);
    if (sp.sway === 'wag') {
      // a pup wags hard while walking and idles with a slow sweep
      p.tail.rotation.y = Math.sin(c.walk * 1.6 + c.bob * 4) * (0.25 + 0.45 * c.gait);
    } else if (sp.sway !== 'none') {
      p.tail.rotation.y = Math.sin(c.bob * 1.15) * 0.16;
    }
  }

  /* ------------------------------------------------------- eating in
     Somebody with a seat carries their plate over to the table, sets it down
     and eats it: the sandwich goes bite by bite, the fries and the dips along
     with it, and a little bar over their head fills up as they get through
     it. The plate rides in the customer's own group, so it leaves when they do. */
  var IN_ARMS = { y: 0.4, z: 0.46 }, ON_TABLE = { y: 0.5, z: 0.6 };

  function serveMeal(c, o) {
    var s = o.sandwich;
    var m = CS.models.meal({
      k: 'plate', fries: o.fries, cups: o.cups,
      sandwich: s ? { chicken: true, bun2: s.double, chicken2: s.double, toppings: s.toppings, sauces: s.sauces } : null
    });
    m.group.scale.setScalar(0.68);
    m.group.position.set(0, IN_ARMS.y, IN_ARMS.z);
    c.group.add(m.group);
    m.bar = CS.models.bar(0.8);
    m.bar.position.y = 1.95;
    m.bar.visible = false;
    c.group.add(m.bar);
    return m;
  }

  function eatMeal(c, dt) {
    var m = c.meal, k = 1 - Math.max(0, c.sitting) / c.sitTotal, g = m.group, q = Math.min(1, dt * 7);
    g.position.y += (ON_TABLE.y - g.position.y) * q;
    g.position.z += (ON_TABLE.z - g.position.z) * q;
    // the first moment is for sitting down, the last for a happy sigh
    k = CS.clamp((k - 0.08) / 0.84, 0, 1);
    if (m.eat(k)) {                      // another mouthful gone: crumbs fly
      g.getWorldPosition(crumbAt);
      CS.fx.burst(crumbAt.x, crumbAt.y + 0.15, crumbAt.z, 4, { color: 0xe8b060, life: 0.4, vy: 0.8, size: 0.045, g: -3 });
    }
    m.bar.visible = true;
    m.bar.userData.set(k, k >= 1 ? 0x6fbf3a : 0xf0a63c);
    m.bar.quaternion.copy(c.group.quaternion).invert().multiply(CS.game.debug().camera.quaternion);
  }
  var crumbAt = new THREE.Vector3();

  var O = CS.orders = {
    list: [],
    leaving: [],
    coins: [],
    spawnTimer: 0,
    level: null,

    init: function (sc) { scene = sc; this.level = CS.levelFor(1); },

    reset: function (level) {
      this.list.forEach(function (o) { if (o.cust) { scene.remove(o.cust.group); CS.dispose(o.cust.group); } });
      this.leaving.forEach(function (c) { scene.remove(c.group); CS.dispose(c.group); });
      this.coins.forEach(function (c) { scene.remove(c.m); });
      this.list.length = 0;
      this.leaving.length = 0;
      this.coins.length = 0;
      if (CS.dining) CS.dining.releaseAll();
      this.level = level || CS.levelFor(1);
      this.spawnTimer = CS.FIRST_SPAWN;
      this.frozen = false;
      this.halted = false;     // a fed boss stops ordering
      this.courses = 0;
      nextId = 1;
    },

    /* ------------------------------------------------------- generation
       `progress` is 0..1 through the current day, so tickets that arrive late
       in a shift are fussier than the ones that opened it. */
    makeTicket: function (progress) {
      var lv = this.level;
      var cx = CS.clamp(progress, 0, 1);
      var ramp = 0.6 + 0.4 * cx;

      var sideOnly = lv.friesChance > 0 || lv.cupChance > 0;
      var wantsSandwich = !sideOnly || Math.random() < 0.84;
      var wantsFries = Math.random() < lv.friesChance * ramp;
      var nCups = 0;
      if (Math.random() < lv.cupChance * ramp) {
        nCups = 1;
        if (Math.random() < lv.twoCupChance) nCups = 2;
      }
      if (!wantsSandwich && !wantsFries && !nCups) wantsSandwich = true;

      // only what is on today's menu; older saves' levels fall back to all
      var tops = lv.tops || CS.SANDWICH_TOPPINGS;
      var sauces = lv.sauces || CS.SANDWICH_SAUCES;
      var dips = (lv.cups && lv.cups.length) ? lv.cups : CS.CUP_SAUCES;

      var sandwich = null;
      if (wantsSandwich) {
        var topCap = lv.maxTop && tops.length ? Math.max(1, Math.round(lv.maxTop * (0.4 + 0.6 * cx))) : 0;
        var sauceCap = lv.maxSauce && sauces.length ? Math.max(1, Math.round(lv.maxSauce * (0.4 + 0.6 * cx))) : 0;
        sandwich = {
          toppings: sample(tops, topCap ? ri(Math.min(topCap, tops.length) + 1) : 0),
          sauces: sample(sauces, sauceCap ? ri(Math.min(sauceCap, sauces.length) + 1) : 0)
        };
      }

      var cups = [];
      for (var i = 0; i < nCups; i++) cups.push(CS.pick(dips));

      // on the day something new arrives, every other ticket asks for it
      if (lv.fresh && nextId % 2 === 1) {
        var f = lv.fresh.id, dip = f === 'ketchup' ? f : f.indexOf('cup:') === 0 ? f.slice(4) : null;
        if (f === 'fries') wantsFries = true;
        else if (dip) { if (cups.indexOf(dip) < 0) cups[0] = dip; }
        else {
          sandwich = sandwich || { toppings: [], sauces: [] };
          var pile = CS.ING[f].kind === 'topping' ? sandwich.toppings : sandwich.sauces;
          if (pile.indexOf(f) < 0) { if (pile.length) pile[0] = f; else pile.push(f); }
        }
      }

      var extra = sandwich ? sandwich.toppings.length + sandwich.sauces.length : 0;

      /* Patience. A fussier order buys more time, and a Waiting Bench buys
         more again -- which is the whole reason to pay for one. */
      var limit = (CS.lerp(lv.limit[0], lv.limit[1], progress)
        + extra * 5.0 + (wantsFries ? 9 : 0) + cups.length * 5.0)
        * CS.econ.mod('patience') * (1 + CS.econ.skill('charm')) * CS.perk('patience');

      var t = {
        id: nextId++,
        sandwich: sandwich,
        fries: wantsFries,
        cups: cups,
        limit: limit,
        left: limit
      };
      t.price = CS.econ.priceOf(t);
      return t;
    },

    /* How long the queue may get: the day's own limit, plus anything the
       Roadside Sign bought you. */
    cap: function () {
      if (this.level.boss) return this.level.boss.atOnce;     // a boss sets its own pace
      return Math.min(CS.MAX_ORDERS_CAP,
        this.level.maxOrders + CS.econ.mod('orders'));
    },

    /* Pick a species nobody in the queue is currently wearing, so the ticket
       colours stay tellable apart. Falls back to any species once the shop is
       busier than the roster is long. */
    pickSpecies: function () {
      var taken = this.list.map(function (o) { return o.species; });
      var folk = CS.folkOf(CS.here());        // whoever lives on this island
      var free = folk.filter(function (i) { return taken.indexOf(i) < 0; });
      return CS.pick(free.length ? free : folk);
    },

    /* A boss day has no queue. The boss stands in the dining room and its
       courses go straight onto the rail, never more than it still needs to
       be full. They carry the boss's colour and name in place of a
       customer's, and no model of their own. */
    spawnCourse: function (progress) {
      var b = this.level.boss;
      if (CS.bosses.remaining() - this.list.length <= 0) return null;
      var t = this.makeTicket(progress);
      // the Mayor's doubles: the first course always is one, so you meet it early
      if (b.double && (!this.courses || (t.sandwich && Math.random() < b.double))) {
        t.sandwich = t.sandwich || { toppings: [], sauces: [] };
        t.sandwich.double = true;
        t.limit += 16; t.left = t.limit;            // twice the frying takes a little longer
        t.price = CS.econ.priceOf(t);
      }
      if (b.force) {
        if (!t.sandwich) t.sandwich = { toppings: [], sauces: [] };
        if (t.sandwich.sauces.indexOf(b.force) < 0) t.sandwich.sauces.push(b.force);
        t.price = CS.econ.priceOf(t);
      }
      t.boss = true;
      t.course = ++this.courses;
      t.cust = null;
      t.critter = { name: b.fullName, look: b.look };
      t.css = b.css;
      this.list.push(t);
      CS.bosses.ordered(t);
      return t;
    },

    spawn: function (progress) {
      if (this.list.length >= this.cap()) return null;
      if (this.level.boss) return this.spawnCourse(progress);
      var t = this.makeTicket(progress);
      var idx = this.list.length;
      var seed = ri(1000);
      var species = this.pickSpecies();
      var cust = CS.models.customer(species, seed);
      var spot = queueSpot(idx);

      // Start out on the porch, behind the wall, and walk in through the door.
      // Staggered by queue position so two arrivals in the same second are not
      // standing inside each other out there.
      cust.group.position.set(CS.DOOR_X, 0, OUTSIDE_Z - idx * 1.15);
      cust.group.rotation.y = 0;
      cust.state = 'enter';
      cust.path = [
        { x: CS.DOOR_X, z: THRESHOLD_Z },
        { x: CS.DOOR_X, z: INSIDE_Z }
      ];
      cust.walk = 0; cust.bob = Math.random() * 6.28; cust.gait = 0; cust.t = 0;
      scene.add(cust.group);

      t.cust = cust;
      t.species = species;
      t.critter = cust.species;
      t.css = '#' + ('000000' + cust.species.tint.toString(16)).slice(-6);
      t.tx = spot.x; t.tz = spot.z;
      this.list.push(t);
      CS.audio.doorbell();
      return t;
    },

    /* --------------------------------------------------------- matching */
    matches: function (plate, order) {
      if (!!plate.sandwich !== !!order.sandwich) return false;
      if (order.sandwich) {
        var two = !!order.sandwich.double;
        if (!plate.sandwich.chicken || plate.sandwich.noBun) return false;
        if (!!plate.sandwich.bun2 !== two || !!plate.sandwich.chicken2 !== two) return false;
        if (!setEq(plate.sandwich.toppings, order.sandwich.toppings)) return false;
        if (!setEq(plate.sandwich.sauces, order.sandwich.sauces)) return false;
      }
      if (plate.fries !== order.fries) return false;
      if (!multisetEq(plate.cups, order.cups)) return false;
      return true;
    },

    /* Best match = the one closest to running out, so nothing expires needlessly. */
    findMatch: function (plate) {
      var best = null;
      for (var i = 0; i < this.list.length; i++) {
        var o = this.list[i];
        if (o.done) continue;
        if (this.matches(plate, o) && (!best || o.left < best.left)) best = o;
      }
      return best;
    },

    /* Served or walked out, they take the same route home: step sideways out
       of the line, back down the exit lane, and out through the front door.
       A happy one celebrates on the spot first; an unhappy one just goes. */
    complete: function (order, happy) {
      var i = this.list.indexOf(order);
      if (i >= 0) this.list.splice(i, 1);
      order.done = true;
      var c = order.cust;
      if (!c) return;                  // a boss's course: the boss reacts, see bosses.js
      c.happy = happy;
      c.t = 0;
      c.state = 'leave';
      c.cheer = happy ? 0.6 : 0;
      if (happy) CS.audio.voice(order.critter.look, 0.8);     // a happy baa, ribbit...

      c.speed = happy ? WALK : HURRY;
      c.path = [{ x: EXIT_X, z: c.group.position.z }];
      // with tables in the dining room, a happy customer sits down to eat
      // first: along the aisle to a free chair, a few bites, and back
      var seat = happy && CS.dining && Math.random() < 0.75 ? CS.dining.claimSeat() : null;
      if (seat) {
        c.meal = serveMeal(c, order);
        var aisle = CS.OZ - 4.0;
        c.path.push({ x: EXIT_X, z: aisle }, { x: seat.x, z: aisle },
          { x: seat.x, z: seat.z, sit: 11 + Math.random() * 5, seat: seat },
          { x: seat.x, z: aisle }, { x: EXIT_X, z: aisle });
      }
      c.path.push(
        { x: EXIT_X, z: INSIDE_Z },
        { x: CS.DOOR_X, z: THRESHOLD_Z },
        { x: CS.DOOR_X, z: OUTSIDE_Z });
      this.leaving.push(c);
      this.relayout();
    },

    /* --------------------------------------------------------------- tips
       A happy customer who was served briskly drops a coin or two on the
       counter. Purely cosmetic here -- game.js owns what they are worth. */
    tipBurst: function (x, y, z, n) {
      for (var i = 0; i < n; i++) {
        var m = CS.models.coin();
        m.position.set(x + (Math.random() - 0.5) * 0.5, y + 0.25, z + (Math.random() - 0.5) * 0.4);
        m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        scene.add(m);
        this.coins.push({
          m: m, t: 0,
          vy: 2.6 + Math.random() * 1.1,
          vx: (Math.random() - 0.5) * 0.9,
          vz: (Math.random() - 0.5) * 0.7,
          spin: 6 + Math.random() * 6,
          rest: y + 0.06
        });
      }
      CS.audio.coins();
    },

    /* ------------------------------------------------------- collisions
       Nobody in the dining room walks through anybody else. Every pair
       that overlaps is pushed apart, half each, with a little sideways slip
       so two customers meeting head-on in the doorway step round each other
       instead of standing nose to nose forever. */
    separate: function () {
      var R = 0.36, all = [];
      this.list.forEach(function (o) { if (o.cust) all.push(o.cust.group); });
      // someone sat at a table stays put; the room walks round them
      this.leaving.forEach(function (c) { if (!(c.sitting > 0)) all.push(c.group); });
      for (var i = 0; i < all.length; i++) {
        for (var j = i + 1; j < all.length; j++) {
          var a = all[i].position, b = all[j].position;
          var dx = b.x - a.x, dz = b.z - a.z;
          var d = Math.hypot(dx, dz);
          if (d >= R * 2) continue;
          if (d < 1e-4) { dx = 1; dz = 0; d = 1; }
          var nx = dx / d, nz = dz / d, over = R * 2 - d;
          var px = nx * over * 0.5 - nz * over * 0.25;
          var pz = nz * over * 0.5 + nx * over * 0.25;
          a.x -= px; a.z -= pz;
          b.x += px; b.z += pz;
        }
      }
    },

    relayout: function () {
      for (var i = 0; i < this.list.length; i++) {
        var spot = queueSpot(i);
        this.list[i].tx = spot.x;
        this.list[i].tz = spot.z;
      }
    },

    /* ----------------------------------------------------------- update */
    update: function (dt, progress, onExpire) {
      var lv = this.level;

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && !this.halted) {
        if (this.list.length < this.cap()) {
          this.spawn(progress);
          this.spawnTimer = CS.lerp(lv.spawn[0], lv.spawn[1], progress) * (0.85 + Math.random() * 0.3);
        } else {
          this.spawnTimer = 1.2;   // queue is full, check again shortly
        }
      }

      /* ---- everyone in the queue: walk in, shuffle up, wait, fidget ---- */
      for (var i = this.list.length - 1; i >= 0; i--) {
        var o = this.list[i];
        if (!this.frozen) o.left -= dt;     // Feather Frenzy holds the queue still
        if (!o.cust) {
          if (o.left <= 0) { this.complete(o, false); onExpire(o); }
          continue;
        }
        var c = o.cust, g = c.group, moved = 0;
        c.t += dt;

        if (c.state === 'enter') {
          // follow the doorway waypoints, then join the back of the line
          var wp = c.path[0];
          moved = stepToward(g, wp.x, wp.z, WALK, dt);
          if (moved === 0) {
            c.path.shift();
            if (!c.path.length) c.state = 'queue';
          }
        } else {
          moved = stepToward(g, o.tx, o.tz, WALK, dt);
          if (moved === 0) faceCounter(g, dt);
        }
        animateCust(c, dt, moved);

        var frac = o.left / o.limit;
        if (frac < 0.3 && !o.beeped) { o.beeped = true; CS.audio.warn(); }
        c.parts.mark.visible = frac < 0.3;
        if (frac < 0.3) {
          c.parts.mark.rotation.y += dt * 4;
          c.parts.head.rotation.z = Math.sin(c.bob * 5) * 0.14;   // tapping a foot
        } else {
          c.parts.head.rotation.z *= 0.9;
        }

        if (o.left <= 0) {
          this.complete(o, false);
          onExpire(o);
        }
      }

      /* ---- customers on their way out ---- */
      for (var j = this.leaving.length - 1; j >= 0; j--) {
        var lc = this.leaving[j];
        lc.t += dt;
        var lg = lc.group;

        if (lc.cheer > 0) {
          // a happy hop on the spot before they set off
          lc.cheer -= dt;
          lg.position.y = Math.abs(Math.sin(lc.t * 12)) * 0.30;
          lg.rotation.y += dt * 7;
          lc.parts.armL.rotation.x = -1.9;
          lc.parts.armR.rotation.x = -1.9;
          if (lc.parts.species.sway === 'wag') lc.parts.tail.rotation.y = Math.sin(lc.t * 22) * 0.8;
        } else if (lc.sitting > 0) {
          // sat at a table, tucking in
          lc.sitting -= dt;
          var sp = lc.sitAt;
          var sd = ((sp.face - lg.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          lg.rotation.y += sd * Math.min(1, dt * 8);
          lg.position.y = 0.36;                         // short legs, so up on a cushion
          if (lc.meal) eatMeal(lc, dt);
          lc.parts.legL.rotation.x = lc.parts.legR.rotation.x = -1.3;
          lc.parts.armR.rotation.x = -0.9 - Math.abs(Math.sin(lc.t * 5)) * 0.6;   // a bite
          lc.parts.armL.rotation.x = -0.5;
          if (lc.sitting <= 0) {
            sp.busy = false; lg.position.y = 0;
            if (lc.meal) { [lc.meal.group, lc.meal.bar].forEach(function (x) { lg.remove(x); CS.dispose(x); }); lc.meal = null; }
          }
        } else {
          var wp2 = lc.path[0];
          var m2 = wp2 ? stepToward(lg, wp2.x, wp2.z, lc.speed, dt) : 0;
          // near enough will do at a corner: several people aiming for the very
          // same spot would shove each other off it for ever. A chair is exact.
          var near = wp2 && !wp2.sit && Math.hypot(wp2.x - lg.position.x, wp2.z - lg.position.z) < 0.4;
          if (wp2 && (m2 === 0 || near)) {
            lc.path.shift();
            if (wp2.sit) { lc.sitting = wp2.sit; lc.sitAt = wp2.seat; lc.sitTotal = wp2.sit; }
          }
          animateCust(lc, dt, m2);
          if (lc.meal) lc.parts.armL.rotation.x = lc.parts.armR.rotation.x = -1.2;     // both hands for the plate
          if (!lc.happy) lc.parts.head.rotation.y = Math.sin(lc.t * 7) * 0.22;
        }

        // gone through the door, or stuck long enough that something is wrong
        if (!lc.path.length || lc.t > 22 + (lc.sitAt || lc.meal ? 30 + (lc.sitTotal || 0) : 0)) {
          if (lc.sitAt) lc.sitAt.busy = false;
          scene.remove(lg);
          CS.dispose(lg);
          this.leaving.splice(j, 1);
        }
      }

      this.separate();

      /* ---- tip coins arcing onto the counter ---- */
      for (var k = this.coins.length - 1; k >= 0; k--) {
        var co = this.coins[k];
        co.t += dt;
        co.vy -= 11 * dt;
        co.m.position.x += co.vx * dt;
        co.m.position.z += co.vz * dt;
        co.m.position.y += co.vy * dt;
        co.m.rotation.y += co.spin * dt;
        co.m.rotation.x += co.spin * 0.5 * dt;
        if (co.m.position.y < co.rest) {       // land flat and settle
          co.m.position.y = co.rest;
          co.vy = 0; co.vx *= 0.3; co.vz *= 0.3; co.spin *= 0.6;
          co.m.rotation.x = Math.PI / 2;
        }
        if (co.t > 1.9) {
          co.m.scale.setScalar(Math.max(0.001, 1 - (co.t - 1.9) / 0.5));
        }
        if (co.t > 2.4) { scene.remove(co.m); this.coins.splice(k, 1); }
      }
    }
  };
})(window.CS);
