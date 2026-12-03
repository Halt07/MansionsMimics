// The Codex page (src/pages/Codex.tsx) with React Testing Library and the in-memory database:
// every section opens, the pill picks whose discoveries to read (remembered, or set by opening
// the Codex from a hunt), and the Locations and Forms sections. (The adventurer and location
// entries have their own tests.) The date is pinned, for the seasonal forms.
import { createElement } from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { setup, saveMimic, withEmptyDb, onDate } from './screen.mjs';

export default async function ({ gameData: m, db: dbModule, storage, load, ok }) {
  const s = await setup(load);
  const { default: Codex } = await load('/src/pages/Codex.tsx');
  const { db } = dbModule;
  const user = userEvent.setup();
  const reads = (t) => document.body.textContent.includes(t);
  const section = (name) => screen.getByRole('button', { name });
  const pill = () => screen.queryByRole('combobox', { name: 'Show the Codex as known by' });
  const open = async (url = '/Codex', mimics = 0) => {
    window.history.pushState({}, '', url);
    s.show(() => createElement(MemoryRouter, null, createElement(Codex)));
    if (mimics) await waitFor(() => { if (!pill()) throw new Error('loading'); });
    else await new Promise((r) => setTimeout(r, 20));
  };
  const counts = (label) => document.body.textContent.match(new RegExp(`${label} (\\d+)/`))?.[1];

  try {
    onDate(storage, '5-15');
    await withEmptyDb(storage, async () => {
      // ---------- every section ----------
      await open();
      ok(screen.getByRole('heading', { level: 2, name: 'Mansions & Mimics' }), 'the Codex opens on the overview');
      ok(!pill(), 'no mimics yet: nobody to choose between');
      ok(screen.getByRole('link', { name: 'Home' }).getAttribute('href') === '/Home', 'the Home link is named for screen readers, and goes home');
      const headings = { Overview: 'Mansions & Mimics', Tiers: 'Mimic Tiers', Forms: 'Forms', Materials: 'Materials', Traits: 'Traits',
        Adventurers: 'Adventurer Templates', Locations: 'Hunt Locations', Mechanics: 'Detailed Mechanics' };
      const opened = [];
      for (const [name, heading] of Object.entries(headings)) {
        await user.click(section(name));
        opened.push(screen.queryByRole('heading', { level: 2, name: heading }) !== null && section(name).className.includes('bg-primary/10'));
      }
      ok(opened.every(Boolean), 'each of the eight sections opens from the side, marked as the one open');
      ok(section('Mechanics').getAttribute('aria-current') === 'true' && !section('Overview').hasAttribute('aria-current'), '…and announced as the current one');
      await user.click(section('Tiers'));
      ok(m.TIER_ORDER.every((t) => reads(t)) && !m.BRANCH_TIERS.some((t) => reads(t)), 'the tiers: Minor to Apex, and not a word about the hidden branch tiers');

      // ---------- whose discoveries ----------
      const [a, b] = m.ADVENTURER_TEMPLATES.filter((x) => !x.minTier);
      const scout = await saveMimic(db, { name: 'Scout', adventurersMet: [a.name], adventurersEaten: [a.name], locationHuntCounts: { manor: 2 } });
      const glutton = await saveMimic(db, { name: 'Glutton', tier: 'Grand', mass: 60, adventurersMet: [b.name] });
      await open('/Codex', 2);
      ok([...pill().options].map((o) => o.textContent).join() === 'All mimics,Glutton · Grand,Scout · Lesser', 'the pill: all mimics, or each one');
      ok(pill().value === 'all', '…all of them to begin with');
      await user.click(section('Adventurers'));
      ok(counts('Met') === '2' && counts('Eaten') === '1', "all mimics: everything any of them has met or eaten");
      await user.selectOptions(pill(), scout.id);
      ok(counts('Met') === '1' && reads('Scout has learned'), 'choosing one mimic: only what it knows');
      ok(storage.get('codex.viewing') === scout.id, '…and the choice is remembered');
      await open('/Codex', 2);
      ok(pill().value === scout.id, 'reopening the Codex: still reading for that mimic');
      await open(`/Codex?characterId=${glutton.id}`, 2);
      ok(pill().value === glutton.id, 'opened from a hunt: reading for the mimic hunting');
      storage.set('codex.viewing', 'a-deleted-mimic');
      await open('/Codex', 2);
      ok(pill().value === 'all', 'a mimic since deleted: back to all of them');

      // ---------- hunting grounds ----------
      await user.selectOptions(pill(), scout.id);
      await user.click(section('Locations'));
      const lesserGrounds = m.LOCATIONS.filter((l) => m.locationKnowledge(l, [scout]) !== 'unknown').length;
      ok(counts('Found') === String(lesserGrounds) && counts('Mapped') === '1', 'Locations: the grounds this mimic has found, and the one it has hunted (mapped)');
      await user.selectOptions(pill(), glutton.id);
      ok(Number(counts('Found')) > lesserGrounds && counts('Mapped') === '0', '…a bigger mimic has found more, but mapped none');

      // ---------- achievements: the hidden ones only once earned ----------
      const achievements = async () => { await user.click(section('Mechanics')); await user.click(screen.getByRole('button', { name: 'Achievements' })); };
      await achievements();
      ok(reads('Peak of the Apex') && !reads('Ruler of All Mimics') && !reads('Primordial'), 'the Codex lists the achievements, but not the hidden ones');
      const king = await saveMimic(db, { name: 'King', tier: 'Apex', mass: 100, branchTier: 'Sovereign', sovereignReached: true });
      await open(`/Codex?characterId=${king.id}`, 3);
      await achievements();
      ok(reads('Ruler of All Mimics') && !reads('Primordial'), 'reading for a mimic that has been Sovereign: Ruler of All Mimics is listed, the others still hidden');
      await user.selectOptions(pill(), scout.id);
      ok(!reads('Ruler of All Mimics'), '…and hidden again for a mimic that hasn\'t');

      // ---------- forms: a branch's own only for a mimic on that branch ----------
      const rex = await saveMimic(db, { name: 'Rex', tier: 'Apex', mass: 60, branchTier: 'Primordial' });
      await open(`/Codex?characterId=${rex.id}`, 4);
      await user.click(section('Forms'));
      await user.click(section('Apex'));
      const colossus = m.ALL_FORMS.find((f) => f.id === 'apex_colossus');
      ok(screen.getByRole('heading', { level: 3, name: 'Volcano' }) && reads(colossus.branchDescriptions.Primordial) && reads('Primordial only'),
        'reading for a Primordial mimic: its forms are in the Apex tier, the Colossus told its way');
      await user.click(section('Locations'));
      ok(!reads("What else don't you know?"), 'a Primordial mimic that hasn\'t hunted the Tear yet: no Beyond the Apex group, no teaser');
      const rexHunted = await saveMimic(db, { name: 'Rex II', tier: 'Apex', mass: 60, branchTier: 'Primordial', locationHuntCounts: { tear_in_time: 1 } });
      await open(`/Codex?characterId=${rexHunted.id}`, 5);
      await user.click(section('Locations'));
      ok(reads('The Tear in Time') && reads("What else don't you know?"), 'once it has: the Tear is listed under Beyond the Apex, "What else don\'t you know?"');
      await user.click(section('Forms'));
      await user.click(section('Apex'));
      await user.selectOptions(pill(), scout.id);
      ok(!screen.queryByRole('heading', { level: 3, name: 'Volcano' }) && !screen.queryByRole('heading', { level: 3, name: 'Colossus' }), '…not for a mimic on no branch');

      // ---------- a secret: highlighting a built-in trait finds a hidden form ----------
      const highlight = (text) => {
        const range = document.createRange();
        range.selectNodeContents(screen.getByText(text, { exact: true }));
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        document.dispatchEvent(new Event('selectionchange'));
      };
      const saved = async (who) => (await db.entities.MimicCharacter.get(who.id)).unlockedForms ?? [];
      await user.selectOptions(pill(), 'all');
      await user.click(section('Traits'));
      highlight('Locked');
      await new Promise((r) => setTimeout(r, 20));
      ok(!screen.queryByRole('status') && (await saved(scout)).length === 0, 'reading for all mimics: highlighting a trait finds nothing (whose would it be?)');
      await user.selectOptions(pill(), scout.id);
      highlight('Smooth');
      await new Promise((r) => setTimeout(r, 20));
      ok(!screen.queryByRole('status'), 'highlighting a trait a mimic can learn: nothing');
      highlight('Locked');
      await waitFor(() => { if (!screen.queryByRole('status')) throw new Error('waiting'); });
      ok(screen.getByRole('status').textContent.includes('Iron Safe') && screen.getByRole('status').textContent.includes('Hidden Depths'),
        'highlighting Locked: the mimic picked finds the Iron Safe (and, its first hidden form, Hidden Depths)');
      ok((await saved(scout)).join() === 'greater_iron_safe' && (await saved(glutton)).length === 0, '…saved on that mimic only');
      highlight('Cold to Touch');
      await waitFor(async () => { if ((await saved(scout)).length < 2) throw new Error('waiting'); });
      ok((await saved(scout)).includes('standard_suit_of_armor') && screen.getByRole('status').textContent.includes('Suit of Armor') && !screen.getByRole('status').textContent.includes('Hidden Depths'),
        'highlighting Cold to Touch: the Suit of Armor (Hidden Depths only the first time)');
      window.getSelection().removeAllRanges();
      await user.click(section('Forms'));
      await user.click(section('Greater'));
      ok(screen.getByRole('heading', { level: 3, name: 'Iron Safe' }) && reads('A hidden form: you found it'), 'the Codex now lists the Iron Safe, for that mimic');
      await user.selectOptions(pill(), glutton.id);
      ok(!screen.queryByRole('heading', { level: 3, name: 'Iron Safe' }), '…and not for one that hasn\'t found it');

      // ---------- a secret: pull the Book, and the Author's Study opens ----------
      const bookCard = () => screen.getByRole('heading', { level: 3, name: 'Book' }).closest('.codex-book');
      await user.selectOptions(pill(), 'all');
      await user.click(section('Minor'));
      ok(bookCard()?.getAttribute('draggable') === 'true', 'the Book can be pulled (or dragged): it shifts on its shelf when hovered');
      await user.click(bookCard());
      ok(!screen.queryByRole('status') && (await db.entities.MimicCharacter.get(scout.id)).rareLocation?.id !== 'authors_study', 'reading for all mimics: nothing gives');
      await user.selectOptions(pill(), scout.id);
      await user.click(bookCard());
      await waitFor(async () => { if ((await db.entities.MimicCharacter.get(scout.id)).rareLocation?.id !== 'authors_study') throw new Error('waiting'); });
      const studyOpen = (await db.entities.MimicCharacter.get(scout.id)).rareLocation;
      ok(studyOpen.huntsLeft === m.RARE_LOCATION_HUNTS && screen.getByRole('status').textContent.includes("the Author's Study is within reach"),
        "pulling it for one mimic: a bookcase swings open, and the Author's Study is open to it for the usual hunts");
      ok((await db.entities.MimicCharacter.get(glutton.id)).rareLocation?.id !== 'authors_study', '…that mimic only');
    });

    // ---------- the season's forms ----------
    await open();
    await user.click(section('Forms'));
    ok(!screen.queryByRole('button', { name: /Current Season/ }), 'out of season: no seasonal tab (the forms stay a surprise)');
    ok(m.MASTER_FORMS.Minor.filter((f) => !f.hidden).every((f) => screen.getByRole('heading', { level: 3, name: f.name })), 'Minor forms to begin with');
    ok(!screen.queryByRole('heading', { level: 3, name: 'Treasure Map' }), "a hidden form isn't listed until a mimic has found it");
    await user.click(section('Lesser'));
    ok(section('Lesser').getAttribute('aria-pressed') === 'true' && section('Minor').getAttribute('aria-pressed') === 'false', 'the tier shown is announced as pressed');
    ok(m.MASTER_FORMS.Lesser.filter((f) => !f.hidden).every((f) => screen.getByRole('heading', { level: 3, name: f.name })), 'each tier shows its forms');
    onDate(storage, '10-31');
    await open();
    await user.click(section('Forms'));
    await user.click(screen.getByRole('button', { name: `${m.HOLIDAYS.halloween.icon} Current Season` }));
    const halloween = m.SEASONAL_FORMS.filter((f) => f.holiday === 'halloween');
    ok(halloween.every((f) => screen.getByRole('heading', { level: 3, name: f.name })) && reads(`These shapes can be chosen until ${m.seasonEnd('halloween')}`),
      "on All Hallows' Eve: a Current Season tab with its forms, and until when");
  } finally {
    onDate(storage, null);
    window.history.pushState({}, '', '/');
  }
}
