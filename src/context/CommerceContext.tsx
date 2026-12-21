import { useEffect, useMemo, useReducer, useRef } from "react";
import type { ReactNode } from "react";
import { useCart } from "../hooks/useCart";
import { createDemoId } from "../data/finance";
import { CommerceContext, type CommerceContextValue } from "./commerceContextValue";
import { commerceReducer, createInitialCommerce } from "./commerceReducer";

export function CommerceProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(commerceReducer, undefined, () => createInitialCommerce(new Date()));
  const cart = useCart();
  const inFlight = useRef(false);
  const processed = useRef<string | null>(null);
  const { checkoutResult } = state;
  const { consumeItems } = cart;

  useEffect(() => {
    if (!checkoutResult || processed.current === checkoutResult.requestId) return;
    processed.current = checkoutResult.requestId;
    if (checkoutResult.status === "success") consumeItems(checkoutResult.purchasedLines);
    inFlight.current = false;
  }, [checkoutResult, consumeItems]);

  const value = useMemo<CommerceContextValue>(() => ({
    ...state,
    checkout: () => {
      if (inFlight.current) return;
      inFlight.current = true;
      const requestId = createDemoId("request");
      dispatch({ type: "checkout", requestId, orderId: createDemoId("order"), occurredAt: new Date().toISOString(), lines: cart.items.map(({ productId, listingId, quantity }) => ({ productId, listingId, quantity })) });
    },
    dismissCheckout: () => dispatch({ type: "clearCheckoutResult" }),
    setBudget: (budget) => dispatch({ type: "setBudget", budget }),
    addExpense: (expense) => dispatch({ type: "addExpense", expense }),
  }), [state, cart.items]);

  return <CommerceContext.Provider value={value}>{children}</CommerceContext.Provider>;
}
