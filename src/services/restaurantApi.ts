import api from "./api";

export interface Restaurant {
  restaurant_id: number;
  name: string;
  cuisine: string | null;
  rating: number;
  distance_km: number;
  base_delivery_fee: number;
  minimum_order: number;
  accepts_collective: boolean;
  accepts_syncpass: boolean;
}

export interface CollectiveTier {
  minimum_quantity: number;
  discount_percentage: number;
}

export interface MenuItem {
  menu_item_id: number;
  name: string;
  description: string | null;
  category: string | null;
  price: number;
  is_vegetarian: boolean;
  image_url: string | null;
  collective_tiers: CollectiveTier[];
}

export interface RestaurantResponse {
  campus_id: number;
  restaurants: Restaurant[];
}

export interface MenuResponse {
  restaurant_id: number;
  restaurant_name: string;
  menu: MenuItem[];
}

export async function getRestaurants(
  campusId: number
) {
  return api.get<RestaurantResponse>(
    `/api/restaurants?campus_id=${campusId}`
  );
}

export async function getRestaurantMenu(
  restaurantId: number
) {
  return api.get<MenuResponse>(
    `/api/restaurants/${restaurantId}/menu`
  );
}