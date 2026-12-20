import { useEffect, useState } from "react";

import {
  Users,
  Utensils,
  ShoppingCart,
  Clock3,
  MapPin,
  Sparkles,
  Plus,
  Minus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Truck,
  CalendarDays,
  Zap,
  ShieldCheck,
  Percent,
  ArrowRight,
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
  getActiveCircles,
  placePooledOrder,
  placeIndividualOrder,
  finalizeCircle,
} from "../services/syncCirclesApi";

import type {
  SyncCircle,
  PooledOrderResponse,
  IndividualOrderResponse,
  CircleOrder,
} from "../services/syncCirclesApi";

const CAMPUS_ID = 1;

const DEMO_STUDENTS = [1, 2, 3, 4, 5, 6];

const panel =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";

const inputStyle =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(value);
}

function getToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find(
    (part) => part.type === "year"
  )?.value;

  const month = parts.find(
    (part) => part.type === "month"
  )?.value;

  const day = parts.find(
    (part) => part.type === "day"
  )?.value;

  return `${year}-${month}-${day}`;
}

function formatTime(value: string) {
  const [hour, minute] = value
    .split(":")
    .map(Number);

  return `${hour % 12 || 12}:${String(
    minute
  ).padStart(2, "0")} ${
    hour >= 12 ? "PM" : "AM"
  }`;
}

function formatDate(value: string) {
  return new Date(
    `${value}T00:00:00`
  ).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatExpiry(value: string | null) {
  if (!value) return "Not specified";

  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function CircleCard({
  circle,
  onFinalize,
  busy,
}: {
  circle: SyncCircle;
  onFinalize: (circleId: number) => void;
  busy: boolean;
}) {
  const progress = Math.min(
    100,
    (circle.member_count /
      circle.minimum_members) *
      100
  );

  const finalized =
    circle.status === "finalized";

  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-sm ${
        circle.pooling_unlocked
          ? "border-emerald-200"
          : "border-slate-200"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            finalized
              ? "bg-emerald-100 text-emerald-700"
              : circle.pooling_unlocked
                ? "bg-emerald-50 text-emerald-700"
                : "bg-orange-50 text-orange-700"
          }`}
        >
          {finalized
            ? "Finalized"
            : circle.pooling_unlocked
              ? "Pooling Unlocked"
              : "Forming Circle"}
        </span>

        <span className="text-xs text-slate-400">
          Circle #{circle.circle_id}
        </span>
      </div>

      <h3 className="mt-4 text-lg font-bold text-slate-900">
        {circle.restaurant_name}
      </h3>

      <div className="mt-3 space-y-2 text-sm text-slate-500">
        <p className="flex items-center gap-2">
          <CalendarDays
            size={16}
            className="text-orange-500"
          />

          {formatDate(circle.delivery_date)}
        </p>

        <p className="flex items-center gap-2">
          <Clock3
            size={16}
            className="text-orange-500"
          />

          {formatTime(circle.start_time)}
          {" – "}
          {formatTime(circle.end_time)}
        </p>

        <p className="flex items-center gap-2">
          <MapPin
            size={16}
            className="text-orange-500"
          />

          {circle.delivery_point}
        </p>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-slate-600">
            Pooling progress
          </span>

          <span className="font-bold text-slate-900">
            {circle.member_count}/
            {circle.minimum_members}
          </span>
        </div>

        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${
              circle.pooling_unlocked
                ? "bg-emerald-500"
                : "bg-orange-500"
            }`}
            style={{
              width: `${progress}%`,
            }}
          />
        </div>

        <p className="mt-2 text-xs text-slate-500">
          {circle.pooling_unlocked
            ? "Minimum pooling threshold reached."
            : `${circle.members_needed} more student(s) needed to unlock pooled pricing.`}
        </p>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">
            Circle Members
          </p>

          <p className="mt-1 text-xl font-bold text-slate-900">
            {circle.member_count}
            <span className="text-xs text-slate-400">
              /{circle.maximum_members}
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50 p-3">
          <p className="text-xs text-emerald-700">
            Total Circle Savings
          </p>

          <p className="mt-1 text-xl font-bold text-emerald-700">
            {money(circle.total_circle_savings)}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
        <div className="flex justify-between gap-2">
          <span>Pricing status</span>

          <span className="font-semibold capitalize">
            {circle.pricing_status}
          </span>
        </div>

        <div className="flex justify-between gap-2">
          <span>Pooling cutoff (IST)</span>

          <span>
            {formatExpiry(circle.expires_at)}
          </span>
        </div>
      </div>

      {circle.pooling_unlocked &&
        circle.status === "open" && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onFinalize(circle.circle_id)
            }
            className={`${secondaryButton} mt-4 w-full`}
          >
            <ShieldCheck size={16} />

            Finalize Circle (Demo Admin)
          </button>
        )}
    </article>
  );
}

