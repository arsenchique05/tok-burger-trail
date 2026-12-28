import { useState } from "react";
import { Utensils } from "lucide-react";
import type { Product } from "@/lib/api";

export function ProductImage({ product, eager = false }: { product: Product; eager?: boolean }) {
  const [failed, setFailed] = useState(false);

  if (!product.image_url || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-secondary text-muted-foreground">
        <Utensils aria-hidden="true" className="size-6" />
        <span className="text-[10px] font-semibold">Фото скоро</span>
      </div>
    );
  }

  return (
    <img
      src={product.image_url}
      alt={product.name}
      className="h-full w-full object-cover"
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      onError={() => setFailed(true)}
    />
  );
}
