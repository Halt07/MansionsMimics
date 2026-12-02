// The Burning Gull: a rare location opened by a lead (a Strike missed in The Salted Gull at
// Lonmouth). The fire spreads, everyone's distracted, the caught can be eaten until it passes,
// the mimic burns if it's made of something that does, and a Lure gets it carried out.
export default async function ({ gameData: m, ok }) {
  const gull = m.LOCATIONS.find((l) => l.id === 'burning_gull');
  const lonmouth = m.LOCATIONS.find((l) => l.id === 'lonmouth');
  const ref = (formId) => ({ formId, name: formId, tier: m.ALL_FORMS.find((f) => f.id === formId).tier, learned: true });
  const mimic = (over = {}) => ({
    id: 'mimic', name: 'Testy', startingType: 'Minor', tier: 'Standard', mass: 10, branchTier: null, timeTearCounter: 0,
    plausibility: 4, adhesion: 5, patience: 4, baseAllure: 4, digestiveCapacity: 8, assimilationPoints: 0, forms: [ref('standard_wardrobe')], activeFormIndex: 0,
    currentAppearance: { primaryMaterials: ['Iron'] }, learnedMaterials: [], learnedTraits: [], rareLocation: null, burnedLocations: [], burnedForms: [],
    adventurersMet: [], adventurersEaten: [], formsUsed: [], formHuntCounts: {}, locationHuntCounts: {}, huntsSurvived: 0, huntsFailed: 0, closestCall: 0,
    conversions: 0, mimicsConsumed: 0, partyMembersEaten: 0, biggestMeal: null, giantsConsumedWhole: [], titanicFeastReached: false, downWithTheShipReached: false, lifetimeApEarned: 0,
    ...over,
  });
  const at = (r) => ({ random: () => r, now: new Date('2026-12-01T12:00:00Z') });
  const calm = at(0.99); // nobody runs, faints, is caught or dragged; the fire spreads every 3 turns
  const ROOMS = gull.rooms;

  // ---------- the place, and how it opens ----------
  ok(gull.rare && gull.minTier === 'Standard' && gull.maxTier === 'Grand' && gull.exclusiveRoster && gull.fire?.start === 'Taproom', 'the Burning Gull: rare, Standard–Grand, its own roster, on fire from the Taproom');
  ok(gull.lead?.from === 'lonmouth' && gull.lead.on === 'missedStrike' && gull.lead.room === 'The Salted Gull' && lonmouth.rooms.includes(gull.lead.room), 'opened by a Strike missed in The Salted Gull at Lonmouth');
  ok(Array.from({ length: 200 }, (_, i) => m.advanceRareLocation(null, 'manor', 'Standard', 10, (() => { let n = 0; return () => (n++ === 0 ? 0 : i / 200); })()).opened?.id)
    .every((id) => id !== 'burning_gull'), 'never opened by the random draw');
  const open = { id: 'burning_gull', huntsLeft: 2 };
  ok(m.isLocationAvailable(gull, 'Grand', 20, open) && !m.isLocationAvailable(gull, 'Apex', 30, open) && !m.isLocationAvailable(gull, 'Lesser', 6, open),
    'Standard to Grand: an Apex mimic has outgrown a tavern…');
  const shrunk = { tier: 'Apex', currentAppearance: { primaryMaterials: ['Thimblewood'] } };
  ok(m.effectiveTier(shrunk) === 'Grand' && m.isLocationAvailable(gull, 'Apex', 30, open, undefined, m.effectiveTier(shrunk)), '…unless Thimblewood makes it Grand-sized');

  // ---------- the lead ----------
  const lonmouthHunt = (room) => {
    const start = m.beginHunt(mimic(), lonmouth, room, calm).hunt;
    const target = { ...start.party[0], location: room, isAttracted: true };
    return { hunt: { ...start, party: [target, ...start.party.slice(1).map((a) => ({ ...a, location: 'Smugglers\' Cave' }))], creatures: [] }, target };
  };
  let missedThere = 0, landedThere = 0, wrong = 0;
  for (let i = 0; i < 40; i++) {
    const { hunt, target } = lonmouthHunt('The Salted Gull');
    let n = i * 7919 + 13; const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
    const r = m.strike(hunt, mimic({ adhesion: 1, rareLocation: { id: 'prison_of_the_damned', huntsLeft: 1 } }), { ...calm, random });
    const missed = !r.hunt.party.find((a) => a.id === target.id).isConsumed;
    const led = r.changes.rareLocation?.id === 'burning_gull';
    if (missed !== led) wrong++;
    if (missed) missedThere++; else landedThere++;
  }
  ok(wrong === 0 && missedThere > 0 && landedThere > 0, `a miss in The Salted Gull opens it, a meal doesn't (${missedThere} missed, ${landedThere} landed)`);
  let elsewhere = 0;
  for (let i = 0; i < 40; i++) {
    const { hunt } = lonmouthHunt('The Docks');
    let n = i * 7919 + 13; const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
    if (m.strike(hunt, mimic({ adhesion: 1 }), { ...calm, random }).changes.rareLocation?.id === 'burning_gull') elsewhere++;
  }
  ok(elsewhere === 0, 'a miss anywhere else in Lonmouth: no lead');

  // ---------- the start ----------
  const begin = (over = {}, room = 'Snug', opts = calm) => m.beginHunt(mimic(over), gull, room, opts);
  const start = begin();
  ok(m.openRooms(gull).length === ROOMS.length - 1 && !m.openRooms(gull).includes('Taproom'), 'the hunt never starts where the fire did');
  ok(start.hunt.burning.join() === 'Taproom' && [2, 3].includes(start.hunt.spreadAt) && start.hunt.burns === 0, 'it starts in the Taproom, and spreads in 2 or 3 turns');
  ok(start.hunt.party.every((a) => a.fire === 'fighting' || a.fire === 'fleeing') && start.hunt.party.some((a) => a.name === 'Landlord of the Gull'), 'everyone fights the fire or runs; the Landlord is always there');
  ok(start.hunt.party.every((a) => a.locations?.includes('burning_gull') ?? m.ADVENTURER_TEMPLATES.find((t) => t.name === a.name)?.locations?.includes('burning_gull')), 'the Gull\'s own and Lonmouth\'s regulars only');

  // ---------- the fire spreads ----------
  let hunt = { ...start.hunt, party: [], creatures: [], mimicRoom: 'Snug', rescuersAt: 99 };
  const spreads = [];
  for (let i = 0; i < 40 && !hunt.fireEnd; i++) {
    const before = hunt.burning;
    hunt = m.wait({ ...hunt, suspicion: 0 }, mimic(), calm).hunt;
    if (hunt.burning.length > before.length) spreads.push({ turn: hunt.turn, room: hunt.burning.at(-1), from: before });
  }
  ok(spreads.length === ROOMS.length - 1 && spreads.every((s) => m.getAdjacentRooms(gull, s.room).some((r) => s.from.includes(r))), 'it spreads a room at a time, always next to the flames');
  ok(spreads.every((s, i) => i === 0 || [2, 3].includes(s.turn - spreads[i - 1].turn)), 'every 2 or 3 turns');
  ok(hunt.fireEnd === 'burnedDown' && hunt.recorded, 'once it\'s everywhere, the roof comes down and the hunt is over (survived)');
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    let h = { ...start.hunt, party: [], creatures: [], rescuersAt: 99 };
    for (let k = 0; k < 4; k++) h = m.wait({ ...h, suspicion: 0 }, mimic(), at((i * 7 + k) % 30 / 30 + 0.001)).hunt;
    seen.add(h.burning.slice(1).join());
  }
  ok(seen.size > 2, 'it doesn\'t always take the same way');

  // ---------- who's doing what ----------
  ok(m.FIRE.runChance <= 0.1 && start.hunt.party.length > 0, 'most fight the fire; only a few run at once');
  const person = (name, room, fire, over = {}) => ({ ...start.hunt.party.find((a) => a.name === name) ?? start.hunt.party[0], id: name, name, location: room, fire, isAttracted: false, dragging: undefined, ...over });
  const quiet = { ...start.hunt, creatures: [], mimicRoom: 'Guest Rooms', rescuersAt: 99 };
  // Fighting: up to the fire, then from a room next to it; a room back when it reaches theirs
  let h = m.wait({ ...quiet, party: [person('Smuggler', 'Cellar', 'fighting')] }, mimic(), calm).hunt;
  ok(h.party[0].location === 'Kitchen' && h.party[0].fire === 'fighting', 'fighters go toward the fire…');
  const before = h.party[0].location;
  h = m.wait({ ...h, mimicRoom: 'Guest Rooms' }, mimic(), calm);
  ok(h.hunt.party[0].location === before && h.log.some((l) => /beats at the flames from the Kitchen with/.test(l.message)), '…and fight it from the room next to it (and the log says so)');
  ok(m.fighterStep(gull, ['Taproom', 'Snug'], 'Snug') === 'Stable Yard' && m.fighterStep(gull, ['Taproom'], 'Snug') === 'Snug',
    'when the fire reaches their room, they fall back a room and keep fighting');
  ok(m.fighterStep(gull, ['Taproom', 'Kitchen'], 'Kitchen') === null && m.fighterStep(gull, ['Taproom', 'Upper Landing'], 'Upper Landing') === null,
    'never back into a dead end (the Cellar, the bedrooms), where the fire would trap them: they run instead');
  ok(m.clearWayOut(gull, ['Taproom'], 'Kitchen') === Infinity && m.clearWayOut(gull, ['Taproom'], 'Snug') === 1 && m.clearWayOut(gull, [], 'Street Door') === 0,
    'a clear way out goes round the fire, not through it');
  // Running: half the time they stumble in the smoke
  const runs = [0.3, 0.7].map((r) => m.wait({ ...quiet, party: [person('Dockhand', 'Snug', 'fleeing')] }, mimic(), at(r)));
  ok(runs[0].hunt.party[0].location === 'Snug' && runs[0].log.some((l) => l.message.includes('groping for the door')), 'running, they may stumble in the smoke and get nowhere…');
  ok(runs[1].hunt.party[0].location === 'Stable Yard', '…or make it a room closer to a way out');
  h = m.wait({ ...quiet, party: [person('Dockhand', 'Street Door', 'fleeing')] }, mimic(), calm).hunt;
  ok(h.party[0].fled, 'at a way out, they\'re gone');
  const lying = person('Fishwife', 'Snug', 'fainted');
  const helper = person('Dockhand', 'Snug', 'fleeing');
  h = m.wait({ ...quiet, party: [lying, helper] }, mimic(), at(0.45)).hunt;
  ok(h.party.find((a) => a.name === 'Dockhand').dragging === 'Fishwife', 'someone running may drag a fainted companion along');
  ok(m.wait({ ...quiet, party: [person('Smuggler', 'Kitchen', 'fighting')] }, mimic(), at(0.01)).hunt.party[0].location === 'Kitchen', 'nobody just wanders: the fire decides where they go');
  ok(m.FIRE.fighterFaintChance === undefined && m.FIRE.faintChance <= 0.15, 'the smoke is the same for everyone: fighters are only more exposed by staying next to it');

  // ---------- rescuers ----------
  ok(m.ADVENTURER_TEMPLATES.filter((t) => t.rescuer).length === 3 && m.ADVENTURER_TEMPLATES.filter((t) => t.rescuer).every((t) => !m.isTemplateEligible(t, gull, 'Standard', 10)),
    'three kinds of rescuer, never there at the start');
  ok(start.hunt.rescuersAt === m.FIRE.rescuers.first && start.hunt.rescuersCome === 0, 'the first comes in on turn 3');
  let r = { hunt: { ...quiet, party: [person('Fishwife', 'Guest Rooms', 'fainted')], rescuersAt: 1, turn: 0, mimicRoom: 'Cellar' } };
  r = m.wait(r.hunt, mimic(), at(0.3));
  const rescuer = r.hunt.party.find((a) => a.id.startsWith('rescuer_'));
  ok(rescuer && r.log.some((l) => /rushes in through the (Street Door|Stable Yard)/.test(l.message)) && rescuer.fire === 'rescuing' && r.hunt.rescuersCome === 1 && r.hunt.rescuersAt > 1,
    'a rescuer comes in from the street, and with someone fainted, may head straight for them');
  ok(r.changes.adventurersMet?.some((x) => x.name === rescuer?.name || x === rescuer?.name), 'met, for the Codex');
  let k = r.hunt;
  for (let i = 0; i < 6 && !k.party.find((a) => a.id === rescuer.id)?.dragging; i++) k = m.wait({ ...k, rescuersAt: 99, mimicRoom: 'Cellar' }, mimic(), at(0.99)).hunt;
  ok(k.party.find((a) => a.id === rescuer.id)?.dragging === 'Fishwife', 'they find whoever fainted, and drag them out');
  const noOne = m.wait({ ...quiet, party: [], rescuersAt: 1, turn: 0, mimicRoom: 'Cellar' }, mimic(), at(0.3)).hunt;
  ok(noOne.party.length === 1 && noOne.party[0].fire === 'fighting', 'with nobody to save, they join the fight');
  const watchman = (over) => ({ ...m.ADVENTURER_TEMPLATES.find((t) => t.name === 'Night Watchman'), id: 'rescuer_9', isAlive: true, isConsumed: false, isAttracted: false, suspicion: 2, ...over });
  const switched = m.wait({ ...quiet, party: [watchman({ location: 'Snug', fire: 'fighting' }), person('Fishwife', 'Kitchen', 'fainted')] }, mimic(), calm);
  ok(switched.hunt.party[0].fire === 'rescuing' && switched.log.some((l) => l.message.includes("someone's down in the Kitchen")), 'a rescuer fighting the fire drops the bucket when someone goes down');
  const backIn = m.wait({ ...quiet, party: [watchman({ location: 'Street Door', fire: 'fleeing', dragging: 'Fishwife' }), person('Fishwife', 'Street Door', 'fainted')] }, mimic(), calm);
  ok(backIn.hunt.party.find((a) => a.name === 'Fishwife').fled && m.stillInHunt(backIn.hunt.party[0]) && backIn.hunt.party[0].fire === 'rescuing',
    'and once they\'ve brought someone out, they go straight back in for the next');
  ok(m.FIRE.rescuerStumbleChance < m.FIRE.stumbleChance, 'they know the way out, so the smoke slows them less');
  const beside = m.wait({ ...quiet, party: [person('Barmaid', 'Snug', 'fighting'), person('Fishwife', 'Snug', 'fainted')] }, mimic(), at(0.45)).hunt;
  ok(beside.party.find((a) => a.name === 'Barmaid').dragging === 'Fishwife', 'someone fighting beside a fainted companion may stop and drag them out');
  let many = { ...quiet, party: [], rescuersAt: 1, turn: 0, mimicRoom: 'Cellar', spreadAt: 99 };
  for (let i = 0; i < 30; i++) many = m.wait(many, mimic(), calm).hunt;
  ok(many.rescuersCome === m.FIRE.rescuers.max && many.party.filter((a) => a.id.startsWith('rescuer_')).length === m.FIRE.rescuers.max, `at most ${m.FIRE.rescuers.max} in a hunt`);

  // ---------- everyone's distracted ----------
  const near = person('Barmaid', 'Snug', 'fighting', {});
  const busy = { ...start.hunt, party: [near, person('Fishwife', 'Snug', 'fighting', {})], creatures: [], mimicRoom: 'Snug' };
  ok(m.canStrike(busy) && m.strikeCandidates(busy.party, 'Snug', m.distracted(busy), gull).length === 2, 'anyone in your room can be struck, without a Lure');
  ok(m.strikeWitnesses(busy.party, near, 'Snug', m.distracted(busy)).witnesses === 0, 'and nobody is watching');
  ok(m.adhesionCheck(1, m.ALL_FORMS.find((f) => f.id === 'standard_wardrobe'), { ...near, fire: 'fainted' }, () => 0.99).success, 'someone fainted in the smoke can\'t get away');
  ok(!m.notices({ ...near, fire: 'fainted' }) && m.notices(near), 'and doesn\'t notice anything');

  // ---------- the caught, and the gutted rooms ----------
  const victim = person('Fishwife', 'Kitchen', 'fainted');
  let caught = null;
  for (const r of [0.05, 0.2, 0.4]) {
    const res = m.wait({ ...start.hunt, party: [victim], creatures: [], mimicRoom: 'Guest Rooms', burning: ['Taproom'], spreadAt: 1, turn: 0 }, mimic(), at(r));
    if (res.hunt.burning.includes('Kitchen') && res.hunt.party[0].isRoasted) { caught = res.hunt; break; }
  }
  ok(caught && m.uneatenRemains(caught.party).length === 1, 'caught by the flames: charred, and there to be eaten…');
  if (caught) {
    const eaten = m.eatRemains({ ...caught, mimicRoom: 'Kitchen' }, mimic(), 'Fishwife', calm);
    ok(eaten.hunt.party[0].isConsumed && eaten.log.some((l) => l.message.includes('still warm from the flames')), '…by a mimic that goes into the fire for it');
    const gutted = m.wait({ ...caught, burning: ['Taproom', 'Kitchen', 'Cellar'], spreadAt: 99, mimicRoom: 'Guest Rooms' }, mimic(), calm).hunt;
    ok(gutted.party[0].isBurned && m.uneatenRemains(gutted.party).length === 0, 'once the fire has spread past them, there\'s nothing left but ash');
  }
  ok(m.guttedRooms(gull, ['Taproom', 'Kitchen', 'Cellar']).join() === 'Kitchen' && m.fireFront(gull, ['Taproom', 'Kitchen', 'Cellar']).join() === 'Taproom,Cellar',
    'a room is gutted once the fire has moved on past it (the Kitchen, into the Cellar)…');
  ok(m.guttedRooms(gull, ['Taproom', 'Kitchen', 'Cellar']).every((r) => r !== 'Cellar') && m.guttedRooms(gull, ['Taproom', 'Kitchen']).length === 0,
    '…so a dead end burns on, and nothing is gutted just by catching');

  // ---------- the mimic in the fire ----------
  const inFire = { ...start.hunt, party: [], creatures: [], mimicRoom: 'Taproom', spreadAt: 99 };
  const oak = mimic({ currentAppearance: { primaryMaterials: ['Oak'] } });
  const once = m.wait(inFire, oak, calm);
  const twice = m.wait(once.hunt, oak, calm);
  ok(once.hunt.burns === 1 && twice.hunt.burns === 2 && once.log.some((l) => l.message.includes('flames catch your Oak')), 'wearing wood or cloth, the mimic burns, every turn it stays');
  ok(m.huntAilment(twice.hunt).penalties.patience === 2 && m.effectiveStats(oak, m.huntAilment(twice.hunt), null).patience === 2, 'each burn costs a point of Patience, like a sickness');
  ok(m.wait(inFire, mimic(), calm).hunt.burns === 0, 'iron doesn\'t burn');
  ok(m.flammableMaterials({ primaryMaterials: ['Iron'], secondaryMaterials: ['Cotton', 'Silver'] }).join() === 'Cotton', 'any flammable material worn is enough');

  // ---------- burned up ----------
  const thin = mimic({ patience: 2, currentAppearance: { primaryMaterials: ['Oak'] } });
  const warned = m.wait(inFire, thin, calm);
  ok(!warned.hunt.ending && warned.log.some((l) => l.message.includes('One more, and it\'ll be too much')), 'one burn from the end, it warns you…');
  const gone = m.wait(warned.hunt, thin, calm);
  ok(gone.hunt.ending === 'burnedUp' && gone.changes.huntsFailed === 1 && gone.log.some((l) => l.message.includes('drag what\'s left of yourself out')),
    '…and with no Patience left, you\'re burned up: the hunt is lost');
  ok(!gone.changes.burnedLocations?.length && !gone.changes.burnedForms?.length && !gone.character.playedWithFire, 'nobody saw what you were: nothing is burned (and no Playing with Fire)');
  ok(m.wait(inFire, mimic({ patience: 1 }), calm).hunt.ending === null, 'in iron, no burns, however little Patience');

  // ---------- Playing with Fire ----------
  const almostDown = (burns) => ({ ...inFire, burns, burning: ROOMS.filter((r) => r !== 'Cellar'), spreadAt: 0, turn: 5 });
  const survived = m.wait(almostDown(2), oak, calm);
  ok(survived.hunt.fireEnd === 'burnedDown' && survived.hunt.burns === 3 && survived.character.playedWithFire && survived.log.some((l) => l.message.includes('Playing with Fire!')),
    'burned a third time, and out when the roof comes down: Playing with Fire');
  ok(m.ACHIEVEMENTS.find((a) => a.id === 'playingWithFire').isEarned(survived.character), '…the achievement is earned');
  ok(!m.wait({ ...almostDown(1) }, oak, calm).character.playedWithFire, 'two burns isn\'t enough');
  const foundOut = (() => { const t = new m.Turn({ ...inFire, burns: 5 }, oak, calm); t.raise(10); return t.finish(); })();
  ok(foundOut.hunt.ending === 'discovered' && !foundOut.character.playedWithFire, 'found out, it doesn\'t count: you have to survive the hunt');
  ok(m.FIRE.catchChance < m.FIRE.faintedCatchChance && m.FIRE.catchChance <= 0.15, 'awake, most get clear as the fire comes in; fainted, few do');

  // ---------- carried out ----------
  let rescued = null;
  for (const r of [0.99, 0.9, 0.8, 0.7, 0.6, 0.5]) {
    const res = m.lure({ ...start.hunt, party: [person('Landlord of the Gull', 'Taproom', 'fighting', {}), person('Fishwife', 'Kitchen', 'fighting', {})], creatures: [], mimicRoom: 'Snug', suspicion: 0 }, mimic(), at(r));
    if (res.hunt.fireEnd === 'carriedOut') { rescued = res; break; }
  }
  ok(rescued && rescued.hunt.party.some((a) => a.isConsumed) && rescued.changes.assimilationPoints > 0 && rescued.hunt.recorded,
    'a Lure that works: carried out as a valuable, and the rescuer eaten (survived)');
  ok(rescued && rescued.hunt.party.every((a) => !m.stillInHunt(a)), '…and the hunt is over');
  ok(rescued?.character.carriedFromFire && rescued.log.some((l) => l.message.includes('Burning Ambition!')) && m.ACHIEVEMENTS.find((a) => a.id === 'burningAmbition').isEarned(rescued.character),
    'carried to safety: Burning Ambition');
}
