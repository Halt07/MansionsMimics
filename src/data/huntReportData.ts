// ============================================================
// END-OF-HUNT REPORT
// What the world says about the hunt once it's over, written from the survivors' side:
// a Guild incident notice when the mimic was discovered, a missing-party notice when no one
// came back, a bard's verse when some did, and tavern gossip when the party just got bored.
// Some locations tell it their own way (see LOCATION_REPORTS), in the same four shapes.
// Pure and seeded, so the same hunt always reads the same (and tests can pin it down).
// ============================================================
import type { Tier } from "./vocabulary";
import { plural, the } from "./text";

/** How a hunt ended: found out, the party left, everyone dealt with, or (the Burning Gull) burned past bearing. */
export type HuntEnding = "discovered" | "abandoned" | "cleared" | "burnedUp";

/** Just the parts of a party member the report reads. */
export interface ReportPartyMember {
  readonly name: string;
  readonly isCompanion?: boolean;
  readonly isConsumed: boolean;
  readonly fled?: boolean;
  readonly isConverted?: boolean;
  readonly isDisappeared?: boolean;
  /** Froze to death (snowbound locations); isConsumed too if the mimic ate them after. */
  readonly isFrozen?: boolean;
  /** Roasted (isConsumed too if eaten after) or burned up by an eruption (the Tear in Time). */
  readonly isRoasted?: boolean;
  readonly isBurned?: boolean;
  /** Sank into the tar (the Tear in Time). */
  readonly isSunk?: boolean;
  /** Died of the plague (nothing anyone would eat). */
  readonly diedOfPlague?: boolean;
  /** AP bitten off them: if they were eaten, it was a bite at a time, not swallowed whole. */
  readonly biteAp?: number;
  /** In costume, `name` is the costume (all anyone knew them by); the same as trueName for a real monster. */
  readonly costume?: string;
  readonly trueName?: string;
  /** More than one of them (two Night Watchmen), if not just the name plus "s". */
  readonly pluralName?: string;
  /** Set on a prison guard (the stop on its round it was heading for): how the prison's reports tell guards from prisoners. */
  readonly patrolStep?: number;
}

export interface HuntReportInput {
  readonly ending: HuntEnding;
  /** Fixed per hunt, so the report doesn't reshuffle on re-render. */
  readonly seed: number;
  readonly locationName: string;
  /** The room the mimic was last in. */
  readonly lastRoom: string | null;
  /** The form the mimic was wearing at the end. */
  readonly formName: string | null;
  readonly tier: Tier;
  /** The mimic's own name: only bounty hunters know it. */
  readonly mimicName: string;
  readonly bounty: boolean;
  readonly peakSuspicion: number;
  /** Biggest single meal this hunt. */
  readonly biggestMeal: { readonly name: string; readonly ap: number } | null;
  readonly party: readonly ReportPartyMember[];
  /** Rival mimics devoured (nest hunts). */
  readonly mimicsDevoured: number;
  /** The Sinking Ship went down. */
  readonly sank: boolean;
  /** The Traveling Caravan: how its road ended (see Hunt.caravanEnd). */
  readonly caravan?: "arrived" | "leftBehind" | "devoured";
  /** The Feywild Market: bought and taken home, or the market closed at dawn (see Hunt.marketEnd). */
  readonly market?: "boughtHome" | "closed";
  /** Bought at the market by a visitor, and carried off to where the hunt ended. */
  readonly carriedOffBy?: string;
  /** The Endless Library: the Warlock was eaten in his study. */
  readonly warlockEaten?: boolean;
  /** For locations that tell their own story (LOCATION_REPORTS). */
  readonly locationId?: string;
  /** The volcano erupted this hunt (the Tear in Time): the tablet comes out scorched. */
  readonly erupted?: boolean;
  /** The Burning Gull: how it ended (see Hunt.fireEnd): carried out of the fire, or the roof came down. */
  readonly fire?: "carriedOut" | "burnedDown";
  /** The plague was here this hunt: the plague's own reports tell it (PLAGUE_REPORTS), not the Guild's. */
  readonly plague?: boolean;
  /** The Author's Study: how many lines of his entry on the mimic the Author wrote (see Hunt.entry). */
  readonly entry?: number;
}

export type HuntReportKind = "incident" | "missing" | "verse" | "gossip";

export interface HuntReport {
  readonly kind: HuntReportKind;
  /** Where it was found, e.g. "Nailed to the board at the Adventurers' Guild". */
  readonly postedAt: string;
  /** Small line above the title. */
  readonly heading: string;
  readonly title: string;
  readonly subtitle?: string;
  /** Label/value rows (notices). */
  readonly fields: readonly { readonly label: string; readonly value: string }[];
  /** Paragraphs (notices, gossip) or stanzas with "\n" line breaks (verse). */
  readonly body: readonly string[];
  readonly quote?: { readonly text: string; readonly by: string };
  readonly signoff?: string;
  /** A big rubber stamp across the notice. */
  readonly stamp?: string;
  /** What's pressed into the wax seal on a notice: the Guild's "G" unless it says otherwise (the Crown's 👑). */
  readonly seal?: string;
  /**
   * What it's on: paper (the default), a stone tablet (the Tear in Time, long before paper), or a
   * museum placard (the Long After, long after: by then the whole hunt is an exhibit).
   */
  readonly material?: "paper" | "stone" | "placard";
  /** Smeared with soot (the volcano erupted). */
  readonly scorched?: boolean;
  /** Pulled out of a fire (the Burning Gull): sooty, the edges burned brown and black. */
  readonly charred?: boolean;
  /** Still burning (burned up at the Gull): flames flicker round its edges. */
  readonly aflame?: boolean;
}

// ---------- helpers ----------

/** mulberry32: small seeded PRNG. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NUMBER_WORDS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
/** "Three" (capitalized) or the digits past twelve. */
export function numberWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** "a, b and c" */
function listOf(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** Past this many people, a report stops naming them and counts regiments. */
export const REGIMENT_SIZE = 8;

/**
 * People named in a report: their names ("the Herald and the Archmage"), or past REGIMENT_SIZE
 * (a siege can bring dozens), "a regiment", "two regiments"… about one for every REGIMENT_SIZE.
 */
export function namesOrRegiments(names: readonly string[]): string {
  return regiments(names.length) ?? listOf(names);
}

/** "A regiment", "Two regiments"… for more than REGIMENT_SIZE people; null for fewer (name or count them). */
export function regiments(people: number): string | null {
  if (people <= REGIMENT_SIZE) return null;
  const count = Math.max(1, Math.round(people / REGIMENT_SIZE));
  return count === 1 ? "A regiment" : `${numberWord(count)} regiments`;
}

const SIZE_BY_TIER: Record<Tier, string> = {
  Minor: "Small enough to sit on a shelf",
  Lesser: "About the size of a chest",
  Standard: "Large as a piece of furniture",
  Greater: "Large as a wardrobe, or larger",
  Grand: "The size of a room. Possibly the room itself",
  Apex: "The size of a building. Check the building",
};
const REWARD_BY_TIER: Record<Tier, number> = { Minor: 20, Lesser: 50, Standard: 120, Greater: 300, Grand: 800, Apex: 2500 };

const TAVERNS = ["the Gilded Tankard", "the Drowned Lantern", "the Three-Legged Stool", "the Honest Goblet", "the Sleeping Wyvern", "the Pilgrim's Lantern", "the Emerald Arrow", "the Pilgrim's Rest", "the Dancing Hearth", "the Laughing Smith", "the Merchant's Table", "the Wandering Tankard", "the Ivory Swan"];

// ---------- the report ----------

export function buildHuntReport(input: HuntReportInput): HuntReport {
  const rand = rng(input.seed);
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];

  const people = input.party.filter(a => !a.isCompanion);
  const devoured = people.filter(a => a.isConsumed);
  const vanished = people.filter(a => a.isDisappeared);
  const converted = people.filter(a => a.isConverted);
  // Frozen solid and left where they fell (eaten after, they count as devoured)
  const frozen = people.filter(a => a.isFrozen && !a.isConsumed);
  // Lost to an eruption: burned up, or roasted and left uneaten
  // ...or sunk in the tar
  const erupted = people.filter(a => a.isBurned || a.isSunk || (a.isRoasted && !a.isConsumed));
  // Taken by the plague (see Turn.plague)
  const plagueDead = people.filter(a => a.diedOfPlague && !a.isConsumed);
  const lost = devoured.length + vanished.length + frozen.length + erupted.length + plagueDead.length;
  // Anyone not eaten, vanished, frozen, roasted, burned or converted walked (or ran) out
  const survivors = people.filter(a => !a.isConsumed && !a.isDisappeared && !a.isConverted && !a.isFrozen && !a.isRoasted && !a.isBurned && !a.isSunk && !a.diedOfPlague);
  const witness = survivors.length ? pick(survivors).name : null;

  const form = input.formName ? input.formName.toLowerCase() : "furniture";
  const place = the(input.locationName);
  const tavern = pick(TAVERNS);
  const room = input.lastRoom;
  const meal = input.biggestMeal && input.biggestMeal.ap > 0 ? input.biggestMeal.name : null;
  const mealPerson = meal ? people.find(a => a.name === meal) : undefined;
  const mealWasPerson = !!mealPerson;
  // Eaten a bite at a time (a Minor mimic, or a giant too big to swallow), not swallowed whole
  const mealBitten = !!mealPerson?.biteAp;

  // Costumes that weren't (Spell or Sweet Street): a real werewolf among the party
  const realMonsters = people.filter(a => !!a.costume && a.costume === a.trueName);

  const ctx = { input, rand, pick, people, devoured, vanished, frozen, converted, burned: erupted, plagueDead, lost, survivors, witness, form, place, tavern, room, meal, mealWasPerson, mealBitten, realMonsters };

  const tell = (input.locationId && LOCATION_REPORTS[input.locationId]) || (input.plague ? PLAGUE_REPORTS : GUILD_REPORTS);
  if (input.ending === "burnedUp" && tell.burnedUp) return tell.burnedUp(ctx);
  if (input.ending === "discovered") return tell.incident(ctx);
  if (input.ending === "abandoned") return tell.gossip(ctx);
  return survivors.length > 0 ? tell.verse(ctx) : tell.missing(ctx);
}

