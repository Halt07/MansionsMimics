// ============================================================
// MANSIONS & MIMICS — Turns
// What each hunt action does: starting the hunt, Relocate, Lure, Strike, Wait, eating what's
// in the room, and changing form or appearance mid-hunt. Each takes the hunt and the character
// and returns the next of both, the log, and what to save (see Turn in ./hunt). Game applies
// the result. Re-exported from ./gameData.
// ============================================================
import type { Appearance, MimicCharacter } from "@/api/schemas/mimicCharacter";
import { getApReward, innateFear, stillInHunt, type PartyMember } from "./adventurerData";
import { withDiscovered, withEaten } from "./codex";
import { BURN_SUSPICION, getAdjacentRooms, getRoomDistance, hasMagic, maxTargetForChance, rollDice } from "./core";
import { PORTER_SISTER, PORTER_TOKEN_LINE, RIVAL_SAME_SHAPE_CHANCE, RIVAL_SAME_SHAPE_LINE } from "./easterEggs";
import {
  FIRE, PLAGUE, nextSpreadTurn, PRANKS, RIVAL_STATS, STAR_FRAGMENT, disguiseOf, remainsMealAp, isTheRealThing, pickTreasurePrize, rivalInRoom,
  caravanView, initiallySealed, isBuyer, libraryView, nextLibraryShift, pickSideRooms, placeRivals, prisonView, sealedView, unmask, type RivalMimic,
} from "./events";
import { formsStillAllowed, effectiveTier, studyFormChoices, studyObscurity } from "./forms";
import { minionRooms, skyward, Turn, type Hunt, type TurnOptions, type TurnResult } from "./hunt";
import { LOCATIONS, type HuntLocation, type MarketVisitor, type RoomName } from "./locationData";
import { resolveLure } from "./lure";
import { BOUNTY_START_SUSPICION, RIVAL_CHANCE, RIVAL_MIN_TIER, generateParty, spawnSmallCreatures, startHunt } from "./mealPrep";
import { ALL_FORMS, type Form } from "./mimicData";
import { TIER_ORDER } from "./vocabulary";
import { VANISHING_LINES, isStationary, moveCreatures, moveParty, notices, rivalAteFirst } from "./movement";
import { CANNIBAL_MIMICS, TITANIC_FEAST_GIANTS, becomePrimordial, branchMealRecords, lureRange, withBiggestMeal, withCount, withFormUsed } from "./stats";
import {
  COLLAPSE_BONUS_AP, LUCKY_WANDER_CHANCE, consumeSuspicion, escapeRoom, needsPartialBites, pickStrikeTarget, resolveBite,
  resolveRivalStrike, resolveSwallow, rollLearning, strikeCandidates, strikeDice, strikeWitnesses, type Witnesses,
} from "./strike";
import { plural, the } from "./text";

/** How a devoured rival is named in the "biggest meal" stat. */
const RIVAL_MEAL_NAMES: Record<RivalMimic["kind"], string> = { lone: "Rival Mimic", nest: "Nest Mimic", elder: "Elder Mimic", small: "Small Mimic" };
/** Waiting always has at least this chance to lower suspicion, however penalized your Patience. */
export const WAIT_MIN_CHANCE = 0.4;

// ---------- the start ----------

