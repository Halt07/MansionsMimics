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

  const depths = m.ACHIEVEMENTS.find((a) => a.id === 'hiddenDepths');
  ok(depths && !depths.hidden && depths.isEarned({ unlockedForms: [m.TREASURE_MAP] }) && !depths.isEarned({ unlockedForms: [] }) && !depths.isEarned({}),
    'Hidden Depths: earned by finding any hidden form');
}
