// ============================================================
// MANSIONS & MIMICS — Stats and achievements
// What a mimic's stats are worth right now, how it wastes away unfed, the achievements and
// the lifetime stats on the character sheet. Re-exported from ./gameData.
// ============================================================
import type { MimicCharacter } from "@/api/schemas/mimicCharacter";
import { ALL_MATERIALS, LEARNABLE_TRAITS, TIER_ORDER, type CombatStat, type LearnableTrait, type Material, type Tier, type BranchTier } from "./vocabulary";
import { ALL_FORMS, BRANCH_TIER_CONFIG, SEASONAL_FORMS, TIER_CONFIG, type Form, type FormId, type Sickness } from "./mimicData";
import { ADVENTURER_TEMPLATES, isHiddenAdventurer } from "./adventurerData";
import { LOCATIONS, type HuntLocation, type LocationId } from "./locationData";
import { HOLIDAYS, today, type HolidayId } from "./holidays";
import { hasMagic, knowsTrait } from "./core";
import {
  HIDDEN_FORMS, VARIANT_FORMS, branchAllows, dropExpiredSeasonalForms, effectiveFormTier, formsStillAllowed, effectiveTier, getFormTierPenalties,
} from "./forms";

// ============================================================
// EFFECTIVE STATS
// What a mimic's stats are worth right now, after everything weighing on them: being small for
// its tier, a sickness, and wearing a form from the tier above or below.
// ============================================================
/** The most any combat stat can be raised to. */
export const STAT_CAP = 6;

/** The form the mimic is wearing, if any. */
export function getActiveForm(character: Pick<MimicCharacter, "forms" | "activeFormIndex"> | null | undefined): Form | null {
  const ref = character?.forms[character.activeFormIndex];
  const form = ref ? ALL_FORMS.find(f => f.id === ref.formId) ?? null : null;
  // Borrowed for the Author's Study: worn at the mimic's own tier
  return form && ref?.anySize ? { ...form, anySize: true } : form;
}

/**
 * Plausibility lost for being small for its tier (usually from mass decay): 1 below the tier's
 * minimum mass, 2 below the minimum of the tier under it as well.
 */
export function massPenalty(character: Pick<MimicCharacter, "tier" | "mass">): number {
  const tierIdx = TIER_ORDER.indexOf(character.tier);
  const tierMin = TIER_CONFIG[character.tier].massRange[0];
  const tierBelowMin = tierIdx > 0 ? TIER_CONFIG[TIER_ORDER[tierIdx - 1]].massRange[0] : 0;
  if (character.mass < tierBelowMin) return 2;
  if (character.mass < tierMin) return 1;
  return 0;
}

/** How many rooms away a Lure reaches: 1, or 2 with high base Allure (5+), plus 1 for Aether Crystal. */
export function lureRange(character: Pick<MimicCharacter, "baseAllure" | "currentAppearance"> | null | undefined): number {
  return ((character?.baseAllure ?? 2) >= 5 ? 2 : 1) + (hasMagic(character?.currentAppearance, "Aether Crystal") ? 1 : 0);
}

export interface EffectiveStats {
  /** For stealth and allure checks (at least 1). Stealth checks take the form-tier penalty off themselves. */
  plausibility: number;
  /** For strikes and bites (at least 1). */
  adhesion: number;
  /** For waiting and holding on (at least 1), form-tier penalty included. */
  patience: number;
  /** Each penalty on its own, for showing where the points went. */
  penalties: {
    mass: number;
    sickness: { plausibility: number; adhesion: number; patience: number };
    formTier: { plausibility: number; patience: number };
  };
}

export function effectiveStats(
  character: Pick<MimicCharacter, "tier" | "mass" | "plausibility" | "adhesion" | "patience" | "currentAppearance">,
  sickness: Pick<Sickness, "penalties"> | null | undefined,
  form: Form | null | undefined,
): EffectiveStats {
  const mass = massPenalty(character);
  const sick = {
    plausibility: sickness?.penalties.plausibility ?? 0,
    adhesion: sickness?.penalties.adhesion ?? 0,
    patience: sickness?.penalties.patience ?? 0,
  };
  const ownTier = effectiveTier(character);
  const formTierPenalty = form ? getFormTierPenalties(effectiveFormTier(form, ownTier), ownTier) : { plausibility: 0, patience: 0 };
  return {
    plausibility: Math.max(1, character.plausibility - mass - sick.plausibility),
    adhesion: Math.max(1, character.adhesion - sick.adhesion),
    patience: Math.max(1, character.patience - sick.patience - formTierPenalty.patience),
    penalties: { mass, sickness: sick, formTier: formTierPenalty },
  };
}

// ============================================================
// MASS DECAY
// A mimic that goes unfed loses 1 mass per MASS_DECAY_DAYS days (never below 1); an Eternal one,
// only every ETERNAL_MASS_DECAY_DAYS (its reward: it outlasts hunger). The time that's been
// charged for moves lastFedAt forward, so loading the mimic again doesn't charge the same days twice.
// ============================================================
export const MASS_DECAY_DAYS = 3;
export const ETERNAL_MASS_DECAY_DAYS = 12;
const DAY_MS = 24 * 60 * 60 * 1000;

/** How many days unfed cost a mimic 1 mass. */
export function massDecayDays(character: Pick<MimicCharacter, "branchTier">): number {
  return character.branchTier === "Eternal" ? ETERNAL_MASS_DECAY_DAYS : MASS_DECAY_DAYS;
}

