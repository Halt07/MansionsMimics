// ============================================================
// MANSIONS & MIMICS — The hunt
// A hunt in progress is one value (Hunt). Every action takes it, with the character, to the
// next one: a Turn collects what happens (the hunt, the character's changes, the log lines),
// and finish() checks what has to be checked after every action. The actions are in ./turns.
// Pure apart from the random source and the clock, which tests can pin (TurnOptions).
// Re-exported from ./gameData.
// ============================================================
import type { MimicCharacter } from "@/api/schemas/mimicCharacter";
import { getApReward, stillInHunt, type PartyMember } from "./adventurerData";
import { LOCATIONS, type HuntLocation, type RoomName } from "./locationData";
import { getBehaviorReactions, type BehaviorContext, type BehaviorTrigger } from "./behaviors";
import { BURN_HUNTS, RARE_LOCATION_HUNTS, burnAfterDiscovery, formBurn, getRoomDistance, hasMagic, meetsLocationRequirements } from "./core";
import { withDiscovered } from "./codex";
import { CAT_KNOWS_LINE, STILLNESS_LINE, STILLNESS_TURNS, isCat } from "./easterEggs";
import {
  RIVAL_STATS, chillParty, distractedRooms, fireworksDue, fireworksRummage, isNestCleared, sinkingWarning,
  ERUPTION_PROOF_FORM, RIVAL_DISGUISES, breachedView, caravanLocals, caravanTimetable, caravanView, isCaravanMember, libraryView, marketVisitor, nearestWagon, nextLibraryShift, pickSideRooms, digDue, siegeWave, wallsToBreach, waveDue, eruptionToll, eruptionZone, nextOpened, FIRE, FIREFIGHTING_TOOLS, PLAGUE, canCatchPlague, fallSick, unburnedPlagueDead, fighterStep, flammableMaterials, guttedRooms, nearFire, nearestExit, nextRescuerTurn, nextSpreadTurn, rescuerArrives, spreadTarget, prisonCells, pickTransfer, prisonView, transferDue, unlockedCells, walkRounds, sealedView, starfallDue, tossRoom, uneatenRemains, type RivalMimic,
} from "./events";
import { DUPLICATE_ROOM_SUSPICION, resolveStealth } from "./lure";
import { notices } from "./movement";
import type { SmallCreature } from "./mealPrep";
import { PLAGUE_SICKNESSES, TIER_CONFIG, type Sickness } from "./mimicData";
import { PLAYING_WITH_FIRE_BURNS, effectiveStats, getActiveForm, withBiggestMeal } from "./stats";
import { AVIARY, BOTTLE, COFFIN, SHIP_IN_A_BOTTLE, effectiveTier, unlockHiddenForm } from "./forms";
import { stepToward } from "./movement";
import type { GameEventType } from "./vocabulary";
import type { HuntEnding } from "./huntReportData";
import { plural, the } from "./text";

/** The Prison of the Damned's harpy: eating her finds the Aviary (see Turn.mealSecrets). */
export const CAGED_HARPY = "Caged Harpy";

/** A hunt with this many actions and no meal ends: the party gets bored and leaves. */
export const ACTION_LIMIT = 50;
/** The banner starts warning this many actions before the limit. */
export const ACTION_WARNING = 20;

/** Suspicion tops out here, and reaching it ends the hunt: you've been found out. */
export const MAX_SUSPICION = 10;

export interface Hunt {
  location: HuntLocation;
  mimicRoom: RoomName;
  party: PartyMember[];
  creatures: SmallCreature[];
  /** Rival mimics hiding here: none, a lone rival, or a whole nest. */
  rivals: RivalMimic[];
  suspicion: number;
  bounty: boolean;
  /** Afflicting the mimic for this hunt only. */
  sickness: Sickness | null;
  /** Actions since the last Strike or meal (the party leaves at ACTION_LIMIT). A star fragment isn't a meal here: see DECISIONS.md. */
  actionCount: number;
  /** Full turns taken (Relocate, Lure, Strike or Wait); the location's twist runs off it. */
  turn: number;
  /** Stargazers' Hill: where a fallen star fragment is lying, if anywhere. */
  starFragment: RoomName | null;
  /** The Founders' Fair: the room the last volley went up over (for the turn after it). */
  fireworksRoom: RoomName | null;
  /** The Tear in Time: the turn the volcano erupts this hunt, if it does (see rollEruption). Gone once it has. */
  eruptionTurn?: number | null;
  /** The Tear in Time: the volcano has erupted this hunt (the report comes out sooty). */
  erupted?: boolean;
  /** The Long After: rooms still sealed (buried or overgrown). `location` is the place without them. */
  sealedRooms?: RoomName[];
  /** The Hollow Court: how many of the siege's waves have arrived. */
  wavesArrived?: number;
  /** The Hollow Court: moats whose wall has been broken through (`location` has the new doors). */
  breached?: RoomName[];
  /** The Hollow Court: the mimic's minions, placed (see placeMinion). */
  minions?: Minion[];
  /** The Hollow Court: minions arrived and waiting to be placed. */
  minionsToPlace?: number;
  /** The Traveling Caravan: the side rooms open around the wagons at this stop (none on the road). `location` is the place with only these. */
  caravanRooms?: RoomName[];
  /**
   * The Traveling Caravan: how it ended, once it has. Arrived at the destination; left behind at a
   * stop; or the caravan's own people are all gone (eaten), so it goes nowhere. Everyone left in
   * the hunt then goes their own way, so the hunt is cleared (see huntCleared).
   */
  caravanEnd?: "arrived" | "leftBehind" | "devoured";
  /** The Feywild Market: when this hunt's visitors come and go (see rollMarketVisitors). */
  marketVisitors?: { name: string; arrive: number; leave: number }[];
  /** The Feywild Market: how it ended, once it has: bought and taken home (a meal), or the market closed at dawn. */
  marketEnd?: "boughtHome" | "closed";
  /** Bought at the Feywild Market by a visitor and carried off: who bought you (`location` is now where they took you). */
  carriedOffBy?: string;
  /** The Endless Library: this hunt's pattern, the arrangement it's in now, and the turn it next rearranges. `location` is the library as arranged. */
  library?: { pattern: number; stage: number; shiftAt: number };
  /** The Endless Library: the Warlock has been eaten, which ends the hunt. */
  warlockEaten?: boolean;
  /** The Burning Gull: the rooms on fire, in the order they caught (see fireFront, guttedRooms). */
  burning?: RoomName[];
  /** The Burning Gull: the turn the fire next spreads. */
  spreadAt?: number;
  /** The Burning Gull: the turn the next rescuer comes in from the street, and how many have come so far. */
  rescuersAt?: number;
  rescuersCome?: number;
  /** The Burning Gull: how many times the mimic has been burned (each costs 1 Patience this hunt, like a sickness). */
  burns?: number;
  /** The Burning Gull: how it ended, once it has: carried out by a rescuer (and eaten), or the place burned down. */
  fireEnd?: "carriedOut" | "burnedDown";
  /** The plague is here this hunt (see advancePlague and Turn.plague). */
  plague?: boolean;
  /**
   * The hunt began somewhere still burned, in a form still burned (see burnAfterDiscovery): found
   * out again, still in a burned form, is Burn Out; getting away with it is Trial by Fire.
   */
  returnToBurn?: boolean;
  /**
   * The Author's Study: the forms borrowed for this hunt (worn at the mimic's own tier) and which
   * is worn. The mimic's own forms are untouched: the game plays the hunt with these in their
   * place (see withStudyForms) and never saves them.
   */
  studyForms?: MimicCharacter["forms"];
  studyFormIndex?: number;
  /** The Author's Study: how much each borrowed form fools the Author (see studyObscurity), by form id. */
  studyBonus?: Partial<Record<string, number>>;
  /** The Author's Study: lines of the Author's entry on the mimic written so far (finished at `study.entryLines`). */
  entry?: number;
  /** Set once the hunt ends early: found out, or the party got bored and left. A cleared hunt (see huntCleared) leaves it null. */
  ending: Exclude<HuntEnding, "cleared"> | null;

  /** Waits and Lures in a row with nobody coming in (the spiderweb). */
  stillTurns: number;
  /** Cats that have already stared at the mimic (once per cat per hunt). */
  catsThatKnow: string[];
  /** For the end-of-hunt report: the highest suspicion reached, and the biggest meal. */
  peakSuspicion: number;
  biggestMeal: { name: string; ap: number } | null;
  /** So the end-of-hunt report reads the same every time it's shown. */
  seed: number;
  /** Counted in the lifetime stats yet (each hunt once, as survived or failed). */
  recorded: boolean;
}

/** One of the mimic's minions at the Hollow Court: where it waits, and how much it has eaten. */
export interface Minion {
  id: string;
  room: RoomName;
  meals: number;
  /** Found and destroyed by the crusade (after its last meal), or cut down by the Champion. */
  destroyed: boolean;
}

/**
 * Where a minion can go: an open room that isn't one of the choke points, isn't the mimic's, and
 * has no minion yet and nobody in it who'd notice (a Moat Serpent doesn't: see notices).
 */
