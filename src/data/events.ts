// ============================================================
// MANSIONS & MIMICS — Location events
// The twists particular locations (and some hunts) bring: rival mimics, the Sinking Ship, and
// the seasonal locations' cold, falling stars, fireworks and door-to-door procession. (Devotion
// at the Hollow Reliquary has its own module, ./devotion.) Re-exported from ./gameData.
// ============================================================
import type { MimicCharacter } from "@/api/schemas/mimicCharacter";
import { ADVENTURER_TEMPLATES, getApReward, isHiddenAdventurer, stillInHunt, type PartyMember, type Treasure } from "./adventurerData";
import { getAdjacentRooms, getRoomDistance, shuffle } from "./core";
import type { Caravan, CaravanStop, HuntLocation, RoomName } from "./locationData";
import { type Form, type FormId } from "./mimicData";
import { plural } from "./text";
import {
  TIER_ORDER, type CombatStat, type Material, type TeachableTrait, type Tier, type Trait,
} from "./vocabulary";

// ============================================================
// DOOR TO DOOR (Spell or Sweet Street)
// The party goes around the loop of houses, one house per Wait, in costume. See `procession`
// and `costumes` on the location.
// ============================================================
export const COSTUMES = [
  "Dracula", "Bugbear", "Bedsheet Ghost", "Pumpkin-Head", "Witch", "Mummy", "Skeleton", "Werewolf",
  "Headless Horseman", "Goblin King", "Black Cat", "Lich", "Banshee", "Swamp Hag", "Plague Doctor", "Gorgon",
] as const;

/**
 * What each costume shows in its circle on the room map, in place of initials (the costume is all
 * anyone knows them by). A real monster in its own costume shows the same, so it gives nothing away.
 */
export const COSTUME_ICONS: Readonly<Record<(typeof COSTUMES)[number], string>> = {
  "Dracula": "🧛", "Bugbear": "🐻", "Bedsheet Ghost": "👻", "Pumpkin-Head": "🎃", "Witch": "🧙", "Mummy": "🧻",
  "Skeleton": "💀", "Werewolf": "🐺", "Headless Horseman": "🏇", "Goblin King": "👑", "Black Cat": "🐈‍⬛",
  "Lich": "🔮", "Banshee": "😱", "Swamp Hag": "🐸", "Plague Doctor": "🎭", "Gorgon": "🐍",
};

/** A costume's icon ("Witch 2", a second witch, is still a witch), or null for one with none. */
export function costumeIcon(costume: string): string | null {
  const base = costume.replace(/ \d+$/, "");
  return (COSTUME_ICONS as Readonly<Record<string, string>>)[base] ?? null;
}

/**
 * The party in costume: each one gets a different costume, which becomes the only name anyone
 * sees. Anyone whose name is already a costume (a real Werewolf) wears that, which is to say
 * nothing at all, and nobody else wears that costume.
 */
export function dressParty(party: readonly PartyMember[], random: () => number = Math.random): PartyMember[] {
  const isCostume = (name: string) => (COSTUMES as readonly string[]).includes(name);
  const taken = new Set(party.map(a => a.name).filter(isCostume));
  const pool = shuffle(COSTUMES.filter(c => !taken.has(c)), random);
  let next = 0;
  return party.map(a => {
    if (isCostume(a.name)) return { ...a, costume: a.name, trueName: a.name };
    const i = next++;
    const costume = pool[i % pool.length] + (i >= pool.length ? ` ${Math.floor(i / pool.length) + 1}` : "");
    return { ...a, name: costume, costume, trueName: a.name };
  });
}

/** No costume at all: the real thing (its costume and its true name are the same). */
export function isTheRealThing(member: Pick<PartyMember, "costume" | "trueName">): boolean {
  return !!member.costume && member.costume === member.trueName;
}

/**
 * Maybe add a real monster to the party (with the location's `realMonsters.chance`): one the
 * mimic's tier and mass allow, at a random house. Returns the party unchanged otherwise.
 */
export function addRealMonster(
  party: readonly PartyMember[], location: HuntLocation, tier: Tier, mass: number, random: () => number = Math.random,
): PartyMember[] {
  const real = location.realMonsters;
  if (!real || random() >= real.chance) return [...party];
  const tierIdx = TIER_ORDER.indexOf(tier);
  const options = ADVENTURER_TEMPLATES.filter(t => real.names.includes(t.name) &&
    (!t.minTier || TIER_ORDER.indexOf(t.minTier) <= tierIdx) && (!t.minMass || mass >= t.minMass));
  if (options.length === 0) return [...party];
  const t = options[Math.floor(random() * options.length)];
  const room = location.rooms[Math.floor(random() * location.rooms.length)];
  return [...party, {
    ...t, id: `real_${t.name.replace(/\W+/g, "_")}_${party.length}`, suspicion: t.baseSuspicion,
    isAlive: true, isConsumed: false, isAttracted: false, location: room,
  }];
}

/**
 * Maybe add a stray (with the location's `strays.chance`): an ordinary adventurer from the
 * world the mimic knows (not tied to any location, not giant-kin) who has wandered somewhere they
 * don't belong, like the Tear in Time. Returns the party and the stray, if one came.
 */
export function addStray(
  party: readonly PartyMember[], location: HuntLocation, tier: Tier, mass: number, random: () => number = Math.random,
): { party: PartyMember[]; stray: PartyMember | null } {
  if (!location.strays || random() >= location.strays.chance) return { party: [...party], stray: null };
  const tierIdx = TIER_ORDER.indexOf(tier);
  const options = ADVENTURER_TEMPLATES.filter(t => !t.locations && t.group !== "giantKin" && !isHiddenAdventurer(t) &&
    (!t.minTier || TIER_ORDER.indexOf(t.minTier) <= tierIdx) && (!t.minMass || mass >= t.minMass));
  if (options.length === 0) return { party: [...party], stray: null };
  const t = options[Math.floor(random() * options.length)];
  const room = location.rooms[Math.floor(random() * location.rooms.length)];
  const stray: PartyMember = {
    ...t, id: `stray_${t.name.replace(/\W+/g, "_")}_${party.length}`, suspicion: t.baseSuspicion,
    isAlive: true, isConsumed: false, isAttracted: false, location: room,
  };
  return { party: [...party, stray], stray };
}

/** Who they really are (for the Codex and the reveal), costume or not. */
export function unmask<T extends Pick<PartyMember, "name" | "trueName" | "costume">>(member: T): T {
  return member.trueName ? { ...member, name: member.trueName, costume: undefined } : member;
}

/** The house after `room` in the loop. Off the loop (on the green), a neighboring house to rejoin it at. */
export function nextHouse(location: HuntLocation, room: RoomName, random: () => number = Math.random): RoomName {
  const order = location.procession?.order as readonly RoomName[] | undefined;
  if (!order) return room;
  const i = order.indexOf(room);
  if (i >= 0) return order[(i + 1) % order.length];
  const back = getAdjacentRooms(location, room).filter(r => order.includes(r));
  return back.length > 0 ? back[Math.floor(random() * back.length)] : room;
}

/** How many houses until someone at `from` reaches `to`, going around the loop. */
export function housesAway(location: HuntLocation, from: RoomName, to: RoomName): number {
  const order = location.procession?.order as readonly RoomName[] | undefined;
  if (!order) return getRoomDistance(location, from, to);
  const a = order.indexOf(from), b = order.indexOf(to);
  return a < 0 || b < 0 ? Infinity : (b - a + order.length) % order.length;
}