/** One way of telling each ending. */
interface ReportTeller {
  incident: (c: Ctx) => HuntReport;
  missing: (c: Ctx) => HuntReport;
  verse: (c: Ctx) => HuntReport;
  gossip: (c: Ctx) => HuntReport;
  /** Burned up (the Burning Gull): the only place that can happen tells it its own way. */
  burnedUp?: (c: Ctx) => HuntReport;
}

type Ctx = {
  input: HuntReportInput;
  rand: () => number;
  pick: <T>(xs: readonly T[]) => T;
  people: readonly ReportPartyMember[];
  devoured: readonly ReportPartyMember[];
  vanished: readonly ReportPartyMember[];
  /** Froze to death and were left uneaten. */
  frozen: readonly ReportPartyMember[];
  converted: readonly ReportPartyMember[];
  /** Lost to fire (an eruption, the Burning Gull) or the tar, and not eaten. */
  burned: readonly ReportPartyMember[];
  /** Died of the plague. */
  plagueDead: readonly ReportPartyMember[];
  /** Everyone who didn't come back: devoured, vanished, frozen, burned, sunk or dead of the plague. */
  lost: number;
  survivors: readonly ReportPartyMember[];
  witness: string | null;
  form: string;
  place: string;
  tavern: string;
  room: string | null;
  meal: string | null;
  mealWasPerson: boolean;
  /** The biggest meal was a person eaten a bite at a time (not swallowed whole). */
  mealBitten: boolean;
  /** Party members whose costume was no costume at all. */
  realMonsters: readonly ReportPartyMember[];
};

function casualtyLine({ devoured, vanished, frozen, converted, plagueDead }: Ctx): string {
  const parts: string[] = [];
  if (devoured.length) parts.push(`${numberWord(devoured.length)} devoured`);
  if (vanished.length) parts.push(`${numberWord(vanished.length)} missing`);
  if (frozen.length) parts.push(`${numberWord(frozen.length)} frozen solid`);
  if (plagueDead.length) parts.push(`${numberWord(plagueDead.length)} taken by the plague`);
  if (converted.length) parts.push(`${numberWord(converted.length)} gone strange, praying to the furniture`);
  return parts.length ? listOf(parts.map((p, i) => (i ? lower(p) : p))) : "None, by the grace of the gods";
}

/** Discovered: the survivors made it to the Guild, and now everyone knows. */
function incidentNotice(c: Ctx): HuntReport {
  const { input, pick, form, place, witness, meal, mealWasPerson, mealBitten, survivors, lost } = c;
  const noticeNo = 100 + Math.floor(c.rand() * 900);
  const quotes = [
    `I'm telling you, the ${form} breathed.`,
    `It was a ${form}. It had teeth. A ${form} does not have teeth.`,
    `Don't sit on anything. Don't open anything. Don't trust the ${form}.`,
    `We all looked right at it. Every one of us. It looked back.`,
    `It was warm. Why was it warm?`,
    ...(meal && mealWasPerson
      ? [mealBitten ? `It went at ${the(meal)} a bite at a time. We heard every one.` : `It took ${the(meal)} whole. Just… folded around them.`]
      : []),
    ...(input.peakSuspicion >= 10 && lost === 0 ? [`It never touched us. It just knew we knew.`] : []),
  ];
  const threat = lost >= 3 || input.tier === "Grand" || input.tier === "Apex" ? "Extreme"
    : lost >= 1 || input.tier === "Greater" ? "Severe" : "Moderate";
  const reward = REWARD_BY_TIER[input.tier] * (input.bounty ? 3 : 1);

  const body = [
    `Members are advised to avoid ${place} until further notice. Those who must enter are to prod every ${form} with a ten-foot pole before touching it, sitting on it, or turning their back on it.`,
    ...(input.bounty ? [`The hunters engaged for this contract have returned without it. The bounty stands, and has been raised.`] : []),
    ...(c.vanished.length ? [`Note: something else may be living in there too. The witnesses disagree about how many there were.`] : []),
    ...(input.sank ? [`Survivors were pulled from the lifeboats at dawn. The wreck is not to be salvaged.`] : []),
  ];

  return {
    kind: "incident",
    postedAt: "Nailed to the board at the Adventurers' Guild",
    heading: `Adventurers' Guild · Incident Notice No. ${noticeNo}`,
    title: input.bounty ? "Wanted" : pick(["Danger: Mimic", "Beware of Mimic", "Mimic Sighted"]),
    subtitle: input.bounty ? `The mimic known as “${input.mimicName}”` : undefined,
    fields: [
      { label: "Location", value: `${input.locationName}${c.room ? `, the ${c.room}` : ""}` },
      { label: "Disguised as", value: input.formName ? pick([`An ordinary-looking ${form}`, `A ${form}`]) : "Unknown. It changed" },
      { label: "Size", value: SIZE_BY_TIER[input.tier] },
      { label: "Casualties", value: casualtyLine(c) },
      { label: "Survivors", value: survivors.length ? namesOrRegiments(survivors.map(s => the(s.name))) : "None reported" },
      { label: "Threat", value: threat },
      { label: "Reward", value: `${reward.toLocaleString("en-US")} crowns, on proof of destruction` },
    ],
    body,
    quote: witness ? { text: pick(quotes), by: the(witness) } : undefined,
    signoff: "By order of the Guildmaster",
    stamp: input.bounty ? "Bounty raised" : threat === "Extreme" ? "Do not engage" : "Avoid",
  };
}

/** Cleared, nobody left to tell it: just a missing-party notice. */
function missingNotice(c: Ctx): HuntReport {
  const { input, people, converted, pick, place, form } = c;
  const body = [
    `${numberWord(people.length)} went into ${place} and have not been seen since. Their gear has not turned up for sale. Their tab at ${c.tavern} remains unpaid.`,
    ...(converted.length ? [`${the(converted[0].name, true)} was found wandering the road, asking strangers whether they have heard the good news about the ${form}. They are not considered a reliable witness.`] : []),
    ...(input.mimicsDevoured ? [`Locals report the screaming from inside has stopped, which they had not expected to find more worrying.`] : []),
    ...(input.sank ? [`The ship they boarded has gone down. No lifeboats were recovered.`] : []),
    ...(input.caravan === "devoured" ? [`Their caravan was found standing on the road, the mule still in harness. Where it was bound, nobody can say.`] : []),
    ...(input.caravan === "arrived" ? [`Their caravan reached Lonmouth on time, short several passengers and, by the manifest, one crate over.`] : []),
    ...(input.caravan === "leftBehind" ? [`Their caravan reached Lonmouth without them. The Caravan Master says it waits for no one.`] : []),
    ...(input.warlockEaten ? [`The Warlock's study was found at last, empty. Readers report the library has stopped moving. Most of them are relieved.`] : []),
    ...(input.carriedOffBy ? [`The ${input.carriedOffBy} is asked to explain where the piece came from. The ${input.carriedOffBy} cannot be found either.`] : []),
    pick([
      `Anyone with information is asked to report to the Guild. Do not go looking yourself.`,
      `The Guild reminds members to sign out before entering a site, so we know where to stop looking.`,
      `Search parties will not be sent at this time.`,
    ]),
  ];
  return {
    kind: "missing",
    postedAt: "Pinned to the door of the Adventurers' Guild",
    heading: "Adventurers' Guild · Notice",
    title: plural(people.length, "Missing", "Missing Party"),
    subtitle: `Last seen entering ${place}`,
    fields: [
      { label: "Names", value: namesOrRegiments(people.map(p => the(p.name))) },
      ...(c.room ? [{ label: "Last heard from", value: `The ${c.room}` }] : []),
    ],
    body,
    signoff: "Filed by the Guild Clerk",
    stamp: "Unaccounted for",
  };
}

/** Cleared, and somebody got out to sing about it. */
function bardsVerse(c: Ctx): HuntReport {
  const { input, people, survivors, pick, form, place, room, meal, mealWasPerson, witness, lost } = c;
  const verbs = ["breathed", "blinked", "had teeth", "was smiling", "was hungry", "moved when no one looked", "was warm to the touch"];
  const out = survivors.length;
  const opening = out === people.length
    ? `${numberWord(people.length)} entered ${place}.\nAll ${lower(numberWord(out))} came out, and none will say a word\nexcept to swear the ${form} ${pick(verbs)}.`
    : `${numberWord(people.length)} entered ${place}.\n${numberWord(out)} came out, insisting the ${form} ${pick(verbs)}.`;

  const stanzas = [opening];
  if (meal && mealWasPerson) {
    stanzas.push(pick([
      `They sang of gold and glory,\nthey sang of steel and flame;\nthey did not sing about ${the(meal)},\nwho went in, and never came.`,
      `Raise a cup for ${the(meal)},\nwho went to look around;\nthey looked, and something looked back,\nand they were never found.`,
    ]));
  } else if (meal) {
    stanzas.push(`Not one of the party was eaten,\nthough ${the(meal).toLowerCase()} was, they say;\nand somehow that is worse, my friends,\nfor what does it eat the next day?`);
  }
  stanzas.push(pick([
    `So mind the ${form}, children,\nand mind the quiet chair;\n${room ? `the ${room} stood empty` : "the room stood empty"}\ntill something else was there.`,
    `Now never trust a ${form},\nhowever plain it seems;\n${the(survivors[0].name)} sleeps with a lamp lit\nand screams, some nights, in dreams.`,
  ]));
  if (input.mimicsDevoured) {
    stanzas.push(`And deeper in, the old ones hid,\n${numberWord(input.mimicsDevoured).toLowerCase()} more of the hungry kind;\nbut something hungrier came through\nand left not one behind.`);
  }
  if (input.market) {
    stanzas.push({
      boughtHome: `They sold it at the Feywild Market\nfor a song and a silver thread;\nthe buyer took it home that night,\nand the buyer's in it, instead.`,
      closed: `The market folded up at dawn\nlike mushrooms after rain;\nand something no one bought sat on\nthe cold hill, all in vain.`,
    }[input.market]);
  }
  if (input.warlockEaten) {
    stanzas.push(`He hid among the turning shelves\nwhere no one found the door;\nbut something learned the way the rooms\nwent round, and it found more.`);
  }
  if (input.carriedOffBy) {
    stanzas.push(`It came up from the fey folks' market,\nbought and carried far;\nso ask the ${input.carriedOffBy} where he got it,\nif you know where his bones are.`);
  }
  if (input.caravan) {
    stanzas.push({
      arrived: `The caravan came to Lonmouth\nwith one crate more than planned;\nthe Master counted twice, and frowned,\nand let the extra stand.`,
      leftBehind: `The wagons rolled on at morning,\nand none of them looked back;\nbut something sat at the roadside\nand watched them down the track.`,
      devoured: `The wagons stand on the empty road,\nthe mule still in its traces;\nwherever they were bound for, friends,\nthey never reached those places.`,
    }[input.caravan]);
  }
  if (input.sank) {
    stanzas.push(`The ship went down with all her gold,\nthe lifeboats pulled away;\nand something swam beneath them\nall the long way to the bay.`);
  }

  return {
    kind: "verse",
    postedAt: `Copied down at ${c.tavern}`,
    heading: lost ? "A Lament" : "A Ballad",
    title: `The ${input.formName ?? "Thing"} of ${the(input.locationName)}`,
    fields: [],
    body: stanzas,
    signoff: `As sung by ${witness ? the(witness) : "the survivors"}, for drinks. The bard admits the meter needs work.`,
  };
}

