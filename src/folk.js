/* The customers: everybody who lives on the Twelve Isles.

   Each island has its own crowd (a world's `folk` list in worlds.js), and
   they are all built on one chibi rig -- a big head on a small body, stubby
   limbs -- which is what lets orders.js drive a single walk cycle for every
   one of them. A species is just a row of parts to bolt on:

     fur/belly/trim  the coat, the tummy and one accent colour
     ears     long round pointy big floppy flop-long tuft
     face     pad snout beak duck hook frog gator trunk visor none
     eyes     glossy happy top owl one three mask glow
     horns    goat ram unicorn antler antenna knobs
     hat      cap bun frosting flame leaf helmet snow cloud star
     back     shell spikes wool wings bat fairy beetle cape hump
     tail     cotton curl long bushy ring fish flat fan none
     legs     paw bird
     sway     how orders.js moves the tail: up | wag | none
     voice    which call audio.js gives them
     tint     what shows on the ticket: kept readably different per island

   `parts` is the contract with orders.js, dining.js and grounds.js: legL,
   legR, armL, armR, head, body, tail, eyes and mark.                      */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  function S(name, fur, belly, trim, tint, voice, o) {
    o = o || {};
    o.name = name; o.look = voice; o.fur = fur; o.belly = belly; o.trim = trim; o.tint = tint;
    o.sway = o.sway || 'none';
    o.tail = o.tail || 'none';
    return o;
  }

  CS.CRITTERS = [
    /* ---- the farm ---- */
    S('Bunny', 0xf2e6da, 0xffffff, 0xffa8b8, 0xf0b8c8, 'squeak', { ears: 'long', face: 'pad', tail: 'cotton' }),
    S('Lamb', 0xfffaf0, 0xffffff, 0x5a4a48, 0xe8e0d0, 'baa', { ears: 'floppy', face: 'none', skin: 0x6a5a56, back: 'wool', hat: 'wool', tail: 'cotton' }),
    S('Piglet', 0xffb0b8, 0xffd0d4, 0xe8808e, 0xff8a9a, 'oink', { ears: 'pointy', face: 'snout', tail: 'curl' }),
    S('Duckling', 0xffe26a, 0xfff2b0, 0xf0902a, 0xf6cc3a, 'quack', { face: 'duck', legs: 'bird', tail: 'fan', back: 'wings' }),
    S('Field Mouse', 0xb09a8a, 0xe8dccc, 0xffb0b0, 0xa08878, 'squeak', { ears: 'round', face: 'pad', tail: 'long', sway: 'up' }),
    S('Barn Cat', 0xe89a4a, 0xfff0dc, 0xc87a30, 0xe08a3a, 'meow', { ears: 'pointy', face: 'pad', tail: 'long', sway: 'up', stripes: 0xc06a24 }),
    S('Farm Pup', 0xc89a68, 0xfff4e4, 0x7a5232, 0x9a6a3c, 'woof', { ears: 'floppy', face: 'pad', tail: 'long', sway: 'wag' }),
    S('Calf', 0xfffaf4, 0xffe0d4, 0x4a3a38, 0x5a4a48, 'moo', { ears: 'floppy', face: 'snout', horns: 'knobs', tail: 'long', sway: 'up', patch: 0x4a3a38 }),
    /* ---- candy land ---- */
    S('Gumdrop', 0xff6a9a, 0xffa8c4, 0xffffff, 0xff5a90, 'boing', { smooth: true, shape: 'drop', face: 'smile', sugar: true }),
    S('Gingerbread', 0xc07a3a, 0xd8965a, 0xffffff, 0xb0682a, 'boing', { smooth: true, face: 'smile', iced: true }),
    S('Marshmallow', 0xffffff, 0xfff0f6, 0xffc0d8, 0xf4e8f0, 'squeak', { smooth: true, shape: 'box', face: 'smile' }),
    S('Jellybean', 0x7ad87a, 0xb8f0b0, 0xffffff, 0x58c458, 'boing', { smooth: true, shape: 'bean', face: 'smile' }),
    S('Cupcake', 0x9ad0ff, 0xc8e6ff, 0xfff0f6, 0x6ab4f4, 'boing', { smooth: true, face: 'smile', hat: 'frosting' }),
    /* ---- the beach ---- */
    S('Crab', 0xf0603a, 0xffa888, 0xd84a28, 0xf0502a, 'click', { smooth: true, face: 'smile', eyes: 'top', claws: true }),
    S('Otter', 0x8a6244, 0xe0c8a8, 0x5a3e2a, 0x80583a, 'squeak', { ears: 'round', face: 'pad', tail: 'flat', small: 0.6 }),
    S('Turtle', 0x7ab86a, 0xf0e4b0, 0x8a6a3a, 0x5aa04a, 'blub', { smooth: true, face: 'frog', back: 'shell' }),
    S('Seal Pup', 0xc8d4de, 0xf4f8fc, 0x7a8a98, 0x9ab0c0, 'arf', { smooth: true, face: 'pad', tail: 'fish' }),
    S('Pelican', 0xfdfbf4, 0xffffff, 0xf6b03a, 0xf6b03a, 'quack', { face: 'hook', legs: 'bird', tail: 'fan', back: 'wings' }),
    /* ---- the swamp ---- */
    S('Frog', 0x6cc04a, 0xe4f0b0, 0x4a9a30, 0x58b038, 'ribbit', { smooth: true, face: 'frog', eyes: 'top' }),
    S('Newt', 0xf0904a, 0xffd0a0, 0x7a3ad0, 0xf08030, 'blub', { smooth: true, face: 'frog', tail: 'long', sway: 'wag', horns: 'knobs' }),
    S('Mudling', 0x7a5a3a, 0x9a7a52, 0x6a9a3a, 0x6a4a2a, 'blub', { smooth: true, shape: 'drop', face: 'smile', hat: 'leaf' }),
    S('Heron', 0x9ab0c8, 0xf4f8fc, 0xe8b040, 0x7a98b8, 'quack', { face: 'beak', legs: 'bird', tail: 'fan', back: 'wings', crest: 0x3a4a5a }),
    S('Gator Kid', 0x5a9a5a, 0xd8e4a0, 0x3e7a3e, 0x3e8a44, 'growl', { smooth: true, face: 'gator', eyes: 'top', tail: 'long', sway: 'wag', spine: 0x3e7a3e }),
    /* ---- the forest ---- */
    S('Fox', 0xe8742a, 0xfff4e8, 0x3a2a28, 0xe8641a, 'yip', { ears: 'pointy', face: 'pad', tail: 'bushy', sway: 'wag' }),
    S('Owl', 0x9a7a5a, 0xf0dcc0, 0xf0a030, 0x8a6a4a, 'hoot', { ears: 'tuft', face: 'beak', eyes: 'owl', legs: 'bird', back: 'wings', small: 0.5 }),
    S('Hedgehog', 0xf0d8b8, 0xfff0dc, 0x7a5a44, 0xc8a074, 'squeak', { ears: 'round', face: 'pad', back: 'spikes', small: 0.6 }),
    S('Toadstool', 0xfbf0e0, 0xffffff, 0xc84a8a, 0xc84a8a, 'boing', { smooth: true, face: 'smile', hat: 'cap' }),
    S('Fawn', 0xd09a68, 0xfff0e0, 0x7a5232, 0xd0a070, 'baa', { ears: 'floppy', face: 'pad', horns: 'antler', tail: 'cotton', spots: 0xfff4e4 }),
    S('Squirrel', 0xb0603a, 0xffe8d0, 0x8a4424, 0xa04a2a, 'squeak', { ears: 'tuft', face: 'pad', tail: 'bushy', sway: 'up' }),
    S('Little Ghost', 0xf4f0ff, 0xffffff, 0xc8b8ff, 0xd8ccff, 'chime', { smooth: true, face: 'smile' }),
    S('Pumpkin Kid', 0xff9a3a, 0xffbe6a, 0x5a9a3a, 0xf08a2a, 'boing', { smooth: true, face: 'smile', hat: 'leaf' }),
    S('Moth', 0xe8e0f4, 0xffffff, 0xa08ad8, 0xb8a0ec, 'chime', { horns: 'antenna', face: 'smile', back: 'fairy' }),
    /* ---- the underground city ---- */
    S('Mole', 0x5a5060, 0x8a7a88, 0xff9aa8, 0x5a4a68, 'squeak', { face: 'snout', eyes: 'happy', hat: 'miner' }),
    S('Raccoon', 0x9a98a4, 0xe8e6ee, 0x3a3844, 0x8a8898, 'yip', { ears: 'pointy', face: 'pad', eyes: 'mask', tail: 'ring', sway: 'up' }),
    S('Bat', 0x7a5a98, 0xc0a8d8, 0x5a3a78, 0x8a5ab8, 'squeak', { ears: 'big', face: 'smile', back: 'bat' }),
    S('Bunfolk', 0xe8ac5c, 0xf8d498, 0x6fbf3a, 0xe8a040, 'boing', { smooth: true, face: 'smile', hat: 'bun' }),
    S('Pigeon', 0x8a94a8, 0xc0c8d8, 0x5ab0a0, 0x6a7a98, 'hoot', { face: 'beak', legs: 'bird', tail: 'fan', back: 'wings', collar: 0x6ac0a0 }),
    /* ---- the desert ---- */
    S('Fennec', 0xf4d8a8, 0xfffaf0, 0xe0a878, 0xf0cc8c, 'yip', { ears: 'big', face: 'pad', tail: 'bushy', sway: 'wag' }),
    S('Camel', 0xd8a868, 0xf0d0a0, 0xa87840, 0xc89050, 'moo', { ears: 'round', face: 'snout', back: 'hump', tail: 'long', sway: 'up', fez: 0xc8303a, small: 0.6 }),
    S('Lizard', 0x5ac0a0, 0xe8f4c0, 0x2a8a70, 0x3ab090, 'click', { smooth: true, face: 'frog', tail: 'long', sway: 'wag', spine: 0xf0a03a }),
    S('Scarab', 0x3a7ac0, 0x6aa8e0, 0xf2c14e, 0x2a6ab8, 'click', { smooth: true, face: 'smile', back: 'beetle', horns: 'antenna' }),
    S('Tortoise', 0xb8a860, 0xf0e4b0, 0x9a6a3a, 0xa08a40, 'blub', { smooth: true, face: 'frog', back: 'shell' }),
    S('Vulture', 0x5a4a58, 0xf0e8e0, 0xf0a08a, 0x6a4a60, 'quack', { face: 'hook', legs: 'bird', skin: 0xf4b8a0, collar: 0xfffaf0, back: 'wings', tail: 'fan' }),
    S('Jerboa', 0xe8c498, 0xfff4e4, 0xffb0a8, 0xf8dca8, 'squeak', { ears: 'long', face: 'pad', tail: 'long', sway: 'up' }),
    /* ---- the ice ---- */
    S('Penguin', 0x2e3a58, 0xffffff, 0xf6a02a, 0x2e3a68, 'quack', { smooth: true, face: 'duck', legs: 'bird', back: 'wings', whiteface: true }),
    S('Polar Cub', 0xfbfaf4, 0xffffff, 0x4a4a58, 0xe8ecf0, 'growl', { ears: 'round', face: 'pad', tail: 'cotton', scarf: 0xc8302e }),
    S('Yeti', 0xd8ecff, 0xa8ccec, 0x7aa8d8, 0x9acaf0, 'growl', { face: 'fang', horns: 'goat', back: 'wool', small: 0.8 }),
    S('Snowfolk', 0xffffff, 0xffffff, 0xf0802a, 0xf08a3a, 'chime', { smooth: true, face: 'carrot', hat: 'top', buttons: 0x2a2a38 }),
    S('Arctic Fox', 0xf0f6ff, 0xffffff, 0x8aa8d0, 0xb8cce8, 'yip', { ears: 'pointy', face: 'pad', tail: 'bushy', sway: 'wag' }),
    S('Walrus', 0xa87a68, 0xd0a894, 0xfff8e8, 0xa06a54, 'arf', { smooth: true, face: 'tusk', tail: 'fish' }),
    /* ---- thunder mountain ---- */
    S('Goat Kid', 0xf4ead8, 0xffffff, 0xa08a6a, 0xd8c098, 'baa', { ears: 'floppy', face: 'snout', horns: 'goat', tail: 'cotton', beard: true }),
    S('Storm Puff', 0x8a94c8, 0xb8c0e8, 0xffe84a, 0x6a78c0, 'zap', { smooth: true, face: 'smile', hat: 'cloud', spark: true }),
    S('Eaglet', 0x7a5a3a, 0xfffaf0, 0xf6b82a, 0x7a5430, 'hoot', { face: 'hook', legs: 'bird', tail: 'fan', back: 'wings', whiteface: true }),
    S('Pika', 0xc0a080, 0xf4e4cc, 0xff9a8a, 0xc09068, 'squeak', { ears: 'round', face: 'pad', tail: 'cotton' }),
    S('Ram', 0xe8e0d4, 0xffffff, 0xc09a5a, 0xc0a878, 'baa', { ears: 'floppy', face: 'none', skin: 0x7a6a64, horns: 'ram', back: 'wool', hat: 'wool' }),
    S('Boulderling', 0x8a8a98, 0xa8a8b4, 0x7ac05a, 0x787888, 'growl', { smooth: true, shape: 'box', face: 'smile', hat: 'leaf' }),
    /* ---- the ember realm ---- */
    S('Emberling', 0xffa83a, 0xffd87a, 0xff6a1a, 0xff8a1a, 'crackle', { smooth: true, shape: 'drop', face: 'smile', hat: 'flame', hot: 0x5a2400 }),
    S('Salamander', 0x3a3238, 0xf6c83a, 0xf6a020, 0xf6b820, 'crackle', { smooth: true, face: 'frog', tail: 'long', sway: 'wag', spots: 0xf6b020 }),
    S('Red Panda', 0xc0502a, 0x3a2420, 0xfff4e8, 0xc04018, 'yip', { ears: 'round', face: 'pad', tail: 'ring', sway: 'up', whitebrow: true }),
    S('Coal Cub', 0x3a3640, 0x5a5460, 0xff6a2a, 0x4a4450, 'growl', { ears: 'round', face: 'pad', eyes: 'glow', cracks: 0xff6a1a }),
    S('Dragonet', 0xe05a4a, 0xffd890, 0xf0b040, 0xe04030, 'growl', { smooth: true, face: 'gator', horns: 'goat', back: 'bat', tail: 'long', sway: 'wag', small: 0.7 }),
    S('Phoenix Chick', 0xff8a3a, 0xffe08a, 0xf6b020, 0xff7030, 'chirp', { face: 'beak', legs: 'bird', tail: 'fan', back: 'wings', hat: 'flame' }),
    /* ---- the clouds ---- */
    S('Cloud Lamb', 0xffffff, 0xffffff, 0xffb8d8, 0xffd0e4, 'baa', { ears: 'floppy', face: 'none', skin: 0xffe0d4, back: 'wool', hat: 'wool', halo: true }),
    S('Fairy Bunny', 0xffe4f4, 0xffffff, 0xff9ad0, 0xff9ad0, 'chime', { ears: 'long', face: 'pad', back: 'fairy', tail: 'cotton' }),
    S('Unicorn Foal', 0xfffaff, 0xffffff, 0xc8a0f8, 0xc8a0f8, 'chime', { ears: 'pointy', face: 'snout', horns: 'unicorn', mane: [0xff9ac8, 0xffe08a, 0x9ad8ff, 0xc8a0f8], tail: 'bushy', sway: 'wag' }),
    S('Star Sprite', 0xffe87a, 0xfff6c0, 0xffffff, 0xffe04a, 'chime', { smooth: true, face: 'smile', hat: 'star', hot: 0x4a3a00 }),
    /* ---- the galaxy ---- */
    S('Martian', 0x7ae06a, 0xb8f4a0, 0x4ab03a, 0x5ad048, 'beep', { smooth: true, face: 'smile', eyes: 'three', horns: 'antenna' }),
    S('Robot', 0xb8c0d0, 0x7a8498, 0xff6a5a, 0xa0aac0, 'beep', { smooth: true, shape: 'box', metal: true, face: 'visor', horns: 'antenna' }),
    S('Moon Cat', 0x6a5ac0, 0xd0c8ff, 0xffe87a, 0x7a60e0, 'meow', { ears: 'pointy', face: 'pad', tail: 'long', sway: 'up', moon: true }),
    S('Astro Mouse', 0xf0eef8, 0xffffff, 0xff8a3a, 0xff8a3a, 'squeak', { ears: 'round', face: 'pad', hat: 'helmet', tail: 'long', sway: 'up', suit: true }),
    S('Blobbit', 0xff7ad0, 0xffb0e4, 0xa03a90, 0xff60c8, 'blub', { smooth: true, shape: 'drop', face: 'smile', eyes: 'one' }),
    S('Comet Pup', 0x5ac8f0, 0xd8f6ff, 0x2a8ac8, 0x3ab8ec, 'woof', { ears: 'floppy', face: 'pad', tail: 'comet', sway: 'wag' })
  ];

  var INDEX = {};
  CS.CRITTERS.forEach(function (c, i) { INDEX[c.name] = i; });
  CS.folkIndex = function (name) { return INDEX[name] || 0; };
  /* Species indices for an island's crowd. */
  CS.folkOf = function (world) { return world.folk.map(CS.folkIndex); };

  function add(p, m) { p.add(m); return m; }

  /* The shapes they are cut from. A body is a pear, narrow where it runs up
     under the chin and wide at the hip, so head and tummy flow together
     instead of sitting one ball on another; a head is fullest at the cheeks. */
  var SHAPES = {}, FORMS = {
    pear: [[0, 0.54, 0.06, 0.06], [0, 0.48, 0.15, 0.13], [0, 0.36, 0.212, 0.185], [0.005, 0.22, 0.28, 0.245], [0.01, 0.08, 0.298, 0.262], [0, -0.04, 0.225, 0.2], [0, -0.1, 0.06, 0.05]],
    head: [[0, 0.47, 0.03, 0.03], [0, 0.45, 0.13, 0.12], [0, 0.365, 0.245, 0.222], [0, 0.23, 0.304, 0.275], [0, 0.11, 0.316, 0.276], [0, 0.0, 0.25, 0.222], [0, -0.055, 0.15, 0.135], [0, -0.08, 0.04, 0.04]],
    dropBody: [[0, 0.5, 0.06, 0.06], [0, 0.42, 0.2, 0.18], [0, 0.26, 0.3, 0.265], [0, 0.08, 0.35, 0.305], [0, -0.06, 0.28, 0.24], [0, -0.12, 0.08, 0.07]],
    dropHead: [[0.06, 0.64, 0.012, 0.012], [0.03, 0.57, 0.052, 0.052], [0.0, 0.46, 0.125, 0.115], [0, 0.32, 0.25, 0.225], [0, 0.14, 0.335, 0.295], [0, -0.01, 0.26, 0.235], [0, -0.08, 0.06, 0.06]],
    puffBody: [[0, 0.5, 0.1, 0.08], [0, 0.45, 0.19, 0.155], [0, 0.31, 0.26, 0.215], [0, 0.12, 0.275, 0.23], [0, -0.02, 0.24, 0.2], [0, -0.07, 0.08, 0.07]],
    puffHead: [[0, 0.475, 0.06, 0.05], [0, 0.445, 0.19, 0.16], [0, 0.32, 0.285, 0.232], [0, 0.17, 0.31, 0.25], [0, 0.03, 0.272, 0.222], [0, -0.055, 0.13, 0.11], [0, -0.075, 0.04, 0.04]]
  };
  function form(name) { return SHAPES[name] || (SHAPES[name] = CS.plumage.loft(FORMS[name])); }
  function cut(name, m, furry) {
    return furry ? CS.plumage.coated('folk-' + name, function () { return form(name); }, m.color, [7, 3.5], 0.02) : new THREE.Mesh(form(name), CS.mat(m));
  }

  CS.models.customer = function (speciesIdx, seed) {
    var C = CS.CRITTERS[speciesIdx % CS.CRITTERS.length];
    var g = new THREE.Group(), parts = { species: C };
    var tex = C.smooth ? undefined : 'fluff', R = C.metal ? 0.3 : (C.smooth ? 0.5 : 0.9), M = C.metal ? 0.5 : 0;
    function coat(hex) { return { color: hex, tex: tex, rough: R, metal: M, emissive: C.hot || 0 }; }
    var FUR = coat(C.fur), FUR_D = coat(CS.shade(C.fur, -26)), BELLY = coat(C.belly), TRIM = { color: C.trim, rough: 0.7 };
    var SKIN = C.skin ? { color: C.skin, rough: 0.85 } : FUR;
    var EYE = { color: 0x1e1828, rough: 0.15 }, SHINE = { color: 0xffffff, rough: 0.2 }, BLUSH = { color: 0xff9db2, rough: 0.9 };
    var WHITE = { color: 0xffffff, rough: 0.6 };
    var FURRY = !C.smooth && !C.metal && !C.hot;
    function glow(hex) { return CS.mat({ color: hex, basic: true }); }

    /* ---- legs ---- */
    var hips = add(g, new THREE.Group()); hips.position.y = 0.26;
    ['legL', 'legR'].forEach(function (id, i) {
      var leg = add(hips, new THREE.Group());
      leg.position.x = i ? 0.13 : -0.13;
      if (C.legs === 'bird') {
        add(leg, CS.ball(0.04, 0.13, 0.04, TRIM, 0, -0.09, 0));
        [-0.05, 0, 0.05].forEach(function (tx) { add(leg, CS.ball(0.028, 0.02, 0.09, TRIM, tx, -0.21, 0.06)); });
      } else {
        add(leg, CS.ball(0.085, 0.12, 0.085, C.suit ? WHITE : FUR, 0, -0.09, 0));
        add(leg, CS.ball(0.10, 0.06, 0.13, C.suit ? TRIM : FUR_D, 0, -0.20, 0.03));
      }
      parts[id] = leg;
    });

    /* ---- body ---- */
    var body = parts.body = add(g, new THREE.Group()); body.position.y = 0.26;
    if (C.shape === 'box' && !C.metal) add(body, cut('puffBody', FUR));
    else if (C.shape === 'box') {
      add(body, CS.box(0.5, 0.46, 0.4, { color: C.fur, rough: R, metal: M, round: 0.15 }, 0, 0.22, 0));
      if (C.metal) { add(body, CS.box(0.3, 0.22, 0.03, BELLY, 0, 0.24, 0.2)); [0xff6a5a, 0xffe04a, 0x7dffb0].forEach(function (h, k) { add(body, CS.ball(0.025, 0.025, 0.02, glow(h), -0.08 + k * 0.08, 0.28, 0.22)); }); }
    } else if (C.shape === 'drop') {
      add(body, cut('dropBody', FUR));
      add(body, CS.ball(0.2, 0.18, 0.07, BELLY, 0, 0.12, 0.25));
    } else if (C.shape === 'bean') {
      add(body, CS.ball(0.25, 0.34, 0.23, FUR, 0, 0.22, 0)).rotation.z = 0.12;
      add(body, CS.ball(0.05, 0.16, 0.03, BELLY, -0.12, 0.3, 0.19)).rotation.z = 0.2;
    } else {
      add(body, cut('pear', C.suit ? WHITE : FUR, FURRY && !C.suit));
      add(body, CS.ball(0.195, 0.19, 0.07, C.suit ? TRIM : BELLY, 0, 0.14, FURRY ? 0.226 : 0.208));
    }
    if (C.iced) [0.08, 0.2, 0.32].forEach(function (y, k) { add(body, CS.ball(0.032, 0.032, 0.02, { color: [0xe8304a, 0x4ab04a, 0x3a90e0][k] }, 0, y, 0.27 - Math.abs(k - 1) * 0.015)); });
    if (C.buttons) [0.1, 0.22].forEach(function (y) { add(body, CS.ball(0.03, 0.03, 0.02, { color: C.buttons }, 0, y, 0.27)); });
    if (C.sugar) for (var su = 0; su < 12; su++) add(body, CS.ball(0.018, 0.018, 0.018, WHITE, Math.sin(su * 2.4) * 0.28, 0.02 + su * 0.028, Math.cos(su * 2.4) * 0.25));
    if (C.cracks) [[-0.1, 0.3, 0.5], [0.12, 0.12, -0.6]].forEach(function (k) { add(body, CS.box(0.03, 0.2, 0.02, glow(C.cracks), k[0], k[1], 0.255)).rotation.z = k[2]; });
    if (C.spots) [[-0.2, 0.34, 0.12], [0.22, 0.3, 0.1], [0.2, 0.08, 0.14], [-0.22, 0.1, 0.12], [0.1, 0.38, -0.18], [-0.1, 0.2, -0.24]].forEach(function (p) { add(body, CS.ball(0.045, 0.045, 0.04, { color: C.spots, rough: 0.7 }, p[0], p[1], p[2])); });
    if (C.patch) { add(body, CS.ball(0.14, 0.12, 0.1, { color: C.patch, rough: 0.9 }, 0.18, 0.28, 0.1)); add(body, CS.ball(0.12, 0.1, 0.08, { color: C.patch, rough: 0.9 }, -0.18, 0.12, -0.16)); }
    if (C.collar || C.scarf) add(body, CS.torus(0.2, 0.06, 0, { color: C.collar || C.scarf, rough: 0.8 }, 0, 0.46, 0.01)).rotation.x = Math.PI / 2;
    if (C.scarf) add(body, CS.box(0.09, 0.2, 0.05, { color: C.scarf, rough: 0.8 }, 0.12, 0.34, 0.24));

    /* ---- things worn on the back ---- */
    if (C.back === 'shell') {
      add(body, CS.ball(0.31, 0.32, 0.2, TRIM, 0, 0.24, -0.16));
      [[0, 0.3], [-0.14, 0.18], [0.14, 0.18], [0, 0.08], [-0.12, 0.38], [0.12, 0.38]].forEach(function (p) { add(body, CS.ball(0.08, 0.07, 0.04, { color: CS.shade(C.trim, 26), rough: 0.5 }, p[0], p[1], -0.34 + Math.abs(p[0]) * 0.3)); });
    } else if (C.back === 'spikes') {
      for (var sp = 0; sp < 18; sp++) {
        var sa = Math.PI + (sp % 6 - 2.5) * 0.42, sy = 0.06 + Math.floor(sp / 6) * 0.17;
        var q = add(body, CS.cone(0.05, 0.2, TRIM, Math.sin(sa) * 0.29, sy, Math.cos(sa) * 0.27, 6));
        q.rotation.x = Math.cos(sa) * 1.3; q.rotation.z = -Math.sin(sa) * 1.3;
      }
    } else if (C.back === 'wool') {
      var WOOL = { color: C.fur, tex: 'fluff', rough: 1 };
      for (var w = 0; w < 11; w++) { var wa = w * 2.4; add(body, CS.ball(0.13, 0.12, 0.12, WOOL, Math.sin(wa) * 0.23, 0.06 + (w % 4) * 0.1, Math.min(0.12, Math.cos(wa) * 0.2))); }
    } else if (C.back === 'bat' || C.back === 'fairy') {
      [-1, 1].forEach(function (s) {
        if (C.back === 'bat') { var b = add(body, CS.cone(0.17, 0.34, TRIM, s * 0.26, 0.38, -0.24, 3)); b.rotation.z = -s * 1.15; b.rotation.y = s * 0.4; b.scale.z = 0.2; return; }
        var FW = { color: C.trim, rough: 0.3, opacity: 0.72 };
        add(body, CS.ball(0.16, 0.24, 0.02, FW, s * 0.24, 0.44, -0.24)).rotation.z = -s * 0.6;
        add(body, CS.ball(0.11, 0.15, 0.02, FW, s * 0.2, 0.16, -0.24)).rotation.z = -s * 2.2;
      });
    } else if (C.back === 'beetle') {
      [-1, 1].forEach(function (s) { add(body, CS.ball(0.18, 0.32, 0.18, { color: C.fur, rough: 0.15, metal: 0.4 }, s * 0.11, 0.22, -0.12)).rotation.z = s * 0.15; });
      add(body, CS.box(0.03, 0.5, 0.04, { color: C.trim, rough: 0.3, metal: 0.6 }, 0, 0.24, -0.29));
    } else if (C.back === 'hump') add(body, CS.ball(0.17, 0.2, 0.16, FUR, 0, 0.42, -0.2));
    if (C.spine) [0.42, 0.28, 0.14].forEach(function (y) { add(body, CS.cone(0.05, 0.12, { color: C.spine, rough: 0.6 }, 0, y, -0.27, 5)).rotation.x = -1.2; });

    /* ---- arms ---- */
    [['armL', -1], ['armR', 1]].forEach(function (a) {
      var s = a[1], arm = add(body, new THREE.Group());
      arm.position.set(s * 0.26, 0.32, 0);
      if (C.back === 'wings') {
        add(arm, CS.ball(0.06, 0.17, 0.13, C.whiteface ? FUR : FUR_D, s * 0.03, -0.10, -0.02)).rotation.z = s * 0.35;
      } else {
        add(arm, CS.ball(0.07, 0.15, 0.07, C.suit ? WHITE : FUR, s * 0.02, -0.12, 0)).rotation.z = s * 0.2;
        if (C.claws) {
          add(arm, CS.ball(0.13, 0.1, 0.08, TRIM, s * 0.06, -0.27, 0.06));
          add(arm, CS.cone(0.04, 0.13, TRIM, s * 0.0, -0.3, 0.18, 6)).rotation.x = 1.4;
          add(arm, CS.cone(0.04, 0.13, TRIM, s * 0.12, -0.3, 0.18, 6)).rotation.x = 1.4;
        } else add(arm, CS.ball(0.065, 0.06, 0.065, C.suit ? TRIM : FUR_D, s * 0.04, -0.25, 0.01));
        if (C.iced) add(arm, CS.torus(0.06, 0.014, 0, WHITE, s * 0.035, -0.2, 0)).rotation.x = Math.PI / 2;
      }
      parts[a[0]] = arm;
    });

    /* ---- tail: on its own pivot, so it can sway ---- */
    var tail = parts.tail = add(body, new THREE.Group());
    tail.position.set(0, 0.14, -0.22);
    if (C.tail === 'cotton') add(tail, CS.ball(0.09, 0.09, 0.09, BELLY, 0, 0.02, -0.06));
    else if (C.tail === 'curl') add(tail, CS.torus(0.055, 0.02, 5, TRIM, 0, 0.06, -0.06)).rotation.y = 1.2;
    else if (C.tail === 'long') {
      add(tail, CS.ball(0.045, 0.2, 0.045, FUR, 0, 0.1, -0.1)).rotation.x = -0.9;
      add(tail, CS.ball(0.05, 0.08, 0.05, TRIM, 0, 0.23, -0.26)).rotation.x = -0.5;
    } else if (C.tail === 'bushy' || C.tail === 'ring') {
      var MANE = C.mane ? { color: C.mane[0], tex: 'fluff', rough: 0.9 } : FUR;
      add(tail, CS.ball(0.10, 0.13, 0.10, MANE, 0, 0.06, -0.1)).rotation.x = -0.7;
      add(tail, CS.ball(0.13, 0.17, 0.13, C.tail === 'ring' ? TRIM : (C.mane ? { color: C.mane[2], tex: 'fluff', rough: 0.9 } : FUR), 0, 0.2, -0.19)).rotation.x = -0.3;
      add(tail, CS.ball(0.10, 0.12, 0.10, C.tail === 'ring' ? FUR : (C.mane ? { color: C.mane[3], tex: 'fluff', rough: 0.9 } : BELLY), 0, 0.37, -0.2));
    } else if (C.tail === 'fish') [-1, 1].forEach(function (s) { add(tail, CS.ball(0.12, 0.03, 0.08, FUR_D, s * 0.08, -0.06, -0.12)).rotation.y = s * 0.6; });
    else if (C.tail === 'flat') add(tail, CS.ball(0.09, 0.04, 0.22, FUR_D, 0, -0.04, -0.16)).rotation.x = 0.35;
    else if (C.tail === 'fan') [-0.5, 0, 0.5].forEach(function (a) { var f = add(tail, CS.ball(0.045, 0.14, 0.03, FUR_D, a * 0.14, 0.10, -0.08)); f.rotation.x = -0.9; f.rotation.z = -a; });
    else if (C.tail === 'comet') [0x5ac8f0, 0xa8ecff, 0xffffff].forEach(function (h, k) { add(tail, CS.ball(0.11 - k * 0.028, 0.11 - k * 0.028, 0.11 - k * 0.028, glow(h), 0, 0.08 + k * 0.09, -0.1 - k * 0.11)); });

    /* ---- head: big and round, the chibi bit ---- */
    var head = parts.head = add(body, new THREE.Group());
    head.position.set(0, 0.52, 0.01);
    parts.eyes = add(head, new THREE.Group());
    var top = 0.48, HZ = 0.28;
    if (C.shape === 'box' && !C.metal) { add(head, cut('puffHead', FUR)); HZ = 0.24; }
    else if (C.shape === 'box') { add(head, CS.box(0.56, 0.42, 0.46, { color: C.fur, rough: R, metal: M, round: 0.16 }, 0, 0.2, 0)); HZ = 0.235; }
    else if (C.shape === 'drop') { add(head, cut('dropHead', FUR)); HZ = 0.285; }
    else { add(head, cut('head', SKIN, FURRY && !C.skin)); }
    if (C.whiteface) add(head, CS.ball(0.24, 0.21, 0.12, BELLY, 0, 0.17, 0.196));
    if (C.stripes) [-0.1, 0, 0.1].forEach(function (x) { add(head, CS.ball(0.025, 0.02, 0.1, { color: C.stripes, rough: 0.9 }, x, 0.44 - Math.abs(x) * 0.2, 0.08)).rotation.x = 0.5; });
    if (C.patch) add(head, CS.ball(0.11, 0.11, 0.06, { color: C.patch, rough: 0.9 }, 0.14, 0.28, 0.22));
    if (C.moon) add(head, CS.torus(0.06, 0.02, 3.6, glow(0xffe87a), 0, 0.37, 0.215)).rotation.z = 1;

    /* eyes */
    var EY = 0.24, EX = 0.115, EZ = HZ - 0.025;
    function glossy(x, y, z, k) {
      add(parts.eyes, CS.ball(0.05 * k, 0.065 * k, 0.03, EYE, x, y, z));
      add(parts.eyes, CS.ball(0.02 * k, 0.022 * k, 0.012, SHINE, x - 0.015 * k, y + 0.03 * k, z + 0.026));
    }
    [-1, 1].forEach(function (s) {
      if (C.eyes === 'happy') add(parts.eyes, CS.torus(0.04, 0.012, Math.PI, EYE, s * 0.11, 0.23, HZ - 0.015));
      else if (C.eyes === 'top') {
        add(head, CS.ball(0.10, 0.10, 0.09, FUR, s * 0.15, 0.45, 0.08));
        add(parts.eyes, CS.ball(0.07, 0.075, 0.03, WHITE, s * 0.15, 0.47, 0.15));
        add(parts.eyes, CS.ball(0.038, 0.048, 0.02, EYE, s * 0.145, 0.47, 0.178));
        top = 0.56;
      } else if (C.eyes === 'owl') {
        add(head, CS.ball(0.14, 0.14, 0.05, BELLY, s * 0.13, 0.24, 0.22));
        glossy(s * 0.12, 0.25, 0.265, 1.25);
      } else if (C.eyes === 'mask') {
        add(head, CS.ball(0.11, 0.075, 0.05, TRIM, s * 0.13, 0.23, 0.22)).rotation.z = s * 0.35;
        add(parts.eyes, CS.ball(0.035, 0.042, 0.02, WHITE, s * 0.12, 0.24, 0.27));
        add(parts.eyes, CS.ball(0.022, 0.028, 0.012, EYE, s * 0.118, 0.24, 0.286));
      } else if (C.eyes === 'glow') add(parts.eyes, CS.ball(0.045, 0.06, 0.02, glow(0xffb03a), s * EX, EY, EZ + 0.01));
      else if (C.eyes === 'one') { if (s > 0) { add(parts.eyes, CS.ball(0.12, 0.12, 0.04, WHITE, 0, 0.26, HZ - 0.03)); glossy(0, 0.26, HZ + 0.005, 1.15); } }
      else if (C.face === 'visor') return;
      else glossy(s * EX, EY, EZ, 1);
      if (C.face !== 'visor') add(head, CS.ball(0.05, 0.028, 0.015, BLUSH, s * 0.19, 0.12, HZ - 0.04)).rotation.y = s * 0.5;
      if (C.whitebrow) add(head, CS.ball(0.05, 0.035, 0.03, TRIM, s * 0.12, 0.35, 0.22));
    });
    if (C.eyes === 'three') glossy(0, 0.37, 0.21, 0.9);

    /* faces */
    function smile(y, z, r) { var m = add(head, CS.torus(r || 0.05, 0.012, Math.PI, { color: 0x5a1a1a }, 0, y, z)); m.rotation.z = Math.PI; return m; }
    if (C.face === 'pad') {
      add(head, CS.ball(0.13, 0.095, 0.08, BELLY, 0, 0.12, 0.23));
      add(head, CS.ball(0.034, 0.026, 0.022, { color: C.trim === 0xffffff ? 0x3a2a2a : CS.shade(C.trim, -18), rough: 0.4 }, 0, 0.165, 0.305));
      smile(0.12, 0.302, 0.03);
    } else if (C.face === 'snout') {
      add(head, CS.ball(0.12, 0.085, 0.08, C.name === 'Piglet' ? TRIM : BELLY, 0, 0.13, 0.26));
      [-1, 1].forEach(function (s) { add(head, CS.ball(0.018, 0.024, 0.012, { color: 0x6a3a3a }, s * 0.04, 0.14, 0.335)); });
    } else if (C.face === 'smile') smile(0.13, HZ - 0.005, 0.055);
    else if (C.face === 'none') { add(head, CS.ball(0.03, 0.022, 0.02, { color: 0x3a2a2a }, 0, 0.15, 0.28)); smile(0.12, 0.275, 0.028); }
    else if (C.face === 'duck') {
      add(head, CS.ball(0.12, 0.035, 0.11, TRIM, 0, 0.16, 0.32));
      add(head, CS.ball(0.10, 0.028, 0.08, { color: CS.shade(C.trim, -22), rough: 0.6 }, 0, 0.12, 0.3));
    } else if (C.face === 'beak') {
      var bk = add(head, CS.cone(0.065, C.name === 'Heron' ? 0.34 : 0.15, TRIM, 0, 0.16, C.name === 'Heron' ? 0.42 : 0.33, 8)); bk.rotation.x = Math.PI / 2 + 0.1;
    } else if (C.face === 'hook') {
      var big = C.name === 'Pelican';
      add(head, CS.ball(0.07, 0.05, big ? 0.22 : 0.12, TRIM, 0, 0.17, big ? 0.42 : 0.34));
      if (big) add(head, CS.ball(0.08, 0.09, 0.18, { color: 0xffcf7a, rough: 0.6 }, 0, 0.09, 0.4));
      else add(head, CS.cone(0.035, 0.1, TRIM, 0, 0.11, 0.44, 6)).rotation.x = Math.PI;
    } else if (C.face === 'frog') {
      add(head, CS.ball(0.2, 0.06, 0.1, BELLY, 0, 0.08, 0.2));
      var wide = smile(0.15, 0.28, 0.12); wide.scale.y = 0.45;
    } else if (C.face === 'gator') {
      add(head, CS.ball(0.14, 0.07, 0.2, FUR, 0, 0.14, 0.34)); add(head, CS.ball(0.12, 0.04, 0.17, BELLY, 0, 0.08, 0.32));
      [-1, 1].forEach(function (s) { add(head, CS.ball(0.025, 0.02, 0.02, EYE, s * 0.06, 0.2, 0.5)); [0.3, 0.4, 0.48].forEach(function (z) { add(head, CS.cone(0.016, 0.05, WHITE, s * 0.1 * (1 - (z - 0.3)), 0.09, z, 5)).rotation.x = Math.PI; }); });
    } else if (C.face === 'fang') {
      add(head, CS.ball(0.2, 0.17, 0.08, BELLY, 0, 0.18, 0.215)); smile(0.11, 0.295, 0.07);
      glossy(-EX * 0.8, 0.24, 0.285, 0.85); glossy(EX * 0.8, 0.24, 0.285, 0.85);
      [-1, 1].forEach(function (s) { add(head, CS.cone(0.02, 0.06, WHITE, s * 0.05, 0.06, 0.3, 6)); });
    } else if (C.face === 'carrot') { add(head, CS.cone(0.045, 0.28, TRIM, 0, 0.17, 0.4, 8)).rotation.x = Math.PI / 2; smile(0.1, 0.27, 0.06); }
    else if (C.face === 'tusk') {
      [-1, 1].forEach(function (s) { add(head, CS.ball(0.1, 0.08, 0.07, BELLY, s * 0.075, 0.12, 0.25)); add(head, CS.cone(0.028, 0.2, TRIM, s * 0.08, -0.02, 0.29, 8)).rotation.x = Math.PI; });
      add(head, CS.ball(0.04, 0.03, 0.03, EYE, 0, 0.18, 0.32));
    } else if (C.face === 'visor') {
      add(head, CS.box(0.44, 0.2, 0.04, { color: 0x1a2038, rough: 0.2 }, 0, 0.23, 0.23));
      [-1, 1].forEach(function (s) { add(parts.eyes, CS.ball(0.042, 0.055, 0.015, glow(0x7dffe8), s * 0.1, 0.24, 0.252)); });
      add(head, CS.box(0.18, 0.025, 0.02, glow(0x7dffe8), 0, 0.09, 0.235));
    }
    if (C.beard) add(head, CS.cone(0.06, 0.18, { color: C.fur, tex: 'fluff' }, 0, -0.04, 0.24, 8)).rotation.x = Math.PI;

    /* ears */
    [-1, 1].forEach(function (s) {
      var e;
      if (C.ears === 'long') {
        e = add(head, CS.ball(0.065, 0.2, 0.04, FUR, s * 0.12, 0.58, -0.03)); e.rotation.z = -s * 0.18;
        e = add(head, CS.ball(0.035, 0.14, 0.02, TRIM, s * 0.12, 0.58, 0.005)); e.rotation.z = -s * 0.18; top = 0.78;
      } else if (C.ears === 'round') {
        var k = C.small || 1;
        add(head, CS.ball(0.11 * k, 0.11 * k, 0.04, FUR, s * 0.22, 0.43, -0.02)); add(head, CS.ball(0.07 * k, 0.07 * k, 0.025, TRIM, s * 0.22, 0.43, 0.015)); top = Math.max(top, 0.56);
      } else if (C.ears === 'pointy') {
        e = add(head, CS.cone(0.10, 0.20, FUR, s * 0.19, 0.46, -0.02)); e.rotation.z = -s * 0.35; e.scale.z = 0.55;
        e = add(head, CS.cone(0.055, 0.12, { color: 0xffb0b0, rough: 0.9 }, s * 0.19, 0.45, 0.025)); e.rotation.z = -s * 0.35; e.scale.z = 0.4; top = Math.max(top, 0.58);
      } else if (C.ears === 'big') {
        e = add(head, CS.ball(0.13, 0.22, 0.04, FUR, s * 0.25, 0.5, -0.03)); e.rotation.z = -s * 0.45;
        e = add(head, CS.ball(0.085, 0.16, 0.025, TRIM, s * 0.25, 0.5, 0.0)); e.rotation.z = -s * 0.45; top = 0.72;
      } else if (C.ears === 'floppy') {
        e = add(head, CS.ball(0.06, 0.15, 0.08, C.skin ? SKIN : (C.name === 'Farm Pup' || C.name === 'Calf' ? TRIM : FUR_D), s * 0.31, 0.22, 0.0)); e.rotation.z = s * 0.35;
      } else if (C.ears === 'tuft') { e = add(head, CS.cone(0.05, 0.17, FUR, s * 0.18, 0.5, 0.0, 8)); e.rotation.z = -s * 0.3; top = 0.6; }

      /* horns */
      if (C.horns === 'goat') { e = add(head, CS.cone(0.045, 0.24, { color: 0xe8dcc0, rough: 0.5 }, s * 0.12, 0.54, -0.06, 8)); e.rotation.set(-0.5, 0, -s * 0.2); top = 0.68; }
      else if (C.horns === 'ram') { e = add(head, CS.torus(0.11, 0.045, 4.6, TRIM, s * 0.28, 0.27, 0.0)); e.rotation.y = Math.PI / 2 * 0.8 * s; }
      else if (C.horns === 'antler') { e = add(head, CS.cyl(0.016, 0.022, 0.24, TRIM, s * 0.12, 0.56, 0, 6)); e.rotation.z = -s * 0.35; e = add(head, CS.cyl(0.013, 0.016, 0.13, TRIM, s * 0.2, 0.6, 0, 6)); e.rotation.z = -s * 1.1; top = 0.72; }
      else if (C.horns === 'antenna') { e = add(head, CS.cyl(0.012, 0.012, 0.2, TRIM, s * 0.1, 0.55, 0, 6)); e.rotation.z = -s * 0.3; add(head, CS.ball(0.045, 0.045, 0.045, C.metal || C.eyes === 'three' ? glow(C.metal ? 0xff6a5a : 0xffe87a) : TRIM, s * 0.135, 0.67, 0)); top = 0.74; }
      else if (C.horns === 'knobs') { add(head, CS.ball(0.04, 0.06, 0.04, { color: 0xf0e0c0, rough: 0.6 }, s * 0.1, 0.48, 0.02)); }
    });
    if (C.horns === 'unicorn') { var uh = add(head, CS.cone(0.045, 0.28, { color: 0xffe08a, rough: 0.25, metal: 0.3 }, 0, 0.56, 0.12, 10)); uh.rotation.x = 0.35; top = 0.72; }
    if (C.mane) C.mane.forEach(function (h, k) { add(head, CS.ball(0.085, 0.09, 0.09, { color: h, tex: 'fluff', rough: 0.9 }, 0, 0.5 - k * 0.11, -0.1 - Math.sin(k) * 0.16)); });
    if (C.crest) { var cr = add(head, CS.cone(0.035, 0.24, { color: C.crest }, 0, 0.45, -0.2, 6)); cr.rotation.x = -1.3; }

    /* hats */
    if (C.hat === 'wool') { for (var hw = 0; hw < 7; hw++) add(head, CS.ball(0.11, 0.1, 0.11, { color: C.fur, tex: 'fluff', rough: 1 }, Math.sin(hw * 0.9) * 0.15 * (hw ? 1 : 0), 0.42 + (hw % 2) * 0.04, Math.cos(hw * 0.9) * 0.13 * (hw ? 1 : 0))); top = 0.58; }
    else if (C.hat === 'cap') { add(head, CS.shell(0.46, 0.34, 0.46, { color: C.trim, rough: 0.4 }, 0, Math.PI * 2, 0, Math.PI / 2)).position.y = 0.34; add(head, CS.cyl(0.46, 0.38, 0.04, { color: 0xf8ead8 }, 0, 0.33, 0, 20)); [0, 1, 2, 3, 4].forEach(function (k) { add(head, CS.ball(0.07, 0.03, 0.07, WHITE, Math.sin(k * 1.26) * 0.28, 0.6, Math.cos(k * 1.26) * 0.28)); }); top = 0.72; }
    else if (C.hat === 'bun') { add(head, CS.cyl(0.36, 0.36, 0.05, { color: 0x6fbf3a }, 0, 0.36, 0, 9)); add(head, CS.shell(0.35, 0.26, 0.35, { color: 0xffffff, tex: 'bun', rough: 0.45 }, 0, Math.PI * 2, 0, Math.PI / 2)).position.y = 0.38; top = 0.68; }
    else if (C.hat === 'frosting') { [[0.3, 0.38], [0.23, 0.5], [0.14, 0.62]].forEach(function (f) { add(head, CS.ball(f[0], 0.1, f[0], { color: C.trim, rough: 0.5 }, 0, f[1], 0)); }); add(head, CS.ball(0.065, 0.065, 0.065, { color: 0xe8203a, rough: 0.2 }, 0, 0.74, 0)); for (var fs = 0; fs < 7; fs++) add(head, CS.box(0.06, 0.02, 0.02, { color: [0xff6a9a, 0xffd04a, 0x7ad87a][fs % 3] }, Math.sin(fs * 2.4) * 0.22, 0.5, Math.cos(fs * 2.4) * 0.22)); top = 0.82; }
    else if (C.hat === 'flame') { [[0, 0.6, 0.12, 0.34, 0xffd23c], [-0.11, 0.5, 0.09, 0.24, 0xff8a1e], [0.11, 0.5, 0.09, 0.24, 0xff6a14]].forEach(function (f) { add(head, CS.cone(f[2], f[3], glow(f[4]), f[0], f[1], -0.02)); }); top = 0.78; }
    else if (C.hat === 'leaf') { [-0.5, 0.5].forEach(function (a) { var lf = add(head, CS.ball(0.06, 0.15, 0.025, { color: 0x6aa83a, rough: 0.6 }, a * 0.16, 0.6, 0)); lf.rotation.z = -a; }); top = 0.74; }
    else if (C.hat === 'helmet') { add(head, CS.ball(0.44, 0.42, 0.42, { color: 0xc8ecff, rough: 0.05, opacity: 0.26 }, 0, 0.24, 0)); add(head, CS.torus(0.3, 0.05, 0, TRIM, 0, -0.04, 0)).rotation.x = Math.PI / 2; top = 0.68; }
    else if (C.hat === 'miner') { add(head, CS.shell(0.33, 0.24, 0.31, { color: 0xf6c02a, rough: 0.4 }, 0, Math.PI * 2, 0, Math.PI / 2)).position.y = 0.36; add(head, CS.cyl(0.37, 0.37, 0.03, { color: 0xf6c02a, rough: 0.4 }, 0, 0.37, -0.02, 20)); add(head, CS.ball(0.06, 0.06, 0.04, glow(0xfff6c0), 0, 0.47, 0.25)); top = 0.64; }
    else if (C.hat === 'top') { add(head, CS.cyl(0.2, 0.2, 0.26, { color: 0x2a2a38 }, 0, 0.56, 0, 18)); add(head, CS.cyl(0.3, 0.3, 0.03, { color: 0x2a2a38 }, 0, 0.44, 0, 18)); add(head, CS.cyl(0.205, 0.205, 0.05, { color: 0xc8302e }, 0, 0.48, 0, 18)); top = 0.74; }
    else if (C.hat === 'cloud') { [[0, 0.46, 0.2], [0.18, 0.4, 0.14], [-0.18, 0.4, 0.15], [0.05, 0.56, 0.14]].forEach(function (b) { add(head, CS.ball(b[2], b[2] * 0.75, b[2], { color: 0xd8dcf4, rough: 1 }, b[0], b[1], -0.02)); }); top = 0.7; }
    else if (C.hat === 'star') { for (var st = 0; st < 5; st++) { var ta = st * 1.2566; var pt = add(head, CS.cone(0.12, 0.26, FUR, Math.sin(ta) * 0.34, 0.2 + Math.cos(ta) * 0.32, -0.02, 4)); pt.rotation.z = -ta; pt.scale.z = 0.5; } top = 0.68; }
    if (C.fez) { add(head, CS.cyl(0.1, 0.13, 0.15, { color: C.fez }, 0, 0.52, 0, 14)); add(head, CS.ball(0.025, 0.025, 0.025, { color: 0xf2c14e }, 0.06, 0.6, 0.06)); top = 0.66; }
    if (C.halo) { add(head, CS.torus(0.16, 0.022, 0, glow(0xfff0a0), 0, 0.68, 0)).rotation.x = Math.PI / 2; top = 0.76; }
    if (C.spark) { var sk = add(body, CS.box(0.06, 0.2, 0.03, glow(0xffe84a), 0.05, 0.22, 0.26)); sk.rotation.z = -0.4; sk = add(body, CS.box(0.06, 0.18, 0.03, glow(0xffe84a), -0.02, 0.1, 0.26)); sk.rotation.z = -0.4; }
    if (C.iced) add(head, CS.torus(0.24, 0.016, Math.PI, WHITE, 0, 0.22, 0.14));

    // impatience mark, floating clear of whatever this one has on its head
    parts.mark = add(g, new THREE.Group());
    parts.mark.position.set(0, 0.26 + 0.52 + top + 0.30, 0);
    parts.mark.visible = false;
    add(parts.mark, CS.ball(0.07, 0.15, 0.07, glow(0xff3b2e), 0, 0.16, 0));
    add(parts.mark, CS.ball(0.06, 0.06, 0.06, glow(0xff3b2e), 0, -0.06, 0));
    CS.noMirror(parts.mark);

    // a touch of variety, so two bunnies in one queue are not twins
    g.scale.setScalar(0.94 + ((seed || 0) % 7) * 0.02);
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    CS.bake(g);                 // same look, a fraction of the draw calls
    return { group: g, parts: parts, species: C };
  };
})(window.CS);
