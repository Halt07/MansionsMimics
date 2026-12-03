import { useId, useState } from "react";
import type { MimicCharacter } from "@/api/schemas/mimicCharacter";
import { STUDY_FORMS, formDescription, plural, studyFormChoices, studyObscurity, type Form } from "@/data/gameData";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { asButton, FOCUS_RING } from "@/lib/asButton";

const FOOLED = ["The Author knows this one well", "The Author has seen it now and then (+1)", "The Author has rarely seen it (+2)"] as const;

/**
 * The Author's Study, before the hunt: choose up to STUDY_FORMS of the forms the mimic has worn
 * before (Minor to Greater), to wear at its own size there. Each says how well the Author knows it:
 * a rarely worn form fools him more easily (see studyObscurity).
 */
export default function StudyFormSelect({ character, onConfirm, onBack }: {
  character: MimicCharacter;
  onConfirm: (forms: Form[]) => void;
  onBack: () => void;
}) {
  const ids = useId();
  const choices = studyFormChoices(character);
  const [chosen, setChosen] = useState<string[]>([]);
  const toggle = (id: string) => setChosen(prev =>
    prev.includes(id) ? prev.filter(x => x !== id) : prev.length < STUDY_FORMS ? [...prev, id] : prev);
  return (
    <div>
      <h2 className="font-cinzel text-xl text-foreground mb-1">The Author's Study</h2>
      <p className="text-muted-foreground text-sm mb-1 flavor-text italic">
        In here, everything is the size the Author wants it. Even you.
      </p>
      <p className="text-xs text-muted-foreground mb-4">
        Choose up to {STUDY_FORMS} of the shapes you've worn before to take in with you (the first you choose is the one you start in). In the Study they're all your size. The Author knows your favourites: a shape you've rarely worn fools him more easily.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {choices.map((form, i) => {
          const picked = chosen.includes(form.id);
          const full = !picked && chosen.length >= STUDY_FORMS;
          const fooled = studyObscurity(character.formHuntCounts, choices, form.id);
          return (
            <Card
              key={form.id}
              {...asButton(() => toggle(form.id), { labelledBy: `${ids}-${i}-name`, describedBy: [`${ids}-${i}-about`, `${ids}-${i}-fooled`], pressed: picked, disabled: full })}
              className={`transition-all group ${FOCUS_RING} ${picked ? "border-primary bg-primary/10" : full ? "opacity-50 cursor-not-allowed border-border bg-card" : "cursor-pointer border-border hover:border-primary/40 bg-card"}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 id={`${ids}-${i}-name`} className="font-cinzel text-sm text-foreground group-hover:text-primary transition-colors">{form.name}</h3>
                  <span className="text-[10px] text-muted-foreground border border-border rounded px-1 shrink-0">{form.tier}{picked ? " ✓" : ""}</span>
                </div>
                <p id={`${ids}-${i}-about`} className="text-[11px] text-muted-foreground mb-1">{formDescription(form, character.branchTier)}</p>
                <p id={`${ids}-${i}-fooled`} className={`text-[11px] ${fooled ? "text-amber-300" : "text-muted-foreground/70"}`}>{FOOLED[fooled]}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <div className="mt-4 flex items-center gap-3">
        {/* In the order chosen: the first is the one worn in */}
        <Button onClick={() => onConfirm(chosen.flatMap(id => choices.filter(f => f.id === id)))} disabled={chosen.length === 0}>
          Step into the Study{chosen.length ? ` (${chosen.length} ${plural(chosen.length, "shape")})` : ""}
        </Button>
        <button onClick={onBack} className="text-xs text-muted-foreground hover:text-foreground underline">← Back to the rooms</button>
      </div>
    </div>
  );
}
