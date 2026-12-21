import { createContext } from "react";
import type { CartLine } from "../types/commerce";
import type { resolveListing } from "./cartReducer";

export type CartItem = CartLine & NonNullable<ReturnType<typeof resolveListing>>;
export interface CartContextValue {
  items: CartItem[];
  totalQuantity: number;
  totalPricePaise: number;
  addItem: (productId: string, listingId: string, quantity?: number) => void;
  increaseQuantity: (listingId: string) => void;
  decreaseQuantity: (listingId: string) => void;
  removeItem: (listingId: string) => void;
  clearCart: () => void;
  consumeItems: (lines: CartLine[]) => void;
}

export const CartContext = createContext<CartContextValue | null>(null);
