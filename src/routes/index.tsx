import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Clock3,
  MapPin,
  Plus,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState, LoadingState } from "@/components/states";
import { ProductImage } from "@/components/product-image";
import { QuantityControl } from "@/components/quantity-control";
import {
  getBranches,
  getErrorMessage,
  getFieldErrorMessages,
  getMenu,
  postOrder,
  type Branch,
  type DeliveryType,
  type MenuCategory,
  type Order,
  type Product,
} from "@/lib/api";
import {
  addProduct,
  buildOrderInput,
  formatPrice,
  getCartCount,
  getCartTotal,
  repeatOrderItems,
  setProductQuantity,
  type CartItem,
  type LastOrder,
} from "@/lib/order";
import {
  findBranch,
  readLastOrder,
  readStoredCart,
  writeLastOrder,
  writeStoredCart,
} from "@/lib/storage";

export const Route = createFileRoute("/")({
  validateSearch: (search): { repeat?: boolean } =>
    search["repeat"] === "1" ? { repeat: true } : {},
  head: () => ({
    meta: [
      { title: "Tok Burger — бургеры рядом" },
      {
        name: "description",
        content: "Демо-заказ бургеров Tok Burger с доставкой или самовывозом.",
      },
      { property: "og:title", content: "Tok Burger — бургеры рядом" },
      {
        property: "og:description",
        content: "Выберите филиал, соберите заказ и следите за его статусом.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Screen = "branches" | "menu" | "checkout";

function Index() {
  const { repeat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [screen, setScreen] = useState<Screen>("branches");
  const [branchId, setBranchId] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [lastOrder, setLastOrder] = useState<LastOrder | null>(null);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const restoreAttempted = useRef(false);

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: getBranches,
    retry: false,
  });
  const menuQuery = useQuery({
    queryKey: ["menu"],
    queryFn: getMenu,
    retry: false,
    enabled: screen !== "branches" || repeat === true,
  });

  const selectedBranch = branchesQuery.data ? findBranch(branchesQuery.data, branchId) : undefined;
  const cartCount = useMemo(() => getCartCount(cart), [cart]);
  const cartTotal = useMemo(() => getCartTotal(cart), [cart]);

  useEffect(() => {
    const stored = readStoredCart();
    setCart(stored.items);
    setBranchId(stored.branchId);
    setLastOrder(readLastOrder());
    setStorageLoaded(true);
  }, []);

  useEffect(() => {
    if (storageLoaded) writeStoredCart({ branchId, items: cart });
  }, [branchId, cart, storageLoaded]);

  useEffect(() => {
    if (restoreAttempted.current || !storageLoaded || !branchesQuery.data || repeat) return;
    restoreAttempted.current = true;
    if (cart.length > 0 && selectedBranch) setScreen("menu");
  }, [branchesQuery.data, cart.length, repeat, selectedBranch, storageLoaded]);

  useEffect(() => {
    if (!repeat || !storageLoaded) return;
    if (!lastOrder) {
      setNotice("Здесь появится последний заказ — пока повторять нечего.");
      void navigate({ to: "/", search: {}, replace: true });
      return;
    }
    if (!branchesQuery.data || !menuQuery.data) return;

    const result = repeatOrderItems(lastOrder.items, menuQuery.data);
    const repeatedBranch = findBranch(branchesQuery.data, lastOrder.branchId);
    setCart(result.items);
    setBranchId(repeatedBranch?.id ?? null);
    setScreen(repeatedBranch && result.items.length > 0 ? "menu" : "branches");
    if (result.items.length === 0) {
      setNotice("Блюда из прошлого заказа сейчас недоступны. Выберите что-нибудь новое.");
    } else if (!repeatedBranch) {
      setNotice("Блюда добавлены, но прежний филиал недоступен. Выберите другой.");
    } else if (result.skipped > 0) {
      setNotice("Некоторые блюда из прошлого заказа недоступны и не добавлены.");
    } else {
      setNotice("Прошлый заказ добавлен в корзину.");
    }
    void navigate({ to: "/", search: {}, replace: true });
  }, [branchesQuery.data, lastOrder, menuQuery.data, navigate, repeat, storageLoaded]);

  function selectBranch(branch: Branch) {
    setBranchId(branch.id);
    setNotice(null);
    setScreen("menu");
  }

  function changeQuantity(productId: number, quantity: number) {
    setCart((items) => setProductQuantity(items, productId, quantity));
  }

  function orderCreated(order: Order) {
    const previous: LastOrder = {
      publicId: order.public_id,
      branchId: order.branch.id,
      deliveryType: order.delivery_type,
      items: order.items.map((item) => ({ product: item.product, quantity: item.quantity })),
    };
    writeLastOrder(previous);
    setLastOrder(previous);
    setCart([]);
    setBranchId(order.branch.id);
    void navigate({ to: "/orders/$publicId", params: { publicId: order.public_id } });
  }

  function repeatPreviousOrder() {
    void navigate({ to: "/", search: { repeat: true } });
  }

  let content;
  if (repeat) {
    if (branchesQuery.isError || menuQuery.isError) {
      content = (
        <ErrorState
          message={getErrorMessage(branchesQuery.error ?? menuQuery.error)}
          onRetry={() => {
            void branchesQuery.refetch();
            void menuQuery.refetch();
          }}
        />
      );
    } else {
      content = <LoadingState label="Собираем прошлый заказ…" />;
    }
  } else if (branchesQuery.isPending) {
    content = <LoadingState label="Загружаем филиалы…" />;
  } else if (branchesQuery.isError) {
    content = (
      <ErrorState
        message={getErrorMessage(branchesQuery.error)}
        onRetry={() => void branchesQuery.refetch()}
      />
    );
  } else if (screen === "branches" || !selectedBranch) {
    content = (
      <BranchSelection
        branches={branchesQuery.data ?? []}
        hasLastOrder={Boolean(lastOrder)}
        notice={notice}
        onSelect={selectBranch}
        onRepeat={repeatPreviousOrder}
      />
    );
  } else if (screen === "menu") {
    if (menuQuery.isPending) {
      content = <LoadingState label="Загружаем меню…" />;
    } else if (menuQuery.isError) {
      content = (
        <ErrorState
          message={getErrorMessage(menuQuery.error)}
          onRetry={() => void menuQuery.refetch()}
        />
      );
    } else {
      content = (
        <MenuView
          categories={menuQuery.data ?? []}
          branch={selectedBranch}
          cart={cart}
          cartCount={cartCount}
          cartTotal={cartTotal}
          notice={notice}
          onAdd={(product) => setCart((items) => addProduct(items, product))}
          onQuantity={changeQuantity}
          onCheckout={() => setScreen("checkout")}
          onChangeBranch={() => setScreen("branches")}
        />
      );
    }
  } else {
    content = (
      <CheckoutView
        branch={selectedBranch}
        items={cart}
        onBack={() => setScreen("menu")}
        onQuantity={changeQuantity}
        onCreated={orderCreated}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/"
            className="font-display text-lg font-extrabold tracking-tight"
            aria-label="Tok Burger — на главную"
          >
            TOK <span className="text-primary">BURGER</span>
          </Link>
          {screen !== "branches" && !repeat ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-full"
              onClick={() => setScreen("branches")}
            >
              <MapPin aria-hidden="true" />
              Филиалы
            </Button>
          ) : (
            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              демо-меню
            </span>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 pb-32 pt-6 sm:px-6 sm:pt-8">{content}</main>
    </div>
  );
}

function BranchSelection({
  branches,
  hasLastOrder,
  notice,
  onSelect,
  onRepeat,
}: {
  branches: Branch[];
  hasLastOrder: boolean;
  notice: string | null;
  onSelect: (branch: Branch) => void;
  onRepeat: () => void;
}) {
  return (
    <>
      <section className="relative overflow-hidden rounded-3xl bg-foreground px-6 py-8 text-background sm:px-10 sm:py-12">
        <div
          className="absolute -right-8 -top-12 size-40 rounded-full bg-primary/80"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-16 right-16 size-32 rounded-full bg-accent/80"
          aria-hidden="true"
        />
        <p className="relative text-xs font-extrabold uppercase tracking-[0.2em] text-accent">
          01 / Ваш филиал
        </p>
        <h1 className="relative mt-4 max-w-xl font-display text-3xl font-extrabold leading-tight sm:text-5xl">
          Выберите, где готовить
        </h1>
        <p className="relative mt-4 max-w-md text-sm leading-6 text-background/75 sm:text-base">
          Один клик — и вы уже ближе к своему бургеру. Доставка или самовывоз — решайте сами.
        </p>
      </section>

      {notice ? <Notice text={notice} /> : null}

      <section className="mt-8" aria-labelledby="branches-title">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
              Tok Burger
            </p>
            <h2 id="branches-title" className="mt-1 font-display text-xl font-bold">
              Филиалы рядом
            </h2>
          </div>
          <span className="text-sm font-semibold text-muted-foreground">
            {branches.length} филиала
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {branches.map((branch) => (
            <button
              key={branch.id}
              type="button"
              className="group flex items-center gap-4 rounded-2xl border bg-card p-5 text-left shadow-sm transition hover:border-primary hover:shadow-md"
              onClick={() => onSelect(branch)}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                <Store aria-hidden="true" className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-base font-bold">
                  {branch.name}
                </span>
                <span className="mt-1 block text-sm leading-5 text-muted-foreground">
                  {branch.address}
                </span>
                <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <Clock3 aria-hidden="true" className="size-3.5 text-primary" />
                  {branch.working_hours}
                </span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="size-5 shrink-0 text-primary transition group-hover:translate-x-1"
              />
            </button>
          ))}
        </div>
      </section>

      {hasLastOrder ? (
        <section className="mt-6 flex flex-col gap-4 rounded-2xl bg-secondary p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold">Тот же вкус — снова?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Добавим прошлый заказ в корзину одним нажатием.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="shrink-0 rounded-full"
            onClick={onRepeat}
          >
            Повторить заказ
            <ArrowRight aria-hidden="true" />
          </Button>
        </section>
      ) : null}
    </>
  );
}

function Notice({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="mt-4 rounded-2xl border border-primary/30 bg-secondary px-4 py-3 text-sm font-semibold"
    >
      {text}
    </div>
  );
}

function MenuView({
  categories,
  branch,
  cart,
  cartCount,
  cartTotal,
  notice,
  onAdd,
  onQuantity,
  onCheckout,
  onChangeBranch,
}: {
  categories: MenuCategory[];
  branch: Branch;
  cart: CartItem[];
  cartCount: number;
  cartTotal: number;
  notice: string | null;
  onAdd: (product: Product) => void;
  onQuantity: (productId: number, quantity: number) => void;
  onCheckout: () => void;
  onChangeBranch: () => void;
}) {
  return (
    <>
      <button
        type="button"
        className="flex w-full items-center gap-3 rounded-2xl border bg-card p-4 text-left"
        onClick={onChangeBranch}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
          <MapPin aria-hidden="true" className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold uppercase tracking-widest text-muted-foreground">
            Готовим для вас
          </span>
          <span className="mt-0.5 block truncate font-display text-sm font-bold">
            {branch.name}
          </span>
        </span>
        <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-primary" />
      </button>
      {notice ? <Notice text={notice} /> : null}
      <div className="mt-7 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
            02 / Выбирайте
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold">Меню</h1>
        </div>
        <span className="pb-1 text-sm font-semibold text-muted-foreground">
          {cartCount} в корзине
        </span>
      </div>

      <nav aria-label="Категории меню" className="mt-5 flex gap-2 overflow-x-auto pb-2">
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            className="shrink-0 rounded-full border bg-card px-4 py-2 text-sm font-bold transition hover:border-primary hover:text-primary"
            onClick={() =>
              document
                .getElementById(`category-${category.id}`)
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
          >
            {category.name}
          </button>
        ))}
      </nav>

      <div className="mt-4 space-y-10">
        {categories.map((category, categoryIndex) => (
          <section
            key={category.id}
            id={`category-${category.id}`}
            className="scroll-mt-24"
            aria-labelledby={`category-title-${category.id}`}
          >
            <h2 id={`category-title-${category.id}`} className="font-display text-xl font-bold">
              {category.name}
            </h2>
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {category.products.map((product, productIndex) => {
                const cartItem = cart.find((item) => item.product.id === product.id);
                return (
                  <article
                    key={product.id}
                    className="flex gap-4 rounded-2xl border bg-card p-3 shadow-sm"
                  >
                    <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl sm:h-32 sm:w-32">
                      <ProductImage
                        product={product}
                        eager={categoryIndex === 0 && productIndex === 0}
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col py-1">
                      <h3 className="font-display text-sm font-bold leading-5">{product.name}</h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                        {product.description || "Сочный выбор для вашего заказа."}
                      </p>
                      <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
                        <span className="font-display text-sm font-extrabold">
                          {formatPrice(product.price)}
                        </span>
                        {cartItem ? (
                          <QuantityControl
                            quantity={cartItem.quantity}
                            label={product.name}
                            onChange={(quantity) => onQuantity(product.id, quantity)}
                          />
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            className="rounded-full"
                            aria-label={`Добавить ${product.name}`}
                            onClick={() => onAdd(product)}
                          >
                            <Plus aria-hidden="true" />
                            Добавить
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {cartCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 p-4 backdrop-blur">
          <div className="mx-auto max-w-3xl">
            <Button
              type="button"
              className="h-14 w-full rounded-2xl px-5 text-base"
              onClick={onCheckout}
            >
              <ShoppingBag aria-hidden="true" />
              <span>Корзина · {cartCount}</span>
              <span className="ml-auto font-display text-sm">{formatPrice(cartTotal)}</span>
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function CheckoutView({
  branch,
  items,
  onBack,
  onQuantity,
  onCreated,
}: {
  branch: Branch;
  items: CartItem[];
  onBack: () => void;
  onQuantity: (productId: number, quantity: number) => void;
  onCreated: (order: Order) => void;
}) {
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("delivery");
  const [name, setName] = useState("Тест");
  const [phone, setPhone] = useState("+7 700 000 00 00");
  const [address, setAddress] = useState("Тестовый адрес");
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const total = getCartTotal(items);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation: string[] = [];
    if (!name.trim()) validation.push("Введите имя.");
    if (!phone.trim()) validation.push("Введите телефон.");
    if (deliveryType === "delivery" && !address.trim()) validation.push("Введите адрес доставки.");
    if (items.length === 0) validation.push("Добавьте хотя бы одно блюдо в корзину.");
    if (validation.length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setErrors([]);
    try {
      const order = await postOrder(
        buildOrderInput(branch.id, deliveryType, { name, phone, address }, items),
      );
      onCreated(order);
    } catch (error) {
      const fieldMessages = getFieldErrorMessages(error);
      setErrors(fieldMessages.length > 0 ? fieldMessages : [getErrorMessage(error)]);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <button
        type="button"
        className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground"
        onClick={onBack}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Вернуться в меню
      </button>
      <p className="mt-6 text-xs font-extrabold uppercase tracking-widest text-primary">
        03 / Последний штрих
      </p>
      <h1 className="mt-1 font-display text-3xl font-extrabold">Оформление</h1>
      <p className="mt-2 text-sm text-muted-foreground">Проверьте заказ и куда его привезти.</p>

      <form className="mt-7 space-y-6" onSubmit={submit}>
        <section className="rounded-3xl border bg-card p-5" aria-labelledby="cart-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="cart-title" className="font-display text-lg font-bold">
              Ваш заказ
            </h2>
            <span className="text-sm font-semibold text-muted-foreground">
              {getCartCount(items)} шт.
            </span>
          </div>
          <div className="mt-4 divide-y">
            {items.map((item) => (
              <div
                key={item.product.id}
                className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{item.product.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatPrice(item.product.price * item.quantity)}
                  </p>
                </div>
                <QuantityControl
                  quantity={item.quantity}
                  label={item.product.name}
                  onChange={(quantity) => onQuantity(item.product.id, quantity)}
                />
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center justify-between border-t pt-4">
            <span className="font-bold">Итого</span>
            <span className="font-display text-xl font-extrabold">{formatPrice(total)}</span>
          </div>
        </section>

        <section className="rounded-3xl border bg-card p-5" aria-labelledby="delivery-title">
          <h2 id="delivery-title" className="font-display text-lg font-bold">
            Как получить?
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-secondary p-1.5">
            <button
              type="button"
              aria-pressed={deliveryType === "delivery"}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition ${deliveryType === "delivery" ? "bg-card shadow-sm" : "text-muted-foreground"}`}
              onClick={() => setDeliveryType("delivery")}
            >
              <Truck aria-hidden="true" className="size-4" />
              Доставка
            </button>
            <button
              type="button"
              aria-pressed={deliveryType === "pickup"}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold transition ${deliveryType === "pickup" ? "bg-card shadow-sm" : "text-muted-foreground"}`}
              onClick={() => setDeliveryType("pickup")}
            >
              <Store aria-hidden="true" className="size-4" />
              Самовывоз
            </button>
          </div>
          <div className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              {deliveryType === "delivery"
                ? `Доставим из филиала ${branch.name}`
                : `Забрать: ${branch.name}, ${branch.address}`}
            </span>
          </div>
        </section>

        <section className="rounded-3xl border bg-card p-5" aria-labelledby="contacts-title">
          <h2 id="contacts-title" className="font-display text-lg font-bold">
            Ваши данные
          </h2>
          <div className="mt-5 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customer-name">Имя</Label>
              <Input
                id="customer-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                className="h-12 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customer-phone">Телефон</Label>
              <Input
                id="customer-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                autoComplete="tel"
                className="h-12 rounded-xl"
              />
            </div>
            {deliveryType === "delivery" ? (
              <div className="space-y-2">
                <Label htmlFor="customer-address">Адрес доставки</Label>
                <Textarea
                  id="customer-address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  autoComplete="street-address"
                  rows={3}
                  className="rounded-xl"
                />
              </div>
            ) : null}
          </div>
        </section>

        {errors.length > 0 ? (
          <div
            role="alert"
            className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-semibold text-destructive"
          >
            <ul className="list-disc space-y-1 pl-5">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <Button
          type="submit"
          className="h-14 w-full rounded-2xl text-base"
          disabled={submitting || items.length === 0}
        >
          {submitting ? "Отправляем…" : `Оформить заказ · ${formatPrice(total)}`}
          {!submitting ? <ArrowRight aria-hidden="true" /> : null}
        </Button>
        <p className="text-center text-xs leading-5 text-muted-foreground">
          Это демо: реальный заказ и оплата не производятся.
        </p>
      </form>
    </div>
  );
}
