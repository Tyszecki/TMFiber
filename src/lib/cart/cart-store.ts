"use client";

import { useSyncExternalStore } from "react";

/**
 * Guest cart persisted in localStorage: only product ids and quantities.
 * Prices are never stored here – the server always recalculates them.
 */
export type CartLine = { productId: string; qty: number };

const STORAGE_KEY = "cart:v1";
const MAX_QTY = 9999;
const listeners = new Set<() => void>();

function sanitize(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  const lines: CartLine[] = [];
  for (const item of value) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as CartLine).productId === "string" &&
      Number.isInteger((item as CartLine).qty) &&
      (item as CartLine).qty > 0
    ) {
      lines.push({ productId: (item as CartLine).productId, qty: Math.min((item as CartLine).qty, MAX_QTY) });
    }
  }
  return lines;
}

let cachedRaw: string | null = null;
let cachedLines: CartLine[] = [];

export function readCart(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedLines = sanitize(raw ? JSON.parse(raw) : []);
    }
    return cachedLines;
  } catch {
    return cachedLines;
  }
}

function write(lines: CartLine[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // storage unavailable – nothing we can persist
  }
  listeners.forEach((l) => l());
}

export function addToCart(productId: string, qty: number) {
  const lines = [...readCart()];
  const existing = lines.find((l) => l.productId === productId);
  if (existing) existing.qty = Math.min(existing.qty + qty, MAX_QTY);
  else lines.push({ productId, qty: Math.min(qty, MAX_QTY) });
  write(lines.map((l) => ({ ...l })));
}

export function setCartQty(productId: string, qty: number) {
  const lines = readCart()
    .map((l) => (l.productId === productId ? { ...l, qty: Math.min(qty, MAX_QTY) } : l))
    .filter((l) => l.qty > 0);
  write(lines);
}

export function clearCart() {
  write([]);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const EMPTY: CartLine[] = [];

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, readCart, () => EMPTY);
}

export function useCartCount() {
  return useCart().reduce((sum, line) => sum + line.qty, 0);
}

/** Replaces the whole cart (used when merging with the cart stored on the account). */
export function replaceCart(lines: CartLine[]) {
  write(sanitize(lines));
}

/** Merge rule: union of products, higher quantity wins (never doubles quantities). */
export function mergeCarts(a: CartLine[], b: CartLine[]): CartLine[] {
  const map = new Map<string, number>();
  for (const l of [...a, ...b]) map.set(l.productId, Math.max(map.get(l.productId) ?? 0, l.qty));
  return [...map].map(([productId, qty]) => ({ productId, qty }));
}
