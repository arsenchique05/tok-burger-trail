export const BASE_URL = "http://127.0.0.1:8000/api";

export type DeliveryType = "delivery" | "pickup";
export type OrderStatus =
  "accepted" | "cooking" | "ready" | "on_the_way" | "delivered" | "cancelled";

export interface Branch {
  id: number;
  name: string;
  address: string;
  working_hours: string;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  image_url: string;
}

export interface MenuCategory {
  id: number;
  name: string;
  products: Product[];
}

export interface OrderItem {
  product: number;
  name: string;
  quantity: number;
  price: number;
}

export type Courier = string | { name?: string; phone?: string };

export interface Order {
  id: number;
  public_id: string;
  branch: Branch;
  delivery_type: DeliveryType;
  total: number;
  status: OrderStatus;
  status_label: string;
  courier: Courier | null;
  items: OrderItem[];
  created_at: string;
}

export interface CreateOrderInput {
  branch: number;
  delivery_type: DeliveryType;
  customer_name: string;
  phone: string;
  address?: string;
  items: Array<{ product: number; quantity: number }>;
}

export class ApiError extends Error {
  readonly status: number | null;
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    message: string,
    status: number | null = null,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function responseError(response: Response): Promise<ApiError> {
  const fieldErrors: Record<string, string[]> = {};
  let detail = "";

  try {
    const body: unknown = await response.json();
    if (isRecord(body)) {
      for (const [field, value] of Object.entries(body)) {
        if (Array.isArray(value)) {
          fieldErrors[field] = value.filter((item): item is string => typeof item === "string");
        } else if (field === "detail" && typeof value === "string") {
          detail = value;
        }
      }
    }
  } catch {
    // The status-specific message below is enough when the response is not JSON.
  }

  const message =
    detail ||
    (response.status === 400
      ? "Проверьте введённые данные и попробуйте ещё раз."
      : "Сервер не смог обработать запрос. Попробуйте ещё раз.");

  return new ApiError(message, response.status, fieldErrors);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: init?.body ? { "Content-Type": "application/json" } : {},
    });
  } catch {
    throw new ApiError(
      "Не удалось связаться с сервером. Проверьте, что локальный бэкенд запущен, и повторите.",
    );
  }

  if (!response.ok) {
    throw await responseError(response);
  }

  return (await response.json()) as T;
}

export function getBranches(): Promise<Branch[]> {
  return request<Branch[]>("/branches/");
}

export function getMenu(): Promise<MenuCategory[]> {
  return request<MenuCategory[]>("/menu/");
}

export function getOrder(publicId: string): Promise<Order> {
  return request<Order>(`/orders/${encodeURIComponent(publicId)}/`);
}

export function postOrder(input: CreateOrderInput): Promise<Order> {
  return request<Order>("/orders/", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Что-то пошло не так. Попробуйте ещё раз.";
}

export function getFieldErrorMessages(error: unknown): string[] {
  if (!(error instanceof ApiError)) return [];
  return Object.values(error.fieldErrors).flat();
}
