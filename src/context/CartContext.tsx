import { useMemo, useReducer } from "react";
import type { ReactNode } from "react";
import { cartReducer, cartTotals, resolveListing } from "./cartReducer";
import { CartContext, type CartContextValue } from "./cartContextValue";

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer(cartReducer, []);
  const value = useMemo<CartContextValue>(() => {
    const items = lines.map((line) => {
      const entry = resolveListing(line.productId, line.listingId);
      if (!entry) throw new Error(`Cart listing ${line.listingId} is missing from the catalogue.`);
      return { ...line, ...entry };
    });
    const totals = cartTotals(lines);
    return {
      items,
      totalQuantity: totals.quantity,
      totalPricePaise: totals.pricePaise,
      addItem: (productId, listingId, quantity = 1) => dispatch({ type: "add", productId, listingId, quantity }),
      increaseQuantity: (listingId) => dispatch({ type: "increase", listingId }),
      decreaseQuantity: (listingId) => dispatch({ type: "decrease", listingId }),
      removeItem: (listingId) => dispatch({ type: "remove", listingId }),
      clearCart: () => dispatch({ type: "clear" }),
      consumeItems: (purchased) => dispatch({ type: "consume", lines: purchased }),
    };
  }, [lines]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
