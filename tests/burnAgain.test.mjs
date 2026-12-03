// Burn Out and Trial by Fire: a hunt somewhere still burned, in a form still burned (from the burns
// being found out leaves; not necessarily the same discovery). Found out again, still in a burned
// form: Burn Out. Gets away with it: Trial by Fire.
export default async function ({ gameData: m, ok }) {
  const manor = m.LOCATIONS.find((l) => l.id === 'manor');
  const ref = (id) => { const f = m.ALL_FORMS.find((x) => x.id === id); return { formId: id, name: f.name, tier: f.tier, learned: true }; };
  const base = {
    id: 'mimic', name: 'Testy', startingType: 'Minor', tier: 'Lesser', mass: 6, branchTier: null, timeTearCounter: 0,
    plausibility: 4, adhesion: 4, patience: 4, baseAllure: 4, digestiveCapacity: 8, assimilationPoints: 0, forms: [ref('lesser_chest'), ref('lesser_barrel')], activeFormIndex: 0,
    currentAppearance: { primaryMaterials: ['Oak'] }, learnedMaterials: [], learnedTraits: [], rareLocation: null, burnedLocations: [], burnedForms: [],
    adventurersMet: [], adventurersEaten: [], formsUsed: [], formHuntCounts: {}, locationHuntCounts: {}, huntsSurvived: 0, huntsFailed: 0, closestCall: 0,
    conversions: 0, mimicsConsumed: 0, partyMembersEaten: 0, biggestMeal: null, giantsConsumedWhole: [], titanicFeastReached: false, downWithTheShipReached: false, lifetimeApEarned: 0,
    burnedOut: false, trialByFire: false,
  };
  const opts = { random: () => 0.99, now: new Date('2026-12-03T12:00:00Z') };
  const room = manor.rooms[0];
  const foundOut = (character, at = manor) => { const t = new m.Turn(m.beginHunt(character, at, room, opts).hunt, character, opts); t.raise(10); return { ...t.finish(), character: { ...character, ...t.finish().changes } }; };

  const first = foundOut(base);
  ok(m.locationBurn(first.character, 'manor') > 0 && m.formBurn(first.character, 'lesser_chest') > 0 && !first.changes.burnedOut,
    'found out: the place and the form are burned (no achievement yet)');
  const back = m.beginHunt(first.character, manor, room, opts).hunt;
  ok(back.returnToBurn, 'back to a burned place, in a burned form: a return to the burn');
  ok(!m.beginHunt({ ...first.character, activeFormIndex: 1 }, manor, room, opts).hunt.returnToBurn, '…not in a form that isn\'t burned');
  const estate = m.LOCATIONS.find((l) => l.id === 'noble_estate');
  ok(!m.beginHunt(first.character, estate, estate.rooms[0], opts).hunt.returnToBurn, "…nor somewhere that isn't burned");
  ok(!m.beginHunt({ ...first.character, burnedLocations: [] }, manor, room, opts).hunt.returnToBurn, "…nor once the place isn't burned any more");
  const mixed = { ...base, burnedLocations: [{ id: 'manor', huntsLeft: 1 }], burnedForms: [{ formId: 'lesser_chest', huntsLeft: 2 }] };
  ok(m.beginHunt(mixed, manor, room, opts).hunt.returnToBurn, 'the place and the form needn\'t have been burned together: both still burned is enough');
  const again = foundOut(first.character);
  ok(again.changes.burnedOut && again.log.some((l) => l.message.includes('Burn Out!')), 'found out again, in the same form: Burn Out');
  ok(m.ACHIEVEMENTS.find((a) => a.id === 'burnOut').isEarned(again.character), '…the achievement');

  // Back, but out of that form before being found out: not Burn Out
  const changed = new m.Turn(m.beginHunt(first.character, manor, room, opts).hunt, first.character, opts);
  const switched = m.changeForm(changed.hunt, first.character, 1, opts);
  const t = new m.Turn(switched.hunt, switched.character, opts);
  t.raise(10);
  ok(!t.finish().changes.burnedOut, 'changed out of that form before being found out: not Burn Out');

  // Back, and got away with it: Trial by Fire
  const survive = new m.Turn(m.beginHunt(first.character, manor, room, opts).hunt, first.character, opts);
  survive.record('survived');
  const survived = survive.finish();
  ok(survived.changes.trialByFire && survived.log.some((l) => l.message.includes('Trial by Fire!')), 'back to the burn, and got away with it: Trial by Fire');
  ok(m.ACHIEVEMENTS.find((a) => a.id === 'trialByFire').isEarned({ ...first.character, ...survived.changes }), '…the achievement');
  const elsewhere = new m.Turn(m.beginHunt(base, manor, room, opts).hunt, base, opts);
  elsewhere.record('survived');
  ok(!elsewhere.finish().changes.trialByFire, 'an ordinary hunt survived: nothing');
}
