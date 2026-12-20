import api from "./api";

export interface ScoreBreakdown {
  timing: number;
  academic_buffer: number;
  location: number;
  capacity: number;
}

export interface DeliveryRecommendation {
  slot_id: number;
  delivery_date: string;
  start_time: string;
  end_time: string;
  delivery_point: string;
  remaining_capacity: number;
  estimated_lead_time_minutes: number;
  score: number;
  score_breakdown: ScoreBreakdown;
  reason: string;
  recommended: boolean;
}

export interface RejectedSlot {
  slot_id: number;
  start_time: string;
  end_time: string;
  reason: string;
}

export interface SyncPulseResponse {
  module: string;
  student_id: number;
  restaurant_id: number;
  restaurant_name: string;
  delivery_date: string;
  total_available_slots: number;
  best_slot: DeliveryRecommendation | null;
  recommendations: DeliveryRecommendation[];
  rejected_slots: RejectedSlot[];
}

export interface SyncPulseRequest {
  student_id: number;
  restaurant_id: number;
  delivery_date: string;
  preferred_time: string;
}

export async function getRecommendations(
  request: SyncPulseRequest
): Promise<SyncPulseResponse> {
  const params = new URLSearchParams({
    student_id: String(request.student_id),
    restaurant_id: String(request.restaurant_id),
    delivery_date: request.delivery_date,
    preferred_time: request.preferred_time,
  });

  return api.get<SyncPulseResponse>(
    `/api/sync-pulse/recommendations?${params.toString()}`
  );
}