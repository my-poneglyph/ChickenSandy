# Chicken Sandy — Sandwich Shift

![Good food, happy chicken: Biscuit frying chicken in his cosy farm kitchen](Images/banner.png)

An Overcooked-inspired restaurant game built with **Three.js**. You are a round
little yellow chick in chef's whites running the fry line of a travelling kitchen: take
the tickets, fry the chicken and the fries, stack the toppings and sauces, and get
the plate through the window before the customer walks out.

It plays as a **storybook campaign across twelve lands**. A hungry spaceship has
carried off **Princess Chicken Sandy**, the plumpest, loveliest, best-mannered hen in all
the Twelve Isles, who once told Biscuit that his chicken sandwich was the best she had
ever tasted. Biscuit has not stopped sighing since. So the kitchen goes on the road:
cook your way over every island, feed each island's boss, follow the golden feathers
she leaves behind, and become a chef worthy of the rescue.

![Princess Chicken Sandy meets Biscuit](Images/worlds/princess.jpg)

The look is a storybook kitchen: a polished marble checker floor, walls of real dressed stone, honey-oak cabinets with blue-and-white tiled worktops,
stone stoves with iron skillets over glowing coals, duckling banners and an arched
window onto whichever island you are on. Everything is built in code from smooth primitives
— rounded boxes, ellipsoids, cylinders — with painted procedural textures,
physically-based materials and filmic tone mapping. There are no image assets, no
build step, and no network calls at runtime.

A few touches worth knowing about:

* **The floor is polished.** Glossy marble tiles that catch the lights, under a real
  planar reflection with a Fresnel falloff, so it shines most across the room and
  least at your feet. The reflection costs a second draw of the scene, so phones skip
  it; add `?mirror=1` or `?mirror=0` to the URL to force it either way.
* **The walls are built, not painted.** Every wall is courses of individual stones
  standing proud of the mortar, with a plinth along the floor and an overhanging
  coping, all baked into one mesh per wall tile. The back wall stands tall; the side
  and front walls are kept low so they never hide the stoves and trays along them.
* **Food steams.** A pan puffs steam the whole time something is frying, more as it
  nears done and going grey as it starts to catch; a burnt basket smokes. Anything
  fresh out of the oil keeps steaming for a while wherever it ends up — on a
  counter, on a plate, or in someone's arms.

* **The shop keeps real time.** The kitchen follows your own clock: morning sun
  through the window, a golden sunset in the evening, and after dark a moonlit
  kitchen lit by its lanterns, with stars in the view. (The underground city and
  the galaxy keep their own hours.)
  Sunrise and sunset move with the calendar, so November evenings draw in early.
  The time shows under the shift clock (desktop) and on the start and pause cards.
  Add `?hour=21` to the URL to pin the clock for testing.
* **The HUD gets out of the way.** When the chef, or the station he is working, is
  under a panel (the held-item card, the hint line, the fryer gauges, the tickets
  or the thumb buttons), that panel fades almost to nothing until she moves on, so
  kit along the bottom of the kitchen is never hidden. The camera also frames the
  kitchen you own rather than the whole map, with room at the bottom for the front
  wall to scroll clear of the panels.

---

## Thanksgiving Chicken Sandy (every November)

From 1 to 30 November the game becomes **Thanksgiving Chicken Sandy**, with its
own menu:

| Station | Classic menu | November special |
| --- | --- | --- |
| Crate `K` | Raw chicken | Raw **turkey**, fried into a drumstick |
| Potato bin `T` + fryer | French fries | **Mashed potatoes**, cooked on the stove |
| Buns `B` | Sesame bun | **Dinner roll** |
| Lettuce `L` / Pickles `I` | Toppings | **Kale** / **Corn** sides |
| Mayo `M` / BBQ `Q` | Sandwich sauces | **Gravy** *or* **Cranberry** — never both |
| Cups `U` + Ketchup `Y` | Ketchup cups | **Pie crusts** filled with pumpkin: **pumpkin pie** |

The nine learning days are rewritten for the new dishes, the dining room gets
pumpkins, corn shocks and Thanksgiving chalkboards, a garland of autumn leaves
hangs in the kitchen, and the hills outside turn russet. It is the same kitchen
relabelled — every station keeps its tile and job — so your save, crew and layout
carry straight into the special and back out of it on 1 December.

Add `?season=thanksgiving` or `?season=classic` to the URL to force either menu.

---

## Running it

**Just double-click `index.html`.** It opens in your browser and plays. No Node, no
Python, no server required — Three.js is vendored in `vendor/` and every texture is
drawn in-canvas at load time.

If your browser is locked down and refuses to load local scripts, use a
single-file build instead. There are two, each pinned to one menu whatever the date:

```
ChickenSandy-standalone.html        the original chicken-sandwich menu
Thanksgiving-Chicken-Sandy.html     the November special
```

Same game, with Three.js and every source file inlined into one HTML file.
Regenerate both after editing the source with:

```bash
powershell -ExecutionPolicy Bypass -File build-standalone.ps1
```

There is also an optional local web server (uses the built-in Windows
`HttpListener`, no dependencies) if you'd rather play over `http://localhost`:

```bash
powershell -ExecutionPolicy Bypass -File serve.ps1
```

---

## Phones, tablets and Telegram

The game detects a touch device and switches to an on-screen control scheme:

* **Drag anywhere in the left half** for a floating analogue thumbstick — the stick
  appears where your thumb lands, so you never have to look for it.
* **USE / JUMP / DASH** buttons sit bottom-right under your other thumb. Holding
  JUMP still glides, and the JUMP button relabels itself `FLAP ••` → `GLIDE` as you
  spend flaps; DASH greys out while it's cooling down.
