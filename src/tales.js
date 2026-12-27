/* The tales of the twelve bosses.

   Every boss on the road to the princess is royalty of some sort -- a king,
   a queen, a duchess, a count, a knight, a lord mayor, a court jester -- and
   every one of them has lost something. Not to a villain: to a bad summer,
   a quarrel, a sneeze, a job that got too big. Biscuit cannot fix any of
   that. What he can do is cook, and a good lunch turns out to be the
   thing that lets each of them find their way back to it.

   Each world gets two scenes here, about a minute of story between them:
     meet   told the first time Biscuit reaches the boss: who they are, and
            what is missing from their life
     clue   told when they are fed: what the food brought back, the gift
            they give in thanks, and where the princess went next
   (Each world's first scene, `arrive`, is in worlds.js.)

   And the gift itself: feeding a boss for the first time is how the shop
   grows. Several send a helper or two to the kitchen (`friends` come along
   with whatever else is given); the other
   gifts are lessons, favours and a little magic. A gift is owned like a
   trophy, so its `mod` folds into CS.econ.mod() the same way; `staff` opens
   a helper for hire, `points` are skill points for Biscuit and `part` puts
   a free piece of kit in the tray.                                         */
window.CS = window.CS || {};
(function (CS) {
  'use strict';

  var PRINCESS = CS.PRINCESS;

  /* A page of the tale. `who` speaks (a boss by name, 'chef', 'princess' or
     '' for the narrator); `look` is the boss of this world, so that, unless
     a page says otherwise, a boss's line shows the boss with Biscuit. */
  function tale(look, name, pages) {
    return pages.map(function (p) {
      var who = p[0] === 'B' ? name : p[0] === 'C' ? 'chef' : p[0] === 'P' ? 'princess' : p[0], o = p[2] || {};
      if (!o.cast) o.cast = who === '' ? [look] : who === 'princess' ? ['princess'] : ['chef', look];
      return [who, p[1], o];
    });
  }
  function joins(kind, text) { return ['', text, { cast: ['chef', 'hand:' + kind], sparkle: true, hearts: true }]; }

  var TALES = {
    /* ------------------------------------------------ 1. the farm */
    farm: {
      speaker: 'Big Bertha',
      gift: { name: 'Clucky Joins the Kitchen', staff: 'egg',
        blurb: 'Clucky the hen can now be hired in the shop. She fries chicken and lays it on any bun that is waiting.',
        friends: [['cheese', 'Nibbles the mouse followed the smell of frying all the way from the barn. She comes to saw the cheese.']] },
      meet: [
        ['', 'Big Bertha is the Dowager Duchess of the Henhouse. For forty summers she laid the long table for Sunday Supper, and every bird on Buttercup Farm came.'],
        ['B', 'Then the light took the princess, and my hens were too frightened to sit down together. The long table has been bare for a week, dear.'],
        ['C', 'Bare? On Buttercup Farm? Duchess, that is the saddest thing I have ever heard. *rolls up his sleeves*'],
        ['B', 'Feed my flock, young chef. Every last beak. Then we shall talk about your princess.'],
        ['C', '(Every hen in the county, on my very first boss day. For her. Deep breaths, Biscuit.)']
      ],
      clue: [
        ['', 'Plate by plate, the hens came back to the long table. Somebody found the good tablecloth. Somebody else found a song.', { hearts: true }],
        ['B', 'Look at them, Biscuit. Elbow to elbow, the way Sundays used to be. You did not just feed us. You gave us our supper back.'],
        ['B', 'The ship of starlight went east, over the hill, down into the city under the old mine. She was brave about it. And she dropped THIS.'],
        ['C', 'Her feather. *holds it as if it might break* It still smells of lavender and warm bread.'],
        ['B', 'Now. My niece Clucky has fried for this flock since she was an egg, and she says you could use a wing at the fryer. Take her with you.'],
        joins('egg', 'NEW HELPER: Clucky the hen comes to work at the chicken fryer. Hire her in the shop.')
      ]
    },

    /* ------------------------------------- 2. Chicken Sandwich City */
    city: {
      gift: { name: 'Spud Joins the Kitchen', staff: 'potato',
        blurb: 'Spud the potato can now be hired in the shop. He fries chips and drops them straight onto your plates.',
        friends: [['pickle', 'Dilly the pickle, star of the corner shop\'s Friday band, comes to shake the pickle jars.']] },
      meet: [
        ['', 'Deep under the old mine there is a city built of sandwiches, and its Lord Mayor is the tallest sandwich of them all: Mayor Clubb, three buns high.'],
        ['B', 'Long ago I had a little corner shop. One counter, one fryer, and a queue round the block. Then they made me Mayor, and I never cooked again.'],
        ['B', 'Your princess asked me what I liked to eat. I could not remember. A sandwich who has forgotten the taste of sandwiches! I have not eaten since.'],
        ['C', 'Then let me cook for you, Your Worship. Not a banquet. Just lunch, the way the corner shop made it.'],
        ['B', 'Fully loaded, mind. I am a civic monument. I have standards.']
      ],
      clue: [
        ['', 'At the first bite the Mayor went very quiet. Then he took off his top hat and held it over his heart.', { hearts: true }],
        ['B', 'Crisp lettuce. Too much sauce. A pickle that falls out of the side. That is it. That is the corner shop. I remember.'],
        ['B', 'I am opening it again tomorrow. The Lord Mayor will be in the kitchen on Tuesdays, and the council will simply have to cope.'],
        ['B', 'Your princess left by the old drain, riding the starlight downstream to the bog. She hummed the whole way. Slightly out of tune. Charming.'],
        ['B', 'And take Spud. He peeled potatoes in my corner shop for thirty years and has been sweeping the town hall ever since. He misses the fryer terribly.'],
        joins('potato', 'NEW HELPER: Spud the potato comes to fry your chips. Hire him in the shop.')
      ]
    },

    /* --------------------------------------------- 3. Swampy Valley */
    swamp: {
      gift: { name: 'Sprout Joins the Kitchen', staff: 'lettuce',
        blurb: 'Sprout can now be hired in the shop, and twirls the lettuce onto any sandwich that wants some.',
        friends: [['dottie', 'Dottie the ladybird flew out of the reeds to hear the singing. She comes to slice the tomatoes.']] },
      meet: [
        ['', 'Swampy Valley used to be full of music in the evenings, because the Big Frog of the Bog sang the whole marsh to sleep.', { dusk: true }],
        ['B', 'Blub. Mirebelly had a garden. Lilies, cress, sweet little lettuces. Then came the hot summer. Garden went brown. Mirebelly stopped singing.'],
        ['B', 'Mirebelly was not always a frog, you know. Glorp. Mirebelly was a sky captain! Fastest ship in the clouds! Then Mirebelly parked it on Madame Gossamer\'s roses.', { night: true }],
        ['B', 'She waved her wand. Poof. Frog. "Sit still and learn some manners, Captain," she said. "One day somebody will need carrying a very long way. THEN we shall see."', { sparkle: true, night: true }],
        ['C', '(A fairy who turns people into frogs? ...I had better say please and thank you to everybody from now on.)'],
        ['B', 'So Mirebelly sits. By the jetty. Being sad. Being hungry. Mostly hungry.'],
        ['C', 'Baron, nobody can sing on an empty stomach. Let me fix the hungry part. Maybe the rest will follow.'],
        ['B', 'Glorp. Big plates. Lots of sauce. Mirebelly is a BIG frog.']
      ],
      clue: [
        ['', 'When the last plate was licked clean, the Big Frog of the Bog closed his sparkly eyes and took a very, very deep breath...', { dusk: true }],
        ['', '...and sang. The reeds hummed along. The fireflies came out to listen. All over the valley, little frogs climbed onto their lily pads and joined in.', { dusk: true, sparkle: true, hearts: true }],
        ['B', 'Glorrrp. Mirebelly forgot what a full belly sounds like. It sounds like singing.'],
        ['B', 'One green thing kept growing in Mirebelly\'s garden, all through the hot summer. Little Sprout. Too clever for a bog. Take Sprout. Sprout makes salad beautiful.'],
        ['B', 'Pretty bird flew over, east, across the sea, to where the sand is warm. She left a feather on Mirebelly\'s nose. Funny. She had Madame Gossamer\'s eyes.'],
        ['B', 'Take the little boat, chef. And if you ever meet Madame up in her clouds... tell her Mirebelly says please now. And thank you. Glorp.'],
        joins('lettuce', 'NEW HELPER: Sprout comes to look after the lettuce. Hire Sprout in the shop.')
      ]
    },

    /* ------------------------------------------------ 4. Candy Land */
    candy: {
      gift: { name: 'Dollop Joins the Kitchen', staff: 'tomato',
        blurb: 'Dollop can now be hired in the shop. He sets out plates and flips the buns onto them.',
        friends: [['mayo', 'Mallow the marshmallow comes to whisk the mayo.']] },
      meet: [
        ['', 'King Gobstopper has ruled Candy Land for ninety-nine years and eaten nothing but sweets. His crown is toffee. His tummy aches something terrible.'],
        ['B', 'When I was a little prince, Mother made me one savoury thing a year: a hot toastie, on my birthday. Then she went to live by the sea, over at the Coral Opera, and the recipe went with her.'],
        ['B', 'Nobody here can cook anything that is not sugar! I have tried lollies with gravy. Do NOT try lollies with gravy.'],
        ['C', 'Your Majesty, I am a chef who makes things that are SALTY. And crispy. And kind. Shall I?'],
        ['B', 'ROYAL DECREE! Feed me something that is not sweet, and be quick about it, before I eat the throne.']
      ],
      clue: [
        ['B', '*crunch* ...Oh. Oh my. It is warm and salty, and it tastes exactly like being seven years old on my birthday.', { hearts: true }],
        ['B', 'I shall write to Mother tonight. On proper paper, not a wafer. I shall tell her I finally ate a vegetable. It was a pickle. It counts.'],
        ['B', 'And you shall have Dollop! He laid the table in Mother\'s kitchen. Nobody in the land flips a bun like Dollop. And take Mallow, who minds the sauce cellar. They are inseparable.'],
        ['B', 'The pretty round one? Her ship went on up the road, to the old graveyard wood where the moon sleeps in the moss. She threw me a feather, and told me to eat a vegetable. Do not be frightened. I hear the Count is a softie.'],
        ['C', 'That is five feathers. *tucks it in with the others* Hold on, Princess. I am coming.'],
        joins('tomato', 'NEW HELPER: Dollop the tomato comes to set out your plates and flip the buns. Hire him in the shop.')
      ]
    },

    /* ------------------------------------------ 5. Sunny Shell Beach */
    beach: {
      gift: { name: 'Stella\'s Encore', mod: { frenzyCool: 0.7 }, points: 1,
        blurb: 'Stella teaches Biscuit her breathing trick: Feather Frenzy recharges 30% faster, and he gets a free skill point.',
        friends: [['ketchup', 'Squish the ketchup bottle, from the opera\'s snack bar, comes to fill the ketchup cups.'],
          ['bbq', 'Barnaby the bear cub ran the beach barbecue all summer. He comes to brush on the BBQ sauce.']] },
      meet: [
        ['', 'On Sunny Shell Beach stands the Coral Opera, and its queen is Stella Maris, who has sung the tide in every evening for a hundred years.'],
        ['B', 'On every opening night, darling, my dear old friend the Pearl Chef made five little dishes, one for each of my arms. Then he went down to the deep to rest.'],
        ['B', 'Five empty arms. One simply cannot sing with empty arms. The curtain has been down all season.'],
        ['C', 'Madam Stella, I cannot sing. But I can fill five arms. Six, if you have a spare.'],
        ['B', 'Charming! Five plates, darling, one for every arm. And never keep a star waiting.']
      ],
      clue: [
        ['', 'With a sandwich in every arm, Stella Maris rose up on the tips of her points, and opened her mouth...', { sparkle: true }],
        ['B', 'LAAAAA! *the whole beach holds its breath* ...It is back. My voice is BACK! Biscuit, darling, you have saved the season!', { hearts: true }],
        ['B', 'Let me teach you my trick. One big breath, from the tips of your toes, and the whole house goes quiet and waits for you. It works on a queue as well as a theatre.'],
        ['B', 'Your princess sang on my beach, you know. A sweet little voice. Then the ship carried her off along the shore, to where the air smells of sugar and the hills are made of frosting. Do be kind to the King, darling. He has a tummy ache.'],
        ['C', 'She SANG? On this beach? *sits down in the sand very suddenly*'],
        ['', 'GIFT: Stella\'s Encore. Feather Frenzy recharges 30% faster, and Biscuit has a new skill point to spend.', { cast: ['chef', 'starfish'], sparkle: true }]
      ]
    },

    /* ----------------------------------------- 6. Moonmoss Graveyard */
    forest: {
      gift: { name: 'Button Joins the Kitchen', staff: 'mushroom',
        blurb: 'Button can now be hired in the shop. He carries any finished plate that matches a ticket out through the window.' },
      meet: [
        ['', 'In the middle of Moonmoss Graveyard, where the pumpkins grin and the ghosts hum lullabies, lives Count Plumwing. He is a bat. He is very purple, and very, very soft.', { night: true }],
        ['B', 'Halt! Beware! I am the terror of the... oh. You are still here. They have usually run away by now.'],
        ['B', 'I grow the sweetest golden fruit in all the isles, you know. I set out a table every midnight, with a chair for everyone. But who comes to supper in a graveyard?'],
        ['C', 'I do. I like it here. It is quiet, and your pumpkins are smiling at me. What time is supper, Count?'],
        ['B', 'You would STAY? *flaps in a small, happy circle* Then cook, little chef! And if I squeak and a ghost sits on your stove, do forgive us. We get excited.']
      ],
      clue: [
        ['', 'By the last plate every chair was full. The ghosts had come, and the owls, and the moth he once frightened. The Count hung upside down from his own fruit tree and beamed.', { dusk: true, sparkle: true }],
        ['B', 'They came for the smell of your cooking. They STAYED for the company. *sniffs* I am not crying. Bats have very shiny eyes.', { hearts: true }],
        ['B', 'Take this: a golden fruit, from the top of the tree. One bite, and the whole kitchen will glow. It grows back, so do not be shy.'],
        ['B', 'And take Button, my footman. He has carried empty trays between these headstones for years. He would much rather carry full ones.'],
        ['B', 'Your princess waved to me from her ship! It was flying north, over the water to the great dry land, where a queen who loves riddles waits for an answer. She was not frightened of me at all. What a splendid hen.'],
        ['', 'NEW POWER: the Golden Fruit! One bite and food cooks three times as fast, nothing burns, and tips are doubled. Spend skill points in the shop to make it last longer.', { cast: ['chef', 'bat'], sparkle: true }],
        joins('mushroom', 'NEW HELPER: Button the mushroom comes to carry your plates to the window. Hire him in the shop.')
      ]
    },

    /* --------------------------------------------- 7. The Drowsy Dunes */
    desert: {
      gift: { name: 'The Royal Ledger', mod: { wage: 0.8 },
        blurb: 'The queen\'s own scribe keeps your books: every helper\'s wages cost 20% less.' },
      meet: [
        ['', 'In the Drowsy Dunes sits Queen Nefertitbit, the Riddling Sphinx. For a thousand years, nobody has passed her without answering a riddle.'],
        ['B', 'Your princess answered mine in a heartbeat. Then she asked me one of her own. "What grows larger, the more of it you give away?"'],
        ['B', 'I have not slept. I have not eaten. My court has gone home. A queen who cannot answer a riddle is only a cat on a step.'],
        ['C', 'Your Majesty, I am no good at riddles. But I always think better after lunch. Perhaps you do too.'],
        ['B', 'Very well, chef. But every order must be exact. Every detail counts. I will know.']
      ],
      clue: [
        ['B', 'You fed me, and I wanted to share it. I shared it, and somehow there was more. ...Oh. OH. The answer is not a meal. The answer is love.', { sparkle: true, hearts: true }],
        ['C', '*blushes right to the tips of his feathers* That... sounds exactly like something she would say.'],
        ['B', 'Tonight I shall invite my whole court to dinner, and I shall ask nobody any riddles at all. Well. One. A small one.'],
        ['B', 'My royal scribe will keep your books from now on. He has counted every grain of sand in the desert; he will find your helpers a fairer wage.'],
        ['B', 'Your princess went north, to the ice, where a knight guards a frozen bridge. She crossed it with her head held high.'],
        ['', 'GIFT: The Royal Ledger. Every helper\'s wages cost 20% less from now on.', { cast: ['chef', 'sphinx'], sparkle: true }]
      ]
    },

    /* ---------------------------------------------- 8. Frostbite Isle */
    ice: {
      gift: { name: 'Knighthood', mod: { skillCap: 1 }, points: 2,
        blurb: 'Sir Biscuit, Knight of the Fryer: every one of his skills can go one rank higher, and two free skill points.' },
      meet: [
        ['', 'On Frostbite Isle a single knight keeps the frozen bridge: Sir Scoops-a-Lot, three scoops tall, sworn to stand there until the Snow Queen comes home.'],
        ['B', 'She knighted me on a summer\'s day a hundred winters ago, and asked me to hold the bridge until she returned. I have not left it since.'],
        ['B', 'I have never once been warm. I dream of hot dinners. But a knight of ice may not go near a fryer. It is... not done.'],
        ['C', 'Sir Knight, I will keep it at arm\'s length, I promise. Warm enough for the heart. Not enough for the scoops.'],
        ['B', 'Then have at thee, chef! Bring it HOT!']
      ],
      clue: [
        ['', 'The first bite was so warm that the knight\'s whole cone went pink. Not one drop melted. The warmth went straight to where it was needed.', { sparkle: true }],
        ['B', 'Warm. So THIS is warm. I thought it would feel like losing. It feels like being found.', { hearts: true }],
        ['B', 'A letter came in the spring, you know. The Snow Queen is not coming back. She is happy, far away. I could not bear to open it until today.'],
        ['B', 'Kneel, Biscuit. *taps each shoulder with a wafer* By the frozen bridge, I dub thee SIR Biscuit, Knight of the Fryer. Train as no chef has trained before.'],
        ['B', 'The lady most fair went on toward the thunder, up the mountain. Go, Sir Biscuit. I shall hold the bridge. For fun, now.'],
        ['B', 'And take my cherry. It has never melted, not once. One lick, and the whole world holds still for a moment. A chef can do a great deal in a moment.'],
        ['', 'NEW POWER: the Never-Melt Cherry! One lick and your customers\' patience freezes solid until it thaws. Spend skill points in the shop to make it last longer.', { cast: ['chef', 'cone'], sparkle: true }],
        ['', 'GIFT: Knighthood. Every one of Biscuit\'s skills can go one rank higher, and he has two new skill points to spend.', { cast: ['chef', 'cone'], sparkle: true }]
      ]
    },

    /* -------------------------------------------- 9. Thunder Mountain */
    thunder: {
      gift: { name: 'Juggling Lessons', mod: { crewAct: 0.8, crewSpeed: 1.1 },
        blurb: 'The court jester teaches your helpers to juggle: they all work 20% faster and walk 10% faster.' },
      meet: [
        ['', 'On Thunder Mountain lives Billy Voltage, Court Jester to the Storm King. His jokes are electric. That is not a figure of speech.'],
        ['B', 'Zzzt! I kept the whole court laughing for years! Then at the Storm King\'s birthday feast I got excited and I... toasted the cake. And the king\'s beard.'],
        ['B', 'Nobody invites a jester who goes off bang. Everything I touch gets zapped, so I cannot even cook for myself. I have eaten nothing but static.'],
        ['C', 'Then let me cook for you, Billy. You cannot overcook something that is already done just right.'],
        ['B', 'Ha! A chef with a punchline! Quick, quick, quick! I am charged up and starving!']
      ],
      clue: [
        ['', 'Billy ate everything, and for once nothing went bang. He laughed so hard that the storm clouds laughed too, in long, happy rolls of thunder.', { sparkle: true }],
        ['B', 'Full! A full jester is a calm jester! Look: no sparks! ...One spark. Small spark. A festive spark.', { hearts: true }],
        ['B', 'I am going to bake the Storm King a new cake. A careful one. With mittens on.'],
        ['B', 'And your helpers shall have juggling lessons! A jester\'s hands are the quickest in the land. Plates, cups, buns, all in the air at once!'],
        ['B', 'Zzzt! I saw her ship dive out to sea, toward the volcano isle. Take the boat! She was shouting something. Sounded like "Biscuit". Or possibly "breakfast".'],
        ['', 'GIFT: Juggling Lessons. Every helper works 20% faster and walks 10% faster.', { cast: ['chef', 'goat'], sparkle: true }]
      ]
    },

    /* --------------------------------------------- 10. The Ember Realm */
    fire: {
      gift: { name: 'The Dragon\'s Hearth & Hot Sauce', part: 'fryer',
        blurb: 'A free fryer, lit by dragon fire, waits in your kit to be placed. And Ignatia\'s hot sauce is on the menu from the next island on.',
        friends: [['hot', 'Cinder the baby dragon, Ignatia\'s youngest, comes to cook the hot sauce with one bright whoosh of flame.']] },
      meet: [
        ['', 'In the Ember Realm lives Ignatia, the Dragon Duchess, last of the old fire-keepers, curled round a hearth that has gone cold.', { dusk: true }],
        ['B', 'Every morning for three hundred years, the bakers brought me their ovens to light. My fire baked the bread of the whole realm.'],
        ['B', 'Then one winter I sneezed. The mill was... briefly on fire. Now they bake cold bread in the dark rather than come near me.'],
        ['C', 'Duchess, my oil is hot and my knees are knocking. But I would be honoured to cook by your fire.'],
        ['B', 'Bravely said, little one. Make it smoky, and do not mind the sparks. Feed me well and I may tell you what is in my hot sauce.']
      ],
      clue: [
        ['B', 'You stood beside a dragon and fried. Nobody has done that in a hundred years. ...You have made my fire feel useful again.', { hearts: true }],
        ['', 'That evening the bakers came creeping back, one by one, carrying their cold ovens. Ignatia lit every one of them, very gently, and did not sneeze once.', { dusk: true, sparkle: true }],
        ['B', 'Take this fryer, chef. I lit it myself. It will never go cold, and it will never forget you.'],
        ['B', 'And this. Three hundred years I have kept the recipe under my wing. My HOT SAUCE. One drop at a time, little chicken.', { sparkle: true }],
        ['B', 'You will need someone to cook it who does not mind the heat. My youngest, Cinder, has packed a bag already. Mind your eyebrows.', { cast: ['dragon', 'hand:hot'], hearts: true }],
        ['B', 'I offered to eat the one who took your princess. She said no. She said, "He is only hungry." Remarkable creature. They went up the rainbow, past the clouds.'],
        ['C', 'Only hungry. *looks up at the sky* Then I know exactly what to do.'],
        ['', 'GIFTS: The Dragon\'s Hearth, a free fryer waiting in your kit to be placed, and Ignatia\'s HOT SAUCE, on the menu from the next island on.', { cast: ['chef', 'dragon'], sparkle: true }]
      ]
    },

    /* ------------------------------------------ 11. Fairywisp Heights */
    clouds: {
      gift: { name: 'Fairy Lights', mod: { happy: 6 },
        blurb: 'Madame Gossamer strings her fairy lights through your dining room: six points happier, so customers wait longer and tip more.' },
      meet: [
        ['', 'High in Fairywisp Heights lives Madame Gossamer, the Fairy Godmother of Second Helpings, who has granted ten thousand wishes and never made one of her own.'],
        ['B', 'Every wish that floats up here, I catch, dear. Wishes for cake, for courage, for somebody to come home. I grant them all, and I give my supper away too.'],
        ['B', 'You have come a long way, dear, and with such a brave little pan. Whoever are you looking for?'],
        ['C', 'Princess Chicken Sandy, Madame. A hungry emperor took her in a ship of starlight. I have followed her feathers across the whole world.'],
        ['B', '*drops her wand* ...Sandy? MY Sandy? Biscuit, dear, I hatched that girl myself, out of a golden egg and a wish. I am her MOTHER.', { night: true }],
        ['C', 'Her m-mother? *bows so low that his hat falls off* Madame. I will bring her home. I promise. I only do not know how to cross a galaxy.'],
        ['B', 'But I do. It will take the biggest spell I have ever cast, and I am quite faint with worry. Feed me, dear. Toppings, sauces, sides and cups. And seconds. ESPECIALLY seconds.']
      ],
      clue: [
        ['', 'Biscuit served her, and then served her again, and the fairy godmother laughed until her wings went pink.', { sparkle: true, hearts: true }],
        ['B', 'A second helping! For ME! Do you know, I think that is the first wish of mine anybody has ever granted.'],
        ['B', 'She made a wish as she passed, you know. I am not supposed to tell. But she wished for a sandwich, and for who makes it.'],
        ['C', '*falls over* ...I am fine. I am FINE.'],
        ['B', 'Now! Long ago I turned a very rude sky captain into a frog, and told him that one day somebody would need carrying a very long way. Mirebelly, dear? It is time.', { cast: ['fairy', 'swamp'], says: 'fairy', sparkle: true }],
        ['The Big Frog of the Bog', 'Glorp! Chef fed Mirebelly when Mirebelly was sad. Mirebelly will carry chef anywhere. Please. And thank you.', { cast: ['chef', 'swamp'], hearts: true }],
        ['', 'Madame Gossamer raised her wand. Stars came pouring out of it, round and round the Big Frog of the Bog, faster and faster, and then...', { shot: 'frogship' }],
        ['The Big Frog of the Bog', 'GLORP. Mirebelly is a SPACESHIP. All aboard, chef. Next stop, the other side of the galaxy!', { shot: 'voyage' }],
        ['B', 'Bring my little girl home, dear. And let me string some of my fairy lights through your dining room, dear. Your customers ought to feel looked after, the way you have made me feel.'],
        ['', 'NEW RIDE: the Big Frog of the Bog is waiting on his lily pad in the clouds, engines purring. Climb aboard to fly to Emperor Zorp\'s world.', { cast: ['chef', 'swamp'], sparkle: true }],
        ['', 'GIFT: Fairy Lights. Your dining room is six points happier, so customers wait longer and tip more.', { cast: ['chef', 'fairy'], sparkle: true }]
      ]
    },

    /* --------------------------------------------- 12. The Gravy Way */
    galaxy: {
      gift: { name: 'The Princess Comes Home', mod: { patience: 1.1, tips: 1.1 },
        blurb: PRINCESS + ' greets your customers at the door: they wait 10% longer and tip 10% more.' },
      meet: [
        ['', 'On another world, at the far edge of everything, on a throne of gravy-coloured stars, sits Emperor Zorp, the Hungriest Being in the Universe.', { night: true }],
        ['B', 'Zorp has eaten moons. Zorp has eaten comets. Zorp has never once been full. Zorp has always, always eaten alone.'],
        ['B', 'Zorp smelled a sandwich across the whole galaxy. Zorp took the princess so she would make it. She said only the chef knows how. So Zorp waited.'],
        ['P', 'Biscuit! He is not wicked. He is only hungry, and very lonely. Feed him well, my brave chef. I will be right here.', { hearts: true }],
        ['C', '*cracks his knuckles* Emperor Zorp. Table for one? ...No. Table for three.']
      ],
      clue: []
    }
  };

  /* Hang the tales and the gifts on their worlds. */
  CS.GIFTS = [];
  CS.WORLDS.forEach(function (w) {
    var T = TALES[w.id], b = w.boss;
    if (!T) return;
    w.meet = tale(b.look, T.speaker || b.name, T.meet);
    var g = b.gift = T.gift;
    // whoever else comes along: a page each at the end of the tale, unless
    // their station is not on this season's menu
    (g.friends || []).forEach(function (f) {
      var def = CS.STAFF_DEFS[f[0]];
      def.boss = b.id; def.from = b.name;
      if (def.needs && !CS.UNLOCKS.some(function (u) { return u.id === def.needs; })) return;
      if (CS.isThanksgiving) f[1] = def.name + ' comes to help too. ' + def.blurb;
      T.clue.push(joins(f[0], 'NEW HELPER: ' + f[1] + ' Hire ' + def.name + ' in the shop.'));
      g.blurb += ' ' + f[1];
      g.name = g.staff ? g.name.replace(/ (&.*)?Joins? the Kitchen/, function (m, more) { return ' ' + (more || '') + '& ' + def.name + ' Join the Kitchen'; }) : g.name + ' & ' + def.name;
    });
    w.clue = tale(b.look, T.speaker || b.name, T.clue);
    g.id = 'gift-' + b.id; g.kind = 'gift'; g.boss = b.id; g.css = b.css;
    if (g.staff && CS.STAFF_DEFS[g.staff]) { CS.STAFF_DEFS[g.staff].boss = b.id; CS.STAFF_DEFS[g.staff].from = b.name; }
    CS.GIFTS.push(g);
  });
  // the galaxy's thank-you is told in the finale, just before THE END
  CS.FINALE.splice(CS.FINALE.length - 1, 0,
    ['Emperor Zorp', 'Zorp will visit. Zorp will bring friends. Zorp will sit at a table and eat with other people, like a person. Zorp will PAY.', { world: 'galaxy', cast: ['chef', 'alien'], hearts: true }],
    ['Madame Gossamer', 'My little girl! *hugs everybody at once* And you, chef. You must call me Mother. Mirebelly, dear, you have been marvellous. Shall I turn you back into a captain?', { world: 'clouds', cast: ['princess', 'fairy'], hearts: true }],
    ['The Big Frog of the Bog', 'Glorp. No thank you. Mirebelly has songs, and lunch, and friends. Mirebelly likes being a frog. *very quietly* ...Please may Mirebelly keep the rockets?', { world: 'clouds', cast: ['swamp', 'chef'], hearts: true }],
    ['', 'GIFT: The Princess Comes Home. ' + PRINCESS + ' greets your customers at the door: they wait 10% longer and tip 10% more.', { world: 'farm', cast: ['princess'], sparkle: true }]);
})(window.CS);
