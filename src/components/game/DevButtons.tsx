// ============================================================
// DEV ONLY (achievement-preview branch): every dev button and preview, kept out of Game.tsx so
// merging main into this branch touches as little of it as possible. Game.tsx only calls
// useDevTools and renders DevStatusTools and DevSetupButtons (each behind import.meta.env.DEV).
// ============================================================
import { useState, type Dispatch, type SetStateAction } from "react";
import type { MimicCharacter, MimicCharacterInput } from "@/api/schemas/mimicCharacter";
import {
  ACHIEVEMENTS, ADVENTURER_TEMPLATES, ALL_MATERIALS, CANNIBAL_MIMICS, CULT_CONVERSIONS, CURIOSITY_COMPANIONS,
  ETERNAL_DECAY_FREE_DAYS, HIDDEN_FORMS, HOLIDAYS, LEARNABLE_TRAITS, LOCATIONS, PLAGUE_HUNTS, PLAGUE_LOCATIONS,
  PLAGUE_VICTIMS, RARE_LOCATION_HUNTS, SEASONAL_FORMS, SOVEREIGN_MASS, TIER_CONFIG, TIER_ORDER, TIME_TEAR_MAGIC_USERS,
  TIME_TEAR_MASS, VARIANT_FORMS, branchOnOpening, effectiveTier, meetsLocationRequirements, plagueCandidates, shuffle,
  sovereignOnGrowth, tearInTimeOpen, the,
  type GameEventType, type HolidayId, type HuntLocation, type Material,
} from "@/data/gameData";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import DiceRollDisplay from "./DiceRollDisplay";

/** How the dev buttons look (as wide as their labels, side by side). */
const DEV_BUTTON = "h-8 text-[10px] border-dashed border-amber-400/40 text-amber-400/80";
/** The full-width dev buttons under the status panel. */
const DEV_BUTTON_WIDE = "w-full text-[10px] border-dashed border-amber-400/40 text-amber-400/80";

/** The debug date (localStorage "mm.debugDate", month-day) that today() pretends it is. */
const DEBUG_DATE_KEY = "mm.debugDate";
const readDebugDate = (): string => { try { return localStorage.getItem(DEBUG_DATE_KEY) ?? ""; } catch { return ""; } };

/** A sample Strike for the dice preview (your Adhesion vs. the Elusive Captain's 5 dice). */
interface DicePreview {
  mimic: { rolls: number[]; total: number };
  target: { rolls: number[]; total: number };
}
const rollDiceVerbose = (n: number) => {
  const rolls = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));
  return { rolls, total: rolls.reduce((a, b) => a + b, 0) };
};
const rollDicePreview = (adhesion: number): DicePreview => ({ mimic: rollDiceVerbose(adhesion), target: rollDiceVerbose(5) });

/**
 * The character as if it had earned every achievement, for the preview (display only: the real
 * character is never changed). A mimic is only ever on one branch, so this shows Primordial
 * (Eternal's entry can't be earned alongside it; its banner still shows, see AchievementBanners showAll).
 */
function previewCharacter(character: MimicCharacter): MimicCharacter {
  return {
    ...character,
    hatboxToLegendReached: true, apexPeakReached: true, titanicFeastReached: true, downWithTheShipReached: true,
    conversions: Math.max(character.conversions, CULT_CONVERSIONS),
    mimicsConsumed: Math.max(character.mimicsConsumed, CANNIBAL_MIMICS),
    // Connoisseur and Under Lock and Key; Curiosity Killed the Cat (the companions)
    adventurersEaten: [...ADVENTURER_TEMPLATES.map(t => t.name), ...CURIOSITY_COMPANIONS],
    learnedMaterials: [...ALL_MATERIALS],                                                // Master of Disguise
    learnedTraits: [...LEARNABLE_TRAITS],
    formsUsed: [...new Set([
      ...character.formsUsed,
      ...VARIANT_FORMS.map(f => f.id),   // Curiosity Cabinet
      ...SEASONAL_FORMS.map(f => f.id),  // Festive, A Mimic for All Seasons
    ])],
    // Seasonal Traveler: a hunt at every seasonal location
    locationHuntCounts: {
      ...character.locationHuntCounts,
      ...Object.fromEntries(LOCATIONS.filter(l => l.holiday).map(l => [l.id, Math.max(character.locationHuntCounts[l.id] ?? 0, 1)])),
    },
    // The hidden ones
    branchTier: "Primordial", sovereignReached: true, timeCasterEaten: true, curatorEaten: true, championEaten: true,
    // The rare locations' own
    caravanArrived: true, soldToMerchant: true, soldToHaggler: true, warlockEaten: true,
    playedWithFire: true, carriedFromFire: true,
    // Ring Around the Rosy, Hidden Depths, Burn Out and Trial by Fire
    plagueVictimsEaten: Math.max(character.plagueVictimsEaten ?? 0, PLAGUE_VICTIMS),
    unlockedForms: [...new Set([...(character.unlockedForms ?? []), ...HIDDEN_FORMS.map(f => f.id)])],
    burnedOut: true, trialByFire: true,
  };
}