/** Starting houses: two or three of the party together, the rest spread around the loop, nobody at `avoid`. */
export function placeProcession(
  party: readonly PartyMember[], location: HuntLocation, avoid: RoomName | null, random: () => number = Math.random,
): PartyMember[] {
  const order = (location.procession?.order ?? location.rooms) as readonly RoomName[];
  const free = shuffle(order.filter(r => r !== avoid), random);
  const groupSize = Math.min(party.length, random() < 0.5 ? 2 : 3);
  const [groupHouse, ...others] = free;
  return party.map((a, i) => ({
    ...a,
    location: i < groupSize ? groupHouse : others.length > 0 ? others[(i - groupSize) % others.length] : groupHouse,
  }));
}

/** Whether the mimic's shape answers the door with a sweet (a variant counts as its base form). */
export function answersDoor(location: HuntLocation, form: Pick<Form, "id" | "variantOf"> | null | undefined): boolean {
  const sweets = location.procession?.sweets as readonly string[] | undefined;
  if (!sweets || !form) return false;
  return sweets.includes(form.id) || (!!form.variantOf && sweets.includes(form.variantOf));
}

export const PRANKS = [
  "Eggs appear out of thin air and splatter against the shutters.",
  "A roll of paper floats up off the porch and wraps the house like a mummy.",
  "Every candle in the window flares green, then goes out.",
  "The doorknob turns into a toad, croaks once, and turns back.",
  "The shutters start flapping like wings and won't stop.",
  "The garden gnomes all turn to face the door.",
  "The chimney coughs out a cloud of purple smoke shaped like a skull.",
  "The house's shadow detaches and wanders off down the lane.",
] as const;

// ============================================================
// FIREWORKS (The Founders' Fair)
// Every `fireworks.every` turns a volley goes up over a random room. For the turn after, everyone
// there and next door is looking up, so a meal in those rooms has no witnesses. The catch: the
// crew comes looking for rockets, and a mimic shaped like a crate in the launch room gets
// rummaged, found empty and thrown out into a neighboring room.
// ============================================================

/** For twists on a beat (a volley every 3 turns, a star every 4): turns until the next one, after `turn` turns. */
export function turnsUntil(every: number, turn: number): number {
  return every - (turn % every);
}

/** Whether a volley goes up at the end of this turn (turns count from 1). */
export function fireworksDue(location: HuntLocation, turn: number): boolean {
  return !!location.fireworks && turn > 0 && turn % location.fireworks.every === 0;
}

/** The rooms watching a volley over `room`: that room and the ones next to it. */
export function distractedRooms(location: HuntLocation, room: RoomName): RoomName[] {
  return [room, ...getAdjacentRooms(location, room)];
}

/** Suspicion for being rummaged as this form in the launch room (a variant counts as its base), or null if it's left alone. */
export function fireworksRummage(location: HuntLocation, form: Pick<Form, "id" | "variantOf"> | null | undefined): number | null {
  const crates = location.fireworks?.crates;
  if (!crates || !form) return null;
  const base = form.variantOf as FormId | undefined;
  return crates[form.id] ?? (base ? crates[base] : undefined) ?? null;
}

/** Where a rummaged mimic gets thrown: a neighboring room with nobody in it if there is one. */
export function tossRoom(
  location: HuntLocation, from: RoomName, occupied: readonly RoomName[], random: () => number = Math.random,
): RoomName {
  const next = getAdjacentRooms(location, from);
  const empty = next.filter(r => !occupied.includes(r));
  const pool = empty.length > 0 ? empty : next;
  return pool.length > 0 ? pool[Math.floor(random() * pool.length)] : from;
}

// ============================================================
// STARFALL (Stargazers' Hill)
// Every `starfall.every` turns a star fragment lands in a random room (if none is still lying
// about). On each Wait the party heads one room closer to it instead of wandering, and the first
// to reach it pockets it: eat them whole and the fragment comes too. Get to it first and you can
// swallow it yourself.
// ============================================================
export const STAR_FRAGMENT: Treasure = {
  ap: 2, description: "a still-warm star fragment", noun: "star fragment",
  materials: ["Starforged Iron"], traits: ["Faint Glow"],
};

/** Whether a fragment lands at the end of this turn (turns count from 1). */
export function starfallDue(location: HuntLocation, turn: number): boolean {
  return !!location.starfall && turn > 0 && turn % location.starfall.every === 0;
}

/** Whoever is in the fragment's room picks it up (the first one listed), carrying it as treasure. */
export function claimStar(party: readonly PartyMember[], star: RoomName): { party: PartyMember[]; claimedBy: PartyMember | null } {
  const claimer = party.find(a => stillInHunt(a) && a.location === star && !a.treasure);
  if (!claimer) return { party: [...party], claimedBy: null };
  const claimedBy = { ...claimer, treasure: STAR_FRAGMENT };
  return { party: party.map(a => a.id === claimer.id ? claimedBy : a), claimedBy };
}

// ============================================================
// SNOWBOUND (The Snowbound Lodge)
// Nobody can leave, and the cold freezes the party one by one. Each adventurer starts with
// warmth set by its constitution, so the frail go first. Every turn costs 1 warmth; entering
// the hearth room gives 1 back (up to their starting warmth) and entering a cold room costs 1
// more. Staying put changes nothing beyond the turn's 1. At 0 they freeze solid: out of the
// hunt, but still there to be eaten, for less.
// ============================================================
export const WARMTH_PER_CONSTITUTION = 4;
/** Extra starting warmth, 0 to this, so equally sturdy adventurers don't freeze on the same turn. */
export const WARMTH_JITTER = 2;
/** At this warmth or below an adventurer is close to freezing (the log says so, once). */
export const FROST_WARNING = 3;

export function startingWarmth(constitution: number, random: () => number = Math.random): number {
  return constitution * WARMTH_PER_CONSTITUTION + Math.floor(random() * (WARMTH_JITTER + 1));
}

/** The party with starting warmth, for a snowbound location (unchanged anywhere else). */
export function withWarmth(party: readonly PartyMember[], location: HuntLocation, random: () => number = Math.random): PartyMember[] {
  if (!location.snowbound) return [...party];
  return party.map(a => {
    const warmth = startingWarmth(a.constitution || 3, random);
    return { ...a, warmth, maxWarmth: warmth, warmthRoom: a.location };
  });
}

export interface FrostResult {
  party: PartyMember[];
  /** Froze solid this turn. */
  frozen: PartyMember[];
  /** Dropped to FROST_WARNING this turn. */
  numb: PartyMember[];
}

/** One turn of cold at a snowbound location. */
export function chillParty(party: readonly PartyMember[], location: HuntLocation): FrostResult {
  const frozen: PartyMember[] = [];
  const numb: PartyMember[] = [];
  const snow = location.snowbound;
  if (!snow) return { party: [...party], frozen, numb };
  const next = party.map(a => {
    if (!stillInHunt(a) || a.warmth === undefined) return a;
    const max = a.maxWarmth ?? a.warmth;
    let warmth = a.warmth;
    if (a.location !== a.warmthRoom) {
      if (a.location === snow.hearth) warmth = Math.min(max, warmth + 1);
      if (snow.cold.includes(a.location)) warmth -= 1;
    }
    warmth -= 1;
    if (warmth <= 0) {
      const ice = { ...a, warmth: 0, warmthRoom: a.location, isAlive: false, isAttracted: false, isFrozen: true };
      frozen.push(ice);
      return ice;
    }
    const updated = { ...a, warmth, warmthRoom: a.location };
    if (warmth <= FROST_WARNING && a.warmth > FROST_WARNING) numb.push(updated);
    return updated;
  });
  return { party: next, frozen, numb };
}

/** What remains are worth (frozen at the Lodge, roasted at the Tear): half the usual, rounded up. */
export function remainsMealAp(member: Pick<PartyMember, "group" | "type" | "apReward">): number {
  return Math.max(1, Math.ceil(getApReward(member) / 2));
}

