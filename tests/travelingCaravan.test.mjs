// The Traveling Caravan: a rare location that follows a caravan along its road. Its wagons are
// there all hunt; each stop's side rooms open around them and close when it moves on. Be aboard
// when it leaves, or be left behind; ride it all the way for Along for the Ride.
export default async function ({ gameData: m, ok }) {
  const loc = m.LOCATIONS.find((l) => l.id === 'traveling_caravan');
  const caravan = loc.caravan;
  const WAGONS = ['Lead Wagon', 'Supply Wagon', 'Handcart'];
  const CREW = ['Caravan Master', 'Teamster', 'Caravan Guard', 'Peddler'];
  const ref = (formId) => ({ formId, name: formId, tier: m.ALL_FORMS.find((f) => f.id === formId).tier, learned: true });
  const mimic = (over = {}) => ({
    id: 'mimic', name: 'Testy', startingType: 'Minor', tier: 'Minor', mass: 3, branchTier: null, timeTearCounter: 0, caravanArrived: false,
    plausibility: 3, adhesion: 3, patience: 3, baseAllure: 3, digestiveCapacity: 8, assimilationPoints: 0, forms: [ref('minor_jewelry_box')], activeFormIndex: 0,
    currentAppearance: {}, learnedMaterials: [], learnedTraits: [], rareLocation: null, burnedLocations: [], burnedForms: [],
    adventurersMet: [], adventurersEaten: [], formsUsed: [], formHuntCounts: {}, locationHuntCounts: {}, huntsSurvived: 0, huntsFailed: 0, closestCall: 0,
    conversions: 0, mimicsConsumed: 0, partyMembersEaten: 0, biggestMeal: null, giantsConsumedWhole: [], titanicFeastReached: false, downWithTheShipReached: false, lifetimeApEarned: 0,
    ...over,
  });
  const still = { random: () => m.STAY_CHANCE / 2, now: new Date('2026-11-20T12:00:00Z') };
  const said = (r, text) => r.log.some((l) => l.message.includes(text));
  const member = (name, room, id = name) => ({
    ...m.ADVENTURER_TEMPLATES.find((t) => t.name === name), id, suspicion: 0, isAlive: true, isConsumed: false, isAttracted: false, location: room,
  });

  // ---------- the place ----------
  ok(loc.rare && loc.minTier === 'Minor' && loc.maxTier === 'Apex' && loc.exclusiveRoster, 'a rare location for every tier, Minor to Apex, with its own roster');
  ok(caravan.wagons.join() === WAGONS.join() && caravan.members.join() === CREW.join() && caravan.maxPeople === 10,
    'three wagons, four of its own people, and never more than 10 in the hunt');
  ok(caravan.stops.map((s) => s.name).join() === 'Hollowbrook,the Camp Grounds,Millford,Greywater Ferry' && caravan.destination.name === 'Lonmouth',
    'four stops to explore, then Lonmouth');
  const roster = m.ADVENTURER_TEMPLATES.filter((t) => t.locations?.includes('traveling_caravan'));
  ok(roster.length === 20 && roster.every((t) => !t.minTier && !t.minMass && !t.wholeMealMass), 'twenty of its own, all small enough for a Minor mimic');
  ok(caravan.stops.every((s) => s.locals.every((l) => roster.some((t) => t.name === l.name && !!t.stationary === !!l.room && (!l.room || s.rooms.includes(l.room))))),
    "every stop's locals are on the roster, and the ones who stay put are stationary, in one of that stop's rooms");
  ok(caravan.stops.every((s) => s.locals.some((l) => l.room)), 'every stop has someone who stays put (you have to leave the wagons to reach them)');

  // ---------- the timetable ----------
  const table = m.caravanTimetable(caravan);
  ok(table.stops.map((s) => `${s.arrive}-${s.depart}`).join() === '0-8,13-19,24-30,35-41' && table.destination === 46,
    '8 turns at Hollowbrook, 5 on the road, 6 at each later stop; Lonmouth on turn 46');
  const at = (turn) => m.caravanStatus(caravan, turn);
  ok(at(0).kind === 'stopped' && at(0).leavesIn === 8 && at(7).leavesIn === 1, 'at Hollowbrook: it leaves in 8 turns, then 1');
  ok(at(8).kind === 'traveling' && at(8).to === 'the Camp Grounds' && at(8).arrivesIn === 5, 'then on the road to the Camp Grounds, 5 turns away');
  ok(at(41).kind === 'traveling' && at(41).final && at(41).to === 'Lonmouth' && at(45).arrivesIn === 1, 'and after the last stop, the road to Lonmouth');

  // ---------- the start ----------
  ok([...m.openRooms(loc)].sort().join() === [...WAGONS, ...caravan.stops[0].rooms].sort().join(), 'start in a wagon or anywhere in Hollowbrook');
  for (let seed = 0; seed < 20; seed++) {
    let i = seed;
    const random = () => ((i = (i * 9301 + 49297) % 233280) / 233280);
    const start = m.beginHunt(mimic(), loc, 'Well Square', { ...still, random });
    const { hunt } = start;
    const side = hunt.caravanRooms;
    const crew = hunt.party.filter((a) => CREW.includes(a.name));
    const locals = hunt.party.filter((a) => !CREW.includes(a.name));
    const fine = side.includes('Well Square') && side.length >= 2 && side.length <= 4 && side.every((r) => caravan.stops[0].rooms.includes(r))
      && [...hunt.location.rooms].sort().join() === [...WAGONS, ...side].sort().join()
      && crew.length === 4 && locals.length >= 2 && locals.length <= 3 && hunt.party.every((a) => hunt.location.rooms.includes(a.location))
      && locals.every((a) => !a.stationary || caravan.stops[0].locals.find((l) => l.name === a.name).room === a.location)
      && hunt.creatures.every((c) => hunt.location.rooms.includes(c.location))
      && hunt.rivals.length === 0 && !hunt.bounty;
    if (!fine) { ok(false, `hunt start ${seed}: ${side.join('/')} · ${hunt.party.map((a) => `${a.name}@${a.location}`).join(', ')}`); break; }
    if (seed === 19) ok(true, 'the hunt starts with 2–4 of Hollowbrook\'s rooms (always the one you chose), its four, 2–3 locals in open rooms (the stay-puts in their own), no rivals and no bounty');
  }
  const start = m.beginHunt(mimic(), loc, 'Supply Wagon', still);
  ok(said(start, 'The caravan is loading up in Hollowbrook, bound for Lonmouth. It leaves in 8 turns'), 'told when it leaves, and to be aboard');

  // A quiet hunt at Hollowbrook, with every side room open
  const hollow = (over = {}) => ({
    ...start.hunt, location: m.caravanView(loc, caravan.stops[0].rooms), caravanRooms: [...caravan.stops[0].rooms], creatures: [], party: [], rivals: [], ...over,
  });

  // ---------- leaving ----------
  const warned = m.wait(hollow({ turn: 6, mimicRoom: 'Stable Yard' }), mimic(), still);
  ok(said(warned, "leaves Hollowbrook after your next move, and you're not aboard a wagon!"), 'a warning the turn before it leaves (louder when you\'re not aboard)');
  const left = m.wait(hollow({ turn: 7, mimicRoom: 'Stable Yard', party: [member('Teamster', 'Lead Wagon')] }), mimic(), still);
  ok(left.hunt.caravanEnd === 'leftBehind' && said(left, 'You were left behind.') && m.huntCleared(left.hunt) && left.character.huntsSurvived === 1,
    'not on a wagon when it leaves: "You were left behind." The hunt is over, survived');

  const party = [
    member('Caravan Master', 'Stable Yard'), member('Teamster', 'Lead Wagon'), member('Caravan Guard', 'Trading Post'), member('Peddler', 'Loading Yard'),
    member('Stablehand', 'Handcart'), member('Well-Keeper', 'Well Square'), member('Tearful Sweetheart', 'Loading Yard'),
  ];
  const gone = m.wait(hollow({ turn: 7, mimicRoom: 'Supply Wagon', party, creatures: [
    { ...loc.locationCreatures.find((c) => c.id === 'barn_cat'), uid: 'cat', isConsumed: false, location: 'Stable Yard' },
    { ...loc.locationCreatures.find((c) => c.id === 'pack_mule'), uid: 'mule', isConsumed: false, location: 'Handcart' },
  ] }), mimic(), still);
  const where = Object.fromEntries(gone.hunt.party.map((a) => [a.name, m.stillInHunt(a) ? a.location : 'gone']));
  ok([...gone.hunt.location.rooms].sort().join() === [...WAGONS].sort().join() && gone.hunt.caravanRooms.length === 0, 'aboard when it leaves: the side rooms are gone, and you ride on');
  ok(where['Caravan Master'] === 'Lead Wagon' && where['Caravan Guard'] === 'Handcart' && where['Peddler'] === 'Supply Wagon' && where['Teamster'] === 'Lead Wagon',
    "the caravan's own climb aboard at the nearest wagon");
  ok(where['Stablehand'] === 'Handcart' && where['Well-Keeper'] === 'gone' && where['Tearful Sweetheart'] === 'gone',
    'anyone else already on a wagon rides along; the rest stay behind');
  ok(gone.hunt.creatures.map((c) => c.uid).join() === 'mule' && !gone.hunt.caravanEnd, "the side rooms' creatures stay behind too; the hunt goes on");

  // ---------- the next stop ----------
  const road = { ...gone.hunt, party: gone.hunt.party.filter(m.stillInHunt) };
  const camp = m.wait({ ...road, turn: 12 }, mimic(), still);
  const campRooms = camp.hunt.caravanRooms;
  const fresh = camp.hunt.party.filter((a) => !road.party.some((b) => b.id === a.id));
  ok(campRooms.length >= 2 && campRooms.length <= 4 && campRooms.every((r) => caravan.stops[1].rooms.includes(r)) && said(camp, 'The caravan pulls off the road at the Camp Grounds'),
    'five turns on the road, then the Camp Grounds: 2–4 of its rooms open around the wagons');
  ok(fresh.length >= 2 && fresh.length <= 3 && fresh.every((a) => caravan.stops[1].locals.some((l) => l.name === a.name) && campRooms.includes(a.location)),
    '…with 2–3 of its locals in them');
  ok(fresh.every((a) => camp.character.adventurersMet.includes(a.name)), '…and the Codex has met them');
  const crowd = Array.from({ length: 9 }, (_, i) => member('Hitchhiker', 'Handcart', `h${i}`));
  const full = m.wait({ ...road, turn: 12, party: [member('Teamster', 'Lead Wagon'), ...crowd] }, mimic(), still);
  ok(full.hunt.party.length === 10, 'nobody new turns up once there are 10 in the hunt');

  // ---------- the end of the road ----------
  const last = { ...road, turn: 45, caravanRooms: [], location: m.caravanView(loc, []) };
  const there = m.wait(last, mimic(), still);
  ok(there.hunt.caravanEnd === 'arrived' && there.character.caravanArrived && m.huntCleared(there.hunt) && said(there, 'Along for the Ride!'),
    'aboard all the way to Lonmouth: Along for the Ride, and the hunt is over');
  ok(m.ACHIEVEMENTS.find((a) => a.id === 'alongForTheRide').isEarned(there.character), '…the achievement is earned');

  // ---------- eating the caravan ----------
  const crewOnly = { ...road, party: road.party.map((a) => CREW.includes(a.name) && a.name !== 'Peddler' ? { ...a, isAlive: false, isConsumed: true } : a) };
  const notYet = m.wait({ ...crewOnly, turn: 9 }, mimic(), still);
  ok(!notYet.hunt.caravanEnd, 'while any of its own are left, the caravan goes on');
  const eaten = m.wait({ ...crewOnly, turn: 9, party: crewOnly.party.map((a) => a.name === 'Peddler' ? { ...a, isAlive: false, isConsumed: true } : a) }, mimic(), still);
  ok(eaten.hunt.caravanEnd === 'devoured' && m.huntCleared(eaten.hunt) && said(eaten, 'I wonder where they were going? We\'ll never find out now...') && !eaten.character.caravanArrived,
    'all four of its own eaten: the hunt is over (a success, without the achievement): "I wonder where they were going?"');

  // ---------- the whole road ----------
  // Waiting in the Supply Wagon from Hollowbrook to Lonmouth (nobody notices, nobody is eaten)
  let ride = m.beginHunt(mimic(), loc, 'Supply Wagon', still);
  let most = ride.hunt.party.filter(m.stillInHunt).length;
  const stopsSeen = [];
  while (!ride.hunt.caravanEnd && ride.hunt.turn < 60) {
    ride = m.wait({ ...ride.hunt, suspicion: 0 }, ride.character, still);
    most = Math.max(most, ride.hunt.party.filter(m.stillInHunt).length);
    const status = m.caravanStatus(caravan, ride.hunt.turn);
    if (status.kind === 'stopped' && !stopsSeen.includes(status.stop.name)) stopsSeen.push(status.stop.name);
  }
  ok(ride.hunt.caravanEnd === 'arrived' && ride.hunt.turn === 46 && stopsSeen.join() === 'Hollowbrook,the Camp Grounds,Millford,Greywater Ferry',
    `the whole road, every stop, to Lonmouth on turn 46 (${ride.hunt.turn}: ${stopsSeen.join(', ')})`);
  ok(most <= caravan.maxPeople, `never more than 10 in the hunt along the way (at most ${most})`);

  // ---------- its own clock ----------
  const bored = m.wait(hollow({ turn: 2, actionCount: m.ACTION_LIMIT - 1, party: [member('Teamster', 'Lead Wagon')] }), mimic(), still);
  ok(!bored.hunt.ending, 'nobody gets bored and leaves: the caravan keeps its own schedule');
}