/** Abandoned: they got bored and left. The tavern's take depends on how close they came. */
function tavernGossip(c: Ctx): HuntReport {
  const { input, pick, form, place, witness, lost, meal, mealWasPerson } = c;
  const who = witness ? the(witness) : "one of them";
  const lines: string[] = [
    pick([
      `“Went all the way out to ${place} and found nothing. Not a coin, not a ghost. Just dust.”`,
      `“That lot from ${place}? Came back empty-handed and in a mood. Drinking on credit, too.”`,
      `“They say ${place} is cleaned out. Nothing left in there worth the walk.”`,
    ]),
  ];
  if (input.peakSuspicion >= 7) {
    lines.push(pick([
      `“${who.charAt(0).toUpperCase() + who.slice(1)} won't go back, though. Swears the ${form} was watching. Swears it on their mother.”`,
      `“Ask ${who} about the ${form}. Go on. Watch them go pale.”`,
    ]));
  } else if (input.peakSuspicion >= 4) {
    lines.push(`“Though ${who} keeps saying the ${form} was in a different spot on the way out. Had too much, if you ask me.”`);
  } else {
    lines.push(`“Dullest job of the season, ${who} reckons. Sat on a ${form} for an hour and nothing happened.”`);
  }
  if (lost) {
    lines.push(meal && mealWasPerson
      ? `“Came back one short, mind. Said ${the(meal)} must've wandered off. Wandered off. In there.”`
      : `“Came back short, mind. Nobody wants to talk about that part.”`);
  } else if (meal) {
    lines.push(`“Funny thing — not a ${meal.toLowerCase()} left in the whole place. Not one. Where'd they all go?”`);
  }
  return {
    kind: "gossip",
    postedAt: `Overheard at ${c.tavern}`,
    heading: "Tavern Talk",
    title: `Nothing in ${the(input.locationName)}`,
    fields: [],
    body: lines,
    signoff: "Scrawled on the back of a bar tab",
  };
}

const GUILD_REPORTS: ReportTeller = { incident: incidentNotice, missing: missingNotice, verse: bardsVerse, gossip: tavernGossip };

// ---------- the plague: wherever it is, the plague tells the hunt, not the Guild ----------
// The Board of Health's quarantine notice when the mimic is found out, the Bill of Mortality (the
// week's dead; "Lord have mercy" was what they wrote on a plague house's door) when nobody's left, the children's rhyme when someone got
// away, and talk at the town well when the party gave up. See Turn.plague.

/** The plague doctors in the party (they never catch it). */
const doctorsOf = (people: readonly ReportPartyMember[]) => people.filter(p => p.name === "Plague Doctor");

/** Found out: the Board of Health has the place shut up, with something inside that isn't sick. */
function plagueQuarantine(c: Ctx): HuntReport {
  const { input, pick, form, place, room, witness, plagueDead, devoured, survivors, meal, mealWasPerson } = c;
  const quotes = witness === "Plague Doctor" ? [
    `I have seen every sign of the plague there is. A ${form} with a fever is not one of them.`,
    `It sweated. Furniture does not sweat.`,
    `I burned the dead, and it watched me do it.`,
  ] : [
    `Everyone in there was coughing. Except the ${form}. The ${form} was breathing.`,
    `We thought it was the fever talking. Then the ${form} moved.`,
    `The doctor said not to touch anything. I'm glad I listened.`,
    ...(meal && mealWasPerson ? [`${the(meal, true)} was sick, aye. But the plague doesn't leave nothing behind.`] : []),
  ];
  return {
    kind: "incident",
    postedAt: `Nailed to the door of ${place}, under a red cross`,
    heading: "By Order of the Board of Health",
    title: pick(["Shut Up for the Plague", "Quarantine", "Something in the Plague House"]),
    subtitle: "Shut up for the sickness, and for whatever is in there with it",
    fields: [
      { label: "Where", value: room ? `${place}, the ${room}` : place },
      { label: "Seen as", value: input.formName ? `A ${form}. Not sick. Not a ${form} either` : "Unknown. It changed" },
      { label: "Size", value: SIZE_BY_TIER[input.tier] },
      { label: "Taken by the plague", value: plagueDead.length ? numberWord(plagueDead.length) : "None, this time" },
      { label: "Taken by something else", value: devoured.length ? numberWord(devoured.length) : "None" },
      { label: "Got out", value: survivors.length ? namesTogether(survivors) : "Nobody" },
      { label: "Reward", value: `${REWARD_BY_TIER[input.tier].toLocaleString("en-US")} crowns, to whoever will go in` },
    ],
    body: [
      `Nobody is to go in or come out until the Board says so. Anything carried out of ${place} is to be burned, furniture first.`,
      pick([
        `The plague doctors ask that anything which seems to be watching them be reported, and not approached.`,
        `The Board reminds the town that the plague takes people. It does not take them whole.`,
      ]),
    ],
    quote: witness ? { text: pick(quotes), by: the(witness) } : undefined,
    signoff: "By order of the Board of Health",
    stamp: "Quarantine",
    seal: "✚",
  };
}

/** Cleared, nobody left: the week's Bill of Mortality. Some of the dead were the plague's; some weren't. */
function plagueBill(c: Ctx): HuntReport {
  const { pick, place, plagueDead, devoured, people, form } = c;
  const doctors = doctorsOf(people);
  return {
    kind: "missing",
    postedAt: "Posted at the church door with the week's Bill of Mortality",
    heading: "A Bill of Mortality",
    title: `The Dead at ${place}`,
    subtitle: `${numberWord(people.length)} in the house. None left`,
    fields: [
      { label: "Of the plague", value: countAndNames(plagueDead) },
      { label: "Of causes unknown", value: countAndNames(devoured.filter(d => !doctors.includes(d))) },
      ...(doctors.length ? [{ label: "Of the doctors", value: "Missing. Only the mask was found, empty" }] : []),
    ],
    body: [
      `The bearers came with the cart at nightfall. ${plagueDead.length ? `What the plague took, the doctors had already burned.` : `There was nobody for the plague to take.`}${devoured.length ? ` Of the rest, there was nothing to carry out.` : ""}`,
      pick([
        `The house is shut up and marked. Its furniture is to be burned, the ${form} with it, when someone can be found to do it.`,
        `The Board notes that the plague does not usually leave the beds empty and the doors bolted from inside.`,
        `“Bring out your dead,” called the bearer. There were none left to bring.`,
      ]),
    ],
    signoff: "Entered by the Parish Clerk",
    stamp: "Lord have mercy",
    seal: "✚",
  };
}

/** Cleared, and someone got away: the children's rhyme about it (Ring Around the Rosy, near enough). */
function plagueRhyme(c: Ctx): HuntReport {
  const { pick, form, plagueDead, devoured, survivors } = c;
  const stanzas = [
    `Ring around the ${form},\na pocket full of posies;\na-tishoo! a-tishoo!\nwe all fall down.`,
  ];
  if (plagueDead.length) {
    stanzas.push(`${numberWord(plagueDead.length)} fell down coughing\nand never got up again;\nthe doctor came with his torch at night\nand burned ${plural(plagueDead.length, "them", "them all")} to ash.`);
  }
  if (devoured.length) {
    stanzas.push(`${numberWord(devoured.length)} fell down quiet,\nwithout a cough or sneeze;\nthe ${form} sat a little heavier\nand settled at its ease.`);
  }
  stanzas.push(pick([
    `Ring around the ${form},\ndon't sit down and doze;\n${plural(survivors.length, "one of us", `${lower(numberWord(survivors.length))} of us`)} got away,\nand that's all anyone knows.`,
    `Ring around the ${form},\nmind it when you pass;\nashes, ashes,\nwe all fall down.`,
  ]));
  return {
    kind: "verse",
    postedAt: "Sung by the children in the lane, holding hands in a ring",
    heading: "A Children's Rhyme",
    title: "Ring Around the Rosy",
    fields: [],
    body: stanzas,
    signoff: "Their mothers would rather they sang something else.",
  };
}

/** Abandoned: the party gave up and went home, plague and all. Talk at the town well. */
function plagueGossip(c: Ctx): HuntReport {
  const { input, pick, form, place, witness, plagueDead } = c;
  const who = witness ? the(witness) : "one of them";
  return {
    kind: "gossip",
    postedAt: "Overheard at the town well",
    heading: "Talk at the Well",
    title: "Back from the Plague House",
    fields: [],
    body: [
      pick([
        `“They came back from ${place} and nobody would stand near them. Can you blame us?”`,
        `“Went in for treasure and came out coughing. Serves them right, my mother says.”`,
      ]),
      plagueDead.length
        ? `“${numberWord(plagueDead.length)} didn't come back at all. The doctor burned them where they fell.”`
        : `“All of them back, and only coughing. Lucky.”`,
      input.peakSuspicion >= 6
        ? `“${who.charAt(0).toUpperCase() + who.slice(1)} won't stop on about a ${form} that wasn't sick when everyone else was. Fever dreams, the doctor says.”`
        : `“Burn the lot, I say. The house, the beds, that ${form}. Burn it all.”`,
    ],
    signoff: "Told at arm's length, with a cloth over the mouth",
  };
}