/** The mimic has picked its room: set up the hunt (see startHunt) and write it up. */
export function beginHunt(character: MimicCharacter, whole: HuntLocation, chosen: RoomName, opts: TurnOptions = {}): TurnResult {
  const random = opts.random ?? Math.random;
  // The Endless Library: one of its patterns, from the first arrangement, and always from the entrance
  const pattern = whole.library ? Math.floor(random() * whole.library.patterns.length) : 0;
  const room = whole.library ? whole.library.entrance as RoomName : chosen;
  // The Long After: its sealed rooms aren't part of the hunt until the dig opens them. The
  // Traveling Caravan: some of its first stop's side rooms are open (always the one the mimic chose)
  const caravanRooms = whole.caravan ? pickSideRooms(whole.caravan.stops[0], random, room) : null;
  const sealedRooms = caravanRooms ? [] : initiallySealed(whole);
  // The Prison of the Damned: every cell locked, until the mimic has a guard's key
  const location = whole.library ? libraryView(whole, pattern, 0)
    : whole.prison ? prisonView(whole, [])
    : caravanRooms ? caravanView(whole, caravanRooms) : sealedView(whole, sealedRooms);
  const start = startHunt(character, location, room, random);
  const hunt: Hunt = {
    location, mimicRoom: room, party: start.party, creatures: start.creatures, rivals: start.rivals,
    suspicion: start.suspicion, bounty: start.bounty, sickness: start.sickness,
    ...(start.plague ? { plague: true } : {}),
    // Somewhere still burned, in a form still burned (Burn Out, Trial by Fire)
    ...(start.burned.location && start.burned.form ? { returnToBurn: true } : {}),
    // The Author's Study: the forms borrowed for it (the character passed in is wearing them), how
    // much each fools the Author (by how rarely the mimic has hunted in it before now), and his entry
    ...(whole.study ? {
      studyForms: character.forms, studyFormIndex: character.activeFormIndex, entry: 0,
      studyBonus: Object.fromEntries(character.forms.map(f => [f.formId, studyObscurity(character.formHuntCounts, studyFormChoices(character), f.formId)])),
    } : {}),
    actionCount: 0, turn: 0, starFragment: null, fireworksRoom: null, eruptionTurn: start.eruptionTurn, ending: null,
    ...(sealedRooms.length ? { sealedRooms } : {}),
    ...(caravanRooms ? { caravanRooms } : {}),
    ...(start.marketVisitors.length ? { marketVisitors: start.marketVisitors } : {}),
    ...(whole.library ? { library: { pattern, stage: 0, shiftAt: nextLibraryShift(whole, 0, random) } } : {}),
    // The Hollow Court: one of your subjects is there from the start, waiting to be placed
    ...(location.siege?.minions ? { minionsToPlace: 1, minions: [] } : {}),
    // The Burning Gull: the fire has just started, and everyone's reacting to it
    ...(whole.fire ? { burning: [whole.fire.start as RoomName], spreadAt: nextSpreadTurn(0, random), burns: 0, rescuersAt: FIRE.rescuers.first, rescuersCome: 0 } : {}),
    stillTurns: 0, catsThatKnow: [], peakSuspicion: 0, biggestMeal: null,
    seed: Math.floor(random() * 2 ** 31), recorded: false,
  };
  const t = new Turn(hunt, character, { ...opts, random });
  t.update(start.changes);
  const { party, rivals, creatures, sickness, startForm, burned } = start;

  // Through the Tear in Time for the first time: the very first mimic in history
  const primordial = location.branch === "Primordial" ? becomePrimordial(character) : null;
  if (primordial) {
    t.update(primordial.changes);
    t.evolve(primordial.line);
  }

  if (start.bounty) {
    t.alert(`⚠️ A bounty has been placed on the mimic known as "${character.name}". Hunters from across the realm have come to collect.`);
    t.alert(`${party.length} bounty hunters are sweeping ${the(location.name)} — they know exactly what they are looking for.`);
    t.alert(`The hunters enter with weapons drawn. Suspicion starts at ${BOUNTY_START_SUSPICION}.`);
  } else {
    t.info(`You settle into the ${room} of ${the(location.name)}, perfectly still.`);
    t.system(`${party.length} adventurers are exploring nearby.`);
  }
  if (burned.location) t.alert(`🔥 Word of your last hunt here has spread. Everyone is on edge. (+${BURN_SUSPICION} suspicion)`);
  if (burned.form && startForm) t.alert(`🔥 The survivors described a ${startForm.name} that moved. People are watching for one. (+${BURN_SUSPICION} suspicion)`);
  if (sickness) {
    t.alert(`⚠ You are afflicted with ${sickness.name}: ${sickness.description} ${Object.entries(sickness.penalties).map(([k, v]) => `–${v} ${k}`).join(", ")} this hunt.`);
  }
  if (start.plague) {
    const sick = party.filter(a => a.sick !== undefined).length;
    t.alert(`☣️ The plague is here. ${sick} of them ${plural(sick, "is", "are")} already sick, coughing and slow (−${PLAGUE.sickDiscipline} Discipline), and it will kill them in the end: the dead are nothing you'd want to eat. It spreads to whoever shares a room with the sick. Eat someone sick, and you may catch it too. A plague doctor has come; while you're sick, they'll be quicker to see through your disguise.`);
  }
  if (location.study) {
    const author = the(location.study.author, true);
    t.alert(`📖 Everything in here is the size the Author wants it, even you: your forms count as your own size. ${author} is writing a Codex entry about you, a line for every turn you share a room. If it's finished (${location.study.entryLines} lines), everyone will know what you are. ${author} knows the shapes you favour: one you've rarely worn fools them more easily.`);
  }
  if (location.library) {
    t.alert(`📚 The library's rooms never stay put: every few turns, without warning, they turn and slide into new places. Somewhere in here is the Warlock's study. Watch the map.`);
  }
  if (location.fire) {
    t.alert(`🔥 The ${location.fire.start} is on fire, and it's spreading! Nobody has eyes for anything else: anyone in your room can be struck without luring them first. Those caught by the flames can be eaten, until the fire moves past them. Wearing wood or cloth, the flames will burn you too. Help is coming from the street, and if you Lure someone, they might carry you out of here as a valuable.`);
  }
  if (location.prison) {
    t.alert(`⛓️ Every cell here is locked, and each guard carries the key to one of them. Eat a guard, and their key is yours: that cell opens to you. The guards walk the same rounds, over and over.`);
  }
  if (location.market) {
    t.alert(`🏮 Everything here is for sale, and so are you. Nobody here is easy to impress (${location.market.allure} allure): the tiny folk are prey, but anyone bigger is a buyer. Lure one into your room without being seen through, and they'll buy you.`);
  }
  if (location.caravan) {
    const first = location.caravan.stops[0];
    t.alert(`🐴 The caravan is loading up in ${first.name}, bound for ${location.caravan.destination.name}. It leaves in ${first.turns} turns: be aboard a wagon when it goes, or be left behind.`);
  }
  if (location.rivalNest) {
    t.alert(`The air is thick with hunger. Others of your kind nest here — and one of them is old. Very old.`);
    t.alert(`Find the Elder Mimic and devour it. Watch where the adventurers vanish: something hungry hides there.`);
  } else if (rivals.length > 0) {
    t.alert(`Something feels wrong. Another predator lurks nearby — and it is not you.`);
  }
  if (hasMagic(character.currentAppearance, "Soulglass")) t.senseRival();
  t.info(`Small creatures scurry about: ${creatures.map(c => c.name).join(", ")}.`);
  party.forEach(a => t.info(a.costume
    ? `Someone dressed as a ${a.costume} is at the ${a.location}.`
    : `${a.name} (${a.type}) — currently in the ${a.location}.${a.sick !== undefined ? " Sick with the plague." : ""}`));
  if (start.stray) t.info(`The ${start.stray.name} looks badly lost. They must have stumbled through the Tear after you.`);
  if (start.plagueBroke) {
    const names = start.plagueBroke.locations.map(id => LOCATIONS.find(l => l.id === id)?.name ?? id);
    const where = names.map(n => the(n));
    t.system(`☣️ Word comes of a plague at ${where.length > 1 ? `${where.slice(0, -1).join(", ")} and ${where[where.length - 1]}` : where[0]}. It will be there for your next ${plural(start.plagueBroke.huntsLeft, "hunt")}.`);
  }
  if (start.openedRare) {
    t.system(`✦ Whispers reach you of somewhere new: ${start.openedRare.name}. It won't stay within reach for long.`);
  }
  return t.finish();
}

// ---------- Relocate ----------

/** Slip into an empty room next door (+1 suspicion, and a stealth check for anyone already there). */
export function relocate(hunt: Hunt, character: MimicCharacter, targetRoom: RoomName, opts: TurnOptions = {}): TurnResult {
  const t = new Turn(hunt, character, opts);
  const fromRoom = hunt.mimicRoom;
  t.stir();
  t.info(`You silently flow toward the ${targetRoom}... (+1 suspicion)`);
  t.moveTo(targetRoom);

  // Rival mimic reveal: entering a rival's room exposes it
  const found = rivalInRoom(hunt.rivals, targetRoom);
  if (found && !found.revealed) {
    if (found.kind === "elder") {
      t.alert(`The whole room seems to lean toward you. Something vast and patient has been waiting in the ${targetRoom} — the Elder Mimic.`);
      t.alert(`It is older and stronger than anything you have faced. Strike to devour it, and the nest is yours.`);
    } else if (found.kind === "nest") {
      t.alert(`A young mimic is nested here in the ${targetRoom}, gorged and sluggish. It is not the Elder, but it will feed you. Strike!`);
    } else if (found.kind === "small") {
      t.alert(`The small mimic from the Treasury is hiding here in the ${targetRoom}, trying very hard to look like part of the ruins. Strike!`);
    } else {
      t.alert(`You sense it immediately — another mimic has been hunting in your territory! It lurks here in the ${targetRoom}, fat with stolen prey.`);
      t.alert(`This is YOUR hunting ground. Entering its room has drawn it out: Strike to devour the intruder and reclaim it.`);
    }
    const sameShape = t.random() < RIVAL_SAME_SHAPE_CHANCE;
    if (sameShape) t.info(RIVAL_SAME_SHAPE_LINE);
    // When it's wearing your shape, the map shows it too (if your form has a marker; see disguiseOf)
    const mirrored = sameShape ? disguiseOf(t.form) : null;
    t.patchRival(found.id, { revealed: true, ...(mirrored ? { disguise: mirrored } : {}) });
  }

  t.countAction();
  t.raise(1);
  // Anyone already in the room gets a look at you (not a Moat Serpent, down in the water: see notices)
  t.stealth(hunt.party.filter(a => notices(a) && a.location === targetRoom));
  t.react("relocate", { fromRoom });
  t.endTurn();
  return t.finish();
}

