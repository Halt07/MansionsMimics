import { useEffect, useRef, useState } from "react";
import { TRAITS, UNLEARNED_TRAITS, ALL_STARTING_TRAITS, HIDDEN_FORM_TRAITS, type FormId, type StartingTrait, type Trait } from "@/data/gameData";
import { Badge } from "@/components/ui/badge";
import type { CodexReader } from "./CodexReader";

interface TraitsSectionProps extends Partial<Pick<CodexReader, "viewedMimic">> {
  /**
   * A secret: highlighting a built-in trait that hides a form (see HIDDEN_FORM_TRAITS) gives it to
   * the mimic picked in the Codex. Returns what to say, or null if there's nothing new to find.
   */
  onFindForm?: (formId: FormId) => string | null;
}

/** Learnable traits (starting ones highlighted) and the ones built into forms. */
export default function TraitsSection({ viewedMimic = null, onFindForm }: TraitsSectionProps) {
  const builtIn = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState<string | null>(null);
  // Each form found once per visit (the selection keeps changing while it's held)
  const handled = useRef(new Set<string>());
  // Highlighting exactly one of the built-in traits that hides a form, with a mimic picked
  useEffect(() => {
    if (!viewedMimic || !onFindForm) return;
    const check = () => {
      const selection = window.getSelection();
      const text = selection?.toString().trim();
      if (!selection || !text || !builtIn.current?.contains(selection.anchorNode)) return;
      const formId = HIDDEN_FORM_TRAITS[text as Trait];
      const key = `${viewedMimic.id}:${formId}`;
      if (!formId || viewedMimic.unlockedForms?.includes(formId) || handled.current.has(key)) return;
      handled.current.add(key);
      const line = onFindForm(formId);
      if (line) setFound(line);
    };
    document.addEventListener("selectionchange", check);
    return () => document.removeEventListener("selectionchange", check);
  }, [viewedMimic, onFindForm]);
  return (
    <div className="space-y-4">
        <h2 className="font-cinzel text-2xl text-foreground mb-4">Traits</h2>
        <p className="text-sm text-muted-foreground">Surface, symbolic and condition traits are learned from your prey and applied in the appearance editor. Every mimic begins knowing those <span className="text-primary">highlighted</span>;</p>
        {Object.entries(TRAITS).map(([category, traits]) =>
      <div key={category}>
            <h3 className="font-cinzel text-sm text-muted-foreground uppercase tracking-widest mb-2">{category}</h3>
            <div className="flex flex-wrap gap-2">
              {traits.map((t) =>
          <Badge key={t} variant="outline" className={ALL_STARTING_TRAITS.includes(t as StartingTrait) ? "border-primary/40 text-primary" : "border-border text-muted-foreground hover:text-foreground transition-colors"}>{t}</Badge>
          )}
            </div>
          </div>
      )}
        <p className="text-sm text-muted-foreground pt-2">Structural and aura traits can't be learned or applied — they're built into forms, so you have them only while wearing a form that includes them.</p>
        <div ref={builtIn} className="space-y-4">
        {Object.entries(UNLEARNED_TRAITS).map(([category, traits]) =>
      <div key={category}>
            <h3 className="font-cinzel text-sm text-muted-foreground uppercase tracking-widest mb-2">{category} <span className="normal-case tracking-normal text-[11px]">(built into forms)</span></h3>
            <div className="flex flex-wrap gap-2">
              {traits.map((t) =>
          <Badge key={t} variant="outline" className="border-dashed border-border text-muted-foreground hover:text-foreground transition-colors">{t}</Badge>
          )}
            </div>
          </div>
      )}
        </div>
        {found && (
          <p role="status" className="text-sm text-amber-300 border border-amber-300/30 bg-amber-300/5 rounded-lg px-3 py-2">
            {viewedMimic ? `${viewedMimic.name}: ` : ""}{found}
          </p>
        )}
      </div>
  );
}
