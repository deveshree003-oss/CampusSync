import { createContext } from "react";
import type { Budget, Expense } from "../types/finance";
import type { CommerceState } from "./commerceReducer";

export interface CommerceContextValue extends CommerceState {
  checkout: () => void;
  dismissCheckout: () => void;
  setBudget: (budget: Budget) => void;
  addExpense: (expense: Expense) => void;
}
export const CommerceContext = createContext<CommerceContextValue | null>(null);
