import api from "./api";

export interface MealPlan {
  plan_id: number;
  name: string;
  description: string | null;
  price: number;
  total_credits: number;
  bonus_credits: number;
  bonus_percentage: number;
  validity_days: number;
  eligible_restaurants: number;
}

export interface RestaurantPartner {
  restaurant_id: number;
  name: string;
  cuisine: string | null;
}

export interface MealPlansResponse {
  module: string;
  campus_id: number;
  plans: MealPlan[];
  restaurant_partners: RestaurantPartner[];
}

export interface Subscription {
  subscription_id: number;
  plan_name: string;
  start_date: string;
  expiry_date: string;
  status: string;
  remaining_credits: number;
  days_remaining: number;
}

export interface SubscriptionsResponse {
  module: string;
  student_id: number;
  subscriptions: Subscription[];
}

export interface PurchaseResponse {
  module: string;
  message: string;
  subscription_id: number;
  student_id: number;
  plan_name: string;
  amount_paid: number;
  credits_allocated: number;
  start_date: string;
  expiry_date: string;
  payment_status: string;
}

export interface WalletSubscription {
  subscription_id: number;
  plan_name: string;
  available_credits: number;
  expiry_date: string;
}

export interface CreditTransaction {
  transaction_id: number;
  subscription_id: number;
  amount: number;
  type: string;
  description: string;
  created_at: string;
}

export interface WalletResponse {
  module: string;
  student_id: number;
  total_available_credits: number;
  active_subscriptions: WalletSubscription[];
  transactions: CreditTransaction[];
}

export interface RedemptionResponse {
  module: string;
  message: string;
  order_id: number;
  student_id: number;
  order_total: number;
  credits_redeemed: number;
  cash_payable: number;
  payment_status: string;
}

export async function getMealPlans(
  campusId: number
) {
  return api.get<MealPlansResponse>(
    `/api/sync-pass/plans?campus_id=${campusId}`
  );
}

export async function purchaseSubscription(
  studentId: number,
  planId: number
) {
  return api.post<PurchaseResponse>(
    "/api/sync-pass/purchase",
    {
      student_id: studentId,
      plan_id: planId,
    }
  );
}

export async function getSubscriptions(
  studentId: number
) {
  return api.get<SubscriptionsResponse>(
    `/api/sync-pass/subscriptions/${studentId}`
  );
}

export async function getWallet(
  studentId: number
) {
  return api.get<WalletResponse>(
    `/api/sync-credits/wallet/${studentId}`
  );
}

export async function redeemCredits(
  studentId: number,
  orderId: number
) {
  return api.post<RedemptionResponse>(
    "/api/sync-credits/redeem",
    {
      student_id: studentId,
      order_id: orderId,
    }
  );
}