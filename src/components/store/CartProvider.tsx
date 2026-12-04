"use client";

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  size: string;
  color: string;
  unitPriceTnd: number;
  quantity: number;
  stock: number;
};

type CartState = { items: CartLine[]; ready: boolean };
type CartContextValue = CartState & {
  itemCount: number;
  subtotalTnd: number;
  addItem: (line: CartLine) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
};

const STORAGE_KEY = "clothing-by-asma-cart-v1";
const serverSnapshot: CartState = { items: [], ready: false };
let storageSnapshot: string | null | undefined;
let clientSnapshot: CartState | null = null;
const listeners = new Set<() => void>();

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const line = value as Partial<CartLine>;
  return typeof line.variantId === "string"
    && typeof line.productId === "string"
    && typeof line.slug === "string"
    && typeof line.name === "string"
    && (line.imageUrl === null || typeof line.imageUrl === "string")
    && typeof line.size === "string"
    && typeof line.color === "string"
    && typeof line.unitPriceTnd === "number"
    && Number.isFinite(line.unitPriceTnd)
    && line.unitPriceTnd > 0
    && typeof line.quantity === "number"
    && Number.isInteger(line.quantity)
    && line.quantity > 0
    && typeof line.stock === "number"
    && Number.isInteger(line.stock)
    && line.stock >= 0;
}

function getClientSnapshot(): CartState {
  if (typeof window === "undefined") return serverSnapshot;
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(STORAGE_KEY); } catch { /* Storage may be disabled by the browser. */ }
  if (clientSnapshot && raw === storageSnapshot) return clientSnapshot;

  let items: CartLine[] = [];
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        items = parsed.filter(isCartLine).map((line) => ({
          ...line,
          quantity: Math.max(1, Math.min(line.quantity, line.stock || line.quantity)),
        }));
      }
    } catch {
      try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* Ignore disabled storage. */ }
    }
  }
  storageSnapshot = raw;
  clientSnapshot = { items, ready: true };
  return clientSnapshot;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      storageSnapshot = undefined;
      clientSnapshot = null;
      notify();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function updateCart(update: (items: CartLine[]) => CartLine[]) {
  const current = getClientSnapshot().items;
  const items = update(current);
  const raw = JSON.stringify(items);
  try { window.localStorage.setItem(STORAGE_KEY, raw); } catch { /* Keep this session's in-memory cart. */ }
  storageSnapshot = raw;
  clientSnapshot = { items, ready: true };
  notify();
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getClientSnapshot, () => serverSnapshot);
  const value = useMemo<CartContextValue>(() => ({
    ...state,
    itemCount: state.items.reduce((sum, item) => sum + item.quantity, 0),
    subtotalTnd: state.items.reduce((sum, item) => sum + item.unitPriceTnd * item.quantity, 0),
    addItem(line) {
      updateCart((items) => {
        const current = items.find((item) => item.variantId === line.variantId);
        const requestedQuantity = Math.max(1, Math.floor(line.quantity));
        if (!current) return [...items, { ...line, quantity: Math.min(requestedQuantity, line.stock) }];
        return items.map((item) => item.variantId === line.variantId
          ? { ...item, ...line, quantity: Math.min(item.quantity + requestedQuantity, line.stock) }
          : item);
      });
    },
    setQuantity(variantId, quantity) {
      updateCart((items) => items.map((item) => item.variantId === variantId
        ? { ...item, quantity: Math.max(1, Math.min(Math.floor(quantity), item.stock || 1)) }
        : item));
    },
    removeItem(variantId) {
      updateCart((items) => items.filter((item) => item.variantId !== variantId));
    },
    clearCart() { updateCart(() => []); },
  }), [state]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart doit être utilisé dans CartProvider.");
  return context;
}
