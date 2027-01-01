/* The customers: everybody who lives on the Twelve Isles.

   Each island has its own crowd (a world's `folk` list in worlds.js), and
   they are all built on one chibi rig -- a big head on a small body, stubby
   limbs -- which is what lets orders.js drive a single walk cycle for every
   one of them. A species is just a row of parts to bolt on:

     fur/belly/trim  the coat, the tummy and one accent colour
     ears     long round pointy big floppy flop-long tuft
     face     pad snout beak duck hook frog gator trunk visor none
     eyes     glossy sleepy top owl one three mask; `iris` is the light in them, `lash` lashes
     horns    goat ram unicorn antler antenna knobs
     hat      cap bun frosting flame leaf helmet snow cloud star
     back     shell spikes wool wings bat fairy beetle cape hump
     tail     cotton curl long bushy ring fish flat fan none
     legs     paw bird
     wear     bib scarf collar flower bow badge: a colour each, and a tummy badge's shape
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
    S('Bunny', 0xf8dfd0, 0xffffff, 0xffa8b8, 0xf0b8c8, 'squeak', { ears: 'long', face: 'pad', tail: 'cotton', flower: 0xff8ab0, lash: true, iris: 0xc05a78 }),
    S('Lamb', 0xfffaf0, 0xffffff, 0x5a4a48, 0xe8e0d0, 'baa', { ears: 'floppy', face: 'none', skin: 0x6a5a56, back: 'wool', hat: 'wool', tail: 'cotton', bow: 0x7ab8f0 }),
    S('Piglet', 0xffb0b8, 0xffd0d4, 0xe8808e, 0xff8a9a, 'oink', { ears: 'pointy', face: 'snout', tail: 'curl', bib: 0x5a9ae0, iris: 0xa04a5a }),
    S('Duckling', 0xffd84e, 0xfff2b0, 0xf0902a, 0xf6cc3a, 'quack', { face: 'duck', legs: 'bird', tail: 'fan', back: 'wings', quiff: true, bib: 0x4a90d8 }),
    S('Field Mouse', 0xb8987e, 0xe8dccc, 0xffb0b0, 0xa08878, 'squeak', { ears: 'round', face: 'pad', tail: 'long', sway: 'up', bib: 0xf0a83a }),
    S('Barn Cat', 0xe89a4a, 0xfff0dc, 0xc87a30, 0xe08a3a, 'meow', { ears: 'pointy', face: 'pad', tail: 'long', sway: 'up', stripes: 0xc06a24, bib: 0x3a9a6a, iris: 0x4a9a4a }),
    S('Farm Pup', 0xc89a68, 0xfff4e4, 0x7a5232, 0x9a6a3c, 'woof', { ears: 'floppy', face: 'pad', tail: 'long', sway: 'wag', bib: 0xe0444a, earfur: 0x8a5a34 }),
    S('Calf', 0xfffaf4, 0xffe0d4, 0x4a3a38, 0x5a4a48, 'moo', { ears: 'floppy', face: 'snout', horns: 'knobs', tail: 'long', sway: 'up', patch: 0x4a3a38, flower: 0xffd84a, earfur: 0x4a3a38, lash: true }),
    /* ---- candy land ---- */
    S('Gumdrop', 0xff6a9a, 0xffa8c4, 0xffffff, 0xff5a90, 'boing', { smooth: true, shape: 'drop', face: 'smile', sugar: true, bow: 0xffffff, sheen: true, lash: true, wearY: 0.4, iris: 0xd03a78 }),
    S('Gingerbread', 0xc07a3a, 0xd8965a, 0xffffff, 0xb0682a, 'boing', { smooth: true, face: 'smile', iced: true, bow: 0x4ab86a }),
    S('Marshmallow', 0xfff0f4, 0xffd8e6, 0xffc0d8, 0xf4e8f0, 'squeak', { smooth: true, shape: 'box', face: 'smile', eyes: 'sleepy', bow: 0x7ad8c8 }),
    S('Jellybean', 0x7ad87a, 0xb8f0b0, 0xffffff, 0x58c458, 'boing', { smooth: true, shape: 'bean', face: 'smile', sheen: true, iris: 0x2a8a4a, bow: 0xffd84a }),
    S('Cupcake', 0x9ad0ff, 0xc8e6ff, 0xfff0f6, 0x6ab4f4, 'boing', { smooth: true, face: 'smile', hat: 'frosting', sheen: true, iris: 0x3a78d0, icing: 0xff9ac8 }),
    /* ---- the beach ---- */
    S('Crab', 0xf0603a, 0xffa888, 0xd84a28, 0xf0502a, 'click', { smooth: true, face: 'smile', eyes: 'top', claws: true, flower: 0xffd84a, wear: 1.05, wearY: 0.3 }),
    S('Otter', 0x8a6244, 0xe0c8a8, 0x5a3e2a, 0x80583a, 'squeak', { ears: 'round', face: 'pad', tail: 'flat', small: 0.6, bib: 0x3ab0c8 }),
    S('Turtle', 0x7ab86a, 0xf0e4b0, 0x8a6a3a, 0x5aa04a, 'blub', { smooth: true, face: 'frog', back: 'shell', flower: 0xff8ab0, iris: 0x3a7a3a }),
    S('Seal Pup', 0xb6c8da, 0xf4f8fc, 0x7a8a98, 0x9ab0c0, 'arf', { smooth: true, face: 'pad', tail: 'fish', bib: 0x4a78d0, iris: 0x3a5a8a }),
    S('Pelican', 0xfdfbf4, 0xffffff, 0xf6b03a, 0xf6b03a, 'quack', { face: 'hook', legs: 'bird', tail: 'fan', back: 'wings', bib: 0x3a5ab0, quiff: true }),
    /* ---- the swamp ---- */
    S('Frog', 0x6cc04a, 0xe4f0b0, 0x4a9a30, 0x58b038, 'ribbit', { smooth: true, face: 'frog', eyes: 'top', flower: 0xffb0d8, wear: 1.05, wearY: 0.3 }),
    S('Newt', 0xf0904a, 0xffd0a0, 0x7a3ad0, 0xf08030, 'blub', { smooth: true, face: 'frog', tail: 'long', sway: 'wag', horns: 'knobs', gills: true, sheen: true, iris: 0x7a3ad0 }),
    S('Mudling', 0x8f6a46, 0xb48f64, 0x6a9a3a, 0x6a4a2a, 'blub', { smooth: true, shape: 'drop', face: 'smile', hat: 'leaf', sheen: true, iris: 0x4a7a2a }),
    S('Heron', 0x9ab0c8, 0xf4f8fc, 0xe8b040, 0x7a98b8, 'quack', { face: 'beak', legs: 'bird', tail: 'fan', back: 'wings', crest: 0x3a4a5a, bib: 0xe86a4a, iris: 0x3a5a8a }),
    S('Gator Kid', 0x5a9a5a, 0xd8e4a0, 0x3e7a3e, 0x3e8a44, 'growl', { smooth: true, face: 'gator', eyes: 'top', tail: 'long', sway: 'wag', spine: 0x3e7a3e, bib: 0xf0a83a }),
    /* ---- the forest ---- */
    S('Fox', 0xe8742a, 0xfff4e8, 0x3a2a28, 0xe8641a, 'yip', { ears: 'pointy', face: 'pad', tail: 'bushy', sway: 'wag', bib: 0x3a8a7a, tips: 0x3a2a28, iris: 0xa85a1a, nose: 0x3a2428 }),
    S('Owl', 0x9a7a5a, 0xf0dcc0, 0xf0a030, 0x8a6a4a, 'hoot', { ears: 'tuft', face: 'beak', eyes: 'owl', legs: 'bird', back: 'wings', small: 0.5, iris: 0xf0a030, bib: 0x7a5ac0 }),
    S('Hedgehog', 0xf0d8b8, 0xfff0dc, 0x7a5a44, 0xc8a074, 'squeak', { ears: 'round', face: 'pad', back: 'spikes', small: 0.6, flower: 0xff8ab0, nose: 0x3a2428 }),
    S('Toadstool', 0xfbf0e0, 0xffffff, 0xc84a8a, 0xc84a8a, 'boing', { smooth: true, face: 'smile', hat: 'cap', lash: true, iris: 0xc84a8a }),
    S('Fawn', 0xd09a68, 0xfff0e0, 0x7a5232, 0xd0a070, 'baa', { ears: 'floppy', face: 'pad', horns: 'antler', tail: 'cotton', spots: 0xfff4e4, flower: 0xffffff, lash: true, nose: 0x3a2428 }),
    S('Squirrel', 0xb0603a, 0xffe8d0, 0x8a4424, 0xa04a2a, 'squeak', { ears: 'tuft', face: 'pad', tail: 'bushy', sway: 'up', bib: 0xf0c04a }),
    S('Little Ghost', 0xece6ff, 0xffffff, 0xc8b8ff, 0xd8ccff, 'chime', { smooth: true, face: 'smile', bow: 0xa088f0, quiet: true, iris: 0x7a5ad0 }),
    S('Pumpkin Kid', 0xff9a3a, 0xffbe6a, 0x5a9a3a, 0xf08a2a, 'boing', { smooth: true, face: 'smile', hat: 'leaf', iris: 0xb04a10 }),
    S('Moth', 0xdccff2, 0xffffff, 0xa08ad8, 0xb8a0ec, 'chime', { horns: 'antenna', face: 'smile', back: 'fairy', lash: true, iris: 0x7a5ad0, bow: 0xffa8d0, wear: 0, wearY: 0.4 }),
    /* ---- the underground city ---- */
    S('Mole', 0x7e7088, 0xb8a4b4, 0xff9aa8, 0x5a4a68, 'squeak', { face: 'snout', eyes: 'sleepy', hat: 'miner', lid: 0x2e2434 }),
    S('Raccoon', 0x9a98a4, 0xe8e6ee, 0x3a3844, 0x8a8898, 'yip', { ears: 'pointy', face: 'pad', eyes: 'mask', tail: 'ring', sway: 'up', bib: 0xe0444a, nose: 0x2a2028 }),
    S('Bat', 0x7a5a98, 0xc0a8d8, 0x5a3a78, 0x8a5ab8, 'squeak', { ears: 'big', face: 'smile', back: 'bat', lash: true, iris: 0xb070e0, bow: 0xffb04a, wear: 0, wearY: 0.4 }),
    S('Bunfolk', 0xe8ac5c, 0xf8d498, 0x6fbf3a, 0xe8a040, 'boing', { smooth: true, face: 'smile', hat: 'bun', bib: 0xe0444a }),
    S('Pigeon', 0x8a94a8, 0xc0c8d8, 0xf09a5a, 0x6a7a98, 'hoot', { face: 'beak', legs: 'bird', tail: 'fan', back: 'wings', collar: 0x6ac0a0, iris: 0xe07030 }),
    /* ---- the desert ---- */
    S('Fennec', 0xf2c588, 0xfffaf0, 0xe0a878, 0xf0cc8c, 'yip', { ears: 'big', face: 'pad', tail: 'bushy', sway: 'wag', flower: 0xe85a7a, nose: 0x4a2c30 }),
    S('Camel', 0xd8a868, 0xf0d0a0, 0xa87840, 0xc89050, 'moo', { ears: 'round', face: 'snout', back: 'hump', tail: 'long', sway: 'up', fez: 0xc8303a, small: 0.6, lash: true }),
    S('Lizard', 0x5ac0a0, 0xe8f4c0, 0x2a8a70, 0x3ab090, 'click', { smooth: true, face: 'frog', tail: 'long', sway: 'wag', spine: 0xf0a03a, bib: 0xf0a03a, iris: 0x1a7a68 }),
    S('Scarab', 0x3a7ac0, 0x6aa8e0, 0xf2c14e, 0x2a6ab8, 'click', { smooth: true, face: 'smile', back: 'beetle', horns: 'antenna', sheen: true, iris: 0x1a4a9a }),
    S('Tortoise', 0xb8a860, 0xf0e4b0, 0x9a6a3a, 0xa08a40, 'blub', { smooth: true, face: 'frog', back: 'shell', flower: 0xffffff }),
    S('Vulture', 0x5a4a58, 0xf0e8e0, 0xe89a3a, 0x6a4a60, 'quack', { face: 'hook', legs: 'bird', skin: 0xf4b8a0, collar: 0xfffaf0, back: 'wings', tail: 'fan' }),
    S('Jerboa', 0xe6b47e, 0xfff4e4, 0xffb0a8, 0xf8dca8, 'squeak', { ears: 'long', face: 'pad', tail: 'long', sway: 'up', bib: 0x3a9ac0 }),
    /* ---- the ice ---- */
    S('Penguin', 0x2e3a58, 0xffffff, 0xf6a02a, 0x2e3a68, 'quack', { smooth: true, face: 'duck', legs: 'bird', back: 'wings', whiteface: true, scarf: 0xe0444a, iris: 0x3a5a9a }),
    S('Polar Cub', 0xf4f1ea, 0xffffff, 0x4a4a58, 0xe8ecf0, 'growl', { ears: 'round', face: 'pad', tail: 'cotton', scarf: 0xc8302e, nose: 0x3a3440, inner: 0xe8b8c0 }),
    S('Yeti', 0xc4e0fa, 0xa8ccec, 0x7aa8d8, 0x9acaf0, 'growl', { face: 'fang', horns: 'goat', back: 'wool', small: 0.8, iris: 0x3a78c0, bow: 0xff9ac8, wear: 0, wearY: 0.4 }),
    S('Snowfolk', 0xf6faff, 0xffffff, 0xf0802a, 0xf08a3a, 'chime', { smooth: true, face: 'carrot', hat: 'top', buttons: 0x2a2a38, bib: 0x3a9a6a }),
    S('Arctic Fox', 0xd6e6fa, 0xffffff, 0x8aa8d0, 0xb8cce8, 'yip', { ears: 'pointy', face: 'pad', tail: 'bushy', sway: 'wag', scarf: 0x5a7ad8, iris: 0x3a78c0, nose: 0x3a4460 }),
    S('Walrus', 0xa87a68, 0xd0a894, 0xfff8e8, 0xa06a54, 'arf', { smooth: true, face: 'tusk', tail: 'fish', scarf: 0x3a8a7a }),
    /* ---- thunder mountain ---- */
    S('Goat Kid', 0xf4ead8, 0xffffff, 0xa08a6a, 0xd8c098, 'baa', { ears: 'floppy', face: 'snout', horns: 'goat', tail: 'cotton', bib: 0x7a5ac0 }),
    S('Storm Puff', 0x8a94c8, 0xb8c0e8, 0xffe84a, 0x6a78c0, 'zap', { smooth: true, face: 'smile', hat: 'cloud', badge: 'star', iris: 0x4a5ad0 }),
    S('Eaglet', 0x7a5a3a, 0xfffaf0, 0xf6b82a, 0x7a5430, 'hoot', { face: 'hook', legs: 'bird', tail: 'fan', back: 'wings', whiteface: true, bib: 0x3a78c0, quiff: true }),
    S('Pika', 0xc0a080, 0xf4e4cc, 0xff9a8a, 0xc09068, 'squeak', { ears: 'round', face: 'pad', tail: 'cotton', flower: 0xffd84a, nose: 0x5a3038 }),
    S('Ram', 0xe8e0d4, 0xffffff, 0xc09a5a, 0xc0a878, 'baa', { ears: 'floppy', face: 'none', skin: 0x7a6a64, horns: 'ram', back: 'wool', hat: 'wool', bow: 0xe0444a, wearY: 0.33 }),
    S('Boulderling', 0x9896a8, 0xbcbac8, 0x7ac05a, 0x787888, 'growl', { smooth: true, shape: 'box', face: 'smile', hat: 'leaf', flower: 0xffb0d8, iris: 0x5a8a3a }),
    /* ---- the ember realm ---- */
    S('Emberling', 0xffa83a, 0xffd87a, 0xff6a1a, 0xff8a1a, 'crackle', { smooth: true, shape: 'drop', face: 'smile', hat: 'flame', hot: 0x5a2400, iris: 0xe0601a }),
    S('Salamander', 0x54464e, 0xf6c83a, 0xf6a020, 0xf6b820, 'crackle', { smooth: true, face: 'frog', tail: 'long', sway: 'wag', spots: 0xf6b020, rim: 0xffd87a, iris: 0xf0801a }),
    S('Red Panda', 0xc0502a, 0x3a2420, 0xfff4e8, 0xc04018, 'yip', { ears: 'round', face: 'pad', tail: 'ring', sway: 'up', whitebrow: 0xfff4e8, muzzle: 0xfff4e8, inner: 0xfff4e8, nose: 0x3a2420, bib: 0x4a9a5a }),
    S('Coal Cub', 0x56505e, 0x7c7484, 0xff6a2a, 0x4a4450, 'growl', { ears: 'round', face: 'pad', cracks: 0xff6a1a, rim: 0xffb04a, iris: 0xff7a1a, nose: 0xff8a4a, inner: 0xff8a4a }),
    S('Dragonet', 0xe05a4a, 0xffd890, 0xf0b040, 0xe04030, 'growl', { smooth: true, face: 'gator', horns: 'goat', back: 'bat', tail: 'long', sway: 'wag', small: 0.7, bow: 0xffd84a, wear: 0, wearY: 0.42, iris: 0xc03a2a }),
    S('Phoenix Chick', 0xff8a3a, 0xffe08a, 0xf6b020, 0xff7030, 'chirp', { face: 'beak', legs: 'bird', tail: 'fan', back: 'wings', hat: 'flame', iris: 0xd0401a, lash: true }),
    /* ---- the clouds ---- */
    S('Cloud Lamb', 0xfff4fa, 0xffffff, 0xffb8d8, 0xffd0e4, 'baa', { ears: 'floppy', face: 'none', skin: 0xffe0d4, back: 'wool', hat: 'wool', halo: true, bow: 0xff9ac8, nose: 0xe88aa0, iris: 0x7a9ae0, wearY: 0.33 }),
    S('Fairy Bunny', 0xffd4ea, 0xffffff, 0xff9ad0, 0xff9ad0, 'chime', { ears: 'long', face: 'pad', back: 'fairy', tail: 'cotton', bow: 0xc08af0, lash: true, iris: 0xd04aa0 }),
    S('Unicorn Foal', 0xf8efff, 0xffffff, 0xc8a0f8, 0xc8a0f8, 'chime', { ears: 'pointy', face: 'snout', horns: 'unicorn', mane: [0xff9ac8, 0xffe08a, 0x9ad8ff, 0xc8a0f8], tail: 'bushy', sway: 'wag', lash: true, iris: 0x9a5ae0 }),
    S('Star Sprite', 0xffe87a, 0xfff6c0, 0xffffff, 0xffe04a, 'chime', { smooth: true, face: 'smile', hat: 'star', hot: 0x4a3a00, iris: 0xe09a1a, lash: true }),
    /* ---- the galaxy ---- */
    S('Martian', 0x7ae06a, 0xb8f4a0, 0x4ab03a, 0x5ad048, 'beep', { smooth: true, face: 'smile', eyes: 'three', horns: 'antenna', iris: 0x2a8a3a, sheen: true }),
    S('Robot', 0xb8c0d0, 0x7a8498, 0xff6a5a, 0xa0aac0, 'beep', { smooth: true, shape: 'box', metal: true, face: 'visor', horns: 'antenna' }),
    S('Moon Cat', 0x6a5ac0, 0xd0c8ff, 0xffe87a, 0x7a60e0, 'meow', { ears: 'pointy', face: 'pad', tail: 'long', sway: 'up', moon: true, iris: 0xe0b02a, bib: 0xffc84a, nose: 0xffb0c8 }),
    S('Astro Mouse', 0xf0eef8, 0xffffff, 0xff8a3a, 0xff8a3a, 'squeak', { ears: 'round', face: 'pad', hat: 'helmet', tail: 'long', sway: 'up', suit: true, iris: 0x3a78c0 }),
    S('Blobbit', 0xff7ad0, 0xffb0e4, 0xa03a90, 0xff60c8, 'blub', { smooth: true, shape: 'drop', face: 'smile', eyes: 'one', sheen: true, iris: 0x9a3ad0 }),
    S('Comet Pup', 0x5ac8f0, 0xd8f6ff, 0x2a8ac8, 0x3ab8ec, 'woof', { ears: 'floppy', face: 'pad', tail: 'comet', sway: 'wag', iris: 0x1a78c0, bib: 0xffc84a, nose: 0x1a4a78 })
  ];

  var INDEX = {};
  CS.CRITTERS.forEach(function (c, i) { INDEX[c.name] = i; });
  CS.folkIndex = function (name) { return INDEX[name] || 0; };
  /* Species indices for an island's crowd. */
  CS.folkOf = function (world) { return world.folk.map(CS.folkIndex); };

  function add(p, m) { p.add(m); return m; }

  /* ------------------------------------------------------------ the shapes
     A body is a pear, wide at the hip and narrow where it runs up under the
     chin; a head is a squashed bun, fullest low down at the cheeks, which is
     most of what makes a face look young. */
  var SHAPES = {}, FORMS = {
    pear: [[0, 0.54, 0.06, 0.06], [0, 0.48, 0.16, 0.14], [0, 0.36, 0.232, 0.202], [0.005, 0.22, 0.296, 0.26], [0.01, 0.08, 0.31, 0.275], [0, -0.04, 0.24, 0.215], [0, -0.1, 0.06, 0.05]],
    bean: [[0, 0.54, 0.08, 0.07], [0, 0.48, 0.17, 0.15], [0, 0.36, 0.235, 0.205], [0, 0.22, 0.262, 0.232], [0, 0.08, 0.268, 0.24], [0, -0.04, 0.205, 0.185], [0, -0.1, 0.06, 0.05]],
    head: [[0, 0.468, 0.002, 0.002], [0, 0.453, 0.13, 0.118], [0, 0.38, 0.262, 0.232], [0, 0.265, 0.334, 0.294], [0, 0.14, 0.352, 0.309], [0, 0.03, 0.312, 0.274], [0, -0.055, 0.205, 0.18], [0, -0.1, 0.05, 0.05]],
    dropBody: [[0, 0.5, 0.06, 0.06], [0, 0.42, 0.2, 0.18], [0, 0.26, 0.3, 0.265], [0, 0.08, 0.35, 0.305], [0, -0.06, 0.28, 0.24], [0, -0.12, 0.08, 0.07]],
    dropHead: [[0.046, 0.636, 0.002, 0.002], [0.044, 0.622, 0.032, 0.032], [0.03, 0.56, 0.07, 0.07], [0.0, 0.46, 0.145, 0.13], [0, 0.32, 0.27, 0.24], [0, 0.14, 0.36, 0.312], [0, -0.01, 0.285, 0.25], [0, -0.08, 0.06, 0.06]],
    puffBody: [[0, 0.5, 0.1, 0.08], [0, 0.45, 0.19, 0.155], [0, 0.31, 0.26, 0.215], [0, 0.12, 0.275, 0.23], [0, -0.02, 0.24, 0.2], [0, -0.07, 0.08, 0.07]],
    puffHead: [[0, 0.476, 0.002, 0.002], [0, 0.472, 0.09, 0.075], [0, 0.445, 0.21, 0.18], [0, 0.32, 0.315, 0.262], [0, 0.17, 0.345, 0.285], [0, 0.03, 0.302, 0.25], [0, -0.055, 0.14, 0.12], [0, -0.075, 0.04, 0.04]]
  };
  function form(name) { return SHAPES[name] || (SHAPES[name] = CS.plumage.loft(FORMS[name])); }
  function cut(name, m, furry) {
    return furry ? CS.plumage.coated('folk-' + name, function () { return form(name); }, m.color, [7, 3.5], FLUFF) : new THREE.Mesh(form(name), CS.mat(m));
  }
  var FLUFF = 0.02;

  /* How far out a shape's surface is, looking at it from `yaw` round the
     side: across by x, up by y. Everything on a face is set down with this,
     so it lies on the skin from every angle instead of hovering over it. */
  function reach(name, yaw, x, y) {
    var g = form(name), p = g.attributes.position, ix = g.index.array, c = Math.cos(yaw), s = Math.sin(yaw), best = 0;
    for (var i = 0; i < ix.length; i += 3) {
      var a = ix[i], b = ix[i + 1], d = ix[i + 2], ay = p.getY(a) - y, by = p.getY(b) - y, dy = p.getY(d) - y;
      if (ay > 0 && by > 0 && dy > 0 || ay < 0 && by < 0 && dy < 0) continue;
      var ax = p.getX(a) * c - p.getZ(a) * s - x, bx = p.getX(b) * c - p.getZ(b) * s - x, dx = p.getX(d) * c - p.getZ(d) * s - x;
      var u = bx * dy - dx * by, v = dx * ay - ax * dy, w = ax * by - bx * ay, sum = u + v + w;
      if (Math.abs(sum) < 1e-12 || (u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
      var z = (u * (p.getX(a) * s + p.getZ(a) * c) + v * (p.getX(b) * s + p.getZ(b) * c) + w * (p.getX(d) * s + p.getZ(d) * c)) / sum;
      if (z > best) best = z;
    }
    return best;
  }

  /* A patch of colour laid over a shape: a tummy, a cheek, a mask, a bib. It
     sinks into the fur at its edge, so there is no rim to catch the light.
     `edge(a)` is its outline, as a share of the radius at each angle. */
  var PATCHES = {}, OUTLINES = {
    bib: function (a) { var k = Math.sin(a); return k > 0 ? 1 - 0.45 * k : 1 / (Math.abs(Math.cos(a)) * 0.95 + Math.abs(k)); },
    heart: function (a) { var d = Math.abs(((a - Math.PI / 2 + Math.PI * 3) % (Math.PI * 2)) - Math.PI); return 0.62 + 0.5 * Math.sin(Math.min(d, 2.2) * 1.4) * (d < 2.2 ? 1 : 0.6) + 0.25 * Math.max(0, d - 2.3); },
    star: function (a) { return 0.72 + 0.28 * Math.cos((a - Math.PI / 2) * 5); },
    bolt: function (a) { return Math.abs(Math.sin(a)) > 0.8 ? 1 : 0.75; }
  };
  function patch(name, yaw, x, y, rx, ry, lift, outline) {
    var sink = lift > FLUFF ? 1.15 : 0.7;
    var key = [name, yaw, x, y, rx, ry, lift, outline].join('|');
    if (PATCHES[key]) return PATCHES[key];
    var N = 28, R = 5, P = [], U = [], I = [], c = Math.cos(yaw), s = Math.sin(yaw);
    for (var r = 0; r <= R; r++) for (var i = 0; i <= N; i++) {
      var k = r / R, a = i / N * Math.PI * 2, e = outline ? OUTLINES[outline](a) : 1, u = x + Math.cos(a) * rx * k * e, v = y + Math.sin(a) * ry * k * e;
      var z = reach(name, yaw, u, v) + lift * (1 - Math.pow(k, 6) * sink);
      P.push(u * c + z * s, v, -u * s + z * c); U.push(0.5 + Math.cos(a) * k / 2, 0.5 + Math.sin(a) * k / 2);
      if (r < R && i < N) { var o = r * (N + 1) + i; I.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    // the middle is one point drawn many times over, and the ring's two ends meet: give each one normal
    var n = g.attributes.normal, q = [0, 0, 0];
    for (i = 0; i < N; i++) { q[0] += n.getX(N + 1 + i); q[1] += n.getY(N + 1 + i); q[2] += n.getZ(N + 1 + i); }
    var l = Math.hypot(q[0], q[1], q[2]) || 1;
    for (i = 0; i <= N; i++) n.setXYZ(i, q[0] / l, q[1] / l, q[2] / l);
    for (r = 1; r <= R; r++) { var f = r * (N + 1), t = f + N, m = [n.getX(f) + n.getX(t), n.getY(f) + n.getY(t), n.getZ(f) + n.getZ(t)]; l = Math.hypot(m[0], m[1], m[2]) || 1; n.setXYZ(f, m[0] / l, m[1] / l, m[2] / l); n.setXYZ(t, m[0] / l, m[1] / l, m[2] / l); }
    return PATCHES[key] = g;
  }

  /* Flat things with an outline: a bat's wing, an open mouth. */
  var FLAT = {};
  function flat(name) {
    if (FLAT[name]) return FLAT[name];
    var s = new THREE.Shape(), m = name === 'wingL' ? -1 : 1, o;
    if (name === 'mouth') { s.moveTo(-1, 0.2); s.quadraticCurveTo(0, -0.08, 1, 0.2); s.bezierCurveTo(0.95, -1.15, -0.95, -1.15, -1, 0.2); o = { depth: 0.12, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 12 }; }
    else {
      s.moveTo(0, 0); s.quadraticCurveTo(m * 0.12, 0.26, m * 0.36, 0.27); s.quadraticCurveTo(m * 0.46, 0.1, m * 0.42, -0.1);
      s.quadraticCurveTo(m * 0.35, 0.0, m * 0.28, -0.1); s.quadraticCurveTo(m * 0.2, -0.01, m * 0.14, -0.12); s.quadraticCurveTo(m * 0.08, -0.05, 0, -0.08);
      o = { depth: 0.012, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 };
    }
    return FLAT[name] = new THREE.ExtrudeGeometry(s, o);
  }

  /* Paint, a little richer than it was mixed: the kitchen's light is strong. */
  var tmpC = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
  function rich(hex) {
    tmpC.setHex(hex).getHSL(hsl);
    var k = 1 - Math.abs(hsl.l - 0.5) * 2;
    return tmpC.setHSL(hsl.h, Math.min(1, hsl.s * 1.12), hsl.l - 0.035 * k - 0.012).getHex();
  }
  function mix(a, b, k) { return tmpC.setHex(a).lerp(new THREE.Color(b), k).getHex(); }

  var HIP = 0.2, TRUNK = 0.86, NECK = 0.425, HEAD = 1.27;      // stood this high, a big head on a little body

  /* `wear` dresses this one differently from the rest of its kind. */
  CS.models.customer = function (speciesIdx, seed, wear) {
    var C = CS.CRITTERS[speciesIdx % CS.CRITTERS.length];
    if (wear) C = Object.assign({}, C, wear);
    var g = new THREE.Group(), parts = { species: C };
    var tex = C.smooth ? undefined : 'fluff', R = C.metal ? 0.3 : (C.smooth ? 0.5 : 0.9), M = C.metal ? 0.5 : 0;
    var fur = rich(C.fur), belly = rich(C.belly), trim = rich(C.trim), skin = C.skin ? rich(C.skin) : fur;
    function coat(hex) { return { color: hex, tex: tex, rough: R, metal: M, emissive: C.hot || 0 }; }
    var FUR = coat(fur), FUR_D = coat(CS.shade(fur, -22)), BELLY = coat(belly), TRIM = { color: trim, rough: 0.7 };
    var SKIN = C.skin ? { color: skin, rough: 0.85 } : FUR;
    var INK = { color: 0x2a1a20, rough: 0.35 }, WHITE = { color: 0xffffff, rough: 0.6 };
    var FURRY = !C.smooth && !C.metal && !C.hot;
    function glow(hex) { return CS.mat({ color: hex, basic: true }); }

    /* ---- legs: short, with big soft feet ---- */
    var hips = add(g, new THREE.Group()); hips.position.y = HIP;
    ['legL', 'legR'].forEach(function (id, i) {
      var leg = add(hips, new THREE.Group());
      leg.position.x = i ? 0.115 : -0.115;
      if (C.legs === 'bird') {
        add(leg, CS.ball(0.036, 0.1, 0.036, TRIM, 0, -0.07, 0));
        [-1, 0, 1].forEach(function (t) { add(leg, CS.ball(0.034, 0.024, 0.075, TRIM, t * 0.045, -0.174, 0.055 - Math.abs(t) * 0.012)).rotation.y = t * 0.45; });
      } else {
        add(leg, CS.ball(0.088, 0.1, 0.088, C.suit ? WHITE : FUR, 0, -0.06, 0));
        add(leg, CS.ball(0.1, 0.066, 0.125, C.suit ? TRIM : FUR_D, 0, -0.134, 0.03));
      }
      parts[id] = leg;
    });

    /* ---- body ---- */
    var body = parts.body = add(g, new THREE.Group()); body.position.y = HIP;
    var trunk = add(body, new THREE.Group()); trunk.scale.setScalar(TRUNK);
    var BF = C.shape === 'box' ? 'puffBody' : C.shape === 'drop' ? 'dropBody' : C.shape === 'bean' ? 'bean' : 'pear';
    var coated = FURRY && !C.suit && BF === 'pear', BL = coated ? FLUFF + 0.006 : 0.007;
    function lay(into, geo, m) { var q = add(into, new THREE.Mesh(geo, m.isMaterial ? m : CS.mat(m))); q.userData.flat = true; return q; }
    function onBody(m, yaw, x, y, rx, ry, lift, outline) { return lay(trunk, patch(BF, yaw, x, y, rx, ry, BL + (lift || 0), outline), m); }
    if (C.metal) {
      add(trunk, CS.box(0.5, 0.46, 0.4, { color: C.fur, rough: R, metal: M, round: 0.17 }, 0, 0.22, 0));
      add(trunk, CS.box(0.3, 0.22, 0.03, BELLY, 0, 0.22, 0.2)); [0xff6a5a, 0xffe04a, 0x7dffb0].forEach(function (h, k) { add(trunk, CS.ball(0.026, 0.026, 0.02, glow(h), -0.08 + k * 0.08, 0.26, 0.22)); });
      add(trunk, CS.box(0.18, 0.03, 0.02, { color: 0x3a4258 }, 0, 0.17, 0.215));
    } else {
      add(trunk, cut(BF, C.suit ? WHITE : FUR, coated));
      if (C.shape !== 'bean') onBody(C.suit ? TRIM : BELLY, 0, 0, 0.16, 0.2, 0.185);
    }
    if (C.iced) [0.08, 0.2, 0.32].forEach(function (y, k) { add(trunk, CS.ball(0.032, 0.032, 0.02, { color: [0xe8304a, 0x4ab04a, 0x3a90e0][k] }, 0, y, reach(BF, 0, 0, y) + 0.012)); });
    if (C.buttons) [0.12, 0.25].forEach(function (y) { add(trunk, CS.ball(0.03, 0.03, 0.018, { color: C.buttons }, 0, y, reach(BF, 0, 0, y) + 0.01)); });
    if (C.sugar) for (var su = 0; su < 16; su++) { var sY = 0.0 + (su * 0.618 % 1) * 0.36, sA = su * 2.4; add(trunk, CS.ball(0.016, 0.016, 0.012, WHITE, Math.sin(sA) * reach(BF, sA, 0, sY), sY, Math.cos(sA) * reach(BF, sA, 0, sY))).rotation.y = sA; }
    if (C.cracks) [[-0.55, 0.3, 0.03, 0.09], [0.6, 0.14, 0.025, 0.1], [2.6, 0.24, 0.03, 0.1]].forEach(function (k) { onBody(glow(C.cracks), k[0], 0, k[1], k[2], k[3], 0.002, 'bolt'); });
    if (C.spots) [[-0.95, 0.34], [1.0, 0.3], [1.2, 0.1], [-1.2, 0.12], [2.6, 0.36], [-2.7, 0.2]].forEach(function (p, k) { onBody({ color: C.spots, rough: 0.7 }, p[0], 0, p[1], 0.05 - k % 2 * 0.012, 0.045 - k % 2 * 0.01); });
    if (C.patch) { onBody({ color: C.patch, rough: 0.9 }, 0.95, 0, 0.32, 0.12, 0.1, 0.002); onBody({ color: C.patch, rough: 0.9 }, -2.3, 0, 0.18, 0.15, 0.13); }

    /* ---- something to wear ---- */
    if (C.collar) add(trunk, CS.torus(0.2, 0.08, 0, { color: C.collar, tex: 'fluff', rough: 0.9 }, 0, 0.4, 0.01)).rotation.x = Math.PI / 2;
    if (C.scarf) {
      var KNIT = { color: C.scarf, rough: 0.9, tex: 'fluff' };
      add(trunk, CS.torus(0.215, 0.066, 0, KNIT, 0, 0.4, 0.01)).rotation.x = Math.PI / 2;
      add(trunk, CS.box(0.1, 0.2, 0.05, { color: C.scarf, rough: 0.9, round: 0.022 }, 0.13, 0.29, 0.262)).rotation.set(-0.25, 0.3, 0.1);
      add(trunk, CS.box(0.104, 0.035, 0.054, { color: 0xfff6e8, rough: 0.9, round: 0.015 }, 0.123, 0.232, 0.277)).rotation.set(-0.25, 0.3, 0.1);
    }
    if (C.bib) {
      var BIB = { color: C.bib, rough: 0.75 };
      add(trunk, CS.torus(0.2, 0.034, 0, BIB, 0, 0.435, 0.008)).rotation.x = Math.PI / 2;
      onBody(BIB, 0, 0, 0.38, 0.15, 0.135, 0.012, 'bib');
      [[0, 0.32], [-0.055, 0.375], [0.055, 0.375]].forEach(function (p) { onBody(WHITE, 0, p[0], p[1], 0.014, 0.014, 0.016); });
    }
    if (C.badge) onBody(glow(0xffe87a), 0, 0, 0.18, 0.085, 0.085, 0.006, C.badge);

    /* ---- things worn on the back ---- */
    if (C.back === 'shell') {
      add(trunk, CS.ball(0.34, 0.34, 0.23, TRIM, 0, 0.24, -0.15));
      add(trunk, CS.torus(0.32, 0.04, 0, { color: CS.shade(trim, 44), rough: 0.5 }, 0, 0.24, -0.13)).scale.y = 1.02;
      [[0, 0.24], [-0.17, 0.33], [0.17, 0.33], [-0.17, 0.14], [0.17, 0.14], [0, 0.44], [0, 0.05]].forEach(function (p) {
        var qx = p[0] / 0.34, qy = (p[1] - 0.24) / 0.34, qz = Math.sqrt(Math.max(0.05, 1 - qx * qx - qy * qy));
        var pl = add(trunk, CS.ball(0.078, 0.078, 0.022, { color: CS.shade(trim, 30), rough: 0.45 }, p[0], p[1], -0.15 - qz * 0.23)); pl.rotation.set(-qy * 0.9, qx * 0.9, 0);
      });
    } else if (C.back === 'spikes') {
      for (var sp = 0; sp < 24; sp++) {
        var sr = Math.floor(sp / 6), sa = Math.PI + (sp % 6 - 2.5 + sr % 2 * 0.5) * 0.42, sy = 0.04 + sr * 0.13;
        var q = add(trunk, CS.cone(0.062, 0.19, sp % 2 ? TRIM : { color: CS.shade(trim, 26), rough: 0.7 }, Math.sin(sa) * 0.3, sy, Math.cos(sa) * 0.28, 7));
        q.rotation.x = Math.cos(sa) * 1.3; q.rotation.z = -Math.sin(sa) * 1.3;
      }
    } else if (C.back === 'wool') {
      var WOOL = { color: fur, tex: 'fluff', rough: 1 };
      [0.02, 0.15, 0.28, 0.4].forEach(function (wy, row) {
        for (var w = 0; w < 9; w++) {
          var wa = (w + (row % 2) / 2) / 9 * Math.PI * 2, wz = Math.cos(wa), wd = reach(BF, wa, 0, wy);
          if (wz > 0.6 && row < 3) continue;                           // leave the tummy showing
          add(trunk, CS.ball(0.1, 0.092, 0.1, WOOL, Math.sin(wa) * wd * 0.93, wy, wz * wd * 0.93));
        }
      });
    } else if (C.back === 'bat' || C.back === 'fairy') {
      [-1, 1].forEach(function (s) {
        if (C.back === 'bat') { var b = add(trunk, new THREE.Mesh(flat(s < 0 ? 'wingL' : 'wingR'), CS.mat(TRIM))); b.position.set(s * 0.12, 0.34, -0.25); b.rotation.y = s * 0.3; b.scale.setScalar(1.15); return; }
        var FW = { color: trim, rough: 0.25, opacity: 0.78 }, FX = { color: CS.shade(trim, 34), rough: 0.25, opacity: 0.8 };
        add(trunk, CS.ball(0.2, 0.28, 0.02, FW, s * 0.37, 0.42, -0.27)).rotation.z = -s * 0.75;
        add(trunk, CS.ball(0.1, 0.16, 0.022, FX, s * 0.38, 0.43, -0.27)).rotation.z = -s * 0.75;
        add(trunk, CS.ball(0.13, 0.19, 0.02, FW, s * 0.33, 0.1, -0.27)).rotation.z = -s * 2.0;
      });
    } else if (C.back === 'beetle') {
      [-1, 1].forEach(function (s) { add(trunk, CS.ball(0.2, 0.34, 0.2, { color: fur, rough: 0.15, metal: 0.4 }, s * 0.12, 0.23, -0.13)).rotation.z = s * 0.15; });
      add(trunk, CS.ball(0.022, 0.31, 0.03, { color: C.trim, rough: 0.3, metal: 0.6 }, 0, 0.24, -0.315));
    } else if (C.back === 'hump') add(trunk, CS.ball(0.18, 0.2, 0.17, FUR, 0, 0.36, -0.22));
    if (C.spine) [0.42, 0.28, 0.14].forEach(function (y) { add(trunk, CS.cone(0.06, 0.13, { color: C.spine, rough: 0.6 }, 0, y, -0.28, 8)).rotation.x = -1.2; });

    /* ---- arms: stubby, held a little out ---- */
    [['armL', -1], ['armR', 1]].forEach(function (a) {
      var s = a[1], arm = add(trunk, new THREE.Group());
      arm.position.set(s * 0.255, 0.33, 0.02);
      if (C.back === 'wings') {
        add(arm, CS.ball(0.062, 0.165, 0.125, C.whiteface ? FUR : FUR_D, s * 0.055, -0.09, -0.01)).rotation.z = s * 0.5;
        add(arm, CS.ball(0.045, 0.09, 0.08, C.whiteface ? FUR_D : FUR, s * 0.085, -0.075, 0.0)).rotation.z = s * 0.5;
      } else if (C.claws) {
        add(arm, CS.ball(0.06, 0.12, 0.06, FUR, s * 0.07, -0.03, 0.03)).rotation.z = s * 1.2;       // held up, ready to wave
        add(arm, CS.ball(0.1, 0.105, 0.07, FUR_D, s * 0.19, 0.045, 0.06));
        [-1, 1].forEach(function (k) { var pn = add(arm, CS.cone(0.05, 0.14, FUR_D, s * 0.19 + k * 0.052, 0.15, 0.06, 10)); pn.rotation.z = k * 0.22; pn.scale.z = 0.8; });
      } else {
        add(arm, CS.ball(0.08, 0.145, 0.08, C.suit ? WHITE : FUR, s * 0.045, -0.095, 0.01)).rotation.z = s * 0.42;
        add(arm, CS.ball(0.07, 0.066, 0.07, C.suit ? TRIM : FUR_D, s * 0.095, -0.2, 0.02));
        if (C.iced) { var cuff = add(arm, CS.torus(0.07, 0.014, 0, WHITE, s * 0.078, -0.155, 0.015)); cuff.rotation.set(Math.PI / 2, s * 0.42, 0); }
      }
      parts[a[0]] = arm;
    });

    /* ---- tail: on its own pivot, so it can sway ---- */
    var tail = parts.tail = add(trunk, new THREE.Group());
    tail.position.set(0, 0.14, -0.22);
    if (C.tail === 'cotton') add(tail, CS.ball(0.105, 0.1, 0.1, BELLY, 0, 0.02, -0.07));
    else if (C.tail === 'curl') add(tail, CS.torus(0.06, 0.024, 5, TRIM, 0, 0.06, -0.07)).rotation.y = 1.2;
    else if (C.tail === 'long') {
      add(tail, CS.ball(0.052, 0.2, 0.052, FUR, 0, 0.1, -0.1)).rotation.x = -0.9;
      add(tail, CS.ball(0.06, 0.09, 0.06, TRIM, 0, 0.23, -0.26)).rotation.x = -0.5;
    } else if (C.tail === 'bushy' || C.tail === 'ring') {
      var hue = function (k) { return C.mane ? { color: C.mane[k], tex: 'fluff', rough: 0.9 } : null; };
      add(tail, CS.ball(0.11, 0.14, 0.11, hue(0) || FUR, 0, 0.06, -0.1)).rotation.x = -0.7;
      add(tail, CS.ball(0.155, 0.18, 0.15, hue(2) || (C.tail === 'ring' ? TRIM : FUR), 0, 0.2, -0.2)).rotation.x = -0.3;
      add(tail, CS.ball(0.12, 0.14, 0.12, hue(3) || (C.tail === 'ring' ? FUR : BELLY), 0, 0.38, -0.21));
      if (C.tail === 'ring') add(tail, CS.ball(0.08, 0.08, 0.08, TRIM, 0, 0.49, -0.2));
    } else if (C.tail === 'fish') [-1, 1].forEach(function (s) { add(tail, CS.ball(0.13, 0.035, 0.09, FUR_D, s * 0.085, -0.06, -0.13)).rotation.y = s * 0.6; });
    else if (C.tail === 'flat') add(tail, CS.ball(0.1, 0.045, 0.22, FUR_D, 0, -0.04, -0.16)).rotation.x = 0.35;
    else if (C.tail === 'fan') [-0.5, 0, 0.5].forEach(function (a) { var f = add(tail, CS.ball(0.055, 0.14, 0.035, FUR_D, a * 0.14, 0.10, -0.08)); f.rotation.x = -0.9; f.rotation.z = -a; });
    else if (C.tail === 'comet') [0x5ac8f0, 0xa8ecff, 0xffffff].forEach(function (h, k) { add(tail, CS.ball(0.13 - k * 0.03, 0.13 - k * 0.03, 0.13 - k * 0.03, glow(h), 0, 0.08 + k * 0.09, -0.1 - k * 0.12)); });

    /* ---- head: big and round, the chibi bit ---- */
    var head = parts.head = add(body, new THREE.Group());
    head.position.set(0, NECK, 0.01); head.scale.setScalar(HEAD);
    parts.eyes = add(head, new THREE.Group());
    var top = 0.48, HF = C.shape === 'box' ? 'puffHead' : C.shape === 'drop' ? 'dropHead' : 'head';
    var plush = FURRY && !C.skin && HF === 'head', LIFT = plush ? FLUFF : 0;
    if (C.metal) add(head, CS.box(0.64, 0.46, 0.5, { color: C.fur, rough: R, metal: M, round: 0.2 }, 0, 0.2, 0));
    else add(head, cut(HF, SKIN, plush));
    function onHead(m, yaw, x, y, rx, ry, lift, outline) { return lay(head, patch(HF, yaw, x, y, rx, ry, LIFT + 0.004 + (lift || 0), outline), m); }
    /* A pivot sat on the skin, facing out of it. */
    function at(into, yaw, y, out) {
      var e = add(into, new THREE.Group()), z = reach(HF, yaw, 0, y) + LIFT + (out || 0);
      e.position.set(Math.sin(yaw) * z, y, Math.cos(yaw) * z); e.rotation.y = yaw;
      e.rotation.order = 'YXZ'; e.rotation.x = -Math.atan2(reach(HF, yaw, 0, y - 0.04) - reach(HF, yaw, 0, y + 0.04), 0.08);
      return e;
    }
    var OVER = 0;                     // how far markings have already built the face up
    if (C.whiteface) { [-1, 1].forEach(function (s) { onHead(BELLY, s * 0.36, 0, 0.19, 0.155, 0.17, 0.003); }); onHead(BELLY, 0, 0, 0.09, 0.2, 0.12, 0.004); OVER = 0.006; }
    if (C.blaze) onHead({ color: C.blaze, tex: tex, rough: 0.9 }, 0, 0, 0.3, 0.05, 0.13, 0.002);
    if (C.stripes) [-0.3, 0, 0.3].forEach(function (y) { onHead({ color: C.stripes, rough: 0.9 }, y, 0, 0.385 - Math.abs(y) * 0.1, 0.022, 0.05, 0.004); });
    if (C.patch) { onHead({ color: C.patch, rough: 0.9 }, 0.46, 0, 0.24, 0.13, 0.135, 0.002); OVER = 0.006; }
    if (C.spots) [[-0.5, 0.36], [0.35, 0.39], [1.3, 0.28], [-1.4, 0.25]].forEach(function (p) { onHead({ color: C.spots, rough: 0.7 }, p[0], 0, p[1], 0.036, 0.03); });
    if (C.sheen) { onHead({ color: mix(fur, 0xffffff, 0.75), rough: 0.25 }, -0.75, 0, 0.36, 0.045, 0.028, 0.002); }

    /* ---- eyes: big, low and far apart, with a light in them ---- */
    var EY = 0.185, EW = 0.43, iris = C.iris || 0x8a4a2c;
    function glossy(e, k, rim) {
      if (rim) add(e, CS.ball(0.074 * k, 0.091 * k, 0.014, rim, 0, 0, 0.003));
      add(e, CS.ball(0.06 * k, 0.077 * k, 0.024, { color: 0x20141c, rough: 0.12 }, 0, 0, 0.006));
      add(e, CS.ball(0.045 * k, 0.034 * k, 0.012, { color: iris, rough: 0.2, emissive: CS.shade(iris, -90) }, 0, -0.033 * k, 0.0205));
      add(e, CS.ball(0.022 * k, 0.026 * k, 0.007, glow(0xffffff), -0.019 * k, 0.031 * k, 0.028));
      add(e, CS.ball(0.0105 * k, 0.0105 * k, 0.005, glow(0xffffff), 0.024 * k, -0.018 * k, 0.03));
    }
    [-1, 1].forEach(function (s) {
      var e, k = 1;
      if (C.eyes === 'top') {
        add(head, CS.ball(0.115, 0.115, 0.105, FUR, s * 0.17, 0.44, 0.08));
        e = add(parts.eyes, new THREE.Group()); e.position.set(s * 0.17, 0.455, 0.172); e.rotation.y = s * 0.16;
        glossy(e, 0.98, WHITE); top = 0.56;
      } else if (C.eyes === 'one') { if (s > 0) { e = at(parts.eyes, 0, 0.23, 0); glossy(e, 1.55, WHITE); } }
      else if (C.face === 'visor') return;
      else {
        if (C.eyes === 'owl') { onHead(BELLY, s * 0.42, 0, 0.21, 0.14, 0.15, 0.003); k = 1.18; }
        if (C.eyes === 'mask') onHead(TRIM, s * 0.47, 0, 0.18, 0.135, 0.105, 0.002);
        var over = OVER || (C.eyes === 'owl' || C.eyes === 'mask' ? 0.006 : 0);
        e = at(parts.eyes, s * (C.eyes === 'owl' ? 0.42 : EW), EY + (C.eyes === 'owl' ? 0.015 : C.face === 'gator' ? 0.035 : 0), over);
        if (C.eyes === 'sleepy') {
          var LINE = { color: C.lid || 0x4a2a2c, rough: 0.5 };
          add(e, CS.torus(0.055, 0.0115, Math.PI, LINE, 0, 0.022, 0.006)).rotation.z = Math.PI;
          add(e, CS.ball(0.022, 0.0095, 0.009, LINE, s * 0.066, 0.017, 0.002)).rotation.z = s * -0.7;
        } else {
          glossy(e, k, C.eyes === 'mask' || C.rim ? { color: C.rim || 0xffffff, rough: 0.6 } : null);
          if (C.lash) [0, 1].forEach(function (n) { add(e, CS.ball(0.022, 0.0075, 0.008, INK, s * (0.062 - n * 0.012), 0.048 + n * 0.02, 0.008)).rotation.z = s * (0.35 + n * 0.45); });
        }
      }
      if (C.whitebrow) onHead({ color: C.whitebrow, rough: 0.9 }, s * 0.42, 0, 0.32, 0.055, 0.038, 0.004);
      // a blush, mixed out of the coat it is on
      if (C.face !== 'visor') onHead({ color: mix(C.whiteface ? belly : skin, 0xff6f8c, 0.66), rough: 0.95 }, s * (C.whiteface ? 0.6 : 0.74), 0, 0.082, 0.062, 0.036, 0.004 + OVER);
    });
    if (C.eyes === 'three') glossy(at(parts.eyes, 0, 0.355, 0), 0.72);

    /* ---- mouths and noses ---- */
    var DARK = { color: mix(skin, 0x3a1420, 0.82), rough: 0.6 };
    function cat(y, z, r) { [-1, 1].forEach(function (s) { add(head, CS.torus(r, r * 0.3, Math.PI, DARK, s * r, y, z)).rotation.z = Math.PI; }); }
    function smile(y, r, out) { var e = at(head, 0, y, out || 0.002); add(e, CS.torus(r, 0.0095, 2.3, DARK, 0, r * 0.6, 0)).rotation.z = Math.PI + 0.42; }
    function laugh(y, k, out) {
      var e = at(head, 0, y, out || -0.004), m = add(e, new THREE.Mesh(flat('mouth'), CS.mat({ color: 0x7a2434, rough: 0.6 }))); m.scale.set(0.05 * k, 0.05 * k, 0.05);
      add(e, CS.ball(0.028 * k, 0.017 * k, 0.006, { color: 0xff8a9a, rough: 0.5 }, 0, -0.026 * k, 0.0085));
    }
    var nose = { color: C.nose || (C.trim === 0xffffff ? 0x4a2c30 : mix(trim, 0x7a3040, 0.25)), rough: 0.3 };
    if (C.face === 'pad') {
      add(head, CS.ball(0.108, 0.07, 0.06, C.muzzle ? { color: C.muzzle, tex: tex, rough: 0.9 } : BELLY, 0, 0.088, 0.292));
      add(head, CS.ball(0.031, 0.022, 0.018, nose, 0, 0.126, 0.343));
      cat(0.093, 0.352, 0.019);
    } else if (C.face === 'snout') {
      var pig = C.name === 'Piglet' || C.name === 'Mole';
      add(head, CS.ball(pig ? 0.088 : 0.125, pig ? 0.062 : 0.078, 0.06, pig ? TRIM : BELLY, 0, 0.1, 0.312));
      [-1, 1].forEach(function (s) { add(head, CS.ball(0.014, 0.02, 0.008, { color: mix(pig ? trim : belly, 0x5a2030, 0.6) }, s * (pig ? 0.03 : 0.045), pig ? 0.102 : 0.118, pig ? 0.367 : 0.361)); });
      if (pig) smile(0.03, 0.026, 0.012); else cat(0.078, 0.366, 0.017);
    } else if (C.face === 'smile') { if (C.eyes === 'sleepy' || C.quiet) smile(0.09, 0.034); else laugh(0.098, 0.95); }
    else if (C.face === 'none') { add(head, CS.ball(0.03, 0.021, 0.018, { color: C.nose || 0x3a2428, rough: 0.35 }, 0, 0.122, 0.318)); cat(0.095, 0.316, 0.019); }
    else if (C.face === 'duck') {
      add(head, CS.ball(0.098, 0.032, 0.095, TRIM, 0, 0.115, 0.335 + OVER));
      add(head, CS.ball(0.08, 0.026, 0.07, { color: CS.shade(trim, -26), rough: 0.6 }, 0, 0.085, 0.322 + OVER));
    } else if (C.face === 'beak') {
      var long = C.name === 'Heron', bk = add(head, CS.cone(0.056, long ? 0.26 : 0.12, TRIM, 0, 0.12, long ? 0.42 : 0.365, 14)); bk.rotation.x = Math.PI / 2 + 0.12; bk.scale.x = 1.15;
    } else if (C.face === 'hook') {
      if (C.name === 'Pelican') {
        add(head, CS.ball(0.088, 0.03, 0.17, TRIM, 0, 0.128, 0.4)); add(head, CS.ball(0.078, 0.058, 0.145, { color: 0xffc866, rough: 0.6 }, 0, 0.098, 0.385));
      } else {
        add(head, CS.ball(0.058, 0.05, 0.075, TRIM, 0, 0.12, 0.335 + OVER));
        var tip = add(head, CS.cone(0.03, 0.075, TRIM, 0, 0.082, 0.388 + OVER, 10)); tip.rotation.x = Math.PI - 0.25;
      }
    } else if (C.face === 'frog') {
      onHead(BELLY, 0, 0, 0.055, 0.2, 0.06, 0.002);
      var wide = at(head, 0, 0.09, 0.006); [-1, 1].forEach(function (s) { var w = add(wide, CS.ball(0.052, 0.0085, 0.009, DARK, s * 0.046, 0.002, -0.004)); w.rotation.set(0, s * 0.24, s * 0.2); });
      [-1, 1].forEach(function (s) { add(at(head, s * 0.1, 0.15, 0), CS.ball(0.009, 0.009, 0.005, DARK, 0, 0, 0)); });
    } else if (C.face === 'gator') {
      var GY = C.eyes === 'top' ? 0 : -0.03;
      add(head, CS.ball(0.142, 0.07 + GY * 0.4, 0.17, FUR, 0, 0.115 + GY, 0.345)); add(head, CS.ball(0.125, 0.045, 0.15, BELLY, 0, 0.066 + GY, 0.33));
      [-1, 1].forEach(function (s) {
        add(head, CS.ball(0.028, 0.022, 0.024, FUR, s * 0.055, 0.17 + GY * 1.4, 0.455)); add(head, CS.ball(0.011, 0.011, 0.007, DARK, s * 0.056, 0.177 + GY * 1.4, 0.476));
        add(head, CS.cone(0.016, 0.04, WHITE, s * 0.075, 0.07 + GY, 0.457, 8)).rotation.x = Math.PI;
      });
    } else if (C.face === 'fang') {
      onHead(BELLY, 0, 0, 0.15, 0.27, 0.15, -0.0005); laugh(0.09, 1.15, FLUFF * 0.2);
      [-1, 1].forEach(function (s) { add(at(head, s * 0.1, 0.088, 0.012), CS.cone(0.012, 0.032, WHITE, 0, 0, 0, 8)).rotation.x = Math.PI; });
    } else if (C.face === 'carrot') { add(head, CS.cone(0.042, 0.2, TRIM, 0, 0.125, 0.39, 12)).rotation.x = Math.PI / 2; smile(0.05, 0.042); }
    else if (C.face === 'tusk') {
      [-1, 1].forEach(function (s) { add(head, CS.cone(0.024, 0.12, { color: 0xfff8e8, rough: 0.35 }, s * 0.05, 0.022, 0.325, 12)).rotation.x = Math.PI - 0.1; });
      add(head, CS.ball(0.125, 0.07, 0.062, BELLY, 0, 0.095, 0.302)); add(head, CS.ball(0.036, 0.025, 0.02, INK, 0, 0.142, 0.348)); cat(0.1, 0.364, 0.021);
      [-1, 1].forEach(function (s) { [0, 1, 2].forEach(function (k) { add(head, CS.ball(0.0055, 0.0055, 0.004, DARK, s * (0.055 + k * 0.016), 0.086 + (k % 2) * 0.016, 0.356 - k * 0.006)); }); });
    } else if (C.face === 'visor') {
      add(head, CS.box(0.52, 0.27, 0.05, { color: 0x1a2038, rough: 0.2, round: 0.024 }, 0, 0.2, 0.245));
      [-1, 1].forEach(function (s) {
        add(parts.eyes, CS.ball(0.05, 0.068, 0.012, glow(0x7dffe8), s * 0.125, 0.22, 0.272)); add(parts.eyes, CS.ball(0.018, 0.021, 0.006, glow(0xffffff), s * 0.125 - 0.016, 0.246, 0.283));
        add(head, CS.ball(0.034, 0.016, 0.006, glow(0xff8ab0), s * 0.2, 0.138, 0.27)); add(head, CS.cyl(0.055, 0.055, 0.05, { color: C.trim, rough: 0.4 }, s * 0.335, 0.2, 0)).rotation.z = Math.PI / 2;
      });
      add(head, CS.torus(0.034, 0.009, Math.PI, glow(0x7dffe8), 0, 0.142, 0.272)).rotation.z = Math.PI;
    }
    if (C.back === 'spikes') for (var hs = 0; hs < 20; hs++) {
      var hr = Math.floor(hs / 7), ha = Math.PI + (hs % 7 - 3) * 0.44, hy = 0.14 + hr * 0.12, hd = reach(HF, ha, 0, hy) + 0.01, hq = add(head, CS.cone(0.06, 0.17, hs % 2 ? TRIM : { color: CS.shade(trim, 26), rough: 0.7 }, Math.sin(ha) * hd, hy, Math.cos(ha) * hd, 7));
      hq.rotation.x = Math.cos(ha) * (1.3 - hr * 0.3); hq.rotation.z = -Math.sin(ha) * (1.3 - hr * 0.3);
    }

    /* ---- ears ---- */
    var INNER = { color: C.inner || mix(skin, 0xff9aa8, 0.6), rough: 0.9 };
    [-1, 1].forEach(function (s) {
      var e;
      if (C.ears === 'long') {
        // one stands, the other has flopped a little
        var lean = s < 0 ? 0.16 : -0.42;
        e = add(head, new THREE.Group()); e.position.set(s * 0.13, 0.4, -0.03); e.rotation.z = s < 0 ? lean : lean;
        add(e, CS.ball(0.082, 0.2, 0.048, FUR, 0, 0.16, 0)); add(e, CS.ball(0.046, 0.145, 0.022, INNER, 0, 0.155, 0.034)); top = 0.76;
      } else if (C.ears === 'round') {
        var k = C.small || 1;
        add(head, CS.ball(0.13 * k, 0.13 * k, 0.055, FUR, s * 0.245, 0.405, -0.02)); add(head, CS.ball(0.084 * k, 0.084 * k, 0.03, INNER, s * 0.247, 0.403, 0.017 + 0.008 / k)); top = Math.max(top, 0.55);
      } else if (C.ears === 'pointy') {
        e = add(head, new THREE.Group()); e.position.set(s * 0.215, 0.42, -0.01); e.rotation.z = -s * 0.42;
        add(e, CS.cone(0.12, 0.23, FUR, 0, 0.02, 0, 18)).scale.z = 0.55; add(e, CS.cone(0.072, 0.145, INNER, 0, 0.004, 0.044, 14)).scale.z = 0.4;
        if (C.tips) add(e, CS.ball(0.034, 0.05, 0.03, { color: C.tips, rough: 0.9 }, 0, 0.112, 0)); top = Math.max(top, 0.58);
      } else if (C.ears === 'big') {
        e = add(head, new THREE.Group()); e.position.set(s * 0.24, 0.35, -0.03); e.rotation.z = -s * 0.55;
        add(e, CS.ball(0.145, 0.22, 0.05, FUR, 0, 0.14, 0)); add(e, CS.ball(0.095, 0.16, 0.028, INNER, 0, 0.135, 0.032)); top = 0.66;
      } else if (C.ears === 'floppy') {
        e = add(head, new THREE.Group()); e.position.set(s * 0.285, 0.33, 0.0); e.rotation.z = s * 0.27;
        add(e, CS.ball(0.062, 0.16, 0.1, C.earfur ? { color: C.earfur, tex: tex, rough: 0.9 } : C.skin ? SKIN : FUR_D, s * 0.02, -0.1, 0));
      } else if (C.ears === 'tuft') { e = add(head, CS.cone(0.066, 0.18, FUR, s * 0.21, 0.455, 0.0, 14)); e.rotation.z = -s * 0.42; top = 0.58; }

      /* horns */
      var HORN = { color: 0xf0e2c0, rough: 0.5 };
      if (C.horns === 'goat') { e = add(head, CS.cone(0.05, 0.16, HORN, s * 0.13, 0.5, -0.02, 14)); e.rotation.set(-0.35, 0, -s * 0.25); top = 0.6; }
      else if (C.horns === 'ram') { e = add(head, CS.torus(0.105, 0.05, 4.9, TRIM, s * 0.335, 0.27, -0.02)); e.rotation.y = Math.PI / 2 * 0.8 * s; add(head, CS.torus(0.04, 0.035, 0, { color: CS.shade(trim, 22), rough: 0.7 }, s * 0.35, 0.27, -0.01)).rotation.y = Math.PI / 2 * 0.8 * s; }
      else if (C.horns === 'antler') { e = add(head, CS.cyl(0.02, 0.027, 0.2, TRIM, s * 0.14, 0.52, 0, 10)); e.rotation.z = -s * 0.35; e = add(head, CS.cyl(0.018, 0.022, 0.12, TRIM, s * 0.21, 0.55, 0, 10)); e.rotation.z = -s * 1.1; [[0.177, 0.615], [0.262, 0.577]].forEach(function (p) { add(head, CS.ball(0.022, 0.022, 0.022, TRIM, s * p[0], p[1], 0)); }); top = 0.66; }
      else if (C.horns === 'antenna') { e = add(head, CS.cyl(0.012, 0.014, 0.17, TRIM, s * 0.11, 0.52, 0, 8)); e.rotation.z = -s * 0.3; add(head, CS.ball(0.045, 0.045, 0.045, C.metal || C.eyes === 'three' ? glow(C.metal ? 0xff6a5a : 0xffe87a) : TRIM, s * 0.138, 0.62, 0)); top = 0.68; }
      else if (C.horns === 'knobs') add(head, CS.ball(0.042, 0.055, 0.042, HORN, s * 0.11, 0.465, 0.02));
      if (C.gills) [0, 1, 2].forEach(function (n) { e = add(head, CS.ball(0.075, 0.022, 0.022, TRIM, s * 0.385, 0.16 + n * 0.085, -0.03)); e.rotation.z = s * (n - 0.6) * 0.5; });
    });
    if (C.horns === 'unicorn') { var uh = add(head, CS.cone(0.05, 0.22, { color: 0xffdc7a, rough: 0.25, metal: 0.3 }, 0, 0.52, 0.12, 16)); uh.rotation.x = 0.35; top = 0.64; }
    if (C.mane) C.mane.forEach(function (h, k) { add(head, CS.ball(0.1, 0.1, 0.11, { color: h, tex: 'fluff', rough: 0.9 }, 0, 0.47 - k * 0.125, -0.13 - Math.sin(k * 0.95) * 0.16)); if (k < 2) add(head, CS.ball(0.075, 0.05, 0.06, { color: C.mane[k + 2], tex: 'fluff', rough: 0.9 }, k ? 0.09 : -0.08, 0.425, 0.16)).rotation.z = k ? -0.5 : 0.5; });
    if (C.crest) [0, 1, 2].forEach(function (k) { var cr = add(head, CS.ball(0.03, 0.12 - k * 0.02, 0.03, { color: C.crest, rough: 0.8 }, 0, 0.46 - k * 0.05, -0.14 - k * 0.05)); cr.rotation.x = -1.0 - k * 0.25; });
    if (C.quiff) [[-0.05, 0.4], [0, 0], [0.05, -0.4]].forEach(function (q) { var f = add(head, CS.ball(0.026, 0.075, 0.026, FUR, q[0], 0.5 - Math.abs(q[0]) * 0.4, 0.02)); f.rotation.z = q[1]; });

    /* ---- hats ---- */
    if (C.hat === 'wool') { var WL = { color: fur, tex: 'fluff', rough: 1 }; for (var hw = 0; hw < 9; hw++) { var hz = hw * 0.785; add(head, CS.ball(0.12, 0.1, 0.12, WL, hw < 8 ? Math.sin(hz) * 0.2 : 0, hw < 8 ? 0.39 + (hw % 2) * 0.025 : 0.47, hw < 8 ? Math.cos(hz) * 0.17 - 0.02 : -0.02)); } top = 0.58; }
    else if (C.hat === 'cap') { add(head, CS.shell(0.5, 0.32, 0.48, { color: trim, rough: 0.4 }, 0, Math.PI * 2, 0, Math.PI / 2)).position.y = 0.33; add(head, CS.cyl(0.49, 0.36, 0.05, { color: 0xf8ead8 }, 0, 0.315, 0, 24)); [[0, 0, 0.085], [0.5, 0.62, 0.07], [1.75, 0.6, 0.06], [3.0, 0.62, 0.075], [4.3, 0.6, 0.06], [5.5, 0.66, 0.075]].forEach(function (k) { var c = Math.sqrt(1 - k[1] * k[1]), d = add(head, CS.ball(k[2], 0.018, k[2], WHITE, Math.sin(k[0]) * k[1] * 0.5, 0.333 + c * 0.32, Math.cos(k[0]) * k[1] * 0.48)); d.rotation.order = 'YXZ'; d.rotation.set(Math.atan2(k[1] * 0.66, c), k[0], 0); }); top = 0.66; }
    else if (C.hat === 'bun') { add(head, CS.cyl(0.39, 0.39, 0.045, { color: 0x6fbf3a }, 0, 0.34, 0, 11)); add(head, CS.shell(0.385, 0.24, 0.37, { color: 0xffffff, tex: 'bun', rough: 0.45 }, 0, Math.PI * 2, 0, Math.PI / 2)).position.y = 0.36; top = 0.62; }
    else if (C.hat === 'frosting') { var IC = { color: C.icing || 0xff9ac8, rough: 0.42 }; [[0.32, 0.37], [0.245, 0.47], [0.155, 0.56]].forEach(function (f) { add(head, CS.ball(f[0] + 0.012, 0.088, f[0] + 0.012, IC, 0, f[1], 0)); }); add(head, CS.ball(0.065, 0.065, 0.065, { color: 0xe8203a, rough: 0.15 }, 0, 0.67, 0)); for (var fs = 0; fs < 14; fs++) { var fa = fs * 2.4, fr = fs % 2 ? 0.3 : 0.225; add(head, CS.ball(0.028, 0.0095, 0.0095, { color: [0xffffff, 0xffd04a, 0x7ad8ff][fs % 3] }, Math.sin(fa) * fr, fs % 2 ? 0.405 : 0.5, Math.cos(fa) * fr)).rotation.set(0, fa, 0.5); } top = 0.75; }
    else if (C.hat === 'flame') { var FY = C.shape === 'drop' ? 0.1 : 0; [[0, 0.5, 0.12, 0.2, 0xff8a1e], [-0.115, 0.455, 0.075, 0.13, 0xff6a14], [0.115, 0.455, 0.075, 0.13, 0xff6a14], [0, 0.475, 0.075, 0.13, 0xffd84a]].forEach(function (f, k) { add(head, CS.ball(f[2], f[2], f[2] * 0.8, glow(f[4]), f[0], f[1] + FY, k === 3 ? 0.05 : -0.02)); add(head, CS.cone(f[2] * 0.93, f[3] * 1.25, glow(f[4]), f[0] * 1.15, f[1] + FY + f[3] * 0.62, k === 3 ? 0.05 : -0.02, 16)).rotation.z = -f[0] * 1.5; }); top = 0.74 + FY; }
    else if (C.hat === 'leaf') { add(head, CS.cyl(0.02, 0.026, 0.1, { color: 0x5a8a32, rough: 0.7 }, 0, C.shape === 'drop' ? 0.63 : 0.5, 0, 10)); [-1, 1].forEach(function (s) { var lf = add(head, CS.ball(0.058, 0.13, 0.024, { color: s < 0 ? 0x74b440 : 0x62a236, rough: 0.6 }, s * 0.085, C.shape === 'drop' ? 0.72 : 0.6, 0)); lf.rotation.z = -s * 0.75; }); top = C.shape === 'drop' ? 0.8 : 0.7; }
    else if (C.hat === 'helmet') { add(head, CS.ball(0.5, 0.45, 0.47, { color: 0xd4f0ff, rough: 0.05, opacity: 0.2 }, 0, 0.23, 0)); add(head, CS.torus(0.235, 0.045, 0, TRIM, 0, -0.08, 0)).rotation.x = Math.PI / 2; add(head, CS.ball(0.035, 0.09, 0.012, { color: 0xffffff, basic: true, opacity: 0.7 }, -0.27, 0.42, 0.32)).rotation.set(-0.35, -0.6, -0.7); top = 0.68; }
    else if (C.hat === 'miner') { var HAT = { color: 0xf6c02a, rough: 0.35 }; add(head, CS.shell(0.345, 0.21, 0.32, HAT, 0, Math.PI * 2, 0, Math.PI / 2)).position.y = 0.36; add(head, CS.ball(0.38, 0.022, 0.37, HAT, 0, 0.362, 0.015)); add(head, CS.ball(0.035, 0.1, 0.3, { color: 0xd89a1a, rough: 0.4 }, 0, 0.48, -0.01)); add(head, CS.cyl(0.062, 0.062, 0.05, { color: 0x4a4450, rough: 0.4 }, 0, 0.44, 0.29)).rotation.x = Math.PI / 2; add(head, CS.ball(0.05, 0.05, 0.02, glow(0xfff6c0), 0, 0.44, 0.316)); top = 0.6; }
    else if (C.hat === 'top') { var TH = add(head, new THREE.Group()); TH.position.set(0.05, 0.43, 0); TH.rotation.z = -0.14; add(TH, CS.cyl(0.17, 0.18, 0.2, { color: 0x3a3450, rough: 0.6 }, 0, 0.11, 0, 24)); add(TH, CS.cyl(0.27, 0.27, 0.03, { color: 0x3a3450, rough: 0.6 }, 0, 0.01, 0, 26)); add(TH, CS.cyl(0.184, 0.184, 0.05, { color: 0xd8404a }, 0, 0.05, 0, 24)); top = 0.66; }
    else if (C.hat === 'cloud') { [[0, 0.47, 0.2], [0.2, 0.41, 0.14], [-0.2, 0.41, 0.15], [0.07, 0.55, 0.14], [0, 0.41, 0.17]].forEach(function (b, k) { add(head, CS.ball(b[2], b[2] * 0.78, b[2], { color: 0xe6e8fc, rough: 1 }, b[0], b[1], k === 4 ? 0.13 : -0.02)); }); top = 0.66; }
    else if (C.hat === 'star') { for (var st = 0; st < 5; st++) { var ta = st * 1.2566, pt = add(head, CS.cone(0.16, 0.24, FUR, Math.sin(ta) * 0.37, 0.19 + Math.cos(ta) * 0.34, -0.03, 18)); pt.rotation.z = -ta; pt.scale.set(st === 2 || st === 3 ? 0.8 : 1, st === 2 || st === 3 ? 0.75 : 1, 0.62); } top = 0.64; }
    if (C.fez) { var fz = add(head, new THREE.Group()); fz.position.set(0.06, 0.455, 0.02); fz.rotation.z = -0.2; add(fz, CS.cyl(0.095, 0.125, 0.14, { color: C.fez, rough: 0.8 }, 0, 0.055, 0, 20)); add(fz, CS.cyl(0.126, 0.128, 0.022, { color: 0xf2c14e, rough: 0.5 }, 0, 0.0, 0, 20)); add(fz, CS.ball(0.03, 0.012, 0.03, { color: 0xf2c14e }, 0, 0.127, 0)); top = 0.62; }
    if (C.halo) { add(head, CS.torus(0.16, 0.024, 0, glow(0xffe68a), 0, 0.66, -0.02)).rotation.x = Math.PI / 2 - 0.25; top = 0.7; }
    if (C.iced) for (var ic = -6; ic <= 6; ic++) { var iy = 0.34, iw = ic * 0.17, iz = reach(HF, iw, 0, iy); add(head, CS.ball(0.036, 0.013, 0.013, WHITE, Math.sin(iw + 0.085) * iz, iy, Math.cos(iw + 0.085) * iz)).rotation.set(0, iw + 0.085, ic % 2 ? -0.62 : 0.62); }
    if (C.moon) onHead(glow(0xffe87a), 0, 0, 0.345, 0.055, 0.055, 0.004, 'star');

    /* ---- and one small pretty thing, over the ear ---- */
    if (C.flower || C.bow) {
      var py = C.wearY || 0.375, pa = 0.72, pin = at(head, C.wear || pa, py, 0.012);
      if (C.flower) {
        for (var fp = 0; fp < 5; fp++) add(pin, CS.ball(0.036, 0.036, 0.016, { color: C.flower, rough: 0.7 }, Math.sin(fp * 1.2566) * 0.042, Math.cos(fp * 1.2566) * 0.042, 0.012));
        add(pin, CS.ball(0.027, 0.027, 0.02, { color: C.flower === 0xffd84a ? 0xf08a3a : 0xffd84a, rough: 0.6 }, 0, 0, 0.024));
      } else {
        var BOW = { color: C.bow, rough: 0.55 };
        [-1, 1].forEach(function (s) { var lp = add(pin, CS.cone(0.056, 0.095, BOW, s * 0.056, 0, 0.018, 16)); lp.rotation.z = s * Math.PI / 2; lp.scale.z = 0.55; });
        add(pin, CS.ball(0.026, 0.03, 0.026, { color: CS.shade(C.bow, -24), rough: 0.55 }, 0, 0, 0.026));
      }
    }

    // impatience mark, floating clear of whatever this one has on its head
    parts.mark = add(g, new THREE.Group());
    parts.mark.position.set(0, HIP + NECK + top * HEAD + 0.26, 0);
    parts.mark.visible = false;
    add(parts.mark, CS.ball(0.07, 0.15, 0.07, glow(0xff3b2e), 0, 0.16, 0));
    add(parts.mark, CS.ball(0.06, 0.06, 0.06, glow(0xff3b2e), 0, -0.06, 0));
    CS.noMirror(parts.mark);

    /* Eyes, bows and ears were each set down on a pivot of their own, but only
       the limbs, the tail and the head ever move. Hand every piece to whichever
       of those it rides on, so that bake() can draw like with like together. */
    g.updateMatrixWorld(true);
    var movers = [parts.legL, parts.legR, body, parts.armL, parts.armR, tail, head, parts.eyes, parts.mark], pieces = [];
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = o.receiveShadow = true; pieces.push(o); } });
    pieces.forEach(function (o) {
      var p = o.parent;
      while (movers.indexOf(p) < 0) p = p.parent;
      if (p === parts.eyes || o.userData.flat) o.castShadow = false;     // too thin to throw a shadow
      if (p !== o.parent) p.attach(o);
    });

    // a touch of variety, so two bunnies in one queue are not twins
    g.scale.setScalar(0.94 + ((seed || 0) % 7) * 0.02);
    CS.bake(g);                 // same look, a fraction of the draw calls
    return { group: g, parts: parts, species: C };
  };
})(window.CS);
