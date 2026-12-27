/* The till, the wallet and the save file.

   Money replaced score, so this is the scoreboard now. One day is one trading
   session: CS.econ.open() clears the ledger, the kitchen rings up sales and
   waste into it as they happen, and CS.econ.settle() takes rent and wages off
   the top and moves what is left into the wallet.

   Everything you have bought also lives here, because every one of those
   purchases is a number some other module needs to ask about: CS.econ.mod()
   is the single place that answers "how fast do fryers cook in this shop?". */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var KEY = 'chickenSandy.shop.v1';

  /* Defaults for every modifier a purchase can move. `how` says what buying a
     second one of something does: 'mul' stacks multiplicatively (two 15% cuts
     to the fryer clock compound), 'add' sums, 'max' takes the best. */
  var MODS = {
    fryCook:  { base: 1, how: 'mul' },
    fryGrace: { base: 1, how: 'mul' },
    patience: { base: 1, how: 'mul' },
    cups:     { base: 3, how: 'max' },
    orders:   { base: 0, how: 'add' },
    tips:     { base: 1, how: 'mul' },
    // the bosses' gifts (tales.js)
    wage:       { base: 1, how: 'mul' },     // what the helpers' wages come to
    crewAct:    { base: 1, how: 'mul' },     // how long a helper takes at a station
    crewSpeed:  { base: 1, how: 'mul' },     // how fast the helpers walk
    skillCap:   { base: 0, how: 'add' },     // extra ranks on every one of Biscuit's skills
    happy:      { base: 0, how: 'add' },     // extra happiness in the dining room
    frenzyCool: { base: 1, how: 'mul' }      // Feather Frenzy's recharge time
  };

  function blank() {
    return {
      v: 1,
      wallet: 0,
      reached: 1,       // the newest plate open on the map, 1..CS.LEVEL_COUNT
      at: 1,            // the plate Biscuit is standing on
      done: {},         // level number -> best stars, for every one cooked
      seen: [],         // story beats told: 'p', 'r3' (island uncovered), 'a3' (arrived)
      rescued: false,
      owned: [],        // upgrade ids bought (gear + land)
      stock: {},        // partId -> how many bought but not yet placed
      staff: [],        // [{ kind, training: [id, ...] }]
      layout: null,     // CS.layout.serialize()
      route: 2,         // which order the lands came in when this was saved
      career: { days: 0, served: 0, earned: 0, tips: 0, best: 0 },
      bosses: [],       // ids of the bosses fed, first time round
      decor: { floor: null, wall: null },   // which owned floor and wallpaper are on show
      chef: blankChef()
    };
  }

  /* Biscuit's own progress: experience, level, unspent points, skill ranks. */
  function blankChef() { return { xp: 0, level: 1, points: 0, skills: {} }; }

  /* A shop from before there was a map counted days in one long line. Put it
     on the plate where the same things are being learnt; the shifts behind it
     count as cooked, and the bosses it walked past are still hungry. */
  function fromDays(s, day) {
    s.reached = s.at = day <= 4 ? Math.max(1, day) : day <= 8 ? day + 1 : 11;
    for (var n = 1; n < s.reached; n++) if (!CS.isBossLevel(n)) s.done[n] = 1;
  }

  /* Stella Maris and King Gobstopper changed places on the road. A shop from
     before that keeps the eggs it found in each land, is told both tales in
     the right place, and, if it had got past the fourth boss, is credited
     with Stella: her helpers are wanted from there on. */
  function reroute(s) {
    s.seen = s.seen.filter(function (x) { return s.reached > 25 || !/^[am][34]$/.test(x); }).map(function (x) {
      return x.replace(/^(egg|chest)([34])(?=-|$)/, function (m, k, i) { return k + (7 - i); });
    });
    if (s.reached <= 20 || s.bosses.indexOf('starfish') >= 0) return;
    s.bosses.push('starfish');
    if (s.owned.indexOf('trophy-starfish') < 0) s.owned.push('trophy-starfish');
  }

  function skillDef(id) {
    for (var i = 0; i < CS.SKILLS.length; i++) if (CS.SKILLS[i].id === id) return CS.SKILLS[i];
    return null;
  }

  function upgrade(id) {
    for (var i = 0; i < CS.UPGRADES.length; i++) {
      if (CS.UPGRADES[i].id === id) return CS.UPGRADES[i];
    }
    // a boss's trophy is owned the same way a piece of gear is
    for (var j = 0; j < CS.TROPHIES.length; j++) {
      if (CS.TROPHIES[j].id === id) return CS.TROPHIES[j];
    }
    // and so is the gift each one sends after it
    for (var k = 0; k < (CS.GIFTS || []).length; k++) {
      if (CS.GIFTS[k].id === id) return CS.GIFTS[k];
    }
    return null;
  }

  var E = CS.econ = {
    state: blank(),
    ledger: null,

    upgrade: upgrade,

    /* ---------------------------------------------------------- the save */
    load: function () {
      var raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
      if (!raw) { E.reset(); return false; }
      var d = null;
      try { d = JSON.parse(raw); } catch (e) { d = null; }
      if (!d || d.v !== 1) { E.reset(); return false; }

      var s = blank();
      s.wallet = typeof d.wallet === 'number' && isFinite(d.wallet) ? Math.max(0, d.wallet) : 0;
      if (d.reached === undefined) fromDays(s, parseInt(d.day, 10) || 1);
      else {
        s.reached = CS.clamp(parseInt(d.reached, 10) || 1, 1, CS.LEVEL_COUNT);
        s.at = CS.clamp(parseInt(d.at, 10) || 1, 1, s.reached);
        for (var n in d.done || {}) if (+n >= 1 && +n <= s.reached) s.done[+n] = CS.clamp(parseInt(d.done[n], 10) || 0, 0, 3);
        s.seen = (d.seen || []).filter(function (x) { return typeof x === 'string'; });
        s.rescued = !!d.rescued;
      }
      s.owned = (d.owned || []).filter(upgrade);
      s.bosses = (d.bosses || []).filter(function (id) { return typeof id === 'string'; });
      s.stock = d.stock && typeof d.stock === 'object' ? d.stock : {};
      if (d.route !== 2) reroute(s);
      if (d.decor && typeof d.decor === 'object') {
        ['floor', 'wall'].forEach(function (k) {
          if (s.owned.indexOf(d.decor[k]) >= 0) s.decor[k] = d.decor[k];
        });
      }
      s.staff = (d.staff || []).filter(function (h) { return h && CS.STAFF_DEFS[h.kind]; })
        .map(function (h) { return { kind: h.kind, training: (h.training || []).slice() }; });
      if (d.career) for (var k in s.career) {
        if (typeof d.career[k] === 'number') s.career[k] = d.career[k];
      }
      // saves from before the chef could level up simply start him at 1
      if (d.chef && typeof d.chef === 'object') {
        s.chef.xp = Math.max(0, +d.chef.xp || 0);
        s.chef.level = Math.max(1, parseInt(d.chef.level, 10) || 1);
        s.chef.points = Math.max(0, parseInt(d.chef.points, 10) || 0);
        var sk = d.chef.skills || {};
        CS.SKILLS.forEach(function (def) {
          var r = parseInt(sk[def.id], 10) || 0;
          if (r > 0) s.chef.skills[def.id] = Math.min(def.max + 1, r);
        });
      }
      E.state = s;
      // a shop that fed bosses before they sent gifts gets them now
      CS.WORLDS.forEach(function (w) { if (s.bosses.indexOf(w.boss.id) >= 0) E.grant(w.boss.gift); });

      // The layout has the last word on whether a save is usable: if it will
      // not load cleanly, layout.js falls back to the starting kitchen and we
      // keep the wallet rather than throwing the whole save away.
      CS.layout.load(d.layout);
      // cheese came later: an older kitchen has no board for it yet
      var cheese = upgrade('cheese');
      if (cheese && !E.partCount(cheese) && !CS.layout.addToWall('E')) s.stock.cheese = 1;
      E.state.layout = CS.layout.serialize();
      return true;
    },

    save: function () {
      E.state.layout = CS.layout.serialize();
      try { localStorage.setItem(KEY, JSON.stringify(E.state)); } catch (e) { /* full or private */ }
    },

    reset: function () {
      E.state = blank();
      CS.layout.reset();
      E.state.layout = CS.layout.serialize();
      try { localStorage.removeItem(KEY); } catch (e) {}
    },

    /* ------------------------------------------------------- modifiers */
    mod: function (key) {
      var def = MODS[key];
      if (!def) return 0;
      var v = def.base;
      E.state.owned.forEach(function (id) {
        var u = upgrade(id);
        if (!u || !u.mod || u.mod[key] === undefined) return;
        var m = u.mod[key];
        if (def.how === 'mul') v *= m;
        else if (def.how === 'add') v += m;
        else v = Math.max(v, m);
      });
      // a happy dining room keeps customers waiting longer and tipping more
      if (key === 'patience') v *= 1 + E.happiness() * CS.HAPPY.patience;
      if (key === 'tips') v *= 1 + E.happiness() * CS.HAPPY.tips;
      return v;
    },

    has: function (id) { return E.state.owned.indexOf(id) >= 0; },

    /* How happy the dining room makes people: every piece of decor on show,
       plus a point for each boss trophy in the cabinet. */
    happiness: function () {
      var n = 0;
      E.state.owned.forEach(function (id) {
        var u = upgrade(id);
        if (!u || u.kind !== 'decor' || !u.happy) return;
        if (u.slot && E.state.decor[u.slot] !== id) return;     // owned, but not on show
        n += u.happy;
      });
      return n + E.trophies().length * CS.HAPPY.perTrophy + E.mod('happy');
    },

    /* Put an owned floor or wallpaper on show (or `null` for the original). */
    equip: function (slot, id) {
      if (id && !E.has(id)) return { ok: false, why: 'Not bought yet' };
      E.state.decor[slot] = id || null;
      E.save();
      return { ok: true };
    },

    /* How many of a part the shop has: on the floor plus waiting in the tray. */
    partCount: function (u) {
      return CS.layout.count(u.ch) + (E.state.stock[u.id] || 0);
    },

    /* Can this be bought right now? Covers money, prerequisites and the
       one-of-each rule. Gear, decor and land are one-off; so is kit, except
       the things a busier kitchen genuinely wants more of -- fryers, prep
       counters and plate stacks. A second ketchup bottle only adds walking. */
    canBuy: function (u) {
      if (!u) return { ok: false, why: '' };
      if (u.kind !== 'part' && E.has(u.id)) return { ok: false, why: 'Already fitted' };
      if (u.kind === 'part' && !u.multi && E.partCount(u) > 0) return { ok: false, why: 'IN KITCHEN' };
      if (u.needs && !E.has(u.needs)) {
        var n = upgrade(u.needs);
        return { ok: false, why: 'Needs ' + (n ? n.name : u.needs) + ' first' };
      }
      if (E.state.wallet < u.cost) return { ok: false, why: 'Not enough money' };
      return { ok: true };
    },

    buy: function (id) {
      var u = upgrade(id);
      var can = E.canBuy(u);
      if (!can.ok) return can;
      E.state.wallet = Math.round((E.state.wallet - u.cost) * 100) / 100;
      if (u.kind === 'part') {
        E.state.stock[u.id] = (E.state.stock[u.id] || 0) + 1;
      } else if (u.kind === 'land') {
        E.state.owned.push(u.id);
        CS.layout.unlock(u.region);
      } else {
        E.state.owned.push(u.id);
        if (u.slot) E.state.decor[u.slot] = u.id;     // a new floor goes straight down
      }
      E.save();
      return { ok: true };
    },

    /* The free renovation into the compact kitchen. Wings are sold back at
       what they cost, and any kit the compact room has no place for goes in
       the tray to be placed by hand. */
    renovate: function () {
      if (CS.layout.base === 'compact') return { ok: false, why: 'Already compact' };
      var res = CS.layout.compact(), refund = 0;
      CS.UPGRADES.forEach(function (u) {
        if (u.kind !== 'land' || !E.has(u.id)) return;
        refund += u.cost;
        E.state.owned.splice(E.state.owned.indexOf(u.id), 1);
      });
      var moved = 0;
      for (var ch in res.spare) {
        var part = CS.UPGRADES.filter(function (p) { return p.kind === 'part' && p.ch === ch; })[0];
        if (!part) continue;
        E.state.stock[part.id] = (E.state.stock[part.id] || 0) + res.spare[ch];
        moved += res.spare[ch];
      }
      E.state.wallet = Math.round((E.state.wallet + refund) * 100) / 100;
      E.save();
      return { ok: true, refund: refund, moved: moved };
    },

    /* ------------------------------------------------------------ the chef
       XP lands as it is earned during a shift, but only reaches the disk
       when the day settles -- quitting mid-shift loses it along with the
       till, which keeps the two honest with each other. Returns how many
       levels were gained, so the caller can make a fuss about it. */
    gainXP: function (n) {
      var c = E.state.chef, ups = 0;
      c.xp += Math.max(0, Math.round(n));
      while (c.xp >= CS.xpToNext(c.level)) {
        c.xp -= CS.xpToNext(c.level);
        c.level++;
        c.points++;
        ups++;
      }
      return ups;
    },

    /* The total a skill is worth right now: ranks x its `per`. */
    skill: function (id) {
      var def = skillDef(id);
      return def ? (E.state.chef.skills[id] || 0) * def.per : 0;
    },
    skillRank: function (id) { return E.state.chef.skills[id] || 0; },
    /* How many ranks a skill has: a knight trains one further. */
    /* Is it there to be trained? A boss's power has to be won first. */
    skillOpen: function (id) { var def = skillDef(id); return !!def && (!def.trophy || E.has(def.trophy)); },
    skillMax: function (id) { var def = skillDef(id); return def ? def.max + E.mod('skillCap') : 0; },

    learn: function (id) {
      var def = skillDef(id), c = E.state.chef;
      if (!def) return { ok: false, why: '' };
      var r = c.skills[id] || 0;
      if (!E.skillOpen(id)) return { ok: false, why: 'Feed ' + CS.POWERS[id].from + ' first' };
      if (r >= E.skillMax(id)) return { ok: false, why: 'Mastered' };
      if (c.points < 1) return { ok: false, why: 'Needs a skill point' };
      c.points--;
      c.skills[id] = r + 1;
      E.save();
      return { ok: true };
    },

    /* -------------------------------------------------------------- staff */
    hire: function (kind) {
      var def = CS.STAFF_DEFS[kind];
      if (!def) return { ok: false, why: '' };
      if (E.hired(kind)) return { ok: false, why: 'Already on the payroll' };
      if (!E.canMeet(kind)) return { ok: false, why: 'Feed ' + def.from + ' first' };
      if (E.state.wallet < def.hire) return { ok: false, why: 'Not enough money' };
      E.state.wallet = Math.round((E.state.wallet - def.hire) * 100) / 100;
      E.state.staff.push({ kind: kind, training: [] });
      E.save();
      return { ok: true };
    },

    /* Each helper is sent by a boss, and can be hired once that boss is fed. */
    canMeet: function (kind) {
      var def = CS.STAFF_DEFS[kind];
      return !!def && (!def.boss || E.state.bosses.indexOf(def.boss) >= 0 || E.hired(kind));
    },

    hired: function (kind) {
      return E.state.staff.some(function (h) { return h.kind === kind; });
    },

    train: function (kind, id) {
      var hand = E.state.staff.filter(function (h) { return h.kind === kind; })[0];
      if (!hand) return { ok: false, why: 'Nobody to train' };
      var list = CS.TRAINING[kind] || [], t = null;
      for (var i = 0; i < list.length; i++) if (list[i].id === id) t = list[i];
      if (!t) return { ok: false, why: '' };
      if (hand.training.indexOf(id) >= 0) return { ok: false, why: 'Already trained' };
      if (E.state.wallet < t.cost) return { ok: false, why: 'Not enough money' };
      E.state.wallet = Math.round((E.state.wallet - t.cost) * 100) / 100;
      hand.training.push(id);
      E.save();
      return { ok: true };
    },

    /* A hire's live stats, with their training folded in. staff.js reads this
       rather than CS.STAFF_DEFS directly, so a trained hand is quicker and
       knows more jobs without the AI having to care which is which. */
    crew: function () {
      // anyone whose station sits this season out has the time off, unpaid
      return E.state.staff.filter(function (h) { return CS.crewWanted(h.kind); }).map(function (h) {
        var def = CS.STAFF_DEFS[h.kind];
        var out = {
          kind: h.kind, name: def.name, role: def.role, tint: def.tint,
          wageShare: def.wageShare, wageMin: def.wageMin, wageMax: def.wageMax,
          speed: def.speed, act: def.act, flair: def.flair || 1.3,
          jobs: def.jobs.slice(), training: h.training.slice()
        };
        (CS.TRAINING[h.kind] || []).forEach(function (t) {
          if (h.training.indexOf(t.id) < 0) return;
          if (t.adds) t.adds.forEach(function (j) {
            if (out.jobs.indexOf(j) < 0) out.jobs.push(j);
          });
          if (t.mult) for (var k in t.mult) out[k] *= t.mult[k];
        });
        out.speed *= E.mod('crewSpeed'); out.act *= E.mod('crewAct');
        out.flair *= out.act / def.act;            // quick hands do their quirk quicker too
        return out;
      });
    },

    /* What the crew costs on a day that took `net`. A share of the takings,
       so they cost what the shop can bear -- a quiet day pays the floor, a
       busy one pays properly. */
    wagesFor: function (net) {
      var total = E.crew().reduce(function (n, c) {
        var w = (net || 0) * c.wageShare;
        if (w < c.wageMin) w = c.wageMin;
        if (w > c.wageMax) w = c.wageMax;
        return n + w * E.mod('wage');
      }, 0);
      // front-of-house staff (the slushie server) are paid the same way
      E.frontOfHouse().forEach(function (u) {
        total += CS.clamp((net || 0) * u.wage.share, u.wage.min, u.wage.max);
      });
      return Math.round(total * 100) / 100;
    },

    frontOfHouse: function () {
      return CS.UPGRADES.filter(function (u) { return u.wage && E.has(u.id); });
    },

    /* The wage bill as it stands right now, for the HUD and the receipt. */
    wages: function () {
      return E.wagesFor(E.ledger ? Math.max(0, E.ledger.gross - E.ledger.waste) : 0);
    },

    /* The floor and the ceiling, for the shop to show before a day starts. */
    wageRange: function () {
      var crew = E.crew(), foh = E.frontOfHouse();
      var lo = crew.reduce(function (n, c) { return n + c.wageMin; }, 0)
        + foh.reduce(function (n, u) { return n + u.wage.min; }, 0);
      var hi = crew.reduce(function (n, c) { return n + c.wageMax; }, 0)
        + foh.reduce(function (n, u) { return n + u.wage.max; }, 0);
      return { min: Math.round(lo * 100) / 100, max: Math.round(hi * 100) / 100 };
    },

    /* ------------------------------------------------------- the menu */
    priceOf: function (order) {
      var P = CS.PRICES, n = 0;
      if (order.sandwich) {
        n += P.sandwich + (order.sandwich.double ? P.double : 0);
        n += order.sandwich.toppings.length * P.topping;
        n += order.sandwich.sauces.length * P.sauce;
      }
      if (order.fries) n += P.fries;
      n += order.cups.length * P.cup;
      return Math.round(n * 100) / 100;
    },

    /* --------------------------------------------------------- the day */
    open: function (level) {
      E.ledger = {
        rent: level.rent,
        wages: 0,         // a share of the takings, so only known at close
        lines: { sandwich: 0, topping: 0, sauce: 0, fries: 0, cup: 0 },
        revenue: { sandwich: 0, topping: 0, sauce: 0, fries: 0, cup: 0 },
        gross: 0, tips: 0, tipCount: 0, waste: 0, wasteCount: 0,
        served: 0, missed: 0, burnt: 0
      };
      return E.ledger;
    },

    /* Ring an order into the till, broken down by line so the end-of-day
       receipt can show where the money actually came from. */
    sale: function (order) {
      var L = E.ledger, P = CS.PRICES;
      if (!L) return 0;
      var total = 0;
      if (order.sandwich) {
        var each = P.sandwich + (order.sandwich.double ? P.double : 0);
        L.lines.sandwich++; L.revenue.sandwich += each; total += each;
        var nt = order.sandwich.toppings.length, ns = order.sandwich.sauces.length;
        L.lines.topping += nt; L.revenue.topping += nt * P.topping; total += nt * P.topping;
        L.lines.sauce += ns;   L.revenue.sauce += ns * P.sauce;     total += ns * P.sauce;
      }
      if (order.fries) { L.lines.fries++; L.revenue.fries += P.fries; total += P.fries; }
      if (order.cups.length) {
        L.lines.cup += order.cups.length;
        L.revenue.cup += order.cups.length * P.cup;
        total += order.cups.length * P.cup;
      }
      L.gross += total;
      L.served++;
      return Math.round(total * 100) / 100;
    },

    tip: function (n) {
      if (!E.ledger) return;
      E.ledger.tips += n;
      E.ledger.gross += n;
      E.ledger.tipCount++;
    },

    /* What this item cost you to have made. A plate is worth the sum of what
       is stacked on it, so binning a finished order hurts the way it should. */
    costOf: function (item) {
      if (!item) return 0;
      var c = CS.FOOD_COST[item.k] || 0;
      if (item.k === 'plate') {
        // a bun with no chicken on it is a fraction of a wasted sandwich
        if (item.sandwich) c += CS.FOOD_COST.friedChicken * ((item.sandwich.chicken ? 1 : 0.3) + (item.sandwich.chicken2 ? 1 : item.sandwich.bun2 ? 0.3 : 0));
        if (item.fries) c += CS.FOOD_COST.cookedFries;
        c += item.cups.length * CS.FOOD_COST.cup;
      }
      return Math.round(c * 100) / 100;
    },

    /* Stock that went in the bin, or was still sitting out at closing time.
       Comes straight off the day's takings. */
    waste: function (item) {
      var c = E.costOf(item);
      if (!E.ledger || c <= 0) return 0;
      E.ledger.waste += c;
      E.ledger.wasteCount++;
      return c;
    },

    walkout: function () {
      if (!E.ledger) return 0;
      E.ledger.waste += CS.WALKOUT_COST;
      E.ledger.missed++;
      return CS.WALKOUT_COST;
    },

    takings: function () {
      var L = E.ledger;
      return L ? Math.max(0, L.gross - L.waste) : 0;
    },

    /* Close the books.

       A shift used to be pass-or-nothing: miss the rent and the whole day's
       takings evaporated. That is a trap -- the player who most needs an
       upgrade is exactly the one who can never bank enough to buy one, so a
       hard day becomes a permanently hard day.

       Now the money is always yours. Whatever is left after rent and wages
       goes in the wallet, and a shift that did not cover them simply banks
       nothing; it never reaches into the wallet to take what is already
       there. `passed` survives only to pick the wording and the stars. The
       way on does NOT open here -- see `finish()`. */
    settle: function () {
      var L = E.ledger;
      if (!L) return null;
      L.net = Math.round((L.gross - L.waste) * 100) / 100;
      L.wages = E.wagesFor(L.net);
      L.outgoings = Math.round((L.rent + L.wages) * 100) / 100;
      L.profit = Math.round((L.net - L.outgoings) * 100) / 100;
      L.passed = L.profit >= 0;
      // a boss's bounty is paid on top, and is nobody's share of the takings
      L.bounty = L.bounty || 0;
      L.banked = Math.max(0, L.profit) + L.bounty;

      E.state.wallet = Math.round((E.state.wallet + L.banked) * 100) / 100;
      E.state.career.days++;
      E.state.career.served += L.served;
      E.state.career.earned += L.net;
      E.state.career.tips += L.tips;
      E.state.career.best = Math.max(E.state.career.best, L.profit);
      E.save();
      return L;
    },

    /* Cooked level `n`, for `stars`. Keeps the best score, and opens the next
       plate if this was the newest one; cooking an old plate again never
       moves anything. Returns true if the way on has just opened. */
    finish: function (n, stars) {
      var s = E.state, opened = false;
      s.done[n] = Math.max(s.done[n] || 0, stars);
      if (n === s.reached && n < CS.LEVEL_COUNT) { s.reached = n + 1; opened = true; }
      E.save();
      return opened;
    },
    done: function (n) { return E.state.done[n] !== undefined; },

    /* Golden feathers: one from the princess for every island's boss fed. */
    feathers: function () {
      return CS.WORLDS.filter(function (w) { return E.done(w.last); }).length;
    },

    /* ------------------------------------------------------- the bosses
       A fed boss pays its bounty into the day's books (settle() banks it)
       and, the first time round, leaves its trophy. Returns the trophy if
       this was the first time, so the result card can show it off. */
    beatBoss: function (boss) {
      if (E.ledger) E.ledger.bounty = boss.bounty;
      if (E.state.bosses.indexOf(boss.id) < 0) E.state.bosses.push(boss.id);
      var trophy = null;
      if (boss.trophy && !E.has(boss.trophy.id)) {
        E.state.owned.push(boss.trophy.id);
        trophy = boss.trophy;
      }
      var gift = E.grant(boss.gift);
      E.save();
      return { trophy: trophy, gift: gift };
    },

    /* A boss's gift, given once: it is owned (so its mod counts), and may
       come with skill points or a piece of kit for the tray. */
    grant: function (g) {
      if (!g || E.has(g.id)) return null;
      E.state.owned.push(g.id);
      if (g.points) E.state.chef.points += g.points;
      if (g.part) E.state.stock[g.part] = (E.state.stock[g.part] || 0) + 1;
      return g;
    },

    trophies: function () {
      return CS.TROPHIES.filter(function (t) { return E.has(t.id); });
    },

    stars: function (ledger) {
      if (!ledger || !ledger.passed) return 0;
      var ratio = ledger.net / Math.max(1, ledger.outgoings);
      var n = 0;
      CS.STARS.forEach(function (th) { if (ratio >= th) n++; });
      return n;
    }
  };

  function bossMod(lv, key) {
    var m = lv && lv.boss && lv.boss.mods;
    return m && m[key] ? m[key] : 1;
  }

  /* How the island this level is on bends the kitchen; 1 when it does not. */
  CS.perk = function (key) {
    var lv = CS.orders && CS.orders.level;
    return lv && lv.perk && lv.perk[key] ? lv.perk[key] : 1;
  };

  /* The fryer clock, after whatever you have bolted to the fryers. Everything
     that starts a basket goes through here rather than reading CS.COOK, so a
     Vented Basket speeds up the staff's baskets as well as yours. */
  CS.cookDef = function (k) {
    var base = CS.COOK[k];
    if (!base) return null;
    // the early days are forgiving about a basket left in a bit long
    var lv = CS.orders && CS.orders.level;
    var gentle = lv && lv.grace ? lv.grace : 1;
    return {
      done: base.done, burnt: base.burnt, label: base.label,
      // and a boss can bend the fryers for the day (a dragon's breath, say)
      cook: base.cook * E.mod('fryCook') * bossMod(lv, 'fryCook') * CS.perk('fryCook'),
      grace: base.grace * E.mod('fryGrace') * gentle * (1 + E.skill('sizzle')) * bossMod(lv, 'fryGrace') * CS.perk('fryGrace')
    };
  };

  /* "$4.50" everywhere, so prices never render as 4.5000000001. */
  CS.money = function (n) {
    var neg = n < 0;
    var s = '$' + Math.abs(n).toFixed(2);
    return neg ? '-' + s : s;
  };
})(window.CS);
