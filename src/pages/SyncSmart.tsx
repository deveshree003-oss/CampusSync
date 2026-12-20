import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Sparkles,
  ShoppingBag,
  Wallet,
  Users,
  Truck,
  Ticket,
  Clock3,
  AlertCircle,
  ArrowRight,
  IndianRupee,
  TrendingDown,
  CheckCircle2,
  Store,
  CalendarDays,
  RefreshCw,
  ShieldCheck,
  MapPin,
  Zap,
} from "lucide-react";

import {
  getRestaurants,
  getRestaurantMenu,
} from "../services/restaurantApi";

import type {
  Restaurant,
  MenuItem,
} from "../services/restaurantApi";

import {
  getRecommendations,
} from "../services/syncPulseApi";

import type {
  DeliveryRecommendation,
} from "../services/syncPulseApi";

import {
  compareOrderOptions,
} from "../services/smartApi";

import type {
  SmartOption,
  SmartResponse,
  OrderMethod,
} from "../services/smartApi";

const CAMPUS_ID = 1;

const DEMO_STUDENTS = [1, 2, 3, 4, 5, 6];

const panel =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

const field =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const methodDetails = {
  individual: {
    title: "Individual Order",
    description:
      "Standard independent food delivery.",
    icon: Truck,
  },

  pooled: {
    title: "SyncCircles + SyncCollective",
    description:
      "Share delivery costs and unlock eligible collective discounts.",
    icon: Users,
  },

  subscription: {
    title: "SyncPass + SyncCredits",
    description:
      "Use prepaid meal credits against eligible food costs.",
    icon: Ticket,
  },

  pooled_subscription: {
    title: "Combined Smart Order",
    description:
      "Combine pooled delivery, collective discounts and meal credits.",
    icon: Sparkles,
  },
};

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(value);
}