// ---------- Minions (the Hollow Court) ----------

/**
 * Place a waiting minion in `room` (see minionRooms for where it can go). It takes no turn. If a
 * Moat Serpent is down in that moat, the minion goes straight for it.
 */
export function placeMinion(hunt: Hunt, character: MimicCharacter, room: RoomName, opts: TurnOptions = {}): TurnResult {
  const t = new Turn(hunt, character, opts);
  if (!hunt.minionsToPlace || !minionRooms(hunt).includes(room)) return t.finish();
  const minion = { id: `minion_${(hunt.minions ?? []).length}`, room, meals: 0, destroyed: false };
  t.set({ minions: [...(hunt.minions ?? []), minion], minionsToPlace: hunt.minionsToPlace - 1 });
  t.info(`🫥 One of your subjects settles into the ${room}, and goes still. It will take whoever wanders in.`);
  t.minionsFeed();
  return t.finish();
}

// ---------- Lure ----------

/** Lure everyone in range (see resolveLure); whoever falls for it comes into your room. */
export function lure(hunt: Hunt, character: MimicCharacter, opts: TurnOptions = {}): TurnResult {
  const t = new Turn(hunt, character, opts);
  const form = t.form;
  if (!form) {
    t.alert("No active form!");
    return t.finish();
  }
  t.countAction();
  if (t.over) return t.finish();
  const { location, mimicRoom } = hunt;
  const range = lureRange(character);
  const outcome = resolveLure(hunt.party, { location, mimicRoom, range, form, mimic: character, plausibility: t.stats.plausibility, authorFooled: t.authorFooled }, t.random);

  if (outcome.roomMod.allure !== 0) {
    t.say(outcome.roomMod.allure > 0 ? "allure" : "alert",
      `Room context: ${outcome.roomMod.note} (Allure ${outcome.roomMod.allure > 0 ? "+" : ""}${outcome.roomMod.allure})`);
  }
  for (const { member, result, drawnIn } of outcome.attempts) {
    t.say(result.success ? "allure" : "info", result.narrative);
    if (result.disliked.length > 0) {
      t.info(`${member.name} is put off by the ${result.disliked.join(", ")}. (−${result.aversion} allure)`);
    }
    if (result.suspicionChange > 0) t.alert(`${member.name} grows suspicious of the excessive allure!`);
    if (drawnIn) t.say("allure", `${member.name} is drawn into the ${mimicRoom}...`);
  }
  t.raise(outcome.suspicion);

  if (outcome.attempts.length === 0) {
    const rivalHere = rivalInRoom(hunt.rivals, mimicRoom);
    // Nobody new to draw in: everyone in reach is already lured, or nobody is in reach at all
    const inReach = t.active.some(a => getRoomDistance(location, mimicRoom, a.location) <= range);
    if (rivalHere?.revealed) {
      t.alert(`The ${RIVAL_STATS[rivalHere.kind].name} does not respond to your lure — it knows your tricks. You must Strike directly!`);
    } else if (inReach) {
      t.info(`Every adventurer within reach is already interested.`);
    } else {
      t.info(`No adventurers are within lure range (${range} ${plural(range, "room")}). Wait for them to wander closer.`);
    }
  }
  // A rival found in your room is still hungry: whoever you draw in, it gets to first
  let { party, arrivals } = outcome;
  const rivalHere = rivalInRoom(hunt.rivals, mimicRoom);
  if (rivalHere?.revealed && arrivals.length > 0) {
    const eaten = new Set(arrivals.map(a => a.id));
    party = party.map(a => eaten.has(a.id) ? { ...a, isAlive: false, isAttracted: false, isDisappeared: true } : a);
    arrivals.forEach(a => t.alert(rivalAteFirst(RIVAL_STATS[rivalHere.kind].name, a.name)));
    arrivals = [];
  }
  t.set({ party });
  // A Lure that draws nobody into the room still counts as holding still (the spiderweb)
  t.holdStill(arrivals.length > 0);
  // Whoever came in faces a stealth check
  const sawThrough = t.stealth(arrivals);
  // The Burning Gull: someone who fell for it, and didn't see through you, carries you out
  if (location.fire && !t.over) {
    const rescuer = t.hunt.party.find(a =>
      stillInHunt(a) && a.isAttracted && a.location === t.hunt.mimicRoom && !sawThrough.has(a.id) && a.fire !== "fainted");
    if (rescuer) {
      carriedOut(t, rescuer);
      return t.finish();
    }
  }
  // The Feywild Market: a buyer drawn in who didn't see through you buys you (a visitor first:
  // they're the ones who carry you somewhere new). Those who saw through you lose interest.
  if (location.market && !t.over) {
    t.set({ party: t.hunt.party.map(a => sawThrough.has(a.id) && isBuyer(location, a) ? { ...a, isAttracted: false } : a) });
    const buyers = t.hunt.party.filter(a =>
      stillInHunt(a) && a.isAttracted && a.location === t.hunt.mimicRoom && isBuyer(location, a) && !sawThrough.has(a.id));
    const buyer = buyers.find(a => location.market?.visitors.some(v => v.name === a.name)) ?? buyers[0];
    if (buyer) {
      sold(t, buyer);
      return t.finish();
    }
  }
  t.endTurn();
  return t.finish();
}

// ---------- Carried out of the fire (the Burning Gull) ----------

/**
 * Someone lured at the Burning Gull takes the mimic for a valuable worth saving and carries it out
 * of the fire. Somewhere quiet, they set it down, and it eats them. The hunt is over (survived).
 */
function carriedOut(t: Turn, rescuer: PartyMember) {
  const { character } = t;
  const ap = getApReward(rescuer);
  const learning = rollLearning(rescuer, character, t.random);
  t.consume(`🔥 "This one's worth saving!" ${rescuer.name} heaves you up and staggers out through the smoke with you.`);
  t.consume(`Down a quiet alley, ${rescuer.name} sets you down to catch their breath. They never catch it. +${ap} AP.`);
  if (!character.carriedFromFire) {
    t.update({ carriedFromFire: true });
    t.evolve(`🏮 Burning Ambition! Of everything in the Gull, you were the one thing worth saving.`);
  }
  t.patchMember(rescuer.id, () => ({ isConsumed: true, isAlive: false, isAttracted: false, dragging: undefined }));
  if (learning.newMaterials.length > 0) t.evolve(`New materials absorbed: ${learning.newMaterials.join(", ")}!`);
  if (learning.newTraits.length > 0) t.evolve(`New traits assimilated: ${learning.newTraits.join(", ")}!`);
  t.noteMeal(rescuer.name, ap);
  t.feed(ap, {
    learnedMaterials: [...new Set([...(character.learnedMaterials || []), ...learning.materials])],
    learnedTraits: [...new Set([...(character.learnedTraits || []), ...learning.traits])],
    adventurersEaten: withEaten(character.adventurersEaten, [rescuer]),
    partyMembersEaten: character.partyMembersEaten + 1,
    biggestMeal: withBiggestMeal(character.biggestMeal, rescuer.name, ap),
    ...branchMealRecords(character, rescuer),
  });
  // Behind you, the Gull burns on: whoever's still in there, you'll never know
  t.set({
    fireEnd: "carriedOut",
    party: t.hunt.party.map(a => stillInHunt(a) ? { ...a, isAlive: false, isAttracted: false, fled: true }
      : a.isRoasted && !a.isConsumed ? { ...a, isRoasted: false, isBurned: true } : a),
  });
  t.system(`Carried out of the fire, and fed. The hunt is over.`);
  t.record("survived");
}

