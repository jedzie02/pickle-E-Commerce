"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { CartHydrateLine } from "@/lib/validators/cart.validator";

const STORAGE_KEY = "pickleball_cart_v1";
const CART_EVENT = "pickleball_cart_updated";
const EMPTY_CART: CartHydrateLine[] = [];

let cachedRaw: string | null = null;
let cachedParsed: CartHydrateLine[] = EMPTY_CART;

interface CartContextValue {
  items: CartHydrateLine[];
  totalQuantity: number;
  isHydrated: boolean;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  setDrawerOpen: (open: boolean) => void;
  addItem: (
    variantId: string,
    quantity: number,
    seenPriceCentavos?: number
  ) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  acknowledgePriceChanges: (priceMap: Record<string, number>) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readStoredCartSnapshot(): CartHydrateLine[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;

    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_CART;
      return cachedParsed;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_CART;
      return cachedParsed;
    }

    cachedParsed = parsed.filter(
      (x): x is CartHydrateLine =>
        typeof x?.variantId === "string" &&
        Number.isInteger(x?.quantity) &&
        x.quantity > 0
    );
    return cachedParsed;
  } catch {
    return EMPTY_CART;
  }
}

function writeStoredCart(nextItems: CartHydrateLine[]): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(nextItems);
    cachedRaw = serialized;
    cachedParsed = nextItems;
    window.localStorage.setItem(STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function subscribeToCart(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(CART_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(CART_EVENT, handler);
  };
}

const emptySubscribe = () => () => {};

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const items = useSyncExternalStore(
    subscribeToCart,
    readStoredCartSnapshot,
    () => EMPTY_CART
  );

  const addItem = useCallback(
    (variantId: string, quantity: number, seenPriceCentavos?: number) => {
      const safeQty = Math.min(99, Math.max(1, Math.floor(quantity)));
      const prev = readStoredCartSnapshot();
      const existing = prev.find((i) => i.variantId === variantId);
      const next = existing
        ? prev.map((i) =>
            i.variantId === variantId
              ? {
                  ...i,
                  quantity: Math.min(99, i.quantity + safeQty),
                  seenPriceCentavos: seenPriceCentavos ?? i.seenPriceCentavos,
                }
              : i
          )
        : [...prev, { variantId, quantity: safeQty, seenPriceCentavos }];
      writeStoredCart(next);
    },
    []
  );

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    const safeQty = Math.floor(quantity);
    const prev = readStoredCartSnapshot();
    const next =
      safeQty <= 0
        ? prev.filter((i) => i.variantId !== variantId)
        : prev.map((i) =>
            i.variantId === variantId
              ? { ...i, quantity: Math.min(99, safeQty) }
              : i
          );
    writeStoredCart(next);
  }, []);

  const removeItem = useCallback((variantId: string) => {
    const prev = readStoredCartSnapshot();
    writeStoredCart(prev.filter((i) => i.variantId !== variantId));
  }, []);

  const acknowledgePriceChanges = useCallback(
    (priceMap: Record<string, number>) => {
      const prev = readStoredCartSnapshot();
      const next = prev.map((item) =>
        priceMap[item.variantId] !== undefined
          ? { ...item, seenPriceCentavos: priceMap[item.variantId] }
          : item
      );
      writeStoredCart(next);
    },
    []
  );

  const clearCart = useCallback(() => {
    writeStoredCart(EMPTY_CART);
  }, []);

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      totalQuantity,
      isHydrated,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      setDrawerOpen,
      addItem,
      updateQuantity,
      acknowledgePriceChanges,
      removeItem,
      clearCart,
    }),
    [
      items,
      totalQuantity,
      isHydrated,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      acknowledgePriceChanges,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}