export function massDecay(
  mass: number, lastFedAt: string | null | undefined, now: Date = new Date(), days: number = MASS_DECAY_DAYS,
): { massLost: number; mass: number; lastFedAt: string; daysAway: number } | null {
  if (!lastFedAt || mass <= 1) return null;
  const fed = new Date(lastFedAt).getTime();
  const daysAway = (now.getTime() - fed) / DAY_MS;
  const massLost = Math.min(Math.floor(daysAway / days), mass - 1);
  if (massLost <= 0) return null;
  return {
    massLost,
    mass: mass - massLost,
    lastFedAt: new Date(fed + massLost * days * DAY_MS).toISOString(),
    daysAway: Math.floor(daysAway),
  };
}

/**
 * What's happened since a mimic was last opened: mass lost while it was away unfed (see
 * massDecay), and seasonal forms whose season has ended slipping away (see
 * dropExpiredSeasonalForms), and a branch tier taken or lost while it was away (see branchOnOpening:
 * a Sovereign that has shrunk below SOVEREIGN_MASS says so on the decay notice). The mimic as it is
 * now, what to save, and the notices to show.
 */
export function welcomeBack(
  character: MimicCharacter, { now = new Date(), day = today() }: { now?: Date; day?: Date } = {},
): {
  character: MimicCharacter; changes: Partial<MimicCharacter>;
  massDecayNotice: string | null; seasonNotice: string | null; branchNotice: string | null;
} {
  let changes: Partial<MimicCharacter> = {};
  let massDecayNotice: string | null = null;
  const decay = massDecay(character.mass, character.lastFedAt, now, massDecayDays(character));
  // The decay-free stretch starts the first time a mimic is opened (older saves included)...
  if (!character.decayFreeDate) changes = { decayFreeDate: now.toISOString() };
  if (decay) {
    // ...and starts over from the last mass decay taken
    changes = { mass: decay.mass, lastFedAt: decay.lastFedAt, decayFreeDate: decay.lastFedAt };
    massDecayNotice = `You have been away for ${decay.daysAway} days without feeding. Your mass has diminished by ${decay.massLost} (now ${decay.mass}). Hunger gnaws at your form.`;
  }
  const dropped = dropExpiredSeasonalForms(character.forms, character.activeFormIndex, day);
  if (dropped) changes = { ...changes, forms: dropped.forms, activeFormIndex: dropped.activeFormIndex };
  let branchNotice: string | null = null;
  const branch = branchOnOpening({ ...character, ...changes }, now);
  if (branch) {
    changes = { ...changes, ...branch.changes };
    if (branch.lost) {
      massDecayNotice = `${massDecayNotice ?? ""} ${branch.line}`.trim();
      // ...and with it, the branch's own forms (the Colossus)
      const forms = changes.forms ?? character.forms;
      const activeId = forms[changes.activeFormIndex ?? character.activeFormIndex]?.formId;
      const kept = forms.filter(ref => { const def = ALL_FORMS.find(f => f.id === ref.formId); return !def || branchAllows(def, null); });
      if (kept.length < forms.length) {
        const gone = forms.filter(ref => !kept.includes(ref)).map(ref => `the ${ref.name}`);
        changes = { ...changes, forms: kept, activeFormIndex: Math.max(0, kept.findIndex(f => f.formId === activeId)) };
        massDecayNotice += ` You can no longer take the shape of ${gone.join(" or ")}.`;
      }
    }
    else branchNotice = branch.line;
  }
  return { character: { ...character, ...changes }, changes, massDecayNotice, seasonNotice: dropped?.message ?? null, branchNotice };
}

// ============================================================
// BEYOND APEX (groundwork)
// The hidden tiers past Apex aren't in the game yet (see "Beyond Apex" in IDEAS.md), but the
// records they'll be judged on are kept from now on:
// - timeTearCounter: magic users (see isMagicUser) eaten while wearing a time form (toward the Tear in Time)
// - decayFreeDate: when the current stretch without losing mass to decay began (toward Eternal)
// ============================================================
/** Forms that count as time forms for the Tear in Time. */
export const TIME_FORMS: readonly FormId[] = ["minor_hourglass", "greater_midnight_orb", "greater_grandfather_clock", "apex_clocktower"];
/** Days without losing mass to decay that Eternal will ask for. */
export const ETERNAL_DECAY_FREE_DAYS = 45;
/** The Tear in Time opens once an Apex mimic has eaten this many magic users in a time form... */
export const TIME_TEAR_MAGIC_USERS = 50;
/** ...and reached this much mass. */
export const TIME_TEAR_MASS = 50;

/** Adventurer types whose members are all magic users. */
export const MAGIC_USER_TYPES: readonly string[] = ["Wizard", "Fey"];
/** Magic users of other types, by name. */
export const MAGIC_USER_EXCEPTIONS: readonly string[] = ["Tiefling Hexblade"];

/** Whether an adventurer counts as a magic user for the Tear in Time (pass them unmasked). */
export function isMagicUser(member: { name: string; type: string }): boolean {
  return MAGIC_USER_TYPES.includes(member.type) || MAGIC_USER_EXCEPTIONS.includes(member.name);
}

/** The Tear in Time's counter after eating `member`: one more if it's a magic user and the mimic is wearing a time form. */
export function withTimeTear(
  character: Pick<MimicCharacter, "timeTearCounter" | "forms" | "activeFormIndex">, member: { name: string; type: string },
): number {
  const worn = character.forms[character.activeFormIndex]?.formId;
  const counts = !!worn && TIME_FORMS.includes(worn) && isMagicUser(member);
  return character.timeTearCounter + (counts ? 1 : 0);
}

/**
 * The tier to show the player: the branch tier once the mimic has one, otherwise its tier. Only
 * for display (Home's cards, the character sheet, the game page); the rules keep using `tier`,
 * which stays Apex for a branch mimic.
 */
