// ============================================================
// MANSIONS & MIMICS — Forms
// Which forms a mimic can take: the tier and mass rules, the one-form-above limit, variant
// forms and what unlocks them, seasonal forms and when they slip away, and the penalties for
// wearing a form from the tier above or below. Re-exported from ./gameData.
// ============================================================
import type { MimicCharacter } from "@/api/schemas/mimicCharacter";
import { ALL_MATERIALS, TIER_ORDER, type BranchTier, type Material, type Tier, type Trait } from "./vocabulary";
import { MASTER_FORMS, SEASONAL_FORMS, TIER_CONFIG, type Form, type FormId, type SeasonalForm } from "./mimicData";
import { HOLIDAYS, isInSeason, seasonStart } from "./holidays";
import { plural } from "./text";
import { hasMagic, knowsTrait, type AppearanceLike } from "./core";

// ---------- which forms a mimic can take ----------
// Forms from the tier below, the current tier and the tier above are available
// (with plausibility penalties for the adjacent tiers — see stealthCheck).
// A form's minimum mass only gates it when it is higher than its own tier's starting
// mass (e.g. Giant forms, Chapel, Castle Gate, Lighthouse). Otherwise every form in the
// tier above would be unreachable, since a mimic is always below that tier's starting mass.
// The upper bound of baseMassRange is display/flavor only.

export function isFormMassGated(form: Form): boolean {
  return form.baseMassRange[0] > TIER_CONFIG[form.tier].massRange[0];
}

/**
 * The tier a mimic counts as, for its size: its own, unless something changes that. Thimblewood
 * shrinks it one tier (never below Minor). Every form-range and form-penalty rule treats the
 * mimic as this size, and so does a location's maxTier (an Apex mimic in Thimblewood fits where
 * a Grand one does). Anything else that changes a mimic's size belongs here.
 */
export function effectiveTier(character: { tier: Tier; currentAppearance?: AppearanceLike }): Tier {
  const idx = TIER_ORDER.indexOf(character.tier);
  return hasMagic(character.currentAppearance, "Thimblewood") ? TIER_ORDER[Math.max(0, idx - 1)] : character.tier;
}

/**
 * Which of a mimic's forms it may still carry at this size (tier, mass, variant unlocks, the
 * one-form-above limit, and seasonal forms only in season on `date`), in their current order.
 * Used after a tier-up or a Thimblewood change.
 */
export function formsStillAllowed<T extends { formId: string }>(
  forms: readonly T[], tier: Tier, mass: number, knowledge: FormKnowledge, date?: Date,
): T[] {
  const valid = getValidForms(tier, mass, knowledge, date);
  const kept: T[] = [];
  const keptForms: Form[] = [];
  for (const ref of forms) {
    const form = valid.find(f => f.id === ref.formId);
    if (form && canAddForm(keptForms, form, tier)) {
      kept.push(ref);
      keptForms.push(form);
    }
  }
  return kept;
}

// Only one of a mimic's forms may come from the tier above its own.
export const MAX_FORMS_ABOVE_TIER = 1;

/** How many forms a mimic can hold at once. */
export const MAX_FORMS = 3;

/** How many forms a new mimic chooses to start with. */
export const STARTING_FORMS = 2;

/** The parts of a form that decide which tier it counts as. */
type TieredForm = Pick<Form, "tier" | "holidayTiers" | "anySize">;

/**
 * The tier a form counts as for a mimic of `mimicTier`: a seasonal form open to that tier
 * counts as the mimic's own (no penalty, never "above"); any other form, its own tier.
 */
export function effectiveFormTier(form: TieredForm, mimicTier: Tier): Tier {
  // In the Author's Study, everything is the size the Author wants it: no form is above or below you
  if (form.anySize) return mimicTier;
  return form.holidayTiers?.includes(mimicTier) ? mimicTier : form.tier;
}

export function isFormAboveTier(form: TieredForm, mimicTier: Tier): boolean {
  return TIER_ORDER.indexOf(effectiveFormTier(form, mimicTier)) === TIER_ORDER.indexOf(mimicTier) + 1;
}

