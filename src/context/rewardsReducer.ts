import { createInitialRewards, membershipOffers, membershipPlanIds, rewardCatalogue, simulatedOpportunities } from "../data/rewards";
import { DEMO_STUDENT_ID } from "../data/finance";
import type { Order, ProductCategory } from "../types/commerce";
import type { CreditLedgerEntry, Membership, Reward, RewardEntitlement } from "../types/rewards";

export type ClaimRecord = { key: string; opportunityId: string; claimedAt: string };
export type MembershipEvent = { id: string; description: string; createdAt: string };
export type RewardsNotice = { kind: "success" | "error"; message: string };
export type RewardsState = {
  ledger: CreditLedgerEntry[]; rewards: Reward[]; entitlements: RewardEntitlement[];
  claims: ClaimRecord[]; membership: Membership; claimedOffers: string[];
  membershipActivity: MembershipEvent[]; notice: RewardsNotice | null;
};
export type RewardsAction =
  | { type: "processOrders"; orders: Order[] }
  | { type: "claim"; opportunityId: string; id: string; at: string }
  | { type: "redeem"; rewardId: string; id: string; at: string }
  | { type: "selectPlan"; planId: string; id: string; at: string }
  | { type: "claimOffer"; offerId: string; id: string; at: string };

export function createRewardsState(now: Date): RewardsState {
  return { ...createInitialRewards(now), rewards: rewardCatalogue, entitlements: [], claims: [], claimedOffers: [], membershipActivity: [], notice: null };
}

export function rewardTotals(state: RewardsState) {
  const availableCredits = state.ledger.reduce((sum, entry) => sum + entry.creditsDelta, 0);
  const lifetimeEarned = state.ledger.filter((entry) => entry.type === "earned").reduce((sum, entry) => sum + entry.creditsDelta, 0);
  const creditsRedeemed = -state.ledger.filter((entry) => entry.type === "redeemed").reduce((sum, entry) => sum + entry.creditsDelta, 0);
  const realizedSavingsPaise = state.entitlements.reduce((sum, entry) => sum + (entry.status === "applied" ? entry.realizedSavingsPaise : 0), 0);
  return { availableCredits, lifetimeEarned, creditsRedeemed, realizedSavingsPaise };
}

// Daily/weekly demo claims use the device's local calendar; weeks begin Monday.
export function claimKey(opportunityId: string, at: string) {
  const opportunity = simulatedOpportunities.find((item) => item.id === opportunityId);
  const date = new Date(at);
  if (!opportunity || Number.isNaN(date.getTime())) return null;
  if (opportunity.frequency === "once") return opportunityId;
  if (opportunity.frequency === "weekly") date.setDate(date.getDate() - (date.getDay() + 6) % 7);
  return `${opportunityId}:${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const foodCategories: ProductCategory[] = ["meals", "snacks", "beverages", "healthy", "combos", "bakery"];
export function rewardsReducer(state: RewardsState, action: RewardsAction): RewardsState {
  if (action.type === "processOrders") {
    let ledger = state.ledger;
    for (const order of action.orders) {
      if (order.studentId !== DEMO_STUDENT_ID || order.status !== "completed" || !order.lines.some((line) => foodCategories.includes(line.productCategory)) || ledger.some((entry) => entry.orderId === order.id && entry.type === "earned")) continue;
      ledger = [{ id: `order-credit-${order.id}`, studentId: DEMO_STUDENT_ID, type: "earned", creditsDelta: 10, description: `Completed food order ${order.id}`, createdAt: order.createdAt, orderId: order.id, rewardEntitlementId: null }, ...ledger];
    }
    return ledger === state.ledger ? state : { ...state, ledger };
  }
  if (!action.id || Number.isNaN(Date.parse(action.at))) return state;
  if (action.type === "claim") {
    const opportunity = simulatedOpportunities.find((item) => item.id === action.opportunityId);
    const key = claimKey(action.opportunityId, action.at);
    if (!opportunity || !key || state.claims.some((claim) => claim.key === key) || state.ledger.some((entry) => entry.id === action.id)) return { ...state, notice: { kind: "error", message: "This simulated reward has already been claimed or is unavailable." } };
    const ledgerEntry: CreditLedgerEntry = { id: action.id, studentId: DEMO_STUDENT_ID, type: "earned", creditsDelta: opportunity.credits, description: `${opportunity.title} · simulated`, createdAt: action.at, orderId: null, rewardEntitlementId: null };
    return { ...state, ledger: [ledgerEntry, ...state.ledger], claims: [{ key, opportunityId: opportunity.id, claimedAt: action.at }, ...state.claims], notice: { kind: "success", message: `+${opportunity.credits} simulated credits added to your wallet.` } };
  }
  if (action.type === "redeem") {
    const reward = state.rewards.find((item) => item.id === action.rewardId);
    if (!reward || !Number.isSafeInteger(reward.creditCost) || reward.creditCost <= 0 || state.entitlements.some((entry) => entry.id === action.id) || state.ledger.some((entry) => entry.id === `redemption-${action.id}`)) return { ...state, notice: { kind: "error", message: "This reward is unavailable." } };
    if (rewardTotals(state).availableCredits < reward.creditCost) return { ...state, notice: { kind: "error", message: `Not enough credits to redeem ${reward.name}.` } };
    const entitlement: RewardEntitlement = { id: action.id, studentId: DEMO_STUDENT_ID, rewardId: reward.id, redeemedAt: action.at, expiresAt: null, status: "available", appliedOrderId: null, realizedSavingsPaise: null, appliedAt: null };
    const ledgerEntry: CreditLedgerEntry = { id: `redemption-${action.id}`, studentId: DEMO_STUDENT_ID, type: "redeemed", creditsDelta: -reward.creditCost, description: `${reward.name} redeemed`, createdAt: action.at, orderId: null, rewardEntitlementId: entitlement.id };
    return { ...state, ledger: [ledgerEntry, ...state.ledger], entitlements: [entitlement, ...state.entitlements], notice: { kind: "success", message: `${reward.name} redeemed in the demo. Rewards cannot be applied at checkout yet.` } };
  }
  if (action.type === "selectPlan") {
    if (!membershipPlanIds.some((id) => id === action.planId) || state.membership.planId === action.planId) return state;
    return { ...state, membership: { ...state.membership, planId: action.planId }, membershipActivity: [{ id: action.id, description: `Selected ${action.planId} membership · simulated`, createdAt: action.at }, ...state.membershipActivity] };
  }
  if (!Object.hasOwn(membershipOffers, action.offerId) || state.claimedOffers.includes(action.offerId)) return state;
  return { ...state, claimedOffers: [...state.claimedOffers, action.offerId], membershipActivity: [{ id: action.id, description: `Claimed ${membershipOffers[action.offerId]} · simulated`, createdAt: action.at }, ...state.membershipActivity] };
}
