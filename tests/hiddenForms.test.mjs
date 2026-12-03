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

  const depths = m.ACHIEVEMENTS.find((a) => a.id === 'hiddenDepths');
  ok(depths && !depths.hidden && depths.isEarned({ unlockedForms: [m.TREASURE_MAP] }) && !depths.isEarned({ unlockedForms: [] }) && !depths.isEarned({}),
    'Hidden Depths: earned by finding any hidden form');
}
