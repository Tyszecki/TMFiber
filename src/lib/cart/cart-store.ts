"use client";

import { useSyncExternalStore } from "react";

/**
 * Minimal guest cart persisted in localStorage.
 * Stage 1 only exposes the item count; the full cart logic arrives in stage 3.
 * Prices are never stored here – the server always recalculates them.
 */
export type CartLine = { productId: string; qty: number };

const STORAGE_KEY = "cart:v1";
const listeners = new Set<() => void>();

function readLines(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CartLine[]) : [];
  } catch {
    return [];
  }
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

function getCountSnapshot() {
  return readLines().reduce((sum, line) => sum + (Number.isFinite(line.qty) ? line.qty : 0), 0);
}

export function useCartCount() {
  return useSyncExternalStore(subscribe, getCountSnapshot, () => 0);
}
