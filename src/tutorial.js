/* The tutorial: Biscuit shows you round his own kitchen.

   Three short lessons, each played inside the real game rather than in front
   of it, with a speech bubble saying what to do and a bouncing arrow on
   the thing to do it to:

     lesson   the first shift. One customer, no clock, nothing can burn: fry a
              chicken, build the sandwich, serve it. On the way it stops to
              explain the fryer bar, the customer's patience, the till, tips
              and the shift clock. Then the doors open and the shift runs.
     shop     the first visit to the shop: the wallet, buying something,
              helpers, skills.
     fresh    a one-line lesson the first day a new topping or sauce arrives.

   The cooking part is not a fixed script. goal() looks at what is in your
   wings and on the counters and says what to do next, so doing things in
   another order, or binning the plate, never leaves the lesson stuck.

   What has been taught is kept in the save's `seen` list: 'tut', 'shop'.   */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var GIFT = 10;                 // pocket money for finishing the first lesson
  var L = null;                  // the lesson running now, or null
  var again = false;             // asked for from the menu, so run it even if seen
  var box, face, text, nextB, skipB, arrow, glowing = null, shown = '';

  function seen(k) { return CS.econ.state.seen.indexOf(k) >= 0; }
  function mark(k) { if (!seen(k)) { CS.econ.state.seen.push(k); CS.econ.save(); } }
  function G() { return CS.game.state; }
  function stations() { return CS.game.stations(); }
  function use() { return CS.platform.coarse ? 'tap <b>USE</b>' : 'press <b>E</b>'; }
  function low(s) { return s.toLowerCase(); }

  /* --------------------------------------------------------- the bubble */
  function build() {
    if (box) return;
    box = document.createElement('div');
    box.id = 'coach';
    box.className = 'hidden';
    box.setAttribute('role', 'status');
    box.innerHTML = '<div class="cface"></div><div class="cbody"><div class="cname">BISCUIT</div><div class="ctext"></div>' +
      '<div class="crow"><button class="cskip"></button><button class="cnext"></button></div></div>';
    document.body.appendChild(box);
    arrow = document.createElement('div');
    arrow.id = 'coachArrow';
    arrow.className = 'hidden';
    arrow.innerHTML = '<svg viewBox="0 0 40 48" width="40" height="48"><path d="M13 4h14a3 3 0 0 1 3 3v15h5a3 3 0 0 1 2.3 5L22.3 44a3 3 0 0 1-4.6 0L2.7 27A3 3 0 0 1 5 22h5V7a3 3 0 0 1 3-3z" fill="#ffd464" stroke="#14203d" stroke-width="3" stroke-linejoin="round"/></svg>';
    document.body.appendChild(arrow);
    face = box.querySelector('.cface');
    text = box.querySelector('.ctext');
    nextB = box.querySelector('.cnext');
    skipB = box.querySelector('.cskip');
    nextB.onclick = function () { nextB.blur(); T.next(); };
    skipB.onclick = function () { skipB.blur(); T.skip(); };
    portrait();
  }

  /* Biscuit's face, drawn once from his real model by a throwaway renderer. */
  function portrait() {
    var r = null;
    try {
      r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setPixelRatio(1); r.setSize(192, 192, false); r.setClearColor(0x000000, 0);
      r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping;
      var sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 40), c = CS.models.chef();
      sc.add(new THREE.HemisphereLight(CS.linear(0xfff4e4), CS.linear(0xb08a70), 1.1));
      var key = new THREE.DirectionalLight(CS.linear(0xfff0d8), 1.2); key.position.set(-2, 4, 5); sc.add(key);
      sc.add(c.group); c.group.rotation.y = 0.25;
      var b = new THREE.Box3().setFromObject(c.group), h = b.max.y - b.min.y, y = b.min.y + h * 0.68;
      cam.position.set(0, y + h * 0.05, h * 1.75); cam.lookAt(0, y, 0);
      CS.pace.warm(r, sc, cam, function () {          // the words can go up before the picture is ready
        r.render(sc, cam);
        face.style.backgroundImage = 'url(' + r.domElement.toDataURL('image/png') + ')';
        r.dispose(); if (r.forceContextLoss) r.forceContextLoss();
      });
    } catch (e) { face.textContent = '\uD83D\uDC14'; if (r) r.dispose(); }
  }

  /* what: {id, text, btn, skip, el (selector) | st (station), card} */
  function say(what) {
    if (shown === what.id) return;
    shown = what.id;
    text.innerHTML = what.text;
    nextB.textContent = what.btn || '';
    nextB.style.display = what.btn ? '' : 'none';
    skipB.textContent = what.skip || '';
    skipB.style.display = what.skip ? '' : 'none';
    box.classList.remove('hidden', 'pop');
    void box.offsetWidth;                         // restart the little hop
    box.classList.add('pop');
  }

  function hide() {
    if (!box) return;
    shown = '';
    box.classList.add('hidden');
    arrow.classList.add('hidden');
    glow(null);
  }

  function glow(el) {
    if (glowing === el) return;
    if (glowing) glowing.classList.remove('coachglow');
    glowing = el;
    if (el) el.classList.add('coachglow');
  }

  /* ---------------------------------------------------------- the arrow
     Over a station it hangs in the air above it; if that is off the screen
     it waits at the edge and leans the right way. Under a panel, or over it
     when there is no room underneath, it points at the panel. */
  var v = null;
  function point(what) {
    var vp = CS.platform.size(), x, y, turn = 0, el = what.el ? document.querySelector(what.el) : null;
    glow(el);
    if (el) {
      var r = el.getBoundingClientRect();
      if (!r.width) { arrow.classList.add('hidden'); return; }
      x = CS.clamp(r.left + r.width / 2, 24, vp.w - 24);
      if (r.bottom + 60 < vp.h) { y = r.bottom + 30; turn = 180; } else y = r.top - 30;
      place(what, r);
    } else if (what.st) {
      v = v || new THREE.Vector3();
      v.set(what.st.x, what.st.topY + 0.9, what.st.z).project(CS.game.debug().camera);
      var sx = (v.x + 1) / 2 * vp.w, sy = (1 - v.y) / 2 * vp.h - 26;
      x = CS.clamp(sx, 30, vp.w - 30);
      y = CS.clamp(sy, 40, vp.h - 40);
      if (Math.abs(x - sx) + Math.abs(y - sy) > 24) turn = Math.atan2(sy - y, sx - x) * 180 / Math.PI - 90;
      place(what, null);
    } else { arrow.classList.add('hidden'); place(what, null); return; }
    arrow.classList.remove('hidden');
    arrow.style.left = x + 'px';
    arrow.style.top = y + 'px';
    arrow.style.setProperty('--turn', turn + 'deg');
  }

  /* Over a menu card the bubble goes to whichever end of the screen is
     further from what it is talking about. */
  function place(what, r) {
    var card = !!what.card, top = card && !!r && (r.top + r.bottom) / 2 > CS.platform.size().h / 2;
    box.classList.toggle('oncard', card);
    box.classList.toggle('attop', top);
    box.classList.toggle('under', what.el === '#fryers');     // on a phone, clear of the gauges
  }

  /* ----------------------------------------------------- reading the room */
  function near(test) {
    var p = CS.game.player, best = null, bd = 1e9;
    stations().forEach(function (s) {
      if (!test(s)) return;
      var d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d < bd) { bd = d; best = s; }
    });
    return best;
  }
  function ch(c) { return near(function (s) { return s.char === c; }); }
  function bunned(i) { return CS.hasBun(i); }
  function messy(p) {
    var s = p.sandwich;
    return p.fries || p.cups.length > 0 || !!s && (s.toppings.length + s.sauces.length > 0);
  }

  /* What to do next, from how things stand. Returns {id, text, st}. */
  function goal() {
    var W = CS.WORDS, meat = W.protein, bun = low(W.base), pan = low(W.fryer), h = G().held;
    var spare = function () { return near(function (s) { return s.type === 'counter' && !s.item; }); };
    var plate = near(function (s) { return s.type === 'counter' && s.item && s.item.k === 'plate' && !messy(s.item); });
    var cooked = near(function (s) { return s.type === 'counter' && s.item && s.item.k === 'friedChicken'; });
    var pot = near(function (s) { return s.type === 'fryer' && s.cook && (s.item.k === 'rawChicken' || s.item.k === 'friedChicken'); });
    var ready = pot && pot.cook.stage === 'done';

    if (h) {
      if (h.k === 'rawChicken') return { id: 'fry', text: 'Now carry it to the <b>' + pan + '</b> and ' + use() + ' to drop it in. Mind the sizzle!', st: near(function (s) { return s.type === 'fryer' && !s.item; }) };
      if (h.k === 'friedChicken') {
        if (plate && bunned(plate.item) && !plate.item.sandwich.chicken) return { id: 'dress', text: 'Lovely and golden! Pop the ' + meat + ' onto the <b>' + bun + '</b>.', st: plate };
        return { id: 'rest', text: 'Rest the ' + meat + ' on a <b>counter</b> for a moment. We need a plate and a ' + bun + ' first.', st: spare() };
      }
      if (h.k === 'plate' && !messy(h)) {
        if (!bunned(h)) return { id: 'bun', text: 'Next, a <b>' + bun + '</b>. Hold the plate and ' + use() + ' at the ' + bun + 's.', st: ch('B') };
        if (h.sandwich.chicken) return { id: 'serve', text: 'It matches the ticket exactly. Take it to the <b>window</b> and serve it!', st: ch('S') };
        if (cooked) return { id: 'gather', text: 'Pick the ' + meat + ' up onto the ' + bun + '.', st: cooked };
        if (ready) return { id: 'scoop', text: 'Ding! It is golden. Hold the plate at the <b>' + pan + '</b> and ' + use() + ' to lift the ' + meat + ' straight onto the ' + bun + '.', st: pot };
        if (pot) return { id: 'wait', text: 'Nearly there. Keep hold of the plate and watch the green bar over the ' + pan + ' fill up...', st: pot };
        return { id: 'set', text: 'Set the plate down on a <b>counter</b>. You need free wings to lift the ' + meat + '.', st: spare() };
      }
      return { id: 'bin', text: 'Oops, this order does not need that. Mistakes go in the <b>trash</b>. It happens to every chef!', st: ch('X') };
    }
    if (plate && bunned(plate.item) && plate.item.sandwich.chicken) return { id: 'pickup', text: 'One finished sandwich! Pick the <b>plate</b> up.', st: plate };
    if (!pot && !cooked) return { id: 'crate', text: 'First, some ' + meat + '. Walk up to the <b>' + low(CS.STATION_LABELS.K) + ' crate</b> and ' + use() + '.', st: ch('K') };
    if (!plate) return { id: 'plate', text: 'While that sizzles, take a <b>plate</b> from the stack.', st: ch('P') };
    if (!bunned(plate.item)) return { id: 'lift', text: 'Pick that plate back up. It wants a ' + bun + '.', st: plate };
    if (cooked) return { id: 'grab', text: 'Pick up the ' + meat + ', then add it to the plate.', st: cooked };
    if (ready) return { id: 'out', text: 'Ding! It is golden. <b>Lift it out</b> of the ' + pan + '.', st: pot };
    return { id: 'wait', text: 'Nearly there. Watch the green bar over the ' + pan + ' fill up...', st: pot };
  }

  /* ---------------------------------------------------- the first shift */
  function order() { return CS.orders.list[0]; }

  function lesson(dt) {
    var S = G(), W = CS.WORDS, led = CS.econ.ledger, P = CS.game.player, skip = 'SKIP TUTORIAL';
    var pot = stations().some(function (s) { return s.type === 'fryer' && s.cook; });
    L.t += dt;
    if (L.step === 'walk') {
      L.gone += Math.hypot(P.x - L.x, P.z - L.z); L.x = P.x; L.z = P.z;
      if (L.gone > 3.5) go('order');
      return { id: 'walk', skip: skip, text: 'Hello! I am Biscuit, and this is my kitchen. Let us cook one together. ' +
        (CS.platform.coarse ? 'Drag your thumb on the <b>left side</b> of the screen' : 'Use <b>W A S D</b> or the <b>arrow keys</b>') + ' to walk me about.' };
    }
    if (L.step === 'order') {
      if (!order()) CS.orders.spawn(0);
      return { id: 'order', skip: skip, btn: 'NEXT', to: 'cook', el: '#tickets .ticket', text: 'Our first guest! Every order comes with a <b>ticket</b>. This one wants a plain <b>' + low(W.main) + '</b>. Whatever is on the ticket goes on the plate, and nothing else.' };
    }
    if (L.step === 'cook') {
      if (led.served > 0) { go('till'); return null; }
      if (!order()) CS.orders.spawn(0);
      if (pot && !L.told.bar) return { id: 'bar', skip: skip, btn: 'GOT IT', tell: 'bar', el: '#fryers', text: 'This is the <b>cooking timer</b>. It fills up <b style="color:#3f8a2a">green</b> while the food fries. When it dings, lift the food out: the bar turns <b style="color:#b87408">amber</b> and counts down, and at the end of it the food <b style="color:#b8322a">burns</b>.' };
      var g = goal();
      if ((g.id === 'pickup' || g.id === 'serve') && !L.told.wait) {
        // let the bar run down a little, so there is something to see
        var o = order();
        if (o) o.left = Math.max(o.limit * 0.7, o.left - o.limit * 0.12 * dt);
        return { id: 'patience', skip: skip, btn: 'GOT IT', tell: 'wait', el: '#tickets .ticket .bar', text: 'See the bar on the ticket shrinking? That is the customer\'s <b>patience</b>: green is happy, yellow is fidgety, red is nearly out of the door. If it runs out they leave, and you lose the sale.' };
      }
      g.skip = skip;
      return g;
    }
    if (L.step === 'till') {
      if (L.t < 1.6) return null;                 // let the coins land first
      return { id: 'till', skip: skip, btn: 'NEXT', to: 'profit', el: '#scorewrap', text: 'Kerching! The sandwich paid <b>' + CS.money(led.gross - led.tips) + '</b>' +
        (led.tips ? ', and they left a <b>' + CS.money(led.tips) + ' tip</b>' : '') + '. Tips are for being <b>quick</b>: the more patience left, the bigger the tip. Serve a few in a row and your <b>combo</b> makes tips bigger still.' };
    }
    if (L.step === 'profit') return { id: 'profit', skip: skip, btn: 'NEXT', to: 'clock', el: '#tgtBar', text: 'This bar is the <b>rent</b>, ' + CS.money(led.rent) + ' today. It fills as the till does, and turns green once the rent is covered. Everything after that is <b>profit</b> to spend at the shop.' };
    if (L.step === 'clock') return { id: 'clock', skip: skip, btn: 'NEXT', to: 'open', el: '#clockwrap', text: 'Last thing: the <b>shift clock</b>. It counts down while we are open, and goes red for the last 30 seconds. At 0:00 we close and count the money.' };
    return { id: 'open', btn: 'OPEN THE DOORS!', done: true, text: 'That is all there is to it! You are a natural.' + (seen('tut') ? '' : ' Here is <b>' + CS.money(GIFT) + '</b> of pocket money for the shop.') + ' Ready for a real shift? Your clock starts now.' };
  }

  function go(step) { L.step = step; L.t = 0; }

  /* The lesson is over, or skipped: hand the kitchen back and start for real. */
  function openDoors() {
    if (!seen('tut')) {
      CS.econ.state.wallet = Math.round((CS.econ.state.wallet + GIFT) * 100) / 100;
      CS.ui.toast('+' + CS.money(GIFT) + ' POCKET MONEY', 'tip');
      mark('tut');
    }
    L = null; hide();
    CS.orders.halted = false;
    CS.orders.spawnTimer = CS.orders.list.length ? 6 : 1.5;
    CS.orders.list.forEach(function (o) { o.left = o.limit; });
    G().time = G().level.seconds;
    CS.staff.spawn();
  }

  /* ------------------------------------------------- the first shopping trip */
  function shopTour() {
    var skip = 'SKIP', E = CS.econ, apron = E.upgrade('apron');
    if (L.step === 'wallet') return { id: 'wallet', card: true, skip: skip, btn: 'NEXT', to: 'buy', el: '#sHead', text: 'Welcome to the shop! This is your <b>wallet</b>. After every shift, whatever is left over once the rent is paid goes in here.' };
    if (L.step === 'buy') {
      if (E.has('apron')) { go('helpers'); return null; }
      var can = E.canBuy(apron).ok;
      return { id: 'buy' + can, card: true, skip: skip, btn: can ? '' : 'NEXT', to: 'helpers', el: '[data-buy="apron"]', text: can
        ? 'The price is on the button: <b>green</b> means you can afford it. Go on, buy the <b>Lucky Apron</b>! It makes every customer a little more patient, for good.'
        : 'The price is on every button. If you are short, it tells you <b>how much more</b> you need, so you know what to save for. The Lucky Apron is a good first buy.' };
    }
    if (L.step === 'helpers') return { id: 'helpers', card: true, skip: skip, btn: 'NEXT', to: 'skills', el: '#sStaff .buyrow', text: 'Bigger money can hire <b>helpers</b> to cook alongside you. Each is sent by a boss you have fed, and the first is Clucky, once you have fed the Henhouse Herd.' };
    if (L.step === 'skills') return { id: 'skills', card: true, skip: skip, btn: 'NEXT', to: 'out', el: '#sChef .buyrow', text: 'Every order I serve earns me <b>XP</b>. When I level up, spend the <b>skill point</b> here. Skills are free!' };
    return { id: 'out', card: true, btn: 'THANK YOU, BISCUIT!', done: true, el: '#sOpen', text: 'When you are done, head back <b>to the map</b> and walk me to the next plate. New toppings and sauces turn up as we travel. Let us go and find her!' };
  }

  /* --------------------------------------------------- something new today */
  function fresh(dt) {
    var u = L.item, h = G().held, id = u.id.indexOf('cup:') === 0 ? u.id.slice(4) : u.id;
    L.t += dt;
    if (h) {
      var s = h.sandwich, cup = u.id === 'ketchup' || u.id !== id;
      var used = u.id === 'fries' ? h.k === 'rawFries' : cup ? h.k === 'cup' && h.sauce === id
        : !!s && (s.toppings.indexOf(id) >= 0 || s.sauces.indexOf(id) >= 0);
      if (used) { T.stop(); return null; }
    }
    // cups come first, then the bottle to fill them at
    var at = u.st.length > 1 && h && h.k === 'cup' ? u.st[1] : u.st[0];
    var out = { id: 'fresh' + u.id, st: ch(at), text: '<b>NEW: ' + u.name + '!</b> ' + u.how, btn: 'GOT IT', tell: 'fresh' };
    if (L.told.fresh || L.t > 20) { out.quiet = true; if (L.t > 60) { T.stop(); return null; } }
    return out;
  }

  /* -------------------------------------------------------------- module */
  var now = null;
  var T = CS.tutorial = {
    /* True while the first lesson has the kitchen: the clock and everyone's
       patience hold still, and nothing burns. */
    active: function () { return !!L && L.kind === 'lesson'; },

    /* Asked for from the front page or the first level's card. */
    replay: function () {
      again = true;
      var s = CS.econ.state.seen, i = s.indexOf('shop');
      if (i >= 0) s.splice(i, 1);
    },

    /* A shift is starting. */
    begin: function (level) {
      T.stop();
      build();
      if (level.n === 1 && (again || (!seen('tut') && !CS.econ.done(1)))) {
        var P = CS.game.player;
        L = { kind: 'lesson', phase: 'play', step: 'walk', t: 0, gone: 0, x: P.x, z: P.z, told: {} };
        CS.orders.halted = true;
        CS.staff.clear();                         // no helping! this one is yours
      } else if (level.fresh && !CS.econ.done(level.n)) {
        L = { kind: 'fresh', phase: 'play', item: level.fresh, t: 0, told: {} };
      }
      again = false;
      return !!L && L.kind === 'lesson';
    },

    /* The shift is over: if they have not been shopping yet, show the way. */
    afterShift: function () {
      T.stop();
      if (seen('tut') && !seen('shop')) L = { kind: 'toShop', phase: 'over', t: 0, told: {} };
    },
    shop: function () {
      T.stop();
      build();
      if (seen('tut') && !seen('shop')) L = { kind: 'shop', phase: 'shop', step: 'wallet', t: 0, told: {} };
    },

    stop: function () { L = null; now = null; hide(); },

    skip: function () {
      if (!L) return;
      if (L.kind === 'lesson') openDoors();
      else { if (L.kind === 'shop') mark('shop'); T.stop(); }
    },

    /* The bubble's button. Returns false if there was nothing to press. */
    next: function () {
      if (!L || !now || !now.btn || now.quiet) return false;
      CS.audio.pick();
      if (now.tell) L.told[now.tell] = true;
      if (now.to) go(now.to);
      if (now.done) { if (L.kind === 'lesson') openDoors(); else { mark('shop'); T.stop(); } }
      return true;
    },

    update: function (dt) {
      if (!L) return;
      if (G().phase !== L.phase) { hide(); return; }
      var what = L.kind === 'lesson' ? lesson(dt) : L.kind === 'shop' ? shopTour() : L.kind === 'fresh' ? fresh(dt)
        : { id: 'toShop', card: true, el: '#shopBtn', text: 'Our first shift! Let us see what the <b>shop</b> has. Tap here.' };
      now = what;
      if (!what) { hide(); return; }
      if (what.quiet) { box.classList.add('hidden'); shown = ''; }
      else {
        var changed = shown !== what.id;
        say(what);
        if (changed && what.card && what.el) {
          var el = document.querySelector(what.el);
          if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' });
        }
      }
      point(what);
    }
  };
})(window.CS);
