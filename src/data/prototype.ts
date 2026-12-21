/** Illustrative frontend fixtures, not live prices, forecasts, availability, or analytics. */
export type CollectiveSample = { id: string; product: string; vendor: string; currentPricePaise: number; groupPricePaise: number; participants: number; threshold: number };
export const collectiveSamples: CollectiveSample[] = [
  { id: "thali", product: "Campus thali", vendor: "Campus Cafe", currentPricePaise: 12000, groupPricePaise: 10000, participants: 3, threshold: 5 },
  { id: "coffee", product: "Cold coffee", vendor: "Grounds Coffee", currentPricePaise: 9500, groupPricePaise: 8000, participants: 2, threshold: 4 },
];
export type ForecastSample = { period: string; demand: string; recommendation: string };
export const forecastSamples: ForecastSample[] = [
  { period: "8:00–9:00 AM", demand: "Moderate", recommendation: "An example breakfast ordering window" },
  { period: "12:00–2:00 PM", demand: "High · sample peak", recommendation: "Consider ordering before noon" },
  { period: "3:00–4:00 PM", demand: "Lower", recommendation: "Example quieter ordering window" },
];
export type DeliverySlot = { id: string; label: string; available: boolean };
export const deliverySlots: DeliverySlot[] = [
  { id: "late-morning", label: "11:00–11:30 AM", available: true },
  { id: "lunch", label: "12:00–12:30 PM", available: false },
  { id: "afternoon", label: "2:00–2:30 PM", available: true },
];
export type VolumeSample = { period: string; orders: number };
export const sampleOrderVolumes: VolumeSample[] = [ { period: "8–10", orders: 28 }, { period: "10–12", orders: 42 }, { period: "12–2", orders: 85 }, { period: "2–4", orders: 36 } ];
export const samplePopularProducts: { name: string; orders: number }[] = [{ name: "Samosa Snack Box", orders: 48 }, { name: "Cold Coffee", orders: 37 }, { name: "Paneer Wrap", orders: 29 }];
export const sampleVendorPerformance: { name: string; orders: number; rating: number }[] = [{ name: "Campus Cafe", orders: 85, rating: 4.8 }, { name: "Grounds Coffee", orders: 56, rating: 4.7 }, { name: "The Student Oven", orders: 35, rating: 4.9 }];
