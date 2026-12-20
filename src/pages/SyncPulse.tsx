import { useState } from "react";
import {
  CalendarDays,
  Clock3,
  MapPin,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  CalendarX,
  Users,
  Zap,
  Utensils,
  ArrowRight,
  ShieldCheck,
  Activity,
} from "lucide-react";

import { getRecommendations } from "../services/syncPulseApi";

import type {
  DeliveryRecommendation,
  SyncPulseResponse,
} from "../services/syncPulseApi";

const DEMO_STUDENT_ID = 6;

const restaurants = [
  {
    id: 1,
    name: "Campus Tiffin Co.",
  },
];

function getToday() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function formatTime(value: string) {
  const [hour, minute] = value.split(":").map(Number);

  const suffix = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;

  return `${formattedHour}:${String(minute).padStart(
    2,
    "0"
  )} ${suffix}`;
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );
}

function ScoreBar({
  label,
  value,
  maximum,
}: {
  label: string;
  value: number;
  maximum: number;
}) {
  const percentage = Math.min(
    100,
    Math.max(0, (value / maximum) * 100)
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-slate-600">
          {label}
        </span>

        <span className="font-semibold text-slate-800">
          {value.toFixed(1)} / {maximum}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-orange-500 transition-all duration-500"
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>
    </div>
  );
}