export function displayTier(character: Pick<MimicCharacter, "tier" | "branchTier">): Tier | BranchTier {
  return character.branchTier ?? character.tier;
}

/** The description and lore for the tier shown by displayTier. */
export function tierFlavor(character: Pick<MimicCharacter, "tier" | "branchTier">): { description: string; lore: string } {
  const { description, lore } = character.branchTier ? BRANCH_TIER_CONFIG[character.branchTier] : TIER_CONFIG[character.tier];
  return { description, lore };
}

/** Sovereign: this much mass at Apex. Held only while the mass is: dropping below it loses the tier. */
export const SOVEREIGN_MASS = 100;

/** What's said when a mimic takes a branch tier, or (Sovereign only) loses it. */
export const BRANCH_TIER_LINES = {
  Eternal: "⏳ Forty-five days, and not a speck of you has faded. You have outlasted hunger itself. You are Eternal.",
  Primordial: "🌋 You step through the Tear in Time itself, into a world where nothing has ever pretended to be anything else. Until now. You are the very first mimic in history. You have become Primordial.",
  Sovereign: "👑 At a hundred mass, every mimic in the world turns toward you, and waits. You are Sovereign: Ruler of All Mimics.",
  sovereignLost: "👑 Your mass has fallen below a hundred, and the mimics of the world no longer answer to you. You are no longer Ruler of All Mimics.",
} as const;

// Only an Apex mimic with no branch can take one, so a branch locks out the others. Each is taken
// in its own way, and they can't come due together:
// - Sovereign by growing to SOVEREIGN_MASS (sovereignOnGrowth). Mass only goes up in play, so
//   it's always gained in front of the player. Lost when decay takes the mass below it
//   (branchOnOpening), leaving the mimic free to take any branch again.
// - Eternal after ETERNAL_DECAY_FREE_DAYS without decay, which pass while the player is away, so
//   it's taken when the mimic is next opened (branchOnOpening).
// - Primordial by hunting through the Tear in Time (tearInTimeOpen, becomePrimordial).

/** Growing to `mass`: Sovereign, if that's SOVEREIGN_MASS and the mimic has no branch (null otherwise). */
export function sovereignOnGrowth(
  character: Pick<MimicCharacter, "tier" | "branchTier">, mass: number,
): { changes: Partial<MimicCharacter>; line: string } | null {
  if (character.tier !== "Apex" || character.branchTier || mass < SOVEREIGN_MASS) return null;
  return { changes: { branchTier: "Sovereign", sovereignReached: true }, line: BRANCH_TIER_LINES.Sovereign };
}

/**
 * What's happened to the mimic's branch while it was away (after decay has been charged): a
 * Sovereign shrunk below SOVEREIGN_MASS loses it; a mimic with no branch that has gone
 * ETERNAL_DECAY_FREE_DAYS without decay becomes Eternal. Null when nothing changes.
 */
export function branchOnOpening(
  character: Pick<MimicCharacter, "tier" | "branchTier" | "mass" | "decayFreeDate">, now: Date = new Date(),
): { changes: Partial<MimicCharacter>; line: string; lost: boolean } | null {
  if (character.tier !== "Apex") return null;
  if (character.branchTier === "Sovereign" && character.mass < SOVEREIGN_MASS) {
    return { changes: { branchTier: null }, line: BRANCH_TIER_LINES.sovereignLost, lost: true };
  }
  if (!character.branchTier && decayFreeDays(character.decayFreeDate, now) >= ETERNAL_DECAY_FREE_DAYS) {
    return { changes: { branchTier: "Eternal" }, line: BRANCH_TIER_LINES.Eternal, lost: false };
  }
  return null;
}

/** Whether the Tear in Time is open to this mimic: Apex, no branch yet, and both of its requirements met. */
export function tearInTimeOpen(character: Pick<MimicCharacter, "tier" | "branchTier" | "mass" | "timeTearCounter">): boolean {
  return character.tier === "Apex" && !character.branchTier
    && character.timeTearCounter >= TIME_TEAR_MAGIC_USERS && character.mass >= TIME_TEAR_MASS;
}

/**
 * Whether a branch tier's own hunting ground is open to this mimic: to one on its way to that
 * branch (for Primordial, while the Tear is open to it), or already on it.
 */
export function branchLocationOpen(
  location: Pick<HuntLocation, "branch">, character: Pick<MimicCharacter, "tier" | "branchTier" | "mass" | "timeTearCounter">,
): boolean {
  if (!location.branch) return false;
  if (character.branchTier) return character.branchTier === location.branch;
  return location.branch === "Primordial" && tearInTimeOpen(character);
}

/** Going through the Tear in Time to hunt: the mimic becomes Primordial (null if the Tear isn't open to it). */
export function becomePrimordial(
  character: Pick<MimicCharacter, "tier" | "branchTier" | "mass" | "timeTearCounter">,
): { changes: Partial<MimicCharacter>; line: string } | null {
  return tearInTimeOpen(character) ? { changes: { branchTier: "Primordial" }, line: BRANCH_TIER_LINES.Primordial } : null;
}

/** The Tear in Time's rare visitor, who opened it: eating them is A Stitch in Time. */
export const TIME_CASTER = "Time Caster";
/** The Long After's rare visitor, overseeing the dig until it's done: eating them is Closing Time. */
export const CURATOR = "The Curator";
/** The Hollow Court's siege leader, with the last wave: eating them is Long Live the King. */
export const SIEGE_CHAMPION = "The Siege Champion";

/**
 * What eating `member` adds to the records the branch tiers keep: the Tear in Time's counter
 * (see withTimeTear), and whether this was the Time Caster or the Curator. Pass them unmasked.
 */
