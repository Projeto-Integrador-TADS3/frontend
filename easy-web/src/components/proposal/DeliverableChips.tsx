import { DELIVERABLE_LABELS, DELIVERABLE_SHORT_LABELS } from "@/lib/catalog";
import { cn } from "@/lib/utils";

interface DeliverableChipsProps {
  deliverables?: number[] | null;
  /** compact: rótulo curto em tabelas; full: nome completo em cartões. */
  size?: "compact" | "full";
  className?: string;
}

/** Entregáveis da proposta (certificados, selo). Não renderiza nada sem entregáveis. */
const DeliverableChips = ({ deliverables, size = "compact", className }: DeliverableChipsProps) => {
  if (!deliverables || deliverables.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap", size === "compact" ? "gap-1" : "gap-1.5", className)} aria-label="Entregáveis">
      {deliverables.map((deliverable) => (
        <span
          key={deliverable}
          title={DELIVERABLE_LABELS[deliverable]}
          className={cn(
            "rounded-full border border-border",
            size === "compact"
              ? "px-1.5 py-px text-[10px] font-medium text-muted-foreground"
              : "px-2.5 py-0.5 text-xs font-medium",
          )}
        >
          {(size === "compact" ? DELIVERABLE_SHORT_LABELS : DELIVERABLE_LABELS)[deliverable] ?? deliverable}
        </span>
      ))}
    </div>
  );
};

export default DeliverableChips;
