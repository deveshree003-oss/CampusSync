import { createContext } from "react";
import type { RewardsState } from "./rewardsReducer";

export interface RewardsContextValue extends RewardsState {
  claim: (opportunityId: string) => void;
  redeem: (rewardId: string) => void;
  selectPlan: (planId: string) => void;
  claimOffer: (offerId: string) => void;
}
export const RewardsContext = createContext<RewardsContextValue | null>(null);