// ---------- Being bought (the Feywild Market) ----------

/** Achievement flags for being carried off to each place (see MarketVisitor.to). */
const CARRIED_OFF_TO: Readonly<Record<string, { flag: "soldToMerchant" | "soldToHaggler"; line: string }>> = {
  curio_shop: { flag: "soldToMerchant", line: "🏷️ Caveat Emptor! Sold to the Traveling Merchant, and carried off to his shop. Let the buyer beware." },
  goblin_market: { flag: "soldToHaggler", line: "🔥 Hot Goods! Haggled down, bagged up, and carried off to the Goblin Market under the hill." },
};

/**
 * A buyer at the Feywild Market buys you. A visitor carries you off to their own place, and the
 * hunt goes on there; anyone else takes you home, where you eat them, and the hunt is over.
 */
function sold(t: Turn, buyer: PartyMember) {
  const visitor = t.hunt.location.market?.visitors.find(v => v.name === buyer.name);
  if (visitor) return carriedOff(t, buyer, visitor);
  const { character } = t;
  const ap = getApReward(buyer);
  const learning = rollLearning(buyer, character, t.random);
  t.consume(`💰 ${buyer.name} can't take their eyes off you. A price is named, and paid. You've been bought!`);
  t.consume(`${buyer.name} carries you home and sets you down in pride of place. That night, the house goes very quiet. +${ap} AP.`);
  t.patchMember(buyer.id, () => ({ isConsumed: true, isAlive: false, isAttracted: false }));
  if (learning.newMaterials.length > 0) t.evolve(`New materials absorbed: ${learning.newMaterials.join(", ")}!`);
  if (learning.newTraits.length > 0) t.evolve(`New traits assimilated: ${learning.newTraits.join(", ")}!`);
  t.noteMeal(buyer.name, ap);
  t.feed(ap, {
    learnedMaterials: [...new Set([...(character.learnedMaterials || []), ...learning.materials])],
    learnedTraits: [...new Set([...(character.learnedTraits || []), ...learning.traits])],
    adventurersEaten: withEaten(character.adventurersEaten, [buyer]),
    partyMembersEaten: character.partyMembersEaten + 1,
    biggestMeal: withBiggestMeal(character.biggestMeal, buyer.name, ap),
    ...branchMealRecords(character, buyer),
  });
  // Everyone else is still at the market, but you're long gone
  t.set({ marketEnd: "boughtHome", party: t.hunt.party.map(a => stillInHunt(a) ? { ...a, isAlive: false, isAttracted: false, fled: true } : a) });
  t.system(`Bought, carried home, and fed. The hunt is over.`);
  t.record("survived");
}

/**
 * Bought by one of the market's visitors: carried off to their place (the Curio Shop, the Goblin
 * Market), set down in `setDownIn`, and the hunt goes on there with its own people and the buyer.
 * Suspicion and the boredom count start over; what you've eaten is kept. Never bounty hunters (the
 * party is the place's own), but a lone rival mimic may be lurking, as in an ordinary hunt.
 */
function carriedOff(t: Turn, buyer: PartyMember, visitor: MarketVisitor) {
  const dest = LOCATIONS.find(l => l.id === visitor.to);
  if (!dest) return;
  const { character } = t;
  const room = visitor.setDownIn as RoomName;
  const owner: PartyMember = { ...buyer, location: visitor.home as RoomName, isAttracted: false, suspicion: buyer.baseSuspicion };
  const party = [owner, ...generateParty(dest, character.tier, character.mass, t.random)];
  const creatures = spawnSmallCreatures(dest, t.random);
  const rivalTier = TIER_ORDER.indexOf(character.tier) >= TIER_ORDER.indexOf(RIVAL_MIN_TIER);
  const rivals = rivalTier && t.random() < RIVAL_CHANCE ? placeRivals(dest, room, ["lone"], t.random) : [];
  t.alert(`💰 ${visitor.soldLine}`);
  t.set({
    location: dest, mimicRoom: room, party, creatures, rivals, suspicion: 0, actionCount: 0, stillTurns: 0,
    marketVisitors: undefined, carriedOffBy: buyer.name, starFragment: null, fireworksRoom: null,
  });
  const reached = CARRIED_OFF_TO[dest.id];
  t.update({
    ...(reached ? { [reached.flag]: true } : {}),
    locationHuntCounts: withCount(t.character.locationHuntCounts, dest.id),
    adventurersMet: withDiscovered(t.character.adventurersMet, party),
  });
  if (reached) t.evolve(reached.line);
  t.info(`You're set down in the ${room} of ${the(dest.name)}, perfectly still.`);
  t.system(`${party.length} people are about. Suspicion starts fresh here.`);
  party.forEach(a => t.info(`${a.name} (${a.type}) — currently in the ${a.location}.`));
  t.info(`Small creatures scurry about: ${creatures.map(c => c.name).join(", ")}.`);
  if (rivals.length > 0) t.alert(`Something feels wrong. Another predator lurks nearby — and it is not you.`);
  if (hasMagic(character.currentAppearance, "Soulglass")) t.senseRival();
}

// ---------- Strike ----------

/** Everyone in the mimic's room is looking elsewhere: up at the fireworks, or at the fire (the Burning Gull). */
export function distracted(hunt: Hunt): boolean {
  return skyward(hunt) || !!hunt.location.fire;
}

/** Whether a Strike has anything to strike: someone lured, a revealed rival here, or (under the fireworks, or in the fire) anyone here. */
export function canStrike(hunt: Hunt): boolean {
  return !!rivalInRoom(hunt.rivals, hunt.mimicRoom)?.revealed || strikeCandidates(hunt.party, hunt.mimicRoom, distracted(hunt), hunt.location).length > 0;
}

