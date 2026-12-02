# Ideas

A running list of things that could make Mansions & Mimics more fun. Nothing here is committed to.

## Features

- **Trophy room / hoard.** Keep the special things you swallow (the Captain's strongbox, the porter's token, the Doubting Scholar's notes, biggest meals) as objects you can look at on the character sheet or Home, so easter eggs leave a souvenir behind.
- **Mass and AP progress on Home.** Show them on each mimic's card, not just PL/AD/PA.
- **Seeded daily hunt.** Everyone gets the same location and party that day, which gives a reason to come back.
- **Search and filter the hunting grounds.** The list keeps growing (there's already a hide button for grounds you aren't interested in). A search field, or filter chips, to narrow it to the grounds where certain adventurers can turn up: by type (Wizard, to work toward the Tear in Time; Giant-kin; Undead), by a specific adventurer (the Tiefling Hexblade, the Ship's Captain), or by what they might bring (a companion, a familiar). Needs the list of who can turn up at each ground for the mimic's size (see isTemplateEligible), and it should only filter by adventurers the mimic has met, so it doesn't give away the Codex's secrets.
- **Should "every X" achievements stick once earned?** Connoisseur (every adventurer eaten), Master of Disguise (every material and trait), Curiosity Cabinet (every variant), For All Seasons and Seasoned Traveler are worked out from what the mimic has done, not saved when earned, so new content (an adventurer, trait, variant, holiday or seasonal location) takes them away until the mimic catches up. Fine while there are no outside players; before there are, decide between keeping that (new content gives veterans something to chase) and saving them once earned, the way Peak of the Apex is.

## Difficulty

- **Veterans at the Apex grounds.** If Apex hunting still feels easy, give the ordinary adventurers at Apex-only grounds (the Hidden Grove, Ruined City Quarter, Abandoned Castle, Lonely Moor) +1 Discipline: only seasoned travelers make it that far out. A location setting (say `veterans: 1`) applied when the party is drawn, so other grounds could use it too. Simulated: with the third elite slot already in, it takes the average resist from about 4.1 to 4.5 dice (a 6-Adhesion mimic landing about 81% of Strikes, down from 84%). The Codex would want to say so, since it shows each adventurer's own Discipline.

## New hunting grounds for the middle tiers

Minor, Lesser, Standard and Greater mimics all hunted the same five starter grounds (the Abandoned Manor, Wizard's Tower, Haunted Roadside Inn, Cursed Chapel and Noble Estate); nothing new opens until Grand, which jumps to nine. (Since then, Lonmouth opens at Standard, and the Old Academy and the Ruined Watermill at Greater; Lesser still has nothing of its own. See DECISIONS.md on what sets a place's tier.) New grounds at Lesser, Standard and Greater would fill that gap, and show new players early that there's much more out there to find.

- **The Deep Mine (Standard).** Miners, a foreman, ore carts, a dwarf or two; dark tunnels, so sight-based adventurers notice less; Earthy, Reinforced and Iron-Banded matter. **Its twist: a strike.** Every so often a miner hits a vein, and everyone nearby rushes over (like the falling stars drawing the party).
- **Other mid-tier ideas:** a Travelling Menagerie (wagons, cages, escaped animals, a ringmaster), a Hunting Lodge (rangers and trophy hunters; the Antler Chandelier belongs here).

_Built (kept for the details not used yet):_

- **The Old Academy (Greater).** _Built._ A school of magic around a cloister (a 3×3 grid, the courtyard in the middle). Everyone who turns up is a magic user (toward the Tear in Time), drawn from the magic users who don't belong elsewhere, plus the visiting Astronomer and the Doubting Scholar; the one exception is its own **Academy Dropout**, a Commoner who tried very hard to be a wizard. Owls, library mice, lab rats, bookworms and a stray familiar.

## More for Briny

Briny is the thinnest scent (3 adventurers drawn, 1 put off), and it only matters where there's water.

## More Rare Locations

Suggested to have unique completion conditions rather than simply consume every adventurer, unless there is something that makes it difficult to consume every adventurer(i.e. the prison below).

- **Unlocking rare locations, not just drawing them.** Today a rare location opens at random (15% after a hunt, for 2 hunts; `advanceRareLocation`). A specific thing done in a hunt could open a specific rare location instead, as being bought by the Haggler opens the Goblin Market, or a devoted pilgrim left last of all starts Devotion at the Hollow Reliquary. Three ways, two already in the game:
  - _Carried off_ (as the Goblin Market): it happens mid-hunt, and the hunt goes on in the new place there and then. Suits a physical trigger: being bought, stolen, swallowed or arrested.
  - _A lead_ (built, for the Prison of the Damned: `lead` on the location): meeting the condition in one hunt opens the location in the rare slot afterwards, the same `rareLocation` state the random draw uses, for its usual 2 hunts. The hunt report says why ("Inside the Peddler's pack: a map with an X on it."). The condition is checked like Devotion's: a certain adventurer, in a certain place, under a certain condition.
  - _Trigger only_ (as `carriedFrom` does): never in the random draw at all. A real secret, but some players will never find it. Better kept for a few; the rest can turn up either way, with the trigger as the sure way in.
  - Triggers should be guessable from what's in front of the player: an adventurer who wears or carries something that points there (a tournament favor, a map, spores), so the party list or the Codex can hint at it. Once a location has been found, the Codex could keep the hint.
  - Decided (see DECISIONS.md): a lead replaces any rare location already open; the location shows in the Codex only once visited, like any rare location; a lead can be found again and again; and the Codex shows the trigger once the location has been visited.
  - Chains are possible: the Sea Cave leads to the Sunken City, as the Feywild Market leads to the Goblin Market. The built ones could get triggers of their own too.
  - Suggested triggers are under each location below.
- **A sunken city/drowned city as a rare location.** Its adventurers are the ones who can get down there: merfolk, fish-men, divers in diving suits or bells. **Its twist: currents.** Every so often a current sweeps through and pushes everything in a room (small creatures, adventurers, and the mimic itself) into another room, sometimes as far as two rooms away. Like the falling stars, a warning a turn ahead (the water starts to pull) would let the player brace or use it.
  - _Unlock (a lead, from the Sea Cave):_ at the lowest tide, the deepest pool shows a stair going down; be in that room when the tide is out. A rare location that only another rare location leads to.
- **Sea Cave** rising/lowering tides that flood certain rooms, adventurers may drown, escape, or move to higher ground. Some rooms may become connected as water levels rise. Certain aquatic creatures become available as prey **Some adventurers may have enchanted breathing equipement**
  - _Unlock (carried off, from Lonmouth):_ the Smuggler steals anything Valuable left unwatched. Lure them in a Valuable form and they carry you off, past the Smugglers' Cave, to the sea cave where the real haul is kept, and the hunt goes on there.
- **The Royal Tournament** A castle hosts a tournament, attracting nobles, knights, merchants, and spectators. They all go to specific rooms at specific times for different events(i.e. jousting, archery, etc.) Wealthy visitors may have valuable materials or traits. Knights may move specifically between the tournament grounds and armory, and banquet hall, etc. The final even may bring the King or Queen to the grounds.
  - _Unlock (a lead):_ now and then a Battle-Hardened Fighter or Grizzled Paladin on the Country Road or at the Crossroads wears a tournament favor (shown on them), riding there to compete. Eat one and their invitation is yours.
- **The Infernal Foundry** Dwarven Foundry deep underground, furnaces periodically activate, heating certain rooms, some rooms become inaccessible dure to molten metal or machinery. Dwarven smiths, engineers, and mercenaries are found here. metal objects are more attractive here than others. Maybe special metal materials found here. **Magnetic Adhesion: improved adhesion against metal wearing prey** Staying in a heated room too long may cause morph strain or damage(decreasing a statistic or two)
  - _Unlock (carried off):_ a Dwarf Prospector lured to you while you're in a metal disguise (Iron-Banded, Brass) takes you for scrap and hauls you down to the forge, like a buyer at the market.
- **The Dragon's Hoard** Dragon's lair containing enormous collection of treasures. The dragon periodically wakes and moves between rooms. Treasure hunters occasionally enter the lair. Some adventurers attempt to steal treasure while the dragon sleeps. Dragons can destroy rooms or attack anything it suspects. The dragon's hoard contains materials not available elsewhere. Possible achievement for gaining one of those materials. **The dragon itself is potentially consumable, but doing so should require considerable preparation.**
  - _Unlock (a lead):_ eat the Draconic Bounty Hunter. Their pack holds an older contract: a dragon's lair, marked on a map. They were never really after mimics.
- **The Sleeping Palace** (Grand?) A fairy-tale curse has put the whole palace to sleep, and briars grow in from the edges, closing off a room every few turns. Sleepers notice nothing, so there's no suspicion; instead every meal makes noise, and noise can wake the rooms next door (a sound that spreads, rather than suspicion that builds). A prince is cutting his way in: when he reaches the princess, the curse breaks and everyone wakes. Eat what you can before then, or eat the prince.
  - _Unlock (a lead):_ eat the Swamp Hag on the Lonely Moor. The hag was on the way to curse a princess's christening, and the curse goes off anyway.
- **The Spore Hollow** (Standard?) An underground mushroom grove: fungus folk, a lost forager, an alchemist harvesting caps. Every so often the mushrooms release their spores. Adventurers who breathe them hallucinate (easier to fool), but the mimic breathes them too, and for a turn the map lies about who is in which room. Nothing else makes the player's own information unreliable.
  - _Unlock (a lead):_ eat the Wandering Druid at the Hidden Grove while they carry spores (shown on them). The spores take root in you and pull you underground; it could also use the sickness system. (The Grove is Apex only now, so this lead only works if the Spore Hollow runs up to Apex; the druid isn't tied to the Grove, so the lead could come from a lower-tier ground instead.)
- **The Masquerade Ball** (Apex?) Every guest is in costume, and one of them is a doppelganger, another kind of shapeshifter, quietly replacing guests one by one, so you can't be sure which guest is the real one. At midnight everyone unmasks and the hunt ends. Eating the doppelganger before then could be its own achievement.
  - _Unlock (a lead):_ eat the Fey Changeling, a shapeshifter itself. It stole an invitation from the guest it replaced. Fits the ball's doppelganger.
- **The Burning Townhouse** (Lesser or Standard?) A fire spreads a room each turn while rescuers run in to drag out people and valuables. Material matters for survival, not just disguise: a wooden or cloth form burns, while iron or stone holds. A valuable-looking mimic might be carried out by a rescuer, which ends the hunt safely. Close to the Sinking Ship's countdown, so the rescue is what would set it apart.
  - _Unlock (a lead, from Lonmouth):_ miss a Strike in The Salted Gull and the struggle knocks a lamp over. Next time you come back, part of the town is burning.
- **The Leviathan's Belly** (Grand–Apex?) Something enormous swallowed a ship, with the mimic in its cargo. Swallowed sailors, a whaler and a treasure hunter are looking for a way out. **Its twist: digestion.** The acid rises a room at a time every few turns; mundane materials are damaged, while Obsidian, Crystal, Bonesteel and Basalt resist it, so material matters for survival, not just disguise. Every so often the beast coughs and anyone in the throat room is thrown free, the mimic included: escape early, or stay and eat before the acid reaches you. Achievement idea: _Eater Eaten_.
  - _Unlock (carried off, from the Sinking Ship):_ be in the Cargo Hold or the Bilge when the ship goes under, in a Briny disguise, and something enormous swallows the wreck. The hunt goes on inside it. Briny would finally matter somewhere big (see "More for Briny").
- **The Trapped Tomb** (Standard–Grand?) Tomb raiders working through a tomb full of traps. **Its twist: pressure plates** open and close doors, and the mimic's mass counts: sitting on one makes it the counterweight, so the player decides which doors are open, steering raiders into dead ends or into a trap's path. Traps kill raiders too (a lost meal). The hunt ends when the raiders reach the burial chamber and leave with the treasure, or when they've all been eaten first. Nowhere else does the player change the map.
  - _Unlock (a lead):_ eat the Halfling Treasure Hunter. Half the map is in their pack, with the X in a tomb.
- **The Peace Summit** (Grand–Apex?) Two delegations (dwarves and elves, say) meet in a neutral keep. **Its twist: tension.** Each disappearance is blamed on the other side and raises a shared Tension meter; when it's full, a brawl breaks out: some adventurers kill each other (lost meals), but for a few turns the chaos covers every Strike. Eat evenly to keep the peace, or start the war on purpose and pick over the battlefield. The hunt ends when the treaty is signed or the war starts. Achievement idea: _Casus Belli_.
  - _Unlock (a lead, at the Border Guardhouse):_ eat someone from each side in the same hunt (the Elven Arcanist and the Dwarf Prospector, say). Each side blames the other, and a summit is called to settle it. The summit's own twist is about blame, so it starts there.
- **The Recurring Evening** (Greater–Apex?) A cursed dinner party that repeats every 10 turns. **Its twist: the loop.** At each reset everyone goes back to where they started, and eaten guests are back; the mimic keeps its memory and its mass, but each guest's AP is paid only the first time. The way out is to learn the evening's fixed routine and eat the cursed host at the one moment they're alone, which breaks the loop. A schedule to learn and solve; would sit well with the time forms and Primordial's theme.
  - _Unlock (carried off, at the Noble Estate):_ wear the Grandfather Clock, and be in the Dining Room when it strikes (a set turn): the evening starts over, and won't stop. Ties it to the time forms and the Tear in Time.
- **The Hunters' Lodge** (Grand–Apex?) A guild hall of mimic hunters who have been studying _this_ mimic. **Its twist: the wanted poster.** It names the mimic's most-worn form and most-used material (from its own history), and wearing either draws extra suspicion here. The hunt is won by eating the guild's tracker before the poster is finished. Rewards players who vary their disguises, which nothing else does.
  - _Unlock (a lead):_ a mimic hunter sees through you and leaves the hunt alive. They take your description home, and the guild starts its poster. Losing a hunter is the price of getting in.

_Built (kept for the details not used yet):_

- **Traveling Caravan** _Built_ (see DECISIONS.md, "Rare locations"): four stops to explore, then Lonmouth; left behind if you're not on a wagon when it leaves; Along for the Ride for reaching the end. Still open from the original idea: an achievement for eating someone who never sets foot in the wagons, materials in the merchant wagons, and its own end-of-hunt report (a waybill or a trail journal). The original idea: A merchant caravan travels between settlements, stopping periodically to rest. The caravan consists of multiple wagons, tents, and a temporary camp. Each stop introduces new adventurers, merchants, guards, and travelers, along with a unique map. The caravan moves after a predetermined number of turns, if you are in one of the rooms that isn't a part of the caravan when it leaves, the hunt ends. If you eat all members of the caravan party itself, the hunt ends. Achievement for getting to the end of the trail or eating a certain adventurer that never enters the caravan specific rooms. **Merchant wagons may contain valuable materials, giving opportunities to learn exotic woods, metals, or decorations**
- **The Endless Library** _Built_ (see DECISIONS.md, "Rare locations"): three patterns of moving rooms, the Warlock in his study, Forbidden Knowledge. The original idea: A magical library whose rooms rearrange themselves. Every few turns a few rooms change positions or connections. Scholars and Wizards abound. Some rooms are only accessible when the library rearranges. May also get caught in a room with no exits for a few turns.
- **The Feywild Market** _Built_ (see DECISIONS.md, "Rare locations"): buyers and tiny prey, the Traveling Merchant (to the Curio Shop) and the Hobgoblin Haggler (to the Goblin Market). Still open: the Curio Shop and Goblin Market have no twists of their own yet, and their own end-of-hunt reports. The original idea: The objective is to get someone to purchase you. Everyone is harder to lure here, and you actually just have to successfully lure someone and then an event happens in the log having you consume them when they take you home. Fairies, gnomes, elves, and strange merchants wander the stalls. Some creatures are extremely small, able for minor mimics to eat them whole.**The traveling merchant**: a merchant periodically visits the location and purchases unusual objects. If you imitate something sufficiently valuable/unique, you might get carried away to another unique hunt location(mini event driven change to a new exclusive location, achievement to match).
- **The Prison of the Damned** _Built_ (see DECISIONS.md, "Rare locations"): opened by a lead (being found out at the Border Guardhouse), locked cells with a key on each guard, the guards' rounds, prisoner transfers. Still open: its own end-of-hunt report, and an achievement. The original idea: An old prison containing dangerous criminals and imprisoned monsters. Each cell is it's own room, potentially with a locked door. You still have to eat all adventurers, but you have to get into their cells. Guards periodically patrol, and sometimes transfer prisoners between cells. Prisoners have different levels of strength and awareness.

## Possible Magical Materials or their ability

- **Lunar Reflection** Improved plausibility under moonlight(certain rooms or locations).
- **Star-Touched** Increased allure during nighttime.

## Twists for future locations

Ideas for a location's twist (like the Lodge's cold or the Fair's fireworks), not yet tied to a place. Better suited to a rare, branch or seasonal location than an ordinary one.

- **A room that comes and goes.** A ship comes in to dock: for a few turns it's a room you can move into (with whoever is aboard), then it casts off and the room is gone. A mimic aboard when it leaves sails away with it, and the hunt is over. A gamble: a few turns of fresh prey, against getting carried off before you've eaten.
- **New arrivals.** Every N turns a ship (or coach, or caravan) arrives with more adventurers or commoners, so the hunt can run longer than usual because people keep coming. Needs a cap on the number of arrivals in a hunt, and on how many people can be there at once (new ones wait until there's room).
- **The tide.** Every few turns the water rises and floods the lower rooms: anyone there has to move up or be swept out, and a mimic waiting in one is underwater until it ebbs. Would suit a coastal rare location, a sea cave, or the Hollow Court's moat.
- **The Royal Inspection** The king or noble periodically sends inspecotrs to examine a building. They may inspect furniture, test doors, and move objects around. Goal is to successfully survive the inspection. Could be similar to a randomized rival miic encounter that only happens at certain locations(The Roadside Inn, Noble Estate, Port City, Old Academy, Border Guardhouse, etc)
- **Strained movement.** Moving is noticed, not just risky on arrival. An appraiser (or steward, or warden) keeps a ledger of what's in each room; if the mimic has moved since its room was listed, the mismatch raises suspicion when they next check. Could pair with movers clearing a house room by room (an estate clearance), carrying objects off to the wagons, the mimic included if it's in the room being cleared (being carried out ends the hunt safely).
- **Scapegoat.** A named fugitive is loose somewhere in the building, and disappearances are blamed on them, not the mimic, until they're caught or eaten. Eating the scapegoat removes the cover.
- **The housekeeper's rounds.** A servant dusts and polishes everything in each room, on a set path, changing the mimic's condition traits as it wears them (Dusty becomes Pristine), which may no longer suit the room. The only twist where someone else changes the disguise. Other ways the disguise could be changed for the mimic:
  - _A fey prankster_ (a pixie or a Changeling) casts glamours on the objects in a room as it passes: the mimic's material is swapped for a random one until the glamour wears off a few turns later. Sometimes the new material helps.
  - _An apprentice practicing transmutation_ turns whatever's on their workbench (or in their room) to Gold, or to stone. Gold draws thieves and collectors and makes the sensible ones suspicious; stone is safe, but heavy and dull.
  - _A witch's hex:_ a Hedge Witch who doesn't like the look of something curses it, giving it Bloodstained or Shadowed Presence, which puts most people off. Eating the witch lifts the hex.
  - _A cleric's blessing:_ a Cleric blesses the room's objects with a Sacred Symbol or Faint Glow. The pious like it, but the undead and the Hexblade now keep their distance.
  - _A druid's growth:_ moss and vines creep over anything that sits still near a druid (Mossy, Earthy), which fits a garden or ruin and stands out in a hall.
  - _Vandals and thieves_ carve a Thieves' Mark or Tally Marks into you, which draws other thieves and makes the guards look twice.
  - _A decorator_ getting the house ready for an important guest gilds, lacquers or adds the family's Heraldic Crest to the furniture.
  - _The room itself:_ an object picks up the smell of where it sits after a few turns (Smoky by the hearth, Briny on the docks, Musty in the cellar), so standing still changes the disguise slowly.
  - Decided for all of these: the changes last only for the hunt (undone when it ends), and having a trait put on the mimic doesn't teach it (see DECISIONS.md).
- **Wild magic surges.** Every few turns a random surge from a short table: two adventurers swap rooms, the mimic's material changes, likes and dislikes flip, everyone shrinks to Thimblewood size. Would suit a rare Wild Magic Rift.
- **Plague doctors.** Their beaked masks are stuffed with herbs, so scent traits do nothing on them. And some adventurers are sick: eating one can pass their sickness to the mimic, using the existing sickness system.
- **Stakeout (Patience).** A prize (a meal, a material, a way into a room) is only reachable after a number of turns standing perfectly still in one room. Any action resets the count; higher Patience shortens it.

## Beyond Apex: Eternal, Primordial or Sovereign

A hidden tier for players who keep going after the Peak of the Apex (mass 40). Today an Apex mimic can keep growing forever (120 AP per +2 mass) with nothing more to earn; this gives that grind somewhere to go.

- **Still open:**
  - The Hollow Court: whether more Moat Serpents come with later waves.
  - The Hollow Court: **if waiting out the siege proves too easy:** each wave already adds +1 suspicion, but Waits can rest it away, so a mimic could idle through every wave and take one or two cheap shots at the Champion. The fix to try first: wave suspicion can't be waited off (suspicion never drops below the number of waves that have arrived). Raising each wave to +2 would punish a mimic that's actually hunting too much.
  - Eternal's spare forms, if one is ever wanted: the Rotted Drawbridge, the Sarcophagus, the Fallen Bell (see "Eternal's and Sovereign's forms" below).

_Built (kept for the details not used yet):_

- **Branch tiers, kept in their own list** apart from `TIER_ORDER` (Minor to Apex). That keeps them out of the Codex's tier list and lets every Apex rule keep working for a branch mimic. Once a mimic has reached one, the Codex can show it with a teaser beside it, something like "What else don't you know?"
- **A fork, not a rung.** A mimic becomes **Eternal**, **Primordial** or **Sovereign**, one at a time. Whichever it qualifies for first locks out the others (the one exception is a fallen Sovereign, below), which gives devoted players a reason to raise more mimics to see the other paths.
- **Eternal: the mimic that never ends.** Earned by endurance: 45 days without losing mass to decay (in practice, feeding at least every 3 days). Its reward (built): mass decay comes four times slower, 1 mass every 12 days unfed instead of every 3 (`ETERNAL_MASS_DECAY_DAYS`).
- **Primordial: the original horror.** A choice rather than something that just happens. The Tear in Time appears among its hunting grounds once the mimic has (1) eaten 50 magic users while wearing a time form (the Hourglass, the Midnight Orb, the Grandfather Clock or the Clocktower), and (2) reached 50 mass at Apex (`TIME_TEAR_MAGIC_USERS`, `TIME_TEAR_MASS`). The count can be met at any tier, often long before the mass, and needs its own saved counter. Eating magic users alone would be too easy, since most players eat everyone they can. It becomes Primordial only when it goes through to hunt there, with flavor text about being the very first mimic in history. Until then it can ignore the Tear and take another path, which closes the Tear for good. Its reward beyond the location (built): **innate fear.** Something in every adventurer remembers the first mimic, so against a Primordial mimic, wherever it hunts, they resist with 1 less Discipline (`innateFear`, `PRIMORDIAL_FEAR`). Eternal outlasts hunger; Primordial is what the hunted are afraid of. (More AP from meals and fewer missed Strikes were the other ideas.) See DECISIONS.md for which checks and who's exempt.
- **Sovereign: the mimic that is the building.** Earned by reaching 100 mass, which gives Apex's "26–99" mass range in the Codex its meaning: 99 is the last Apex mass. The only tier that can be lost: if mass decay takes a Sovereign below 100, it devolves back to Apex, and has to grow back to reclaim it. Devolving shows as a line on the "welcome back" mass-decay notice, about the mimic losing its standing as Ruler of All Mimics. (Eternal, the decay-proof path, is the opposite trade-off.)
- **A fallen Sovereign may take another path.** Back at Apex, it can still become Eternal or Primordial, and keeps the Sovereign achievement if it does. But taking one closes Sovereign for good: it can't grow back to it. Until it takes one, it can still grow back to Sovereign.
- **Each branch gets its own content:** one hunting ground, with adventurers found nowhere else, and up to 4 forms (no more). The forms matter more than usual: the branch's hunting ground is somewhere most Apex forms don't belong (a roadside inn in a prehistoric jungle makes no sense), so they're what the mimic actually wears there. One form, the Colossus, is shared across the branches.
- **Year-round time forms** (added): the Hourglass and Midnight Orb are seasonal, so the Grandfather Clock (Greater) and the Clocktower (an Apex variant of the Watchtower, unlocked by Brass or the Maker's Mark) let the Tear be worked toward in any season. An Apex mimic can wear the Clocktower, or the Grandfather Clock through Thimblewood.
- **Primordial's hunting ground: the Tear in Time.** A rip in space and time opens onto a prehistoric world, with dinosaurs, mammoths and cave-dwelling hunters. Now and then an ordinary adventurer who stumbled through the same tear turns up too, badly out of place. Far rarer still is the one who opened the tear in the first place: the Time Caster, a time wizard or warlock stranded (or exploring) on the far side of their own spell. The mimic quite literally becomes the first mimic ever to exist on the planet.
- **Primordial's forms (all four):** a **Volcano** (at 50+ mass, a mountain is a fair size for a mimic), the shared **Colossus**, a **T. rex carcass** (a feast for scavengers and hunters, so it lures by being meat) and a **Cave** (shelter for the cave-dwellers).
- **Eternal's hunting ground: The Long After.** _Built._ The Hollow Court (Sovereign's), thousands of years on: half buried, half swallowed by jungle, with the same plan, room for room. Four rooms are renamed for what's left of them (the Gatehouse is the Toppled Arch, the Courtyard the Jungle Camp, the Great Hall the Old Hall, the Shrine the Derelict Shrine); the Treasury, Royal Chambers, Throne Hall and Barracks keep their names. The matching layout and the names that survive are what tell the story: a player who has ruled the Hollow Court will recognize it. Primordial makes you the first mimic; Eternal, the last. Four rooms open at the start; every 4 turns the dig opens another: the Great Hall (vines cut back), then the Treasury and Royal Chambers in either order (dug out), the Throne Hall last (vines). Its own seven: the Archaeologist, Relic-Digger, Scavenger, Lorekeeper, Tomb Automaton, Jungle Guide, and rarely (1 hunt in 12) **the Curator**, absurdly lucky (an extra die, and never notices a miss), who leaves once the Throne Hall opens; eating them first is **Closing Time**. Opening a room lets something out: a creature (60%), or in the Treasury a small mimic, dormant since the court fell (40%). Age is the disguise: they all like something old and distrust anything new-looking. The end-of-hunt report is a museum placard in the Long After Gallery (by then the whole hunt is an exhibit), noting if the Curator never came back. Its own forms are drafted (see "Eternal's and Sovereign's forms" below).
- **Sovereign's hunting ground: The Hollow Court.** _Built so far:_ the place (`hollow_court`) on the Long After's plan room for room, plus a moat either side of the Gatehouse (long since silted up in the Long After); its gold-and-purple card; and the crusade. Its own eight: the Crusader Knight, Dragon-Slayer, Crusade Archmage, Royal Sapper, Mimic-Slayer, Herald (the easy meal), the **Moat Serpents** (1 or 2 from the start, never in the same moat, never leaving it, fond of Briny) and **the Siege Champion**. **The siege:** a wave every 5 turns, 5 in all, 2–3 crusaders each through the Gatehouse; the last is the Champion and four more; the hunt isn't cleared while waves are still to come. **The Champion:** 7 dice, unshakeable (can't be lured, but can be Struck in your room without luring), and a miss rallies everyone next door into their room. Eating them is **Long Live the King**. Still to come:
  - **Minions** _(built)_: one of your own to place at the start, and one more with each wave. Never in the Gatehouse, Courtyard or Great Hall (the choke points), nor your own room or one someone's watching, one to a room; placing takes no turn. It can't lure or move; it eats up to 2 who wander in (half their AP is yours), then the crusade destroys it. Placed in a Serpent's moat, it goes straight for the Serpent. The Champion is no meal for it: it eats anyone who came in with them first, then the Champion cuts it down. You can't eat your own minions.
  - **The breach** _(built)_: on turn 10, a Moat Serpent batters through the wall next to its moat (Western Moat to the Barracks, Eastern Moat to the Shrine), only where there's a living Serpent; eating it first keeps the wall up. From then on (the turn-10 wave included) each wave also brings 1–2 crusaders per broken wall, into its moat. No cap on how many can be in the court at once (a cap would let you wait out the waves).
  - Also built: its forms (drafted, see "Eternal's and Sovereign's forms" below) and the end-of-hunt report.
- **The shared form: the Colossus,** described differently in each branch: a primeval idol (Primordial), an ancient ruin's forgotten guardian (Eternal), a monument to the Mimic King (Sovereign).
- **Two hidden achievements per branch**, absent from the achievement list until earned:
  - one for reaching the tier. Sovereign's is **Ruler of All Mimics**, so the devolving line on the welcome-back notice echoes it; the achievement stays earned after devolving, like the others;
  - one more for each, all built: **A Stitch in Time** (Primordial: eat the Time Caster), **Closing Time** (Eternal: eat the Curator) and **Long Live the King** (Sovereign: eat the Siege Champion). Eternal's tier achievement is **Hunger Unending**.
- **Built so far:** the branch tiers (`BRANCH_TIERS`, saved as `branchTier`, shown in place of Apex on Home, the character sheet and the game page); taking and losing them (`sovereignOnGrowth`, `branchOnOpening`, `tearInTimeOpen`, `becomePrimordial` in `src/data/stats.ts`), with Sovereign remembered in `sovereignReached`; and the hidden achievements (Hunger Unending, Primordial, Ruler of All Mimics and each branch's second; `hidden: true`, listed only once earned; see `achievementsShown`). The Tear in Time (`tear_in_time`): its roster of six plus the rare Time Caster, lost strays, room modifiers against anything built by later hands, becoming Primordial on the first hunt there, A Stitch in Time, and its torn blue card (`.tear-card`). Primordial's four forms (Colossus, Volcano, T. Rex Carcass, Cave; `branches` on the form, with the Colossus told per branch through `branchDescriptions` and `formDescription`). Room modifiers for them at the Tear, and a few elsewhere (the Cave in open wild places, the Volcano plainly wrong at the crossroads, a castle courtyard and the Cloud Kingdom's landing, the Colossus among ruins). The eruption (see DECISIONS.md). The end-of-hunt report there is a cracked stone tablet in cave-speak, sooty after an eruption (a singed hide/pelt was the other idea, if the tablet ever wants a sibling). The tar pits (see DECISIONS.md). Eternal's slower decay (`ETERNAL_MASS_DECAY_DAYS`). The Long After and the Hollow Court (see their entries above). Sovereign's forms (Hoard, Drawbridge, Siege Tower) and Eternal's (Monolith, Strangler Fig, Overgrown Fountain), drafted, see below. Primordial's innate fear.
- **Tracked in the save:** `timeTearCounter` (magic users eaten in a time form) and `decayFreeDate` (when the current stretch without decay began), with `TIME_FORMS` and `ETERNAL_DECAY_FREE_DAYS` in `src/data/stats.ts`.
- **Eternal's and Sovereign's forms** (up to 3 each besides the Colossus). Each branch's forms have to suit its own hunting ground first, not just the tier's mass.
  - **Sovereign (drafted): the Hoard, the Drawbridge and the Siege Tower.** Big things that belong _in_ or _around_ a palace, not the palace itself: the mimic is the building's biggest pieces.
    - _The Hoard_ (Treasury): a mountain of the King's gold. Lures by being treasure, as the T. Rex Carcass lures by being meat; every crusader came partly for the loot.
    - _The Drawbridge_ (Gatehouse, beside the moats): every siege wave comes in through the Gatehouse, so each one walks straight across it. A reason to hold the choke point.
    - _The Siege Tower_ (Gatehouse, the moats, the Courtyard after the breach): the crusade's own engine, or one left from an earlier siege. Crusaders trust it as theirs; the court would be wary of it. The one disguise aimed at the attackers rather than the court.
    - _Ruled out:_ the Citadel, Palace and Throne Hall. The Hollow Court already is a palace, and room-shaped forms take the duplicate-room suspicion (+2) where the location has that room already (it has a Throne Hall). A throne would also compete with the Giant Throne, already "Your throne." there. The Banquet Table was considered too, but a seasonal form already covers it.
  - **Eternal (drafted): the Monolith, the Strangler Fig and the Overgrown Fountain.** Age is the disguise at the Long After, so they should look old and belong to a ruin.
    - _The Monolith:_ a standing stone carved in a script nobody can read, older than the court built around it. Fits the Derelict Shrine best (and the Lonely Moor's Standing Stones).
    - _The Strangler Fig:_ a giant tree grown through the ruins, the jungle having swallowed the court. Fits the Jungle Camp, the Old Hall, the Toppled Arch.
    - _The Overgrown Fountain_ (Jungle Camp, once the Courtyard): the one piece of the courtyard still standing.
    - _The Rotted Drawbridge:_ not chosen, but kept in mind. Sovereign's Drawbridge after the ages, for the Toppled Arch beside the silted-up moats; a player who ruled the Hollow Court would recognize it (the same idea as the shared floor plan).
    - _Less likely:_ the Sarcophagus (unsure), the Fallen Bell (a great bronze bell, half buried where its tower came down).

## Seasonal locations

Like the Snowbound Lodge: open to every tier while their holiday is in season, each with its own twist. Drafted so far: the Snowbound Lodge (Midwinter), Stargazers' Hill (Night of Falling Stars) the Founders' Fair (Founders' Day) and Spell or Sweet Street (All Hallows' Eve).

### Year's Turning ⏳

- **The Old Year's Wake.** A village hall where the old year is burned in effigy at midnight. Every few turns the revelers grab something to throw on the bonfire, and wooden or decorative forms are first in line, so you may have to move before they reach you.
- **The Clocktower at Midnight.** A countdown to the stroke of twelve. When the bells ring, every head turns to the clock face: one free turn where a Strike has no witnesses, if you're in place when it comes.

### Lantern Festival 🏮

- **Lantern River Market.** Floating lanterns drift past the stalls, so rooms take turns being lit and dark. Sight-based adventurers are sharp in the light and nearly blind in the dark. The Paper Lantern and Lantern Arch forms are at home here.
- **The Dragon Parade Route.** The parade winds through the rooms on a set path. Anyone in the parade's room is swept up in the crowd and distracted (lower perception), and the noise covers a Strike. The Dragon Dance Costume could join the parade.

### Springtide 🥚

- **The Egg Hunt Grounds.** The party is searching for hidden eggs, so they sweep each room in turn and handle anything egg-sized. Small forms get picked up; the Painted Egg and Egg Basket get the most attention.
- **The Hedge Maze Gardens.** The hedges are overgrown, so every few turns a path closes and another opens: the room connections change mid-hunt. Pairs with the Hedge Maze and Hedge Rabbit forms.

### Midsummer Revel ☀️

- **The Bonfire Meadow.** The shortest night of the year: dawn ends the hunt after a fixed number of turns, but the revelers are dancing and half-drunk, so perception is low all night. The Maypole and Bonfire forms fit right in.
- **Fairy Ring Glade.** The fey come out at Midsummer. Fey adventurers appear more often, and a mimic standing inside the ring is either blessed (an allure bonus) or seen straight through, at random.

### Founders' Day 🎆

- **The Town Hall Banquet.** Speeches at set times draw the whole party into one room, so you know exactly where the crowds will be, and where they won't.
- **The Founders' Fair.** _Drafted._ Fireworks go off every few turns. A Strike timed with the bangs makes no sound anyone notices (no acoustic suspicion). The Picnic Basket, Firework Crate and Parade Float forms are at home here.

### Night of Falling Stars 🌠

- **Starfall Crater.** A smoking meadow at night. It's dark, so sight-based adventurers struggle except during meteor flashes, which light everything up for a turn.
- **Stargazers' Hill.** _Drafted._ An observatory and its lawn. Every few turns a star fragment lands in a random room and the party rushes to it: a free Lure you can predict and ambush.

### Brewfest 🍺

- **Brewers' Fairground.** Tents and stalls. The opposite of the Lodge: the party gets drunker each turn, so their perception drops and the hunt gets easier, but drunks wander and brawl, moving between rooms unpredictably. The Beer Stein, Festival Keg and Beer Tent forms are at home here.
- **Abbey Brewhouse.** Monks brewing in a cloister. Fumes build up in the vat rooms and dull anyone who lingers. Slow, patient monks reward waiting.
- **The Tapped Cellar.** A tavern's under-cellar during the festival. Kegs keep getting rolled in and out, so objects come and go, and a new "barrel" turning up raises less suspicion.

### All Hallows' Eve 🎃

- **Gloaming Hall Masquerade.** A costume ball. Everything is decorated, so an odd object looks like part of the party (a plausibility bonus). The catch: guests are masked, so they show as "???" until one enters your room, and some of them are real monsters in costume.
- **The Hollow Hayride.** A cart route through a haunted orchard, with the rooms as stops along the way. Every few turns the cart moves the party on, so you plan where to lie in wait instead of chasing.
- **Spell or Sweet Street.** _Drafted._ A village lane of eight houses in a loop (a ring around the village green), with costumed parties going door to door.
  - _The procession:_ instead of wandering, everyone walks the loop clockwise, one house per Wait, so you can see who's coming and lie in wait ahead of them.
  - _Spell or sweet:_ when they reach your house they knock and call "Spell or sweet!" Answer as a Door (or a Jack-o'-Lantern on the step) and they come right up for their sweet, ready to be struck without a Lure. Anywhere else, nobody answers, so they cast a "spell" (a prank) and take a closer look around: an extra stealth check.
  - _Costumes:_ every party member shows only as their costume (Dracula, Bugbear, Bedsheet Ghost, Pumpkin-Head, Witch, Mummy…). Their type, what lures them and their Codex entry stay hidden until you eat one: "Under the Dracula cape: a Paranoid Cleric!" Now and then the costume isn't a costume (a real Werewolf, dressed as a werewolf).
  - _The empty lot:_ one of the eight is an empty lot. A building form there (Haunted Mansion, Abandoned Cottage, Small Outhouse) gets a big bonus, since nobody questions a house appearing on All Hallows' Eve, and the procession knocks on it like any other.
  - _Small mimics:_ the Door is a Standard form, so Minor mimics can't answer the door. A Minor Halloween "Sweets Bowl" form (left on the step) would give them a way in.

### Harvest Feast 🌾

- **The Granary Feast Hall.** The feast comes in courses. At each course the whole party gathers at the table, and afterwards they're slower and duller (lower discipline) for the rest of the hunt. The Harvest Feast Table and Scarecrow forms belong here.
- **The Corn Maze.** Tall, rustling rows where nobody can see more than a room away. Lures reach less far, but neither does anyone's suspicion: a disappearance goes unnoticed unless someone was in the same row.

### Midwinter 🎁

- **Frozen Toy Workshop.**
- **The Frozen Lake Fair.** Skating and stalls on the ice. Every few turns the ice cracks and a room closes for good, so the hunting ground shrinks as the hunt goes on.
- **Snowbound Lodge.** _Drafted._ Nobody can leave, and the cold freezes them one by one.

## Easter eggs

- **Eat the cat that knew.** If you eat a cat after it has stared at you (`CAT_KNOWS_LINE`), add a payoff line ("It took the secret with it").
- **Real-world dates.** A full moon or Friday the 13th could change the mood or add a modifier. A Halloween hunt could have all adventurers that enter your room while you are in the form of a door knock and say "Trick or Treat!".
- **More name remarks.** Naming your mimic after an adventurer template, or after a location ("Manor"), could get a reply.
- **A hidden page.** Something like "Field notes of the Doubting Scholar", reached by a secret input (a Konami code, or clicking something unlikely).

Not started:

- **Confirm "New Hunt" mid-hunt.** It currently leaves without asking and quietly skips recording the hunt.

## Code

- **Narration in its own file.** The hunt's log lines live with the rules that write them (about 90 in `src/data/turns.ts`, 25 in `src/data/hunt.ts`). A `narration.ts` could hold the wording instead, grouped by action (one entry per line, taking only the values it prints), the way `huntReportData.ts` holds the report text; the rules would pick which line and when. Tried once and reverted: it separates writing from rules, but each line then takes a jump to another file to read. Worth another look only if a lot more text is coming. (The `t.alert(...)` / `t.info(...)` shorthands on `Turn` came out of that try.)
