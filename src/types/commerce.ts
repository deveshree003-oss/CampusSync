/**
 * Wire-friendly domain contracts. IDs are stable strings; timestamps are ISO 8601
 * strings with an offset (prefer UTC). Amounts are safe integer INR paise.
 * TypeScript aliases describe these constraints; validate them at API boundaries.
 */
export type IsoDate = string; // Calendar date: YYYY-MM-DD.
export type IsoTimestamp = string; // Date and time with UTC offset, e.g. 2026-12-16T10:00:00Z.
export type Paise = number; // Non-negative safe integer, 100 paise = INR 1.
export type Currency = "INR";

export type ProductCategory = "meals" | "snacks" | "beverages" | "healthy" | "combos" | "stationery" | "bakery";
export type ProductAvailability = "available" | "unavailable" | "unknown";
export type CatalogueSource = "syncsmart" | "micromarkets";

export interface Vendor {
  id: string;
  name: string;
  category: string | null;
  rating: number | null;
  openingHours: string | null;
  isStudentBusiness: boolean | null;
}

/** A source-specific price observation; it is not necessarily a discount or active offer. */
export interface ProductListing {
  id: string;
  source: CatalogueSource;
  pricePaise: Paise;
  currency: Currency;
  rating: number;
  availability: ProductAvailability;
  isExclusiveDeal: boolean | null;
  estimatedSavingsPaise?: Paise;
  recommendationReason?: string;
  groupDiscount?: { percent: number; minimumParticipants: number };
}

export interface Product {
  id: string;
  vendorId: string;
  name: string;
  category: ProductCategory;
  description: string | null;
  listings: ProductListing[];
}

export interface CartLine {
  productId: string;
  listingId: string;
  quantity: number; // Positive safe integer.
}

export type OrderStatus = "pending" | "confirmed" | "completed" | "cancelled";

export interface OrderLine {
  id: string;
  productId: string;
  listingId: string;
  productName: string; // Snapshot retained if the catalogue changes.
  vendorId: string;
  vendorName: string;
  productCategory: ProductCategory;
  listingSource: CatalogueSource;
  quantity: number; // Positive safe integer.
  unitPricePaise: Paise; // Purchase-time price, not a live catalogue lookup.
}

export interface Order {
  id: string;
  studentId: string;
  status: OrderStatus;
  lines: OrderLine[];
  currency: Currency;
  subtotalPaise: Paise;
  discountPaise: Paise;
  deliveryFeePaise: Paise;
  totalPaise: Paise;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}
