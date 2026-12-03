// The plague: an event, not a place. Now and then it breaks out at 3 of a mimic's ordinary hunting
// grounds for 2 hunts (marked on their cards). There, some of the party are sick, a plague doctor
// has come, the sick die of it (nothing to eat), it spreads, the doctors burn the bodies, and
// eating someone sick may make the mimic sick too.
export default async function ({ gameData: m, ok }) {
  const manor = m.LOCATIONS.find((l) => l.id === 'manor');
  const ref = (formId) => ({ formId, name: formId, tier: m.ALL_FORMS.find((f) => f.id === formId).tier, learned: true });
  const mimic = (over = {}) => ({
    id: 'mimic', name: 'Testy', startingType: 'Minor', tier: 'Standard', mass: 10, branchTier: null, timeTearCounter: 0,
    plausibility: 4, adhesion: 5, patience: 4, baseAllure: 4, digestiveCapacity: 8, assimilationPoints: 0, forms: [ref('standard_wardrobe')], activeFormIndex: 0,
    currentAppearance: { primaryMaterials: ['Oak'] }, learnedMaterials: [], learnedTraits: [], rareLocation: null, burnedLocations: [], burnedForms: [],
    adventurersMet: [], adventurersEaten: [], formsUsed: [], formHuntCounts: {}, locationHuntCounts: {}, huntsSurvived: 0, huntsFailed: 0, closestCall: 0,
    conversions: 0, mimicsConsumed: 0, partyMembersEaten: 0, biggestMeal: null, giantsConsumedWhole: [], titanicFeastReached: false, downWithTheShipReached: false, lifetimeApEarned: 0,
    plague: null, plagueVictimsEaten: 0,
    ...over,
  });
  const at = (r) => ({ random: () => r, now: new Date('2026-12-01T12:00:00Z') });
  const seq = (...xs) => { let i = 0; return () => xs[Math.min(i++, xs.length - 1)]; };
  const plagued = { locations: ['manor', 'ruined_city', 'lonmouth'], huntsLeft: 2 };

  // ---------- where, and when ----------
  ok(m.advancePlague(null, 'Lesser', 6, () => 0).state === null && m.advancePlague(null, 'Standard', 10, () => 0.5).state === null,
    'no plague below Standard, and only now and then');
  const broke = m.advancePlague(null, 'Standard', 10, () => 0);
  ok(broke.broke && broke.state.locations.length === 3 && broke.state.huntsLeft === 2 && new Set(broke.state.locations).size === 3,
    'when it breaks out: always 3 places, for 2 hunts');
  for (let i = 0; i < 30; i++) {
    const s = m.advancePlague(null, 'Apex', 40, seq(0, i / 30, (i * 7 % 30) / 30, (i * 13 % 30) / 30, 0.5)).state;
    ok(s.locations.every((id) => { const l = m.LOCATIONS.find((x) => x.id === id); return !l.rare && !l.holiday && !l.branch && !l.carriedFrom && m.meetsLocationRequirements(l, 'Apex', 40); }),
      'only ordinary hunting grounds the mimic can go to: never rare, seasonal or branch');
    if (i > 5) break;
  }
  ok(m.plagueCandidates('Standard', 10).length >= 5, 'there are always more than 3 to choose from, so some places stay clean');
  const next = m.advancePlague(plagued, 'Standard', 10, () => 0);
  ok(next.state?.huntsLeft === 1 && !next.broke && m.advancePlague(next.state, 'Standard', 10, () => 0).state === null,
    'it lasts 2 hunts, wherever the mimic hunts, and no new one breaks out while it lasts');
  ok(m.isPlagued(plagued, 'manor') && !m.isPlagued(plagued, 'old_academy') && !m.isPlagued(null, 'manor'), 'isPlagued');

  // ---------- the hunt ----------
  const room = manor.rooms[0];
  const begin = (over = {}, opts = at(0.3)) => m.beginHunt(mimic({ plague: plagued, ...over }), manor, room, opts);
  const start = begin();
  const party = start.hunt.party;
  const doctors = party.filter((a) => a.plagueDoctor);
  const catchable = party.filter((a) => !a.plagueDoctor && a.type !== 'Undead' && a.type !== 'Construct');
  const sick = party.filter((a) => a.sick !== undefined);
  ok(start.hunt.plague && doctors.length === 1 && doctors[0].location !== room, 'a plague hunt: a plague doctor has come (not in the mimic\'s room)');
  ok(sick.length === Math.ceil(catchable.length * m.PLAGUE.sickShare) && sick.every((a) => a.sick >= 8 && a.sick <= 14), `40% of those who can catch it are sick, rounded up (${sick.length} of ${catchable.length})`);
  ok(sick.every((a) => a.discipline === Math.max(1, m.ADVENTURER_TEMPLATES.find((t) => t.name === a.name).discipline - 1)), 'the sick have 1 less Discipline');
  ok(!doctors[0].sick && start.changes.plague?.huntsLeft === 1, "the doctor isn't sick, and the plague counts down a hunt");
  ok(start.log.some((l) => l.message.includes('The plague is here')), 'the hunt says so at the start');
  ok(!begin({}, at(0.3)).hunt.bounty && !begin({ mass: 40, tier: 'Apex' }, at(0)).hunt.bounty, 'never a bounty hunt');
  const greater = { tier: 'Greater', mass: 15 };
  ok(begin(greater, at(0)).hunt.rivals.length === 0 && m.beginHunt(mimic(greater), manor, room, at(0)).hunt.rivals.length > 0, 'never a lone rival mimic either (one would have come without the plague)');
  const capped = { plausibility: 6, adhesion: 6, patience: 6 };
  ok(begin(capped, at(0)).hunt.sickness === null && m.beginHunt(mimic(capped), manor, room, at(0)).hunt.sickness !== null,
    'no ordinary sickness at a plague (only the plague\'s own, by eating the sick)');
  ok(!m.beginHunt(mimic(), manor, room, at(0.3)).hunt.plague && !m.beginHunt(mimic(), manor, room, at(0.3)).hunt.party.some((a) => a.plagueDoctor || a.sick !== undefined),
    'elsewhere: no plague, no doctor, nobody sick');
  ok(m.ADVENTURER_TEMPLATES.filter((t) => t.plagueDoctor).every((t) => !m.isTemplateEligible(t, manor, 'Apex', 40)), 'plague doctors never come in the ordinary draw');
  const doctorTemplate = m.ADVENTURER_TEMPLATES.find((t) => t.plagueDoctor);
  ok(doctorTemplate.alluringQualities.traits.every((t) => !m.TRAITS.scent.includes(t)), 'no scent reaches a plague doctor through the mask');
  const broken = begin({ plague: null }, at(0));
  ok(broken.log.some((l) => l.message.includes('Word comes of a plague')) && broken.changes.plague?.locations.length === 3, 'a new plague is announced, with where');

  // ---------- each turn ----------
  const others = manor.rooms.filter((r) => r !== room);
  const person = (name, over = {}) => ({ ...m.ADVENTURER_TEMPLATES.find((t) => t.name === name), id: name, suspicion: 0, isAlive: true, isConsumed: false, isAttracted: false, location: others[0], ...over });
  const huntWith = (members) => ({ ...start.hunt, party: members, creatures: [], rivals: [], turn: 3, suspicion: 0 });
  const dying = huntWith([person('Naive Bard', { sick: 1 }), person('Greedy Rogue', { location: others[others.length - 1] })]);
  const after = m.wait(dying, mimic(), at(0.99)).hunt;
  const bard = after.party.find((a) => a.id === 'Naive Bard');
  ok(bard.diedOfPlague && !m.stillInHunt(bard) && !m.uneatenRemains(after.party).length, 'the sick die of it: out of the hunt, and nothing to eat');
  ok(m.huntCleared({ ...after, party: after.party.map((a) => (a.id === 'Greedy Rogue' ? { ...a, isConsumed: true, isAlive: false } : a)) }),
    'the dead don\'t hold up a cleared hunt (like the tar and the eruption)');
  ok(m.canCatchPlague(person('Greedy Rogue')) && !m.canCatchPlague(person('Plague Doctor')) && !m.canCatchPlague(person('Naive Bard', { sick: 3 })), 'the doctors never catch it');
  const spreadHunt = huntWith([person('Naive Bard', { sick: 9, location: others[0] }), person('Greedy Rogue', { location: others[0] })]);
  const spreadRun = new m.Turn({ ...spreadHunt }, mimic(), { random: () => 0 });
  spreadRun.endTurn();
  ok(spreadRun.hunt.party.find((a) => a.id === 'Greedy Rogue').sick !== undefined, 'sharing a room with the sick, the well catch it');

  // The doctor walks to the body and burns it
  const far = manor.rooms.find((r) => m.getRoomDistance(manor, r, others[0]) >= 2) ?? others[others.length - 1];
  let h = huntWith([person('Naive Bard', { sick: 0, diedOfPlague: true, isAlive: false, location: others[0] }), person('Plague Doctor', { location: far })]);
  let steps = 0;
  while (!h.party.find((a) => a.id === 'Naive Bard').cremated && steps < 10) {
    const t = new m.Turn({ ...h }, mimic(), { random: () => 0.99 });
    t.endTurn(); h = t.hunt; steps++;
  }
  ok(h.party.find((a) => a.id === 'Naive Bard').cremated && h.party.find((a) => a.id === 'Plague Doctor').location === others[0] && steps === Math.max(1, m.getRoomDistance(manor, far, others[0])),
    `the doctor walks to the body, a room a turn, and burns it (${steps} turns)`);
  ok(m.isStationary({ toPyre: others[0] }) && !m.isStationary({}), "on the way to a body, a doctor doesn't wander");

  // ---------- catching it ----------
  const turn = (sickness = null, r = 0) => new m.Turn({ ...huntWith([]), sickness }, mimic({ plagueVictimsEaten: 4 }), { random: () => r });
  const t1 = turn(null, 0);
  const counted = t1.catchPlague({ name: 'Naive Bard', sick: 3 });
  ok(counted.plagueVictimsEaten === 5 && m.PLAGUE_SICKNESSES.some((s) => s.id === t1.hunt.sickness?.id), 'eating someone sick: counted, and maybe caught');
  ok(m.PLAGUE_SICKNESSES.every((s) => { const n = Object.values(s.penalties).reduce((a, b) => a + b, 0); return n >= 1 && n <= 2; }), 'plague sicknesses are mild: 1 point, now and then 2');
  const t2 = turn(m.SICKNESSES[0], 0);
  t2.catchPlague({ name: 'Naive Bard', sick: 3 });
  ok(t2.hunt.sickness.id === m.SICKNESSES[0].id, "already sick, it doesn't catch a second one on top");
  const t3 = turn(null, 0.99);
  ok(t3.catchPlague({ name: 'Naive Bard', sick: 3 }).plagueVictimsEaten === 5 && !t3.hunt.sickness, 'and sometimes, not caught at all');
  ok(Object.keys(turn(null, 0).catchPlague({ name: 'Greedy Rogue' })).length === 0, 'someone well: nothing');

  // A real Strike on someone sick
  let ate = null;
  for (let i = 0; i < 40 && !ate; i++) {
    let n = i * 7919 + 13; const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
    const r = m.strike(huntWith([person('Naive Bard', { sick: 6, location: room, isAttracted: true })]), mimic({ plagueVictimsEaten: 2 }), { ...at(0.5), random });
    if (r.hunt.party[0].isConsumed) ate = r;
  }
  ok(ate && ate.changes.plagueVictimsEaten === 3, 'a Strike that eats someone sick counts toward Ring Around the Rosy');

  // A plague doctor is better at spotting a sick mimic
  const form = m.ALL_FORMS.find((f) => f.id === 'standard_wardrobe');
  const doc = { ...person('Plague Doctor'), discipline: 1, suspicion: 0 };
  const ctx = (doctorSniff) => ({ location: manor, mimicRoom: room, form, mimic: { tier: 'Standard', currentAppearance: {} }, plausibility: 1, patience: 1, doctorSniff });
  const seen = (sniff) => m.resolveStealth([doc], ctx(sniff), () => 0.99).checks[0].result.success;
  ok(seen(0) && !seen(m.PLAGUE.doctorSniff), 'against a sick mimic, a plague doctor gets extra dice in the stealth check');

  // ---------- the report and the achievement ----------
  const report = m.buildHuntReport({ ending: 'discovered', seed: 3, locationName: manor.name, lastRoom: room, formName: 'Wardrobe', tier: 'Standard', mimicName: 'Testy', bounty: false, peakSuspicion: 10, biggestMeal: null,
    party: [{ name: 'Naive Bard', isConsumed: false, diedOfPlague: true }, { name: 'Greedy Rogue', isConsumed: false }], mimicsDevoured: 0, sank: false });
  ok(JSON.stringify(report).includes('taken by the plague'), 'the report counts the plague dead among the lost');
  const plagueReport = (ending, party, over = {}) => m.buildHuntReport({ ending, seed: 5, locationName: manor.name, locationId: manor.id, lastRoom: room, formName: 'Wardrobe', tier: 'Standard', mimicName: 'Testy',
    bounty: false, peakSuspicion: 7, biggestMeal: { name: 'Greedy Rogue', ap: 4 }, party, mimicsDevoured: 0, sank: false, plague: true, ...over });
  const dead = (name) => ({ name, isConsumed: false, diedOfPlague: true });
  const eaten = (name) => ({ name, isConsumed: true });
  const found = plagueReport('discovered', [dead('Naive Bard'), eaten('Greedy Rogue'), { name: 'Plague Doctor', isConsumed: false }]);
  ok(found.heading === 'By Order of the Board of Health' && found.stamp === 'Quarantine' && found.seal === '✚' &&
    found.fields.find((f) => f.label === 'Taken by the plague').value === 'One' && found.fields.find((f) => f.label === 'Taken by something else').value === 'One',
    'found out at a plague: the Board of Health shuts the place up, the plague\'s dead apart from the mimic\'s');
  const bill = plagueReport('cleared', [dead('Naive Bard'), eaten('Greedy Rogue'), eaten('Plague Doctor')]);
  ok(bill.kind === 'missing' && bill.heading === 'A Bill of Mortality' && bill.stamp === 'Lord have mercy' && bill.title === 'The Dead at the Abandoned Manor' && bill.fields.find((f) => f.label === 'Of the plague').value.includes('Naive Bard') &&
    !bill.fields.find((f) => f.label === 'Of causes unknown').value.includes('Plague Doctor') && bill.fields.some((f) => f.label === 'Of the doctors'),
    'nobody left: the Bill of Mortality');
  const rhyme = plagueReport('cleared', [dead('Naive Bard'), eaten('Greedy Rogue'), { name: 'Halfling Treasure Hunter', isConsumed: false, fled: true }]);
  ok(rhyme.kind === 'verse' && rhyme.title === 'Ring Around the Rosy' && rhyme.body[0].includes('Ring around the wardrobe'), 'someone got away: the children\'s rhyme');
  const well = plagueReport('abandoned', [dead('Naive Bard'), { name: 'Greedy Rogue', isConsumed: false }]);
  ok(well.kind === 'gossip' && well.title === 'Back from the Plague House', 'given up: talk at the well');
  ok([found, bill, rhyme, well].every((r) => !JSON.stringify(r).includes('undefined')), 'no gaps in any of them');
  ok(plagueReport('discovered', [eaten('Greedy Rogue')], { plague: false }).heading !== 'By Order of the Board of Health', 'without the plague, the Guild tells it as usual');
  const ring = m.ACHIEVEMENTS.find((a) => a.id === 'ringAroundTheRosy');
  ok(ring.name === 'Ring Around the Rosy' && !ring.hidden && ring.isEarned(mimic({ plagueVictimsEaten: m.PLAGUE_VICTIMS })) && !ring.isEarned(mimic({ plagueVictimsEaten: m.PLAGUE_VICTIMS - 1 })),
    `Ring Around the Rosy: ${m.PLAGUE_VICTIMS} of the sick eaten, in all`);
}