export function branchMealRecords(
  character: Pick<MimicCharacter, "timeTearCounter" | "forms" | "activeFormIndex">, member: { name: string; type: string },
): Pick<MimicCharacter, "timeTearCounter"> & Partial<Pick<MimicCharacter, "timeCasterEaten" | "curatorEaten" | "championEaten">> {
  return {
    timeTearCounter: withTimeTear(character, member),
    ...(member.name === TIME_CASTER ? { timeCasterEaten: true } : {}),
    // Only while they're still at the dig: once it's done, they've gone (see Turn.dig)
    ...(member.name === CURATOR ? { curatorEaten: true } : {}),
    ...(member.name === SIEGE_CHAMPION ? { championEaten: true } : {}),
  };
}

/** Whole days since the mimic last lost mass to decay (0 if the stretch hasn't started). */
export function decayFreeDays(decayFreeDate: string | null | undefined, now: Date = new Date()): number {
  if (!decayFreeDate) return 0;
  return Math.max(0, Math.floor((now.getTime() - new Date(decayFreeDate).getTime()) / DAY_MS));
}

// ============================================================
// ACHIEVEMENTS
// The single list the Home badges, in-game banners and Codex all read from.
// Each is earned from the saved character, so nothing else needs to track it.
// ============================================================
export const CULT_CONVERSIONS = 3;
export const CANNIBAL_MIMICS = 10;
/** Playing with Fire: burned this many times in one hunt at the Burning Gull, and survived it. */
export const PLAYING_WITH_FIRE_BURNS = 3;
/** Ring Around the Rosy: this many people sick with the plague eaten, in all. */
export const PLAGUE_VICTIMS = 15;
/**
 * Under Lock and Key: the Prison of the Damned's prisoners (everyone there who never leaves a
 * cell). Only 3 or 4 of them are locked up there in any one hunt, so it takes several visits.
 */
export const PRISONERS: readonly string[] = ADVENTURER_TEMPLATES
  .filter(t => t.stationary && t.locations?.includes("prison_of_the_damned"))
  .map(t => t.name);
/**
 * Curiosity Killed the Cat: every companion (the pets, familiars and attendants adventurers bring
 * along), by its own name ("Wild Ranger's Bear"). Not the hidden adventurers' companions: only
 * one branch tier can ever meet them.
 */
export const CURIOSITY_COMPANIONS: readonly string[] = ADVENTURER_TEMPLATES
  .filter(t => !isHiddenAdventurer(t))
  .flatMap(t => (t.companion?.options ?? []).map(o => t.name + o.nameSuffix));

export type AchievementId =
  "hatboxToLegend" | "apexPeak" | "titanicFeast" | "downWithTheShip" | "cultOfPersonality" | "cannibal" |
  "connoisseur" | "masterOfDisguise" | "curiosityCabinet" | "festive" | "forAllSeasons" | "seasonedTraveler" |
  "eternal" | "primordial" | "rulerOfAllMimics" | "stitchInTime" | "closingTime" | "longLiveTheKing" | "alongForTheRide" | "caveatEmptor" | "hotGoods" | "forbiddenKnowledge" | "playingWithFire" | "burningAmbition" | "underLockAndKey" | "curiosityKilledTheCat" | "ringAroundTheRosy" | "hiddenDepths" | "burnOut" | "trialByFire";

type AchievementProgress = Pick<MimicCharacter,
  "hatboxToLegendReached" | "apexPeakReached" | "titanicFeastReached" | "downWithTheShipReached" | "caravanArrived" | "soldToMerchant" | "soldToHaggler" | "warlockEaten" | "playedWithFire" | "carriedFromFire" | "plagueVictimsEaten" | "unlockedForms" | "burnedOut" | "trialByFire" |
  "conversions" | "mimicsConsumed" | "adventurersEaten" | "learnedMaterials" | "learnedTraits" | "formsUsed" |
  "locationHuntCounts" | "branchTier" | "sovereignReached" | "timeCasterEaten" | "curatorEaten" | "championEaten">;

/**
 * Every material and trait an adventurer (or companion, or treasure) can teach. Master of
 * Disguise needs ALL_MATERIALS and LEARNABLE_TRAITS, so anything missing from these lists is a
 * content bug: it can never be learned (tests/achievements.test.mjs checks this).
 */
export function obtainableMaterialsAndTraits(): { materials: Set<Material>; traits: Set<LearnableTrait> } {
  const materials = new Set<Material>();
  const traits = new Set<LearnableTrait>();
  // Not the hidden adventurers: only one branch tier can ever meet them
  for (const t of ADVENTURER_TEMPLATES.filter(t => !isHiddenAdventurer(t))) {
    t.lootMaterials.forEach(x => materials.add(x));
    t.lootTraits.forEach(x => traits.add(x));
    t.treasure?.materials.forEach(x => materials.add(x));
    t.treasure?.traits.forEach(x => traits.add(x));
    for (const o of t.companion?.options ?? []) {
      o.lootMaterials?.forEach(x => materials.add(x));
      o.lootTraits?.forEach(x => traits.add(x));
    }
  }
  return { materials, traits };
}

