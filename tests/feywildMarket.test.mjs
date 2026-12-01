// The Feywild Market: a rare location where the tiny folk are prey and everyone else is a buyer.
// Impress a buyer (lure them in without being seen through) and they buy you: most take you home
// and are eaten; the Traveling Merchant and the Hobgoblin Haggler, who come in about half the
// hunts, carry you off to the Curio Shop or the Goblin Market, and the hunt goes on there.
export default async function ({ gameData: m, ok }) {
  const loc = (id) => m.LOCATIONS.find((l) => l.id === id);
  const market = loc('feywild_market');
  const shop = loc('curio_shop');
  const goblins = loc('goblin_market');
  const ref = (formId) => ({ formId, name: formId, tier: m.ALL_FORMS.find((f) => f.id === formId).tier, learned: true });
  const mimic = (over = {}) => ({
    id: 'mimic', name: 'Testy', startingType: 'Minor', tier: 'Minor', mass: 3, branchTier: null, timeTearCounter: 0, soldToMerchant: false, soldToHaggler: false,
    plausibility: 3, adhesion: 3, patience: 3, baseAllure: 3, digestiveCapacity: 8, assimilationPoints: 0, forms: [ref('minor_jewelry_box')], activeFormIndex: 0,
    currentAppearance: {}, learnedMaterials: [], learnedTraits: [], rareLocation: null, burnedLocations: [], burnedForms: [],
    adventurersMet: [], adventurersEaten: [], formsUsed: [], formHuntCounts: {}, locationHuntCounts: {}, huntsSurvived: 0, huntsFailed: 0, closestCall: 0,
    conversions: 0, mimicsConsumed: 0, partyMembersEaten: 0, biggestMeal: null, giantsConsumedWhole: [], titanicFeastReached: false, downWithTheShipReached: false, lifetimeApEarned: 0,
    ...over,
  });
  const still = { random: () => m.STAY_CHANCE / 2, now: new Date('2026-11-20T12:00:00Z') };
  const said = (r, text) => r.log.some((l) => l.message.includes(text));
  const T = (name) => m.ADVENTURER_TEMPLATES.find((t) => t.name === name);
  const member = (name, room, over = {}) => ({ ...T(name), id: name, suspicion: 0, isAlive: true, isConsumed: false, isAttracted: false, location: room, ...over });
  const at = (over = {}) => ({ ...m.beginHunt(mimic(), market, 'Glimmer Stalls', { ...still, random: () => 0.99 }).hunt, party: [], creatures: [], ...over });

  // ---------- the place ----------
  ok(market.rare && market.minTier === 'Minor' && market.maxTier === 'Apex' && market.exclusiveRoster, 'a rare location for every tier, Minor to Apex, with its own roster');
  const { closesAt } = market.market;
  const stays = market.market.visitors[0].stays;
  ok(market.market.allure === -2 && closesAt > 0 && !m.LOCATIONS.some((l) => l.market && l.id !== 'feywild_market'), `nobody here is easy to impress (−2 allure), and it closes at dawn on turn ${closesAt}`);
  const roster = m.ADVENTURER_TEMPLATES.filter((t) => t.locations?.includes('feywild_market'));
  const tiny = roster.filter((t) => t.tiny).map((t) => t.name).sort().join();
  ok(tiny === 'Brownie Tinker,Pixie Trader,Sprite Courier', 'three tiny folk: the Pixie Trader, Sprite Courier and Brownie Tinker');
  ok(roster.filter((t) => !t.tiny).length === 7 && market.market.visitors.map((v) => v.name).join() === 'Traveling Merchant,Hobgoblin Haggler',
    '…and seven buyers, two of them the visitors: the Traveling Merchant and the Hobgoblin Haggler');
  ok(market.market.visitors.every((v) => v.chance === 0.5), 'each visitor comes in about half the hunts');
  ok(market.market.visitors.every((v) => m.isHiddenAdventurer(T(v.name))) && roster.filter((t) => !market.market.visitors.some((v) => v.name === t.name)).every((t) => !m.isHiddenAdventurer(t)),
    "the visitors are hidden (out of Connoisseur: they're only eaten after carrying you off); the market's own aren't");
  const away = m.ADVENTURER_TEMPLATES.filter((t) => t.locations?.some((l) => l === 'curio_shop' || l === 'goblin_market'));
  ok(away.length === 8 && away.every(m.isHiddenAdventurer), "the Curio Shop's and Goblin Market's people: hidden too, out of Connoisseur");

  // ---------- reaching the carried-off places ----------
  for (const place of [shop, goblins]) {
    ok(place.carriedFrom === 'feywild_market' && !m.isLocationAvailable(place, 'Apex', 60, null) && !place.rare, `${place.name}: never on the hunting grounds, never a rare draw`);
  }
  ok(!m.codexLocations([mimic()]).some((l) => l.carriedFrom) && m.codexLocations([mimic({ locationHuntCounts: { curio_shop: 1 } })]).some((l) => l.id === 'curio_shop'),
    'and not in the Codex until a mimic has been carried there');
  ok(m.locationGroup(shop) === 'carried', '…where they go under Carried Off');

  // ---------- prey and buyers ----------
  const minor = mimic();
  ok(!m.needsPartialBites(minor, T('Pixie Trader')) && m.needsPartialBites(minor, T('Elven Silk-Seller')), 'a Minor mimic swallows the tiny folk whole (anyone else, it would have to bite)');
  const lured = [member('Pixie Trader', 'Glimmer Stalls', { isAttracted: true }), member('Elven Silk-Seller', 'Glimmer Stalls', { isAttracted: true })];
  ok(m.strikeCandidates(lured, 'Glimmer Stalls', false, market).map((a) => a.name).join() === 'Pixie Trader', 'only the tiny folk can be struck here: the rest are buyers');
  ok(m.strikeCandidates(lured, 'Glimmer Stalls', false, shop).length === 2, '…anywhere else, anyone lured can be');
  const pixie = m.strike(at({ party: [member('Pixie Trader', 'Glimmer Stalls', { isAttracted: true })] }), minor, { ...still, random: () => 0 });
  ok(said(pixie, 'Pixie Trader has been consumed!') && pixie.hunt.party[0].isConsumed, '…and a Minor mimic swallows a pixie whole');

  // Lures: −2 allure here, and discerning buyers, so the look has to be what they want
  const lureRate = (location, name, appearance = {}) => {
    let hits = 0;
    for (let i = 0; i < 3000; i++) {
      const r = m.resolveLure([member(name, 'Moonlit Fountain')], { location, mimicRoom: 'Glimmer Stalls', range: 2, form: m.ALL_FORMS.find((f) => f.id === 'minor_boot'), mimic: { ...minor, currentAppearance: appearance }, plausibility: 3 });
      if (r.arrivals.length) hits++;
    }
    return hits / 3000;
  };
  const { market: _, ...plain } = market;
  const here = lureRate(market, 'Fey Noble');
  const there = lureRate(plain, 'Fey Noble');
  ok(here < there - 0.15, `luring is harder here (the Fey Noble: ${(here * 100).toFixed(0)}% against ${(there * 100).toFixed(0)}% without the −2)`);
  const dressed = lureRate(market, 'Fey Noble', { primaryMaterials: ['Gold'], surfaceTraits: ['Gilded'], symbolicTraits: ['Heraldic Crest'] });
  ok(here < 0.5 && dressed > here + 0.25, `…so the look matters: the Fey Noble, ${(here * 100).toFixed(0)}% for a plain boot, ${(dressed * 100).toFixed(0)}% for gold, gilded and crested`);

  // ---------- the visitors ----------
  ok(m.rollMarketVisitors(market, () => 0).map((v) => `${v.name}@${v.arrive}-${v.leave}`).join() === `Traveling Merchant@3-${3 + stays},Hobgoblin Haggler@3-${3 + stays}`, 'both can come to the same market');
  ok(m.rollMarketVisitors(market, () => 0.99).length === 0, '…or neither');
  let merchants = 0;
  for (let i = 0; i < 4000; i++) if (m.rollMarketVisitors(market).some((v) => v.name === 'Traveling Merchant')) merchants++;
  ok(Math.abs(merchants / 4000 - 0.5) < 0.04, `the merchant comes to about half the markets (${((merchants / 4000) * 100).toFixed(0)}%)`);
  ok(!m.generateParty(market, 'Apex', 60).some((a) => ['Traveling Merchant', 'Hobgoblin Haggler'].includes(a.name)), "the visitors never come in the ordinary party draw");
  const schedule = [{ name: 'Traveling Merchant', arrive: 4, leave: 4 + stays }];
  const arrives = m.wait(at({ turn: 3, marketVisitors: schedule }), minor, still);
  const cart = arrives.hunt.party.find((a) => a.name === 'Traveling Merchant');
  ok(cart?.location === 'Mushroom-Ring Gate' && said(arrives, 'the Traveling Merchant, come to buy curiosities') && arrives.character.adventurersMet.includes('Traveling Merchant'),
    'the merchant turns up on his turn, at the Mushroom-Ring Gate');
  const leaves = m.wait({ ...arrives.hunt, turn: 3 + stays }, minor, still);
  ok(!m.stillInHunt(leaves.hunt.party.find((a) => a.name === 'Traveling Merchant')) && said(leaves, 'packs up and leaves the market'), `…and leaves ${stays} turns later`);

  // ---------- being bought ----------
  const home = m.lure(at({ party: [member('Lost Mortal', 'Glimmer Stalls', { isAttracted: true }), member('Satyr Piper', 'Toadstool Tavern')] }), minor, still);
  ok(home.hunt.marketEnd === 'boughtHome' && said(home, "You've been bought!") && home.hunt.party[0].isConsumed && home.character.adventurersEaten.includes('Lost Mortal'),
    'a buyer impressed in your room buys you, takes you home, and is eaten');
  ok(home.character.assimilationPoints > 0 && m.huntCleared(home.hunt) && home.character.huntsSurvived === 1, '…a meal, and the hunt is over (survived)');

  const toShop = m.lure(at({ party: [member('Lost Mortal', 'Glimmer Stalls', { isAttracted: true }), member('Traveling Merchant', 'Glimmer Stalls', { isAttracted: true })] }), minor, still);
  const h = toShop.hunt;
  ok(h.location.id === 'curio_shop' && h.mimicRoom === 'Back Room' && h.carriedOffBy === 'Traveling Merchant' && h.suspicion === 0,
    'bought by the Traveling Merchant (a visitor comes first): carried off to his shop, set down in the Back Room, suspicion fresh');
  ok(h.party[0].name === 'Traveling Merchant' && h.party[0].location === "Appraiser's Desk" && h.party.slice(1).every((a) => a.locations?.includes('curio_shop')) && h.party.length >= 4,
    "…where he's at his desk, among the shop's own people");
  ok(toShop.character.soldToMerchant && toShop.character.locationHuntCounts.curio_shop === 1 && said(toShop, 'Caveat Emptor!') && !m.huntCleared(h),
    '…Caveat Emptor, the shop is found, and the hunt goes on');
  ok(m.ACHIEVEMENTS.find((a) => a.id === 'caveatEmptor').isEarned(toShop.character), '…the achievement is earned');

  const below = m.lure(at({ party: [member('Hobgoblin Haggler', 'Glimmer Stalls', { isAttracted: true })] }), minor, still);
  ok(below.hunt.location.id === 'goblin_market' && below.hunt.mimicRoom === "Haggler's Stall" && below.character.soldToHaggler && said(below, 'Hot Goods!'),
    'bought by the Hobgoblin Haggler: carried down to the Goblin Market, onto his stall. Hot Goods');
  ok(m.ACHIEVEMENTS.find((a) => a.id === 'hotGoods').isEarned(below.character), '…the achievement is earned');
  ok(m.canStrike({ ...below.hunt, party: below.hunt.party.map((a) => ({ ...a, isAttracted: true, location: "Haggler's Stall" })) }), "down there, the usual rules: anyone lured can be struck");

  // ---------- bounty hunters and rival mimics ----------
  const greater = mimic({ tier: 'Greater', mass: 36, forms: [ref('greater_grandfather_clock')] });
  let bounties = 0, rivalsAtMarket = 0;
  for (let i = 0; i < 300; i++) {
    const start = m.beginHunt(greater, market, 'Glimmer Stalls', { now: still.now });
    if (start.hunt.bounty) bounties++;
    if (start.hunt.rivals.length) rivalsAtMarket++;
  }
  ok(bounties === 0 && rivalsAtMarket === 0, 'no bounty hunters at the market, and no rival mimics (even for a big, famous mimic)');
  const carried = (random) => m.lure(at({ party: [member('Traveling Merchant', 'Glimmer Stalls', { isAttracted: true })] }), greater, { ...still, random });
  const withRival = carried(() => 0);
  ok(withRival.hunt.location.id === 'curio_shop' && withRival.hunt.rivals.length === 1 && withRival.hunt.rivals[0].room !== withRival.hunt.mimicRoom && said(withRival, 'Another predator lurks nearby'),
    'carried off to the Curio Shop, a rival mimic may be lurking there (as in an ordinary hunt)');
  ok(carried(() => 0.99).hunt.rivals.length === 0, '…or not');
  ok(m.lure(at({ party: [member('Traveling Merchant', 'Glimmer Stalls', { isAttracted: true })] }), minor, { ...still, random: () => 0 }).hunt.rivals.length === 0, '…and never for a mimic below Greater, as anywhere else');
  ok(!withRival.hunt.bounty && withRival.hunt.party.every((a) => !a.isMimicHunter), '…but never bounty hunters: the party is the place\'s own');

  // ---------- dawn ----------
  const dawn = m.wait(at({ turn: closesAt - 1, party: [member('Fey Noble', 'Moonlit Fountain')] }), minor, still);
  ok(dawn.hunt.marketEnd === 'closed' && m.huntCleared(dawn.hunt) && said(dawn, 'Nobody bought you.'), 'at dawn the market closes: the hunt is over');
  const bored = m.wait(at({ turn: 2, actionCount: m.ACTION_LIMIT - 1, party: [member('Fey Noble', 'Moonlit Fountain')] }), minor, still);
  ok(!bored.hunt.ending, 'nobody gets bored and leaves: the market is open until dawn');
}