function todayIST() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatTime(value: string) {
  const [hour, minute] = value
    .split(":")
    .map(Number);

  const suffix = hour >= 12 ? "PM" : "AM";

  return `${hour % 12 || 12}:${String(
    minute
  ).padStart(2, "0")} ${suffix}`;
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function methodName(method: OrderMethod) {
  return methodDetails[method].title;
}

function optionKey(option: SmartOption) {
  return `${option.method}-${option.circle_id ?? "individual"}`;
}

function isPooled(option: SmartOption) {
  return (
    option.method === "pooled" ||
    option.method === "pooled_subscription"
  );
}

function usesCredits(option: SmartOption) {
  return (
    option.method === "subscription" ||
    option.method === "pooled_subscription"
  );
}

function OptionCard({
  option,
  bestValue,
  lowestCash,
  baseline,
}: {
  option: SmartOption;
  bestValue: boolean;
  lowestCash: boolean;
  baseline: number;
}) {
  const details = methodDetails[option.method];

  const Icon = details.icon;

  const pooled = isPooled(option);

  const creditBased = usesCredits(option);

  const savingsPercentage =
    baseline > 0
      ? (option.savings / baseline) * 100
      : 0;

  return (
    <article
      className={`flex flex-col rounded-2xl border bg-white p-5 shadow-sm ${
        bestValue
          ? "border-emerald-400"
          : lowestCash
            ? "border-orange-400"
            : "border-slate-200"
      }`}
    >
      {/* Method heading */}

      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
          <Icon size={24} />
        </div>

        <div className="flex-1">
          <h3 className="font-bold text-slate-900">
            {details.title}
          </h3>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            {details.description}
          </p>
        </div>
      </div>

      {/* Recommendation labels */}

      <div className="mt-4 flex flex-wrap gap-2">
        {bestValue && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 size={13} />

            Best Value
          </span>
        )}

        {lowestCash && (
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
            <Wallet size={13} />

            Lowest Cash Payment
          </span>
        )}

        {pooled && (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
            Provisional Pricing
          </span>
        )}
      </div>

      {/* Main pricing */}

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-xs text-slate-500">
            Total Order Value
          </p>

          <p className="mt-2 text-xl font-bold text-slate-900">
            {money(option.total)}
          </p>
        </div>

        <div className="rounded-xl bg-orange-50 p-4">
          <p className="text-xs text-orange-700">
            Cash Payable Now
          </p>

          <p className="mt-2 text-xl font-bold text-orange-700">
            {money(option.cash_payable)}
          </p>
        </div>
      </div>

      {/* Detailed calculation */}

      <div className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between gap-3">
          <span className="text-slate-500">
            Food subtotal
          </span>

          <span className="font-medium text-slate-900">
            {money(option.food_cost)}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-slate-500">
            Delivery fee
          </span>

          <span className="font-medium text-slate-900">
            {money(option.delivery_fee)}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-slate-500">
            Collective discount
          </span>

          <span className="font-medium text-emerald-700">
            −{money(option.discount)}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-slate-500">
            Prepaid credits used
          </span>

          <span className="font-medium text-orange-700">
            {money(option.credits_used ?? 0)}
          </span>
        </div>

        <div className="flex justify-between gap-3 border-t border-slate-200 pt-3">
          <span className="font-semibold text-slate-700">
            Estimated cash payable
          </span>

          <span className="font-bold text-slate-900">
            {money(option.cash_payable)}
          </span>
        </div>
      </div>

      {/* Actual order savings */}

      <div className="mt-5 rounded-xl bg-emerald-50 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <TrendingDown size={18} />

            Order Savings
          </span>

          <span className="text-lg font-bold text-emerald-700">
            {money(option.savings)}
          </span>
        </div>

        <p className="mt-2 text-xs text-emerald-700">
          {savingsPercentage.toFixed(2)}%
          {" "}compared with individual ordering
        </p>
      </div>

      {/* Pooling details */}

      {pooled && (
        <div className="mt-4 rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Users
              size={17}
              className="text-orange-500"
            />

            Circle #{option.circle_id}
          </div>

          <p className="mt-2 text-xs text-slate-500">
            Projected members:{" "}
            {option.projected_members ?? "—"}
          </p>

          <p
            className={`mt-2 text-xs font-medium ${
              option.pooling_unlocked
                ? "text-emerald-700"
                : "text-amber-700"
            }`}
          >
            {option.pooling_unlocked
              ? "Pooling threshold expected to be met"
              : "Pooling threshold not yet met"}
          </p>
        </div>
      )}

      {/* Credit details */}

      {creditBased && (
        <div className="mt-4 rounded-xl bg-orange-50 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-orange-800">
            <Wallet size={17} />

            Credit Utilization
          </p>

          <div className="mt-3 space-y-2 text-xs text-orange-700">
            <div className="flex justify-between">
              <span>Available credits</span>

              <span>
                {money(
                  option.credits_available ?? 0
                )}
              </span>
            </div>

            <div className="flex justify-between">
              <span>Estimated credits used</span>

              <span>
                {money(option.credits_used ?? 0)}
              </span>
            </div>

            <div className="flex justify-between border-t border-orange-200 pt-2">
              <span>Estimated remaining credits</span>

              <span className="font-semibold">
                {money(
                  Math.max(
                    0,
                    (option.credits_available ?? 0) -
                      (option.credits_used ?? 0)
                  )
                )}
              </span>
            </div>
          </div>

          <p className="mt-3 text-xs leading-5 text-orange-700">
            Credits are prepaid value, not an
            additional order discount.
          </p>
        </div>
      )}

      {/* Navigation */}

      <div className="mt-auto pt-5">
        <Link
          to="/synccircles"
          className={`${primaryButton} w-full`}
        >
          <ShoppingBag size={17} />

          {pooled
            ? "Explore Pooled Ordering"
            : "Continue to Ordering"}

          <ArrowRight size={16} />
        </Link>

        {creditBased && (
          <p className="mt-3 text-center text-xs leading-5 text-slate-400">
            Redeem credits through SyncCredits
            after the order is confirmed.
          </p>
        )}
      </div>
    </article>
  );
}

