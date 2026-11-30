import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const normalized = status.toUpperCase();
  const variant =
    normalized === "ISSUED"
      ? "issued"
      : normalized === "PENDING"
        ? "pending"
        : "draft";

  const dotClass =
    normalized === "ISSUED"
      ? "bg-emerald-600"
      : normalized === "PENDING"
        ? "bg-amber-500"
        : "bg-slate-400";

  return (
    <Badge variant={variant} className={cn("gap-1.5", className)}>
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", dotClass)}
      />
      {normalized}
    </Badge>
  );
}
