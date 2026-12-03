// ============================================================
// MANSIONS & MIMICS — Location data
// Hunting grounds: rooms, room graphs, local creatures, and how forms fit each room.
// Room helpers (distance, adjacency, context modifiers) live in ./gameData.
// ============================================================
import type { BranchTier, Tier, UtilityTag } from "./vocabulary";
import type { FormId } from "./mimicData";
import type { HolidayId } from "./holidays";

// ============================================================
// LOCATIONS
// ============================================================
// roomGraph: adjacency list — each room connects to others by name
// distance is computed at runtime via BFS from this graph
// minTier: minimum mimic tier to access this location (undefined = always available)
/** One stop on the Traveling Caravan's route. */
export interface CaravanStop {
  readonly name: string;
  /** How many turns the caravan stays (the first stop: how long until it leaves). */
  readonly turns: number;
  /** Its side rooms, around the wagons; `sideRooms` of them open each time (at random). */
  readonly rooms: readonly string[];
  readonly sideRooms: readonly [number, number];
  /**
   * Who might turn up there (by template name): `arrivals` of them. One with a `room` stays put
   * in it (the template is `stationary`), and only comes if that room is open.
   */
  readonly locals: readonly { readonly name: string; readonly room?: string }[];
  readonly arrivals: readonly [number, number];
  /** Told when the caravan pulls in (not the first stop: the hunt starts there). */
  readonly arrive: string;
  /** Told when it leaves. */
  readonly leave: string;
}

export interface Caravan {
  /** The caravan's own rooms, front to back: present all hunt. */
  readonly wagons: readonly string[];
  /** The caravan's people (by template name): they always climb back aboard. Once none are left, neither is the caravan. */
  readonly members: readonly string[];
  readonly stops: readonly CaravanStop[];
  readonly travelTurns: number;
  readonly destination: { readonly name: string; readonly arrive: string };
  readonly maxPeople: number;
}

/** One arrangement of the Endless Library: where each room sits, and which rooms connect. */
export interface LibraryArrangement {
  readonly cells: Readonly<Record<string, readonly [number, number]>>;
  readonly links: readonly (readonly [string, string])[];
}

export interface Library {
  readonly every: readonly [number, number];
  readonly entrance: string;
  readonly study: string;
  readonly warlock: string;
  readonly patterns: readonly (readonly LibraryArrangement[])[];
}

/** Someone who comes to the Feywild Market in some hunts, and carries off whatever they buy. */
export interface MarketVisitor {
  readonly name: string;
  readonly chance: number;
  readonly arrive: readonly [number, number];
  readonly stays: number;
  readonly room: string;
  /** Where they take what they buy (a location id), the room it's set down in, and the room they're in themselves. */
  readonly to: string;
  readonly setDownIn: string;
  readonly home: string;
  readonly arriveLine: string;
  readonly soldLine: string;
}

export interface Market {
  readonly allure: number;
  readonly closesAt: number;
  readonly visitors: readonly MarketVisitor[];
}

export interface LocationCreature {
  readonly id: string;
  readonly name: string;
  readonly ap: number;
  readonly discipline: number;
  readonly description: string;
  /** The only rooms it's found in and wanders between (anywhere if omitted). */
  readonly rooms?: readonly string[];
  /** At most this many in one hunt (no limit if omitted). */
  readonly max?: number;
}

interface LocationDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly minTier: Tier;
  /**
   * The largest tier that can still find it (no limit if omitted). Meant for rare locations, so a
   * mimic outgrows the small ones and the big ones aren't drowned out by them.
   */
  readonly maxTier?: Tier;
  readonly minMass?: number;
  readonly flavorText: string;
  readonly rooms: readonly string[];
  readonly roomGraph: Readonly<Record<string, readonly string[]>>;
  readonly partySize: readonly [number, number];
  readonly suspicionGrowthRate: number;
  readonly advantageTags: readonly UtilityTag[];
  readonly imageHint: string;
  readonly locationCreatures: readonly LocationCreature[];
  readonly isGiantRealm?: boolean;
  /** Only adventurers that list this location in their `locations` can appear here. */
  readonly exclusiveRoster?: boolean;
  /**
   * Rare locations aren't always on the map: after a hunt there's a small chance one opens
   * for a couple of hunts (see advanceRareLocation in ./gameData).
   */
  readonly rare?: boolean;
  /** Adventurers (template names) guaranteed a place in every party here. */
  readonly alwaysIncludes?: readonly string[];
  /**
   * A nest of rival mimics, one of them the Elder: [min, max] mimics in total, Elder included.
   * Devouring the Elder ends the hunt; losing every adventurer does not.
   */
  readonly rivalNest?: readonly [number, number];
  /** The location sinks (and the hunt ends) after this many turns. */
  readonly sinkingTurns?: number;
  /**
   * The Traveling Caravan: the hunt follows a caravan along its route (see Turn.caravan and the
   * CARAVAN section of ./events). The `wagons` are its own rooms, present all hunt. At each of the
   * `stops` some of that stop's side rooms open around the wagons and its locals turn up; after
   * `turns` turns the caravan moves on and the side rooms are gone, with whoever is in them. The
   * `members` (by name) always climb back aboard; anyone else aboard rides along. Then
   * `travelTurns` on the road, wagons only, to the next stop, and after the last, `destination`.
   * Never more than `maxPeople` in the hunt at once.
   */
  readonly caravan?: Caravan;
  /**
   * The Feywild Market: nobody is easy to impress (`allure` on every Lure), and anyone who isn't
   * `tiny` is a buyer, not prey. Lure one into your room without being seen through, and they buy
   * you: an ordinary buyer carries you home (a meal, and the hunt is over); one of the `visitors`
   * carries you off to another place, and the hunt goes on there. Each visitor comes in `chance`
   * of hunts, on a turn in `arrive`, to `room`, and leaves `stays` turns later. The market closes
   * at `closesAt` (no boredom limit). See Turn.market and sold in ./turns.
   */
  readonly market?: Market;
  /**
   * A place you only reach by being bought at the market and carried off (by `from`'s visitor):
   * never on the hunting grounds, never drawn as a rare location, and in the Codex only once found.
   */
  readonly carriedFrom?: string;
  /**
   * A rare location opened by a lead, never by the random draw: something that happens in a hunt at
   * `from` opens it in the rare slot (replacing whatever rare location was open), for the usual
   * RARE_LOCATION_HUNTS. `line` is told when it opens; `codex` says how, once it's been visited.
   * `on` is what does it there: being found out (the Prison of the Damned, from the Border
   * Guardhouse: see Turn.discovered), or a Strike that misses in `room` (the Burning Gull, from The
   * Salted Gull at Lonmouth: see Turn.missedStrike).
   */
  readonly lead?: {
    readonly from: string; readonly on: "foundOut" | "missedStrike" | "codex"; readonly room?: string;
    readonly line: string; readonly codex: string;
  };
  /**
   * The Author's Study: a pocket dimension where everything is the size the Author wants it. The
   * mimic chooses 3 of the forms it has worn before (Minor to Greater: the study can't hold a room,
   * let alone a building) and wears them with no tier penalty, for this hunt only (see
   * studyFormChoices). The `author` is writing a Codex entry about the mimic: a line each turn
   * they share its room, and at `entryLines` it's written, and the mimic is found out. A form the
   * mimic has rarely worn fools the Author more easily (see studyObscurity). Opened from the Codex
   * (`lead.on: "codex"`), by pulling the Book.
   */
  readonly study?: { readonly author: string; readonly entryLines: number };
  /**
   * The Burning Gull: the place is on fire. It starts in `start` and spreads to a room next to the
   * flames every 2 or 3 turns (see FIRE in ./events); people get out through the `exits`. See
   * Turn.blaze for what the fire does each turn.
   */
  readonly fire?: { readonly start: string; readonly exits: readonly string[] };
  /**
   * The Prison of the Damned: its cells are locked, and each guard carries the key to one (`keys`:
   * cell → the guard's name). Eat the guard and its cell is open to the mimic for the rest of the
   * hunt; until then nobody gets in or out (see prisonView). Each guard on `patrols` walks its
   * `route` (a loop, never into a cell), one room every `every` turns (on the turns where
   * (turn + offset) is a multiple of it, so they don't all move together), and every `transferEvery` turns the
   * guards move a prisoner between two cells they still hold the keys to. See Turn.prisonRounds.
   */
  readonly prison?: {
    readonly keys: Readonly<Record<string, string>>;
    readonly patrols: readonly { readonly name: string; readonly route: readonly string[]; readonly every: number; readonly offset: number }[];
    readonly transferEvery: number;
  };
  /** Actions without a meal before the party gets bored and leaves, if not the usual ACTION_LIMIT. */
  readonly actionLimit?: number;
  /**
   * The Endless Library: each hunt follows one of `patterns`, a cycle of arrangements (where every
   * room sits, and which connect). Every `every` turns (at random, in that range) it moves on to the
   * next, without warning. The hunt starts at `entrance`; the `warlock` never leaves the `study`,
   * which is connected in only one arrangement of each cycle. See Turn.library.
   */
  readonly library?: Library;
  /** Where each room sits on the map, when it isn't where roomLayouts puts it (the Endless Library's moving rooms). */
  readonly layout?: Readonly<Record<string, readonly [number, number]>>;
  /** Seasonal locations are open only while this holiday is in season, to mimics of any tier. */
  readonly holiday?: HolidayId;
  /**
   * Snowed in: nobody can leave (anyone who would flee bolts to another room instead), and the
   * cold freezes adventurers one by one (see chillParty in ./gameData). Entering the hearth room
   * warms them a little; entering a cold room chills them.
   */
  readonly snowbound?: { readonly hearth: string; readonly cold: readonly string[] };
  /** At least this many party slots go to adventurers native here (those listing it in `locations`). */
  readonly nativeShare?: number;
  /**
   * Falling stars: every `every` turns a star fragment lands in a random room, and on each Wait
   * the party heads one room closer to it until someone picks it up (see ./gameData).
   * `landings` says how it gets into each room ("comes down … in the Stone Circle"); every room
   * needs one (tests/stargazersHill.test.mjs checks).
   */
  readonly starfall?: { readonly every: number; readonly landings: Readonly<Record<string, string>> };
  /**
   * Fireworks: every `every` turns a volley goes up over a random room. For the next turn,
   * everyone in that room and the rooms next to it is watching the sky, so nobody witnesses a
   * meal there. A mimic shaped like one of the `crates` in the launch room gets rummaged for
   * fireworks, found empty and thrown out into a neighboring room (that much suspicion).
   */
  readonly fireworks?: { readonly every: number; readonly crates: Readonly<Partial<Record<FormId, number>>> };
  /**
   * Door to door: the houses form a loop, listed in `order` (clockwise). On each Wait the
   * whole party moves on to the next house, a few of them together and the rest spread around
   * the loop. A room that isn't on the loop (the village green) is only visited when someone
   * is lured there; they rejoin the loop at a neighboring house on their next move. When they reach the mimic's house they knock: a mimic shaped like one of
   * the `sweets` forms (a variant counts as its base) gives them a sweet and they come right
   * up to it (attracted); any other shape doesn't answer, and they play a prank (+1 suspicion).
   */
  readonly procession?: { readonly order: readonly string[]; readonly sweets: readonly FormId[] };
  /** Everyone comes in costume: shown only by their costume until the mimic eats them. */
  readonly costumes?: boolean;
  /**
   * Sometimes a "costume" isn't one: each hunt has `chance` that one of these adventurers (by
   * template name, if the mimic's tier and mass allow it) joins the party, looking like its own
   * costume. They never turn up any other way, so they're kept out of the normal party draw.
   */
  readonly realMonsters?: { readonly chance: number; readonly names: readonly string[] };
  /**
   * A branch tier's own hunting ground (see "Beyond Apex" in IDEAS.md): open only to a mimic on
   * its way to that branch, or already on it (see branchLocationOpen), never through tier and
   * mass alone, and kept out of the Codex until a mimic has hunted there. No bounty hunters or
   * rival mimics come here.
   */
  readonly branch?: BranchTier;
  /**
   * Each hunt has `chance` that an ordinary adventurer (any template not tied to a location)
   * has wandered in from elsewhere, badly out of place: the Tear in Time's lost travelers.
   */
  readonly strays?: { readonly chance: number };
  /**
   * The Tear in Time: each hunt has `chance` that the volcano erupts, once, on a turn between
   * `turns` (inclusive), with a warning the turn before. Anyone in the `crater` room is killed;
   * anyone next to it is roasted (a cheap meal, like a frozen one). See Turn.erupt.
   */
  readonly eruption?: { readonly chance: number; readonly turns: readonly [number, number]; readonly crater: string };
  /**
   * The Tear in Time's tar pits: an adventurer who ends a turn in `room` has `stickChance` of
   * getting stuck. Stuck, they can't move, and a Strike on them always holds (no luring needed if
   * the mimic is there); after `sinkTurns` turns they sink and are gone. See Turn.tar.
   */
  readonly tarPits?: { readonly room: string; readonly stickChance: number; readonly sinkTurns: number };
  /**
   * Only magic users come here (see isMagicUser), plus anyone tied to this location: the Old
   * Academy. Adventurers tied to other locations stay there.
   */
  readonly magicUsersOnly?: boolean;
  /**
   * The Long After: rooms sealed (buried, or overgrown) when the hunt begins, opened one every
   * `every` turns. `stages` open in order, one room at a time (a random one when a stage has
   * several); `opened` says how each one comes open. Once the last is open, `leaves` (by name)
   * leaves the hunt, if still in it. Sealed rooms aren't part of the hunt until they open: see
   * sealedView.
   */
  /**
   * The Hollow Court's siege: every `every` turns a wave of `size` crusaders (from the location's own
   * roster) arrives at `entry`, `waves` times in all; the last brings `champion` with `finalEscort`.
   * Each wave raises suspicion by `suspicion` (the court is on alert). The hunt isn't cleared
   * while waves are still to come. See Turn.siege.
   */
  readonly siege?: {
    readonly every: number;
    readonly waves: number;
    readonly size: readonly [number, number];
    readonly entry: string;
    readonly champion: string;
    readonly finalEscort: number;
    readonly suspicion: number;
    /**
     * Mimics of your own: one to place when the hunt begins and one with each wave. Never in
     * `bannedRooms`, one to a room. Each eats up to `meals` who wander in (you get `apShare` of
     * their AP), then the crusade destroys it. See placeMinion and Turn.minionsFeed.
     */
    readonly minions?: { readonly bannedRooms: readonly string[]; readonly meals: number; readonly apShare: number };
  };
  /**
   * Adventurers already lurking when the hunt begins, never in the ordinary party draw: `count`
   * of `name`, each in a different one of `rooms` (the Hollow Court's Moat Serpents).
   */
  readonly lurkers?: { readonly name: string; readonly rooms: readonly string[]; readonly count: readonly [number, number] };
  /**
   * The Hollow Court's walls: on turn `turn`, each of `walls` (moat → the room on the other side)
   * with a living `by` in its moat is broken through, joining the two. From then on each wave also
   * brings `extra` crusaders per broken wall, into its moat. See Turn.breach.
   */
  readonly breach?: {
    readonly turn: number;
    readonly by: string;
    readonly walls: Readonly<Record<string, string>>;
    readonly extra: readonly [number, number];
  };
  readonly dig?: {
    readonly every: number;
    readonly stages: readonly (readonly string[])[];
    readonly opened: Readonly<Record<string, string>>;
    /** Sealed rooms that are buried (dug out); the rest are grown over (cut free). */
    readonly buried: readonly string[];
    /**
     * What comes out of a room when it opens: in `rival.room`, a small mimic (revealed: it pops
     * out) with `rival.chance`; in any other room, one of the location's creatures with `creatureChance`.
     */
    readonly emerges?: {
      readonly creatureChance: number;
      readonly rival?: { readonly room: string; readonly chance: number; readonly line: string };
    };
    readonly leaves?: { readonly name: string; readonly line: string };
  };
}