export interface DevTools {
  /** Previewing every achievement's banner and sheet entry (display only). */
  previewing: boolean;
  togglePreview: () => void;
  /** The character to show: as if every achievement were earned while previewing, otherwise as it is. */
  displayCharacter: MimicCharacter | null;
  /** Learn or unlearn a material (saved). The appearance editor's Thimblewood button. */
  toggleLearnedMaterial: (material: Material) => void;
  /** Change the character for testing, and save it. */
  update: (updates: Partial<MimicCharacter>) => void;
}

/** The dev tools' state and actions. Call it in Game, unconditionally (it's a hook). */
export function useDevTools(
  character: MimicCharacter | null,
  { setCharacter, persist, addEvent }: {
    setCharacter: Dispatch<SetStateAction<MimicCharacter | null>>;
    persist: (updates: Partial<MimicCharacterInput>) => void;
    addEvent: (type: GameEventType, message: string) => void;
  },
): DevTools {
  const [previewing, setPreviewing] = useState(false);
  const update = (updates: Partial<MimicCharacter>) => {
    setCharacter(prev => prev ? { ...prev, ...updates } : prev);
    persist(updates);
  };
  const displayCharacter = character && previewing ? previewCharacter(character) : character;
  // If a new achievement is added and the preview doesn't earn it, say so (Eternal can't be: see previewCharacter)
  if (previewing && displayCharacter) {
    const missed = ACHIEVEMENTS.filter(a => a.id !== "eternal" && !a.isEarned(displayCharacter)).map(a => a.name);
    if (missed.length) console.warn(`Dev achievement preview doesn't cover: ${missed.join(", ")}`);
  }
  return {
    previewing,
    togglePreview: () => setPreviewing(p => !p),
    displayCharacter,
    toggleLearnedMaterial: (material) => {
      if (!character) return;
      const knows = character.learnedMaterials.includes(material);
      update({ learnedMaterials: knows ? character.learnedMaterials.filter(x => x !== material) : [...character.learnedMaterials, material] });
      addEvent("system", `🛠 Dev: ${material} ${knows ? "removed" : "learned"}.`);
    },
    update,
  };
}

