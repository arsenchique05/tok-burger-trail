import type { CreateOrderInput, DeliveryType, MenuCategory, OrderStatus, Product } from "@/lib/api";

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface LastOrderItem {
  product: number;
  quantity: number;
}

export interface LastOrder {
  publicId: string;
  branchId: number;
  deliveryType: DeliveryType;
  items: LastOrderItem[];
}

export interface OrderStep {
  status: OrderStatus;
  label: string;
}

const PICKUP_STEPS: OrderStep[] = [
  { status: "accepted", label: "Принят" },
  { status: "cooking", label: "Готовится" },
  { status: "ready", label: "Готов" },
];

const DELIVERY_STEPS: OrderStep[] = [
  { status: "accepted", label: "Принят" },
  { status: "cooking", label: "Готовится" },
  { status: "on_the_way", label: "В пути" },
  { status: "delivered", label: "Выдан" },
];

export function getOrderSteps(deliveryType: DeliveryType): OrderStep[] {
  return deliveryType === "delivery" ? DELIVERY_STEPS : PICKUP_STEPS;
}

export function getActiveStepIndex(status: OrderStatus, deliveryType: DeliveryType): number {
  if (status === "cancelled") return -1;
  if (status === "delivered") return getOrderSteps(deliveryType).length - 1;
  if (status === "accepted") return 0;
  if (status === "cooking") return 1;
  if (status === "ready") return deliveryType === "pickup" ? 2 : 1;
  return deliveryType === "delivery" ? 2 : 1;
}

export function shouldPollOrder(status?: OrderStatus): boolean {
  return status !== "delivered" && status !== "cancelled";
}

export function addProduct(items: CartItem[], product: Product): CartItem[] {
  const existing = items.find((item) => item.product.id === product.id);
  if (existing) {
    if (existing.quantity >= 20) return items;
    return items.map((item) =>
      item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
    );
  }
  return [...items, { product, quantity: 1 }];
}

export function setProductQuantity(
  items: CartItem[],
  productId: number,
  quantity: number,
): CartItem[] {
  if (quantity <= 0) return items.filter((item) => item.product.id !== productId);
  return items.map((item) =>
    item.product.id === productId
      ? { ...item, quantity: Math.min(20, Math.max(1, quantity)) }
      : item,
  );
}

export function getCartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
}

export function repeatOrderItems(
  lastItems: LastOrderItem[],
  categories: MenuCategory[],
): { items: CartItem[]; skipped: number } {
  const products = new Map<number, Product>();
  for (const category of categories) {
    for (const product of category.products) products.set(product.id, product);
  }

  const items: CartItem[] = [];
  let skipped = 0;

  for (const lastItem of lastItems) {
    const product = products.get(lastItem.product);
    if (!product) {
      skipped += 1;
      continue;
    }

    const quantity = Math.min(20, Math.max(1, lastItem.quantity));
    const existing = items.find((item) => item.product.id === product.id);
    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + quantity);
    } else {
      items.push({ product, quantity });
    }
  }

  return { items, skipped };
}

export function buildOrderInput(
  branchId: number,
  deliveryType: DeliveryType,
  customer: { name: string; phone: string; address: string },
  items: CartItem[],
): CreateOrderInput {
  return {
    branch: branchId,
    delivery_type: deliveryType,
    customer_name: customer.name.trim(),
    phone: customer.phone.trim(),
    ...(deliveryType === "delivery" ? { address: customer.address.trim() } : {}),
    items: items.map((item) => ({ product: item.product.id, quantity: item.quantity })),
  };
}

export function formatPrice(value: number): string {
  return `${new Intl.NumberFormat("ru-KZ").format(value)} ₸`;
}

export function formatOrderDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
