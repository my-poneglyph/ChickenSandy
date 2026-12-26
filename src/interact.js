/* Item data helpers and the single source of truth for "what does E do here?".
   resolve() is used both to draw the hint line and to actually run the action,
   so the prompt can never lie about what will happen. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  CS.newPlate = function () { return { k: 'plate', sandwich: null, fries: false, cups: [] }; };
  CS.newCup = function () { return { k: 'cup', sauce: null }; };

  /* What is stacked on a plate. `noBun` is a piece of chicken scooped straight
     out of the fryer onto a bare plate, still waiting for its bun; `bun2` and
     `chicken2` are the second storey of a double. */
  CS.newSandwich = function () { return { chicken: false, toppings: [], sauces: [] }; };
  CS.hasBun = function (plate) { return !!(plate && plate.sandwich && !plate.sandwich.noBun); };

  /* Doubles are the Mayor of Chicken Sandwich City's idea, and nobody else
     has ever asked for one: the second bun and the second piece of chicken
     only go on at his feast. */
  CS.doubles = function () {
    var lv = CS.orders && CS.orders.level;
    return !!(lv && lv.boss && lv.boss.double);
  };

  CS.isRaw = function (item) { return !!(item && CS.COOK[item.k]); };
  CS.isBurnt = function (item) { return !!(item && (item.k === 'burntChicken' || item.k === 'burntFries')); };

  CS.isDouble = function (s) { return !!(s.bun2 && s.chicken2); };

  CS.itemLabel = function (item) {
    if (!item) return 'Nothing';
    if (item.k === 'cup') return item.sauce ? CS.WORDS.cupFilled(item.sauce) : CS.WORDS.cupEmpty;
    if (item.k === 'plate') {
      var bits = [];
      if (item.sandwich) bits.push(item.sandwich.noBun ? CS.ITEMS.friedChicken.short : (CS.isDouble(item.sandwich) ? 'Double ' : '') + (item.sandwich.chicken ? CS.WORDS.mainShort : CS.WORDS.base));
      if (item.fries) bits.push(CS.WORDS.sideShort);
      if (item.cups.length) bits.push(item.cups.length + ' ' + CS.WORDS.cupShort + (item.cups.length > 1 ? 's' : ''));
      return bits.length ? 'Plate: ' + bits.join(' + ') : 'Empty Plate';
    }
    return CS.ITEMS[item.k].label;
  };

  /* Short form for the one-line action hint, so it never runs off screen. */
  CS.itemShort = function (item) {
    if (!item) return 'Nothing';
    if (item.k === 'plate') return 'Plate';
    if (item.k === 'cup') return item.sauce ? CS.WORDS.cupFilled(item.sauce) : CS.WORDS.cupEmpty;
    return CS.ITEMS[item.k].label;
  };

  CS.plateIsEmpty = function (p) { return !p.sandwich && !p.fries && p.cups.length === 0; };

  /* What slot on a plate would this item fill? null if it does not fit. */
  CS.plateAcceptsWhy = function (plate, item) {
    if (!plate || plate.k !== 'plate' || !item) return { ok: false, why: '' };
    if (item.k === 'friedChicken') {
      var s = plate.sandwich;
      if (!s || !s.chicken) return { ok: true, what: 'chicken' };      // bun or no bun: that can go on after
      if (!CS.doubles()) return { ok: false, why: 'Already has ' + CS.WORDS.protein };
      if (s.chicken2) return { ok: false, why: 'Already has double ' + CS.WORDS.protein };
      return { ok: true, what: 'chicken2' };
    }
    if (item.k === 'cookedFries') {
      if (plate.fries) return { ok: false, why: 'Already has ' + CS.WORDS.sideShort.toLowerCase() };
      return { ok: true, what: 'fries' };
    }
    if (item.k === 'cup') {
      if (!item.sauce) return { ok: false, why: 'Fill the ' + CS.WORDS.cupNoun + ' first' };
      if (plate.cups.length >= CS.econ.mod('cups')) return { ok: false, why: 'No room for more ' + CS.WORDS.cupShort.toLowerCase() + 's' };
      return { ok: true, what: 'cup' };
    }
    if (CS.isBurnt(item)) return { ok: false, why: 'That is burnt — bin it' };
    if (CS.isRaw(item)) return { ok: false, why: 'Fry it first' };
    return { ok: false, why: '' };
  };

  CS.addToPlate = function (plate, item) {
    var r = CS.plateAcceptsWhy(plate, item);
    if (!r.ok) return false;
    if (r.what === 'chicken') {
      if (!plate.sandwich) { plate.sandwich = CS.newSandwich(); plate.sandwich.noBun = true; }
      plate.sandwich.chicken = true;
    } else if (r.what === 'chicken2') plate.sandwich.chicken2 = true;
    else if (r.what === 'fries') plate.fries = true;
    else plate.cups.push(item.sauce);
    // the plate keeps steaming for as long as the hot thing on it would
    if (item.hotAt) plate.hotAt = Math.max(plate.hotAt || 0, item.hotAt);
    return true;
  };

  function blocked(text) { return { ok: false, text: text }; }
  function action(text, run) { return { ok: true, text: text, run: run }; }

  /* st: station, held: current item (or null). Returns {ok, text, run}. */
  CS.resolve = function (st, held) {
    var G = CS.game;
    // the Shadow Rooster's glare: nothing works until the stone cracks
    if (st.stoned) return blocked('Turned to stone! Wait for it to crack');

    switch (st.type) {
      /* ---------------------------------------------------------- crates */
      case 'crate': {
        if (held) return blocked('Wings full');
        var gives = st.def.gives;
        return action('Take ' + CS.ITEMS[gives].label, function () {
          G.setHeld({ k: gives });
          CS.audio.pick();
        });
      }

      case 'plates': {
        if (!held) return action('Take a Plate', function () { G.setHeld(CS.newPlate()); CS.audio.pick(); });
        if (held.k === 'plate' && CS.plateIsEmpty(held)) {
          return action('Put the Plate back', function () { G.setHeld(null); CS.audio.place(); });
        }
        return blocked(held.k === 'plate' ? 'Plate is not empty' : 'Wings full');
      }

      case 'buns': {
        if (!held || held.k !== 'plate') return blocked('Grab a plate first');
        var sw = held.sandwich;
        if (CS.hasBun(held)) {
          if (!CS.doubles()) return blocked(CS.WORDS.base + ' is already on');
          return action(sw.bun2 ? 'Take the 2nd ' + CS.WORDS.base + ' off' : 'Add a 2nd ' + CS.WORDS.base, function () {
            sw.bun2 = !sw.bun2;
            G.refreshHeld(); CS.audio.place();
          });
        }
        return action('Add a ' + CS.WORDS.base, function () {
          if (sw) sw.noBun = false; else held.sandwich = CS.newSandwich();
          G.refreshHeld(); CS.audio.place();
        });
      }

      /* ------------------------------------------------------- toppings */
      case 'topping': {
        var ing = st.def.ing;
        if (!held || held.k !== 'plate') return blocked('Needs a plate with a ' + CS.WORDS.base.toLowerCase());
        if (!CS.hasBun(held)) return blocked('Add a ' + CS.WORDS.base.toLowerCase() + ' first');
        if (held.sandwich.toppings.indexOf(ing) >= 0) return blocked(CS.ING[ing].label + ' already on');
        return action('Add ' + CS.ING[ing].label, function () {
          held.sandwich.toppings.push(ing);
          G.refreshHeld(); CS.audio.topping();
          G.puff(st, CS.ING[ing].color);
        });
      }

      /* --------------------------------------------------------- sauces */
      case 'sauce': {
        var s = st.def.ing;
        if (held && held.k === 'cup') {
          if (held.sauce) return blocked(CS.WORDS.cupFull);
          if (CS.CUP_SAUCES.indexOf(s) < 0) return blocked(CS.ING[s].label + ' does not go in a ' + CS.WORDS.cupNoun);
          return action(CS.WORDS.cupFill + CS.ING[s].label, function () {
            held.sauce = s; G.refreshHeld(); CS.audio.sauce();
          });
        }
        if (held && held.k === 'plate') {
          if (!CS.hasBun(held)) return blocked('Add a ' + CS.WORDS.base.toLowerCase() + ' first');
          if (CS.SANDWICH_SAUCES.indexOf(s) < 0) return blocked(CS.ING[s].label + ' only goes in a ' + CS.WORDS.cupNoun);
          if (held.sandwich.sauces.indexOf(s) >= 0) return blocked(CS.ING[s].label + ' already on');
          return action(CS.WORDS.pour + CS.ING[s].label, function () {
            held.sandwich.sauces.push(s);
            G.refreshHeld(); CS.audio.sauce();
            G.puff(st, CS.ING[s].color);
          });
        }
        return blocked('Hold a plate or a ' + CS.WORDS.cupNoun);
      }

      case 'cups': {
        if (!held) return action(CS.WORDS.cupTake, function () { G.setHeld(CS.newCup()); CS.audio.pick(); });
        return blocked('Wings full');
      }

      /* --------------------------------------------------------- fryer */
      case 'fryer': {
        if (st.item) {
          var name = CS.ITEMS[st.item.k].label;
          // straight out of the oil and onto the plate you are holding
          if (held && held.k === 'plate') {
            if (CS.isRaw(st.item)) return blocked('Still cooking');
            var fits = CS.plateAcceptsWhy(held, st.item);
            if (!fits.ok) return blocked(fits.why || CS.WORDS.fryer + ' is busy');
            return action('Lift ' + name + ' onto the Plate', function () {
              CS.addToPlate(held, st.item);
              G.setStationItem(st, null);
              st.cook = null;
              G.refreshHeld();
              CS.audio.pick(); CS.audio.place();
            });
          }
          if (held) return blocked(CS.WORDS.fryer + ' is busy');
          return action('Lift out ' + name, function () {
            G.setHeld(st.item);
            G.setStationItem(st, null);
            st.cook = null;
            CS.audio.pick();
          });
        }
        if (!held) return blocked(CS.WORDS.fryWhat);
        if (!CS.COOK[held.k]) return blocked(CS.WORDS.fryNot);
        return action(CS.WORDS.fryVerb + CS.ITEMS[held.k].label, function () {
          var def = CS.cookDef(held.k);
          G.setStationItem(st, held);
          st.cook = { t: 0, def: def, stage: 'cooking', warned: false };
          G.setHeld(null);
          CS.audio.drop();
          G.puff(st, 0xffd28a, 10);
        });
      }

      /* ------------------------------------------------------- counter */
      case 'counter': {
        if (held && st.item) {
          // plate on the counter, ingredient in hand
          if (st.item.k === 'plate') {
            var r1 = CS.plateAcceptsWhy(st.item, held);
            if (r1.ok) return action('Add ' + CS.itemShort(held) + ' to the Plate', function () {
              CS.addToPlate(st.item, held);
              G.setHeld(null); G.setStationItem(st, st.item);
              CS.audio.place();
            });
            if (r1.why) return blocked(r1.why);
          }
          // plate in hand, ingredient on the counter
          if (held.k === 'plate') {
            var r2 = CS.plateAcceptsWhy(held, st.item);
            if (r2.ok) return action('Pick up the ' + CS.itemShort(st.item), function () {
              CS.addToPlate(held, st.item);
              G.setStationItem(st, null); G.refreshHeld();
              CS.audio.place();
            });
            if (r2.why) return blocked(r2.why);
          }
          return blocked('Counter is taken');
        }
        if (held) return action('Set down the ' + CS.itemShort(held), function () {
          G.setStationItem(st, held); G.setHeld(null); CS.audio.place();
        });
        if (st.item) return action('Pick up the ' + CS.itemShort(st.item), function () {
          G.setHeld(st.item); G.setStationItem(st, null); CS.audio.pick();
        });
        return blocked('Empty counter');
      }

      /* --------------------------------------------------------- serve */
      case 'serve': {
        if (!held) return blocked('Bring a finished plate');
        if (held.k !== 'plate') return blocked('Plate it up first');
        if (CS.plateIsEmpty(held)) return blocked('That plate is empty');
        return action('Serve this Plate', function () { G.serve(held); });
      }

      /* --------------------------------------------------------- trash */
      case 'trash': {
        if (!held) return blocked('Nothing to bin');
        // what you bin, you bought: the cost comes off the day's takings
        var loss = CS.econ.ledger ? CS.econ.costOf(held) : 0;
        return action('Bin the ' + CS.itemShort(held) +
          (loss > 0 ? ' (-' + CS.money(loss) + ')' : ''), function () {
          CS.econ.waste(held);
          G.setHeld(null);
          CS.audio.trash();
          G.puff(st, 0x6a5f55, 8);
        });
      }
    }
    return blocked('');
  };
})(window.CS);
