import { BadgeCheck } from "lucide-react";
import { SEAL_NAME, getClassificationLabel } from "@/lib/natel";
import { cn } from "@/lib/utils";

interface NatelBadgeProps {
  classification: number | null | undefined;
  /** Mostra só o selo, sem o rótulo da classificação. */
  compact?: boolean;
  className?: string;
}

/** Selo Anatel com a classificação (Acreditado; Rastreável só em propostas antigas). Não renderiza nada sem classificação. */
const NatelBadge = ({ classification, compact = false, className }: NatelBadgeProps) => {
  const label = getClassificationLabel(classification);
  if (!label) return null;
  return (
    <span
      title={`${SEAL_NAME} · ${label}`}
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700",
        className,
      )}
    >
      <BadgeCheck className="h-3.5 w-3.5" />
      Anatel{compact ? "" : ` · ${label}`}
    </span>
  );
};

export default NatelBadge;
