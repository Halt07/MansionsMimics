// The hunt's status strips (src/components/game/hunt/LocationBanners.tsx), with React Testing
// Library from real hunts: one per thing going on at the location, and the party growing restless.
// Each check reads what the strips say, as the page has it (textContent).
import { setup, mimic } from './screen.mjs';

export default async function ({ gameData: m, load, ok }) {
  const s = await setup(load);
  const { default: LocationBanners } = await load('/src/components/game/hunt/LocationBanners.tsx');
  const opts = { random: () => 0.5, now: new Date('2026-05-15T12:00:00Z') };
  const loc = (id) => m.LOCATIONS.find((l) => l.id === id);
  const start = (id, room = loc(id).rooms[0], character = mimic()) => m.beginHunt(character, loc(id), room, opts).hunt;
  const banners = (hunt, { character = mimic(), huntOver = false } = {}) =>
    s.showInHunt(LocationBanners, {}, s.huntState(character, hunt, { huntOver })).container.textContent;

  // ---------- an ordinary hunt ----------
  const manor = start('manor');
  ok(banners(manor) === '', 'an ordinary location, early on: no banners');
  const restless = { ...manor, actionCount: m.ACTION_LIMIT - m.ACTION_WARNING };
  ok(banners(restless).includes(`⏳ ${m.ACTION_WARNING} actions remaining`), `${m.ACTION_WARNING} actions from the limit, the party grows restless`);
  ok(banners({ ...manor, actionCount: m.ACTION_LIMIT - m.ACTION_WARNING - 1 }) === '', '…not a moment before');
  ok(banners({ ...manor, actionCount: m.ACTION_LIMIT - 1 }).includes('⏳ 1 action remaining'), '…down to the last action (singular)');

  // ---------- rival mimics ----------
  const rival = (over) => ({ id: 'r', kind: 'lone', room: manor.party[0].location, revealed: false, consumed: false, clueGiven: false, disguise: { name: 'Barrel', icon: '🛢️' }, ...over });
  ok(banners({ ...manor, rivals: [rival()] }).includes('A presence lurks... Wait and observe.'), 'a hidden rival: something lurks');
  ok(banners({ ...manor, rivals: [rival({ clueGiven: true })] }).includes('Track the predator'), "once it's eaten someone: track it");
  ok(banners({ ...manor, rivals: [rival({ revealed: true })] }).includes(`is exposed in the ${manor.party[0].location}. Strike to devour it!`), "exposed: where it is");
  ok(banners({ ...manor, rivals: [rival({ consumed: true })] }) === '', 'eaten: the banner goes');

  // ---------- the Sinking Ship ----------
  const ship = start('sinking_ship');
  const total = loc('sinking_ship').sinkingTurns;
  ok(banners(ship).includes(`🌊 ${total} turns until she goes under`), 'the ship counts down from the start');
  ok(banners({ ...ship, turn: total - 1 }).includes('🌊 1 turn until she goes under'), '…to the last turn');
  ok(!banners(ship, { huntOver: true }).includes('goes under'), 'once the hunt is won, the location banners go');

  // ---------- Spell or Sweet Street ----------
  const street = loc('spell_or_sweet_street');
  const house = street.procession.order[0];
  const asChest = banners(start('spell_or_sweet_street', house));
  ok(asChest.includes("As a Chest, you've got sweets"), 'a Chest answers the door with sweets');
  const crate = mimic({ forms: [{ formId: 'lesser_crate', name: 'Crate', tier: 'Lesser', learned: true }] });
  const asCrate = banners(start('spell_or_sweet_street', house, crate), { character: crate });
  ok(asCrate.includes("Nobody's answering at your house"), "…a Crate doesn't, and gets pranked");
  const answerers = street.procession.sweets.map((id) => m.ALL_FORMS.find((f) => f.id === id).name);
  ok(answerers.every((name) => asCrate.includes(name)), `…and it names every form that does answer (${answerers.join(', ')})`);
  const green = street.rooms.find((r) => !street.procession.order.includes(r));
  ok(banners(start('spell_or_sweet_street', green)).includes(`You're out on the ${green}: nobody knocks here`), 'out on the green, nobody knocks');

  // ---------- the Founders' Fair ----------
  const fair = start('founders_fair');
  const every = loc('founders_fair').fireworks.every;
  ok(banners(fair).includes(`The next volley goes up in ${every} turns.`), 'fireworks: when the next volley goes up');
  const room = fair.mimicRoom;
  const volley = banners({ ...fair, fireworksRoom: room });
  ok(volley.includes(`Everyone in the ${m.distractedRooms(loc('founders_fair'), room).join(', ')} is looking up`), '…then who is looking up');
  ok(volley.includes('you can Strike anyone in your room without luring them first'), '…and, over your own room, that you can strike unlured');
  ok(!banners(fair).includes('crate under the fireworks'), 'as a Chest: no rummage warning');
  const crateFair = banners(start('founders_fair', undefined, crate), { character: crate });
  ok(crateFair.includes('a crate under the fireworks will get opened'), 'as a crate: a warning about the rummage');

  // ---------- the Tear in Time: the eruption's warning ----------
  const tear = start('tear_in_time', 'The Tear', mimic({ tier: 'Apex', mass: 60, branchTier: 'Primordial' }));
  ok(!banners({ ...tear, turn: 2, eruptionTurn: 5 }).includes('about to erupt'), 'the Tear: no word of the eruption until it\'s close (a surprise)');
  ok(banners({ ...tear, turn: 4, eruptionTurn: 5 }).includes('The Smoking Slopes are about to erupt!'), '…then, the turn before, a warning');
  ok(!banners({ ...tear, turn: 4, eruptionTurn: null }).includes('about to erupt'), '…and nothing once it\'s done (or if it never comes)');

  const gooey = { ...tear, mimicRoom: 'Tar Pits', party: [{ ...tear.party[0], location: 'Tar Pits', tarStuck: 1 }, ...tear.party.slice(1)] };
  ok(banners(gooey).includes(`${tear.party[0].name} (2 turns until they sink)`) && banners(gooey).includes("They can't get away"), 'someone stuck in the tar: who, how long they have, and that they can\'t get away');
  ok(!banners(tear).includes('Stuck in the'), '…and no strip when nobody is stuck');

  // ---------- the Long After: the dig ----------
  const ruinHunt = start('the_long_after', 'Jungle Camp', mimic({ tier: 'Apex', mass: 60, branchTier: 'Eternal' }));
  ok(banners(ruinHunt).includes('The dig: 4 rooms still sealed') && banners(ruinHunt).includes('The next one opens in 4 turns'), 'the Long After: how many rooms are still sealed, and when the next opens');
  ok(banners({ ...ruinHunt, party: [{ ...ruinHunt.party[0], name: 'The Curator' }] }).includes('The Curator is overseeing it, and will leave once the last room is open'), '…and that the Curator is there, until it\'s done');
  ok(!banners({ ...ruinHunt, sealedRooms: [] }).includes('The dig'), '…and nothing once the whole court is open');

  // ---------- the Hollow Court: the siege and the walls ----------
  const court = start('hollow_court', 'Throne Hall', mimic({ tier: 'Apex', mass: 100, branchTier: 'Sovereign' }));
  const serpent = court.party.find((p) => p.name === 'Moat Serpent');
  ok(banners(court).includes('The siege: wave 1 of 5') && banners(court).includes('It storms the Gatehouse in 5 turns'), 'the Hollow Court: the next wave, and when it storms the gate');
  ok(banners({ ...court, wavesArrived: 4, turn: 22 }).includes('wave 5 of 5 (the last)') && banners({ ...court, wavesArrived: 4, turn: 22 }).includes('The Siege Champion leads it'), '…and who leads the last');
  ok(banners(court).includes(`battering the wall into the ${loc('hollow_court').breach.walls[serpent.location]}`) && banners(court).includes('breaks through in 10 turns'), 'a Serpent battering its wall: which, and how long it will hold');
  ok(banners({ ...court, breached: [serpent.location] }).includes('is down') && !banners({ ...court, breached: [serpent.location] }).includes('battering'), '…and once it\'s down, that it is');

  // ---------- Stargazers' Hill ----------
  const hill = start('stargazers_hill');
  ok(banners(hill).includes(`The next one should fall in ${loc('stargazers_hill').starfall.every} turns.`), 'stars: when the next one falls');
  ok(banners({ ...hill, starFragment: 'Stone Circle' }).includes('A fragment glows in the Stone Circle.'), '…then where it lies');

  // ---------- the Snowbound Lodge ----------
  const lodge = start('snowbound_lodge');
  const snow = loc('snowbound_lodge').snowbound;
  ok(banners(lodge).includes(`The ${snow.hearth} warms whoever walks in; the ${snow.cold.join(' and ')} chill them.`), 'snowed in: where it is warm and cold');
  ok(banners({ ...lodge, party: lodge.party.map((a, i) => (i === 0 ? { ...a, isFrozen: true, isAlive: false } : a)) }).includes('1 frozen solid so far.'), '…and how many have frozen');
  ok(!banners({ ...lodge, actionCount: m.ACTION_LIMIT - 1 }).includes('actions remaining'), "snowed in, the party can't get bored and leave");

  // ---------- the Traveling Caravan ----------
  const road = start('traveling_caravan', 'Lead Wagon');
  ok(banners(road).includes('🐴 Hollowbrook: the caravan leaves in 8 turns') && banners(road).includes("You're aboard a wagon."), 'the caravan: when it leaves the stop, and that you\'re aboard');
  const off = { ...road, mimicRoom: road.caravanRooms[0], turn: 6 };
  ok(banners(off).includes('leaves in 2 turns') && banners(off).includes('Be aboard a wagon when it goes, or be left behind.'), '…a warning when you aren\'t');
  ok(banners({ ...road, turn: 9 }).includes('🛤️ On the road: the Camp Grounds in 4 turns') && banners({ ...road, turn: 44 }).includes('Lonmouth in 2 turns'), '…on the road, how far to the next stop, and at last to Lonmouth');
  ok(!banners({ ...road, actionCount: m.ACTION_LIMIT - 1 }).includes('actions remaining'), 'the caravan keeps its own schedule: nobody gets bored and leaves');

  // ---------- the Feywild Market ----------
  const fey = start('feywild_market');
  ok(banners(fey).includes(`🏮 The market closes at dawn, in ${loc('feywild_market').market.closesAt} turns`) && banners(fey).includes('Nobody here is easy to impress (-2 allure)'), 'the market: when it closes, and how buying works');
  const merchant = { ...m.ADVENTURER_TEMPLATES.find((t) => t.name === 'Traveling Merchant'), id: 'tm', suspicion: 0, isAlive: true, isConsumed: false, isAttracted: false, location: 'Moonlit Fountain' };
  const visited = { ...fey, turn: 6, party: [...fey.party, merchant], marketVisitors: [{ name: 'Traveling Merchant', arrive: 4, leave: 14 }] };
  ok(banners(visited).includes('🛒 The Traveling Merchant is in the Moonlit Fountain, and leaves in 8 turns.'), '…and where a visitor is, and how long they\'ll stay');
  ok(!banners({ ...fey, actionCount: m.ACTION_LIMIT - 1 }).includes('actions remaining'), 'open until dawn: nobody gets bored and leaves');

  // ---------- the Endless Library ----------
  const stacks = start('endless_library');
  ok(banners(stacks).includes('📚 The rooms never stay put') && !banners(stacks).includes('in 1 turn'), 'the library: its rooms move, with no countdown (no warning)');
  ok(banners({ ...stacks, actionCount: 14 }).includes('⏳ 16 actions remaining') === false && banners({ ...stacks, actionCount: 15 }).includes('⏳ 15 actions remaining'),
    '…and its restless readers: the warning comes at 15 actions left (half its 30)');
}
