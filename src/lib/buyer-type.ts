"use client";

import { useSyncExternalStore } from "react";

/** "Kupuję jako firma" switch, remembered per browser. Only affects how prices are displayed. */
export type BuyerType = "consumer" | "business";

const KEY = "buyer-type";
const listeners = new Set<() => void>();

function read(): BuyerType {
  try {
    return window.localStorage.getItem(KEY) === "business" ? "business" : "consumer";
  } catch {
    return "consumer";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setBuyerType(value: BuyerType) {
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // storage unavailable (private mode) – keep in-memory behaviour
  }
  listeners.forEach((l) => l());
}

export function useBuyerType(): BuyerType {
  return useSyncExternalStore(subscribe, read, () => "consumer");
}