/** Whether `form` may be added to `selectedForms` without breaking the one-form-above rule. */
export function canAddForm(selectedForms: readonly TieredForm[], form: TieredForm, mimicTier: Tier): boolean {
  if (!isFormAboveTier(form, mimicTier)) return true;
  return selectedForms.filter(f => isFormAboveTier(f, mimicTier)).length < MAX_FORMS_ABOVE_TIER;
}

// ---------- variant forms ----------
// A variant (e.g. Grimoire, a variant of Book) is available whenever its base form is,
// once the mimic knows any one of its unlockedBy materials or traits. It shares its
// base form's burn and room modifiers; "forms used" counts it separately.

// Only ordinary forms: seasonal variants (e.g. the Harvest Feast Table) are unlocked by the
// date, not by learning (and Curiosity Cabinet can't wait for November).
export const VARIANT_FORMS: readonly Form[] = TIER_ORDER.flatMap(t => MASTER_FORMS[t]).filter(f => f.variantOf);

export function isVariantForm(form: Pick<Form, "variantOf">): boolean {
  return !!form.variantOf;
}

/**
 * What a mimic knows, for unlocking variant forms; its branch tier, for branch forms; and the
 * hidden forms it has found.
 */
export type FormKnowledge = Pick<MimicCharacter, "learnedMaterials" | "learnedTraits"> & Partial<Pick<MimicCharacter, "branchTier" | "unlockedForms">>;

// ---------- hidden forms ----------
// Never offered, and kept out of the Codex, until a mimic finds the secret that unlocks one (any
// mimic can find it, whatever its tier; it's offered like any form of its tier from then on). Each
// mimic keeps the list of the ones it has found (`unlockedForms`, by form id). Finding the first
// earns Hidden Depths.

/** Every hidden form. */
export const HIDDEN_FORMS: readonly Form[] = TIER_ORDER.flatMap(t => MASTER_FORMS[t]).filter(f => f.hidden);

/** The Treasure Map: tap at the room map three times, quickly, during a hunt. */
export const TREASURE_MAP: FormId = "minor_treasure_map";

/**
 * How each hidden form is found, and what's said when it is. (The Codex's traits page says the
 * traits every mimic starts with are "highlighted": highlighting a built-in trait there, which no
 * mimic can choose, gives the mimic picked in the Codex a form built around it. See HIDDEN_FORM_TRAITS.)
 */
export const HIDDEN_FORM_SECRETS: Readonly<Partial<Record<FormId, { readonly how: string; readonly line: string }>>> = {
  minor_treasure_map: {
    how: "Tap the room map three times, quickly, during a hunt",
    line: "🗺️ Something in the scribbles on the map catches your eye. You know a new shape: the Treasure Map! (Choose it next time you pick your forms.)",
  },
  standard_suit_of_armor: {
    how: "Highlight 'Cold to Touch' on the Codex's traits page",
    line: "🛡️ Cold to the touch, and empty inside. You know a new shape: the Suit of Armor! (Choose it next time you pick your forms.)",
  },
  lesser_ship_in_a_bottle: {
    how: "Finish a hunt aboard the Sinking Ship with the Bottle among your chosen forms",
    line: "🍾 You were a bottle in a ship. Now you can be a ship in a bottle. You know a new shape: the Ship in a Bottle! (Choose it next time you pick your forms.)",
  },
  standard_mirror: {
    how: "Give a new mimic a name that reads the same both ways",
    line: "🪞 A name that reads the same both ways. Look closely, and something looks back: you know a new shape, the Mirror!",
  },
  grand_aviary: {
    how: "Eat the Caged Harpy at the Prison of the Damned",
    line: "🦜 The Caged Harpy is gone, and her cage is yours. But why stop at one? Why not a whole aviary? You know a new shape: the Aviary! (Choose it next time you pick your forms.)",
  },
  greater_coffin: {
    how: "Eat one of the undead while wearing Gravecloth",
    line: "⚰️ It took you for one of its own, right up to the end. You know a new shape: the Coffin! (Choose it next time you pick your forms.)",
  },
  greater_iron_safe: {
    how: "Highlight 'Locked' on the Codex's traits page",
    line: "🔐 Something clicks, deep inside, like a dial finding its number. You know a new shape: the Iron Safe! (Choose it next time you pick your forms.)",
  },
};