/** Strike (see strike.ts for the rules). With nothing in reach it takes no turn. */
export function strike(hunt: Hunt, character: MimicCharacter, opts: TurnOptions = {}): TurnResult {
  const t = new Turn(hunt, character, opts);
  const dice = strikeDice(t.stats.adhesion, character.currentAppearance);
  const { location, mimicRoom } = hunt;

  // A revealed rival mimic in the room comes first
  const rival = rivalInRoom(hunt.rivals, mimicRoom);
  if (rival?.revealed) {
    t.stir();
    t.set({ actionCount: 0 });
    strikeRival(t, rival, dice);
    t.endTurn();
    return t.finish();
  }

  // Under the fireworks, anyone in your room is staring at the sky (in the Burning Gull, at the
  // fire): no need to lure them first, and nobody sees
  const looking = distracted(hunt);
  const candidates = strikeCandidates(hunt.party, mimicRoom, looking, location);
  if (candidates.length === 0) {
    t.info("No adventurers are close enough to strike. Use Allure first.");
    return t.finish();
  }
  const form = t.form;
  if (!form) {
    t.alert("No active form!");
    return t.finish();
  }
  const target = pickStrikeTarget(candidates, location, mimicRoom, form, character.currentAppearance);
  if (!target) return t.finish();
  // A Strike that lands on someone stirs the mimic (the spiderweb starts over); one with nothing to strike takes no turn
  t.stir();
  t.set({ actionCount: 0 });
  // Not lured, yet in reach: say why (stuck in the tar says so itself, in the Strike's own line)
  if (!target.isAttracted && target.behavior === "unshakeable") {
    t.info(`${target.name} stands their ground right beside you. There's no luring this one: you go for them.`);
  } else if (!target.isAttracted && target.tarStuck === undefined && skyward(hunt)) {
    t.info(`🎆 ${target.name} is staring up at the fireworks, mouth open, right next to you.`);
  } else if (!target.isAttracted && location.fire) {
    t.info(target.fire === "fainted"
      ? `🔥 ${target.name} lies senseless in the smoke, right beside you.`
      : `🔥 ${target.name} is too busy with the fire to see you coming.`);
  }
  const seen = strikeWitnesses(hunt.party, target, mimicRoom, looking);
  t.react("strike", { excludeIds: [target.id] });
  // Heard lunging and found out: you flee before the attack lands
  if (t.over) return t.finish();

  // Minor mimics always bite; so does anyone facing a giant too big to swallow yet
  if (needsPartialBites(character, target)) strikeBite(t, target, form, dice, seen);
  else strikeSwallow(t, target, form, dice, seen, looking);
  // Missed (nothing taken from them): somewhere, that's a lead (the Salted Gull's lantern)
  const after = t.hunt.party.find(a => a.id === target.id);
  if (after && !after.isConsumed && (after.biteAp ?? 0) === (target.biteAp ?? 0)) t.missedStrike();
  t.endTurn();
  return t.finish();
}

/** Strike a revealed rival mimic: devour it, or it slips away and hides again. */
function strikeRival(t: Turn, rival: RivalMimic, dice: number) {
  const { location, mimicRoom, rivals, party } = t.hunt;
  const stats = RIVAL_STATS[rival.kind];
  const outcome = resolveRivalStrike(rival, dice, location, rivals, mimicRoom, t.random);
  if (!outcome.devoured) {
    t.escape(`The ${stats.name} slips your grasp — it is clever, as mimics are. It retreats deeper into ${the(location.name)}.`);
    t.patchRival(rival.id, { revealed: false, room: outcome.hidesIn });
    t.alert(`It has hidden itself once more somewhere in ${the(location.name)}. Track it down.`);
    t.raise(1);
    return;
  }
  if (rival.kind === "elder") {
    t.consume(`You tear into the Elder Mimic. It fights like a cornered god, then folds into you, century by century. +${outcome.ap} AP.`);
    t.system(`🕸 The nest falls silent. Whatever else hides here will scatter without its Elder. The hunt is over.`);
    // Easter egg: the porter she was searching for
    if (party.some(a => a.name === PORTER_SISTER)) t.info(PORTER_TOKEN_LINE);
  } else {
    t.consume(`You overwhelm the ${stats.name}! It writhes, loses cohesion, and is absorbed into your mass. +${outcome.ap} AP — and its stolen prey.`);
  }
  t.patchRival(rival.id, { consumed: true });
  t.noteMeal(RIVAL_MEAL_NAMES[rival.kind], outcome.ap);
  const mimicsConsumed = t.character.mimicsConsumed + 1;
  if (mimicsConsumed === CANNIBAL_MIMICS) {
    t.evolve(`🦷 Cannibal! You have devoured ${CANNIBAL_MIMICS} of your own kind.`);
  }
  t.feed(outcome.ap, {
    mimicsConsumed,
    biggestMeal: withBiggestMeal(t.character.biggestMeal, RIVAL_MEAL_NAMES[rival.kind], outcome.ap),
  });
}

// Spell or Sweet Street: eating someone shows who was under the costume
function revealCostume(t: Turn, member: PartyMember) {
  if (isTheRealThing(member)) {
    t.evolve(`😱 That wasn't a costume. It was a real ${member.trueName?.toLowerCase() ?? "monster"}!`);
  } else if (member.costume && member.trueName) {
    t.evolve(`🎭 Under the ${member.costume} costume: ${/^The /.test(member.trueName) ? the(member.trueName) : `a ${member.trueName}`}!`);
  }
}

// The Siege Champion, struck at and missed, rallies the crusade: everyone in the rooms next door
// comes running into the Champion's room (and the next Strike there has a crowd watching).
// The Moat Serpents stay in their moats, and anyone stuck in the tar stays stuck.
function rally(t: Turn, champion: PartyMember) {
  const room = champion.location;
  const nextDoor = getAdjacentRooms(t.hunt.location, room);
  const coming = t.hunt.party.filter(a => a.id !== champion.id && stillInHunt(a) && nextDoor.includes(a.location) && !isStationary(a));
  if (coming.length === 0) {
    t.alert(`${champion.name} raises a horn and sounds the rally, but nobody is near enough to answer.`);
    return;
  }
  const ids = new Set(coming.map(a => a.id));
  t.set({ party: t.hunt.party.map(a => ids.has(a.id) ? { ...a, location: room, isAttracted: false } : a) });
  t.alert(`📯 ${champion.name} sounds the rally! ${coming.map(a => a.name).join(", ")} ${plural(coming.length, "comes", "come")} running into the ${room}.`);
}

// Elusive adventurers never leave the hunting ground: when they get away they bolt to another
// room instead (unattracted, and more wary).
function boltAway(t: Turn, target: PartyMember, extraSuspicion: number, hitsTaken?: number) {
  const room = escapeRoom(t.hunt.location, target.location, t.hunt.mimicRoom, t.random);
  t.escape(room === target.location ? `${target.name} backs into the corner. There's nowhere to run.` : `${target.name} bolts for the ${room}!`);
  t.patchMember(target.id, a => ({ location: room, isAttracted: false, suspicion: a.suspicion + extraSuspicion, hitsTaken: hitsTaken ?? a.hitsTaken }));
}

