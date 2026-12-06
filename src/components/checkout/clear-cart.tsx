"use client";

import { useEffect } from "react";
import { clearCart } from "@/lib/cart/cart-store";
import { CLEAR_CART_FLAG } from "./checkout-form";

/** Empties the cart once the order it came from has been placed. */
export function ClearCartAfterOrder({ orderId }: { orderId: string }) {
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(CLEAR_CART_FLAG) === orderId) {
        clearCart();
        window.sessionStorage.removeItem(CLEAR_CART_FLAG);
      }
    } catch {
      // storage unavailable
    }
  }, [orderId]);
  return null;
}