/** The Bottle, an ordinary form: finish a Sinking Ship hunt with it among your forms and find the Ship in a Bottle. */
export const BOTTLE: FormId = "minor_bottle";
export const SHIP_IN_A_BOTTLE: FormId = "lesser_ship_in_a_bottle";
/** The Mirror: a mimic named with a palindrome starts with it (see isPalindromeName). */
export const MIRROR: FormId = "standard_mirror";

/**
 * A name that reads the same both ways: at least 3 letters, ignoring case, spaces and anything
 * that isn't a letter ("Otto", "Anna", "Hannah"; not "A", nor "Ab").
 */
export function isPalindromeName(name: string): boolean {
  const letters = [...name.toLowerCase()].filter(ch => /\p{L}/u.test(ch));
  return letters.length >= 3 && letters.join("") === [...letters].reverse().join("");
}

/** The hidden forms a new mimic starts with: the Mirror, for a palindrome name. */
export function startingHiddenForms(name: string): FormId[] {
  return isPalindromeName(name) ? [MIRROR] : [];
}

/**
 * The Aviary: eat the Caged Harpy, and keep her cage. Grand, so the mimics who meet her (Grand
 * and Apex, at the prison) can wear it.
 */
export const AVIARY: FormId = "grand_aviary";
/** The Coffin: eat one of the undead while wearing Gravecloth (it took you for one of its own). */
export const COFFIN: FormId = "greater_coffin";

/** Built-in traits that, highlighted on the Codex's traits page, give the mimic picked there a hidden form. */
export const HIDDEN_FORM_TRAITS: Readonly<Partial<Record<Trait, FormId>>> = {
  "Cold to Touch": "standard_suit_of_armor",
  "Locked": "greater_iron_safe",
};
/** How many taps, and within how long, unlock the Treasure Map. */
export const TREASURE_MAP_TAPS = { count: 3, withinMs: 1000 } as const;

/** Whether a mimic has found this hidden form (any other form: always true). */
export function isHiddenFormUnlocked(form: Pick<Form, "id" | "hidden">, knowledge?: Pick<FormKnowledge, "unlockedForms">): boolean {
  return !form.hidden || !!knowledge?.unlockedForms?.includes(form.id);
}

/**
 * A mimic finds a hidden form: its new list of hidden forms (by id), and the line to show; null
 * if it had already found it.
 */
export function unlockHiddenForm(
  character: Pick<MimicCharacter, "unlockedForms">, formId: FormId,
): { unlockedForms: FormId[]; line: string } | null {
  const form = HIDDEN_FORMS.find(f => f.id === formId);
  const have = character.unlockedForms ?? [];
  if (!form || have.includes(formId)) return null;
  return {
    unlockedForms: [...have, formId],
    line: HIDDEN_FORM_SECRETS[formId]?.line ?? `You know a new shape: the ${form.name}! (Choose it next time you pick your forms.)`,
  };
}

/** Whether a branch tier's own form (see Form.branches). */
export function isBranchForm(form: Pick<Form, "branches">): boolean {
  return !!form.branches;
}

/** Whether a mimic on `branch` (or none) may take this form: any ordinary one, a branch form only on its branch. */
export function branchAllows(form: Pick<Form, "branches">, branch: BranchTier | null | undefined): boolean {
  return !form.branches || (!!branch && form.branches.includes(branch));
}

/** A form's description, as told on `branch` (the Colossus is something different on each). */
export function formDescription(form: Pick<Form, "description" | "branchDescriptions">, branch?: BranchTier | null): string {
  return (branch && form.branchDescriptions?.[branch]) || form.description;
}

/** Whether the mimic knows any of the materials or traits that unlock this variant. */
export function isVariantUnlocked(form: Pick<Form, "unlockedBy">, knowledge: FormKnowledge): boolean {
  return (form.unlockedBy ?? []).some(x =>
    (ALL_MATERIALS as readonly string[]).includes(x)
      ? knowledge.learnedMaterials.includes(x as Material)
      : knowsTrait(knowledge, x as Trait));
}