/** Frozen adventurers nobody has eaten yet. */
export function uneatenFrozen(party: readonly PartyMember[]): PartyMember[] {
  return party.filter(a => a.isFrozen && !a.isConsumed);
}

/** Remains nobody has eaten yet: frozen (the Lodge) or roasted (the Tear in Time). Out of the hunt, but still a meal. */
export function uneatenRemains(party: readonly PartyMember[]): PartyMember[] {
  return party.filter(a => (a.isFrozen || a.isRoasted) && !a.isConsumed);
}

// ============================================================
// THE HOLLOW COURT: THE SIEGE
// The crusade comes in waves through the Gatehouse; the last is led by the Siege Champion. The
// Moat Serpents are in the moats from the start. Neither the Champion nor the Serpents come in
// the ordinary party draw (see heldBack).
// ============================================================
/** Adventurers who only come their own way (the siege's Champion, the lurkers, the market's visitors), never in the ordinary draw. */
export function heldBack(location: Pick<HuntLocation, "siege" | "lurkers" | "market">): string[] {
  return [location.siege?.champion, location.lurkers?.name, ...(location.market?.visitors.map(v => v.name) ?? [])].filter((n): n is string => !!n);
}

const asMember = (t: (typeof ADVENTURER_TEMPLATES)[number], id: string, room: RoomName): PartyMember => ({
  ...t, id, suspicion: t.baseSuspicion, isAlive: true, isConsumed: false, isAttracted: false, location: room,
});

/** The lurkers already there when the hunt begins: `count` of them, each in a room of its own. */
export function addLurkers(party: readonly PartyMember[], location: HuntLocation, random: () => number = Math.random): PartyMember[] {
  const lurk = location.lurkers;
  const t = lurk && ADVENTURER_TEMPLATES.find(a => a.name === lurk.name);
  if (!lurk || !t) return [...party];
  const [min, max] = lurk.count;
  const rooms = shuffle(lurk.rooms.filter(r => location.rooms.includes(r as RoomName)), random) as RoomName[];
  const count = Math.min(rooms.length, min + Math.floor(random() * (max - min + 1)));
  return [...party, ...rooms.slice(0, count).map((room, i) => asMember(t, `lurker_${i}`, room))];
}

/** The location as the hunt sees it with these walls broken: each moat joined to the room beyond its wall. */
export function breachedView(location: HuntLocation, breached: readonly RoomName[]): HuntLocation {
  const walls = location.breach?.walls;
  if (!walls || breached.length === 0) return location;
  const graph: Record<string, RoomName[]> = Object.fromEntries(Object.entries(location.roomGraph).map(([r, next]) => [r, [...(next ?? [])]]));
  for (const moat of breached) {
    const beyond = walls[moat] as RoomName | undefined;
    if (!beyond) continue;
    if (!graph[moat]?.includes(beyond)) graph[moat] = [...(graph[moat] ?? []), beyond];
    if (!graph[beyond]?.includes(moat)) graph[beyond] = [...(graph[beyond] ?? []), moat];
  }
  return { ...location, roomGraph: graph as HuntLocation["roomGraph"] };
}

/** The walls that give way: each one whose moat still holds a living Serpent (or whatever `by` is). */
export function wallsToBreach(location: Pick<HuntLocation, "breach">, party: readonly PartyMember[]): RoomName[] {
  const breach = location.breach;
  if (!breach) return [];
  return (Object.keys(breach.walls) as RoomName[]).filter(moat => party.some(a => a.name === breach.by && a.location === moat && stillInHunt(a)));
}

/** The siege brings a wave this turn: every `every` turns, until all have come. */
export function waveDue(location: Pick<HuntLocation, "siege">, turn: number, arrived: number): boolean {
  return !!location.siege && turn > 0 && turn % location.siege.every === 0 && arrived < location.siege.waves;
}

/**
 * The crusaders in wave number `wave` (1 first), at the entry: `size` of the location's own (never
 * the held-back ones); the last wave is the Champion and their escort. Each broken wall (`breached`,
 * by moat) adds `breach.extra` more, coming in through its moat.
 */
export function siegeWave(location: HuntLocation, wave: number, random: () => number = Math.random, breached: readonly RoomName[] = []): PartyMember[] {
  const siege = location.siege;
  if (!siege) return [];
  const held = heldBack(location);
  const pool = ADVENTURER_TEMPLATES.filter(t => t.locations?.includes(location.id) && !held.includes(t.name));
  const last = wave === siege.waves;
  const [min, max] = siege.size;
  const count = last ? siege.finalEscort : min + Math.floor(random() * (max - min + 1));
  const entry = siege.entry as RoomName;
  const crusaders = Array.from({ length: count }, (_, i) => asMember(pool[Math.floor(random() * pool.length)], `wave${wave}_${i}`, entry));
  const champion = last ? ADVENTURER_TEMPLATES.find(t => t.name === siege.champion) : undefined;
  const [fewest, most] = location.breach?.extra ?? [0, 0];
  const throughWalls = breached.flatMap(moat => {
    const n = fewest + Math.floor(random() * (most - fewest + 1));
    return Array.from({ length: n }, (_, i) => asMember(pool[Math.floor(random() * pool.length)], `wave${wave}_${moat.replace(/\W+/g, "_")}_${i}`, moat));
  });
  return [...(champion ? [asMember(champion, `wave${wave}_champion`, entry)] : []), ...crusaders, ...throughWalls];
}

// ============================================================
// THE LONG AFTER: THE DIG
// Some rooms start sealed (buried, or grown over) and open one every few turns. While sealed they
// aren't part of the hunt at all: the hunt's location is a view of the place without them (see
// sealedView), so movement, distances, luring, relocating and where everyone starts all leave
// them alone, and the Codex and the report still see the whole place.
// ============================================================
/**
 * The rooms a location keeps sealed when a hunt begins: the Long After's dig, or the Traveling
 * Caravan's later stops (the first stop's rooms are all open to start in; see caravanStart).
 */
export function initiallySealed(location: Pick<HuntLocation, "dig" | "caravan">): RoomName[] {
  if (location.caravan) return location.caravan.stops.slice(1).flatMap(s => s.rooms) as RoomName[];
  return (location.dig?.stages.flat() ?? []) as RoomName[];
}

/** The rooms a hunt can start in: everything not sealed (the Endless Library: only its entrance; the prison: not a locked cell; the Burning Gull: not where the fire started). */
export function openRooms(location: HuntLocation): RoomName[] {
  if (location.library) return [location.library.entrance as RoomName];
  const sealed = [...initiallySealed(location), ...prisonCells(location), ...(location.fire ? [location.fire.start as RoomName] : [])];
  return location.rooms.filter(r => !sealed.includes(r));
}

/** The location as a hunt there begins: its sealed rooms shut, or the prison's cells all locked. */
export function startView(location: HuntLocation): HuntLocation {
  return location.prison ? prisonView(location, []) : sealedView(location, initiallySealed(location));
}

/** The location as the hunt sees it with these rooms sealed: without them, or any way into them. */
export function sealedView(location: HuntLocation, sealed: readonly RoomName[]): HuntLocation {
  if (sealed.length === 0) return location;
  const open = (r: RoomName) => !sealed.includes(r);
  const roomGraph = Object.fromEntries(
    Object.entries(location.roomGraph).filter(([r]) => open(r as RoomName)).map(([r, next]) => [r, (next ?? []).filter(open)]),
  ) as HuntLocation["roomGraph"];
  return { ...location, rooms: location.rooms.filter(open), roomGraph };
}

