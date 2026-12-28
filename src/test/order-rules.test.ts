import { describe, expect, it } from "vitest";

import type { MenuCategory, Product } from "@/lib/api";
import {
  addProduct,
  buildOrderInput,
  getActiveStepIndex,
  getOrderSteps,
  repeatOrderItems,
  setProductQuantity,
  shouldPollOrder,
} from "@/lib/order";

function product(id: number, name = `Бургер ${id}`): Product {
  return { id, name, description: "Тестовое описание", price: 2000, image_url: "" };
}

describe("Tok Burger order rules", () => {
  it("keeps quantity between 1 and 20 and removes an item at zero", () => {
    const first = product(1);
    let items = addProduct([], first);
    for (let index = 0; index < 25; index += 1) items = addProduct(items, first);
    expect(items[0]?.quantity).toBe(20);
    expect(setProductQuantity(items, 1, 0)).toEqual([]);
  });

  it("repeats only products that are still present in the API menu", () => {
    const categories: MenuCategory[] = [
      { id: 1, name: "Бургеры", products: [product(1, "Актуальный бургер")] },
    ];
    const result = repeatOrderItems(
      [
        { product: 1, quantity: 2 },
        { product: 99, quantity: 1 },
      ],
      categories,
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.product.name).toBe("Актуальный бургер");
    expect(result.items[0]?.quantity).toBe(2);
    expect(result.skipped).toBe(1);
  });

  it("sends ids and quantities without client prices or totals", () => {
    const input = buildOrderInput(
      7,
      "delivery",
      { name: " Тест ", phone: " +7 700 000 00 00 ", address: " Тестовый адрес " },
      [{ product: product(1), quantity: 2 }],
    );
    expect(input).toEqual({
      branch: 7,
      delivery_type: "delivery",
      customer_name: "Тест",
      phone: "+7 700 000 00 00",
      address: "Тестовый адрес",
      items: [{ product: 1, quantity: 2 }],
    });
    expect("price" in input).toBe(false);
    expect("total" in input).toBe(false);
  });

  it("omits address for pickup and keeps polling on ready", () => {
    const input = buildOrderInput(
      7,
      "pickup",
      { name: "Тест", phone: "+7 700 000 00 00", address: "Не нужен" },
      [{ product: product(1), quantity: 1 }],
    );
    expect("address" in input).toBe(false);
    expect(shouldPollOrder("ready")).toBe(true);
    expect(shouldPollOrder("delivered")).toBe(false);
    expect(shouldPollOrder("cancelled")).toBe(false);
  });

  it("uses the requested pickup and delivery progress steps", () => {
    expect(getOrderSteps("pickup").map((step) => step.label)).toEqual([
      "Принят",
      "Готовится",
      "Готов",
    ]);
    expect(getOrderSteps("delivery").map((step) => step.label)).toEqual([
      "Принят",
      "Готовится",
      "В пути",
      "Выдан",
    ]);
    expect(getActiveStepIndex("ready", "pickup")).toBe(2);
    expect(getActiveStepIndex("on_the_way", "delivery")).toBe(2);
  });
});
