/* Chicken Sandy — configuration, map and recipe data.
   Everything tunable lives here. No imports: classic script, global CS namespace. */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  CS.TILE = 2.2;          // world units per map tile
  CS.WALL_H = 2.9;        // height of a plain wall block
  CS.LOW_WALL_H = 1.05;   // south wall is short so it never hides the kitchen
  CS.SIDE_WALL_H = 1.35;  // so are the side walls, or they hide the stoves on them

  /* Kitchen layout.
     #  wall          .  floor         C  counter (free slot)
     F  fryer         S  serve window  X  trash
     K  raw chicken   T  potato bin    P  plate stack   B  bun crate
     L  lettuce       O  tomato        I  pickles       E  cheese
     U  cup dispenser
     M  mayo          Q  bbq           H  hot sauce     Y  ketchup
     ~  locked        -- floor you have not bought yet

     The grid is always CS.MAP_W x CS.MAP_H, whatever you own. Land you have
     not bought is '~': solid, and drawn as nothing at all, so the world origin
     and therefore every world-space constant below stays put when a wing
     opens up. CS.BASE_MAP is the shop you start with; CS.MAP is the live grid
     that layout.js rewrites as you expand and rearrange, and that world.js
     builds from. */
  /* The compact kitchen every new shop starts in: an 11 x 7 floor with the
     fryers, crates, trays and bottles all a few steps from the prep counters
     and the window. The older, roomier 13 x 9 kitchen (CS.CLASSIC_MAP) is
     still what an old save loads into until it takes the free renovation in
     the shop. Both carry exactly the same stations. */
  CS.BASE_MAP = [
    '##SSS####MQH#~~~~~~',
    '#...........E~~~~~~',
    'F...PP.BB...L~~~~~~',
    '#...........O~~~~~~',
    'F...CCC.....I~~~~~~',
    '#...CCC.....U~~~~~~',
    'F...........Y~~~~~~',
    '#...........#~~~~~~',
    '##KK#TT#XX###~~~~~~',
    '~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~'
  ];
  CS.CLASSIC_MAP = [
    '###SSS####MQHY#~~~~',
    '#.............#~~~~',
    'F.............L~~~~',
    '#.............O~~~~',
    'F.....CCC.....I~~~~',
    '#.....CCC.....E~~~~',
    'F.............U~~~~',
    '#.............#~~~~',
    '#....PP.BB....#~~~~',
    '#.............#~~~~',
    '##KK#TT###XX###~~~~',
    '~~~~~~~~~~~~~~~~~~~',
    '~~~~~~~~~~~~~~~~~~~'
  ];
  CS.MAP = CS.BASE_MAP.slice();

  CS.SPAWN = { col: 7, row: 7 };          // where the chef starts
  CS.SERVE_COL = 4;                       // queue lines up north of this column
  CS.CAM_PITCH = 0.88;                    // camera angle above the horizon (rad)
  CS.CAM_PITCH_MOBILE = 1.14;             // phones sit higher: a tall screen sees
                                          // far too much floor depth at 0.88

  /* ---------------------------------------------------------------- items */
  CS.ITEMS = {
    rawChicken:   { label: 'Raw Chicken',   short: 'Raw Chicken',   color: 0xe7a99e },
    friedChicken: { label: 'Fried Chicken', short: 'Fried Chicken', color: 0xe08a2a },
    burntChicken: { label: 'Burnt Chicken', short: 'Burnt!',        color: 0x36291f },
    rawFries:     { label: 'Cut Potatoes',  short: 'Raw Fries',     color: 0xf0e2ad },
    cookedFries:  { label: 'Golden Fries',  short: 'Fries',         color: 0xf0b53c },
    burntFries:   { label: 'Burnt Fries',   short: 'Burnt!',        color: 0x36291f },
    plate:        { label: 'Plate',         short: 'Plate',         color: 0xf2efe6 },
    cup:          { label: 'Sauce Cup',     short: 'Cup',           color: 0xf2efe6 }
  };

  /* Toppings + sauces. `css` drives the ticket swatches, `color` the 3D art. */
  CS.ING = {
    lettuce: { label: 'Lettuce',   color: 0x6fbf3a, css: '#6fbf3a', kind: 'topping' },
    tomato:  { label: 'Tomato',    color: 0xd6402f, css: '#d6402f', kind: 'topping' },
    cheese:  { label: 'Cheese',    color: 0xffb92e, css: '#ffb92e', kind: 'topping' },
    pickle:  { label: 'Pickles',   color: 0x93ad36, css: '#93ad36', kind: 'topping' },
    mayo:    { label: 'Mayo',      color: 0xf6edd3, css: '#f6edd3', kind: 'sauce'   },
    bbq:     { label: 'BBQ Sauce', color: 0x7d3417, css: '#7d3417', kind: 'sauce'   },
    hot:     { label: 'Hot Sauce', color: 0xe0431f, css: '#e0431f', kind: 'sauce'   },
    ketchup: { label: 'Ketchup',   color: 0xc01f14, css: '#c01f14', kind: 'sauce'   }
  };

  CS.SANDWICH_TOPPINGS = ['lettuce', 'cheese', 'tomato', 'pickle'];
  CS.SANDWICH_SAUCES   = ['mayo', 'bbq', 'hot'];
  CS.CUP_SAUCES        = ['bbq', 'hot', 'ketchup'];

  /* ---------------------------------------------------------- the menu
     Which season's menu is on. 'classic' is the original chicken shop;
     season.js swaps in the November special ('thanksgiving') by relabelling
     the same stations and items, so saves, staff and the kitchen layout all
     carry on working whichever menu is up. `MENU` is everything a ticket may
     ever ask for; `WORDS` is every bit of menu text the HUD and hints print. */
  CS.SEASON = 'classic';
  CS.TITLE = 'Chicken Sandy';
  CS.MENU = {
    tops: ['lettuce', 'cheese', 'tomato', 'pickle'],
    sauces: ['mayo', 'bbq', 'hot'],
    cups: ['bbq', 'hot', 'ketchup'],
    maxSauce: 3
  };
  CS.WORDS = {
    main: 'Chicken Sandwich', mainShort: 'Sandwich', base: 'Bun', protein: 'chicken',
    mainDone: 'Sandwich: chicken', mainBare: 'Bun only — needs chicken',
    side: 'French Fries', sideShort: 'Fries', sideOn: 'Fries on the side',
    cup: 'Sauce Cup', cups: 'Sauce Cups', cupShort: 'Cup', cupEmpty: 'Empty Cup',
    cupFilled: function (ing) { return CS.ING[ing].label + ' Cup'; },
    cupTake: 'Take an Empty Cup', cupFill: 'Fill Cup with ', cupNoun: 'cup', cupFull: 'Cup is already full',
    mainLine: 'sandwich', sideLine: 'fries', cupLine: 'sauce cup',
    dressings: 'sandwich sauces', basePlates: 'bun plates', toppings: 'toppings', sauces: 'sauces',
    fryWhat: 'Drop in chicken or potatoes', fryNot: 'That does not go in the fryer',
    fryer: 'Fryer', pour: 'Squeeze ', fryVerb: 'Fry the '
  };
  /* The plaque over each station, and its ribbon colour. */
  CS.STATION_LABELS = {
    F: 'Fryer', S: 'Serve', X: 'Trash', K: 'Chicken', T: 'Potatoes',
    P: 'Plates', B: 'Buns', L: 'Lettuce', O: 'Tomato', I: 'Pickles', E: 'Cheese',
    M: 'Mayo', Q: 'BBQ', H: 'Hot Sauce', Y: 'Ketchup', U: 'Cups'
  };
  CS.LABEL_ACCENT = {
    F: '#c8592b', S: '#3f8a3a', X: '#5a5048', L: '#4f9b3a', O: '#c8392b',
    I: '#7d9a2c', E: '#d08a14', M: '#b9a272', Q: '#7d3417', H: '#d0431f', Y: '#b81f14'
  };

  /* ------------------------------------------------------------- stations */
  /* solid: blocks movement. Every station tile is solid; floor is not. */
  CS.STATION_DEFS = {
    F: { type: 'fryer',   name: 'Fryer' },
    S: { type: 'serve',   name: 'Serving Window' },
    X: { type: 'trash',   name: 'Trash' },
    C: { type: 'counter', name: 'Counter' },
    K: { type: 'crate',   name: 'Chicken Crate', gives: 'rawChicken' },
    T: { type: 'crate',   name: 'Potato Bin',    gives: 'rawFries' },
    P: { type: 'plates',  name: 'Plate Stack' },
    B: { type: 'buns',    name: 'Bun Crate' },
    L: { type: 'topping', name: 'Lettuce Tray',  ing: 'lettuce' },
    O: { type: 'topping', name: 'Tomato Tray',   ing: 'tomato'  },
    I: { type: 'topping', name: 'Pickle Tray',   ing: 'pickle'  },
    E: { type: 'topping', name: 'Cheese Board',  ing: 'cheese'  },
    M: { type: 'sauce',   name: 'Mayo',          ing: 'mayo'    },
    Q: { type: 'sauce',   name: 'BBQ Sauce',     ing: 'bbq'     },
    H: { type: 'sauce',   name: 'Hot Sauce',     ing: 'hot'     },
    Y: { type: 'sauce',   name: 'Ketchup',       ing: 'ketchup' },
    U: { type: 'cups',    name: 'Cup Dispenser' }
  };

  /* --------------------------------------------------------------- frying */
  CS.COOK = {
    rawChicken: { done: 'friedChicken', burnt: 'burntChicken', cook: 7.5, grace: 7.0, label: 'Chicken' },
    rawFries:   { done: 'cookedFries',  burnt: 'burntFries',   cook: 5.5, grace: 6.0, label: 'Fries' }
  };

  /* ----------------------------------------------------------- difficulty
     The campaign is a run of days. Each day introduces exactly one new idea,
     runs a little longer, pays a little better and asks for a little more.
     Inside a day the pressure also ramps: `spawn` and `limit` are [start, end]
     pairs interpolated across the shift, and ticket complexity grows with it.
     So it gets harder both as the clock runs AND as the days go by.         */
  CS.FIRST_SPAWN = 4.0;        // grace before the first customer of a day

  /* When each thing on the menu arrives: `at` is the level number, 1..60.
     This one table decides what tickets may ask for on a level, which
     stations are standing in the kitchen (`st`: until then there is only
     plain wall where they will go) and what each level announces as new.
     Hot sauce waits for the dragon: it is hers, and she only parts with it
     once she has been fed (level 50), so it turns up on the island after.
     And nobody asks for a sauce on the side until the helper who fills that
     cup can be hired: Squish and Barnaby come from Stella Maris (level 20),
     Cinder from the dragon.
     `how` is the line that teaches it. season.js has its own for November. */
  CS.UNLOCKS = [
    { id: 'fries',    at: 3,  st: ['T'],      name: 'French fries',  how: 'Potatoes from the bin fry just like chicken. Add the golden fries to the plate.' },
    { id: 'lettuce',  at: 4,  st: ['L'],      name: 'Lettuce',       how: 'Hold a plate with a bun on it at the lettuce tray and USE it.' },
    { id: 'cheese',   at: 6,  st: ['E'],      name: 'Cheese',        how: 'Take a plate with a bun on it to the cheese board. The slice melts over the chicken.' },
    { id: 'pickle',   at: 7,  st: ['I'],      name: 'Pickles',       how: 'Pickles go on like any topping, in any order. Just match the ticket.' },
    { id: 'mayo',     at: 8,  st: ['M'],      name: 'Mayo',          how: 'Squeeze the bottle onto a sandwich, just like adding a topping.' },
    { id: 'tomato',   at: 11, st: ['O'],      name: 'Tomato',        how: 'One more topping for the pile. Read the ticket twice.' },
    { id: 'bbq',      at: 12, st: ['Q'],      name: 'BBQ sauce',     how: 'A second bottle on the back wall. Some sandwiches want two sauces now.' },
    { id: 'ketchup',  at: 21, st: ['U', 'Y'], name: 'Ketchup cups',  how: 'Take a cup, fill it at the ketchup bottle, then add it to the plate. Squish can do this for you: hire him in the shop.' },
    { id: 'cup:bbq',  at: 22, st: ['Q'],      name: 'BBQ cups',      how: 'Fill a cup at the BBQ bottle too. Two cups on a ticket means two cups on the plate. Barnaby fills these.' },
    { id: 'hot',      at: 51, st: ['H'],      name: 'Hot sauce',     how: 'Ignatia\'s own recipe, straight from the dragon. Squeeze it on like the others.' },
    { id: 'cup:hot',  at: 53, st: ['H'],      name: 'Hot sauce cups', how: 'Hot sauce comes in cups now as well.' }
  ];

  function unlockOf(id) {
    for (var i = 0; i < CS.UNLOCKS.length; i++) if (CS.UNLOCKS[i].id === id) return CS.UNLOCKS[i];
    return null;
  }
  /* What of `list` tickets may ask for on level `n`. `cup` asks about dips. */
  CS.openAt = function (list, n, cup) {
    return list.filter(function (id) {
      var u = unlockOf(cup && id !== 'ketchup' ? 'cup:' + id : id);
      return !!u && u.at <= n;
    });
  };
  /* What is new on level `n`, if anything. */
  CS.freshAt = function (n) { return CS.UNLOCKS.filter(function (u) { return u.at === n; })[0] || null; };
  /* The level a station arrives on: 0 for one that is always there, 999 for
     one this season's menu has no use for. */
  CS.stationAt = function (ch) {
    var at = 999;
    CS.UNLOCKS.forEach(function (u) { if (u.st.indexOf(ch) >= 0) at = Math.min(at, u.at); });
    return at < 999 || 'TLEIMYUOQH'.indexOf(ch) >= 0 ? at : 0;
  };
  /* Is it standing in the kitchen yet? `tryLevel` is CS.game.jump's. */
  CS.stationOpen = function (ch) {
    return CS.stationAt(ch) <= Math.max(CS.econ ? CS.econ.state.reached : 1, CS.tryLevel || 0);
  };

  /* The learning days: how fast, how many, how fussy. What is on the menu
     each day comes from the table above. `grace` stretches how long a cooked
     basket sits before it burns, easing back to 1 as you settle in.        */
  CS.LEVELS = [
    { tag: 'One customer at a time. Enjoy the sizzle.',
      seconds: 150, rent: 4, maxOrders: 1, grace: 2.0,
      spawn: [13.0, 12.0], limit: [120, 110],
      friesChance: 0, cupChance: 0, twoCupChance: 0, maxTop: 0, maxSauce: 0,
      howto: 'Plate, then bun, then fried chicken. Carry it to the window.',
      unlocks: ['Plain chicken sandwiches'] },

    { tag: 'Two tickets on the rail now.',
      seconds: 150, rent: 6, maxOrders: 2, grace: 1.8,
      spawn: [12.0, 10.5], limit: [110, 100],
      friesChance: 0, cupChance: 0, twoCupChance: 0, maxTop: 0, maxSauce: 0,
      howto: 'Drop the next chicken in the fryer while you plate the last one.',
      unlocks: ['A second ticket'] },

    { tag: 'A basket of golden fries on the side.',
      seconds: 160, rent: 8, maxOrders: 2, grace: 1.6,
      spawn: [11.5, 10.0], limit: [105, 95],
      friesChance: 0.45, cupChance: 0, twoCupChance: 0, maxTop: 0, maxSauce: 0,
      unlocks: [] },

    { tag: 'The lettuce tray opens up.',
      seconds: 160, rent: 10, maxOrders: 2, grace: 1.5,
      spawn: [11.0, 9.5], limit: [100, 92],
      friesChance: 0.4, cupChance: 0, twoCupChance: 0, maxTop: 1, maxSauce: 0,
      unlocks: [] },

    { tag: 'A big golden wheel of cheese has been rolled into the kitchen.',
      seconds: 165, rent: 12, maxOrders: 3, grace: 1.4,
      spawn: [10.5, 9.0], limit: [96, 88],
      friesChance: 0.4, cupChance: 0, twoCupChance: 0, maxTop: 2, maxSauce: 0,
      unlocks: ['A third ticket'] },

    { tag: 'The city likes a crunch. The pickle jar is open.',
      seconds: 170, rent: 14, maxOrders: 3, grace: 1.3,
      spawn: [10.0, 8.6], limit: [92, 84],
      friesChance: 0.45, cupChance: 0, twoCupChance: 0, maxTop: 2, maxSauce: 0,
      unlocks: [] },

    { tag: 'The first bottle goes up on the back wall.',
      seconds: 170, rent: 16, maxOrders: 3, grace: 1.2,
      spawn: [9.5, 8.2], limit: [90, 80],
      friesChance: 0.45, cupChance: 0, twoCupChance: 0, maxTop: 2, maxSauce: 1,
      unlocks: [] },

    { tag: 'The whole city has heard about the sauce.',
      seconds: 175, rent: 18, maxOrders: 3, grace: 1.1,
      spawn: [9.0, 7.8], limit: [88, 78],
      friesChance: 0.5, cupChance: 0.4, twoCupChance: 0, maxTop: 2, maxSauce: 1,
      howto: 'Nothing new to learn today. Keep the fryers busy and serve quickly for bigger tips.',
      unlocks: ['A faster queue'] },

    { tag: 'Red, ripe and a little bit swampy.',
      seconds: 180, rent: 21, maxOrders: 3, grace: 1.0,
      spawn: [8.4, 7.2], limit: [84, 74],
      friesChance: 0.5, cupChance: 0.45, twoCupChance: 0.15, maxTop: 2, maxSauce: 1,
      unlocks: [] }
  ];

  /* Star thresholds as multiples of the day's rent. */
  CS.STARS = [1.0, 2.0, 3.2];

  /* ---------------------------------------------------------- the money
     The till is the score. An item is worth what it says on the menu board,
     every time -- being fast does not make a sandwich cost more. What speed
     buys you is throughput (more customers through the door in one shift) and
     tips, which is where the skill shows up. */
  CS.PRICES = {
    sandwich: 5.50,    // chicken sandwich, plain
    double: 3.50,      // on top of that for a second bun and a second piece of chicken
    topping: 0.50,     // each
    sauce: 0.40,       // each
    fries: 2.20,
    cup: 1.00
  };

  /* Food that goes in the bin was bought with real money, so burning a basket
     costs you twice: the time, and the stock. This is what makes a better
     fryer worth paying for. */
  CS.FOOD_COST = {
    rawChicken: 0.55, friedChicken: 0.55, burntChicken: 0.55,
    rawFries: 0.30, cookedFries: 0.30, burntFries: 0.30,
    cup: 0.05, plate: 0.00
  };

  CS.WALKOUT_COST = 0.60;   // wasted prep when a customer gives up and leaves

  CS.COMBO = { step: 0.25, max: 4 };

  /* Tips. A customer served with `minLeft` or less of their patience still on
     the clock never tips; above that both the chance and the size scale with
     how early you were, so tipping rewards a shop that stays ahead of its
     queue rather than a lucky one. The combo rides on the tip, not the price. */
  CS.TIP = {
    minLeft: 0.45,
    chance: 0.85,
    share: 0.30,       // tip as a fraction of the order's menu price
    bigTip: 2.50       // at or above this they drop three coins, not one
  };

  /* --------------------------------------------------------------- staff
     `jobs` is what each hand will *make* when the tickets call for it: one
     task each, and nobody else's. `flair` is how long their quirk takes at
     the station (crew.js), and training makes them quicker. On top of their trade every hand will also pull a
     basket before it burns and bin anything burnt (see staff.js), and they
     put finished food straight onto a plate when a ticket wants it there.

     A flat daily wage punished exactly the days you could least afford it: a
     slow shift still owed the full amount. So a wage is a *share of the day's
     takings* instead, between `wageMin` and `wageMax`. They earn their keep
     out of what they helped bring in -- cheap while the shop is small, worth
     real money once it is busy, and never the reason a bad day gets worse. */
  CS.STAFF_DEFS = {
    potato: {
      name: 'Spud', role: 'Fry Cook', hire: 85,
      wageShare: 0.07, wageMin: 1.50, wageMax: 22.00,
      tint: 0xd8a860,
      blurb: 'Fries chips and drops them straight onto your plates. Pulls any basket before it burns.',
      jobs: ['fries'],
      speed: 4.2, act: 0.38
    },
    tomato: {
      name: 'Dollop', role: 'Plates & Buns', hire: 65,
      wageShare: 0.04, wageMin: 1.00, wageMax: 12.00,
      tint: 0xd6402f,
      blurb: 'Sets out plates with the bun on, flipping every bun first.',
      jobs: ['plate'], flair: 0.9,
      speed: 4.4, act: 0.32
    },
    egg: {
      name: 'Clucky', role: 'Grill Cook', hire: 95,
      wageShare: 0.07, wageMin: 1.50, wageMax: 22.00,
      tint: 0xf4ead2,
      blurb: 'Fries chicken and lays it on any bun that is waiting for it.',
      jobs: ['chicken'],
      speed: 4.3, act: 0.36
    },
    lettuce: {
      name: 'Sprout', role: 'Lettuce', hire: 60,
      wageShare: 0.02, wageMin: 0.50, wageMax: 6.00,
      tint: 0x6fbf3a,
      blurb: 'Pirouettes round the lettuce tray and dresses any sandwich that wants some.',
      jobs: ['dress:lettuce'], needs: 'lettuce',
      speed: 4.4, act: 0.34
    },
    mushroom: {
      name: 'Button', role: 'Runner', hire: 150,
      wageShare: 0.08, wageMin: 2.00, wageMax: 24.00,
      tint: 0xd8423a,
      blurb: 'Carries any finished plate that matches a ticket out through the window.',
      jobs: ['serve'], flair: 0.7,
      speed: 4.6, act: 0.30
    }
  };

  /* One helper for every other station. A specialist does one thing, so they
     are cheap to hire and take a small share. `needs` is the CS.UNLOCKS entry
     they work with; which boss sends each one is in tales.js. */
  [
    ['cheese',  'Nibbles', 'Cheese',        60, 0xc9b4d6, ['dress:cheese'], 'A little mouse who saws the cheese with all her might, tail swishing.'],
    ['pickle',  'Dilly',   'Pickles',       65, 0x7fb53c, ['dress:pickle'], 'Shakes the pickle jars like maracas, then tops the sandwich.'],
    ['dottie',  'Dottie',  'Tomato',        70, 0xe23a34, ['dress:tomato'], 'A ladybird who slices tomatoes so fast that she takes off.'],
    ['mayo',    'Mallow',  'Mayo',          70, 0xffe3d2, ['dress:mayo'], 'A soft marshmallow who whisks the mayo, and wobbles along with it.'],
    ['ketchup', 'Squish',  'Ketchup cups',  75, 0xe8402f, ['cup:ketchup'], 'A squeezy bottle. Squashes flat, springs up, and that is a cup filled.'],
    ['bbq',     'Barnaby', 'BBQ sauce',     85, 0xa9683a, ['dress:bbq', 'cup:bbq'], 'A bear cub who brushes on the BBQ in big smoky strokes, and fills the cups.'],
    ['hot',     'Cinder',  'Hot sauce',    160, 0xff2f22, ['dress:hot', 'cup:hot'], 'Ignatia\'s youngest, a cheerful baby dragon. Cooks the hot sauce with one bright whoosh of flame.']
  ].forEach(function (d) {
    CS.STAFF_DEFS[d[0]] = {
      name: d[1], role: d[2], hire: d[3], tint: d[4], jobs: d[5], blurb: d[6], needs: d[0] === 'dottie' ? 'tomato' : d[0],
      wageShare: 0.02, wageMin: 0.50, wageMax: 6.00, speed: 4.4, act: 0.34
    };
  });

  /* Per-hire training. `adds` extends the job list, `mult` scales a stat. */
  CS.TRAINING = {
    potato: [
      { id: 'potato-chicken', name: 'Thirty Years\' Practice', cost: 110,
        blurb: 'Quicker on his feet and quicker with a basket: both by 20%.', mult: { speed: 1.2, act: 0.8 } },
      { id: 'potato-boots',   name: 'Non-Slip Boots', cost: 70,
        blurb: '+40% walking speed.', mult: { speed: 1.4 } },
      { id: 'potato-hands',   name: 'Asbestos Mitts', cost: 95,
        blurb: 'Works a station 35% faster.', mult: { act: 0.65 } }
    ],
    tomato: [
      { id: 'tomato-sauces', name: 'Royal Table Service', cost: 90,
        blurb: 'Quicker on his feet and quicker with a bun: both by 20%.', mult: { speed: 1.2, act: 0.8 } },
      { id: 'tomato-boots',  name: 'Non-Slip Boots', cost: 70,
        blurb: '+40% walking speed.', mult: { speed: 1.4 } },
      { id: 'tomato-hands',  name: 'Quick Thumbs', cost: 95,
        blurb: 'Works a station 35% faster.', mult: { act: 0.65 } }
    ],
    egg: [
      { id: 'egg-fries', name: 'Bertha\'s Secret', cost: 100,
        blurb: 'Quicker on her feet and quicker with a basket: both by 20%.', mult: { speed: 1.2, act: 0.8 } },
      { id: 'egg-boots', name: 'Non-Slip Boots', cost: 70,
        blurb: '+40% walking speed.', mult: { speed: 1.4 } },
      { id: 'egg-hands', name: 'Heatproof Feathers', cost: 95,
        blurb: 'Works a station 35% faster.', mult: { act: 0.65 } }
    ],
    lettuce: [
      { id: 'lettuce-sauce', name: 'Green Fingers', cost: 110,
        blurb: 'Quicker on the move and quicker with a leaf: both by 20%.', mult: { speed: 1.2, act: 0.8 } },
      { id: 'lettuce-boots', name: 'Non-Slip Boots', cost: 70,
        blurb: '+40% walking speed.', mult: { speed: 1.4 } },
      { id: 'lettuce-hands', name: 'Nimble Leaves', cost: 95,
        blurb: 'Works a station 35% faster.', mult: { act: 0.65 } }
    ],
    mushroom: [
      { id: 'mushroom-boots', name: 'Roller Skates', cost: 90,
        blurb: '+50% walking speed.', mult: { speed: 1.5 } },
      { id: 'mushroom-hands', name: 'Steady Tray', cost: 80,
        blurb: 'Picks up and hands over 35% faster.', mult: { act: 0.65 } }
    ]
  };
  [['cheese', 'Sharper Saw'], ['pickle', 'Mariachi Lessons'], ['dottie', 'Aerobatics'], ['mayo', 'Bigger Whisk'],
    ['ketchup', 'Extra Squeeze'], ['bbq', 'Smokehouse Diploma'], ['hot', 'Deep Breaths']].forEach(function (t) {
    CS.TRAINING[t[0]] = [
      { id: t[0] + '-boots', name: 'Non-Slip Boots', cost: 50, blurb: '+40% walking speed.', mult: { speed: 1.4 } },
      { id: t[0] + '-hands', name: t[1], cost: 65, blurb: 'Cooks 35% faster.', mult: { act: 0.65 } }
    ];
  });

  /* ---------------------------------------------------------- the chef
     Biscuit levels up as he cooks. Every order served is experience, a level
     is a skill point, and points buy ranks in the skills below from the shop.
     `per` is what one rank is worth; game.js and orders.js read the totals
     through CS.econ.skill(id). Feather Frenzy is the one active power: press
     Q (or the POWER button) for a burst of speed while the queue's patience
     stops draining.                                                        */
  CS.XP = { perOrder: 10, perExtra: 2, perTip: 3, perDay: 25 };
  CS.xpToNext = function (level) { return 60 + (level - 1) * 45; };

  CS.SKILLS = [
    { id: 'feet',   name: 'Quick Feet',     max: 3, per: 0.08,
      blurb: '+8% waddle speed per rank.' },
    { id: 'dash',   name: 'Hot Wings',      max: 3, per: 0.18,
      blurb: 'Dash recharges 18% faster per rank.' },
    { id: 'flap',   name: 'Extra Flap',     max: 2, per: 1,
      blurb: 'One more flap in the air per rank.' },
    { id: 'reach',  name: 'Long Neck',      max: 2, per: 0.45,
      blurb: 'Reach stations from a little further away.' },
    { id: 'sizzle', name: 'Sizzle Sense',   max: 3, per: 0.12,
      blurb: 'Food sits 12% longer in the oil before it burns, per rank.' },
    { id: 'charm',  name: 'Charming Cluck', max: 3, per: 0.06,
      blurb: 'Customers wait 6% longer per rank.' },
    { id: 'tips',   name: 'Golden Feathers', max: 3, per: 0.15,
      blurb: '+15% on every tip per rank.' },
    { id: 'frenzy', name: 'Feather Frenzy', max: 3, per: 2.5,
      blurb: 'Active power (Q): a burst of speed and the queue stops getting impatient. Each rank lasts longer.' },
    { id: 'fruit',  name: 'Golden Fruit',   max: 3, per: 3, trophy: 'trophy-rooster',
      blurb: 'Power up the Count\'s golden fruit (R): each rank keeps the kitchen golden for 3 more seconds.' },
    { id: 'freeze', name: 'Never-Melt Cherry', max: 3, per: 4, trophy: 'trophy-cone',
      blurb: 'Power up Sir Scoops\' cherry (T): each rank keeps your customers\' patience frozen for 4 more seconds.' }
  ];
  CS.FRENZY = { base: 4.5, speed: 1.45, cooldown: 50 };

  /* Two more powers, each won from a boss: owning the trophy is what makes
     them work, and ranks in the skill of the same name add seconds.
     fruit   everything on the fryers cooks `cook` times as fast, nothing
             burns, and tips are multiplied by `tips`
     freeze  nobody in the queue loses any patience at all                  */
  CS.POWERS = {
    fruit:  { trophy: 'trophy-rooster', base: 10, cooldown: 60, cook: 3, tips: 2, spark: 0xffd24a,
      on: 'GOLDEN FRUIT! Fast fryers, double tips', off: 'The golden glow fades', from: 'Count Plumwing' },
    freeze: { trophy: 'trophy-cone', base: 8, cooldown: 60, spark: 0xbfeaff,
      on: 'TIME FREEZE! Everyone will wait', off: 'The cherry thaws', from: 'Sir Scoops-a-Lot' }
  };

  /* With this many seconds left in the shift the helpers take nothing new
     out of the crates: it would only be thrown away when the doors close.  */
  CS.LAST_CALL = 20;

  /* ------------------------------------------------------------ upgrades
     Three kinds, and the kind decides what buying one actually does:
       gear   -- an instant, permanent modifier (see CS.econ.mod)
       part   -- adds a station to your stock, which you then place yourself
       land   -- unlocks a region of '~' into floor                        */
  CS.UPGRADES = [
    // cheap on purpose: the first thing the tutorial teaches you to buy
    { id: 'apron',   kind: 'gear', name: 'Lucky Apron',     cost: 8,
      blurb: 'Customers wait 3% longer. Biscuit looks very smart in it.', mod: { patience: 1.03 } },
    { id: 'basket',  kind: 'gear', name: 'Vented Baskets',  cost: 70,
      blurb: 'Everything fries 15% faster.', mod: { fryCook: 0.85 } },
    { id: 'basket2', kind: 'gear', name: 'Twin Burners',    cost: 165, needs: 'basket',
      blurb: 'Another 15% off the fryer clock.', mod: { fryCook: 0.85 } },
    { id: 'thermo',  kind: 'gear', name: 'Thermostat',      cost: 90,
      blurb: 'Half again as long before a basket burns.', mod: { fryGrace: 1.5 } },
    { id: 'bench',   kind: 'gear', name: 'Waiting Bench',   cost: 110,
      blurb: 'Customers wait 12% longer before walking out.', mod: { patience: 1.12 } },
    { id: 'tray',    kind: 'gear', name: 'Deep Trays',      cost: 60,
      blurb: 'Fit a fourth sauce cup on a plate.', mod: { cups: 4 } },
    { id: 'sign',    kind: 'gear', name: 'Roadside Sign',   cost: 180,
      blurb: 'One more customer in the queue at a time.', mod: { orders: 1 } },

    { id: 'fryer',   kind: 'part', name: 'Fryer',           cost: 85,  ch: 'F', wall: true, multi: true },
    { id: 'counter', kind: 'part', name: 'Prep Counter',    cost: 25,  ch: 'C', multi: true },
    { id: 'plates',  kind: 'part', name: 'Plate Stack',     cost: 30,  ch: 'P', multi: true },
    { id: 'buns',    kind: 'part', name: 'Bun Crate',       cost: 30,  ch: 'B' },
    { id: 'cups',    kind: 'part', name: 'Cup Dispenser',   cost: 35,  ch: 'U', wall: true },
    { id: 'bin',     kind: 'part', name: 'Trash Can',       cost: 20,  ch: 'X' },
    { id: 'chicken', kind: 'part', name: 'Chicken Crate',   cost: 45,  ch: 'K', wall: true },
    { id: 'spuds',   kind: 'part', name: 'Potato Bin',      cost: 45,  ch: 'T', wall: true },
    { id: 'ketchup', kind: 'part', name: 'Ketchup Bottle',  cost: 40,  ch: 'Y', wall: true },
    { id: 'bbq',     kind: 'part', name: 'BBQ Bottle',      cost: 40,  ch: 'Q', wall: true },
    { id: 'hot',     kind: 'part', name: 'Hot Sauce',       cost: 40,  ch: 'H', wall: true },
    { id: 'mayo',    kind: 'part', name: 'Mayo Bottle',     cost: 40,  ch: 'M', wall: true },
    { id: 'lettuce', kind: 'part', name: 'Lettuce Tray',    cost: 40,  ch: 'L', wall: true },
    { id: 'maters',  kind: 'part', name: 'Tomato Tray',     cost: 40,  ch: 'O', wall: true },
    { id: 'pickles', kind: 'part', name: 'Pickle Tray',     cost: 40,  ch: 'I', wall: true },
    { id: 'cheese',  kind: 'part', name: 'Cheese Board',    cost: 40,  ch: 'E', wall: true },
    { id: 'window',  kind: 'part', name: 'Serving Window',  cost: 200, ch: 'S', wall: 'north' },

    { id: 'backroom', kind: 'land', name: 'The Back Room', cost: 240,
      blurb: 'Two more rows behind the kitchen.', region: 'south' },
    { id: 'eastwing', kind: 'land', name: 'The East Wing', cost: 300,
      blurb: 'Four more columns of floor.', region: 'east' },
    // (the two wings above are no longer sold: a bigger kitchen only meant
    //  more walking. Saves that own one keep it, or sell it back in the shop.)

    /* ------------------------------------------------------ the dining room
       Decor makes the customers happier, and `happy` points are what it is
       worth: every point is +1% patience and +2% on tips (CS.HAPPY). Each
       piece shows up in the dining room. Floors and wallpaper are `slot`s:
       you can own several and switch between them for free, and only the one
       on display counts. */
    { id: 'hall', kind: 'decor', name: 'Grand Dining Hall', cost: 280, happy: 2,
      blurb: 'Knock through the east wall: a bigger dining room with space for more tables.' },
    { id: 'tables', kind: 'decor', name: 'Tables & Chairs', cost: 90, happy: 2,
      blurb: 'Four oak tables. Happy customers sit down to eat before they leave.' },
    { id: 'chairs', kind: 'decor', name: 'Cushioned Chairs', cost: 70, happy: 1, needs: 'tables',
      blurb: 'Royal-blue velvet cushions on every seat.' },
    { id: 'cloths', kind: 'decor', name: 'Tablecloths', cost: 60, happy: 2, needs: 'tables',
      blurb: 'Crisp checked cloths on every table.' },
    { id: 'tables2', kind: 'decor', name: 'More Tables', cost: 140, happy: 2, needs: 'hall',
      blurb: 'Four more tables to fill the Grand Hall.' },
    { id: 'plants', kind: 'decor', name: 'Potted Plants', cost: 50, happy: 1,
      blurb: 'Ferns and lemon trees in glazed pots round the room.' },
    { id: 'floorOak', kind: 'decor', slot: 'floor', name: 'Floor: Oak Parquet', cost: 80, happy: 1,
      blurb: 'Warm herringbone oak underfoot.' },
    { id: 'floorRug', kind: 'decor', slot: 'floor', name: 'Floor: Royal Carpet', cost: 120, happy: 2,
      blurb: 'A deep red carpet with a gold border.' },
    { id: 'floorMarble', kind: 'decor', slot: 'floor', name: 'Floor: Polished Marble', cost: 170, happy: 3,
      blurb: 'The same marble checker as the kitchen.' },
    { id: 'wallDamask', kind: 'decor', slot: 'wall', name: 'Wallpaper: Blue Damask', cost: 70, happy: 1,
      blurb: 'Royal blue with gold flourishes.' },
    { id: 'wallStripe', kind: 'decor', slot: 'wall', name: 'Wallpaper: Harvest Stripe', cost: 100, happy: 2,
      blurb: 'Cream and gold stripes, warm as toast.' },
    { id: 'wallRose', kind: 'decor', slot: 'wall', name: 'Wallpaper: Rose Garden', cost: 140, happy: 3,
      blurb: 'Climbing roses on a soft green trellis.' },
    { id: 'slushBar', kind: 'decor', name: 'Slushie Bar', cost: 220, happy: 3,
      blurb: 'Three swirling tanks of frozen fruit slushie by the back wall.' },
    { id: 'slushServer', kind: 'decor', name: 'Pom the Slushie Server', cost: 140, happy: 2, needs: 'slushBar',
      wage: { share: 0.05, min: 1.00, max: 14.00 },
      blurb: 'Hands out free slushies to the queue: that customer waits longer and tips 25% more.' },
    { id: 'statue', kind: 'decor', name: 'Golden Princess Statue', cost: 480, happy: 4,
      blurb: 'Princess Chicken Sandy in gleaming gold on a marble plinth. Biscuit polishes it twice a day.' }
  ];

  /* What happiness is worth: each point of it. */
  CS.HAPPY = { patience: 0.01, tips: 0.02, perTrophy: 1 };
  /* A complimentary slushie: how much patience it gives back, and the tip. */
  CS.SLUSHIE = { every: 7.0, patience: 0.22, tip: 1.25 };

  /* ---------------------------------------------------------------- utils */
  CS.MAP_W = CS.MAP[0].length;
  CS.MAP_H = CS.MAP.length;
  CS.OX = -(CS.MAP_W * CS.TILE) / 2;   // world-space origin offset
  CS.OZ = -(CS.MAP_H * CS.TILE) / 2;

  CS.tileToWorld = function (col, row) {
    return { x: CS.OX + (col + 0.5) * CS.TILE, z: CS.OZ + (row + 0.5) * CS.TILE };
  };
  CS.charAt = function (col, row) {
    if (row < 0 || row >= CS.MAP_H || col < 0 || col >= CS.MAP_W) return '#';
    return CS.MAP[row][col];
  };
  CS.isSolid = function (col, row) { return CS.charAt(col, row) !== '.'; };
  CS.lerp = function (a, b, t) { return a + (b - a) * t; };
  CS.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  CS.pick = function (arr, rng) { return arr[Math.floor((rng || Math.random)() * arr.length)]; };
  CS.shuffle = function (arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };

  /* Where the dining room's front door is. world.js cuts the hole here and
     orders.js walks customers through it, so the two must agree. */
  CS.DOOR_X = CS.OX + (CS.SERVE_COL + 0.5) * CS.TILE;   // straight behind the queue
  CS.DOOR_W = 2.8;
  CS.MAX_ORDERS_CAP = 5;       // widest the queue ever gets, Roadside Sign included
})(window.CS);