function RecommendationCard({
  slot,
}: {
  slot: DeliveryRecommendation;
}) {
  return (
    <article
      className={`rounded-2xl border bg-white p-5 shadow-sm sm:p-6 ${
        slot.recommended
          ? "border-orange-300 ring-1 ring-orange-100"
          : "border-slate-200"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {slot.recommended ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1.5 text-xs font-semibold text-orange-700">
            <Sparkles size={14} />
            Best Match
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 size={14} />
            Available Window
          </span>
        )}

        <span className="text-xs font-medium text-slate-400">
          Slot #{slot.slot_id}
        </span>
      </div>

      <h3 className="mt-5 text-xl font-bold text-slate-900 sm:text-2xl">
        {formatTime(slot.start_time)}
        {" – "}
        {formatTime(slot.end_time)}
      </h3>

      <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
        <MapPin size={16} className="text-orange-500" />
        {slot.delivery_point}
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-xl bg-orange-50 p-3">
          <Activity
            size={18}
            className="mb-2 text-orange-600"
          />

          <p className="text-xs text-slate-500">
            Suitability
          </p>

          <p className="mt-1 text-lg font-bold text-orange-700">
            {slot.score.toFixed(1)}
            <span className="text-xs font-medium">
              /100
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-sky-50 p-3">
          <Clock3
            size={18}
            className="mb-2 text-sky-600"
          />

          <p className="text-xs text-slate-500">
            Lead time
          </p>

          <p className="mt-1 text-lg font-bold text-sky-700">
            {slot.estimated_lead_time_minutes}
            <span className="text-xs font-medium">
              {" "}min
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-emerald-50 p-3">
          <Users
            size={18}
            className="mb-2 text-emerald-600"
          />

          <p className="text-xs text-slate-500">
            Capacity
          </p>

          <p className="mt-1 text-lg font-bold text-emerald-700">
            {slot.remaining_capacity}
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
        <h4 className="text-sm font-semibold text-slate-800">
          Suitability Breakdown
        </h4>

        <ScoreBar
          label="Preferred meal timing"
          value={slot.score_breakdown.timing}
          maximum={40}
        />

        <ScoreBar
          label="Academic schedule buffer"
          value={slot.score_breakdown.academic_buffer}
          maximum={25}
        />

        <ScoreBar
          label="Preferred delivery location"
          value={slot.score_breakdown.location}
          maximum={20}
        />

        <ScoreBar
          label="Available capacity"
          value={slot.score_breakdown.capacity}
          maximum={15}
        />
      </div>

      <div className="mt-5 flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-800">
        <ShieldCheck
          size={17}
          className="mt-0.5 shrink-0"
        />

        {slot.reason}
      </div>
    </article>
  );
}

function SyncPulse() {
  const [restaurantId, setRestaurantId] = useState(1);

  const [deliveryDate, setDeliveryDate] =
    useState(getToday);

  const [preferredTime, setPreferredTime] =
    useState("12:30");

  const [result, setResult] =
    useState<SyncPulseResponse | null>(null);

  const [isLoading, setIsLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const clearResults = () => {
    setResult(null);
    setError("");
  };

  const handleRecommendations = async () => {
    if (isLoading) return;

    setError("");
    setResult(null);

    if (!deliveryDate || !preferredTime) {
      setError(
        "Please select a delivery date and preferred time."
      );
      return;
    }

    if (deliveryDate < getToday()) {
      setError("Please select today or a future date.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await getRecommendations({
        student_id: DEMO_STUDENT_ID,
        restaurant_id: restaurantId,
        delivery_date: deliveryDate,
        preferred_time: preferredTime,
      });

      setResult(response);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to fetch delivery recommendations."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 pb-10">
      {/* Page header */}

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
            <Zap size={14} />
            Schedule-Aware Delivery
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            SyncPulse
          </h1>

          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Food that fits your timetable, not the other
            way around.
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Activity
            size={18}
            className="text-orange-500"
          />

          Intelligent delivery planning
        </div>
      </header>

      {/* Input panel */}

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-semibold text-slate-900">
            Plan Your Delivery
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Find delivery windows that work around your
            academic commitments.
          </p>

          <div className="mt-6 space-y-5">
            {/* Restaurant */}

            <div>
              <label
                htmlFor="restaurant"
                className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700"
              >
                <Utensils
                  size={16}
                  className="text-orange-500"
                />

                Select Restaurant
              </label>

              <select
                id="restaurant"
                value={restaurantId}
                disabled={isLoading}
                onChange={(event) => {
                  setRestaurantId(
                    Number(event.target.value)
                  );

                  clearResults();
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:opacity-60"
              >
                {restaurants.map((restaurant) => (
                  <option
                    key={restaurant.id}
                    value={restaurant.id}
                  >
                    {restaurant.name}
                  </option>
                ))}
              </select>

              <p className="mt-2 text-xs text-slate-400">
                Demo restaurant catalogue
              </p>
            </div>

            {/* Date and time */}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="delivery-date"
                  className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700"
                >
                  <CalendarDays
                    size={16}
                    className="text-orange-500"
                  />

                  Delivery Date
                </label>

                <input
                  id="delivery-date"
                  type="date"
                  min={getToday()}
                  value={deliveryDate}
                  disabled={isLoading}
                  onChange={(event) => {
                    setDeliveryDate(event.target.value);
                    clearResults();
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="preferred-time"
                  className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700"
                >
                  <Clock3
                    size={16}
                    className="text-orange-500"
                  />

                  Preferred Meal Time
                </label>

                <input
                  id="preferred-time"
                  type="time"
                  value={preferredTime}
                  disabled={isLoading}
                  onChange={(event) => {
                    setPreferredTime(event.target.value);
                    clearResults();
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:opacity-60"
                />
              </div>
            </div>

            <p className="text-xs text-slate-400">
              All delivery times are in IST.
            </p>

            {/* Recommendation button */}

            <button
              type="button"
              onClick={handleRecommendations}
              disabled={
                isLoading ||
                !deliveryDate ||
                !preferredTime
              }
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
            >
              {isLoading ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />

                  Analysing Your Schedule...
                </>
              ) : (
                <>
                  <Sparkles size={18} />

                  Find My Delivery Windows

                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </div>

          {/* Error state */}

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <AlertCircle
                size={18}
                className="mt-0.5 shrink-0"
              />

              <p>{error}</p>
            </div>
          )}
        </div>

        {/* Information panel */}

        <aside className="rounded-2xl border border-orange-100 bg-orange-50/70 p-5 sm:p-7">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-orange-700 ring-1 ring-orange-100">
            <Sparkles size={14} />
            Powered by CampusSync
          </span>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Your schedule comes first.
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            SyncPulse evaluates delivery windows using
            your saved timetable, exam schedule,
            restaurant preparation time and campus
            delivery capacity.
          </p>

          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-orange-100">
              <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                <CalendarDays size={18} />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Academic Awareness
                </p>

                <p className="text-xs text-slate-500">
                  Avoid saved lectures and exams
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-orange-100">
              <div className="rounded-lg bg-sky-100 p-2 text-sky-700">
                <Clock3 size={18} />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Smart Timing
                </p>

                <p className="text-xs text-slate-500">
                  Match your preferred meal time
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-orange-100">
              <div className="rounded-lg bg-orange-100 p-2 text-orange-700">
                <MapPin size={18} />
              </div>

              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Campus Delivery
                </p>

                <p className="text-xs text-slate-500">
                  Consider preferred pickup locations
                </p>
              </div>
            </div>
          </div>
        </aside>
      </section>

      {/* Initial empty state */}

      {!result && !isLoading && !error && (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
            <CalendarDays size={26} />
          </div>

          <h2 className="text-lg font-semibold text-slate-800">
            Find your perfect meal window
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Select a restaurant, delivery date and
            preferred meal time to discover available
            delivery windows.
          </p>
        </section>
      )}

      {/* Loading state */}

      {isLoading && (
        <section
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-orange-200 bg-orange-50 p-8 text-center"
        >
          <span className="mx-auto block size-8 animate-spin rounded-full border-4 border-orange-200 border-t-orange-500" />

          <h2 className="mt-4 font-semibold text-orange-900">
            Finding suitable delivery windows
          </h2>

          <p className="mt-2 text-sm text-orange-700">
            Checking academic commitments, restaurant
            availability and delivery capacity.
          </p>
        </section>
      )}

      {/* Backend results */}

      {result && !isLoading && (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Available Windows
                </p>

                <CheckCircle2
                  size={20}
                  className="text-emerald-600"
                />
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {result.total_available_slots}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Suitable delivery opportunities
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Best Suitability
                </p>

                <Activity
                  size={20}
                  className="text-orange-600"
                />
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {result.best_slot
                  ? result.best_slot.score.toFixed(1)
                  : "—"}

                {result.best_slot && (
                  <span className="text-sm font-medium text-slate-400">
                    /100
                  </span>
                )}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Highest ranked delivery window
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  Unavailable Windows
                </p>

                <CalendarX
                  size={20}
                  className="text-rose-500"
                />
              </div>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {result.rejected_slots.length}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Filtered by the recommendation engine
              </p>
            </div>
          </section>

          {/* Ranked recommendations */}

          <section className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Recommended Delivery Windows
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {result.restaurant_name}
                  {" · "}
                  {formatDate(result.delivery_date)}
                </p>
              </div>

              <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                <Activity size={14} />
                Backend Results
              </span>
            </div>

            {result.recommendations.length > 0 ? (
              <div className="grid gap-5 xl:grid-cols-2">
                {result.recommendations.map((slot) => (
                  <RecommendationCard
                    key={slot.slot_id}
                    slot={slot}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
                <div className="flex items-start gap-3">
                  <AlertCircle
                    size={22}
                    className="mt-0.5 shrink-0 text-amber-600"
                  />

                  <div>
                    <h3 className="font-semibold text-amber-900">
                      No suitable delivery windows
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-amber-800">
                      Try another delivery date or
                      restaurant. Available windows may
                      be limited by academic conflicts,
                      restaurant hours, preparation time
                      or campus capacity.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Rejected slots */}

          {result.rejected_slots.length > 0 && (
            <section className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Unavailable Delivery Windows
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Understand why certain delivery
                  windows were excluded.
                </p>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {result.rejected_slots.map(
                  (slot, index) => (
                    <div
                      key={slot.slot_id}
                      className={`flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between ${
                        index > 0
                          ? "border-t border-slate-100"
                          : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-rose-50 p-2.5 text-rose-600">
                          <CalendarX size={20} />
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {formatTime(slot.start_time)}
                            {" – "}
                            {formatTime(slot.end_time)}
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            {slot.reason}
                          </p>
                        </div>
                      </div>

                      <span className="w-fit rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700">
                        Unavailable
                      </span>
                    </div>
                  )
                )}
              </div>
            </section>
          )}

          {/* Algorithm explanation */}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-slate-900">
              How SyncPulse ranks delivery windows
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Each eligible delivery window receives a
              weighted suitability score out of 100.
              Windows that conflict with saved academic
              commitments or operational constraints
              are excluded before ranking.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  label: "Meal Timing",
                  score: 40,
                },
                {
                  label: "Academic Buffer",
                  score: 25,
                },
                {
                  label: "Delivery Location",
                  score: 20,
                },
                {
                  label: "Available Capacity",
                  score: 15,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-slate-50 p-4"
                >
                  <p className="text-2xl font-bold text-orange-600">
                    {item.score}%
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-600">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs leading-5 text-slate-400">
              Suitability is a weighted recommendation
              score, not a probability of successful
              delivery. Availability is subject to change
              until an order is confirmed.
            </p>
          </section>
        </>
      )}

      <footer className="text-center text-xs text-slate-400">
        CampusSync prototype · Demo student #{DEMO_STUDENT_ID}
      </footer>
    </div>
  );
}

export default SyncPulse;