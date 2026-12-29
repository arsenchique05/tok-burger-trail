import { ArrowDown, MapPin, ShoppingBag, Truck } from "lucide-react";
import burger from "@/assets/burger-welcome.png.asset.json";
import { Button } from "@/components/ui/button";

export function BranchWelcome() {
  return (
    <section className="welcome-panel relative isolate overflow-hidden rounded-3xl border bg-secondary">
      <div className="grid items-center sm:grid-cols-[1.1fr_1fr]">
        <div className="relative z-10 px-6 pb-2 pt-7 sm:p-9">
          <p className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-primary">
            <MapPin aria-hidden="true" className="size-4" /> Сначала выберите филиал
          </p>
          <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight sm:text-5xl">
            Ваш бургер.
            <br />
            <span className="text-primary">Ваш первый шаг.</span>
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground sm:text-base">
            Нажмите на удобный филиал ниже — откроется меню. Добавьте любимые блюда и оформите
            доставку или самовывоз.
          </p>
          <Button
            className="mt-5 h-12 rounded-full px-6 text-sm font-bold"
            onClick={() =>
              document.getElementById("branches-list")?.scrollIntoView({ block: "start" })
            }
          >
            Выбрать филиал <ArrowDown aria-hidden="true" />
          </Button>
          <div className="mt-5 flex flex-wrap gap-4 text-xs font-bold text-secondary-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="size-4" aria-hidden="true" /> Доставка
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShoppingBag className="size-4" aria-hidden="true" /> Самовывоз
            </span>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-sm sm:max-w-none">
          <img
            src={burger.url}
            alt="Сочный бургер с сыром, салатом и хрустящей булочкой"
            width={1024}
            height={1024}
            fetchPriority="high"
            className="aspect-square w-full object-cover mix-blend-multiply"
          />
        </div>
      </div>
      <ol
        aria-label="Как заказать"
        className="relative grid grid-cols-3 gap-2 border-t bg-card/80 px-4 py-4 text-xs font-bold sm:px-8 sm:text-sm"
      >
        {["Выберите филиал", "Соберите заказ", "Доставка или самовывоз"].map((step, index) => (
          <li key={step} className="flex min-w-0 items-start gap-2">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
