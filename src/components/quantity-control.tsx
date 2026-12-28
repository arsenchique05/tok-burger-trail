import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function QuantityControl({
  quantity,
  onChange,
  label,
}: {
  quantity: number;
  onChange: (quantity: number) => void;
  label: string;
}) {
  return (
    <div
      className="inline-flex items-center gap-1 rounded-full bg-secondary p-1"
      aria-label={`Количество: ${label}`}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label={`Убавить ${label}`}
        onClick={() => onChange(quantity - 1)}
      >
        <Minus aria-hidden="true" />
      </Button>
      <span aria-live="polite" className="min-w-6 text-center text-sm font-extrabold">
        {quantity}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label={`Добавить ${label}`}
        disabled={quantity >= 20}
        onClick={() => onChange(quantity + 1)}
      >
        <Plus aria-hidden="true" />
      </Button>
    </div>
  );
}
