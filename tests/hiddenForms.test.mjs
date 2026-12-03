// Hidden forms: never offered, and kept out of the Codex, until a mimic finds the secret that
// unlocks one. The first is the Treasure Map (tap at the room map three times, quickly). Each mimic
// keeps the list of the ones it has found; finding one earns Hidden Depths.
export default async function ({ gameData: m, ok }) {
  const map = m.ALL_FORMS.find((f) => f.id === m.TREASURE_MAP);
  const knows = (unlockedForms = []) => ({ learnedMaterials: [], learnedTraits: [], unlockedForms });
  const offered = (tier, unlocked) => m.getValidForms(tier, tier === 'Minor' ? 3 : 6, knows(unlocked)).some((f) => f.id === m.TREASURE_MAP);

  ok(map && map.hidden && map.tier === 'Minor' && map.utilityTags.includes('Valuable') && m.HIDDEN_FORMS.some((f) => f.id === m.TREASURE_MAP),
    'the Treasure Map: a hidden Minor form, for those who like valuables');
  ok(!offered('Minor', []) && !offered('Lesser', []) && !m.getValidForms('Minor', 3).some((f) => f.hidden), 'never offered until found (nor at creation)');
  ok(offered('Minor', [m.TREASURE_MAP]) && offered('Lesser', [m.TREASURE_MAP]) && !offered('Standard', [m.TREASURE_MAP]),
    'once found, offered like any Minor form: to Minor and Lesser mimics');
  ok(!m.isVariantForm(map) && !m.VARIANT_FORMS.includes(map), "it isn't a variant (Curiosity Cabinet doesn't ask for it)");

  const found = m.unlockHiddenForm({ unlockedForms: [] }, m.TREASURE_MAP);
  ok(found && found.unlockedForms.join() === m.TREASURE_MAP && found.line.includes('Treasure Map'), 'found: added to the list, and said so');
  ok(m.unlockHiddenForm({ unlockedForms: [m.TREASURE_MAP] }, m.TREASURE_MAP) === null, 'found again: nothing new');
  ok(m.unlockHiddenForm({}, m.TREASURE_MAP)?.unlockedForms.length === 1, 'an old save with no list yet: works');
  ok(m.unlockHiddenForm({ unlockedForms: [] }, 'minor_pillow') === null, 'only hidden forms can be found this way');
  ok(m.TREASURE_MAP_TAPS.count === 3 && m.TREASURE_MAP_TAPS.withinMs === 1000, 'three taps within a second');

  // ---------- highlighted on the Codex's traits page ----------
  const armor = m.ALL_FORMS.find((f) => f.id === 'standard_suit_of_armor');
  const safe = m.ALL_FORMS.find((f) => f.id === 'greater_iron_safe');
  ok(armor?.hidden && armor.tier === 'Standard' && armor.builtInTraits.includes('Cold to Touch'), 'the Suit of Armor: a hidden Standard form, Cold to Touch');
  ok(safe?.hidden && safe.tier === 'Greater' && safe.builtInTraits.includes('Locked') && safe.utilityTags.includes('Valuable'), 'the Iron Safe: a hidden Greater form, Locked, for those who like valuables');
  const builtIn = [...m.UNLEARNED_TRAITS.structural, ...m.UNLEARNED_TRAITS.aura];
  ok(Object.entries(m.HIDDEN_FORM_TRAITS).every(([trait, id]) => builtIn.includes(trait) && m.ALL_FORMS.find((f) => f.id === id)?.builtInTraits.includes(trait)),
    'each is found by highlighting a built-in trait (one no mimic can choose) that the form is built around');
  ok(m.HIDDEN_FORMS.every((f) => m.HIDDEN_FORM_SECRETS[f.id]?.how && m.unlockHiddenForm({}, f.id)?.line === m.HIDDEN_FORM_SECRETS[f.id].line),
    'every hidden form says how it is found, and has its own line when it is');
  ok(m.getValidForms('Standard', 10, knows(['standard_suit_of_armor'])).some((f) => f.id === 'standard_suit_of_armor') && !m.getValidForms('Standard', 10, knows()).some((f) => f.hidden),
    'found, the Suit of Armor is offered like any Standard form; not before');

  // ---------- the Bottle, and the Ship in a Bottle ----------
  const bottle = m.ALL_FORMS.find((f) => f.id === m.BOTTLE);
  const ship = m.ALL_FORMS.find((f) => f.id === m.SHIP_IN_A_BOTTLE);
  ok(bottle && !bottle.hidden && bottle.tier === 'Minor' && m.getValidForms('Minor', 3).some((f) => f.id === m.BOTTLE), 'the Bottle: an ordinary Minor form, offered to anyone (at creation too)');
  ok(ship?.hidden && ship.tier === 'Lesser' && ship.utilityTags.includes('Coastal'), 'the Ship in a Bottle: a hidden Lesser form');
  const sinking = m.LOCATIONS.find((l) => l.id === 'sinking_ship');
  const ref = (f) => ({ formId: f.id, name: f.name, tier: f.tier, learned: true });
  const sailor = (form, over = {}) => ({
    id: 'mimic', name: 'Testy', startingType: 'Minor', tier: 'Lesser', mass: 6, branchTier: null, timeTearCounter: 0,
    plausibility: 4, adhesion: 4, patience: 4, baseAllure: 4, digestiveCapacity: 8, assimilationPoints: 0, forms: [ref(form)], activeFormIndex: 0,
    currentAppearance: { primaryMaterials: ['Pine'] }, learnedMaterials: [], learnedTraits: [], rareLocation: { id: 'sinking_ship', huntsLeft: 2 }, burnedLocations: [], burnedForms: [],
    adventurersMet: [], adventurersEaten: [], formsUsed: [], formHuntCounts: {}, locationHuntCounts: {}, huntsSurvived: 0, huntsFailed: 0, closestCall: 0,
    conversions: 0, mimicsConsumed: 0, partyMembersEaten: 0, biggestMeal: null, giantsConsumedWhole: [], titanicFeastReached: false, downWithTheShipReached: false, lifetimeApEarned: 0,
    unlockedForms: [], ...over,
  });
  const opts = { random: () => 0.99, now: new Date('2026-12-03T12:00:00Z') };
  // Wait out the ship, aboard it, until it goes down (everyone takes to the lifeboats)
  const voyage = (character, at = sinking) => {
    let hunt = m.beginHunt(character, at, m.openRooms(at)[0], opts).hunt;
    let last = null;
    for (let i = 0; i < 40 && !m.huntCleared(hunt) && !hunt.ending; i++) { last = m.wait({ ...hunt, suspicion: 0 }, character, opts); hunt = last.hunt; }
    return last;
  };
  const sailed = voyage(sailor(bottle));
  ok(m.huntCleared(sailed.hunt) && sailed.changes.unlockedForms?.includes(m.SHIP_IN_A_BOTTLE) && sailed.log.some((l) => l.message.includes('a ship in a bottle')),
    'the Bottle aboard the Sinking Ship, all the way to the end: now it can be a ship in a bottle');
  const barrel = m.ALL_FORMS.find((f) => f.id === 'lesser_barrel');
  ok(!voyage(sailor(barrel)).changes.unlockedForms, 'without the Bottle among its forms: nothing');
  const carried = voyage(sailor(barrel, { forms: [ref(barrel), ref(bottle)], activeFormIndex: 0 }));
  ok(carried.changes.unlockedForms?.includes(m.SHIP_IN_A_BOTTLE), 'carrying the Bottle, but wearing something else at the end: found all the same');
  ok(!voyage(sailor(bottle, { unlockedForms: [m.SHIP_IN_A_BOTTLE] })).changes.unlockedForms, 'found already: nothing new');
  const shore = m.LOCATIONS.find((l) => l.id === 'lonmouth');
  const t = new m.Turn(m.beginHunt(sailor(bottle), shore, shore.rooms[0], opts).hunt, sailor(bottle), opts);
  t.record('survived');
  ok(!t.finish().changes.unlockedForms, 'a bottle anywhere else: nothing');
  const caught = new m.Turn(m.beginHunt(sailor(bottle), sinking, m.openRooms(sinking)[0], opts).hunt, sailor(bottle), opts);
  caught.raise(10);
  ok(!caught.finish().changes.unlockedForms, 'found out aboard: nothing');

  // ---------- the Mirror ----------
  const mirror = m.ALL_FORMS.find((f) => f.id === m.MIRROR);
  ok(mirror?.hidden && mirror.tier === 'Standard', 'the Mirror: a hidden Standard form');
  ok(['Otto', 'anna', 'Hannah', 'Bob', 'Ada', 'Eve', 'Was It A Rat I Saw', "Ma'am", 'Racecar'].every(m.isPalindromeName), 'palindromes: case, spaces and punctuation ignored');
  ok(!['A', 'Ab', 'Aa', 'Hatbox', 'Mimic', '', '!!!'].some(m.isPalindromeName), 'not palindromes, or too short (3 letters at least)');
  ok(m.startingHiddenForms('Hannah').join() === m.MIRROR && m.startingHiddenForms('Hatbox').length === 0, 'a mimic named with a palindrome starts with the Mirror');
  ok(m.getValidForms('Standard', 10, knows([m.MIRROR])).some((f) => f.id === m.MIRROR) && m.getValidForms('Lesser', 6, knows([m.MIRROR])).some((f) => f.id === m.MIRROR),
    "…offered once it's a size the mimic can wear (Lesser to Greater)");

  // ---------- eaten: the Aviary and the Coffin ----------
  const aviary = m.ALL_FORMS.find((f) => f.id === m.AVIARY);
  const coffin = m.ALL_FORMS.find((f) => f.id === m.COFFIN);
  ok(aviary?.hidden && aviary.tier === 'Grand' && coffin?.hidden && coffin.tier === 'Greater', 'the Aviary (Grand) and the Coffin (Greater): hidden forms');
  const harpyT = m.ADVENTURER_TEMPLATES.find((x) => x.name === 'Caged Harpy');
  ok(['Grand', 'Apex'].every((t) => m.getValidForms(t, t === 'Grand' ? 20 : 30, knows([m.AVIARY])).some((f) => f.id === m.AVIARY)) && m.TIER_ORDER.indexOf(harpyT.minTier) >= m.TIER_ORDER.indexOf('Grand'),
    'every mimic that can meet the Caged Harpy (Grand and up) can wear the Aviary');
  ok(m.ROOM_FORM_IDS.has(m.AVIARY), 'a building: the Aviary counts as a room-shaped form');
  const manor = m.LOCATIONS.find((l) => l.id === 'manor');
  const hunter = (over = {}) => sailor(bottle, { tier: 'Greater', mass: 14, adhesion: 6, rareLocation: null, ...over });
  // A Strike that eats `name`, lured into the mimic's room: the first seed that lands it
  const eat = (name, character) => {
    const base = m.beginHunt(character, manor, manor.rooms[0], opts).hunt;
    const prey = { ...m.ADVENTURER_TEMPLATES.find((x) => x.name === name), id: 'prey', suspicion: 0, isAlive: true, isConsumed: false, isAttracted: true, location: base.mimicRoom };
    for (let i = 0; i < 60; i++) {
      let n = i * 7919 + 13; const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
      const r = m.strike({ ...base, party: [prey], creatures: [], rivals: [], suspicion: 0 }, character, { ...opts, random });
      if (r.hunt.party[0].isConsumed) return r;
    }
    return null;
  };
  const harpy = eat('Caged Harpy', hunter());
  ok(harpy?.changes.unlockedForms?.includes(m.AVIARY) && harpy.log.some((l) => l.message.includes('her cage is yours')), 'eat the Caged Harpy: her cage is yours. But why stop at one? Why not a whole aviary?');
  const undead = m.ADVENTURER_TEMPLATES.find((x) => x.type === 'Undead' && !x.tiny).name;
  const shrouded = { currentAppearance: { primaryMaterials: ['Gravecloth'] } };
  const ghoul = eat(undead, hunter(shrouded));
  ok(ghoul?.changes.unlockedForms?.includes(m.COFFIN) && ghoul.log.some((l) => l.message.includes('one of its own')), `eat one of the undead (${undead}) in Gravecloth: the Coffin`);
  ok(!eat(undead, hunter())?.changes.unlockedForms, '…without Gravecloth: nothing');
  ok(!eat('Naive Bard', hunter(shrouded))?.changes.unlockedForms, '…Gravecloth, but not undead: nothing');
  ok(!eat('Caged Harpy', hunter({ unlockedForms: [m.AVIARY] }))?.changes.unlockedForms, 'found already: nothing new');

  const depths = m.ACHIEVEMENTS.find((a) => a.id === 'hiddenDepths');
  ok(depths && !depths.hidden && depths.isEarned({ unlockedForms: [m.TREASURE_MAP] }) && !depths.isEarned({ unlockedForms: [] }) && !depths.isEarned({}),
    'Hidden Depths: earned by finding any hidden form');
}