function PriceRow({
  label,
  amount,
  highlight = false,
}: {
  label: string;
  amount: number;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 text-sm ${
        highlight
          ? "font-semibold text-emerald-700"
          : "text-slate-600"
      }`}
    >
      <span>{label}</span>

      <span>{money(amount)}</span>
    </div>
  );
}

function SyncCircles() {
  const [studentId, setStudentId] =
    useState(6);

  const [restaurants, setRestaurants] =
    useState<Restaurant[]>([]);

  const [restaurantId, setRestaurantId] =
    useState(0);

  const [menu, setMenu] =
    useState<MenuItem[]>([]);

  const [circles, setCircles] =
    useState<SyncCircle[]>([]);

  const [deliveryDate, setDeliveryDate] =
    useState(getToday);

  const [preferredTime, setPreferredTime] =
    useState("12:30");

  const [slots, setSlots] =
    useState<DeliveryRecommendation[]>([]);

  const [slotId, setSlotId] =
    useState(0);

  const [cart, setCart] =
    useState<Record<number, number>>({});

  const [loading, setLoading] =
    useState(true);

  const [menuLoading, setMenuLoading] =
    useState(false);

  const [slotsLoading, setSlotsLoading] =
    useState(false);

  const [slotsChecked, setSlotsChecked] =
    useState(false);

  const [busy, setBusy] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [pooledReceipt, setPooledReceipt] =
    useState<PooledOrderResponse | null>(null);

  const [
    individualReceipt,
    setIndividualReceipt,
  ] = useState<IndividualOrderResponse | null>(
    null
  );

  const [finalizedCircle, setFinalizedCircle] =
    useState<SyncCircle | null>(null);

  const restaurant = restaurants.find(
    (entry) =>
      entry.restaurant_id === restaurantId
  );

  const selectedSlot = slots.find(
    (entry) => entry.slot_id === slotId
  );

  const cartItems = menu
    .filter(
      (item) =>
        (cart[item.menu_item_id] || 0) > 0
    )
    .map((item) => ({
      menu_item_id: item.menu_item_id,
      quantity: cart[item.menu_item_id],
    }));

  const totalQuantity = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotal = menu.reduce(
    (total, item) =>
      total +
      item.price *
        (cart[item.menu_item_id] || 0),
    0
  );

  const individualEstimate =
    subtotal +
    (restaurant?.base_delivery_fee || 0);

  const totalMembers = circles.reduce(
    (total, circle) =>
      total + circle.member_count,
    0
  );

  const totalSavings = circles.reduce(
    (total, circle) =>
      total + circle.total_circle_savings,
    0
  );

  const controlsDisabled =
    loading ||
    busy ||
    menuLoading ||
    slotsLoading;

  const canOrder =
    !controlsDisabled &&
    !refreshing &&
    restaurantId > 0 &&
    slotId > 0 &&
    cartItems.length > 0 &&
    cartItems.length <= 20 &&
    Boolean(restaurant) &&
    subtotal >=
      (restaurant?.minimum_order || 0);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      setLoading(true);

      try {
        const [restaurantData, circleData] =
          await Promise.all([
            getRestaurants(CAMPUS_ID),
            getActiveCircles(CAMPUS_ID),
          ]);

        if (cancelled) return;

        setRestaurants(
          restaurantData.restaurants
        );

        setCircles(circleData.circles);

        const firstRestaurant =
          restaurantData.restaurants[0];

        if (firstRestaurant) {
          setRestaurantId(
            firstRestaurant.restaurant_id
          );
        }
      } catch (error) {
        if (!cancelled) {
          setError(errorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitialData();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!restaurantId) return;

    let cancelled = false;

    async function loadMenu() {
      setMenuLoading(true);
      setMenu([]);
      setCart({});
      setSlots([]);
      setSlotId(0);
      setSlotsChecked(false);

      try {
        const response =
          await getRestaurantMenu(
            restaurantId
          );

        if (!cancelled) {
          setMenu(response.menu);
        }
      } catch (error) {
        if (!cancelled) {
          setError(errorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setMenuLoading(false);
        }
      }
    }

    void loadMenu();

    return () => {
      cancelled = true;
    };
  }, [restaurantId]);

  function resetSlots() {
    setSlots([]);
    setSlotId(0);
    setSlotsChecked(false);
    setError("");
  }

  function resetReceipts() {
    setPooledReceipt(null);
    setIndividualReceipt(null);
    setSuccess("");
  }

  async function refreshCircles() {
    if (refreshing || busy) return;

    setRefreshing(true);
    setError("");

    try {
      const response =
        await getActiveCircles(CAMPUS_ID);

      setCircles(response.circles);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setRefreshing(false);
    }
  }

  async function findSlots() {
    if (
      !restaurantId ||
      !deliveryDate ||
      !preferredTime ||
      controlsDisabled
    ) {
      return;
    }

    if (deliveryDate < getToday()) {
      setError(
        "Please select today or a future date."
      );
      return;
    }

    setSlotsLoading(true);
    setError("");
    setSlots([]);
    setSlotId(0);
    setSlotsChecked(false);

    try {
      const response =
        await getRecommendations({
          student_id: studentId,
          restaurant_id: restaurantId,
          delivery_date: deliveryDate,
          preferred_time: preferredTime,
        });

      setSlots(response.recommendations);
      setSlotsChecked(true);

      const best =
        response.best_slot ||
        response.recommendations[0];

      if (best) {
        setSlotId(best.slot_id);
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setSlotsLoading(false);
    }
  }

  function updateQuantity(
    itemId: number,
    change: number
  ) {
    if (controlsDisabled) return;

    setCart((previous) => {
      const nextQuantity = Math.max(
        0,
        Math.min(
          20,
          (previous[itemId] || 0) +
            change
        )
      );

      return {
        ...previous,
        [itemId]: nextQuantity,
      };
    });
  }

  async function submitOrder(
    mode: "pooled" | "individual"
  ) {
    if (!canOrder) return;

    const approved = window.confirm(
      mode === "pooled"
        ? "Place a pooled demo order? Pricing remains provisional until the circle is finalized."
        : `Confirm individual demo order for approximately ${money(
            individualEstimate
          )}?`
    );

    if (!approved) return;

    setBusy(true);
    setError("");
    resetReceipts();

    const request = {
      student_id: studentId,
      restaurant_id: restaurantId,
      delivery_slot_id: slotId,
      items: cartItems,
    };

    try {
      if (mode === "pooled") {
        const response =
          await placePooledOrder(request);

        setPooledReceipt(response);
        setSuccess(response.message);
      } else {
        const response =
          await placeIndividualOrder(
            request
          );

        setIndividualReceipt(response);
        setSuccess(response.message);
      }

      setCart({});
      setSlotId(0);
      setSlots([]);
      setSlotsChecked(false);

      try {
        const updated =
          await getActiveCircles(
            CAMPUS_ID
          );

        setCircles(updated.circles);
      } catch {
        setError(
          "Order saved successfully, but the active circle list could not be refreshed."
        );
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleFinalize(
    circleId: number
  ) {
    if (busy || refreshing) return;

    const approved = window.confirm(
      "Demo administrator action: finalize this circle and confirm all pending orders at their final prices?"
    );

    if (!approved) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const response =
        await finalizeCircle(circleId);

      setFinalizedCircle(response.circle);
      setSuccess(response.message);

      setPooledReceipt((previous) => {
        if (
          !previous ||
          previous.circle.circle_id !==
            circleId
        ) {
          return previous;
        }

        const updatedOrder =
          response.circle.orders?.find(
            (order) =>
              order.order_id ===
              previous.order_id
          );

        return {
          ...previous,
          circle: response.circle,
          your_order:
            updatedOrder ||
            previous.your_order,
        };
      });

      try {
        const updated =
          await getActiveCircles(
            CAMPUS_ID
          );

        setCircles(updated.circles);
      } catch {
        setError(
          "Circle finalized, but the active circle list could not be refreshed."
        );
      }
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 pb-10">
      {/* Header */}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
            <Users size={14} />

            Intelligent Order Pooling
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            SyncCircles
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Order independently. Save collectively.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshCircles}
          disabled={
            refreshing || busy || loading
          }
          className={secondaryButton}
        >
          <RefreshCw
            size={16}
            className={
              refreshing
                ? "animate-spin"
                : ""
            }
          />

          Refresh Circles
        </button>
      </header>

      {/* Demo identity */}

      <section className="flex flex-col gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-orange-900">
            CampusSync Demo Environment
          </p>

          <p className="mt-1 text-xs text-orange-700">
            Switch students to demonstrate
            independent order pooling.
            No real payments are processed.
          </p>
        </div>

        <select
          aria-label="Demo student"
          value={studentId}
          disabled={controlsDisabled}
          onChange={(event) => {
            setStudentId(
              Number(event.target.value)
            );

            resetSlots();
            resetReceipts();
            setCart({});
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

      {/* Statistics */}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className={panel}>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Active Circles
            </p>

            <Users
              size={21}
              className="text-orange-500"
            />
          </div>

          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "—" : circles.length}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Circles currently accepting orders
          </p>
        </div>

        <div className={panel}>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Circle Memberships
            </p>

            <Zap
              size={21}
              className="text-sky-500"
            />
          </div>

          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? "—" : totalMembers}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Memberships across active circles
          </p>
        </div>

        <div className={panel}>
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Provisional Savings
            </p>

            <IndianRupee
              size={21}
              className="text-emerald-600"
            />
          </div>

          <p className="mt-3 text-3xl font-bold text-emerald-700">
            {loading
              ? "—"
              : money(totalSavings)}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Estimated across active circles
          </p>
        </div>
      </section>

      {/* Messages */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle
            size={19}
            className="shrink-0"
          />

          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2
            size={19}
            className="shrink-0"
          />

          {success}
        </div>
      )}

      {/* Active circles */}

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Active Delivery Circles
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Students are automatically matched
            by restaurant and delivery window.
          </p>
        </div>

        {loading ? (
          <div className={`${panel} text-center text-sm text-slate-500`}>
            Loading campus circles...
          </div>
        ) : circles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Users
              size={32}
              className="mx-auto text-orange-500"
            />

            <h3 className="mt-3 font-semibold text-slate-900">
              No active circles yet
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Place a pooled order below.
              CampusSync will create a new
              circle when no compatible
              circle exists.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {circles.map((circle) => (
              <CircleCard
                key={circle.circle_id}
                circle={circle}
                busy={busy || refreshing}
                onFinalize={handleFinalize}
              />
            ))}
          </div>
        )}
      </section>

      {/* Order builder */}

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Build Your Order
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Choose your own food.
            We handle the pooling.
          </p>
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
          <div className="space-y-5">
            {/* Restaurant selection */}

            <div className={panel}>
              <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                <Utensils
                  size={19}
                  className="text-orange-500"
                />

                1. Choose Restaurant
              </h3>

              <select
                aria-label="Restaurant"
                value={restaurantId}
                disabled={controlsDisabled}
                onChange={(event) => {
                  setRestaurantId(
                    Number(event.target.value)
                  );

                  resetSlots();
                }}
                className={`${inputStyle} mt-4`}
              >
                {!restaurants.length && (
                  <option value={0}>
                    No restaurants available
                  </option>
                )}

                {restaurants.map((entry) => (
                  <option
                    key={entry.restaurant_id}
                    value={entry.restaurant_id}
                  >
                    {entry.name}
                  </option>
                ))}
              </select>

              {restaurant && (
                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
                    {restaurant.cuisine ||
                      "Campus restaurant"}
                  </span>

                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
                    Minimum order:{" "}
                    {money(
                      restaurant.minimum_order
                    )}
                  </span>

                  {restaurant.accepts_collective && (
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700">
                      SyncCollective Enabled
                    </span>
                  )}

                  {restaurant.accepts_syncpass && (
                    <span className="rounded-full bg-orange-50 px-3 py-1.5 font-medium text-orange-700">
                      SyncPass Accepted
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Delivery window */}

            <div className={panel}>
              <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                <CalendarDays
                  size={19}
                  className="text-orange-500"
                />

                2. Find Delivery Window
              </h3>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="circle-date"
                    className="mb-2 block text-sm text-slate-600"
                  >
                    Delivery Date
                  </label>

                  <input
                    id="circle-date"
                    type="date"
                    min={getToday()}
                    value={deliveryDate}
                    disabled={controlsDisabled}
                    onChange={(event) => {
                      setDeliveryDate(
                        event.target.value
                      );

                      resetSlots();
                    }}
                    className={inputStyle}
                  />
                </div>

                <div>
                  <label
                    htmlFor="circle-time"
                    className="mb-2 block text-sm text-slate-600"
                  >
                    Preferred Time (IST)
                  </label>

                  <input
                    id="circle-time"
                    type="time"
                    value={preferredTime}
                    disabled={controlsDisabled}
                    onChange={(event) => {
                      setPreferredTime(
                        event.target.value
                      );

                      resetSlots();
                    }}
                    className={inputStyle}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={findSlots}
                disabled={
                  controlsDisabled ||
                  !restaurantId ||
                  !deliveryDate ||
                  !preferredTime
                }
                className={`${primaryButton} mt-4 w-full`}
              >
                <Sparkles size={17} />

                {slotsLoading
                  ? "Checking Schedule..."
                  : "Find Windows with SyncPulse"}
              </button>

              {slotsChecked &&
                slots.length === 0 && (
                  <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                    No suitable delivery windows.
                    Try another date or restaurant.
                  </div>
                )}

              {slots.length > 0 && (
                <div className="mt-4 space-y-3">
                  {slots.map((slot) => (
                    <button
                      key={slot.slot_id}
                      type="button"
                      disabled={controlsDisabled}
                      aria-pressed={
                        slotId === slot.slot_id
                      }
                      onClick={() =>
                        setSlotId(slot.slot_id)
                      }
                      className={`w-full rounded-xl border p-4 text-left transition ${
                        slotId === slot.slot_id
                          ? "border-orange-400 bg-orange-50 ring-1 ring-orange-200"
                          : "border-slate-200 bg-white hover:border-orange-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {formatTime(
                            slot.start_time
                          )}
                          {" – "}
                          {formatTime(
                            slot.end_time
                          )}
                        </span>

                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          {slot.score.toFixed(1)}
                          /100
                        </span>
                      </div>

                      <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                        <MapPin size={14} />

                        {slot.delivery_point}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        {slot.remaining_capacity}
                        {" "}available order spaces
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Restaurant menu */}

            <div className={panel}>
              <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                <ShoppingCart
                  size={19}
                  className="text-orange-500"
                />

                3. Select Food Items
              </h3>

              {menuLoading ? (
                <p className="mt-5 text-sm text-slate-500">
                  Loading restaurant menu...
                </p>
              ) : menu.length === 0 ? (
                <p className="mt-5 text-sm text-slate-500">
                  No menu items available.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {menu.map((item) => (
                    <article
                      key={item.menu_item_id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-500">
                          <Utensils size={22} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-semibold text-slate-900">
                              {item.name}
                            </h4>

                            {item.is_vegetarian && (
                              <span className="rounded border border-emerald-500 px-1.5 py-0.5 text-xs font-medium text-emerald-700">
                                Veg
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-xs text-slate-500">
                            {item.description ||
                              item.category ||
                              "Menu item"}
                          </p>

                          <p className="mt-2 font-bold text-slate-900">
                            {money(item.price)}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 p-1.5">
                          <button
                            type="button"
                            aria-label={`Remove one ${item.name}`}
                            disabled={
                              controlsDisabled ||
                              !cart[
                                item.menu_item_id
                              ]
                            }
                            onClick={() =>
                              updateQuantity(
                                item.menu_item_id,
                                -1
                              )
                            }
                            className="rounded-md p-1 text-orange-700 hover:bg-orange-100 disabled:opacity-30"
                          >
                            <Minus size={16} />
                          </button>

                          <span className="min-w-4 text-center text-sm font-semibold text-orange-800">
                            {cart[
                              item.menu_item_id
                            ] || 0}
                          </span>

                          <button
                            type="button"
                            aria-label={`Add one ${item.name}`}
                            disabled={
                              controlsDisabled ||
                              (cart[
                                item.menu_item_id
                              ] || 0) >= 20
                            }
                            onClick={() =>
                              updateQuantity(
                                item.menu_item_id,
                                1
                              )
                            }
                            className="rounded-md p-1 text-orange-700 hover:bg-orange-100 disabled:opacity-30"
                          >
                            <Plus size={16} />
                          </button>
                        </div>
                      </div>

                      {/* SyncCollective tiers */}

                      {item.collective_tiers
                        .length > 0 && (
                        <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3">
                          <p className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                            <Percent size={15} />

                            SyncCollective Offers
                          </p>

                          <div className="mt-2 flex flex-wrap gap-2">
                            {item.collective_tiers.map(
                              (tier, index) => (
                                <span
                                  key={index}
                                  className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200"
                                >
                                  {
                                    tier.minimum_quantity
                                  }
                                  + collective units
                                  {" → "}
                                  {
                                    tier.discount_percentage
                                  }
                                  % off
                                </span>
                              )
                            )}
                          </div>

                          <p className="mt-2 text-xs leading-5 text-emerald-700">
                            Discounts depend on
                            combined item quantities
                            after the circle reaches
                            its pooling threshold.
                          </p>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Cart summary */}

          <aside className="space-y-5 xl:sticky xl:top-6">
            <div className={panel}>
              <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <ShoppingCart
                  size={20}
                  className="text-orange-500"
                />

                Your Order
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Demo Student #{studentId}
              </p>

              {totalQuantity === 0 ? (
                <p className="mt-6 rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
                  Your cart is empty.
                </p>
              ) : (
                <div className="mt-5 space-y-3">
                  {menu
                    .filter(
                      (item) =>
                        (cart[
                          item.menu_item_id
                        ] || 0) > 0
                    )
                    .map((item) => (
                      <div
                        key={item.menu_item_id}
                        className="flex justify-between gap-3 text-sm"
                      >
                        <span className="text-slate-600">
                          {item.name}
                          {" × "}
                          {
                            cart[
                              item.menu_item_id
                            ]
                          }
                        </span>

                        <span className="font-medium text-slate-900">
                          {money(
                            item.price *
                              cart[
                                item.menu_item_id
                              ]
                          )}
                        </span>
                      </div>
                    ))}
                </div>
              )}

              {selectedSlot && (
                <div className="mt-5 rounded-xl bg-orange-50 p-3 text-xs text-orange-800">
                  <p className="font-semibold">
                    Selected Delivery Window
                  </p>

                  <p className="mt-2">
                    {formatDate(deliveryDate)}
                  </p>

                  <p className="mt-1">
                    {formatTime(
                      selectedSlot.start_time
                    )}
                    {" – "}
                    {formatTime(
                      selectedSlot.end_time
                    )}
                  </p>

                  <p className="mt-1">
                    {selectedSlot.delivery_point}
                  </p>
                </div>
              )}

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                <PriceRow
                  label="Food subtotal"
                  amount={subtotal}
                />

                <PriceRow
                  label="Individual delivery fee"
                  amount={
                    restaurant?.base_delivery_fee ||
                    0
                  }
                />

                <div className="flex justify-between gap-3 border-t border-slate-100 pt-3 font-bold text-slate-900">
                  <span>
                    Individual Estimate
                  </span>

                  <span>
                    {money(
                      individualEstimate
                    )}
                  </span>
                </div>
              </div>

              {restaurant &&
                totalQuantity > 0 &&
                subtotal <
                  restaurant.minimum_order && (
                  <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                    Add{" "}
                    {money(
                      restaurant.minimum_order -
                        subtotal
                    )}{" "}
                    more to meet the restaurant
                    minimum order.
                  </p>
                )}

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  disabled={!canOrder}
                  onClick={() =>
                    submitOrder("pooled")
                  }
                  className={`${primaryButton} w-full`}
                >
                  <Users size={18} />

                  {busy
                    ? "Processing..."
                    : "Order with SyncCircles"}

                  <ArrowRight size={16} />
                </button>

                <button
                  type="button"
                  disabled={!canOrder}
                  onClick={() =>
                    submitOrder("individual")
                  }
                  className={`${secondaryButton} w-full`}
                >
                  <Truck size={17} />

                  Order Individually
                </button>
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-400">
                Pooled prices are calculated
                by the backend and remain
                provisional until finalization.
                Payments are simulated.
              </p>
            </div>

            {/* Business logic explanation */}

            <div className="rounded-2xl border border-orange-100 bg-orange-50 p-5">
              <h3 className="flex items-center gap-2 font-bold text-orange-900">
                <Sparkles size={18} />

                How SyncCircles Works
              </h3>

              <div className="mt-4 space-y-4 text-sm text-slate-600">
                <div className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-orange-100 font-bold text-orange-700">
                    1
                  </span>

                  <p>
                    Select your food and a
                    timetable-compatible
                    delivery window.
                  </p>
                </div>

                <div className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-orange-100 font-bold text-orange-700">
                    2
                  </span>

                  <p>
                    CampusSync automatically
                    matches compatible
                    independent orders.
                  </p>
                </div>

                <div className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-orange-100 font-bold text-orange-700">
                    3
                  </span>

                  <p>
                    Once the threshold is
                    reached, delivery charges
                    are shared and eligible
                    collective discounts apply.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Pooled order receipt */}

      {pooledReceipt && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
              <CheckCircle2 size={25} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Pooled Order #
                {pooledReceipt.order_id}
              </h2>

              <p className="mt-1 text-sm text-emerald-700">
                {pooledReceipt.message}
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <CircleCard
              circle={pooledReceipt.circle}
              busy={busy || refreshing}
              onFinalize={handleFinalize}
            />

            <div className="rounded-xl bg-slate-50 p-5">
              <h3 className="font-semibold text-slate-900">
                Your Order Breakdown
              </h3>

              <div className="mt-4 space-y-3">
                <PriceRow
                  label="Food subtotal"
                  amount={
                    pooledReceipt.your_order
                      .subtotal
                  }
                />

                <PriceRow
                  label="Delivery fee"
                  amount={
                    pooledReceipt.your_order
                      .delivery_fee
                  }
                />

                <PriceRow
                  label="Collective discount"
                  amount={
                    pooledReceipt.your_order
                      .food_discount
                  }
                  highlight
                />

                <PriceRow
                  label="Total savings"
                  amount={
                    pooledReceipt.your_order
                      .savings
                  }
                  highlight
                />

                <div className="flex justify-between gap-3 border-t border-slate-200 pt-4 font-bold text-slate-900">
                  <span>
                    {pooledReceipt.circle
                      .pricing_status === "final"
                      ? "Final Amount"
                      : "Provisional Amount"}
                  </span>

                  <span>
                    {money(
                      pooledReceipt.your_order
                        .total_amount
                    )}
                  </span>
                </div>
              </div>

              <p className="mt-4 text-xs leading-5 text-slate-500">
                {pooledReceipt.circle
                  .pricing_status === "final"
                  ? "Order confirmed. Final pricing has been locked."
                  : "This is the pricing snapshot returned when the order was placed. Later circle members may change the final amount."}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Individual order receipt */}

      {individualReceipt && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2
              size={28}
              className="text-emerald-600"
            />

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Individual Order #
                {individualReceipt.order_id}
              </h2>

              <p className="mt-1 text-sm text-emerald-700">
                Order confirmed
              </p>
            </div>
          </div>

          <div className="mt-5 max-w-lg space-y-3">
            <PriceRow
              label="Food subtotal"
              amount={
                individualReceipt.subtotal
              }
            />

            <PriceRow
              label="Delivery fee"
              amount={
                individualReceipt.delivery_fee
              }
            />

            <div className="flex justify-between border-t border-slate-200 pt-4 font-bold text-slate-900">
              <span>Final Amount</span>

              <span>
                {money(
                  individualReceipt.total_amount
                )}
              </span>
            </div>

            <p className="text-xs text-slate-500">
              Payment status:{" "}
              {individualReceipt.payment_status}
            </p>

            {individualReceipt
              .credit_redemption_available && (
              <p className="rounded-lg bg-orange-50 p-3 text-xs text-orange-800">
                This order is eligible for
                SyncCredits redemption.
                Save the order ID for the
                wallet module.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Finalized circle receipt */}

      {finalizedCircle && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <ShieldCheck
              size={26}
              className="text-emerald-600"
            />

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Circle #
                {finalizedCircle.circle_id}
                {" Finalized"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                All eligible orders confirmed.
                Final pricing locked.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-xs text-emerald-700">
                Final Circle Savings
              </p>

              <p className="mt-2 text-2xl font-bold text-emerald-700">
                {money(
                  finalizedCircle.total_circle_savings
                )}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">
                Confirmed Members
              </p>

              <p className="mt-2 text-2xl font-bold text-slate-900">
                {finalizedCircle.member_count}
              </p>
            </div>
          </div>

          {finalizedCircle.orders &&
            finalizedCircle.orders.length >
              0 && (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="p-3">
                        Order
                      </th>

                      <th className="p-3">
                        Student
                      </th>

                      <th className="p-3">
                        Delivery
                      </th>

                      <th className="p-3">
                        Discount
                      </th>

                      <th className="p-3">
                        Savings
                      </th>

                      <th className="p-3">
                        Final Total
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {finalizedCircle.orders.map(
                      (order: CircleOrder) => (
                        <tr
                          key={order.order_id}
                          className="border-b border-slate-100"
                        >
                          <td className="p-3">
                            #{order.order_id}
                          </td>

                          <td className="p-3">
                            #{order.student_id}
                          </td>

                          <td className="p-3">
                            {money(
                              order.delivery_fee
                            )}
                          </td>

                          <td className="p-3 text-emerald-700">
                            {money(
                              order.food_discount
                            )}
                          </td>

                          <td className="p-3 font-semibold text-emerald-700">
                            {money(
                              order.savings
                            )}
                          </td>

                          <td className="p-3 font-semibold text-slate-900">
                            {money(
                              order.total_amount
                            )}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}
        </section>
      )}

      <footer className="text-center text-xs leading-5 text-slate-400">
        CampusSync Prototype · SyncCircles +
        SyncCollective · Simulated Payments
      </footer>
    </div>
  );
}

export default SyncCircles;