import { CircleAlert, LoaderCircle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoadingState({ label = "Загружаем…" }: { label?: string }) {
  return (
    <div
      role="status"
      className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-3xl border bg-card p-8 text-center"
    >
      <LoaderCircle aria-hidden="true" className="size-7 animate-spin text-primary" />
      <p className="font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex min-h-56 flex-col items-center justify-center rounded-3xl border border-destructive/30 bg-card p-8 text-center"
    >
      <CircleAlert aria-hidden="true" className="mb-3 size-8 text-destructive" />
      <h2 className="font-display text-lg font-bold">Не получилось загрузить</h2>
      <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{message}</p>
      <Button type="button" variant="outline" className="mt-5 rounded-full" onClick={onRetry}>
        <RotateCw aria-hidden="true" />
        Повторить
      </Button>
    </div>
  );
}