const PLAGUE_REPORTS: ReportTeller = { incident: plagueQuarantine, missing: plagueBill, verse: plagueRhyme, gossip: plagueGossip };

// ---------- the Author's Study: the Author writes it up himself ----------
// His finished Codex entry on the mimic when it's found out (finished from his notes by a copyist
// if he was eaten), the unfinished entry when nobody's left, the story as Anansi tells it (every
// story is his) when someone got away, and a note in the margin when they all gave up.

/** What the Author has written about the mimic, a line at a time, in the order he writes them. */
function entryLines(c: Ctx): string[] {
  const { form, room, input } = c;
  const Form = form.charAt(0).toUpperCase() + form.slice(1);
  return [
    `${Form}${room ? `, ${room}` : ""}. Was not here last week. I would remember.`,
    `Sits very still. Too still: nothing that has never moved needs to try so hard.`,
    `${SIZE_BY_TIER[input.tier]}. Fits in here all the same. Everything does, in here.`,
    `The cat will not sit on it. The cat sits on everything.`,
    `When I look away, it is somewhere slightly different. When I look back, it isn't.`,
    `Copyists report pages going missing near it. Also a copyist.`,
    `Wore some other shape once, I'm sure of it. I have seen this one before, in my dreams.`,
    `Conclusion: a mimic. Do not sit on it. Do not turn your back on it. Do not`,
  ];
}

/** Found out: the entry is written, and signed. */
function studyEntry(c: Ctx): HuntReport {
  const { pick, input, people, form } = c;
  const authorEaten = people.some(p => p.name === "The Author" && p.isConsumed);
  const lines = entryLines(c);
  const Form = form.charAt(0).toUpperCase() + form.slice(1);
  return {
    kind: "incident",
    postedAt: "Bound into the next edition of the Codex of Forms",
    heading: "The Codex of Forms · A New Entry",
    title: `The Mimic Seen as a ${Form}`,
    subtitle: authorEaten ? "Completed from the Author's notes, by his copyist" : "Observed in my own study, at my own desk, with my own eyes",
    fields: [
      { label: "Seen as", value: input.formName ? `A ${form}. It was not a ${form}` : "Something. It changed" },
      { label: "Size", value: SIZE_BY_TIER[input.tier] },
      { label: "Seen in", value: c.room ? `The Author's Study, the ${c.room}` : "The Author's Study" },
      { label: "Danger", value: pick(["Considerable", "Extreme. Keep the cat away", "Do not sit on it"]) },
      // Besides the Author, who's writing it
      { label: "Also there", value: c.survivors.some(p => p.name !== "The Author") ? namesTogether(c.survivors.filter(p => p.name !== "The Author")) : "Nobody, by the end" },
    ],
    body: [
      ...lines.slice(0, 4),
      authorEaten
        ? `Here the Author's notes stop. We have finished the entry from them as best we can, and we are keeping to the copying room.`
        : `Entry complete. It knows I have written it. I can hear it thinking about the next edition.`,
    ],
    signoff: authorEaten ? "Finished by the copyist, with apologies" : "The Author",
    stamp: "Recorded",
    seal: "✒️",
  };
}

/** Cleared, nobody left: the entry, never finished. */
function studyUnfinished(c: Ctx): HuntReport {
  const { input, people } = c;
  const written = Math.max(1, Math.min(input.entry ?? 1, 8));
  const lines = entryLines(c).slice(0, written);
  return {
    kind: "missing",
    postedAt: "Found open on the Author's desk, the quill still wet",
    heading: "The Codex of Forms · An Unfinished Entry",
    title: "Entry, Unfinished",
    subtitle: `${numberWord(people.length)} in the study. The ink's still wet, and nobody's here`,
    fields: [
      { label: "Lines written", value: `${numberWord(written)} of eight` },
      { label: "Last seen", value: c.room ? `The ${c.room}` : "Somewhere in the study" },
    ],
    body: [
      ...lines,
      lines.length < 8 ? `The rest of the page is blank.` : `The last line stops halfway.`,
    ],
    signoff: "Nobody signed it",
    stamp: "Unfinished",
    seal: "✒️",
  };
}

/** Cleared, someone got away: the story, as Anansi tells it (he owns every story there is). */
function studyAnansi(c: Ctx): HuntReport {
  const { pick, form, devoured, survivors } = c;
  const told = survivors.some(s => s.name === "Anansi");
  return {
    kind: "verse",
    postedAt: told ? "Told by Anansi, to anyone who'll sit still for it" : "Told by Anansi, who wasn't there, which has never stopped him",
    heading: "One of Anansi's Stories",
    title: `How the ${form.charAt(0).toUpperCase() + form.slice(1)} Ate the Author's Study`,
    fields: [],
    body: [
      `Once, when all the stories were already mine, a scholar thought he could write one of his own. He wrote about the things that pretend to be furniture, and he wrote it all down in a great book, and he was very proud.`,
      `So one of them came to his study, dressed as a ${form}, to see what he had written about it. And it sat very still, and he wrote, and it sat, and he wrote.`,
      devoured.length
        ? `By the end, ${lower(numberWord(devoured.length))} of them had gone into the ${form}, and not one came out. The book was never finished. ${survivors.length === 1 ? "Only one" : `Only ${lower(numberWord(survivors.length))}`} got away to tell it.`
        : `And in the end nobody went into the ${form} at all, and the book was never finished, and everyone went home wondering.`,
      pick([
        `And that is why you should never write down a story without asking whose it is. They are all mine. Even that one.`,
        `And that is how it happened. And if it didn't happen that way, it is still how I tell it.`,
      ]),
    ],
    signoff: told ? "Every word true, says Anansi. Most of them, anyway." : "Anansi wasn't there. He tells it anyway.",
  };
}

/** Abandoned: the Author gave up for the night, and left a note in the margin. */
function studyMargin(c: Ctx): HuntReport {
  const { input, form, pick } = c;
  return {
    kind: "gossip",
    postedAt: "Scribbled in the margin of the Codex",
    heading: "A Note in the Margin",
    title: "To Be Continued",
    fields: [],
    body: [
      input.peakSuspicion >= 6
        ? `“Something in the study keeps moving when I'm not looking. I think it's the ${form}. I will write it up tomorrow, when I'm braver.”`
        : `“Quiet night. Copied four pages. Lost one. The ${form} in the corner seemed to be reading over my shoulder.”`,
      pick([`“Remind me to ask the cat.”`, `“Must find out who keeps moving the furniture.”`, `“The book imp swears it wasn't him. For once, I believe it.”`]),
    ],
    signoff: "In the Author's hand, smaller and smaller toward the edge",
  };
}

const STUDY_REPORTS: ReportTeller = { incident: studyEntry, missing: studyUnfinished, verse: studyAnansi, gossip: studyMargin };

// ---------- Spell or Sweet Street ----------
// The village tells this one, not the Guild: notices from the Mayor's door, a rhyme the children
// skip to, and talk at the baker's. Everyone is named by their costume, since that's all the
// village ever saw.

/** "a werewolf", "an ogre" */
const aOrAn = (noun: string) => /^the\s/i.test(noun) ? the(noun) : `${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}`;

/** Discovered: the Mayor cancels spell-or-sweeting. */
function streetNotice(c: Ctx): HuntReport {
  const { input, pick, form, witness, survivors, lost, room, realMonsters, meal, mealWasPerson } = c;
  const reward = REWARD_BY_TIER[input.tier];
  const quotes = [
    `I said ‘spell or sweet’ and the ${form} said ‘sweet.’ It wasn't asking.`,
    `I reached in for a sweet and it closed on my wrist.`,
    `Nobody on this street owns a ${form}. Nobody. I asked.`,
    `It had a bowl of sweets. Why would it need a bowl of sweets?`,
    ...(meal && mealWasPerson ? [`${the(meal, true)} went up the step ahead of me. Then there wasn't a ${meal.replace(/^The /, "")} any more.`] : []),
  ];
  return {
    kind: "incident",
    postedAt: "Nailed to the door of the Mayor's House",
    heading: "By Order of the Mayor · Village Notice",
    title: pick(["Spell or Sweet Is Cancelled", "Do Not Knock", "Mind the Doorstep"]),
    subtitle: `Something on ${input.locationName} was handing out more than sweets`,
    fields: [
      { label: "Where", value: room ? `The ${room}` : "Somewhere on the lane" },
      { label: "Looked like", value: input.formName ? `A ${form}. It was not a decoration` : "Something on a doorstep" },
      { label: "Size", value: SIZE_BY_TIER[input.tier] },
      { label: "Taken", value: lost ? `${numberWord(lost)}, sweet bags and all` : "Nobody, this time" },
      { label: "Got home", value: survivors.length ? namesOrRegiments(survivors.map(s => the(s.name))) : "Nobody" },
      { label: "Reward", value: `${reward.toLocaleString("en-US")} crowns and the Mayor's own pumpkin` },
    ],
    body: [
      `Spell-or-sweeting on the lane is cancelled until further notice. Households are to leave nothing on the step, answer nothing that knocks, and count their furniture before bed.`,
      ...(input.formName ? [`Any ${form} found on a doorstep is to be left alone. It is not full of sweets.`] : []),
      ...(realMonsters.length ? [`The Mayor also wishes it known that ${the(realMonsters[0].name)} was not anybody's cousin in a costume, and that next year costumes will be checked at the gate.`] : []),
    ],
    quote: witness ? { text: pick(quotes), by: the(witness) } : undefined,
    signoff: "By order of the Mayor (and the Guild, who were very firm about it)",
    stamp: "No sweets",
  };
}