const LOCATION_DATA = [
  {
    id: "manor", name: "Abandoned Manor", description: "A crumbling noble estate on the edge of civilization.", minTier: "Minor",
    flavorText: "Ivy chokes the stone walls. Every visitor seeks something — coin, glory, or forgotten secrets.",
    rooms: ["Grand Foyer", "Drawing Room", "Library", "Master Bedroom", "Wine Cellar", "Trophy Hall"],
    roomGraph: {
      "Grand Foyer":    ["Drawing Room", "Trophy Hall"],
      "Drawing Room":   ["Grand Foyer", "Library", "Master Bedroom"],
      "Library":        ["Drawing Room", "Wine Cellar"],
      "Master Bedroom": ["Drawing Room", "Trophy Hall"],
      "Wine Cellar":    ["Library"],
      "Trophy Hall":    ["Grand Foyer", "Master Bedroom"],
    },
    partySize: [4, 5], suspicionGrowthRate: 1,
    advantageTags: ["Storage", "Valuable", "Knowledge", "Comfort"],
    imageHint: "dark gothic manor house",
    locationCreatures: [
      { id: "rat", name: "Rat", ap: 1, discipline: 1, description: "A fat cellar rat." },
      { id: "cat", name: "Cat", ap: 2, discipline: 2, description: "A wary manor cat." },
      { id: "crow", name: "Crow", ap: 1, discipline: 1, description: "A rooftop crow, watching from the rafters." },
      { id: "bat", name: "Bat", ap: 1, discipline: 1, description: "A skittish bat from the upper floors." },
      { id: "spider", name: "Giant Spider", ap: 2, discipline: 2, description: "A large spider from the wine cellar." },
    ],
  },
  {
    id: "wizard_tower", name: "Wizard's Tower", description: "The abandoned spire of an eccentric arcanist.", minTier: "Minor",
    flavorText: "The smell of old spellwork clings to everything. Scholars come seeking tomes, apprentices seeking power.",
    rooms: ["Entrance Hall", "Alchemy Lab", "Arcane Library", "Observation Deck", "Vault", "Summoning Chamber"],
    roomGraph: {
      "Entrance Hall":      ["Alchemy Lab", "Vault"],
      "Alchemy Lab":        ["Entrance Hall", "Arcane Library"],
      "Arcane Library":     ["Alchemy Lab", "Observation Deck", "Summoning Chamber"],
      "Observation Deck":   ["Arcane Library"],
      "Vault":              ["Entrance Hall", "Summoning Chamber"],
      "Summoning Chamber":  ["Arcane Library", "Vault"],
    },
    partySize: [3, 4], suspicionGrowthRate: 2,
    advantageTags: ["Knowledge", "Valuable", "Structural"],
    imageHint: "tall dark wizard tower",
    locationCreatures: [
      { id: "imp", name: "Imp", ap: 3, discipline: 3, description: "A mischievous imp bound to the tower, now unruly." },
      { id: "familiar_cat", name: "Wizard's Familiar", ap: 2, discipline: 3, description: "An unnervingly intelligent cat." },
      { id: "arcane_rat", name: "Glowing Rat", ap: 1, discipline: 1, description: "A rat that absorbed too much residual magic." },
      { id: "homunculus", name: "Broken Homunculus", ap: 2, discipline: 2, description: "A failed creation, still lurching about." },
      { id: "ink_sprite", name: "Ink Sprite", ap: 1, discipline: 2, description: "A tiny creature made of escaped spell-ink." },
    ],
  },
  {
    id: "haunted_inn", name: "Haunted Roadside Inn", description: "A travelers' inn rumored to swallow guests whole.", minTier: "Minor",
    flavorText: "The sign creaks in windless air. The fireplace is always lit. Nobody checks out.",
    rooms: ["Common Room", "Kitchen", "Guest Rooms", "Cellar", "Stable", "Innkeeper's Quarters"],
    roomGraph: {
      "Common Room":         ["Kitchen", "Stable", "Guest Rooms"],
      "Kitchen":             ["Common Room", "Cellar", "Innkeeper's Quarters"],
      "Guest Rooms":         ["Common Room", "Innkeeper's Quarters"],
      "Cellar":              ["Kitchen"],
      "Stable":              ["Common Room"],
      "Innkeeper's Quarters":["Kitchen", "Guest Rooms"],
    },
    partySize: [4, 6], suspicionGrowthRate: 1,
    // One place in every party goes to something that haunts it (see nativeShare)
    nativeShare: 1,
    advantageTags: ["Comfort", "Social", "Storage", "Hospitality"],
    imageHint: "dark cozy haunted inn at night",
    locationCreatures: [
      { id: "zombie_guest", name: "Zombie Guest", ap: 3, discipline: 1, description: "A former patron who never left — in a manner of speaking." },
      { id: "plague_rat", name: "Plague Rat", ap: 2, discipline: 1, description: "A bloated rat with glazed eyes and slow, wrong movements." },
      { id: "zombie_cat", name: "Zombie Cat", ap: 2, discipline: 2, description: "A gaunt, reanimated kitchen cat — still meowing, somehow." },
      { id: "crawling_hand", name: "Crawling Hand", ap: 1, discipline: 1, description: "Something left behind by a previous guest. Just a hand." },
      { id: "rat", name: "Rat", ap: 1, discipline: 1, description: "An ordinary rat. Probably." },
    ],
  },
  {
    id: "cursed_chapel", name: "Cursed Chapel", description: "A remote shrine where the faithful stopped returning.", minTier: "Minor",
    flavorText: "Candles burn without wax. The altar is cold. Something old breathes in the walls.",
    rooms: ["Narthex", "Nave", "Vestry", "Crypt", "Bell Tower", "Cemetery"],
    roomGraph: {
      "Narthex":    ["Nave", "Cemetery"],
      "Nave":       ["Narthex", "Vestry", "Bell Tower"],
      "Vestry":     ["Nave", "Crypt"],
      "Crypt":      ["Vestry"],
      "Bell Tower": ["Nave"],
      "Cemetery":   ["Narthex"],
    },
    partySize: [3, 5], suspicionGrowthRate: 2,
    // One place in every party goes to something that haunts it (see nativeShare)
    nativeShare: 1,
    advantageTags: ["Religious", "Structural", "Valuable"],
    imageHint: "dark gothic chapel ruins",
    locationCreatures: [
      { id: "skeleton", name: "Animated Skeleton", ap: 2, discipline: 1, description: "A chapel guardian, long since unmoored from purpose." },
      { id: "crow", name: "Carrion Crow", ap: 1, discipline: 1, description: "A crow nesting in the bell tower." },
      { id: "zombie", name: "Grave Zombie", ap: 3, discipline: 1, description: "Clawed its way up from the cemetery. Slow but persistent." },
      { id: "bat", name: "Bat", ap: 1, discipline: 1, description: "Roosting in the vaulted ceiling." },
      { id: "bone_crow", name: "Bone Crow", ap: 2, discipline: 2, description: "A crow whose flesh has long since rotted — wings of bare bone, still flying." },
    ],
  },
  {
    id: "noble_estate", name: "Noble Estate", description: "A functioning estate whose lord has mysteriously vanished.", minTier: "Minor",
    flavorText: "The servants still go about their duties — or something wearing their faces does.",
    rooms: ["Entrance Hall", "Dining Room", "Study", "Armory", "Gardens", "Secret Passage"],
    roomGraph: {
      "Entrance Hall":  ["Dining Room", "Armory", "Gardens"],
      "Dining Room":    ["Entrance Hall", "Study"],
      "Study":          ["Dining Room", "Secret Passage"],
      "Armory":         ["Entrance Hall", "Secret Passage"],
      "Gardens":        ["Entrance Hall"],
      "Secret Passage": ["Study", "Armory"],
    },
    partySize: [5, 6], suspicionGrowthRate: 1,
    advantageTags: ["Valuable", "Comfort", "Social", "Authority"],
    imageHint: "grand dark noble estate mansion",
    locationCreatures: [
      { id: "cat", name: "Estate Cat", ap: 2, discipline: 2, description: "A pampered cat, now aimlessly wandering." },
      { id: "parrot", name: "Parrot", ap: 1, discipline: 2, description: "The lord's parrot. Still reciting overheard conversations." },
      { id: "rat", name: "Rat", ap: 1, discipline: 1, description: "Emboldened by the lord's absence." },
      { id: "weasel", name: "Weasel", ap: 1, discipline: 2, description: "Slipped in through the garden wall." },
      { id: "hound", name: "Stray Hound", ap: 2, discipline: 2, description: "A guard dog with nobody left to guard for." },
    ],
  },

  // ── The first ground past the starter five: Standard+ ──
  {
    id: "lonmouth", name: "Port City of Lonmouth", minTier: "Standard",
    description: "A busy harbor town of tarred docks, fish stalls and salt-stained warehouses, where cargo comes and goes on every tide.",
    flavorText: "Nobody counts the crates twice. Nobody notices when there's one more than yesterday.",
    rooms: ["Wharf Warehouse", "Harbormaster's Office", "Fish Market", "The Salted Gull", "The Docks", "Smugglers' Cave"],
    roomGraph: {
      "Wharf Warehouse":       ["Fish Market"],
      "Harbormaster's Office": ["Fish Market", "The Salted Gull"],
      "Fish Market":           ["Wharf Warehouse", "Harbormaster's Office", "The Docks"],
      "The Salted Gull":       ["Harbormaster's Office", "The Docks"],
      "The Docks":             ["Fish Market", "The Salted Gull", "Smugglers' Cave"],
      "Smugglers' Cave":       ["The Docks"],
    },
    partySize: [4, 5], suspicionGrowthRate: 1,
    advantageTags: ["Coastal", "Storage", "Dining"],
    imageHint: "a busy harbor town at dusk: tarred docks, fish stalls, warehouses and a smoky tavern above the water",
    // Two places in each party go to the town's own people
    nativeShare: 2,
    locationCreatures: [
      { id: "harbor_gull", name: "Harbor Gull", ap: 1, discipline: 2, description: "Loud, bold, and always after someone's fish.", rooms: ["The Docks", "Fish Market", "Wharf Warehouse"] },
      { id: "dock_crab", name: "Dock Crab", ap: 1, discipline: 2, description: "Sideways, snappish, and impossible to sweep off the boards.", rooms: ["The Docks", "Smugglers' Cave", "Fish Market"] },
      { id: "harbor_cat", name: "Harbor Cat", ap: 2, discipline: 2, description: "Fat on fish scraps and answerable to no one." },
      { id: "bilge_rat", name: "Bilge Rat", ap: 1, discipline: 1, description: "Came ashore with the last ship and never went back.", rooms: ["Wharf Warehouse", "Smugglers' Cave", "The Salted Gull"] },
      { id: "wharf_seal", name: "Wharf Seal", ap: 3, discipline: 2, description: "Sunning itself on the boards, waiting for the fishwives to drop something.", rooms: ["The Docks", "Fish Market"], max: 1 },
    ],
  },

  // ── Greater+: a school of magic ──

  {
    id: "old_academy", name: "The Old Academy", minTier: "Greater",
    description: "A rambling old school of magic around a cloistered courtyard, half library and half laboratory, where the scholars never look up from their books.",
    flavorText: "Everyone here is studying something. Nobody here is studying the furniture.",
    rooms: ["Great Library", "Lecture Hall", "Headmaster's Study", "Scriptorium", "Cloister Courtyard", "Alchemy Hall", "Dormitories", "Gatehouse", "Refectory"],
    roomGraph: {
      "Great Library":      ["Lecture Hall", "Scriptorium"],
      "Lecture Hall":       ["Great Library", "Headmaster's Study", "Cloister Courtyard"],
      "Headmaster's Study": ["Lecture Hall", "Alchemy Hall"],
      "Scriptorium":        ["Great Library", "Cloister Courtyard", "Dormitories"],
      "Cloister Courtyard": ["Lecture Hall", "Scriptorium", "Alchemy Hall", "Gatehouse"],
      "Alchemy Hall":       ["Headmaster's Study", "Cloister Courtyard", "Refectory"],
      "Dormitories":        ["Scriptorium", "Gatehouse"],
      "Gatehouse":          ["Dormitories", "Cloister Courtyard", "Refectory"],
      "Refectory":          ["Alchemy Hall", "Gatehouse"],
    },
    partySize: [3, 4], suspicionGrowthRate: 1,
    advantageTags: ["Knowledge", "Decor"],
    imageHint: "an old school of magic around a cloistered courtyard: towers of books, bubbling alembics, candlelit study rooms",
    // Everyone here counts toward the Tear in Time (except the Dropout, and pact companions)
    magicUsersOnly: true,
    locationCreatures: [
      { id: "academy_owl", name: "Academy Owl", ap: 2, discipline: 3, description: "Carries the post, and an air of disapproval." },
      { id: "library_mouse", name: "Library Mouse", ap: 1, discipline: 2, description: "Lives in the stacks and eats the footnotes.", rooms: ["Great Library", "Scriptorium", "Dormitories"] },
      { id: "lab_rat", name: "Lab Rat", ap: 1, discipline: 1, description: "Has been turned into a newt twice, and back again.", rooms: ["Alchemy Hall", "Refectory"] },
      { id: "bookworm", name: "Bookworm", ap: 1, discipline: 1, description: "An actual worm. It has read more than most of the students.", rooms: ["Great Library", "Scriptorium"] },
      { id: "stray_familiar", name: "Stray Familiar", ap: 2, discipline: 2, description: "Somebody's familiar, between somebodies." },
    ],
  },
  {
    id: "ruined_mill", name: "Ruined Watermill", minTier: "Greater",
    description: "An abandoned mill on a forgotten river bend, frequented by smugglers and wanderers.",
    flavorText: "The wheel still turns. Nobody remembers why. The grindstone is never warm.",
    rooms: ["Mill House", "Millpond Bank", "Grain Storage", "River Crossing", "Smuggler's Cellar", "Overgrown Track"],
    roomGraph: {
      "Mill House":       ["Millpond Bank", "Grain Storage", "Overgrown Track"],
      "Millpond Bank":    ["Mill House", "River Crossing"],
      "Grain Storage":    ["Mill House", "Smuggler's Cellar"],
      "River Crossing":   ["Millpond Bank"],
      "Smuggler's Cellar":["Grain Storage"],
      "Overgrown Track":  ["Mill House"],
    },
    partySize: [3, 5], suspicionGrowthRate: 1,
    advantageTags: ["Storage", "Rural", "Structural"],
    imageHint: "dark ruined watermill by a misty river at night",
    locationCreatures: [
      { id: "rat", name: "Rat", ap: 1, discipline: 1, description: "A mill rat, fat on old grain." },
      { id: "otter", name: "River Otter", ap: 2, discipline: 2, description: "Slipped in from the millpond." },
      { id: "frog", name: "Giant Frog", ap: 2, discipline: 1, description: "An enormous frog from the boggy millpond bank." },
      { id: "water_sprite", name: "Water Sprite", ap: 2, discipline: 2, description: "A small river spirit, displaced by the mill's ruin." },
      { id: "crow", name: "Crow", ap: 1, discipline: 1, description: "Roosting in the rotted mill beams." },
    ],
  },

  // ── Grand+ outdoor / wilderness locations ──
  {
    id: "country_road", name: "Country Road & Waystation", minTier: "Grand",
    description: "A lonely stretch of road with a crumbling waystation and a well-worn crossing.",
    flavorText: "Every traveler passes through. Few arrive where they planned. The road does not always lead where it once did.",
    rooms: ["Waystation Building", "Road West", "Road East", "Side Path", "Ditch & Hedgerow", "Milestone Stone"],
    roomGraph: {
      "Waystation Building": ["Milestone Stone"],
      "Road West":           ["Milestone Stone", "Side Path"],
      "Road East":           ["Milestone Stone"],
      "Side Path":           ["Road West", "Ditch & Hedgerow"],
      "Ditch & Hedgerow":    ["Side Path"],
      "Milestone Stone":     ["Waystation Building", "Road West", "Road East"],
    },
    partySize: [3, 6], suspicionGrowthRate: 1,
    advantageTags: ["Structural", "Rural", "Transport"],
    imageHint: "misty dark country road with old stone waystation at night",
    locationCreatures: [
      { id: "rat", name: "Rat", ap: 1, discipline: 1, description: "A road rat, scrounging from abandoned packs." },
      { id: "crow", name: "Crow", ap: 1, discipline: 1, description: "Perched on the milestone, watching travellers." },
      { id: "stray_dog", name: "Stray Dog", ap: 2, discipline: 2, description: "Following the road, hoping for scraps." },
      { id: "weasel", name: "Weasel", ap: 1, discipline: 2, description: "Darting through the hedgerow." },
      { id: "rabbit", name: "Rabbit", ap: 1, discipline: 1, description: "Surprisingly calm for something in a mimic's territory." },
    ],
  },
  {
    id: "crossroads", name: "The Crossroads", minTier: "Grand",
    description: "Four roads meet under a dead oak. Travelers pause here — and some never leave.",
    flavorText: "Locals avoid it after dark. Merchants lower their eyes at the centre stone. Smart people. Delicious people.",
    rooms: ["Centre Stone", "North Road", "South Road", "East Road", "West Road", "Hanging Tree"],
    roomGraph: {
      "Centre Stone":  ["North Road", "South Road", "East Road", "West Road"],
      "North Road":    ["Centre Stone", "Hanging Tree"],
      "South Road":    ["Centre Stone"],
      "East Road":     ["Centre Stone"],
      "West Road":     ["Centre Stone", "Hanging Tree"],
      "Hanging Tree":  ["North Road", "West Road"],
    },
    partySize: [4, 6], suspicionGrowthRate: 2,
    advantageTags: ["Transport", "Rural", "Structural"],
    imageHint: "dark crossroads at night with dead oak tree and stone marker",
    locationCreatures: [
      { id: "imp", name: "Crossroads Imp", ap: 3, discipline: 3, description: "Drawn by the old bargaining magic of the crossroads." },
      { id: "crow", name: "Crow", ap: 1, discipline: 1, description: "Seven of them, circling the hanging tree." },
      { id: "will_o_wisp", name: "Will-o'-Wisp", ap: 2, discipline: 1, description: "Luring travellers off the main road." },
      { id: "stray_dog", name: "Stray Dog", ap: 2, discipline: 2, description: "Bony and wary, living off scraps." },
    ],
  },
  {
    // Grand and up: its rooms want room-sized forms (a vault, a carriage, a bed, a stretch of wall)
    id: "border_guardhouse", name: "Border Guardhouse", minTier: "Grand",
    description: "A squat stone gatehouse on a lonely mountain pass, where soldiers check every traveler's papers.",
    flavorText: "Everyone passes through. Everyone is checked. The gate has never once failed to open — until now.",
    rooms: ["Gate Arch", "Guard Room", "Barracks", "Watch Tower", "Storeroom", "Stable Yard"],
    roomGraph: {
      "Gate Arch":   ["Guard Room", "Stable Yard"],
      "Guard Room":  ["Gate Arch", "Barracks", "Watch Tower"],
      "Barracks":    ["Guard Room", "Storeroom"],
      "Watch Tower": ["Guard Room"],
      "Storeroom":   ["Barracks"],
      "Stable Yard": ["Gate Arch"],
    },
    partySize: [4, 6], suspicionGrowthRate: 2,
    advantageTags: ["Structural", "Defensive", "Authority"],
    imageHint: "dark stone guardhouse gatehouse on mountain pass at night",
    locationCreatures: [
      { id: "guard_dog", name: "Guard Dog", ap: 3, discipline: 3, description: "A trained military hound, alert and aggressive." },
      { id: "rat", name: "Rat", ap: 1, discipline: 1, description: "Scrounging through the storeroom." },
      { id: "crow", name: "Crow", ap: 1, discipline: 1, description: "Perched on the battlement." },
      { id: "horse", name: "Warhorse", ap: 3, discipline: 2, description: "A soldier's mount, nervous and powerful." },
    ],
  },
  // ── Mass-gated Apex locations ──
  {
    id: "hidden_grove", name: "Hidden Grove", minTier: "Apex", minMass: 33,
    description: "A sacred clearing deep in old-growth forest, known to druids and the lost.",
    flavorText: "The trees here grow too straight. The silence is wrong. Something vast has been waiting for a very long time.",
    rooms: ["Grove Clearing", "Ancient Altar", "Forest Path", "Streamside Bank", "Old Well", "Collapsed Shrine"],
    roomGraph: {
      "Grove Clearing":   ["Ancient Altar", "Forest Path", "Streamside Bank"],
      "Ancient Altar":    ["Grove Clearing", "Collapsed Shrine"],
      "Forest Path":      ["Grove Clearing", "Old Well"],
      "Streamside Bank":  ["Grove Clearing", "Old Well"],
      "Old Well":         ["Forest Path", "Streamside Bank"],
      "Collapsed Shrine": ["Ancient Altar"],
    },
    partySize: [3, 5], suspicionGrowthRate: 1,
    advantageTags: ["Structural", "Religious", "Rural"],
    imageHint: "dark magical forest grove with ancient stone altar",
    locationCreatures: [
      { id: "wood_sprite", name: "Wood Sprite", ap: 2, discipline: 2, description: "A nimble fairy-like creature of living bark and leaf, darting between the roots." },
      { id: "fox", name: "Forest Fox", ap: 1, discipline: 2, description: "Curious and fast." },
      { id: "crow", name: "Crow", ap: 1, discipline: 1, description: "Watching from the branches above." },
      { id: "feral_boar", name: "Feral Boar", ap: 3, discipline: 2, description: "Ill-tempered and territorial." },
      { id: "will_o_wisp", name: "Will-o'-Wisp", ap: 2, discipline: 1, description: "A drifting light, leading the unwary astray." },
    ],
  },
  {
    id: "ruined_city", name: "Ruined City Quarter", minTier: "Apex", minMass: 30,
    description: "A collapsed district of a once-great city, now haunted by scavengers and the desperate.",
    flavorText: "The streets remember the sound of thousands. Now only footsteps of the bold — and the hungry — echo here.",
    rooms: ["Market Square", "Collapsed Temple", "Merchant Row", "Sewer Entrance", "Guard Tower Ruin", "City Gate"],
    roomGraph: {
      "Market Square":      ["Collapsed Temple", "Merchant Row", "City Gate"],
      "Collapsed Temple":   ["Market Square", "Sewer Entrance"],
      "Merchant Row":       ["Market Square", "Guard Tower Ruin"],
      "Sewer Entrance":     ["Collapsed Temple"],
      "Guard Tower Ruin":   ["Merchant Row", "City Gate"],
      "City Gate":          ["Market Square", "Guard Tower Ruin"],
    },
    partySize: [4, 7], suspicionGrowthRate: 1,
    advantageTags: ["Structural", "Valuable", "Defensive", "Authority"],
    imageHint: "dark ruined ancient city street at night with crumbling stone buildings",
    locationCreatures: [
      { id: "rat", name: "Rat", ap: 1, discipline: 1, description: "A city rat, bold and fat on ruin-scraps." },
      { id: "stray_dog", name: "Stray Dog", ap: 2, discipline: 2, description: "A pack dog gone feral in the ruins." },
      { id: "crow", name: "Crow", ap: 1, discipline: 1, description: "Nesting in collapsed rooftops." },
      { id: "giant_spider", name: "Giant Spider", ap: 3, discipline: 2, description: "Settled in the old sewer tunnels." },
      { id: "imp", name: "Scavenger Imp", ap: 3, discipline: 3, description: "Picking through rubble for shinies." },
    ],
  },
  {
    id: "abandoned_castle", name: "Abandoned Castle", minTier: "Apex", minMass: 35,
    description: "A crumbling fortress whose lord died without heir. Its gates still stand. Its walls still hold.",
    flavorText: "It has not fallen. It has simply been waiting for something worthy of its halls.",
    rooms: ["Great Hall", "Courtyard", "Gatehouse", "Lord's Chamber", "Dungeon", "Battlements"],
    roomGraph: {
      "Great Hall":    ["Courtyard", "Lord's Chamber", "Dungeon"],
      "Courtyard":     ["Great Hall", "Gatehouse", "Battlements"],
      "Gatehouse":     ["Courtyard"],
      "Lord's Chamber":["Great Hall", "Battlements"],
      "Dungeon":       ["Great Hall"],
      "Battlements":   ["Courtyard", "Lord's Chamber"],
    },
    partySize: [5, 7], suspicionGrowthRate: 1,
    advantageTags: ["Structural", "Defensive", "Authority", "Valuable"],
    imageHint: "dark abandoned medieval castle at night with torchlit courtyard",
    locationCreatures: [
      { id: "guard_dog", name: "Feral Hound", ap: 3, discipline: 2, description: "Once a castle guard dog, now wild." },
      { id: "bat", name: "Bat", ap: 1, discipline: 1, description: "Swarming from the dungeon." },
      { id: "rat", name: "Rat", ap: 1, discipline: 1, description: "Castle rats, bold and numerous." },
      { id: "skeleton", name: "Castle Shade", ap: 3, discipline: 2, description: "A soldier who never got the order to stand down." },
      { id: "crow", name: "Crow", ap: 1, discipline: 1, description: "Nesting in the battlements." },
    ],
  },
  // ── Giant realm locations ──
  {
    id: "giants_castle", name: "Giant's Castle", minTier: "Apex", minMass: 28,
    description: "A castle whose ceilings brush the clouds and whose doors are sized for creatures twenty feet tall.",
    flavorText: "Fe, fi, fo, fum. The giant smells something far too still. Something patient. Something hungry.",
    rooms: ["Great Hall", "Giant's Kitchen", "Treasury Vault", "Goose Chamber", "Sleeping Quarters", "Cloud Battlement"],
    roomGraph: {
      "Great Hall":         ["Giant's Kitchen", "Treasury Vault", "Cloud Battlement"],
      "Giant's Kitchen":    ["Great Hall", "Sleeping Quarters", "Goose Chamber"],
      "Treasury Vault":     ["Great Hall"],
      "Goose Chamber":      ["Giant's Kitchen"],
      "Sleeping Quarters":  ["Giant's Kitchen"],
      "Cloud Battlement":   ["Great Hall"],
    },
    partySize: [2, 4], suspicionGrowthRate: 1,
    advantageTags: ["Structural", "Valuable", "Comfort", "Authority"],
    imageHint: "enormous giant castle interior with oversized furniture and golden light",
    locationCreatures: [
      { id: "cloud_gosling", name: "Cloud Gosling", ap: 5, discipline: 2, description: "A downy gosling the size of a pony, strayed from the giant's flock." },
      { id: "cloud_sprite", name: "Cloud Sprite", ap: 3, discipline: 2, description: "A wispy spirit of condensed cloud-magic, drifting through the upper halls." },
      { id: "giant_rat", name: "Castle Rat (Giant-Sized)", ap: 3, discipline: 2, description: "As large as a dog, nesting in the kitchen stores." },
      { id: "giant_cat", name: "Giant's Cat", ap: 4, discipline: 3, description: "The giant's pet — the size of a lion, with a lion's temperament." },
      { id: "beanstalk_beetle", name: "Beanstalk Beetle", ap: 2, discipline: 1, description: "A beetle the size of a shield, clicking along the flagstones." },
    ],
    isGiantRealm: true,
  },
  {
    id: "cloud_kingdom", name: "Cloud Kingdom Outpost", minTier: "Apex", minMass: 38,
    description: "A floating fortress of cloud-stone and stormforged iron, reachable only by beanstalk or sorcery.",
    flavorText: "The floor is cloud. The walls are storm. The giants who live here have never feared anything — until now.",
    rooms: ["Storm Throne Room", "Cloud Forge", "Beanstalk Landing", "Giant's Larder", "Storm Battery", "High Nest"],
    roomGraph: {
      "Storm Throne Room": ["Cloud Forge", "Beanstalk Landing", "Giant's Larder"],
      "Cloud Forge":        ["Storm Throne Room", "Storm Battery"],
      "Beanstalk Landing":  ["Storm Throne Room", "High Nest"],
      "Giant's Larder":     ["Storm Throne Room"],
      "Storm Battery":      ["Cloud Forge"],
      "High Nest":          ["Beanstalk Landing"],
    },
    partySize: [2, 3], suspicionGrowthRate: 2,
    advantageTags: ["Structural", "Defensive", "Authority", "Valuable"],
    imageHint: "floating cloud fortress with storm giant throne room and lightning-lit sky",
    exclusiveRoster: true,
    locationCreatures: [
      { id: "storm_elemental", name: "Storm Elemental", ap: 2, discipline: 3, description: "A restless knot of wind and lightning. Edible, technically — though it fills you about as much as a gulp of air." },
      { id: "cloud_eagle", name: "Cloud Eagle", ap: 4, discipline: 3, description: "A vast raptor that nests in the high rafters — even giants give it space." },
      { id: "cloud_gosling", name: "Cloud Gosling", ap: 5, discipline: 2, description: "A fluffy cloud gosling, fattened on cloud-grain." },
      { id: "beanstalk_beetle", name: "Stormwood Beetle", ap: 3, discipline: 2, description: "Crackling faintly with static charge." },
    ],
    isGiantRealm: true,
  },
  {
    id: "lonely_moor", name: "Lonely Moor Shelter", minTier: "Apex",
    description: "A shepherd's bothy on an exposed moorland, the only shelter for miles.",
    flavorText: "The wind never stops. Travelers come desperate and grateful. Gratitude is delicious.",
    rooms: ["Bothy Interior", "Peat Stack", "Moorland Path North", "Moorland Path South", "Standing Stones", "Boggy Hollow"],
    roomGraph: {
      "Bothy Interior":       ["Peat Stack", "Moorland Path North"],
      "Peat Stack":           ["Bothy Interior", "Boggy Hollow"],
      "Moorland Path North":  ["Bothy Interior", "Standing Stones"],
      "Moorland Path South":  ["Standing Stones", "Boggy Hollow"],
      "Standing Stones":      ["Moorland Path North", "Moorland Path South"],
      "Boggy Hollow":         ["Peat Stack", "Moorland Path South"],
    },
    partySize: [2, 4], suspicionGrowthRate: 2,
    // One place in every party goes to something that haunts it (see nativeShare)
    nativeShare: 1,
    advantageTags: ["Structural", "Rural", "Comfort"],
    imageHint: "isolated stone bothy on a dark foggy moorland at night",
    locationCreatures: [
      { id: "moor_hound", name: "Moor Hound", ap: 3, discipline: 2, description: "A shaggy, half-wild dog that roams the bog paths." },
      { id: "bog_sprite", name: "Bog Sprite", ap: 2, discipline: 1, description: "A murky little spirit from the boggy hollow." },
      { id: "crow", name: "Crow", ap: 1, discipline: 1, description: "Black against gray sky, always watching." },
      { id: "adder", name: "Moorland Adder", ap: 1, discipline: 2, description: "A venomous snake basking near the peat stack." },
    ],
  },

  // ── Rare locations (open briefly at random; see advanceRareLocation) ──
  {
    id: "hollow_reliquary", name: "The Hollow Reliquary", minTier: "Standard", maxTier: "Apex",
    description: "A half-ruined shrine built around a sacred chest that once \"consumed the unworthy.\" Pilgrims still come.",
    flavorText: "The altar where the chest once stood is bare, scrubbed clean, and waiting. The faithful say it will return.",
    rooms: ["Nave", "Reliquary Vault", "Candle Gallery", "Pilgrims' Dormitory", "Bell Loft", "Ossuary"],
    roomGraph: {
      "Nave":                ["Reliquary Vault", "Candle Gallery", "Pilgrims' Dormitory"],
      "Reliquary Vault":     ["Nave", "Ossuary"],
      "Candle Gallery":      ["Nave", "Bell Loft"],
      "Pilgrims' Dormitory": ["Nave"],
      "Bell Loft":           ["Candle Gallery"],
      "Ossuary":             ["Reliquary Vault"],
    },
    partySize: [3, 4], suspicionGrowthRate: 1,
    advantageTags: ["Religious", "Valuable", "Storage"],
    imageHint: "candlelit ruined shrine with an empty altar and kneeling pilgrims",
    locationCreatures: [
      { id: "church_mouse", name: "Church Mouse", ap: 1, discipline: 1, description: "Fat on spilled communion bread." },
      { id: "dove", name: "Temple Dove", ap: 1, discipline: 1, description: "Kept for releasing at blessings." },
      { id: "bell_bat", name: "Bell-Loft Bat", ap: 1, discipline: 1, description: "Deaf from the bells, and unbothered by anything." },
      { id: "temple_cat", name: "Temple Cat", ap: 2, discipline: 2, description: "A sleek mouser the pilgrims think is lucky." },
      { id: "votive_lamb", name: "Votive Lamb", ap: 3, discipline: 1, description: "Brought by a pilgrim as an offering. To whom, it does not know." },
    ],
    rare: true,
    exclusiveRoster: true,
    alwaysIncludes: ["Wide-Eyed Pilgrim"],
  },
  {
    id: "mimic_nest", name: "The Mimic Nest", minTier: "Greater", maxTier: "Apex",
    description: "A derelict dockside warehouse where cargo shifts on its own and porters stop coming back. Your kind has nested here — and one of them is very old.",
    flavorText: "Too many crates. Too many chests. Some of them are breathing.",
    rooms: ["Loading Dock", "Crate Stacks", "Foreman's Office", "Cold Storage", "Rope Loft", "Bonded Vault"],
    roomGraph: {
      "Loading Dock":     ["Crate Stacks", "Foreman's Office"],
      "Crate Stacks":     ["Loading Dock", "Cold Storage", "Rope Loft"],
      "Foreman's Office": ["Loading Dock", "Bonded Vault"],
      "Cold Storage":     ["Crate Stacks"],
      "Rope Loft":        ["Crate Stacks"],
      "Bonded Vault":     ["Foreman's Office"],
    },
    partySize: [2, 3], suspicionGrowthRate: 1,
    advantageTags: ["Storage", "Coastal", "Transport"],
    imageHint: "dim dockside warehouse crammed with crates and chests, some of them slightly ajar",
    locationCreatures: [
      { id: "dock_rat", name: "Dock Rat", ap: 1, discipline: 1, description: "Bold, fat, and strangely nervous around the crates." },
      { id: "gull", name: "Harbor Gull", ap: 1, discipline: 1, description: "Wandered in through a broken skylight." },
      { id: "warehouse_cat", name: "Warehouse Cat", ap: 2, discipline: 2, description: "Hisses at certain crates and won't say why." },
      { id: "eel", name: "Bilge Eel", ap: 2, discipline: 1, description: "Slithering through the flooded corner of the dock." },
    ],
    rare: true,
    exclusiveRoster: true,
    rivalNest: [3, 4],
  },
  {
    id: "sinking_ship", name: "The Sinking Ship", minTier: "Lesser", maxTier: "Apex",
    description: "A merchant ship holed on the rocks and going down fast. Its captain refuses to leave without the strongbox.",
    flavorText: "Every timber groans. The water is already in the hold, and rising. Whatever you mean to eat, eat it quickly.",
    rooms: ["Main Deck", "Quarterdeck", "Captain's Cabin", "Galley", "Cargo Hold", "Bilge"],
    roomGraph: {
      "Main Deck":       ["Quarterdeck", "Galley", "Cargo Hold"],
      "Quarterdeck":     ["Main Deck", "Captain's Cabin"],
      "Captain's Cabin": ["Quarterdeck"],
      "Galley":          ["Main Deck"],
      "Cargo Hold":      ["Main Deck", "Bilge"],
      "Bilge":           ["Cargo Hold"],
    },
    partySize: [3, 4], suspicionGrowthRate: 1,
    advantageTags: ["Storage", "Coastal", "Transport"],
    imageHint: "listing merchant ship at night, water pouring into the hold, lanterns swinging",
    locationCreatures: [
      { id: "ship_rat", name: "Ship Rat", ap: 1, discipline: 1, description: "Already climbing for the rigging." },
      { id: "gull", name: "Harbor Gull", ap: 1, discipline: 1, description: "Circling, waiting to see what floats." },
      { id: "crab", name: "Rock Crab", ap: 1, discipline: 2, description: "Came in through the hole in the hull." },
      { id: "ships_cat", name: "Ship's Cat", ap: 2, discipline: 2, description: "Furious about the water." },
    ],
    rare: true,
    exclusiveRoster: true,
    alwaysIncludes: ["Ship's Captain"],
    sinkingTurns: 15,
  },
  {
    // Everyone's a buyer but the tiny folk: impress the right one and they take you home
    id: "feywild_market", name: "The Feywild Market", minTier: "Minor", maxTier: "Apex",
    description: "A midnight market under the hollow hills, where the fey buy and sell things no mortal market would touch. Everything is for sale. So, it turns out, are you.",
    flavorText: "Lanterns that are really fireflies, stalls that are really mushrooms, and buyers who know exactly what they want. Be what they want.",
    rooms: ["Mushroom-Ring Gate", "Glimmer Stalls", "Moonlit Fountain", "Thornbriar Tent", "Hollow-Tree Stall", "Toadstool Tavern"],
    roomGraph: {
      "Mushroom-Ring Gate": ["Glimmer Stalls", "Moonlit Fountain"],
      "Glimmer Stalls":     ["Mushroom-Ring Gate", "Thornbriar Tent"],
      "Moonlit Fountain":   ["Mushroom-Ring Gate", "Thornbriar Tent", "Hollow-Tree Stall"],
      "Thornbriar Tent":    ["Glimmer Stalls", "Moonlit Fountain", "Toadstool Tavern"],
      "Hollow-Tree Stall":  ["Moonlit Fountain", "Toadstool Tavern"],
      "Toadstool Tavern":   ["Thornbriar Tent", "Hollow-Tree Stall"],
    },
    partySize: [4, 6], suspicionGrowthRate: 1,
    advantageTags: ["Valuable", "Decor", "Entertainment"],
    imageHint: "a moonlit fairy market of mushroom stalls and firefly lanterns under a hollow hill",
    rare: true,
    exclusiveRoster: true,
    market: {
      allure: -2,
      closesAt: 50,
      visitors: [
        {
          name: "Traveling Merchant", chance: 0.5, arrive: [3, 10], stays: 15, room: "Mushroom-Ring Gate",
          to: "curio_shop", setDownIn: "Back Room", home: "Appraiser's Desk",
          arriveLine: "A mortal cart rattles through the Mushroom-Ring Gate: the Traveling Merchant, come to buy curiosities for his shop.",
          soldLine: "The Traveling Merchant pays without haggling (a fey market spoils you for haggling), wraps you in sackcloth and loads you onto his cart. The road is long and bumpy.",
        },
        {
          name: "Hobgoblin Haggler", chance: 0.5, arrive: [3, 10], stays: 15, room: "Toadstool Tavern",
          to: "goblin_market", setDownIn: "Haggler's Stall", home: "Haggler's Stall",
          arriveLine: "A Hobgoblin Haggler shoulders in through the Toadstool Tavern, sack over one shoulder, looking for bargains to sell on below.",
          soldLine: "The Hobgoblin Haggler beats the price down to almost nothing, stuffs you in his sack, and carries you down, and down, and down, into the dark under the hill.",
        },
      ],
    },
    locationCreatures: [
      { id: "glowcap_moth", name: "Glowcap Moth", ap: 1, discipline: 1, description: "Its wings are the color of the mushroom it was born on." },
      { id: "toadstool_frog", name: "Toadstool Frog", ap: 1, discipline: 2, description: "Sits on the stalls, and croaks at the prices." },
      { id: "jarred_wisp", name: "Will-o'-Wisp in a Jar", ap: 2, discipline: 1, max: 1, description: "For sale. It would rather not be." },
      { id: "market_hare", name: "Moon Hare", ap: 2, discipline: 3, description: "Nobody owns it, and it sells nothing. It just likes markets." },
    ],
  },
  {
    // The rooms never stay put: one of three patterns a hunt, each a cycle of arrangements (see library)
    id: "endless_library", name: "The Endless Library", minTier: "Greater", maxTier: "Apex",
    description: "A library of magic with no end and no fixed shape. Its rooms turn, slide and swap places when nobody's looking, and somewhere in it a Warlock has shut himself away with what he found.",
    flavorText: "Shelves grind past each other like millstones. The way you came in is not the way out. It never was.",
    rooms: ["Main Entrance", "Reading Room", "Card Catalogue", "Map Room", "Spiral Stair", "Scroll Vault", "Bestiary Stacks", "Forbidden Section", "Warlock's Study"],
    roomGraph: {
      "Main Entrance": ["Reading Room", "Spiral Stair", "Card Catalogue"],
      "Reading Room": ["Map Room", "Main Entrance"],
      "Card Catalogue": ["Main Entrance", "Scroll Vault"],
      "Map Room": ["Spiral Stair", "Reading Room"],
      "Spiral Stair": ["Map Room", "Scroll Vault", "Main Entrance"],
      "Scroll Vault": ["Spiral Stair", "Card Catalogue"],
      "Bestiary Stacks": ["Forbidden Section"],
      "Forbidden Section": ["Bestiary Stacks"],
      "Warlock's Study": [],
    },
    partySize: [3, 5], suspicionGrowthRate: 1,
    advantageTags: ["Knowledge", "Decor"],
    imageHint: "an impossible library of shifting shelves and stairways, candles floating between the stacks",
    rare: true,
    // Magic users, like the Old Academy: wizards from anywhere, and its own three
    magicUsersOnly: true,
    alwaysIncludes: ["Warlock of the Stacks"],
    actionLimit: 30,
    library: {
      every: [2, 10],
      entrance: "Main Entrance",
      study: "Warlock's Study",
      warlock: "Warlock of the Stacks",
      patterns: [
      // The study in the middle (through the Forbidden Section, then the Bestiary Stacks)
      [
          { cells: { "Map Room": [0, 0], "Spiral Stair": [1, 0], "Scroll Vault": [2, 0], "Reading Room": [0, 1], "Main Entrance": [1, 1], "Card Catalogue": [2, 1], "Forbidden Section": [0, 2], "Bestiary Stacks": [1, 2], "Warlock's Study": [2, 2] },
            links: [["Map Room", "Spiral Stair"], ["Spiral Stair", "Scroll Vault"], ["Map Room", "Reading Room"], ["Reading Room", "Main Entrance"], ["Main Entrance", "Spiral Stair"], ["Main Entrance", "Card Catalogue"], ["Scroll Vault", "Card Catalogue"], ["Forbidden Section", "Bestiary Stacks"]] },
          { cells: { "Spiral Stair": [0, 0], "Scroll Vault": [1, 0], "Map Room": [2, 0], "Main Entrance": [0, 1], "Forbidden Section": [1, 1], "Reading Room": [2, 1], "Card Catalogue": [0, 2], "Warlock's Study": [1, 2], "Bestiary Stacks": [2, 2] },
            links: [["Spiral Stair", "Scroll Vault"], ["Scroll Vault", "Map Room"], ["Map Room", "Reading Room"], ["Spiral Stair", "Main Entrance"], ["Main Entrance", "Card Catalogue"], ["Main Entrance", "Forbidden Section"]] },
          { cells: { "Scroll Vault": [0, 0], "Map Room": [1, 0], "Spiral Stair": [2, 0], "Card Catalogue": [0, 1], "Reading Room": [1, 1], "Main Entrance": [2, 1], "Warlock's Study": [0, 2], "Forbidden Section": [1, 2], "Bestiary Stacks": [2, 2] },
            links: [["Map Room", "Spiral Stair"], ["Map Room", "Reading Room"], ["Card Catalogue", "Reading Room"], ["Reading Room", "Main Entrance"], ["Spiral Stair", "Main Entrance"], ["Forbidden Section", "Bestiary Stacks"]] },
          { cells: { "Forbidden Section": [0, 0], "Bestiary Stacks": [1, 0], "Map Room": [2, 0], "Reading Room": [0, 1], "Warlock's Study": [1, 1], "Spiral Stair": [2, 1], "Card Catalogue": [0, 2], "Main Entrance": [1, 2], "Scroll Vault": [2, 2] },
            links: [["Map Room", "Spiral Stair"], ["Spiral Stair", "Scroll Vault"], ["Scroll Vault", "Main Entrance"], ["Main Entrance", "Card Catalogue"], ["Card Catalogue", "Reading Room"], ["Reading Room", "Forbidden Section"], ["Bestiary Stacks", "Warlock's Study"]] },
      ],
      // The study in the top right (through the Spiral Stair, then the Scroll Vault)
      [
          { cells: { "Reading Room": [0, 0], "Map Room": [1, 0], "Warlock's Study": [2, 0], "Card Catalogue": [0, 1], "Main Entrance": [1, 1], "Forbidden Section": [2, 1], "Spiral Stair": [0, 2], "Scroll Vault": [1, 2], "Bestiary Stacks": [2, 2] },
            links: [["Reading Room", "Map Room"], ["Reading Room", "Card Catalogue"], ["Card Catalogue", "Main Entrance"], ["Main Entrance", "Map Room"], ["Main Entrance", "Forbidden Section"], ["Forbidden Section", "Bestiary Stacks"], ["Spiral Stair", "Scroll Vault"]] },
          { cells: { "Map Room": [0, 0], "Spiral Stair": [1, 0], "Reading Room": [2, 0], "Main Entrance": [0, 1], "Card Catalogue": [1, 1], "Bestiary Stacks": [2, 1], "Forbidden Section": [0, 2], "Scroll Vault": [1, 2], "Warlock's Study": [2, 2] },
            links: [["Map Room", "Main Entrance"], ["Map Room", "Spiral Stair"], ["Main Entrance", "Card Catalogue"], ["Card Catalogue", "Bestiary Stacks"], ["Bestiary Stacks", "Reading Room"], ["Main Entrance", "Forbidden Section"]] },
          { cells: { "Card Catalogue": [0, 0], "Reading Room": [1, 0], "Main Entrance": [2, 0], "Forbidden Section": [0, 1], "Bestiary Stacks": [1, 1], "Map Room": [2, 1], "Warlock's Study": [0, 2], "Spiral Stair": [1, 2], "Scroll Vault": [2, 2] },
            links: [["Card Catalogue", "Reading Room"], ["Reading Room", "Main Entrance"], ["Card Catalogue", "Forbidden Section"], ["Forbidden Section", "Bestiary Stacks"], ["Bestiary Stacks", "Map Room"], ["Main Entrance", "Map Room"], ["Spiral Stair", "Scroll Vault"]] },
          { cells: { "Main Entrance": [0, 0], "Scroll Vault": [1, 0], "Warlock's Study": [2, 0], "Bestiary Stacks": [0, 1], "Forbidden Section": [1, 1], "Card Catalogue": [2, 1], "Map Room": [0, 2], "Reading Room": [1, 2], "Spiral Stair": [2, 2] },
            links: [["Main Entrance", "Bestiary Stacks"], ["Bestiary Stacks", "Forbidden Section"], ["Forbidden Section", "Card Catalogue"], ["Bestiary Stacks", "Map Room"], ["Map Room", "Reading Room"], ["Reading Room", "Spiral Stair"], ["Scroll Vault", "Warlock's Study"]] },
      ],
      // The study in the top right, up a secret stair from the far corner (through the Map Room, the Scroll Vault, then the Forbidden Section)
      [
          { cells: { "Main Entrance": [0, 0], "Reading Room": [1, 0], "Spiral Stair": [2, 0], "Card Catalogue": [0, 1], "Map Room": [1, 1], "Bestiary Stacks": [2, 1], "Scroll Vault": [0, 2], "Forbidden Section": [1, 2], "Warlock's Study": [2, 2] },
            links: [["Main Entrance", "Reading Room"], ["Reading Room", "Spiral Stair"], ["Main Entrance", "Card Catalogue"], ["Spiral Stair", "Bestiary Stacks"], ["Card Catalogue", "Map Room"], ["Map Room", "Reading Room"], ["Scroll Vault", "Forbidden Section"]] },
          { cells: { "Bestiary Stacks": [0, 0], "Spiral Stair": [1, 0], "Main Entrance": [2, 0], "Reading Room": [0, 1], "Card Catalogue": [1, 1], "Map Room": [2, 1], "Warlock's Study": [0, 2], "Forbidden Section": [1, 2], "Scroll Vault": [2, 2] },
            links: [["Bestiary Stacks", "Spiral Stair"], ["Spiral Stair", "Main Entrance"], ["Bestiary Stacks", "Reading Room"], ["Reading Room", "Card Catalogue"], ["Spiral Stair", "Card Catalogue"], ["Map Room", "Scroll Vault"]] },
          { cells: { "Card Catalogue": [0, 0], "Main Entrance": [1, 0], "Reading Room": [2, 0], "Map Room": [0, 1], "Bestiary Stacks": [1, 1], "Spiral Stair": [2, 1], "Scroll Vault": [0, 2], "Forbidden Section": [1, 2], "Warlock's Study": [2, 2] },
            links: [["Card Catalogue", "Main Entrance"], ["Main Entrance", "Reading Room"], ["Card Catalogue", "Map Room"], ["Map Room", "Bestiary Stacks"], ["Bestiary Stacks", "Spiral Stair"], ["Reading Room", "Spiral Stair"], ["Scroll Vault", "Forbidden Section"]] },
          { cells: { "Reading Room": [0, 0], "Bestiary Stacks": [1, 0], "Warlock's Study": [2, 0], "Main Entrance": [0, 1], "Card Catalogue": [1, 1], "Spiral Stair": [2, 1], "Forbidden Section": [0, 2], "Map Room": [1, 2], "Scroll Vault": [2, 2] },
            links: [["Reading Room", "Bestiary Stacks"], ["Reading Room", "Main Entrance"], ["Main Entrance", "Card Catalogue"], ["Card Catalogue", "Spiral Stair"], ["Bestiary Stacks", "Card Catalogue"], ["Map Room", "Scroll Vault"], ["Forbidden Section", "Warlock's Study"]] },
      ],
      ],
    },
    locationCreatures: [
      { id: "bookworm", name: "Bookworm", ap: 1, discipline: 1, description: "Has eaten its way through three volumes of the same encyclopedia." },
      { id: "library_owl", name: "Library Owl", ap: 2, discipline: 3, description: "Shushes anything that moves." },
      { id: "ink_imp", name: "Ink Imp", ap: 2, discipline: 2, description: "Crawled out of a spilled inkwell and never went back." },
      { id: "paper_moth", name: "Paper Moth", ap: 1, discipline: 1, description: "Folded from a page of a spellbook. Still a little magical." },
    ],
  },
  {
    // Opened only by a lead: found out at the Border Guardhouse, the mimic hears where they'd have put it
    id: "prison_of_the_damned", name: "The Prison of the Damned", minTier: "Grand", maxTier: "Apex",
    description: "A fortress gaol in the mountains past the border, where the realm locks away the criminals and monsters it can't kill. Every cell has a door, and every door has a lock.",
    flavorText: "Keys turn. Doors slam. Somewhere below, something enormous rattles its chains. Everyone here is waiting for something.",
    rooms: ["Condemned Cell", "Guardroom", "Debtors' Cell", "West Block", "Yard", "East Block", "Beast Pit", "Warden's Office", "Oubliette"],
    roomGraph: {
      "Guardroom":       ["Yard", "West Block", "East Block"],
      "Yard":            ["Guardroom", "West Block", "East Block", "Warden's Office"],
      "Warden's Office": ["Yard", "West Block", "East Block"],
      "West Block":      ["Yard", "Guardroom", "Warden's Office", "Condemned Cell", "Beast Pit"],
      "East Block":      ["Yard", "Guardroom", "Warden's Office", "Debtors' Cell", "Oubliette"],
      "Condemned Cell":  ["West Block"],
      "Beast Pit":       ["West Block"],
      "Debtors' Cell":   ["East Block"],
      "Oubliette":       ["East Block"],
    },
    partySize: [7, 8], suspicionGrowthRate: 2,
    advantageTags: ["Structural", "Defensive", "Storage"],
    imageHint: "a grim mountain prison at night, torchlit cell blocks around a stone yard, iron-barred doors",
    rare: true,
    lead: {
      from: "border_guardhouse", on: "foundOut",
      line: "⛓️ As you flee, a guard shouts after you: \"There's a cell in the Prison of the Damned with your name on it!\" Now you know where it is.",
      codex: "Be found out at the Border Guardhouse. The guards will tell you where they'd have put you",
    },
    exclusiveRoster: true,
    alwaysIncludes: ["Jailer", "Turnkey", "Beastkeeper", "Prison Warden"],
    prison: {
      // One key to each cell, and each guard carries one
      keys: { "Condemned Cell": "Jailer", "Debtors' Cell": "Turnkey", "Beast Pit": "Beastkeeper", "Oubliette": "Prison Warden" },
      // Each round is a loop of rooms, one a turn, along the corridors (a guard looks through the
      // bars, never goes in)
      patrols: [
        { name: "Jailer", route: ["Guardroom", "West Block"], every: 2, offset: 0 },
        { name: "Turnkey", route: ["Guardroom", "East Block"], every: 2, offset: 1 },
        { name: "Beastkeeper", route: ["West Block", "Warden's Office", "East Block", "Warden's Office"], every: 3, offset: 2 },
        { name: "Prison Warden", route: ["Warden's Office", "West Block", "Guardroom", "East Block", "Yard"], every: 3, offset: 1 },
      ],
      transferEvery: 7,
    },
    locationCreatures: [
      { id: "prison_rat", name: "Prison Rat", ap: 1, discipline: 1, description: "Fat on stolen bread. Squeezes under every door." },
      { id: "cockroach", name: "Cockroach", ap: 1, discipline: 1, description: "Has outlived three wardens." },
      { id: "yard_crow", name: "Yard Crow", ap: 1, discipline: 2, description: "Waits on the wall for the prisoners' scraps.", rooms: ["Yard", "Guardroom"] },
      { id: "jail_cat", name: "Jail Cat", ap: 2, discipline: 2, description: "The guards' cat. Paid in rats.", max: 1 },
    ],
  },
  {
    // Opened only by a lead: a Strike missed in The Salted Gull at Lonmouth knocks a lantern over
    id: "burning_gull", name: "The Burning Gull", minTier: "Standard", maxTier: "Grand",
    description: "The Salted Gull, Lonmouth's smoky harbor tavern, the night a lantern went over in a struggle by the bar. The fire is still spreading, and nobody is paying attention to the furniture.",
    flavorText: "Smoke rolls along the ceiling. Someone is shouting for buckets. Nobody notices one more thing standing in the haze.",
    rooms: ["Guest Rooms", "Upper Landing", "Landlord's Rooms", "Kitchen", "Taproom", "Snug", "Cellar", "Street Door", "Stable Yard"],
    roomGraph: {
      "Guest Rooms":      ["Upper Landing"],
      "Upper Landing":    ["Guest Rooms", "Landlord's Rooms", "Taproom"],
      "Landlord's Rooms": ["Upper Landing"],
      "Kitchen":          ["Taproom", "Cellar"],
      "Taproom":          ["Upper Landing", "Kitchen", "Snug", "Street Door"],
      "Snug":             ["Taproom", "Stable Yard"],
      "Cellar":           ["Kitchen"],
      "Street Door":      ["Taproom", "Stable Yard"],
      "Stable Yard":      ["Snug", "Street Door"],
    },
    partySize: [5, 6], suspicionGrowthRate: 1,
    advantageTags: ["Dining", "Storage", "Coastal"],
    imageHint: "a harbor tavern on fire at night, smoke pouring from the windows, people with buckets in the street",
    locationCreatures: [
      { id: "bilge_rat", name: "Bilge Rat", ap: 1, discipline: 1, description: "Fleeing the smoke, like everyone else.", rooms: ["Cellar", "Kitchen", "Stable Yard"] },
      { id: "harbor_cat", name: "Harbor Cat", ap: 2, discipline: 2, description: "The Gull's own mouser, outraged by the whole business." },
      { id: "harbor_gull", name: "Harbor Gull", ap: 1, discipline: 2, description: "Came in for the dropped suppers.", rooms: ["Street Door", "Stable Yard", "Taproom"] },
    ],
    rare: true,
    exclusiveRoster: true,
    alwaysIncludes: ["Landlord of the Gull"],
    lead: {
      from: "lonmouth", on: "missedStrike", room: "The Salted Gull",
      line: "🏮 Your lunge goes wide and catches a lantern on the bar. It shatters; burning oil runs across the boards. Behind you, someone screams \"Fire!\" By the time anyone thinks to look for you, the Salted Gull is burning.",
      codex: "Miss a Strike in The Salted Gull, at the Port City of Lonmouth. A lantern goes over in the struggle",
    },
    fire: { start: "Taproom", exits: ["Street Door", "Stable Yard"] },
  },
  {
    // Opened from the Codex itself: pull the Book on its Forms page (see the Codex's FormsSection)
    id: "authors_study", name: "The Author's Study", minTier: "Minor", maxTier: "Apex",
    description: "The hidden study of the scholar who wrote the Codex of Forms, behind a bookcase that swings open if you pull the right book. Inside, everything is the size the Author wants it to be: even you.",
    flavorText: "Ink, candle smoke and a hundred half-finished pages. Somewhere a quill is scratching. Someone is writing about you.",
    rooms: ["Behind the Bookcase", "Reading Nook", "Archive Stacks", "Writing Room", "Copying Room", "Specimen Cabinet"],
    roomGraph: {
      "Behind the Bookcase": ["Reading Nook", "Archive Stacks"],
      "Reading Nook":        ["Behind the Bookcase", "Writing Room"],
      "Archive Stacks":      ["Behind the Bookcase", "Writing Room", "Copying Room"],
      "Writing Room":        ["Reading Nook", "Archive Stacks", "Specimen Cabinet"],
      "Copying Room":        ["Archive Stacks"],
      "Specimen Cabinet":    ["Writing Room"],
    },
    partySize: [4, 4], suspicionGrowthRate: 2,
    advantageTags: ["Knowledge", "Storage", "Decor"],
    imageHint: "a cramped, candlelit scholar's study behind a swung-open bookcase, piles of manuscripts, specimen jars, a quill mid-sentence",
    locationCreatures: [
      { id: "authors_cat", name: "The Author's Cat", ap: 2, discipline: 3, description: "Sleeps on whatever the Author is writing. Watches everything else.", max: 1 },
      { id: "bookworm", name: "Bookworm", ap: 1, discipline: 1, description: "Has eaten its way through three volumes of the Codex.", rooms: ["Archive Stacks", "Reading Nook"] },
      { id: "paper_moth", name: "Paper Moth", ap: 1, discipline: 1, description: "Folded from a discarded page. It flutters toward the candles." },
    ],
    rare: true,
    exclusiveRoster: true,
    alwaysIncludes: ["The Author"],
    // Anansi, who owns every story ever told, comes now and then to see how this one ends
    realMonsters: { chance: 1 / 4, names: ["Anansi"] },
    lead: {
      from: "codex", on: "codex",
      line: "📚 The Book doesn't come off the shelf. It tilts, and somewhere a bookcase swings open: the Author's Study is within reach.",
      codex: "Pull the right book in the Codex. Some of them aren't just for reading",
    },
    study: { author: "The Author", entryLines: 8 },
  },
  // ── Carried off from the market (see carriedFrom): only reachable by being bought ──
  {
    id: "curio_shop", name: "The Curio Shop", minTier: "Minor", carriedFrom: "feywild_market",
    description: "The Traveling Merchant's antiques shop, crammed with everything he has ever bought on the road. Including, now, you.",
    flavorText: "Dust, price tags, and a bell over the door. Every object here has a story. Yours has teeth.",
    rooms: ["Display Window", "Shop Floor", "Back Room", "Appraiser's Desk", "Cellar Stock", "Upstairs Lodging"],
    roomGraph: {
      "Display Window":   ["Shop Floor"],
      "Shop Floor":       ["Display Window", "Appraiser's Desk"],
      "Back Room":        ["Appraiser's Desk", "Cellar Stock"],
      "Appraiser's Desk": ["Shop Floor", "Back Room", "Upstairs Lodging"],
      "Cellar Stock":     ["Back Room"],
      "Upstairs Lodging": ["Appraiser's Desk"],
    },
    partySize: [3, 4], suspicionGrowthRate: 1,
    advantageTags: ["Valuable", "Decor", "Storage"],
    imageHint: "a cluttered antiques shop at dusk, price tags on everything, a bell over the door",
    exclusiveRoster: true,
    locationCreatures: [
      { id: "shop_cat", name: "Shop Cat", ap: 2, discipline: 2, description: "Sleeps on the most expensive thing in the shop, always." },
      { id: "dust_moth", name: "Dust Moth", ap: 1, discipline: 1, description: "Lives in the furs. Eats the furs." },
      { id: "caged_pixie", name: "Caged Pixie", ap: 3, discipline: 2, max: 1, description: "Bought at the same market you were. Not for sale; for display." },
      { id: "cellar_mouse", name: "Cellar Mouse", ap: 1, discipline: 1, rooms: ["Cellar Stock", "Back Room"], description: "Has nibbled the corner off every crate down here." },
    ],
  },
  {
    id: "goblin_market", name: "The Goblin Market", minTier: "Minor", carriedFrom: "feywild_market",
    description: "The black market under the hill, where the goblins sell what was stolen, smuggled or never meant to be sold at all.",
    flavorText: "Torchlight, haggling, and a sign in goblin that roughly reads: NO REFUNDS. NO QUESTIONS. NO.",
    rooms: ["Tunnel Mouth", "Haggler's Stall", "Fence's Den", "Fungus Bazaar", "Smugglers' Cistern", "Pit Ring"],
    roomGraph: {
      "Tunnel Mouth":       ["Haggler's Stall", "Fence's Den"],
      "Haggler's Stall":    ["Tunnel Mouth", "Fungus Bazaar"],
      "Fence's Den":        ["Tunnel Mouth", "Fungus Bazaar", "Smugglers' Cistern"],
      "Fungus Bazaar":      ["Haggler's Stall", "Fence's Den", "Pit Ring"],
      "Smugglers' Cistern": ["Fence's Den", "Pit Ring"],
      "Pit Ring":           ["Fungus Bazaar", "Smugglers' Cistern"],
    },
    partySize: [3, 4], suspicionGrowthRate: 1,
    advantageTags: ["Valuable", "Storage", "Entertainment"],
    imageHint: "a torchlit underground goblin bazaar of stolen goods, stalls carved into the rock",
    exclusiveRoster: true,
    locationCreatures: [
      { id: "cave_rat", name: "Cave Rat", ap: 1, discipline: 1, description: "Blind, fat, and on the goblins' payroll." },
      { id: "glowworm", name: "Glowworm", ap: 1, discipline: 1, description: "Hung from the ceiling as a lamp, against its will." },
      { id: "tunnel_bat", name: "Tunnel Bat", ap: 1, discipline: 2, description: "Roosts over the Pit Ring and cheers, in its way." },
      { id: "fungus_toad", name: "Fungus Toad", ap: 2, discipline: 2, description: "Grows mushrooms on its back. The goblins sell those too." },
    ],
  },
  {
    // Three wagons down the middle; each stop's side rooms open around them (see roomLayouts)
    id: "traveling_caravan", name: "The Traveling Caravan", minTier: "Minor", maxTier: "Apex",
    description: "A merchant caravan on the long road somewhere, stopping wherever there's water, trade, or a fire for the night. It waits for no one.",
    flavorText: "Wagons creak, the mule complains, and the Caravan Master is counting crates again. One of them is counting back.",
    rooms: [
      "Lead Wagon", "Supply Wagon", "Handcart",
      "Stable Yard", "Loading Yard", "Well Square", "Trading Post",
      "Tents", "Creek Bank", "Hitching Line", "Fire Pit",
      "Market Stalls", "Town Square", "Smithy", "Tavern Yard",
      "Riverside Shrine", "Reed Beds", "Toll House", "Ferry Landing",
    ],
    roomGraph: {
      "Lead Wagon":       ["Supply Wagon", "Stable Yard", "Well Square", "Tents", "Hitching Line", "Market Stalls", "Riverside Shrine"],
      "Supply Wagon":     ["Lead Wagon", "Handcart", "Loading Yard", "Fire Pit", "Town Square", "Smithy", "Toll House"],
      "Handcart":         ["Supply Wagon", "Trading Post", "Creek Bank", "Tavern Yard", "Reed Beds", "Ferry Landing"],
      // Hollowbrook
      "Stable Yard":      ["Lead Wagon", "Loading Yard"],
      "Loading Yard":     ["Supply Wagon", "Stable Yard"],
      "Well Square":      ["Lead Wagon"],
      "Trading Post":     ["Handcart"],
      // The Camp Grounds
      "Tents":            ["Lead Wagon"],
      "Creek Bank":       ["Handcart"],
      "Hitching Line":    ["Lead Wagon", "Fire Pit"],
      "Fire Pit":         ["Supply Wagon", "Hitching Line"],
      // Millford
      "Market Stalls":    ["Lead Wagon", "Town Square"],
      "Town Square":      ["Supply Wagon", "Market Stalls"],
      "Smithy":           ["Supply Wagon", "Tavern Yard"],
      "Tavern Yard":      ["Handcart", "Smithy"],
      // Greywater Ferry
      "Riverside Shrine": ["Lead Wagon"],
      "Reed Beds":        ["Handcart"],
      "Toll House":       ["Supply Wagon", "Ferry Landing"],
      "Ferry Landing":    ["Handcart", "Toll House"],
    },
    partySize: [6, 7], suspicionGrowthRate: 1,
    advantageTags: ["Transport", "Storage", "Rural"],
    imageHint: "a line of covered merchant wagons and a handcart on a dirt road, a village behind them, a mule in harness",
    rare: true,
    exclusiveRoster: true,
    caravan: {
      wagons: ["Lead Wagon", "Supply Wagon", "Handcart"],
      members: ["Caravan Master", "Teamster", "Caravan Guard", "Peddler"],
      travelTurns: 5,
      maxPeople: 10,
      stops: [
        {
          name: "Hollowbrook", turns: 8, sideRooms: [2, 4], arrivals: [2, 3],
          rooms: ["Stable Yard", "Loading Yard", "Well Square", "Trading Post"],
          locals: [{ name: "Stablehand" }, { name: "Tearful Sweetheart" }, { name: "Well-Keeper", room: "Well Square" }, { name: "Trading Post Clerk", room: "Trading Post" }],
          arrive: "",
          leave: "The Caravan Master cracks the whip and the wagons roll out of Hollowbrook, the village shrinking behind them.",
        },
        {
          name: "the Camp Grounds", turns: 6, sideRooms: [2, 4], arrivals: [2, 3],
          rooms: ["Tents", "Creek Bank", "Hitching Line", "Fire Pit"],
          locals: [{ name: "Wandering Minstrel" }, { name: "Hitchhiker" }, { name: "Camp Cook", room: "Fire Pit" }, { name: "Creek Angler", room: "Creek Bank" }],
          arrive: "The caravan pulls off the road at the Camp Grounds. Tents go up, the mule is watered, and a fire is lit.",
          leave: "The fire is kicked out, the tents come down, and the caravan rattles off down the road again.",
        },
        {
          name: "Millford", turns: 6, sideRooms: [2, 4], arrivals: [2, 3],
          rooms: ["Market Stalls", "Town Square", "Smithy", "Tavern Yard"],
          locals: [{ name: "Lamplighter" }, { name: "Pickpocket" }, { name: "Stallkeeper", room: "Market Stalls" }, { name: "Blacksmith", room: "Smithy" }],
          arrive: "The caravan rolls into Millford on market day. Stalls, smoke from the smithy, and far too many people.",
          leave: "Trade done, the caravan squeezes out of Millford through the market crowd.",
        },
        {
          name: "Greywater Ferry", turns: 6, sideRooms: [2, 4], arrivals: [2, 3],
          rooms: ["Riverside Shrine", "Reed Beds", "Toll House", "Ferry Landing"],
          locals: [{ name: "River Pilgrim" }, { name: "Reed Cutter" }, { name: "Toll Keeper", room: "Toll House" }, { name: "Ferryman", room: "Ferry Landing" }],
          arrive: "The caravan reaches the river at Greywater Ferry and waits its turn for the crossing.",
          leave: "The wagons are poled across the gray water, and the caravan takes the last stretch of road to the coast.",
        },
      ],
      destination: {
        name: "Lonmouth",
        arrive: "Salt on the wind, gulls overhead: the caravan rolls through the gates of Lonmouth at last.",
      },
    },
    locationCreatures: [
      { id: "pack_mule", name: "Pack Mule", ap: 3, discipline: 2, max: 1, rooms: ["Lead Wagon", "Supply Wagon", "Handcart"], description: "Carries more than its share and complains about all of it." },
      { id: "wagon_dog", name: "Wagon Dog", ap: 2, discipline: 3, max: 1, rooms: ["Lead Wagon", "Supply Wagon", "Handcart"], description: "Rides up front and barks at every milestone." },
      { id: "crated_hen", name: "Crated Hen", ap: 1, discipline: 1, rooms: ["Supply Wagon", "Handcart"], description: "Bound for market, and lays an egg in protest every morning." },
      { id: "barn_cat", name: "Barn Cat", ap: 2, discipline: 2, rooms: ["Stable Yard", "Loading Yard"], description: "Hollowbrook's best mouser. It watches the wagons with suspicion." },
      { id: "camp_raccoon", name: "Camp Raccoon", ap: 2, discipline: 2, rooms: ["Tents", "Fire Pit", "Hitching Line"], description: "Comes to every camp, and leaves with something." },
      { id: "market_pigeon", name: "Market Pigeon", ap: 1, discipline: 1, rooms: ["Market Stalls", "Town Square"], description: "Fat on spilled grain and dropped pastries." },
      { id: "river_frog", name: "River Frog", ap: 1, discipline: 2, rooms: ["Reed Beds", "Ferry Landing"], description: "Croaks at the ferry every time it lands." },
    ],
  },
  // ── Seasonal ──
  {
    id: "snowbound_lodge", name: "Snowbound Lodge", minTier: "Minor",
    description: "A mountain lodge buried to its eaves in snow. The pass is closed, the woodpile is shrinking, and nobody is going anywhere.",
    flavorText: "The drifts have sealed the doors. Every guest is watching the fire, and nobody is watching the furniture.",
    rooms: ["Great Hearth", "Bunk Loft", "Kitchen & Larder", "Boot Room", "Snowed-In Courtyard", "Woodshed"],
    roomGraph: {
      "Great Hearth":        ["Bunk Loft", "Boot Room"],
      "Bunk Loft":           ["Great Hearth"],
      "Kitchen & Larder":    ["Boot Room"],
      "Boot Room":           ["Great Hearth", "Kitchen & Larder", "Snowed-In Courtyard"],
      "Snowed-In Courtyard": ["Boot Room", "Woodshed"],
      "Woodshed":            ["Snowed-In Courtyard"],
    },
    partySize: [4, 5], suspicionGrowthRate: 1,
    advantageTags: ["Comfort", "Hospitality", "Storage", "Rural"],
    imageHint: "snowed-in timber lodge at night, firelight through frosted windows",
    locationCreatures: [
      { id: "reindeer", name: "Reindeer", ap: 4, discipline: 2, description: "Sheltering among the woodpiles from the storm.", rooms: ["Woodshed", "Snowed-In Courtyard"], max: 1 },
      { id: "snow_hare", name: "Snow Hare", ap: 1, discipline: 2, description: "White as the drifts, and only visible when it moves." },
      { id: "ermine", name: "Ermine", ap: 1, discipline: 2, description: "Slipped in under the door after the larder mice." },
      { id: "lodge_cat", name: "Lodge Cat", ap: 2, discipline: 2, description: "Has claimed the warmest spot by the fire and will not be moved.", rooms: ["Great Hearth", "Bunk Loft", "Kitchen & Larder"] },
      { id: "larder_mouse", name: "Larder Mouse", ap: 1, discipline: 1, description: "Fat on the winter stores." },
      { id: "snowy_owl", name: "Snowy Owl", ap: 2, discipline: 2, description: "Roosting under the eaves of the woodshed.", rooms: ["Woodshed", "Snowed-In Courtyard"] },
    ],
    holiday: "christmas",
    alwaysIncludes: ["Lodgekeeper"],
    nativeShare: 1,
    snowbound: { hearth: "Great Hearth", cold: ["Snowed-In Courtyard", "Woodshed"] },
  },
  {
    id: "spell_or_sweet_street", name: "Spell or Sweet Street", minTier: "Minor",
    description: "A crooked village lane of eight houses around the green, and every All Hallows' Eve a costumed crowd going door to door.",
    flavorText: "\"Spell or sweet!\" Answer the door with a sweet, or something strange will happen to your house. Nobody knows who's under the masks. That works both ways.",
    // Eight houses in a ring, with the village green in the middle. The green only reaches the
    // four houses straight across from it, not the corners.
    rooms: ["Crooked House", "Empty Lot", "Baker's House", "Widow's Cottage", "Doctor's House", "Pumpkin Farmhouse", "Candlemaker's House", "Mayor's House", "Village Green"],
    roomGraph: {
      "Crooked House":       ["Mayor's House", "Empty Lot"],
      "Empty Lot":           ["Crooked House", "Baker's House", "Village Green"],
      "Baker's House":       ["Empty Lot", "Widow's Cottage"],
      "Widow's Cottage":     ["Baker's House", "Doctor's House", "Village Green"],
      "Doctor's House":      ["Widow's Cottage", "Pumpkin Farmhouse"],
      "Pumpkin Farmhouse":   ["Doctor's House", "Candlemaker's House", "Village Green"],
      "Candlemaker's House": ["Pumpkin Farmhouse", "Mayor's House"],
      "Mayor's House":       ["Candlemaker's House", "Crooked House", "Village Green"],
      "Village Green":       ["Empty Lot", "Widow's Cottage", "Pumpkin Farmhouse", "Mayor's House"],
    },
    partySize: [5, 6], suspicionGrowthRate: 1,
    advantageTags: ["Decor", "Hospitality", "Storage", "Entertainment"],
    imageHint: "crooked village lane at dusk, jack-o'-lanterns on every step, costumed figures going door to door",
    locationCreatures: [
      { id: "black_cat", name: "Black Cat", ap: 2, discipline: 2, description: "Sitting on every doorstep in turn, as if it lives at all of them." },
      { id: "bat", name: "Bat", ap: 1, discipline: 1, description: "Out of the belfry and into the lanterns." },
      { id: "crow", name: "Crow", ap: 1, discipline: 1, description: "Waiting on the fence for dropped sweets." },
      { id: "toad", name: "Warty Toad", ap: 1, discipline: 1, description: "Possibly someone's prank. Possibly the doctor." },
      { id: "rat", name: "Rat", ap: 1, discipline: 1, description: "After the same sweets as everyone else." },
      { id: "spider", name: "Window Spider", ap: 1, discipline: 1, description: "Real, unlike the ones in the windows." },
    ],
    holiday: "halloween",
    procession: {
      order: ["Crooked House", "Empty Lot", "Baker's House", "Widow's Cottage", "Doctor's House", "Pumpkin Farmhouse", "Candlemaker's House", "Mayor's House"],
      sweets: ["standard_door", "minor_goblet", "minor_jack_o_lantern", "lesser_chest", "greater_gargoyle", "grand_haunted_mansion"],
    },
    costumes: true,
    realMonsters: { chance: 1 / 3, names: ["Werewolf", "Swamp Hag", "Mummy", "Skeleton"] },
  },
  {
    id: "founders_fair", name: "The Founders' Fair", minTier: "Minor",
    description: "The whole town turns out on the green for Founders' Day: pies, ale, a brass band, and fireworks after dark.",
    flavorText: "Every few minutes another volley goes up and every face turns to the sky. Whatever happens on the ground in that moment, nobody sees it.",
    rooms: ["Town Gate", "Ale Stall", "Village Green", "Bandstand", "Pie-Judging Tent", "Riverbank"],
    roomGraph: {
      "Town Gate":        ["Ale Stall", "Village Green"],
      "Ale Stall":        ["Town Gate", "Bandstand"],
      "Village Green":    ["Town Gate", "Bandstand", "Pie-Judging Tent"],
      "Bandstand":        ["Ale Stall", "Village Green", "Riverbank"],
      "Pie-Judging Tent": ["Village Green", "Riverbank"],
      "Riverbank":        ["Bandstand", "Pie-Judging Tent"],
    },
    partySize: [4, 5], suspicionGrowthRate: 1,
    advantageTags: ["Entertainment", "Dining", "Social", "Storage"],
    imageHint: "village green fair at dusk with bunting, a bandstand and fireworks over the river",
    locationCreatures: [
      { id: "village_goose", name: "Village Goose", ap: 2, discipline: 2, description: "Patrols the green and fears nothing, fireworks included.", rooms: ["Village Green", "Riverbank", "Town Gate"] },
      { id: "prize_pig", name: "Prize Pig", ap: 3, discipline: 1, description: "Escaped from the livestock pen, and heading for the pies.", rooms: ["Pie-Judging Tent", "Village Green"], max: 1 },
      { id: "squirrel", name: "Squirrel", ap: 1, discipline: 2, description: "Raiding the dropped pie crusts." },
      { id: "stray_dog", name: "Stray Dog", ap: 2, discipline: 2, description: "Begging at every stall, flinching at every bang." },
      { id: "pigeon", name: "Pigeon", ap: 1, discipline: 1, description: "Fat on fair food." },
      { id: "fair_cat", name: "Fair Cat", ap: 2, discipline: 2, description: "Hiding under the bandstand until the noise stops." },
    ],
    holiday: "independence_day",
    alwaysIncludes: ["Town Crier"],
    nativeShare: 1,
    fireworks: { every: 3, crates: { lesser_firework_crate: 2, lesser_crate: 1 } },
  },
  {
    id: "stargazers_hill", name: "Stargazers' Hill", minTier: "Minor",
    description: "An old observatory on a bald hilltop, crowded every August with people waiting for the sky to fall.",
    flavorText: "Every face is turned up. Every so often the sky splits open, and everyone runs. Nobody is looking at the furniture.",
    rooms: ["Observatory Dome", "Star-Chart Room", "Stair Hall", "Lens Workshop", "Hilltop Lawn", "Stone Circle"],
    roomGraph: {
      "Observatory Dome": ["Star-Chart Room", "Stair Hall"],
      "Star-Chart Room":  ["Observatory Dome", "Lens Workshop"],
      "Stair Hall":       ["Observatory Dome", "Lens Workshop", "Hilltop Lawn"],
      "Lens Workshop":    ["Star-Chart Room", "Stair Hall"],
      "Hilltop Lawn":     ["Stair Hall", "Stone Circle"],
      "Stone Circle":     ["Hilltop Lawn"],
    },
    partySize: [4, 5], suspicionGrowthRate: 1,
    advantageTags: ["Knowledge", "Lighting", "Decor", "Rural"],
    imageHint: "hilltop observatory under a sky full of meteors, stone circle on the lawn",
    locationCreatures: [
      { id: "barn_owl", name: "Barn Owl", ap: 2, discipline: 2, description: "Nests in the dome's rafters and hates the crowds." },
      { id: "night_moth", name: "Night Moth", ap: 1, discipline: 1, description: "Drawn to every lamp on the hill." },
      { id: "hedgehog", name: "Hedgehog", ap: 1, discipline: 1, description: "Snuffling through the dew.", rooms: ["Hilltop Lawn", "Stone Circle"] },
      { id: "field_mouse", name: "Field Mouse", ap: 1, discipline: 1, description: "After the picnic crumbs." },
      { id: "fox", name: "Hill Fox", ap: 2, discipline: 2, description: "Watching the crowd from the long grass.", rooms: ["Hilltop Lawn", "Stone Circle"] },
      { id: "observatory_cat", name: "Observatory Cat", ap: 2, discipline: 2, description: "Sleeps on the warm telescope housing.", rooms: ["Observatory Dome", "Star-Chart Room", "Lens Workshop", "Stair Hall"] },
    ],
    holiday: "falling_stars",
    alwaysIncludes: ["Astronomer"],
    nativeShare: 1,
    starfall: {
      every: 4,
      landings: {
        "Observatory Dome": "drops straight through the telescope's open slit and clatters across the Observatory Dome floor",
        "Star-Chart Room":  "punches through the roof slates and lands in a smoking heap of charts in the Star-Chart Room",
        "Stair Hall":       "smashes through the tall stairwell window and rolls to a stop in the Stair Hall",
        "Lens Workshop":    "comes through the Lens Workshop skylight in a shower of glass",
        "Hilltop Lawn":     "thumps into the grass of the Hilltop Lawn, hissing in the dew",
        "Stone Circle":     "comes down dead in the middle of the Stone Circle, as if the stones were waiting for it",
      },
    },
  },
  // ── Beyond the Apex ──
  {
    // Sovereign's own ground: the mimics' kingdom, and the Long After's court before it fell, under
    // siege by a crusade come to end the Mimic King
    id: "hollow_court", name: "The Hollow Court", minTier: "Apex",
    description: "The court of the Mimic King: a palace where every chest, chair and coffer might be one of your subjects, and the Throne Hall is yours.",
    flavorText: "Every crate in this palace holds its breath when you pass. They are waiting to see what you do.",
    rooms: ["Throne Hall", "Treasury", "Great Hall", "Royal Chambers", "Barracks", "Courtyard", "Shrine", "Western Moat", "Gatehouse", "Eastern Moat"],
    roomGraph: {
      "Throne Hall":    ["Great Hall"],
      "Treasury":       ["Great Hall"],
      "Great Hall":     ["Throne Hall", "Treasury", "Royal Chambers", "Courtyard"],
      "Royal Chambers": ["Great Hall"],
      "Barracks":       ["Courtyard"],
      "Courtyard":      ["Great Hall", "Barracks", "Shrine", "Gatehouse"],
      "Shrine":         ["Courtyard"],
      "Western Moat":   ["Gatehouse"],
      "Gatehouse":      ["Western Moat", "Courtyard", "Eastern Moat"],
      "Eastern Moat":   ["Gatehouse"]
    },
    partySize: [3, 4], suspicionGrowthRate: 2,
    advantageTags: ["Authority", "Valuable"],
    imageHint: "a dark, gilded palace whose furniture seems to be watching, a moat around it, a throne at its heart",
    exclusiveRoster: true,
    branch: "Sovereign",
    // The crusade comes in waves, the Siege Champion leading the last
    siege: { every: 5, waves: 5, size: [2, 3], entry: "Gatehouse", champion: "The Siege Champion", finalEscort: 4, suspicion: 1,
      // Your subjects: never in the choke points, where they'd eat whole waves at the door
      minions: { bannedRooms: ["Gatehouse", "Courtyard", "Great Hall"], meals: 2, apShare: 0.5 } },
    lurkers: { name: "Moat Serpent", rooms: ["Western Moat", "Eastern Moat"], count: [1, 2] },
    // A Serpent left alive batters through the wall beside its moat
    breach: { turn: 10, by: "Moat Serpent", walls: { "Western Moat": "Barracks", "Eastern Moat": "Shrine" }, extra: [1, 2] },
    locationCreatures: [
      { id: "moat_eel", name: "Moat Eel", ap: 2, discipline: 2, description: "Lives in the moat, and comes up into the Gatehouse when nobody's looking.", rooms: ["Western Moat", "Eastern Moat", "Gatehouse"] },
      { id: "castle_bat", name: "Castle Bat", ap: 1, discipline: 2, description: "Roosts in the high places of the Great Hall." },
      { id: "court_mouse", name: "Court Mouse", ap: 1, discipline: 1, description: "Has learned to be very careful which furniture it runs under." },
      { id: "gilded_beetle", name: "Gilded Beetle", ap: 1, discipline: 1, description: "Gold-backed, and found mostly in the Treasury.", rooms: ["Treasury", "Throne Hall", "Royal Chambers"] },
    ],
  },
  {
    // The Hollow Court (Sovereign's), thousands of years on: half buried, half swallowed by jungle
    id: "the_long_after", name: "The Long After", minTier: "Apex",
    description: "The ruins of a court older than any kingdom anyone remembers, half buried and half swallowed by jungle. Someone is digging it out.",
    flavorText: "Empires rose and fell while you waited. Now they've come to dig you up.",
    rooms: ["Throne Hall", "Treasury", "Old Hall", "Royal Chambers", "Barracks", "Jungle Camp", "Derelict Shrine", "Toppled Arch"],
    roomGraph: {
      "Throne Hall":    ["Old Hall"],
      "Treasury":       ["Old Hall"],
      "Old Hall":     ["Throne Hall", "Treasury", "Royal Chambers", "Jungle Camp"],
      "Royal Chambers": ["Old Hall"],
      "Barracks":       ["Jungle Camp"],
      "Jungle Camp":    ["Old Hall", "Barracks", "Derelict Shrine", "Toppled Arch"],
      "Derelict Shrine":         ["Jungle Camp"],
      "Toppled Arch":   ["Jungle Camp"],
    },
    partySize: [3, 4], suspicionGrowthRate: 2,
    advantageTags: ["Decor", "Valuable"],
    imageHint: "a vine-choked ruined palace in a jungle, half buried, an archaeologists' camp in its courtyard",
    exclusiveRoster: true,
    branch: "Eternal",
    // Overseeing the dig, now and then
    realMonsters: { chance: 1 / 12, names: ["The Curator"] },
    dig: {
      every: 4,
      // The Old Hall is the way into the rest, then the two dug-out rooms (in either order);
      // the Throne Hall, the prize, is last
      stages: [["Old Hall"], ["Treasury", "Royal Chambers"], ["Throne Hall"]],
      opened: {
        "Old Hall": "Machetes finally hack through the curtain of vines over the Old Hall. Daylight falls on it for the first time in an age.",
        "Treasury": "Shovels break through the floor of the Old Hall into a buried vault below: the Treasury.",
        "Royal Chambers": "The diggers clear the stair down to the Royal Chambers, sealed for thousands of years.",
        "Throne Hall": "The last wall of vines comes down. Beyond it, in the dark, a throne. The Throne Hall is open.",
      },
      buried: ["Treasury", "Royal Chambers"],
      emerges: {
        creatureChance: 0.6,
        rival: { room: "Treasury", chance: 0.4, line: "Something in the Treasury's heaps of gold shifts, and a small mimic, dormant since the court fell, blinks awake. It looks very much like a coffer. Strike, before it hides again." },
      },
      leaves: { name: "The Curator", line: "The Curator declares the dig a triumph, and sets off for the museum to tell everyone." },
    },
    locationCreatures: [
      { id: "temple_monkey", name: "Temple Monkey", ap: 2, discipline: 3, description: "Lives in the ruins, and thinks it owns them." },
      { id: "ruin_snake", name: "Ruin Snake", ap: 2, discipline: 2, description: "Sleeps in the warm stones. Doesn't like being woken." },
      { id: "glow_beetle", name: "Glow Beetle", ap: 1, discipline: 1, description: "A little green light, crawling over the carvings." },
      { id: "tree_frog", name: "Tree Frog", ap: 1, discipline: 2, description: "Bright as a jewel, and about as easy to catch." },
      { id: "ruin_parrot", name: "Ruin Parrot", ap: 1, discipline: 3, description: "Repeats words in a language nobody has spoken for four thousand years." },
    ],
  },
  {
    id: "tear_in_time", name: "The Tear in Time", minTier: "Apex", minMass: 50,
    description: "A rip in the world, its edges crackling blue, opening onto a jungle from before anyone was there to see it.",
    flavorText: "Nothing on this side has ever met a mimic. Nothing here has ever had a reason to doubt a rock.",
    rooms: ["The Tear", "Fern Thicket", "Tar Pits", "Mammoth Trail", "Cave Mouth", "Smoking Slopes"],
    roomGraph: {
      "The Tear":       ["Fern Thicket", "Mammoth Trail"],
      "Fern Thicket":   ["The Tear", "Tar Pits"],
      "Tar Pits":       ["Fern Thicket", "Mammoth Trail", "Smoking Slopes"],
      "Mammoth Trail":  ["The Tear", "Tar Pits", "Cave Mouth"],
      "Cave Mouth":     ["Mammoth Trail", "Smoking Slopes"],
      "Smoking Slopes": ["Tar Pits", "Cave Mouth"],
    },
    partySize: [3, 4], suspicionGrowthRate: 2,
    advantageTags: ["Rural", "Structural"],
    imageHint: "a glowing blue tear in the air over a steaming prehistoric jungle, a smoking volcano behind",
    exclusiveRoster: true,
    branch: "Primordial",
    // The one who tore it open, stranded on the wrong side of their own spell
    realMonsters: { chance: 1 / 12, names: ["Time Caster"] },
    strays: { chance: 0.25 },
    eruption: { chance: 0.5, turns: [4, 10], crater: "Smoking Slopes" },
    tarPits: { room: "Tar Pits", stickChance: 0.35, sinkTurns: 3 },
    locationCreatures: [
      { id: "dawn_horse", name: "Dawn Horse", ap: 3, discipline: 2, description: "A horse no bigger than a dog. It will be bigger, in a few million years." },
      { id: "archaeopteryx", name: "Archaeopteryx", ap: 2, discipline: 2, description: "Half bird, half lizard, wholly unsure about flying." },
      { id: "tar_beetle", name: "Tar-Pit Beetle", ap: 1, discipline: 1, description: "Glossy black, and stuck to something most of the time.", rooms: ["Tar Pits", "Fern Thicket", "Smoking Slopes"] },
      { id: "fern_lizard", name: "Fern Lizard", ap: 2, discipline: 3, description: "Quick, green, and convinced it's the biggest thing in the jungle." },
      { id: "compsognathus", name: "Compsognathus", ap: 2, discipline: 3, description: "A dinosaur no bigger than a chicken, and twice as nosy." },
    ],
  },
] as const satisfies readonly LocationDef[];

