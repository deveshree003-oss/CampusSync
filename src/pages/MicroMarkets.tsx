import { useEffect, useState } from "react";

import {
  BarChart3,
  IndianRupee,
  Users,
  Store,
  ShoppingBag,
  TrendingUp,
  Truck,
  Wallet,
  Clock,
  RefreshCw,
  Lightbulb,
} from "lucide-react";

import {
  getMarketAnalytics,
  type MarketAnalytics,
} from "../services/marketApi";

const money = (value: number) =>
  value.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

function MicroMarkets() {
  const [days, setDays] = useState(30);

  const [data, setData] =
    useState<MarketAnalytics | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");
    setData(null);

    getMarketAnalytics(1, days)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load market analytics"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [days, refresh]);

  const market = data?.market_overview;
  const pooling = data?.pooling_analytics;
  const subscriptions = data?.subscription_analytics;
  const demand = data?.demand_analytics;

  const maxDemand = Math.max(
    1,
    ...(demand?.daily_demand.map(
      (item) => item.orders
    ) ?? [])
  );

  const stats = data && market && pooling && subscriptions
    ? [
        {
          label: "Total Order Value",
          value: money(market.total_order_value),
          icon: IndianRupee,
          color: "bg-orange-100 text-orange-600",
        },
        {
          label: "Student Savings",
          value: money(market.total_student_savings),
          icon: TrendingUp,
          color: "bg-green-100 text-green-600",
        },
        {
          label: "Total Orders",
          value: market.total_orders,
          icon: ShoppingBag,
          color: "bg-blue-100 text-blue-600",
        },
        {
          label: "Restaurant Partners",
          value: market.restaurant_partners,
          icon: Store,
          color: "bg-purple-100 text-purple-600",
        },
        {
          label: "Active Ordering Students",
          value: market.active_ordering_students,
          icon: Users,
          color: "bg-blue-100 text-blue-600",
        },
        {
          label: "Average Order Value",
          value: money(market.average_order_value),
          icon: Wallet,
          color: "bg-orange-100 text-orange-600",
        },
        {
          label: "Pooling Adoption",
          value: `${pooling.pooling_adoption_percentage}%`,
          icon: Users,
          color: "bg-purple-100 text-purple-600",
        },
        {
          label: "Estimated Deliveries Avoided",
          value: pooling.estimated_deliveries_avoided,
          icon: Truck,
          color: "bg-green-100 text-green-600",
        },
      ]
    : [];

  return (
    <div className="space-y-6">

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-orange-600">
            Campus Business Intelligence
          </p>

          <h1 className="text-3xl font-bold text-slate-900 mt-1">
            MicroMarkets
          </h1>

          <p className="text-slate-500 mt-2">
            Understand campus demand, restaurant performance,
            pooling efficiency and subscription adoption.
          </p>
        </div>

        <div className="flex gap-2">
          <select
            value={days}
            onChange={(e) =>
              setDays(Number(e.target.value))
            }
            className="border border-slate-200 rounded-xl bg-white px-4 py-3"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>

          <button
            onClick={() => setRefresh((v) => v + 1)}
            disabled={loading}
            className="p-3 bg-orange-500 text-white rounded-xl disabled:opacity-50"
            aria-label="Refresh analytics"
          >
            <RefreshCw
              size={20}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </header>

      <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
        Prototype analytics calculated from the CampusSync
        demo database. Transactions and operational impact
        are simulated, not actual Swiggy performance.
      </div>

      {loading && (
        <div className="bg-white border rounded-2xl p-10 text-center text-slate-500">
          Loading campus analytics...
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700">
          {error}
        </div>
      )}

      {data && market && pooling && subscriptions && demand && (
        <>
          <p className="text-sm text-slate-500">
            Reporting period: {data.analysis_period.start_date}
            {" to "}
            {data.analysis_period.end_date}
          </p>

          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {stats.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.label}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
                >
                  <div className={`inline-flex p-3 rounded-xl ${item.color}`}>
                    <Icon size={22} />
                  </div>

                  <p className="text-2xl font-bold text-slate-900 mt-4">
                    {item.value}
                  </p>

                  <p className="text-sm text-slate-500 mt-1">
                    {item.label}
                  </p>
                </div>
              );
            })}
          </section>

          <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">

            <div className="bg-white border rounded-2xl p-6">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 size={20} className="text-orange-500" />
                Daily Order Demand
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Confirmed and fulfilled orders by creation date.
              </p>

              <div className="space-y-4 mt-6">
                {demand.daily_demand.length === 0 && (
                  <p className="text-slate-400 text-sm">
                    No order data for this period.
                  </p>
                )}

                {demand.daily_demand.map((item) => (
                  <div key={item.date}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-600">
                        {item.date}
                      </span>

                      <span className="font-semibold">
                        {item.orders} orders
                      </span>
                    </div>

                    <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full"
                        style={{
                          width: `${item.orders / maxDemand * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border rounded-2xl p-6">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Store size={20} className="text-orange-500" />
                Restaurant Market Share
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Share of campus orders by restaurant.
              </p>

              <div className="space-y-5 mt-6">
                {data.restaurant_performance.map((restaurant) => (
                  <div key={restaurant.restaurant_id}>
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="font-medium">
                        {restaurant.restaurant_name}
                      </span>

                      <span className="font-bold text-orange-600">
                        {restaurant.order_market_share}%
                      </span>
                    </div>

                    <div className="h-3 bg-slate-100 rounded-full mt-2 overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full"
                        style={{
                          width: `${restaurant.order_market_share}%`,
                        }}
                      />
                    </div>

                    <div className="flex justify-between text-xs text-slate-500 mt-2">
                      <span>{restaurant.total_orders} orders</span>

                      <span>
                        {money(restaurant.food_order_value)}
                        {" food value"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </section>

          <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">

            <div className="bg-white border rounded-2xl p-6">
              <Users className="text-orange-500" />

              <h2 className="font-bold text-lg mt-3">
                Pooling Impact
              </h2>

              <div className="space-y-3 mt-5 text-sm">
                <div className="flex justify-between">
                  <span>Successful circles</span>
                  <strong>{pooling.successful_circles}</strong>
                </div>

                <div className="flex justify-between">
                  <span>Pooled orders</span>
                  <strong>{pooling.pooled_orders}</strong>
                </div>

                <div className="flex justify-between">
                  <span>Estimated delivery reduction</span>
                  <strong>
                    {pooling.estimated_delivery_reduction_percentage}%
                  </strong>
                </div>
              </div>

              <p className="text-xs text-slate-500 mt-4">
                Estimated using one consolidated delivery
                per successful circle.
              </p>
            </div>

            <div className="bg-white border rounded-2xl p-6">
              <Wallet className="text-orange-500" />

              <h2 className="font-bold text-lg mt-3">
                Subscription Adoption
              </h2>

              <p className="text-3xl font-bold text-orange-600 mt-4">
                {subscriptions.subscription_penetration_percentage}%
              </p>

              <div className="space-y-3 mt-5 text-sm">
                <div className="flex justify-between">
                  <span>Active subscriptions</span>
                  <strong>{subscriptions.active_subscriptions}</strong>
                </div>

                <div className="flex justify-between">
                  <span>Unique subscribers</span>
                  <strong>{subscriptions.unique_subscribers}</strong>
                </div>

                <div className="flex justify-between">
                  <span>Registered students</span>
                  <strong>{market.registered_students}</strong>
                </div>
              </div>

              <p className="text-xs text-slate-500 mt-4">
                Current active subscription snapshot.
              </p>
            </div>

            <div className="bg-white border rounded-2xl p-6">
              <Clock className="text-orange-500" />

              <h2 className="font-bold text-lg mt-3">
                Peak Delivery Demand
              </h2>

              <p className="text-3xl font-bold text-orange-600 mt-4">
                {demand.peak_delivery_hour ?? "No data"}
              </p>

              <div className="space-y-2 mt-5">
                {demand.hourly_demand.map((item) => (
                  <div
                    key={item.hour}
                    className="flex justify-between text-sm"
                  >
                    <span>{item.hour}</span>
                    <strong>{item.orders} orders</strong>
                  </div>
                ))}
              </div>

              <p className="text-xs text-slate-500 mt-4">
                Based on orders linked to delivery windows.
              </p>
            </div>

          </section>

          <section className="bg-orange-500 text-white rounded-2xl p-6">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Lightbulb size={24} />
              Business Recommendations
            </h2>

            <p className="text-orange-100 text-sm mt-2">
              Rule-based operational insights generated
              from campus demand and adoption.
            </p>

            <div className="space-y-3 mt-5">
              {data.business_recommendations.length === 0 && (
                <p>No additional recommendations at present.</p>
              )}

              {data.business_recommendations.map((item, index) => (
                <div
                  key={index}
                  className="bg-white/15 rounded-xl p-4 text-sm"
                >
                  {index + 1}. {item}
                </div>
              ))}
            </div>
          </section>

          <p className="text-xs text-slate-400">
            Source: {data.data_source}. Order value is not
            platform revenue or profit. Delivery reductions
            are estimates, not measured rider trips.
          </p>
        </>
      )}
    </div>
  );
}

export default MicroMarkets;