// ============================================================
// MANSIONS & MIMICS — Adventurer data
// Adventurer groups, templates, companions, behaviors, AP rewards and loot fallbacks,
// plus the PartyMember type for an adventurer taking part in a hunt.
// Rules that use this data (checks, behavior reactions, spawning) live in ./gameData.
// ============================================================
import {
  type AdventurerType, type CompanionType, type InteractionStyle, type Material,
  type BranchTier, type PerceptionSense, type TeachableTrait, type Tier, type Trait, type UtilityTag,
} from "./vocabulary";
import type { LocationId, RoomName } from "./locationData";

// ============================================================
// ADVENTURER GROUPS
// ============================================================
// Every template in ADVENTURER_TEMPLATES has a `group` matching one of these ids.
// Order here is the display order in the Codex.
export const ADVENTURER_GROUPS = [
  { id: "common", label: "Common Adventurers", description: "The everyday dungeon-delvers. They appear in parties at any tier." },
  { id: "commoners", label: "Commoners & Nobility", description: "Non-combatants and escort targets. Easy prey, but nobles rarely travel unguarded." },
  { id: "supernatural", label: "Supernatural & Monstrous", description: "Undead, fey and monstrous things. Most haunt only certain locations, and several have unusual instincts that change how you hunt them." },
  { id: "huntersElites", label: "Hunters & Elites", description: "Specialists who appear once you have grown powerful enough to draw attention. Mimic hunters also form Bounty Hunt parties." },
  { id: "giantKin", label: "Giant-Kin", description: "Only found in giant-realm locations (the Giant's Castle and Cloud Kingdom Outpost). Gated by Apex tier and minimum mass. Giant-kin yield significantly more AP than standard adventurers (up to 12 per kill)." },
  // Hidden: the branch tiers' own adventurers. Left out of the Codex until met, and out of
  // Connoisseur and Master of Disguise (only one branch can ever meet them)
  { id: "beyondApex", label: "Beyond the Apex", description: "What else don't you know?", hidden: true },
  // Hidden too: the Feywild Market's visitors (only eaten after they've carried you off) and the
  // places they carry you to. Left out of Connoisseur and Master of Disguise (too much luck to reach them)
  { id: "carriedOff", label: "Carried Off", description: "The Feywild Market's visitors, and the people of the places they carry their purchases off to. Met only by a mimic lucky enough to be bought.", hidden: true },
] as const;
/** Whether this adventurer belongs to a hidden group (the branch tiers' own; see ADVENTURER_GROUPS). */
export function isHiddenAdventurer(template: Pick<AdventurerTemplate, "group">): boolean {
  return ADVENTURER_GROUPS.some(g => g.id === template.group && "hidden" in g && g.hidden);
}
export type AdventurerGroupId = (typeof ADVENTURER_GROUPS)[number]["id"];

/** Qualities an adventurer reacts to: materials and traits on the mimic's look, tags on its form. */
export interface QualityList {
  readonly materials?: readonly Material[];
  readonly traits?: readonly Trait[];
  readonly tags?: readonly UtilityTag[];
}

export interface CompanionOption {
  readonly nameSuffix: string;
  readonly type: CompanionType;
  /** AP for consuming it whole. */
  readonly ap: number;
  readonly discipline: number;
  readonly constitution: number;
  readonly description: string;
  /** Relative odds of this option being picked (default 1). */
  readonly weight?: number;
  // Optional overrides; anything left out uses the companion defaults (see createCompanion).
  readonly interactionStyle?: InteractionStyle;
  readonly perceptionAffinity?: Readonly<Record<PerceptionSense, number>>;
  readonly lootMaterials?: readonly Material[];
  readonly lootTraits?: readonly TeachableTrait[];
  readonly partialLoot?: readonly string[];
  /** Set to "giantKin" for giant companions (bites, giant bite AP). */
  readonly group?: AdventurerGroupId;
  readonly wholeMealMass?: number;
  readonly behavior?: BehaviorId;
  /** Chance (0–1) that a spawned companion actually has `behavior` (default 1: always). */
  readonly behaviorChance?: number;
  /** Afraid of nothing, not even a Primordial mimic (see innateFear). */
  readonly fearless?: boolean;
}

/**
 * Treasure an adventurer carries. Swallowing it gives bonus AP and one guaranteed prize:
 * a material or trait from these lists that the mimic doesn't know yet.
 */
export interface Treasure {
  readonly ap: number;
  readonly description: string;
  /** What it's called once swallowed, in "The strongbox cracks open inside you" (default "strongbox"). */
  readonly noun?: string;
  readonly materials: readonly Material[];
  readonly traits: readonly TeachableTrait[];
}

export interface AdventurerTemplate {
  readonly name: string;
  readonly type: AdventurerType;
  readonly discipline: number;
  readonly baseSuspicion: number;
  /** Bonus HP / max hits before fleeing (default 3, tough = 4). */
  readonly constitution: number;
  readonly interactionStyle: InteractionStyle;
  readonly group: AdventurerGroupId;
  readonly quirks: readonly string[];
  /**
   * One of its quirks, acted out on the mimic's form when it enters the mimic's room (shown
   * QUIRK_LINE_CHANCE of the time). {name} is the adventurer, {form} the form's name.
   */
  readonly appliedQuirk?: string;
  readonly alluringQualities: Required<QualityList>;
  readonly repelledBy?: QualityList;
  readonly perceptionAffinity: Readonly<Record<PerceptionSense, number>>;
  readonly lootMaterials: readonly Material[];
  readonly lootTraits: readonly TeachableTrait[];
  /** Flavor text for what a partial bite tears off. */
  readonly partialLoot: readonly string[];
  readonly companion?: { readonly chance: number; readonly options: readonly CompanionOption[] };
  readonly minTier?: Tier;
  readonly minMass?: number;
  /** Giant-kin: the mass a mimic needs to swallow them whole (below it, partial bites). */
  readonly wholeMealMass?: number;
  readonly isMimicHunter?: boolean;
  /** Only appears at these locations (any location if omitted). */
  readonly locations?: readonly LocationId[];
  /**
   * Never leaves the room it's in (the Hollow Court's Moat Serpents): it won't wander, follow a
   * scent or be drawn out by a Lure. Like the Gargoyle (see isStationary), without its stone watch.
   */
  readonly stationary?: boolean;
  /** Small enough for even a Minor mimic to swallow whole (the Feywild Market's pixies and sprites). */
  readonly tiny?: boolean;
  readonly behavior?: BehaviorId;
  /** Devotion: the name this adventurer takes once it converts (e.g. "Elder Zealot"). */
  readonly convertedName?: string;
  /** Something valuable carried, swallowed along with them when consumed whole (not by bites). */
  readonly treasure?: Treasure;
  /** Afraid of nothing, not even a Primordial mimic (see innateFear). Set from a companion's option. */
  readonly fearless?: boolean;
  /**
   * Walks a set round instead of wandering (the Prison of the Damned's guards: see `prison` on the
   * location, and Turn.prisonRounds). Unlike a stationary adventurer, it notices everything.
   */
  readonly patrols?: boolean;
  /**
   * The Burning Gull: comes in from the street every few turns while the fire burns (see
   * Turn.blaze), never part of the party at the start (see isTemplateEligible).
   * Could be used in future locations as well
   */
  readonly rescuer?: boolean;
  /**
   * A plague doctor: comes only with a plague (see PLAGUE), never in the ordinary draw, and never
   * catches it. Better at spotting a mimic that has caught something (see resolveStealth).
   */
  readonly plagueDoctor?: boolean;
  /** More than one of them, where that isn't just the name plus "s" (two Night Watchmen), for the reports. */
  readonly pluralName?: string;
  /**
   * Shown in their circle on the room map in place of their initials: for someone who isn't what
   * their name says, at a glance (Anansi is a spider). Still a circle, so never taken for a small creature.
   */
  readonly marker?: string;
}