export interface Achievement {
  id: AchievementId;
  name: string;
  icon: string;
  /** How to earn it (Codex). */
  description: string;
  /** Banner flavor text for a mimic that has earned it. */
  flavor: (mimicName: string) => string;
  isEarned: (character: AchievementProgress) => boolean;
  /**
   * Where its banner appears during a hunt (only while hunting there). Achievements without
   * one have no in-game banner; every earned achievement is listed on the character sheet.
   */
  bannerLocation?: LocationId;
  /**
   * Kept secret (the branch tiers past Apex): left out of every list, the Codex's and the
   * character sheet's count included, until the player has a mimic that's earned it. See
   * achievementsShown.
   */
  hidden?: boolean;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  {
    id: "hatboxToLegend", name: "From Hatbox to Legend", icon: "📦",
    description: "Begin as a Minor mimic and evolve all the way to the Apex tier. Mimics that started at Lesser don't qualify.",
    // A mimic named Hatbox was promised this at creation ("You'll be a legend in no time")
    flavor: (n) => n.trim().toLowerCase() === "hatbox"
      ? "Told you. Hatbox, the legend."
      : `${n} was once small enough to overlook. No one makes that mistake anymore.`,
    isEarned: (c) => c.hatboxToLegendReached,
  },
  {
    id: "apexPeak", name: "Peak of the Apex", icon: "🏆",
    description: "Reach mass 40 at the Apex tier.",
    flavor: (n) => `${n} has consumed entire roads. Cartographers have stopped trying.`,
    isEarned: (c) => c.apexPeakReached,
  },
  {
    id: "titanicFeast", name: "Titanic Feast", icon: "🍖",
    description: "Consume all five Cloud Kingdom giants whole — finishing one off with bites doesn't count.",
    flavor: () => "The Cloud Kingdom's halls stand empty. Its lords, smiths and riders went in whole, and nothing came back out.",
    isEarned: (c) => c.titanicFeastReached,
    bannerLocation: "cloud_kingdom",
  },
  {
    id: "downWithTheShip", name: "Down With the Ship", icon: "⚓",
    description: "Swallow the Ship's Captain whole, strongbox and all, aboard The Sinking Ship.",
    flavor: (n) => `The captain never did abandon ship. ${n} made sure of it.`,
    isEarned: (c) => c.downWithTheShipReached,
    bannerLocation: "sinking_ship",
  },
  {
    id: "alongForTheRide", name: "Along for the Ride", icon: "🐴",
    description: "Ride the Traveling Caravan all the way to its destination: aboard a wagon every time it moves on, with some of its people still alive to drive it.",
    flavor: (n) => `The caravan reached Lonmouth one crate heavier than it left. Nobody could say where ${n} got on.`,
    isEarned: (c) => c.caravanArrived,
    bannerLocation: "traveling_caravan",
  },
  {
    id: "playingWithFire", name: "Playing with Fire", icon: "🧯",
    description: `At the Burning Gull, get burned ${PLAYING_WITH_FIRE_BURNS} or more times, and survive the hunt.`,
    flavor: (n) => `Everyone agrees the table in the Snug should have burned. ${n} was scorched black, and walked away anyway.`,
    isEarned: (c) => c.playedWithFire,
    bannerLocation: "burning_gull",
  },
  {
    id: "burningAmbition", name: "Burning Ambition", icon: "🏮",
    description: "At the Burning Gull, Lure someone into thinking you're worth saving, and be carried to safety out of the fire.",
    flavor: (n) => `Of everything in the Gull, ${n} was the one thing somebody ran back in for. They never ran anywhere again.`,
    isEarned: (c) => c.carriedFromFire,
    bannerLocation: "burning_gull",
  },
  {
    id: "underLockAndKey", name: "Under Lock and Key", icon: "🔐",
    description: `At the Prison of the Damned, eat every one of its ${PRISONERS.length} prisoners at least once. Only a few are locked up there at a time.`,
    flavor: (n) => `Every cell in the Prison of the Damned has held something the realm couldn't kill. ${n} has eaten them all.`,
    isEarned: (c) => PRISONERS.every(name => c.adventurersEaten.includes(name)),
    bannerLocation: "prison_of_the_damned",
  },
  {
    id: "burnOut", name: "Burn Out", icon: "🫠",
    description: "Hunt somewhere that's still burned, in a form that's still burned, and get found out again without changing out of it.",
    flavor: (n) => `${n} went back to the scene of the crime, in a shape they were already watching for. Nobody there will ever trust it again.`,
    isEarned: (c) => c.burnedOut,
  },
  {
    id: "trialByFire", name: "Trial by Fire", icon: "🛡️",
    description: "Hunt somewhere that's still burned, in a form that's still burned, and get away with it this time.",
    flavor: (n) => `They were watching for that shape, in that place. ${n} walked right back in wearing it, and walked out again.`,
    isEarned: (c) => c.trialByFire,
  },
  {
    id: "forbiddenKnowledge", name: "Forbidden Knowledge", icon: "📖",
    description: "At the Endless Library, find your way into the Warlock's study and eat him. Its rooms keep moving: you'll have to learn their pattern.",
    flavor: (n) => `The Warlock spent a lifetime hiding what he knew in the one room nobody could find. ${n} found it.`,
    isEarned: (c) => c.warlockEaten,
    bannerLocation: "endless_library",
  },
  {
    id: "caveatEmptor", name: "Caveat Emptor", icon: "🏷️",
    description: "At the Feywild Market, impress the Traveling Merchant enough that he buys you, and be carried off to his shop. He doesn't come to every market.",
    flavor: (n) => `Let the buyer beware. The Traveling Merchant's ledger lists ${n} as "one curio, very fine." It doesn't say what happened next.`,
    isEarned: (c) => c.soldToMerchant,
    bannerLocation: "curio_shop",
  },
  {
    id: "hotGoods", name: "Hot Goods", icon: "🔥",
    description: "At the Feywild Market, impress the Hobgoblin Haggler enough that he buys you, and be carried off to the Goblin Market under the hill. He doesn't come to every market.",
    flavor: (n) => `${n} was bought cheap and sold on dear, no questions asked. Somebody down there is asking questions now.`,
    isEarned: (c) => c.soldToHaggler,
    bannerLocation: "goblin_market",
  },
  {
    id: "cultOfPersonality", name: "Cult of Personality", icon: "🕯️",
    description: `Convert ${CULT_CONVERSIONS} devotees to your worship at The Hollow Reliquary.`,
    flavor: (n) => `Candles burn for ${n} in three different hands now. The faithful are learning the hymns.`,
    isEarned: (c) => c.conversions >= CULT_CONVERSIONS,
    bannerLocation: "hollow_reliquary",
  },
  {
    id: "cannibal", name: "Cannibal", icon: "🦷",
    description: `Devour ${CANNIBAL_MIMICS} other mimics — nest mimics, Elders and lone rivals all count.`,
    flavor: (n) => `${n} has eaten its own kind ${CANNIBAL_MIMICS} times over. The others have learned to hide from it.`,
    isEarned: (c) => c.mimicsConsumed >= CANNIBAL_MIMICS,
    bannerLocation: "mimic_nest",
  },
  {
    id: "connoisseur", name: "Connoisseur", icon: "🍽️",
    description: "Eat at least one of every kind of adventurer (companions don't count). The Codex tracks your progress.",
    flavor: (n) => `There is no one left that ${n} hasn't tasted. It has opinions about all of them.`,
    // Not the hidden ones, who only one branch tier can ever meet
    isEarned: (c) => ADVENTURER_TEMPLATES.filter(t => !isHiddenAdventurer(t)).every(t => c.adventurersEaten.includes(t.name)),
  },
  {
    // Nothing tracks it as you go (unlike Connoisseur's count in the Codex): most mimics will just find they've earned it
    id: "curiosityKilledTheCat", name: "Curiosity Killed the Cat", icon: "🐈",
    description: `Eat at least one of every companion: all ${CURIOSITY_COMPANIONS.length} of the pets, familiars and attendants that adventurers bring along.`,
    flavor: (n) => `Every hound, imp and lady-in-waiting that came sniffing round ${n} learned too late: curiosity killed the cat. Little did they know Curiosity was a mimic.`,
    isEarned: (c) => CURIOSITY_COMPANIONS.every(name => c.adventurersEaten.includes(name)),
  },
  {
    id: "ringAroundTheRosy", name: "Ring Around the Rosy", icon: "🌹",
    description: `Eat ${PLAGUE_VICTIMS} people sick with the plague, over any number of hunts. The plague comes and goes, and you may catch it.`,
    flavor: (n) => `A pocket full of posies, and ${n} full of everyone who carried them. Ashes, ashes: the doctors burned the rest.`,
    isEarned: (c) => (c.plagueVictimsEaten ?? 0) >= PLAGUE_VICTIMS,
  },
  {
    id: "hiddenDepths", name: "Hidden Depths", icon: "🗺️",
    description: "Find a hidden form: a shape that's never offered until you stumble on its secret. Nobody will tell you where to look.",
    flavor: (n) => `${n} found a shape nobody else knew was there. There are more, if you know where to look.`,
    isEarned: (c) => HIDDEN_FORMS.some(f => (c.unlockedForms ?? []).includes(f.id)),
  },
  {
    id: "masterOfDisguise", name: "Master of Disguise", icon: "🎭",
    description: "Learn every material and every learnable trait (surface, symbolic, condition, and scent) in the game.",
    flavor: (n) => `${n} can be anything, made of anything. Nobody will ever be sure of a chair again.`,
    isEarned: (c) => ALL_MATERIALS.every(x => c.learnedMaterials.includes(x)) &&
      LEARNABLE_TRAITS.every(x => knowsTrait(c, x)),
  },
  {
    id: "curiosityCabinet", name: "Curiosity Cabinet", icon: "🗝️",
    description: "Hunt in every variant form at least once — the shapes you can only take after learning something new.",
    flavor: (n) => `${n} has been a whispering grimoire, a weeping portrait and a grinning gargoyle. Collectors would pay a fortune — if they knew.`,
    isEarned: (c) => VARIANT_FORMS.every(f => c.formsUsed.includes(f.id as FormId)),
  },
  {
    id: "festive", name: "Festive", icon: "🎊",
    description: "Hunt in a seasonal form: one of the shapes that only appear around a holiday.",
    flavor: (n) => `${n} spent the holiday as part of the decorations. Nobody noticed. Nobody ever does.`,
    isEarned: (c) => SEASONAL_FORMS.some(f => c.formsUsed.includes(f.id)),
  },
  {
    id: "forAllSeasons", name: "A Mimic for All Seasons", icon: "🗓️",
    description: "Hunt in at least one seasonal form from every holiday season of the year.",
    flavor: (n) => `${n} has been a lantern, an egg, a bonfire and a gift. The calendar has learned to fear it.`,
    isEarned: (c) => (Object.keys(HOLIDAYS) as HolidayId[]).every(h =>
      SEASONAL_FORMS.some(f => f.holiday === h && c.formsUsed.includes(f.id))),
  },
  {
    id: "seasonedTraveler", name: "Seasoned Traveler", icon: "🧳",
    description: "Hunt at least once in every seasonal location, each open only around its holiday.",
    flavor: (n) => `${n} has been snowed in, starstruck, set off with the fireworks and handed out as a sweet. Wherever the holiday goes, it gets there first.`,
    // Every location with a holiday, so new seasonal locations join the list on their own
    isEarned: (c) => LOCATIONS.filter(l => l.holiday).every(l => (c.locationHuntCounts?.[l.id] ?? 0) > 0),
  },
  // ── Hidden: the branch tiers past Apex ──
  {
    id: "eternal", name: "Hunger Unending", icon: "⏳", hidden: true,
    description: `At the Apex, go ${ETERNAL_DECAY_FREE_DAYS} days without losing any mass to hunger, and become Eternal.`,
    flavor: (n) => `${n} has outlasted hunger itself. Kingdoms will fall around it, and it will still be waiting.`,
    isEarned: (c) => c.branchTier === "Eternal",
  },
  {
    id: "closingTime", name: "Closing Time", icon: "🏛️", hidden: true,
    description: "At the Long After, eat the Curator before the dig is done and they leave. They don't come by often, and they are absurdly lucky.",
    flavor: (n) => `The museum never did get its exhibit. ${n} is the exhibit.`,
    isEarned: (c) => c.curatorEaten,
  },
  {
    id: "primordial", name: "Primordial", icon: "🌋", hidden: true,
    description: "Go through the Tear in Time and become the very first mimic in history.",
    flavor: (n) => `Long before the first chest was built, ${n} was already pretending to be something else.`,
    isEarned: (c) => c.branchTier === "Primordial",
  },
  {
    id: "stitchInTime", name: "A Stitch in Time", icon: "🕰️", hidden: true,
    description: "At the Tear in Time, eat the Time Caster: the one who tore it open in the first place. They don't come by often.",
    flavor: (n) => `${n} ate the only one who knew the way home. Whatever happens next, it has already happened.`,
    isEarned: (c) => c.timeCasterEaten,
  },
  {
    id: "rulerOfAllMimics", name: "Ruler of All Mimics", icon: "👑", hidden: true,
    description: `At the Apex, grow to ${SOVEREIGN_MASS} mass and become Sovereign. It stays earned even if hunger takes the throne.`,
    flavor: (n) => `Every crate that holds its breath answers to ${n}. Or did, once.`,
    // Kept, like the record of it, after a Sovereign shrinks below SOVEREIGN_MASS
    isEarned: (c) => c.sovereignReached,
  },
  {
    id: "longLiveTheKing", name: "Long Live the King", icon: "⚔️", hidden: true,
    description: "At the Hollow Court, eat the Siege Champion, who leads the crusade's final wave. They can't be lured, and they have seven dice.",
    flavor: (n) => `The crusade's last hope went into ${n}, and did not come out. The court stands.`,
    isEarned: (c) => c.championEaten,
  },
];

