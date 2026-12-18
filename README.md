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
- **A hint search, not a hint button that guesses.** Press H and the
  game evaluates every placement of your hand across the three
  trenches within your Oxygen — 4,096 lines — against what the
  rival's telegraphed intent predicts. The best line gets named in a
  banner with projected scores, and the cards it wants wear HINT and
  COUNTER badges in your hand.
- **A campaign of four named leviathans.** Vex, the Lantern Widow at
  200 metres; Old Brineback at the Black Smoker; the Smoker Saint;
  and Hadal, Keeper of the Ledger, at the bottom of everything. Life,
  Oxygen, deck quality and AI skill all rise as you descend, stars
  mark clean wins, later trenches stay locked until you earn them,
  and between duels you draft one of three boons — extra Oxygen, a
  wider hand, sharper counters — that stay with you for the run.
  Easy, Normal and Hard. Each rival keeps its own portrait, too: the
  Widow among her lanterns, Brineback under his barnacled arch, the
  Saint haloed over his vents, Hadal crowned over the ruled lines.
- **The table manners you'd expect.** Undo a commit, full keyboard
  play (1–6 select, Q/W/E trench, Enter to SURFACE, H hint, U undo),
  deck and discard counts on both sides, synthesized sonar-and-splash
  sound with a mute toggle, and win and loss screens that show the
  whole bill. The trenches themselves are places now — lamps and
  coral on the Shelf, smoking chimneys at the Smoker, cracked rock
  and old ribs on the Hadal Floor — and when you SURFACE the cards
  flip trench by trench while the verdict and the damage land big
  enough to read from across the room.

## How the numbers stay honest

The rules live in `game/src/engine.js` as pure functions — trench
scoring, combos, pressure, keywords, resolution — with the rival in
`ai.js` and the search in `hint.js`. `node test/engine.test.mjs`
imports those same files and checks the counter math, every combo,
the hint picking the winning trench, the campaign ramp rising
monotonically, and all 48 cards being unique. Seventeen checks, a
fraction of a second.

## Playing it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts   # then visit the printed local address
```

No build step, no network, no assets. The whole trench — cards,
creatures, sound — is code that draws and sings itself.