/** Cleared, nobody left: the lane went quiet. */
function streetMissing(c: Ctx): HuntReport {
  const { pick, people, room, realMonsters, form } = c;
  const eatenReal = realMonsters.filter(a => a.isConsumed);
  return {
    kind: "missing",
    postedAt: "Tacked to the lamppost at the end of the lane",
    heading: "Village Notice",
    title: "No More Spell or Sweeters",
    subtitle: "The lane went quiet long before midnight",
    fields: [
      { label: "Last seen dressed as", value: listOf(people.map(p => aOrAn(p.name))) },
      ...(room ? [{ label: "Last door knocked", value: `The ${room}` }] : []),
    ],
    body: [
      `${numberWord(people.length)} went door to door on Spell or Sweet Street and never reached the end of it. Their sweet bags were found on ${room ? `the step of the ${room}` : "a doorstep"}, still full.`,
      // On All Hallows' Eve, a whole party vanishing looks a lot like a prank
      pick([
        `Half the village is sure it's a prank: that they're all hiding behind the ${pick(["Crooked House", "Candlemaker's House", "old tree on the green"])}, waiting to jump out. The other half has stopped laughing.`,
        `The Baker says it's a joke and they'll all leap out of a hedge come morning. The Baker has been saying that for three days.`,
        `Some on the lane think they're hiding to give everyone a fright. If so, it's a very good prank. Nobody has found them, and nobody has stopped looking over their shoulder.`,
      ]),
      ...(eatenReal.length ? [`Under the ${eatenReal[0].name} costume, the search party swears, there was no person at all. Just ${aOrAn(eatenReal[0].name.toLowerCase())}. Nobody can explain where that went either.`] : []),
      pick([
        `Children are to be home before the lanterns go out. Grown-ups too.`,
        `Next year the village will be handing out sweets from the windows. Doors stay shut.`,
        `Whoever left the ${form} on the step is asked to come and collect it. Carefully.`,
      ]),
    ],
    signoff: "Posted by the Lamplighter, who saw nothing and would like that noted",
    stamp: "Never came home",
  };
}

/** Cleared, someone got home: the children make a rhyme of it. */
function streetRhyme(c: Ctx): HuntReport {
  const { pick, form, meal, mealWasPerson, survivors, realMonsters, people } = c;
  const stanzas = [
    pick([
      `Spell or sweet, spell or sweet,\nknock on every door on the street;\nbut if the ${form} opens wide,\nyou're the sweet it takes inside.`,
      `Spell or sweet, knock knock knock,\nwho's on the step at twelve o'clock?\nNot a pumpkin, not a cat,\njust a ${form}. Fancy that.`,
    ]),
  ];
  if (meal && mealWasPerson) {
    stanzas.push(`${the(meal, true)} knocked, ${the(meal)} went in,\n${the(meal)} didn't come out again.`);
  }
  const realSurvivor = realMonsters.find(a => !a.isConsumed);
  const realEaten = realMonsters.find(a => a.isConsumed);
  if (realSurvivor) {
    stanzas.push(`And ${the(realSurvivor.name)}? Nobody asks.\nNot every one of them wore a mask.`);
  } else if (realEaten) {
    stanzas.push(`${the(realEaten.name, true)} was real, and the ${form} was too;\none ate the other. Which one are you?`);
  }
  stanzas.push(survivors.length === people.length
    ? `All of them came home, bags heavy with treats,\nand not one has gone out since on those streets.`
    : `${numberWord(survivors.length)} came home, bags heavy with treats.\nThe rest are still knocking, somewhere on the street.`);
  return {
    kind: "verse",
    postedAt: "Chanted in the schoolyard the morning after",
    heading: "A Skipping Rhyme",
    title: "Spell or Sweet",
    fields: [],
    body: stanzas,
    signoff: "Every child on the lane knows it. None of them will say who taught them.",
  };
}

/** Abandoned: talk at the baker's. */
function streetGossip(c: Ctx): HuntReport {
  const { input, pick, form, witness, room, lost, meal, mealWasPerson, realMonsters } = c;
  const who = witness ? the(witness) : "one of them";
  const lines = [
    pick([
      `“Hardly anyone came knocking this year. More sweets for me.”`,
      `“They got bored halfway down the lane and went home. In my day we did the whole street.”`,
      `“Quiet night. Someone had put out a ${form}, and that was about the most exciting thing on the lane.”`,
    ]),
  ];
  if (input.peakSuspicion >= 7) {
    lines.push(`“${who.charAt(0).toUpperCase() + who.slice(1)} swears the ${form}${room ? ` on the ${room} step` : ""} asked them for a sweet. Asked them.”`);
  } else if (input.peakSuspicion >= 4) {
    lines.push(`“Somebody's ${form} kept turning up on a different doorstep. Kids, I expect.”`);
  } else {
    lines.push(`“Lovely costumes, though. That ${witness ?? "Bedsheet Ghost"} was very convincing.”`);
  }
  const realLeft = realMonsters.find(a => !a.isConsumed);
  if (realLeft) {
    lines.push(`“Did you see ${the(realLeft.name)}? Very convincing. Didn't eat a single sweet, mind. Kept looking at the neighbours.”`);
  }
  if (lost) {
    lines.push(meal && mealWasPerson
      ? `“Came back one short, mind. Said ${the(meal)} must have gone home early. Nobody's seen them go home.”`
      : `“Came back short, mind. Nobody wants to say who.”`);
  }
  return {
    kind: "gossip",
    postedAt: "Overheard at the Baker's House",
    heading: "Village Talk",
    title: "A Quiet All Hallows' Eve",
    fields: [],
    body: lines,
    signoff: "Told over the counter, with a free biscuit",
  };
}

// ---------- the Burning Gull: Lonmouth tells it, and every page of it smells of smoke ----------
// The Harbor Watch's fire report, the Fire Warden's list of the lost, a song on the docks (to the
// tune of the old one about the lantern and the cow), talk at the Fish Market, and a salvage notice
// for the thing that crawled out of the ashes. All of it charred; the salvage notice still burning.

const charred = (report: Omit<HuntReport, "charred">, aflame = false): HuntReport => ({ ...report, charred: true, ...(aflame ? { aflame } : {}) });

/**
 * People named in a Gull report, the same ones together: "the Fishwife and two Harbor Fire
 * Wardens" (the rescuers come in more than once), or past REGIMENT_SIZE, regiments.
 */
function namesTogether(people: readonly ReportPartyMember[]): string {
  const groups = new Map<string, ReportPartyMember[]>();
  people.forEach(p => groups.set(p.name, [...(groups.get(p.name) ?? []), p]));
  const named = [...groups.values()].map(same => same.length === 1
    ? the(same[0].name)
    : `${lower(numberWord(same.length))} ${plural(same.length, same[0].name, same[0].pluralName)}`);
  return regiments(people.length) ?? listOf(named);
}

/** "Three: the Fishwife and two Harbor Fire Wardens" (or just the count, past a regiment). */
const countAndNames = (people: readonly ReportPartyMember[]) =>
  people.length ? `${numberWord(people.length)}: ${namesTogether(people)}` : "None";

/** Found out in the fire: the Watch has its own ideas about how it started. */
function gullFireReport(c: Ctx): HuntReport {
  const { input, pick, form, witness, burned, devoured, survivors, room, meal, mealWasPerson } = c;
  const quotes = [
    `It was the only thing in the taproom that wasn't on fire.`,
    `I went back in to save it. It had other ideas.`,
    `Lanterns don't jump off bars on their own. Something knocked it.`,
    `I've drunk at the Gull twenty years. It never had a ${form}.`,
    `The smoke parted, and the ${form} was looking at me.`,
    ...(meal && mealWasPerson ? [`${the(meal, true)} was beating at the flames right next to it. Then they weren't.`] : []),
  ];
  return charred({
    kind: "incident",
    postedAt: "Nailed, a little scorched, to the door of the Harbor Watch house",
    heading: "Lonmouth Harbor Watch · Fire Report",
    title: pick(["The Gull Fire Was No Accident", "Something in the Smoke", "Arson at the Salted Gull"]),
    subtitle: "Cause of the fire: a lantern. Cause of everything else: a mimic",
    fields: [
      { label: "Where", value: `The Salted Gull${room ? `, the ${room}` : ""}` },
      { label: "Seen as", value: input.formName ? `A ${form}. It was not on the Landlord's inventory` : "Unknown. It changed" },
      { label: "Size", value: SIZE_BY_TIER[input.tier] },
      { label: "Lost to the fire", value: countAndNames(burned) },
      { label: "Not found at all", value: countAndNames(devoured) },
      { label: "Got out", value: survivors.length ? namesTogether(survivors) : "Nobody" },
      { label: "Reward", value: `${REWARD_BY_TIER[input.tier].toLocaleString("en-US")} crowns, and a free drink once the Gull is rebuilt` },
    ],
    body: [
      `The Watch reminds Lonmouth that in a fire you carry out people first and furniture second. Anything valuable-looking standing where it shouldn't is to be left to burn.`,
      ...(input.fire === "carriedOut" ? [`Whoever carried a ${form} out of the Gull that night is asked to come forward. If they can.`] : []),
    ],
    quote: witness ? { text: pick(quotes), by: the(witness) } : undefined,
    signoff: "By order of the Captain of the Watch",
    stamp: "Let it burn",
    seal: "⚓",
  });
}

/** Cleared, nobody got out: the Fire Warden's list of the lost. */
function gullLost(c: Ctx): HuntReport {
  const { input, pick, people, burned, devoured, form, room } = c;
  return charred({
    kind: "missing",
    postedAt: "Pinned to the board outside the Harbor Fire Warden's",
    heading: "Office of the Harbor Fire Warden",
    title: "Lost in the Gull Fire",
    subtitle: `${numberWord(people.length)} went in. Nobody came out`,
    fields: [
      { label: "Names", value: namesTogether(people) },
      { label: "Found in the ashes", value: burned.length ? numberWord(burned.length) : "Nobody" },
      { label: "Never found", value: devoured.length ? numberWord(devoured.length) : "Nobody" },
    ],
    body: [
      `The Warden's men raked the ashes of the Salted Gull for three days. They found the bar, the brass taps, ${burned.length ? `and what the fire left of ${lower(numberWord(burned.length))} souls` : "and nobody"}. ${devoured.length ? `Of the other ${lower(numberWord(devoured.length))}, not so much as a buckle.` : ""}`.trim(),
      ...(input.fire === "carriedOut" ? [`One thing was carried out of the fire that night: a ${form}, by the look of it. Whoever carried it has not been seen since either.`] : []),
      ...(input.fire === "burnedDown" ? [`The roof came down a little before dawn${room ? `, last over the ${room}` : ""}.`] : []),
      pick([
        `Lonmouth is asked to check its lanterns before bed. And its furniture.`,
        `A collection is being taken for the Landlord's widow, or the Landlord, if anyone finds him.`,
        `The Warden reminds the town that buckets are kept by the Fish Market for a reason.`,
      ]),
    ],
    signoff: "Filed by the Harbor Fire Warden",
    stamp: "Lost to the fire",
  });
}