/**
 * Ordinary forms whose tier and mass rules (and branch, for branch forms) allow them, ignoring
 * variant unlocks. Hidden forms only once found (`knowledge.unlockedForms`).
 */
function formsInRange(tierStr: Tier, massVal: number, knowledge?: Partial<Pick<FormKnowledge, "branchTier" | "unlockedForms">>): Form[] {
  const currentTierIndex = TIER_ORDER.indexOf(tierStr);
  if (currentTierIndex === -1) return [];
  const forms: Form[] = [];
  TIER_ORDER.forEach((tier, tierIndex) => {
    if (Math.abs(tierIndex - currentTierIndex) > 1) return;
    MASTER_FORMS[tier].forEach((form) => {
      if (isFormMassGated(form) && massVal < form.baseMassRange[0]) return;
      if (!branchAllows(form, knowledge?.branchTier)) return;
      if (!isHiddenFormUnlocked(form, knowledge)) return;
      forms.push(form);
    });
  });
  return forms;
}

// ---------- seasonal forms ----------
// Offered only while their holiday is in season (./holidays), and only to the tiers in
// holidayTiers, where they count as the mimic's own tier. When the season ends, the mimic
// loses the form (see expiredSeasonalForms); it's offered again next year.

/** Seasonal forms open to a mimic of this tier on `date` (none without a date). */
export function getSeasonalForms(tierStr: Tier, date?: Date): SeasonalForm[] {
  if (!date) return [];
  return SEASONAL_FORMS.filter(f => f.holidayTiers.includes(tierStr) && isInSeason(f.holiday, date));
}

/** The seasonal forms among `forms` whose season is over on `date`: the mimic loses these. */
export function expiredSeasonalForms<T extends { formId: string }>(forms: readonly T[], date: Date): SeasonalForm[] {
  return forms.flatMap(ref => {
    const form = SEASONAL_FORMS.find(f => f.id === ref.formId);
    return form && !isInSeason(form.holiday, date) ? [form] : [];
  });
}

/**
 * Takes away seasonal forms whose season is over, keeping the active form selected if it stays.
 * Null when nothing has expired. `message` is the notice to show the player.
 */
export function dropExpiredSeasonalForms<T extends { formId: string }>(
  forms: readonly T[], activeFormIndex: number, date: Date,
): { forms: T[]; activeFormIndex: number; lost: SeasonalForm[]; message: string } | null {
  const lost = expiredSeasonalForms(forms, date);
  if (lost.length === 0) return null;
  const activeId = forms[activeFormIndex]?.formId;
  const kept = forms.filter(f => !lost.some(l => l.id === f.formId));
  const lines = [...new Set(lost.map(f => f.holiday))].map(h => {
    const names = lost.filter(f => f.holiday === h).map(f => f.name);
    const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
    return `${HOLIDAYS[h].icon} ${HOLIDAYS[h].name} is over. Your ${list} ${plural(names.length, "shape slips", "shapes slip")} away until next ${seasonStart(h)}.`;
  });
  return {
    forms: kept,
    activeFormIndex: Math.max(0, kept.findIndex(f => f.formId === activeId)),
    lost,
    message: lines.join(" ") + (kept.length === 0 ? " Choose new forms before you hunt." : ""),
  };
}

/**
 * Forms a mimic can choose. Base forms by tier and mass; variant forms only when `knowledge`
 * is given and unlocks them (omit it, e.g. at character creation, for base forms only); branch
 * forms only when `knowledge` is on their branch; seasonal forms only when `date` is given and
 * they're in season.
 */
export function getValidForms(tierStr: Tier, massVal: number, knowledge?: FormKnowledge, date?: Date): Form[] {
  return [
    ...formsInRange(tierStr, massVal, knowledge).filter(f =>
      !isVariantForm(f) || (knowledge !== undefined && isVariantUnlocked(f, knowledge))),
    ...getSeasonalForms(tierStr, date),
  ];
}