/**
 * The achievements to list, given whose progress counts (one mimic, or several for the Codex):
 * every ordinary one, and a hidden one only once one of them has earned it.
 */
export function achievementsShown(earnedBy: readonly AchievementProgress[]): Achievement[] {
  return ACHIEVEMENTS.filter(a => !a.hidden || earnedBy.some(c => a.isEarned(c)));
}

// ============================================================
// LIFETIME STATS (character sheet)
// ============================================================
export interface LifetimeStats {
  huntsSurvived: number;
  huntsFailed: number;
  huntsTotal: number;
  /** Adventurers, companions and rival mimics eaten. */
  entitiesEaten: number;
  formsUsed: number;
  closestCall: number;
  biggestMeal: { name: string; ap: number } | null;
  lifetimeApEarned: number;
  favoriteForm: { name: string; hunts: number } | null;
  favoriteHuntingGround: { name: string; hunts: number } | null;
}

/** The key with the highest count (first one wins a tie), or null if nothing has been counted. */
export function mostCounted<K extends string>(counts: Partial<Record<K, number>>): { key: K; count: number } | null {
  let best: { key: K; count: number } | null = null;
  for (const [key, count] of Object.entries(counts) as [K, number][]) {
    if (count > 0 && (!best || count > best.count)) best = { key, count };
  }
  return best;
}