function SyncSmart() {
  const [studentId, setStudentId] =
    useState(6);

  const [restaurants, setRestaurants] =
    useState<Restaurant[]>([]);

  const [menu, setMenu] =
    useState<MenuItem[]>([]);

  const [restaurantId, setRestaurantId] =
    useState(0);

  const [menuItemId, setMenuItemId] =
    useState(0);

  const [quantity, setQuantity] =
    useState(1);

  const [deliveryDate, setDeliveryDate] =
    useState(todayIST);

  const [preferredTime, setPreferredTime] =
    useState("12:30");

  const [slots, setSlots] =
    useState<DeliveryRecommendation[]>([]);

  const [slotId, setSlotId] =
    useState(0);

  const [result, setResult] =
    useState<SmartResponse | null>(null);

  const [loadingRestaurants, setLoadingRestaurants] =
    useState(true);

  const [loadingMenu, setLoadingMenu] =
    useState(false);

  const [loadingSlots, setLoadingSlots] =
    useState(false);

  const [comparing, setComparing] =
    useState(false);

  const [restaurantError, setRestaurantError] =
    useState("");

  const [menuError, setMenuError] =
    useState("");

  const [slotError, setSlotError] =
    useState("");

  const [comparisonError, setComparisonError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  const selectedRestaurant =
    restaurants.find(
      (restaurant) =>
        restaurant.restaurant_id === restaurantId
    );

  const selectedItem = menu.find(
    (item) => item.menu_item_id === menuItemId
  );

  const selectedSlot = slots.find(
    (slot) => slot.slot_id === slotId
  );

  const subtotal =
    (selectedItem?.price ?? 0) * quantity;

  const minimumOrder =
    selectedRestaurant?.minimum_order ?? 0;

  const minimumSatisfied =
    subtotal + 0.000001 >= minimumOrder;

  const validQuantity =
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= 20;

  const canCompare =
    Boolean(selectedRestaurant) &&
    Boolean(selectedItem) &&
    Boolean(selectedSlot) &&
    minimumSatisfied &&
    validQuantity &&
    !loadingRestaurants &&
    !loadingMenu &&
    !loadingSlots &&
    !comparing;

  const busy =
    comparing ||
    loadingRestaurants;

  function clearComparison() {
    setResult(null);
    setComparisonError("");
  }

  /* Load restaurant catalogue */

  useEffect(() => {
    let cancelled = false;

    async function loadRestaurants() {
      setLoadingRestaurants(true);
      setRestaurantError("");

      try {
        const response =
          await getRestaurants(CAMPUS_ID);

        if (cancelled) return;

        setRestaurants(response.restaurants);

        setRestaurantId((previous) => {
          const stillAvailable =
            response.restaurants.some(
              (restaurant) =>
                restaurant.restaurant_id === previous
            );

          return stillAvailable
            ? previous
            : response.restaurants[0]
                ?.restaurant_id ?? 0;
        });
      } catch (error) {
        if (!cancelled) {
          setRestaurants([]);
          setRestaurantId(0);
          setRestaurantError(
            errorMessage(error)
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingRestaurants(false);
        }
      }
    }

    void loadRestaurants();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  /* Load restaurant menu */

  useEffect(() => {
    let cancelled = false;

    setMenu([]);
    setMenuItemId(0);
    setResult(null);
    setMenuError("");

    if (!restaurantId) {
      setLoadingMenu(false);
      return;
    }

    async function loadMenu() {
      setLoadingMenu(true);

      try {
        const response =
          await getRestaurantMenu(restaurantId);

        if (cancelled) return;

        setMenu(response.menu);

        setMenuItemId(
          response.menu[0]?.menu_item_id ?? 0
        );
      } catch (error) {
        if (!cancelled) {
          setMenuError(errorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoadingMenu(false);
        }
      }
    }

    void loadMenu();

    return () => {
      cancelled = true;
    };
  }, [restaurantId, refreshKey]);

  /* Load schedule-aware delivery slots */

  useEffect(() => {
    let cancelled = false;

    setSlots([]);
    setSlotId(0);
    setResult(null);
    setSlotError("");

    if (
      !restaurantId ||
      !deliveryDate ||
      !preferredTime
    ) {
      setLoadingSlots(false);
      return;
    }

    async function loadSlots() {
      setLoadingSlots(true);

      try {
        const response =
          await getRecommendations({
            student_id: studentId,
            restaurant_id: restaurantId,
            delivery_date: deliveryDate,
            preferred_time: preferredTime,
          });

        if (cancelled) return;

        setSlots(response.recommendations);

        setSlotId(
          response.best_slot?.slot_id ??
            response.recommendations[0]
              ?.slot_id ??
            0
        );
      } catch (error) {
        if (!cancelled) {
          setSlotError(errorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoadingSlots(false);
        }
      }
    }

    void loadSlots();

    return () => {
      cancelled = true;
    };
  }, [
    studentId,
    restaurantId,
    deliveryDate,
    preferredTime,
    refreshKey,
  ]);

  /* Compare ordering methods */

  async function handleCompare() {
    if (!canCompare) return;

    setComparing(true);
    setComparisonError("");
    setResult(null);

    try {
      const response =
        await compareOrderOptions({
          student_id: studentId,
          restaurant_id: restaurantId,
          menu_item_id: menuItemId,
          delivery_slot_id: slotId,
          quantity,
        });

      setResult(response);
    } catch (error) {
      setComparisonError(
        errorMessage(error)
      );
    } finally {
      setComparing(false);
    }
  }

  const availableOptions =
    result?.options.filter(
      (option) => option.available
    ) ?? [];

  const pooledOptions =
    availableOptions.filter(isPooled);

  const creditOptions =
    availableOptions.filter(usesCredits);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 pb-10">
      {/* Header */}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
            <Sparkles size={14} />

            Intelligent Ordering Engine
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            SyncSmart
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            One meal. Multiple ordering methods.
            Smarter decisions.
          </p>
        </div>

        <button
          type="button"
          disabled={
            busy ||
            loadingMenu ||
            loadingSlots
          }
          onClick={() => {
            clearComparison();

            setRefreshKey(
              (previous) => previous + 1
            );
          }}
          className={secondaryButton}
        >
          <RefreshCw
            size={16}
            className={
              loadingRestaurants ||
              loadingMenu ||
              loadingSlots
                ? "animate-spin"
                : ""
            }
          />

          Refresh Data
        </button>
      </header>

      {/* Demo environment */}

      <section className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-orange-900">
            CampusSync Demo Environment
          </p>

          <p className="mt-1 text-xs text-orange-700">
            Recommendations use the selected
            student's timetable, wallet and
            available delivery circles.
          </p>
        </div>

        <select
          aria-label="Demo student"
          value={studentId}
          disabled={busy}
          onChange={(event) => {
            clearComparison();

            setSlots([]);
            setSlotId(0);

            setStudentId(
              Number(event.target.value)
            );
          }}
          className="rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-medium text-orange-900 outline-none"
        >
          {DEMO_STUDENTS.map((id) => (
            <option key={id} value={id}>
              Demo Student #{id}
            </option>
          ))}
        </select>
      </section>

      {/* Selection form */}

      <section className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className={panel}>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <ShoppingBag
              size={21}
              className="text-orange-500"
            />

            Customize Your Order
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Choose your meal and delivery window.
            SyncSmart will compare available
            ordering strategies.
          </p>

          <form
            className="mt-6 space-y-5"
            onSubmit={(event) => {
              event.preventDefault();

              void handleCompare();
            }}
          >
            {/* Restaurant */}

            <div>
              <label
                htmlFor="smart-restaurant"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Restaurant
              </label>

              <select
                id="smart-restaurant"
                value={restaurantId}
                disabled={
                  busy ||
                  restaurants.length === 0
                }
                onChange={(event) => {
                  clearComparison();

                  setMenu([]);
                  setMenuItemId(0);
                  setSlots([]);
                  setSlotId(0);

                  setRestaurantId(
                    Number(event.target.value)
                  );
                }}
                className={field}
              >
                {restaurants.length === 0 && (
                  <option value={0}>
                    {loadingRestaurants
                      ? "Loading restaurants..."
                      : "No restaurants available"}
                  </option>
                )}

                {restaurants.map((restaurant) => (
                  <option
                    key={restaurant.restaurant_id}
                    value={restaurant.restaurant_id}
                  >
                    {restaurant.name}
                  </option>
                ))}
              </select>

              {restaurantError && (
                <p className="mt-2 text-xs text-red-600">
                  {restaurantError}
                </p>
              )}
            </div>

            {/* Menu item */}

            <div>
              <label
                htmlFor="smart-menu-item"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Menu Item
              </label>

              <select
                id="smart-menu-item"
                value={menuItemId}
                disabled={
                  busy ||
                  loadingMenu ||
                  menu.length === 0
                }
                onChange={(event) => {
                  clearComparison();

                  setMenuItemId(
                    Number(event.target.value)
                  );
                }}
                className={field}
              >
                {menu.length === 0 && (
                  <option value={0}>
                    {loadingMenu
                      ? "Loading menu..."
                      : "No menu items available"}
                  </option>
                )}

                {menu.map((item) => (
                  <option
                    key={item.menu_item_id}
                    value={item.menu_item_id}
                  >
                    {item.name}
                    {" — "}
                    {money(item.price)}
                  </option>
                ))}
              </select>

              {menuError && (
                <p className="mt-2 text-xs text-red-600">
                  {menuError}
                </p>
              )}
            </div>

            {/* Quantity */}

            <div>
              <label
                htmlFor="smart-quantity"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Quantity
              </label>

              <input
                id="smart-quantity"
                type="number"
                min="1"
                max="20"
                step="1"
                value={quantity}
                disabled={busy}
                onChange={(event) => {
                  clearComparison();

                  setQuantity(
                    Number(event.target.value)
                  );
                }}
                className={field}
              />
            </div>

            {/* Date and time */}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="smart-date"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Delivery Date
                </label>

                <input
                  id="smart-date"
                  type="date"
                  min={todayIST()}
                  value={deliveryDate}
                  disabled={busy}
                  onChange={(event) => {
                    clearComparison();

                    setSlots([]);
                    setSlotId(0);

                    setDeliveryDate(
                      event.target.value
                    );
                  }}
                  className={field}
                />
              </div>

              <div>
                <label
                  htmlFor="smart-time"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Preferred Time
                </label>

                <input
                  id="smart-time"
                  type="time"
                  value={preferredTime}
                  disabled={busy}
                  onChange={(event) => {
                    clearComparison();

                    setSlots([]);
                    setSlotId(0);

                    setPreferredTime(
                      event.target.value
                    );
                  }}
                  className={field}
                />
              </div>
            </div>

            {/* SyncPulse slots */}

            <div>
              <label
                htmlFor="smart-slot"
                className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700"
              >
                <Clock3
                  size={16}
                  className="text-orange-500"
                />

                SyncPulse Delivery Window
              </label>

              <select
                id="smart-slot"
                value={slotId}
                disabled={
                  busy ||
                  loadingSlots ||
                  slots.length === 0
                }
                onChange={(event) => {
                  clearComparison();

                  setSlotId(
                    Number(event.target.value)
                  );
                }}
                className={field}
              >
                {slots.length === 0 && (
                  <option value={0}>
                    {loadingSlots
                      ? "Finding suitable delivery windows..."
                      : "No feasible delivery windows"}
                  </option>
                )}

                {slots.map((slot) => (
                  <option
                    key={slot.slot_id}
                    value={slot.slot_id}
                  >
                    {formatTime(slot.start_time)}
                    {" – "}
                    {formatTime(slot.end_time)}
                    {" · "}
                    {slot.delivery_point}
                    {" · Score "}
                    {slot.score.toFixed(1)}
                  </option>
                ))}
              </select>

              {slotError && (
                <p className="mt-2 text-xs text-red-600">
                  {slotError}
                </p>
              )}

              {!loadingSlots &&
                !slotError &&
                slots.length === 0 && (
                  <p className="mt-2 text-xs text-amber-700">
                    Try another delivery date,
                    restaurant or preferred time.
                  </p>
                )}

              {selectedSlot && (
                <div className="mt-3 rounded-xl bg-emerald-50 p-3">
                  <p className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={15} />

                    Schedule-compatible delivery
                  </p>

                  <p className="mt-2 text-xs leading-5 text-emerald-700">
                    {selectedSlot.reason}
                  </p>
                </div>
              )}
            </div>

            {/* Minimum order warning */}

            {selectedItem &&
              !minimumSatisfied && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  Minimum order value is{" "}
                  {money(minimumOrder)}.
                  Add more quantity to continue.
                </div>
              )}

            <button
              type="submit"
              disabled={!canCompare}
              className={`${primaryButton} w-full`}
            >
              <Sparkles size={19} />

              {comparing
                ? "Comparing Ordering Strategies..."
                : "Find My Smartest Order"}

              <ArrowRight size={17} />
            </button>
          </form>
        </div>

        {/* Selection summary */}

        <div className="space-y-5">
          <section className={panel}>
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <Store
                size={20}
                className="text-orange-500"
              />

              Selected Restaurant
            </h2>

            {selectedRestaurant ? (
              <>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {selectedRestaurant.name}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedRestaurant.cuisine ||
                    "Campus restaurant"}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                      Rating
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {selectedRestaurant.rating}
                      /5
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                      Distance
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {selectedRestaurant.distance_km}
                      {" "}km
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">
                      Standard delivery
                    </span>

                    <span className="font-semibold">
                      {money(
                        selectedRestaurant.base_delivery_fee
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">
                      Minimum order
                    </span>

                    <span className="font-semibold">
                      {money(minimumOrder)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedRestaurant.accepts_collective && (
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                      SyncCollective Partner
                    </span>
                  )}

                  {selectedRestaurant.accepts_syncpass && (
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-medium text-orange-700">
                      SyncPass Partner
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                Select a restaurant to continue.
              </p>
            )}
          </section>

          {/* Selected meal */}

          {selectedItem && (
            <section className={panel}>
              <h2 className="flex items-center gap-2 font-bold text-slate-900">
                <ShoppingBag
                  size={20}
                  className="text-orange-500"
                />

                Selected Meal
              </h2>

              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">
                    {selectedItem.name}
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {selectedItem.description ||
                      selectedItem.category ||
                      "Campus meal"}
                  </p>
                </div>

                <span
                  className={`rounded-full px-2 py-1 text-xs font-medium ${
                    selectedItem.is_vegetarian
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {selectedItem.is_vegetarian
                    ? "Veg"
                    : "Non-Veg"}
                </span>
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    Unit price
                  </span>

                  <span className="font-medium">
                    {money(selectedItem.price)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-500">
                    Quantity
                  </span>

                  <span className="font-medium">
                    {quantity}
                  </span>
                </div>

                <div className="flex justify-between border-t border-slate-200 pt-3">
                  <span className="font-semibold">
                    Food subtotal
                  </span>

                  <span className="font-bold text-orange-600">
                    {money(subtotal)}
                  </span>
                </div>
              </div>

              {selectedItem.collective_tiers.length > 0 && (
                <div className="mt-5 rounded-xl bg-emerald-50 p-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                    <Users size={17} />

                    Collective Pricing Tiers
                  </h3>

                  <div className="mt-3 space-y-2">
                    {selectedItem.collective_tiers.map(
                      (tier, index) => (
                        <div
                          key={index}
                          className="flex justify-between gap-2 text-xs text-emerald-700"
                        >
                          <span>
                            {tier.minimum_quantity}
                            + collective units
                          </span>

                          <span className="font-semibold">
                            {tier.discount_percentage}%
                            {" "}off
                          </span>
                        </div>
                      )
                    )}
                  </div>

                  <p className="mt-3 text-xs leading-5 text-emerald-700">
                    Discounts depend on eligible
                    combined order quantities.
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Selected delivery */}

          {selectedSlot && (
            <section className={panel}>
              <h2 className="flex items-center gap-2 font-bold text-slate-900">
                <CalendarDays
                  size={20}
                  className="text-orange-500"
                />

                Smart Delivery Window
              </h2>

              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <p className="flex items-center gap-2">
                  <Clock3
                    size={17}
                    className="text-orange-500"
                  />

                  {formatTime(
                    selectedSlot.start_time
                  )}
                  {" – "}
                  {formatTime(
                    selectedSlot.end_time
                  )}
                </p>

                <p className="flex items-center gap-2">
                  <MapPin
                    size={17}
                    className="text-orange-500"
                  />

                  {selectedSlot.delivery_point}
                </p>

                <p className="flex items-center gap-2">
                  <Zap
                    size={17}
                    className="text-orange-500"
                  />

                  Score:{" "}
                  {selectedSlot.score.toFixed(2)}
                  /100
                </p>
              </div>
            </section>
          )}
        </div>
      </section>

      {/* Comparison error */}

      {comparisonError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle
            size={19}
            className="shrink-0"
          />

          {comparisonError}
        </div>
      )}

      {/* Loading comparison */}

      {comparing && (
        <section className={`${panel} text-center`}>
          <RefreshCw
            size={30}
            className="mx-auto animate-spin text-orange-500"
          />

          <h2 className="mt-4 font-bold text-slate-900">
            Analysing Ordering Strategies
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Checking available circles,
            collective discounts and meal credits.
          </p>
        </section>
      )}

      {/* Comparison results */}

      {result && (
        <>
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Your Smart Order Analysis
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {result.quantity} × {result.item_name}
                {" · "}
                {result.restaurant_name}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className={panel}>
                <p className="flex items-center gap-2 text-sm text-slate-500">
                  <IndianRupee
                    size={18}
                    className="text-orange-500"
                  />

                  Individual Baseline
                </p>

                <p className="mt-3 text-2xl font-bold text-slate-900">
                  {money(
                    result.individual_baseline
                  )}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Standard order without pooling
                  or prepaid credits
                </p>
              </div>

              <div className={panel}>
                <p className="flex items-center gap-2 text-sm text-slate-500">
                  <Wallet
                    size={18}
                    className="text-orange-500"
                  />

                  Available Meal Credits
                </p>

                <p className="mt-3 text-2xl font-bold text-orange-600">
                  {money(result.wallet_balance)}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Current prepaid food value
                </p>
              </div>

              <div className={panel}>
                <p className="flex items-center gap-2 text-sm text-slate-500">
                  <TrendingDown
                    size={18}
                    className="text-emerald-600"
                  />

                  Best Estimated Order Savings
                </p>

                <p className="mt-3 text-2xl font-bold text-emerald-700">
                  {money(
                    result.best_value.savings
                  )}
                </p>

                <p className="mt-2 text-xs text-slate-500">
                  Excludes prepaid credit utilization
                </p>
              </div>
            </div>
          </section>

          {/* Recommendations */}

          <section className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <CheckCircle2 size={19} />

                Best Value Recommendation
              </div>

              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {methodName(
                  result.best_value.method
                )}
              </h3>

              <p className="mt-2 text-3xl font-bold text-emerald-700">
                {money(result.best_value.total)}
              </p>

              <p className="mt-3 text-sm leading-6 text-emerald-800">
                Lowest total order cost among
                currently available strategies.
              </p>

              <p className="mt-3 text-xs font-medium text-emerald-700">
                Estimated savings:{" "}
                {money(result.best_value.savings)}
              </p>

              {isPooled(result.best_value) && (
                <p className="mt-2 text-xs text-emerald-700">
                  Circle #
                  {result.best_value.circle_id}
                  {" · Provisional price"}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-orange-200 bg-orange-50 p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-orange-700">
                <Wallet size={19} />

                Lowest Cash Payment
              </div>

              <h3 className="mt-4 text-xl font-bold text-slate-900">
                {methodName(
                  result.lowest_cash_payment.method
                )}
              </h3>

              <p className="mt-2 text-3xl font-bold text-orange-700">
                {money(
                  result.lowest_cash_payment.cash_payable
                )}
              </p>

              <p className="mt-3 text-sm leading-6 text-orange-800">
                Lowest estimated immediate cash
                payment after eligible credits.
              </p>

              <p className="mt-3 text-xs font-medium text-orange-700">
                Prepaid credits used:{" "}
                {money(
                  result.lowest_cash_payment
                    .credits_used ?? 0
                )}
              </p>

              {isPooled(
                result.lowest_cash_payment
              ) && (
                <p className="mt-2 text-xs text-orange-700">
                  Circle #
                  {result.lowest_cash_payment.circle_id}
                  {" · Provisional price"}
                </p>
              )}
            </div>
          </section>

          {/* Missing options explanations */}

          {pooledOptions.length === 0 && (
            <section className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <Users
                size={22}
                className="shrink-0 text-orange-500"
              />

              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  No Compatible Active Circle
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  No joinable circle is currently
                  available for this student,
                  restaurant and delivery window.
                  You can explore creating a new
                  circle through SyncCircles.
                </p>

                <Link
                  to="/synccircles"
                  className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-orange-600"
                >
                  Explore SyncCircles

                  <ArrowRight size={14} />
                </Link>
              </div>
            </section>
          )}

          {creditOptions.length === 0 && (
            <section className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <Ticket
                size={22}
                className="shrink-0 text-orange-500"
              />

              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Meal Credit Option Unavailable
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {!selectedRestaurant?.accepts_syncpass
                    ? "This restaurant does not currently accept SyncPass."
                    : result.wallet_balance <= 0
                      ? "The selected student has no available meal credits."
                      : "No eligible credit-based option is currently available."}
                </p>

                <Link
                  to="/syncpass"
                  className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-orange-600"
                >
                  Explore Meal Passes

                  <ArrowRight size={14} />
                </Link>
              </div>
            </section>
          )}

          {/* Detailed option comparison */}

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Compare All Ordering Options
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {availableOptions.length}
                  {" "}available strategies
                </p>
              </div>

              <Link
                to="/syncbudget"
                className={secondaryButton}
              >
                <Wallet size={17} />

                View Monthly Budget

                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {availableOptions.map((option) => (
                <OptionCard
                  key={optionKey(option)}
                  option={option}
                  baseline={
                    result.individual_baseline
                  }
                  bestValue={
                    optionKey(option) ===
                    optionKey(result.best_value)
                  }
                  lowestCash={
                    optionKey(option) ===
                    optionKey(
                      result.lowest_cash_payment
                    )
                  }
                />
              ))}
            </div>
          </section>

          {/* Visual price comparison */}

          <section className={panel}>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <TrendingDown
                size={21}
                className="text-orange-500"
              />

              Visual Cost Comparison
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Compare total economic cost
              against immediate cash payment.
            </p>

            <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-2">
                <span className="size-3 rounded bg-slate-400" />

                Total order value
              </span>

              <span className="flex items-center gap-2">
                <span className="size-3 rounded bg-orange-500" />

                Cash payable
              </span>
            </div>

            <div className="mt-6 space-y-6">
              {availableOptions.map((option) => {
                const scale = Math.max(
                  1,
                  result.individual_baseline,
                  ...availableOptions.map(
                    (entry) => entry.total
                  )
                );

                return (
                  <div
                    key={optionKey(option)}
                    className="space-y-2"
                  >
                    <p className="text-sm font-semibold text-slate-700">
                      {methodName(option.method)}

                      {option.circle_id
                        ? ` · Circle #${option.circle_id}`
                        : ""}
                    </p>

                    <div className="flex items-center gap-3">
                      <div className="h-5 flex-1 overflow-hidden rounded bg-slate-100">
                        <div
                          className="h-full rounded bg-slate-400"
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(
                                100,
                                (option.total /
                                  scale) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>

                      <span className="w-24 text-right text-xs font-medium text-slate-700">
                        {money(option.total)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="h-5 flex-1 overflow-hidden rounded bg-slate-100">
                        <div
                          className="h-full rounded bg-orange-500"
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(
                                100,
                                (option.cash_payable /
                                  scale) *
                                  100
                              )
                            )}%`,
                          }}
                        />
                      </div>

                      <span className="w-24 text-right text-xs font-semibold text-orange-700">
                        {money(
                          option.cash_payable
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Pricing disclaimer */}

          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <h2 className="flex items-center gap-2 font-bold text-amber-900">
              <ShieldCheck size={20} />

              Transparent Pricing
            </h2>

            <p className="mt-3 text-sm leading-6 text-amber-800">
              {result.pricing_note}
            </p>

            <p className="mt-3 text-xs leading-5 text-amber-800">
              Recommendations are estimates,
              not confirmed orders. Circle
              membership, available credits and
              delivery capacity may change before
              checkout. Prepaid credits reduce
              immediate cash payment but are
              not counted as additional savings.
            </p>
          </section>
        </>
      )}

      {/* Initial empty state */}

      {!result &&
        !comparing &&
        !comparisonError && (
          <section className="rounded-2xl border border-dashed border-orange-200 bg-orange-50 p-8 text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-white text-orange-500 shadow-sm">
              <Sparkles size={32} />
            </div>

            <h2 className="mt-5 text-lg font-bold text-slate-900">
              Discover Your Smartest Ordering Strategy
            </h2>

            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
              Select your meal and delivery window
              to compare individual ordering,
              pooled delivery, collective pricing
              and prepaid meal credits.
            </p>
          </section>
        )}

      {/* Engine explanation */}

      <section className={panel}>
        <h2 className="flex items-center gap-2 font-bold text-slate-900">
          <Zap
            size={21}
            className="text-orange-500"
          />

          How SyncSmart Makes Decisions
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              icon: Clock3,
              title: "SyncPulse",
              description:
                "Identifies academically compatible delivery windows.",
            },
            {
              icon: Users,
              title: "SyncCircles",
              description:
                "Finds compatible active delivery circles.",
            },
            {
              icon: TrendingDown,
              title: "SyncCollective",
              description:
                "Evaluates restaurant-defined volume discounts.",
            },
            {
              icon: Wallet,
              title: "SyncCredits",
              description:
                "Calculates eligible prepaid credit utilization.",
            },
          ].map((engine) => (
            <div
              key={engine.title}
              className="rounded-xl bg-slate-50 p-4"
            >
              <engine.icon
                size={23}
                className="text-orange-500"
              />

              <h3 className="mt-3 font-semibold text-slate-900">
                {engine.title}
              </h3>

              <p className="mt-2 text-xs leading-5 text-slate-500">
                {engine.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="text-center text-xs text-slate-400">
        CampusSync Prototype · SyncSmart ·
        Unified Ordering Intelligence
      </footer>
    </div>
  );
}

export default SyncSmart;