/** The dig opens a room this turn (every `every` turns, while any are sealed). */
export function digDue(location: Pick<HuntLocation, "dig">, turn: number, sealed: readonly RoomName[]): boolean {
  return !!location.dig && sealed.length > 0 && turn > 0 && turn % location.dig.every === 0;
}

/** The next room the dig opens: from the earliest stage with any still sealed (at random within it). */
export function nextOpened(location: Pick<HuntLocation, "dig">, sealed: readonly RoomName[], random: () => number = Math.random): RoomName | null {
  for (const stage of location.dig?.stages ?? []) {
    const left = stage.filter(r => sealed.includes(r as RoomName)) as RoomName[];
    if (left.length) return left[Math.floor(random() * left.length)];
  }
  return null;
}

// ============================================================
// THE TEAR IN TIME: THE ERUPTION
// Each hunt may (location.eruption.chance) see the volcano erupt, once, on a turn picked when the
// hunt starts, with a warning the turn before. The crater room's occupants are killed outright;
// the rooms next to it are roasted (cheap meals, like frozen ones). A mimic caught in it pays a
// toll, unless it's wearing the Volcano: it's the mountain, after all.
// ============================================================
/** The form that an eruption can't hurt. */
export const ERUPTION_PROOF_FORM: FormId = "apex_volcano";

/** When this hunt's eruption comes, if it does: rolled once, when the hunt starts. */
export function rollEruption(location: Pick<HuntLocation, "eruption">, random: () => number = Math.random): number | null {
  const e = location.eruption;
  if (!e || random() >= e.chance) return null;
  const [first, last] = e.turns;
  return first + Math.floor(random() * (last - first + 1));
}

/** The rooms an eruption reaches: the crater, where everyone dies, and the rooms next to it, where they're roasted. */
export function eruptionZone(location: HuntLocation): { crater: RoomName; edge: readonly RoomName[] } | null {
  if (!location.eruption) return null;
  const crater = location.eruption.crater as RoomName;
  return { crater, edge: getAdjacentRooms(location, crater) };
}

/** Points an eruption takes from a mimic's stats when it doesn't take mass. */
export const ERUPTION_STAT_LOSS: readonly [number, number] = [2, 3];

/**
 * What an eruption costs a mimic caught in it (not wearing the Volcano): one time in four, 1 mass;
 * otherwise 2–3 stat points, each from a random stat (all from one, or spread over two or three).
 * Nothing goes below 1. The changes to save, and how it's told.
 */
export function eruptionToll(
  character: Pick<MimicCharacter, "mass" | CombatStat>, random: () => number = Math.random,
): { changes: Partial<MimicCharacter>; line: string } {
  if (random() < 1 / 4) {
    const mass = Math.max(1, character.mass - 1);
    return { changes: { mass }, line: `The heat sears away part of you. (-${character.mass - mass} mass, now ${mass})` };
  }
  const [least, most] = ERUPTION_STAT_LOSS;
  const points = least + Math.floor(random() * (most - least + 1));
  const stats: CombatStat[] = ["plausibility", "adhesion", "patience"];
  const after: Record<CombatStat, number> = { plausibility: character.plausibility, adhesion: character.adhesion, patience: character.patience };
  for (let i = 0; i < points; i++) {
    const open = stats.filter(s => after[s] > 1);
    if (open.length === 0) break;
    after[open[Math.floor(random() * open.length)]] -= 1;
  }
  const lost = stats.filter(s => after[s] < character[s]);
  const changes = Object.fromEntries(lost.map(s => [s, after[s]])) as Partial<MimicCharacter>;
  const told = lost.map(s => `${s} -${character[s] - after[s]} (now ${after[s]})`).join(", ");
  return { changes, line: lost.length ? `The heat scorches you to the core. (${told})` : "The heat scorches you, but there's nothing left in you to burn away." };
}

// ============================================================
// RIVAL MIMICS
// A lone rival can lurk in an ordinary hunt; the Mimic Nest holds several, one of
// them the Elder. Rivals hide in separate rooms, eat adventurers who wander in, and
// are exposed when the mimic moves into their room.
// ============================================================
export type RivalKind = "lone" | "nest" | "elder" | "small";

/**
 * What a rival mimic is posing as once it's found (its marker on the room map), and the mimic
 * forms that count as each (their variants too: a Rum Cask is a barrel).
 */
export const RIVAL_DISGUISES = [
  { icon: "📦", name: "crate", forms: ["lesser_crate"] },
  { icon: "🧰", name: "chest", forms: ["minor_jewelry_box", "lesser_chest", "giant_chest"] },
  { icon: "🛢️", name: "barrel", forms: ["lesser_barrel", "giant_barrel"] },
  { icon: "🪑", name: "chair", forms: ["lesser_chair", "standard_grand_chair", "greater_throne", "giant_throne"] },
  { icon: "📕", name: "book", forms: ["minor_book", "giant_book"] },
  { icon: "🧱", name: "brick", forms: ["minor_brick", "greater_wall"] },
] as const satisfies readonly { icon: string; name: string; forms: readonly FormId[] }[];
export type RivalDisguise = (typeof RIVAL_DISGUISES)[number];

/** The disguise matching a mimic form (a crate, chest or barrel, or a variant of one), if any. */
export function disguiseOf(form: Pick<Form, "id" | "variantOf"> | null | undefined): RivalDisguise | null {
  if (!form) return null;
  const is = (id: string | undefined) => !!id && RIVAL_DISGUISES.find(d => (d.forms as readonly string[]).includes(id));
  return is(form.id) || is(form.variantOf) || null;
}

export interface RivalMimic {
  id: string;
  kind: RivalKind;
  room: RoomName;
  revealed: boolean;
  consumed: boolean;
  /** It has eaten someone, so the player knows it's out there. */
  clueGiven: boolean;
  /** Chosen when it's placed, and kept all hunt (even after it slips away and hides again). */
  disguise: RivalDisguise;
}

/** Dice a rival resists a Strike with, the AP it's worth, and what the log calls it. */
export const RIVAL_STATS: Record<RivalKind, { dice: number; ap: number; name: string }> = {
  lone:  { dice: 3, ap: 12, name: "rival mimic" },
  nest:  { dice: 3, ap: 6,  name: "nest mimic" },
  elder: { dice: 5, ap: 18, name: "Elder Mimic" },
  // Woken by the Long After's dig, dormant in the Treasury since the court fell
  small: { dice: 3, ap: 6,  name: "small mimic" },
};

/** The kinds of rival in a nest: the Elder plus 2–3 younger mimics (per the location's range). */
export function rollNestKinds(location: HuntLocation, random: () => number = Math.random): RivalKind[] {
  if (!location.rivalNest) return [];
  const [min, max] = location.rivalNest;
  const count = min + Math.floor(random() * (max - min + 1));
  return ["elder", ...Array.from({ length: count - 1 }, (): RivalKind => "nest")];
}

/** Hides rivals in separate rooms, never the mimic's starting room. */
export function placeRivals(
  location: HuntLocation, startRoom: RoomName, kinds: readonly RivalKind[], random: () => number = Math.random,
): RivalMimic[] {
  const rooms = shuffle(location.rooms.filter(r => r !== startRoom), random);
  return kinds.slice(0, rooms.length).map((kind, i) => ({
    id: `rival_${i}`, kind, room: rooms[i], revealed: false, consumed: false, clueGiven: false,
    disguise: RIVAL_DISGUISES[Math.floor(random() * RIVAL_DISGUISES.length)],
  }));
}