/** Every location id, derived from the location data above. */
export type LocationId = (typeof LOCATION_DATA)[number]["id"];
/** Every room name across all locations. */
export type RoomName = (typeof LOCATION_DATA)[number]["rooms"][number];

/** A hunting ground. (Named HuntLocation to avoid clashing with the browser's Location type.) */
export interface HuntLocation extends Omit<LocationDef, "id" | "rooms" | "roomGraph"> {
  readonly id: LocationId;
  readonly rooms: readonly RoomName[];
  readonly roomGraph: Readonly<Partial<Record<RoomName, readonly RoomName[]>>>;
}

export const LOCATIONS: readonly HuntLocation[] = LOCATION_DATA;

// Forms that ARE a room (Grand/Apex tier) — used for duplicate-room plausibility check
export const ROOM_FORM_IDS: ReadonlySet<FormId> = new Set<FormId>([
  "grand_personal_library", "grand_parlor", "grand_small_outhouse", "grand_aviary",
  "apex_roadside_inn", "apex_stable", "apex_chapel", "apex_watchtower", "apex_abandoned_cottage",
  "apex_castle_gate", "apex_lighthouse",
]);

// Mapping from form id → room type keyword for duplicate detection
export const FORM_ROOM_TYPE: Partial<Record<FormId, string>> = {
  grand_personal_library: "library",
  grand_parlor: "parlor",
  grand_small_outhouse: "outhouse",
  grand_aviary: "aviary",
  apex_roadside_inn: "inn",
  apex_stable: "stable",
  apex_chapel: "chapel",
  apex_watchtower: "tower",
  apex_abandoned_cottage: "cottage",
  apex_castle_gate: "gate",
  apex_lighthouse: "lighthouse",
};

