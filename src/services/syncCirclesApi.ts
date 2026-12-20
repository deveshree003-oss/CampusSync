import api from "./api";

export interface CircleOrder {
  order_id: number;
  student_id: number;
  subtotal: number;
  food_discount: number;
  delivery_fee: number;
  total_amount: number;
  savings: number;
}

export interface SyncCircle {
  circle_id: number;
  restaurant_id: number;
  restaurant_name: string;
  delivery_slot_id: number;
  delivery_date: string;
  start_time: string;
  end_time: string;
  delivery_point: string;
  member_count: number;
  minimum_members: number;
  maximum_members: number;
  members_needed: number;
  pooling_unlocked: boolean;
  status: string;
  accepting_orders: boolean;
  expires_at: string | null;
  total_circle_savings: number;
  pricing_status: string;
  orders?: CircleOrder[];
}

export interface ActiveCirclesResponse {
  module: string;
  campus_id: number;
  total_active_circles: number;
  circles: SyncCircle[];
}

export interface OrderItem {
  menu_item_id: number;
  quantity: number;
}

export interface OrderRequest {
  student_id: number;
  restaurant_id: number;
  delivery_slot_id: number;
  items: OrderItem[];
}

export interface PooledOrderResponse {
  module: string;
  message: string;
  order_id: number;
  created_new_circle: boolean;
  your_order: CircleOrder;
  circle: SyncCircle;
}

export interface IndividualOrderResponse {
  module: string;
  message: string;
  order_id: number;
  student_id: number;
  restaurant_id: number;
  delivery_slot_id: number;
  order_type: string;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total_amount: number;
  status: string;
  pricing_status: string;
  payment_status: string;
  credit_redemption_available: boolean;
}

export interface FinalizationResponse {
  module: string;
  message: string;
  confirmed_orders?: number;
  pooling_unlocked?: boolean;
  circle: SyncCircle;
  payment_status?: string;
}

export async function getActiveCircles(campusId: number) {
  return api.get<ActiveCirclesResponse>(
    `/api/sync-circles/active?campus_id=${campusId}`
  );
}

export async function getCircleDetails(circleId: number) {
  return api.get<SyncCircle>(
    `/api/sync-circles/${circleId}`
  );
}

export async function placePooledOrder(
  request: OrderRequest
) {
  return api.post<PooledOrderResponse>(
    "/api/sync-circles/order",
    request
  );
}

export async function placeIndividualOrder(
  request: OrderRequest
) {
  return api.post<IndividualOrderResponse>(
    "/api/orders/individual",
    request
  );
}

export async function finalizeCircle(circleId: number) {
  return api.post<FinalizationResponse>(
    "/api/sync-circles/finalize",
    {
      circle_id: circleId,
    }
  );
}