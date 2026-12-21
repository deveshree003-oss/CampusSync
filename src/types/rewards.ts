import type { Currency, IsoTimestamp, Paise } from "./commerce";

export type CreditLedgerEntryType = "earned" | "redeemed" | "adjustment" | "expired";

export interface CreditLedgerEntry {
  id: string;
  studentId: string;
  type: CreditLedgerEntryType;
  creditsDelta: number; // Signed safe integer; earnings positive, redemptions/expiry negative.
  description: string;
  createdAt: IsoTimestamp;
  orderId: string | null;
  rewardEntitlementId: string | null;
}

export interface Reward {
  id: string;
  name: string;
  description: string;
  creditCost: number; // Non-negative safe integer credits.
  benefit: { type: "food_discount"; amountPaise: Paise; currency: Currency } | { type: "free_delivery" };
}

/** Redemption creates an entitlement. Savings exist only once applied to an order. */
export type RewardEntitlement = {
  id: string;
  studentId: string;
  rewardId: string;
  redeemedAt: IsoTimestamp;
  expiresAt: IsoTimestamp | null;
} & (
  | { status: "available" | "expired" | "cancelled"; appliedOrderId: null; realizedSavingsPaise: null; appliedAt: null }
  | { status: "applied"; appliedOrderId: string; realizedSavingsPaise: Paise; appliedAt: IsoTimestamp }
);

export type MembershipStatus = "active" | "expired" | "cancelled" | "pending";
export interface Membership {
  id: string;
  studentId: string;
  planId: string;
  status: MembershipStatus;
  startedAt: IsoTimestamp;
  expiresAt: IsoTimestamp | null;
}