/** Where a rival that slipped a Strike hides next: away from the mimic and the other rivals. */
export function rivalEscapeRoom(
  location: HuntLocation, rivals: readonly RivalMimic[], escapee: RivalMimic, mimicRoom: RoomName,
  random: () => number = Math.random,
): RoomName {
  const taken = new Set(rivals.filter(r => r.id !== escapee.id && !r.consumed).map(r => r.room));
  const free = location.rooms.filter(r => r !== mimicRoom && !taken.has(r));
  const options = free.length > 0 ? free : location.rooms.filter(r => r !== mimicRoom);
  return options.length > 0 ? options[Math.floor(random() * options.length)] : escapee.room;
}

/** The uneaten rival in a room, hidden or found, if any. */
export function rivalInRoom(rivals: readonly RivalMimic[], room: RoomName | null | undefined): RivalMimic | undefined {
  return rivals.find(r => !r.consumed && r.room === room);
}

/** Whether a nest hunt has been won (its Elder devoured). */
export function isNestCleared(rivals: readonly RivalMimic[]): boolean {
  return rivals.some(r => r.kind === "elder" && r.consumed);
}

// ============================================================
// TREASURE
// ============================================================
export type TreasurePrize = { kind: "material"; name: Material } | { kind: "trait"; name: TeachableTrait };

/** One random prize from the treasure that the mimic doesn't already know, or null if it knows them all. */
export function pickTreasurePrize(
  treasure: Pick<Treasure, "materials" | "traits">, knownMaterials: readonly Material[], knownTraits: readonly Trait[],
  random: () => number = Math.random,
): TreasurePrize | null {
  const options: TreasurePrize[] = [
    ...treasure.materials.filter(name => !knownMaterials.includes(name)).map(name => ({ kind: "material" as const, name })),
    ...treasure.traits.filter(name => !knownTraits.includes(name)).map(name => ({ kind: "trait" as const, name })),
  ];
  return options.length > 0 ? options[Math.floor(random() * options.length)] : null;
}

// ============================================================
// SINKING (The Sinking Ship)
// Each turn (Wait, Lure, Relocate, Strike) brings the ship closer to going under. At
// sinkingTurns the hunt ends: survivors take to the lifeboats and the mimic drifts ashore.
// ============================================================
/** The log warning for a sinking turn, if this turn has one. */
export function sinkingWarning(totalTurns: number, turn: number): string | null {
  const left = totalTurns - turn;
  if (left <= 0) return null;
  if (turn === Math.floor(totalTurns / 3)) return "🌊 Water sloshes across the lower decks. The hull groans under the strain.";
  if (turn === Math.floor((totalTurns * 2) / 3)) return "🌊 The ship lists hard. Loose cargo slides, and the hold is half underwater.";
  if (left <= 2) return `🌊 The deck is awash. ${plural(left, "One more turn", "Two more turns")} before she goes under!`;
  return null;
}

// ============================================================
// THE TRAVELING CARAVAN
// The hunt follows a caravan along its road. Its wagons are rooms all hunt; at each stop some of
// that stop's side rooms open around them, and when it moves on they're gone (a view of the
// place without them, like the Long After's sealed rooms: see sealedView). Its own people always
// climb back aboard; anyone else is left behind unless they're already on a wagon, and so is the
// mimic, which ends the hunt. See `caravan` on the location, and Turn.caravan.
// ============================================================
/** When the caravan reaches and leaves each stop (by hunt turn), and when it reaches its destination. */
export function caravanTimetable(caravan: Pick<Caravan, "stops" | "travelTurns">): { stops: { arrive: number; depart: number }[]; destination: number } {
  const stops: { arrive: number; depart: number }[] = [];
  let arrive = 0;
  for (const stop of caravan.stops) {
    stops.push({ arrive, depart: arrive + stop.turns });
    arrive += stop.turns + caravan.travelTurns;
  }
  return { stops, destination: arrive };
}

/** Where the caravan is at `turn`: stopped (and how many turns until it leaves), or on the road to the next place (and how long until it gets there). */
export type CaravanStatus =
  | { kind: "stopped"; stop: CaravanStop; index: number; leavesIn: number }
  | { kind: "traveling"; to: string; arrivesIn: number; final: boolean };

export function caravanStatus(caravan: Caravan, turn: number): CaravanStatus {
  const table = caravanTimetable(caravan);
  for (let i = 0; i < caravan.stops.length; i++) {
    const { arrive, depart } = table.stops[i];
    if (turn >= arrive && turn < depart) return { kind: "stopped", stop: caravan.stops[i], index: i, leavesIn: depart - turn };
    const next = table.stops[i + 1]?.arrive ?? table.destination;
    if (turn >= depart && turn < next) {
      const final = i === caravan.stops.length - 1;
      return { kind: "traveling", to: final ? caravan.destination.name : caravan.stops[i + 1].name, arrivesIn: next - turn, final };
    }
  }
  return { kind: "traveling", to: caravan.destination.name, arrivesIn: 0, final: true };
}

/** Every side room on the route (the rooms that aren't wagons). */
export function caravanSideRooms(caravan: Pick<Caravan, "stops">): RoomName[] {
  return caravan.stops.flatMap(s => s.rooms) as RoomName[];
}

/** The location as the hunt sees it with only these side rooms open (the wagons always are). */
export function caravanView(whole: HuntLocation, open: readonly RoomName[]): HuntLocation {
  const caravan = whole.caravan;
  if (!caravan) return whole;
  return sealedView(whole, caravanSideRooms(caravan).filter(r => !open.includes(r)));
}

/** Which of a stop's side rooms open this time: `sideRooms` of them at random, always including `keep` (where the mimic chose to start). */
export function pickSideRooms(stop: CaravanStop, random: () => number = Math.random, keep?: RoomName): RoomName[] {
  const [min, max] = stop.sideRooms;
  const count = Math.min(stop.rooms.length, min + Math.floor(random() * (max - min + 1)));
  const rooms = stop.rooms as readonly RoomName[];
  const kept = keep && rooms.includes(keep) ? [keep] : [];
  const rest = shuffle(rooms.filter(r => r !== keep), random).slice(0, count - kept.length);
  return [...kept, ...rest];
}

/** Whether an adventurer is one of the caravan's own (who always climb back aboard). */
export function isCaravanMember(location: Pick<HuntLocation, "caravan">, member: Pick<PartyMember, "name">): boolean {
  return !!location.caravan?.members.includes(member.name);
}

/** The wagon nearest to `room` (the first wagon, from a wagon's own room, is itself). */
export function nearestWagon(view: HuntLocation, room: RoomName): RoomName {
  const wagons = (view.caravan?.wagons ?? []) as readonly RoomName[];
  if (wagons.includes(room)) return room;
  return [...wagons].sort((a, b) => getRoomDistance(view, room, a) - getRoomDistance(view, room, b))[0];
}

/**
 * The locals who turn up at a stop: `arrivals` of its `locals`, never more than `room` (the hunt's
 * limit, less whoever is still in it). One who stays put only comes if their room is open, and
 * stands in it; the rest are anywhere among the side rooms.
 */
export function caravanLocals(
  stop: CaravanStop, open: readonly RoomName[], room: number, idPrefix: string, random: () => number = Math.random,
): PartyMember[] {
  const [min, max] = stop.arrivals;
  const count = Math.min(room, min + Math.floor(random() * (max - min + 1)));
  if (count <= 0 || open.length === 0) return [];
  const candidates = shuffle(stop.locals.filter(l => !l.room || open.includes(l.room as RoomName)), random);
  return candidates.slice(0, count).flatMap((local, i) => {
    const t = ADVENTURER_TEMPLATES.find(a => a.name === local.name);
    if (!t) return [];
    const where = (local.room as RoomName | undefined) ?? open[Math.floor(random() * open.length)];
    return [asMember(t, `${idPrefix}_${i}`, where)];
  });
}