/** A partial bite: tear a piece off, and maybe wear them down until they collapse (or run). */
function strikeBite(t: Turn, target: PartyMember, form: Form, dice: number, seen: Witnesses) {
  const { character } = t;
  if (target.group === "giantKin" && character.tier !== "Minor") {
    t.info(`${target.name} is far too large to swallow whole — you'll have to take it in bites. (Whole at mass ${target.wholeMealMass}+)`);
  }
  const bite = resolveBite(target, {
    dice, patience: t.stats.patience, form, knownMaterials: character.learnedMaterials, snowbound: !!t.hunt.location.snowbound, witnesses: seen,
    fear: innateFear(target, character.branchTier),
  }, t.random);
  if (!bite.latched) {
    t.escape(`${target.name} sidesteps your lunge — your jaws snap shut on nothing!`);
    t.raise(bite.suspicion);
    t.patchMember(target.id, a => ({ isAttracted: false, suspicion: a.suspicion + bite.targetSuspicion }));
    return;
  }
  t.say("attack", `You latch onto ${target.name}'s ${bite.part}!`);

  if (!bite.held) {
    t.escape(`${target.name} wrenches free before you can tear anything loose!`);
    t.raise(bite.suspicion);
    if (bite.ending === "bolts") boltAway(t, target, bite.targetSuspicion, bite.hits);
    else if (bite.ending === "trapped") {
      t.escape(`Badly shaken, ${target.name} runs for the door, but it won't budge under the drifts!`);
      boltAway(t, target, bite.targetSuspicion, bite.hits);
    } else if (bite.ending === "flees") {
      t.escape(`Badly shaken, ${target.name} turns and flees, and doesn't come back!`);
      t.patchMember(target.id, () => ({ isAlive: false, fled: true }));
    } else {
      t.patchMember(target.id, a => ({ isAttracted: false, suspicion: a.suspicion + bite.targetSuspicion, hitsTaken: bite.hits }));
    }
    return;
  }

  const biteAp = bite.ending === "collapses" ? bite.ap - COLLAPSE_BONUS_AP : bite.ap;
  t.consume(`You tear free with a ${bite.scrap}! +${biteAp} AP. ${target.name} staggers back. (${bite.hits}/${bite.maxHits} hits taken)`);
  t.patchMember(target.id, a => ({ biteAp: (a.biteAp ?? 0) + biteAp }));
  if (bite.material) t.evolve(`New material absorbed from the bite: ${bite.material}!`);
  t.react("feed", { excludeIds: [target.id] });
  if (bite.loudCry) t.alert(`${target.name}'s cry turns every head in the room. (+${bite.crySuspicion} suspicion)`);

  // The bite (and, if it finishes them off, the rest of the meal) is fed in one go below
  let changes: Partial<MimicCharacter> = {
    learnedMaterials: bite.material ? [...character.learnedMaterials, bite.material] : character.learnedMaterials,
  };
  if (bite.ending === "bolts") {
    boltAway(t, target, bite.targetSuspicion, bite.hits);
  } else if (bite.ending === "trapped") {
    t.escape(`${target.name} has had enough and claws at the door, but the snow has sealed it shut!`);
    boltAway(t, target, bite.targetSuspicion, bite.hits);
  } else if (bite.ending === "flees") {
    t.escape(`${target.name} has had enough — they run for it, and don't stop running!`);
    t.patchMember(target.id, () => ({ isAlive: false, isConsumed: false, fled: true }));
  } else if (bite.ending === "collapses") {
    t.consume(`${target.name} collapses from their wounds. You finish the meal. +${COLLAPSE_BONUS_AP} AP bonus.`);
    revealCostume(t, target);
    // The whole meal: every bite taken from them, this one's included, and the bonus
    const meal = (target.biteAp ?? 0) + bite.ap;
    t.noteMeal(target.name, meal);
    changes = {
      ...changes,
      adventurersEaten: withEaten(character.adventurersEaten, [unmask(target)]),
      partyMembersEaten: character.partyMembersEaten + 1,
      biggestMeal: withBiggestMeal(character.biggestMeal, unmask(target).name, meal),
      ...branchMealRecords(character, unmask(target)),
      ...t.catchPlague(target),
      ...t.mealSecrets(unmask(target)),
    };
    t.patchMember(target.id, () => ({ isConsumed: true, isAlive: false }));
  } else {
    t.patchMember(target.id, a => ({ isAttracted: false, suspicion: a.suspicion + bite.targetSuspicion, hitsTaken: bite.hits }));
  }
  t.raise(bite.suspicion);
  t.feed(bite.ap, changes);
}

const STRONGBOX_SHRUGS = [
  "The strongbox holds nothing you haven't tasted before. You keep it anyway. It's a nice box.",
  "Coins, a silver comb, a crystal stopper — all old flavors to you now. The box itself is the best part.",
  "You rattle the strongbox around inside you. Nothing new. The captain was clearly overpaying for security.",
];

