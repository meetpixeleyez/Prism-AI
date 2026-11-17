"use client";
import { useState } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function Thinking({ reasoning, active, ms }: { reasoning: string; active: boolean; ms?: number }) {
  const [manual, setManual] = useState<boolean | null>(null);
  const open = manual ?? active;
  const secs = ms ? Math.max(1, Math.round(ms / 1000)) : null;

  return (
    <div className="mb-2.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setManual(!open)}
        className="group inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-surface/70 px-3 py-1 text-xs font-medium text-muted-foreground transition-all duration-150 hover:bg-muted hover:text-foreground"
      >
        <Sparkles className={cn("h-3 w-3 text-[#7A52EB] transition-transform", active && "animate-spin")} />
        <span>{active ? "Thinking…" : secs ? `Thought for ${secs}s` : "Reasoning process"}</span>
        <ChevronRight className={cn("h-3.5 w-3.5 transition-transform duration-200", open && "rotate-90")} />
      </button>

      {open && (
        <div className="mt-2.5 rounded-2xl border border-border/60 bg-muted/30 p-3.5 text-xs sm:text-sm leading-relaxed text-muted-foreground max-h-72 overflow-y-auto whitespace-pre-wrap font-mono">
          {reasoning}
          {active && <span className="caret" />}
        </div>
      )}
    </div>
  );
}