/** The caravan's own people, anywhere in the hunt to start (getting ready to leave), and the first stop's locals. */
export function caravanParty(view: HuntLocation, open: readonly RoomName[], random: () => number = Math.random): PartyMember[] {
  const caravan = view.caravan;
  if (!caravan) return [];
  const crew = caravan.members.flatMap((name, i) => {
    const t = ADVENTURER_TEMPLATES.find(a => a.name === name);
    return t ? [asMember(t, `caravan_${i}`, view.rooms[Math.floor(random() * view.rooms.length)])] : [];
  });
  const locals = caravanLocals(caravan.stops[0], open, caravan.maxPeople - crew.length, "stop0", random);
  return [...crew, ...locals];
}

// ============================================================
// THE FEYWILD MARKET
// Everyone but the tiny folk is a buyer, not prey: they can't be struck. Lure one into your room
// without being seen through, and they buy you (see sold in ./turns). Nobody is easy to impress
// here. Sometimes a visitor comes who carries what they buy off somewhere else. See `market`.
// ============================================================
/** At the market, someone who would buy you rather than be eaten (anyone not tiny). */
export function isBuyer(location: Pick<HuntLocation, "market">, member: Pick<PartyMember, "tiny">): boolean {
  return !!location.market && !member.tiny;
}

/** When this hunt's visitors come and go (each comes in `chance` of hunts): rolled once, when the hunt starts. */
export function rollMarketVisitors(location: Pick<HuntLocation, "market">, random: () => number = Math.random): { name: string; arrive: number; leave: number }[] {
  return (location.market?.visitors ?? []).flatMap(v => {
    if (random() >= v.chance) return [];
    const [first, last] = v.arrive;
    const arrive = first + Math.floor(random() * (last - first + 1));
    return [{ name: v.name, arrive, leave: arrive + v.stays }];
  });
}

/** A visitor arriving at the market: in the room they come in by. */
export function marketVisitor(location: HuntLocation, name: string, turn: number): PartyMember | null {
  const visitor = location.market?.visitors.find(v => v.name === name);
  const t = ADVENTURER_TEMPLATES.find(a => a.name === name);
  return visitor && t ? asMember(t, `visitor_${turn}_${name.replace(/\W+/g, "_")}`, visitor.room as RoomName) : null;
}

// ============================================================
// THE ENDLESS LIBRARY
// Each hunt follows one of the library's patterns: a cycle of arrangements, each placing every
// room on the map and saying which connect. Every few turns (at random) it moves on to the next,
// without warning. The hunt's location is a view of the library as it's arranged right now (see
// libraryView). The Warlock never leaves his study, which is connected in only one arrangement,
// and only through rooms you have to be in at the right times. See `library` on the location.
// ============================================================
/** The library as arranged now: its rooms where this arrangement puts them, joined as it joins them. */
export function libraryView(whole: HuntLocation, pattern: number, stage: number): HuntLocation {
  const arrangement = whole.library?.patterns[pattern]?.[stage];
  if (!arrangement) return whole;
  const graph: Record<string, RoomName[]> = Object.fromEntries(whole.rooms.map(r => [r, [] as RoomName[]]));
  for (const [a, b] of arrangement.links) {
    graph[a].push(b as RoomName);
    graph[b].push(a as RoomName);
  }
  return { ...whole, roomGraph: graph as HuntLocation["roomGraph"], layout: arrangement.cells };
}

/** The turn the library next rearranges itself: `every` turns from now (at random, in that range). */
export function nextLibraryShift(location: Pick<HuntLocation, "library">, turn: number, random: () => number = Math.random): number {
  const [least, most] = location.library?.every ?? [0, 0];
  return turn + least + Math.floor(random() * (most - least + 1));
}

/** Everyone where they belong in the library: the Warlock in his study, nobody else in it. */
export function placeInLibrary(party: readonly PartyMember[], location: HuntLocation, random: () => number = Math.random): PartyMember[] {
  const library = location.library;
  if (!library) return [...party];
  const study = library.study as RoomName;
  const elsewhere = location.rooms.filter(r => r !== study && r !== library.entrance);
  return party.map(a => {
    if (a.name === library.warlock) return { ...a, location: study };
    if (a.location !== study) return a;
    return { ...a, location: elsewhere[Math.floor(random() * elsewhere.length)] };
  });
}

// ============================================================
// THE PRISON OF THE DAMNED: LOCKED CELLS
// Every cell is locked, and each guard carries the key to one (see `prison` on the location). Eat
// the guard and the key is yours: that cell is open to the mimic for the rest of the hunt. Until
// then the cell isn't joined to anything: the hunt's location is a view of the prison with only
// the unlocked cells' doors (see prisonView), so moving, luring and relocating all leave the
// locked ones alone. The prisoners never leave their cells (they're stationary); the guards walk
// set rounds round the galleries (waiting a turn or two at each stop), and now and then move a prisoner between two cells they still
// hold the keys to.
// ============================================================
/** The prison's cells. */
export function prisonCells(location: Pick<HuntLocation, "prison">): RoomName[] {
  return Object.keys(location.prison?.keys ?? {}) as RoomName[];
}

/** The cells whose key the mimic has: their guard has been eaten. */
export function unlockedCells(location: Pick<HuntLocation, "prison">, party: readonly PartyMember[]): RoomName[] {
  const keys = location.prison?.keys ?? {};
  return prisonCells(location).filter(cell => party.some(a => a.name === keys[cell] && a.isConsumed));
}

/** The cells still locked: their guard hasn't been eaten. */
export function lockedCells(location: Pick<HuntLocation, "prison">, party: readonly PartyMember[]): RoomName[] {
  const open = unlockedCells(location, party);
  return prisonCells(location).filter(c => !open.includes(c));
}

/** The prison as the hunt sees it: the locked cells cut off from everything (still there, with their prisoners). */
export function prisonView(whole: HuntLocation, party: readonly PartyMember[]): HuntLocation {
  if (!whole.prison) return whole;
  const locked = lockedCells(whole, party);
  const roomGraph = Object.fromEntries(Object.entries(whole.roomGraph).map(([r, next]) => [r,
    locked.includes(r as RoomName) ? [] : (next ?? []).filter(n => !locked.includes(n)),
  ])) as HuntLocation["roomGraph"];
  return { ...whole, roomGraph };
}

/**
 * Everyone where they belong when the hunt begins: each prisoner in a cell of its own, each guard
 * somewhere on its round (heading for the next stop), anyone else outside the cells.
 */
export function placeInPrison(party: readonly PartyMember[], location: HuntLocation, random: () => number = Math.random): PartyMember[] {
  const prison = location.prison;
  if (!prison) return [...party];
  const cells = shuffle(prisonCells(location), random);
  const outside = location.rooms.filter(r => !cells.includes(r));
  let next = 0;
  // The guards start spread out: each at a stop of its round no other guard is standing at, if it can
  const taken = new Set<string>();
  return party.map(a => {
    const patrol = prison.patrols.find(p => p.name === a.name);
    if (patrol) {
      const stops = patrol.route.map((_, i) => i);
      const free = stops.filter(i => !taken.has(patrol.route[i]));
      const pool = free.length > 0 ? free : stops;
      const at = pool[Math.floor(random() * pool.length)];
      taken.add(patrol.route[at]);
      return { ...a, location: patrol.route[at] as RoomName, patrolStep: (at + 1) % patrol.route.length };
    }
    if (a.stationary) return { ...a, location: cells[next++ % cells.length] };
    return { ...a, location: outside[Math.floor(random() * outside.length)] };
  });
}