export function minionRooms(hunt: Pick<Hunt, "location" | "party" | "mimicRoom" | "minions">): RoomName[] {
  const settings = hunt.location.siege?.minions;
  if (!settings) return [];
  const taken = new Set((hunt.minions ?? []).filter(x => !x.destroyed).map(x => x.room));
  return hunt.location.rooms.filter(r =>
    !settings.bannedRooms.includes(r) && r !== hunt.mimicRoom && !taken.has(r) && !hunt.party.some(a => notices(a) && a.location === r));
}

export interface LogLine {
  type: GameEventType;
  message: string;
}

export interface TurnResult {
  hunt: Hunt;
  character: MimicCharacter;
  /** What changed on the character this turn, to save. */
  changes: Partial<MimicCharacter>;
  log: LogLine[];
  /** There's enough AP to evolve: open the upgrade screen. */
  evolve: boolean;
  /** The mimic changed size and lost forms that no longer fit: choose replacements. */
  chooseForms: boolean;
}

export interface TurnOptions {
  random?: () => number;
  /** When it happens (for lastFedAt). */
  now?: Date;
}

/** Everyone still in the hunt (see stillInHunt). */
export const activeAdventurers = (hunt: Pick<Hunt, "party">): PartyMember[] => hunt.party.filter(stillInHunt);

/**
 * The hunt is won: a nest hunt when its Elder is devoured (not when the adventurers run out),
 * any other when nobody is left (and no remains, frozen or roasted, are still waiting to be eaten,
 * and no more of a siege's waves are still to come).
 */
export function huntCleared(hunt: Pick<Hunt, "location" | "party" | "rivals"> & Partial<Pick<Hunt, "wavesArrived">>): boolean {
  if (hunt.party.length === 0) return false;
  if (hunt.location.siege && (hunt.wavesArrived ?? 0) < hunt.location.siege.waves) return false;
  return hunt.location.rivalNest
    ? isNestCleared(hunt.rivals)
    : activeAdventurers(hunt).length === 0 && uneatenRemains(hunt.party).length === 0;
}

/**
 * What's afflicting the mimic this hunt, as a sickness: its sickness, if any, plus a point of
 * Patience for every burn (the Burning Gull). Null if nothing is.
 */
export function huntAilment(hunt: Pick<Hunt, "sickness" | "burns">): Pick<Sickness, "penalties"> | null {
  if (!hunt.burns) return hunt.sickness;
  const penalties = hunt.sickness?.penalties ?? {};
  return { penalties: { ...penalties, patience: (penalties.patience ?? 0) + hunt.burns } };
}

/** The Founders' Fair: everyone in the mimic's room is watching the fireworks right now. */
export function skyward(hunt: Pick<Hunt, "location" | "fireworksRoom" | "mimicRoom">): boolean {
  return !!hunt.location.fireworks && !!hunt.fireworksRoom && distractedRooms(hunt.location, hunt.fireworksRoom).includes(hunt.mimicRoom);
}

/**
 * One action in the making. Start one from the hunt and the character, change them through its
 * methods, and finish() it. Everything it does is in the result: nothing is changed in place.
 */
export class Turn {
  hunt: Hunt;
  /** The hunt as it stood before this action. */
  readonly before: Hunt;
  character: MimicCharacter;
  readonly log: LogLine[] = [];
  changes: Partial<MimicCharacter> = {};
  readyToEvolve = false;
  chooseForms = false;
  readonly random: () => number;
  readonly now: Date;

  constructor(hunt: Hunt, character: MimicCharacter, { random = Math.random, now = new Date() }: TurnOptions = {}) {
    this.hunt = hunt;
    this.before = hunt;
    this.character = character;
    this.random = random;
    this.now = now;
  }

  say(type: GameEventType, message: string) {
    this.log.push({ type, message });
  }

  // Shorthand for the common kinds of log line (say() for the rest, or when the kind depends on the outcome)
  alert(message: string) { this.say("alert", message); }
  info(message: string) { this.say("info", message); }
  evolve(message: string) { this.say("evolve", message); }
  consume(message: string) { this.say("consume", message); }
  escape(message: string) { this.say("escape", message); }
  system(message: string) { this.say("system", message); }

  set(patch: Partial<Hunt>) {
    this.hunt = { ...this.hunt, ...patch };
  }

  /**
   * The mimic moves (or is moved) to another room. Whoever it had lured was drawn to where it
   * was, so they aren't lured any more: a Strike only reaches someone lured to where it is.
   */
  moveTo(room: RoomName) {
    this.set({ mimicRoom: room, party: this.hunt.party.map(a => a.isAttracted ? { ...a, isAttracted: false } : a) });
  }

  /** Change the character (and save the change). */
  update(changes: Partial<MimicCharacter>) {
    this.character = { ...this.character, ...changes };
    this.changes = { ...this.changes, ...changes };
  }

  pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)];
  }

  /**
   * The hunt has ended (found out, or the party left): nothing more happens this turn. Raising
   * suspicion, stealth checks, reactions and the end of the turn all stop here.
   */
  get over(): boolean {
    return !!this.hunt.ending;
  }

  get form() {
    return getActiveForm(this.character);
  }

  /** Stats after mass, sickness and form-tier penalties (see effectiveStats). */
  get stats() {
    return effectiveStats(this.character, huntAilment(this.hunt), this.form);
  }

  get active() {
    return activeAdventurers(this.hunt);
  }

  patchMember(id: string, patch: (a: PartyMember) => Partial<PartyMember>) {
    this.set({ party: this.hunt.party.map(a => a.id === id ? { ...a, ...patch(a) } : a) });
  }

  patchRival(id: string, patch: Partial<RivalMimic>) {
    this.set({ rivals: this.hunt.rivals.map(r => r.id === id ? { ...r, ...patch } : r) });
  }

  /**
   * Soulglass: senses where a hidden rival lurks, the strongest presence first (the Elder, if
   * there is one). Worn at the start of a hunt, or put on during one.
   */
  senseRival() {
    const hidden = this.hunt.rivals.filter(r => !r.consumed && !r.revealed);
    const sensed = hidden.find(r => r.kind === "elder") ?? hidden[0];
    if (!sensed) return;
    const who = sensed.kind === "elder" ? "The Elder" : the(RIVAL_STATS[sensed.kind].name, true);
    this.alert(`Your Soulglass hums faintly. ${who} hides in the ${sensed.room}.`);
  }

  /** Raise suspicion (up to MAX_SUSPICION). Reaching it ends the hunt: you've been found out. */
  raise(amount: number) {
    if (amount <= 0 || this.over) return;
    const suspicion = Math.min(this.hunt.suspicion + amount, MAX_SUSPICION);
    this.set({ suspicion });
    if (suspicion >= MAX_SUSPICION && !this.hunt.ending) this.discovered();
  }

  private discovered() {
    this.alert("🔥 The party has found you out! Torches are lit. You flee into the dark.");
    this.record("failed");
    // The survivors spread word of this place and of the shape you wore (see burnAfterDiscovery)
    const { location } = this.hunt;
    const form = this.form;
    // Back to a burned place in a burned shape, still in it, and burned again: Burn Out
    if (this.hunt.returnToBurn && form && formBurn(this.character, form.id) > 0 && !this.character.burnedOut) {
      this.update({ burnedOut: true });
      this.evolve(`🫠 Burn Out! Back where they'd already found you out, in a shape they're already watching for, and found out again. They knew you the moment they saw you.`);
    }
    this.update(burnAfterDiscovery(this.character, location.id, form?.id ?? null));
    this.alert(`${the(location.name, true)} is burned${form ? `, and the survivors will describe your ${form.name} shape to anyone who listens` : ""}. For the next ${BURN_HUNTS} hunts, returning here${form ? " or wearing that form" : ""} means starting under suspicion.`);
    this.set({ ending: "discovered" });
    this.followLead("foundOut");
  }

  /** A Strike just missed: somewhere, that's a lead (The Salted Gull's lantern). */
  missedStrike() {
    this.followLead("missedStrike");
  }

  /**
   * A lead (see `lead` on the location): what just happened here (`on`, in the mimic's room) opens
   * a rare location in the rare slot, in place of whatever was open there, for the usual RARE_LOCATION_HUNTS.
   */
  private followLead(on: "foundOut" | "missedStrike") {
    const { location, mimicRoom } = this.hunt;
    const c = this.character;
    const led = LOCATIONS.find(l => l.lead?.from === location.id && l.lead.on === on && (!l.lead.room || l.lead.room === mimicRoom)
      && meetsLocationRequirements(l, c.tier, c.mass, effectiveTier(c)));
    if (!led?.lead) return;
    const was = this.character.rareLocation;
    const replaced = was && was.id !== led.id ? LOCATIONS.find(l => l.id === was.id) : undefined;
    this.update({ rareLocation: { id: led.id, huntsLeft: RARE_LOCATION_HUNTS } });
    this.alert(led.lead.line);
    this.system(`✦ ${led.name} is on your hunting grounds for the next ${RARE_LOCATION_HUNTS} hunts.${replaced ? ` ${the(replaced.name, true)} slips out of reach.` : ""}`);
  }

  /** Count the hunt in the lifetime stats (once, however it ends). */
  record(outcome: "survived" | "failed") {
    if (this.hunt.recorded) return;
    this.set({ recorded: true });
    const c = this.character;
    // The Burning Gull: burned again and again, and still here (however the hunt ended, if not found out)
    if (outcome === "survived" && this.hunt.location.fire && (this.hunt.burns ?? 0) >= PLAYING_WITH_FIRE_BURNS && !c.playedWithFire) {
      this.update({ playedWithFire: true });
      this.evolve(`🧯 Playing with Fire! Burned ${this.hunt.burns} times, and you walked out of the Gull anyway.`);
    }
    // Back to a burned place in a burned shape, and you got away with it: Trial by Fire
    if (outcome === "survived" && this.hunt.returnToBurn && !c.trialByFire) {
      this.update({ trialByFire: true });
      this.evolve(`🛡️ Trial by Fire! Back where they'd already found you out, in a shape they're watching for, and you got away with it.`);
    }
    // The Sinking Ship, with the Bottle among the mimic's forms (worn or not, by the end): now it
    // can be a ship in a bottle (a hidden form)
    if (outcome === "survived" && this.hunt.location.sinkingTurns && c.forms.some(f => f.formId === BOTTLE)) {
      const found = unlockHiddenForm(c, SHIP_IN_A_BOTTLE);
      if (found) {
        this.update({ unlockedForms: found.unlockedForms });
        this.evolve(found.line);
      }
    }
    this.update(outcome === "survived"
      ? { huntsSurvived: c.huntsSurvived + 1, closestCall: Math.max(c.closestCall, this.hunt.peakSuspicion, this.hunt.suspicion) }
      : { huntsFailed: c.huntsFailed + 1 });
  }

  /**
   * A meal: adds `ap` and any other changes to the character, notes that it just fed, and opens
   * the upgrade screen once there's enough AP to evolve.
   */
  feed(ap: number, changes: Partial<MimicCharacter> = {}) {
    this.update({ ...changes, assimilationPoints: (this.character.assimilationPoints || 0) + ap, lastFedAt: this.now.toISOString() });
    if (!this.readyToEvolve && this.character.assimilationPoints >= TIER_CONFIG[this.character.tier].apToEvolve) {
      this.evolve(`Your assimilation has reached the threshold! You may evolve!`);
      this.readyToEvolve = true;
    }
  }

  /** For the end-of-hunt report. */
  noteMeal(name: string, ap: number) {
    this.set({ biggestMeal: withBiggestMeal(this.hunt.biggestMeal, name, ap) });
  }

  /** Any action but a Wait or Lure (or someone coming in) starts the spiderweb's count over. */
  stir() {
    this.set({ stillTurns: 0 });
  }

  /**
   * Counts a Wait or Lure toward the spiderweb: STILLNESS_TURNS of them in a row with nobody
   * entering your room.
   */
  holdStill(someoneArrived: boolean) {
    const stillTurns = someoneArrived ? 0 : this.hunt.stillTurns + 1;
    this.set({ stillTurns });
    if (stillTurns === STILLNESS_TURNS) this.info(STILLNESS_LINE);
  }

  /** One more action without a meal; at ACTION_LIMIT the party gets bored and leaves. */
  countAction() {
    const actionCount = this.hunt.actionCount + 1;
    this.set({ actionCount });
    // Snowed in, the party can't wander off: the cold is the only clock. The caravan keeps its own
    // schedule, and the Feywild Market is open until dawn.
    const { location } = this.hunt;
    const limit = location.actionLimit ?? ACTION_LIMIT;
    if (actionCount >= limit && !location.snowbound && !location.caravan && !location.market && !this.hunt.ending) {
      this.info(`After ${limit} uneventful turns, the adventurers grow bored and depart. Nothing interesting here.`);
      this.system(`The party leaves ${the(this.hunt.location.name)} of their own accord. Find new prey.`);
      this.set({ ending: "abandoned" });
      this.record("survived");
    }
  }

  /**
   * Stealth checks for adventurers who just came into the mimic's room (see resolveStealth):
   * writes them up, and raises the suspicion. Returns the ids of those who saw through it.
   */
  stealth(arrivals: readonly PartyMember[]): Set<string> {
    const form = this.form;
    if (!form || arrivals.length === 0 || this.over) return new Set();
    const { plausibility, patience } = this.stats;
    const { location, mimicRoom } = this.hunt;
    // A plague doctor knows the signs: a sick mimic is easier for them to see through
    const doctorSniff = this.hunt.sickness ? PLAGUE.doctorSniff : 0;
    const stealth = resolveStealth(arrivals, { location, mimicRoom, form, mimic: this.character, plausibility, patience, doctorSniff, authorFooled: this.authorFooled }, this.random);
    const { roomMod } = stealth;
    if (roomMod.plausibility !== 0) {
      this.say(roomMod.plausibility > 0 ? "stealth" : "alert",
        `Room context: ${roomMod.note} (Plausibility ${roomMod.plausibility > 0 ? "+" : ""}${roomMod.plausibility})`);
    }
    for (const { member, quirk, result } of stealth.checks) {
      if (quirk) this.info(quirk);
      result.detectedFlaws.forEach(f => this.say("flaw", `${member.name} notices: "${f}"`));
      this.say(result.success ? "stealth" : "alert", result.narrative);
    }
    if (stealth.duplicateRoom) {
      this.alert(`There is already a ${stealth.duplicateRoom} in this location — a second one raises immediate suspicion! (+${DUPLICATE_ROOM_SUSPICION})`);
    }
    this.raise(stealth.suspicion);
    return new Set(stealth.checks.filter(c => !c.result.success).map(c => c.member.id));
  }

  /** Adventurers with special behaviors (see BEHAVIORS) react to what the mimic just did. */
  react(trigger: BehaviorTrigger, ctx: Pick<BehaviorContext, "fromRoom" | "excludeIds"> = {}) {
    if (this.over) return;
    const { party, location, mimicRoom } = this.hunt;
    const reactions = getBehaviorReactions(trigger, { party, location, mimicRoom, appearance: this.character.currentAppearance, ...ctx });
    reactions.events.forEach(e => this.say(e.type, e.text));
    if (Object.keys(reactions.patches).length > 0) {
      this.set({
        party: this.hunt.party.map(a => {
          const patch = reactions.patches[a.id];
          if (!patch || !stillInHunt(a)) return a;
          const { suspicionDelta = 0, ...rest } = patch;
          return { ...a, ...rest, suspicion: a.suspicion + suspicionDelta };
        }),
      });
    }
    this.raise(reactions.suspicion);
    this.stealth(reactions.arrivals);
  }

  /**
   * The end of a full turn (Relocate, Lure, Strike or Wait): the hunt clock ticks, the
   * location's twist, if it has one, takes its turn, and then the cold (once everyone has moved).
   */
  endTurn() {
    if (this.over) return;
    const turn = this.hunt.turn + 1;
    this.set({ turn });
    const { location } = this.hunt;
    // Each twist can end the hunt (the fireworks crew finding you out): the rest then don't happen
    if (location.fireworks) this.fireworks();
    if (location.starfall && !this.over) this.starfall();
    if (location.sinkingTurns && !this.over) this.sinking(location.sinkingTurns);
    if (location.snowbound && !this.over) this.frost();
    // The walls give way first, so a wave arriving the same turn already comes through them
    if (location.breach && !this.over) this.breach();
    if (location.siege && !this.over) this.siege();
    if (location.dig && !this.over) this.dig();
    if (location.tarPits && !this.over) this.tar();
    if (location.eruption && !this.over) this.erupt();
    if (location.caravan && !this.over) this.caravan();
    if (location.market && !this.over) this.market();
    if (location.library && !this.over) this.libraryShifts();
    if (location.prison && !this.over) this.prisonRounds();
    if (location.fire && !this.over) this.blaze();
    // The plague isn't the place's own: it's come to it (see advancePlague)
    if (this.hunt.plague && !this.over) this.plague();
    if (location.study && !this.over) this.writeEntry();
    // Last, once everyone has moved and arrived: the minions eat whoever wandered in
    if (!this.over) this.minionsFeed();
  }

  /**
   * The Hollow Court: each minion eats whoever is in its room (they can only have wandered in), up
   * to its meals, and the mimic gets a share of the AP. After its last meal the crusade finds and
   * destroys it. The Siege Champion is no meal for a minion: they cut it down instead.
   */
  minionsFeed() {
    const siege = this.hunt.location.siege;
    const settings = siege?.minions;
    if (!settings || !this.hunt.minions?.length) return;
    for (const minion of this.hunt.minions) {
      if (minion.destroyed) continue;
      let meals = minion.meals;
      const here = this.hunt.party.filter(a => stillInHunt(a) && a.location === minion.room);
      // It eats whoever it can first; the Champion, there too, sees it happen and strikes it down
      for (const prey of here.filter(a => a.name !== siege.champion)) {
        if (meals >= settings.meals) break;
        const ap = Math.max(1, Math.floor(getApReward(prey) * settings.apShare));
        this.patchMember(prey.id, () => ({ isAlive: false, isConsumed: true, isAttracted: false, byMinion: true }));
        this.consume(`🫥 Your minion in the ${minion.room} swallows the ${prey.name}. +${ap} AP.`);
        this.feed(ap);
        meals += 1;
      }
      const champion = here.find(a => a.name === siege.champion);
      let destroyed = false;
      if (champion) {
        this.alert(meals > minion.meals
          ? `⚔️ ${champion.name} sees it happen, and cuts your minion down where it sits.`
          : `⚔️ ${champion.name} strides into the ${minion.room}, sees through your minion at once, and cuts it down.`);
        destroyed = true;
      } else if (meals >= settings.meals) {
        this.alert(`The crusade finds the mimic in the ${minion.room}, gorged and slow, and destroys it.`);
        destroyed = true;
      }
      if (meals !== minion.meals || destroyed) {
        this.set({ minions: (this.hunt.minions ?? []).map(x => x.id === minion.id ? { ...x, meals, destroyed } : x) });
      }
    }
  }

  // The Traveling Caravan: a warning the turn before it leaves a stop; leaving (the side rooms are
  // gone, with whoever is in them, the mimic included); pulling in at the next stop; and the end of the road
  private caravan() {
    const { location, turn, mimicRoom } = this.hunt;
    const caravan = location.caravan;
    if (!caravan) return;
    const table = caravanTimetable(caravan);
    const leaving = table.stops.findIndex(s => s.depart === turn);
    if (leaving >= 0) return this.caravanDeparts(leaving);
    if (turn === table.destination) return this.caravanArrives();
    const arriving = table.stops.findIndex((s, i) => i > 0 && s.arrive === turn);
    if (arriving >= 0) return this.caravanStops(arriving);
    const soon = table.stops.findIndex(s => s.depart - 1 === turn);
    if (soon >= 0) {
      const aboard = (caravan.wagons as readonly RoomName[]).includes(mimicRoom);
      this.alert(aboard
        ? `🐴 The drivers are hitching up. The caravan leaves ${caravan.stops[soon].name} after your next move.`
        : `🐴 The drivers are hitching up. The caravan leaves ${caravan.stops[soon].name} after your next move, and you're not aboard a wagon!`);
    }
  }

  // The Endless Library: without warning, the rooms move to the pattern's next arrangement.
  // Everyone stays in the room they're in, and goes where it goes.
  private libraryShifts() {
    const { location, turn, library } = this.hunt;
    const whole = this.wholeLocation;
    if (!library || !whole.library || turn < library.shiftAt) return;
    const cycle = whole.library.patterns[library.pattern];
    const stage = (library.stage + 1) % cycle.length;
    this.set({
      location: libraryView(whole, library.pattern, stage),
      library: { ...library, stage, shiftAt: nextLibraryShift(location, turn, this.random) },
    });
    this.alert(`📚 The shelves grind and turn. The library rearranges itself around you.`);
  }

  // The Feywild Market: its visitors come and go, and at dawn the market closes (the hunt is over)
  private market() {
    const { location, turn } = this.hunt;
    const market = location.market;
    if (!market) return;
    for (const v of this.hunt.marketVisitors ?? []) {
      const visitor = market.visitors.find(x => x.name === v.name);
      if (turn === v.arrive && visitor) {
        const member = marketVisitor(location, v.name, turn);
        if (!member) continue;
        this.set({ party: [...this.hunt.party, member] });
        this.update({ adventurersMet: withDiscovered(this.character.adventurersMet, [member]) });
        this.alert(`🛒 ${visitor.arriveLine}`);
      }
      if (turn === v.leave) {
        const here = this.hunt.party.find(a => a.name === v.name && stillInHunt(a));
        if (!here) continue;
        this.patchMember(here.id, () => ({ isAlive: false, isAttracted: false, fled: true }));
        this.escape(`${v.name} packs up and leaves the market, without you.`);
      }
    }
    if (turn === market.closesAt - 2) this.alert(`🏮 The firefly lanterns are dimming. The market closes at dawn, in two turns.`);
    if (turn < market.closesAt) return;
    this.set({ marketEnd: "closed", party: this.hunt.party.map(a => stillInHunt(a) ? { ...a, isAlive: false, isAttracted: false, fled: true } : a) });
    this.alert(`🌅 Dawn. The stalls fold themselves back into mushrooms, the buyers melt into the hill, and the market is gone. Nobody bought you.`);
    this.system(`You're left alone on a cold, empty hillside. The hunt is over.`);
    this.record("survived");
  }

  /** The whole place, every room (the hunt's location is only what's open now). */
  /**
   * The Prison of the Damned: a key taken from a guard just eaten opens its cell; the guards walk
   * their rounds (anyone walking into the mimic's room gets a stealth check); every few turns they
   * move a prisoner between two cells they still hold the keys to.
   */
  private prisonRounds() {
    const whole = this.wholeLocation;
    const prison = whole.prison;
    if (!prison) return;
    const { mimicRoom, turn } = this.hunt;
    // Locked as the map stood until now (a cell cut off from everything)
    const wasLocked = prisonCells(whole).filter(c => (this.hunt.location.roomGraph[c] ?? []).length === 0);
    for (const cell of unlockedCells(whole, this.hunt.party).filter(c => wasLocked.includes(c))) {
      this.evolve(`🗝️ Something clinks inside you: the ${prison.keys[cell]}'s key. The ${cell} is now open to you.`);
    }
    const wasLured = new Set(this.before.party.filter(a => a.isAttracted).map(a => a.id));
    const justLured = new Set(this.hunt.party.filter(a => a.isAttracted && !wasLured.has(a.id)).map(a => a.id));
    const rounds = walkRounds(this.hunt.party, whole, turn, justLured);
    this.set({ party: rounds.party });
    rounds.steps.forEach(s => this.info(`${s.member.name} walks from the ${s.from} to the ${s.to}.`));
    this.stealth(rounds.steps.filter(s => s.to === mimicRoom).map(s => s.member));
    if (this.over) return;
    if (transferDue(whole, turn)) {
      const transfer = pickTransfer(whole, this.hunt.party, this.random);
      if (transfer) {
        const [first, swap] = transfer.moves;
        this.info(swap
          ? `⛓️ Keys rattle. The guards swap the ${first.member.name} in the ${first.from} with the ${swap.member.name} in the ${swap.from}.`
          : `⛓️ Keys rattle. The guards drag the ${first.member.name} from the ${first.from} to the ${first.to}.`);
        const moved = new Map(transfer.moves.map(m => [m.member.id, m.to]));
        this.set({ party: this.hunt.party.map(a => moved.has(a.id) ? { ...a, location: moved.get(a.id) as RoomName, isAttracted: false } : a) });
      }
    }
    this.set({ location: prisonView(whole, this.hunt.party) });
  }

  private get wholeLocation(): HuntLocation {
    return LOCATIONS.find(l => l.id === this.hunt.location.id) ?? this.hunt.location;
  }

  /** Everyone still in the hunt goes their own way (the caravan's road is over, one way or another), and the hunt is done. */
  private caravanEnds(end: NonNullable<Hunt["caravanEnd"]>) {
    this.set({ caravanEnd: end, party: this.hunt.party.map(a => stillInHunt(a) ? { ...a, isAlive: false, isAttracted: false, fled: true } : a) });
    this.record("survived");
  }

  private caravanDeparts(index: number) {
    const caravan = this.hunt.location.caravan;
    if (!caravan) return;
    const stop = caravan.stops[index];
    const wagons = caravan.wagons as readonly RoomName[];
    const { mimicRoom } = this.hunt;
    if (!wagons.includes(mimicRoom)) {
      this.alert(`🐴 Wheels creak, the whip cracks, and the caravan rolls out of ${stop.name} without you.`);
      this.system(`You were left behind.`);
      this.caravanEnds("leftBehind");
      return;
    }
    // Its own people climb back aboard (at the nearest wagon); anyone else not on a wagon stays behind
    const view = this.hunt.location;
    const boarded: PartyMember[] = [];
    const stayed: string[] = [];
    const party = this.hunt.party.map(a => {
      if (!stillInHunt(a) || wagons.includes(a.location)) return a;
      if (isCaravanMember(view, a)) {
        const moved = { ...a, location: nearestWagon(view, a.location), isAttracted: false };
        boarded.push(moved);
        return moved;
      }
      stayed.push(a.name);
      return { ...a, isAlive: false, isAttracted: false, fled: true };
    });
    this.set({
      party,
      creatures: this.hunt.creatures.filter(c => c.isConsumed || wagons.includes(c.location)),
      caravanRooms: [],
      location: caravanView(this.wholeLocation, []),
    });
    this.info(`🐴 ${stop.leave}`);
    if (boarded.length) this.info(`${boarded.map(a => a.name).join(", ")} ${plural(boarded.length, "climbs", "climb")} back aboard.`);
    if (stayed.length) this.info(`${stayed.join(", ")} ${plural(stayed.length, "stays", "stay")} behind.`);
    // Climbing aboard your wagon, they get a look at you
    this.stealth(boarded.filter(a => a.location === mimicRoom && notices(a)));
  }

  private caravanStops(index: number) {
    const caravan = this.hunt.location.caravan;
    if (!caravan) return;
    const stop = caravan.stops[index];
    const open = pickSideRooms(stop, this.random);
    this.set({ caravanRooms: open, location: caravanView(this.wholeLocation, open) });
    this.info(`🏘️ ${stop.arrive}`);
    this.info(`Around the wagons: the ${open.join(", the ")}.`);
    const locals = caravanLocals(stop, open, caravan.maxPeople - this.active.length, `stop${index}`, this.random);
    if (locals.length) {
      this.set({ party: [...this.hunt.party, ...locals] });
      this.update({ adventurersMet: withDiscovered(this.character.adventurersMet, locals) });
      locals.forEach(a => this.info(`${a.name} (${a.type}) is at the ${a.location}.`));
    }
    // And something small from the place (a cat, a pigeon…)
    const pool = this.hunt.location.locationCreatures.filter(c => c.rooms?.some(r => open.includes(r as RoomName)));
    if (pool.length) {
      const template = this.pick(pool);
      const rooms = open.filter(r => template.rooms?.includes(r));
      this.set({ creatures: [...this.hunt.creatures, { ...template, uid: `sc_stop${index}`, isConsumed: false, location: this.pick(rooms) }] });
    }
  }

  private caravanArrives() {
    const caravan = this.hunt.location.caravan;
    if (!caravan) return;
    this.alert(`🏙️ ${caravan.destination.arrive}`);
    this.info(`The passengers climb down and scatter into the streets. Nobody counts the crates.`);
    this.update({ caravanArrived: true });
    this.evolve(`🐴 Along for the Ride! You rode the whole road to ${caravan.destination.name}, and nobody ever noticed the extra passenger.`);
    this.caravanEnds("arrived");
  }

  // The Long After: every few turns the dig opens another sealed room (cut free of the vines, or
  // dug out), and it joins the hunt. Once the last is open, whoever was overseeing it leaves.
  private dig() {
    const { location, turn, sealedRooms = [] } = this.hunt;
    const dig = location.dig;
    if (!dig || !digDue(location, turn, sealedRooms)) return;
    const room = nextOpened(location, sealedRooms, this.random);
    if (!room) return;
    const full = LOCATIONS.find(l => l.id === location.id) ?? location;
    const sealed = sealedRooms.filter(r => r !== room);
    this.set({ sealedRooms: sealed, location: sealedView(full, sealed) });
    this.info(`⛏️ ${dig.opened[room] ?? `The ${room} is open.`}`);
    this.emerge(room);
    if (sealed.length > 0 || !dig.leaves) return;
    const leaving = this.hunt.party.find(a => a.name === dig.leaves?.name && stillInHunt(a));
    if (!leaving) return;
    this.set({ party: this.hunt.party.map(a => a.id === leaving.id ? { ...a, isAlive: false, isAttracted: false, fled: true } : a) });
    this.escape(dig.leaves.line);
  }

  // The Hollow Court: every few turns another wave of the crusade comes through the gate, and the
  // last is led by the Siege Champion
  private siege() {
    const { location, turn, wavesArrived = 0 } = this.hunt;
    const siege = location.siege;
    if (!siege || !waveDue(location, turn, wavesArrived)) return;
    const wave = wavesArrived + 1;
    const arrivals = siegeWave(location, wave, this.random, this.hunt.breached ?? []);
    this.set({
      wavesArrived: wave, party: [...this.hunt.party, ...arrivals],
      // Each wave brings another of your subjects to place
      ...(siege.minions ? { minionsToPlace: (this.hunt.minionsToPlace ?? 0) + 1 } : {}),
    });
    const names = arrivals.map(a => a.name).join(", ");
    if (wave === siege.waves) {
      this.alert(`⚔️ Trumpets at the ${siege.entry}! The last of the crusade marches in, ${siege.champion} at its head: ${names}. (+${siege.suspicion} suspicion)`);
    } else {
      this.alert(`⚔️ The crusade's wave ${wave} of ${siege.waves} storms the ${siege.entry}: ${names}. (+${siege.suspicion} suspicion)`);
    }
    this.raise(siege.suspicion);
  }

  // The Hollow Court's walls: on the breach turn, every moat that still has its Serpent breaks
  // through into the room beyond (a new door), and the siege can come in that way from then on
  private breach() {
    const { location, turn, party } = this.hunt;
    const breach = location.breach;
    if (!breach || turn !== breach.turn || this.hunt.breached?.length) return;
    const moats = wallsToBreach(location, party);
    if (moats.length === 0) return;
    this.set({ breached: moats, location: breachedView(location, moats) });
    for (const moat of moats) {
      this.alert(`🐍 With a roar, the ${breach.by} batters through the wall of the ${moat} into the ${breach.walls[moat]}! The moat is open: the crusaders can use it as another entrance.`);
    }
  }

  // Whatever was shut in a room the dig has just opened: a small mimic in the Treasury (now and
  // then), a creature anywhere else (often)
  private emerge(room: RoomName) {
    const emerges = this.hunt.location.dig?.emerges;
    if (!emerges) return;
    if (emerges.rival && room === emerges.rival.room) {
      if (this.random() >= emerges.rival.chance) return;
      const rival: RivalMimic = {
        id: `rival_${this.hunt.rivals.length}`, kind: "small", room, revealed: true, consumed: false, clueGiven: true,
        disguise: RIVAL_DISGUISES[Math.floor(this.random() * RIVAL_DISGUISES.length)],
      };
      this.set({ rivals: [...this.hunt.rivals, rival] });
      this.alert(`🪙 ${emerges.rival.line}`);
      return;
    }
    if (this.random() >= emerges.creatureChance) return;
    const pool = this.hunt.location.locationCreatures.filter(c => !c.rooms || c.rooms.includes(room));
    if (pool.length === 0) return;
    const template = pool[Math.floor(this.random() * pool.length)];
    const uid = `sc_dig_${this.hunt.turn}`;
    this.set({ creatures: [...this.hunt.creatures, { ...template, uid, isConsumed: false, location: room }] });
    this.info(`A ${template.name} scurries out of the ${room}, disturbed for the first time in an age.`);
  }

  // The Tear in Time's tar pits: whoever ends a turn there may get stuck. The stuck sink a little
  // each turn, and after sinkTurns they're gone. The mimic never sticks: the tar can't tell it from a rock.
  private tar() {
    const pits = this.hunt.location.tarPits;
    if (!pits) return;
    const lines: string[] = [];
    this.set({
      party: this.hunt.party.map(a => {
        if (!stillInHunt(a) || a.location !== pits.room) return a;
        if (a.tarStuck !== undefined) {
          const stuck = a.tarStuck + 1;
          if (stuck >= pits.sinkTurns) {
            lines.push(`${a.name} slips under the tar and is gone.`);
            return { ...a, tarStuck: stuck, isAlive: false, isAttracted: false, isSunk: true };
          }
          lines.push(`${a.name} sinks deeper into the tar, struggling.`);
          return { ...a, tarStuck: stuck };
        }
        if (this.random() >= pits.stickChance) return a;
        lines.push(`${a.name} steps into the ${pits.room}, and the tar takes hold. They're stuck fast.`);
        return { ...a, tarStuck: 0 };
      }),
    });
    lines.forEach(l => this.alert(`🕳️ ${l}`));
  }

  // The Tear in Time: the volcano rumbles a turn ahead, then erupts (once, if this hunt rolled one).
  // The crater room's occupants are killed; the rooms next to it are roasted (cheap meals). Small
  // creatures there are gone. A mimic caught in it pays a toll (see eruptionToll), unless it's the Volcano.
  private erupt() {
    const { turn, eruptionTurn, mimicRoom } = this.hunt;
    const zone = eruptionZone(this.hunt.location);
    if (!zone || !eruptionTurn) return;
    if (turn === eruptionTurn - 1) {
      this.alert(`🌋 The ground shudders. Smoke pours from the ${zone.crater}, and the air tastes of ash. Something is coming.`);
      return;
    }
    if (turn !== eruptionTurn) return;
    const blast = [zone.crater, ...zone.edge];
    const killed: string[] = [];
    const roasted: string[] = [];
    this.set({
      eruptionTurn: null,
      erupted: true,
      party: this.hunt.party.map(a => {
        if (!stillInHunt(a) || !blast.includes(a.location)) return a;
        if (a.location === zone.crater) {
          killed.push(a.name);
          return { ...a, isAlive: false, isAttracted: false, isBurned: true };
        }
        roasted.push(a.name);
        return { ...a, isAlive: false, isAttracted: false, isRoasted: true };
      }),
      creatures: this.hunt.creatures.filter(c => c.isConsumed || !blast.includes(c.location)),
    });
    this.alert(`🌋 The mountain erupts! Fire pours down the ${zone.crater} and spills into the ${zone.edge.join(" and ")}.`);
    if (killed.length) this.alert(`${killed.join(", ")} ${plural(killed.length, "is", "are")} swallowed by the fire. Nothing is left.`);
    if (roasted.length) this.alert(`${roasted.join(", ")} ${plural(roasted.length, "falls", "fall")} in the ash, roasted where they stood. A meal, for anyone who wants one.`);
    if (!blast.includes(mimicRoom)) return;
    if (this.form?.id === ERUPTION_PROOF_FORM) {
      this.info(`The fire pours over you, and you pour it right back. You are the mountain, after all.`);
      return;
    }
    const toll = eruptionToll(this.character, this.random);
    this.update(toll.changes);
    this.alert(`🔥 The eruption catches you too. ${toll.line}`);
  }

  // The Burning Gull, each turn: everyone does what they're doing about the fire (fighting it,
  // running for a way out, dragging someone, lying in the smoke); the fire spreads when it's due;
  // the flames and the smoke take whoever they take; the gutted rooms leave nothing behind; and
  // the mimic burns, if it's in the fire wearing something that burns. Once every room is
  // burning, the roof comes down and the hunt is over.
  private blaze() {
    const whole = this.wholeLocation;
    if (!whole.fire) return;
    const { turn, mimicRoom } = this.hunt;
    let burning = this.hunt.burning ?? [whole.fire.start as RoomName];
    const party = new Map(this.hunt.party.map(a => [a.id, a]));
    const patch = (id: string, change: Partial<PartyMember>) => party.set(id, { ...party.get(id)!, ...change });
    const arrived: string[] = [];

    // Rescuers come in from the street every few turns, through a way out the fire hasn't reached
    const come = this.hunt.rescuersCome ?? 0;
    if (turn >= (this.hunt.rescuersAt ?? Infinity) && come < FIRE.rescuers.max) {
      const ways = (whole.fire.exits as readonly RoomName[]).filter(e => !burning.includes(e));
      const rescuer = ways.length ? rescuerArrives(this.pick(ways), come, this.random) : null;
      if (rescuer) {
        const anyoneDown = [...party.values()].some(a => stillInHunt(a) && a.fire === "fainted");
        const beeline = anyoneDown && this.random() < FIRE.beelineChance;
        party.set(rescuer.id, { ...rescuer, fire: beeline ? "rescuing" : "fighting" });
        this.update({ adventurersMet: withDiscovered(this.character.adventurersMet, [rescuer]) });
        this.alert(beeline
          ? `🪣 A ${rescuer.name} rushes in through the ${rescuer.location}, shouting: "Is anyone still in there?"`
          : `🪣 A ${rescuer.name} comes running in through the ${rescuer.location} with a bucket, to fight the fire.`);
        if (rescuer.location === mimicRoom) arrived.push(rescuer.id);
      }
      this.set({ rescuersCome: come + 1, rescuersAt: nextRescuerTurn(turn, this.random) });
    }

    // Everyone does what they're doing
    const draggedBy = () => new Set([...party.values()].map(x => x.dragging).filter(Boolean));
    const fighting = new Map<RoomName, string[]>();
    const moveTo = (id: string, to: RoomName) => {
      patch(id, { location: to, isAttracted: false });
      if (to === mimicRoom) arrived.push(id);
    };
    for (const id of [...party.keys()]) {
      const a = party.get(id)!;
      if (!stillInHunt(a) || !a.fire || a.fire === "fainted") continue;

      // A rescuer fighting the fire drops everything when someone goes down (that's what they came for)
      if (a.rescuer && a.fire === "fighting") {
        const taken = draggedBy();
        const down = [...party.values()].find(x => stillInHunt(x) && x.fire === "fainted" && !taken.has(x.id));
        if (down) {
          this.info(`${a.name} drops the bucket: someone's down in the ${down.location}!`);
          patch(id, { fire: "rescuing" });
        }
      }
      // Fighting beside someone who has fainted: maybe they stop to drag them out
      if (party.get(id)!.fire === "fighting") {
        const taken = draggedBy();
        const lying = [...party.values()].find(x => stillInHunt(x) && x.fire === "fainted" && x.location === a.location && !taken.has(x.id));
        if (lying && this.random() < FIRE.dragChance) {
          this.info(`${a.name} drops the bucket, grabs ${lying.name} under the arms and starts dragging them toward the door.`);
          patch(id, { fire: "fleeing", dragging: lying.id });
        }
      }
      // Fighting: from a room next to the flames; a room back each time they reach it
      if (party.get(id)!.fire === "fighting") {
        const to = fighterStep(whole, burning, a.location);
        if (to === a.location) {
          fighting.set(a.location, [...(fighting.get(a.location) ?? []), a.name]);
          continue;
        }
        if (to) {
          moveTo(id, to);
          this.info(burning.includes(a.location)
            ? `${a.name} falls back from the ${a.location} into the ${to}, still beating at the flames.`
            : `${a.name} hurries into the ${to} with a bucket, toward the fire.`);
          continue;
        }
        this.info(`${a.name} is cut off in the ${a.location}, with fire on every side. They drop the bucket and run.`);
        patch(id, { fire: "fleeing" });
      }

      // Come in from the street: straight for whoever has fainted (or, with nobody to save, into the fight)
      const now = party.get(id)!;
      if (now.fire === "rescuing") {
        const taken = draggedBy();
        const down = [...party.values()].filter(x => stillInHunt(x) && x.fire === "fainted" && !taken.has(x.id));
        if (down.length === 0) {
          this.info(`${now.name} finds nobody left to carry out, and grabs a bucket instead.`);
          patch(id, { fire: "fighting" });
          continue;
        }
        const nearest = down.reduce((best, x) => getRoomDistance(whole, now.location, x.location) < getRoomDistance(whole, now.location, best.location) ? x : best);
        if (nearest.location === now.location) {
          this.info(`${now.name} finds ${nearest.name} senseless on the floor of the ${now.location}, and hauls them up.`);
          patch(id, { fire: "fleeing", dragging: nearest.id });
          continue;
        }
        const to = stepToward(whole, now.location, nearest.location);
        moveTo(id, to);
        this.info(`${now.name} pushes into the smoke of the ${to}, calling for ${nearest.name}.`);
        continue;
      }

      // Running for it, maybe dragging someone
      const runner = party.get(id)!;
      let dragged = runner.dragging ? party.get(runner.dragging) : undefined;
      if (dragged && (!stillInHunt(dragged) || dragged.location !== runner.location)) dragged = undefined;
      if (!dragged) {
        const taken = draggedBy();
        const lying = [...party.values()].find(x => stillInHunt(x) && x.fire === "fainted" && x.location === runner.location && !taken.has(x.id));
        if (lying && this.random() < FIRE.dragChance) {
          dragged = lying;
          this.info(`${runner.name} hauls ${lying.name} up by the arms and starts dragging them toward the door.`);
        }
      }
      patch(id, { dragging: dragged?.id });
      // At a way out: out into the street, with whoever they're dragging
      if ((whole.fire.exits as readonly string[]).includes(runner.location)) {
        if (dragged) patch(dragged.id, { isAlive: false, isAttracted: false, fled: true });
        // A rescuer who brought someone out goes straight back in for the next
        if (runner.rescuer && dragged) {
          patch(id, { fire: "rescuing", dragging: undefined });
          this.escape(`${runner.name} drags ${dragged.name} out through the ${runner.location} into the night air, then turns and goes straight back in.`);
          continue;
        }
        patch(id, { isAlive: false, isAttracted: false, fled: true, dragging: undefined });
        this.escape(dragged
          ? `${runner.name} drags ${dragged.name} out through the ${runner.location}, coughing, into the night air.`
          : `${runner.name} bolts out through the ${runner.location} and doesn't look back.`);
        continue;
      }
      // The smoke: half the time they get nowhere (a rescuer, who came in that way, less often)
      if (this.random() < (runner.rescuer ? FIRE.rescuerStumbleChance : FIRE.stumbleChance)) {
        this.info(dragged
          ? `${runner.name} struggles to drag ${dragged.name} through the smoke of the ${runner.location}, and gets nowhere.`
          : `${runner.name} stumbles through the smoke of the ${runner.location}, groping for the door.`);
        continue;
      }
      const exit = nearestExit(whole, runner.location);
      const to = exit ? stepToward(whole, runner.location, exit) : runner.location;
      if (to === runner.location) continue;
      moveTo(id, to);
      if (dragged) patch(dragged.id, { location: to, isAttracted: false });
      this.info(dragged ? `${runner.name} drags ${dragged.name} from the ${runner.location} to the ${to}.` : `${runner.name} runs from the ${runner.location} to the ${to}.`);
    }
    for (const [room, names] of fighting) {
      const tool = this.pick(FIREFIGHTING_TOOLS);
      this.info(`🪣 ${names.join(" and ")} ${plural(names.length, "beats", "beat")} at the flames from the ${room} with ${tool}.`);
    }

    // The fire spreads, when it's due
    const caught: string[] = []; 
    let justCaught: RoomName | null = null;
    if (turn >= (this.hunt.spreadAt ?? Infinity)) {
      const room = spreadTarget(whole, burning, this.random);
      if (room) {
        burning = [...burning, room];
        justCaught = room;
        this.alert(room === mimicRoom ? `🔥 The fire spreads into the ${room}, all around you!` : `🔥 The fire spreads into the ${room}!`);
        for (const a of [...party.values()].filter(x => stillInHunt(x) && x.location === room)) {
          const chance = a.fire === "fainted" ? FIRE.faintedCatchChance : FIRE.catchChance;
          if (this.random() < chance) {
            patch(a.id, { isAlive: false, isAttracted: false, isRoasted: true, dragging: undefined });
            caught.push(a.name);
          }
        }
        if (caught.length) this.alert(`${caught.join(", ")} ${plural(caught.length, "is", "are")} caught as the flames roll in. Charred, where they fell: a meal, while the fire's still here.`);
        const lost = this.hunt.creatures.filter(c => !c.isConsumed && c.location === room);
        if (lost.length) this.set({ creatures: this.hunt.creatures.filter(c => !lost.includes(c)) });
      }
      this.set({ spreadAt: nextSpreadTurn(turn, this.random) });
    }

    // The flames and the smoke (those fighting it are next to it turn after turn, so it gets to them in the end)
    const burned: string[] = [];
    for (const a of [...party.values()]) {
      if (!stillInHunt(a) || !a.fire) continue;
      // Whoever was in the room the fire just reached has already had their chance of being caught
      if (a.location !== justCaught && burning.includes(a.location) && this.random() < (a.fire === "fainted" ? FIRE.faintedBurnChance : FIRE.burnChance)) {
        patch(a.id, { isAlive: false, isAttracted: false, isRoasted: true, dragging: undefined });
        burned.push(a.name);
      } else if (a.fire !== "fainted" && nearFire(whole, burning, a.location) && this.random() < FIRE.faintChance) {
        patch(a.id, { fire: "fainted", dragging: undefined, isAttracted: false });
        this.alert(a.fire === "fighting"
          ? `${a.name}, too long at the flames, chokes on the smoke and crumples to the floor of the ${a.location}.`
          : `${a.name} chokes on the smoke and crumples to the floor of the ${a.location}.`);
      }
    }
    if (burned.length) this.alert(`The flames take ${burned.join(", ")}. Charred, where they fell: a meal, while the fire's still here.`);

    // The fire has moved on from the gutted rooms: nothing left there is anything but ash
    const gutted = guttedRooms(whole, burning);
    const ash = [...party.values()].filter(a => gutted.includes(a.location) && !a.isConsumed && (stillInHunt(a) || (a.isRoasted && !a.isBurned)));
    ash.forEach(a => patch(a.id, { isAlive: false, isAttracted: false, isRoasted: false, isBurned: true, dragging: undefined }));
    if (ash.length) this.alert(`The fire closes over ${ash.map(a => a.name).join(", ")}. Nothing is left but ash.`);
    // Everyone, the rescuers just come in included (in the order they joined)
    this.set({ party: [...party.values()], burning });

    // The mimic, in the fire
    if (burning.includes(mimicRoom)) {
      const flammable = flammableMaterials(this.character.currentAppearance);
      if (flammable.length > 0) {
        const burns = (this.hunt.burns ?? 0) + 1;
        this.set({ burns });
        const left = this.patienceLeft();
        this.alert(`🔥 The flames catch your ${flammable.join(" and ")}. It burns! (−1 Patience for the rest of the hunt; ${burns} ${plural(burns, "burn")} so far)`
          + (left === 1 ? " One more, and it'll be too much." : ""));
        if (left <= 0) return this.burnedUp();
      } else if (!this.before.burning?.includes(mimicRoom) || this.before.mimicRoom !== mimicRoom) {
        this.info(`The flames wash over you. Nothing you're made of will burn.`);
      }
    }

    // Whoever ran into the mimic's room gets a look at it, smoke or no smoke
    this.stealth(this.hunt.party.filter(a => arrived.includes(a.id) && notices(a) && a.location === mimicRoom));
    if (this.over) return;
    if (burning.length >= whole.rooms.length) this.burnedDown();
  }

  /**
   * The plague, each turn (once everyone has moved): the sick get closer to dying of it, and the
   * dead are nothing anyone would eat; it spreads to whoever shares a room with someone sick; and
   * the plague doctors walk to the bodies, a room a turn, and burn them. A doctor walking into the
   * mimic's room gets a stealth check.
   */
  private plague() {
    const { mimicRoom, location } = this.hunt;
    const sickRooms = new Set(this.hunt.party.filter(a => stillInHunt(a) && a.sick !== undefined).map(a => a.location));
    const lines: string[] = [];
    const party = this.hunt.party.map(a => {
      if (!stillInHunt(a)) return a;
      if (a.sick !== undefined) {
        const sick = a.sick - 1;
        if (sick <= 0) {
          lines.push(a.location === mimicRoom
            ? `☠️ ${a.name} sinks to the floor beside you, burning with fever, and doesn't get up.`
            : `☠️ The coughing in the ${a.location} stops. The plague has taken ${a.name}.`);
          return { ...a, sick: 0, isAlive: false, isAttracted: false, diedOfPlague: true };
        }
        if (sick === 2) lines.push(`${a.name} is gray and shaking. The plague will have them soon.`);
        return { ...a, sick };
      }
      // Caught from someone sick in the same room (as things stood before anyone died this turn)
      if (canCatchPlague(a) && sickRooms.has(a.location) && this.random() < PLAGUE.spread) {
        lines.push(`${a.name} has started to cough. They've caught it.`);
        return fallSick(a, this.random);
      }
      return a;
    });
    this.set({ party });
    lines.forEach(l => this.info(l));

    // The doctors see to the dead: each goes to the nearest body nobody's burning, and burns it
    const arrived: string[] = [];
    for (const doctor of this.hunt.party.filter(a => a.plagueDoctor && stillInHunt(a))) {
      const bodies = unburnedPlagueDead(this.hunt.party);
      const target = doctor.toPyre && bodies.some(b => b.location === doctor.toPyre) ? doctor.toPyre
        : bodies.map(b => b.location).sort((x, y) => getRoomDistance(location, doctor.location, x) - getRoomDistance(location, doctor.location, y))[0];
      if (!target) {
        if (doctor.toPyre) this.patchMember(doctor.id, () => ({ toPyre: undefined }));
        continue;
      }
      const room = doctor.location === target ? target : stepToward(location, doctor.location, target);
      if (room !== doctor.location) arrived.push(doctor.id);
      if (room === target) {
        const body = bodies.find(b => b.location === target)!;
        this.patchMember(body.id, () => ({ cremated: true }));
        this.patchMember(doctor.id, () => ({ location: room, toPyre: undefined }));
        this.info(room === mimicRoom
          ? `🔥 ${doctor.name} drags ${body.name}'s body into a heap and burns it, right beside you. The smoke smells of cloves.`
          : `🔥 Smoke rises from the ${room}: ${doctor.name} is burning ${body.name}'s body.`);
      } else {
        this.patchMember(doctor.id, () => ({ location: room, toPyre: target }));
      }
    }
    this.stealth(this.hunt.party.filter(a => arrived.includes(a.id) && notices(a) && a.location === mimicRoom));
  }

  /**
   * The Author's Study: each turn the Author shares the mimic's room, they write another line of
   * their Codex entry on it. Once it's written (`study.entryLines`), the mimic is found out.
   */
  private writeEntry() {
    const study = this.hunt.location.study;
    if (!study) return;
    const author = this.hunt.party.find(a => a.name === study.author);
    if (!author || !stillInHunt(author) || author.location !== this.hunt.mimicRoom) return;
    const entry = (this.hunt.entry ?? 0) + 1;
    this.set({ entry });
    const form = this.form?.name.toLowerCase() ?? "you";
    if (entry >= study.entryLines) {
      this.alert(`✒️ ${the(author.name, true)} signs the entry with a flourish: "Mimic. Seen here as a ${form}. Do not sit on it." Now everyone will know what you are.`);
      this.raise(MAX_SUSPICION);
      return;
    }
    const left = study.entryLines - entry;
    if (left <= 2) this.alert(`✒️ ${the(author.name, true)} is writing faster now. The entry on you is nearly finished. (${entry}/${study.entryLines})`);
    else this.info(`✒️ ${the(author.name, true)} glances at the ${form} and writes another line. (Entry: ${entry}/${study.entryLines})`);
  }

  /** The Author's Study: how much the form worn fools the Author (see studyObscurity). */
  get authorFooled(): number {
    const id = this.form?.id;
    return id ? this.hunt.studyBonus?.[id] ?? 0 : 0;
  }

  /**
   * Hidden forms found by eating someone (pass them unmasked): the Caged Harpy's cage (the
   * Aviary), or one of the undead while wearing Gravecloth (the Coffin). The changes to save.
   */
  mealSecrets(member: Pick<PartyMember, "name" | "type">): Partial<MimicCharacter> {
    const found = [
      ...(member.name === CAGED_HARPY ? [AVIARY] : []),
      ...(member.type === "Undead" && hasMagic(this.character.currentAppearance, "Gravecloth") ? [COFFIN] : []),
    ];
    let unlockedForms = this.character.unlockedForms ?? [];
    for (const formId of found) {
      const unlocked = unlockHiddenForm({ unlockedForms }, formId);
      if (!unlocked) continue;
      unlockedForms = unlocked.unlockedForms;
      this.evolve(unlocked.line);
    }
    return unlockedForms === (this.character.unlockedForms ?? []) ? {} : { unlockedForms };
  }

  /**
   * Eating someone sick with the plague: it counts toward Ring Around the Rosy (the changes to
   * save), and may give the mimic a plague sickness, unless it's sick already (one at a time).
   */
  catchPlague(member: Pick<PartyMember, "sick" | "name">): Partial<MimicCharacter> {
    if (member.sick === undefined) return {};
    if (!this.hunt.sickness && this.random() < PLAGUE.catchChance) {
      const sickness = PLAGUE_SICKNESSES[Math.floor(this.random() * PLAGUE_SICKNESSES.length)];
      this.set({ sickness });
      this.alert(`🤢 ${member.name} was sick, and now so are you: ${sickness.name}. ${sickness.description} ${Object.entries(sickness.penalties).map(([k, v]) => `–${v} ${k}`).join(", ")} for the rest of the hunt. The plague doctors will see it on you.`);
    }
    return { plagueVictimsEaten: (this.character.plagueVictimsEaten ?? 0) + 1 };
  }

  /**
   * Patience the mimic has left, before the usual floor of 1: its own, less its sickness and burns
   * and any form-tier penalty. At 0 or below, the Burning Gull's flames have burned it up.
   */
  private patienceLeft(): number {
    const { penalties } = effectiveStats(this.character, huntAilment(this.hunt), this.form);
    return this.character.patience - penalties.sickness.patience - penalties.formTier.patience;
  }

  /**
   * The Burning Gull: burned until there's no Patience left. The hunt is lost (failed), but nobody
   * saw what the mimic was, so nothing is burned: not the place, not the form.
   */
  private burnedUp() {
    this.alert(`🔥 The fire has eaten too much of you. Charred and smoking, you drag what's left of yourself out into the dark.`);
    this.system(`Too badly burned to go on. The hunt is lost, but nobody saw what you were.`);
    this.set({ ending: "burnedUp" });
    this.record("failed");
  }

  /** The Burning Gull: every room is burning, and the roof comes down. Whoever's still inside is lost; the mimic slips out. */
  private burnedDown() {
    const burning = this.hunt.burning ?? [];
    const lost = this.hunt.party.filter(a => (stillInHunt(a) && burning.includes(a.location)) || (a.isRoasted && !a.isConsumed));
    this.set({
      fireEnd: "burnedDown",
      party: this.hunt.party.map(a => lost.includes(a) ? { ...a, isAlive: false, isAttracted: false, isRoasted: false, isBurned: true }
        : stillInHunt(a) ? { ...a, isAlive: false, isAttracted: false, fled: true } : a),
    });
    this.alert(`🔥 With a roar, the roof of ${the(this.hunt.location.name)} comes down.${lost.length ? ` ${lost.map(a => a.name).join(", ")} ${plural(lost.length, "is", "are")} lost in it.` : ""}`);
    this.system(`You slip out through the smoke while the whole street watches the fire. The hunt is over.`);
    this.record("survived");
  }

  // The Founders' Fair: a volley over a random room every few turns, distracting it and the rooms
  // next to it for a turn. The crew comes looking for rockets: a crate-shaped mimic gets thrown out.
  private fireworks() {
    const { location, turn, mimicRoom } = this.hunt;
    if (!fireworksDue(location, turn)) {
      this.set({ fireworksRoom: null });
      return;
    }
    const room = this.pick(location.rooms);
    this.set({ fireworksRoom: room });
    this.alert(`🎆 A volley of fireworks bursts over the ${room}! Everyone there and next door is staring at the sky.`);
    const rummage = room === mimicRoom ? fireworksRummage(location, this.form) : null;
    if (rummage === null) return;
    const occupied = [
      ...this.active.map(a => a.location),
      ...this.hunt.rivals.filter(r => !r.consumed).map(r => r.room),
    ];
    const to = tossRoom(location, mimicRoom, occupied, this.random);
    this.alert(`The fireworks crew pries your lid open, looking for more rockets. "Empty! Who left this here?" They heave you out into the ${to}. (+${rummage} suspicion)`);
    this.moveTo(to);
    this.stir();
    this.raise(rummage);
  }

  // Stargazers' Hill: every few turns a star fragment lands somewhere, unless one was lying about
  // when the turn began (so a star claimed this turn means the sky waits for the next one)
  private starfall() {
    const { location, turn, mimicRoom } = this.hunt;
    if (!location.starfall || !starfallDue(location, turn) || this.before.starFragment) return;
    const room = this.pick(location.rooms);
    this.set({ starFragment: room });
    const landing = location.starfall.landings[room] ?? `comes down in the ${room}`;
    this.alert(room === mimicRoom
      ? `🌠 The sky splits open, and a fragment of star ${landing}, right beside you. Every head on the hill turns your way.`
      : `🌠 The sky splits open, and a fragment of star ${landing}! Every head turns.`);
  }

  // The Sinking Ship: each turn brings it closer to going under. When it sinks, anyone still
  // aboard takes to the lifeboats (counted as fled) and the hunt ends.
  private sinking(total: number) {
    const { turn } = this.hunt;
    if (turn > total) return;
    const warning = sinkingWarning(total, turn);
    if (warning) this.alert(warning);
    if (turn < total) return;
    this.set({ party: this.hunt.party.map(a => stillInHunt(a) ? { ...a, isAlive: false, isAttracted: false, fled: true } : a) });
    this.alert(`🌊 The ship rolls over and slides beneath the waves. Whoever is left scrambles for the lifeboats.`);
    this.system(`You let the current carry you ashore, heavier than you came. The hunt is over.`);
  }

  // The Snowbound Lodge: after each turn, the cold takes its toll (see chillParty)
  private frost() {
    const { party, frozen, numb } = chillParty(this.hunt.party, this.hunt.location);
    this.set({ party });
    numb.forEach(a => this.info(`❄️ ${a.name}'s teeth are chattering. They won't last much longer in this cold.`));
    frozen.forEach(a => this.alert(`🧊 ${a.name} stops moving. Frozen solid, in the ${a.location}.`));
    if (frozen.length > 0 && this.active.length === 0) {
      this.system(`The lodge falls silent. Nothing moves but you, and whatever the ice has left for you.`);
    }
  }

  /** Done: what's checked after every action, then the result. */
  finish(): TurnResult {
    const { hunt } = this;
    this.set({ peakSuspicion: Math.max(hunt.peakSuspicion, hunt.suspicion) });
    // The cat knows: once per cat per hunt, whenever one is in the mimic's room
    if (!hunt.ending) {
      const staring = hunt.creatures.filter(c =>
        !c.isConsumed && c.location === hunt.mimicRoom && isCat(c) && !hunt.catsThatKnow.includes(c.uid));
      if (staring.length > 0) {
        staring.forEach(() => this.info(CAT_KNOWS_LINE));
        this.set({ catsThatKnow: [...hunt.catsThatKnow, ...staring.map(c => c.uid)] });
      }
    }
    // The Endless Library: the Warlock eaten, the hunt is over (Forbidden Knowledge)
    const warlock = this.hunt.location.library?.warlock;
    if (warlock && !this.hunt.warlockEaten && this.hunt.party.some(a => a.name === warlock && a.isConsumed)) {
      this.update({ warlockEaten: true });
      this.evolve(`📖 Forbidden Knowledge! You found the Warlock's study, and everything he knew is yours now.`);
      this.info(`With its Warlock gone, the library stops turning. The shelves settle, the doors stay where they are, and the readers find their way out at last.`);
      this.set({ warlockEaten: true, party: this.hunt.party.map(a => stillInHunt(a) ? { ...a, isAlive: false, isAttracted: false, fled: true } : a) });
      this.record("survived");
    }
    // The Traveling Caravan: once its own people are all gone, it isn't going anywhere
    const caravan = this.hunt.location.caravan;
    if (caravan && !this.hunt.ending && !this.hunt.caravanEnd
      && !this.hunt.party.some(a => isCaravanMember(this.hunt.location, a) && stillInHunt(a))) {
      this.info(`The last of the caravan's own is gone. The wagons stand still on the road, and the other travelers take what they can carry and go.`);
      this.info(`I wonder where they were going? We'll never find out now...`);
      this.caravanEnds("devoured");
    }
    if (huntCleared(this.hunt)) this.record("survived");
    return { hunt: this.hunt, character: this.character, changes: this.changes, log: this.log, evolve: this.readyToEvolve, chooseForms: this.chooseForms };
  }
}
