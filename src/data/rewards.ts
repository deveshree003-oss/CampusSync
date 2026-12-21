import { DEMO_STUDENT_ID } from "./finance";
import type { CreditLedgerEntry, Membership, Reward } from "../types/rewards";

export const rewardCatalogue: Reward[] = [
  { id: "discount-10", name: "₹10 food discount", description: "A discount for an eligible campus food order.", creditCost: 100, benefit: { type: "food_discount", amountPaise: 1000, currency: "INR" } },
  { id: "discount-25", name: "₹25 food discount", description: "A little more value for your next meal.", creditCost: 250, benefit: { type: "food_discount", amountPaise: 2500, currency: "INR" } },
  { id: "discount-50", name: "₹50 food discount", description: "Save more when you’re ordering for a busy day.", creditCost: 500, benefit: { type: "food_discount", amountPaise: 5000, currency: "INR" } },
  { id: "free-delivery", name: "Free delivery", description: "Skip the delivery charge on an eligible order.", creditCost: 75, benefit: { type: "free_delivery" } },
];

export const simulatedOpportunities = [
  { id: "group-order", title: "Join a group order", credits: 20, frequency: "once" },
  { id: "refer-friend", title: "Refer a friend", credits: 50, frequency: "once" },
  { id: "weekly-challenge", title: "Complete a weekly challenge", credits: 30, frequency: "weekly" },
  { id: "daily-check-in", title: "Daily check-in", credits: 5, frequency: "daily" },
] as const;
export const membershipPlanIds = ["basic", "plus", "premium"] as const;
export const membershipOffers: Record<string, string> = {
  "1": "15% off selected meals",
  "2": "Extra savings in a group",
  "3": "Free delivery on eligible orders",
  "4": "Student combo special",
};

export function createInitialRewards(now: Date): { ledger: CreditLedgerEntry[]; membership: Membership } {
  const startedAt = now.toISOString();
  const expires = new Date(now);
  expires.setFullYear(expires.getFullYear() + 1);
  return {
    // Opening demo history preserves the previous 350-credit wallet.
    ledger: [
      { id: "opening-redemption", studentId: DEMO_STUDENT_ID, type: "redeemed", creditsDelta: -890, description: "Demo opening credits redeemed", createdAt: startedAt, orderId: null, rewardEntitlementId: null },
      { id: "opening-earned", studentId: DEMO_STUDENT_ID, type: "earned", creditsDelta: 1240, description: "Demo opening credits earned", createdAt: startedAt, orderId: null, rewardEntitlementId: null },
    ],
    membership: { id: "membership-demo", studentId: DEMO_STUDENT_ID, planId: "plus", status: "active", startedAt, expiresAt: expires.toISOString() },
  };
}
