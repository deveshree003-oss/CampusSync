import type { Product, Vendor } from "../types/commerce";

/**
 * Canonical identity with source-specific listings. This fixture does not change
 * the existing page data. Prices are observations, not evidence of a promotion.
 *
 * Reconciliation:
 * - Campus Cafe Samosa Snack Box: one product, Smart ₹75 / 4.5 and Markets
 *   ₹65 / 4.8; the Markets listing alone carries the campus-deal flag.
 * - Grounds Coffee Cold Coffee: one product, Smart ₹95 / 4.6 and Markets
 *   ₹85 / 4.8; the Markets listing alone carries the campus-deal flag.
 * - Paneer Wrap and Paneer Tikka Wrap have different vendors; Masala Chai and
 *   Ginger Masala Chai have different names/descriptions. Keep them separate.
 * - Smart does not specify availability, vendor hours or vendor ratings; unknown
 *   values are preserved as unknown/null rather than invented.
 * Resolution of the two conflicting prices requires product-owner/vendor input.
 */
export const vendors: Vendor[] = [
  { id: "vendor-campus-cafe", name: "Campus Cafe", category: "Food & Snacks", rating: 4.8, openingHours: "8:00 AM – 8:00 PM", isStudentBusiness: false },
  { id: "vendor-grounds-coffee", name: "Grounds Coffee", category: "Beverages", rating: 4.7, openingHours: "9:00 AM – 7:00 PM", isStudentBusiness: false },
  { id: "vendor-study-shelf", name: "The Study Shelf", category: "Stationery", rating: 4.6, openingHours: "10:00 AM – 6:00 PM", isStudentBusiness: false },
  { id: "vendor-student-oven", name: "The Student Oven", category: "Student-run bakery", rating: 4.9, openingHours: "11:00 AM – 5:00 PM", isStudentBusiness: true },
  { id: "vendor-noodle-bowl", name: "The Noodle Bowl", category: null, rating: null, openingHours: null, isStudentBusiness: null },
  { id: "vendor-green-market", name: "Green Market", category: null, rating: null, openingHours: null, isStudentBusiness: null },
  { id: "vendor-campus-kitchen", name: "The Campus Kitchen", category: null, rating: null, openingHours: null, isStudentBusiness: null },
];

