/* The shop screen: where yesterday's profit turns into tomorrow's kitchen.

   Sits between days, so nothing here ever runs while a shift is live. Gear is
   fitted the moment you buy it; parts drop into the tray and you place them
   yourself in the editor; land opens a wing and moves the wall out.         */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var card = null, onOpen = null, onEdit = null;

  /* The price is always on the button, whether or not you can afford it --
     what something costs is how you decide what to save for, so hiding it
     behind "Not enough money" made the whole shop unreadable until you were
     already rich. The reason you cannot buy it goes under the name instead,
     along with how much more you need. */
  function row(id, name, blurb, cost, state) {
    var dis = state.ok ? '' : ' disabled';
    var owned = !state.ok && (state.why === 'FITTED' || state.why === 'OPEN' ||
      state.why === 'TRAINED' || state.why === 'Already fitted' || state.why === 'IN KITCHEN');
    var label = owned ? state.why : CS.money(cost);

    /* A prerequisite outranks the price: telling someone they need $123 more
       for a thing they could not buy at any price is worse than saying
       nothing. Money is only the blocker when it is the only blocker. */
    var note = '';
    if (!state.ok && !owned) {
      var why = state.why === 'Not enough money'
        ? CS.money(cost - CS.econ.state.wallet) + ' more needed'
        : state.why;
      note = '<em>' + why + '</em>';
    }
    return '<div class="buyrow' + (state.ok ? '' : ' dim') + '">' +
      '<div class="buyname">' + name +
      (blurb ? '<span>' + blurb + '</span>' : '') + note + '</div>' +
      '<button class="buy' + (state.ok ? '' : ' off') + '" data-buy="' + id + '"' + dis + '>' +
      label + '</button></div>';
  }

  function gearHTML() {
    var out = '';
    CS.UPGRADES.forEach(function (u) {
      if (u.kind !== 'gear') return;
      var owned = CS.econ.has(u.id);
      out += row(u.id, u.name, u.blurb, u.cost,
        owned ? { ok: false, why: 'FITTED' } : CS.econ.canBuy(u));
    });
    return out;
  }

  function partsHTML() {
    var out = '', stock = CS.econ.state.stock;
    CS.UPGRADES.forEach(function (u) {
      if (u.kind !== 'part') return;
      var n = stock[u.id] || 0;
      if (!CS.stationOpen(u.ch)) {
        // not on the menu yet: say when it comes, so there is something to look forward to
        var at = CS.stationAt(u.ch);
        if (at < 999) out += '<div class="buyrow dim"><div class="buyname">&#128274; ' + u.name + '<span>Arrives in your kitchen at ' + CS.levelTag(at) + ', free</span></div><button class="buy off" disabled>LOCKED</button></div>';
        return;
      }
      var where = (u.wall ? 'goes against a wall' : 'stands on the floor') +
        (u.multi ? ' &#183; you can own several' : ' &#183; one is all a kitchen needs');
      out += row(u.id, u.name + (n ? ' <b>(' + n + ' in the tray)</b>' : ''),
        where, u.cost, CS.econ.canBuy(u));
    });
    return out;
  }

  /* The building: wings are no longer sold -- a bigger kitchen only added
     walking. An old roomy kitchen is offered the free move into the compact
     one instead, with any wings it bought refunded. */
  function landHTML() {
    if (CS.layout.base === 'compact') {
      return '<div class="buyrow hired"><div class="buyname">The Compact Kitchen' +
        '<span>Everything within a few steps of the window. To grow the shop, ' +
        'build out the dining room below instead.</span></div></div>';
    }
    var refund = CS.UPGRADES.filter(function (u) { return u.kind === 'land' && CS.econ.has(u.id); })
      .reduce(function (n, u) { return n + u.cost; }, 0);
    return '<div class="buyrow"><div class="buyname">Renovate: The Compact Kitchen' +
      '<span>Bring the walls in to an 11 x 7 floor so nothing is more than a few steps away. ' +
      'Every station is set out for you' + (refund ? ', your wings are bought back for ' +
      CS.money(refund) : '') + ', and any extra kit goes in the tray to place.</span></div>' +
      '<button class="buy" data-buy="renovate">FREE</button></div>';
  }

  /* The dining room: decor, the slushie bar and its server, and the
     floors and wallpaper you can swap between once bought. */
  function diningHTML() {
    var E = CS.econ, h = E.happiness();
    var out = '<div class="buyrow hired"><div class="buyname">&#9829; Happiness ' + h +
      '<span>Customers wait ' + Math.round(h * CS.HAPPY.patience * 100) + '% longer and tip ' +
      Math.round(h * CS.HAPPY.tips * 100) + '% more. Every boss trophy in the cabinet adds ' +
      CS.HAPPY.perTrophy + '.</span></div></div>';
    CS.UPGRADES.forEach(function (u) {
      if (u.kind !== 'decor') return;
      var name = u.name + ' <b class="heart">&#9829;' + u.happy + '</b>';
      var blurb = u.blurb + (u.wage ? ' &#183; paid ' + Math.round(u.wage.share * 100) +
        '% of the day\'s takings, at least ' + CS.money(u.wage.min) : '');
      if (!E.has(u.id)) { out += row(u.id, name, blurb, u.cost, E.canBuy(u)); return; }
      if (u.slot) {
        var on = E.state.decor[u.slot] === u.id;
        out += '<div class="buyrow hired"><div class="buyname">' + name + '<span>' + blurb + '</span></div>' +
          '<button class="buy' + (on ? ' off' : '') + '" data-buy="equip:' + u.slot + ':' + (on ? '' : u.id) + '">' +
          (on ? 'ON SHOW &#183; TAKE UP' : 'PUT ON SHOW') + '</button></div>';
        return;
      }
      out += '<div class="buyrow hired"><div class="buyname">' + name + '<span>' + blurb + '</span></div>' +
        '<button class="buy off" disabled>' + (u.wage ? 'HIRED' : 'FITTED') + '</button></div>';
    });
    return out;
  }

  function staffHTML() {
    var out = '';
    // in the order the bosses send them
    function at(k) { var b = CS.STAFF_DEFS[k].boss; for (var i = 0; i < CS.WORLDS.length; i++) if (CS.WORLDS[i].boss.id === b) return i; return 99; }
    Object.keys(CS.STAFF_DEFS).filter(CS.crewWanted).sort(function (a, b) { return at(a) - at(b); }).forEach(function (kind) {
      var def = CS.STAFF_DEFS[kind];
      var hired = CS.econ.hired(kind);
      var pct = Math.round(def.wageShare * 100);
      var dot = '<i style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;' +
        'border:2px solid #14203d;background:#' + ('000000' + def.tint.toString(16)).slice(-6) + '"></i>';
      var terms = pct + '% of the day\'s takings, at least ' + CS.money(def.wageMin);
      if (!hired && !CS.econ.canMeet(kind)) {
        out += '<div class="buyrow dim"><div class="buyname">&#128274; ' + dot + def.name + ' &#183; ' + def.role +
          '<span>Feed ' + def.from + ' to meet ' + def.name + '. ' + def.blurb + '</span></div><button class="buy off" disabled>LOCKED</button></div>';
        return;
      }
      if (!hired) {
        var can = CS.econ.state.wallet >= def.hire
          ? { ok: true } : { ok: false, why: 'Not enough money' };
        out += row('hire:' + kind, dot + def.name + ' &#183; ' + def.role,
          def.blurb + ' &#183; ' + terms, def.hire, can);
        return;
      }
      var crew = CS.econ.crew().filter(function (c) { return c.kind === kind; })[0];
      out += '<div class="buyrow hired"><div class="buyname">' +
        dot + def.name + ' &#183; ' + def.role +
        '<span>on ' + terms + ' &#183; handles ' +
        jobWords(crew.jobs) + ', and saves any basket about to burn' +
        '</span></div><button class="buy off" disabled>HIRED</button></div>';
      (CS.TRAINING[kind] || []).forEach(function (t) {
        var done = crew.training.indexOf(t.id) >= 0;
        var can = done ? { ok: false, why: 'TRAINED' }
          : (CS.econ.state.wallet >= t.cost ? { ok: true } : { ok: false, why: 'Not enough money' });
        out += row('train:' + kind + ':' + t.id, '&#8627; ' + t.name, t.blurb, t.cost, can);
      });
    });
    return out;
  }

  function jobWords(jobs) {
    return jobs.filter(function (j) {
      return j.indexOf('cup:') || CS.CUP_SAUCES.indexOf(j.slice(4)) >= 0;      // not a cup November never sells
    }).map(function (j) {
      if (j === 'fries') return CS.WORDS.sideLine;
      if (j === 'chicken') return 'fried ' + CS.WORDS.protein;
      if (j === 'plate') return CS.WORDS.basePlates;
      if (j === 'serve') return 'deliveries to the window';
      if (j.indexOf('dress:') === 0) return CS.ING[j.slice(6)].label.toLowerCase();
      return CS.WORDS.cupFilled(j.slice(4)).toLowerCase() + 's';
    }).join(', ');
  }

  /* Biscuit's level, his unspent points, and a row per skill. */
  function chefHTML() {
    var c = CS.econ.state.chef;
    var need = CS.xpToNext(c.level);
    var out = '<div class="buyrow hired"><div class="buyname">Chef Biscuit &#183; Level ' + c.level +
      '<span>' + c.xp + ' / ' + need + ' XP to the next level &#183; every order served earns XP</span></div>' +
      '<b class="skillpts">' + c.points + ' POINT' + (c.points === 1 ? '' : 'S') + '</b></div>';
    CS.SKILLS.forEach(function (s) {
      var r = CS.econ.skillRank(s.id);
      var pips = '';
      var max = CS.econ.skillMax(s.id);
      for (var i = 0; i < max; i++) pips += i < r ? '&#9670;' : '&#9671;';
      var state = !CS.econ.skillOpen(s.id) ? { ok: false, why: 'Feed ' + CS.POWERS[s.id].from + ' to win this power' }
        : r >= max ? { ok: false, why: 'MASTERED' }
        : (c.points > 0 ? { ok: true } : { ok: false, why: 'Level up to earn a skill point' });
      out += skillRow(s, pips, state);
    });
    return out;
  }

  function skillRow(s, pips, state) {
    var label = state.ok ? 'LEARN' : (state.why === 'MASTERED' ? 'MASTERED' : '1 POINT');
    return '<div class="buyrow' + (state.ok ? '' : ' dim') + '">' +
      '<div class="buyname">' + s.name + ' <b class="skillpts">' + pips + '</b>' +
      '<span>' + s.blurb + '</span>' +
      (!state.ok && state.why !== 'MASTERED' ? '<em>' + state.why + '</em>' : '') + '</div>' +
      '<button class="buy' + (state.ok ? '' : ' off') + '" data-buy="skill:' + s.id + '"' +
      (state.ok ? '' : ' disabled') + '>' + label + '</button></div>';
  }

  /* What the bosses have left you, and who is next. */
  function trophyHTML() {
    var next = CS.WORLDS.filter(function (w) { return !CS.econ.done(w.last); })[0], out = '';
    if (next) {
      var nb = next.boss;
      out = '<div class="buyrow"><div class="buyname">&#9819; Next boss &#183; ' + nb.name +
        '<span>' + nb.title + ', at the end of ' + next.name + '. ' + nb.quirk.name + ': ' + nb.quirk.text + ' Feed ' + (nb.pron || 'them') + ' for: ' + nb.gift.name + '.</span></div></div>';
    }
    var won = CS.econ.trophies();
    if (!won.length) {
      out += '<div class="buyrow dim"><div class="buyname">No trophies yet<span>Feed a boss to win one. Each one helps you for good.</span></div></div>';
    }
    won.forEach(function (t) {
      out += '<div class="buyrow"><div class="buyname">&#127942; ' + t.name + '<span>' + t.blurb + '</span></div></div>';
    });
    CS.GIFTS.forEach(function (g) {
      if (CS.econ.has(g.id)) out += '<div class="buyrow"><div class="buyname">&#127873; ' + g.name + '<span>' + g.blurb + '</span></div></div>';
    });
    return out;
  }

  function headerHTML() {
    var w = CS.econ.state.wallet;
    var lv = CS.levelFor(CS.econ.state.at);
    var wage = CS.econ.wageRange().max > 0
      ? CS.money(CS.econ.wageRange().min) + '+'
      : CS.money(0);
    return '<div class="walletbar">' +
      '<div><span>WALLET</span><b>' + CS.money(w) + '</b></div>' +
      '<div><span>' + lv.code + ' RENT</span><b>' + CS.money(lv.rent) + '</b></div>' +
      '<div><span>WAGES</span><b>' + wage + '</b></div>' +
      '</div>';
  }

  function render() {
    if (!card) return;
    card.querySelector('#sHead').innerHTML = headerHTML();
    card.querySelector('#sGear').innerHTML = gearHTML();
    card.querySelector('#sParts').innerHTML = partsHTML();
    card.querySelector('#sLand').innerHTML = landHTML();
    card.querySelector('#sDining').innerHTML = diningHTML();
    card.querySelector('#sStaff').innerHTML = staffHTML();
    card.querySelector('#sChef').innerHTML = chefHTML();
    card.querySelector('#sTrophy').innerHTML = trophyHTML();
    bind();
  }

  function bind() {
    var bs = card.querySelectorAll('[data-buy]');
    for (var i = 0; i < bs.length; i++) {
      bs[i].onclick = function () { buy(this.getAttribute('data-buy')); };
    }
  }

  function buy(key) {
    var res;
    if (key.indexOf('skill:') === 0) {
      res = CS.econ.learn(key.slice(6));
      if (res.ok) { CS.audio.levelUp(); CS.ui.toast('Skill learnt!', 'good'); render(); return; }
    } else if (key.indexOf('hire:') === 0) res = CS.econ.hire(key.slice(5));
    else if (key.indexOf('train:') === 0) {
      var bits = key.split(':');
      res = CS.econ.train(bits[1], bits[2]);
    } else if (key.indexOf('equip:') === 0) {
      var eq = key.split(':');
      res = CS.econ.equip(eq[1], eq[2] || null);
      if (res.ok) { CS.audio.place(); if (CS.game.rebuildKitchen) CS.game.rebuildKitchen(); render(); return; }
    } else if (key === 'renovate') {
      res = CS.econ.renovate();
      if (res.ok) {
        CS.audio.cash();
        CS.ui.toast('Renovated!' + (res.refund ? '  +' + CS.money(res.refund) + ' for the wings' : '') +
          (res.moved ? '  ' + res.moved + ' spare kit in the tray' : ''), 'good');
        if (CS.game.rebuildKitchen) CS.game.rebuildKitchen();
        render();
        return;
      }
    } else res = CS.econ.buy(key);

    if (res && res.ok) {
      CS.audio.cash(); CS.ui.toast('Bought!', 'good');
      // decor shows up in the dining room straight away
      var u = CS.econ.upgrade(key);
      if (u && u.kind === 'decor' && CS.game.rebuildKitchen) CS.game.rebuildKitchen();
    } else { CS.audio.error(); if (res && res.why) CS.ui.toast(res.why, 'bad'); }
    render();
  }

  CS.shop = {
    /* `open` goes back to the map, `edit` hands over to the kitchen editor and
       comes back here afterwards. */
    show: function (openDay, editKitchen) {
      onOpen = openDay; onEdit = editKitchen;
      card = CS.ui.showScreen(
        '<h1>THE SHOP</h1>' +
        '<div id="sHead"></div>' +
        // the helpers lead the list: hiring is the biggest decision before a day
        '<div class="shopscroll">' +
        '<h3>Helpers &#183; hire them before you open</h3><div id="sStaff"></div>' +
        '<h3>Chef Biscuit &#183; skills</h3><div id="sChef"></div>' +
        '<h3>Equipment</h3><div id="sGear"></div>' +
        '<h3>Kit &#183; buy it, then place it in the kitchen</h3><div id="sParts"></div>' +
        '<h3>The Dining Room &#183; make the customers happy</h3><div id="sDining"></div>' +
        '<h3>The Kitchen</h3><div id="sLand"></div>' +
        '<h3>Trophy Hall &#183; what the bosses left you</h3><div id="sTrophy"></div>' +
        '</div>' +
        '<div class="krow">' +
        '<button class="btn" id="sEdit">KITCHEN</button>' +
        '<button class="big" id="sOpen">TO THE MAP &#9656;</button>' +
        '</div>', 'wide');

      card.querySelector('#sOpen').onclick = function () { card = null; onOpen(); };
      card.querySelector('#sEdit').onclick = function () { card = null; onEdit(); };
      render();
      CS.ui.setHudVisible(false);
    }
  };
})(window.CS);