// ============================================================
// ROOM CONTEXT MODIFIERS
// Each location room can have plausibilityBonus/penalty and allureBonus/penalty
// for specific form IDs. These are applied at runtime in stealthCheck & allureCheck.
// format: { formId: { plausibility?: number, allure?: number, note?: string } }
// positive = bonus, negative = penalty
// ============================================================
export interface RoomModifier {
  readonly plausibility?: number;
  readonly allure?: number;
  readonly note: string;
}

export interface RoomContextMod {
  plausibility: number;
  allure: number;
  note?: string;
}

/** The rooms of one location. */
export type RoomOf<L extends LocationId> = Extract<(typeof LOCATION_DATA)[number], { id: L }>["rooms"][number];

/**
 * Keyed by location, then room, then form, so rooms that share a name in different
 * locations (two "Great Hall"s, two "Nave"s) can differ. A variant form uses its own
 * entry if it has one, otherwise its base form's (see getRoomContextMod).
 */
export type RoomFormModifiers = {
  readonly [L in LocationId]?: { readonly [R in RoomOf<L>]?: Partial<Record<FormId, RoomModifier>> };
};

// Each location's header notes which mimics can hunt there and which forms they can wear
// (their own tier, one below or one above — and one tier lower still while wearing Thimblewood,
// which shrinks the mimic a tier). Modifiers for any other form could never apply;
// tests/rooms.test.mjs enforces this.
export const ROOM_FORM_MODIFIERS: RoomFormModifiers = {
  // ── Abandoned Manor · all mimics · wearable forms: Minor–Apex ──
  manor: {
    "Library":             { "lesser_bookshelf_small":  { plausibility: 1, allure: -1, note: "One bookshelf among many — expected, but unremarkable." },
                             "standard_bookshelf":      { plausibility: 1, allure: -1, note: "Fits naturally, but blends into the other shelves." },
                             "minor_book":              { plausibility: 1, note: "Books belong in libraries." },
                             "lesser_chest":            { plausibility: -1, note: "A chest seems out of place amongst shelves." } },
    "Master Bedroom":      { "greater_bed":             { plausibility: 1, note: "A bed in a bedroom raises no questions." },
                             "lesser_chest":            { plausibility: 1, note: "Storage chests are expected in bedrooms." },
                             "standard_wardrobe":       { plausibility: 1, note: "Wardrobes belong in bedrooms." },
                             "minor_jewelry_box":       { plausibility: 1, allure: 1, note: "Jewelry boxes are natural and enticing here." },
                             "standard_bookshelf":      { plausibility: -1, note: "An odd place for a full bookshelf." } },
    "Wine Cellar":         { "lesser_barrel":           { plausibility: 1, allure: 1, note: "Barrels are completely expected in a cellar." },
                             "minor_bottle":            { plausibility: 2, note: "Racks and racks of bottles. Who'd notice one more?" },
                             "lesser_crate":            { plausibility: 1, note: "Crates fit naturally in a cellar." },
                             "lesser_chest":            { plausibility: 1, note: "Chests are plausible storage in cellars." },
                             "standard_bookshelf":      { plausibility: -2, note: "A bookshelf in a cellar is deeply suspicious." } },
    "Trophy Hall":         { "greater_statue":          { plausibility: 1, allure: 1, note: "Statues are expected in trophy halls." },
                             "standard_suit_of_armor":  { plausibility: 2, note: "A suit of armor among the trophies. Every trophy hall has one." },
                             "lesser_statuette":        { plausibility: 1, note: "Statuettes fit trophy display rooms." },
                             "lesser_chest":            { plausibility: -1, note: "Chests seem out of place among trophies." } },
  },
  // ── Wizard's Tower · all mimics · wearable forms: Minor–Apex ──
  wizard_tower: {
    "Arcane Library":      { "standard_bookshelf":      { plausibility: 1, allure: -1, note: "Expected, but one of many — less enticing." },
                             "lesser_bookshelf_small":  { plausibility: 1, allure: -1, note: "Blends into the stacks." },
                             "minor_book":              { plausibility: 1, note: "Books are everywhere here." },
                             "standard_writing_desk":   { plausibility: 1, allure: 1, note: "A scholar's desk in a library is perfectly placed." } },
    "Alchemy Lab":         { "minor_teapot":            { plausibility: 1, note: "Vessels are normal in a lab." },
                             "minor_goblet":            { plausibility: 1, note: "Beakers and goblets go unquestioned." },
                             "lesser_chest":            { plausibility: -1, note: "A treasure chest in a lab is odd." } },
    "Vault":               { "lesser_chest":            { plausibility: 1, allure: 1, note: "Chests are exactly what you'd expect in a vault." },
                             "greater_iron_safe":       { plausibility: 2, allure: 1, note: "A safe inside the vault. Whatever's in it must be worth even more." },
                             "grand_vault":             { plausibility: 1, allure: 1, note: "A vault within a vault — perfectly natural." },
                             "standard_bookshelf":      { plausibility: -1, note: "Books don't belong in a vault." } },
  },
  // ── Haunted Inn · all mimics · wearable forms: Minor–Apex ──
  haunted_inn: {
    "Cellar":              { "lesser_barrel":           { plausibility: 1, allure: 1, note: "Barrels are the natural currency of cellars." },
                             "minor_bottle":            { plausibility: 1, note: "A dusty bottle the innkeeper forgot about." },
                             "lesser_rum_cask":         { plausibility: 1, allure: 2, note: "Rum Barrels are particularly loved." },
                             "lesser_crate":            { plausibility: 1, note: "Crates are expected down here." },
                             "lesser_chest":            { plausibility: 1, note: "A storage chest fits in a cellar." },
                             "standard_bookshelf":      { plausibility: -2, note: "Books in a cellar? Deeply suspicious." } },
    "Common Room":         { "lesser_chair":            { plausibility: 1, note: "Chairs are at home in a common room." },
                             "standard_grand_chair":    { plausibility: -1, note: "A grand throne-chair looks out of place at an inn." },
                             "standard_dining_table":   { plausibility: 1, note: "Tables belong in common rooms." },
                             "grand_antler_chandelier": { plausibility: 1, allure: 1, note: "A hunting-lodge chandelier suits a roadside inn." },
                             "grand_chandelier":        { plausibility: -1, note: "Crystal finery at a roadside inn? Someone would have stolen it by now." } },
    "Guest Rooms":         { "greater_bed":             { plausibility: 1, note: "A bed in a guest room is expected." },
                             "standard_wardrobe":       { plausibility: 1, note: "Wardrobes fit in guest rooms." },
                             "lesser_chest":            { plausibility: 1, note: "Chests are common in guest rooms." } },
  },
  // ── Cursed Chapel · all mimics · wearable forms: Minor–Apex ──
  cursed_chapel: {
    "Nave":                { "greater_statue":          { plausibility: 1, allure: 1, note: "Religious statues belong in a nave." },
                             "greater_coffin":          { plausibility: 1, note: "A coffin before the altar, waiting for a funeral that never came." },
                             "lesser_statuette":        { plausibility: 1, note: "Statuettes fit in chapels." },
                             "lesser_chest":            { plausibility: -1, note: "A treasure chest in the nave seems wrong." } },
    "Crypt":               { "lesser_chest":            { plausibility: 1, note: "Crypts sometimes hold burial chests." },
                             "greater_coffin":          { plausibility: 2, note: "One more coffin in the crypt. Nobody counts them." },
                             "grand_vault":             { plausibility: 1, note: "A sealed vault in a crypt is not unusual." },
                             "greater_statue":          { plausibility: 1, note: "Funerary statues are expected in crypts." } },
    "Vestry":              { "minor_jewelry_box":       { plausibility: 1, allure: 1, note: "Reliquary boxes are kept in vestries." },
                             "minor_candlestick":       { plausibility: 1, note: "Candlesticks belong in vestries." } },
  },
  // ── Noble Estate · all mimics · wearable forms: Minor–Apex ──
  noble_estate: {
    "Gardens":             { "grand_aviary":            { plausibility: 2, allure: 1, note: "A glass aviary in the gardens, the lord's pride. The birds are long gone." } },
    "Dining Room":         { "standard_dining_table":   { plausibility: 1, note: "A dining table in a dining room. Natural." },
                             "lesser_chair":            { plausibility: 1, note: "Chairs around a dining table." },
                             "standard_bookshelf":      { plausibility: -1, note: "Bookshelves don't belong at dinner." } },
    "Study":               { "standard_writing_desk":   { plausibility: 1, allure: 1, note: "A writing desk in a study is exactly right." },
                             "greater_iron_safe":       { plausibility: 1, allure: 1, note: "The lord's safe, in the corner of his study. Nobody knows the combination." },
                             "standard_bookshelf":      { plausibility: 1, allure: 1, note: "One bookshelf in a private study is perfectly placed — and enticing." },
                             "lesser_bookshelf_small":  { plausibility: 1, allure: 1, note: "A small bookshelf fits a private study well." },
                             "minor_book":              { plausibility: 1, note: "Books are at home in a study." } },
    "Armory":              { "lesser_chest":            { plausibility: 1, note: "Armories often have storage chests." },
                             "standard_suit_of_armor":  { plausibility: 2, note: "One more suit of armor on its stand in the armory." },
                             "lesser_crate":            { plausibility: 1, note: "Equipment crates are normal in armories." },
                             // Its own entry, so it doesn't inherit the Crate's bonus (it's a seasonal variant)
                             "lesser_firework_crate":   { plausibility: 0, note: "Fireworks stored with the weapons: nobody is sure that's allowed." },
                             "greater_throne":          { plausibility: -2, note: "A throne in an armory is deeply suspicious." } },
  },
  // ── The Old Academy · Greater+ mimics · wearable forms: Standard–Apex (Lesser with Thimblewood) ──
  old_academy: {
    "Great Library":       { "standard_bookshelf":      { plausibility: 2, note: "One more shelf in a library of thousands." },
                             "lesser_bookshelf_small":  { plausibility: 1, note: "A little shelf tucked in the stacks." },
                             "lesser_barrel":           { plausibility: -2, note: "A barrel in the library? The librarian would never." } },
    "Lecture Hall":        { "standard_writing_desk":   { plausibility: 1, note: "A lectern at the front of the hall." },
                             "lesser_chair":            { plausibility: 1, note: "One more chair in the rows." },
                             "greater_bed":             { plausibility: -2, note: "Somebody fell asleep in a lecture, but not in a bed." } },
    "Headmaster's Study":  { "standard_writing_desk":   { plausibility: 2, note: "The Headmaster's own desk, piled with unmarked essays." },
                             "standard_grand_chair":    { plausibility: 1, note: "The Headmaster's chair, where nobody else may sit." },
                             "greater_grandfather_clock": { plausibility: 1, note: "The study clock, always slightly fast." } },
    "Scriptorium":         { "standard_writing_desk":   { plausibility: 1, note: "A copyist's desk among many." },
                             "lesser_bookshelf_small":  { plausibility: 1, note: "A shelf of books waiting to be copied." } },
    "Cloister Courtyard":  { "greater_statue":          { plausibility: 1, note: "A statue of some forgotten founder." },
                             "greater_gargoyle":        { plausibility: 1, note: "The gargoyles keep watch over the cloister." },
                             "standard_wardrobe":       { plausibility: -2, note: "A wardrobe, out in the courtyard?" } },
    "Alchemy Hall":        { "lesser_herbalists_chest": { plausibility: 2, note: "A chest of reagents, right where it belongs." },
                             "lesser_barrel":           { plausibility: 1, note: "A barrel of something that bubbles." },
                             "standard_bookshelf":      { plausibility: -1, note: "Books this close to the alembics? Asking for a fire." } },
    "Dormitories":         { "greater_bed":             { plausibility: 2, note: "A student's bed, unmade." },
                             "standard_wardrobe":       { plausibility: 1, note: "A wardrobe full of robes." },
                             "lesser_chest":            { plausibility: 1, note: "A trunk at the foot of a bed." } },
    "Gatehouse":           { "standard_door":           { plausibility: 1, note: "Another heavy door at the gate." },
                             "lesser_chest":            { plausibility: 1, note: "A porter's chest for the post." } },
    "Refectory":           { "standard_dining_table":   { plausibility: 2, note: "The long refectory table, scarred by generations of spoons." },
                             "lesser_barrel":           { plausibility: 1, note: "A barrel of small beer." },
                             "lesser_chair":            { plausibility: 1, note: "A bench-end chair at the table." } },
  },
  // ── Port City of Lonmouth · Standard+ mimics · wearable forms: Lesser–Apex (Minor with Thimblewood) ──
  lonmouth: {
    "Wharf Warehouse":       { "lesser_crate":            { plausibility: 2, note: "Crates stacked to the rafters, waiting for a ship." },
                               "lesser_barrel":           { plausibility: 1, note: "Barrels of salt pork and pitch." },
                               "greater_bed":             { plausibility: -2, note: "A bed in a warehouse? Somebody would ask who sleeps there." } },
    "Harbormaster's Office": { "standard_writing_desk":   { plausibility: 2, note: "The harbormaster's desk, buried in manifests." },
                               "lesser_ship_in_a_bottle": { plausibility: 2, note: "A ship in a bottle on the windowsill, a present from some captain." },
                               "minor_treasure_map":      { plausibility: 1, note: "One more chart among the harbormaster's charts. Only this one has an X." },
                               "standard_bookshelf":      { plausibility: 1, note: "Shelves of ledgers and tide tables." },
                               "greater_grandfather_clock": { plausibility: 1, note: "The office clock, keeping time for the tides." },
                               "lesser_barrel":           { plausibility: -1, note: "Cargo has no business in the office." } },
    "Fish Market":           { "lesser_crate":            { plausibility: 1, note: "A crate of the morning's catch." },
                               "lesser_barrel":           { plausibility: 1, note: "A barrel of salted herring." },
                               "standard_writing_desk":   { plausibility: -1, note: "A writing desk among the fish stalls?" } },
    "The Salted Gull":       { "standard_dining_table":   { plausibility: 2, note: "The tavern's long table, sticky with ale." },
                               "minor_bottle":            { plausibility: 1, note: "An empty on every table." },
                               "lesser_ship_in_a_bottle": { plausibility: 1, allure: 1, note: "Every sailors' tavern has a ship in a bottle over the bar." },
                               "lesser_chair":            { plausibility: 1, note: "One more chair in a crowded tavern." },
                               "standard_grand_chair":    { plausibility: 1, note: "The landlord's own chair by the fire." },
                               "lesser_barrel":           { plausibility: 1, note: "An ale barrel behind the bar." },
                               "minor_goblet":            { plausibility: 1, note: "A tankard left on a table." } },
    "The Docks":             { "lesser_crate":            { plausibility: 1, note: "Cargo waiting to be loaded." },
                               "lesser_barrel":           { plausibility: 1, note: "Barrels rolled off the last ship." },
                               "lesser_rum_cask":         { plausibility: 2, note: "Rum, straight off the boat." },
                               "greater_piano":           { plausibility: -2, note: "A piano on the docks, waiting for the tide?" } },
    "Smugglers' Cave":       { "lesser_chest":            { plausibility: 2, note: "Every smugglers' cave has a chest in it." },
                               "minor_treasure_map":      { plausibility: 1, allure: 1, note: "A smuggler's map, tucked behind a rock. X marks the cache." },
                               "lesser_rum_cask":         { plausibility: 2, note: "Contraband rum, waiting for a dark night." },
                               "standard_wardrobe":       { plausibility: -2, note: "A wardrobe, in a sea cave?" } },
  },
  // ── Hidden Grove · Apex mimics only, mass 33+ · wearable forms: Grand–Apex (Greater with Thimblewood) ──
  hidden_grove: {
    "Streamside Bank":     { "apex_cave":               { plausibility: 2, note: "The stream has cut a cave into the bank." } },
    "Ancient Altar":       { "greater_statue":          { plausibility: 1, note: "Old forest altars are often watched over by weathered statues." },
                             "apex_colossus":           { plausibility: 1, note: "The grove's old altar was raised at the feet of something." },
                             "apex_monolith":           { plausibility: 1, note: "The altar stone's older, taller sibling." } },
    "Forest Path":         { "apex_abandoned_cottage":  { plausibility: 1, note: "An abandoned cottage lost to the woods." } },
    "Collapsed Shrine":    { "apex_chapel":             { plausibility: -1, note: "An intact chapel among the ruins raises questions." },
                             "apex_cathedral":          { plausibility: -2, note: "A whole cathedral where only rubble should be?" },
                             "apex_strangler_fig":      { plausibility: 2, note: "Its roots have pulled the shrine apart, stone by stone." } },
    "Grove Clearing":      { "grand_chandelier":        { plausibility: -2, note: "A chandelier hanging from… nothing." },
                             "grand_antler_chandelier": { plausibility: -2, note: "Antlers belong on stags out here, not hanging from the sky." },
                             "greater_piano":           { plausibility: -2, note: "A piano standing alone in a forest clearing." } },
    "Old Well":            { "greater_wall":            { plausibility: 1, note: "Old well-stones are easy to mistake for a stretch of wall." } },
  },
  // ── Country Road & Waystation · Grand+ mimics · wearable forms: Greater–Apex (Standard with Thimblewood) ──
  country_road: {
    "Road West":           { "grand_carriage":          { plausibility: 1, allure: 1, note: "A stopped carriage on the road draws curious travelers." },
                             "standard_door":           { plausibility: -2, note: "A door with no house." } },
    "Road East":           { "grand_carriage":          { plausibility: 1, allure: 1, note: "A stopped carriage on the road draws curious travelers." },
                             "standard_door":           { plausibility: -2, note: "A door with no house." } },
    "Waystation Building": { "greater_bed":             { plausibility: 1, note: "Waystations keep a bed or two for travelers." },
                             "greater_throne":          { plausibility: -2, note: "A throne in a roadside waystation?" },
                             "standard_dining_table":   { plausibility: 1, note: "Travelers eat at the waystation's table." },
                             "standard_grand_chair":    { plausibility: -1, note: "Far too grand for a roadside waystation." } },
    "Side Path":           { "grand_small_outhouse":    { plausibility: 1, note: "An outhouse just off the path is exactly where you'd expect one." } },
    "Ditch & Hedgerow":    { "greater_wall":            { plausibility: 1, note: "Old field walls run along every hedgerow." },
                             "greater_piano":           { plausibility: -2, note: "Nobody leaves a piano in a ditch." } },
  },
  // ── The Crossroads · Grand+ mimics · wearable forms: Greater–Apex (Standard with Thimblewood) ──
  crossroads: {
    "Centre Stone":        { "greater_statue":          { plausibility: 1, note: "Crossroads are often marked with a statue or shrine." },
                             "standard_door":           { plausibility: -2, note: "A door standing in the middle of a crossroads." },
                             "apex_volcano":            { plausibility: -2, note: "A smoking mountain at the crossroads, where yesterday there was a signpost." },
                             "apex_monolith":           { plausibility: 1, note: "Some crossroads are marked by a stone far older than the roads." } },
    "North Road":          { "grand_carriage":          { plausibility: 1, note: "Carriages pass through every crossroads." },
                             "standard_door":           { plausibility: -2, note: "A door standing in the middle of a crossroads." } },
    "South Road":          { "grand_carriage":          { plausibility: 1, note: "Carriages pass through every crossroads." },
                             "standard_door":           { plausibility: -2, note: "A door standing in the middle of a crossroads." } },
    "East Road":           { "grand_carriage":          { plausibility: 1, note: "Carriages pass through every crossroads." },
                             "standard_door":           { plausibility: -2, note: "A door standing in the middle of a crossroads." } },
    "West Road":           { "grand_carriage":          { plausibility: 1, note: "Carriages pass through every crossroads." },
                             "standard_door":           { plausibility: -2, note: "A door standing in the middle of a crossroads." } },
    "Hanging Tree":        { "greater_gargoyle":        { plausibility: -1, note: "A gargoyle with no building to guard looks wrong out here." } },
  },
  // ── Ruined Watermill · Greater+ mimics · wearable forms: Standard–Apex (Lesser with Thimblewood) ──
  ruined_mill: {
    "Smuggler's Cellar":   { "grand_vault":             { plausibility: 1, allure: 1, note: "A smuggler's stash — of course there's a vault down here." },
                             "lesser_rum_cask":         { plausibility: 1, note: "The smugglers' own stock, waiting for a buyer." },
                             "lesser_chest":            { plausibility: 1, note: "A smuggler's chest, waiting to be moved on." } },
    "Mill House":          { "greater_bed":             { plausibility: 1, note: "The miller had to sleep somewhere." },
                             "grand_personal_library":  { plausibility: -1, note: "A scholar's library in a mill house is out of place." },
                             "standard_dining_table":   { plausibility: 1, note: "The miller's family table." },
                             "standard_writing_desk":   { plausibility: 1, note: "Where the miller kept the ledgers." } },
    "River Crossing":      { "grand_carriage":          { plausibility: 1, note: "Carriages wait at the crossing for the ford to clear." },
                             "apex_cave":               { plausibility: 1, note: "The river has hollowed a cave beneath the crossing." } },
    "Grain Storage":       { "standard_wardrobe":       { plausibility: -1, note: "A wardrobe in the grain store is out of place." },
                             "lesser_barrel":           { plausibility: 1, note: "Flour barrels, stacked along the grain store's wall." },
                             "lesser_crate":            { plausibility: 1, note: "One more crate of sacking in the grain store." } },
    "Overgrown Track":     { "lesser_chest":            { plausibility: -1, note: "Who leaves a chest out on the track?" } },
  },
  // ── Border Guardhouse · Grand+ mimics · wearable forms: Greater–Apex (Standard with Thimblewood) ──
  border_guardhouse: {
    "Gate Arch":           { "apex_castle_gate":        { plausibility: 1, note: "A border post's gate is expected to be heavy and fortified." },
                             "standard_door":           { plausibility: 1, note: "A wicket door set into the gate, for travelers on foot." } },
    "Storeroom":           { "grand_vault":             { plausibility: 1, note: "Guardhouses lock away seized goods." },
                             "standard_bookshelf":      { plausibility: -1, note: "Nobody here reads. The shelves hold boots and rope." } },
    "Stable Yard":         { "grand_carriage":          { plausibility: 1, note: "Carriages are inspected in the stable yard." },
                             "standard_wardrobe":       { plausibility: -2, note: "A wardrobe standing out in the stable muck." } },
    "Barracks":            { "greater_bed":             { plausibility: 1, note: "Barracks are full of beds." },
                             "standard_wardrobe":       { plausibility: 1, note: "Every soldier gets a locker for their kit." } },
    "Guard Room":          { "greater_wall":            { plausibility: 1, note: "Just another stretch of guardhouse wall." },
                             "standard_writing_desk":   { plausibility: 1, note: "The sergeant's desk, where every traveler's papers are checked." },
                             "standard_dining_table":   { plausibility: 1, note: "The guards eat and play dice here between watches." } },
    "Watch Tower":         { "standard_grand_chair":    { plausibility: -1, note: "Nobody keeps watch from an armchair. Not if the captain finds out." } },
  },
  // ── The Prison of the Damned · rare, Grand–Apex, opened by a lead from the Border Guardhouse · wearable forms: Greater–Apex (Standard with Thimblewood) ──
  prison_of_the_damned: {
    "Guardroom":       { "grand_vault":             { plausibility: 1, note: "Seized goods and confiscated weapons, locked up by the guards." },
                         "greater_bed":             { plausibility: -1, note: "Nobody sleeps on duty here. Not where the Warden can see." },
                         "standard_dining_table":   { plausibility: 1, note: "The guards eat between rounds, keys on the table." } },
    "Yard":            { "apex_watchtower":         { plausibility: 2, note: "Every prison yard has a tower watching over it." },
                         "standard_wardrobe":       { plausibility: -2, note: "A wardrobe out in the yard, in the rain?" },
                         "greater_statue":          { plausibility: 1, note: "A statue of some king who built the place, glaring down at the prisoners." } },
    "West Block":      { "greater_wall":            { plausibility: 1, note: "Just more of the cell block's wall." },
                         "standard_door":           { plausibility: 1, note: "One more iron-bound door along the block." } },
    "East Block":      { "greater_wall":            { plausibility: 1, note: "Just more of the cell block's wall." },
                         "standard_door":           { plausibility: 1, note: "One more iron-bound door along the block." } },
    "Warden's Office": { "greater_throne":          { plausibility: 1, note: "The Warden's chair is the grandest thing in the prison, by his own order." },
                         "grand_personal_library":  { plausibility: 1, note: "Shelf after shelf of ledgers and sentences." },
                         "standard_writing_desk":   { plausibility: 1, note: "Where the Warden signs the sentences." },
                         "standard_bookshelf":      { plausibility: 1, note: "The prison's ledgers: every name, every crime." } },
    "Condemned Cell":  { "greater_bed":             { plausibility: 1, note: "A plank bed for a last night's sleep." } },
    "Beast Pit":       { "apex_cave":               { plausibility: 1, note: "Dug deep into the mountain, for things too big for a cell." },
                         "grand_aviary":            { plausibility: 1, note: "A great iron cage, for the things in the pit that fly." } },
    "Debtors' Cell":   { "grand_carriage":          { plausibility: -2, note: "Whatever this debtor owned was sold long ago, carriage first." },
                         "standard_grand_chair":    { plausibility: -1, note: "Whatever this debtor owned was sold long ago, the good chair too." } },
    "Oubliette":       { "greater_grandfather_clock": { plausibility: -2, note: "Nobody in the Oubliette is meant to know what time it is." } },
  },
  // ── The Author's Study · rare, every tier, opened from the Codex · wearable forms: the mimic's own, Minor–Greater, at its own size ──
  authors_study: {
    "Behind the Bookcase": { "standard_bookshelf":      { plausibility: 2, note: "The back of the bookcase is just more bookcase." },
                             "standard_door":           { plausibility: 1, note: "Every secret room has a second way out. Probably." } },
    "Reading Nook":        { "standard_grand_chair":    { plausibility: 2, note: "The Author's reading chair, worn to the shape of the Author." },
                             "minor_pillow":            { plausibility: 1, note: "A cushion for long nights of reading." },
                             "minor_candlestick":       { plausibility: 1, note: "Read by candlelight, as all the best books are." } },
    "Archive Stacks":      { "standard_bookshelf":      { plausibility: 2, note: "Shelf after shelf of notes on things that pretend." },
                             "lesser_bookshelf_small":  { plausibility: 2, note: "One more shelf squeezed in among the stacks." },
                             "minor_book":              { plausibility: 1, note: "A book among ten thousand books." },
                             "greater_grandfather_clock": { plausibility: -1, note: "A clock in the stacks? The Author lost track of time years ago." } },
    "Writing Room":        { "standard_writing_desk":   { plausibility: 2, allure: 1, note: "The desk the Codex was written at. The Author can't resist sitting at it." },
                             "minor_candlestick":       { plausibility: 1, note: "The candle that has burned through every draft." },
                             "minor_book":              { plausibility: 1, note: "A reference volume, left open." },
                             "lesser_chair":            { plausibility: 1, note: "A spare chair for a visitor who never comes." } },
    "Copying Room":        { "standard_dining_table":   { plausibility: 1, note: "The long copying table, ink-stained end to end." },
                             "lesser_chair":            { plausibility: 1, note: "One more chair at the copying table." },
                             "minor_book":              { plausibility: 1, note: "A finished copy, waiting to be bound." } },
    "Specimen Cabinet":    { "lesser_statuette":        { plausibility: 1, note: "A specimen, pinned and labelled. Hopefully not a live one." },
                             "minor_jewelry_box":       { plausibility: 1, note: "A specimen box, with something rattling inside." },
                             "lesser_chest":            { plausibility: 1, allure: 1, note: "A chest the Author is sure was once a mimic." } },
  },
  // ── The Burning Gull · rare, Standard–Grand (or Apex in Thimblewood), opened by a lead from Lonmouth · wearable forms: Lesser–Apex (Minor with Thimblewood) ──
  burning_gull: {
    "Taproom":          { "lesser_barrel":           { plausibility: 1, note: "Ale barrels behind the bar, rolled out of the smoke." },
                          "standard_dining_table":   { plausibility: 1, note: "A table, still laid with half-eaten suppers." },
                          "lesser_chair":            { plausibility: 1, note: "Chairs kicked over in the rush for the door." },
                          "grand_chandelier":        { plausibility: -1, note: "The Gull never had anything this fine. Everyone knows it." } },
    "Kitchen":          { "minor_teapot":            { plausibility: 1, note: "The cook's kettle, abandoned on the hob." },
                          "standard_dining_table":   { plausibility: 1, note: "The kitchen's chopping table." },
                          "lesser_barrel":           { plausibility: 1, note: "The flour barrel." } },
    "Cellar":           { "lesser_barrel":           { plausibility: 1, note: "One more barrel in the cellar." },
                          "lesser_rum_cask":         { plausibility: 1, note: "Smuggled rum, never declared." },
                          "lesser_crate":            { plausibility: 1, note: "Crates of empties, waiting to go back." },
                          "standard_wardrobe":       { plausibility: -1, note: "A wardrobe, down in the cellar?" } },
    "Snug":             { "lesser_chair":            { plausibility: 1, note: "The regulars' chairs, worn to their shapes." },
                          "standard_grand_chair":    { plausibility: 1, note: "The landlord's own chair by the fire. Nobody else sits in it." },
                          "minor_goblet":            { plausibility: 1, note: "A tankard, left half full." } },
    "Upper Landing":    { "greater_grandfather_clock": { plausibility: 1, note: "The clock on the landing, still ticking through the smoke." },
                          "lesser_painting":         { plausibility: 1, note: "A painting of a ship, crooked on the wall." } },
    "Guest Rooms":      { "greater_bed":             { plausibility: 1, note: "Beds for the night, the sheets thrown back." },
                          "standard_wardrobe":       { plausibility: 1, note: "A lodger's wardrobe." },
                          "lesser_chest":            { plausibility: 1, note: "A sailor's sea chest, left behind." } },
    "Landlord's Rooms": { "standard_writing_desk":   { plausibility: 1, note: "Where the landlord does the accounts." },
                          "grand_vault":             { plausibility: 1, allure: 1, note: "The strongbox with the takings. Someone will want to save that." },
                          "greater_bed":             { plausibility: 1, note: "The landlord's own bed." } },
    "Street Door":      { "standard_door":           { plausibility: 1, note: "The tavern's front door, wedged open." },
                          "lesser_barrel":           { plausibility: 1, note: "The rain barrel by the door. Everyone's after it for water." } },
    "Stable Yard":      { "grand_carriage":          { plausibility: 1, note: "A guest's carriage, horses already gone." },
                          "lesser_crate":            { plausibility: 1, note: "Crates stacked by the stable." } },
  },
  // ── Ruined City Quarter · Apex mimics only, mass 30+ · wearable forms: Grand–Apex (Greater with Thimblewood) ──
  ruined_city: {
    "Sewer Entrance":      { "apex_cave":               { plausibility: 1, note: "Just one more dark opening under the city." } },
    "Market Square":       { "grand_carriage":          { plausibility: 1, note: "Abandoned carts and carriages litter the old market." },
                             "greater_statue":          { plausibility: 1, note: "A market square's old statue." },
                             "apex_overgrown_fountain": { plausibility: 1, note: "Every market square had its fountain. This one still trickles." } },
    "Merchant Row":        { "grand_vault":             { plausibility: 1, allure: 1, note: "Merchant houses kept their strongrooms — and someone may have left something." } },
    "Collapsed Temple":    { "apex_chapel":             { plausibility: -1, note: "Too intact for a collapsed temple." },
                             "apex_cathedral":          { plausibility: -2, note: "A whole cathedral standing in the rubble of a temple?" },
                             "greater_statue":          { plausibility: 1, note: "Temple statues still stand among the rubble." },
                             "greater_gargoyle":        { plausibility: 1, note: "Fallen gargoyles litter the temple ruins." },
                             "apex_colossus":           { plausibility: 1, note: "One more toppled idol among the temple's ruins." },
                             "apex_strangler_fig":      { plausibility: 1, note: "A tree has taken root in the temple's rubble." } },
    "City Gate":           { "apex_castle_gate":        { plausibility: 1, note: "A great gate is exactly what a city gate should be." },
                             "apex_siege_tower":        { plausibility: 1, note: "Left at the gate by whoever ruined the city." } },
  },
  // ── Abandoned Castle · Apex mimics only, mass 35+ · wearable forms: Grand–Apex (Greater with Thimblewood) ──
  abandoned_castle: {
    "Great Hall":          { "grand_chandelier":        { plausibility: 1, note: "Every great hall had its chandelier." },
                             "grand_antler_chandelier": { plausibility: 1, note: "Castle halls were fond of hunting trophies." },
                             "giant_throne":            { plausibility: -2, note: "This throne was built for something much larger than any lord." },
                             "greater_throne":          { plausibility: 1, note: "The lord's throne, still in its hall." },
                             "greater_statue":          { plausibility: 1, note: "Great halls were lined with statues." } },
    "Courtyard":           { "grand_carriage":          { plausibility: 1, note: "Carriages pull into the courtyard." },
                             "greater_statue":          { plausibility: 1, note: "A statue in the castle courtyard." },
                             "apex_volcano":            { plausibility: -2, note: "Somebody would have noticed a volcano in the courtyard." },
                             "apex_overgrown_fountain": { plausibility: 1, note: "The castle's old fountain, gone to weeds." } },
    "Gatehouse":           { "apex_drawbridge":         { plausibility: 1, note: "The castle's old drawbridge, rotting on its chains." } },
    "Battlements":         { "apex_siege_tower":        { plausibility: 1, note: "A siege tower still leaning on the walls it never took." } },
    "Dungeon":             { "grand_chandelier":        { plausibility: -2, note: "A chandelier in the dungeon?" },
                             "greater_throne":          { plausibility: -2, note: "A throne...in the dungeon." },
                             "giant_throne":            { plausibility: -2, note: "A throne in the dungeon — and a giant one at that." } },
    "Lord's Chamber":      { "greater_bed":             { plausibility: 1, note: "The lord's own bed." } },
  },
  // ── Giant's Castle · Apex mimics only, mass 28+ · wearable forms: Grand–Apex (Greater with Thimblewood) ──
  giants_castle: {
    "Great Hall":          { "giant_throne":            { plausibility: 2, allure: 1, note: "The giant's throne, right where it belongs." },
                             "grand_chandelier":        { plausibility: -1, note: "Comically small for a giant's hall." },
                             "greater_throne":          { plausibility: -1, note: "A human-sized throne in a giant's hall is an ornament at best." } },
    "Giant's Kitchen":     { "giant_barrel":            { plausibility: 1, note: "A giant's kitchen needs giant barrels." },
                             "giant_goblet":            { plausibility: 1, note: "Giant goblets sit by the giant's hearth." } },
    "Treasury Vault":      { "giant_chest":             { plausibility: 1, allure: 1, note: "The treasury is full of chests this size." },
                             "apex_hoard":              { plausibility: 1, allure: 1, note: "Every giant's tale ends at a pile of gold like this one." } },
    "Sleeping Quarters":   { "giant_bed":               { plausibility: 1, note: "The giant's own bed." },
                             "giant_pillow":            { plausibility: 1, note: "Pillows heaped on the giant's bed." },
                             "greater_bed":             { plausibility: -1, note: "A doll-sized bed in a giant's bedroom." } },
    "Goose Chamber":       { "giant_pillow":            { plausibility: 1, note: "Stuffed with the geese's own down." } },
  },
  // ── Cloud Kingdom Outpost · Apex mimics only, mass 38+ · wearable forms: Grand–Apex (Greater with Thimblewood) ──
  cloud_kingdom: {
    "Storm Throne Room":   { "giant_throne":            { plausibility: 2, note: "The storm lord's seat." },
                             "greater_throne":          { plausibility: -1, note: "Far too small for a storm lord." } },
    "Giant's Larder":      { "giant_barrel":            { plausibility: 1, note: "Larders are lined with barrels this size." },
                             "giant_goblet":            { plausibility: 1, note: "Giant goblets stacked for the next feast." } },
    "High Nest":           { "giant_pillow":            { plausibility: 1, note: "Soft enough to be part of the nest." } },
    "Beanstalk Landing":   { "apex_abandoned_cottage":  { plausibility: -2, note: "A cottage on a cloud landing makes no sense at all." },
                             "apex_volcano":            { plausibility: -2, note: "A volcano, on a cloud?" } },
  },
  // ── The Hollow Court · Sovereign's own ground · wearable forms: Grand–Apex (Greater with Thimblewood) ──
  // A royal court in its prime: thrones, vaults and gates fit
  hollow_court: {
    "Gatehouse":           { "apex_castle_gate":        { plausibility: 2, note: "A gate, at the gatehouse." },
                             "apex_watchtower":         { plausibility: 1, note: "A tower watching over the gate." },
                             "apex_drawbridge":         { plausibility: 2, note: "The court's drawbridge, let down over the moat. The crusade has to cross it." },
                             "apex_siege_tower":        { plausibility: 2, allure: 1, note: "Rolled up against the gate, as siege towers are. The crusaders take it for their own." },
                             "apex_hoard":              { plausibility: -2, note: "The King's gold, heaped at the gate for the crusade to take?" } },
    "Western Moat":        { "apex_drawbridge":         { plausibility: 1, note: "A bridge across the moat." },
                             "apex_siege_tower":        { plausibility: 1, note: "Pushed up to the walls across the moat." },
                             "apex_hoard":              { plausibility: -2, note: "Gold, sunk in the moat?" } },
    "Eastern Moat":        { "apex_drawbridge":         { plausibility: 1, note: "A bridge across the moat." },
                             "apex_siege_tower":        { plausibility: 1, note: "Pushed up to the walls across the moat." },
                             "apex_hoard":              { plausibility: -2, note: "Gold, sunk in the moat?" } },
    "Courtyard":           { "apex_colossus":           { plausibility: 1, note: "A monument to the King in the courtyard." },
                             "grand_carriage":          { plausibility: 1, note: "A royal carriage, waiting." },
                             "apex_siege_tower":        { plausibility: 1, note: "Left in the courtyard from some earlier siege." },
                             "apex_drawbridge":         { plausibility: -2, note: "A drawbridge in the middle of the courtyard, over no water at all." } },
    "Barracks":            { "greater_bed":             { plausibility: 1, note: "A soldier's cot." },
                             "giant_bed":               { plausibility: -1, note: "Far too grand for a barracks." },
                             "apex_hoard":              { plausibility: -2, note: "Gold piled in the barracks? It would be gone by morning." } },
    "Shrine":              { "apex_chapel":             { plausibility: 1, note: "The court's own shrine." },
                             "greater_statue":          { plausibility: 2, note: "A statue of the King, of course." } },
    "Great Hall":          { "apex_colossus":           { plausibility: 2, note: "The King's likeness, towering over the hall." },
                             "grand_chandelier":        { plausibility: 1, note: "Every great hall has its chandelier." },
                             "apex_drawbridge":         { plausibility: -2, note: "A drawbridge in the great hall, over no water at all." },
                             "apex_siege_tower":        { plausibility: -2, note: "How did a siege tower get through the doors?" } },
    "Treasury":            { "grand_vault":             { plausibility: 2, note: "The royal vault." },
                             "giant_chest":             { plausibility: 1, note: "A great coffer of the King's gold." },
                             "apex_hoard":              { plausibility: 2, allure: 1, note: "The King's hoard, where it belongs. Every crusader has heard of it." },
                             "apex_siege_tower":        { plausibility: -2, note: "A siege tower in the treasury?" } },
    "Royal Chambers":      { "giant_bed":               { plausibility: 2, note: "The royal bed." },
                             "greater_bed":             { plausibility: 1, note: "A servant's bed in the royal chambers." },
                             "apex_siege_tower":        { plausibility: -2, note: "A siege tower in the King's bedchamber?" } },
    "Throne Hall":         { "giant_throne":            { plausibility: 2, note: "Your throne." },
                             "greater_throne":          { plausibility: 2, note: "A throne in a throne hall: of course." },
                             "apex_hoard":              { plausibility: 1, note: "Gold heaped at the foot of the throne." },
                             "apex_drawbridge":         { plausibility: -2, note: "A drawbridge before the throne, over no water at all." } },
  },
  // ── The Long After · Eternal's own ground · wearable forms: Grand–Apex (Greater with Thimblewood) ──
  // A ruined court: thrones, vaults and idols fit; anything modern doesn't
  the_long_after: {
    "Toppled Arch":        { "apex_castle_gate":        { plausibility: 1, note: "One more fallen gate, swallowed by the vines." },
                             "apex_roadside_inn":       { plausibility: -2, note: "An inn, in a ruin in the jungle?" },
                             "apex_strangler_fig":      { plausibility: 2, note: "Its roots are all that hold up what's left of the arch." },
                             "apex_monolith":           { plausibility: 1, note: "A standing stone, still standing where the arch fell." } },
    "Jungle Camp":         { "grand_carriage":          { plausibility: -1, note: "A carriage, this deep in the jungle?" },
                             "apex_lighthouse":         { plausibility: -2, note: "A lighthouse in a jungle, miles from any sea." },
                             "apex_overgrown_fountain": { plausibility: 2, allure: 1, note: "The old courtyard's fountain. The camp draws its water here." },
                             "apex_strangler_fig":      { plausibility: 2, note: "The jungle took the courtyard long ago, this tree first." } },
    "Barracks":            { "greater_bed":             { plausibility: 1, note: "A soldier's cot, rotting where it stood." },
                             "giant_bed":               { plausibility: -1, note: "Too grand for a barracks." },
                             "apex_overgrown_fountain": { plausibility: -1, note: "A fountain, in the barracks?" } },
    "Derelict Shrine":     { "apex_chapel":             { plausibility: 1, note: "The court's old shrine, overgrown." },
                             "greater_statue":          { plausibility: 2, note: "A statue of some forgotten king, mossed over." },
                             "apex_colossus":           { plausibility: 1, note: "The shrine's great idol, toppled at a lean." },
                             "apex_monolith":           { plausibility: 2, allure: 1, note: "The shrine was built around this stone, and the stone was here first." },
                             "apex_overgrown_fountain": { plausibility: 1, note: "A holy spring, long since choked with ferns." } },
    "Old Hall":          { "apex_colossus":           { plausibility: 2, note: "The guardian of the hall, still standing after all this time." },
                             "grand_chandelier":        { plausibility: 1, note: "A fallen chandelier, choked with roots." },
                             "apex_strangler_fig":      { plausibility: 1, note: "Grown in through the broken roof, now the hall's only pillar." },
                             "apex_monolith":           { plausibility: 1, note: "A carved stone at the head of the hall." } },
    "Treasury":            { "grand_vault":             { plausibility: 2, note: "The court's own vault, buried and forgotten." },
                             "giant_chest":             { plausibility: 1, note: "A great coffer, too heavy to carry off." },
                             "apex_strangler_fig":      { plausibility: -2, note: "A tree, down in a buried vault that hasn't seen daylight in an age?" },
                             "apex_overgrown_fountain": { plausibility: -2, note: "A fountain in the treasury?" } },
    "Royal Chambers":      { "giant_bed":               { plausibility: 2, note: "The royal bed, under four thousand years of dust." },
                             "greater_bed":             { plausibility: 1, note: "A servant's bed in the royal chambers." },
                             "apex_strangler_fig":      { plausibility: -2, note: "Nothing grows down here, sealed away from the light." },
                             "apex_monolith":           { plausibility: -2, note: "A standing stone in the royal bedchamber?" } },
    "Throne Hall":         { "giant_throne":            { plausibility: 2, note: "The throne of the court, waiting for its king." },
                             "greater_throne":          { plausibility: 2, note: "A throne in a throne hall: of course." },
                             "apex_overgrown_fountain": { plausibility: -2, note: "A fountain before the throne, where the court once knelt?" } },
  },
  // ── The Tear in Time · Primordial's own ground · wearable forms: Grand–Apex (Greater with Thimblewood) ──
  // Nothing has been built yet: anything made by later hands looks wildly out of place
  tear_in_time: {
    "The Tear":            { "apex_clocktower":         { plausibility: 1, note: "Half in and half out of the Tear: it might have fallen through with you." },
                             "apex_roadside_inn":       { plausibility: -2, note: "An inn at the dawn of time? There's nobody to serve." },
                             "apex_colossus":           { plausibility: 1, note: "An idol standing guard at the rip in the world." } },
    "Fern Thicket":        { "apex_castle_gate":        { plausibility: -2, note: "A castle gate in a fern jungle, a million years before castles." },
                             "grand_carriage":          { plausibility: -2, note: "Nobody here has invented the wheel." },
                             "apex_colossus":           { plausibility: 1, note: "A half-swallowed idol, ferns growing over its feet." } },
    "Tar Pits":            { "apex_stable":             { plausibility: -2, note: "A stable, for animals nobody has tamed." },
                             "grand_small_outhouse":    { plausibility: -2, note: "Nobody here has invented the outhouse either." },
                             "apex_trex_carcass":       { plausibility: 2, note: "Big things die in the tar pits all the time." } },
    "Mammoth Trail":       { "apex_watchtower":         { plausibility: -2, note: "A stone tower on a mammoth trail, built by no one." },
                             "apex_abandoned_cottage":  { plausibility: -2, note: "Abandoned by whom? No one has built a cottage yet." },
                             "apex_trex_carcass":       { plausibility: 1, note: "Something big fell where the herds pass." } },
    "Cave Mouth":          { "greater_wall":            { plausibility: 1, note: "Just more of the cave wall." },
                             "greater_statue":          { plausibility: 1, note: "A rough stone figure at the cave mouth: somebody's idol." },
                             "apex_chapel":             { plausibility: -2, note: "A chapel, long before anyone built one for anything." },
                             "apex_cave":               { plausibility: 2, note: "Just another cave in the cliff face." } },
    "Smoking Slopes":      { "apex_lighthouse":         { plausibility: -2, note: "A lighthouse on a volcano, miles from any sea." },
                             "grand_chandelier":        { plausibility: -2, note: "Crystal and candles on a smoking slope?" },
                             "apex_volcano":            { plausibility: 2, note: "One more smoking cone among the slopes." } },
  },
  // ── Lonely Moor Shelter · Apex mimics only · wearable forms: Grand–Apex (Greater with Thimblewood) ──
  lonely_moor: {
    "Bothy Interior":      { "giant_bed":               { plausibility: -2, note: "A giant's bed in a one-room bothy?" },
                             "giant_throne":            { plausibility: -2, note: "There's barely room to stand, let alone for a throne." },
                             "greater_bed":             { plausibility: 1, note: "A simple bed in the bothy." } },
    "Standing Stones":     { "apex_castle_gate":        { plausibility: -2, note: "A castle gate among the standing stones, with no castle?" },
                             "apex_chapel":             { plausibility: -1, note: "The old stones predate any chapel." },
                             "greater_statue":          { plausibility: 1, note: "One more stone among the stones." },
                             "greater_gargoyle":        { plausibility: -1, note: "A carved gargoyle among the ancient stones looks wrong." },
                             "apex_cave":               { plausibility: 1, note: "A barrow mouth among the old stones." },
                             "apex_monolith":           { plausibility: 2, note: "One more of the old stones, and the tallest." } },
  },
  // ── The Hollow Reliquary · Standard+ mimics · wearable forms: Lesser–Apex (Minor with Thimblewood) ──
  hollow_reliquary: {
    "Reliquary Vault":     { "lesser_reliquary":        { plausibility: 2, allure: 1, note: "Exactly what the vault was built to hold." },
                             "lesser_chest":            { plausibility: 1, note: "Offerings are stored in chests here." },
                             "lesser_herbalists_chest": { plausibility: -1, note: "An herbalist's chest has no place among holy relics." },
                             "minor_jewelry_box":       { plausibility: 1, note: "Offerings of jewelry are kept with the relics." },
                             "minor_music_box":         { plausibility: -1, note: "A music box among the holy relics is in poor taste." } },
    "Candle Gallery":      { "lesser_painting":         { plausibility: 1, note: "Devotional paintings line the gallery." },
                             "lesser_statuette":        { plausibility: 1, note: "Small saints stand among the candles." },
                             "lesser_haunted_portrait": { plausibility: -1, note: "The pilgrims would notice its eyes." },
                             "minor_candlestick":       { plausibility: 2, allure: -1, note: "Just one more candle among hundreds — nobody looks twice at it." } },
    "Pilgrims' Dormitory": { "greater_bed":             { plausibility: 1, note: "Pilgrims need beds." },
                             "lesser_chair":            { plausibility: 1, note: "Plain chairs for weary pilgrims." },
                             "lesser_bookshelf_small":  { plausibility: 1, note: "Prayer books are kept here." },
                             "minor_book":              { plausibility: 1, note: "Pilgrims carry prayer books." },
                             "minor_pillow":            { plausibility: 1, note: "A pilgrim's pillow on a dormitory cot." },
                             "minor_teapot":            { plausibility: 1, note: "Someone always has a pot of tea on for the travelers." } },
    "Ossuary":             { "greater_statue":          { plausibility: 1, note: "Stone saints watch over the bones." },
                             "greater_gargoyle":        { plausibility: 1, note: "Grotesques guard the ossuary." },
                             "lesser_haunted_portrait": { plausibility: 1, note: "Among all these bones, a staring portrait fits right in." },
                             "lesser_reliquary":        { plausibility: 1, note: "Relics are often kept with the bones." } },
    "Bell Loft":           { "standard_wardrobe":       { plausibility: -2, note: "How would anyone get a wardrobe up into the bell loft?" } },
    "Nave":                { "minor_goblet":            { plausibility: 1, note: "A communion chalice belongs in the nave." },
                             "minor_grimoire":          { plausibility: -2, note: "A whispering book in the nave? Someone will want it burned." } },
  },
  // ── The Mimic Nest · Greater+ mimics · wearable forms: Standard–Apex (Lesser with Thimblewood) ──
  mimic_nest: {
    "Foreman's Office":    { "standard_writing_desk":   { plausibility: 1, note: "The foreman's desk." },
                             "standard_grand_chair":    { plausibility: -1, note: "Far too grand for a warehouse office." },
                             "lesser_chair":            { plausibility: 1, note: "The foreman's chair." },
                             "lesser_bookshelf_small":  { plausibility: 1, note: "Ledgers and manifests on a small shelf." } },
    "Bonded Vault":        { "grand_vault":             { plausibility: 2, note: "A bonded vault is exactly what this room is." } },
    "Loading Dock":        { "grand_carriage":          { plausibility: 1, note: "Carts and carriages wait at the dock to be loaded." },
                             "lesser_crate":            { plausibility: 1, note: "Crates waiting to be loaded." },
                             "lesser_barrel":           { plausibility: 1, note: "Barrels rolled off the ships." },
                             "lesser_rum_cask":         { plausibility: 1, note: "Rum comes in off the docks by the cask." } },
    "Rope Loft":           { "greater_piano":           { plausibility: -2, note: "Nobody hauls a piano up into the rope loft." } },
    "Crate Stacks":        { "lesser_crate":            { plausibility: 1, note: "One plain crate among hundreds." },
                             "lesser_barrel":           { plausibility: 1, note: "Barrels are stacked with the crates." },
                             "lesser_chest":            { plausibility: -1, note: "In a mimic nest, the hunters open every chest first." } },
    "Cold Storage":        { "lesser_barrel":           { plausibility: 1, note: "Barrels of salted goods are kept cold." },
                             "lesser_crate":            { plausibility: 1, note: "Crates of perishables line the cold room." } },
  },
  // ── The Endless Library · Greater–Apex mimics · wearable forms: Standard–Apex (Lesser with Thimblewood) ──
  endless_library: {
    "Reading Room":      { "standard_writing_desk":   { plausibility: 1, note: "Reading desks in long rows." },
                           "lesser_chair":            { plausibility: 1, note: "One more reading chair." } },
    "Card Catalogue":    { "standard_bookshelf":      { plausibility: 1, note: "Drawers and shelves of index cards." } },
    "Map Room":          { "standard_dining_table":   { plausibility: 1, note: "A long table, for unrolling maps." } },
    "Scroll Vault":      { "lesser_chest":            { plausibility: 1, note: "Scrolls are kept in locked chests." },
                           "grand_vault":             { plausibility: 1, note: "A vault within the vault." } },
    "Bestiary Stacks":   { "lesser_bookshelf_small":  { plausibility: 1, note: "Bestiaries, one shelf after another." },
                           "standard_bookshelf":      { plausibility: 1, note: "Shelves that growl at night." } },
    "Forbidden Section": { "lesser_chest":            { plausibility: 2, allure: 1, note: "A chained chest of forbidden books. Of course it's here." },
                           "lesser_haunted_portrait": { plausibility: 1, note: "The portraits in the Forbidden Section watch the readers." } },
    "Warlock's Study":   { "lesser_bookshelf_small":  { plausibility: 1, note: "The Warlock's own books." },
                           "standard_writing_desk":   { plausibility: 1, note: "The Warlock's desk, buried in notes." } },
    "Spiral Stair":      { "greater_grandfather_clock": { plausibility: -1, note: "A clock on a staircase? It must have been left in the shuffle." } },
  },
  // ── The Feywild Market · Minor–Apex mimics · wearable forms: Minor–Apex ──
  feywild_market: {
    "Glimmer Stalls":     { "minor_jewelry_box":       { plausibility: 1, allure: 1, note: "Trinkets glitter on every stall." },
                            "minor_music_box":         { plausibility: 1, note: "Music boxes that play songs nobody taught them." } },
    "Hollow-Tree Stall":  { "minor_book":              { plausibility: 1, note: "Spellbooks and riddle-books, sold by the page." },
                            "minor_grimoire":          { plausibility: 1, allure: 1, note: "A grimoire on a fey stall? Naturally." } },
    "Toadstool Tavern":   { "minor_goblet":            { plausibility: 1, note: "Fey wine, in cups that refill themselves." },
                            "lesser_barrel":           { plausibility: 1, note: "A barrel of something that glows." } },
    "Moonlit Fountain":   { "greater_wishing_well":    { plausibility: 1, allure: 1, note: "Coins glint at the bottom of every fey fountain." } },
    "Thornbriar Tent":    { "minor_candlestick":       { plausibility: 1, note: "The hag reads fortunes by candlelight." },
                            "lesser_haunted_portrait": { plausibility: 1, note: "Portraits that watch you are a fortune-teller's stock in trade." } },
    "Mushroom-Ring Gate": { "lesser_crate":            { plausibility: -1, note: "A plain mortal crate, at a fey market? It looks out of place." } },
  },
  // ── The Curio Shop · carried off from the Feywild Market · wearable forms: Minor–Apex ──
  curio_shop: {
    "Display Window":     { "minor_music_box":         { plausibility: 1, allure: 1, note: "The best pieces go in the window." },
                            "lesser_statuette":        { plausibility: 1, note: "A statuette in the window, price tag on its foot." } },
    "Shop Floor":         { "greater_grandfather_clock": { plausibility: 1, note: "Every antiques shop has a grandfather clock." },
                            "lesser_painting":         { plausibility: 1, note: "Paintings hung frame to frame." },
                            "lesser_chair":            { plausibility: 1, note: "Antique chairs, not for sitting in." } },
    "Back Room":          { "lesser_crate":            { plausibility: 1, note: "New stock, still crated." },
                            "lesser_chest":            { plausibility: 1, note: "Chests waiting to be priced." } },
    "Appraiser's Desk":   { "minor_jewelry_box":       { plausibility: 1, note: "Jewelry boxes waiting to be appraised." } },
    "Cellar Stock":       { "lesser_barrel":           { plausibility: 1, note: "Old barrels, nobody remembers of what." } },
    "Upstairs Lodging":   { "greater_bed":             { plausibility: 1, note: "The merchant's own bed. Bought used, of course." } },
  },
  // ── The Goblin Market · carried off from the Feywild Market · wearable forms: Minor–Apex ──
  goblin_market: {
    "Haggler's Stall":    { "lesser_crate":            { plausibility: 1, note: "Stolen goods, still in their crates." },
                            "lesser_chest":            { plausibility: 1, note: "A chest with someone else's crest filed off." } },
    "Fence's Den":        { "minor_jewelry_box":       { plausibility: 1, allure: 1, note: "Jewelry nobody can prove is stolen." },
                            "grand_vault":             { plausibility: 1, note: "The fence keeps the best goods locked up." } },
    "Fungus Bazaar":      { "lesser_barrel":           { plausibility: 1, note: "Barrels of fungus beer." } },
    "Smugglers' Cistern": { "lesser_crate":            { plausibility: 1, note: "Crates floated in through the water tunnels." },
                            "lesser_rum_cask":         { plausibility: 1, note: "Smuggled rum, of course." } },
    "Pit Ring":           { "lesser_chair":            { plausibility: 1, note: "Ringside seats." } },
  },
  // ── The Traveling Caravan · Minor–Apex mimics · wearable forms: Minor–Apex ──
  traveling_caravan: {
    "Lead Wagon":       { "lesser_chest":            { plausibility: 1, note: "The Caravan Master keeps the strongbox up front, where they can see it." },
                          "minor_book":              { plausibility: 1, note: "Ledgers and manifests ride with the Caravan Master." } },
    "Supply Wagon":     { "lesser_crate":            { plausibility: 1, note: "Crates, and more crates, roped down tight." },
                          "lesser_barrel":           { plausibility: 1, note: "Water barrels for the road." },
                          "grand_carriage":          { plausibility: -2, note: "A whole carriage inside a wagon?" } },
    "Handcart":         { "lesser_crate":            { plausibility: 1, note: "One more crate on the handcart." },
                          "lesser_barrel":           { plausibility: 1, note: "A barrel lashed to the handcart." } },
    "Stable Yard":      { "apex_stable":             { plausibility: 1, note: "A stable in the stable yard. Of course." } },
    "Loading Yard":     { "grand_carriage":          { plausibility: 2, note: "One more wagon, waiting to be loaded." },
                          "lesser_crate":            { plausibility: 1, note: "Crates waiting for the wagons." } },
    "Well Square":      { "greater_wishing_well":    { plausibility: 1, note: "Hollowbrook's well, or near enough." } },
    "Trading Post":     { "lesser_crate":            { plausibility: 1, note: "Goods in, goods out." } },
    "Tents":            { "minor_pillow":            { plausibility: 1, note: "Bedrolls and pillows everywhere." } },
    "Fire Pit":         { "lesser_barrel":           { plausibility: 1, note: "Camp stores by the fire." },
                          "minor_teapot":            { plausibility: 1, note: "There's always a kettle on the fire." } },
    "Market Stalls":    { "minor_jewelry_box":       { plausibility: 1, allure: 1, note: "Trinkets for sale on every stall." },
                          "minor_goblet":            { plausibility: 1, note: "Cups and goblets, three for a penny." } },
    "Town Square":      { "greater_statue":          { plausibility: 1, note: "Millford's founder, in stone, looking pleased with himself." } },
    "Smithy":           { "lesser_barrel":           { plausibility: 1, note: "The smith's quenching barrel." } },
    "Tavern Yard":      { "lesser_barrel":           { plausibility: 1, note: "Ale barrels stacked by the back door." },
                          "minor_beer_stein":        { plausibility: 1, note: "Somebody left their stein out here." } },
    "Riverside Shrine": { "lesser_reliquary":        { plausibility: 1, note: "Offerings for a safe crossing." },
                          "minor_candlestick":       { plausibility: 1, note: "Candles for the river's dead." } },
    "Toll House":       { "lesser_chest":            { plausibility: 1, note: "The toll box." } },
    "Ferry Landing":    { "lesser_crate":            { plausibility: 1, note: "Cargo waiting its turn for the ferry." } },
    "Reed Beds":        { "lesser_chest":            { plausibility: -2, note: "A chest in the reeds? Somebody lost it, or hid it." } },
  },
  // ── The Sinking Ship · Lesser+ mimics · wearable forms: Minor–Apex ──
  sinking_ship: {
    "Cargo Hold":          { "lesser_barrel":           { plausibility: 1, note: "The hold is full of barrels." },
                             "lesser_crate":            { plausibility: 1, note: "Cargo crates, lashed down." },
                             "lesser_chest":            { plausibility: 1, note: "Sea chests stowed in the hold." },
                             "lesser_rum_cask":         { plausibility: 2, allure: 1, note: "The rum! Every sailor knows where it's kept." } },
    "Captain's Cabin":     { "lesser_chest":            { plausibility: 1, allure: 1, note: "The captain's own sea chest — surely there's something in it." },
                             "standard_writing_desk":   { plausibility: 1, note: "The captain keeps the log at this desk." },
                             "minor_book":              { plausibility: 1, note: "Charts and logbooks fill the cabin." },
                             "minor_treasure_map":      { plausibility: 2, allure: 1, note: "A chart with an X on it, pinned over the captain's bunk. Of course they'd keep it close." },
                             "lesser_ship_in_a_bottle": { plausibility: 1, allure: 1, note: "The captain's pride: this very ship, in a bottle, on the shelf." } },
    "Galley":              { "minor_teapot":            { plausibility: 1, note: "The cook always has a pot on." },
                             "minor_bottle":            { plausibility: 1, note: "A bottle rolling about the galley floor." },
                             "minor_goblet":            { plausibility: 1, note: "Cups and goblets rattle in the galley." },
                             "lesser_barrel":           { plausibility: 1, note: "Water and salt-pork barrels." },
                             "lesser_rum_cask":         { plausibility: 1, note: "The cook's own ration of rum." } },
    "Main Deck":           { "lesser_barrel":           { plausibility: 1, note: "Barrels lashed to the deck." },
                             "lesser_crate":            { plausibility: 1, note: "Cargo waiting to go below." },
                             "standard_wardrobe":       { plausibility: -2, note: "A wardrobe on the open deck?" } },
    "Bilge":               { "minor_pillow":            { plausibility: -2, note: "Nothing soft survives the bilge." },
                             "minor_book":              { plausibility: -2, note: "Soaked through — no book would be left down here." },
                             "minor_treasure_map":      { plausibility: -2, note: "A dry map, down in the bilge? It would be pulp by now." } },
  },
  // ── Spell or Sweet Street · all mimics, All Hallows' Eve only · wearable forms: Minor–Apex ──
  spell_or_sweet_street: {
    // Nobody questions a house turning up on an empty lot on All Hallows' Eve
    "Empty Lot":           { "grand_haunted_mansion":   { plausibility: 2, allure: 1, note: "A haunted house where there was none yesterday? Tonight, nobody asks." },
                             "apex_abandoned_cottage":  { plausibility: 2, note: "An old cottage on the empty lot. Has it always been there? Probably." },
                             "grand_small_outhouse":    { plausibility: 2, note: "Every empty lot has an outhouse at the back." } },
    "Pumpkin Farmhouse":   { "minor_jack_o_lantern":    { plausibility: 1, allure: 1, note: "The farmhouse steps are lined with jack-o'-lanterns." } },
    "Mayor's House":       { "greater_gargoyle":        { plausibility: 1, note: "The mayor puts the gargoyles out every year." } },
    "Village Green":       { "lesser_haunted_tree":     { plausibility: 2, allure: 1, note: "The old tree on the green has always looked like that. Everyone says so." } },
    "Widow's Cottage":     { "lesser_haunted_tree":     { plausibility: 1, note: "The widow's yard is unkempt, explaining the state of the tree." } },
    "Crooked House":       { "standard_door":           { plausibility: 1, note: "A crooked door for a crooked house." } },
    "Candlemaker's House": { "minor_candlestick":       { plausibility: 1, note: "A candlestick at a candlemaker's house." } },
  },
  // ── The Founders' Fair · all mimics, Founders' Day only · wearable forms: Minor–Apex ──
  founders_fair: {
    "Riverbank":           { "lesser_firework_crate":   { plausibility: 1, allure: 1, note: "The fireworks crew keeps its crates down by the water." } },
    "Village Green":       { "minor_picnic_basket":     { plausibility: 1, note: "Picnics all over the green." },
                             "grand_parade_float":      { plausibility: 1, allure: 1, note: "The parade ends on the green." } },
    "Ale Stall":           { "lesser_barrel":           { plausibility: 1, note: "Barrels stacked behind the stall." } },
    "Pie-Judging Tent":    { "standard_dining_table":    { plausibility: 1, note: "A long table of pies awaiting judgment." } },
  },
  // ── Stargazers' Hill · all mimics, Night of Falling Stars only · wearable forms: Minor–Apex ──
  stargazers_hill: {
    "Stone Circle":        { "minor_fallen_star":       { plausibility: 1, allure: 1, note: "A fallen star among the old stones. Who could resist?" },
                             "greater_wishing_well":    { plausibility: 1, note: "Wishes are made at the stones all night." } },
    "Hilltop Lawn":        { "minor_fallen_star":       { plausibility: 1, note: "Fragments land on the lawn all the time tonight." } },
    "Star-Chart Room":     { "minor_book":              { plausibility: 1, note: "Almanacs and star charts everywhere." },
                             "standard_bookshelf":      { plausibility: 1, note: "Shelves of star charts." } },
    "Lens Workshop":       { "lesser_crate":            { plausibility: 1, note: "Lenses are shipped in straw-packed crates." } },
  },
  // ── Snowbound Lodge · all mimics, Midwinter only · wearable forms: Minor–Apex ──
  snowbound_lodge: {
    "Great Hearth":        { "standard_festive_tree":   { plausibility: 1, allure: 1, note: "Every lodge puts up a tree by the fire at Midwinter." },
                             "minor_wrapped_present":   { plausibility: 1, note: "Presents pile up around the hearth." },
                             "grand_antler_chandelier": { plausibility: 1, note: "An antler chandelier fits in nicely in a lodge." } },
    "Bunk Loft":           { "greater_bed":             { plausibility: 1, note: "Bunks, and more bunks." } },
    "Kitchen & Larder":    { "lesser_barrel":           { plausibility: 1, note: "Winter stores are kept in barrels." },
                             "minor_teapot":            { plausibility: 1, note: "The kettle never really leaves the stove." } },
    "Boot Room":           { "minor_boot":              { plausibility: 1, note: "One more boot drying by the door." } },
    "Woodshed":            { "lesser_crate":            { plausibility: 1, note: "Kindling is stored in old crates." },
                             "standard_festive_tree":   { plausibility: -1, note: "A decorated tree out with the firewood looks forgotten." } },
  },
};
