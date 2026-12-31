/* All DOM work: ticket rail, held-item card, hint line, toasts and screens. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var el = {}, ticketEls = {}, lastRailH = -1;

  function $(id) { return document.getElementById(id); }
  function chip(id) {
    var i = CS.ING[id];
    return '<span class="chip"><span class="sw" style="background:' + i.css + '"></span>' + i.label + '</span>';
  }

  function ticketHTML(o) {
    var h = '<div class="thead"><span class="face" style="background:' + o.css + '"></span>' +
      (o.boss ? '&#9819; COURSE ' + o.course : 'ORDER #' + String(o.id).padStart(2, '0')) +
      '</div><div class="tbody">';

    if (o.sandwich) {
      var two = o.sandwich.double;
      h += '<div class="line"><span class="bullet">&#9656;</span><span>' + (two ? '<b class="dbl">DOUBLE</b> ' : '') + CS.WORDS.main + '</span></div>';
      if (two) h += '<div class="sub dblsub">2 ' + CS.WORDS.base.toLowerCase() + 's + 2 ' + CS.WORDS.protein + '</div>';
      var extras = o.sandwich.toppings.concat(o.sandwich.sauces);
      h += '<div class="sub">' + (extras.length ? extras.map(chip).join('') : two ? '' : '<i>plain</i>') + '</div>';
    }
    if (o.fries) h += '<div class="line"><span class="bullet">&#9656;</span><span>' + CS.WORDS.side + '</span></div>';
    if (o.cups.length) {
      h += '<div class="line"><span class="bullet">&#9656;</span><span>' + o.cups.length +
        ' ' + (o.cups.length > 1 ? CS.WORDS.cups : CS.WORDS.cup) + '</span></div>';
      h += '<div class="sub">' + o.cups.map(chip).join('') + '</div>';
    }
    h += '</div><div class="bar"><i style="width:100%"></i></div>';
    return h;
  }

  CS.ui = {
    init: function () {
      ['clock', 'score', 'combo', 'day', 'dayName', 'tgtBar', 'tgtLabel', 'fryers',
        'dashBar', 'flapPips', 'tDash', 'tJump',
        'tickets', 'heldName', 'heldDetail', 'hint', 'hintText',
        'toasts', 'screen', 'btnMute', 'btnPix', 'btnHelp', 'btnCam',
        'loading', 'hud', 'chefLv', 'xpBar']
        .forEach(function (id) { el[id] = $(id); });
    },

    /* Biscuit's level and how far he is through it. */
    setChef: function (c) {
      if (!el.chefLv) return;
      el.chefLv.textContent = 'Lv ' + c.level;
      var f = CS.clamp(c.xp / CS.xpToNext(c.level), 0, 1);
      el.xpBar.firstElementChild.style.width = (f * 100).toFixed(1) + '%';
    },

    /* Feather Frenzy: hidden until learnt, then a meter that drains while it
       runs and refills while it recharges. */
    /* One of the chef's powers: 'frenzy', 'fruit' or 'freeze'. */
    setPower: function (id, known, frac, live) {
      var w = $(id + 'Wrap'), b = $({ frenzy: 'tPower', fruit: 'tFruit', freeze: 'tFreeze' }[id]);
      if (w) w.classList.toggle('hidden', !known);
      if (b) {
        b.classList.toggle('hidden', !known);
        b.classList.toggle('live', live);
        b.classList.toggle('cool', !live && frac < 1);
      }
      if (!known || !w) return;
      var m = w.querySelector('.m');
      m.className = 'm' + (live ? ' live' : (frac >= 1 ? ' ready' : ''));
      m.firstElementChild.style.width = (CS.clamp(frac, 0, 1) * 100).toFixed(0) + '%';
    },
    /* The edges of the screen while a power is working: golden, or frosted. */
    setGlow: function (gold, ice) {
      document.body.classList.toggle('goldtime', gold);
      document.body.classList.toggle('icetime', ice);
    },

    setLevel: function (lv) {
      el.day.textContent = lv.code;
      el.dayName.textContent = lv.name;
      el.tgtLabel.textContent = 'rent ' + CS.money(lv.rent);
    },

    /* The till bar fills as the day's takings close on what the day costs --
       rent plus wages. Full means you are trading at a profit. */
    setTarget: function (took, owed) {
      var f = CS.clamp(took / Math.max(0.01, owed), 0, 1);
      el.tgtBar.firstElementChild.style.width = (f * 100).toFixed(1) + '%';
      el.tgtBar.className = 'tgt' + (took >= owed ? ' done' : '');
      el.tgtLabel.textContent = took >= owed
        ? 'in profit'
        : 'owes ' + CS.money(owed - took);
    },

    setMoves: function (dashReady, flaps, maxFlaps, airborne) {
      // on-screen buttons double as the readout on phones
      if (el.tDash) el.tDash.classList.toggle('cool', dashReady < 1);
      if (el.tJump) {
        var label = !airborne ? 'JUMP'
          : (flaps > 0 ? 'FLAP ' + new Array(flaps + 1).join('•') : 'GLIDE');
        if (el.tJump.textContent !== label) el.tJump.textContent = label;
      }
      el.dashBar.className = 'm' + (dashReady >= 1 ? ' ready' : '');
      el.dashBar.firstElementChild.style.width = (dashReady * 100).toFixed(0) + '%';
      if (el.flapPips.children.length !== maxFlaps) {
        var h = '';
        for (var i = 0; i < maxFlaps; i++) h += '<div class="pip"></div>';
        el.flapPips.innerHTML = h;
      }
      for (var j = 0; j < maxFlaps; j++) {
        el.flapPips.children[j].className = 'pip' + (j < flaps ? ' on' : '');
      }
    },

    /* Live read-out of each fryer, so the oil is never a surprise. */
    setFryers: function (rows) {
      if (!rows.length) { el.fryers.classList.add('hidden'); return; }
      el.fryers.classList.remove('hidden');
      var html = '';
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        html += '<div class="fry' + (r.empty ? ' idle' : '') + '">' +
          '<div class="n">' + r.label + '</div>' +
          '<div class="m"><i style="width:' + (r.t * 100).toFixed(0) + '%;background:' + r.color + '"></i></div>' +
          '</div>';
      }
      el.fryers.innerHTML = html;
    },

    setClock: function (sec) {
      sec = Math.max(0, Math.ceil(sec));
      var m = Math.floor(sec / 60), s = sec % 60;
      el.clock.textContent = m + ':' + (s < 10 ? '0' : '') + s;
      el.clock.className = 'v' + (sec <= 30 ? ' hot' : '');
    },
    setScore: function (n) { el.score.textContent = CS.money(n); },
    setCombo: function (c) {
      el.combo.textContent = 'x' + (Math.round(c * 100) / 100);
      el.combo.className = 'v' + (c > 1.01 ? ' gold' : '');
    },

    setHeld: function (item) {
      el.heldName.textContent = CS.itemLabel(item);
      var d = '';
      if (item && item.k === 'plate') {
        if (item.sandwich) {
          var sw = item.sandwich;
          d += sw.noBun ? 'Needs a ' + CS.WORDS.base.toLowerCase() : sw.chicken ? CS.WORDS.mainDone : CS.WORDS.mainBare;
          if (sw.bun2 || sw.chicken2) d += '<br>' + (CS.isDouble(sw) ? 'DOUBLE: 2 ' + CS.WORDS.base.toLowerCase() + 's, 2 ' + CS.WORDS.protein
            : sw.bun2 ? '2 ' + CS.WORDS.base.toLowerCase() + 's, needs more ' + CS.WORDS.protein : '2 ' + CS.WORDS.protein + ', needs a 2nd ' + CS.WORDS.base.toLowerCase());
          var ex = item.sandwich.toppings.concat(item.sandwich.sauces);
          if (ex.length) d += '<br>' + ex.map(chip).join('');
        }
        if (item.fries) d += (d ? '<br>' : '') + CS.WORDS.sideOn;
        if (item.cups.length) d += (d ? '<br>' : '') + item.cups.map(chip).join('');
      } else if (item && item.k === 'cup' && item.sauce) {
        d = chip(item.sauce);
      }
      el.heldDetail.innerHTML = d;
    },

    setHint: function (res) {
      if (!res) { el.hint.classList.add('hidden'); return; }
      el.hint.classList.remove('hidden');
      el.hint.className = 'panel' + (res.ok ? '' : ' blocked');
      el.hintText.textContent = res.text;
    },

    renderTickets: function (list) {
      var seen = {};
      list.forEach(function (o, i) {
        seen[o.id] = true;
        var t = ticketEls[o.id];
        if (!t) {
          var d = document.createElement('div');
          d.className = 'ticket' + (o.boss ? ' boss' : '');
          d.innerHTML = ticketHTML(o);
          el.tickets.appendChild(d);
          t = ticketEls[o.id] = { root: d, fill: d.querySelector('.bar i'), bar: d.querySelector('.bar') };
        }
        if (t.root.parentNode !== el.tickets) el.tickets.appendChild(t.root);
        // keep DOM order matching queue order
        var want = el.tickets.children[i];
        if (want !== t.root) el.tickets.insertBefore(t.root, want || null);

        var f = CS.clamp(o.left / o.limit, 0, 1);
        t.fill.style.width = (f * 100).toFixed(1) + '%';
        t.bar.className = 'bar' + (f < 0.3 ? ' bad' : (f < 0.6 ? ' warn' : ''));
        t.root.classList.toggle('urgent', f < 0.16);
      });

      Object.keys(ticketEls).forEach(function (id) {
        if (!seen[id]) {
          var t = ticketEls[id];
          t.root.classList.add('dying');
          setTimeout(function () { if (t.root.parentNode) t.root.parentNode.removeChild(t.root); }, 300);
          delete ticketEls[id];
        }
      });

      // phone layout stacks the next HUD row directly under the rail, and the
      // rail's height depends on how fussy the current tickets are
      var h = el.tickets.offsetHeight;
      if (h !== lastRailH) {
        lastRailH = h;
        document.documentElement.style.setProperty('--ticketH', h + 'px');
      }
    },

    clearTickets: function () {
      el.tickets.innerHTML = '';
      ticketEls = {};
      lastRailH = -1;
    },

    toast: function (msg, type) {
      var d = document.createElement('div');
      d.className = 'toast ' + (type || 'info');
      d.textContent = msg;
      el.toasts.appendChild(d);
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1750);
    },

    setHudVisible: function (v) { el.hud.style.display = v ? '' : 'none'; },
    /* The loading screen: how far along (0..1) and what is being done. The
       page itself fills the first stretch as the files arrive. */
    progress: function (k, label) {
      var b = document.getElementById('loadBar'), t = document.getElementById('loadText');
      if (b) b.style.transform = 'scaleX(' + k + ')';
      if (t && label) t.textContent = label + '\u2026';
    },
    showLoading: function (label) {
      el.loading.classList.add('brief');          // no bar: there is only the one wait
      CS.ui.progress(1, label);
      el.loading.classList.remove('hidden');
    },
    hideLoading: function () { el.loading.classList.add('hidden'); },
    setMuteLabel: function (m) { el.btnMute.textContent = 'SOUND: ' + (m ? 'OFF' : 'ON'); },
    setPixLabel: function (n) { el.btnPix.textContent = 'PIXEL: ' + n + 'X'; },
    setCamLabel: function (n) { el.btnCam.textContent = 'VIEW: ' + n.toUpperCase(); },

    /* ------------------------------------------------------------ screens */
    showScreen: function (html, extra) {
      el.screen.innerHTML = '<div class="card' + (extra ? ' ' + extra : '') + '">' + html + '</div>';
      el.screen.classList.remove('hidden');
      // a boss card sits low, over a clear backdrop, so you can see the boss
      el.screen.classList.toggle('cine', !!extra && extra.indexOf('bosscard') >= 0);
      return el.screen.querySelector('.card');
    },
    hideScreen: function () { el.screen.classList.add('hidden'); el.screen.classList.remove('cine'); el.screen.innerHTML = ''; },

    howToHTML: function () {
      var touch = CS.platform && CS.platform.coarse;
      var controls = touch
        ? '<li>Drag the <b>left half</b> — waddle</li>' +
          '<li><b>USE</b> — work the station you are next to</li>' +
          '<li><b>Pinch</b> — zoom in and out</li>' +
          '<li>Drag the <b>right side</b> — look round the dining room</li>' +
          '<li><b>JUMP</b> — hop; tap again to <b>flap</b></li>' +
          '<li>Hold <b>JUMP</b> falling — glide</li>' +
          '<li><b>DASH</b> — burst forward</li>' +
          '<li><b>FRENZY</b> — Feather Frenzy, once learnt</li>' +
          '<li><b>FRUIT</b>, <b>FREEZE</b> — powers won from bosses</li>'
        : '<li><b>WASD</b> / arrows — waddle</li>' +
          '<li><b>E</b> — use station</li>' +
          '<li><b>Space</b> — jump, then again to <b>flap</b></li>' +
          '<li><b>Hold Space</b> falling — glide</li>' +
          '<li><b>Shift</b> — dash</li>' +
          '<li><b>Q</b> — Feather Frenzy, once learnt</li>' +
          '<li><b>R</b>, <b>T</b> — powers won from bosses</li>' +
          '<li><b>C</b> — switch camera view</li>' +
          '<li><b>Wheel</b> — zoom; <b>right-drag</b> — look round the dining room</li>' +
          '<li><b>ESC</b> — pause</li>' +
          '<li><b>M</b> mute &nbsp; <b>P</b> pixel size</li>';
      return '' +
        '<div class="cols">' +
        '<div class="col"><h3>CONTROLS</h3><ul>' + controls + '</ul></div>' +
        '<div class="col"><h3>THE LINE</h3><ul>' +
        (CS.isThanksgiving
          ? '<li>Grab a <b>plate</b>, add a <b>dinner roll</b></li>' +
            '<li>Fry <b>turkey</b>, cook <b>mashed potatoes</b></li>' +
            '<li>Spoon on <b>kale</b> &amp; <b>corn</b></li>' +
            '<li>Pour <b>gravy</b> or <b>cranberry</b></li>' +
            '<li>Fill <b>pie crusts</b> for <b>pumpkin pie</b></li>'
          : '<li>Grab a <b>plate</b>, add a <b>bun</b></li>' +
            '<li>Fry <b>chicken</b> &amp; <b>potatoes</b></li>' +
            '<li>Stack <b>toppings</b> &amp; <b>sauces</b></li>' +
            '<li>Fill <b>cups</b> at the sauce bottles</li>') +
        '<li>Hand it through the <b>window</b></li>' +
        '</ul></div>' +
        '<div class="col"><h3>WATCH OUT</h3><ul>' +
        '<li>Leave food frying and it <b>burns</b></li>' +
        '<li>Bin mistakes in the <b>trash</b></li>' +
        '<li>Ticket must match <b>exactly</b></li>' +
        '<li>Fast serves build a <b>combo</b></li>' +
        '</ul></div>' +
        '<div class="col"><h3>GROWING</h3><ul>' +
        '<li>Run about the <b>world</b> and hunt for golden eggs</li>' +
        '<li>Feed the <b>boss</b> to clear the clouds</li>' +
        '<li>Orders earn Biscuit <b>XP</b></li>' +
        '<li>Level up, spend <b>skill points</b></li>' +
        '<li>Feed bosses to meet new <b>helpers</b></li>' +
        '</ul></div>' +
        '</div>';
    },

    /* `saved` is the shop on disk, if there is one, so the front page can
       offer to carry on rather than silently resuming or silently wiping. */
    showStart: function (onStart, onFresh, saved, onTutorial) {
      var c = this.showScreen(
        (CS.isThanksgiving
          ? '<h1 class="tgtitle"><small>THANKSGIVING</small>CHICKEN SANDY</h1>' +
            '<h2>&#127810; NOVEMBER SPECIAL &#183; GOBBLE GOBBLE &#127810;</h2>' +
            '<p>Fried turkey, mashed potatoes, kale, corn, gravy or cranberry, and pumpkin pie. ' +
            'You are still a chicken. The turkeys are relieved.</p>'
          : '<h1>CHICKEN SANDY</h1>' +
            '<h2>&#9829; GOOD FOOD &#183; HAPPY CHICKEN &#9829;</h2>' +
            '<p>Twelve lands. Twelve hungry bosses. One princess to rescue. You are the chef. You are also a chicken.</p>') +
        (CS.daylight ? '<p class="timeofday">' + CS.daylight.greeting() + '</p>' : '') +
        (saved
          ? '<p style="color:var(--gold)">Biscuit is at ' + CS.levelTag(saved.reached) + ', ' + CS.worldOf(saved.reached).name +
            ', with ' + CS.money(saved.wallet) + ' in the till.</p>'
          : '') +
        this.howToHTML() +
        '<button class="big" id="startBtn">' +
          (saved ? 'CARRY ON &#9656;' : 'BEGIN THE ADVENTURE') + '</button>' +
        (saved ? '<button class="btn" id="tutBtn" style="margin-left:10px">TUTORIAL</button><button class="btn" id="freshBtn" style="margin-left:10px">NEW STORY</button>' : ''));
      c.querySelector('#startBtn').onclick = onStart;
      var f = c.querySelector('#freshBtn');
      if (f) f.onclick = onFresh;
      if (saved) c.querySelector('#tutBtn').onclick = onTutorial;
      this.setHudVisible(false);
    },

    /* Shown before every shift: what is new, how long, and what it takes to pass. */
    showLevelIntro: function (lv, onStart, onBack, onTutorial) {
      var unlocks = (lv.unlocks && lv.unlocks.length)
        ? '<div class="col" style="flex:1 1 100%"><h3>' +
          'NEW FROM HERE</h3><ul>' +
          lv.unlocks.map(function (u) { return '<li>&#9656; <b>' + u + '</b></li>'; }).join('') +
          '</ul></div>'
        : '';
      var howto = lv.howto
        ? '<div class="col" style="flex:1 1 100%"><h3>HOW TO</h3><ul><li>' + lv.howto + '</li></ul></div>'
        : '';
      var crew = CS.econ.crew();
      var crewLine = crew.length
        ? '<p style="color:var(--gold)">On shift: ' + crew.map(function (h) {
            return h.name + ' the ' + h.role;
          }).join(', ') + '</p>'
        : '';
      var mins = Math.floor(lv.seconds / 60), secs = lv.seconds % 60;
      var b = lv.world.boss, left = CS.SPOTS - 1 - lv.spot;
      var bossLine = '<p class="nextboss">&#9819; ' + b.name + ' is <b>' + left + ' plate' + (left > 1 ? 's' : '') + '</b> away</p>' +
        (lv.world.perk.text ? '<p class="perk">' + lv.world.perk.text + '</p>' : '');
      var c = this.showScreen(
        '<div class="bossflag" style="--boss:' + lv.world.css + '">' + lv.world.name.toUpperCase() + ' &#183; ' + lv.code + '</div>' +
        '<h1>' + lv.name.toUpperCase() + '</h1>' +
        '<p>' + lv.tag + '</p>' + crewLine + bossLine +
        '<div class="cols">' + unlocks + howto +
        '<div class="col"><h3>THE SHIFT</h3><ul>' +
        '<li>Length: <b>' + mins + ':' + (secs < 10 ? '0' : '') + secs + '</b></li>' +
        '<li>Rent: <b>' + CS.money(lv.rent) + '</b></li>' +
        (CS.econ.wageRange().max > 0
          ? '<li>Wages: <b>' + CS.money(CS.econ.wageRange().min) + '+</b>, a share of takings</li>'
          : '') +
        '<li>Tickets at once: <b>' +
          Math.min(CS.MAX_ORDERS_CAP, lv.maxOrders + CS.econ.mod('orders')) + '</b></li>' +
        '</ul></div>' +
        '<div class="col"><h3>REMINDERS</h3><ul>' +
        (CS.platform && CS.platform.coarse
          ? '<li><b>USE</b> works the highlighted station</li>' +
            '<li>Drag the <b>left half</b> to waddle</li>'
          : '<li><b>E</b> uses the highlighted station</li>' +
            '<li><b>C</b> switches camera</li>') +
        '<li>Fast serves build the <b>combo</b></li>' +
        '</ul></div>' +
        '</div>' +
        '<div class="krow"><button class="btn" id="backBtn">&#9666; MAP</button>' +
        (onTutorial ? '<button class="btn" id="tutBtn">TUTORIAL</button>' : '') + '<button class="big" id="goBtn">OPEN UP</button></div>');
      if (onTutorial) c.querySelector('#tutBtn').onclick = onTutorial;
      c.querySelector('#goBtn').onclick = onStart;
      c.querySelector('#backBtn').onclick = onBack;
      this.setHudVisible(false);
    },

    /* End of trading: the day's receipt. Sales are itemised because where the
       money came from is the thing that tells you what to buy next -- a day
       carried by sauce cups wants a Squish, not another fryer. */
    showLevelResult: function (lv, L, opened, onMap, onRetry, onShop) {
      var stars = CS.econ.stars(L);
      var starRow = '';
      for (var j = 0; j < 3; j++) {
        starRow += '<span style="color:' + (j < stars ? 'var(--gold)' : '#4a5068') + '">&#9733;</span>';
      }

      function line(label, n, cls) {
        return '<div class="scoreline"><span>' + label + '</span><span' +
          (cls ? ' class="' + cls + '"' : '') + '>' + n + '</span></div>';
      }
      function sale(label, count, money) {
        if (!count) return '';
        return line(count + ' &#215; ' + label, CS.money(money));
      }

      var body =
        sale(CS.WORDS.mainLine, L.lines.sandwich, L.revenue.sandwich) +
        sale(CS.isThanksgiving ? 'side' : 'topping', L.lines.topping, L.revenue.topping) +
        sale(CS.isThanksgiving ? 'gravy &amp; cranberry' : 'sauce', L.lines.sauce, L.revenue.sauce) +
        sale(CS.WORDS.sideLine, L.lines.fries, L.revenue.fries) +
        sale(CS.WORDS.cupLine, L.lines.cup, L.revenue.cup) +
        (L.tipCount ? line('tips (' + L.tipCount + ')', CS.money(L.tips), 'tipval') : '') +
        (L.waste > 0 ? line('waste &amp; walkouts', '-' + CS.money(L.waste), 'badval') : '') +
        '<div class="scoreline rule"><span>TAKINGS</span><span>' + CS.money(L.net) + '</span></div>' +
        line('rent', '-' + CS.money(L.rent)) +
        (L.wages > 0 ? line('wages', '-' + CS.money(L.wages)) : '') +
        '<div class="scoreline rule big-line"><span>PROFIT</span><span class="' +
          (L.passed ? 'tipval' : 'badval') + '">' + CS.money(L.profit) + '</span></div>' +
        line(L.passed ? 'banked' : 'banked (never less than nothing)',
          CS.money(L.banked)) +
        line('in the wallet', CS.money(CS.econ.state.wallet));

      /* Every way forward is always offered. Walking on is the default even
         after a bad shift -- the shop is yours and nobody is taking it off
         you -- but the same plate can be cooked again for more stars. */
      var c = this.showScreen(
        '<h1>' + (L.passed ? lv.name.toUpperCase() + ' DONE' : 'A SLOW SHIFT') + '</h1>' +
        '<div class="rank" style="letter-spacing:8px">' + starRow + '</div>' +
        '<h2>' + (L.passed
          ? (stars === 3 ? 'The queue is singing your name.'
            : stars === 2 ? 'Solid shift. Barely a burnt nugget.'
              : 'Scraped through. The rent is rising.')
          : 'You took ' + CS.money(L.net) + ' and owed ' + CS.money(L.outgoings) +
            '. The shop is still yours.') + '</h2>' +
        '<div class="receipt">' + body + '</div>' +
        '<div class="scoreline small"><span>' + L.served + ' served, ' +
          L.missed + ' walked out, ' + L.burnt + ' burnt</span></div>' +
        (opened ? '<p class="nextboss">The way to <b>' + CS.levelTag(lv.n + 1) + '</b> is open!</p>'
          : L.served ? '' : '<p class="nextboss">Serve at least one customer to open the way on.</p>') +
        '<div class="krow">' +
        '<button class="btn" id="retryBtn">COOK AGAIN</button>' +
        '<button class="btn" id="shopBtn">SHOP</button>' +
        '<button class="big" id="nextBtn">TO THE MAP &#9656;</button>' +
        '</div>');
      c.querySelector('#nextBtn').onclick = onMap;
      c.querySelector('#retryBtn').onclick = onRetry;
      c.querySelector('#shopBtn').onclick = onShop;
      this.setHudVisible(false);
    },

    /* A boss day's card: who has come to be fed, why, and what
       they want. It sits low over a clear backdrop, so the boss landing in
       the dining room is in view the whole time you read it. */
    showBossIntro: function (lv, onStart, onBack) {
      var b = lv.boss;
      var mins = Math.floor(lv.seconds / 60), secs = lv.seconds % 60;
      var him = (b.pron || 'them').toUpperCase();
      var c = this.showScreen(
        '<div class="bossflag" style="--boss:' + b.css + '">&#9819; BOSS OF ' + lv.world.name.toUpperCase() + '</div>' +
        '<h1>' + b.fullName.toUpperCase() + '</h1>' +
        '<h2>' + b.title.toUpperCase() + '</h2>' +
        '<div class="story">' + b.story.map(function (s) { return '<p>' + s + '</p>'; }).join('') + '</div>' +
        '<div class="cols">' +
        '<div class="col"><h3>' + b.quirk.name.toUpperCase() + '</h3><ul><li>' + b.quirk.text + '</li></ul></div>' +
        '<div class="col"><h3>THE FEAST</h3><ul>' +
        '<li>Courses to serve: <b>' + b.courses + '</b></li>' +
        '<li>On the rail at once: <b>' + b.atOnce + '</b></li>' +
        '<li>Time: <b>' + mins + ':' + (secs < 10 ? '0' : '') + secs + '</b> &#183; no rent today</li>' +
        '<li>A cold course makes ' + him.toLowerCase() + ' <b>hungrier</b></li>' +
        '<li>Bounty: <b>' + CS.money(b.bounty) + '</b>' +
          (CS.econ.has(b.trophy.id) ? '' : ' + <b>' + b.trophy.name + '</b>') + '</li>' +
        (b.gift && !CS.econ.has(b.gift.id) ? '<li>' + (b.gift.staff ? 'Sends new help' : 'A gift') + ': <b>' + b.gift.name + '</b></li>' : '') +
        '</ul></div>' +
        '</div>' +
        '<div class="krow"><button class="btn" id="backBtn">&#9666; MAP</button><button class="big" id="goBtn">FEED ' + him + '</button></div>', 'bosscard');
      c.querySelector('#goBtn').onclick = onStart;
      c.querySelector('#backBtn').onclick = onBack;
      this.setHudVisible(false);
    },

    /* The end of a boss day. Fed: the bounty, the trophy, and the next
       piece of the story. Still hungry: you keep every penny you took, and
       can go to the shop to get stronger -- the way on is to feed them. */
    showBossResult: function (lv, L, r, onNext, onRetry, onShop) {
      var b = lv.boss;
      function line(label, n, cls) {
        return '<div class="scoreline"><span>' + label + '</span><span' +
          (cls ? ' class="' + cls + '"' : '') + '>' + n + '</span></div>';
      }
      var body =
        line(L.served + ' course' + (L.served === 1 ? '' : 's') + ' served', CS.money(L.gross - L.tips)) +
        (L.tipCount ? line('tips (' + L.tipCount + ')', CS.money(L.tips), 'tipval') : '') +
        (L.waste > 0 ? line('waste &amp; cold courses', '-' + CS.money(L.waste), 'badval') : '') +
        (L.wages > 0 ? line('wages', '-' + CS.money(L.wages)) : '') +
        (L.bounty ? line('&#9819; bounty', CS.money(L.bounty), 'tipval') : '') +
        '<div class="scoreline rule big-line"><span>BANKED</span><span class="tipval">' + CS.money(L.banked) + '</span></div>' +
        line('in the wallet', CS.money(CS.econ.state.wallet));
      var trophy = r.trophy
        ? '<div class="trophy"><h3>&#127942; TROPHY WON &#183; ' + r.trophy.name.toUpperCase() + '</h3><p>' + r.trophy.blurb + '</p></div>'
        : '';
      if (r.gift) trophy += '<div class="trophy"><h3>&#127873; ' + (r.gift.staff ? (r.gift.friends ? 'NEW HELPERS' : 'NEW HELPER') : 'GIFT') + ' &#183; ' + r.gift.name.toUpperCase() + '</h3><p>' + r.gift.blurb + '</p></div>';
      var who = b.fullName.toUpperCase();
      var c = this.showScreen(
        '<div class="bossflag" style="--boss:' + b.css + '">&#9819; BOSS OF ' + lv.world.name.toUpperCase() + '</div>' +
        '<h1>' + (r.won ? who + ' IS FULL!' : who + ' IS STILL HUNGRY') + '</h1>' +
        '<h2>' + (r.won
          ? 'Every course eaten. ' + b.cheers[b.cheers.length - 1]
          : 'Ate ' + r.ate + ' of ' + r.need + ' courses before closing. Get stronger in the shop and try again.') + '</h2>' +
        trophy +
        '<div class="receipt">' + body + '</div>' +
        '<div class="krow">' +
        '<button class="btn" id="retryBtn">' + (r.won ? 'FEED ' + (b.pron || 'them').toUpperCase() + ' AGAIN' : 'TRY AGAIN') + '</button>' +
        '<button class="btn" id="shopBtn">SHOP</button>' +
        '<button class="big" id="nextBtn">' + (r.first ? 'A GOLDEN FEATHER!' : 'TO THE MAP') + ' &#9656;</button>' +
        '</div>', 'bosscard');
      c.querySelector('#nextBtn').onclick = onNext;
      c.querySelector('#retryBtn').onclick = onRetry;
      c.querySelector('#shopBtn').onclick = onShop;
      this.setHudVisible(false);
    },

    showPause: function (onResume, onQuit) {
      var c = this.showScreen(
        '<h1>PAUSED</h1>' +
        (CS.daylight ? '<p class="timeofday">' + CS.daylight.greeting() + '</p>' : '') +
        this.howToHTML() +
        '<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:12px">' +
        // phones run one fixed camera, so VIEW would be a button that does nothing
        (CS.platform.mobile ? '' : '<button class="btn" id="pCam">VIEW</button>') +
        '<button class="btn" id="pMute">SOUND</button>' +
        '<button class="btn" id="pPix">PIXEL</button>' +
        '</div>' +
        '<button class="big" id="resumeBtn">RESUME</button>' +
        '<button class="big" id="quitBtn" style="margin-left:10px;background:#23345e;border-color:#14203d;box-shadow:inset 0 3px 0 #3f5a96,0 5px 0 #14203d">END RUN</button>');
      c.querySelector('#resumeBtn').onclick = onResume;
      c.querySelector('#quitBtn').onclick = onQuit;
      // settings live here on phones, where the corner buttons are hidden
      var cam = c.querySelector('#pCam');
      var sync = function () {
        if (cam) cam.textContent = document.getElementById('btnCam').textContent;
        c.querySelector('#pMute').textContent = document.getElementById('btnMute').textContent;
        c.querySelector('#pPix').textContent = document.getElementById('btnPix').textContent;
      };
      if (cam) cam.onclick = function () { CS.game.press('cam'); sync(); };
      c.querySelector('#pMute').onclick = function () { CS.game.press('mute'); sync(); };
      c.querySelector('#pPix').onclick = function () { CS.game.press('pixel'); sync(); };
      sync();
    },

    /* Ending a run does not wipe the shop -- it just shuts the doors. The
       save is still there, so CARRY ON picks it straight back up. */
    showQuit: function (onAgain, onWipe) {
      var st = CS.econ.state, cr = st.career;
      var c = this.showScreen(
        '<h1>SHOP CLOSED</h1>' +
        '<h2>' + CS.levelTag(st.reached) + ' ' + CS.worldOf(st.reached).name + ' &#183; ' + CS.money(st.wallet) + ' in the till</h2>' +
        '<div class="receipt">' +
        '<div class="scoreline"><span>Shifts cooked</span><span>' + cr.days + '</span></div>' +
        '<div class="scoreline"><span>Orders served</span><span>' + cr.served + '</span></div>' +
        '<div class="scoreline"><span>Tips taken</span><span class="tipval">' + CS.money(cr.tips) + '</span></div>' +
        '<div class="scoreline"><span>Golden feathers</span><span>' + CS.econ.feathers() + ' of 12</span></div>' +
        '<div class="scoreline"><span>Best shift</span><span>' + CS.money(cr.best) + '</span></div>' +
        '<div class="scoreline rule"><span>LIFETIME TAKINGS</span><span>' + CS.money(cr.earned) + '</span></div>' +
        '</div>' +
        '<button class="big" id="againBtn">BACK TO THE MAP</button>' +
        '<button class="btn" id="wipeBtn" style="margin-left:10px">START A NEW STORY</button>');
      c.querySelector('#againBtn').onclick = onAgain;
      c.querySelector('#wipeBtn').onclick = onWipe;
      this.setHudVisible(false);
    }
  };
})(window.CS);