/** Swallow them whole, treasure and all (or lunge, miss, and be seen). */
function strikeSwallow(t: Turn, target: PartyMember, form: Form, dice: number, seen: Witnesses, looking: boolean) {
  const { character } = t;
  const meal = resolveSwallow(target, character, { dice, form, witnesses: seen, fear: innateFear(target, character.branchTier) }, t.random);
  t.say(meal.swallowed ? "attack" : "escape", meal.narrative);

  if (!meal.swallowed && meal.oblivious) {
    // Lucky: they never noticed a thing, and just wander off. Only the commotion is any risk.
    t.raise(meal.suspicion);
    t.info(`${target.name} never noticed a thing. (+${meal.suspicion} suspicion, from the commotion)`);
    t.patchMember(target.id, () => ({ isAttracted: false }));
    // Half the time they amble off next door, none the wiser (no bolt, no suspicion)
    if (t.random() < LUCKY_WANDER_CHANCE) {
      const room = escapeRoom(t.hunt.location, target.location, t.hunt.mimicRoom, t.random);
      if (room !== target.location) {
        t.info(`${target.name} strolls off toward the ${room}, humming.`);
        t.patchMember(target.id, () => ({ location: room }));
      }
    }
    return;
  }
  if (!meal.swallowed) {
    t.raise(meal.suspicion);
    t.alert(`${target.name} saw you lunge — they've seen your true nature! (+${meal.suspicion} suspicion${meal.suspicion < 4 ? ", softened by your Dragonhide" : ""})`);
    if (meal.bolts) boltAway(t, target, 3);
    else t.patchMember(target.id, a => ({ isAttracted: false, suspicion: a.suspicion + 3 }));
    if (target.behavior === "unshakeable") rally(t, target);
    return;
  }

  const { learning } = meal;
  const total = meal.ap + meal.treasureAp;
  t.patchMember(target.id, () => ({ isConsumed: true, isAlive: false }));
  t.consume(`${target.name} has been consumed! +${meal.ap} Assimilation Points.`);
  revealCostume(t, target);
  if (target.treasure) {
    t.consume(`You swallow ${target.treasure.description} along with them. +${target.treasure.ap} AP.`);
    if (learning.prize) {
      t.evolve(`The ${target.treasure.noun ?? "strongbox"} ${target.treasure.noun ? "flares" : "cracks open"} inside you: ${learning.prize.name}! New ${learning.prize.kind} learned.`);
    } else if (target.treasure.noun) {
      t.info(`The ${target.treasure.noun} glows a moment inside you, then fades. Nothing you haven't tasted before.`);
    } else {
      t.info(t.pick(STRONGBOX_SHRUGS));
    }
  }
  if (meal.sankWithShip) t.evolve(`⚓ Down With the Ship! The captain never did abandon ship.`);

  if (seen.othersRemain) {
    // A party member vanished; anyone still in the room watched it happen
    const gain = meal.suspicion;
    t.raise(gain);
    if (seen.witnesses === 0 && looking && seen.inRoom > 0) {
      t.alert(`🎆 Right beside you, every face is turned to the sky. Nobody sees ${target.name} go. (+${gain} suspicion, once they're missed)`);
    } else if (seen.witnesses === 0) {
      t.alert(`One of the party has vanished — the others grow uneasy. (+${gain} suspicion)`);
    } else {
      // Witnesses catch only a glimpse: they know something happened here, not what or who
      const glimpses = seen.witnesses === 1
        ? [
            `Someone in the room spins around — ${target.name} was right there a moment ago. (+${gain} suspicion)`,
            `A companion catches a flicker of movement where ${target.name} stood. Now there's no one. (+${gain} suspicion)`,
            `"${target.name}?" A voice in the room trails off, uncertain. (+${gain} suspicion)`,
          ]
        : [
            `Heads turn across the room — ${target.name} was just here. Weapons are drawn. (+${gain} suspicion)`,
            `The others glimpse something wrong where ${target.name} stood. Nobody saw exactly what. (+${gain} suspicion)`,
            `The room goes quiet. ${target.name} is gone, and every shadow now feels like it's watching. (+${gain} suspicion)`,
          ];
      t.alert(t.pick(glimpses));
    }
  } else {
    // At the Hollow Court the crusade isn't done while waves are still to come
    const siege = t.hunt.location.siege;
    t.consume(siege && (t.hunt.wavesArrived ?? 0) < siege.waves
      ? `The court is quiet, for now. The next wave is coming.`
      : `The last of the party is gone. No one remains to grow suspicious.`);
  }
  t.react("feed", { excludeIds: [target.id] });
  if (learning.newMaterials.length > 0) t.evolve(`New materials absorbed: ${learning.newMaterials.join(", ")}!`);
  if (learning.newTraits.length > 0) t.evolve(`New traits assimilated: ${learning.newTraits.join(", ")}!`);
  if (learning.newMaterials.length === 0 && learning.newTraits.length === 0 && (learning.materials.length > 0 || learning.traits.length > 0)) {
    t.info(`The prey yields nothing new — you already know these materials.`);
  }
  if (meal.feastProgress) {
    t.evolve(`Giant consumed whole: ${meal.giantsConsumedWhole.length}/${TITANIC_FEAST_GIANTS.length} toward the Titanic Feast.`);
  }
  if (meal.feastComplete) t.evolve(`🍖 Titanic Feast! You have swallowed every giant of the Cloud Kingdom whole.`);

  t.noteMeal(target.name, total);
  t.feed(total, {
    learnedMaterials: [...new Set([...(character.learnedMaterials || []), ...learning.materials])],
    learnedTraits: [...new Set([...(character.learnedTraits || []), ...learning.traits])],
    giantsConsumedWhole: meal.giantsConsumedWhole,
    titanicFeastReached: character.titanicFeastReached || meal.feastComplete,
    downWithTheShipReached: character.downWithTheShipReached || meal.sankWithShip,
    adventurersEaten: withEaten(character.adventurersEaten, [unmask(target)]),
    partyMembersEaten: character.partyMembersEaten + 1,
    biggestMeal: withBiggestMeal(character.biggestMeal, unmask(target).name, total),
    ...branchMealRecords(character, unmask(target)),
    ...t.catchPlague(target),
    ...t.mealSecrets(unmask(target)),
  });
}

// ---------- Wait ----------

/**
 * The chance a Wait lowers suspicion: roll effective Patience (after sickness and form-tier
 * penalties; Runestone adds a die) against a threshold set by base Patience, so penalties lower
 * the odds (~67–79% unpenalized). The threshold is capped so the dice actually rolled still
 * succeed at least WAIT_MIN_CHANCE of the time.
 */
export function waitSettles(
  character: Pick<MimicCharacter, "patience" | "currentAppearance">, patience: number, random: () => number = Math.random,
): boolean {
  const dice = patience + (hasMagic(character.currentAppearance, "Runestone") ? 1 : 0);
  const threshold = Math.min(character.patience * 3, maxTargetForChance(dice, WAIT_MIN_CHANCE));
  return rollDice(dice, random) >= threshold;
}

/** Hold still: maybe lower suspicion, while everyone else (adventurers and small creatures) moves. */
export function wait(hunt: Hunt, character: MimicCharacter, opts: TurnOptions = {}): TurnResult {
  const t = new Turn(hunt, character, opts);
  const { location, mimicRoom } = hunt;
  t.countAction();
  if (t.over) return t.finish();
  if (waitSettles(character, t.stats.patience, t.random)) {
    t.set({ suspicion: Math.max(0, t.hunt.suspicion - 1) });
    t.say("stealth", `You wait in perfect stillness. Suspicion decreases.`);
  } else {
    t.info(`You wait. The adventurers continue their search.`);
  }

  // Everyone takes their turn (see moveParty): wandering, heading for a star, or door to door
  const form = t.form;
  const moves = moveParty(t.hunt.party, location, { mimicRoom, rivals: hunt.rivals, starFragment: hunt.starFragment, form }, t.random);
  for (const step of moves.steps) {
    if (step.vanishedInto) {
      // Walked into a rival: it eats them. Out of sight, all you hear is the silence; in your own
      // room, you watch it happen
      const rival = hunt.rivals.find(r => r.id === step.vanishedInto);
      t.alert(step.to === mimicRoom && rival
        ? rivalAteFirst(RIVAL_STATS[rival.kind].name, step.member.name)
        : t.pick(VANISHING_LINES)(step.member.name, step.to));
      t.patchRival(step.vanishedInto, { clueGiven: true });
    } else {
      t.info(`${step.member.name} moves from the ${step.from} to the ${step.to}.`);
    }
  }
  t.set({ party: moves.party });
  // Knock knock: the right shape hands out sweets and they come right up; any other gets pranked
  if (moves.knock?.answered) {
    moves.knock.callers.forEach(a => t.info(`🍬 ${a.name} knocks: "Spell or sweet!" They lean right up to the ${form?.name ?? "door"} for a sweet.`));
  } else if (moves.knock) {
    const callers = moves.knock.callers;
    t.alert(`🪄 ${callers.map(a => a.name).join(" and ")} ${plural(callers.length, "knocks", "knock")}: "Spell or sweet!" Nobody answers at the ${mimicRoom}. ${t.pick(PRANKS)} (+1 suspicion)`);
    t.raise(1);
  }
  if (moves.claimedStar) {
    t.set({ starFragment: null });
    t.info(`🌠 ${moves.claimedStar.name} scoops up the star fragment and pockets it, still glowing.`);
  }

  t.holdStill(moves.arrivals.length > 0);
  // Whoever wandered into the mimic's room faces a stealth check
  t.stealth(moves.arrivals);

  // Small creatures also wander (toward you, sometimes, if you wear Honeyamber)
  const honeyamber = hasMagic(character.currentAppearance, "Honeyamber");
  const critters = moveCreatures(hunt.creatures, location, mimicRoom, honeyamber, t.random);
  t.set({ creatures: critters.creatures });
  if (honeyamber) {
    critters.arrivals.forEach(c => t.info(`🍯 A ${c.name} creeps into the ${mimicRoom}, following a sweet smell only it can catch.`));
  }
  t.endTurn();
  return t.finish();
}

