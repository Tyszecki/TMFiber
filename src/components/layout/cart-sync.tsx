"use client";

import { useEffect, useRef } from "react";
import { getServerCartAction, saveServerCartAction } from "@/lib/account/actions";
import { mergeCarts, readCart, replaceCart, useCart } from "@/lib/cart/cart-store";

/** Keeps the browser cart and the account cart in sync while the user is signed in. */
export function CartSync() {
  const lines = useCart();
  const ready = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const server = await getServerCartAction();
      if (cancelled || server === null) return;
      const merged = mergeCarts(readCart(), server);
      replaceCart(merged);
      await saveServerCartAction(merged);
      ready.current = true;
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready.current) return;
    const timer = setTimeout(() => saveServerCartAction(lines), 800);
    return () => clearTimeout(timer);
  }, [lines]);

  return null;
}