/** Cleared, and someone got out: they sing about it on the docks (to an old tune about a lantern). */
function gullSong(c: Ctx): HuntReport {
  const { input, pick, form, burned, devoured, survivors, meal, mealWasPerson } = c;
  const stanzas = [
    `Late last night, when Lonmouth was abed,
a lantern tumbled over, at the Gull they said;
and when the oil went running, the ${form} winked and said,
“There'll be a hot time at the tavern tonight!”`,
    `They came with pails and blankets, they came with buckets too,
they beat it from the doorways till the smoke came pouring through;
${plural(survivors.length, `and ${the(survivors[0].name)} came stumbling out`, `and ${lower(numberWord(survivors.length))} came stumbling out`)},
but not the whole crew.`,
  ];
  if (burned.length) {
    stanzas.push(`${numberWord(burned.length)} went down in the smoke, and the smoke would not let go;
the fire took them where they lay, all charred and laid out low.`);
  }
  if (devoured.length) {
    stanzas.push(meal && mealWasPerson
      ? `And some say it was the fire, and some say it was not,
for ${the(meal)} was nowhere in the ashes when they raked the spot.`
      : `And some say it was the fire, and some say it was not,
for ${lower(numberWord(devoured.length))} were never found at all when they raked the spot.`);
  }
  if (input.fire === "carriedOut") {
    stanzas.push(`Someone hauled a ${form} out, a treasure from the blaze;
they set it down to catch their breath, and they've been gone for days.`);
  } else if (input.fire === "burnedDown") {
    stanzas.push(`The roof came down at midnight with a roar the whole town heard,
and something crawled out of the ashes without a single word.`);
  }
  stanzas.push(pick([
    `So when you drink in Lonmouth, mind the lantern on the bar,
and mind the ${form} in the corner, and the corner where you are;
and if it winks, don't stop to look, just run with all your might:
there'll be a hot time at the tavern tonight!`,
    `So fill the pails at the Fish Market, and keep them by the door,
and count the chairs and count the ${form}s, and count them all once more;
for if there's one more than there was, then put out every light:
there'll be a hot time at the tavern tonight!`,
  ]));
  return charred({
    kind: "verse",
    postedAt: "Sung on the Lonmouth docks, to an old tune, louder every round",
    heading: survivors.length < c.people.length ? "A Harbor Lament" : "A Harbor Song",
    title: "A Hot Time at the Gull",
    fields: [],
    body: stanzas,
    signoff: "The dockhands swear every word is true. The Landlord would rather they didn't sing it.",
  });
}

/** Abandoned: they got bored of the fire (somehow), and the Fish Market had a lot to say. */
function gullGossip(c: Ctx): HuntReport {
  const { input, pick, form, witness } = c;
  const who = witness ? the(witness) : "one of them";
  return charred({
    kind: "gossip",
    postedAt: "Overheard at the Fish Market",
    heading: "Fish Market Talk",
    title: "The Night the Gull Burned",
    fields: [],
    body: [
      pick([
        `“Burned half the night, the Gull did. Half the town stood about with buckets and the other half stood about watching them.”`,
        `“They gave up on it in the end. Let it burn. Rebuilding's cheaper than fighting, the Landlord says.”`,
      ]),
      input.peakSuspicion >= 6
        ? `“${who.charAt(0).toUpperCase() + who.slice(1)} won't drink there when it's rebuilt. Says there was a ${form} in the smoke that never caught.”`
        : `“Shame about the old ${form} in there. Or was there a ${form}? Nobody can agree.”`,
      `“Mind, the herring's smoked lovely this week.”`,
    ],
    signoff: "Told over the herring, with the smell of smoke still on everything",
  });
}

/** Burned up: the thing that crawled out of the ashes, as the Watch found it (or didn't). */
function gullSalvage(c: Ctx): HuntReport {
  const { pick, form, room, survivors, burned } = c;
  return charred({
    kind: "incident",
    postedAt: "Chalked on a board in front of what's left of the Salted Gull",
    heading: "Salvage, by Order of the Harbor Watch",
    title: "Found in the Ashes",
    subtitle: c.input.formName ? `One ${form}, badly charred` : "One piece of furniture, badly charred",
    fields: [
      { label: "Found in", value: room ? `The ${room}` : "The ashes" },
      { label: "Condition", value: "Burned black. Smoking. Still warm, two days on" },
      { label: "Claimed by", value: "Nobody. It was gone by morning" },
      { label: "Lost to the fire", value: countAndNames(burned) },
      // Burned up, the mimic left with people still inside: not all of them got out
      { label: "Last seen alive", value: survivors.length ? namesTogether(survivors) : "Nobody" },
    ],
    body: [
      `The Watch would like a word with whoever dragged a smoking ${form} down Tanner's Lane before dawn. Several witnesses insist nobody was dragging it.`,
      pick([
        `Anything else salvaged from the Gull is to be brought to the Watch house, and set down gently, and watched.`,
        `There was a trail of soot from the Gull to the water. It went in. It did not come out.`,
      ]),
    ],
    signoff: "By order of the Captain of the Watch",
    stamp: "Unclaimed",
    seal: "⚓",
  }, true);
}

// ---------- the Prison of the Damned: the realm keeps its records, and its records don't add up ----------
// The Warden's ledger when the mimic is found out (a cell is made ready for it), the Crown's wanted
// poster when nobody's left (everyone, guards and all, is taken to have escaped), a song tapped
// out on the pipes between the cells, and talk at the Border Guardhouse, where the lead came from.

/** The guards (they walk the rounds) and the prisoners (everyone else). */
const prisonSides = (people: readonly ReportPartyMember[]) => ({
  guards: people.filter(p => p.patrolStep !== undefined),
  prisoners: people.filter(p => p.patrolStep === undefined),
});
const theNames = (people: readonly ReportPartyMember[]) => namesOrRegiments(people.map(p => the(p.name)));
/** "the Jailer's and the Turnkey's" (whose keys are gone). */
const whoseKeys = (guards: readonly ReportPartyMember[]) => listOf(guards.map(g => `${the(g.name)}'s`));
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Found out: the Warden writes it into the ledger, and has a cell made ready. */
function prisonLedger(c: Ctx): HuntReport {
  const { input, pick, form, witness, devoured, room, meal, mealWasPerson } = c;
  const eaten = prisonSides(devoured);
  const witnessIsGuard = !!witness && c.people.some(p => p.name === witness && p.patrolStep !== undefined);
  const quotes = witnessIsGuard ? [
    `I walk that block every round. I know every stone of it. That ${form} was never on my list.`,
    `It was in the ${room ?? "yard"} one round and not the next. Furniture doesn't get transferred.`,
    `I heard the keys clink. Nobody was carrying them.`,
    ...(meal && mealWasPerson ? [`${the(meal, true)} went to look at it. I've written them down as missing. I don't know what else to write.`] : []),
  ] : [
    `Eleven years in this cell. I know every crack in the wall. The ${form} wasn't here yesterday.`,
    `I told the guards. They said it's always been there. It hasn't.`,
    `It ate the one with the key. Then it looked at me.`,
    ...(meal && mealWasPerson ? [`${the(meal, true)} isn't in their cell. Nobody let them out.`] : []),
  ];
  return {
    kind: "incident",
    postedAt: "Copied out of the Warden's ledger and nailed up in the Guardroom",
    heading: "The Prison of the Damned · The Warden's Ledger",
    title: pick(["One New Inmate, Expected", "A Cell Made Ready", "Not on the Inventory"]),
    subtitle: "Entered under Crimes: devouring the realm's prisoners before the realm could",
    fields: [
      { label: "Where", value: room ? `The ${room}` : "Somewhere inside the walls" },
      { label: "Seen as", value: input.formName ? `A ${form}. The Warden has no record of one` : "Unknown. It changed" },
      { label: "Size", value: SIZE_BY_TIER[input.tier] },
      { label: "Keys lost", value: eaten.guards.length ? `${capitalize(whoseKeys(eaten.guards))}. ${plural(eaten.guards.length, "Guard and key both gone", "Guards and keys all gone")}` : "None. The doors held" },
      { label: "Prisoners unaccounted for", value: eaten.prisoners.length ? theNames(eaten.prisoners) : "None" },
      { label: "Reward", value: `${REWARD_BY_TIER[input.tier].toLocaleString("en-US")} crowns, and the use of the Beast Pit` },
    ],
    body: [
      `Guards are to count the furniture on every round, as well as the prisoners. Anything that wasn't there on the last round is to be reported, and not touched.`,
      pick([
        `A cell has been made ready in the Oubliette. The lock has been changed.`,
        `The Warden reminds the guards that a key is to be kept on the belt, not on the person: a person can be eaten.`,
      ]),
    ],
    quote: witness ? { text: pick(quotes), by: the(witness) } : undefined,
    signoff: "Entered in the Warden's own hand",
    stamp: "A cell awaits",
    seal: "🔒",
  };
}