* **Pinch** to zoom, in the kitchen and on the world map, and **drag the right side** with
  one finger to look round the dining room. See [Camera views](#camera-views).
* The HUD switches to a compact layout: one thin stats row, a four-across ticket
  rail, then held-item and fryer read-outs. The rail's height is measured live, so
  the rows below it never collide with a fussy ticket.
* Camera, sound and pixel-size toggles move into the pause card (tap **❚❚**).
* Phones render at CSS resolution with a smaller shadow map and one less light.

Both orientations work, and the ticket rail is laid out differently in each.
Portrait has height to spare, so the rail runs across the top. Landscape does not —
a phone on its side is about 810x375, where a full-width rail costs a quarter of the
screen and covers the back of the kitchen — so below 470px tall the rail rotates into
a slim column down the left edge, the held-item card drops to the bottom, and the
thumbstick zone starts clear of the column. Same information, out of the play space.

Add `?ui=mobile` or `?ui=desktop` to the URL to force either layout for testing.

### Deploying as a Telegram Mini App

The game is a static site, so any HTTPS host works — GitHub Pages, Cloudflare Pages,
Netlify, Vercel, or your own server.

1. Upload either the whole folder (`index.html`, `src/`, `vendor/`) or just
   `ChickenSandy-standalone.html`, which is the entire game in one file and is the
   simplest thing to host.
2. In [@BotFather](https://t.me/BotFather): create a bot, then `/newapp` to attach a
   Mini App pointing at your HTTPS URL (or `/setmenubutton` for a menu-button app).
3. Open it from Telegram.

There is nothing to configure in the code. On load the game checks whether it is
running inside Telegram and, if so, calls `ready()`, `expand()`,
`disableVerticalSwipes()` (so dragging the thumbstick can't close the app), matches
the header and background to the game's palette, and follows Telegram's
`viewportChanged` events as the webview resizes. Jump, dash and USE also fire haptic
feedback. Outside Telegram none of that runs, and the Telegram SDK is only fetched
when the page is served over http(s) — opened from the filesystem the game makes no
network requests at all.

The game goes **fullscreen the moment it opens** (`requestFullscreen()`, Bot API 8.0),
which drops Telegram's header and hands the whole screen to the kitchen. For that to
happen at once rather than seconds later, the Telegram SDK is loaded the way Telegram
asks — in the `<head>`, before any other script — so `ready()`, `expand()` and the
fullscreen request run before the 3D scene has even started building. A client still
busy opening the app can drop the request, so it is made a second time 0.6s later if
we are not fullscreen by then. It is asked for on every Telegram client, not just
phones; one that can't do it answers `fullscreenFailed` with `UNSUPPORTED`, is not
asked again, and keeps the expanded layout. Telegram then floats its close and menu
buttons over the top-right of the canvas, so the HUD is kept inside the safe region:
`safeAreaInset` (the device's notch and home indicator) and `contentSafeAreaInset`
(Telegram's own chrome) are summed into the `--sat` / `--sar` / `--sab` / `--sal` CSS
variables that `#hud` is inset by, and re-read whenever the mode changes or the phone
rotates. Add `?tgfs=0` to the URL to opt out and test the windowed layout.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` / arrows | Waddle around the kitchen |
| `E` | Use the highlighted station |
| `Space` | Jump — press again in the air to **flap** (two flaps per jump) |
| `Space` (held while falling) | Glide down slowly |
| `Shift` | Dash |
| `Q` | **Feather Frenzy**, once learnt (the `FRENZY` button on a phone) |
| `R` | **Golden Fruit**, once won from Count Plumwing (the `FRUIT` button) |
| `T` | **Time Freeze**, once won from Sir Scoops-a-Lot (the `FREEZE` button) |
| Mouse click | Use a station you're standing next to |
| Mouse wheel | Zoom in and out |
| Right or middle drag | Slide the view, to watch the dining room |
| `C` | Switch camera — **Close** / **Overview** / **Behind** |
| `Esc` | Pause (also shows the how-to-play panel) |
| `M` | Mute |
| `P` | Cycle render resolution — full, ½ or ⅓, for a slower machine |

On a phone the same settings live in the pause menu (the `❚❚` button, top-left).
Phones render at 1× like the desktop; `PIXEL` there drops to 2×/3× if a slower
handset needs the frame rate back.

### Getting around

The chef is a chicken, so she moves like one. **Dash** (`Shift`) is a short burst
along your current heading with a ~1s cooldown — the fastest way across the kitchen
when three tickets are burning down. **Jump** (`Space`) clears roughly a counter's
height, and a second `Space` in mid-air is a **wing flap** that gives you more lift;
holding `Space` on the way down turns a drop into a flutter.

This is not just decoration: **counters are landable**. Collision is height-aware —
you only bump into a tile whose top surface is above your feet — so a well-timed hop
puts you on the island counter and lets you cut straight across the middle instead of
walking round. Walls are treated as infinitely tall, so no amount of flapping gets
you out of the shop.

The dash cooldown and your remaining flaps are shown in the bottom-left panel.

**Everyone is solid.** Biscuit and his helpers bump into each other rather than walking
through one another; an overlapping pair is pushed apart with a little sideways slip,
so two of them meeting head-on in a one-tile aisle step round each other instead of
wedging. Hop and you sail over a helper. Customers in the dining room do the same
among themselves.

### Levelling up

Biscuit earns **XP** for every order that goes out of the window (more for fussier
orders and for tips), and a chunk for a day that pays its way. Each level is a
**skill point**, spent in the shop under *Chef Biscuit*:

| Skill | Ranks | Per rank |
| --- | --- | --- |
| Quick Feet | 3 | +8% waddle speed |
| Hot Wings | 3 | Dash recharges 18% faster |
| Extra Flap | 2 | One more flap per jump |
| Long Neck | 2 | Reach stations from further away |
| Sizzle Sense | 3 | Food sits 12% longer before it burns |
| Charming Cluck | 3 | Customers wait 6% longer |
| Golden Feathers | 3 | +15% on every tip |
| Feather Frenzy | 3 | Active power: see below |
| Golden Fruit | 3 | The fruit's power lasts 3s longer |
| Never-Melt Cherry | 3 | The freeze lasts 4s longer |

**Feather Frenzy** (`Q`) is a burst of speed during which the queue stops getting
impatient: 7s at rank 1, up to 12s at rank 3, then a 50s recharge. Its meter sits
next to the dash and flap readout. The level and XP bar are top-right in the HUD.
Skills, like everything else, live in `src/config.js` (`CS.SKILLS`, `CS.XP`,
`CS.FRENZY`).

**Powers won from bosses.** Two of the bosses give you a power along with their
trophy. It works as soon as you win it, and skill points make it last longer (its row
in the shop is locked until then). Both recharge in 60s, and both are in `CS.POWERS`.

| Power | Won from | What it does | Lasts |
| --- | --- | --- | --- |
| **Golden Fruit** (`R`) | Count Plumwing | Food cooks three times as fast, nothing burns, tips are doubled | 10s, up to 19s |
| **Time Freeze** (`T`) | Sir Scoops-a-Lot | No customer loses any patience. The shift clock keeps running | 8s, up to 20s |

### Camera views

* **Close** (default) — third-person follow at a fixed angle, so the chef is the
  focus and you can actually see the food. Movement stays screen-relative.
* **Overview** — the whole kitchen and the queue in one fixed shot. Easiest to read
  when four tickets are live.
* **Behind** — true over-the-shoulder. The camera swings round behind the chef and
  `W` means "forward" rather than "north".

All three auto-fit to your window's aspect ratio and are clamped to the shop, so the
camera never drifts off into empty space when you're working a wall. Whatever the
view, the fryer gauges on the right always tell you what is in the oil.

**Any view can be zoomed and slid.** Pinch (or turn the wheel) to zoom, and drag with one
finger on the right (or the right mouse button) to look over the counter at the tables.
The view stops at the walls of the dining room. It eases back to the chef as soon as you
walk, while the zoom stays where you left it. A second finger that
lands while your thumb is on the stick is a look round, not a pinch.

**Phones get a fourth view — Kitchen — and only that one.** The three above all fit
the room by its *width*, and a portrait screen has so little horizontal field of view
that holding that width means backing off to around 53 units, which shrank every
station plaque to an unreadable smudge and left half the screen empty. Kitchen frames
the chef and the tiles around her instead, sits a little higher (pitch 1.14 rather
than 0.88), and lets the shop scroll past underneath. There is nothing to switch, so
the VIEW button is hidden on a phone.

The yellow outline shows which station `E` will act on, and the bar at the bottom of
the screen always spells out exactly what will happen — including *why* an action is
blocked ("Add a bun first", "That is burnt — bin it").

---

## How the line works

You can carry **one thing at a time**, exactly like Overcooked. Counters in the
middle of the kitchen are where you park a plate while your wings are busy.

1. **Plates** — grab an empty plate from the stack.
2. **Buns** — add a bun to the plate; this starts a sandwich.
3. **Chicken crate → Fryer** — raw chicken fries in about 7.5s, then you have ~7s
   before it burns. **Potato bin → Fryer** for fries: ~5.5s, then ~6s of grace.
   A floating bar above the fryer goes green while cooking, amber while it's sitting
   in the oil, and red once it's ruined. The early days are kinder: on 1-1 food
   sits twice as long before it burns, easing back to normal by 3-1.
   Lift the food out in your wings, or hold a **plate** and scoop it straight on. The plate
   can be bare or have its bun already: a bun can still go on afterwards.
4. **Toppings** — lettuce, tomato, pickles (hold the plate, press `E` at the tray).
5. **Sauces** — mayo and BBQ squeeze onto the sandwich, and hot sauce too once the dragon
   has shared it. Ketchup is
   cup-only.
6. **Cup dispenser** — take an empty cup, fill it at a BBQ / hot sauce / ketchup
   bottle, then add it to a plate for a side of sauce.
7. **Serving window** — hand the plate over. It's matched against every open ticket
   and scored against the one closest to running out.
8. **Trash** — bin anything burnt or wrong.

The 3D inset in the bottom-left corner shows the plate you're carrying, rotating, so
you can see the stack you've actually built.

### The customers

The people you are cooking for are the locals, and every island has its own: cows,
pigs and bunnies on the farm, gummy folk and gingerbread in Candy Land, crabs and
seals on the beach, moles under the city, penguins and yetis on the ice, little
dragons, cloud lambs, robots and three-eyed aliens. There are seventy kinds, all
original to this game. They run the whole loop in the dining room,
in view through the serving window:

1. **They arrive.** A customer appears on the porch outside, the shop bell rings, and
   they walk in through the front door in the back wall. The door sits directly
   behind the queue, so they come in and join the end of the line without a detour.
2. **They queue.** The line runs from the serving window back towards the door, and
   everyone shuffles up a place whenever the front of it clears.
3. **They order and wait.** At their spot they turn to face the window and idle.
   Under 30% patience a red `!` floats over them and they start fidgeting.
4. **They pay and leave.** A served customer does a happy hop, steps out of the line
   into its own exit lane — so they are not walking back through the queue — and
   goes out the same door. One who ran out of patience skips the hop and stomps out
   faster, shaking their head.

Characters are dealt so that no two customers in the queue at once are the same
(until the queue is longer than the roster), and the coloured square on each ticket
is that character's colour, so you can tell at a glance whose order is whose. Each
one is sized a touch differently off their seed, so two bunnies are not twins.

The roster is `CS.CRITTERS` in `src\/folk.js`: one line per kind, with its colours and
a handful of parts to pick from (ears, face, hat, horns, tail, shell, wings). Body,
arms and legs are the same rig for every character, which is what lets one walk cycle
drive all of them. Each world in `src\/worlds.js` lists the folk who live there.

### The lands outside

Outside the shop is the island: a path running right round the building, trees,
props and lamp posts that belong to the place, and one big landmark on the horizon (a
red barn, a gingerbread house, a lighthouse, a smoking volcano...). Off-duty locals
stroll the path, stop to wave at the shop, and step round each other.

The scenery kits are in `src/scenery.js` and the placing is in `src/grounds.js`. The
grounds are rebuilt only when the kitchen moves to another island. It is cheap enough
for a phone: the static scenery is merged into a handful of meshes, each stroller's
limbs are baked into one mesh per limb, phones get fewer strollers, and everything is
kept out of the floor reflection and the shadow pass.

### Tips

A customer served with time to spare leaves coins on the counter: the till rings, a
couple of gold coins arc onto the serving window and settle, and a gold toast names
who tipped. It is worth a bonus on top of the order, and the day-end card totals it
up on its own line.

Tipping is deliberately **not** a lottery. Below `tip.minLeft` of their patience
remaining nobody tips at all, and above it both the chance and the size scale with
how early you were — so it pays for a shop that stays ahead of its queue rather than
for luck. All four numbers are in `CS.TIP` in `src/config.js`.

The tip is also the only place the **combo** still shows up: it multiplies what you
are tipped, not what you are paid.

#### Ideas still on the shelf

* **Regulars.** A customer who was served well comes back next shift with a marker over
  them, tips more, and waits longer. One who walked out comes back impatient.
* **Per-species quirks** — the frog always orders sauce cups, the bear always wants
  fries, the mouse is quick to anger but tips double. The species table already has
  somewhere to hang this.
* **Decor as a multiplier.** The dining room is already dressed; let lanterns, signs
  and a swept floor raise a baseline happiness that lifts every tip a little.
* **Streak feedback in the room itself** — animals at the tables clapping, the door
  chiming more often as word gets round, a fuller queue when happiness is high.

### The world map

![The map](Images/worlds/map.jpg)

Between shifts Biscuit stands on the **world map**. Twelve lands, with five plates on each: four shifts and a boss. It is a place to run about in,
with the camera behind him: over the hills, round the trees, through the shallows and up the rainbow on foot.

| Where | Lands | How you get there |
| --- | --- | --- |
| The first continent | Buttercup Farm, Chicken Sandwich City, Swampy Valley | You start here |
| The second continent | Sunny Shell Beach, Candy Land, Moonmoss Graveyard | By boat |
| The third continent | The Drowsy Dunes, Frostbite Isle, Thunder Mountain | By boat |
| A volcano island | The Ember Realm | By boat |
| Up in the clouds | Fairywisp Heights | Up the rainbow |
| Across the galaxy | The Gravy Way | On the Big Frog of the Bog, once Madame Gossamer has turned him into a spaceship |

Small islands lie in the ocean between them. The waves roll right across it, and close up the
water goes from clear shallows over sand to deep dark blue.

| | Keyboard and mouse | Touch |
| --- | --- | --- |
| Run | WASD or arrows | left thumb |
| Look around | drag (`Q` to look ahead) | drag on the right |
| Zoom | wheel | pinch |
| Jump, flap, glide | `Space`, again in the air, hold | JUMP |
| Dash | `Shift` | DASH |
| Cook, talk, open, sail, fly | `E` | USE (its word changes to suit) |
| Whole map | `Tab` | WHOLE MAP, or tap the small map |

* A tall light stands on the newest plate, and the small map shows where he is.
* Every land hides **three golden eggs** ($3 each). Find all three and its **treasure
  chest** opens ($15). Three locals stroll about with hints and gossip.
* Chickens float, so ponds and shallows are for paddling. Lava is not.

* Serve **at least one customer** on a shift and the way to the next plate opens.
* **Feed the boss** on the fifth plate and the fog blows away from the next land.
  Until then it is hidden: no name, no peeking.
* **Every plate you have reached can be replayed** whenever you like, and keeps your
  best star rating.
* Keep zooming out and the view lifts off into the **whole map**, where you can zoom and
  drag too. Zoom back in to land beside Biscuit.
* `WHOLE MAP` zooms out to see all twelve: pick any land you have reached and
  `GO HERE` whisks him over. `STORY` replays the scenes you have seen.

### The twelve lands

Each island has its own ground, light, sky, landmark, kitchen colours, customers and
key of music, and bends the kitchen in one small way.

| # | Island | What is different | Boss | Trophy | Gift |
| --- | --- | --- | --- | --- | --- |
| 1 | **Buttercup Farm** | Home. Learn the ropes | **The Henhouse Herd**, Dowager Duchess Bertha and her flock | The Golden Egg: customers wait 5% longer | **Clucky** the hen and **Nibbles** the mouse join |
| 2 | **Chicken Sandwich City** (underground) | Tips 15% bigger, 5% less patience | **Mayor Clubb**, Lord Mayor, three buns high: fully loaded orders, and **doubles** (two buns, two chicken) that nobody else asks for | The Key to the City: one more customer in the queue | **Spud** the fry cook and **Dilly** the pickle join |
| 3 | **Swampy Valley** | Food sits 15% longer | **The Big Frog of the Bog** (Old Mirebelly, Baron of the Bulrushes): buries a station in mud | The Lucky Lily: customers wait 5% longer | **Sprout** the lettuce and **Dottie** the ladybird join |
| 4 | **Sunny Shell Beach** | Customers wait 10% longer | **Stella Maris**, Queen of the Coral Opera | The Singing Shell: food sits 8% longer | Stella's Encore: Feather Frenzy recharges 30% faster, plus a skill point. **Squish** and **Barnaby** join |
| 5 | **Candy Land** | Tips 10% bigger | **King Gobstopper**: splats a station with caramel | The Everlasting Lolly: tips 5% bigger | **Dollop** the tomato and **Mallow** the marshmallow join |
| 6 | **Moonmoss Graveyard** | You fall more gently | **Count Plumwing**, the Midnight Fruit Bat: sends a little ghost to sit on a station | The Golden Fruit: a new power (`R`), 10% more patience, food sits 10% longer | **Button** the runner joins |
| 7 | **The Drowsy Dunes** | Cooks 8% faster, burns 10% sooner | **Queen Nefertitbit**, the sphinx: long, exact orders | The Sun Hourglass: food sits 10% longer | The Royal Ledger: helpers' wages 20% less |
| 8 | **Frostbite Isle** | Cooks 8% slower, burns 20% later | **Sir Scoops-a-Lot**, Knight of the Frozen Bridge: freezes a station | The Never-Melt Cherry: a new power that freezes patience (`T`), customers wait 6% longer | Knighthood: every skill one rank higher, plus two skill points |
| 9 | **Thunder Mountain** | Dash recharges a third faster | **Billy Voltage**, Court Jester to the Storm King: short fuses | Lightning in a Bottle: fryers 5% faster | Juggling Lessons: helpers work 20% and walk 10% faster |
| 10 | **The Ember Realm** | Cooks 15% faster, burns 20% sooner | **Ignatia**, the Dragon Duchess: BBQ sauce on everything | An Ember Scale: fryers 8% faster | The Dragon's Hearth & Hot Sauce: a free fryer, and hot sauce joins the menu. **Cinder** the baby dragon joins |
| 11 | **Fairywisp Heights** | Floaty jumps, tips 10% bigger | **Madame Gossamer**, the fairy godmother: turns a station into sparkles | The Wishing Wand: tips 10% bigger | Fairy Lights: the dining room is six points happier |
| 12 | **The Gravy Way** (galaxy) | Every hop is a moonwalk | **Emperor Zorp**, the alien: beams a station away | The Best Chef in the Universe: a bit of everything | The Princess Comes Home: 10% more patience and tips |


Everything about an island is one entry in `CS.WORLDS` in `src/worlds.js`; the route through them, and how hard each boss's feast is, comes from its place on the road. Each boss's tale and gift are in `src/tales.js`.

### The shifts

Each shift has a length, a rent and a queue size, and earns one to three stars
depending on how far past your outgoings you land.

The menu grows **one thing at a time**. A new kitchen has only plates, buns, chicken,
fryers and counters; every other station is plain wall until its day comes, and tickets
never ask for anything that has not arrived. The first shift with something new points
it out, and puts it on every other ticket.

| Level | New | Level | New |
| --- | --- | --- | --- |
| 1-3 | Fries | 3-1 | Tomato |
| 1-4 | Lettuce | 3-2 | BBQ sauce |
| 2-1 | Cheese | 5-1 | Fully loaded sandwiches, and ketchup cups once Squish can be hired |
| 2-2 | Pickles | 5-2 | BBQ cups, once Barnaby can be hired |
| 2-3 | Mayo | | |
| | | 11-1 | Hot sauce, the dragon's gift |
| | | 11-3 | Hot sauce cups |

The table is `CS.UNLOCKS` in `src/config.js` (November has its own in `src/season.js`).
From 3-2 one smooth curve runs all the way to the galaxy: rent climbs from $22 to $68,
tickets arrive faster and tempers shorten, and a fifth ticket joins the rail at 9-1.
Within a single shift the pace also ramps up, so the last minute is a very different
thing from the first.

### The tutorial

The first shift opens with a lesson from Biscuit (`src/tutorial.js`): fry a chicken,
build the sandwich, serve it, with a bouncing arrow on whatever is next. Along the way
he explains the cooking timer, the customer's patience, the till, tips, rent and the
shift clock. Every clock holds still until he has finished and nothing can burn. The
first trip to the shop has a short tour too, with $10 of pocket money to spend on the
Lucky Apron. Both can be skipped, and `TUTORIAL` on the title screen or on the card for
level 1-1 plays them again.

**You never lose money you have already earned.** A shift that does not cover its rent
and wages simply banks nothing. You can cook any shift again to save up, and the only
thing that starts over is `NEW STORY` on the title screen, when you ask for it.

Saves from before the world map are carried over: your wallet, crew, kitchen, chef level
and trophies are kept, and Biscuit starts on the map about as far along as before. Saves from
when Candy Land came before the beach are carried over too, with nothing you had won taken away.

### The bosses

![Sir Scoops-a-Lot of Frostbite Isle](Images/worlds/boss.jpg)

![All twelve bosses](Images/worlds/bosses.jpg)

On the fifth plate of every island somebody enormous comes to be fed. There are no
ordinary customers. The boss's **courses** go onto the rail a few at a time as gold
tickets. Each one you serve flies over the counter into its mouth and fills its
**hunger meter**. Let a course go cold and it roars, shakes the kitchen, and gets
hungrier: the meter drops by one.

* **Fill the meter before closing** and it pays a **bounty**, tells Biscuit what it saw
  of the princess, and the first time leaves a **trophy**: a permanent perk.
* **Run out of time** and it is still hungry. You keep every penny you took (there is
  no rent on a boss plate) and can try again or go and get stronger.

Because the boss stands behind the kitchen's tall back wall, the hunger panel carries
a live **boss cam**. A station that has been caramelled, frozen, buried or beamed up
refuses the chef and the helpers alike for a few seconds, and it is never a fryer with
food in it.

The shared behaviour is in `src/bosses.js`, most of the models are in
`src/bossmodels.js`, and the numbers and lines are in `src/worlds.js`.

### The story

The opening is a short animated film in twelve scenes: a golden bun coach, a swoon that
only happens inside Biscuit's head, a princess with stars in her eyes, a ship of starlight,
and one round window with the whole galaxy behind it. After that come a few words on
arriving at each island and, for every boss, a tale of about a minute in two scenes
(`src/tales.js`). Every boss is royalty of some sort, and every one has lost something:
Bertha's Sunday Suppers, the Mayor's corner shop, the frog's song, the king's birthday
toastie. The first time Biscuit reaches a boss, they tell him what is missing; once they
are fed, the food brings it back, they send a helper or a gift in thanks, and they point
him on toward the princess.

`src/film.js` directs the scenes (who stands where, what they do, where the camera is) on
the sets in `src/sets.js`, with the cast from `src/story.js`. To direct a new one, add a
function to `SHOTS` and name it as a page's `shot` in `src/worlds.js`. Scenes can be
skipped, and play once; the map's `STORY` button plays them again. After the
rescue the princess walks the map with Biscuit.

---

## The money

The till is the score. Every item has a price on the menu board and that is what it
fetches, every time — being quick does not make a sandwich cost more. What speed buys
you is **throughput** (more customers through the door before closing) and **tips**.

| | |
| --- | --- |
| Chicken sandwich | $5.50 |
| Each topping | $0.50 |
| Each sauce | $0.40 |
| French fries | $2.20 |
| Sauce cup | $1.00 |

Money also goes *out*. Food you bin was bought with real money, so a burnt basket
costs you the stock as well as the time, and a customer who walks out takes the prep
that was already in flight with them. Anything still sitting on a counter when the
shutters come down is written off too. All of it is in `CS.PRICES`, `CS.FOOD_COST`
and `CS.WALKOUT_COST`.

A plate only matches a ticket if it's **exact** — same toppings, same sauces, same
number and kind of sauce cups, fries present or not.

At closing time you get an itemised receipt: sales by line, tips, waste, then rent
and wages off the bottom. Where the money came from is the thing that tells you what
to buy next.

## The shop

Between days you are in the shop, spending the profit. Here's what you can buy:

* **Equipment** — fitted the moment you buy it. Vented Baskets and Twin Burners take
  15% off the fryer clock each (and compound); a Thermostat buys you half again as
  long before a basket burns; a Waiting Bench makes customers 12% more patient; Deep
  Trays fit a fourth sauce cup on a plate; a Roadside Sign adds a customer to the
  queue.
* **Kit** — buying one drops it in the tray; you place it yourself in the kitchen
  editor. Only **fryers, prep counters and plate stacks** can be bought more than
  once. Every other station (crates, trays, bottles, the cup dispenser, the bin,
  the serving window) is one-of-each and shows `IN KITCHEN`, because a second
  ketchup bottle only adds walking.
* **The Dining Room** — decor that makes customers happier (see below).
* **The Kitchen** — the kitchen no longer grows: a bigger floor only meant more
  steps between stations. See *The compact kitchen*.
* **Helpers** — listed first, since hiring is the biggest decision before a day. See
  below.
* **Chef Biscuit** — spend skill points; see *Levelling up*.

Everything is saved to `localStorage` under `chickenSandy.shop.v1` the moment it
changes, so the shop is still there when you come back. Telegram webviews can clear
storage, so treat it as durable rather than permanent. `NEW STORY` on the title screen
wipes it.

### The compact kitchen

Every new shop starts in an 11 x 7 kitchen: the fryers down the west wall, the
crates and bins along the south, the trays, cups and ketchup down the east, the
bottles beside the window, and the plates, buns and prep counters in the middle. It
carries exactly the same stations the old 13 x 9 room did, with far less walking
between them.

A save from before this keeps its old kitchen (and any Back Room or East Wing it
bought) until you take **Renovate: The Compact Kitchen** in the shop. It's free.
Every station is set out in the compact layout, the wings are bought back for what
they cost, and any kit the compact room has no spot for (a fourth fryer, extra
counters) goes in the tray to place yourself.

### The dining room

The shop grows out front instead. Every piece of decor has **happiness** points
(the ♥ in the shop). Each point makes every customer wait 1% longer and tip 2% more,
and every boss trophy you have won adds one more.

| Upgrade | ♥ | What it does |
| --- | --- | --- |
| Grand Dining Hall | 2 | Knocks through the east wall for a bigger room |
| Tables & Chairs | 2 | Four tables. Happy customers sit down to eat before leaving |
| Cushioned Chairs | 1 | Royal-blue velvet seats |
| Tablecloths | 2 | Checked cloths (autumn red in November) |
| More Tables | 2 | Four more, to fill the Grand Hall |
| Potted Plants | 1 | Ferns and lemon trees in the corners |
| Floors | 1–3 | Oak parquet, royal carpet or polished marble |
| Wallpaper | 1–3 | Blue damask, harvest stripe or rose garden |
| Slushie Bar | 3 | Three swirling slushie tanks by the back wall |
| Pom the Slushie Server | 2 | A bunny who walks free slushies out to the queue |
| Golden Princess Statue | 4 | Princess Chicken Sandy in gleaming gold on a marble plinth |

**Pom** picks whoever in the queue is closest to giving up and hands them a slushie.
That customer gets back over a fifth of their patience, holds the slushie while they
wait, and tips 25% more. Pom is paid like the kitchen crew, a 5% share of the takings
($1 minimum).

You can own several floors and wallpapers and swap between them for free. Only the
one on show counts towards happiness. **Boss trophies** go in a cabinet against the
back wall as you win them, no purchase needed.

Once there are tables, a happy customer with a seat carries **what they ordered** over and
sets it down. The sandwich goes bite by bite, with the fries and dips, and a bar over their
head fills as they get through it.

Furniture is laid out automatically around the queue's lane. If you move the serving
window, the tables and the bar move to keep the door clear.

### Hiring

Twelve helpers, **one for every task**, and all with the sense to save a burning basket. Each
is sent by a boss, and can be hired once that boss has been fed.
A thought bubble over each one's head shows what they are working on, and turns
amber if they are stood holding something with nowhere to put it. Whoever is on the
payroll is named on the day card before you open.

| | Task | Sent by | Hire | Wage | Quirk while cooking |
| --- | --- | --- | --- | --- | --- |
| **Clucky** the hen | Chicken | The Henhouse Herd | $95 | 7%, min $1.50 | Pecks at the pan and flaps |
| **Nibbles** the mouse | Cheese | The Henhouse Herd | $60 | 2%, min $0.50 | Saws away, tail swishing |
| **Spud** the potato | Fries | Mayor Clubb | $85 | 7%, min $1.50 | Shimmies and shakes the basket |
| **Dilly** the pickle | Pickles | Mayor Clubb | $65 | 2%, min $0.50 | Plays the jars like maracas |
| **Sprout** the lettuce | Lettuce | The Big Frog of the Bog | $60 | 2%, min $0.50 | Pirouettes, scattering leaves |
| **Dottie** the ladybird | Tomato | The Big Frog of the Bog | $70 | 2%, min $0.50 | Chops so fast she hovers |
| **Squish** the bottle | Ketchup cups | Stella Maris | $75 | 2%, min $0.50 | Squashes flat, springs up, squirts |
| **Barnaby** the bear cub | BBQ, sandwiches and cups | Stella Maris | $85 | 2%, min $0.50 | Big smoky brush strokes |
| **Dollop** the tomato | Plates and buns | King Gobstopper | $65 | 4%, min $1.00 | Flips the bun and jumps to meet it |
| **Mallow** the marshmallow | Mayo | King Gobstopper | $70 | 2%, min $0.50 | Whisks and wobbles in circles |
| **Button** the mushroom | Serving | Count Plumwing | $150 | 8%, min $2.00 | Bows low and sweeps the plate through |
| **Cinder** the baby dragon | Hot sauce, sandwiches and cups | Ignatia | $160 | 2%, min $0.50 | A deep breath, then a whoosh of flame |

The quirks, and the looks of the seven specialists, are in `src/crew.js`. A quirk plays for as long
as a helper is cooking: `flair` seconds at a tray or bottle, or the whole time a basket is in the oil.
In November, Nibbles, Dottie and Cinder have the month off, unpaid: their stations are not on the menu.

The wage is **a share of the day's takings**, not a flat fee. A flat wage punished
exactly the days you could least afford it — a slow shift still owed the full amount.
Now they earn their keep out of what they helped bring in: cheap while the shop is
small, worth real money once it is busy, and never the reason a bad day gets worse.

In order of urgency, a hand will:

1. **Save a basket before it burns** — anybody's, yours included — a beat after it
   dings, unless you are stood right by it with your wings free. An empty-handed hand
   drops whatever errand it is on to do this, and one minding its own basket will go
   too if its own has plenty of time left.
2. **Bin anything burnt**, in a pan or on a counter, so a fryer is never left blocked.
3. **Make what the tickets are short of** in their trade.

Finished food goes **straight onto a plate** on a counter when a ticket wants it
there, and otherwise onto the free counter nearest the serving window, so you always
know where to look. Between them they can put together a whole plate — Dollop sets
out the bun, Clucky drops the chicken on it, the specialists add their toppings, sauces and cups
(several can work on one sandwich at once) and Button carries it out — though a full crew costs real wages.

The rules that keep them out of your way:

* **Nothing is ever put down on top of something else, and nothing good is ever
  thrown away.** A counter or fryer is checked again the moment a hand arrives,
  because you may well have used it while they were walking over; if it is taken
  they find another. A hand with nowhere to put food keeps hold of it and waits.
* **Every plate is built for one ticket.** Each plate in the kitchen — yours first,
  then any in a helper's arms, then the counters — is paired with the open ticket it
  is closest to becoming, and no two plates share a ticket. A hand only adds what
  *that* ticket still wants, so one mayo order means mayo on one sandwich, not on
  every bun on the pass. A bare plate (no bun) is set out for a fries-and-dips order.
* **Raw food never goes on a counter.** If the fryer a hand was heading for gets
  taken, they wait for another, and if none comes free they put the chicken or
  potatoes back in the crate (no cost).
* **Loose food gets plated.** Fries, chicken or a filled cup left on a counter are
  carried onto the plate whose ticket wants them, so the counters never silt up.
* They never take the last free counter for anything that is not urgent. Only the
  runner touches the serving window, and only its own specialist puts a topping or
  sauce on — and only ones an open ticket is still asking for.

* **Last call.** With less than 20 seconds on the clock nobody takes raw chicken or
  potatoes out of a crate, because they would never be served in time. Hands still
  finish, plate and serve what is already going (`CS.LAST_CALL`).

Work is **demand-driven**: a hand reads the live ticket rail and nets it against
everything already in the pipeline — on the counters, in the fryers, in your wings,
in another hand's arms, or already on a plate — and only starts a job if the shop is
actually short. So two hands never cook the same portion of fries, and nobody cooks a
second one because you plated the first. Counters and fryers are claimed by whoever
is heading for them, so two hands never race for the same spot.

Training makes them quicker on their feet or at a station. It never gives them somebody else's task. The wage does not
go up, so training is usually better value than a second hire.

Paths are a breadth-first flood over open floor, recomputed per trip rather than
cached, because the layout is editable and a cached graph would go stale the moment
you moved a counter.

Helpers keep out of each other's way. Each has an idle spot of its own near the
stations it works, where it also starts the day, and walks back to it along a proper path. A hand picks a side of a
station nobody else is planted on. A waypoint counts as reached once a hand is near
it, so two helpers following the same route don't shove each other off it forever.
If a hand stops making progress, it replans around everyone in the way. If there
is no way round, the one carrying nothing (or the later hire) steps aside, and the
chef always has right of way.

### The kitchen editor

`KITCHEN` in the shop opens a grid of the whole floor, drawn to match the 3D kitchen:
marble floor tiles, stone walls, and on each station tile a little picture of the real
station model, rendered once when the editor first opens (hover a tile for its name).
Tap something to pick it up, tap a tile to set it down; legal tiles light up green while you are holding
something. Wall-mounted kit (fryers, crates, trays, bottles, the serving window) goes
on a boundary wall, prep counters and plate stacks go on open floor, and a bin is
happy either way. Move the serving window and the queue and the front door move with
it.

Nothing is written until you press `DONE`, and `DONE` stays locked while the layout is
unplayable — if you wall yourself off from the fryers it tells you how many tiles are
stranded instead of letting you save it. `CANCEL` puts everything back.

Land you have not bought is `~` in the grid: solid, and drawn as nothing at all. The
grid is always the same size whatever you own, which is what keeps the world origin
(and every constant derived from it) still when a wing opens up.

---

## Project layout

```
index.html                    page, HUD markup and all the CSS
vendor/three.min.js           Three.js r128 (vendored so it runs offline)
src/
  platform.js                 touch/mobile detection, viewport sizing, Telegram
  touch.js                    on-screen thumbstick and action buttons
  config.js                   base map, recipes, timings, prices, shop catalogue
  season.js                   the November Thanksgiving menu, relabelling the same kitchen
  daylight.js                 real-world time of day: sun, sunset, moonlight, lanterns
  worlds.js                   the twelve lands: looks, perks, shifts, bosses, trophies
  folk.js                     the customers: every species and the rig that builds them
  scenery.js                  trees, props and landmarks for each island
  layout.js                   the live editable grid: bounds, expansion, validation
  economy.js                  wallet, daily ledger, upgrade modifiers, the save file
  textures.js                 procedural painted textures (stone, oak, oil, breading…)
  models.js                   smooth-primitive builders: chef, customers, staff, food, signs
  mirror.js                   the polished floor: a planar reflection with Fresnel falloff
  pace.js                     frame pacing: shadows and reflection take turns, quality steps down if slow
  crew.js                     the specialist helpers, and every helper's cooking quirk
  dining.js                   the dining room: decor, tables and seats, slushie bar and Pom
  world.js                    kitchen construction, stations, lighting, sparks and steam
  interact.js                 item data + resolve(): the single "what does E do" rule
  orders.js                   customer lifecycle, tickets, order matching, tips
  staff.js                    assistant pathfinding and the job board
  bosses.js                   the bosses: reactions, tricks, hunger meter, boss cam
  bossmodels.js               the boss models
  story.js                    the story's cast: Princess Chicken Sandy herself
  sets.js                     the story's sets: skies, lands, deep space, coach and ship
  film.js                     the story scenes: acting, cameras and thought bubbles
  worldmap.js                 the world map: continents and ocean, running about in it, eggs, boats, the frog ship and fog
  wander.js                   what the locals on the map have to say
  nature.js                   leaves, feathers, water, fog and everything the wind moves
  hens.js                     hens, the princess's face, and soft plush down
  melt.js                     melts the bosses' parts into one smooth skin
  life.js                     butterflies, birds and the other wildlife
  grounds.js                  the island outside the shop, and its strollers
  ui.js                       ticket rail, held-item card, hint line, screens
  shop.js                     the between-shifts buy screen
  editor.js                   the drag-and-drop kitchen grid
  audio.js                    WebAudio SFX plus the four-voice music engine
  game.js                     renderer, camera, player, main loop, the till
build-standalone.ps1          bundles everything into the two single-file copies
serve.ps1                     optional zero-dependency local server
index.prototype-backup.html   your earlier prototype page, kept just in case
```

### Tweaking it

Nearly everything worth changing lives in `src/config.js`:

* `CS.LEVELS` — the nine learning shifts: length, rent, queue size, spawn and patience
  ramps, and which ingredients may appear. `CS.levelFor(n)` in `src/worlds.js` turns a
  level number (1 to 60) into a shift, and generates everything after those nine.
* `CS.MAP` — the kitchen layout as ASCII art. Each character is one tile; the legend
  is in the comment right above it. Move a fryer, add a counter, widen the room —
  the world, collision, station labels and camera framing all derive from this.
* `CS.COOK` — fry times and burn grace periods.
* `CS.SCORE` / `CS.STARS` — payouts, combo behaviour, star thresholds.

Movement feel lives at the top of `src/game.js`: `GRAVITY`, `JUMP_V`, `FLAP_V`,
`MAX_FLAPS`, `GLIDE_FALL`, `DASH_SPEED`, `DASH_TIME`, `DASH_CD`. The chef's poses are
all in one function, `animateChef()`, which blends standing, walking, sprinting,
airborne and flapping.

### The music

`src/audio.js` synthesises everything; there are no audio files. The music is
an original eight-bar piece in the style of a 16-bit storybook town theme, and each
island plays it in a key of its own:

* a **harp** running rising arpeggios across two octaves, each half-bar starting a
  chord tone higher so the bar climbs rather than repeats;
* a breathy **flute** carrying the melody, with a slow-onset vibrato and a puff of
  breath noise on each note;
* **pizzicato bass** and a soft, detuned **string pad**;
* a progression that leans on major sevenths and the Lydian colour of IV(add9):
  **Cmaj7 - F(add9) - Em7 - Am7 - Dm7 - G7 - Abmaj7 - Bbmaj7**. It turns home through
  the **bVI - bVII - I** cadence, the move that makes anything sound like a victory;
* a **glockenspiel** doubling the melody an octave up on alternate passes.

It has two moods and never restarts when switching between them. **Calm** plays in
the shop, on the day card and at the menus: no brushes, and the flute sits out every
other pass. **Shift** plays during the day and adds everything, including a light
brushed backbeat. The first time round the flute rests, so each shift opens quietly.

Notes are queued ahead against `ctx.currentTime` by a lookahead scheduler rather than
fired one at a time from `setInterval`, which is what keeps the timing steady — and
the queue is 1.4s deep so a backgrounded tab, where timers are throttled to roughly
one tick a second, does not punch holes in the loop.

### The sound outside

Under the music, on its own quiet bus, the grounds have an ambience: trickling water,
the odd droplet, and birdsong every few seconds. Thunder Mountain rumbles.

Every kind of customer has a **voice**: a moo, a bleat, a ribbit, a gummy boing, a
penguin's honk, a robot's beeps, an alien's warble and so on.

A stroller calls out when they stop to wave at the shop, quieter the further they
are from the camera. A served customer calls out happily as they leave. Calls are
rate-limited, so a crowd never turns into a choir.

### Jingles

The one-shots are synthesised the same way:

* `doorbell()` is the brass bell over the shop door, rung by each arrival.
* `cash()` is the till: a key press, the bell inside the drawer, the drawer hitting
  its stop and change rattling in. It plays when a customer pays.
* `coins()` is the loose change of a tip landing on the counter.
* `victory()` ends a day that paid its way: a quick climb, a held chord, then the
  bVII - I turn home.
* `levelUp()` is a harp glissando and a bell, for a level-up or a skill learnt.
* `spell()` is a rising rush of air under shimmering bells, for Feather Frenzy.
* `bite()` and `freeze()` are the golden fruit's crunch and the cherry's icy chime.

To retune the music, `PROG` is the progression, `TUNE` the flute's melody and `BPM`
the tempo; each instrument (`strings`, `harp`, `pizz`, `flute`, `glock`, `brush`) is
a short function of its own, and `scheduleStep` decides what plays on which
sixteenth. The voices are in `VOICES`. `CS.audio.debug()` returns the live
`AudioContext` and gain nodes so the mix can be metered with an `AnalyserNode`
instead of judged by ear.

### Draw calls

Phones are limited by how many separate meshes they draw per frame, so the game
merges meshes wherever it can (see the top of `src/models.js`):

* **`CS.batchStatic`** runs at the end of every kitchen build and merges every
  opaque mesh that shares a material into one, wherever it sits. The only things it
  skips are the fryer glow and coals and the hearth flames, which animate. The
  kitchen went from ~600 meshes to under 100.
* **`CS.bake`** merges meshes that share a parent and a material. The chef,
  customers, helpers and every food item go through it. Each limb is still its own
  pivot and keeps its own materials, so nothing looks or animates any differently.
* Baked geometry is not shared, so **`CS.dispose`** returns it to the GPU wherever a
  model is thrown away: a plate served, a customer gone, the kitchen rebuilt.
* Because the kitchen's meshes are merged, a mouse click no longer raycasts to a
  station's mesh. It is met with the worktop plane (y = 1) and goes to the nearest
  station instead.

Altogether a phone frame went from about 1,200 draw calls to about 270.

### A note on colour

The renderer deliberately does **not** apply an sRGB output encode. Every colour in
the game is authored as the value it should appear on screen, and re-encoding them
washed the reds and oranges out to pastel. If you turn `renderer.outputEncoding` back
on, expect to re-tune every colour and light in the project.

`CS.game.teleport(col, row)` is available from the browser console as a debug helper
for jumping straight to a station while testing. `CS.game.jump(n)` opens level `n`
(1 to 60, every fifth one a boss) and `CS.game.openMap()` opens the map.