/** Adds a form to the list of forms a mimic has hunted in. */
export function withFormUsed(list: readonly FormId[], formId: FormId | null | undefined): FormId[] {
  return formId && !list.includes(formId) ? [...list, formId] : [...list];
}

/** Adds one to a key's count. */
export function withCount<K extends string>(counts: Partial<Record<K, number>>, key: K | null | undefined): Partial<Record<K, number>> {
  if (!key) return { ...counts };
  return { ...counts, [key]: (counts[key] ?? 0) + 1 };
}

/** The bigger of the current biggest meal and this one. */
export function withBiggestMeal(
  current: { name: string; ap: number } | null, name: string, ap: number,
): { name: string; ap: number } | null {
  return !current || ap > current.ap ? { name, ap } : current;
}

export function lifetimeStats(c: Pick<MimicCharacter,
  "huntsSurvived" | "huntsFailed" | "partyMembersEaten" | "mimicsConsumed" | "formsUsed" | "closestCall" |
  "biggestMeal" | "lifetimeApEarned" | "formHuntCounts" | "locationHuntCounts">): LifetimeStats {
  const form = mostCounted(c.formHuntCounts);
  const place = mostCounted(c.locationHuntCounts);
  return {
    huntsSurvived: c.huntsSurvived,
    huntsFailed: c.huntsFailed,
    huntsTotal: c.huntsSurvived + c.huntsFailed,
    entitiesEaten: c.partyMembersEaten + c.mimicsConsumed,
    formsUsed: c.formsUsed.length,
    closestCall: c.closestCall,
    biggestMeal: c.biggestMeal,
    lifetimeApEarned: c.lifetimeApEarned,
    favoriteForm: form ? { name: ALL_FORMS.find(f => f.id === form.key)?.name ?? form.key, hunts: form.count } : null,
    favoriteHuntingGround: place ? { name: LOCATIONS.find(l => l.id === place.key)?.name ?? place.key, hunts: place.count } : null,
  };
}

