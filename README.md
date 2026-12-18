# ABYSSAL LEDGER

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000?ref=kk8gvjx9)
[![current rank](https://make.fun/badge/best-card-game-20261218-0000/bigD90girth/abyssal-ledger/rank.svg)](https://make.fun/c/best-card-game-20261218-0000?ref=kk8gvjx9)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/bigD90girth/abyssal-ledger/reward.svg)](https://make.fun/c/best-card-game-20261218-0000?ref=kk8gvjx9)

Every debt sinks eventually. Down at 10,900 metres there's a keeper
who writes them all into a ledger, and the only way to get your page
torn out is to beat the trench at its own game: cards, committed
face-down, in water so black the creatures have to make their own
light.

You hold six cards and a little pool of Oxygen. Three trenches sit
between you and the thing across the table — Lantern Shelf, Black
Smoker, Hadal Floor — and each round you slide cards into them face
down, paying Oxygen, guessing where the rival's weight is. It tells
you some of that, honestly: how many cards it committed, which trench
is heaviest. What it doesn't tell you is that it's been watching.
Lean on Glow cards for a few rounds and it starts bringing Fang,
because Fang bites Glow. The game says so, right on the screen, in
the same breath as the telegraph: READS YOU.

Or you can stop guessing. Spend one Oxygen on a sonar ping and a
face-down rival card flips face-up, rings still travelling out from
it, and you may shift one of your own committed cards to another
trench before anything is settled. The ping is not free, though.
It echoes. The rival gains +1 in the trench you pinged, and if the
card you exposed is GLIMPSE it draws an extra card next round for
having heard you. Knowing what is down there is worth something.
It is not worth everything, and the game makes you price it every
round.

Then you hit SURFACE! and everything flips at once.

## What's in it

- **48 illustrated deep-sea cards.** Twelve per suit, every creature
  drawn as inline SVG in the code — anglerfish with their lanterns,
  gulper eels, vampire squid, dumbo octopuses, yeti crabs, tube worm
  colonies, giant isopods. The top two of each suit wear a gold frame,
  and each suit ends in a Leviathan: of Teeth, of Lanterns, of Tides,
  of Armour. No image files anywhere.
- **A counter wheel that never leaves the screen.** Fang beats Glow,
  Glow beats Current, Current beats Shell, Shell breaks Fang, and a
  countering card is worth +2. It's on the title screen, it's beside
  the trenches while you play, and the suits are told apart by colour
  and glyph, never by text alone.
- **Combos, all of them computed and shown.** A School of same-suit
  cards, a Run of three consecutive values, a Royal Pair in one
  trench, and trench Pressure that rotates every round and is written
  on the lane it favours. The combo panel stays up during the duel,
  and every trench total breaks down into its named parts.
- **Keywords that actually fire.** STRIKE adds damage when its trench
  is won, MEND heals, GLIMPSE draws, BULWARK holds when outnumbered,
  SWIFT refunds Oxygen. The battle log names each trench result, card
  by card, so a loss reads like an autopsy instead of a shrug.
- **Sonar ping, the decision the rest of the game hangs on.** Press
  P, pick a trench, pay 1 Oxygen: one face-down rival card turns
  face-up with a SONAR tag and its rings, and you earn one shift —
  click a card you already committed, then the trench it should
  have been in. The banner names what you found and, when one of
  your committed cards counters it from the wrong trench, says so.
  Against that sits the echo: rival +1 in the pinged trench when
  the round settles, named SONAR ECHO in the breakdown and the log,
  and a pinged GLIMPSE card pays the rival an extra draw. Ping
  twice and both echoes stand. The Oxygen pool is shared, so a
  ping is also a card you did not commit.
- **A hint search, not a hint button that guesses.** Press H and the
  game evaluates every placement of your hand across the three
  trenches within your Oxygen — 4,096 lines — against what the
  rival's telegraphed intent predicts. The best line gets named in a
  banner with projected scores, and the cards it wants wear HINT and
  COUNTER badges in your hand. Ping first and the search stops
  guessing at the trench you opened: the revealed card enters the
  maths at its exact score, counter bonuses against its suit count
  for real, and the echo is added to the rival's side before the
  best line is chosen.
- **A campaign of four named leviathans, down a ladder you can read.**
  I Shallows, 200 metres: Vex, the Lantern Widow, 24 Life, 45% skill.
  II Twilight, 2,400 metres: Old Brineback. III Midnight, 4,800
  metres: the Smoker Saint. IV Hadal, 10,900 metres: Hadal, Keeper
  of the Ledger, 38 Life, 92% skill, four extra royals in its deck.
  The zone, depth, Life, Oxygen and skill sit on the title screen and
  the campaign cards, stars mark clean wins, and later trenches stay
  locked until you earn them. Easy, Normal and Hard. Each rival keeps
  its own portrait, too: the Widow among her lanterns, Brineback
  under his barnacled arch, the Saint haloed over his vents, Hadal
  crowned over the ruled lines.
- **You draft your deck between duels.** Win, and the game offers
  three cards — one always a gold royal, the rest value 5 or better,
  the whole offer leaning toward the suit that counters whoever is
  waiting below. Take one (click, or keys 1–3) and it goes into your
  deck for good: 48 cards becomes 49, then 50, then 51, and the
  drafted copies shuffle into every later duel. The draft screen
  shows what you're building while you choose — suit counts, average
  value, how many royals, where the curve sits. Then you draft a
  boon on top of it. The first two are ordinary enough: extra
  Oxygen, a wider hand, sharper counters. Beat the Smoker Saint and
  the pool turns legendary — Leviathan's Tithe, Abyssal Heart, Blood
  in the Water, Hadal Lungs — because Hadal is next and the game
  knows it.
- **The table manners you'd expect.** Undo a commit, full keyboard
  play (1–6 select, Q/W/E trench, P sonar, Enter to SURFACE, H hint,
  U undo),
  deck and discard counts on both sides, synthesized sonar-and-splash
  sound with a mute toggle, and win and loss screens that show the
  whole bill — a loss names the final round trench by trench, the
  cards that beat you, your biggest hit, and the suit the rival
  leaned on all duel, so you know what to draft for on the retry. The trenches themselves are places now — lamps and
  coral on the Shelf, smoking chimneys at the Smoker, cracked rock
  and old ribs on the Hadal Floor — and when you SURFACE the cards
  flip trench by trench while the verdict and the damage land big
  enough to read from across the room.

## How the numbers stay honest

The rules live in `game/src/engine.js` as pure functions — trench
scoring, combos, pressure, keywords, resolution, the sonar ping and
its shift — with the rival in `ai.js` and the search in `hint.js`.
`node test/engine.test.mjs` imports those same files and checks the
counter math, every combo, the hint picking the winning trench, a
ping costing its Oxygen and never showing the same card twice, the
shift moving one card once, the echo and the GLIMPSE draw landing
in resolution, the hint maths using a revealed card exactly, the
campaign ramp rising monotonically, draft offers always carrying a
royal and leaning toward the counter suit, a drafted card actually
shuffling into the next deck, every legendary boon applying, and
all 48 cards being unique. Twenty-nine checks, a fraction of a
second.

## Playing it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # then visit the printed local address
```

No build step, no network, no assets. The whole trench — cards,
creatures, sound — is code that draws and sings itself.