/** Cleared, nobody left: the relief found every cell open, so the realm thinks everyone escaped. */
function prisonBreak(c: Ctx): HuntReport {
  const { input, pick, people, form } = c;
  const { guards, prisoners } = prisonSides(people);
  return {
    kind: "missing",
    postedAt: "Posted at every crossroads from the mountains to the sea",
    heading: "By Order of the Crown",
    title: "Escaped from the Prison of the Damned",
    subtitle: "Every cell found open, and not one lock forced",
    fields: [
      { label: "At large", value: prisoners.length ? theNames(prisoners) : "Nobody, by the ledger" },
      { label: "Also missing", value: guards.length ? `${theNames(guards)}. Presumed in league with them` : "Nobody" },
      { label: "Keys", value: "Gone, every one" },
      { label: "Reward", value: `${(REWARD_BY_TIER[input.tier] * 2).toLocaleString("en-US")} crowns a head, alive. Dead will do` },
    ],
    body: [
      `When the relief came up the mountain road, the gate was shut and every cell inside was open. Nobody in the yard, nobody in the blocks: only a ${form}${c.room ? ` in the ${c.room}` : ""}, which the relief have kept, for want of anything else to show the Crown.`,
      pick([
        `The realm is warned: these are the criminals and monsters it could not kill. Bar your doors. Count your furniture.`,
        `Anyone who sees them is to send for the Crown's men at once, and on no account to try the keys.`,
        `Nobody saw them leave. The Crown would very much like to know how.`,
      ]),
    ],
    signoff: "By order of the Crown",
    stamp: "At large",
    seal: "👑",
  };
}

/** Cleared, someone still there: the prisoners tap a song out on the pipes, cell to cell. */
function prisonPipes(c: Ctx): HuntReport {
  const { pick, form, devoured, survivors, people } = c;
  const eaten = prisonSides(devoured);
  const allGuards = eaten.guards.length > 1 && eaten.guards.length === prisonSides(people).guards.length;
  const stanzas = [
    `Tap it on the pipes, boys, tap it on the bars,
the keys have all gone quiet and the lanterns burn like stars;
there's nobody on the round tonight, there's nobody at the gate,
just a ${form} in the yard, boys, and it's learned how to wait.`,
  ];
  if (eaten.guards.length) {
    stanzas.push(`${plural(eaten.guards.length, `${the(eaten.guards[0].name, true)} went by`, allGuards ? `All ${lower(numberWord(eaten.guards.length))} of the guards went by` : `${numberWord(eaten.guards.length)} of the guards went by`)} and never came back round,
the keys went clink inside it and they never made a sound.`);
  }
  if (eaten.prisoners.length) {
    stanzas.push(`${plural(eaten.prisoners.length, `${the(eaten.prisoners[0].name, true)} is gone`, `${numberWord(eaten.prisoners.length)} of us are gone`)}, and nobody turned the lock;
the door is standing open and there's nothing in the block.`);
  }
  stanzas.push(pick([
    `So tap it on the pipes, boys, and tap it soft and slow,
for ${plural(survivors.length, "one of us is", `${lower(numberWord(survivors.length))} of us are`)} still in here, and the ${form} doesn't know.`,
    `So tap it on the pipes, boys, and pray the doors stay shut:
a lock will keep a ${form} out, and the keys are in its gut.`,
  ]));
  return {
    kind: "verse",
    postedAt: "Tapped out on the pipes between the cells, one knock to a word",
    heading: "A Prison Song",
    title: "The Keys Went Quiet",
    fields: [],
    body: stanzas,
    signoff: "Every prisoner knows it. No guard has ever heard it.",
  };
}

/** Abandoned: the guards gave up looking, and the Border Guardhouse heard all about it. */
function prisonGossip(c: Ctx): HuntReport {
  const { input, pick, form, witness } = c;
  const who = witness ? the(witness) : "one of the guards";
  return {
    kind: "gossip",
    postedAt: "Overheard at the Border Guardhouse",
    heading: "Guardhouse Talk",
    title: "A Quiet Night at the Prison",
    fields: [],
    body: [
      pick([
        `“Quiet up at the prison, they say. Too quiet. The Warden had them count the cells twice, and then the chairs.”`,
        `“They searched the whole place top to bottom. Found nothing but rats, and a great deal of furniture.”`,
      ]),
      input.peakSuspicion >= 6
        ? `“${who.charAt(0).toUpperCase() + who.slice(1)} swears there's a ${form} up there that moves between rounds. They've asked for a transfer.”`
        : `“Somebody's moved a ${form} into the blocks. Nobody will say who. Nobody will sit on it either.”`,
      !c.lost ? `“Every prisoner present at roll call. The Warden checked twice.”`
        : c.devoured.some(p => p.name === "Prison Warden") ? `“Came up a few short at roll call, mind. The Warden among them. They've written him down as an escape. Easier that way.”`
        : `“Came up a few short at roll call, mind. The Warden wrote it down as an escape. Easier that way.”`,
    ],
    signoff: "Told over a game of dice, between shifts",
  };
}

/** Locations that tell their own story. Any not listed get the Guild's. */
// ---------- the Tear in Time: carved in stone, in the words of people who only just got words ----------
// Short words, blunt sayings. Before paper, so it's a stone tablet (and sooty if the mountain blew).

/** "TWO" for the tablet; numbers past what anyone here can count are "MANY". */
const caveCount = (n: number) => (n > 5 ? "Many" : numberWord(n));
/** The form, as a cave person would say it ("Grandfather Clock" is just "thing"). */
const caveThing = (c: Ctx) => (c.input.formName && c.input.formName.split(" ").length === 1 ? c.input.formName.toLowerCase() : "thing");
const tablet = (c: Ctx, report: Omit<HuntReport, "material" | "scorched">): HuntReport => ({ ...report, material: "stone", scorched: !!c.input.erupted });

/** Discovered: the ones who got away carved a warning. */
function tearWarning(c: Ctx): HuntReport {
  const { pick, witness, meal, mealWasPerson, lost, room } = c;
  const thing = caveThing(c);
  const quotes = [
    `Rock have mouth. Rock bite.`,
    `Me poke ${thing}. ${thing.charAt(0).toUpperCase() + thing.slice(1)} poke back.`,
    `It warm. Rock not warm. Why rock warm?`,
    `We look at it. It look at us. We run.`,
    ...(meal && mealWasPerson ? [`It eat ${meal}. One bite. ${meal} gone.`] : []),
  ];
  return tablet(c, {
    kind: "incident",
    postedAt: "Carved on a slab at the mouth of the cave",
    heading: "Stone of Warning",
    title: `Bad ${thing}`,
    subtitle: "Tribe see. Tribe know.",
    fields: [
      { label: "Where", value: room ?? "Far" },
      { label: "What", value: `${thing.charAt(0).toUpperCase() + thing.slice(1)}. Not ${thing}` },
      { label: "Gone", value: lost ? caveCount(lost) : "None. This time" },
    ],
    body: [
      `No sit on ${thing}. No touch ${thing}. Poke with long stick. Then run.`,
      ...(c.input.erupted ? [`Mountain mad too. Fire fall. Ash on all.`] : []),
    ],
    quote: witness ? { text: pick(quotes), by: witness } : undefined,
    signoff: "Elder say. Tribe do.",
  });
}

/** Cleared, nobody left: the fire waited, and nobody came back to it. */
function tearMissing(c: Ctx): HuntReport {
  const { pick, people } = c;
  const thing = caveThing(c);
  return tablet(c, {
    kind: "missing",
    postedAt: "Scratched on a stone by the cold fire",
    heading: "Stone of the Lost",
    title: pick(["None Come Back", "Hunt Not Come Home", "All Gone"]),
    subtitle: `${caveCount(people.length)} go out. None come back.`,
    fields: [
      { label: "Who", value: people.length ? listOf(people.map(p => p.name)) : "Hunt" },
      { label: "Last seen", value: c.room ?? "Far" },
    ],
    body: [
      `Fire wait. Fire go cold. No one come.`,
      `Big thing eat them. Thing that look like ${thing}.`,
      ...(c.input.erupted ? [`Mountain roar. Ash fall. Sky go black.`] : []),
    ],
    signoff: "Firekeeper mark this. Firekeeper not forget.",
  });
}

/** Cleared, some got away: a chant, the way the tribe remembers things. */
function tearChant(c: Ctx): HuntReport {
  const { pick, devoured, survivors, meal } = c;
  const thing = caveThing(c);
  const went = survivors.length + c.lost;
  const stanzas = [
    `${caveCount(went)} go out.
${caveCount(survivors.length)} come back.
Hunt come back small.`,
    `Big ${thing}. Still ${thing}.
It wait. It wait.
Then it eat.`,
    ...(meal ? [`It eat ${meal}.
No more ${meal}.
We sing, so we know.`] : []),
    ...(c.input.erupted ? [`Mountain wake.
Fire run down.
Mountain eat too.`] : []),
    pick([`No sleep near ${thing}.
No sleep near rock.
No sleep.`, `Drum slow. Drum low.
We go home.
We not go back.`]),
  ];
  return tablet(c, {
    kind: "verse",
    postedAt: "Scratched on a stone by the fire, to be sung",
    heading: "Song of the Hunt",
    title: `Song of the ${thing}`,
    fields: [],
    body: stanzas,
    signoff: devoured.length ? `For the ${caveCount(devoured.length).toLowerCase()} that not come home` : undefined,
  });
}

/** Abandoned: the hunt got bored and went home, and the fire heard all about it. */
function tearTalk(c: Ctx): HuntReport {
  const { pick, witness } = c;
  const thing = caveThing(c);
  return tablet(c, {
    kind: "gossip",
    postedAt: "Scratched on a stone by the fire, after",
    heading: "Fire Talk",
    title: pick(["Bored", "Long Walk", "No Meat"]),
    fields: [],
    body: [
      `Hunt walk. Hunt sit. Hunt walk more. No meat.`,
      `${witness ?? "One"} say ${thing} look at them. Tribe laugh. ${thing.charAt(0).toUpperCase() + thing.slice(1)} not look.`,
      ...(c.input.erupted ? [`Then mountain go boom. Then hunt go home fast.`] : []),
      pick([`Next sun, more meat.`, `Next time, bring more stick.`, `Elder say: rock is rock. Elder old.`]),
    ],
  });
}

// ---------- the Long After: by then, it's all a museum exhibit ----------
// Each ending is a placard in the museum the dig was for, written in a curator's careful voice.

/** The exhibit number, seeded so the same hunt always hangs in the same place. */
const exhibitNo = (c: Ctx) => 10 + Math.floor(c.rand() * 90);
const exhibit = (report: Omit<HuntReport, "material">): HuntReport => ({ ...report, material: "placard" });
/** The museum's own Curator went to oversee the dig, and was eaten there. */
const curatorLost = (c: Ctx) => c.devoured.some(a => a.name === "The Curator");
const CURATOR_NOTE = "The museum regrets that its Curator, who oversaw the dig in person, did not return.";