/** Under the status panel: preview every achievement (while hunting), and preview the dice. */
export function DevStatusTools({ dev, character, hunting }: { dev: DevTools; character: MimicCharacter; hunting: boolean }) {
  const [dice, setDice] = useState<DicePreview | null>(null);
  return (
    <>
      {/* Preview every achievement's banner and sheet entry. Display only: nothing is saved. */}
      {hunting && (
        <Button variant="outline" size="sm" className={DEV_BUTTON_WIDE} onClick={dev.togglePreview}>
          🛠 Dev: {dev.previewing ? "stop previewing achievements" : "preview all achievements (not saved)"}
        </Button>
      )}
      {/* Preview the unused DiceRollDisplay with a sample Strike, to decide whether to show rolls in the hunt */}
      <div className="space-y-2">
        <Button variant="outline" size="sm" className={DEV_BUTTON_WIDE} onClick={() => setDice(p => p ? null : rollDicePreview(character.adhesion))}>
          🛠 Dev: {dice ? "hide dice preview" : "preview dice"}
        </Button>
        {dice && (
          <Card className="bg-card border-dashed border-amber-400/40">
            <CardContent className="p-3 space-y-3">
              <DiceRollDisplay rolls={dice.mimic.rolls} label={`Your Strike (Adhesion ${dice.mimic.rolls.length}d6)`} animate />
              <DiceRollDisplay rolls={dice.target.rolls} label="Captain resists (4d6 + 1 Elusive die)" color="text-destructive" animate />
              <p className="text-xs text-muted-foreground">
                {dice.mimic.total >= dice.target.total ? "✓ The Strike lands." : "✗ The Captain slips free."}
              </p>
              <Button variant="outline" size="sm" className="w-full text-[10px]" onClick={() => setDice(rollDicePreview(character.adhesion))}>
                Re-roll
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

// The rare locations with a button: the ones that come up at random, and the Burning Gull, whose lead is down to luck
const RARE_BUTTONS = ["hollow_reliquary", "mimic_nest", "sinking_ship", "feywild_market", "traveling_caravan", "endless_library", "burning_gull"]
  .map(id => LOCATIONS.find(l => l.id === id)!);

/** Whether this mimic fits a rare location, or is too small for it (made its smallest tier), or too big (Thimblewood or nothing). */
function rareFit(character: MimicCharacter, loc: HuntLocation): "fits" | "tooSmall" | "tooBig" {
  if (meetsLocationRequirements(loc, character.tier, character.mass, effectiveTier(character))) return "fits";
  return TIER_ORDER.indexOf(character.tier) < TIER_ORDER.indexOf(loc.minTier) || character.mass < (loc.minMass ?? 0) ? "tooSmall" : "tooBig";
}

/**
 * At the top of the hunting-ground screen, side by side (each only as wide as its label): pretend
 * it's a holiday, open or close the Tear in Time and the rare locations, start or end a plague, and
 * give or take away Eternal and Sovereign. All saved, except the date (kept in localStorage).
 */
export function DevSetupButtons({ dev, character }: { dev: DevTools; character: MimicCharacter }) {
  // Give or take away what opens the Tear in Time: Apex, TIME_TEAR_MASS mass and TIME_TEAR_MAGIC_USERS
  // magic users, on no branch; taking away clears the count (and Primordial, which keeps it open)
  const toggleTear = () => {
    const open = tearInTimeOpen(character) || character.branchTier === "Primordial";
    dev.update(open
      ? { timeTearCounter: 0, ...(character.branchTier === "Primordial" ? { branchTier: null } : {}) }
      : { tier: "Apex", mass: Math.max(character.mass, TIME_TEAR_MASS), timeTearCounter: Math.max(character.timeTearCounter, TIME_TEAR_MAGIC_USERS), branchTier: null });
  };
  // Give or take away Eternal: giving makes the mimic Apex with ETERNAL_DECAY_FREE_DAYS without decay,
  // then lets the real rule make it Eternal (as opening the mimic would); taking away clears it and the stretch
  const toggleEternal = () => {
    const now = new Date();
    if (character.branchTier === "Eternal") return dev.update({ branchTier: null, decayFreeDate: now.toISOString() });
    const days = (ETERNAL_DECAY_FREE_DAYS + 1) * 24 * 60 * 60 * 1000;
    const ready: Partial<MimicCharacter> = { tier: "Apex", branchTier: null, decayFreeDate: new Date(now.getTime() - days).toISOString() };
    dev.update({ ...ready, ...branchOnOpening({ ...character, ...ready }, now)?.changes });
  };
  // Give or take away Sovereign: giving makes the mimic Apex with SOVEREIGN_MASS, then lets the real
  // rule crown it (as growing there would); taking away drops it just below, so the next growth
  // doesn't crown it again. Ruler of All Mimics stays earned, as it would in play.
  const toggleSovereign = () => {
    if (character.branchTier === "Sovereign") return dev.update({ branchTier: null, mass: Math.min(character.mass, SOVEREIGN_MASS - 1) });
    const ready: Partial<MimicCharacter> = { tier: "Apex", branchTier: null, mass: Math.max(character.mass, SOVEREIGN_MASS) };
    dev.update({ ...ready, ...sovereignOnGrowth({ ...character, ...ready }, ready.mass ?? SOVEREIGN_MASS)?.changes });
  };
  // Start a plague now, at PLAGUE_LOCATIONS of the mimic's ordinary grounds for PLAGUE_HUNTS, or end it
  const togglePlague = () => dev.update({
    plague: character.plague ? null
      : { locations: shuffle(plagueCandidates(character.tier, character.mass, effectiveTier(character))).slice(0, PLAGUE_LOCATIONS).map(l => l.id), huntsLeft: PLAGUE_HUNTS },
  });
  // Open or close a rare location, replacing whatever was open, for the usual RARE_LOCATION_HUNTS. A
  // mimic too small for it is made its smallest tier; one too big can't go (unless Thimblewood fits it)
  const toggleRare = (loc: HuntLocation) => {
    if (character.rareLocation?.id === loc.id) return dev.update({ rareLocation: null });
    const fit = rareFit(character, loc);
    if (fit === "tooBig") return;
    dev.update({
      rareLocation: { id: loc.id, huntsLeft: RARE_LOCATION_HUNTS },
      ...(fit === "tooSmall" ? { tier: loc.minTier, mass: Math.max(character.mass, TIER_CONFIG[loc.minTier].massRange[0], loc.minMass ?? 0) } : {}),
    });
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Pretend it's a holiday, to try seasonal forms and locations out of season (reloads) */}
      <label className="flex items-center gap-2 text-[10px] h-8 px-3 rounded-md border border-dashed border-amber-400/40 text-amber-400/80">
        🛠 Dev: pretend it's
        <select
          value={readDebugDate()}
          onChange={(e) => {
            try {
              if (e.target.value) localStorage.setItem(DEBUG_DATE_KEY, e.target.value);
              else localStorage.removeItem(DEBUG_DATE_KEY);
            } catch { /* storage unavailable */ }
            window.location.reload();
          }}
          className="bg-transparent border border-amber-400/30 rounded px-1 py-0.5 text-amber-400"
        >
          <option value="">today (real date)</option>
          {(Object.keys(HOLIDAYS) as HolidayId[]).map(h => {
            const { start, name, icon } = HOLIDAYS[h];
            const value = `${start[0]}-${start[1]}`;
            return <option key={h} value={value}>{icon} {name} ({value})</option>;
          })}
        </select>
      </label>
      <Button variant="outline" size="sm" className={DEV_BUTTON} onClick={toggleTear}>
        🛠 Dev: {tearInTimeOpen(character) || character.branchTier === "Primordial"
          ? "take away the Tear in Time (saved)"
          : `give the Tear in Time: Apex, ${TIME_TEAR_MASS}+ mass, ${TIME_TEAR_MAGIC_USERS} magic users (saved)`}
      </Button>
      {RARE_BUTTONS.map(loc => {
        const open = character.rareLocation?.id === loc.id;
        const fit = rareFit(character, loc);
        return (
          <Button
            key={loc.id}
            variant="outline"
            size="sm"
            className={DEV_BUTTON}
            onClick={() => toggleRare(loc)}
            disabled={!open && fit === "tooBig"}
            title={!open && fit === "tooBig" ? `${loc.name} runs to ${loc.maxTier} at most: wear Thimblewood to fit` : undefined}
          >
            🛠 Dev: {open
              ? `close ${the(loc.name)} (saved)`
              : fit === "fits" ? `open ${the(loc.name)} (saved)`
              : fit === "tooSmall" ? `open ${the(loc.name)}: ${loc.minTier}, ${Math.max(TIER_CONFIG[loc.minTier].massRange[0], loc.minMass ?? 0)}+ mass (saved)`
              : `${the(loc.name, true)}: too big (${loc.maxTier} at most, or Thimblewood)`}
          </Button>
        );
      })}
      <Button variant="outline" size="sm" className={DEV_BUTTON} onClick={togglePlague}>
        🛠 Dev: {character.plague ? "end the plague (saved)" : `start a plague: ${PLAGUE_LOCATIONS} places, ${PLAGUE_HUNTS} hunts (saved)`}
      </Button>
      <Button variant="outline" size="sm" className={DEV_BUTTON} onClick={toggleEternal}>
        🛠 Dev: {character.branchTier === "Eternal" ? "take away Eternal (saved)" : `give Eternal: Apex, ${ETERNAL_DECAY_FREE_DAYS} days without decay (saved)`}
      </Button>
      <Button variant="outline" size="sm" className={DEV_BUTTON} onClick={toggleSovereign}>
        🛠 Dev: {character.branchTier === "Sovereign" ? "take away Sovereign (saved)" : `give Sovereign: Apex, ${SOVEREIGN_MASS} mass (saved)`}
      </Button>
    </div>
  );
}