/** Variants whose base form is in range but which the mimic hasn't unlocked yet (shown locked). */
export function getLockedVariants(tierStr: Tier, massVal: number, knowledge: FormKnowledge): Form[] {
  return formsInRange(tierStr, massVal, knowledge).filter(f => isVariantForm(f) && !isVariantUnlocked(f, knowledge));
}

// ---------- form tier penalties ----------
// Tier above: less mass stretched into a larger form, so the disguise is never quite
//   perfect (–2 Plausibility on stealth checks).
// Tier below: more mass crammed into a smaller form, so the mimic is restless
//   (–1 Patience, applied to everything Patience affects).

export function getFormTierPenalties(formTier: Tier, mimicTier: Tier): { plausibility: number; patience: number } {
  const delta = TIER_ORDER.indexOf(formTier) - TIER_ORDER.indexOf(mimicTier);
  return {
    plausibility: delta === 1 ? 2 : 0,
    patience: delta === -1 ? 1 : 0,
  };
}

// ---------- the Author's Study ----------
// A pocket dimension where everything is the size the Author wants it (see `study` on the
// location). The mimic chooses up to STUDY_FORMS of the forms it has worn before, Minor to
// Greater (the study can't hold a room, let alone a building), and wears them at its own tier, for
// that hunt only. The Author knows its favourites: a form it has rarely hunted in fools him more
// easily (studyObscurity).

/** How many forms the mimic takes into the Study. */
export const STUDY_FORMS = MAX_FORMS;
/** The tiers of form the Study can hold. */
export const STUDY_TIERS: readonly Tier[] = ["Minor", "Lesser", "Standard", "Greater"];
/** The Book: always on offer in the Study (it's the book you pulled to get there). */
export const STUDY_BOOK: FormId = "minor_book";

/**
 * The forms a mimic can take into the Study: every form it has worn (or carries now) that the
 * Study can hold (Minor to Greater; no seasonal or branch forms), and always the Book.
 */
export function studyFormChoices(character: Pick<MimicCharacter, "formsUsed" | "forms">): Form[] {
  const ids = new Set<string>([...(character.formsUsed ?? []), ...character.forms.map(f => f.formId), STUDY_BOOK]);
  return TIER_ORDER.flatMap(t => MASTER_FORMS[t])
    .filter(f => ids.has(f.id) && STUDY_TIERS.includes(f.tier) && !f.branches);
}

/**
 * How much more easily a form fools the Author, who knows which shapes the mimic favours: +2 for
 * one it has hunted in a quarter as often as its favourite (or less), +1 for half as often, else
 * nothing. Counted among the forms it can take in; with none hunted in yet, he knows nothing.
 */
export function studyObscurity(
  counts: Readonly<Partial<Record<string, number>>> | undefined, choices: readonly Pick<Form, "id">[], formId: string,
): number {
  const count = (id: string) => counts?.[id] ?? 0;
  const favourite = Math.max(0, ...choices.map(f => count(f.id)));
  const mine = count(formId);
  if (mine <= favourite / 4) return 2;
  if (mine <= favourite / 2) return 1;
  return 0;
}

/** The chosen forms, as borrowed for the Study: worn at the mimic's own tier, never saved. */
export function studyFormRefs(forms: readonly Form[]): MimicCharacter["forms"] {
  return forms.slice(0, STUDY_FORMS).map(f => ({ formId: f.id, name: f.name, tier: f.tier, learned: true, anySize: true as const }));
}

/**
 * The mimic as it plays a Study hunt: wearing the forms borrowed for it (see Hunt.studyForms) in
 * place of its own. Any other hunt (or none): the mimic as it is.
 */
export function withStudyForms<C extends Pick<MimicCharacter, "forms" | "activeFormIndex">>(
  character: C, hunt: { studyForms?: MimicCharacter["forms"]; studyFormIndex?: number } | null | undefined,
): C {
  return hunt?.studyForms ? { ...character, forms: hunt.studyForms, activeFormIndex: hunt.studyFormIndex ?? 0 } : character;
}
