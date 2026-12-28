import { Info } from "lucide-react";

export function DemoBanner() {
  return (
    <div
      role="note"
      className="bg-accent px-4 py-2.5 text-center text-xs font-bold text-accent-foreground sm:text-sm"
    >
      <span className="inline-flex items-center gap-2">
        <Info aria-hidden="true" className="size-4 shrink-0" />
        Демо: заказы не принимаются, время ускорено
      </span>
    </div>
  );
}