/** One guard's move this turn: a room closer to the next stop on its round (and on to the stop after, once there). */
export interface PatrolStep {
  member: PartyMember;
  from: RoomName;
  to: RoomName;
}

/** A guard takes a step of its round this turn: every `every` turns, staggered by its `offset`. */
export function onTheMove(patrol: { every: number; offset: number }, turn: number): boolean {
  return (turn + patrol.offset) % Math.max(1, patrol.every) === 0;
}

/**
 * The guards walk their rounds: each still in the hunt and due to move this turn (see onTheMove;
 * with no turn given, all of them) takes one step toward its next stop (on the whole prison: they
 * have keys). One drawn off its round (lured) heads back to it; one lured this turn (`justLured`)
 * stays put.
 */
export function walkRounds(
  party: readonly PartyMember[], whole: HuntLocation, turn?: number, justLured: ReadonlySet<string> = new Set(),
): { party: PartyMember[]; steps: PatrolStep[] } {
  const patrols = whole.prison?.patrols ?? [];
  const steps: PatrolStep[] = [];
  const moved = party.map(a => {
    const patrol = patrols.find(p => p.name === a.name);
    if (!patrol || !stillInHunt(a)) return a;
    // It waits at each stop of its round until it's due to move on; between stops (or lured off its
    // round) it keeps walking
    if (turn !== undefined && patrol.route.includes(a.location) && !onTheMove(patrol, turn)) return a;
    // Lured to the mimic: it stays the turn it came (so there's a chance to strike), then treats the
    // mimic's room like a stop, heading back to its round the next time it's due to move
    if (a.isAttracted && (justLured.has(a.id) || (turn !== undefined && !onTheMove(patrol, turn)))) return a;
    const len = patrol.route.length;
    let step = (a.patrolStep ?? 0) % len;
    // Already standing at its next stop (a round of one room, or lured there): aim for the one after
    if (patrol.route[step] === a.location && len > 1) step = (step + 1) % len;
    const target = patrol.route[step] as RoomName;
    const options = getAdjacentRooms(whole, a.location);
    const to = a.location === target || options.length === 0 ? a.location
      : options.reduce((best, r) => getRoomDistance(whole, r, target) < getRoomDistance(whole, best, target) ? r : best);
    const patrolStep = to === target ? (step + 1) % len : step;
    const next = { ...a, location: to, isAttracted: false, patrolStep };
    if (to !== a.location) steps.push({ member: next, from: a.location, to });
    return next;
  });
  return { party: moved, steps };
}

/** The prison moves a prisoner this turn: every `transferEvery` turns. */
export function transferDue(location: Pick<HuntLocation, "prison">, turn: number): boolean {
  return !!location.prison && turn > 0 && turn % location.prison.transferEvery === 0;
}

/**
 * The guards move a prisoner to another cell: only between cells whose keys they still hold (both
 * locked), and if the other cell has a prisoner in it, the two swap. Null if there's nothing to do.
 */
export function pickTransfer(
  location: HuntLocation, party: readonly PartyMember[], random: () => number = Math.random,
): { moves: { member: PartyMember; from: RoomName; to: RoomName }[] } | null {
  const locked = lockedCells(location, party);
  if (locked.length < 2) return null;
  const inCells = party.filter(a => stillInHunt(a) && a.stationary && locked.includes(a.location));
  if (inCells.length === 0) return null;
  const prisoner = inCells[Math.floor(random() * inCells.length)];
  const others = locked.filter(c => c !== prisoner.location);
  const to = others[Math.floor(random() * others.length)];
  const there = inCells.find(a => a.location === to);
  return {
    moves: [
      { member: prisoner, from: prisoner.location, to },
      ...(there ? [{ member: there, from: to, to: prisoner.location }] : []),
    ],
  };
}

// ============================================================
// THE BURNING GULL
// The Salted Gull on fire (see `fire` on the location). It starts in one room and spreads to a
// room next to the flames every 2 or 3 turns, whichever way it likes. Everyone is too busy with
// it to be lured: anyone in the mimic's room can be struck, and nobody watches. A Lure that works
// gets the mimic carried out as a valuable (see Turn.blaze, and lure in ./turns). The burning
// rooms are the fire's front until it has moved on past them; then they're gutted, and anything
// left in them is gone (see guttedRooms).
// ============================================================

export const FIRE = {
  /** Turns between one spread and the next (each time, one of these at random). */
  spreadEvery: [2, 3],
  /** The chance someone just runs for it from the start, instead of fighting the fire. */
  runChance: 0.1,
  /**
   * The chance each turn that someone in a burning room, or next to one, is overcome by the smoke.
   * The same for everyone: those fighting it are more exposed only by staying next to it, turn after turn.
   */
  faintChance: 0.15,
  /** The chance each turn that someone running for it (or dragging someone) loses their way in the smoke and gets nowhere. */
  stumbleChance: 0.5,
  /** …or for a rescuer, who came in from the street and knows the way back out. */
  rescuerStumbleChance: 0.25,
  /** Rescuers from the street: the first on turn `first`, then one every `every` turns (at random), at most `max` in a hunt. */
  rescuers: { first: 3, every: [3, 4], max: 5 },
  /** The chance a rescuer heads straight for someone who has fainted (if anyone has), rather than joining the fight. */
  beelineChance: 0.65,
  /** Caught by the flames as their room catches fire (awake: they see it coming, and most get clear; fainted). */
  catchChance: 0.15,
  faintedCatchChance: 0.6,
  /** Caught by the flames each turn they're still in a burning room after that (conscious, fainted). */
  burnChance: 0.1,
  faintedBurnChance: 0.3,
  /** The chance someone running for it stops to drag a fainted companion in the same room. */
  dragChance: 0.5,
} as const;

/** Materials that burn: wood, cloth, paper and down. A mimic wearing any of them is burned in a room on fire. */
export const FLAMMABLE_MATERIALS: ReadonlySet<Material> = new Set<Material>([
  "Oak", "Pine", "Walnut", "Birch", "Cotton", "Wool", "Burlap", "Linen", "Mahogany", "Silk", "Velvet", "Satin",
  "Ebonwood", "Ironwood", "Bloodoak", "Feywood", "Shadowwood", "Spellweave Silk", "Gravecloth", "Thimblewood",
  "Titan Oak", "Beanstalk Timber", "Cloud Fleece", "Golden Goose Down",
]);

/** The flammable materials the mimic is wearing (none: the fire can't hurt it). */
export function flammableMaterials(appearance: { primaryMaterials?: readonly Material[]; secondaryMaterials?: readonly Material[] } | null | undefined): Material[] {
  const worn = [...(appearance?.primaryMaterials ?? []), ...(appearance?.secondaryMaterials ?? [])];
  return [...new Set(worn.filter(m => FLAMMABLE_MATERIALS.has(m)))];
}

/**
 * The rooms the fire has gutted: it has moved on past them. Every room next to one is burning, and
 * at least one of them caught after it did (`burning` is in the order the rooms caught). So a dead
 * end, where the fire has nowhere further to go, burns on (and keeps whoever it caught) until the
 * roof comes down.
 */
export function guttedRooms(location: HuntLocation, burning: readonly RoomName[]): RoomName[] {
  return burning.filter((r, i) => {
    const next = getAdjacentRooms(location, r);
    return next.every(n => burning.includes(n)) && next.some(n => burning.indexOf(n) > i);
  });
}

/** The rooms on fire that the fire hasn't moved past yet: where the flames are now (anyone caught there can still be eaten). */
export function fireFront(location: HuntLocation, burning: readonly RoomName[]): RoomName[] {
  const gutted = guttedRooms(location, burning);
  return burning.filter(r => !gutted.includes(r));
}