// ---------- meals in the room (no turn taken) ----------

/** Snap up a small creature in your room. */
export function eatCreature(hunt: Hunt, character: MimicCharacter, uid: string, opts: TurnOptions = {}): TurnResult {
  const t = new Turn(hunt, character, opts);
  const creature = hunt.creatures.find(c => c.uid === uid && !c.isConsumed);
  if (!creature) return t.finish();
  t.consume(`You snap up the ${creature.name} — a modest feast. +${creature.ap} AP.`);
  t.set({ creatures: hunt.creatures.map(c => c.uid === uid ? { ...c, isConsumed: true } : c), actionCount: 0 });
  t.noteMeal(creature.name, creature.ap);
  t.feed(creature.ap);
  return t.finish();
}

// Anyone in the room sees a meal vanish from under their noses
function seenEating(t: Turn, line: (gain: number) => string) {
  const witnesses = t.active.filter(a => a.location === t.hunt.mimicRoom).length;
  if (witnesses === 0) return;
  const gain = consumeSuspicion(witnesses);
  t.alert(line(gain));
  t.raise(gain);
}

/**
 * Stargazers' Hill: a star fragment in your room can be swallowed before anyone else gets to
 * it. It's worth a little AP and may teach something; anyone watching sees it vanish.
 */
export function eatStar(hunt: Hunt, character: MimicCharacter, opts: TurnOptions = {}): TurnResult {
  const t = new Turn(hunt, character, opts);
  if (!hunt.starFragment || hunt.starFragment !== hunt.mimicRoom) return t.finish();
  t.set({ starFragment: null });
  const prize = pickTreasurePrize(STAR_FRAGMENT, character.learnedMaterials, character.learnedTraits, t.random);
  t.consume(`You swallow the star fragment whole. It's warm all the way down. +${STAR_FRAGMENT.ap} AP.`);
  if (prize) t.evolve(`The star fragment flares inside you: ${prize.name}! New ${prize.kind} learned.`);
  seenEating(t, gain => `Someone was reaching for the fragment when its glow simply went out. (+${gain} suspicion)`);
  t.noteMeal("Star Fragment", STAR_FRAGMENT.ap);
  t.feed(STAR_FRAGMENT.ap, {
    learnedMaterials: prize?.kind === "material" ? [...character.learnedMaterials, prize.name] : character.learnedMaterials,
    learnedTraits: prize?.kind === "trait" ? [...character.learnedTraits, prize.name] : character.learnedTraits,
  });
  return t.finish();
}

/**
 * Remains in your room are a cheap meal: an adventurer frozen at the Snowbound Lodge, or roasted
 * by the eruption at the Tear in Time or caught by the flames at the Burning Gull. Easy to take (no roll, any size of mimic), but worth less,
 * and they teach nothing: the flavor is locked in the ice, or burned away.
 */
export function eatRemains(hunt: Hunt, character: MimicCharacter, id: string, opts: TurnOptions = {}): TurnResult {
  const t = new Turn(hunt, character, opts);
  const body = hunt.party.find(a => a.id === id);
  if (!body || !(body.isFrozen || body.isRoasted) || body.isConsumed) return t.finish();
  const ap = remainsMealAp(body);
  if (body.isRoasted) {
    const fire = hunt.location.fire ? "the flames" : "the mountain's fire";
    t.consume(`You swallow ${body.name}, still warm from ${fire}. +${ap} AP.`);
    seenEating(t, gain => `Someone looks back to where ${body.name} fell in the ash. There's nothing there now. (+${gain} suspicion)`);
  } else {
    t.consume(`You crack ${body.name} free of the ice and swallow them, stiff and cold. +${ap} AP.`);
    seenEating(t, gain => `Someone turns back to where ${body.name} stood frozen. There's nothing there now. (+${gain} suspicion)`);
  }
  t.patchMember(body.id, () => ({ isConsumed: true }));
  t.noteMeal(body.name, ap);
  t.set({ actionCount: 0 });
  t.feed(ap, {
    adventurersEaten: withEaten(character.adventurersEaten, [unmask(body)]),
    partyMembersEaten: character.partyMembersEaten + 1,
    biggestMeal: withBiggestMeal(character.biggestMeal, unmask(body).name, ap),
    ...branchMealRecords(character, unmask(body)),
    ...t.mealSecrets(unmask(body)),
  });
  return t.finish();
}

// ---------- changing shape mid-hunt ----------

/** Shift into another of your forms (Feywood makes it free; otherwise +1 suspicion). */
export function changeForm(hunt: Hunt, character: MimicCharacter, formIndex: number, opts: TurnOptions = {}): TurnResult {
  const t = new Turn(hunt, character, opts);
  t.stir();
  const formId = character.forms[formIndex]?.formId;
  t.update({ activeFormIndex: formIndex, formsUsed: withFormUsed(character.formsUsed, formId) });
  const name = ALL_FORMS.find(f => f.id === formId)?.name || "new shape";
  if (hasMagic(character.currentAppearance, "Feywood")) {
    t.info(`You flow seamlessly into the form of a ${name} — the Feywood makes the shift effortless.`);
  } else {
    t.info(`You shift into the form of a ${name}. (Takes 1 turn — stealth suspended.)`);
    t.raise(1);
  }
  t.react("formChange");
  return t.finish();
}

/**
 * Change your surface appearance. Thimblewood changes the mimic's size: forms that no longer fit
 * are dropped, and (like a tier-up) new ones have to be chosen (chooseForms in the result).
 */
export function changeAppearance(hunt: Hunt, character: MimicCharacter, appearance: Appearance, opts: TurnOptions = {}): TurnResult {
  const t = new Turn(hunt, character, opts);
  const resized = hasMagic(appearance, "Thimblewood") !== hasMagic(character.currentAppearance, "Thimblewood");
  if (resized) {
    const kept = formsStillAllowed(character.forms, effectiveTier({ ...character, currentAppearance: appearance }), character.mass, character, t.now);
    const activeId = character.forms[character.activeFormIndex]?.formId;
    t.update({ forms: kept, activeFormIndex: Math.max(0, kept.findIndex(f => f.formId === activeId)) });
    t.evolve(hasMagic(appearance, "Thimblewood")
      ? "🪵 The Thimblewood draws you in. You are one size smaller now."
      : "🪵 You let the Thimblewood go and swell back to your full size.");
    const lost = character.forms.filter(f => !kept.includes(f)).map(f => f.name);
    if (lost.length > 0) t.evolve(`These forms no longer fit you and have been lost: ${lost.join(", ")}. Choose replacements.`);
    t.chooseForms = true;
  }
  t.update({ currentAppearance: appearance });
  t.info(`You adjust your surface appearance.`);
  // Soulglass senses a hidden rival when it's first put on
  if (hasMagic(appearance, "Soulglass") && !hasMagic(character.currentAppearance, "Soulglass")) t.senseRival();
  return t.finish();
}
