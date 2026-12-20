import { useEffect, useState } from "react";

import {
  TrendingUp,
  BrainCircuit,
  Users,
  Clock,
  MapPin,
  CalendarDays,
  RefreshCw,
  IndianRupee,
  Database,
  AlertCircle,
  Sparkles,
  BarChart3,
  Loader2,
  Info,
  ArrowRight,
} from "lucide-react";

import { Link } from "react-router-dom";

import {
  getDemandForecast,
  type DemandPrediction,
  type ForecastResponse,
} from "../services/intelligenceApi";

const CAMPUS_ID = 1;

function todayIST() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatTime(value: string) {
  return value.slice(0, 5);
}

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function demandStyle(level: string) {
  if (level === "high") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (level === "moderate") {
    return "bg-orange-50 text-orange-700";
  }

  return "bg-slate-100 text-slate-600";
}

function coverageStyle(coverage: string) {
  if (coverage === "good") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (coverage === "limited") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-slate-100 text-slate-500";
}

function PredictionCard({
  prediction,
}: {
  prediction: DemandPrediction;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">
            {prediction.restaurant_name}
          </h3>

          <div className="flex items-center gap-2 text-sm text-slate-500 mt-2">
            <Clock size={15} />
            {formatTime(prediction.start_time)}
            {" - "}
            {formatTime(prediction.end_time)}
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-500 mt-1">
            <MapPin size={15} />
            {prediction.delivery_point}
          </div>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${demandStyle(
            prediction.demand_level
          )}`}
        >
          {prediction.demand_level} demand
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-50 rounded-xl p-3">
          <p className="text-xs text-slate-500">
            Current orders
          </p>

          <p className="text-2xl font-bold text-slate-900 mt-1">
            {prediction.current_orders}
          </p>
        </div>

        <div className="bg-orange-50 rounded-xl p-3">
          <p className="text-xs text-orange-700">
            Predicted orders
          </p>

          <p className="text-2xl font-bold text-orange-600 mt-1">
            {prediction.predicted_orders}
          </p>
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-2">
          <p className="text-sm font-medium text-slate-700">
            Pooling potential
          </p>

          <span className="font-bold text-orange-600">
            {prediction.pooling_potential_score}/100
          </span>
        </div>

        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-orange-500 rounded-full transition-all"
            style={{
              width: `${Math.min(
                100,
                Math.max(
                  0,
                  prediction.pooling_potential_score
                )
              )}%`,
            }}
          />
        </div>

        <p className="text-xs text-slate-400 mt-2">
          Heuristic score, not a probability.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs text-slate-500">
            Estimated circles
          </p>

          <p className="font-bold text-slate-800 mt-1">
            {prediction.estimated_circles}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            Potential delivery savings
          </p>

          <p className="font-bold text-emerald-600 mt-1">
            {money(
              prediction.estimated_delivery_savings
            )}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            Historical average
          </p>

          <p className="font-semibold text-slate-800 mt-1">
            {prediction.historical_average}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            Remaining slot capacity
          </p>

          <p className="font-semibold text-slate-800 mt-1">
            {prediction.remaining_capacity}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <span className="text-xs text-slate-500">
          {prediction.historical_samples} historical samples
        </span>

        <span
          className={`text-xs px-2 py-1 rounded-lg capitalize ${coverageStyle(
            prediction.data_coverage
          )}`}
        >
          {prediction.data_coverage} coverage
        </span>
      </div>
    </div>
  );
}

export default function SyncPredict() {
  const [forecastDate, setForecastDate] =
    useState(todayIST);

  const [forecast, setForecast] =
    useState<ForecastResponse | null>(null);

  const [restaurantFilter, setRestaurantFilter] =
    useState("all");

  const [opportunitiesOnly, setOpportunitiesOnly] =
    useState(false);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadForecast() {
      setLoading(true);
      setError(null);
      setForecast(null);

      try {
        const result = await getDemandForecast(
          CAMPUS_ID,
          forecastDate
        );

        if (!cancelled) {
          setForecast(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load demand forecast."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadForecast();

    return () => {
      cancelled = true;
    };
  }, [forecastDate, refreshKey]);

  const predictions = forecast?.predictions ?? [];

  const restaurants = Array.from(
    new Map(
      predictions.map((item) => [
        item.restaurant_id,
        item.restaurant_name,
      ])
    ).entries()
  );

  const filteredPredictions = predictions.filter(
    (item) => {
      const restaurantMatches =
        restaurantFilter === "all" ||
        String(item.restaurant_id) ===
          restaurantFilter;

      const opportunityMatches =
        !opportunitiesOnly ||
        item.predicted_orders >= 3;

      return (
        restaurantMatches &&
        opportunityMatches
      );
    }
  );

  const totalCurrentOrders = predictions.reduce(
    (sum, item) => sum + item.current_orders,
    0
  );

  const poolingOpportunities = predictions.filter(
    (item) => item.predicted_orders >= 3
  ).length;

  const best =
    forecast?.best_pooling_opportunity;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-orange-600 text-sm font-semibold mb-2">
            <BrainCircuit size={18} />
            Campus Intelligence Engine
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            SyncPredict
          </h1>

          <p className="text-slate-500 mt-2">
            Anticipate campus food demand and discover
            smarter pooling opportunities.
          </p>
        </div>

        <button
          onClick={() =>
            setRefreshKey((value) => value + 1)
          }
          disabled={loading}
          className="flex items-center gap-2 border border-slate-200 bg-white rounded-xl px-4 py-3 text-sm font-medium disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={
              loading ? "animate-spin" : ""
            }
          />

          Refresh forecast
        </button>
      </div>

      {/* Forecast date */}

      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-end gap-5">
          <div>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
              <CalendarDays size={16} />
              Forecast date
            </label>

            <input
              type="date"
              min={todayIST()}
              value={forecastDate}
              onChange={(event) => {
                if (event.target.value) {
                  setForecastDate(
                    event.target.value
                  );

                  setRestaurantFilter("all");
                }
              }}
              className="border border-slate-200 rounded-xl px-4 py-3 text-sm"
            />
          </div>

          <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3">
            <Database
              size={20}
              className="text-slate-500"
            />

            <div>
              <p className="text-xs text-slate-500">
                Historical window
              </p>

              <p className="font-semibold text-slate-800">
                {forecast?.historical_window_days ??
                  28}{" "}
                days
              </p>
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Demo campus #{CAMPUS_ID}
          </div>
        </div>
      </div>

      {error && (
        <div className="flex gap-3 bg-red-50 text-red-700 border border-red-100 rounded-xl p-4">
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          <p className="text-sm">{error}</p>
        </div>
      )}

      {loading && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Loader2 className="animate-spin mx-auto text-orange-500 mb-3" />

          <p className="text-slate-600">
            Analysing campus demand...
          </p>
        </div>
      )}

      {!loading && forecast && (
        <>
          {/* Statistics */}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                label: "Current orders",
                value: totalCurrentOrders,
                icon: Users,
              },
              {
                label: "Forecast combinations",
                value: forecast.total_predictions,
                icon: BarChart3,
              },
              {
                label: "Pooling opportunities",
                value: poolingOpportunities,
                icon: TrendingUp,
              },
              {
                label: "Best opportunity savings",
                value: money(
                  best?.estimated_delivery_savings ??
                    0
                ),
                icon: IndianRupee,
              },
            ].map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="bg-white border border-slate-200 rounded-2xl p-5"
                >
                  <Icon
                    size={22}
                    className="text-orange-500 mb-3"
                  />

                  <p className="text-sm text-slate-500">
                    {stat.label}
                  </p>

                  <p className="text-2xl font-bold text-slate-900 mt-2">
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Best pooling opportunity */}

          {best && (
            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white">
              <div className="flex items-center gap-2 text-orange-100 text-sm font-medium">
                <Sparkles size={18} />
                Top predicted pooling opportunity
              </div>

              <h2 className="text-2xl font-bold mt-3">
                {best.restaurant_name}
              </h2>

              <p className="text-orange-100 mt-2">
                {formatTime(best.start_time)}
                {" - "}
                {formatTime(best.end_time)}
                {" · "}
                {best.delivery_point}
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div>
                  <p className="text-sm text-orange-100">
                    Predicted orders
                  </p>

                  <p className="text-2xl font-bold">
                    {best.predicted_orders}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-orange-100">
                    Pooling score
                  </p>

                  <p className="text-2xl font-bold">
                    {best.pooling_potential_score}/100
                  </p>
                </div>

                <div>
                  <p className="text-sm text-orange-100">
                    Estimated circles
                  </p>

                  <p className="text-2xl font-bold">
                    {best.estimated_circles}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-orange-100">
                    Potential savings
                  </p>

                  <p className="text-2xl font-bold">
                    {money(
                      best.estimated_delivery_savings
                    )}
                  </p>
                </div>
              </div>

              <Link
                to="/synccircles"
                className="inline-flex items-center gap-2 bg-white text-orange-600 rounded-xl px-4 py-3 font-semibold text-sm mt-6"
              >
                Explore SyncCircles
                <ArrowRight size={16} />
              </Link>

              <p className="text-xs text-orange-100 mt-3">
                Forecast only. Actual circle availability
                and savings must be verified before ordering.
              </p>
            </div>
          )}

          {/* Filters */}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Demand forecast
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Showing {filteredPredictions.length} of{" "}
                {predictions.length} combinations
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={restaurantFilter}
                onChange={(event) =>
                  setRestaurantFilter(
                    event.target.value
                  )
                }
                className="bg-white border border-slate-200 rounded-xl px-3 py-3 text-sm"
              >
                <option value="all">
                  All restaurants
                </option>

                {restaurants.map(([id, name]) => (
                  <option
                    key={id}
                    value={String(id)}
                  >
                    {name}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={opportunitiesOnly}
                  onChange={(event) =>
                    setOpportunitiesOnly(
                      event.target.checked
                    )
                  }
                  className="accent-orange-500"
                />

                Pooling opportunities only
              </label>
            </div>
          </div>

          {filteredPredictions.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <BarChart3
                size={36}
                className="mx-auto text-slate-300 mb-3"
              />

              <h3 className="font-semibold text-slate-800">
                No matching forecasts
              </h3>

              <p className="text-sm text-slate-500 mt-2">
                Try another date or change the filters.
                Forecasts require available delivery slots.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredPredictions.map(
                (prediction) => (
                  <PredictionCard
                    key={`${prediction.restaurant_id}-${prediction.delivery_slot_id}`}
                    prediction={prediction}
                  />
                )
              )}
            </div>
          )}

          {/* Methodology */}

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <BrainCircuit
                className="text-orange-500"
                size={22}
              />

              <h2 className="font-bold text-slate-900">
                How SyncPredict works
              </h2>
            </div>

            <p className="text-sm text-slate-600">
              {forecast.forecasting_method}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-2xl font-bold text-orange-600">
                  60%
                </p>

                <p className="text-sm font-semibold mt-1">
                  Historical demand
                </p>

                <p className="text-xs text-slate-500 mt-2">
                  Matching weekday, delivery time and
                  delivery location.
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-2xl font-bold text-orange-600">
                  40%
                </p>

                <p className="text-sm font-semibold mt-1">
                  Current demand
                </p>

                <p className="text-xs text-slate-500 mt-2">
                  Existing orders for the selected
                  restaurant and delivery slot.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 bg-amber-50 rounded-xl p-4 mt-4">
              <Info
                size={18}
                className="text-amber-600 shrink-0"
              />

              <p className="text-xs text-amber-800 leading-relaxed">
                Forecasts never fall below existing
                order counts and are constrained by
                remaining slot capacity. Without matching
                history, the forecast uses current demand.
                Scores and savings are estimates, not
                guaranteed outcomes. Capacity is shared
                across restaurants.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}