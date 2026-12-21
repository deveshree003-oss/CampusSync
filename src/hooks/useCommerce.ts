import { useContext } from "react";
import { CommerceContext } from "../context/commerceContextValue";

export function useCommerce() {
  const commerce = useContext(CommerceContext);
  if (!commerce) throw new Error("useCommerce must be used within CommerceProvider.");
  return commerce;
}
