// The Author's Study: a rare location opened from the Codex (pull the Book). A pocket dimension:
// the mimic takes in up to 3 of the forms it has worn before (Minor to Greater), worn at its own
// size. The Author writes an entry on it, a line a turn they share a room; finished, it's found
// out. A form the mimic has rarely worn fools the Author more easily.
export default async function ({ gameData: m, ok }) {
  const study = m.LOCATIONS.find((l) => l.id === 'authors_study');
  const ref = (id) => { const f = m.ALL_FORMS.find((x) => x.id === id); return { formId: id, name: f.name, tier: f.tier, learned: true }; };
  const mimic = (over = {}) => ({
    id: 'mimic', name: 'Testy', startingType: 'Minor', tier: 'Apex', mass: 40, branchTier: null, timeTearCounter: 0,
    plausibility: 4, adhesion: 5, patience: 4, baseAllure: 4, digestiveCapacity: 8, assimilationPoints: 0, forms: [ref('apex_watchtower')], activeFormIndex: 0,
    currentAppearance: { primaryMaterials: ['Oak'] }, learnedMaterials: [], learnedTraits: [], rareLocation: { id: 'authors_study', huntsLeft: 2 }, burnedLocations: [], burnedForms: [],
    adventurersMet: [], adventurersEaten: [], formsUsed: ['minor_pillow', 'lesser_chest', 'standard_wardrobe', 'greater_bed', 'grand_parlor', 'apex_watchtower'],
    formHuntCounts: { minor_pillow: 20, lesser_chest: 9, standard_wardrobe: 4, greater_bed: 1 }, locationHuntCounts: {}, huntsSurvived: 0, huntsFailed: 0, closestCall: 0,
    conversions: 0, mimicsConsumed: 0, partyMembersEaten: 0, biggestMeal: null, giantsConsumedWhole: [], titanicFeastReached: false, downWithTheShipReached: false, lifetimeApEarned: 0,
    ...over,
  });
  const opts = { random: () => 0.99, now: new Date('2026-12-03T12:00:00Z') };

  // ---------- the place, and how it opens ----------
  ok(study && study.rare && study.minTier === 'Minor' && study.maxTier === 'Apex' && study.exclusiveRoster && study.study?.author === 'The Author',
    "the Author's Study: rare, open to every tier, with its own people");
  ok(study.lead?.on === 'codex' && study.lead.codex.includes('Codex'), 'opened from the Codex, which says how once visited');
  ok(Array.from({ length: 200 }, (_, i) => m.advanceRareLocation(null, 'manor', 'Standard', 10, (() => { let n = 0; return () => (n++ === 0 ? 0 : i / 200); })()).opened?.id)
    .every((id) => id !== 'authors_study'), 'never opened by the random draw');
  ok(['Minor', 'Standard', 'Apex'].every((t) => m.isLocationAvailable(study, t, t === 'Apex' ? 40 : 3, { id: 'authors_study', huntsLeft: 2 })) && !m.isLocationAvailable(study, 'Apex', 40, null),
    'open to any tier while it holds the rare slot, and not otherwise');

  // ---------- the forms ----------
  const choices = m.studyFormChoices(mimic()).map((f) => f.id);
  ok(choices.includes('minor_pillow') && choices.includes('greater_bed') && !choices.includes('grand_parlor') && !choices.includes('apex_watchtower'),
    "the forms it has worn, Minor to Greater (the Study can't hold a room or a building)");
  ok(choices.includes(m.STUDY_BOOK) && m.studyFormChoices(mimic({ formsUsed: [], forms: [ref('apex_watchtower')] })).map((f) => f.id).join() === m.STUDY_BOOK,
    'and always the Book (the one pulled to get there), even for a mimic that has worn nothing small');
  const all = m.studyFormChoices(mimic());
  const fooled = (id) => m.studyObscurity(mimic().formHuntCounts, all, id);
  ok(fooled('minor_pillow') === 0 && fooled('lesser_chest') === 1 && fooled('standard_wardrobe') === 2 && fooled('greater_bed') === 2 && fooled(m.STUDY_BOOK) === 2,
    'the Author knows its favourites: +2 against one worn a quarter as often (or never), +1 half as often, nothing for the rest');
  ok(m.studyObscurity({}, all, 'minor_pillow') === 2, 'a mimic he has never seen hunt fools him with anything');

  // ---------- the hunt ----------
  const chosen = ['minor_pillow', 'standard_wardrobe', 'greater_bed'].map((id) => m.ALL_FORMS.find((f) => f.id === id));
  const begin = (over = {}, o = opts) => m.beginHunt({ ...mimic(over), forms: m.studyFormRefs(chosen), activeFormIndex: 0 }, study, study.rooms[0], o);
  const start = begin();
  const h = start.hunt;
  ok(h.studyForms.length === 3 && h.studyForms.every((f) => f.anySize) && h.studyFormIndex === 0 && h.entry === 0, 'the borrowed forms go with the hunt, at the mimic\'s size');
  ok(h.studyBonus.minor_pillow === 0 && h.studyBonus.standard_wardrobe === 2 && h.studyBonus.greater_bed === 2, "each one's bonus against the Author, from the hunts before this one");
  ok(h.party.some((a) => a.name === 'The Author') && h.party.every((a) => a.locations?.includes('authors_study')), 'the Author is always there, among the Study\'s own');
  ok(start.log.some((l) => l.message.includes('the size the Author wants it')), 'the hunt explains itself');
  const visits = Array.from({ length: 40 }, (_, i) => { let n = i * 7919 + 3; const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; }; return begin({}, { ...opts, random }).hunt.party.some((a) => a.name === 'Anansi'); });
  ok(visits.some(Boolean) && !visits.every(Boolean), 'Anansi comes now and then, to see how the story ends');

  // No tier penalty: a Grand mimic in a Greater form (a tier below) would lose a Patience anywhere else
  const bed = (anySize) => ({ ...mimic({ tier: 'Grand', mass: 20 }), forms: [{ ...ref('greater_bed'), ...(anySize ? { anySize: true } : {}) }], activeFormIndex: 0 });
  const statsIn = (c) => m.effectiveStats(c, null, m.getActiveForm(c));
  ok(statsIn(bed(true)).penalties.formTier.patience === 0 && statsIn(bed(false)).penalties.formTier.patience === 1,
    'in the Study, a form a tier below costs nothing (anywhere else, it costs a Patience)');
  const aboveIn = { ...mimic({ tier: 'Standard', mass: 10 }), forms: [{ ...ref('greater_bed'), anySize: true }], activeFormIndex: 0 };
  ok(m.effectiveFormTier(m.getActiveForm(aboveIn), 'Standard') === 'Standard' && statsIn(aboveIn).penalties.formTier.plausibility === 0,
    '…nor one a tier above: it counts as your own size');
  ok(m.withStudyForms(mimic(), h).forms === h.studyForms && m.withStudyForms(mimic(), null).forms[0].formId === 'apex_watchtower',
    "the game plays the hunt in the borrowed forms; the mimic's own are untouched");

  // ---------- the Author's entry ----------
  const author = h.party.find((a) => a.name === 'The Author');
  const withAuthor = (room, entry = 0) => ({ ...h, party: [{ ...author, location: room }], creatures: [], entry, suspicion: 0 });
  const t = new m.Turn(withAuthor(h.mimicRoom), m.withStudyForms(mimic(), h), opts);
  t.endTurn();
  ok(t.hunt.entry === 1 && t.log.some((l) => l.message.includes('writes another line')), 'sharing a room, the Author writes a line of the entry');
  const away = new m.Turn(withAuthor(study.rooms.find((r) => r !== h.mimicRoom)), m.withStudyForms(mimic(), h), opts);
  away.endTurn();
  ok((away.hunt.entry ?? 0) === 0, 'elsewhere, nothing');
  const last = new m.Turn(withAuthor(h.mimicRoom, study.study.entryLines - 1), m.withStudyForms(mimic(), h), opts);
  last.endTurn();
  ok(last.hunt.ending === 'discovered' && last.log.some((l) => l.message.includes('signs the entry')), `at ${study.study.entryLines} lines it's written, and you're found out`);

  // ---------- a rarely worn form fools him ----------
  const form = m.ALL_FORMS.find((f) => f.id === 'standard_wardrobe');
  const sharp = { ...author, discipline: 3, suspicion: 0 };
  const ctx = (authorFooled) => ({ location: study, mimicRoom: h.mimicRoom, form, mimic: { tier: 'Apex', currentAppearance: {} }, plausibility: 1, patience: 1, authorFooled });
  const passes = (fooledBy) => m.resolveStealth([sharp], ctx(fooledBy), () => 0.99).checks[0].result.success;
  ok(!passes(0) && passes(2), 'stealth: the Author, in a form he rarely sees you in, has less Discipline against it');
  const lured = (fooledBy) => {
    let wins = 0;
    for (let i = 0; i < 200; i++) {
      let n = i * 7919 + 11; const random = () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };
      const out = m.resolveLure([{ ...author, location: h.mimicRoom, isAttracted: false }], { location: study, mimicRoom: h.mimicRoom, range: 1, form, mimic: { baseAllure: 3, currentAppearance: {}, branchTier: null }, plausibility: 3, authorFooled: fooledBy }, random);
      if (out.party[0].isAttracted) wins++;
    }
    return wins;
  };
  const [plain, tricked] = [lured(0), lured(2)];
  ok(tricked > plain, `lure: the Author falls for it more often (${tricked} of 200, against ${plain})`);

  // ---------- Anansi is a name, not a kind of thing ----------
  const report = m.buildHuntReport({ ending: 'discovered', seed: 2, locationName: study.name, locationId: study.id, lastRoom: 'Reading Nook', formName: 'Pillow', tier: 'Apex', mimicName: 'Testy',
    bounty: false, peakSuspicion: 10, biggestMeal: null, party: [{ name: 'The Author', isConsumed: true }, { name: 'Anansi', isConsumed: false }], mimicsDevoured: 0, sank: false });
  const said = JSON.stringify(report);
  ok(said.includes('Anansi') && !/the Anansi/i.test(said), `the report names her as Anansi, never "the Anansi"`);

  // ---------- the Study tells its own end ----------
  const tell = (ending, party, over = {}) => m.buildHuntReport({ ending, seed: 4, locationName: study.name, locationId: study.id, lastRoom: 'Writing Room', formName: 'Wardrobe', tier: 'Greater', mimicName: 'Testy',
    bounty: false, peakSuspicion: 7, biggestMeal: null, party, mimicsDevoured: 0, sank: false, entry: 5, ...over });
  const entry = tell('discovered', [{ name: 'The Author', isConsumed: false }, { name: 'Copyist', isConsumed: true }]);
  ok(entry.heading === 'The Codex of Forms · A New Entry' && entry.title === 'The Mimic Seen as a Wardrobe' && entry.signoff === 'The Author' && entry.stamp === 'Recorded',
    "found out: the Author's entry on you, written and signed");
  ok(tell('discovered', [{ name: 'The Author', isConsumed: true }]).signoff.includes('copyist'), '…finished from his notes by a copyist, if he was eaten');
  const unfinished = tell('cleared', [{ name: 'The Author', isConsumed: true }, { name: 'Copyist', isConsumed: true }]);
  ok(unfinished.kind === 'missing' && unfinished.fields.find((f) => f.label === 'Lines written').value === 'Five of eight' && unfinished.body.length === 6,
    'nobody left: the entry, as far as he got (five lines), and a blank page');
  const story = tell('cleared', [{ name: 'The Author', isConsumed: true }, { name: 'Anansi', isConsumed: false, fled: true }]);
  ok(story.kind === 'verse' && story.heading === "One of Anansi's Stories" && story.signoff.includes('says Anansi'), 'someone got away: the story, as Anansi tells it');
  ok(tell('cleared', [{ name: 'The Author', isConsumed: true }, { name: 'Copyist', isConsumed: false, fled: true }]).signoff.includes("wasn't there"), "…even when he wasn't there");
  ok(tell('abandoned', [{ name: 'The Author', isConsumed: false }]).heading === 'A Note in the Margin', 'given up: a note in the margin');
  ok(['discovered', 'cleared', 'abandoned'].every((e) => !JSON.stringify(tell(e, [{ name: 'The Author', isConsumed: false }])).includes('undefined')), 'no gaps in any of them');
}
