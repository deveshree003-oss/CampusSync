import api from "./api";

export interface DemandPrediction {
  restaurant_id: number;
  restaurant_name: string;
  delivery_slot_id: number;
  delivery_date: string;
  start_time: string;
  end_time: string;
  delivery_point: string;
  historical_average: number;
  historical_samples: number;
  current_orders: number;
  predicted_orders: number;
  demand_level: "high" | "moderate" | "low";
  pooling_potential_score: number;
  estimated_circles: number;
  remaining_capacity: number;
  estimated_delivery_savings: number;
  data_coverage: "good" | "limited" | "insufficient";
}

export interface ForecastResponse {
  module: string;
  campus_id: number;
  forecast_date: string;
  forecasting_method: string;
  historical_window_days: number;
  total_predictions: number;
  best_pooling_opportunity: DemandPrediction | null;
  predictions: DemandPrediction[];
}

export interface UpcomingExam {
  exam_id: number;
  subject?: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  days_remaining: number;
}

export interface FocusDeliverySlot {
  slot_id: number;
  delivery_date: string;
  start_time: string;
  end_time: string;
  delivery_point: string;
  remaining_capacity: number;
  estimated_lead_time_minutes: number;
  score: number;
  reason: string;
  recommended: boolean;
}

export interface FocusRecommendation {
  restaurant_id: number;
  restaurant_name: string;
  delivery_date: string;
  delivery_slot: FocusDeliverySlot;
  score: number;
}

export interface FocusResponse {
  module: string;
  student_id: number;
  focus_mode: boolean;
  next_exam: UpcomingExam | null;
  upcoming_exams: UpcomingExam[];
  meal_recommendations: FocusRecommendation[];
  suggestions?: string[];
  message: string;
}

export function getDemandForecast(
  campusId: number,
  forecastDate: string
): Promise<ForecastResponse> {
  const params = new URLSearchParams({
    campus_id: String(campusId),
    forecast_date: forecastDate,
  });

  return api.get<ForecastResponse>(
    `/api/sync-predict/forecast?${params.toString()}`
  );
}

export function getFocusPlan(
  studentId: number
): Promise<FocusResponse> {
  return api.get<FocusResponse>(
    `/api/sync-focus/plan/${studentId}`
  );
}