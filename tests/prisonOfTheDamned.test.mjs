// The Prison of the Damned: a rare location opened only by a lead (being found out at the Border
// Guardhouse). Locked cells, a key on each guard, the guards' rounds and the prisoner transfers.
export default async function ({ gameData: m, ok }) {
  const prison = m.LOCATIONS.find((l) => l.id === 'prison_of_the_damned');
  const guardhouse = m.LOCATIONS.find((l) => l.id === 'border_guardhouse');
  const ref = (formId) => ({ formId, name: formId, tier: m.ALL_FORMS.find((f) => f.id === formId).tier, learned: true });
  const mimic = (over = {}) => ({
    id: 'mimic', name: 'Testy', startingType: 'Minor', tier: 'Apex', mass: 40, branchTier: null, timeTearCounter: 0,
    plausibility: 3, adhesion: 6, patience: 3, baseAllure: 3, digestiveCapacity: 8, assimilationPoints: 0, forms: [ref('apex_watchtower')], activeFormIndex: 0,
    currentAppearance: {}, learnedMaterials: [], learnedTraits: [], rareLocation: null, burnedLocations: [], burnedForms: [],
    adventurersMet: [], adventurersEaten: [], formsUsed: [], formHuntCounts: {}, locationHuntCounts: {}, huntsSurvived: 0, huntsFailed: 0, closestCall: 0,
    conversions: 0, mimicsConsumed: 0, partyMembersEaten: 0, biggestMeal: null, giantsConsumedWhole: [], titanicFeastReached: false, downWithTheShipReached: false, lifetimeApEarned: 0,
    ...over,
  });
  const still = { random: () => m.STAY_CHANCE / 2, now: new Date('2026-12-01T12:00:00Z') };
  const CELLS = ['Beast Pit', 'Condemned Cell', "Debtors' Cell", 'Oubliette'];
  const GUARDS = ['Beastkeeper', 'Jailer', 'Prison Warden', 'Turnkey'];

  // ---------- the place, and how it opens ----------
  ok(prison && prison.rare && prison.minTier === 'Grand' && prison.maxTier === 'Apex' && prison.exclusiveRoster, 'the Prison of the Damned: a rare Grand–Apex location with its own roster');
  ok(guardhouse.minTier === 'Grand' && !guardhouse.minMass && m.ADVENTURER_TEMPLATES.filter((t) => t.locations?.includes('prison_of_the_damned') && t.stationary).every((t) => m.isTemplateEligible(t, prison, 'Grand', 17)),
    'a Grand mimic can reach the guardhouse, follow the lead, and meet every prisoner');
  ok(prison.lead?.from === 'border_guardhouse' && prison.lead.codex.includes('Border Guardhouse'), 'opened by a lead from the Border Guardhouse, which the Codex explains once visited');
  ok(Array.from({ length: 200 }, (_, i) => m.advanceRareLocation(null, 'manor', 'Apex', 40, (() => { let n = 0; return () => (n++ === 0 ? 0 : i / 200); })()).opened?.id)
    .every((id) => id !== 'prison_of_the_damned'), 'never opened by the random draw');
  ok(!m.isLocationAvailable(prison, 'Apex', 40, null) && m.isLocationAvailable(prison, 'Apex', 40, { id: 'prison_of_the_damned', huntsLeft: 2 }), 'on the hunting grounds only while the lead holds it open');
  ok(m.locationKnowledge(prison, [mimic()]) === 'unknown' && m.locationKnowledge(prison, [mimic({ locationHuntCounts: { prison_of_the_damned: 1 } })]) === 'visited',
    'in the Codex only once visited, like any rare location');

  // ---------- the lead ----------
  const atGate = m.beginHunt(mimic(), guardhouse, 'Gate Arch', still);
  const foundOut = (character) => { const t = new m.Turn(atGate.hunt, character, still); t.raise(10); return t.finish(); };
  const lost = foundOut(mimic({ rareLocation: { id: 'hollow_reliquary', huntsLeft: 1 } }));
  ok(lost.hunt.ending === 'discovered' && lost.changes.huntsFailed === 1, 'being found out at the guardhouse is still a loss…');
  ok(lost.changes.rareLocation?.id === 'prison_of_the_damned' && lost.changes.rareLocation.huntsLeft === m.RARE_LOCATION_HUNTS, '…and opens the prison for the next 2 hunts');
  ok(lost.log.some((l) => l.message.includes('cell in the Prison of the Damned with your name on it')) && lost.log.some((l) => l.message.includes('The Hollow Reliquary slips out of reach')),
    'it says so, and replaces the rare location that was open');
  const again = foundOut(mimic({ rareLocation: { id: 'prison_of_the_damned', huntsLeft: 1 } }));
  ok(again.changes.rareLocation?.huntsLeft === 2 && !again.log.some((l) => l.message.includes('slips out of reach')), 'found again, the lead opens it again (the full 2 hunts)');
  const elsewhere = m.beginHunt(mimic(), m.LOCATIONS.find((l) => l.id === 'ruined_city'), 'City Gate', still);
  const t2 = new m.Turn(elsewhere.hunt, mimic(), still); t2.raise(10);
  ok(t2.finish().changes.rareLocation === undefined, 'found out anywhere else, no lead');
  const after = m.advanceRareLocation(lost.changes.rareLocation, 'manor', 'Apex', 40, () => 0);
  ok(after.state?.huntsLeft === 1 && m.advanceRareLocation(after.state, 'manor', 'Apex', 40, () => 0).state === null, 'it lasts 2 hunts elsewhere, like any rare location');

  // ---------- who's there ----------
  const roster = m.ADVENTURER_TEMPLATES.filter((t) => t.locations?.includes('prison_of_the_damned'));
  const guards = roster.filter((t) => t.patrols).map((t) => t.name).sort();
  const prisoners = roster.filter((t) => t.stationary);
  ok(guards.join() === GUARDS.join() && prison.alwaysIncludes.slice().sort().join() === GUARDS.join(), 'four guards, all in every party');
  ok(prisoners.length === 9 && roster.length === 13 && roster.every((t) => m.isTemplateEligible(t, prison, 'Apex', 40) && !m.isTemplateEligible(t, guardhouse, 'Apex', 40)),
    'nine prisoners to draw from; none of them found anywhere else');
  ok(m.PRISONERS.slice().sort().join() === prisoners.map((t) => t.name).sort().join(), 'Under Lock and Key asks for every one of them');
  // Only 3 or 4 locked up at a time, a different few each hunt, but over enough hunts, all of them
  const seen = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    let n = seed; const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
    const locked = m.beginHunt(mimic(), prison, 'Yard', { ...still, random }).hunt.party.filter((a) => a.stationary);
    ok(locked.length >= 3 && locked.length <= 4, 'three or four prisoners a hunt, one to a cell');
    locked.forEach((a) => seen.add(a.name));
    if (seen.size === prisoners.length && seed > 10) break;
  }
  ok(seen.size === prisoners.length, 'every prisoner turns up sooner or later');

  // ---------- Under Lock and Key ----------
  const lockAndKey = m.ACHIEVEMENTS.find((a) => a.id === 'underLockAndKey');
  ok(lockAndKey?.name === 'Under Lock and Key' && lockAndKey.bannerLocation === 'prison_of_the_damned' && lockAndKey.description.includes('9 prisoners'),
    'Under Lock and Key: an achievement for the prison');
  ok(lockAndKey.isEarned(mimic({ adventurersEaten: [...m.PRISONERS, 'Jailer'] })), 'earned once every prisoner has been eaten, over any number of hunts…');
  ok(!lockAndKey.isEarned(mimic({ adventurersEaten: [...m.PRISONERS.slice(1), ...GUARDS] })), '…not with one still missing, guards or no guards');

  // ---------- the reports ----------
  const reportOf = (ending, party, over = {}) => m.buildHuntReport({
    ending, seed: 7, locationName: prison.name, locationId: prison.id, lastRoom: 'Yard', formName: 'Watchtower', tier: 'Apex', mimicName: 'Testy',
    bounty: false, peakSuspicion: 3, biggestMeal: { name: 'Jailer', ap: 4 }, party, mimicsDevoured: 0, sank: false, ...over,
  });
  const guard = (name, over = {}) => ({ name, isConsumed: false, patrolStep: 0, ...over });
  const inmate = (name, over = {}) => ({ name, isConsumed: false, ...over });
  const found = reportOf('discovered', [guard('Jailer', { isConsumed: true }), guard('Turnkey'), inmate('Chained Ogre', { isConsumed: true }), inmate('Master Forger')]);
  ok(found.title && found.heading.includes("Warden's Ledger") && found.stamp === 'A cell awaits' && found.seal === '🔒',
    "found out: the Warden's ledger has a cell made ready");
  ok(found.fields.find((f) => f.label === 'Keys lost').value === "The Jailer's. Guard and key both gone" && found.fields.find((f) => f.label === 'Prisoners unaccounted for').value === 'the Chained Ogre',
    'it lists the keys lost (the guards eaten) apart from the prisoners eaten');
  const empty = reportOf('cleared', [guard('Jailer', { isConsumed: true }), guard('Prison Warden', { isConsumed: true }), inmate('Heretic Prophet', { isConsumed: true }), inmate('Bound Sorcerer', { isConsumed: true })]);
  ok(empty.kind === 'missing' && empty.title === 'Escaped from the Prison of the Damned' && empty.stamp === 'At large' &&
    empty.fields.find((f) => f.label === 'At large').value === 'the Heretic Prophet and the Bound Sorcerer' && empty.fields.find((f) => f.label === 'Also missing').value.includes('Presumed in league'),
    'nobody left: the Crown takes them all, guards included, to have escaped');
  const pipes = reportOf('cleared', [guard('Jailer', { isConsumed: true }), inmate('Manacled Troll', { fled: true }), inmate('Mad Poisoner', { isConsumed: true })]);
  ok(pipes.kind === 'verse' && pipes.title === 'The Keys Went Quiet' && pipes.body.some((b) => b.includes('The Jailer went by')) && pipes.body.some((b) => b.includes('the Mad Poisoner is gone') || b.includes('The Mad Poisoner is gone')),
    'someone left: the prisoners tap a song out on the pipes');
  const bored = reportOf('abandoned', [guard('Jailer'), inmate('Disgraced Knight')]);
  ok(bored.kind === 'gossip' && bored.postedAt.includes('Border Guardhouse'), 'given up: talk at the Border Guardhouse, where the lead came from');
  ok([found, empty, pipes, bored].every((r) => !JSON.stringify(r).includes('undefined')), 'no gaps in any of them');
  ok(Object.keys(prison.prison.keys).sort().join() === CELLS.join() && Object.values(prison.prison.keys).sort().join() === GUARDS.join(), 'one key to each cell, one on each guard');

  // ---------- the start ----------
  ok(m.openRooms(prison).every((r) => !CELLS.includes(r)) && m.openRooms(prison).length === 5, 'the hunt never starts in a cell');
  for (let seed = 0; seed < 20; seed++) {
    let n = seed; const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
    const start = m.beginHunt(mimic(), prison, 'Yard', { ...still, random });
    const party = start.hunt.party;
    const inCells = party.filter((a) => a.stationary);
    ok(party.length >= 7 && party.length <= 8 && inCells.every((a) => CELLS.includes(a.location)) && new Set(inCells.map((a) => a.location)).size === inCells.length,
      'each prisoner in a cell of its own');
    ok(party.filter((a) => a.patrols).every((a) => prison.prison.patrols.find((p) => p.name === a.name).route.includes(a.location)), 'each guard somewhere on its round');
    ok(CELLS.every((c) => m.getAdjacentRooms(start.hunt.location, c).length === 0) && !m.getAdjacentRooms(start.hunt.location, 'West Block').some((r) => CELLS.includes(r)),
      'every cell locked: no way in or out');
    if (seed > 0) break;
  }

  // ---------- the rounds ----------
  const start = m.beginHunt(mimic(), prison, 'Guardroom', still);
  let hunt = { ...start.hunt, creatures: [] };
  const visited = new Map();
  for (let i = 0; i < 30; i++) {
    hunt = m.wait({ ...hunt, mimicRoom: 'Guardroom', suspicion: 0 }, mimic(), still).hunt;
    hunt.party.filter((a) => a.patrols).forEach((a) => visited.set(a.name, new Set([...(visited.get(a.name) ?? []), a.location])));
  }
  ok(prison.prison.patrols.every((p) => [...visited.get(p.name)].every((r) => p.route.includes(r)) && p.route.every((r) => visited.get(p.name).has(r))),
    'the guards walk their rounds, over and over, and never go into a cell');
  ok(prison.prison.patrols.every((p) => p.every >= 2 && p.every <= 3), 'the guards move every other or every third turn, not every turn');
  const movers = (turn) => prison.prison.patrols.filter((p) => m.onTheMove(p, turn)).length;
  ok(Array.from({ length: 12 }, (_, t) => movers(t + 1)).every((n) => n < prison.prison.patrols.length), 'staggered: never all four on the move in the same turn');
  for (let seed = 0; seed < 30; seed++) {
    let n = seed; const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
    const guardsAt = m.beginHunt(mimic(), prison, 'Guardroom', { ...still, random }).hunt.party.filter((a) => a.patrols).map((a) => a.location);
    if (new Set(guardsAt).size !== guardsAt.length) { ok(false, `the guards start spread out (seed ${seed}: ${guardsAt.join(', ')})`); break; }
    if (seed === 29) ok(true, 'the guards start spread out, never two at the same stop');
  }
  // Waiting in the Yard: they don't all come through at once, and there's a way out more often than not
  let yard = { ...start.hunt, creatures: [] }, crowded = 0, stuck = 0;
  for (let i = 0; i < 24; i++) {
    yard = m.wait({ ...yard, mimicRoom: 'Yard', suspicion: 0 }, mimic(), still).hunt;
    const here = yard.party.filter((a) => a.patrols && a.location === 'Yard').length;
    if (here === 4) crowded++;
    if (m.relocateRooms(yard.location, yard.party, 'Yard').length === 0) stuck++;
  }
  ok(crowded === 0 && stuck < 12, `waiting in the Yard: never all four guards there, and usually somewhere to slip off to (stuck ${stuck} of 24 turns)`);
  // Lured in, a guard stays for the next move (it doesn't walk straight back out on its round)
  const only = (name, room) => start.hunt.party.map((a) => (a.name === name ? { ...a, location: room, patrolStep: 0 } : a.patrols ? { ...a, location: "Warden's Office" } : a));
  let drawn = null;
  for (const r of [0.01, 0.2, 0.5, 0.8, 0.99]) {
    for (let turn = 1; turn <= 6 && !drawn; turn++) {
      const res = m.lure({ ...start.hunt, party: only('Jailer', 'West Block'), mimicRoom: 'Yard', creatures: [], suspicion: 0, turn }, mimic(), { ...still, random: () => r });
      if (res.log.some((l) => /Jailer/.test(l.message) && /walks from the West Block to the Yard|comes|drawn/i.test(l.message)) || res.hunt.party.find((a) => a.name === 'Jailer').isAttracted) drawn = res;
    }
    if (drawn) break;
  }
  const jailer = drawn?.hunt.party.find((a) => a.name === 'Jailer');
  ok(jailer?.isAttracted && jailer.location === 'Yard', `a guard lured in is still there after the Lure, ready to be struck (${jailer?.location})`);
  if (drawn) {
    const due = [1, 2, 3, 4].find((t) => m.onTheMove(prison.prison.patrols.find((p) => p.name === 'Jailer'), drawn.hunt.turn + t - 1) && t > 0);
    let h = drawn.hunt;
    for (let i = 0; i < 4; i++) h = m.wait({ ...h, mimicRoom: 'Yard', suspicion: 0 }, mimic(), still).hunt;
    ok(due && h.party.find((a) => a.name === 'Jailer').location !== 'Yard', 'left alone, it goes back to its round when next due to move');
  }
  const lured = { ...start.hunt.party.find((a) => a.name === 'Jailer'), location: 'East Block', patrolStep: 0 };
  const back = m.walkRounds([lured], prison).party[0];
  ok(back.location === 'Guardroom', 'a guard drawn off its round heads back to it');

  // ---------- the keys ----------
  const eaten = (name) => start.hunt.party.map((a) => (a.name === name ? { ...a, isAlive: false, isConsumed: true } : a));
  const view = m.prisonView(prison, eaten('Jailer'));
  ok(m.getAdjacentRooms(view, 'Condemned Cell').join() === 'West Block' && m.getAdjacentRooms(view, 'West Block').includes('Condemned Cell'), "eat the Jailer, and the Condemned Cell is open to you…");
  ok(['Beast Pit', "Debtors' Cell", 'Oubliette'].every((c) => m.getAdjacentRooms(view, c).length === 0), '…but only that one');
  const fled = start.hunt.party.map((a) => (a.name === 'Jailer' ? { ...a, isAlive: false, fled: true } : a));
  ok(m.unlockedCells(prison, fled).length === 0, 'a guard who got away took the key with it');
  const keyed = m.wait({ ...start.hunt, party: eaten('Turnkey'), creatures: [], turn: 1 }, mimic(), still);
  ok(keyed.log.some((l) => l.message.includes("the Turnkey's key. The Debtors' Cell is now open to you")) && m.getAdjacentRooms(keyed.hunt.location, "Debtors' Cell").join() === 'East Block',
    'the key is noticed at the end of the turn the guard is eaten, and the map opens the cell');

  // ---------- transfers, and nowhere to run ----------
  ok(m.transferDue(prison, 7) && !m.transferDue(prison, 6) && !m.transferDue(prison, 0), 'every 7 turns, the guards move a prisoner');
  for (let i = 0; i < 20; i++) {
    const move = m.pickTransfer(prison, eaten('Jailer'), () => i / 20);
    ok(move && move.moves.every((x) => x.from !== 'Condemned Cell' && x.to !== 'Condemned Cell' && x.from !== x.to), 'only between cells the guards still hold the keys to');
    if (i > 3) break;
  }
  const threeKeys = start.hunt.party.map((a) => (['Jailer', 'Turnkey', 'Beastkeeper'].includes(a.name) ? { ...a, isAlive: false, isConsumed: true } : a));
  ok(m.pickTransfer(prison, threeKeys, () => 0) === null, 'with one locked cell left, there is nowhere to move anyone');
  ok(m.escapeRoom(m.prisonView(prison, []), 'Oubliette', 'Oubliette', () => 0) === 'Oubliette', 'a prisoner who slips a Strike in a locked cell has nowhere to run');
}