/** Discovered: the find turned out to be a mimic, and it's on display (behind glass). */
function placardFound(c: Ctx): HuntReport {
  const { input, pick, form, witness, lost, room } = c;
  const n = exhibitNo(c);
  return exhibit({
    kind: "incident",
    postedAt: "On a placard in the Long After Gallery, beside an empty plinth",
    heading: `Exhibit ${n} · The Long After Collection`,
    title: `A ${input.formName ?? "Thing"}, Believed to Be a Mimic`,
    subtitle: `Recovered from ${room ? `the ${room}` : "the ruins"}, the Long After dig`,
    fields: [
      { label: "Found", value: room ? `In the ${room}, among the ruins of an older court` : "Among the ruins of an older court" },
      { label: "Described as", value: `A ${form}. Thought decorative, until it was not` },
      { label: "Expedition losses", value: lost ? `${numberWord(lost)}, recorded with regret` : "None, remarkably" },
      { label: "Present location", value: "Unknown. The plinth is empty" },
    ],
    body: [
      `This ${form} was catalogued as an ordinary furnishing of the ruined court until members of the expedition noticed it was not where they had left it.`,
      pick([`Visitors are asked not to touch the exhibit, and to report it if it moves.`, `Please do not lean on any of the furniture in this gallery.`]),
      ...(curatorLost(c) ? [CURATOR_NOTE] : []),
    ],
    quote: witness ? { text: pick([`It was older than the walls around it. And it was hungry.`, `We dug it out. We should have left it buried.`, `I catalogued it myself. It watched me do it.`]), by: the(witness) } : undefined,
    signoff: "The Museum of the Long After",
  });
}

/** Cleared, nobody left: all the museum has is the expedition's last field journal. */
function placardJournal(c: Ctx): HuntReport {
  const { pick, form, people, room } = c;
  const day = 40 + Math.floor(c.rand() * 20);
  return exhibit({
    kind: "missing",
    postedAt: "On a placard in the Long After Gallery, beside a glass case",
    heading: `Exhibit ${exhibitNo(c)} · The Long After Collection`,
    title: "The Last Field Journal",
    subtitle: "Of the Long After Expedition, recovered from its abandoned camp",
    fields: [
      { label: "Expedition", value: people.length ? namesOrRegiments(people.map(p => the(p.name))) : "Unrecorded" },
      { label: "Returned", value: "None" },
    ],
    body: [
      `Day ${day}: ${room ? `The ${room} is open at last.` : "Another room open."} There is a ${form} in it that was not on yesterday's survey. Noted for cataloguing.`,
      `Day ${day + 1}: ${pick(["Fewer of us at breakfast.", "Someone has moved the " + form + ". Nobody admits to it.", "The jungle has gone very quiet."])}`,
      `Day ${day + 2}:`,
      ...(curatorLost(c) ? [CURATOR_NOTE] : []),
    ],
    signoff: "The Museum of the Long After",
  });
}

/** Cleared, some got away: the find, as one of them remembers it. */
function placardRemembered(c: Ctx): HuntReport {
  const { input, pick, form, survivors, devoured, meal } = c;
  const teller = survivors.length ? the(survivors[0].name) : "a survivor";
  return exhibit({
    kind: "verse",
    postedAt: "On a placard in the Long After Gallery, at the end of a long corridor",
    heading: `Exhibit ${exhibitNo(c)} · The Long After Collection`,
    title: `A ${input.formName ?? "Thing"}, as Remembered`,
    fields: [],
    body: [
      `Nothing of this find survives but an account, given by ${teller} on returning from the dig.`,
      `“We took it for a ${form}. It had stood in that court since before the jungle, and it would stand there long after us. ${devoured.length ? `It took ${numberWord(devoured.length).toLowerCase()} of us before we understood.` : "We understood just in time."}”`,
      ...(meal ? [`The expedition's records note the loss of ${the(meal)} in particular.`] : []),
      pick([`The museum has not attempted a second expedition.`, `The site has been reburied, at the museum's expense.`]),
      ...(curatorLost(c) ? [CURATOR_NOTE] : []),
    ],
    signoff: "The Museum of the Long After",
  });
}

/** Abandoned: the dig moved on, and the find was judged unremarkable. */
function placardUnremarkable(c: Ctx): HuntReport {
  const { input, pick, form } = c;
  return exhibit({
    kind: "gossip",
    postedAt: "On a placard in a quiet corner of the Long After Gallery",
    heading: `Exhibit ${exhibitNo(c)} · The Long After Collection`,
    title: `A ${input.formName ?? "Thing"}. Of No Particular Interest`,
    fields: [],
    body: [
      `A ${form} of the ruined court, recovered intact. The expedition found nothing remarkable about it, and moved on to more promising rooms.`,
      pick([`It has been placed in storage.`, `Visitors rarely stop at this case.`, `It is occasionally reported to be in a slightly different place than it was the day before.`]),
      ...(curatorLost(c) ? [CURATOR_NOTE] : []),
    ],
  });
}

// ---------- the Hollow Court: told by the crusade ----------
// Found out on your own throne, the crusade has won; any other ending, the court still stands.

/** "Three", or "Two regiments", for the crusade's numbers. */
const crusadeCount = (n: number) => regiments(n) ?? numberWord(n);

/** Discovered: the crusade has found the Mimic King out, and won. */
function crusadeVictorious(c: Ctx): HuntReport {
  const { input, pick, form, survivors, lost, room, witness } = c;
  return {
    kind: "incident",
    postedAt: "Read out in every square, and nailed to every church door",
    heading: "Proclamation of the Crusade",
    title: pick(["The Hollow Court Has Fallen", "The Siege Is Won", "The Crusade Is Victorious"]),
    subtitle: "The Mimic King is found out, on its own throne",
    fields: [
      { label: "Where", value: room ? `The ${room}, at the heart of the Hollow Court` : "The heart of the Hollow Court" },
      { label: "Disguised as", value: input.formName ? `A ${form}, as if a king would hide in plain sight` : "Its own furniture" },
      { label: "Fallen", value: lost ? `${crusadeCount(lost)}, remembered with honor` : "None" },
      { label: "Victorious", value: survivors.length ? namesOrRegiments(survivors.map(s => the(s.name))) : "The crusade" },
    ],
    body: [
      `Let it be known that the crusade has done what was sworn: the court of the Mimic King is broken, and its king driven out before every eye.`,
      `Its subjects, the chests and coffers and quiet chairs of that court, are to be burned where they stand.`,
    ],
    quote: witness ? { text: pick([`It sat on the throne like it had always been there. Maybe it had.`, `Every chair in that hall was watching us. Every single one.`]), by: the(witness) } : undefined,
    signoff: "By order of the Crusade",
    stamp: "Victory",
  };
}

/** Cleared, nobody left: the crusade marched in, and never marched out. */
function crusadeLost(c: Ctx): HuntReport {
  const { people, form } = c;
  return {
    kind: "missing",
    postedAt: "Nailed to the gate of the last town before the court",
    heading: "Notice of the Crusade",
    title: "The Crusade Never Returned",
    subtitle: "Marched on the Hollow Court, and was not seen again",
    fields: [
      { label: "Marched", value: people.length ? namesOrRegiments(people.map(p => the(p.name))) : "The whole crusade" },
      { label: "Returned", value: "None" },
    ],
    body: [
      `The crusade marched on the Hollow Court to end the Mimic King. The gate closed behind them.`,
      `Travelers are warned: the court still stands. Do not rest against any ${form} you find there.`,
    ],
    signoff: "By order of the Crown",
    seal: "👑",
  };
}

/** Cleared, some got away: they sing about it, and they don't go back. */
function crusadeLament(c: Ctx): HuntReport {
  const { survivors, lost, devoured } = c;
  return {
    kind: "verse",
    postedAt: "Sung in the taverns by the crusade's survivors",
    heading: "A Lament for the Crusade",
    title: "The King Who Was a Chair",
    fields: [],
    body: [
      `We marched to end the Mimic King\nwith banners and with steel;\n${crusadeCount(survivors.length + lost).toLowerCase()} went in to break its court,\nand found its court was real.`,
      `The chests, the chairs, the coffers all\nwere hungry, every one;\n${lost ? `and ${crusadeCount(lost).toLowerCase()} of us are with them still,` : "but all of us came home,"}\n${devoured.length ? "who never saw the sun." : "who barely saw the sun."}`,
      `So if you pass the Hollow Court,\ndon't stop, and don't sit down:\nits king still waits upon its throne\nand wears its hungry crown.`,
    ],
    signoff: "As sung at the Broken Banner",
  };
}

/** Abandoned: the crusade gave up looking, and lifted the siege. */
function crusadeWithdrawn(c: Ctx): HuntReport {
  const { pick } = c;
  return {
    kind: "gossip",
    postedAt: "Overheard at the Broken Banner",
    heading: "Tavern Talk",
    title: "The Siege Is Lifted",
    fields: [],
    body: [
      `They say the crusade searched the Hollow Court top to bottom and never found the King. Just furniture. A great deal of furniture.`,
      pick([`They've gone home. Nobody's saying who won.`, `The Champion swears it was there. Nobody believes the Champion.`, `Some of them say the throne was warm.`]),
    ],
  };
}

const LOCATION_REPORTS: Partial<Record<string, ReportTeller>> = {
  spell_or_sweet_street: { incident: streetNotice, missing: streetMissing, verse: streetRhyme, gossip: streetGossip },
  tear_in_time: { incident: tearWarning, missing: tearMissing, verse: tearChant, gossip: tearTalk },
  the_long_after: { incident: placardFound, missing: placardJournal, verse: placardRemembered, gossip: placardUnremarkable },
  hollow_court: { incident: crusadeVictorious, missing: crusadeLost, verse: crusadeLament, gossip: crusadeWithdrawn },
  prison_of_the_damned: { incident: prisonLedger, missing: prisonBreak, verse: prisonPipes, gossip: prisonGossip },
  authors_study: STUDY_REPORTS,
  burning_gull: { incident: gullFireReport, missing: gullLost, verse: gullSong, gossip: gullGossip, burnedUp: gullSalvage },
};
