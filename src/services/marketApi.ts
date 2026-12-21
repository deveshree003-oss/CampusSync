import api from "./api";

export interface MarketAnalytics {
  module: string;
  campus_id: number;

  analysis_period: {
    start_date: string;
    end_date: string;
    days: number;
  };

  market_overview: {
    registered_students: number;
    active_ordering_students: number;
    restaurant_partners: number;
    total_orders: number;
    total_order_value: number;
    total_food_order_value: number;
    total_delivery_fees: number;
    average_order_value: number;
    total_student_savings: number;
  };

  pooling_analytics: {
    successful_circles: number;
    pooled_orders: number;
    pooling_adoption_percentage: number;
    estimated_deliveries_avoided: number;
    estimated_delivery_reduction_percentage: number;
  };

  subscription_analytics: {
    active_subscriptions: number;
    unique_subscribers: number;
    subscription_penetration_percentage: number;
  };

  demand_analytics: {
    peak_delivery_hour: string | null;
    daily_demand: {
      date: string;
      orders: number;
    }[];
    hourly_demand: {
      hour: string;
      orders: number;
    }[];
  };

  restaurant_performance: {
    restaurant_id: number;
    restaurant_name: string;
    total_orders: number;
    food_order_value: number;
    student_savings: number;
    order_market_share: number;
  }[];

  business_recommendations: string[];
  data_source: string;
}

export function getMarketAnalytics(
  campusId = 1,
  days = 30
): Promise<MarketAnalytics> {
  return api.get<MarketAnalytics>(
    `/api/micro-markets/analytics?campus_id=${campusId}&days=${days}`
  );
}