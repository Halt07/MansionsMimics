// The Endless Library: a rare location whose rooms rearrange themselves every few turns, without
// warning, following one of three patterns. The Warlock never leaves his study, which is only
// connected in one arrangement of each pattern, and only through rooms you have to be in at the
// right times. Eat him for Forbidden Knowledge.
export default async function ({ gameData: m, ok }) {
  const loc = m.LOCATIONS.find((l) => l.id === 'endless_library');
  const lib = loc.library;
  const STUDY = lib.study;
  const ref = (formId) => ({ formId, name: formId, tier: m.ALL_FORMS.find((f) => f.id === formId).tier, learned: true });
  const mimic = (over = {}) => ({
    id: 'mimic', name: 'Testy', startingType: 'Minor', tier: 'Greater', mass: 15, branchTier: null, timeTearCounter: 0, warlockEaten: false,
    plausibility: 4, adhesion: 5, patience: 4, baseAllure: 3, digestiveCapacity: 8, assimilationPoints: 0, forms: [ref('standard_bookshelf')], activeFormIndex: 0,
    currentAppearance: {}, learnedMaterials: [], learnedTraits: [], rareLocation: null, burnedLocations: [], burnedForms: [],
    adventurersMet: [], adventurersEaten: [], formsUsed: [], formHuntCounts: {}, locationHuntCounts: {}, huntsSurvived: 0, huntsFailed: 0, closestCall: 0,
    conversions: 0, mimicsConsumed: 0, partyMembersEaten: 0, biggestMeal: null, giantsConsumedWhole: [], titanicFeastReached: false, downWithTheShipReached: false, lifetimeApEarned: 0,
    ...over,
  });
  const still = { random: () => m.STAY_CHANCE / 2, now: new Date('2026-11-20T12:00:00Z') };
  const said = (r, text) => r.log.some((l) => l.message.includes(text));

  // ---------- the place ----------
  ok(loc.rare && loc.minTier === 'Greater' && loc.maxTier === 'Apex' && loc.magicUsersOnly && loc.rooms.length === 9, 'a rare location, Greater to Apex, nine rooms, magic users only (like the Old Academy)');
  ok(loc.actionLimit === 30 && lib.every.join('-') === '2-10', 'restless readers (they leave after 30 actions without a meal), and the rooms move every 2–10 turns');
  const own = m.ADVENTURER_TEMPLATES.filter((t) => t.locations?.length === 1 && t.locations[0] === 'endless_library').map((t) => t.name).sort().join();
  ok(own === 'Head Librarian,Lost Reader,Warlock of the Stacks', 'its own three: the Warlock of the Stacks, the Head Librarian and the Lost Reader');
  ok(m.ADVENTURER_TEMPLATES.find((t) => t.name === lib.warlock).stationary && loc.alwaysIncludes.includes(lib.warlock), 'the Warlock is always there, and never leaves his study');

  // ---------- the patterns ----------
  ok(lib.patterns.length === 3 && lib.patterns.every((p) => p.length === 4), 'three patterns, each a cycle of four arrangements');
  const linked = (a, x, y) => a.links.some(([p, q]) => (p === x && q === y) || (p === y && q === x));
  const exits = (a, room) => a.links.filter(([p, q]) => p === room || q === room).map(([p, q]) => (p === room ? q : p));
  const near = (a, x, y) => Math.abs(a.cells[x][0] - a.cells[y][0]) + Math.abs(a.cells[x][1] - a.cells[y][1]) === 1;
  const chains = [];
  lib.patterns.forEach((pattern, i) => {
    const n = i + 1;
    const cellsOk = pattern.every((a) => loc.rooms.every((r) => a.cells[r]) && new Set(Object.values(a.cells).map((c) => c.join())).size === 9
      && Object.values(a.cells).every(([c, r]) => c >= 0 && c < 3 && r >= 0 && r < 3));
    ok(cellsOk, `pattern ${n}: every arrangement fills the 3×3 grid, one room to a cell`);

    // The study: one connection, in one arrangement
    const open = pattern.map((a, j) => ({ a, j, out: exits(a, STUDY) })).filter((x) => x.out.length > 0);
    ok(open.length === 1 && open[0].out.length === 1, `pattern ${n}: the Warlock's study has one connection, in just one arrangement`);
    const { a: openA } = open[0];
    const door = open[0].out[0];
    const where = openA.cells[STUDY].join();
    if (i === 0) ok(where === '1,1' && near(openA, STUDY, door), 'pattern 1: when it opens, the study is in the middle, through a door');
    if (i === 1) ok(where === '2,0' && near(openA, STUDY, door), 'pattern 2: when it opens, the study is in the top right, through a door');
    if (i === 2) ok(where === '2,0' && openA.cells[door].join() === '0,2', 'pattern 3: when it opens, the study is in the top right, up a secret stair from the far corner');
    // Every other connection is a door between rooms side by side
    ok(pattern.every((a) => a.links.every(([x, y]) => near(a, x, y) || (i === 2 && [x, y].includes(STUDY)))), `pattern ${n}: every other connection is a door between rooms side by side`);

    // The way in: a chain of rooms, each reachable only from the one before
    const all = (room) => [...new Set(pattern.flatMap((a) => exits(a, room)))];
    const chain = [STUDY];
    for (;;) {
      const next = all(chain[chain.length - 1]).filter((r) => !chain.includes(r));
      if (next.length !== 1) break;
      chain.push(next[0]);
    }
    const route = chain.slice(1).reverse();
    chains.push(route.length);
    const entry = route[0];
    const intoChain = route[1] ?? STUDY;
    const fromOutside = (a) => exits(a, entry).some((r) => !chain.includes(r));
    ok(pattern.every((a) => !(fromOutside(a) && linked(a, entry, intoChain))),
      `pattern ${n}: the way in is through ${route.join(', then the ')}, and you can't walk straight through: ${entry} never opens both ways at once`);

    // No dead ends for long: every room but the study has a way out in all but one arrangement, never two in a row
    const stuck = loc.rooms.filter((r) => r !== STUDY).filter((r) => {
      const shut = pattern.map((a) => exits(a, r).length === 0);
      return shut.filter(Boolean).length > 1 || shut.some((s, j) => s && shut[(j + 1) % shut.length]);
    });
    ok(stuck.length === 0, `pattern ${n}: a room may have no way out for one arrangement, never longer${stuck.length ? ` (${stuck.join(', ')})` : ''}`);

    // The rest of the library hangs together in every arrangement
    const split = pattern.filter((a) => {
      const rest = loc.rooms.filter((r) => !chain.includes(r) && exits(a, r).length > 0);
      const seen = new Set([rest[0]]);
      const todo = [rest[0]];
      while (todo.length) for (const x of exits(a, todo.pop())) if (rest.includes(x) && !seen.has(x)) { seen.add(x); todo.push(x); }
      return seen.size !== rest.length;
    });
    ok(split.length === 0, `pattern ${n}: outside the way in, every room can reach every other`);

    // And it can be done: from the entrance in the first arrangement, moving or waiting, the study can be reached
    const key = (r, j) => `${r}@${j}`;
    const seen = new Set([key(lib.entrance, 0)]);
    const todo = [[lib.entrance, 0]];
    let found = false;
    while (todo.length && !found) {
      const [r, j] = todo.shift();
      const nj = (j + 1) % 4;
      for (const [nr, s] of [[r, nj], ...exits(pattern[j], r).map((x) => [x, j])]) {
        if (nr === STUDY) found = true;
        if (!seen.has(key(nr, s))) { seen.add(key(nr, s)); todo.push([nr, s]); }
      }
    }
    ok(found, `pattern ${n}: from the entrance, the study can be reached`);
  });
  ok(chains.slice().sort().join() === '2,2,3', `two patterns go through two rooms on the way in, one through three (${chains.join(', ')})`);

  // ---------- a hunt ----------
  let patterns = new Set();
  for (let i = 0; i < 60; i++) {
    const start = m.beginHunt(mimic(), loc, 'Reading Room', { now: still.now });
    const { hunt } = start;
    const fine = hunt.mimicRoom === lib.entrance && hunt.library.stage === 0 && hunt.library.shiftAt >= 2 && hunt.library.shiftAt <= 10
      && hunt.party.find((a) => a.name === lib.warlock)?.location === STUDY && hunt.party.filter((a) => a.location === STUDY).length === 1
      && hunt.location.layout === lib.patterns[hunt.library.pattern][0].cells;
    if (!fine) { ok(false, `hunt ${i}: ${hunt.mimicRoom}, ${JSON.stringify(hunt.library)}, ${hunt.party.map((a) => `${a.name}@${a.location}`).join(', ')}`); break; }
    patterns.add(hunt.library.pattern);
  }
  ok(patterns.size === 3, 'every hunt starts at the entrance (whatever room was picked), in one of the three patterns, the Warlock alone in his study, the next shift 2–10 turns off');
  ok(m.openRooms(loc).join() === lib.entrance, 'and the entrance is the only room offered to start in');

  const start = m.beginHunt(mimic(), loc, lib.entrance, still).hunt;
  const quiet = m.wait({ ...start, party: [], creatures: [], library: { ...start.library, shiftAt: 5 }, turn: 3 }, mimic(), still);
  ok(quiet.hunt.library.stage === 0 && !said(quiet, 'rearranges itself'), 'no warning before it moves');
  const shifted = m.wait({ ...start, party: [], creatures: [], library: { pattern: 1, stage: 3, shiftAt: 5 }, turn: 4 }, mimic(), still);
  ok(shifted.hunt.library.stage === 0 && shifted.hunt.location.layout === lib.patterns[1][0].cells && said(shifted, 'The library rearranges itself around you'),
    'on its turn it moves on (round to the start of the cycle after the last)');
  const gap = shifted.hunt.library.shiftAt - 5;
  ok(gap >= 2 && gap <= 10, `…and the next move is 2–10 turns later (${gap})`);
  ok(m.getAdjacentRooms(shifted.hunt.location, lib.entrance).join() === m.getAdjacentRooms(m.libraryView(loc, 1, 0), lib.entrance).join(), 'the doors are the new arrangement\'s');

  const bored = m.wait({ ...start, party: [{ ...start.party[0], location: 'Reading Room' }], creatures: [], actionCount: 29 }, mimic(), still);
  ok(bored.hunt.ending === 'abandoned' && said(bored, 'After 30 uneventful turns'), 'the readers leave after 30 actions without a meal');

  // ---------- the Warlock ----------
  const warlock = { ...m.ADVENTURER_TEMPLATES.find((t) => t.name === lib.warlock), id: 'w', suspicion: 0, isAlive: true, isConsumed: false, isAttracted: true, location: STUDY };
  const reader = { ...m.ADVENTURER_TEMPLATES.find((t) => t.name === 'Lost Reader'), id: 'r', suspicion: 0, isAlive: true, isConsumed: false, isAttracted: false, location: 'Reading Room' };
  const eaten = m.strike({ ...start, mimicRoom: STUDY, party: [warlock, reader], creatures: [] }, mimic(), { ...still, random: () => 0 });
  ok(eaten.hunt.warlockEaten && eaten.character.warlockEaten && said(eaten, 'Forbidden Knowledge!') && m.huntCleared(eaten.hunt) && eaten.character.huntsSurvived === 1,
    'eat the Warlock in his study: Forbidden Knowledge, and the hunt is over (a success)');
  ok(m.ACHIEVEMENTS.find((a) => a.id === 'forbiddenKnowledge').isEarned(eaten.character), '…the achievement is earned');
}
