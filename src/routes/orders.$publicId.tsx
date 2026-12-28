import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  MapPin,
  RefreshCw,
  ShoppingBag,
  Truck,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ErrorState, LoadingState } from "@/components/states";
import { getErrorMessage, getOrder, type Courier } from "@/lib/api";
import {
  formatOrderDate,
  formatPrice,
  getActiveStepIndex,
  getOrderSteps,
  shouldPollOrder,
} from "@/lib/order";

export const Route = createFileRoute("/orders/$publicId")({
  head: () => ({
    meta: [
      { title: "Статус заказа — Tok Burger" },
      { name: "description", content: "Отслеживание демо-заказа Tok Burger." },
      { property: "og:title", content: "Статус заказа — Tok Burger" },
      {
        property: "og:description",
        content: "Следите за приготовлением и доставкой заказа Tok Burger.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OrderStatusPage,
});

function courierDetails(courier: Courier): { name: string; phone: string | null } {
  if (typeof courier === "string") return { name: courier, phone: null };
  return { name: courier.name?.trim() || "Курьер назначен", phone: courier.phone ?? null };
}

function OrderStatusPage() {
  const { publicId } = Route.useParams();
  const orderQuery = useQuery({
    queryKey: ["order", publicId],
    queryFn: () => getOrder(publicId),
    retry: false,
    refetchInterval: (query) => (shouldPollOrder(query.state.data?.status) ? 3000 : false),
    refetchOnWindowFocus: false,
  });

  if (orderQuery.isPending) {
    return (
      <OrderShell>
        <LoadingState label="Узнаём статус заказа…" />
      </OrderShell>
    );
  }

  const order = orderQuery.data;
  if (!order) {
    return (
      <OrderShell>
        <ErrorState
          message={getErrorMessage(orderQuery.error)}
          onRetry={() => void orderQuery.refetch()}
        />
      </OrderShell>
    );
  }

  const steps = getOrderSteps(order.delivery_type);
  const activeIndex = getActiveStepIndex(order.status, order.delivery_type);
  const progress = activeIndex < 0 ? 0 : (activeIndex / (steps.length - 1)) * 100;
  const polling = shouldPollOrder(order.status);
  const courier = order.courier ? courierDetails(order.courier) : null;

  return (
    <OrderShell>
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />В меню
          </Link>
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
            04 / Статус
          </span>
        </div>

        {orderQuery.isError ? (
          <div
            role="alert"
            className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
          >
            <span>{getErrorMessage(orderQuery.error)}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0 rounded-full"
              onClick={() => void orderQuery.refetch()}
            >
              Повторить
            </Button>
          </div>
        ) : null}

        <section className="mt-5 rounded-3xl bg-foreground p-6 text-background sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-accent">
                Заказ №{order.id}
              </p>
              <h1 className="mt-3 font-display text-3xl font-extrabold">
                {order.status === "cancelled" ? "Заказ отменён" : order.status_label}
              </h1>
              <p className="mt-2 text-sm text-background/70">
                Создан {formatOrderDate(order.created_at)}
              </p>
            </div>
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              {order.delivery_type === "delivery" ? (
                <Truck aria-hidden="true" />
              ) : (
                <ShoppingBag aria-hidden="true" />
              )}
            </span>
          </div>

          {order.status === "cancelled" ? (
            <div
              role="alert"
              className="mt-6 rounded-2xl bg-destructive px-4 py-4 font-display text-sm font-bold text-destructive-foreground"
            >
              Заказ отменён
            </div>
          ) : (
            <div className="mt-8">
              <div
                role="progressbar"
                aria-label="Прогресс заказа"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                className="h-2 overflow-hidden rounded-full bg-background/20"
              >
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <ol
                className="mt-4 grid grid-cols-3 gap-2"
                style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
              >
                {steps.map((step, index) => (
                  <li
                    key={step.status}
                    aria-current={index === activeIndex ? "step" : undefined}
                    className="text-center"
                  >
                    <span
                      className={`mx-auto flex size-7 items-center justify-center rounded-full text-xs font-extrabold ${index <= activeIndex ? "bg-accent text-accent-foreground" : "bg-background/15 text-background/60"}`}
                    >
                      {index + 1}
                    </span>
                    <span
                      className={`mt-2 block text-xs font-bold leading-4 ${index <= activeIndex ? "text-background" : "text-background/50"}`}
                    >
                      {step.label}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-background/65">
            <RefreshCw
              aria-hidden="true"
              className={`size-3.5 ${orderQuery.isFetching && polling ? "animate-spin" : ""}`}
            />
            {polling ? "Обновляем статус каждые 3 секунды" : "Это финальный статус заказа"}
          </div>
        </section>

        {courier ? (
          <section
            className="mt-4 flex items-center gap-4 rounded-2xl border bg-card p-5"
            aria-label="Информация о курьере"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              <UserRound aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Ваш курьер
              </p>
              <p className="mt-1 font-display text-base font-bold">{courier.name}</p>
              {courier.phone ? (
                <p className="mt-1 text-sm text-muted-foreground">{courier.phone}</p>
              ) : null}
            </div>
          </section>
        ) : null}

        <section
          className="mt-4 rounded-3xl border bg-card p-5"
          aria-labelledby="order-items-title"
        >
          <h2 id="order-items-title" className="font-display text-lg font-bold">
            Состав заказа
          </h2>
          <div className="mt-3 divide-y">
            {order.items.map((item) => (
              <div
                key={item.product}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <span className="min-w-0">
                  <span className="font-bold">{item.name}</span>
                  <span className="ml-2 text-muted-foreground">× {item.quantity}</span>
                </span>
                <span className="shrink-0 font-bold">
                  {formatPrice(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between border-t pt-4">
            <span className="font-bold">Итого</span>
            <span className="font-display text-xl font-extrabold">{formatPrice(order.total)}</span>
          </div>
        </section>

        <section className="mt-4 rounded-3xl border bg-card p-5">
          <h2 className="font-display text-lg font-bold">Филиал</h2>
          <p className="mt-3 font-bold">{order.branch.name}</p>
          <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            {order.branch.address}
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <Clock3 aria-hidden="true" className="size-4 text-primary" />
            {order.branch.working_hours}
          </p>
        </section>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Button asChild className="h-12 rounded-2xl">
            <Link to="/" search={{ repeat: true }}>
              Повторить заказ
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-12 rounded-2xl">
            <Link to="/">Выбрать другой филиал</Link>
          </Button>
        </div>
      </div>
    </OrderShell>
  );
}

function OrderShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="font-display text-lg font-extrabold tracking-tight">
            TOK <span className="text-primary">BURGER</span>
          </Link>
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
            демо-заказ
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8">{children}</main>
    </div>
  );
}
