/* The Twelve Isles: the campaign.

   Biscuit's kitchen travels from island to island on the trail of Princess
   Chicken Sandy. There are twelve worlds, always in this order, and each is five
   spots on the map: four shifts and a boss. Levels are numbered 1..60
   straight through -- 1-5 is the farm, 56-60 the galaxy -- and everything
   else in the game (the save, the map, the HUD) talks in those numbers.

   A world owns:
     look     the colours of its ground, light, sky and kitchen (scenery.js
              has the trees and landmarks that go with it)
     folk     who queues up there (see folk.js)
     perk     the one way the island bends the kitchen
     levels   the names of its four shifts
     boss     who has to be fed before the way on opens
     arrive / clue   its two scenes of the story (see story.js)

   How hard a shift is comes from the level number, not from here: the first
   nine shifts are the learning days in config.js, one new idea each, and
   after that a single smooth curve runs all the way to the galaxy.        */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var PRINCESS = CS.PRINCESS = 'Princess Chicken Sandy';
  CS.CHEF = 'Biscuit';
  CS.SPOTS = 5;                // four shifts and a boss

  var TOPS = ['lettuce', 'tomato', 'pickle'];
  var SAUCES = ['mayo', 'bbq', 'hot'];
  var CUPS = ['bbq', 'hot', 'ketchup'];

  CS.WORLDS = [
    /* ------------------------------------------------------------ 1 */
    {
      id: 'farm', name: 'Buttercup Farm', kind: 'Classic farm', css: '#8fbf5a',
      tag: 'Grassland, picket fences and jam on the windowsill. Home.',
      look: { ground: 0xd8e0c0, path: 0xc9ae84, sea: 0x5fa8c8, seaGlow: 0,
        sky: 0xfff0d0, key: 0xffe0b0, clear: 0x9fd0e8, tint: 0.35,
        wood: 0xfff4e2, top: 0xfffaf0, accent: 0xc8503e, cream: 0xfaf0dc, floor: 0xfff6e6,
        stones: [0xd9c9ae, 0xcdbb9e, 0xe2d4ba, 0xc7b498, 0xd4c2a2], mortar: 0x8a765e, plinth: 0xa88d6c, coping: 0xefe4cf },
      folk: ['Bunny', 'Lamb', 'Piglet', 'Duckling', 'Field Mouse', 'Barn Cat', 'Farm Pup', 'Calf'],
      levels: ['First Batch', 'Hay Day', 'Golden Fields', 'The Vegetable Patch'],
      boss: {
        id: 'herd', look: 'herd', css: '#e8b04a', pron: 'them', solo: false,
        name: 'The Henhouse Herd', title: 'Big Bertha and her hungry flock',
        story: [
          'Every hen on Buttercup Farm saw the light in the sky the night ' + PRINCESS + ' was taken, and not one of them will talk on an empty stomach.',
          'Big Bertha has marched the whole henhouse up to your window. They have formed a line. It is not a patient line.'
        ],
        quirk: { name: 'Many Beaks', text: 'A whole flock to feed, but simple tastes: sandwiches, a little lettuce and plenty of fries.' },
        seconds: 190, courses: 6, atOnce: 2, limit: [118, 104],
        friesChance: 0.6, cupChance: 0, twoCupChance: 0, maxTop: 1, maxSauce: 0, tops: ['lettuce'], sauces: [], cups: [],
        bounty: 60, xp: 110,
        roars: ['BUK-BUK-BUKAWK!', 'THE FLOCK IS WAITING!', 'PECK! PECK! PECK!'],
        cheers: ['Buk buk. Nice.', 'Pass it down the line!', 'Bertha approves.'],
        trophy: { id: 'trophy-herd', name: 'The Golden Egg', blurb: 'Customers wait 5% longer: the hens put in a word.', mod: { patience: 1.05 } }
      },
      arrive: [['chef', 'The grass is still warm where she stood. I will open the kitchen right here, and I will find her.']],
      clue: [['Big Bertha', 'A ship made of starlight, dear. It took her up and away over the isles. She was brave about it. She dropped THIS.'],
        ['chef', 'A golden feather... it still smells of fresh bread. Hold on, Princess! I am coming, and I am bringing lunch!']]
    },
    /* ------------------------------------------------------------ 2 */
    {
      id: 'candy', name: 'Candy Land', kind: 'Sugar and sprinkles', css: '#ff8fc0',
      tag: 'Lollipop woods, frosting hills and a river of strawberry milk.',
      look: { ground: 0xffc4de, path: 0xfff0d8, sea: 0xff9cc8, seaGlow: 0,
        sky: 0xffd8ec, key: 0xffe4f0, clear: 0xffc0e0, tint: 0.4,
        wood: 0xffc8dc, top: 0xfff4fa, accent: 0xe84a8a, cream: 0xfff6fb, floor: 0xffe2f0,
        stones: [0xffb8d8, 0xffd0a8, 0xfff0b8, 0xc8f0d0, 0xc0e0ff, 0xe0c8ff], mortar: 0xc87a9c, plinth: 0xa85a7c, coping: 0xffffff },
      folk: ['Gumdrop', 'Gingerbread', 'Marshmallow', 'Jellybean', 'Cupcake', 'Bunny', 'Field Mouse'],
      perk: { text: 'Everyone here has a sweet tooth and a generous heart: tips are 10% bigger.', tips: 1.1 },
      levels: ['Lollipop Lane', 'Gumdrop Grove', 'Frosting Falls', 'Sprinkle Street'],
      boss: {
        id: 'candy', look: 'candy', css: '#ff6aa8', pron: 'him',
        name: 'King Gobstopper', title: 'The Sugar Sovereign',
        story: [
          'King Gobstopper has eaten nothing but sweets for ninety-nine years. His crown is toffee, his arms are candy canes and his tummy aches something terrible.',
          'He heard there is a chef who makes food that is SAVOURY. He does not know what that means, but he wants all of it.'
        ],
        quirk: { name: 'Sticky Fingers', text: 'Now and then he splats one of your stations with caramel. It is stuck fast for a few seconds.' },
        seconds: 200, courses: 7, atOnce: 3, limit: [108, 94],
        friesChance: 0.5, cupChance: 0.3, twoCupChance: 0, maxTop: 2, maxSauce: 1, tops: TOPS, sauces: ['mayo', 'bbq'], cups: ['ketchup'],
        glare: { every: 24, dur: 4, beam: 0xffb03a, block: 0xd88a2a, verb: 'SPLATTED THE', tail: 'WITH CARAMEL!' },
        bounty: 90, xp: 140,
        roars: ['MORE! NOT SWEET! MORE!', 'MY TUMMY!', 'ROYAL TANTRUM!'],
        cheers: ['What IS this? It is WONDERFUL!', 'So... salty!', 'Crunchy AND kind.'],
        trophy: { id: 'trophy-candy', name: 'The Everlasting Lolly', blurb: 'Tips are 5% bigger.', mod: { tips: 1.05 } }
      },
      arrive: [['chef', 'It is all made of sugar! She would love it here. I bet she would share her ice lolly with me. *sigh*']],
      clue: [['King Gobstopper', 'The pretty round one? She flew over in a silver ship. She threw me a feather and told me to eat a vegetable.'],
        ['chef', 'That is so like her. So caring. So wise. So... round.']]
    },
    /* ------------------------------------------------------------ 3 */
    {
      id: 'beach', name: 'Sunny Shell Beach', kind: 'By the sea', css: '#4ac0d8',
      tag: 'Warm sand, palm shade and the fryers humming along with the surf.',
      look: { ground: 0xffe8b8, path: 0xc79a64, sea: 0x2fb0c8, seaGlow: 0,
        sky: 0xd8f4ff, key: 0xfff0c8, clear: 0x8fe0f0, tint: 0.35,
        wood: 0xf6e6c8, top: 0xf4ffff, accent: 0x2a9ab8, cream: 0xffffff, floor: 0xe6fbff,
        stones: [0xf0dcb0, 0xe6d0a0, 0xf8e8c4, 0xd8ece8, 0xf4c8b0], mortar: 0xb09a70, plinth: 0x8a7a5c, coping: 0xfffbf0 },
      folk: ['Crab', 'Otter', 'Turtle', 'Seal Pup', 'Duckling', 'Pelican', 'Calf'],
      perk: { text: 'Nobody hurries at the seaside: customers wait 10% longer.', patience: 1.1 },
      levels: ['Low Tide Lunch', 'Boardwalk Bites', 'Palm Shade', 'High Tide Rush'],
      boss: {
        id: 'starfish', look: 'starfish', css: '#ff8a4a', pron: 'her',
        name: 'Stella Maris', title: 'The Five-Armed Starfish Diva',
        story: [
          'Stella Maris was the star of the Coral Opera until the cook swam off with the conductor. She has not eaten, or sung, since.',
          'She has five arms, and she expects something in each of them.'
        ],
        quirk: { name: 'Five Arms', text: 'Four courses on the rail at once, but she is gracious about waiting. She adores a dip.' },
        seconds: 205, courses: 9, atOnce: 4, limit: [116, 98],
        friesChance: 0.55, cupChance: 0.6, twoCupChance: 0.1, maxTop: 2, maxSauce: 1, tops: TOPS, sauces: SAUCES, cups: CUPS,
        bounty: 120, xp: 180,
        roars: ['I AM THE STAR!', 'ENCORE! WHERE IS MY ENCORE?', 'THIS ARM IS EMPTY!'],
        cheers: ['Bravissima!', 'A standing ovation. All five.', 'I could SING!'],
        trophy: { id: 'trophy-starfish', name: 'The Singing Shell', blurb: 'Food sits 8% longer before it burns.', mod: { fryGrace: 1.08 } }
      },
      arrive: [['chef', 'I used to dream of walking her along a beach like this. Wing in wing. I would carry the sandwiches.']],
      clue: [['Stella Maris', 'Such a voice, your princess! She sang as they carried her inland, over the swamp. She sang about a chef, darling.'],
        ['chef', 'About... a chef? A-about... *swoons into the sand*']]
    },
    /* ------------------------------------------------------------ 4 */
    {
      id: 'swamp', name: 'Swampy Valley', kind: 'Bog and bullrush', css: '#7a9a4a',
      tag: 'Mist on the water, frogs on the fiddle, something large in the reeds.',
      look: { ground: 0x9aa86a, path: 0x8a6e48, sea: 0x4a6a3a, seaGlow: 0,
        sky: 0xd0e0a8, key: 0xe0e0a0, clear: 0x6a8a5c, tint: 0.5,
        wood: 0xd8d0a8, top: 0xe8ecd0, accent: 0x5a7a34, cream: 0xe6e2c0, floor: 0xd6e2bc,
        stones: [0x8a9270, 0x7c8664, 0x98a07c, 0x84785a, 0x6e7a58], mortar: 0x3e4630, plinth: 0x4e5638, coping: 0xa8b088 },
      folk: ['Frog', 'Newt', 'Mudling', 'Turtle', 'Heron', 'Gator Kid', 'Field Mouse'],
      perk: { text: 'It is too damp for anything to burn in a hurry: food sits 15% longer in the pan.', fryGrace: 1.15 },
      levels: ['Lily Pad Landing', 'Bullrush Bend', 'Firefly Hollow', 'The Deep Bog'],
      boss: {
        id: 'swamp', look: 'swamp', css: '#8ab04a', pron: 'him',
        name: 'Old Mirebelly', title: 'The Big Frog of the Bog',
        story: [
          'Old Mirebelly is the biggest frog in the valley, and nine tenths of him is tummy. He has been sitting on the only road out of the valley since before there was a road.',
          'He will move when he is full. Nobody has ever found out when that is.'
        ],
        quirk: { name: 'Mudslinger', text: 'He flings mud when he is excited, and buries a station for a few seconds. Big, saucy plates.' },
        seconds: 210, courses: 9, atOnce: 3, limit: [100, 86],
        friesChance: 0.6, cupChance: 0.35, twoCupChance: 0.1, maxTop: 2, maxSauce: 2, tops: TOPS, sauces: SAUCES, cups: CUPS, force: 'bbq',
        glare: { every: 20, dur: 5, beam: 0x6a4a22, block: 0x5a4022, verb: 'BURIED THE', tail: 'IN MUD!' },
        bounty: 150, xp: 210,
        roars: ['GLORRRP!', 'BELLY STILL EMPTY!', 'BLUB! BLUB! BLUB!'],
        cheers: ['Glorp. Good.', 'Squelchy AND crispy.', 'Mmmud-licious.'],
        trophy: { id: 'trophy-swamp', name: 'The Lucky Lily', blurb: 'Customers wait 5% longer.', mod: { patience: 1.05 } }
      },
      arrive: [['chef', 'Mud up to my apron strings. It is worth it. One look from her and I would fry a thousand drumsticks in a swamp.']],
      clue: [['Old Mirebelly', 'Pretty bird went to the old wood. Left feather. Said "a true chef never gives up." Then she waved. At Mirebelly!'],
        ['chef', 'She WAVED at you? ...I am not jealous. I am HEROIC. Onward!']]
    },
    /* ------------------------------------------------------------ 5 */
    {
      id: 'forest', name: 'Moonmoss Forest', kind: 'Mystical forest', css: '#6a7ad8',
      tag: 'Trees that whisper, mushrooms that glow, paths that change their minds.',
      look: { ground: 0x6a9a7a, path: 0x8a7a9a, sea: 0x2a4a5a, seaGlow: 0,
        sky: 0xa8b8f0, key: 0xc8c8ff, clear: 0x34406c, tint: 0.5,
        wood: 0xd8d4e8, top: 0xe8f4f0, accent: 0x5a4aa8, cream: 0xe6e4f6, floor: 0xd8e6e8,
        stones: [0x7a8a94, 0x6c7e86, 0x8a96a0, 0x6a8a78, 0x84789a], mortar: 0x323e48, plinth: 0x44525a, coping: 0xa8bcb8 },
      folk: ['Fox', 'Owl', 'Hedgehog', 'Toadstool', 'Fawn', 'Squirrel', 'Moth'],
      perk: { text: 'Moonmoss makes your feathers light: you fall more gently.', gravity: 0.85 },
      levels: ['Whispering Path', 'Glowcap Ring', 'The Owl\'s Table', 'Moonlit Clearing'],
      boss: {
        id: 'rooster', look: 'rooster', css: '#7dff6a', pron: 'him',
        name: 'Count Cockatrix', title: 'The Shadow Rooster',
        story: [
          'Every family has one. Biscuit\'s is Uncle Cockatrix, who left the farm young, learnt a little dark magic in the wood, and turned a whole bakery to stone with one look because the croissants were dry.',
          'He thinks chasing a princess is foolish. He also thinks chefs never cook for their uncles. He would like to be wrong about one of those.'
        ],
        quirk: { name: 'Stone Glare', text: 'Every so often his glare turns one of your stations to stone for a few seconds.' },
        seconds: 215, courses: 10, atOnce: 3, limit: [96, 82],
        friesChance: 0.55, cupChance: 0.5, twoCupChance: 0.2, maxTop: 3, maxSauce: 2, tops: TOPS, sauces: SAUCES, cups: CUPS,
        glare: { every: 18, dur: 5 },
        bounty: 180, xp: 250,
        roars: ['DRY! LIKE THE CROISSANTS!', 'YOU CALL THIS COOKING?', 'LOOK AT ME WHEN I GLARE AT YOU!'],
        cheers: ['Hm. Not dry.', 'The old family recipe...', 'Perhaps you ARE the best.'],
        trophy: { id: 'trophy-rooster', name: 'The Golden Comb', blurb: 'Customers wait 10% longer and food sits 10% longer before it burns.', mod: { patience: 1.10, fryGrace: 1.10 } }
      },
      arrive: [['chef', 'The trees keep whispering her name. Or that is me. It might be me.']],
      clue: [['Count Cockatrix', 'The star-ship went to ground at the old mine stair. There is a city down there. Go. And... call your uncle more often.'],
        ['chef', 'I will save her a seat at the family table. Next to me. If she likes. No pressure. *blushes*']]
    },
    /* ------------------------------------------------------------ 6 */
    {
      id: 'city', name: 'Chicken Sandwich City', kind: 'Underground city', css: '#f0a03a',
      tag: 'A whole town under the ground, neon to the ceiling, built on lunch.',
      look: { ground: 0x6a6270, path: 0x8c8894, sea: 0x241c2c, seaGlow: 0,
        sky: 0xffc890, key: 0xffc080, clear: 0x1c1424, tint: 0.5, cave: true,
        wood: 0xf0d8b4, top: 0xfff0d8, accent: 0xd8542a, cream: 0xffe8b0, floor: 0xfff0dc,
        stones: [0xb0604a, 0xa25440, 0xbc6e54, 0x984c3a, 0xc07a5c], mortar: 0x4a3634, plinth: 0x5c4a48, coping: 0xd8c0a4 },
      folk: ['Mole', 'Field Mouse', 'Raccoon', 'Bat', 'Bunfolk', 'Barn Cat', 'Pigeon'],
      perk: { text: 'City folk pay for speed: tips are 15% bigger, but they wait 5% less.', tips: 1.15, patience: 0.95 },
      levels: ['Lower Bun Street', 'Pickle Plaza', 'The Lunch Line', 'Neon Night Market'],
      boss: {
        id: 'mayor', look: 'mayor', css: '#f0b03a', pron: 'him',
        name: 'Mayor Clubb', title: 'The Triple-Decker Himself',
        story: [
          'Mayor Clubb was elected because he is a sandwich, and it is that sort of town. Three buns tall, top hat, monocle, never once been hungry.',
          'Then he met a princess with golden feathers, who asked him a simple question: "But what do YOU like to eat?" He has been starving ever since.'
        ],
        quirk: { name: 'Fully Loaded', text: 'A sandwich of standing wants sandwiches of standing: piled with toppings and sauce, four at once.' },
        seconds: 215, courses: 11, atOnce: 4, limit: [98, 84],
        friesChance: 0.4, cupChance: 0.35, twoCupChance: 0.15, maxTop: 3, maxSauce: 3, tops: TOPS, sauces: SAUCES, cups: CUPS,
        bounty: 220, xp: 290,
        roars: ['ORDER! ORDER! I MEAN MY ORDER!', 'THIS IS A CIVIC EMERGENCY!', 'I DEMAND A RECOUNT!'],
        cheers: ['Is this... what I taste like?', 'You have my vote.', 'Give this chef the key to the city!'],
        trophy: { id: 'trophy-mayor', name: 'The Key to the City', blurb: 'One more customer in the queue: the whole town eats here.', mod: { orders: 1 } }
      },
      arrive: [['chef', 'A whole city built on sandwiches! If I can be the best chef HERE, I can be the best chef anywhere. For her.']],
      clue: [['Mayor Clubb', 'She left by the desert tunnel. Magnificent bird. Posture like a wedding cake. She said you would come.'],
        ['chef', 'She said... I would come? Then I had better not be LATE!']]
    },
    /* ------------------------------------------------------------ 7 */
    {
      id: 'desert', name: 'The Drowsy Dunes', kind: 'Sandy desert', css: '#e8b050',
      tag: 'Golden dunes, cool oases, and a sphinx who has skipped lunch since the pyramids.',
      look: { ground: 0xffd08a, path: 0xe8c890, sea: 0xf0b868, seaGlow: 0,
        sky: 0xffe8c0, key: 0xffd890, clear: 0xffc888, tint: 0.45,
        wood: 0xf6d8a8, top: 0xfff2d4, accent: 0x2a8a8a, cream: 0xfff0cc, floor: 0xffeccc,
        stones: [0xe8c088, 0xdcb078, 0xf0cc98, 0xd4a468, 0xe4b880], mortar: 0x9a7440, plinth: 0xb48a50, coping: 0xfae0b0 },
      folk: ['Fennec', 'Camel', 'Lizard', 'Scarab', 'Tortoise', 'Vulture', 'Jerboa'],
      perk: { text: 'The sun helps the fryers along: food cooks 8% faster, and burns 10% sooner.', fryCook: 0.92, fryGrace: 0.9 },
      levels: ['Oasis Opening', 'Caravan Stop', 'Mirage Meals', 'High Noon'],
      boss: {
        id: 'sphinx', look: 'sphinx', css: '#f0c040', pron: 'her',
        name: 'Queen Nefertitbit', title: 'The Riddling Sphinx',
        story: [
          'She has asked every traveller the same riddle for four thousand years: "What is golden, crisp, and never, ever brought to me?"',
          'The answer is fried chicken. Nobody has ever got it right, because nobody has ever noticed that she looks hungry.'
        ],
        quirk: { name: 'Riddles', text: 'Her orders are long and exact, and she has all the time in the world. Every detail counts.' },
        seconds: 220, courses: 11, atOnce: 3, limit: [112, 96],
        friesChance: 0.6, cupChance: 0.75, twoCupChance: 0.45, maxTop: 3, maxSauce: 2, tops: TOPS, sauces: SAUCES, cups: CUPS,
        bounty: 260, xp: 330,
        roars: ['WRONG ANSWER!', 'FOUR! THOUSAND! YEARS!', 'THE SANDS ARE IMPATIENT!'],
        cheers: ['Golden. Crisp. Correct.', 'You have answered well.', 'The riddle is... seconds?'],
        trophy: { id: 'trophy-sphinx', name: 'The Sun Hourglass', blurb: 'Food sits 10% longer before it burns.', mod: { fryGrace: 1.10 } }
      },
      arrive: [['chef', 'It is so hot I can smell myself cooking. Must not think about that. Think about HER. ...Now I am even warmer.']],
      clue: [['Queen Nefertitbit', 'She solved my riddle, then asked me one: "What grows larger the more of it you give away?" I have been thinking ever since.'],
        ['chef', 'Love. It is love. ...Or portions. With her, it could be portions!']]
    },
    /* ------------------------------------------------------------ 8 */
    {
      id: 'ice', name: 'Frostbite Isle', kind: 'Ice land', css: '#8ad8f0',
      tag: 'Snowdrifts, northern lights and breath you can see. Keep the fryers lit.',
      look: { ground: 0xeef6ff, path: 0xb8d8ec, sea: 0x6ab8dc, seaGlow: 0,
        sky: 0xd0e8ff, key: 0xe0f0ff, clear: 0xa8d4f0, tint: 0.5,
        wood: 0xdceaf6, top: 0xf6fcff, accent: 0x3a7ac8, cream: 0xffffff, floor: 0xe0f2ff,
        stones: [0xc4e0f2, 0xb4d4ea, 0xd6ecf8, 0xa8cce4, 0xcce4f4], mortar: 0x6a94b4, plinth: 0x84acc8, coping: 0xffffff },
      folk: ['Penguin', 'Seal Pup', 'Polar Cub', 'Yeti', 'Snowfolk', 'Arctic Fox', 'Walrus'],
      perk: { text: 'Everything is colder: food takes 8% longer to cook and 20% longer to burn.', fryCook: 1.08, fryGrace: 1.2 },
      levels: ['First Snow', 'Icicle Inn', 'Penguin Parade', 'Northern Lights'],
      boss: {
        id: 'cone', look: 'cone', css: '#a8e0ff', pron: 'him',
        name: 'Sir Scoops-a-Lot', title: 'The Ice Cream Cone Knight',
        story: [
          'Three scoops, one cherry, sworn defender of the frozen north. Sir Scoops-a-Lot has guarded the ice bridge alone for a hundred winters.',
          'Nobody ever offers him a hot meal, in case he melts. He would like to take that risk.'
        ],
        quirk: { name: 'Brain Freeze', text: 'His chill freezes a station solid now and then, and slows your fryers by 15%. He wants it HOT.' },
        seconds: 225, courses: 12, atOnce: 3, limit: [100, 86],
        friesChance: 0.65, cupChance: 0.5, twoCupChance: 0.25, maxTop: 2, maxSauce: 3, tops: TOPS, sauces: SAUCES, cups: CUPS, force: 'hot',
        mods: { fryCook: 1.07 },
        glare: { every: 17, dur: 5, beam: 0x9fe8ff, block: 0xb8e8ff, verb: 'FROZE THE', tail: 'SOLID!' },
        bounty: 300, xp: 380,
        roars: ['BRRRRAAAIN FREEZE!', 'HAVE AT THEE! AND AT LUNCH!', 'I AM GETTING SOFT!'],
        cheers: ['So WARM!', 'A drip of joy. Or of me.', 'By my cherry, that is good.'],
        trophy: { id: 'trophy-cone', name: 'The Never-Melt Cherry', blurb: 'Customers wait 6% longer.', mod: { patience: 1.06 } }
      },
      arrive: [['chef', 'My beak has frozen shut mid-sigh. I hope she is somewhere warm. I hope she has a blanket. I could BE a blanket.']],
      clue: [['Sir Scoops-a-Lot', 'A lady most fair and most splendidly plump! She crossed my bridge toward the thunder, head held high.'],
        ['chef', 'Most fair and most splendid. Yes. Sir, you are a knight of taste. To the mountain!']]
    },
    /* ------------------------------------------------------------ 9 */
    {
      id: 'thunder', name: 'Thunder Mountain', kind: 'Storm and stone', css: '#8a7ae8',
      tag: 'The storm never stops. Neither do the orders.',
      look: { ground: 0x7a8494, path: 0xa49c90, sea: 0x3a4258, seaGlow: 0,
        sky: 0xb8b8f0, key: 0xd0d0ff, clear: 0x40405e, tint: 0.5, storm: true,
        wood: 0xdcd4e0, top: 0xf0eef8, accent: 0x5a48c0, cream: 0xffe87a, floor: 0xe0e0f0,
        stones: [0x7c7c90, 0x6e7086, 0x8a8a9e, 0x66687c, 0x7e7488], mortar: 0x2e2e40, plinth: 0x42425a, coping: 0xb0b0c8 },
      folk: ['Goat Kid', 'Storm Puff', 'Eaglet', 'Pika', 'Ram', 'Boulderling', 'Bat'],
      perk: { text: 'The air crackles: your dash recharges a third faster.', dash: 0.67 },
      levels: ['Foothill Fry-up', 'Rumble Ridge', 'Cloudburst Café', 'The Last Ledge'],
      boss: {
        id: 'goat', look: 'goat', css: '#ffe04a', pron: 'him',
        name: 'Billy Voltage', title: 'The Electric Goat',
        story: [
          'Struck by lightning eleven times and enjoyed all of them. Billy Voltage eats tin cans, fence posts and storm clouds, and he is bored of all three.',
          'He will let you over the summit if you can feed him something with more of a spark.'
        ],
        quirk: { name: 'Overcharged', text: 'Courses come thick and fast: four at once with short fuses. The static heats your fryers: 15% faster to cook, 20% sooner to burn.' },
        seconds: 220, courses: 13, atOnce: 4, limit: [86, 74],
        friesChance: 0.6, cupChance: 0.4, twoCupChance: 0.2, maxTop: 2, maxSauce: 2, tops: TOPS, sauces: SAUCES, cups: CUPS,
        mods: { fryCook: 0.85, fryGrace: 0.8 },
        bounty: 350, xp: 430,
        roars: ['BAAA-ZZZZAP!', 'MORE POWER!', 'SHOCKING SERVICE!'],
        cheers: ['What a JOLT!', 'Baaa-rilliant.', 'Better than a fence post.'],
        trophy: { id: 'trophy-goat', name: 'Lightning in a Bottle', blurb: 'Fryers cook 5% faster.', mod: { fryCook: 0.95 } }
      },
      arrive: [['chef', 'Thunder all around, feathers on end, and my heart is STILL louder. That is how you know it is real.']],
      clue: [['Billy Voltage', 'Zzzt! Saw her ship dive into the volcano isle. She was shouting something. Sounded like "Biscuit". Or "breakfast".'],
        ['chef', 'Either one. EITHER ONE is the most beautiful thing anyone has ever shouted.']]
    },
    /* ----------------------------------------------------------- 10 */
    {
      id: 'fire', name: 'The Ember Realm', kind: 'Fire realm', css: '#ff6a2a',
      tag: 'Rivers of lava, skies of ash, and a dragon with opinions about seasoning.',
      look: { ground: 0x6a4a44, path: 0x9a7a6a, sea: 0xff6a1a, seaGlow: 1,
        sky: 0xffb088, key: 0xffa060, clear: 0x4a1c18, tint: 0.55,
        wood: 0xf0c0a0, top: 0xffe8d8, accent: 0xb82a1a, cream: 0xffd89a, floor: 0xffdcc8,
        stones: [0x6a5050, 0x5c4444, 0x7a5a54, 0x523c3e, 0x7e4a3c], mortar: 0x2a1818, plinth: 0x3c2626, coping: 0xa88478 },
      folk: ['Emberling', 'Salamander', 'Red Panda', 'Coal Cub', 'Dragonet', 'Lizard', 'Phoenix Chick'],
      perk: { text: 'The whole island is an oven: food cooks 15% faster and burns 20% sooner.', fryCook: 0.85, fryGrace: 0.8 },
      levels: ['Cinder Shore', 'Lava Lunch', 'Ashfall Alley', 'The Caldera'],
      boss: {
        id: 'dragon', look: 'dragon', css: '#e8482a', pron: 'her',
        name: 'Ignatia', title: 'The Ember Wyrm',
        story: [
          'Ignatia has ruled the Ember Realm since it was a campfire. Dragons, it turns out, adore anything fried.',
          'She has heard there is a chicken who fries chickens to save a chicken, and she finds this extremely funny. She has tied on a napkin. She likes it hot.'
        ],
        quirk: { name: 'Dragonfire', text: 'Her breath heats your oil further: fryers race, and so does the burning. Every sandwich wants hot sauce.' },
        seconds: 225, courses: 13, atOnce: 4, limit: [90, 78],
        friesChance: 0.55, cupChance: 0.45, twoCupChance: 0.25, maxTop: 3, maxSauce: 2, tops: TOPS, sauces: SAUCES, cups: ['hot', 'bbq'], force: 'hot',
        mods: { fryCook: 0.85, fryGrace: 0.85 },
        bounty: 420, xp: 480,
        roars: ['IT IS TEPID!', 'I SAID HOT!', 'FEED THE FLAME!'],
        cheers: ['Ahh, crispy.', 'Spicy enough.', 'Delicious, little chicken.'],
        trophy: { id: 'trophy-dragon', name: 'An Ember Scale', blurb: 'Fryers cook 8% faster: a dragon scale under every pan.', mod: { fryCook: 0.92 } }
      },
      arrive: [['chef', 'A dragon. Naturally there is a dragon. Every hero has to have a dragon. Stand tall, Biscuit. Fluff up. For HER.']],
      clue: [['Ignatia', 'I offered to eat the one who took her. She said no. She said, "He is only hungry." Remarkable creature. They went up, past the clouds.'],
        ['chef', 'Kind, even to him. How is anyone so beautiful on the inside AND so magnificently round on the outside?']]
    },
    /* ----------------------------------------------------------- 11 */
    {
      id: 'clouds', name: 'Fairywisp Heights', kind: 'In the clouds', css: '#e8a8f0',
      tag: 'Rainbow bridges, cotton-cloud lawns and fairies with very small umbrellas.',
      look: { ground: 0xffffff, path: 0xffe0f4, sea: 0xc8e4ff, seaGlow: 0,
        sky: 0xf8e0ff, key: 0xfff0f8, clear: 0xc0dcff, tint: 0.45,
        wood: 0xf8e4f8, top: 0xffffff, accent: 0xb87ae0, cream: 0xffffff, floor: 0xf8ecff,
        stones: [0xf4e0fa, 0xe4e4ff, 0xfff0f8, 0xe0f4ff, 0xfdf4e0], mortar: 0xb8a0c8, plinth: 0xc8b0dc, coping: 0xffffff },
      folk: ['Cloud Lamb', 'Fairy Bunny', 'Unicorn Foal', 'Star Sprite', 'Moth', 'Duckling', 'Storm Puff'],
      perk: { text: 'You are practically weightless: jumps float, and tips are 10% bigger.', gravity: 0.65, tips: 1.1 },
      levels: ['Rainbow Landing', 'Cotton Kitchen', 'Wishing Well', 'The Pearl Gate'],
      boss: {
        id: 'fairy', look: 'fairy', css: '#e89af0', pron: 'her',
        name: 'Madame Gossamer', title: 'The Fairy Godmother of Second Helpings',
        story: [
          'Madame Gossamer has granted nine thousand wishes and not one person has ever wished HER a nice dinner.',
          'She can lift you to the stars, dear. Of course she can. But she is not flapping all that way on an empty stomach.'
        ],
        quirk: { name: 'Three Wishes', text: 'She wants everything: toppings, sauces, sides and cups. Her wand turns the odd station into sparkles.' },
        seconds: 230, courses: 14, atOnce: 4, limit: [96, 82],
        friesChance: 0.7, cupChance: 0.65, twoCupChance: 0.35, maxTop: 3, maxSauce: 3, tops: TOPS, sauces: SAUCES, cups: CUPS,
        glare: { every: 16, dur: 5, beam: 0xffb0f8, block: 0xf8c8ff, verb: 'TURNED THE', tail: 'INTO SPARKLES!' },
        bounty: 500, xp: 540,
        roars: ['BIBBIDI! BOBBIDI! WHERE IS IT?!', 'I WISH FOR LUNCH!', 'MY WAND IS DROOPING!'],
        cheers: ['Oh, you dear thing.', 'Wish granted!', 'Seconds? Ten thousand and one!'],
        trophy: { id: 'trophy-fairy', name: 'The Wishing Wand', blurb: 'Tips are 10% bigger.', mod: { tips: 1.10 } }
      },
      arrive: [['chef', 'I am walking on clouds. I have been since the day we met, but this time it is ACTUALLY clouds.']],
      clue: [['Madame Gossamer', 'She made a wish as she passed, dear. I am not supposed to tell. But she wished for a sandwich, and for who makes it.'],
        ['chef', '...For me? She wished for ME? Godmother, point me at those stars. I have a princess to rescue!']]
    },
    /* ----------------------------------------------------------- 12 */
    {
      id: 'galaxy', name: 'The Gravy Way', kind: 'Galaxy', css: '#9a6aff',
      tag: 'The last island, out past the sky. She is here.',
      look: { ground: 0x8a7ac0, path: 0xb8b0e0, sea: 0x0a0820, seaGlow: 0,
        sky: 0xc0a8ff, key: 0xd0c0ff, clear: 0x080618, tint: 0.55, space: true,
        wood: 0xd0c8f0, top: 0xf0ecff, accent: 0x6a2ad8, cream: 0x9affe8, floor: 0xdcd4ff,
        stones: [0x8a80b8, 0x7a72a8, 0x9a90c8, 0x6c6498, 0x8a78b8], mortar: 0x2a2448, plinth: 0x3c3462, coping: 0xc8c0f0 },
      folk: ['Martian', 'Robot', 'Moon Cat', 'Astro Mouse', 'Star Sprite', 'Blobbit', 'Comet Pup'],
      perk: { text: 'Hardly any gravity out here: every hop is a moonwalk.', gravity: 0.5 },
      levels: ['Moon Base Brunch', 'Asteroid Alley', 'Saturn\'s Onion Ring', 'The Edge of Everything'],
      boss: {
        id: 'alien', look: 'alien', css: '#7dffb0', pron: 'him',
        name: 'Emperor Zorp', title: 'The Hungriest Being in the Universe',
        story: [
          'He has tasted every star in the sky and not one of them was seasoned. Then, on a small green farm, he smelt a sandwich.',
          'He could not find the chef, so he took the one who was holding the crust. ' + PRINCESS + ' has told him every day since that the chef would come. And that he should say please.'
        ],
        quirk: { name: 'Tractor Beam', text: 'The final feast: fully loaded plates, four at once, and a beam that lifts a station out of reach.' },
        seconds: 250, courses: 17, atOnce: 4, limit: [92, 76],
        friesChance: 0.65, cupChance: 0.6, twoCupChance: 0.35, maxTop: 3, maxSauce: 3, tops: TOPS, sauces: SAUCES, cups: CUPS,
        glare: { every: 15, dur: 5, beam: 0x7dffb0, block: 0x5ae8a0, verb: 'BEAMED UP THE', tail: 'FOR STUDY!' },
        bounty: 1000, xp: 800,
        roars: ['ZORP! HUNGERS!', 'THE STARS WERE BLAND!', 'FEED THE VOID!'],
        cheers: ['It is... seasoned.', 'Zorp has feelings. In stomach.', 'Please. P-please. More, PLEASE.'],
        trophy: { id: 'trophy-alien', name: 'The Best Chef in the Universe', blurb: 'Customers wait 8% longer, tips are 10% bigger and fryers cook 5% faster.', mod: { patience: 1.08, tips: 1.10, fryCook: 0.95 } }
      },
      arrive: [['princess', 'Biscuit? Biscuit, is that your fryer I can smell? I KNEW you would come!'],
        ['chef', 'Princess! Do not move! Well, you are in a bubble. But do not worry! I have hot oil and a dream!']],
      clue: []
    }
  ];

  CS.WORLDS.forEach(function (w, i) {
    w.index = i;
    w.first = i * CS.SPOTS + 1;
    w.last = w.first + CS.SPOTS - 1;
    w.perk = w.perk || { text: '' };
  });
  CS.LEVEL_COUNT = CS.WORLDS.length * CS.SPOTS;

  /* ------------------------------------------------- level numbers */
  CS.worldIndexOf = function (n) {
    return CS.clamp(Math.floor((n - 1) / CS.SPOTS), 0, CS.WORLDS.length - 1);
  };
  CS.worldOf = function (n) { return CS.WORLDS[CS.worldIndexOf(n)]; };
  CS.spotOf = function (n) { return (n - 1) % CS.SPOTS; };            // 0..4
  CS.isBossLevel = function (n) { return CS.spotOf(n) === CS.SPOTS - 1; };
  CS.levelTag = function (n) { return (CS.worldIndexOf(n) + 1) + '-' + (CS.spotOf(n) + 1); };

  /* The island the kitchen is standing on right now. game.js moves it. */
  var here = CS.WORLDS[0];
  CS.here = function () { return here; };
  CS.setHere = function (i) { here = CS.WORLDS[CS.clamp(i, 0, CS.WORLDS.length - 1)]; };

  /* ----------------------------------------------------- the levels
     Nine shifts teach the menu, one idea each: four on the farm, four in
     Candy Land and one on the beach. From there on it is one curve. */
  var LEARN = { 1: 0, 2: 1, 3: 2, 4: 3, 6: 4, 7: 5, 8: 6, 9: 7, 11: 8 };

  function clone(l) {
    var o = {}, k;
    for (k in l) if (l.hasOwnProperty(k)) o[k] = (l[k] instanceof Array) ? l[k].slice() : l[k];
    return o;
  }

  CS.levelFor = function (n) {
    n = CS.clamp(n, 1, CS.LEVEL_COUNT);
    var w = CS.worldOf(n), spot = CS.spotOf(n);
    if (CS.isBossLevel(n)) return bossLevel(n, w);
    var l;
    if (LEARN[n] !== undefined) {
      l = clone(CS.LEVELS[LEARN[n]]);
    } else {
      var k = ((w.index - 2) * 4 + spot) / 39;            // 0 on the beach .. 1 at the edge of everything
      var late = w.index >= 4;
      l = {
        tag: w.tag,
        seconds: Math.round(CS.lerp(180, 200, k) / 5) * 5,
        rent: Math.round(CS.lerp(22, 68, k)),
        maxOrders: w.index >= 8 ? 5 : 4, grace: 1.0,
        spawn: [CS.lerp(8.0, 4.8, k), CS.lerp(6.6, 3.6, k)],
        limit: [CS.lerp(82, 56, k), CS.lerp(70, 44, k)],
        friesChance: CS.lerp(0.5, 0.65, k), cupChance: CS.lerp(0.48, 0.6, k), twoCupChance: CS.lerp(0.15, 0.4, k),
        maxTop: late ? 3 : 2, maxSauce: Math.min(late ? 3 : 2, CS.MENU.maxSauce),
        tops: CS.MENU.tops.slice(), sauces: CS.MENU.sauces.slice(), cups: CS.MENU.cups.slice(),
        howto: '', unlocks: []
      };
      if (n === 12) l.howto = 'Helpers earn their keep now. Hire some in the shop.';
      if (n === 21) { l.howto = 'Plates come fully loaded from here on. Save Feather Frenzy for a full rail.'; l.unlocks = ['Fully loaded ' + (CS.isThanksgiving ? 'plates' : 'sandwiches')]; }
      if (n === 41) l.unlocks = ['A fifth ticket'];
    }
    l.n = n; l.world = w; l.spot = spot; l.code = CS.levelTag(n);
    l.name = w.levels[spot];
    l.perk = w.perk;
    return l;
  };

  /* A boss's wish list, cut down to what this season's menu actually serves. */
  function onMenu(want, menu) {
    var out = want.filter(function (id) { return menu.indexOf(id) >= 0; });
    return out.length || !want.length ? out : menu.slice();
  }

  function bossLevel(n, w) {
    var b = clone(w.boss);
    b.fullName = b.name;
    // the farm's herd keeps to what the farm has taught; after that a boss
    // may ask for anything on the season's menu
    var cup = b.cups.length ? b.cupChance : 0;
    if (b.force && CS.MENU.sauces.indexOf(b.force) < 0) b.force = CS.MENU.sauces[0];
    return {
      n: n, world: w, spot: CS.SPOTS - 1, code: CS.levelTag(n), boss: b, perk: w.perk,
      name: b.fullName, tag: b.title,
      seconds: b.seconds, rent: 0, maxOrders: b.atOnce, grace: w.index ? 1.0 : 1.4,
      spawn: [3.0, 2.2], limit: b.limit,
      friesChance: b.friesChance, cupChance: cup, twoCupChance: b.twoCupChance,
      maxTop: b.maxTop, maxSauce: Math.min(b.maxSauce, CS.MENU.maxSauce),
      tops: onMenu(b.tops, CS.MENU.tops), sauces: onMenu(b.sauces, CS.MENU.sauces),
      cups: onMenu(b.cups, CS.MENU.cups),
      howto: b.quirk.text, unlocks: []
    };
  }

  /* Trophies are permanent, like equipment, and live in the same owned
     list, so CS.econ.mod() folds them in without knowing they are special.
     Three more belong to the castle bosses from before the isles: nobody can
     win them now, but a shop that did keeps them, and what they do. */
  CS.TROPHIES = CS.WORLDS.map(function (w) {
    var t = w.boss.trophy;
    return { id: t.id, kind: 'trophy', name: t.name, blurb: t.blurb, mod: t.mod, boss: w.boss.id, css: w.boss.css };
  }).concat([
    { id: 'trophy-ogre', kind: 'trophy', name: 'The Gatehouse Key', blurb: 'From the old castle days. Customers wait 8% longer.', mod: { patience: 1.08 } },
    { id: 'trophy-lich', kind: 'trophy', name: 'The Old Hourglass', blurb: 'From the old castle days. Food sits 15% longer before it burns.', mod: { fryGrace: 1.15 } },
    { id: 'trophy-colossus', kind: 'trophy', name: 'The Clockwork Heart', blurb: 'From the old castle days. One more customer in the queue.', mod: { orders: 1 } }
  ]);

  /* ------------------------------------------------- the big scenes
     [who, line, picture]. `who` is sandy, princess, or a plain name; a line
     in *stars* is drawn as a stage direction. The picture is either a `shot`,
     one of the directed scenes in film.js, or a cast list: who stands in it,
     and what mood they are in. */
  CS.PROLOGUE = [
    ['', 'On Buttercup Farm there was a very small kitchen, and in it a very small chef called Biscuit, who dreamed of being the best cook in all the Twelve Isles.', { shot: 'farm' }],
    ['', 'One golden afternoon a royal coach came rolling over the hill. It had smelt lunch from three fields away.', { shot: 'coach' }],
    ['', 'And out stepped ' + PRINCESS + ': soft as new bread, shy as a daisy, and the loveliest hen anyone had ever seen.', { shot: 'reveal' }],
    ['chef', '(Oh. Oh my. Oh my GRAVY.)', { shot: 'swoon' }],
    ['chef', 'Afternoon, Your Highness. *does not fall over* Table for one?', { shot: 'cool' }],
    ['princess', '(Goodness. What a very cool chef.)', { shot: 'daydream' }],
    ['princess', 'Oh! It is perfect. Crisp, and kind, and still warm. Whatever do you call it?', { shot: 'taste' }],
    ['chef', 'It never had a name. I think I was waiting for somebody worth naming it after. *tips hat* One... Chicken Sandy.', { shot: 'name' }],
    ['', 'But that very night a ship of starlight came down over the barn. Something very old and very hungry had smelt that sandwich too. And it took the princess instead.', { shot: 'abduct' }],
    ['', 'Up she went: past the moon, past the last star anybody had bothered to name, and away into a galaxy at the far edge of everything.', { shot: 'away' }],
    ['princess', 'That little blue light is home. He will be wiping down the counter about now. ...He will come. A good chef always comes back to ask how everything was.', { shot: 'window' }],
    ['chef', 'I am not a knight. I am a chicken with a frying pan. But I will feed every monster between here and the stars until I bring her HOME!', { shot: 'hero' }]
  ];

  CS.FINALE = [
    ['Emperor Zorp', 'Zorp is... full. Zorp has never been full. It is warm. Zorp is sorry about the princess. Please take back princess. P-please.', { world: 'galaxy', cast: ['alien'] }],
    ['', 'The bubble went pop. And down she floated, rosy and round and radiant, with starlight in her feathers.', { world: 'galaxy', cast: ['princess'], sparkle: true }],
    ['princess', 'You crossed twelve lands. You fed a dragon. You are the bravest chef I ever met, Biscuit. And the best.', { world: 'galaxy', cast: ['chef', 'princess'], hearts: true }],
    ['chef', 'Princess, I... I only... you are so... *deep breath* ...Are you hungry? I made you a sandwich. I made it at the farm. I have been keeping it warm.', { world: 'galaxy', cast: ['chef', 'princess'], hearts: true }],
    ['princess', 'I have been thinking about that sandwich for twelve whole worlds. *takes a bite* ...Share it with me?', { world: 'galaxy', cast: ['chef', 'princess'], hearts: true }],
    ['', 'So they did. And if you listen on a quiet night, you can still hear Biscuit\'s fryer singing somewhere over the isles, and two chickens laughing. THE END. (Every island is still open for lunch.)', { world: 'farm', cast: ['chef', 'princess'], hearts: true, sparkle: true }]
  ];
})(window.CS);
