import { useEffect, useMemo, useReducer } from "react";
import type { ReactNode } from "react";
import { createDemoId } from "../data/finance";
import { useCommerce } from "../hooks/useCommerce";
import { RewardsContext, type RewardsContextValue } from "./rewardsContextValue";
import { createRewardsState, rewardsReducer } from "./rewardsReducer";

export function RewardsProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(rewardsReducer, undefined, () => createRewardsState(new Date()));
  const { orders } = useCommerce();
  useEffect(() => { dispatch({ type: "processOrders", orders }); }, [orders]);
  const value = useMemo<RewardsContextValue>(() => ({
    ...state,
    claim: (opportunityId) => dispatch({ type: "claim", opportunityId, id: createDemoId("claim"), at: new Date().toISOString() }),
    redeem: (rewardId) => dispatch({ type: "redeem", rewardId, id: createDemoId("entitlement"), at: new Date().toISOString() }),
    selectPlan: (planId) => dispatch({ type: "selectPlan", planId, id: createDemoId("membership-event"), at: new Date().toISOString() }),
    claimOffer: (offerId) => dispatch({ type: "claimOffer", offerId, id: createDemoId("offer-event"), at: new Date().toISOString() }),
  }), [state]);
  return <RewardsContext.Provider value={value}>{children}</RewardsContext.Provider>;
}
