import api from "./api";

export type OrderMethod =
  | "individual"
  | "pooled"
  | "subscription"
  | "pooled_subscription";

export interface SmartOption {
  method: OrderMethod;
  food_cost: number;
  delivery_fee: number;
  discount: number;
  total: number;
  cash_payable: number;
  savings: number;
  available: boolean;
  circle_id?: number;
  projected_members?: number;
  pooling_unlocked?: boolean;
  credits_available?: number;
  credits_used?: number;
  base_method?: string;
  pricing_status?: string;
  redemption_endpoint?: string;
  requires_confirmed_order?: boolean;
}

export interface SmartRequest {
  student_id: number;
  restaurant_id: number;
  menu_item_id: number;
  delivery_slot_id: number;
  quantity: number;
}

export interface SmartResponse {
  module: string;
  student_id: number;
  restaurant_name: string;
  item_name: string;
  quantity: number;
  individual_baseline: number;
  wallet_balance: number;
  best_value: SmartOption;
  lowest_cash_payment: SmartOption;
  options: SmartOption[];
  pricing_note: string;
}

export interface DailySpending {
  date: string;
  amount: number;
}

export interface BudgetResponse {
  module: string;
  student_id: number;
  month: string;
  monthly_budget: number;
  total_spending: number;
  order_cash_spending: number;
  delivery_spending: number;
  subscription_spending: number;
  total_savings: number;
  remaining_budget: number;
  budget_utilization: number;
  days_remaining: number;
  average_daily_spending: number;
  projected_month_end_spending: number;
  recommended_daily_limit: number;
  status: "on_track" | "at_risk" | "over_budget";
  recommendations: string[];
  daily_spending: DailySpending[];
}

export interface BudgetSettings {
  module: string;
  student_id: number;
  monthly_budget: number;
  month?: number;
  year?: number;
  message?: string;
}

export function compareOrderOptions(
  request: SmartRequest
) {
  const params = new URLSearchParams({
    student_id: String(request.student_id),
    restaurant_id: String(request.restaurant_id),
    menu_item_id: String(request.menu_item_id),
    delivery_slot_id: String(request.delivery_slot_id),
    quantity: String(request.quantity),
  });

  return api.get<SmartResponse>(
    `/api/sync-smart/compare?${params.toString()}`
  );
}

export function getBudgetAnalysis(
  studentId: number
) {
  return api.get<BudgetResponse>(
    `/api/sync-budget/analysis?student_id=${studentId}`
  );
}

export function getBudgetSettings(
  studentId: number
) {
  return api.get<BudgetSettings>(
    `/api/sync-budget/settings/${studentId}`
  );
}

export function saveBudgetSettings(
  studentId: number,
  monthlyLimit: number
) {
  return api.post<BudgetSettings>(
    "/api/sync-budget/settings",
    {
      student_id: studentId,
      monthly_limit: monthlyLimit,
    }
  );
}