export const products: Product[] = [
  { id: "product-campus-cafe-masala-dosa", vendorId: "vendor-campus-cafe", name: "Masala Dosa", category: "meals", description: "Crispy dosa with spiced potato, chutney, and sambar.", listings: [
    { id: "listing-smart-masala-dosa", source: "syncsmart", pricePaise: 12000, currency: "INR", rating: 4.8, availability: "unknown", isExclusiveDeal: null, estimatedSavingsPaise: 3500, recommendationReason: "Best value", groupDiscount: { percent: 15, minimumParticipants: 3 } },
  ] },
  { id: "product-noodle-bowl-paneer-tikka-wrap", vendorId: "vendor-noodle-bowl", name: "Paneer Tikka Wrap", category: "combos", description: "Smoky paneer, crunchy greens, and mint yogurt dressing.", listings: [
    { id: "listing-smart-paneer-tikka-wrap", source: "syncsmart", pricePaise: 16000, currency: "INR", rating: 4.7, availability: "unknown", isExclusiveDeal: null, estimatedSavingsPaise: 2500, recommendationReason: "Popular with students", groupDiscount: { percent: 10, minimumParticipants: 4 } },
  ] },
  { id: "product-green-market-garden-power-bowl", vendorId: "vendor-green-market", name: "Garden Power Bowl", category: "healthy", description: "Seasonal vegetables, grains, and house-made lemon dressing.", listings: [
    { id: "listing-smart-garden-power-bowl", source: "syncsmart", pricePaise: 19000, currency: "INR", rating: 4.9, availability: "unknown", isExclusiveDeal: null, estimatedSavingsPaise: 4000, recommendationReason: "Healthy pick", groupDiscount: { percent: 12, minimumParticipants: 3 } },
  ] },
  { id: "product-grounds-coffee-cold-coffee", vendorId: "vendor-grounds-coffee", name: "Cold Coffee", category: "beverages", description: "Chilled coffee blended smooth, topped with a little foam.", listings: [
    { id: "listing-smart-cold-coffee", source: "syncsmart", pricePaise: 9500, currency: "INR", rating: 4.6, availability: "unknown", isExclusiveDeal: null, estimatedSavingsPaise: 2000, recommendationReason: "Student favorite" },
    { id: "listing-market-cold-coffee", source: "micromarkets", pricePaise: 8500, currency: "INR", rating: 4.8, availability: "available", isExclusiveDeal: true },
  ] },
  { id: "product-campus-cafe-samosa-snack-box", vendorId: "vendor-campus-cafe", name: "Samosa Snack Box", category: "snacks", description: "Two warm samosas served with tamarind and mint chutney.", listings: [
    { id: "listing-smart-samosa-snack-box", source: "syncsmart", pricePaise: 7500, currency: "INR", rating: 4.5, availability: "unknown", isExclusiveDeal: null, estimatedSavingsPaise: 1500, recommendationReason: "Under ₹100" },
    { id: "listing-market-samosa-snack-box", source: "micromarkets", pricePaise: 6500, currency: "INR", rating: 4.8, availability: "available", isExclusiveDeal: true },
  ] },
  { id: "product-campus-kitchen-thali-chai", vendorId: "vendor-campus-kitchen", name: "Thali + Chai Combo", category: "combos", description: "A filling daily thali paired with freshly brewed masala chai.", listings: [
    { id: "listing-smart-thali-chai", source: "syncsmart", pricePaise: 22000, currency: "INR", rating: 4.8, availability: "unknown", isExclusiveDeal: null, estimatedSavingsPaise: 5500, recommendationReason: "Great group deal", groupDiscount: { percent: 18, minimumParticipants: 5 } },
  ] },
  { id: "product-green-market-fruit-yogurt", vendorId: "vendor-green-market", name: "Fruit & Yogurt Cup", category: "healthy", description: "Cut seasonal fruit with cool yogurt and a honey drizzle.", listings: [
    { id: "listing-smart-fruit-yogurt", source: "syncsmart", pricePaise: 11000, currency: "INR", rating: 4.4, availability: "unknown", isExclusiveDeal: null, estimatedSavingsPaise: 1800, recommendationReason: "Light and fresh" },
  ] },
  { id: "product-grounds-coffee-ginger-masala-chai", vendorId: "vendor-grounds-coffee", name: "Ginger Masala Chai", category: "beverages", description: "Fresh ginger and warming spices in a comforting cup of chai.", listings: [
    { id: "listing-smart-ginger-masala-chai", source: "syncsmart", pricePaise: 3500, currency: "INR", rating: 4.7, availability: "unknown", isExclusiveDeal: null, estimatedSavingsPaise: 1000, recommendationReason: "Best under ₹50" },
  ] },
  { id: "product-campus-cafe-paneer-wrap", vendorId: "vendor-campus-cafe", name: "Paneer Wrap", category: "meals", description: null, listings: [
    { id: "listing-market-paneer-wrap", source: "micromarkets", pricePaise: 11000, currency: "INR", rating: 4.7, availability: "available", isExclusiveDeal: false },
  ] },
  { id: "product-grounds-coffee-masala-chai", vendorId: "vendor-grounds-coffee", name: "Masala Chai", category: "beverages", description: null, listings: [
    { id: "listing-market-masala-chai", source: "micromarkets", pricePaise: 3000, currency: "INR", rating: 4.6, availability: "available", isExclusiveDeal: false },
  ] },
  { id: "product-study-shelf-notebook", vendorId: "vendor-study-shelf", name: "A5 Study Notebook", category: "stationery", description: null, listings: [
    { id: "listing-market-notebook", source: "micromarkets", pricePaise: 9000, currency: "INR", rating: 4.7, availability: "available", isExclusiveDeal: false },
  ] },
  { id: "product-study-shelf-highlighters", vendorId: "vendor-study-shelf", name: "Highlighter Set", category: "stationery", description: null, listings: [
    { id: "listing-market-highlighters", source: "micromarkets", pricePaise: 12000, currency: "INR", rating: 4.5, availability: "unavailable", isExclusiveDeal: false },
  ] },
  { id: "product-student-oven-brownie", vendorId: "vendor-student-oven", name: "Chocolate Brownie", category: "bakery", description: null, listings: [
    { id: "listing-market-brownie", source: "micromarkets", pricePaise: 7000, currency: "INR", rating: 4.9, availability: "available", isExclusiveDeal: true },
  ] },
  { id: "product-student-oven-banana-bread", vendorId: "vendor-student-oven", name: "Banana Bread Slice", category: "bakery", description: null, listings: [
    { id: "listing-market-banana-bread", source: "micromarkets", pricePaise: 6000, currency: "INR", rating: 4.8, availability: "available", isExclusiveDeal: false },
  ] },
];
