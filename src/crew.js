/* The rest of the crew: one helper for every station.

   models.js builds the first five helpers; the specialists here plug into the
   same rig (same arms, legs, apron and face) with a look of their own. And
   every helper, old and new, has a quirk: the one little move they do over
   and over while they cook. staff.js plays it whenever `h.cooking` is true.

     LOOKS   what a specialist is made of, round the shared body
     TOOLS   what turns up in their hands while they cook, and only then
     QUIRKS  the move. Given the seconds spent cooking, each returns a pose:
             L, R   left and right arm [x, y, z]
             B      the body [x, y, z]
             y      how far off the floor
             s      stretch: over 1 is tall and thin, under 1 is squashed   */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var BY = 0.40;                                  // the middle of the body
  var sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI;

  var FIRE = [];                                  // Cinder's three flame colours

  function add(p, m) { p.add(m); return m; }
  function group(p, x, y, z) { var g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }

  /* Is there any work for this helper on the menu? November has no cheese,
     tomato or hot sauce, so those three have the month off. */
  CS.crewWanted = function (kind) {
    var def = CS.STAFF_DEFS[kind];
    return !!def && (!def.needs || CS.UNLOCKS.some(function (u) { return u.id === def.needs; }));
  };

  var LOOKS = CS.crewLooks = {
    /* Nibbles, a little mouse with big ears */
    cheese: {
      skin: { color: 0xd8cbe0, tex: 'fluff', rough: 0.9 }, dark: { color: 0xb7a5c4, rough: 0.85 }, R: [0.32, 0.36, 0.30], smile: [-0.045, 0.05],
      build: function (b, parts) {
        var PINK = { color: 0xffb3c6, rough: 0.8 };
        [-1, 1].forEach(function (s) {
          add(b, CS.ball(0.17, 0.17, 0.06, this.skin, s * 0.23, BY + 0.34, -0.03)).rotation.z = -s * 0.25;
          add(b, CS.ball(0.115, 0.115, 0.03, PINK, s * 0.23, BY + 0.34, 0.02)).rotation.z = -s * 0.25;
        }, this);
        add(b, CS.ball(0.10, 0.075, 0.08, this.skin, 0, BY + 0.015, 0.28));
        add(b, CS.ball(0.035, 0.028, 0.025, { color: 0xff7f9f, rough: 0.35 }, 0, BY + 0.05, 0.355));
        var tail = parts.tail = group(b, 0, BY - 0.2, -0.25);
        var c = add(tail, CS.torus(0.17, 0.022, PI * 1.1, PINK, 0, 0.15, -0.06)); c.rotation.set(0, PI / 2, -PI * 0.6);
      }
    },
    /* Dilly, a crisp green pickle */
    pickle: {
      skin: { color: 0x7fb53c, rough: 0.42 }, dark: { color: 0x5b8f2a, rough: 0.5 }, R: [0.28, 0.44, 0.27],
      build: function (b) {
        // flat freckles, sunk in so that they lie on the skin
        [[-0.6, 0.3], [0.55, 0.32], [2.3, 0.1], [3.1, 0.3], [4.0, 0.05], [1.9, -0.2], [4.4, -0.2], [0.1, 0.37]].forEach(function (p) {
          var r = Math.sqrt(1 - Math.pow(p[1] / 0.44, 2));
          add(b, CS.ball(0.035, 0.03, 0.035, this.dark, sin(p[0]) * 0.27 * r, BY + p[1], cos(p[0]) * 0.26 * r));
        }, this);
        // a jaunty sprig of dill
        var sprig = group(b, 0, BY + 0.42, 0); sprig.rotation.z = -0.2;
        add(sprig, CS.cyl(0.014, 0.02, 0.18, { color: 0x3f7a28 }, 0, 0.07, 0, 8));
        [[-1, 0.06], [1, 0.09], [-1, 0.13], [1, 0.16]].forEach(function (l) {
          add(sprig, CS.ball(0.075, 0.018, 0.03, { color: 0x4f9a2e, rough: 0.7 }, l[0] * 0.055, l[1], 0)).rotation.z = l[0] * 0.55;
        });
      }
    },
    /* Dottie, a ladybird: a spotty red shell and a cream face */
    dottie: {
      skin: { color: 0xfff0dc, rough: 0.6 }, dark: { color: 0x3a3048, rough: 0.55 }, R: [0.32, 0.36, 0.30],
      build: function (b, parts) {
        var RED = { color: 0xe23a34, rough: 0.28 }, INK = this.dark;
        // a snug dark hood behind the face
        var hood = add(b, CS.shell(0.335, 0.375, 0.315, INK, 0, PI * 2, 0, 0.72)); hood.position.y = BY; hood.rotation.x = -0.25;
        [-1, 1].forEach(function (s, i) {
          add(b, CS.cyl(0.011, 0.014, 0.17, INK, s * 0.10, BY + 0.40, 0.03, 8)).rotation.z = -s * 0.4;
          add(b, CS.ball(0.032, 0.032, 0.032, INK, s * 0.133, BY + 0.475, 0.03));
          // each half of the shell is a wing, hinged at the shoulder
          var w = parts[i ? 'wingR' : 'wingL'] = group(b, s * 0.03, BY + 0.24, -0.16);
          add(w, CS.ball(0.19, 0.29, 0.15, RED, s * 0.13, -0.2, -0.09));
          [[0.12, -0.09, 0.212], [0.19, -0.26, 0.205], [0.07, -0.30, 0.205]].forEach(function (p) {
            add(w, CS.ball(0.045, 0.05, 0.025, INK, s * p[0], p[1], -p[2]));
          });
        });
      }
    },
    /* Mallow, a soft little marshmallow with a whipped peak */
    mayo: {
      skin: { color: 0xfff6ec, rough: 0.72 }, dark: { color: 0xf3dcd2, rough: 0.75 }, R: [0.35, 0.35, 0.33],
      build: function (b) {
        var CREAM = { color: 0xfffaf0, rough: 0.5 };
        add(b, CS.ball(0.25, 0.10, 0.24, CREAM, 0, BY + 0.29, 0));
        add(b, CS.ball(0.18, 0.09, 0.17, CREAM, 0.015, BY + 0.37, 0));
        add(b, CS.ball(0.11, 0.08, 0.10, CREAM, 0, BY + 0.44, 0));
        add(b, CS.cone(0.07, 0.13, CREAM, 0.012, BY + 0.525, 0, 14)).rotation.z = -0.25;
        // a pink ribbon round the whipped top
        add(b, CS.torus(0.238, 0.022, PI * 2, { color: 0xff9fbd, rough: 0.6 }, 0, BY + 0.265, 0)).rotation.x = PI / 2;
      }
    },
    /* Barnaby, a bear cub who loves a barbecue */
    bbq: {
      skin: { color: 0xa9683a, tex: 'fluff', rough: 0.92 }, dark: { color: 0x844c28, rough: 0.9 }, R: [0.35, 0.37, 0.32], smile: [-0.06, 0.055],
      build: function (b) {
        var CREAM = { color: 0xf0cf9e, rough: 0.85 };
        [-1, 1].forEach(function (s) {
          add(b, CS.ball(0.105, 0.105, 0.06, this.skin, s * 0.23, BY + 0.30, -0.01));
          add(b, CS.ball(0.062, 0.062, 0.025, CREAM, s * 0.23, BY + 0.30, 0.042));
        }, this);
        add(b, CS.ball(0.13, 0.095, 0.08, CREAM, 0, BY + 0.0, 0.29));
        add(b, CS.ball(0.045, 0.034, 0.028, { color: 0x3a2018, rough: 0.25 }, 0, BY + 0.05, 0.36));
      }
    },
    /* Squish, a squeezy ketchup bottle */
    ketchup: {
      skin: { color: 0xe8402f, rough: 0.25 }, dark: { color: 0xb92a20, rough: 0.35 }, R: [0.31, 0.38, 0.29],
      build: function (b) {
        var WHITE = { color: 0xfffaf0, rough: 0.4 };
        add(b, CS.cyl(0.17, 0.25, 0.10, this.skin, 0, BY + 0.31, 0, 22));
        add(b, CS.cyl(0.18, 0.18, 0.075, WHITE, 0, BY + 0.385, 0, 22));
        add(b, CS.cone(0.10, 0.20, WHITE, 0, BY + 0.51, 0, 18));
        add(b, CS.ball(0.03, 0.035, 0.03, this.skin, 0, BY + 0.60, 0));
      }
    },
    /* Cinder, Ignatia's youngest: a bright red baby dragon, always delighted */
    hot: {
      skin: { color: 0xff2f22, rough: 0.38 }, dark: { color: 0xd01c18, rough: 0.42 }, R: [0.34, 0.37, 0.31], smile: [-0.055, 0.105],
      build: function (b, parts) {
        var GOLD = { color: 0xffc83a, rough: 0.4 }, CREAM = { color: 0xffedc4, rough: 0.5 }, INK = { color: 0x6a1010, rough: 0.6 };
        // a stubby snout with two little nostrils
        add(b, CS.ball(0.165, 0.10, 0.13, this.skin, 0, BY + 0.0, 0.28));
        [-1, 1].forEach(function (s, i) {
          add(b, CS.ball(0.017, 0.014, 0.012, INK, s * 0.058, BY + 0.045, 0.388));
          var h = add(b, CS.cone(0.055, 0.19, CREAM, s * 0.15, BY + 0.40, -0.03, 14)); h.rotation.set(-0.3, 0, -s * 0.28);
          // round little wings, gold inside
          var w = parts[i ? 'wingR' : 'wingL'] = group(b, s * 0.13, BY + 0.1, -0.25);
          add(w, CS.ball(0.18, 0.12, 0.03, this.dark, s * 0.14, 0.08, 0)).rotation.z = s * 0.6;
          add(w, CS.ball(0.135, 0.08, 0.03, GOLD, s * 0.14, 0.08, 0.012)).rotation.z = s * 0.6;
          add(w, CS.ball(0.10, 0.07, 0.028, this.dark, s * 0.13, -0.03, 0)).rotation.z = s * 0.1;
        }, this);
        [[0.375, 0.02, 0.06], [0.33, -0.14, 0.065], [0.21, -0.255, 0.06], [0.05, -0.31, 0.05]].forEach(function (p, i) {
          add(b, CS.cone(p[2], 0.11, GOLD, 0, BY + p[0], p[1], 10)).rotation.x = -0.1 - i * 0.5;
        });
        var tail = parts.tail = group(b, 0, BY - 0.24, -0.22);
        add(tail, CS.ball(0.10, 0.09, 0.17, this.skin, 0, 0, -0.08));
        add(tail, CS.ball(0.06, 0.06, 0.14, this.skin, 0, 0.055, -0.24)).rotation.x = 0.5;
        var tip = add(tail, CS.cone(0.085, 0.17, GOLD, 0, 0.17, -0.37, 12)); tip.rotation.x = -0.6; tip.scale.z = 0.45;

        // the fire itself: orange, then gold, then a white heart, each drawn
        // over the last so that it glows from the inside out
        var f = parts.flame = group(b, 0, BY - 0.02, 0.39);
        [[0.17, 0.72, 0xff5a10], [0.115, 0.52, 0xffc81e], [0.06, 0.32, 0xfffbd8]].forEach(function (l, i) {
          var m = FIRE[i] || (FIRE[i] = new THREE.MeshBasicMaterial({ color: CS.linear(l[2]), transparent: true, depthWrite: false, toneMapped: false }));
          var L = l[1], ball = add(f, CS.ball(l[0], l[0], L * 0.42, m, 0, 0, L * 0.36));
          var tip = add(f, CS.cone(l[0] * 0.86, L * 0.62, m, 0, 0, L * 0.80, 18)); tip.rotation.x = PI / 2;
          [ball, tip].forEach(function (x) { x.renderOrder = 5 + i; x.receiveShadow = false; x.userData.glow = true; x.userData.noBake = true; });
        });
        CS.noMirror(f);
        f.visible = false;
      }
    }
  };

  /* ------------------------------------------------------------- tools
     Held at the end of an arm, so `down` the arm is away from the hand. */
  var WOOD = { color: 0xb5793f, rough: 0.7 }, STEEL = { color: 0xdfe6ee, rough: 0.25, metal: 0.6 };
  function tool(parts, side) {
    var g = group(parts[side || 'armR'], side === 'armL' ? -0.03 : 0.03, -0.23, 0);
    parts.tools.push(g);
    return g;
  }
  var TOOLS = {
    potato: function (p) {                        // a skimmer to shake
      var g = tool(p);
      add(g, CS.cyl(0.018, 0.018, 0.22, WOOD, 0, -0.10, 0, 8));
      add(g, CS.torus(0.085, 0.016, PI * 2, STEEL, 0, -0.28, 0));
      add(g, CS.ball(0.08, 0.08, 0.012, STEEL, 0, -0.28, 0));
    },
    egg: function (p) {                           // tongs
      var g = tool(p);
      [-1, 1].forEach(function (s) { add(g, CS.box(0.025, 0.28, 0.035, STEEL, s * 0.03, -0.13, 0)).rotation.z = s * 0.12; });
    },
    lettuce: function (p) {                       // a leaf in each hand
      ['armL', 'armR'].forEach(function (a) {
        var g = tool(p, a);
        add(g, CS.ball(0.10, 0.14, 0.025, { color: 0x8fdc55, rough: 0.7 }, 0, -0.10, 0));
        add(g, CS.ball(0.016, 0.11, 0.032, { color: 0xd8f3b0, rough: 0.7 }, 0, -0.08, 0));
      });
    },
    cheese: function (p) {                        // a little saw-knife
      var g = tool(p);
      add(g, CS.cyl(0.022, 0.026, 0.11, { color: 0xffb930 }, 0, -0.04, 0, 10));
      add(g, CS.box(0.018, 0.26, 0.06, STEEL, 0, -0.22, 0));
    },
    dottie: function (p) {                        // a chopper
      var g = tool(p);
      add(g, CS.cyl(0.022, 0.026, 0.10, { color: 0x3a3048 }, 0, -0.04, 0, 10));
      add(g, CS.box(0.02, 0.18, 0.13, STEEL, 0, -0.18, 0.03));
    },
    pickle: function (p) {                        // a pickle jar to shake in each hand
      ['armL', 'armR'].forEach(function (a) {
        var g = tool(p, a);
        add(g, CS.cyl(0.075, 0.075, 0.15, { color: 0xb9dc7a, rough: 0.2 }, 0, -0.10, 0, 16));
        add(g, CS.cyl(0.08, 0.08, 0.04, { color: 0xf0a63c, rough: 0.4 }, 0, -0.195, 0, 16));
      });
    },
    mayo: function (p) {                          // a balloon whisk
      var g = tool(p);
      add(g, CS.cyl(0.02, 0.024, 0.13, { color: 0xff9fbd }, 0, -0.05, 0, 10));
      [0, PI / 3, PI * 2 / 3].forEach(function (r) { var t = add(g, CS.torus(0.075, 0.009, PI * 2, STEEL, 0, -0.21, 0)); t.scale.y = 1.35; t.rotation.y = r; });
    },
    bbq: function (p) {                           // a basting brush
      var g = tool(p);
      add(g, CS.cyl(0.018, 0.022, 0.20, WOOD, 0, -0.08, 0, 10));
      add(g, CS.box(0.12, 0.05, 0.04, STEEL, 0, -0.20, 0));
      add(g, CS.box(0.115, 0.10, 0.035, { color: 0x7a2c14, rough: 0.35 }, 0, -0.265, 0));
    }
  };

  /* models.js calls this once the arms are on. */
  CS.crewTools = function (kind, parts, rig) {
    parts.tools = [];
    if (TOOLS[kind]) TOOLS[kind](parts);
    if (kind === 'tomato') {                      // Dollop's bun, tossed over the plate
      var bun = parts.bun = group(rig, 0, 1.0, 0.50);
      add(bun, CS.ball(0.13, 0.085, 0.13, { color: 0xe8a850, rough: 0.55 }));
      add(bun, CS.ball(0.09, 0.03, 0.09, { color: 0xf6c878, rough: 0.6 }, 0, 0.066, 0));
      parts.tools.push(bun);
    }
    parts.tools.forEach(function (g) { g.visible = false; });
  };

  /* ------------------------------------------------------------ quirks */
  function every(h, dt, gap) {                    // true once every `gap` seconds
    h.fxT = (h.fxT || 0) + dt;
    if (h.fxT < gap) return false;
    h.fxT = 0;
    return true;
  }
  /* A bead `f` in front of the helper, `y` up. */
  function bit(h, f, y, o) {
    var a = h.group.rotation.y;
    CS.fx.spawn(h.x + sin(a) * f + (Math.random() - 0.5) * 0.2, y, h.z + cos(a) * f + (Math.random() - 0.5) * 0.2, o);
  }

  var QUIRKS = {
    /* Clucky pecks at the pan and flaps with every peck */
    egg: function (t) {
      var k = Math.pow(abs(sin(t * 5)), 3), f = sin(t * 20) * 0.35;
      return { L: [-0.5, 0, -1.0 - f], R: [-1.3, 0, 0.5 + f], B: [k * 0.38, 0, 0], y: (1 - k) * 0.05 };
    },
    /* Spud shimmies from foot to foot, shaking the basket */
    potato: function (t) {
      var k = sin(t * 9);
      return { L: [-1.25 + k * 0.25, 0, 0.2], R: [-1.25 - k * 0.25, 0, -0.2], B: [0, k * 0.4, sin(t * 9 + 0.6) * 0.17], y: abs(k) * 0.05 };
    },
    /* Dollop flips a bun, and jumps to meet it like a wobbly jelly */
    tomato: function (t, p) {
      var u = (t * 1.5) % 1, up = 4 * u * (1 - u);
      p.bun.position.y = 0.98 + up * 0.75; p.bun.rotation.x = u * PI * 2;
      return { L: [-1.25 - up * 0.4, 0, 0], R: [-1.25 - up * 0.4, 0, 0], B: [-up * 0.12, 0, 0], s: 0.88 + up * 0.22 };
    },
    /* Sprout pirouettes with an arm full of leaves */
    lettuce: function (t, p, h, dt) {
      if (every(h, dt, 0.16)) bit(h, 0.3, 1.0, { color: 0x8fdc55, life: 0.7, vy: 1.2, size: 0.09, g: -2.5 });
      return { L: [0, 0, -1.75 + sin(t * 8) * 0.2], R: [0, 0, 1.75 - sin(t * 8) * 0.2], B: [0, t * 7.5, 0], y: 0.03 + abs(sin(t * 7.5)) * 0.05 };
    },
    /* Button bows low and sweeps the plate through, like a proper footman */
    mushroom: function (t) {
      var k = (1 - cos(t * 9)) / 2;
      return { L: [-1.35, 0, 0], R: [-0.4, 0, 0.5 + k * 1.3], B: [k * 0.42, 0, 0] };
    },
    /* Nibbles saws with all her might, tail going like a metronome */
    cheese: function (t, p, h, dt) {
      var k = sin(t * 13);
      p.tail.rotation.y = sin(t * 13) * 0.7;
      if (every(h, dt, 0.2)) bit(h, 0.6, 0.95, { color: 0xffcf4a, life: 0.5, vy: 0.9, size: 0.07, g: -3 });
      return { L: [-1.15, 0, 0.25], R: [-1.2 + k * 0.45, 0, -0.15], B: [0.14 + k * 0.09, k * 0.1, 0] };
    },
    /* Dilly plays the jars like maracas, hips and all */
    pickle: function (t) {
      var k = sin(t * 11);
      return { L: [-2.3 + k * 0.45, 0, -0.35], R: [-2.3 - k * 0.45, 0, 0.35], B: [0, sin(t * 5.5) * 0.35, sin(t * 5.5) * 0.2], y: abs(sin(t * 5.5)) * 0.07 };
    },
    /* Dottie chops so fast that her wings lift her off the floor */
    dottie: function (t, p, h, dt) {
      var w = abs(sin(t * 34)) * 0.6 + 0.35;
      p.wingL.rotation.z = -w; p.wingR.rotation.z = w;
      if (every(h, dt, 0.2)) bit(h, 0.6, 0.95, { color: 0xff5a48, life: 0.45, vy: 1.0, size: 0.07, g: -3 });
      return { L: [-1.0, 0, 0.3], R: [-1.35 + sin(t * 24) * 0.45, 0, -0.1], B: [0.12, 0, 0], y: 0.17 + sin(t * 5) * 0.04 };
    },
    /* Mallow whisks in circles, and wobbles round after the whisk */
    mayo: function (t) {
      var c = cos(t * 9), s = sin(t * 9);
      return { L: [-1.1, 0, 0.3], R: [-1.15 + s * 0.28, 0, c * 0.35 - 0.1], B: [s * 0.13, 0, c * 0.15], s: 1 + sin(t * 18) * 0.04 };
    },
    /* Barnaby paints with big slow strokes, and stirs up a little smoke */
    bbq: function (t, p, h, dt) {
      var k = sin(t * 5.5);
      if (every(h, dt, 0.28)) bit(h, 0.7, 1.1, { color: 0xb9a49a, life: 0.8, vy: 0.9, vx: 0, vz: 0, size: 0.12, g: 0.2 });
      return { L: [-0.2, 0, -0.75], R: [-1.35 + abs(k) * 0.2, 0, k * 0.75], B: [0.08, k * 0.4, -k * 0.09] };
    },
    /* Squish squeezes himself flat, then springs up with a squirt */
    ketchup: function (t, p, h, dt) {
      var u = (t * 1.9) % 1, down = u < 0.45 ? sin(u / 0.45 * PI / 2) : 0, up = u < 0.45 ? 0 : sin((u - 0.45) / 0.55 * PI);
      if (up > 0.6 && every(h, dt, 0.07)) bit(h, 0.05, 1.45, { color: CS.ING.ketchup.color, life: 0.6, vy: 2.0, size: 0.09, g: -5 });
      return { L: [0, 0, -0.5 + down * 0.3 - up * 1.4], R: [0, 0, 0.5 - down * 0.3 + up * 1.4], B: [0, 0, 0], y: up * 0.17, s: 1 - down * 0.26 + up * 0.14 };
    },
    /* Cinder: a big breath in, cheeks full, and then WHOOSH */
    hot: function (t, p, h, dt) {
      var u = (t * 0.95) % 1, inn = u < 0.3 ? sin(u / 0.3 * PI / 2) : Math.max(0, 1 - (u - 0.3) / 0.1), out = u < 0.3 ? 0 : Math.min(1, (u - 0.3) / 0.1) * Math.min(1, (1 - u) / 0.12);
      var w = sin(t * 16) * 0.4;
      p.wingL.rotation.z = -w; p.wingR.rotation.z = w;
      p.tail.rotation.y = sin(t * 11) * 0.5;
      p.flame.visible = out > 0.05;
      p.flame.scale.set(out * (0.95 + sin(t * 41) * 0.16), out * (0.95 + sin(t * 37 + 1) * 0.16), out * (1.1 + sin(t * 29) * 0.2));
      if (out > 0.5 && every(h, dt, 0.05)) bit(h, 1.05, 0.85, { color: Math.random() < 0.5 ? 0xffd83a : 0xff7a1c, life: 0.45, vy: 1.7, size: 0.1, g: 0.8 });
      return { L: [0.3 * inn - 0.5 * out, 0, -0.6 - inn * 0.5], R: [0.3 * inn - 0.5 * out, 0, 0.6 + inn * 0.5], B: [-0.26 * inn + 0.16 * out, 0, 0], y: out * 0.04, s: 1 + inn * 0.09 };
    }
  };

  function mix(a, b, k) { return a + (b - a) * k; }

  /* Ease into the quirk while the helper is cooking and back out after. */
  CS.crewQuirk = function (h, dt) {
    var p = h.parts, b = p.body;
    b.rotation.x = b.rotation.y = 0;
    p.armL.rotation.y = p.armL.rotation.z = p.armR.rotation.y = p.armR.rotation.z = 0;
    if (h.cooking) h.quirkT = (h.quirkT || 0) + dt; else if (!h.quirk) h.quirkT = 0;
    h.quirk = CS.clamp((h.quirk || 0) + (h.cooking ? dt : -dt) * 7, 0, 1);
    p.tools.forEach(function (g) { g.visible = !!h.cooking; });
    if (!h.quirk) {
      [p.tail, p.wingL, p.wingR].forEach(function (g) { if (g) g.rotation.set(0, 0, 0); });
      if (p.flame) p.flame.visible = false;
      // a happy dragon wags all day long
      if (h.kind === 'hot') p.tail.rotation.y = sin(h.bob * 2) * 0.3;
      return;
    }
    var k = h.quirk, q = QUIRKS[h.kind](h.quirkT, p, h, dt);
    if (!h.cooking && p.flame) p.flame.visible = false;
    ['L', 'R'].forEach(function (s) {
      var r = p['arm' + s].rotation, a = q[s];
      r.set(mix(r.x, a[0], k), a[1] * k, a[2] * k);
    });
    b.rotation.set(q.B[0] * k, q.B[1] * k, mix(b.rotation.z, q.B[2], k));
    h.group.position.y += (q.y || 0) * k;
    var s = mix(1, q.s || 1, k);
    b.scale.set(b.scale.x / Math.sqrt(s), b.scale.y * s, b.scale.z / Math.sqrt(s));
  };
})(window.CS);
