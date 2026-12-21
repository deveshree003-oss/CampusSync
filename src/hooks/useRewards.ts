import { useContext } from "react";
import { RewardsContext } from "../context/rewardsContextValue";

export function useRewards() {
  const rewards = useContext(RewardsContext);
  if (!rewards) throw new Error("useRewards must be used within RewardsProvider.");
  return rewards;
}