// ============================================================
// UPGRADES
// What the mimic can spend its AP on once it reaches its tier's threshold: grow (+2 mass,
// tier-up past the tier's top mass) or raise a stat (+1, up to STAT_CAP). Pure: Game writes
// the log and saves the changes.
// ============================================================
export type UpgradeChoice = "mass" | CombatStat;

/** Mass gained per growth upgrade. */
export const MASS_PER_UPGRADE = 2;
/** The Peak of the Apex: this much mass at Apex. */
export const APEX_PEAK_MASS = 40;

export type UpgradeResult =
  /** A stat already at STAT_CAP: nothing changes, no AP spent. */
  | { kind: "capped"; stat: CombatStat }
  /** +1 to a stat. */
  | { kind: "stat"; stat: CombatStat; value: number; changes: Partial<MimicCharacter> }
  /** More mass, same tier. */
  | {
      kind: "grew"; mass: number; apexPeak: boolean;
      /** What's said if growing made the mimic Sovereign (see sovereignOnGrowth). */
      branchLine: string | null;
      changes: Partial<MimicCharacter>;
    }
  /** Grown past the tier's top mass: on to the next tier. */
  | {
      kind: "evolved"; tier: Tier; mass: number;
      /** The highest stat gives a point to the strain of growth (never below 1). */
      weakened: { stat: CombatStat; value: number };
      hatboxToLegend: boolean;
      /** Some forms no longer fit the new size and are gone (pick replacements). */
      formsLost: boolean;
      changes: Partial<MimicCharacter>;
    };

/**
 * Spend AP on one upgrade. Growing costs the tier's apToEvolve; a stat costs its apToUpgrade.
 * On a tier-up the highest stat (one of them at random, if tied) drops by 1, and forms that no
 * longer fit (at the new size, with Thimblewood still shrinking it, on `date`) are lost.
 */
export function applyUpgrade(
  character: MimicCharacter, choice: UpgradeChoice, date: Date = today(), random: () => number = Math.random,
): UpgradeResult {
  const cfg = TIER_CONFIG[character.tier];

  if (choice !== "mass") {
    if (character[choice] >= STAT_CAP) return { kind: "capped", stat: choice };
    const value = character[choice] + 1;
    return { kind: "stat", stat: choice, value, changes: { [choice]: value, assimilationPoints: character.assimilationPoints - cfg.apToUpgrade } };
  }

  const assimilationPoints = character.assimilationPoints - cfg.apToEvolve;
  const grown = character.mass + MASS_PER_UPGRADE;
  const nextTier: Tier | undefined = TIER_ORDER[TIER_ORDER.indexOf(character.tier) + 1];
  if (!nextTier || grown <= cfg.massRange[1]) {
    // Peak of the Apex: crossing the line at Apex (not landing in Apex by evolving)
    const apexPeak = character.tier === "Apex" && grown >= APEX_PEAK_MASS && character.mass < APEX_PEAK_MASS;
    const branch = sovereignOnGrowth(character, grown);
    return {
      kind: "grew", mass: grown, apexPeak, branchLine: branch?.line ?? null,
      changes: { mass: grown, assimilationPoints, tier: character.tier, ...(apexPeak ? { apexPeakReached: true } : {}), ...branch?.changes },
    };
  }

  const mass = TIER_CONFIG[nextTier].massRange[0];
  const changes: Partial<MimicCharacter> = { mass, assimilationPoints, tier: nextTier };
  const hatboxToLegend = earnsHatboxToLegend(character, nextTier);
  if (hatboxToLegend) changes.hatboxToLegendReached = true;

  const stats: CombatStat[] = ["plausibility", "adhesion", "patience"];
  const top = Math.max(...stats.map(s => character[s]));
  const highest = stats.filter(s => character[s] === top);
  const stat = highest[Math.floor(random() * highest.length)];
  const weakened = { stat, value: Math.max(1, top - 1) };
  changes[stat] = weakened.value;

  const kept = formsStillAllowed(character.forms, effectiveTier({ ...character, tier: nextTier }), mass, character, date);
  const formsLost = kept.length < character.forms.length;
  if (formsLost) {
    changes.forms = kept;
    // Keep wearing the same form if it survived (otherwise the first one left)
    const activeId = character.forms[character.activeFormIndex]?.formId;
    changes.activeFormIndex = Math.max(0, kept.findIndex(f => f.formId === activeId));
  }
  return { kind: "evolved", tier: nextTier, mass, weakened, hatboxToLegend, formsLost, changes };
}

// ============================================================
// FROM HATBOX TO LEGEND
// Achievement for a mimic that began as a Minor and evolved all the way to Apex.
// Starting at Lesser doesn't count, and reaching Apex is enough (Peak of the Apex
// separately rewards reaching mass 40).
// ============================================================
export function earnsHatboxToLegend(
  character: Pick<MimicCharacter, "startingType" | "hatboxToLegendReached">, newTier: Tier,
): boolean {
  return newTier === "Apex" && character.startingType === "Minor" && !character.hatboxToLegendReached;
}

// ============================================================
// TITANIC FEAST
// Achievement for consuming every giant of the Cloud Kingdom Outpost whole
// (finishing one off with bites doesn't count).
// ============================================================
export const TITANIC_FEAST_GIANTS: readonly string[] = ADVENTURER_TEMPLATES
  .filter(t => t.group === "giantKin" && t.locations?.includes("cloud_kingdom"))
  .map(t => t.name);

export function isTitanicFeastComplete(consumedWhole: readonly string[]): boolean {
  return TITANIC_FEAST_GIANTS.every(name => consumedWhole.includes(name));
}