// ============================================================
// ADVENTURER TEMPLATES
// constitution: bonus HP / max hits before fleeing (default 3, tough = 4)
// ============================================================
export const ADVENTURER_TEMPLATES: readonly AdventurerTemplate[] = [
  // ── Rogues ──
  {
    name: "Greedy Rogue", type: "Rogue", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "common",
    quirks: ["Inspects valuables closely", "Tests hinges and seams"],
    appliedQuirk: "{name} looks at the {form} closely.",
    alluringQualities: { materials: ["Gold", "Silver"], traits: ["Polished", "Gilded", "Locked", "Heavy-Lidded", "Thieves' Mark"], tags: ["Valuable"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 1, text: 0, magical: 0, social: 1, spatial: 1, environmental: 0, acoustic: 0, presence: 0 },
    lootMaterials: ["Tanned Hide", "Steel", "Goatskin"],
    lootTraits: ["Thieves' Mark"],
    partialLoot: ["scrap of leather armor", "torn belt", "a boot heel"],
  },
  {
    name: "Wary Cutpurse", type: "Rogue", discipline: 2, baseSuspicion: 3, constitution: 3, interactionStyle: "sight",
    group: "common",
    quirks: ["Rarely touches anything directly", "Scans exits first"],
    appliedQuirk: "{name} gives the {form} a wide berth, eyes on the exits.",
    alluringQualities: { materials: ["Gold", "Silver", "Silk"], traits: ["Locked", "Thieves' Mark"], tags: ["Valuable"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 0, magical: 0, social: 1, spatial: 2, environmental: 1, acoustic: 1, presence: 0 },
    lootMaterials: ["Goatskin", "Iron", "Linen"],
    lootTraits: ["Thieves' Mark"],
    partialLoot: ["strip of cloak", "torn glove", "a coin pouch fragment"],
  },
  // ── Clerics ──
  {
    name: "Paranoid Cleric", type: "Cleric", discipline: 4, baseSuspicion: 4, constitution: 3, interactionStyle: "touch",
    group: "common",
    repelledBy: { traits: ["Bloodstained", "Shadowed Presence", "Arcane Sigil", "Whispering", "Foul"] },
    quirks: ["Blesses suspicious objects", "Avoids direct skin contact"],
    appliedQuirk: "{name} sketches a quick blessing over the {form}, just in case.",
    alluringQualities: { materials: ["Gold", "Silver"], traits: ["Sacred Symbol", "Arched", "Fresh"], tags: ["Religious"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 1, magical: 2, social: 1, spatial: 1, environmental: 1, acoustic: 0, presence: 2 },
    lootMaterials: ["Gold", "Silver", "Cotton"],
    lootTraits: ["Sacred Symbol"],
    partialLoot: ["torn vestment", "prayer bead string", "patch of holy cloth"],
  },
  {
    name: "Young Acolyte", type: "Cleric", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "common",
    repelledBy: { traits: ["Bloodstained", "Shadowed Presence", "Foul"] },
    quirks: ["Whispers prayers when nervous", "Easily distracted by relics"],
    appliedQuirk: "{name} whispers a nervous prayer while passing the {form}.",
    alluringQualities: { materials: ["Gold", "Silver", "Marble"], traits: ["Sacred Symbol", "Runescript", "Arched", "Faint Glow", "Radiant"], tags: ["Religious", "Valuable"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 1, magical: 1, social: 1, spatial: 0, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Cotton", "Silver", "Linen", "Stained Glass"],
    lootTraits: ["Sacred Symbol", "Fresh"],
    partialLoot: ["torn robe hem", "a cloth belt", "strip of parchment"],
  },
  // ── Bards ──
  {
    name: "Naive Bard", type: "Bard", discipline: 2, baseSuspicion: 1, constitution: 3, interactionStyle: "touch",
    group: "common",
    repelledBy: { traits: ["Bloodstained"] },
    quirks: ["Talks to inanimate objects", "Distracted by comfort"],
    appliedQuirk: "{name} pats the {form} and says, \"Hello there, friend!\"",
    alluringQualities: { materials: ["Velvet", "Silk", "Gold"], traits: ["Tarnished", "Worn", "Upholstered", "Warm to Touch", "Fresh", "Fragrant"], tags: ["Comfort", "Valuable", "Social"] },
    perceptionAffinity: { material: 0, structure: 1, weight: 0, text: 1, magical: 0, social: 2, spatial: 0, environmental: 1, acoustic: 2, presence: 1 },
    lootMaterials: ["Silk", "Velvet", "Mahogany"],
    lootTraits: ["Gilded"],
    partialLoot: ["strip of velvet cape", "torn silk sleeve", "a lute string"],
  },
  {
    name: "Seasoned Troubadour", type: "Bard", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "common",
    repelledBy: { traits: ["Cracked"] },
    quirks: ["Records observations in verse", "Draws comparisons to old stories"],
    appliedQuirk: "{name} pauses to work the {form} into a verse.",
    alluringQualities: { materials: ["Mahogany", "Silk", "Gold"], traits: ["Tarnished", "Heraldic Crest", "Ornate", "Fragrant"], tags: ["Social", "Knowledge"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 2, magical: 0, social: 2, spatial: 0, environmental: 1, acoustic: 2, presence: 1 },
    lootMaterials: ["Velvet", "Silk", "Oak"],
    lootTraits: ["Heraldic Crest"],
    partialLoot: ["torn doublet panel", "a woven badge", "strip of performer's sash"],
  },
  // ── Wizards ──
  {
    name: "Arcane Scholar", type: "Wizard", discipline: 3, baseSuspicion: 3, constitution: 3, interactionStyle: "spell",
    group: "common",
    quirks: ["Examines inscriptions carefully", "Measures interior spaces"],
    appliedQuirk: "{name} squints at the {form}, hunting for inscriptions.",
    alluringQualities: { materials: [], traits: ["Runescript", "Arcane Sigil", "Whispering", "Musty"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 2, magical: 2, social: 0, spatial: 2, environmental: 1, acoustic: 0, presence: 1 },
    lootMaterials: ["Feywood", "Spellweave Silk", "Runestone"],
    lootTraits: ["Runescript", "Arcane Sigil", "Musty"],
    partialLoot: ["torn spellbook page", "a runed sleeve patch", "scrap of enchanted robe"],
  },
  {
    name: "Hedge Witch", pluralName: "Hedge Witches", type: "Wizard", discipline: 2, baseSuspicion: 3, constitution: 3, interactionStyle: "spell",
    group: "common",
    quirks: ["Sniffs objects for magical residue", "Mutters to herself"],
    appliedQuirk: "{name} sniffs the {form} and mutters something under her breath.",
    alluringQualities: { materials: ["Feywood", "Crystal"], traits: ["Cracked", "Arcane Sigil", "Faint Glow", "Whispering"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 1, magical: 2, social: 0, spatial: 1, environmental: 2, acoustic: 0, presence: 2 },
    lootMaterials: ["Gravecloth", "Feywood", "Crystal"],
    lootTraits: ["Arcane Sigil", "Fragrant"],
    partialLoot: ["torn herb pouch cloth", "a charm string", "scrap of wax-stained robe"],
  },
  // ── Warriors ──
  {
    name: "Battle-Hardened Fighter", type: "Warrior", discipline: 3, baseSuspicion: 1, constitution: 4, interactionStyle: "touch",
    group: "common",
    quirks: ["Knocks on surfaces", "Tests stability with force"],
    appliedQuirk: "{name} gives the {form} a solid knock with a gauntleted fist.",
    alluringQualities: { materials: ["Steel", "Gold"], traits: ["Tally Marks"], tags: ["Valuable"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 2, text: 0, magical: 0, social: 0, spatial: 1, environmental: 1, acoustic: 1, presence: 0 },
    lootMaterials: ["Blacksteel", "Iron", "Cowhide"],
    lootTraits: ["Bloodstained", "Tally Marks"],
    partialLoot: ["torn chainmail link strip", "a boot tongue", "piece of pauldron strap"],
  },
  {
    name: "Mercenary Guard", type: "Warrior", discipline: 3, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "common",
    quirks: ["Checks corners before entering", "Distrusts ornate things"],
    appliedQuirk: "{name} checks every corner, then gives the {form} a long, suspicious look.",
    alluringQualities: { materials: ["Iron", "Steel"], traits: ["Tally Marks"], tags: ["Valuable"] },
    repelledBy: { traits: ["Thieves' Mark"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 2, text: 0, magical: 0, social: 0, spatial: 1, environmental: 1, acoustic: 1, presence: 0 },
    lootMaterials: ["Iron", "Steel", "Cowhide"],
    lootTraits: ["Tally Marks"],
    partialLoot: ["torn tabard strip", "a gauntlet finger", "piece of boot leather"],
  },
  // ── Rangers ──
  {
    name: "Observant Ranger", type: "Ranger", discipline: 3, baseSuspicion: 3, constitution: 3, interactionStyle: "sight",
    group: "common",
    quirks: ["Watches airflow", "Listens for wildlife cues"],
    appliedQuirk: "{name} holds a wetted finger up near the {form}, feeling for a draft.",
    alluringQualities: { materials: ["Tanned Hide", "Oak"], traits: ["Rustic", "Earthy"], tags: ["Structural"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 1, text: 0, magical: 0, social: 0, spatial: 1, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Deerskin", "Oak", "Boarhide"],
    lootTraits: [],
    partialLoot: ["strip of leather quiver strap", "a torn cloak edge", "scrap of hood"],
    companion: {
      chance: 0.60,
      options: [
        { nameSuffix: "'s Bear", type: "AnimalCompanion", ap: 4, discipline: 2, constitution: 4, description: "A large brown bear, loyal and dangerous." },
        { nameSuffix: "'s Hound", type: "AnimalCompanion", ap: 2, discipline: 2, constitution: 3, description: "A keen-nosed hunting hound, alert and tireless." },
        { nameSuffix: "'s Lynx", type: "AnimalCompanion", ap: 2, discipline: 3, constitution: 2, description: "A silent forest cat with ember-bright eyes." },
      ],
    },
  },
  {
    name: "Wilderness Scout", type: "Ranger", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "sight",
    group: "common",
    repelledBy: { traits: ["Gilded", "Lacquered"] },
    quirks: ["Marks exits mentally", "Stays near walls"],
    appliedQuirk: "{name} keeps to the wall, eyes flicking between the exits and the {form}.",
    alluringQualities: { materials: ["Oak", "Deerskin"], traits: ["Weathered", "Worn", "Rustic", "Minimalist", "Earthy"], tags: ["Structural"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 0, spatial: 2, environmental: 2, acoustic: 2, presence: 0 },
    lootMaterials: ["Goatskin", "Linen", "Oak", "Birch"],
    lootTraits: ["Fresh"],
    partialLoot: ["torn wool blanket strip", "a boot sole", "scrap of hunting jacket"],
    companion: {
      chance: 0.50,
      options: [
        { nameSuffix: "'s Hound", type: "AnimalCompanion", ap: 2, discipline: 2, constitution: 3, description: "A lean scout's hound, trained for silence." },
        { nameSuffix: "'s Lynx", type: "AnimalCompanion", ap: 2, discipline: 3, constitution: 2, description: "A compact wildcat used for tracking." },
        { nameSuffix: "'s Ferret", type: "AnimalCompanion", ap: 1, discipline: 2, constitution: 2, description: "A quick ferret used to flush out quarry." },
      ],
    },
  },
  // ── Paladins ──
  {
    name: "Grizzled Paladin", type: "Paladin", discipline: 4, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "common",
    repelledBy: { materials: ["Gravecloth"], traits: ["Bloodstained", "Shadowed Presence", "Thieves' Mark"] },
    quirks: ["Detects evil presence", "Slow to trust but fierce when provoked"],
    appliedQuirk: "{name} rests a hand on their holy symbol as they pass the {form}.",
    alluringQualities: { materials: ["Gold", "Silver"], traits: ["Sacred Symbol", "Arched", "Radiant"], tags: ["Religious", "Valuable"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 2, social: 1, spatial: 0, environmental: 0, acoustic: 0, presence: 2 },
    lootMaterials: ["Gold", "Silver", "Granite", "Ironwood"],
    lootTraits: ["Sacred Symbol", "Heraldic Crest"],
    partialLoot: ["torn surcoat panel", "a holy symbol chain link", "scrap of blessed tabard"],
  },
  // ── Artificers ──
  {
    name: "Curious Artificer", type: "Artificer", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "common",
    quirks: ["Takes notes on unusual objects", "Taps and measures everything"],
    appliedQuirk: "{name} measures the {form} with a folding rule and jots down a note.",
    alluringQualities: { materials: ["Iron", "Brass", "Crystal"], traits: ["Arcane Sigil", "Carved", "Guild Mark"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 2, text: 1, magical: 1, social: 0, spatial: 2, environmental: 0, acoustic: 1, presence: 0 },
    lootMaterials: ["Brass", "Iron", "Crystal"],
    lootTraits: ["Arcane Sigil"],
    partialLoot: ["torn work apron strip", "a brass button", "scrap of tool belt"],
  },
  // ── Druids ──
  {
    name: "Wandering Druid", type: "Druid", discipline: 3, baseSuspicion: 3, constitution: 3, interactionStyle: "sight",
    group: "common",
    repelledBy: { materials: ["Steel", "Blacksteel"], traits: ["Lacquered", "Polished", "Ornate"] },
    quirks: ["Speaks to animals before entering", "Uncomfortable indoors"],
    appliedQuirk: "{name} lingers near the doorway, plainly uncomfortable indoors.",
    alluringQualities: { materials: ["Oak", "Feywood"], traits: ["Rustic", "Carved", "Earthy"], tags: ["Structural"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 0, magical: 2, social: 0, spatial: 1, environmental: 3, acoustic: 1, presence: 2 },
    lootMaterials: ["Thimblewood", "Oak", "Wool", "Honeyamber"],
    lootTraits: ["Earthy"],
    partialLoot: ["strip of bark-cloth robe", "a vine cord", "torn leaf-pattern cloak"],
  },
  // ── Thieves / Assassins ──
  {
    name: "Silent Assassin", type: "Assassin", discipline: 4, baseSuspicion: 2, constitution: 3, interactionStyle: "sight",
    group: "common",
    repelledBy: { traits: ["Gilded", "Faint Glow", "Radiant", "Ornate", "Fragrant"] },
    quirks: ["Never announces presence", "Studies shadows carefully"],
    appliedQuirk: "{name} slips in without a sound, studying the shadows around the {form}.",
    alluringQualities: { materials: ["Shadowwood", "Silk"], traits: ["Minimalist", "Thieves' Mark"], tags: ["Valuable"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 0, magical: 1, social: 0, spatial: 2, environmental: 1, acoustic: 2, presence: 1 },
    lootMaterials: ["Shadowwood", "Goatskin", "Steel", "Smoked Glass"],
    lootTraits: ["Shadowed Presence"],
    partialLoot: ["torn black cloak strip", "a garotte cord", "scrap of shadow-dyed leather"],
  },
  // ── Dwarves / non-human ──
  {
    name: "Dwarf Prospector", type: "Warrior", discipline: 3, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "common",
    quirks: ["Taps walls for hollow sounds", "Obsessed with metals and stonework"],
    appliedQuirk: "{name} taps the {form} with a knuckle, listening for anything hollow.",
    alluringQualities: { materials: ["Gold", "Mithril", "Obsidian"], traits: ["Smoky"], tags: ["Valuable", "Structural"] },
    perceptionAffinity: { material: 3, structure: 2, weight: 2, text: 0, magical: 0, social: 0, spatial: 2, environmental: 0, acoustic: 2, presence: 0 },
    lootMaterials: ["Iron", "Granite", "Blacksteel", "Limestone"],
    lootTraits: ["Pitted", "Smoky"],
    partialLoot: ["torn mining smock strip", "a belt buckle", "scrap of heavy wool tunic"],
  },
  {
    name: "Elven Arcanist", type: "Wizard", discipline: 4, baseSuspicion: 4, constitution: 3, interactionStyle: "spell",
    group: "common",
    quirks: ["Detects enchantments passively", "Questions everything out of place"],
    appliedQuirk: "{name} tilts their head at the {form}, as if something about it were slightly out of place.",
    alluringQualities: { materials: ["Feywood", "Aether Crystal"], traits: ["Arcane Sigil", "Runescript", "Whispering", "Musty"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 0, text: 2, magical: 3, social: 0, spatial: 2, environmental: 1, acoustic: 0, presence: 2 },
    lootMaterials: ["Feywood", "Aether Crystal", "Spellweave Silk"],
    lootTraits: ["Runescript", "Arcane Sigil", "Faint Glow"],
    partialLoot: ["scrap of elven-woven robe", "a runed button", "torn enchanted sleeve"],
  },
  {
    name: "Halfling Treasure Hunter", type: "Rogue", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "common",
    quirks: ["Pockets small items instinctively", "Underestimates danger"],
    appliedQuirk: "{name} pockets something small from beside the {form} without even thinking about it.",
    alluringQualities: { materials: ["Gold", "Silver", "Crystal"], traits: ["Upholstered", "Locked", "Heavy-Lidded", "Thieves' Mark"], tags: ["Valuable", "Comfort"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 2, text: 0, magical: 0, social: 1, spatial: 1, environmental: 1, acoustic: 0, presence: 0 },
    lootMaterials: ["Silk", "Silver", "Linen"],
    lootTraits: ["Briny"],
    partialLoot: ["torn waistcoat patch", "a brace button", "scrap of foot-wrap wool"],
  },

  // ── Elite / Greater+ only ──
  {
    name: "Mimic Hunter", type: "Hunter", discipline: 5, baseSuspicion: 5, constitution: 5, interactionStyle: "touch",
    group: "huntersElites",
    repelledBy: { traits: ["Locked", "Heavy-Lidded", "Fragrant"] },
    minTier: "Greater", isMimicHunter: true,
    quirks: ["Taps every surface methodically", "Carries a vial of acid for testing", "Never touches anything without gloves"],
    appliedQuirk: "{name} raps twice on the {form}, listening.",
    alluringQualities: { materials: ["Gold"], traits: ["Tally Marks"], tags: ["Valuable"] },
    perceptionAffinity: { material: 3, structure: 3, weight: 3, text: 1, magical: 2, social: 0, spatial: 3, environmental: 2, acoustic: 2, presence: 3 },
    lootMaterials: ["Blacksteel", "Mithril", "Dragonhide"],
    lootTraits: ["Runescript"],
    partialLoot: ["vial of mimic acid", "a silver detection rod shard", "strip of warded leather coat"],
    // Elite companions: stronger than ordinary ones, and less common
    companion: {
      chance: 0.35,
      options: [
        {
          nameSuffix: "'s Bloodhound", type: "AnimalCompanion", ap: 5, discipline: 4, constitution: 4,
          description: "A mimic-hunting bloodhound, trained to bay at anything that smells of digestion.",
          perceptionAffinity: { material: 2, structure: 1, weight: 1, text: 0, magical: 0, social: 0, spatial: 2, environmental: 3, acoustic: 2, presence: 2 },
          // Only some bloodhounds are trained on the scent of a mimic's meals
          behavior: "bloodScent", behaviorChance: 0.30,
          lootMaterials: ["Tanned Hide"],
          partialLoot: ["a drooping ear tip", "a strip of warded leather collar", "a fold of loose jowl"],
        },
      ],
    },
  },
  {
    name: "Draconic Bounty Hunter", type: "Hunter", discipline: 5, baseSuspicion: 4, constitution: 5, interactionStyle: "spell",
    group: "huntersElites",
    minTier: "Greater", isMimicHunter: true,
    quirks: ["Speaks to rooms aloud before entering", "Detects heat signatures instinctively", "Refuses to sit or lean on anything"],
    appliedQuirk: "{name} announces themselves to the room before entering, nostrils flaring for heat.",
    alluringQualities: { materials: ["Gold", "Obsidian"], traits: ["Arcane Sigil", "Tally Marks", "Smoky"], tags: ["Valuable"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 2, text: 1, magical: 3, social: 0, spatial: 2, environmental: 3, acoustic: 1, presence: 3 },
    lootMaterials: ["Dragonhide", "Starforged Iron", "Aether Crystal"],
    lootTraits: ["Arcane Sigil", "Smoky"],
    partialLoot: ["scale of draconic armor", "a bounty contract scrap", "torn dragonhide glove"],
  },
  {
    name: "Gnomish Tinkerer-Hunter", type: "Hunter", discipline: 4, baseSuspicion: 5, constitution: 3, interactionStyle: "touch",
    group: "huntersElites",
    repelledBy: { traits: ["Locked", "Briny"] },
    minTier: "Greater", isMimicHunter: true,
    quirks: ["Carries mechanical probes that measure density", "Obsessed with metalwork and alloys", "Taps every surface with a tiny silver hammer"],
    appliedQuirk: "{name} taps the {form} with a tiny silver hammer, checking its density.",
    alluringQualities: { materials: ["Mithril", "Brass", "Iron", "Gold"], traits: ["Arcane Sigil", "Etched"], tags: ["Valuable", "Knowledge"] },
    perceptionAffinity: { material: 4, structure: 3, weight: 3, text: 1, magical: 1, social: 0, spatial: 2, environmental: 0, acoustic: 3, presence: 0 },
    lootMaterials: ["Brass", "Mithril", "Crystal"],
    lootTraits: ["Arcane Sigil"],
    partialLoot: ["a brass probe tip", "strip of leather tool harness", "tiny silver hammer handle"],
  },
  {
    name: "Orcish Tracker", type: "Hunter", discipline: 5, baseSuspicion: 3, constitution: 6, interactionStyle: "touch",
    group: "huntersElites",
    minTier: "Greater", isMimicHunter: true,
    quirks: ["Follows scent trails", "Breaks off pieces of suspicious objects to taste them", "Ignores anything that doesn't smell like prey"],
    appliedQuirk: "{name} sniffs along the floor toward the {form}.",
    alluringQualities: { materials: ["Iron", "Bonesteel", "Horn", "Boarhide"], traits: ["Bloodstained", "Worn", "Reinforced", "Tally Marks", "Earthy"], tags: ["Structural", "Valuable"] },
    perceptionAffinity: { material: 3, structure: 2, weight: 3, text: 0, magical: 0, social: 0, spatial: 2, environmental: 3, acoustic: 1, presence: 2 },
    lootMaterials: ["Boarhide", "Iron", "Horn"],
    lootTraits: ["Bloodstained", "Tally Marks"],
    partialLoot: ["strip of studded hide armor", "a bone talisman shard", "torn tusk-leather belt"],
    companion: {
      chance: 0.40,
      options: [
        {
          nameSuffix: "'s War Boar", type: "AnimalCompanion", ap: 5, discipline: 3, constitution: 5,
          description: "A tusked war boar in a spiked harness. It roots through rooms snout-first.",
          perceptionAffinity: { material: 2, structure: 1, weight: 2, text: 0, magical: 0, social: 0, spatial: 1, environmental: 3, acoustic: 1, presence: 1 },
          lootMaterials: ["Boarhide", "Horn"],
          partialLoot: ["a chipped tusk", "a tuft of bristly hide", "a spike from its harness"],
        },
        {
          nameSuffix: "'s Warg", type: "AnimalCompanion", ap: 6, discipline: 4, constitution: 4,
          description: "A hulking, red-eyed warg that hunts in silence at its master's side.",
          perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 1, social: 0, spatial: 2, environmental: 3, acoustic: 2, presence: 2 },
          lootMaterials: ["Direwolf Pelt"],
          partialLoot: ["a hank of coarse black fur", "a broken fang", "a torn ear"],
        },
      ],
    },
  },
  {
    name: "Veteran Inquisitor", type: "Paladin", discipline: 5, baseSuspicion: 5, constitution: 4, interactionStyle: "touch",
    group: "huntersElites",
    repelledBy: { materials: ["Shadowwood", "Void Marble"], traits: ["Arcane Sigil", "Shadowed Presence", "Bloodstained", "Whispering", "Thieves' Mark", "Foul"] },
    minTier: "Grand",
    quirks: ["Casts detect magic on entry", "Marks rooms with chalk sigils", "Interrogates every object aloud"],
    appliedQuirk: "{name} chalks a sigil on the floor and questions the {form} aloud.",
    alluringQualities: { materials: ["Gold", "Silver"], traits: ["Sacred Symbol", "Runescript", "Arched", "Radiant"], tags: ["Religious"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 2, magical: 3, social: 1, spatial: 2, environmental: 1, acoustic: 1, presence: 3 },
    lootMaterials: ["Gold", "Mithril", "Spellweave Silk"],
    lootTraits: ["Sacred Symbol", "Heraldic Crest"],
    partialLoot: ["torn inquisitor's surcoat", "a holy sigil badge", "fragment of warded gauntlet"],
  },
  {
    name: "Grand Arcanist", type: "Wizard", discipline: 6, baseSuspicion: 5, constitution: 3, interactionStyle: "spell",
    group: "huntersElites",
    minTier: "Grand",
    quirks: ["Maintains a permanent magical sight", "Questions spatial anomalies obsessively", "Takes rubbings of every surface"],
    appliedQuirk: "{name} takes a charcoal rubbing of the {form}'s surface.",
    alluringQualities: { materials: ["Aether Crystal", "Feywood"], traits: ["Runescript", "Arcane Sigil", "Musty"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 3, magical: 4, social: 0, spatial: 3, environmental: 2, acoustic: 1, presence: 3 },
    lootMaterials: ["Aether Crystal", "Feywood", "Soulglass", "Void Marble"],
    lootTraits: ["Runescript", "Arcane Sigil"],
    partialLoot: ["torn archmage robe panel", "a crystalline focus shard", "scrap of runed glove"],
  },
  {
    name: "Tiefling Hexblade", type: "Hunter", discipline: 5, baseSuspicion: 4, constitution: 4, interactionStyle: "spell",
    group: "huntersElites",
    repelledBy: { traits: ["Sacred Symbol"] },
    minTier: "Apex", isMimicHunter: true,
    quirks: ["Can sense the life-force of a mimic's last meal", "Wears gloves treated with mimic-repellent", "Counts corners in every room — mimics always have one too many"],
    appliedQuirk: "{name} counts the corners of the room under their breath, then counts them again.",
    alluringQualities: { materials: ["Obsidian", "Shadowwood", "Void Marble"], traits: ["Arcane Sigil", "Shadowed Presence", "Foul"], tags: ["Valuable", "Knowledge"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 2, text: 2, magical: 4, social: 0, spatial: 3, environmental: 2, acoustic: 1, presence: 4 },
    lootMaterials: ["Obsidian", "Shadowwood", "Starforged Iron"],
    lootTraits: ["Arcane Sigil", "Shadowed Presence"],
    partialLoot: ["a hex-marked contract shard", "fragment of obsidian focus", "torn shadow-silk glove"],
  },

  // ── Commoners / Non-combatants ──
  {
    name: "Frightened Peasant", type: "Commoner", discipline: 1, baseSuspicion: 1, constitution: 2, interactionStyle: "sight",
    group: "commoners",
    repelledBy: { traits: ["Bloodstained", "Shadowed Presence", "Cold to Touch", "Whispering", "Foul", "Tally Marks"] },
    quirks: ["Jumps at shadows", "Clutches holy symbol", "Easily startled by unusual things"],
    appliedQuirk: "{name} jumps at a shadow near the {form}, clutching their holy symbol.",
    alluringQualities: { materials: ["Cotton", "Wool", "Linen"], traits: ["Worn", "Dusty", "Upholstered", "Rustic", "Warm to Touch", "Ward Sign"], tags: ["Comfort", "Storage"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 0, magical: 0, social: 1, spatial: 0, environmental: 1, acoustic: 0, presence: 1 },
    lootMaterials: ["Wool", "Linen", "Burlap", "Pine"],
    lootTraits: ["Ward Sign"],
    partialLoot: ["torn wool smock", "a rope belt", "scrap of burlap sack"],
  },
  {
    name: "Road Vagabond", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "commoners",
    quirks: ["Rifles through anything unlocked", "Sleeps anywhere flat", "Interested in anything left behind"],
    appliedQuirk: "{name} eyes the {form} as a likely place for a nap.",
    alluringQualities: { materials: ["Iron", "Brass", "Cotton"], traits: ["Worn", "Weathered", "Tarnished", "Rustic", "Warm to Touch", "Smoky", "Ward Sign"], tags: ["Storage", "Comfort"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 1, spatial: 0, environmental: 1, acoustic: 0, presence: 0 },
    lootMaterials: ["Linen", "Cowhide", "Iron"],
    lootTraits: ["Wrinkled", "Musty", "Ward Sign"],
    partialLoot: ["patched travelling cloak strip", "a worn boot sole", "scrap of road-stained linen"],
  },

  // ── Escort targets (non-combatants carried by parties) ──
  {
    name: "The King", type: "Nobility", discipline: 2, baseSuspicion: 3, constitution: 2, interactionStyle: "sight",
    group: "commoners",
    repelledBy: { materials: ["Burlap", "Cotton"], traits: ["Cracked", "Worn", "Dusty", "Tarnished", "Rustic", "Minimalist", "Foul", "Earthy"] },
    quirks: ["Demands everything be inspected by guards first", "Attracted to displays of wealth", "Expects furnishings worthy of royalty"],
    appliedQuirk: "{name} gestures at the {form}: \"Have that inspected.\"",
    alluringQualities: { materials: ["Gold", "Marble", "Silk", "Velvet"], traits: ["Gilded", "Inlaid", "Polished", "Upholstered", "Ornate", "Fresh", "Maker's Mark"], tags: ["Valuable", "Authority", "Comfort"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 1, magical: 0, social: 2, spatial: 0, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Gold", "Silk", "Velvet"],
    lootTraits: ["Gilded", "Heraldic Crest"],
    partialLoot: ["torn ermine trim", "a golden signet ring shard", "scrap of royal velvet cloak"],
    companion: {
      chance: 0.35,
      options: [
        { nameSuffix: "'s Hunting Hound", type: "AnimalCompanion", ap: 3, discipline: 2, constitution: 3, description: "A prize-bred hunting dog, well fed and obedient." },
        { nameSuffix: "'s Attendant", type: "Commoner", ap: 2, discipline: 1, constitution: 2, description: "A dutiful royal attendant, entirely unprepared for this." },
      ],
    },
  },
  {
    name: "The Princess", type: "Nobility", discipline: 1, baseSuspicion: 2, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    repelledBy: { materials: ["Burlap"], traits: ["Cracked", "Dusty", "Bloodstained", "Rough-Hewn", "Rustic", "Cold to Touch", "Minimalist", "Musty", "Foul"] },
    quirks: ["Reaches out to touch pretty things", "Easily enchanted by ornate objects", "Wanders from her escort"],
    appliedQuirk: "{name} reaches out to touch the {form}. It's so pretty.",
    alluringQualities: { materials: ["Gold", "Silver", "Silk", "Crystal"], traits: ["Gilded", "Inlaid", "Polished", "Etched", "Upholstered", "Ornate", "Fresh", "Fragrant", "Maker's Mark"], tags: ["Valuable", "Comfort", "Decor"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 1, magical: 1, social: 1, spatial: 0, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Silk", "Silver", "Crystal", "Satin"],
    lootTraits: ["Gilded", "Fragrant"],
    partialLoot: ["strip of silk gown hem", "a pearl button", "scrap of lace trim"],
    companion: {
      chance: 0.40,
      options: [
        { nameSuffix: "'s Lady-in-Waiting", type: "Commoner", ap: 2, discipline: 1, constitution: 2, description: "A noble attendant, fussing nervously at the princess's side." },
        { nameSuffix: "'s Servant", type: "Commoner", ap: 1, discipline: 1, constitution: 2, description: "A frightened young servant carrying the princess's parcels." },
      ],
    },
  },
  {
    name: "The High Merchant", type: "Nobility", discipline: 3, baseSuspicion: 2, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    repelledBy: { traits: ["Cracked", "Worn", "Tarnished", "Rustic", "Minimalist", "Musty", "Foul", "Earthy"] },
    quirks: ["Mentally appraises everything", "Tests material quality with fingers", "Offers to buy things on the spot"],
    appliedQuirk: "{name} runs appraising fingers over the {form} and murmurs a price.",
    alluringQualities: { materials: ["Gold", "Silver", "Mahogany", "Silk"], traits: ["Polished", "Lacquered", "Gilded", "Ornate", "Guild Mark"], tags: ["Valuable", "Storage", "Dining"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 2, text: 0, magical: 0, social: 1, spatial: 0, environmental: 0, acoustic: 0, presence: 0 },
    lootMaterials: ["Gold", "Silver", "Mahogany", "Marble"],
    lootTraits: ["Gilded", "Lacquered", "Guild Mark"],
    partialLoot: ["torn merchant coat lining", "a wax seal stamp", "scrap of velvet money pouch"],
  },

  // ── Warlock with familiar ──
  {
    name: "Pact-Bound Warlock", type: "Wizard", discipline: 3, baseSuspicion: 3, constitution: 3, interactionStyle: "spell",
    group: "common",
    repelledBy: { traits: ["Sacred Symbol"] },
    quirks: ["Speaks to unseen entities", "Prefers shadowy corners", "Reacts strangely near magical objects"],
    appliedQuirk: "{name} murmurs to something unseen, glancing toward the {form}.",
    alluringQualities: { materials: ["Shadowwood", "Obsidian", "Gravecloth"], traits: ["Arcane Sigil", "Shadowed Presence", "Whispering"], tags: ["Knowledge", "Valuable"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 1, magical: 3, social: 0, spatial: 1, environmental: 1, acoustic: 1, presence: 3 },
    lootMaterials: ["Shadowwood", "Gravecloth", "Obsidian", "Ebonwood"],
    lootTraits: ["Arcane Sigil", "Shadowed Presence"],
    partialLoot: ["torn warlock pact-cloth", "a bound iron focus shard", "scrap of shadow-dyed robe"],
    companion: {
      chance: 0.65,
      options: [
        { nameSuffix: "'s Imp", type: "Familiar", ap: 3, discipline: 3, constitution: 2, description: "A leathery imp bound to its master's will.", lootTraits: ["Smoky"] },
        { nameSuffix: "'s Felhound", type: "Familiar", ap: 4, discipline: 3, constitution: 3, description: "A muscular hellhound trailing brimstone smoke." },
      ],
    },
  },

  // ── The Hollow Reliquary (rare location) ──
  {
    name: "Wide-Eyed Pilgrim", type: "Commoner", discipline: 1, baseSuspicion: 1, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["hollow_reliquary"],
    behavior: "devotion", convertedName: "Consumption Zealot",
    quirks: ["Kisses every relic it passes", "Hums hymns about a chest that eats sinners", "Lingers at the empty altar long after the others move on"],
    appliedQuirk: "{name} kisses the {form} reverently, humming a hymn about a chest that eats sinners.",
    alluringQualities: { materials: ["Gold", "Oak"], traits: ["Sacred Symbol", "Heavy-Lidded", "Carved", "Faint Glow"], tags: ["Religious", "Storage"] },
    repelledBy: { traits: ["Tally Marks"] },
    perceptionAffinity: { material: 0, structure: 1, weight: 0, text: 1, magical: 1, social: 0, spatial: 0, environmental: 0, acoustic: 1, presence: 2 },
    lootMaterials: ["Linen", "Wool"],
    lootTraits: ["Sacred Symbol"],
    partialLoot: ["a frayed pilgrim's sash", "a tin pilgrim badge", "a string of prayer beads"],
  },
  {
    name: "Pilgrim Elder", type: "Cleric", discipline: 3, baseSuspicion: 2, constitution: 2, interactionStyle: "spell",
    group: "commoners",
    repelledBy: { traits: ["Bloodstained", "Shadowed Presence"] },
    locations: ["hollow_reliquary"],
    behavior: "devotion", convertedName: "Elder Zealot",
    quirks: ["Leads the prayers in a cracked, carrying voice", "Remembers how the shrine looked fifty years ago", "Blesses anything left on the altar"],
    appliedQuirk: "{name} raises a cracked voice in prayer and blesses the {form}.",
    alluringQualities: { materials: ["Gold", "Silver"], traits: ["Sacred Symbol", "Gilded", "Radiant"], tags: ["Religious", "Valuable"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 2, magical: 2, social: 1, spatial: 2, environmental: 0, acoustic: 0, presence: 2 },
    lootMaterials: ["Silver", "Linen", "Stained Glass"],
    lootTraits: ["Sacred Symbol", "Wrinkled"],
    partialLoot: ["a tarnished censer chain", "a strip of vestment hem", "a well-thumbed hymnal page"],
  },
  {
    name: "Shrine Guard", type: "Warrior", discipline: 3, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "common",
    repelledBy: { traits: ["Cracked", "Thieves' Mark"] },
    locations: ["hollow_reliquary"],
    quirks: ["Paid to keep thieves out, not to believe", "Raps the pommel of their sword on anything suspicious", "Counts the relics at every shift change"],
    appliedQuirk: "{name} raps the pommel of their sword against the {form}.",
    alluringQualities: { materials: ["Iron", "Steel"], traits: ["Locked", "Reinforced", "Iron-Banded"], tags: ["Defensive", "Storage"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 2, text: 0, magical: 0, social: 0, spatial: 2, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Steel", "Cowhide"],
    lootTraits: ["Etched"],
    partialLoot: ["a dented helm strap", "a ring of shrine keys", "a strip of tabard"],
  },
  {
    name: "Relic-Seeker", type: "Rogue", discipline: 3, baseSuspicion: 3, constitution: 3, interactionStyle: "touch",
    group: "common",
    locations: ["hollow_reliquary"],
    quirks: ["Posing as a pilgrim, fooling no one", "Pries at every lock and seam", "Knows exactly what the old reliquary chest was worth"],
    appliedQuirk: "{name} pries at the {form}'s seams with a thin blade.",
    alluringQualities: { materials: ["Gold", "Silver", "Mahogany"], traits: ["Locked", "Inlaid", "Gilded", "Maker's Mark"], tags: ["Valuable", "Storage"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 2, text: 1, magical: 0, social: 0, spatial: 1, environmental: 0, acoustic: 1, presence: 0 },
    lootMaterials: ["Silver", "Tanned Hide"],
    lootTraits: ["Inlaid"],
    partialLoot: ["a bent lockpick", "a stolen saint's knucklebone", "a scrap of a forged pilgrim's pass"],
  },
  {
    name: "Doubting Scholar", type: "Wizard", discipline: 3, baseSuspicion: 2, constitution: 2, interactionStyle: "sight",
    group: "common",
    // Writes the treatise at the Old Academy, and tests it at the Reliquary
    locations: ["hollow_reliquary", "old_academy"],
    quirks: ["Writing a treatise on why the legend is false", "Measures the altar where the chest once stood", "Reads every inscription aloud, skeptically"],
    appliedQuirk: "{name} reads the {form}'s markings aloud, skeptically.",
    alluringQualities: { materials: ["Walnut", "Linen"], traits: ["Runescript", "Etched", "Carved", "Minimalist", "Musty"], tags: ["Knowledge", "Religious"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 3, magical: 1, social: 0, spatial: 1, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Linen", "Walnut", "Clear Glass"],
    lootTraits: ["Etched", "Musty"],
    partialLoot: ["an ink-stained cuff", "a page of skeptical notes", "a broken reading lens"],
  },

  // ── The Mimic Nest (rare location) ──
  {
    name: "Warehouse Watchman", pluralName: "Warehouse Watchmen", type: "Warrior", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "common",
    locations: ["mimic_nest"],
    quirks: ["Walks the same round every hour, lantern held high", "Swears the crates were stacked differently yesterday", "Won't sit on anything in here anymore"],
    appliedQuirk: "{name} raises their lantern at the {form}: \"Was that there yesterday?\"",
    alluringQualities: { materials: ["Oak", "Iron"], traits: ["Locked", "Iron-Banded"], tags: ["Storage", "Seating"] },
    repelledBy: { traits: ["Thieves' Mark"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 0, spatial: 2, environmental: 1, acoustic: 2, presence: 1 },
    lootMaterials: ["Iron", "Wool", "Clear Glass"],
    lootTraits: ["Pitted"],
    partialLoot: ["a cracked lantern shutter", "a ring of warehouse keys", "a strip of oilskin coat"],
  },
  {
    name: "Cargo Assessor", type: "Artificer", discipline: 3, baseSuspicion: 3, constitution: 2, interactionStyle: "touch",
    group: "common",
    repelledBy: { traits: ["Cracked", "Worn"] },
    locations: ["mimic_nest"],
    quirks: ["Counts every crate against the manifest — there is always one too many", "Taps lids to judge what's inside", "Sent by the insurers, and furious about it"],
    appliedQuirk: "{name} taps the {form}, checks the manifest and frowns. One too many. Again.",
    alluringQualities: { materials: ["Mahogany", "Brass"], traits: ["Locked", "Lacquered", "Polished", "Guild Mark"], tags: ["Storage", "Valuable"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 3, text: 2, magical: 0, social: 0, spatial: 1, environmental: 0, acoustic: 1, presence: 0 },
    lootMaterials: ["Brass", "Linen"],
    lootTraits: ["Lacquered", "Guild Mark"],
    partialLoot: ["a page of the cargo manifest", "a brass measuring rule", "an ink-stained cuff"],
  },
  {
    name: "Rat-Catcher", type: "Ranger", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "sight",
    group: "commoners",
    locations: ["mimic_nest"],
    quirks: ["Hired to deal with \"the rat problem\" — has seen no rats", "Lays traps in every corner", "Talks to their terrier as if it understands"],
    appliedQuirk: "{name} sets a trap beside the {form}, chatting to their terrier the whole time.",
    alluringQualities: { materials: ["Burlap", "Pine"], traits: ["Worn", "Dusty", "Weathered"], tags: ["Storage", "Coastal"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 1, text: 0, magical: 0, social: 0, spatial: 1, environmental: 2, acoustic: 2, presence: 1 },
    // A rat-catcher knows the best bait
    lootMaterials: ["Burlap", "Goatskin", "Pine", "Honeyamber"],
    lootTraits: ["Mossy", "Foul"],
    partialLoot: ["a sprung rat trap", "a leather glove, bitten through", "a sack smelling of bait"],
    companion: {
      chance: 0.50,
      options: [
        { nameSuffix: "'s Terrier", type: "AnimalCompanion", ap: 1, discipline: 2, constitution: 2, description: "A wiry terrier that growls at the crates, and is right to." },
      ],
    },
  },
  {
    name: "Missing Porter's Sister", type: "Commoner", discipline: 1, baseSuspicion: 1, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["mimic_nest"],
    quirks: ["Calls her brother's name into every room", "Opens every chest big enough to hide a person", "Refuses to leave until she finds him"],
    appliedQuirk: "{name} calls her brother's name, then looks hard at the {form}, as if he might be inside.",
    alluringQualities: { materials: ["Pine", "Cotton"], traits: ["Worn", "Heavy-Lidded", "Ward Sign"], tags: ["Storage", "Comfort"] },
    repelledBy: { traits: ["Tally Marks"] },
    perceptionAffinity: { material: 0, structure: 1, weight: 1, text: 0, magical: 0, social: 1, spatial: 1, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Cotton", "Linen"],
    lootTraits: ["Soft"],
    partialLoot: ["a hand-drawn portrait of her brother", "a frayed shawl corner", "a porter's tin token"],
  },

  // ── The Endless Library's own: the Warlock in his study (see Library), and two who live among the stacks ──
  {
    name: "Warlock of the Stacks", pluralName: "Warlocks of the Stacks", type: "Wizard", discipline: 5, baseSuspicion: 4, constitution: 4, interactionStyle: "spell",
    group: "common", marker: "📖",
    locations: ["endless_library"],
    stationary: true,
    quirks: ["Never leaves his study", "Made a pact with the library itself, and it keeps him hidden", "Reads three books at once, one of them out loud"],
    appliedQuirk: "{name} looks up from three books at once and studies the {form} for a very long moment.",
    alluringQualities: { materials: ["Ebonwood", "Shadowwood", "Smoked Glass"], traits: ["Arcane Sigil", "Runescript", "Shadowed Presence", "Whispering"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 3, magical: 3, social: 0, spatial: 2, environmental: 0, acoustic: 1, presence: 3 },
    lootMaterials: ["Shadowwood", "Spellweave Silk"],
    lootTraits: ["Shadowed Presence"],
    partialLoot: ["a page of a forbidden book", "a pact-sealed ring", "a burned-out candle stub"],
  },
  {
    name: "Head Librarian", type: "Wizard", discipline: 4, baseSuspicion: 3, constitution: 3, interactionStyle: "spell",
    group: "common",
    locations: ["endless_library"],
    quirks: ["Knows where every book is, wherever the room has gone", "Shushes even the walls", "Has never once found the Warlock's study, and won't admit it"],
    appliedQuirk: "{name} peers at the {form} over half-moon spectacles: \"That is not where that goes.\"",
    alluringQualities: { materials: ["Walnut", "Brass"], traits: ["Runescript", "Polished", "Maker's Mark"], tags: ["Knowledge", "Decor"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 0, text: 3, magical: 2, social: 1, spatial: 2, environmental: 0, acoustic: 2, presence: 1 },
    lootMaterials: ["Walnut", "Runestone"],
    lootTraits: ["Runescript"],
    partialLoot: ["a pair of half-moon spectacles", "a stamp that says OVERDUE", "a ring of keys to rooms that have moved"],
  },
  {
    name: "Lost Reader", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 2, interactionStyle: "touch",
    group: "common",
    locations: ["endless_library"],
    quirks: ["Came in to return a book, years ago", "Has read everything on the shelves nearest the way out, which keeps moving", "Talks to the books for company"],
    appliedQuirk: "{name} sits down on the {form} with a book: \"Just one more chapter.\"",
    alluringQualities: { materials: ["Linen", "Wool"], traits: ["Worn", "Dusty", "Musty"], tags: ["Comfort", "Knowledge"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 2, magical: 1, social: 1, spatial: 1, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Linen", "Wool"],
    lootTraits: ["Musty"],
    partialLoot: ["a long-overdue library book", "a moth-eaten scarf", "a bookmark from a shop that closed years ago"],
  },
  // ── The Prison of the Damned: its guards walk their rounds (see `prison` on the location); the
  //    prisoners never leave their cells, except when the guards move them ──
  {
    name: "Jailer", type: "Warrior", discipline: 4, baseSuspicion: 3, constitution: 4, interactionStyle: "sight",
    group: "common",
    locations: ["prison_of_the_damned"],
    patrols: true,
    quirks: ["Counts the cells on the west side every round, out loud", "Has never lost a prisoner, and says so", "Rattles every lock twice"],
    appliedQuirk: "{name} gives the {form} a hard kick, just to hear what it sounds like.",
    alluringQualities: { materials: ["Iron", "Steel"], traits: ["Iron-Banded", "Locked", "Reinforced"], tags: ["Defensive", "Storage"] },
    perceptionAffinity: { material: 2, structure: 3, weight: 1, text: 0, magical: 0, social: 0, spatial: 3, environmental: 1, acoustic: 2, presence: 1 },
    lootMaterials: ["Iron", "Steel"],
    lootTraits: ["Tally Marks"],
    partialLoot: ["a ring of iron keys", "a cudgel worn smooth", "a page of the roll call"],
  },
  {
    name: "Turnkey", type: "Commoner", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "common",
    locations: ["prison_of_the_damned"],
    patrols: true,
    quirks: ["Whistles the same four notes on every round", "Slips the prisoners extra bread when nobody's looking", "Leans on anything that will hold him"],
    appliedQuirk: "{name} leans on the {form} for a rest, and sighs.",
    alluringQualities: { materials: ["Brass", "Wool"], traits: ["Worn", "Upholstered"], tags: ["Comfort", "Seating"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 2, text: 0, magical: 0, social: 1, spatial: 1, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Brass", "Wool"],
    lootTraits: ["Pitted"],
    partialLoot: ["a heel of stale bread", "a brass key on a string", "a moth-eaten mitten"],
  },
  {
    name: "Beastkeeper", type: "Ranger", discipline: 4, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "common",
    locations: ["prison_of_the_damned"],
    patrols: true,
    quirks: ["Covered in scratches, and proud of every one", "Calls the Beast Pit's prisoners \"my lovelies\"", "Carries a bucket of something that used to be meat"],
    appliedQuirk: "{name} sloshes the bucket onto the {form} by mistake, and doesn't apologise.",
    alluringQualities: { materials: ["Cowhide", "Boarhide", "Horn"], traits: ["Foul", "Rough-Hewn"], tags: ["Rural", "Storage"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 0, spatial: 2, environmental: 3, acoustic: 2, presence: 2 },
    lootMaterials: ["Cowhide", "Boarhide"],
    lootTraits: ["Foul"],
    partialLoot: ["a bloodied leather glove", "a muzzle strap", "a whistle no person can hear"],
  },
  {
    name: "Prison Warden", type: "Nobility", discipline: 5, baseSuspicion: 4, constitution: 3, interactionStyle: "sight",
    group: "commoners",
    locations: ["prison_of_the_damned"],
    patrols: true,
    quirks: ["Keeps a ledger of every object in the prison", "Has had three cells built for things that haven't been caught yet", "Never raises his voice"],
    appliedQuirk: "{name} consults a ledger, then the {form}, then the ledger again.",
    alluringQualities: { materials: ["Mahogany", "Velvet", "Blacksteel"], traits: ["Heraldic Crest", "Polished", "Locked"], tags: ["Authority", "Knowledge"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 3, magical: 1, social: 2, spatial: 3, environmental: 0, acoustic: 1, presence: 2 },
    lootMaterials: ["Mahogany", "Blacksteel"],
    lootTraits: ["Heraldic Crest"],
    partialLoot: ["a page from the prison ledger", "a signet ring", "a velvet glove"],
  },
  {
    name: "Condemned Brigand", type: "Rogue", discipline: 3, baseSuspicion: 3, constitution: 3, interactionStyle: "touch",
    group: "common",
    locations: ["prison_of_the_damned"],
    stationary: true,
    quirks: ["Hangs at dawn, and has stopped pretending not to mind", "Picks at the lock with a fish bone", "Has scratched a calendar into the wall"],
    appliedQuirk: "{name} runs a thumb along the {form}, looking for anything that could open a lock.",
    alluringQualities: { materials: ["Gold", "Silver"], traits: ["Thieves' Mark", "Gilded"], tags: ["Valuable"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 2, text: 0, magical: 0, social: 1, spatial: 1, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Cowhide", "Iron"],
    lootTraits: ["Thieves' Mark"],
    partialLoot: ["a sharpened fish bone", "a scrap of a confession", "a torn shirt cuff"],
  },
  {
    name: "Chained Ogre", type: "Beast", discipline: 2, baseSuspicion: 1, constitution: 6, interactionStyle: "touch",
    group: "supernatural", minTier: "Grand",
    locations: ["prison_of_the_damned"],
    stationary: true,
    quirks: ["Chained at the wrists, ankles and neck", "Hums lullabies to the rats", "Very, very hungry"],
    appliedQuirk: "{name} sniffs the {form} hopefully, in case it's food.",
    alluringQualities: { materials: ["Boarhide", "Oak"], traits: ["Foul", "Rough-Hewn"], tags: ["Dining", "Comfort"] },
    perceptionAffinity: { material: 0, structure: 1, weight: 2, text: 0, magical: 0, social: 0, spatial: 0, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Boarhide", "Iron"],
    lootTraits: ["Foul"],
    partialLoot: ["a link of broken chain", "a gnawed ox bone", "a tuft of coarse hair"],
  },
  {
    name: "Disgraced Knight", type: "Warrior", discipline: 5, baseSuspicion: 2, constitution: 4, interactionStyle: "sight",
    group: "common",
    locations: ["prison_of_the_damned"],
    stationary: true,
    quirks: ["Still polishes the buckle of a belt they took his sword from", "Insists on being addressed as Sir", "Was framed, he says, and might have been"],
    appliedQuirk: "{name} straightens up and salutes the {form}, out of old habit.",
    alluringQualities: { materials: ["Steel", "Velvet"], traits: ["Heraldic Crest", "Polished"], tags: ["Defensive", "Authority"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 1, magical: 0, social: 2, spatial: 2, environmental: 0, acoustic: 1, presence: 2 },
    lootMaterials: ["Steel", "Velvet"],
    lootTraits: ["Heraldic Crest"],
    partialLoot: ["a tarnished belt buckle", "a torn tabard", "a lock of a lady's hair"],
  },
  {
    name: "Mad Poisoner", type: "Artificer", discipline: 4, baseSuspicion: 4, constitution: 2, interactionStyle: "spell",
    group: "common",
    locations: ["prison_of_the_damned"],
    stationary: true,
    quirks: ["Mixes poisons from the mould on the walls", "Talks to his own reflection in the water bucket", "Smells everything before he touches it"],
    appliedQuirk: "{name} sniffs the {form} carefully, then licks it.",
    alluringQualities: { materials: ["Clear Glass", "Smoked Glass"], traits: ["Fragrant", "Arcane Sigil", "Guild Mark"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 2, structure: 0, weight: 0, text: 1, magical: 2, social: 0, spatial: 0, environmental: 3, acoustic: 0, presence: 2 },
    lootMaterials: ["Smoked Glass", "Clear Glass"],
    lootTraits: ["Fragrant"],
    partialLoot: ["a vial of something green", "a page of recipes", "a stained apron string"],
  },
  {
    name: "Caged Harpy", pluralName: "Caged Harpies", type: "Beast", discipline: 4, baseSuspicion: 3, constitution: 3, interactionStyle: "sight",
    group: "supernatural", minTier: "Grand",
    locations: ["prison_of_the_damned"],
    stationary: true,
    quirks: ["Screeches whenever a guard goes by", "Has lined her cage with stolen buttons", "Can't stand being looked at"],
    appliedQuirk: "{name} cocks her head at the {form}, eyeing anything that shines.",
    alluringQualities: { materials: ["Gold", "Silver", "Crystal"], traits: ["Gilded", "Polished", "Radiant"], tags: ["Valuable", "Decor"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 0, magical: 1, social: 0, spatial: 3, environmental: 1, acoustic: 3, presence: 2 },
    lootMaterials: ["Horn", "Silver"],
    lootTraits: ["Foul"],
    partialLoot: ["a long gray feather", "a stolen button", "a talon clipping"],
  },
  {
    name: "Bound Sorcerer", type: "Wizard", discipline: 5, baseSuspicion: 4, constitution: 2, interactionStyle: "spell",
    group: "common",
    locations: ["prison_of_the_damned"],
    stationary: true,
    quirks: ["Gagged with an iron bit, so he can't speak a spell", "His hands are sewn into leather mittens", "Writes spells in the dust with his toes"],
    appliedQuirk: "{name} stares hard at the {form}, as if trying to remember a word.",
    alluringQualities: { materials: ["Runestone", "Aether Crystal"], traits: ["Arcane Sigil", "Runescript", "Faint Glow"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 2, magical: 3, social: 0, spatial: 1, environmental: 1, acoustic: 0, presence: 2 },
    lootMaterials: ["Runestone", "Smoked Glass"],
    lootTraits: ["Runescript"],
    partialLoot: ["an iron gag, bitten through", "a leather mitten", "a page of spells written in soot"],
  },
  {
    name: "Master Forger", type: "Rogue", discipline: 4, baseSuspicion: 3, constitution: 2, interactionStyle: "sight",
    group: "common",
    locations: ["prison_of_the_damned"],
    stationary: true,
    quirks: ["Signs the Warden's name better than the Warden does", "Nearly walked out on a forged pardon", "Squints at everything, checking it's real"],
    appliedQuirk: "{name} squints at the {form}, looking for the maker's mark.",
    alluringQualities: { materials: ["Silver", "Gold", "Linen"], traits: ["Maker's Mark", "Guild Mark", "Inlaid"], tags: ["Valuable", "Knowledge"] },
    perceptionAffinity: { material: 3, structure: 1, weight: 1, text: 3, magical: 0, social: 1, spatial: 1, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Silver", "Linen"],
    lootTraits: ["Maker's Mark"],
    partialLoot: ["a half-finished pardon", "a quill cut from a crow's feather", "a counterfeit crown"],
  },
  {
    name: "Manacled Troll", type: "Beast", discipline: 2, baseSuspicion: 1, constitution: 5, interactionStyle: "touch",
    group: "supernatural", minTier: "Grand",
    locations: ["prison_of_the_damned"],
    stationary: true,
    quirks: ["Has grown back the same finger four times", "The guards gave up trying to hang it", "Sleeps standing up, chained to the wall"],
    appliedQuirk: "{name} gnaws on a corner of the {form}, just to see.",
    alluringQualities: { materials: ["Granite", "Basalt"], traits: ["Mossy", "Earthy", "Rough-Hewn"], tags: ["Rural", "Structural"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 2, text: 0, magical: 0, social: 0, spatial: 0, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Granite", "Iron"],
    lootTraits: ["Mossy"],
    partialLoot: ["a fingernail, growing back as you watch", "a mossy tooth", "a bent manacle"],
  },
  {
    name: "Heretic Prophet", type: "Cleric", discipline: 4, baseSuspicion: 3, constitution: 3, interactionStyle: "sight",
    group: "common",
    locations: ["prison_of_the_damned"],
    stationary: true,
    quirks: ["Preaches through the bars to anyone who walks by", "Has foretold the end of the world six times, and is sure of the seventh", "Blesses the rats"],
    appliedQuirk: "{name} kneels before the {form} and begins to pray to it.",
    alluringQualities: { materials: ["Stained Glass", "Burlap"], traits: ["Sacred Symbol", "Smoky", "Weathered"], tags: ["Religious"] },
    perceptionAffinity: { material: 0, structure: 1, weight: 0, text: 2, magical: 2, social: 3, spatial: 0, environmental: 1, acoustic: 2, presence: 2 },
    lootMaterials: ["Stained Glass", "Burlap"],
    lootTraits: ["Ward Sign"],
    partialLoot: ["the frayed hem of a sackcloth robe", "a tract on the end of days", "a candle stub"],
  },
  // ── The Author's Study (opened from the Codex): the Author, writing about you; their copyists;
  //    a Book Imp; and now and then Anansi, come to see how the story ends ──
  {
    name: "The Author", type: "Wizard", discipline: 5, baseSuspicion: 3, constitution: 3, interactionStyle: "sight",
    group: "common", marker: "✒️",
    locations: ["authors_study"],
    quirks: ["Has written about every kind of mimic there is but one: you", "Dips the quill twice, every time", "Talks to the furniture, just in case it answers"],
    appliedQuirk: "{name} looks the {form} up and down, and makes a note.",
    alluringQualities: { materials: ["Mahogany", "Linen"], traits: ["Inlaid", "Maker's Mark", "Arcane Sigil"], tags: ["Knowledge", "Storage"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 3, magical: 2, social: 1, spatial: 2, environmental: 1, acoustic: 1, presence: 3 },
    lootMaterials: ["Mahogany", "Linen"],
    lootTraits: ["Inlaid"],
    partialLoot: ["an inkstained cuff", "a page of notes on you", "a quill, still wet"],
  },
  {
    name: "Copyist", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 2, interactionStyle: "sight",
    group: "commoners",
    locations: ["authors_study"],
    quirks: ["Ink up to the elbows", "Copying the same page for the eleventh time", "Has never read a word of what they copy"],
    appliedQuirk: "{name} sets a stack of pages down on the {form} without looking.",
    alluringQualities: { materials: ["Linen", "Pine"], traits: ["Worn", "Dusty", "Smooth"], tags: ["Knowledge", "Seating"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 2, magical: 0, social: 1, spatial: 0, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Linen", "Pine"],
    lootTraits: ["Tally Marks"],
    partialLoot: ["an ink-blotted sleeve", "half a copied page", "a chewed pen"],
  },
  {
    name: "Apprentice Scribe", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["authors_study"],
    quirks: ["Sharpens quills all day, and is very proud of it", "Reads the Author's notes when nobody's looking", "Jumps at every creak"],
    appliedQuirk: "{name} runs a finger along the {form}, then checks it for dust.",
    alluringQualities: { materials: ["Pine", "Goatskin"], traits: ["Polished", "Smooth", "Carved"], tags: ["Knowledge", "Storage"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 2, magical: 0, social: 1, spatial: 1, environmental: 0, acoustic: 2, presence: 1 },
    lootMaterials: ["Goatskin", "Pine"],
    lootTraits: ["Etched"],
    partialLoot: ["a sharpened quill", "a scrap of vellum", "an apprentice's cap"],
  },
  {
    name: "Book Imp", type: "Fey", discipline: 3, baseSuspicion: 2, constitution: 1, interactionStyle: "spell",
    group: "supernatural",
    locations: ["authors_study"],
    tiny: true,
    quirks: ["Lives in the margins", "Rewrites endings it doesn't like", "Eats full stops, and nobody can prove it"],
    appliedQuirk: "{name} scribbles something rude on the {form} and giggles.",
    alluringQualities: { materials: ["Spellweave Silk", "Linen"], traits: ["Runescript", "Arcane Sigil", "Faint Glow"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 3, magical: 3, social: 0, spatial: 1, environmental: 0, acoustic: 1, presence: 2 },
    lootMaterials: ["Spellweave Silk"],
    lootTraits: ["Runescript"],
    partialLoot: ["a stolen full stop", "an inky wing", "a torn-out ending"],
  },
  {
    // Anansi of the old stories: the spider who won every story from the Sky God, and keeps them
    name: "Anansi", type: "Fey", discipline: 6, baseSuspicion: 3, constitution: 4, interactionStyle: "sight",
    group: "supernatural", marker: "🕷️",
    locations: ["authors_study"],
    behavior: "elusive",
    quirks: ["Owns every story ever told, and has come to see how this one ends", "Has eight ways out of every room", "Laughs at the parts nobody else thinks are funny"],
    appliedQuirk: "{name} taps the {form} with one long leg. \"Now there's a story.\"",
    alluringQualities: { materials: ["Spellweave Silk", "Gold"], traits: ["Whispering", "Runescript", "Inlaid"], tags: ["Knowledge", "Entertainment"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 2, text: 3, magical: 2, social: 3, spatial: 3, environmental: 2, acoustic: 2, presence: 3 },
    lootMaterials: ["Spellweave Silk", "Gold"],
    lootTraits: ["Runescript"],
    partialLoot: ["a strand of silver thread", "the end of a story", "one of eight shoes"],
  },
  // ── The Feywild Market: the tiny folk (prey, even for a Minor mimic), then the buyers (see Market) ──
  {
    name: "Pixie Trader", type: "Fey", discipline: 2, baseSuspicion: 2, constitution: 1, interactionStyle: "sight",
    group: "supernatural",
    locations: ["feywild_market"],
    tiny: true,
    quirks: ["Sells thimblefuls of moonlight", "Flits from stall to stall, never landing for long", "Can't resist anything shiny"],
    appliedQuirk: "{name} lands on the {form} and admires its reflection in it.",
    alluringQualities: { materials: ["Silver", "Clear Glass"], traits: ["Polished", "Faint Glow"], tags: ["Decor", "Lighting"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 0, magical: 2, social: 1, spatial: 1, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Feywood"],
    lootTraits: ["Faint Glow"],
    partialLoot: ["a crumpled wing-scale", "a thimble of moonlight", "a dewdrop earring"],
  },
  {
    name: "Sprite Courier", type: "Fey", discipline: 3, baseSuspicion: 2, constitution: 1, interactionStyle: "sight",
    group: "supernatural",
    locations: ["feywild_market"],
    tiny: true,
    quirks: ["Delivers messages nobody else can read", "Always late, always in a hurry", "Rides moths when nobody's looking"],
    appliedQuirk: "{name} perches on the {form} to catch its breath.",
    alluringQualities: { materials: ["Birch", "Linen"], traits: ["Mossy", "Fresh"], tags: ["Knowledge", "Transport"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 2, magical: 2, social: 1, spatial: 2, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Linen"],
    lootTraits: ["Fresh"],
    partialLoot: ["a tiny satchel", "a sealed acorn letter", "a moth-silk scarf"],
  },
  {
    name: "Brownie Tinker", type: "Fey", discipline: 2, baseSuspicion: 1, constitution: 1, interactionStyle: "touch",
    group: "supernatural",
    locations: ["feywild_market"],
    tiny: true,
    quirks: ["Mends anything left out overnight", "Gets offended if you thank them", "Has a tiny hammer for every job"],
    appliedQuirk: "{name} taps the {form} with a tiny hammer, checking for loose joins.",
    alluringQualities: { materials: ["Oak", "Brass"], traits: ["Carved", "Rustic"], tags: ["Storage", "Structural"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 0, magical: 1, social: 0, spatial: 1, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Oak"],
    lootTraits: ["Etched"],
    partialLoot: ["a hammer no bigger than a pin", "a thimble-sized apron", "a bent brass tack"],
  },
  {
    name: "Elven Silk-Seller", type: "Fey", discipline: 5, baseSuspicion: 3, constitution: 3, interactionStyle: "sight",
    group: "supernatural",
    locations: ["feywild_market"],
    quirks: ["Can tell silk from satin across the market", "Sneers at anything mass-produced", "Only buys the finest"],
    appliedQuirk: "{name} runs a gloved finger over the {form} and sniffs.",
    alluringQualities: { materials: ["Silk", "Satin", "Velvet"], traits: ["Inlaid", "Lacquered", "Ornate"], tags: ["Decor", "Wearable"] },
    repelledBy: { materials: ["Burlap", "Pine"], traits: ["Rough-Hewn"] },
    perceptionAffinity: { material: 3, structure: 1, weight: 0, text: 1, magical: 1, social: 2, spatial: 0, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Silk", "Satin"],
    lootTraits: ["Inlaid"],
    partialLoot: ["a scrap of spider-silk", "a silver thimble", "a measuring ribbon"],
  },
  {
    name: "Satyr Piper", type: "Fey", discipline: 4, baseSuspicion: 2, constitution: 3, interactionStyle: "sight",
    group: "supernatural",
    locations: ["feywild_market"],
    quirks: ["Plays for coins, and for chaos", "Buys anything that makes a noise", "Has had too much fey wine, again"],
    appliedQuirk: "{name} drums a rhythm on the {form}, delighted by the sound.",
    alluringQualities: { materials: ["Walnut", "Brass", "Horn"], traits: ["Carved", "Whispering"], tags: ["Entertainment", "Social"] },
    repelledBy: { traits: ["Minimalist"] },
    perceptionAffinity: { material: 0, structure: 1, weight: 0, text: 0, magical: 1, social: 2, spatial: 0, environmental: 1, acoustic: 3, presence: 0 },
    lootMaterials: ["Horn", "Walnut"],
    lootTraits: ["Fragrant"],
    partialLoot: ["a cracked reed pipe", "a tuft of goat hair", "a wine-stained ribbon"],
  },
  {
    name: "Hag Fortune-Teller", type: "Fey", discipline: 6, baseSuspicion: 4, constitution: 3, interactionStyle: "spell",
    group: "supernatural",
    locations: ["feywild_market"],
    stationary: true,
    quirks: ["Never leaves her tent", "Reads fortunes in whatever she buys", "Pays in secrets, not coins"],
    appliedQuirk: "{name} lays a bony hand on the {form}: \"Oh, you have a future, dearie.\"",
    alluringQualities: { materials: ["Bloodoak", "Obsidian", "Smoked Glass"], traits: ["Shadowed Presence", "Arcane Sigil", "Cracked"], tags: ["Knowledge", "Religious"] },
    repelledBy: { traits: ["Pristine", "Sacred Symbol"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 1, magical: 3, social: 1, spatial: 0, environmental: 1, acoustic: 1, presence: 3 },
    lootMaterials: ["Smoked Glass", "Gravecloth"],
    lootTraits: ["Arcane Sigil"],
    partialLoot: ["a tarot card with your face on it", "a knucklebone charm", "a lock of gray hair"],
  },
  {
    name: "Fey Noble", type: "Nobility", discipline: 5, baseSuspicion: 3, constitution: 3, interactionStyle: "sight",
    group: "supernatural",
    locations: ["feywild_market"],
    quirks: ["Buys whatever the other nobles will envy", "Has never carried anything themselves", "Wears a cloak of autumn leaves"],
    appliedQuirk: "{name} waves a servant toward the {form}: \"That. Wrap it.\"",
    alluringQualities: { materials: ["Gold", "Mahogany", "Crystal"], traits: ["Gilded", "Ornate", "Heraldic Crest"], tags: ["Valuable", "Authority"] },
    repelledBy: { traits: ["Worn", "Dusty", "Rustic"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 0, text: 1, magical: 1, social: 3, spatial: 0, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Gold", "Feywood"],
    lootTraits: ["Gilded"],
    partialLoot: ["a leaf from an autumn cloak", "a gilded acorn", "a signet ring"],
  },
  {
    name: "Lost Mortal", type: "Commoner", discipline: 3, baseSuspicion: 1, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["feywild_market"],
    quirks: ["Followed the music in and can't find the way out", "Has already eaten something they shouldn't have", "Wants one thing that reminds them of home"],
    appliedQuirk: "{name} hugs the {form}: \"It's just like the one at home!\"",
    alluringQualities: { materials: ["Pine", "Wool", "Oak"], traits: ["Worn", "Rustic", "Smoky"], tags: ["Comfort", "Rural"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 0, magical: 0, social: 1, spatial: 0, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Wool", "Pine"],
    lootTraits: ["Smoky"],
    partialLoot: ["a muddy boot", "a half-eaten fairy cake", "a homesick letter"],
  },
  // ── The Feywild Market's visitors (in some hunts): they carry what they buy off somewhere else ──
  {
    name: "Traveling Merchant", type: "Commoner", discipline: 5, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "carriedOff",
    locations: ["feywild_market"],
    quirks: ["Buys curiosities for his shop", "Pays whatever is asked here: you don't haggle with the fey", "Keeps a ledger of everything he's ever bought, and where"],
    appliedQuirk: "{name} turns the {form} over, looking for a maker's mark.",
    alluringQualities: { materials: ["Mahogany", "Brass", "Walnut"], traits: ["Maker's Mark", "Inlaid", "Tarnished"], tags: ["Valuable", "Decor", "Knowledge"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 2, magical: 0, social: 1, spatial: 1, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Brass", "Mahogany"],
    lootTraits: ["Maker's Mark"],
    partialLoot: ["a curio-shop price tag", "a jeweler's loupe", "a page from the ledger"],
  },
  {
    name: "Hobgoblin Haggler", type: "Rogue", discipline: 5, baseSuspicion: 3, constitution: 4, interactionStyle: "touch",
    group: "carriedOff",
    locations: ["feywild_market"],
    quirks: ["Haggles over everything, even gifts", "Buys low here and sells high below", "Bites coins, and sometimes customers"],
    appliedQuirk: "{name} kicks the {form}: \"I've seen better. What do you want for it?\"",
    alluringQualities: { materials: ["Iron", "Goatskin", "Brass"], traits: ["Thieves' Mark", "Locked", "Weathered"], tags: ["Storage", "Valuable"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 2, text: 0, magical: 0, social: 1, spatial: 1, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Goatskin", "Iron"],
    lootTraits: ["Thieves' Mark"],
    partialLoot: ["a bitten copper coin", "a sack with a hole in it", "a goblin-script price list"],
  },
  // ── The Curio Shop (carried off from the market by the Traveling Merchant) ──
  {
    name: "Merchant's Apprentice", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 2, interactionStyle: "touch",
    group: "carriedOff",
    locations: ["curio_shop"],
    quirks: ["Dusts everything, twice a day", "Has broken three things this week and hidden all of them", "Talks to the stock when the shop is empty"],
    appliedQuirk: "{name} dusts the {form} carefully, then less carefully.",
    alluringQualities: { materials: ["Pine", "Linen"], traits: ["Dusty", "Worn"], tags: ["Storage", "Decor"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 1, spatial: 1, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Linen", "Cotton"],
    lootTraits: ["Tally Marks"],
    partialLoot: ["a feather duster", "a smudged price tag", "an apron with too many pockets"],
  },
  {
    name: "Wealthy Collector", type: "Nobility", discipline: 3, baseSuspicion: 2, constitution: 2, interactionStyle: "sight",
    group: "carriedOff",
    locations: ["curio_shop"],
    quirks: ["Has to have the only one", "Brings a servant to carry purchases", "Checks every piece for a maker's mark"],
    appliedQuirk: "{name} peers at the {form} through a lorgnette.",
    alluringQualities: { materials: ["Mahogany", "Silver", "Ebonwood"], traits: ["Maker's Mark", "Inlaid", "Gilded"], tags: ["Valuable", "Decor"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 0, text: 1, magical: 0, social: 2, spatial: 0, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Silver", "Ebonwood"],
    lootTraits: ["Inlaid"],
    partialLoot: ["a lorgnette", "an auction catalogue", "a silver card case"],
  },
  {
    name: "Antiquarian", type: "Wizard", discipline: 4, baseSuspicion: 3, constitution: 2, interactionStyle: "spell",
    group: "carriedOff",
    locations: ["curio_shop"],
    quirks: ["Can date anything to the decade", "Suspects every antique of being a forgery", "Mutters an identifying spell over everything"],
    appliedQuirk: "{name} casts a small identifying spell on the {form}. It comes back very confused.",
    alluringQualities: { materials: ["Walnut", "Brass"], traits: ["Runescript", "Tarnished", "Etched"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 2, magical: 2, social: 0, spatial: 0, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Walnut", "Runestone"],
    lootTraits: ["Runescript"],
    partialLoot: ["a cracked monocle", "a dating chart", "a scroll of provenances"],
  },
  {
    name: "Night Burglar", type: "Rogue", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "carriedOff",
    locations: ["curio_shop"],
    quirks: ["Only comes in after closing", "Goes straight for the most valuable thing in the shop", "Has picked this lock before"],
    appliedQuirk: "{name} tries the {form}'s catch with a pick, very quietly.",
    alluringQualities: { materials: ["Gold", "Silver"], traits: ["Locked", "Gilded"], tags: ["Valuable", "Storage"] },
    perceptionAffinity: { material: 1, structure: 3, weight: 2, text: 0, magical: 0, social: 0, spatial: 2, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Tanned Hide", "Steel"],
    lootTraits: ["Thieves' Mark"],
    partialLoot: ["a set of lockpicks", "a black cloth mask", "a sack that isn't quite empty"],
  },
  // ── The Goblin Market (carried off from the market by the Hobgoblin Haggler) ──
  {
    name: "Goblin Fence", type: "Rogue", discipline: 3, baseSuspicion: 3, constitution: 2, interactionStyle: "touch",
    group: "carriedOff",
    locations: ["goblin_market"],
    quirks: ["Asks no questions, gives no receipts", "Files the serial marks off everything", "Knows who stole what, and from whom"],
    appliedQuirk: "{name} scratches at the {form}, looking for marks to file off.",
    alluringQualities: { materials: ["Gold", "Silver", "Brass"], traits: ["Thieves' Mark", "Locked", "Guild Mark"], tags: ["Valuable", "Storage"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 2, text: 1, magical: 0, social: 1, spatial: 1, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Brass", "Silver"],
    lootTraits: ["Guild Mark"],
    partialLoot: ["a file worn smooth", "a ledger in goblin script", "a ring of other people's keys"],
  },
  {
    name: "Kobold Smuggler", type: "Rogue", discipline: 2, baseSuspicion: 2, constitution: 2, interactionStyle: "touch",
    group: "carriedOff",
    locations: ["goblin_market"],
    quirks: ["Carries twice its weight in contraband", "Knows every tunnel under the hill", "Jumps at loud noises"],
    appliedQuirk: "{name} tries to fit the {form} into a smuggling sack.",
    alluringQualities: { materials: ["Burlap", "Iron"], traits: ["Smoky", "Earthy", "Worn"], tags: ["Storage", "Transport"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 3, text: 0, magical: 0, social: 0, spatial: 2, environmental: 1, acoustic: 2, presence: 1 },
    lootMaterials: ["Burlap", "Goatskin"],
    lootTraits: ["Earthy"],
    partialLoot: ["a scaly tail-tip", "a sack of something rattling", "a tunnel map in charcoal"],
  },
  {
    name: "Bugbear Bouncer", type: "Warrior", discipline: 4, baseSuspicion: 3, constitution: 5, interactionStyle: "touch",
    group: "carriedOff",
    locations: ["goblin_market"],
    quirks: ["Throws out anyone who doesn't buy", "Leans on things until they break", "Hates being called a goblin"],
    appliedQuirk: "{name} leans their whole weight on the {form}. It holds, barely.",
    alluringQualities: { materials: ["Iron", "Boarhide"], traits: ["Iron-Banded", "Reinforced", "Bloodstained"], tags: ["Defensive", "Seating"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 3, text: 0, magical: 0, social: 1, spatial: 1, environmental: 1, acoustic: 1, presence: 2 },
    lootMaterials: ["Boarhide", "Iron"],
    lootTraits: ["Bloodstained"],
    partialLoot: ["a dented iron knuckle", "a tuft of coarse fur", "a broken cudgel"],
  },
  {
    name: "Redcap Pit-Boss", pluralName: "Redcap Pit-Bosses", type: "Fey", discipline: 4, baseSuspicion: 4, constitution: 3, interactionStyle: "sight",
    group: "carriedOff",
    locations: ["goblin_market"],
    quirks: ["Runs the fights in the Pit Ring", "Dips their cap in something red every night", "Bets on everything, even this"],
    appliedQuirk: "{name} taps the {form} with an iron boot: \"I'll give you two to one it bites.\"",
    alluringQualities: { materials: ["Iron", "Bonesteel"], traits: ["Bloodstained", "Shadowed Presence", "Pitted"], tags: ["Entertainment", "Defensive"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 2, social: 1, spatial: 1, environmental: 1, acoustic: 1, presence: 3 },
    lootMaterials: ["Iron", "Bonesteel"],
    lootTraits: ["Bloodstained"],
    partialLoot: ["a red-stained cap", "a betting slip", "an iron boot-buckle"],
  },
  // ── The Traveling Caravan: its four, who always climb back aboard (see Caravan.members) ──
  {
    name: "Caravan Master", type: "Commoner", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    quirks: ["Counts the crates twice, and the second count never matches", "Checks every load against the manifest", "Waits for no one, and says so"],
    appliedQuirk: "{name} checks the {form} against the manifest, frowning.",
    alluringQualities: { materials: ["Brass", "Oak"], traits: ["Guild Mark", "Iron-Banded", "Locked"], tags: ["Storage", "Transport", "Valuable"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 2, text: 2, magical: 0, social: 1, spatial: 1, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Brass", "Cowhide"],
    lootTraits: ["Guild Mark"],
    partialLoot: ["a page torn from the manifest", "a brass-capped whip handle", "a ring of wagon keys"],
  },
  {
    name: "Teamster", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 4, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    quirks: ["Talks to the mule more than to people", "Lashes down anything that might shift", "Can sleep sitting up on the driver's bench"],
    appliedQuirk: "{name} gives the {form} a shove to see if it shifts, then lashes it down tighter.",
    alluringQualities: { materials: ["Oak", "Iron"], traits: ["Rustic", "Reinforced", "Earthy"], tags: ["Transport", "Agricultural"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 3, text: 0, magical: 0, social: 0, spatial: 1, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Cowhide", "Horn"],
    lootTraits: ["Earthy"],
    partialLoot: ["a frayed length of harness", "a sweat-stained driving glove", "a horn cup on a thong"],
  },
  {
    name: "Caravan Guard", type: "Warrior", discipline: 4, baseSuspicion: 3, constitution: 4, interactionStyle: "sight",
    group: "commoners",
    locations: ["traveling_caravan"],
    quirks: ["Walks the length of the wagons every hour", "Sleeps with a hand on the sword", "Trusts nobody who isn't on the manifest"],
    appliedQuirk: "{name} raps the {form} with a sword pommel, listening.",
    alluringQualities: { materials: ["Steel", "Iron"], traits: ["Iron-Banded", "Reinforced", "Locked"], tags: ["Defensive", "Valuable"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 1, text: 0, magical: 0, social: 1, spatial: 2, environmental: 1, acoustic: 2, presence: 2 },
    lootMaterials: ["Steel", "Tanned Hide"],
    lootTraits: ["Etched"],
    partialLoot: ["a dented gorget", "a strip of mail", "a broken spear haft"],
  },
  {
    name: "Peddler", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    treasure: {
      ap: 4, description: "a pack of curios from every town on the road", noun: "pack",
      materials: ["Silk", "Stained Glass", "Brass"], traits: ["Inlaid", "Lacquered"],
    },
    quirks: ["Has something to sell everyone, including you", "Haggles with the other passengers for fun", "Keeps a pack of curios they won't let out of their sight"],
    appliedQuirk: "{name} sizes up the {form}: \"I could get a good price for that in Lonmouth.\"",
    alluringQualities: { materials: ["Brass", "Silk", "Stained Glass"], traits: ["Inlaid", "Lacquered", "Ornate"], tags: ["Valuable", "Decor"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 1, text: 1, magical: 0, social: 2, spatial: 0, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Silk", "Brass"],
    lootTraits: ["Lacquered"],
    partialLoot: ["a dangling string of tin bells", "a torn bolt of silk", "a bent ladle from the pack"],
  },
  // ── The Traveling Caravan: locals at its stops (see CaravanStop.locals); the ones who stay put are stationary ──
  {
    name: "Stablehand", type: "Commoner", discipline: 1, baseSuspicion: 1, constitution: 3, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    quirks: ["Smells of hay and isn't sorry", "Pats every animal it passes, and some things that aren't", "Wants to go with the caravan, just once"],
    appliedQuirk: "{name} pats the {form} absent-mindedly, like a horse.",
    alluringQualities: { materials: ["Oak", "Burlap"], traits: ["Rustic", "Earthy"], tags: ["Agricultural", "Transport"] },
    perceptionAffinity: { material: 0, structure: 1, weight: 1, text: 0, magical: 0, social: 0, spatial: 1, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Burlap", "Pine"],
    lootTraits: ["Earthy"],
    partialLoot: ["a straw-stuffed cap", "a horseshoe nail", "a curry comb"],
  },
  {
    name: "Tearful Sweetheart", type: "Commoner", discipline: 1, baseSuspicion: 1, constitution: 2, interactionStyle: "sight",
    group: "commoners",
    locations: ["traveling_caravan"],
    quirks: ["Waving goodbye to someone on the wagons", "Has written a letter and can't decide whether to hand it over", "Keeps a pressed flower in a locket"],
    appliedQuirk: "{name} leans on the {form} and sighs at the wagons.",
    alluringQualities: { materials: ["Linen", "Silver"], traits: ["Fragrant", "Inlaid"], tags: ["Decor", "Comfort"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 1, magical: 0, social: 3, spatial: 0, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Linen", "Silver"],
    lootTraits: ["Fragrant"],
    partialLoot: ["a damp handkerchief", "a sealed love letter", "a pressed flower"],
  },
  {
    name: "Well-Keeper", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 3, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    stationary: true,
    quirks: ["Never leaves the well", "Draws water for every passing traveler, for a coin", "Knows everybody's business in Hollowbrook"],
    appliedQuirk: "{name} sets a bucket down on the {form} without looking.",
    alluringQualities: { materials: ["Limestone", "Oak"], traits: ["Mossy", "Weathered"], tags: ["Rural", "Structural"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 2, spatial: 0, environmental: 2, acoustic: 1, presence: 0 },
    lootMaterials: ["Limestone", "Pine"],
    lootTraits: ["Mossy"],
    partialLoot: ["a dripping bucket rope", "a tin dipper", "a clay jug shard"],
  },
  {
    name: "Trading Post Clerk", type: "Commoner", discipline: 3, baseSuspicion: 2, constitution: 2, interactionStyle: "sight",
    group: "commoners",
    locations: ["traveling_caravan"],
    stationary: true,
    quirks: ["Never leaves the counter", "Writes down everything that comes in and goes out", "Has caught three caravans short this year"],
    appliedQuirk: "{name} peers at the {form} and makes a note in the ledger.",
    alluringQualities: { materials: ["Pine", "Brass"], traits: ["Guild Mark", "Locked"], tags: ["Storage", "Knowledge"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 3, magical: 0, social: 1, spatial: 1, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Linen", "Pine"],
    lootTraits: ["Tally Marks"],
    partialLoot: ["an ink-stained cuff", "a page of tallies", "a broken quill"],
  },
  {
    name: "Wandering Minstrel", type: "Bard", discipline: 2, baseSuspicion: 2, constitution: 2, interactionStyle: "sight",
    group: "commoners",
    locations: ["traveling_caravan"],
    quirks: ["Plays for supper at every camp on the road", "Makes up songs about the other travelers", "Never quite in tune"],
    appliedQuirk: "{name} props a foot on the {form} and starts up a song about it.",
    alluringQualities: { materials: ["Walnut", "Velvet"], traits: ["Carved", "Lacquered"], tags: ["Entertainment", "Social"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 1, magical: 0, social: 2, spatial: 0, environmental: 1, acoustic: 3, presence: 1 },
    lootMaterials: ["Walnut", "Velvet"],
    lootTraits: ["Fragrant"],
    partialLoot: ["a snapped lute string", "a feathered cap", "a page of half-written verses"],
  },
  {
    name: "Hitchhiker", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    quirks: ["Asks every wagon for a ride", "Carries everything they own in one sack", "Has been to Lonmouth before. Or says so"],
    appliedQuirk: "{name} sits on the {form} to rest their feet.",
    alluringQualities: { materials: ["Burlap", "Wool"], traits: ["Soft", "Worn"], tags: ["Transport", "Comfort"] },
    perceptionAffinity: { material: 0, structure: 1, weight: 1, text: 0, magical: 0, social: 1, spatial: 1, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Wool", "Burlap"],
    lootTraits: ["Wrinkled"],
    partialLoot: ["a patched travel sack", "a worn-through sock", "a walking stick"],
  },
  {
    name: "Camp Cook", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    stationary: true,
    quirks: ["Never leaves the fire", "Feeds anyone who sits down, whether they asked or not", "Tastes everything, including things that aren't food"],
    appliedQuirk: "{name} sets a hot pot on the {form} to cool.",
    alluringQualities: { materials: ["Iron", "Clear Glass"], traits: ["Smoky", "Warm to Touch"], tags: ["Dining", "Hospitality"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 1, text: 0, magical: 0, social: 1, spatial: 0, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Iron", "Cotton"],
    lootTraits: ["Smoky"],
    partialLoot: ["a greasy apron", "a wooden stirring spoon", "a pouch of salt"],
  },
  {
    name: "Creek Angler", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 2, interactionStyle: "sight",
    group: "commoners",
    locations: ["traveling_caravan"],
    stationary: true,
    quirks: ["Never leaves the creek", "Has been waiting all morning for one bite", "Talks to the fish, quietly"],
    appliedQuirk: "{name} rests a fishing rod against the {form}.",
    alluringQualities: { materials: ["Birch", "Wool"], traits: ["Mossy", "Earthy"], tags: ["Rural"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 0, magical: 0, social: 0, spatial: 1, environmental: 3, acoustic: 2, presence: 1 },
    lootMaterials: ["Birch", "Wool"],
    lootTraits: ["Mossy"],
    partialLoot: ["a tangle of fishing line", "a wet wool hat", "a hook stuck in a cork"],
  },
  {
    name: "Lamplighter", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 2, interactionStyle: "sight",
    group: "commoners",
    locations: ["traveling_caravan"],
    quirks: ["Lights the lamps whether it's dark or not", "Carries a long pole and swings it carelessly", "Knows every street in Millford by its lamps"],
    appliedQuirk: "{name} holds a lamp up to the {form} for a better look.",
    alluringQualities: { materials: ["Brass", "Clear Glass"], traits: ["Faint Glow", "Polished"], tags: ["Lighting"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 0, magical: 1, social: 0, spatial: 1, environmental: 2, acoustic: 0, presence: 1 },
    lootMaterials: ["Brass", "Clear Glass"],
    lootTraits: ["Smoky"],
    partialLoot: ["a blackened wick", "a cracked lamp glass", "a tin of lamp oil"],
  },
  {
    name: "Pickpocket", type: "Rogue", discipline: 3, baseSuspicion: 2, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    behavior: "elusive",
    quirks: ["Follows the purses, not the people", "Bumps into everyone, and apologizes", "Very interested in the caravan's strongboxes"],
    appliedQuirk: "{name} runs quick fingers over the {form}, feeling for a catch.",
    alluringQualities: { materials: ["Silver", "Gold"], traits: ["Locked", "Gilded", "Thieves' Mark"], tags: ["Valuable", "Storage"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 2, text: 0, magical: 0, social: 1, spatial: 1, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Goatskin", "Silver"],
    lootTraits: ["Thieves' Mark"],
    partialLoot: ["a purse that isn't theirs", "a cut purse-string", "a ring of picks"],
  },
  {
    name: "Stallkeeper", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "sight",
    group: "commoners",
    locations: ["traveling_caravan"],
    stationary: true,
    quirks: ["Never leaves the stall", "Shouts prices at everyone who walks by", "Knows exactly what everything on the market is worth"],
    appliedQuirk: "{name} eyes the {form}: \"What are you asking for that?\"",
    alluringQualities: { materials: ["Pine", "Burlap", "Cotton"], traits: ["Rustic", "Weathered"], tags: ["Storage", "Agricultural"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 1, text: 1, magical: 0, social: 2, spatial: 0, environmental: 0, acoustic: 1, presence: 0 },
    lootMaterials: ["Cotton", "Burlap"],
    lootTraits: ["Guild Mark"],
    partialLoot: ["a striped awning scrap", "a coin apron", "a cracked market scale"],
  },
  {
    name: "Blacksmith", type: "Warrior", discipline: 3, baseSuspicion: 2, constitution: 5, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    stationary: true,
    quirks: ["Never leaves the forge", "Can tell good iron by the ring of it", "Has opinions about every hinge in Millford"],
    appliedQuirk: "{name} taps the {form} with a hammer and listens to it ring.",
    alluringQualities: { materials: ["Iron", "Steel"], traits: ["Iron-Banded", "Reinforced", "Smoky"], tags: ["Structural", "Defensive"] },
    perceptionAffinity: { material: 3, structure: 2, weight: 2, text: 0, magical: 0, social: 0, spatial: 0, environmental: 1, acoustic: 2, presence: 0 },
    lootMaterials: ["Iron", "Steel"],
    lootTraits: ["Pitted"],
    partialLoot: ["a scorched leather apron", "a pair of tongs", "a half-finished horseshoe"],
  },
  {
    name: "River Pilgrim", type: "Cleric", discipline: 2, baseSuspicion: 2, constitution: 2, interactionStyle: "spell",
    group: "commoners",
    locations: ["traveling_caravan"],
    quirks: ["Blesses the river before every crossing", "Leaves an offering at every shrine on the road", "Is sure the ferry is holy. It isn't"],
    appliedQuirk: "{name} murmurs a blessing over the {form}.",
    alluringQualities: { materials: ["Linen", "Limestone"], traits: ["Sacred Symbol", "Faint Glow"], tags: ["Religious"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 1, magical: 2, social: 1, spatial: 0, environmental: 1, acoustic: 1, presence: 2 },
    lootMaterials: ["Linen", "Wool"],
    lootTraits: ["Ward Sign"],
    partialLoot: ["a river-washed prayer cord", "a wooden holy symbol", "a candle stub"],
  },
  {
    name: "Reed Cutter", type: "Commoner", discipline: 1, baseSuspicion: 1, constitution: 3, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    quirks: ["Wades the shallows with a sickle", "Weaves baskets while waiting for the ferry", "Smells of the river and doesn't mind"],
    appliedQuirk: "{name} wipes a muddy sickle clean on the {form}.",
    alluringQualities: { materials: ["Burlap", "Birch"], traits: ["Mossy", "Rustic"], tags: ["Rural", "Agricultural"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 0, magical: 0, social: 0, spatial: 1, environmental: 3, acoustic: 1, presence: 1 },
    lootMaterials: ["Burlap", "Birch"],
    lootTraits: ["Briny"],
    partialLoot: ["a half-woven reed basket", "a muddy sickle", "a bundle of cut reeds"],
  },
  {
    name: "Toll Keeper", type: "Commoner", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "sight",
    group: "commoners",
    locations: ["traveling_caravan"],
    stationary: true,
    quirks: ["Never leaves the toll house", "Charges by the wheel, and by the leg", "Counts every coin twice, and bites it once"],
    appliedQuirk: "{name} squints at the {form}: \"That'll be another penny for the crossing.\"",
    alluringQualities: { materials: ["Silver", "Oak"], traits: ["Locked", "Heraldic Crest"], tags: ["Authority", "Valuable"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 2, text: 2, magical: 0, social: 1, spatial: 1, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Silver", "Oak"],
    lootTraits: ["Heraldic Crest"],
    partialLoot: ["a toll ledger", "a coin purse", "a bitten penny"],
  },
  {
    name: "Ferryman", pluralName: "Ferrymen", type: "Commoner", discipline: 3, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "commoners",
    locations: ["traveling_caravan"],
    stationary: true,
    quirks: ["Never leaves the landing", "Has poled more wagons across than anyone alive", "Says the river takes one passenger in every hundred"],
    appliedQuirk: "{name} leans on the {form} and stares across the water.",
    alluringQualities: { materials: ["Oak", "Burlap"], traits: ["Weathered", "Mossy", "Pitted"], tags: ["Transport", "Coastal"] },
    perceptionAffinity: { material: 0, structure: 1, weight: 3, text: 0, magical: 0, social: 0, spatial: 2, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Oak", "Cowhide"],
    lootTraits: ["Pitted"],
    partialLoot: ["a cracked ferry pole", "a coil of wet rope", "a ferry token"],
  },

  // ── The Sinking Ship (rare location) ──
  {
    name: "Ship's Captain", type: "Nobility", discipline: 4, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "commoners", marker: "⚓",
    locations: ["sinking_ship"],
    behavior: "elusive",
    treasure: {
      ap: 8, description: "the ship's strongbox, still clutched to their chest",
      materials: ["Gold", "Silver", "Crystal"], traits: ["Heraldic Crest", "Guild Mark"],
    },
    quirks: ["Refuses to abandon ship without the strongbox", "Barks orders at anything that moves", "Knows every inch of this hull — and that one chest wasn't in the manifest"],
    appliedQuirk: "{name} squints at the {form}: \"That wasn't in my manifest.\"",
    alluringQualities: { materials: ["Brass", "Mahogany", "Gold"], traits: ["Locked", "Iron-Banded", "Polished", "Briny", "Guild Mark"], tags: ["Storage", "Valuable", "Authority"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 2, text: 1, magical: 0, social: 1, spatial: 2, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Brass", "Mahogany", "Gold"],
    lootTraits: ["Pitted"],
    partialLoot: ["a gold-braided epaulette", "a sodden logbook page", "the strongbox key on a chain"],
  },
  {
    name: "First Mate", type: "Warrior", discipline: 3, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "common",
    locations: ["sinking_ship"],
    quirks: ["Trying to drag the captain to the lifeboats", "Shoves anything loose overboard to lighten the ship", "Shouts headcounts that keep coming up short"],
    appliedQuirk: "{name} tries to heave the {form} overboard to lighten the ship.",
    alluringQualities: { materials: ["Oak", "Iron"], traits: ["Reinforced", "Weathered", "Briny"], tags: ["Structural", "Transport"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 2, text: 0, magical: 0, social: 1, spatial: 2, environmental: 1, acoustic: 1, presence: 0 },
    lootMaterials: ["Oak", "Cowhide"],
    lootTraits: ["Lacquered", "Briny"],
    partialLoot: ["a tarred rope end", "a strip of salt-stiff coat", "a bosun's whistle"],
  },
  {
    name: "Ship's Cook", type: "Commoner", discipline: 1, baseSuspicion: 1, constitution: 3, interactionStyle: "touch",
    group: "commoners",
    locations: ["sinking_ship"],
    quirks: ["Salvaging the good knives before anything else", "Swears at the water as if it can hear", "Grabs any sturdy container to bail with"],
    appliedQuirk: "{name} eyes the {form} as something to bail with.",
    alluringQualities: { materials: ["Pine", "Iron", "Brass"], traits: ["Worn", "Soft", "Smoky", "Ward Sign"], tags: ["Dining", "Storage"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 1, text: 0, magical: 0, social: 0, spatial: 0, environmental: 1, acoustic: 0, presence: 0 },
    lootMaterials: ["Iron", "Linen"],
    lootTraits: ["Pitted", "Smoky"],
    partialLoot: ["a greasy apron string", "a ladle", "a sack of soaked flour"],
  },
  {
    name: "Panicked Passenger", type: "Nobility", discipline: 1, baseSuspicion: 2, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    repelledBy: { traits: ["Briny"] },
    locations: ["sinking_ship"],
    quirks: ["Trying to save their luggage instead of themselves", "Opens every trunk looking for their own", "Screams at sudden movements"],
    appliedQuirk: "{name} rattles the {form}, hoping it's their luggage.",
    alluringQualities: { materials: ["Silk", "Velvet", "Silver"], traits: ["Upholstered", "Gilded", "Locked"], tags: ["Storage", "Valuable", "Comfort"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 0, magical: 0, social: 1, spatial: 0, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Silk", "Silver"],
    lootTraits: ["Gilded"],
    partialLoot: ["a sodden silk glove", "a luggage tag", "a pearl-handled hatpin"],
  },
  {
    name: "Deckhand", type: "Rogue", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "sight",
    group: "common",
    locations: ["sinking_ship"],
    quirks: ["Pocketing whatever the passengers leave behind", "Climbs rather than walks", "Eyes the captain's strongbox"],
    appliedQuirk: "{name} climbs over the {form} rather than walking around it.",
    alluringQualities: { materials: ["Brass", "Silver"], traits: ["Locked", "Inlaid", "Briny", "Thieves' Mark"], tags: ["Valuable", "Storage"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 0, spatial: 2, environmental: 1, acoustic: 1, presence: 0 },
    lootMaterials: ["Linen", "Brass"],
    lootTraits: ["Inlaid", "Briny"],
    partialLoot: ["a knotted bandana", "a stolen pocket watch", "a coil of rigging line"],
  },

  // ── Supernatural / Monster types ──
  {
    name: "Vampire Noble", type: "Undead", discipline: 5, baseSuspicion: 3, constitution: 4, interactionStyle: "sight",
    group: "supernatural",
    repelledBy: { traits: ["Sacred Symbol", "Faint Glow", "Radiant", "Ward Sign"] },
    locations: ["noble_estate", "haunted_inn", "cursed_chapel", "ruined_city", "abandoned_castle"],
    quirks: ["Drawn to bloodstained objects", "Cannot enter without invitation — waits at thresholds", "Hypersensitive to magical auras"],
    appliedQuirk: "{name} pauses at the threshold, waiting to be invited in.",
    alluringQualities: { materials: ["Gold", "Silver", "Silk", "Gravecloth", "Bloodoak"], traits: ["Bloodstained", "Tarnished", "Gilded", "Upholstered", "Cold to Touch", "Ornate"], tags: ["Valuable", "Comfort", "Religious"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 0, text: 1, magical: 3, social: 0, spatial: 1, environmental: 1, acoustic: 1, presence: 4 },
    lootMaterials: ["Gravecloth", "Silk", "Gold", "Bloodoak"],
    lootTraits: ["Bloodstained"],
    partialLoot: ["strip of vampire cloak", "a silver-inlaid ring shard", "scrap of ancient funeral silk", "splinter of bloodoak coffin wood"],
  },
  {
    name: "Minotaur Sellsword", type: "Warrior", discipline: 4, baseSuspicion: 1, constitution: 5, interactionStyle: "touch",
    group: "supernatural",
    repelledBy: { traits: ["Foul"] },
    quirks: ["Sniffs everything before trusting it", "Navigates by scent more than sight", "Attracted to sturdy, large furnishings"],
    appliedQuirk: "{name} snorts and sniffs the {form} before trusting it.",
    alluringQualities: { materials: ["Iron", "Steel", "Oak", "Horn"], traits: ["Reinforced", "Iron-Banded", "Worn", "Tally Marks"], tags: ["Structural", "Valuable"] },
    perceptionAffinity: { material: 2, structure: 3, weight: 3, text: 0, magical: 0, social: 0, spatial: 2, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Horn", "Iron", "Boarhide"],
    lootTraits: ["Bloodstained"],
    partialLoot: ["a broken horn shard", "strip of iron-studded leather", "scrap of rough ox-hide"],
  },
  {
    name: "Cursed Revenant", type: "Undead", discipline: 3, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "supernatural",
    repelledBy: { traits: ["Sacred Symbol", "Pristine", "Ward Sign"] },
    locations: ["manor", "haunted_inn", "cursed_chapel", "ruined_city", "abandoned_castle", "lonely_moor"],
    quirks: ["Fixated on objects from their past life", "Ignores most things unless they trigger recognition", "Slow but relentless — its body is intact, unlike a zombie"],
    appliedQuirk: "{name} stops before the {form}, as if it reminded them of something long ago.",
    alluringQualities: { materials: ["Oak", "Linen", "Iron"], traits: ["Bloodstained", "Worn", "Cracked", "Dusty", "Cold to Touch", "Foul"], tags: ["Comfort", "Structural"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 1, social: 0, spatial: 1, environmental: 0, acoustic: 0, presence: 2 },
    lootMaterials: ["Gravecloth", "Iron", "Linen", "Cowhide"],
    lootTraits: ["Bloodstained", "Pitted", "Foul"],
    partialLoot: ["strip of burial shroud", "a rusted iron clasp", "scrap of grave-dirt-stained wool", "torn leather boot from its past life"],
  },

  {
    name: "Wailing Banshee", type: "Undead", discipline: 4, baseSuspicion: 3, constitution: 2, interactionStyle: "sight",
    group: "supernatural",
    repelledBy: { traits: ["Pristine", "Radiant", "Ward Sign"] },
    locations: ["haunted_inn", "cursed_chapel", "ruined_city", "abandoned_castle", "lonely_moor"],
    behavior: "keenHearing",
    quirks: ["A gaunt, grave-pale crone — flesh and bone, whatever the stories say", "Turns toward every creak and footstep", "Keens softly when something nearby moves"],
    appliedQuirk: "{name} turns toward the {form} at the faintest creak, keening softly.",
    alluringQualities: { materials: ["Gravecloth", "Soulglass", "Silver"], traits: ["Tarnished", "Etched", "Whispering"], tags: ["Religious"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 0, magical: 2, social: 0, spatial: 1, environmental: 1, acoustic: 4, presence: 3 },
    lootMaterials: ["Gravecloth", "Soulglass"],
    lootTraits: ["Shadowed Presence"],
    partialLoot: ["a lock of grave-white hair", "strip of tattered burial veil", "a cracked, yellowed fingernail"],
  },
  {
    name: "Ghoul", type: "Undead", discipline: 2, baseSuspicion: 1, constitution: 4, interactionStyle: "touch",
    group: "supernatural",
    repelledBy: { traits: ["Sacred Symbol", "Faint Glow", "Radiant", "Warm to Touch", "Fresh", "Ward Sign"] },
    locations: ["manor", "haunted_inn", "cursed_chapel", "ruined_city", "abandoned_castle"],
    behavior: "carrionScent",
    quirks: ["Sniffs at cupboards and larders", "Gnaws on anything that smells of meat", "Follows the scent of a fresh kill"],
    appliedQuirk: "{name} sniffs at the {form}, hoping for meat.",
    alluringQualities: { materials: ["Bonesteel", "Cowhide"], traits: ["Pitted", "Cold to Touch", "Foul"], tags: ["Dining", "Storage"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 3, text: 0, magical: 0, social: 0, spatial: 1, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Bonesteel", "Cowhide"],
    lootTraits: ["Bloodstained", "Foul"],
    partialLoot: ["strip of grave-soiled rags", "a gnawed knucklebone", "a clump of matted hair"],
  },
  {
    name: "Fey Changeling", type: "Fey", discipline: 4, baseSuspicion: 4, constitution: 3, interactionStyle: "spell",
    minTier: "Standard",
    group: "supernatural",
    repelledBy: { materials: ["Iron", "Steel", "Blacksteel"], traits: ["Iron-Banded", "Smoky", "Ward Sign"] },
    locations: ["wizard_tower", "noble_estate", "hidden_grove", "crossroads"],
    behavior: "shapeSense",
    quirks: ["Its face never quite settles on one shape", "Feels the moment anything nearby changes its form", "Cannot resist pretty, delicate things"],
    appliedQuirk: "{name}'s face flickers through three shapes as it studies the {form}.",
    alluringQualities: { materials: ["Feywood", "Silk"], traits: ["Mossy", "Inlaid", "Faint Glow", "Fragrant"], tags: ["Decor", "Comfort"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 1, magical: 2, social: 3, spatial: 1, environmental: 1, acoustic: 1, presence: 3 },
    lootMaterials: ["Feywood", "Spellweave Silk", "Thimblewood"],
    lootTraits: ["Mossy", "Fragrant"],
    partialLoot: ["a lock of shifting, silver hair", "scrap of dew-damp silk", "a petal-shaped scale"],
    companion: {
      chance: 0.50,
      options: [
        {
          nameSuffix: "'s Pixie", type: "Familiar", ap: 2, discipline: 3, constitution: 1, interactionStyle: "spell",
          description: "A thumb-sized pixie that darts about its master's head, giggling at nothing.",
          perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 0, magical: 2, social: 1, spatial: 1, environmental: 1, acoustic: 1, presence: 2 },
          lootMaterials: ["Feywood"],
          lootTraits: ["Faint Glow"],
          partialLoot: ["a gossamer wing", "a pinch of glittering dust", "a thistledown cap"],
        },
        {
          nameSuffix: "'s Thorn Sprite", type: "Familiar", ap: 2, discipline: 3, constitution: 2, interactionStyle: "spell",
          description: "A prickly little sprite armored in bark, fiercely protective of its master.",
          perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 0, magical: 2, social: 0, spatial: 1, environmental: 2, acoustic: 0, presence: 2 },
          lootMaterials: ["Feywood"],
          lootTraits: ["Mossy"],
          partialLoot: ["a bramble-thorn spine", "a curl of bark armor", "a pinch of glittering dust"],
        },
      ],
    },
  },
  {
    name: "Gargoyle", type: "Construct", discipline: 3, baseSuspicion: 2, constitution: 6, interactionStyle: "sight",
    minTier: "Standard",
    group: "supernatural",
    locations: ["wizard_tower", "noble_estate", "cursed_chapel", "ruined_city", "abandoned_castle"],
    behavior: "stoneWatch",
    quirks: ["Never moves from its perch", "Memorizes where every object in sight sits", "Watches without blinking for hours"],
    appliedQuirk: "{name} fixes its unblinking stare on the {form}, memorizing exactly where it sits.",
    alluringQualities: { materials: ["Marble", "Granite", "Basalt"], traits: ["Etched", "Pitted", "Sacred Symbol", "Arched", "Cold to Touch"], tags: ["Structural", "Religious"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 0, magical: 1, social: 0, spatial: 4, environmental: 1, acoustic: 0, presence: 1 },
    lootMaterials: ["Basalt", "Runestone", "Marble"],
    lootTraits: ["Etched"],
    partialLoot: ["a chip of weathered stone", "a broken stone talon", "grit from a cracked wing"],
  },
  {
    name: "Werewolf", pluralName: "Werewolves", type: "Beast", discipline: 5, baseSuspicion: 2, constitution: 6, interactionStyle: "touch",
    minTier: "Greater",
    group: "supernatural",
    repelledBy: { materials: ["Silver"] },
    // On Spell or Sweet Street it only turns up as one of the street's real monsters
    locations: ["manor", "hidden_grove", "country_road", "ruined_mill", "lonely_moor", "spell_or_sweet_street"],
    behavior: "bloodScent",
    quirks: ["Follows the smell of blood through walls", "Paces restlessly between rooms", "Snarls at anything that smells wrong"],
    appliedQuirk: "{name} paces past the {form}, snarling at a smell it can't place.",
    alluringQualities: { materials: ["Direwolf Pelt", "Oak"], traits: ["Mossy", "Rough-Hewn", "Rustic", "Foul"], tags: ["Rural"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 2, text: 0, magical: 0, social: 0, spatial: 2, environmental: 4, acoustic: 2, presence: 2 },
    lootMaterials: ["Direwolf Pelt", "Boarhide"],
    lootTraits: ["Bloodstained"],
    partialLoot: ["a tuft of coarse gray fur", "a cracked claw", "strip of torn, half-shifted hide"],
  },

  // ── Giant-kin (Apex only, minMass gated) ──
  {
    name: "Half-Giant Mercenary", pluralName: "Half-Giant Mercenaries", type: "Warrior", discipline: 4, baseSuspicion: 1, constitution: 7, interactionStyle: "touch",
    group: "giantKin",
    minTier: "Apex", minMass: 28, wholeMealMass: 36,
    quirks: ["Shoves furniture to test sturdiness", "Sits on things without asking", "Drawn to large, sturdy objects"],
    appliedQuirk: "{name} shoves the {form} to see if it's sturdy.",
    alluringQualities: { materials: ["Titan Oak", "Giant Iron", "Beanstalk Leather"], traits: ["Reinforced", "Iron-Banded", "Heavy-Lidded", "Tally Marks"], tags: ["Structural", "Valuable"] },
    perceptionAffinity: { material: 2, structure: 4, weight: 4, text: 0, magical: 0, social: 0, spatial: 2, environmental: 1, acoustic: 2, presence: 0 },
    lootMaterials: ["Titan Oak", "Giant Iron", "Beanstalk Leather"],
    lootTraits: ["Bloodstained"],
    partialLoot: ["a massive belt buckle", "strip of giant-hide jerkin", "enormous boot sole"],
  },
  {
    name: "Giant-Blood Shaman", type: "Druid", discipline: 4, baseSuspicion: 3, constitution: 6, interactionStyle: "spell",
    group: "giantKin",
    repelledBy: { traits: ["Polished", "Lacquered", "Pristine"] },
    minTier: "Apex", minMass: 28, wholeMealMass: 36,
    quirks: ["Chants at suspicious objects", "Smells for earth-magic residue", "Distrustful of anything too neat or symmetrical"],
    appliedQuirk: "{name} chants at the {form}, frowning at how neat it looks.",
    alluringQualities: { materials: ["Beanstalk Timber", "Titan Oak", "Cloud Fleece"], traits: ["Mossy", "Weathered", "Rough-Hewn", "Rustic", "Earthy"], tags: ["Structural", "Rural"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 2, text: 0, magical: 3, social: 0, spatial: 2, environmental: 4, acoustic: 1, presence: 3 },
    lootMaterials: ["Beanstalk Timber", "Cloud Fleece", "Titan Oak"],
    lootTraits: ["Mossy", "Earthy"],
    partialLoot: ["a woven reed charm", "strip of bark-wrapped hide", "pouch of giant-fern spores"],
  },
  {
    name: "Cloud Giant Scout", type: "Warrior", discipline: 5, baseSuspicion: 2, constitution: 9, interactionStyle: "touch",
    group: "giantKin",
    repelledBy: { traits: ["Cracked", "Dusty"] },
    minTier: "Apex", minMass: 38, wholeMealMass: 43,
    locations: ["cloud_kingdom"],
    quirks: ["Everything is too small — they break things accidentally", "Listens at walls with ear to stone", "Attracted to gold and goose-feather items"],
    appliedQuirk: "{name} presses an ear to the wall beside the {form}.",
    alluringQualities: { materials: ["Sky Gold", "Golden Goose Down", "Lightning Marble"], traits: ["Gilded", "Polished", "Inlaid"], tags: ["Valuable", "Comfort", "Authority"] },
    perceptionAffinity: { material: 3, structure: 3, weight: 5, text: 0, magical: 1, social: 0, spatial: 3, environmental: 2, acoustic: 3, presence: 1 },
    lootMaterials: ["Sky Gold", "Golden Goose Down", "Lightning Marble"],
    lootTraits: ["Gilded"],
    partialLoot: ["a cloud-giant coin (enormous)", "tuft of golden goose down", "shard of Lightning Marble flagstone"],
  },
  {
    name: "Storm Giant Wanderer", type: "Warrior", discipline: 6, baseSuspicion: 2, constitution: 12, interactionStyle: "touch",
    group: "giantKin",
    minTier: "Apex", minMass: 38, wholeMealMass: 48,
    locations: ["cloud_kingdom"],
    quirks: ["Shakes the ground when walking", "Can sense electrical charge — mimic bio-electricity makes them cautious", "Attracted to enormous structural objects"],
    appliedQuirk: "{name}'s footsteps shake the room, and the {form} rattles.",
    alluringQualities: { materials: ["Stormforged Iron", "Cumulogranite", "Beanstalk Timber"], traits: ["Iron-Banded", "Rough-Hewn", "Carved"], tags: ["Structural", "Defensive"] },
    perceptionAffinity: { material: 3, structure: 5, weight: 5, text: 0, magical: 2, social: 0, spatial: 3, environmental: 3, acoustic: 4, presence: 2 },
    lootMaterials: ["Stormforged Iron", "Cumulogranite", "Beanstalk Timber"],
    lootTraits: ["Pitted"],
    partialLoot: ["a stormforged iron rivet", "shard of Cumulogranite block", "length of beanstalk rope"],
  },
  {
    name: "Giant Lord", type: "Nobility", discipline: 6, baseSuspicion: 3, constitution: 14, interactionStyle: "sight",
    group: "giantKin",
    repelledBy: { traits: ["Tarnished", "Cracked", "Dusty", "Rustic"] },
    minTier: "Apex", minMass: 38, wholeMealMass: 52,
    locations: ["cloud_kingdom"],
    quirks: ["Holds court from whatever seat is grandest", "Knows exactly where everything in its hall belongs", "Never hurries — the whole outpost moves around it"],
    appliedQuirk: "{name} looks the {form} over, plainly deciding whether it belongs in their hall.",
    alluringQualities: { materials: ["Sky Gold", "Lightning Marble", "Stormforged Iron"], traits: ["Gilded", "Ornate", "Heraldic Crest", "Inlaid"], tags: ["Authority", "Valuable", "Seating"] },
    perceptionAffinity: { material: 3, structure: 3, weight: 4, text: 2, magical: 2, social: 4, spatial: 4, environmental: 2, acoustic: 2, presence: 3 },
    lootMaterials: ["Sky Gold", "Stormforged Iron", "Lightning Marble"],
    lootTraits: ["Gilded", "Heraldic Crest"],
    partialLoot: ["a signet ring the size of a shield", "strip of storm-dyed royal mantle", "a chip of crown-gold"],
  },
  {
    name: "Cloud Forge Smith", type: "Artificer", discipline: 5, baseSuspicion: 2, constitution: 10, interactionStyle: "touch",
    group: "giantKin",
    repelledBy: { traits: ["Cracked", "Pitted"] },
    minTier: "Apex", minMass: 38, wholeMealMass: 45,
    locations: ["cloud_kingdom"],
    quirks: ["Raps on metal to hear how it rings", "Can't pass an iron fitting without checking the rivets", "Hums over the roar of the forge"],
    appliedQuirk: "{name} raps the {form}'s fittings to hear how they ring.",
    alluringQualities: { materials: ["Stormforged Iron", "Giant Iron", "Cumulogranite"], traits: ["Iron-Banded", "Reinforced", "Etched", "Guild Mark", "Maker's Mark"], tags: ["Structural", "Storage", "Defensive"] },
    perceptionAffinity: { material: 5, structure: 4, weight: 3, text: 1, magical: 2, social: 0, spatial: 1, environmental: 2, acoustic: 4, presence: 1 },
    lootMaterials: ["Stormforged Iron", "Giant Iron"],
    lootTraits: ["Etched", "Maker's Mark"],
    partialLoot: ["a scorched leather apron strap", "a hammer-head the size of an anvil", "a coil of lightning-tempered wire"],
  },
  {
    name: "Cloud Eagle Rider", type: "Ranger", discipline: 5, baseSuspicion: 3, constitution: 9, interactionStyle: "sight",
    group: "giantKin",
    repelledBy: { traits: ["Lacquered", "Gilded"] },
    minTier: "Apex", minMass: 38, wholeMealMass: 42,
    locations: ["cloud_kingdom"],
    quirks: ["Surveys every room from the highest perch available", "Whistles signals to its mount", "Notices anything that wasn't there on the last pass"],
    appliedQuirk: "{name} peers down at the {form} from a high perch: was that there on the last pass?",
    alluringQualities: { materials: ["Cloud Fleece", "Beanstalk Leather", "Titan Oak"], traits: ["Weathered", "Rustic"], tags: ["Transport", "Structural"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 2, text: 0, magical: 1, social: 0, spatial: 4, environmental: 3, acoustic: 2, presence: 2 },
    lootMaterials: ["Cloud Fleece", "Beanstalk Leather"],
    lootTraits: ["Soft"],
    partialLoot: ["a strip of saddle leather", "a long gray flight feather", "a wind-burned riding glove"],
    companion: {
      chance: 0.60,
      options: [
        {
          nameSuffix: "'s Roc", type: "AnimalCompanion", ap: 6, discipline: 4, constitution: 5,
          description: "A storm-gray roc broad enough to carry a giant, circling the outpost's high places.",
          group: "giantKin", wholeMealMass: 40,
          perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 0, spatial: 3, environmental: 2, acoustic: 2, presence: 1 },
          lootMaterials: ["Cloud Fleece"],
          partialLoot: ["a flight feather longer than a spear", "a hooked talon", "a tuft of storm-gray down"],
        },
      ],
    },
  },
  {
    name: "Giant's Goose-Keeper", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 5, interactionStyle: "sight",
    group: "giantKin",
    minTier: "Apex", minMass: 28, wholeMealMass: 36,
    quirks: ["Wanders after escaped geese", "Easily distracted by shiny objects", "Terrified of small spaces"],
    appliedQuirk: "{name} peers behind the {form}, looking for an escaped goose.",
    alluringQualities: { materials: ["Golden Goose Down", "Titan Oak", "Cloud Fleece"], traits: ["Soft", "Warm to Touch", "Gilded", "Earthy"], tags: ["Comfort", "Valuable"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 1, text: 0, magical: 0, social: 1, spatial: 0, environmental: 1, acoustic: 0, presence: 1 },
    lootMaterials: ["Golden Goose Down", "Cloud Fleece", "Titan Oak"],
    lootTraits: ["Soft"],
    partialLoot: ["a golden feather", "scrap of cloud-weave apron", "length of giant twine"],
    // Geese are famous alarm animals: Keen Hearing makes them honk at any nearby movement
    companion: {
      chance: 0.70,
      options: [
        {
          nameSuffix: "'s Giant Goose", type: "AnimalCompanion", ap: 6, discipline: 2, constitution: 4, weight: 2,
          description: "A goose the size of a draft horse, ill-tempered and very, very loud.", fearless: true,
          group: "giantKin", wholeMealMass: 32, behavior: "keenHearing",
          perceptionAffinity: { material: 0, structure: 0, weight: 1, text: 0, magical: 0, social: 0, spatial: 1, environmental: 1, acoustic: 2, presence: 1 },
          lootTraits: ["Soft"],
          partialLoot: ["a gray feather the size of a sword", "a tuft of giant down", "a flake of orange beak"],
        },
        {
          nameSuffix: "'s Golden Goose", type: "AnimalCompanion", ap: 8, discipline: 2, constitution: 4, weight: 1,
          description: "The prized goose itself, its feathers gleaming like coins. Guarded jealously, and just as loud.", fearless: true,
          group: "giantKin", wholeMealMass: 32, behavior: "keenHearing",
          perceptionAffinity: { material: 0, structure: 0, weight: 1, text: 0, magical: 0, social: 0, spatial: 1, environmental: 1, acoustic: 2, presence: 1 },
          lootMaterials: ["Golden Goose Down"],
          lootTraits: ["Soft", "Gilded"],
          partialLoot: ["a golden feather the size of a sword", "a tuft of gleaming down", "a gilded flake of beak"],
        },
      ],
    },
  },
  {
    name: "Giant Treasure Hoarder", type: "Nobility", discipline: 3, baseSuspicion: 2, constitution: 8, interactionStyle: "touch",
    group: "giantKin",
    repelledBy: { traits: ["Tarnished", "Cracked"] },
    minTier: "Apex", minMass: 35, wholeMealMass: 43,
    quirks: ["Appraises everything by picking it up and sniffing it", "Obsessed with gold and gemstone items", "Drops things carelessly — they are very large"],
    appliedQuirk: "{name} picks up the {form} and gives it a long, thoughtful sniff.",
    alluringQualities: { materials: ["Sky Gold", "Lightning Marble", "Soulglass"], traits: ["Gilded", "Inlaid", "Polished", "Warm to Touch", "Locked", "Maker's Mark"], tags: ["Valuable", "Storage", "Authority"] },
    perceptionAffinity: { material: 3, structure: 2, weight: 4, text: 0, magical: 1, social: 1, spatial: 1, environmental: 0, acoustic: 1, presence: 1 },
    lootMaterials: ["Sky Gold", "Lightning Marble", "Soulglass"],
    lootTraits: ["Gilded", "Inlaid"],
    partialLoot: ["a fragment of giant's golden ring", "shard of enormous gemstone", "scrap of giant velvet robe"],
  },
  {
    name: "Beanstalk Climber", type: "Rogue", discipline: 4, baseSuspicion: 3, constitution: 4, interactionStyle: "touch",
    group: "giantKin",
    minTier: "Apex", minMass: 30, wholeMealMass: 38,
    quirks: ["Has climbed the stalk before — checks everything for traps", "Moves silently for their size", "Paranoid about giant detection — checks ceilings constantly"],
    appliedQuirk: "{name} checks the {form} for traps, then glances nervously at the ceiling.",
    alluringQualities: { materials: ["Sky Gold", "Golden Goose Down", "Lightning Marble"], traits: ["Gilded", "Polished", "Locked", "Thieves' Mark"], tags: ["Valuable"] },
    perceptionAffinity: { material: 3, structure: 3, weight: 3, text: 1, magical: 1, social: 1, spatial: 3, environmental: 2, acoustic: 3, presence: 1 },
    lootMaterials: ["Beanstalk Leather", "Titan Oak", "Sky Gold"],
    lootTraits: [],
    partialLoot: ["a length of beanstalk vine", "scrap of beanstalk-leather pack", "a giant's golden coin fragment"],
  },

  // ── Spell or Sweet Street (seasonal, All Hallows' Eve): the costumes that aren't ──
  // On the street they only appear as its real monsters (see `realMonsters` on the location).
  // The Swamp Hag also haunts the Lonely Moor, where she turns up like anyone else.
  {
    name: "Skeleton", type: "Undead", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "supernatural",
    locations: ["spell_or_sweet_street"],
    quirks: ["Rattles when it walks, which everyone agrees is a great touch", "Never eats any of the sweets", "Its mask looks remarkably like a skull"],
    appliedQuirk: "{name} rattles up to the {form} and taps it with one long, bony finger.",
    alluringQualities: { materials: ["Limestone", "Horn"], traits: ["Dusty", "Cracked", "Musty"], tags: ["Storage", "Decor"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 1, text: 0, magical: 1, social: 0, spatial: 1, environmental: 0, acoustic: 2, presence: 1 },
    lootMaterials: ["Horn", "Limestone"],
    lootTraits: ["Musty"],
    partialLoot: ["a loose rib", "a finger bone", "a scrap of grave-dirt cloak"],
  },
  {
    name: "Mummy", pluralName: "Mummies", type: "Undead", discipline: 3, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    minTier: "Standard",
    group: "supernatural",
    repelledBy: { traits: ["Fresh"] },
    locations: ["spell_or_sweet_street"],
    quirks: ["Trails bandages that look centuries old", "Groans instead of saying \"spell or sweet\"", "Smells of resin and old tombs. Very committed."],
    appliedQuirk: "{name} shuffles up to the {form} and lays a wrapped hand on it, groaning softly.",
    alluringQualities: { materials: ["Gold", "Linen", "Limestone"], traits: ["Gilded", "Inlaid", "Musty"], tags: ["Valuable", "Religious"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 2, text: 1, magical: 1, social: 0, spatial: 0, environmental: 1, acoustic: 0, presence: 2 },
    lootMaterials: ["Linen", "Gold"],
    lootTraits: ["Wrinkled", "Musty"],
    partialLoot: ["a strip of ancient bandage", "a gold scarab amulet", "a handful of embalming resin"],
  },
  {
    name: "Swamp Hag", type: "Fey", discipline: 4, baseSuspicion: 4, constitution: 3, interactionStyle: "spell",
    minTier: "Standard",
    group: "supernatural",
    repelledBy: { traits: ["Polished", "Fragrant", "Ward Sign"] },
    locations: ["spell_or_sweet_street", "lonely_moor"],
    quirks: ["Her warts move when you aren't looking", "Asks everyone she meets for something other than coin", "The pond weed in her hair is still alive"],
    appliedQuirk: "{name} sniffs the {form} and cackles. \"Oh, I know what YOU are, dearie.\"",
    alluringQualities: { materials: ["Feywood", "Burlap", "Horn"], traits: ["Mossy", "Earthy", "Foul"], tags: ["Rural", "Storage"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 1, magical: 3, social: 1, spatial: 1, environmental: 2, acoustic: 0, presence: 2 },
    lootMaterials: ["Feywood", "Burlap"],
    lootTraits: ["Mossy", "Earthy"],
    partialLoot: ["a clump of living pond weed", "a crooked nail", "a pouch of something that wriggles"],
  },

  // ── The Founders' Fair (seasonal, Founders' Day) ──
  {
    name: "Town Crier", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "sight",
    group: "commoners",
    locations: ["founders_fair"],
    quirks: ["Announces every event twice, loudly", "Rings the bell at anything out of place", "Knows every stall and who set it up"],
    appliedQuirk: "{name} squints at the {form}, then rings the bell once. \"Whose is THIS?\"",
    alluringQualities: { materials: ["Brass", "Oak"], traits: ["Polished", "Heraldic Crest"], tags: ["Authority", "Social"] },
    perceptionAffinity: { material: 0, structure: 1, weight: 0, text: 1, magical: 0, social: 2, spatial: 2, environmental: 1, acoustic: 2, presence: 1 },
    lootMaterials: ["Brass", "Wool"],
    lootTraits: ["Heraldic Crest"],
    partialLoot: ["a brass handbell", "a tricorn hat", "a scroll of announcements"],
  },
  {
    name: "Fireworks Master", type: "Artificer", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "common",
    locations: ["founders_fair"],
    quirks: ["Missing two fingers and an eyebrow, and proud of both", "Always looking for the next crate of rockets", "Can't hear a thing after the first volley"],
    appliedQuirk: "{name} pries at the {form}'s lid, looking for rockets.",
    alluringQualities: { materials: ["Pine", "Burlap", "Iron"], traits: ["Smoky", "Reinforced", "Rustic", "Guild Mark"], tags: ["Storage", "Entertainment"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 2, text: 0, magical: 0, social: 0, spatial: 1, environmental: 2, acoustic: 0, presence: 0 },
    lootMaterials: ["Pine", "Burlap"],
    lootTraits: ["Smoky"],
    partialLoot: ["a singed glove", "a coil of fuse", "a slow match, still smouldering"],
  },
  {
    name: "Pie Judge", type: "Nobility", discipline: 2, baseSuspicion: 2, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["founders_fair"],
    quirks: ["Has eaten eleven pies and is still judging", "Prods anything that might have a crust", "Takes the rosettes very seriously"],
    appliedQuirk: "{name} prods the {form} with a fork, frowns, and makes a note.",
    alluringQualities: { materials: ["Silver", "Linen"], traits: ["Fragrant", "Ornate", "Gilded"], tags: ["Dining", "Hospitality"] },
    perceptionAffinity: { material: 2, structure: 0, weight: 1, text: 0, magical: 0, social: 1, spatial: 0, environmental: 1, acoustic: 0, presence: 0 },
    lootMaterials: ["Silver", "Linen"],
    lootTraits: ["Fragrant", "Gilded"],
    partialLoot: ["a blue rosette", "a crumb-covered napkin", "a silver pie fork"],
  },
  {
    name: "Founder's Heir", type: "Nobility", discipline: 2, baseSuspicion: 3, constitution: 2, interactionStyle: "sight",
    group: "commoners",
    locations: ["founders_fair"],
    quirks: ["Reminds everyone whose great-great-grandfather founded the town", "Inspects the decorations as if they paid for them (they did)", "Expects a front-row seat for the fireworks"],
    appliedQuirk: "{name} looks the {form} over. \"I don't recall approving this.\"",
    alluringQualities: { materials: ["Gold", "Velvet"], traits: ["Heraldic Crest", "Gilded", "Polished", "Fresh"], tags: ["Valuable", "Authority", "Decor"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 0, text: 1, magical: 0, social: 2, spatial: 1, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Gold", "Velvet"],
    lootTraits: ["Heraldic Crest", "Fresh"],
    partialLoot: ["a sash of office", "a gold cufflink", "a commemorative medal"],
  },

  // ── Stargazers' Hill (seasonal, Night of Falling Stars) ──
  {
    name: "Astronomer", type: "Wizard", discipline: 3, baseSuspicion: 3, constitution: 2, interactionStyle: "sight",
    group: "common",
    // Visiting faculty at the Old Academy, between showers of stars
    locations: ["stargazers_hill", "old_academy"],
    quirks: ["Logs every streak in a battered notebook", "Never takes their eyes off the sky for long", "Keeps muttering about the angle of descent"],
    appliedQuirk: "{name} glances at the {form}, then back at the sky, then back at the {form}. \"That wasn't on my chart.\"",
    alluringQualities: { materials: ["Brass", "Crystal", "Clear Glass"], traits: ["Etched", "Polished", "Runescript"], tags: ["Knowledge", "Lighting"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 2, magical: 1, social: 0, spatial: 2, environmental: 2, acoustic: 0, presence: 0 },
    lootMaterials: ["Brass", "Clear Glass"],
    lootTraits: ["Etched", "Runescript"],
    partialLoot: ["a page of star sightings", "a brass sextant arm", "an ink-blotted cuff"],
  },
  {
    name: "Meteorite Prospector", type: "Rogue", discipline: 3, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "common",
    locations: ["stargazers_hill"],
    quirks: ["Taps every rock with a little hammer, just in case", "Carries a sack for whatever falls", "Elbows anyone between them and a landing"],
    appliedQuirk: "{name} taps the {form} with a little hammer and listens. \"Hm. Not from the sky.\"",
    alluringQualities: { materials: ["Iron", "Obsidian", "Basalt"], traits: ["Pitted", "Rough-Hewn", "Faint Glow"], tags: ["Valuable", "Storage"] },
    perceptionAffinity: { material: 3, structure: 1, weight: 2, text: 0, magical: 0, social: 0, spatial: 1, environmental: 1, acoustic: 1, presence: 0 },
    lootMaterials: ["Iron", "Basalt"],
    lootTraits: ["Pitted"],
    partialLoot: ["a rock hammer", "a sack of ordinary stones", "a scorched glove"],
  },
  {
    name: "Lens-Grinder's Apprentice", type: "Artificer", discipline: 2, baseSuspicion: 2, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["stargazers_hill"],
    quirks: ["Polishes anything shiny on reflex", "Was told to mind the workshop and absolutely did not", "Squints through a lens at everything"],
    appliedQuirk: "{name} squints at the {form} through a lens, then gives it a quick polish.",
    alluringQualities: { materials: ["Clear Glass", "Crystal", "Brass"], traits: ["Smooth", "Lacquered", "Guild Mark"], tags: ["Lighting", "Knowledge"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 0, text: 0, magical: 0, social: 0, spatial: 1, environmental: 0, acoustic: 0, presence: 0 },
    lootMaterials: ["Clear Glass", "Crystal"],
    lootTraits: ["Lacquered"],
    partialLoot: ["a polishing cloth", "a cracked lens", "a leather apron strap"],
  },
  {
    name: "Lovestruck Wisher", type: "Commoner", discipline: 1, baseSuspicion: 1, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["stargazers_hill"],
    quirks: ["Makes a wish on every single streak", "Ties ribbons to anything near the stones", "Is absolutely sure this is the year"],
    appliedQuirk: "{name} ties a ribbon to the {form} and makes a wish on it.",
    alluringQualities: { materials: ["Silver", "Silk"], traits: ["Faint Glow", "Gilded", "Fragrant", "Ward Sign"], tags: ["Decor", "Social"] },
    perceptionAffinity: { material: 0, structure: 0, weight: 0, text: 0, magical: 1, social: 1, spatial: 0, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Silk", "Linen"],
    lootTraits: ["Fragrant"],
    partialLoot: ["a silk ribbon", "a folded wish", "a pressed flower"],
  },

  // ── Snowbound Lodge (seasonal, Midwinter) ──
  {
    name: "Lodgekeeper", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "commoners",
    locations: ["snowbound_lodge"],
    quirks: ["Rations the firewood and counts every log", "Knows exactly what furniture the lodge owns", "Keeps saying the pass will open tomorrow"],
    appliedQuirk: "{name} stops in front of the {form}, frowning. \"I don't remember buying that.\"",
    alluringQualities: { materials: ["Pine", "Wool", "Iron"], traits: ["Rustic", "Smoky", "Worn", "Ward Sign"], tags: ["Comfort", "Hospitality"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 1, spatial: 2, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Pine", "Wool"],
    lootTraits: ["Smoky"],
    partialLoot: ["a ring of lodge keys", "a knitted scarf end", "a tally stick for the woodpile"],
  },
  {
    name: "Gnome Courier", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 2, interactionStyle: "touch",
    group: "commoners",
    locations: ["snowbound_lodge"],
    quirks: ["Snowed in with a sack of Midwinter parcels and a schedule to keep", "Checks every package against a very long list", "Insists the sledge dogs will be back for them"],
    appliedQuirk: "{name} checks the {form} against the list. Twice.",
    alluringQualities: { materials: ["Burlap", "Linen", "Pine"], traits: ["Pristine", "Fragrant"], tags: ["Storage", "Transport", "Decor"] },
    repelledBy: { traits: ["Tally Marks"] },
    perceptionAffinity: { material: 1, structure: 0, weight: 2, text: 2, magical: 0, social: 0, spatial: 1, environmental: 0, acoustic: 0, presence: 0 },
    lootMaterials: ["Burlap", "Linen"],
    lootTraits: ["Fragrant"],
    partialLoot: ["a parcel tag", "a curl of red ribbon", "a pointed felt cap"],
  },
  {
    name: "Gnome Lamplighter", type: "Artificer", discipline: 3, baseSuspicion: 3, constitution: 2, interactionStyle: "sight",
    group: "commoners",
    locations: ["snowbound_lodge"],
    repelledBy: { traits: ["Shadowed Presence"] },
    quirks: ["Keeps every lamp in the lodge trimmed and burning", "Notices the moment a shadow falls the wrong way", "Hums to keep warm"],
    appliedQuirk: "{name} lifts a lamp to the {form} and studies the shadow it casts.",
    alluringQualities: { materials: ["Brass", "Clear Glass"], traits: ["Polished", "Faint Glow", "Guild Mark"], tags: ["Lighting", "Decor"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 0, magical: 1, social: 0, spatial: 2, environmental: 2, acoustic: 0, presence: 1 },
    lootMaterials: ["Brass", "Clear Glass"],
    lootTraits: ["Faint Glow"],
    partialLoot: ["a brass wick-trimmer", "a singed mitten", "a stub of lamp oil candle"],
  },
  {
    name: "Gnome Woodcarver", type: "Artificer", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "touch",
    group: "commoners",
    locations: ["snowbound_lodge"],
    quirks: ["Whittles little gifts by the fire", "Runs a thumb along the grain of everything wooden", "Can't resist critiquing other people's joinery"],
    appliedQuirk: "{name} runs a thumb along the {form}'s grain and tuts at the joinery.",
    alluringQualities: { materials: ["Birch", "Walnut", "Pine"], traits: ["Carved", "Etched", "Smooth", "Guild Mark", "Maker's Mark"], tags: ["Decor", "Entertainment"] },
    perceptionAffinity: { material: 3, structure: 2, weight: 0, text: 0, magical: 0, social: 0, spatial: 0, environmental: 0, acoustic: 1, presence: 0 },
    lootMaterials: ["Birch", "Walnut"],
    lootTraits: ["Etched", "Inlaid", "Maker's Mark"],
    partialLoot: ["a half-whittled reindeer", "a pocket knife", "a curl of birch shaving"],
  },

  // ── Port City of Lonmouth (Standard+; two places in each party are theirs) ──
  {
    name: "Fishwife", pluralName: "Fishwives", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "sight",
    group: "commoners", locations: ["lonmouth", "burning_gull"],
    repelledBy: { traits: ["Fragrant"] },
    quirks: ["Prices everything she lays eyes on", "Can smell a bad catch from across the market"],
    appliedQuirk: "{name} sizes up the {form} as if deciding what it would fetch at market.",
    alluringQualities: { materials: ["Oak", "Burlap", "Linen"], traits: ["Briny", "Smoky", "Worn"], tags: ["Storage", "Dining"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 2, text: 0, magical: 0, social: 2, spatial: 1, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Burlap", "Linen"],
    lootTraits: ["Briny"],
    partialLoot: ["a scaling knife", "a salt-stiff apron", "a basket of herring"],
  },
  {
    name: "Dockhand", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 4, interactionStyle: "touch",
    group: "commoners", locations: ["lonmouth", "burning_gull"],
    quirks: ["Lifts anything to see how heavy it is", "Whistles shanties at work"],
    appliedQuirk: "{name} grabs the {form} by a corner and tries to heave it onto a cart.",
    alluringQualities: { materials: ["Oak", "Iron", "Burlap"], traits: ["Reinforced", "Iron-Banded", "Briny"], tags: ["Storage", "Structural"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 4, text: 0, magical: 0, social: 1, spatial: 1, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Iron", "Burlap"],
    lootTraits: ["Pitted"],
    partialLoot: ["a cargo hook", "a coil of hemp rope", "a sweat-stained neckerchief"],
  },
  {
    // The Smuggler's opposite: drawn to the Guild Mark, put off by the Thieves' Mark
    name: "Harbormaster", type: "Nobility", discipline: 3, baseSuspicion: 3, constitution: 2, interactionStyle: "sight",
    group: "commoners", locations: ["lonmouth"],
    repelledBy: { traits: ["Thieves' Mark"] },
    quirks: ["Checks every crate against the manifest", "Never misses a docking fee"],
    appliedQuirk: "{name} squints at the {form}, then at a manifest, then back at the {form}.",
    alluringQualities: { materials: ["Brass", "Mahogany"], traits: ["Locked", "Polished", "Guild Mark"], tags: ["Storage", "Authority"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 3, magical: 0, social: 2, spatial: 2, environmental: 1, acoustic: 0, presence: 2 },
    lootMaterials: ["Brass", "Mahogany"],
    lootTraits: ["Guild Mark"],
    partialLoot: ["a brass spyglass", "a page of the harbor ledger", "a tricorn hat"],
  },
  {
    // The Harbormaster's opposite: drawn to the Thieves' Mark, put off by the Guild Mark
    name: "Smuggler", type: "Rogue", discipline: 3, baseSuspicion: 3, constitution: 3, interactionStyle: "touch",
    group: "common", locations: ["lonmouth", "burning_gull"],
    repelledBy: { traits: ["Guild Mark"] },
    quirks: ["Knocks on things to find the hollow ones", "Keeps one eye on the harbormaster"],
    appliedQuirk: "{name} raps on the {form}, listening for a false bottom.",
    alluringQualities: { materials: ["Oak", "Tanned Hide"], traits: ["Thieves' Mark", "Locked", "Briny"], tags: ["Storage", "Valuable"] },
    perceptionAffinity: { material: 2, structure: 3, weight: 2, text: 0, magical: 0, social: 1, spatial: 2, environmental: 1, acoustic: 2, presence: 2 },
    lootMaterials: ["Tanned Hide", "Smoked Glass"],
    lootTraits: ["Thieves' Mark"],
    partialLoot: ["a false-bottomed flask", "a length of tarred rope", "a note in a smuggler's cipher"],
  },
  {
    name: "Sailor on Shore Leave", pluralName: "Sailors on Shore Leave", type: "Warrior", discipline: 2, baseSuspicion: 2, constitution: 4, interactionStyle: "touch",
    group: "common", locations: ["lonmouth", "burning_gull"],
    repelledBy: { traits: ["Fresh"] },
    quirks: ["Can't walk straight on dry land", "Sings louder after every tavern"],
    appliedQuirk: "{name} stumbles into the {form} and apologizes to it.",
    alluringQualities: { materials: ["Oak", "Linen", "Brass"], traits: ["Briny", "Tally Marks", "Smoky"], tags: ["Dining", "Entertainment"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 2, spatial: 1, environmental: 2, acoustic: 2, presence: 1 },
    lootMaterials: ["Linen", "Brass"],
    lootTraits: ["Tally Marks"],
    partialLoot: ["a knot of old rigging", "a sailor's earring", "a battered tin cup"],
  },

  // ── The Burning Gull (the Salted Gull on fire; with the four Lonmouth regulars above) ──
  {
    name: "Landlord of the Gull", pluralName: "Landlords of the Gull", type: "Commoner", discipline: 3, baseSuspicion: 2, constitution: 4, interactionStyle: "sight",
    group: "commoners", locations: ["burning_gull"],
    repelledBy: { traits: ["Foul"] },
    quirks: ["Counts the takings twice a night", "Knows every stick of furniture in the place"],
    appliedQuirk: "{name} squints at the {form}, trying to remember buying it.",
    alluringQualities: { materials: ["Oak", "Brass", "Iron"], traits: ["Locked", "Iron-Banded", "Smoky"], tags: ["Valuable", "Storage"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 1, text: 1, magical: 0, social: 2, spatial: 3, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Brass", "Oak"],
    lootTraits: ["Tally Marks"],
    partialLoot: ["a ring of cellar keys", "a scorched apron", "the night's tally, half burned"],
  },
  {
    name: "Barmaid", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 3, interactionStyle: "sight",
    group: "commoners", locations: ["burning_gull"],
    repelledBy: { traits: ["Dusty"] },
    quirks: ["Carries six tankards without spilling one", "Has heard every sailor's story twice"],
    appliedQuirk: "{name} wipes a smear of soot off the {form} out of pure habit.",
    alluringQualities: { materials: ["Pine", "Brass", "Linen"], traits: ["Polished", "Smooth", "Fresh"], tags: ["Dining", "Entertainment"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 3, spatial: 2, environmental: 1, acoustic: 2, presence: 2 },
    lootMaterials: ["Linen", "Pine"],
    lootTraits: ["Fresh"],
    partialLoot: ["a damp bar cloth", "a fistful of tips", "a singed hair ribbon"],
  },
  {
    name: "Tavern Cook", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 4, interactionStyle: "touch",
    group: "commoners", locations: ["burning_gull"],
    repelledBy: { traits: ["Musty"] },
    quirks: ["Blames the fire on the new kitchen boy", "Won't leave without the good pan"],
    appliedQuirk: "{name} raps the {form} with a ladle, as if testing a loaf.",
    alluringQualities: { materials: ["Iron", "Oak", "Cowhide"], traits: ["Smoky", "Fragrant", "Worn"], tags: ["Dining", "Storage"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 2, text: 0, magical: 0, social: 1, spatial: 1, environmental: 3, acoustic: 1, presence: 1 },
    lootMaterials: ["Iron", "Cowhide"],
    lootTraits: ["Smoky"],
    partialLoot: ["a blackened ladle", "a string of onions", "a burned oven mitt"],
  },
  // The Gull's rescuers: in from the street while it burns (never there at the start)
  {
    name: "Night Watchman", type: "Warrior", discipline: 3, baseSuspicion: 2, constitution: 4, interactionStyle: "sight",
    group: "common", locations: ["burning_gull"], rescuer: true, pluralName: "Night Watchmen",
    repelledBy: { traits: ["Thieves' Mark"] },
    quirks: ["Blows his whistle at the fire, as if it might stop", "Takes names, even now"],
    appliedQuirk: "{name} holds up a lantern to the {form}, squinting through the smoke.",
    alluringQualities: { materials: ["Iron", "Brass", "Oak"], traits: ["Heraldic Crest", "Reinforced", "Locked"], tags: ["Valuable", "Structural"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 1, text: 1, magical: 0, social: 2, spatial: 2, environmental: 2, acoustic: 2, presence: 2 },
    lootMaterials: ["Brass", "Iron"],
    lootTraits: ["Heraldic Crest"],
    partialLoot: ["a watchman's whistle", "a dented lantern", "a smoke-blackened badge"],
  },
  {
    name: "Neighbor with a Bucket", type: "Commoner", discipline: 2, baseSuspicion: 1, constitution: 3, interactionStyle: "touch",
    group: "commoners", locations: ["burning_gull"], rescuer: true, pluralName: "Neighbors with Buckets",
    repelledBy: { traits: ["Foul"] },
    quirks: ["Came out in a nightshirt", "Has been saying the Gull would burn for years"],
    appliedQuirk: "{name} sloshes half a bucket over the {form}, just in case.",
    alluringQualities: { materials: ["Pine", "Wool", "Iron"], traits: ["Worn", "Rustic", "Smoky"], tags: ["Dining", "Storage"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 2, text: 0, magical: 0, social: 2, spatial: 1, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Wool", "Pine"],
    lootTraits: ["Smoky"],
    partialLoot: ["a dripping bucket", "a soggy nightcap", "a wet sack"],
  },
  {
    name: "Harbor Fire Warden", type: "Commoner", discipline: 3, baseSuspicion: 2, constitution: 5, interactionStyle: "touch",
    group: "commoners", locations: ["burning_gull"], rescuer: true,
    repelledBy: { traits: ["Fragrant"] },
    quirks: ["Has pulled sailors out of burning ships", "Counts heads, every time"],
    appliedQuirk: "{name} slaps the {form} with a wet sack, checking it isn't smouldering.",
    alluringQualities: { materials: ["Cowhide", "Iron", "Burlap"], traits: ["Iron-Banded", "Briny", "Smoky"], tags: ["Storage", "Coastal"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 2, text: 0, magical: 0, social: 1, spatial: 2, environmental: 3, acoustic: 1, presence: 1 },
    lootMaterials: ["Cowhide", "Burlap"],
    lootTraits: ["Briny"],
    partialLoot: ["a fire hook", "a scorched leather hood", "a coil of wet rope"],
  },

  // ── The plague: its doctors come wherever it is (see PLAGUE in ./events) ──
  {
    // Their beaked masks are stuffed with herbs: no scent reaches them, so none is listed here
    name: "Plague Doctor", type: "Artificer", discipline: 5, baseSuspicion: 3, constitution: 3, interactionStyle: "sight",
    group: "common", plagueDoctor: true,
    quirks: ["Breathes through a beak stuffed with lavender and cloves", "Prods everything with a long cane before touching it", "Writes down every cough"],
    appliedQuirk: "{name} prods the {form} with a long cane, and makes a note.",
    alluringQualities: { materials: ["Clear Glass", "Smoked Glass", "Goatskin"], traits: ["Guild Mark", "Pristine"], tags: ["Knowledge", "Storage"] },
    perceptionAffinity: { material: 2, structure: 1, weight: 1, text: 2, magical: 0, social: 1, spatial: 1, environmental: 2, acoustic: 1, presence: 3 },
    lootMaterials: ["Goatskin", "Clear Glass"],
    lootTraits: ["Fragrant"],
    partialLoot: ["a beak stuffed with lavender", "a waxed glove", "a cane for prodding the sick"],
  },

  // ── The Old Academy (Greater+; everyone else there is a magic user) ──
  {
    // Not a magic user, however hard they tried: a Commoner, so eating them doesn't count toward the Tear
    name: "Academy Dropout", type: "Commoner", discipline: 2, baseSuspicion: 2, constitution: 2, interactionStyle: "sight",
    group: "commoners", locations: ["old_academy"],
    repelledBy: { traits: ["Faint Glow"] },
    quirks: ["Still wears the robes, three sizes too big", "Mutters half-remembered incantations that never, ever work", "Insists they were 'this close' to passing"],
    appliedQuirk: "{name} waves a hand at the {form} and mutters a spell. Nothing happens. Again.",
    alluringQualities: { materials: ["Linen", "Brass"], traits: ["Arcane Sigil", "Runescript", "Worn"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 2, magical: 0, social: 2, spatial: 1, environmental: 1, acoustic: 1, presence: 1 },
    lootMaterials: ["Linen"],
    lootTraits: ["Runescript"],
    partialLoot: ["a dog-eared spellbook full of crossed-out notes", "a wand that has never once worked", "a failed exam scroll, marked in red"],
  },

  // ── The Hollow Court (Sovereign's hunting ground): the crusade come to end the Mimic King ──
  // They arrive in waves (the location's siege); the Siege Champion leads the last one, and the
  // Moat Serpents are in the moats from the start (neither comes in the ordinary party draw)
  {
    name: "Crusader Knight", type: "Paladin", discipline: 5, baseSuspicion: 3, constitution: 4, interactionStyle: "touch",
    group: "beyondApex", locations: ["hollow_court"],
    repelledBy: { traits: ["Thieves' Mark", "Shadowed Presence"] },
    quirks: ["Prays before every door", "Strikes anything that looks at them wrong"],
    appliedQuirk: "{name} raps the {form} with a mailed fist. \"In the name of the light, show yourself.\"",
    alluringQualities: { materials: ["Steel", "Silver"], traits: ["Sacred Symbol", "Heraldic Crest", "Polished"], tags: ["Religious", "Defensive"] },
    perceptionAffinity: { material: 2, structure: 3, weight: 2, text: 1, magical: 2, social: 1, spatial: 2, environmental: 1, acoustic: 2, presence: 3 },
    lootMaterials: ["Steel", "Silver"],
    lootTraits: ["Sacred Symbol"],
    partialLoot: ["a dented pauldron", "a strip of tabard", "a prayer card"],
  },
  {
    name: "Dragon-Slayer", type: "Warrior", discipline: 5, baseSuspicion: 3, constitution: 5, interactionStyle: "touch",
    group: "beyondApex", locations: ["hollow_court"],
    quirks: ["Has killed bigger things than you, they say", "Counts the notches on their blade aloud"],
    appliedQuirk: "{name} sizes up the {form}. \"I've killed bigger.\"",
    alluringQualities: { materials: ["Steel", "Dragonhide"], traits: ["Tally Marks", "Bloodstained", "Reinforced"], tags: ["Defensive", "Valuable"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 3, text: 0, magical: 1, social: 1, spatial: 2, environmental: 2, acoustic: 2, presence: 3 },
    lootMaterials: ["Steel", "Dragonhide"],
    lootTraits: ["Tally Marks"],
    partialLoot: ["a scorched scale", "a notched greatsword hilt", "a trophy tooth"],
  },
  {
    name: "Crusade Archmage", type: "Wizard", discipline: 6, baseSuspicion: 4, constitution: 2, interactionStyle: "spell",
    group: "beyondApex", locations: ["hollow_court"],
    repelledBy: { traits: ["Polished"] },
    quirks: ["Reads the air for enchantments", "Floats an inch above the floor, to be safe"],
    appliedQuirk: "{name} passes a glowing hand over the {form}, slowly.",
    alluringQualities: { materials: ["Runestone", "Spellweave Silk"], traits: ["Runescript", "Arcane Sigil", "Faint Glow"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 0, text: 3, magical: 5, social: 1, spatial: 2, environmental: 1, acoustic: 1, presence: 4 },
    lootMaterials: ["Runestone", "Spellweave Silk"],
    lootTraits: ["Arcane Sigil"],
    partialLoot: ["a crackling focus crystal", "a page of war-wards", "a singed sleeve"],
  },
  {
    // Every artificer notices a Guild Mark
    name: "Royal Sapper", type: "Artificer", discipline: 4, baseSuspicion: 3, constitution: 3, interactionStyle: "touch",
    group: "beyondApex", locations: ["hollow_court"],
    quirks: ["Taps walls, listening for the hollow places", "Always knows where the floor is weakest"],
    appliedQuirk: "{name} taps the {form} with a little hammer, listening.",
    alluringQualities: { materials: ["Iron", "Oak"], traits: ["Reinforced", "Iron-Banded", "Guild Mark"], tags: ["Structural"] },
    perceptionAffinity: { material: 3, structure: 4, weight: 3, text: 0, magical: 0, social: 0, spatial: 3, environmental: 1, acoustic: 3, presence: 1 },
    lootMaterials: ["Iron", "Oak"],
    lootTraits: ["Guild Mark"],
    partialLoot: ["a sapper's hammer", "a coil of fuse", "a map of the walls"],
  },
  {
    name: "Mimic-Slayer", type: "Hunter", discipline: 5, baseSuspicion: 5, constitution: 4, interactionStyle: "touch",
    group: "beyondApex", locations: ["hollow_court"],
    repelledBy: { traits: ["Locked", "Heavy-Lidded"] },
    quirks: ["Chosen for this, and proud of it", "Opens every lid with a long pole first"],
    appliedQuirk: "{name} prods the {form} with a long pole, then waits.",
    alluringQualities: { materials: ["Blacksteel"], traits: ["Tally Marks"], tags: ["Valuable"] },
    perceptionAffinity: { material: 3, structure: 3, weight: 3, text: 1, magical: 2, social: 0, spatial: 3, environmental: 2, acoustic: 2, presence: 4 },
    lootMaterials: ["Blacksteel"],
    lootTraits: ["Tally Marks"],
    partialLoot: ["a long iron pole", "a ledger of mimics slain", "a vial of mimic acid"],
  },
  {
    // The easy meal: carries the banner, and announces everything
    name: "Herald", type: "Bard", discipline: 3, baseSuspicion: 2, constitution: 2, interactionStyle: "sight",
    group: "beyondApex", locations: ["hollow_court"],
    quirks: ["Announces every room they enter", "Never lets go of the banner"],
    appliedQuirk: "{name} announces the {form} to nobody in particular.",
    alluringQualities: { materials: ["Silk", "Velvet"], traits: ["Heraldic Crest", "Gilded", "Ornate"], tags: ["Authority", "Decor"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 2, magical: 0, social: 3, spatial: 1, environmental: 1, acoustic: 2, presence: 1 },
    lootMaterials: ["Silk", "Velvet"],
    lootTraits: ["Heraldic Crest"],
    partialLoot: ["a torn banner", "a brass horn", "a scroll of proclamations"],
  },
  {
    // In the moats from the start (the Hollow Court's lurkers), and never leaves them
    name: "Moat Serpent", type: "Beast", discipline: 4, baseSuspicion: 2, constitution: 6, interactionStyle: "touch",
    group: "beyondApex", locations: ["hollow_court"],
    stationary: true,
    quirks: ["Never leaves the water", "Batters at the walls when it's bored"],
    appliedQuirk: "{name} coils past the {form}, slow and curious.",
    alluringQualities: { materials: ["Granite", "Iron"], traits: ["Briny", "Mossy", "Pitted"], tags: ["Defensive"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 3, text: 0, magical: 0, social: 0, spatial: 2, environmental: 3, acoustic: 2, presence: 3 },
    lootMaterials: ["Granite"],
    lootTraits: ["Briny"],
    partialLoot: ["a moat-green scale", "a tooth like a dagger", "a mouthful of weed"],
  },
  {
    // Leads the siege's last wave. Seven dice, can't be lured, and rallies the crusade on a miss
    name: "The Siege Champion", type: "Paladin", discipline: 7, baseSuspicion: 4, constitution: 6, interactionStyle: "touch",
    group: "beyondApex", marker: "⚔️", locations: ["hollow_court"],
    behavior: "unshakeable",
    repelledBy: { traits: ["Thieves' Mark", "Shadowed Presence"] },
    quirks: ["Will not be distracted", "Walks straight for the Throne Hall"],
    appliedQuirk: "{name} glances at the {form} and keeps walking, eyes on the throne.",
    alluringQualities: { materials: ["Mithril", "Gold"], traits: ["Heraldic Crest", "Sacred Symbol"], tags: ["Authority"] },
    perceptionAffinity: { material: 3, structure: 3, weight: 3, text: 1, magical: 3, social: 2, spatial: 3, environmental: 2, acoustic: 3, presence: 4 },
    lootMaterials: ["Mithril", "Gold"],
    lootTraits: ["Heraldic Crest"],
    partialLoot: ["a gilded gauntlet", "a champion's sash", "a chip of a legendary blade"],
  },

  // ── The Long After (Eternal's hunting ground): the Hollow Court, lost to time ──
  // They all prize what's old (Worn, Weathered, Dusty, Mossy) and distrust anything new-looking
  // (Pristine, Polished): in a ruin, age is the best disguise
  {
    name: "Archaeologist", type: "Artificer", discipline: 5, baseSuspicion: 3, constitution: 2, interactionStyle: "sight",
    group: "beyondApex", locations: ["the_long_after"],
    repelledBy: { traits: ["Pristine", "Polished"] },
    quirks: ["Brushes the dust off everything with a tiny brush", "Measures, sketches, then measures again"],
    appliedQuirk: "{name} kneels by the {form} with a soft brush, sweeping away four thousand years of dust.",
    // An ancient guild's seal is a find (like every artificer, they notice a Guild Mark)
    alluringQualities: { materials: ["Granite", "Marble", "Limestone"], traits: ["Carved", "Etched", "Weathered", "Dusty", "Guild Mark"], tags: ["Knowledge", "Decor"] },
    perceptionAffinity: { material: 3, structure: 4, weight: 1, text: 3, magical: 1, social: 1, spatial: 2, environmental: 2, acoustic: 1, presence: 2 },
    lootMaterials: ["Granite", "Marble"],
    lootTraits: ["Etched"],
    partialLoot: ["a soft-bristled brush", "a page of careful sketches", "a wide-brimmed hat"],
  },
  {
    name: "Relic-Digger", type: "Commoner", discipline: 3, baseSuspicion: 1, constitution: 3, interactionStyle: "touch",
    group: "beyondApex", locations: ["the_long_after"],
    repelledBy: { traits: ["Polished"] },
    quirks: ["Digs first and asks questions never", "Whistles while shovelling"],
    appliedQuirk: "{name} leans on a shovel beside the {form} and wipes their brow.",
    alluringQualities: { materials: ["Iron", "Burlap"], traits: ["Worn", "Dusty", "Earthy"], tags: ["Storage"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 3, text: 0, magical: 0, social: 1, spatial: 1, environmental: 2, acoustic: 1, presence: 1 },
    lootMaterials: ["Burlap"],
    lootTraits: ["Earthy"],
    partialLoot: ["a dented shovel", "a sack of potsherds", "a mud-caked boot"],
  },
  {
    name: "Scavenger", type: "Rogue", discipline: 4, baseSuspicion: 3, constitution: 3, interactionStyle: "touch",
    group: "beyondApex", locations: ["the_long_after"],
    repelledBy: { traits: ["Pristine"] },
    quirks: ["Pockets anything small enough to pocket", "Always one room ahead of the dig"],
    appliedQuirk: "{name} tries the {form}'s lid, quietly, while nobody is looking.",
    alluringQualities: { materials: ["Gold", "Silver"], traits: ["Thieves' Mark", "Locked", "Tarnished", "Dusty"], tags: ["Valuable"] },
    perceptionAffinity: { material: 2, structure: 3, weight: 2, text: 0, magical: 0, social: 1, spatial: 3, environmental: 1, acoustic: 2, presence: 2 },
    lootMaterials: ["Silver"],
    lootTraits: ["Thieves' Mark"],
    partialLoot: ["a pocketful of old coins", "a crowbar", "a sack with a hole in it"],
  },
  {
    name: "Lorekeeper", type: "Bard", discipline: 4, baseSuspicion: 2, constitution: 2, interactionStyle: "sight",
    group: "beyondApex", locations: ["the_long_after"],
    repelledBy: { traits: ["Polished"] },
    quirks: ["Collects the old stories", "Believes every legend except the one about chests with teeth"],
    appliedQuirk: "{name} reads the old carvings around the {form} aloud, and laughs at the part about the Mimic King.",
    alluringQualities: { materials: ["Runestone", "Linen"], traits: ["Runescript", "Sacred Symbol", "Weathered", "Mossy"], tags: ["Knowledge", "Religious"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 0, text: 4, magical: 2, social: 2, spatial: 1, environmental: 1, acoustic: 1, presence: 2 },
    lootMaterials: ["Linen"],
    lootTraits: ["Runescript"],
    partialLoot: ["a book of old stories", "a rubbing of a carved wall", "a pencil worn to a stub"],
  },
  {
    name: "Tomb Automaton", type: "Construct", discipline: 6, baseSuspicion: 4, constitution: 5, interactionStyle: "touch",
    group: "beyondApex", locations: ["the_long_after"],
    repelledBy: { traits: ["Pristine", "Polished"] },
    quirks: ["Built to open tombs, and patient about it", "Counts everything it can see, out loud, in a whisper"],
    appliedQuirk: "{name} clicks to a stop before the {form} and tests the seam with a brass finger.",
    alluringQualities: { materials: ["Gold", "Brass"], traits: ["Locked", "Iron-Banded", "Dusty"], tags: ["Valuable", "Storage"] },
    perceptionAffinity: { material: 3, structure: 4, weight: 4, text: 1, magical: 2, social: 0, spatial: 2, environmental: 1, acoustic: 2, presence: 0 },
    lootMaterials: ["Brass", "Iron"],
    lootTraits: ["Pitted"],
    partialLoot: ["a brass finger joint", "a coil of fine wire", "a cracked lens eye"],
  },
  {
    name: "Jungle Guide", type: "Ranger", discipline: 5, baseSuspicion: 3, constitution: 3, interactionStyle: "sight",
    group: "beyondApex", locations: ["the_long_after"],
    repelledBy: { traits: ["Pristine", "Fragrant"] },
    quirks: ["Knows every vine by name", "Hears the jungle change before anyone else does"],
    appliedQuirk: "{name} hacks a vine away from the {form}, then frowns at it, as if it had moved.",
    alluringQualities: { materials: ["Birch", "Horn"], traits: ["Mossy", "Earthy", "Weathered"], tags: ["Rural"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 1, text: 0, magical: 1, social: 1, spatial: 4, environmental: 4, acoustic: 3, presence: 3 },
    lootMaterials: ["Horn"],
    lootTraits: ["Mossy"],
    partialLoot: ["a notched machete", "a coil of jungle rope", "a sweat-stained bandana"],
    companion: {
      chance: 0.4,
      options: [
        { nameSuffix: "'s Capuchin", type: "AnimalCompanion", ap: 2, discipline: 3, constitution: 2, description: "A clever little monkey that steals anything shiny, including from you." },
      ],
    },
  },
  {
    // Rare: oversees the dig only now and then (the Long After's realMonsters), and leaves once the
    // last room is open. Eating them first is Closing Time. Absurdly lucky: see the "lucky" behavior
    name: "The Curator", type: "Nobility", discipline: 5, baseSuspicion: 2, constitution: 2, interactionStyle: "sight",
    group: "beyondApex", marker: "🏛️", locations: ["the_long_after"],
    behavior: "lucky",
    repelledBy: { traits: ["Polished"] },
    quirks: ["Never looks where they're going", "Narrates the dig to nobody in particular"],
    appliedQuirk: "{name} sweeps past the {form}, admiring something on the far wall.",
    alluringQualities: { materials: ["Gold", "Marble", "Velvet"], traits: ["Ornate", "Gilded", "Carved", "Weathered"], tags: ["Decor", "Valuable"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 0, text: 2, magical: 1, social: 3, spatial: 0, environmental: 0, acoustic: 0, presence: 1 },
    lootMaterials: ["Velvet", "Marble"],
    lootTraits: ["Gilded"],
    partialLoot: ["a monocle on a ribbon", "a museum catalogue", "a velvet glove"],
  },

  // ── The Tear in Time (Primordial's hunting ground) ──
  // They teach only what can be learned elsewhere, so Master of Disguise never needs the Tear
  {
    name: "Cave Hunter", type: "Hunter", discipline: 6, baseSuspicion: 3, constitution: 4, interactionStyle: "touch",
    group: "beyondApex", locations: ["tear_in_time"],
    // Spoiled meat is no meal, and a carcass draws bigger predators than he wants to meet
    repelledBy: { traits: ["Foul"] },
    quirks: ["Prods anything unfamiliar with a spear", "Sniffs the air before stepping into a clearing"],
    appliedQuirk: "{name} jabs the {form} with the butt of a spear, and waits to see if it jabs back.",
    alluringQualities: { materials: ["Horn", "Obsidian", "Boarhide"], traits: ["Bloodstained", "Tally Marks"], tags: ["Defensive"] },
    perceptionAffinity: { material: 2, structure: 2, weight: 2, text: 0, magical: 0, social: 1, spatial: 3, environmental: 3, acoustic: 3, presence: 3 },
    lootMaterials: ["Obsidian", "Horn", "Boarhide"],
    lootTraits: ["Tally Marks"],
    partialLoot: ["a flint spearhead", "a strip of hide wrapping", "a necklace of teeth"],
    companion: {
      chance: 0.5,
      options: [
        { nameSuffix: "'s Wolf", type: "AnimalCompanion", ap: 3, discipline: 4, constitution: 3, description: "One of the first wolves ever to sit by a fire for scraps. Not a dog yet. Nearly." },
      ],
    },
  },
  {
    name: "Firekeeper", type: "Commoner", discipline: 4, baseSuspicion: 1, constitution: 2, interactionStyle: "sight",
    group: "beyondApex", locations: ["tear_in_time"],
    repelledBy: { traits: ["Cold to Touch"] },
    quirks: ["Never lets the fire go out", "Warms anything that looks cold"],
    appliedQuirk: "{name} sets a smouldering ember beside the {form}, to keep it warm.",
    alluringQualities: { materials: ["Oak", "Basalt"], traits: ["Warm to Touch", "Smoky", "Ward Sign"], tags: ["Comfort"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 2, spatial: 1, environmental: 3, acoustic: 1, presence: 1 },
    lootMaterials: ["Oak", "Basalt"],
    lootTraits: ["Smoky"],
    partialLoot: ["a fire-blackened stick", "a pouch of tinder", "a scorched fur mitten"],
  },
  {
    name: "Cave Painter", type: "Bard", discipline: 5, baseSuspicion: 3, constitution: 2, interactionStyle: "sight",
    group: "beyondApex", locations: ["tear_in_time"],
    quirks: ["Traces every new shape on the cave wall", "Stares a long time at outlines"],
    appliedQuirk: "{name} squints at the {form}, then starts sketching it in ochre.",
    alluringQualities: { materials: ["Limestone", "Basalt"], traits: ["Etched", "Carved", "Runescript", "Earthy"], tags: ["Decor"] },
    perceptionAffinity: { material: 2, structure: 3, weight: 0, text: 3, magical: 0, social: 1, spatial: 2, environmental: 1, acoustic: 0, presence: 1 },
    lootMaterials: ["Limestone"],
    lootTraits: ["Etched"],
    partialLoot: ["a lump of red ochre", "a charcoal-stained finger bone", "a brush of moss and fat"],
  },
  {
    name: "Tribal Elder", type: "Druid", discipline: 6, baseSuspicion: 3, constitution: 2, interactionStyle: "sight",
    group: "beyondApex", locations: ["tear_in_time"],
    quirks: ["Speaks to the spirit in every stone", "Leaves offerings on anything strange"],
    appliedQuirk: "{name} lays a bundle of herbs on the {form} and murmurs to it.",
    alluringQualities: { materials: ["Bloodoak", "Horn"], traits: ["Carved", "Earthy", "Sacred Symbol"], tags: ["Religious"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 1, magical: 3, social: 2, spatial: 1, environmental: 2, acoustic: 1, presence: 4 },
    lootMaterials: ["Bloodoak"],
    lootTraits: ["Earthy"],
    partialLoot: ["a string of carved bone beads", "a bundle of dried herbs", "a feathered headdress"],
  },
  {
    name: "Woolly Mammoth", type: "Beast", discipline: 5, baseSuspicion: 1, constitution: 8, interactionStyle: "touch",
    group: "beyondApex", locations: ["tear_in_time"],
    repelledBy: { traits: ["Smoky"] },
    quirks: ["Rubs its flank against anything solid", "Trumpets at whatever won't get out of its way"],
    appliedQuirk: "{name} leans its whole shaggy weight against the {form}.",
    alluringQualities: { materials: ["Wool", "Oak", "Birch"], traits: ["Rough-Hewn", "Mossy"], tags: ["Rural"] },
    perceptionAffinity: { material: 1, structure: 2, weight: 4, text: 0, magical: 0, social: 1, spatial: 2, environmental: 3, acoustic: 2, presence: 2 },
    lootMaterials: ["Wool", "Horn"],
    lootTraits: ["Mossy"],
    partialLoot: ["a tuft of russet wool", "a chip of tusk ivory", "a clump of matted fur"],
  },
  {
    name: "Raptor", type: "Beast", discipline: 5, baseSuspicion: 4, constitution: 3, interactionStyle: "touch",
    group: "beyondApex", locations: ["tear_in_time"],
    // Fast and jumpy: an extra die against a Strike, and gone from the room if it slips one
    behavior: "elusive",
    quirks: ["Hunts in short, silent dashes", "Tilts its head at anything that might be breathing"],
    appliedQuirk: "{name} circles the {form} twice, nostrils flaring.",
    alluringQualities: { materials: ["Cowhide", "Boarhide"], traits: ["Bloodstained", "Foul"], tags: ["Dining"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 1, text: 0, magical: 0, social: 0, spatial: 3, environmental: 3, acoustic: 3, presence: 5 },
    lootMaterials: ["Boarhide"],
    lootTraits: ["Bloodstained"],
    partialLoot: ["a curved sickle claw", "a scrap of feathered hide", "a serrated tooth"],
  },
  {
    // Rare: joins only now and then (the Tear in Time's realMonsters); eating it is A Stitch in Time
    name: "Time Caster", type: "Wizard", discipline: 6, baseSuspicion: 5, constitution: 3, interactionStyle: "spell",
    group: "beyondApex", marker: "🕰️", locations: ["tear_in_time"],
    quirks: ["Checks a pocket watch that runs backwards", "Keeps muttering about the way home"],
    appliedQuirk: "{name} frowns at the {form}: \"You weren't here yesterday. Or tomorrow.\"",
    alluringQualities: { materials: ["Brass", "Aether Crystal"], traits: ["Runescript", "Arcane Sigil", "Faint Glow"], tags: ["Knowledge"] },
    perceptionAffinity: { material: 1, structure: 1, weight: 0, text: 3, magical: 5, social: 1, spatial: 2, environmental: 1, acoustic: 1, presence: 4 },
    lootMaterials: ["Aether Crystal", "Brass"],
    lootTraits: ["Arcane Sigil"],
    partialLoot: ["a cracked hourglass", "a page of impossible arithmetic", "a sleeve of star-spangled robe"],
  },
];

// ============================================================
// ADVENTURER BEHAVIORS
// Special instincts some adventurers have. A template opts in with `behavior: "<id>"`.
// The game calls getBehaviorReactions() when the mimic does something a behavior
// can react to:
//   "relocate"   — mimic moved rooms (ctx.fromRoom → ctx.mimicRoom)
//   "strike"     — mimic attacked a party member (hit or miss)
//   "formChange" — mimic shifted to another form
//   "feed"       — mimic bit or consumed a party member
// ============================================================
export interface BehaviorInfo {
  readonly label: string;
  readonly description: string;
  /** Hidden behaviors are never shown to the player, not even in the Codex. */
  readonly hidden?: boolean;
}

export const BEHAVIORS = {
  keenHearing: {
    label: "Keen Hearing",
    description: "Hears you move and strike from up to 2 rooms away. Each time, its suspicion and the party's suspicion rise.",
  },
  carrionScent: {
    label: "Carrion Scent",
    description: "When you feed on a party member, it shambles one room toward you — and arrives already drawn in, ready to be struck.",
  },
  shapeSense: {
    label: "Shape Sense",
    description: "Feels you change form from up to 2 rooms away. Changing form near it raises suspicion sharply.",
  },
  stoneWatch: {
    label: "Stone Watch",
    description: "Never leaves its perch. If you move out of, into, or past a room next to it, it notices the change.",
  },
  unshakeable: {
    label: "Unshakeable",
    description: "Can't be lured: you have to go to it, or wait where it's going. Once you're in the same room, you can Strike without luring it first. Miss, and it rallies the crusade: everyone in the rooms next door comes running.",
  },
  lucky: {
    label: "Lucky",
    description: "Absurdly, obliviously lucky: rolls an extra die when resisting your Strikes, and never even notices a miss. It doesn't run, and loses interest in you; half the time it ambles off into the next room, unaware it was ever in danger.",
  },
  elusive: {
    label: "Elusive",
    description: "Hard to pin down: rolls an extra die when resisting your Strikes. If it slips free, it bolts to another room — it never leaves the hunting ground.",
  },
  devotion: {
    label: "Devotion",
    description: "Once every other party member is gone, it recognises you as the shrine's lost god: it brings you offerings and leaves in reverence, ending the hunt.",
    hidden: true,
  },
  bloodScent: {
    label: "Blood Scent",
    description: "When you feed on a party member, it stalks one room toward you, growing more suspicious as it comes.",
  },
} as const satisfies Record<string, BehaviorInfo>;
export type BehaviorId = keyof typeof BEHAVIORS;

// ============================================================
// PARTY MEMBERS
// An adventurer (or companion) taking part in a hunt: template fields plus live state.
// ============================================================
export type PartyMember = Omit<AdventurerTemplate, "type" | "group"> & {
  id: string;
  type: AdventurerType | CompanionType;
  /** Companions have no group. */
  group?: AdventurerGroupId;
  suspicion: number;
  location: RoomName;
  isAlive: boolean;
  isConsumed: boolean;
  isAttracted: boolean;
  hitsTaken?: number;
  /** AP taken from them in bites so far: the whole meal, if they collapse. */
  biteAp?: number;
  fled?: boolean;
  isDisappeared?: boolean;
  isCompanion?: boolean;
  /** Converted by Devotion: no longer part of the hunt (isAlive is false too). */
  isConverted?: boolean;
  /** Overrides the type/group AP reward (companions set this from their option's `ap`). */
  apReward?: number;
  /** Snowbound locations: how much cold they can still take (0 = frozen), and the most they can have. */
  warmth?: number;
  maxWarmth?: number;
  /** The room they were in when the cold last touched them (to tell when they enter a new one). */
  warmthRoom?: RoomName;
  /** Frozen solid: out of the hunt (isAlive is false), but still there to be eaten. */
  isFrozen?: boolean;
  /** Roasted at the edge of an eruption (the Tear in Time): out of the hunt, but still there to be eaten. */
  isRoasted?: boolean;
  /** Caught in the heart of an eruption: gone, with nothing left to eat. */
  isBurned?: boolean;
  /** Stuck in the tar (the Tear in Time): turns spent stuck so far. Can't move; a Strike always holds. */
  tarStuck?: number;
  /** Sank into the tar: gone, with nothing left to eat. */
  isSunk?: boolean;
  /** Eaten by one of the mimic's minions (the Hollow Court), not by the mimic itself. */
  byMinion?: boolean;
  /**
   * In costume (see dressParty): `name` is the costume; who they really are stays hidden until
   * eaten. When the two are the same, it isn't a costume at all (a real werewolf).
   */
  costume?: string;
  trueName?: string;
  /** A prison guard (see `patrols`): the stop on its round it's heading for next (an index into its route). */
  patrolStep?: number;
  /**
   * The Burning Gull: what they're doing about the fire. Fighting it (from a room next to the
   * flames, falling back a room each time the fire reaches theirs), running for a way out,
   * overcome by the smoke (they can't move unless someone drags them, and the flames take them
   * more easily), or come in from the street to find someone who has fainted.
   */
  fire?: "fighting" | "fleeing" | "fainted" | "rescuing";
  /** The Burning Gull: the fainted companion they're dragging toward the door (their id). */
  dragging?: string;
  /** Sick with the plague: turns left before it kills them (see Turn.plague). Sick, they have 1 less Discipline. */
  sick?: number;
  /** Died of the plague: out of the hunt, and nothing anyone would eat. */
  diedOfPlague?: boolean;
  /** A plague victim's body, burned by a plague doctor. */
  cremated?: boolean;
  /** A plague doctor's errand: the room of a body it's on its way to burn (it doesn't wander meanwhile). */
  toPyre?: RoomName;
};

/**
 * Still in the hunt: not eaten, fled, vanished, converted, frozen, roasted, burned, sunk or dead of the plague. (Each of those also sets
 * isAlive false; every one is checked here anyway, so nothing depends on that.) The one check
 * for this, used everywhere.
 */
export const stillInHunt = (a: PartyMember): boolean =>
  a.isAlive && !a.isConsumed && !a.fled && !a.isDisappeared && !a.isConverted && !a.isFrozen && !a.isRoasted && !a.isBurned && !a.isSunk && !a.diedOfPlague;

/** Discipline lost to a Primordial mimic: something in every adventurer remembers the first one. */
export const PRIMORDIAL_FEAR = 1;
/** Things that can't feel fear. */
const FEARLESS_TYPES: readonly (AdventurerType | CompanionType)[] = ["Construct", "Undead"];

/**
 * Innate fear: how much Discipline `adventurer` loses against this mimic when resisting a Lure, a
 * Strike or a bite's hold (never in the stealth checks: fear doesn't make anyone less watchful).
 * Nobody is afraid who can't feel fear (Constructs, the Undead), whose trade is facing mimics (the
 * mimic hunters), who is only shopping (a buyer at the Feywild Market, `location`), or who is a goose.
 */
export function innateFear(
  adventurer: Pick<PartyMember, "type" | "isMimicHunter" | "fearless" | "tiny">,
  branchTier: BranchTier | null | undefined,
  location?: { readonly market?: unknown },
): number {
  if (branchTier !== "Primordial") return 0;
  if (adventurer.isMimicHunter || adventurer.fearless || FEARLESS_TYPES.includes(adventurer.type)) return 0;
  // A buyer (see isBuyer in ./events): the market's own test, repeated here to keep this module free of rules
  if (location?.market && !adventurer.tiny) return 0;
  return PRIMORDIAL_FEAR;
}

// ============================================================
// AP REWARDS & LOOT FALLBACKS
// ============================================================
// AP rewards per adventurer type
export type ApRewardKey = AdventurerType | CompanionType | "Giant";

export const AP_REWARDS: Record<ApRewardKey, number> = {
  Rogue: 4, Cleric: 5, Bard: 3, Wizard: 5, Warrior: 3, Ranger: 4, Paladin: 5, Artificer: 4,
  Druid: 4, Assassin: 5, Hunter: 8, Commoner: 2, Nobility: 6, Undead: 5, AnimalCompanion: 2, Familiar: 3,
  Fey: 5, Construct: 6, Beast: 6,
  Giant: 12, // Giant-kin yield significantly more AP (applied by group, see getApReward)
};

// AP for fully consuming an adventurer. Giant-kin use the Giant reward regardless of
// their class type (a Half-Giant Mercenary is type "Warrior" but is worth far more).
export function getApReward(adventurer: Pick<PartyMember, "group" | "type" | "apReward">): number {
  if (adventurer.apReward !== undefined) return adventurer.apReward;
  if (adventurer.group === "giantKin") return AP_REWARDS.Giant;
  return AP_REWARDS[adventurer.type] || 3;
}

// Materials / traits learned from FULL consumption — pulled directly from adventurer template now
// These are fallback values if template lootMaterials is missing
export const ADVENTURER_MATERIALS: Partial<Record<ApRewardKey, readonly Material[]>> = {
  Rogue: ["Tanned Hide", "Steel", "Goatskin"],
  Cleric: ["Gold", "Silver", "Cotton"],
  Bard: ["Silk", "Velvet", "Mahogany"],
  Wizard: ["Feywood", "Spellweave Silk", "Runestone"],
  Warrior: ["Blacksteel", "Iron", "Cowhide"],
  Ranger: ["Deerskin", "Oak", "Boarhide"],
  Paladin: ["Gold", "Silver", "Granite"],
  Artificer: ["Brass", "Iron", "Crystal"],
  Druid: ["Feywood", "Oak", "Wool"],
  Assassin: ["Shadowwood", "Goatskin", "Steel"],
  Commoner: ["Wool", "Linen", "Burlap"],
  Nobility: ["Gold", "Silk", "Velvet"],
  Undead: ["Gravecloth", "Iron", "Linen"],
  Fey: ["Feywood", "Spellweave Silk"],
  Construct: ["Basalt", "Granite", "Runestone"],
  Beast: ["Direwolf Pelt", "Boarhide"],
  Giant: ["Titan Oak", "Giant Iron", "Sky Gold", "Beanstalk Leather", "Cumulogranite"],
};

// Traits learned from full consumption (by type)
export const ADVENTURER_TRAITS: Partial<Record<ApRewardKey, readonly TeachableTrait[]>> = {
  Rogue: [],
  Cleric: ["Sacred Symbol"],
  Bard: ["Gilded"],
  Wizard: ["Runescript", "Arcane Sigil"],
  Warrior: ["Bloodstained"],
  Ranger: [],
  Paladin: ["Sacred Symbol", "Heraldic Crest"],
  Artificer: ["Arcane Sigil"],
  Druid: [],
  Assassin: ["Shadowed Presence"],
  Commoner: [],
  Nobility: ["Gilded", "Heraldic Crest"],
  Undead: ["Bloodstained"],
  Fey: ["Mossy"],
  Construct: ["Etched"],
  Beast: ["Bloodstained"],
  Giant: ["Pitted"],
};
