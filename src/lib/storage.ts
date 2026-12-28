import type { Branch, Product } from "@/lib/api";
import type { CartItem, LastOrder } from "@/lib/order";

const CART_KEY = "tok-burger-cart";
const LAST_ORDER_KEY = "tok-burger-last-order";

export interface StoredCart {
  branchId: number | null;
  items: CartItem[];
}

function isProduct(value: unknown): value is Product {
  if (typeof value !== "object" || value === null) return false;
  const product = value as Record<string, unknown>;
  return (
    typeof product["id"] === "number" &&
    typeof product["name"] === "string" &&
    typeof product["description"] === "string" &&
    typeof product["price"] === "number" &&
    typeof product["image_url"] === "string"
  );
}

export function readStoredCart(): StoredCart {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return { branchId: null, items: [] };
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return { branchId: null, items: [] };
    const record = value as Record<string, unknown>;
    const items = Array.isArray(record["items"])
      ? record["items"]
          .filter((item): item is CartItem => {
            if (typeof item !== "object" || item === null) return false;
            const candidate = item as Record<string, unknown>;
            return isProduct(candidate["product"]) && typeof candidate["quantity"] === "number";
          })
          .map((item) => ({ ...item, quantity: Math.min(20, Math.max(1, item.quantity)) }))
      : [];
    return {
      branchId: typeof record["branchId"] === "number" ? record["branchId"] : null,
      items,
    };
  } catch {
    return { branchId: null, items: [] };
  }
}

export function writeStoredCart(cart: StoredCart): void {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch {
    // The app still works for this session when storage is unavailable.
  }
}

export function readLastOrder(): LastOrder | null {
  try {
    const raw = localStorage.getItem(LAST_ORDER_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const record = value as Record<string, unknown>;
    if (
      typeof record["publicId"] !== "string" ||
      typeof record["branchId"] !== "number" ||
      (record["deliveryType"] !== "delivery" && record["deliveryType"] !== "pickup") ||
      !Array.isArray(record["items"])
    ) {
      return null;
    }
    const items = record["items"].filter((item): item is LastOrder["items"][number] => {
      if (typeof item !== "object" || item === null) return false;
      const candidate = item as Record<string, unknown>;
      return typeof candidate["product"] === "number" && typeof candidate["quantity"] === "number";
    });
    return {
      publicId: record["publicId"],
      branchId: record["branchId"],
      deliveryType: record["deliveryType"],
      items,
    };
  } catch {
    return null;
  }
}

export function writeLastOrder(order: LastOrder): void {
  try {
    localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
  } catch {
    // Repeating an order is optional; checkout should not fail because of storage.
  }
}

export function findBranch(branches: Branch[], branchId: number | null): Branch | undefined {
  return branches.find((branch) => branch.id === branchId);
}
