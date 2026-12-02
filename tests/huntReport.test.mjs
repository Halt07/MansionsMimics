// End-of-hunt report: the right document for each ending, written from the hunt's own data.
export default async function ({ gameData: m, ok, log }) {
  const member = (name, extra = {}) => ({ name, isConsumed: false, ...extra });
  const base = {
    seed: 42, locationName: 'Abandoned Manor', lastRoom: 'Grand Foyer', formName: 'Coat Rack', tier: 'Standard',
    mimicName: 'Gristle', bounty: false, peakSuspicion: 3, biggestMeal: null, mimicsDevoured: 0, sank: false,
  };
  const text = (r) => [r.heading, r.title, r.subtitle ?? '', ...r.fields.map(f => `${f.label}: ${f.value}`),
    r.quote ? `${r.quote.text} ${r.quote.by}` : '', ...r.body, r.signoff ?? '', r.stamp ?? ''].join('\n');

  // Discovered: a Guild incident notice naming the place, the room and the disguise
  const found = m.buildHuntReport({
    ...base, ending: 'discovered', biggestMeal: { name: 'Greedy Rogue', ap: 4 },
    party: [member('Greedy Rogue', { isConsumed: true }), member('Paranoid Cleric', { fled: true }), member('Naive Bard')],
  });
  const foundText = text(found);
  log(foundText);
  ok(found.kind === 'incident', 'discovered: an incident notice');
  ok(foundText.includes('Abandoned Manor') && foundText.includes('Grand Foyer'), 'the notice names the location and the room');
  ok(foundText.includes('coat rack'), 'the notice describes the form it was wearing');
  ok(/One devoured/.test(foundText), 'casualties are counted in words');
  ok(foundText.includes('the Paranoid Cleric') && foundText.includes('the Naive Bard'), 'survivors are listed');
  ok(!!found.quote && ['the Paranoid Cleric', 'the Naive Bard'].includes(found.quote.by), 'the witness is a survivor');
  ok(!foundText.includes('Gristle'), "without a bounty, nobody knows the mimic's name");

  const wanted = m.buildHuntReport({ ...base, ending: 'discovered', bounty: true, party: [member('Monster Hunter')] });
  ok(wanted.title === 'Wanted' && text(wanted).includes('Gristle'), "a bounty hunt's notice is a Wanted poster, by name");

  // Cleared with survivors: a bard's verse in the spirit of "Three entered… One came out"
  const verse = m.buildHuntReport({
    ...base, ending: 'cleared', biggestMeal: { name: 'Greedy Rogue', ap: 4 },
    party: [member('Greedy Rogue', { isConsumed: true }), member('Wary Cutpurse', { isConsumed: true }), member('Paranoid Cleric', { fled: true })],
  });
  log(text(verse));
  ok(verse.kind === 'verse', 'cleared with survivors: a verse');
  ok(verse.body[0].startsWith('Three entered the Abandoned Manor.\nOne came out, insisting the coat rack'), 'the verse opens with who went in and who came out');
  ok(text(verse).includes('Greedy Rogue'), 'the verse mourns the biggest meal');

  // Companions don't count as party members going in
  const pets = m.buildHuntReport({ ...base, ending: 'cleared', party: [member('Ranger', { fled: true }), member('Wolf', { isCompanion: true, isConsumed: true })] });
  ok(pets.body[0].startsWith('One entered'), 'companions are not counted among those who entered');

  // Cleared with nobody left: a missing-party notice
  const gone = m.buildHuntReport({ ...base, ending: 'cleared', party: [member('Greedy Rogue', { isConsumed: true }), member('Naive Bard', { isDisappeared: true })] });
  ok(gone.kind === 'missing' && gone.title === 'Missing Party', 'cleared with no survivors: a missing-party notice');
  ok(text(gone).includes('Two went into the Abandoned Manor'), 'the missing notice counts the party');

  // Abandoned: tavern gossip, more rattled the closer they came
  const bored = m.buildHuntReport({ ...base, ending: 'abandoned', peakSuspicion: 1, party: [member('Naive Bard')] });
  const spooked = m.buildHuntReport({ ...base, ending: 'abandoned', peakSuspicion: 8, party: [member('Naive Bard')] });
  ok(bored.kind === 'gossip' && spooked.kind === 'gossip', 'abandoned: tavern gossip');
  ok(text(bored).includes('Dullest job') && !text(spooked).includes('Dullest job'), 'low suspicion: they found it dull');
  ok(/watching|pale/.test(text(spooked)), 'high suspicion: they are rattled');

  // The Sinking Ship's name doesn't get a doubled article
  const ship = m.buildHuntReport({ ...base, ending: 'cleared', locationName: 'The Sinking Ship', sank: true, party: [member('Ship\'s Captain', { fled: true })] });
  ok(!/the The|the the/i.test(text(ship)), 'no "the The Sinking Ship"');

  // Names that bring their own "The" (The Princess, The King) don't get a second one, in any telling
  const royals = (over) => [member('The Princess', over), member('The King', { fled: true })];
  const doubled = [];
  for (let seed = 0; seed < 40; seed++) {
    for (const locationId of [undefined, 'spell_or_sweet_street']) {
      for (const [ending, party] of [['discovered', royals({ isConsumed: true })], ['abandoned', royals({ isConsumed: true })], ['cleared', royals({ isConsumed: true })], ['cleared', [member('The Princess', { isConverted: true })]], ['cleared', [member('The Princess', { isConsumed: true })]]]) {
        const r = m.buildHuntReport({ ...base, seed, locationId, ending, party, biggestMeal: { name: 'The Princess', ap: 4 } });
        if (/the The|The The|a The /.test(text(r))) doubled.push(text(r));
      }
    }
  }
  ok(doubled.length === 0, `no "the The Princess" in any report${doubled.length ? `: ${doubled[0].match(/[^]{0,60}(the The|The The|a The ).{0,30}/s)?.[0]}` : ''}`);

  // Found out with someone frozen solid (the Lodge): they count as lost, not as nothing happening
  const seeds = Array.from({ length: 60 }, (_, i) => i);
  const iced = seeds.map((seed) => text(m.buildHuntReport({ ...base, seed, ending: 'discovered', peakSuspicion: 10,
    party: [member('Frail Scholar', { isFrozen: true }), member('Naive Bard')] })));
  ok(iced.every((t) => t.includes('One frozen solid')) && !iced.some((t) => t.includes('It never touched us')), 'someone frozen solid: counted among the losses, never "it never touched us"');
  const frozenThenEaten = text(m.buildHuntReport({ ...base, ending: 'discovered', party: [member('Frail Scholar', { isFrozen: true, isConsumed: true }), member('Naive Bard')] }));
  ok(frozenThenEaten.includes('One devoured') && !frozenThenEaten.includes('frozen solid'), '…frozen and then eaten: devoured');

  // The biggest meal: swallowed whole, or eaten a bite at a time
  const quotes = (biteAp) => seeds.map((seed) => m.buildHuntReport({ ...base, seed, ending: 'discovered', biggestMeal: { name: 'Greedy Rogue', ap: 4 },
    party: [member('Greedy Rogue', { isConsumed: true, biteAp }), member('Naive Bard')] }).quote?.text ?? '');
  const bitten = quotes(3);
  const swallowed = quotes(undefined);
  ok(bitten.some((q) => q.includes('a bite at a time')) && !bitten.some((q) => q.includes('whole')), 'eaten in bites: the witness never says it was taken whole');
  ok(swallowed.some((q) => q.includes('It took the Greedy Rogue whole')) && !swallowed.some((q) => q.includes('a bite at a time')), '…swallowed whole: they say so');

  // Same seed, same report; the seed varies the wording
  const again = m.buildHuntReport({ ...base, ending: 'discovered', biggestMeal: { name: 'Greedy Rogue', ap: 4 },
    party: [member('Greedy Rogue', { isConsumed: true }), member('Paranoid Cleric', { fled: true }), member('Naive Bard')] });
  ok(text(again) === foundText, 'the same seed always gives the same report');
  const titles = new Set(Array.from({ length: 40 }, (_, seed) => m.buildHuntReport({ ...base, seed, ending: 'discovered', party: [member('Naive Bard')] }).title));
  ok(titles.size > 1, 'different hunts get different wording');

  // Spell or Sweet Street tells it the village's way, by costume
  const street = { ...base, locationId: 'spell_or_sweet_street', locationName: 'Spell or Sweet Street', formName: 'Chest', lastRoom: "Baker's House" };
  const dressed = (costume, trueName, over = {}) => member(costume, { costume, trueName, ...over });
  const lane = [dressed('Dracula', 'Paranoid Cleric', { isConsumed: true }), dressed('Bedsheet Ghost', 'Naive Bard')];
  const caught = m.buildHuntReport({ ...street, ending: 'discovered', party: lane });
  ok(caught.kind === 'incident' && caught.heading.includes('Mayor') && /sweet|knock|doorstep/i.test(caught.title), `found out on the street: the Mayor cancels it ("${caught.title}")`);
  ok(text(caught).includes('Bedsheet Ghost') && !text(caught).includes('Naive Bard'), 'everyone is named by their costume, not who they really were');
  ok(text(caught).includes('chest') && text(caught).includes('not full of sweets'), 'the notice warns about the form on the doorstep');
  const quiet = m.buildHuntReport({ ...street, ending: 'cleared', party: lane.map((a) => ({ ...a, isConsumed: true })) });
  ok(quiet.kind === 'missing' && quiet.title === 'No More Spell or Sweeters', 'nobody home: "No More Spell or Sweeters"');
  ok(text(quiet).includes('a Dracula') && text(quiet).includes('sweet bags'), 'the missing notice lists their costumes and finds their sweet bags');
  ok(/prank|joke/.test(text(quiet)), 'the village half suspects a prank');
  const rhyme = m.buildHuntReport({ ...street, ending: 'cleared', biggestMeal: { name: 'Dracula', ap: 5 }, party: lane });
  ok(rhyme.kind === 'verse' && rhyme.heading === 'A Skipping Rhyme' && text(rhyme).includes('Spell or sweet'), 'someone got home: the children skip to a rhyme about it');
  ok(text(rhyme).includes("The Dracula knocked"), 'the rhyme remembers who went in and didn\'t come out');
  const gossip = m.buildHuntReport({ ...street, ending: 'abandoned', party: [dressed('Mummy', 'Naive Bard')] });
  ok(gossip.kind === 'gossip' && gossip.postedAt.includes('Baker'), 'gave up: talk at the baker\'s');

  // A real monster among them
  const wolf = dressed('Werewolf', 'Werewolf');
  const howl = m.buildHuntReport({ ...street, ending: 'cleared', party: [wolf, dressed('Witch', 'Hedge Witch', { isConsumed: true })] });
  ok(text(howl).includes('Not every one of them wore a mask'), 'a real monster who got away: "not every one of them wore a mask"');
  const ate = m.buildHuntReport({ ...street, ending: 'cleared', party: [{ ...wolf, isConsumed: true }, dressed('Witch', 'Hedge Witch', { isConsumed: true })] });
  ok(text(ate).includes('no person at all'), 'a real monster eaten: the search party found no person under that costume');
  const toldBy = m.buildHuntReport({ ...street, ending: 'abandoned', party: [wolf, dressed('Witch', 'Hedge Witch')] });
  ok(text(toldBy).includes("Didn't eat a single sweet"), 'and the baker noticed the Werewolf');

  // Everywhere else still gets the Guild's
  ok(m.buildHuntReport({ ...base, locationId: 'manor', ending: 'discovered', party: [member('Naive Bard')] }).heading.includes('Guild'), 'other locations: still the Guild');

  // ---------- the Tear in Time: carved in stone, in short blunt words ----------
  const tear = { ...base, locationId: 'tear_in_time', locationName: 'The Tear in Time', formName: 'Volcano', tier: 'Apex', lastRoom: 'Tar Pits' };
  const caveParty = [member('Cave Hunter', { isConsumed: true }), member('Firekeeper'), member('Raptor', { isConsumed: true })];
  const tablets = [['discovered', caveParty], ['cleared', caveParty], ['cleared', caveParty.map((p) => ({ ...p, isConsumed: true }))], ['abandoned', [member('Firekeeper')]]]
    .flatMap(([ending, party]) => seeds.slice(0, 20).map((seed) => m.buildHuntReport({ ...tear, seed, ending, party, peakSuspicion: 10, biggestMeal: { name: 'Cave Hunter', ap: 8 } })));
  ok(new Set(tablets.map((r) => r.kind)).size === 4 && tablets.every((r) => r.material === 'stone' && !r.scorched), 'every ending at the Tear is a stone tablet (its own four ways of telling it)');
  ok(tablets.every((r) => !/Guild|crowns|ten-foot/.test(text(r))), '…nothing about the Guild, coin or ten-foot poles: none of that exists yet');
  const words = tablets.flatMap((r) => [...r.body, r.title, r.subtitle ?? '', r.quote?.text ?? ''].join(' ').split(/[^A-Za-z']+/).filter(Boolean))
    .filter((w) => !['Cave', 'Hunter', 'Firekeeper', 'Raptor', 'volcano', 'Volcano'].includes(w));
  const long = [...new Set(words.filter((w) => w.length > 6))];
  ok(words.reduce((n, w) => n + w.length, 0) / words.length < 4.5 && long.length === 0, `short, blunt words (no long ones${long.length ? `: ${long.join(', ')}` : ''})`);
  ok(text(m.buildHuntReport({ ...tear, ending: 'discovered', party: caveParty, peakSuspicion: 10 })).includes('Bad volcano'), 'found out in the Volcano: "Bad volcano"');
  ok(text(m.buildHuntReport({ ...tear, formName: 'T. Rex Carcass', ending: 'discovered', party: caveParty, peakSuspicion: 10 })).includes('Bad thing'), 'a form too long to say is just a "thing"');
  const sooty = m.buildHuntReport({ ...tear, ending: 'cleared', party: caveParty, erupted: true });
  ok(sooty.scorched && sooty.body.some((p) => p.includes('Mountain')), 'after an eruption: scorched, and the mountain gets a mention');
  ok(!m.buildHuntReport({ ...base, ending: 'cleared', party: caveParty, erupted: true }).material, 'anywhere else: paper, as always');

  // ---------- the Long After: a museum placard, long after ----------
  const ruin = { ...base, locationId: 'the_long_after', locationName: 'The Long After', formName: 'Colossus', tier: 'Apex', lastRoom: 'Treasury' };
  const dig = [member('Archaeologist', { isConsumed: true }), member('Jungle Guide')];
  const placards = [['discovered', dig], ['cleared', dig], ['cleared', dig.map((p) => ({ ...p, isConsumed: true }))], ['abandoned', [member('Relic-Digger')]]]
    .map(([ending, party]) => m.buildHuntReport({ ...ruin, ending, party, peakSuspicion: 10 }));
  ok(placards.every((r) => r.material === 'placard' && r.heading.startsWith('Exhibit ') && r.postedAt.includes('Long After Gallery')) && new Set(placards.map((r) => r.kind)).size === 4,
    'every ending at the Long After is a museum placard (its own four)');
  ok(placards[0].title === 'A Colossus, Believed to Be a Mimic' && placards[2].title === 'The Last Field Journal' && placards[3].title.includes('Of No Particular Interest'),
    '…found out: an exhibit "believed to be a mimic"; nobody left: the expedition\'s last field journal; bored: of no particular interest');
  ok(placards.every((r) => !/Guild|crowns|ten-foot/.test(text(r))), '…nothing of the Guild: it\'s all a museum by then');
  ok(!placards.some((r) => text(r).includes('did not return')), '…and with the Curator never at the dig, no word of them');
  const curated = m.buildHuntReport({ ...ruin, ending: 'cleared', party: [...dig, member('The Curator', { isConsumed: true })] });
  ok(curated.body.some((p) => p.includes('its Curator, who oversaw the dig in person, did not return')), 'eating the Curator: the museum regrets they did not return');

  // ---------- too many to name: regiments ----------
  ok(m.namesOrRegiments(['the Herald', 'the Knight']) === 'the Herald and the Knight' && m.REGIMENT_SIZE === 8, 'a handful of people are named');
  ok(m.namesOrRegiments(Array.from({ length: 9 }, (_, i) => `the Knight ${i}`)) === 'A regiment' && m.namesOrRegiments(Array.from({ length: 17 }, () => 'x')) === 'Two regiments',
    'past eight, they\'re counted in regiments (about one per eight)');
  const horde = Array.from({ length: 14 }, (_, i) => member(`Footsoldier ${i}`, { fled: true }));
  const guildHorde = m.buildHuntReport({ ...base, ending: 'discovered', party: horde, peakSuspicion: 10 });
  ok(guildHorde.fields.find((f) => f.label === 'Survivors').value === 'Two regiments', '…so a notice doesn\'t list fourteen names');

  // ---------- the Hollow Court: told by the crusade ----------
  const court = { ...base, locationId: 'hollow_court', locationName: 'The Hollow Court', formName: 'Throne', tier: 'Apex', lastRoom: 'Throne Hall' };
  const lost = m.buildHuntReport({ ...court, ending: 'discovered', party: [member('Herald'), member('Crusader Knight', { isConsumed: true })], peakSuspicion: 10 });
  ok(lost.heading === 'Proclamation of the Crusade' && lost.stamp === 'Victory' && /Fallen|Won|Victorious/.test(lost.title), 'found out at your own court: the crusade proclaims its victory');
  ok(!/Guild|ten-foot/.test(text(lost)), '…in its own words, not the Guild\'s');
  const tellings = [['cleared', [member('Herald', { isConsumed: true })]], ['cleared', [member('Herald', { isConsumed: true }), member('Dragon-Slayer', { fled: true })]], ['abandoned', [member('Herald')]]]
    .map(([ending, party]) => m.buildHuntReport({ ...court, ending, party }));
  ok(tellings[0].title === 'The Crusade Never Returned' && tellings[1].heading === 'A Lament for the Crusade' && tellings[2].title === 'The Siege Is Lifted', '…and the court still standing: the crusade never returned, a lament, or the siege lifted');
  const routed = m.buildHuntReport({ ...court, ending: 'discovered', party: Array.from({ length: 20 }, (_, i) => member(`Crusader ${i}`, { isConsumed: i < 10 })), peakSuspicion: 10 });
  ok(routed.fields.find((f) => f.label === 'Fallen').value.startsWith('A regiment') && routed.fields.find((f) => f.label === 'Victorious').value === 'A regiment', 'a whole siege\'s worth: counted in regiments');
  ok(tellings[0].seal === '👑' && tellings[0].signoff === 'By order of the Crown' && !lost.seal, 'a notice by order of the Crown is sealed with a crown (the rest keep the Guild\'s G)');
  // The Burning Gull: Lonmouth tells it, every page of it charred
  const gull = { ...base, locationId: 'burning_gull', locationName: 'The Burning Gull', formName: 'Dining Table', tier: 'Standard', lastRoom: 'Snug' };
  const gullParty = [member('Barmaid', { isConsumed: true }), member('Fishwife', { isRoasted: true, isBurned: true }), member('Dockhand', { fled: true }), member('Night Watchman', { fled: true })];
  const gullFound = m.buildHuntReport({ ...gull, ending: 'discovered', party: gullParty });
  log(text(gullFound));
  ok(gullFound.kind === 'incident' && gullFound.heading.includes('Harbor Watch') && gullFound.charred && !gullFound.aflame && gullFound.seal === '⚓',
    'found out at the Gull: the Harbor Watch\'s fire report, charred, under the Watch\'s anchor');
  ok(text(gullFound).includes('Lost to the fire: One: the Fishwife') && text(gullFound).includes('Not found at all: One: the Barmaid') && text(gullFound).includes('the Dockhand'),
    '…telling apart the burned, the never found, and who got out');
  const song = m.buildHuntReport({ ...gull, ending: 'cleared', party: gullParty, fire: 'burnedDown', biggestMeal: { name: 'Barmaid', ap: 4 } });
  log(text(song));
  ok(song.kind === 'verse' && song.title === 'A Hot Time at the Gull' && song.charred && song.body[0].includes('winked and said') && song.body.some((b) => b.includes('hot time at the tavern tonight')),
    'cleared with survivors: a song on the docks, to the old tune about the lantern');
  ok(song.body.some((b) => b.includes('the Barmaid was nowhere in the ashes')) && song.body.some((b) => b.includes('roof came down at midnight')), '…with the fire\'s toll and how it ended');
  const carried = m.buildHuntReport({ ...gull, ending: 'cleared', party: gullParty, fire: 'carriedOut' });
  ok(carried.body.some((b) => b.includes('hauled a dining table out')), 'carried out: the song says so');
  const allLost = m.buildHuntReport({ ...gull, ending: 'cleared', party: gullParty.map((a) => ({ ...a, fled: false, isConsumed: true })) });
  ok(allLost.kind === 'missing' && allLost.title === 'Lost in the Gull Fire' && allLost.charred, 'nobody got out: the Fire Warden\'s list of the lost');
  const salvage = m.buildHuntReport({ ...gull, ending: 'burnedUp', party: gullParty });
  log(text(salvage));
  ok(salvage.title === 'Found in the Ashes' && salvage.charred && salvage.aflame && salvage.stamp === 'Unclaimed', 'burned up: a salvage notice, still alight');
  ok(m.buildHuntReport({ ...gull, ending: 'abandoned', party: gullParty }).charred, 'even the gossip smells of smoke');
  const crowd = [member('Fishwife', { fled: true }), member('Harbor Fire Warden', { fled: true }), member('Harbor Fire Warden', { fled: true }),
    member('Night Watchman', { fled: true, pluralName: 'Night Watchmen' }), member('Night Watchman', { fled: true, pluralName: 'Night Watchmen' }), member('Night Watchman', { isBurned: true, pluralName: 'Night Watchmen' })];
  const crowdReport = m.buildHuntReport({ ...gull, ending: 'discovered', party: crowd });
  ok(crowdReport.fields.find((f) => f.label === 'Got out').value === 'the Fishwife, two Harbor Fire Wardens and two Night Watchmen'
    && crowdReport.fields.find((f) => f.label === 'Lost to the fire').value === 'One: the Night Watchman',
    'the same rescuer more than once: "two Harbor Fire Wardens", "two Night Watchmen"');
  // Anyone whose plural isn't just the name plus "s" says so (Fishwives, Watchmen, Sailors on Shore Leave…)
  const needsOwn = (name) => /((?<!Sha)man|wife|wolf|[^aeiou]y|ss|sh|ch|x)$/.test(name) || / (of|on|with) /.test(name);
  const missingPlural = m.ADVENTURER_TEMPLATES.filter((t) => !t.name.startsWith('The ') && needsOwn(t.name) && !t.pluralName).map((t) => t.name);
  ok(missingPlural.length === 0, `every adventurer with an irregular plural has a pluralName${missingPlural.length ? ` (missing: ${missingPlural.join(', ')})` : ''}`);
}