/** The turn the fire next spreads, after spreading (or starting) on `turn`. */
export function nextSpreadTurn(turn: number, random: () => number = Math.random): number {
  const [low, high] = FIRE.spreadEvery;
  return turn + low + Math.floor(random() * (high - low + 1));
}

/** Where the fire spreads next: any room not yet burning next to one that is (null once it's everywhere). */
export function spreadTarget(location: HuntLocation, burning: readonly RoomName[], random: () => number = Math.random): RoomName | null {
  const options = [...new Set(burning.flatMap(r => getAdjacentRooms(location, r)))].filter(r => !burning.includes(r));
  return options.length > 0 ? options[Math.floor(random() * options.length)] : null;
}

/** The way out nearest a room (one of the location's exits). */
export function nearestExit(location: HuntLocation, room: RoomName): RoomName | null {
  const exits = (location.fire?.exits ?? []) as RoomName[];
  if (exits.length === 0) return null;
  return exits.reduce((best, e) => getRoomDistance(location, room, e) < getRoomDistance(location, room, best) ? e : best);
}

/** Everyone's first reaction to the fire: most grab a blanket or a bucket and go to fight it; a few just run. */
export function reactToFire(party: readonly PartyMember[], random: () => number = Math.random): PartyMember[] {
  return party.map(a => ({ ...a, fire: random() < FIRE.runChance ? "fleeing" as const : "fighting" as const }));
}

/** Whether a room is on fire, or next to one that is. */
export function nearFire(location: HuntLocation, burning: readonly RoomName[], room: RoomName): boolean {
  return burning.includes(room) || getAdjacentRooms(location, room).some(r => burning.includes(r));
}

/** How many rooms from `from` to the nearest way out without going through a burning room (Infinity if the fire has cut it off). */
export function clearWayOut(location: HuntLocation, burning: readonly RoomName[], from: RoomName): number {
  const exits = (location.fire?.exits ?? []) as readonly RoomName[];
  if (burning.includes(from)) return Infinity;
  const seen = new Set<RoomName>([from]);
  let frontier: RoomName[] = [from];
  for (let steps = 0; frontier.length > 0; steps++) {
    if (frontier.some(r => exits.includes(r))) return steps;
    frontier = frontier.flatMap(r => getAdjacentRooms(location, r)).filter(r => !burning.includes(r) && !seen.has(r) && seen.add(r));
  }
  return Infinity;
}

/**
 * Where someone fighting the fire goes this turn: nowhere, from a room next to the flames; a room
 * back, if the fire has reached theirs: one that still has a clear way out (the nearest one to it).
 * Null if there's no such room: they'd only be trapped (a dead end, the bedrooms), so they run.
 * And a room closer, if they aren't up against the fire yet.
 */
export function fighterStep(location: HuntLocation, burning: readonly RoomName[], room: RoomName): RoomName | null {
  if (burning.includes(room)) {
    const back = getAdjacentRooms(location, room).filter(r => clearWayOut(location, burning, r) < Infinity);
    if (back.length === 0) return null;
    return back.reduce((best, r) => clearWayOut(location, burning, r) < clearWayOut(location, burning, best) ? r : best);
  }
  if (nearFire(location, burning, room)) return room;
  const nearest = burning.reduce((best, r) => getRoomDistance(location, room, r) < getRoomDistance(location, room, best) ? r : best);
  const options = getAdjacentRooms(location, room);
  return options.reduce((best, r) => getRoomDistance(location, r, nearest) < getRoomDistance(location, best, nearest) ? r : best, room);
}

/** The turn the next rescuer comes in from the street. */
export function nextRescuerTurn(turn: number, random: () => number = Math.random): number {
  const [low, high] = FIRE.rescuers.every;
  return turn + low + Math.floor(random() * (high - low + 1));
}

/** A rescuer, come in from the street through `exit`: one of the Gull's rescuers, at random. */
export function rescuerArrives(exit: RoomName, index: number, random: () => number = Math.random): PartyMember | null {
  const pool = ADVENTURER_TEMPLATES.filter(t => t.rescuer);
  if (pool.length === 0) return null;
  return asMember(pool[Math.floor(random() * pool.length)], `rescuer_${index}`, exit);
}

/** What the fighters are beating at the flames with (for the log). */
export const FIREFIGHTING_TOOLS = [
  "wet blankets", "a soaked tablecloth", "buckets from the rain barrel", "sacks soaked in ale", "their coats", "a bucket of slops", "a mop and a lot of shouting",
] as const;

// ============================================================
// THE PLAGUE
// At a plagued hunting ground (see advancePlague), PLAGUE.sickShare of the party is already sick
// when the hunt begins, and a plague doctor has come. The sick have 1 less Discipline, and each
// turn brings them closer to dying of it (nothing anyone would eat). It spreads to whoever shares
// a room with someone sick. The doctors never catch it; they go and burn the bodies. Eating
// someone sick may give the mimic a plague sickness of its own (see Turn.catchPlague), and a
// doctor is better at spotting a mimic that's sick. See Turn.plague for each turn.
// ============================================================
export const PLAGUE = {
  /** Of those who can catch it, this share is sick when the hunt begins (rounded up). */
  sickShare: 0.4,
  /** Turns the sick have left, at the start or on catching it (at random in this range). */
  turnsToLive: [8, 14] as const,
  /** Each turn, the chance someone well catches it from someone sick in the same room. */
  spread: 0.1,
  /** The chance that eating someone sick gives the mimic a plague sickness (if it isn't sick already). */
  catchChance: 0.5,
  /** Discipline the sick lose (never below 1). */
  sickDiscipline: 1,
  /** Extra dice a plague doctor gets in the stealth checks against a mimic that's sick. */
  doctorSniff: 2,
} as const;

/** Whether someone can still catch the plague: anyone well and still in the hunt, except the doctors, the undead and constructs. */
export function canCatchPlague(member: PartyMember): boolean {
  return stillInHunt(member) && member.sick === undefined && !member.plagueDoctor && member.type !== "Undead" && member.type !== "Construct";
}

/** Someone falls sick: a few turns to live, and 1 less Discipline. */
export function fallSick(member: PartyMember, random: () => number = Math.random): PartyMember {
  const [min, max] = PLAGUE.turnsToLive;
  return {
    ...member,
    sick: min + Math.floor(random() * (max - min + 1)),
    discipline: Math.max(1, member.discipline - PLAGUE.sickDiscipline),
  };
}

/** The plague when the hunt begins: PLAGUE.sickShare of those who can catch it already have it (rounded up). */
export function infectParty(party: readonly PartyMember[], random: () => number = Math.random): PartyMember[] {
  const can = party.filter(canCatchPlague);
  const count = Math.ceil(can.length * PLAGUE.sickShare);
  const sick = new Set(shuffle(can, random).slice(0, count).map(a => a.id));
  return party.map(a => (sick.has(a.id) ? fallSick(a, random) : a));
}

/** A plague doctor, come to the plague: in a room away from the mimic's, if there is one. */
export function plagueDoctorArrives(location: HuntLocation, mimicRoom: RoomName, random: () => number = Math.random): PartyMember | null {
  const doctor = ADVENTURER_TEMPLATES.find(t => t.plagueDoctor);
  if (!doctor) return null;
  const rooms = location.rooms.filter(r => r !== mimicRoom);
  const pool = rooms.length > 0 ? rooms : location.rooms;
  return asMember(doctor, "plague_doctor", pool[Math.floor(random() * pool.length)]);
}

/** The bodies of the plague dead that nobody has burned yet. */
export function unburnedPlagueDead(party: readonly PartyMember[]): PartyMember[] {
  return party.filter(a => a.diedOfPlague && !a.cremated);
}
