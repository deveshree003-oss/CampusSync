import { useEffect, useState } from "react";

import {
  BookOpen,
  GraduationCap,
  CalendarDays,
  Clock,
  MapPin,
  RefreshCw,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Utensils,
  ArrowRight,
  Sparkles,
  CalendarClock,
  Info,
  CheckCircle2,
} from "lucide-react";

import { Link } from "react-router-dom";

import {
  getFocusPlan,
  type FocusResponse,
  type UpcomingExam,
  type FocusRecommendation,
} from "../services/intelligenceApi";

const DEMO_STUDENTS = [1, 2, 3, 4, 5, 6];

function formatDate(value: string) {
  return new Date(
    `${value}T12:00:00+05:30`
  ).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function formatTime(value: string) {
  return value.slice(0, 5);
}

function countdown(days: number) {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `${days} days`;
}

function ExamCard({
  exam,
}: {
  exam: UpcomingExam;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4">
      <div className="flex items-start gap-3">
        <div className="bg-orange-50 text-orange-600 rounded-xl p-3">
          <BookOpen size={20} />
        </div>

        <div>
          <h3 className="font-semibold text-slate-900">
            {exam.subject ??
              `Examination #${exam.exam_id}`}
          </h3>

          <p className="text-sm text-slate-500 mt-1">
            {formatDate(exam.exam_date)}
          </p>

          <p className="text-xs text-slate-500 mt-1">
            {formatTime(exam.start_time)}
            {" - "}
            {formatTime(exam.end_time)}
          </p>
        </div>
      </div>

      <span
        className={`text-xs font-semibold px-3 py-2 rounded-lg ${
          exam.days_remaining <= 2
            ? "bg-red-50 text-red-600"
            : exam.days_remaining <= 7
            ? "bg-orange-50 text-orange-600"
            : "bg-slate-100 text-slate-600"
        }`}
      >
        {countdown(exam.days_remaining)}
      </span>
    </div>
  );
}

function RecommendationCard({
  recommendation,
}: {
  recommendation: FocusRecommendation;
}) {
  const slot = recommendation.delivery_slot;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="bg-orange-50 text-orange-600 p-3 rounded-xl">
            <Utensils size={20} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              {recommendation.restaurant_name}
            </h3>

            <p className="text-xs text-slate-500 mt-1">
              {formatDate(
                recommendation.delivery_date
              )}
            </p>
          </div>
        </div>

        <div className="bg-emerald-50 text-emerald-700 px-3 py-2 rounded-xl text-center">
          <p className="text-xs">Match score</p>

          <p className="font-bold">
            {recommendation.score.toFixed(1)}
          </p>
        </div>
      </div>

      <div className="bg-slate-50 rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm text-slate-700">
          <Clock
            size={16}
            className="text-orange-500"
          />

          {formatTime(slot.start_time)}
          {" - "}
          {formatTime(slot.end_time)}
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-700">
          <MapPin
            size={16}
            className="text-orange-500"
          />

          {slot.delivery_point}
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-700">
          <CalendarClock
            size={16}
            className="text-orange-500"
          />

          Estimated lead time:{" "}
          {slot.estimated_lead_time_minutes} min
        </div>
      </div>

      <div className="flex justify-between text-sm">
        <span className="text-slate-500">
          Remaining capacity
        </span>

        <span className="font-semibold text-slate-800">
          {slot.remaining_capacity}
        </span>
      </div>

      {slot.reason && (
        <p className="text-xs text-slate-500 leading-relaxed">
          {slot.reason}
        </p>
      )}

      <Link
        to="/syncpulse"
        className="flex items-center justify-center gap-2 border border-orange-200 text-orange-600 rounded-xl py-3 text-sm font-semibold hover:bg-orange-50"
      >
        Review delivery options
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}

export default function SyncFocus() {
  const [studentId, setStudentId] =
    useState(6);

  const [focus, setFocus] =
    useState<FocusResponse | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadFocus() {
      setLoading(true);
      setError(null);
      setFocus(null);

      try {
        const result = await getFocusPlan(
          studentId
        );

        if (!cancelled) {
          setFocus(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load focus plan."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadFocus();

    return () => {
      cancelled = true;
    };
  }, [studentId, refreshKey]);

  const nextExam = focus?.next_exam;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-orange-600 text-sm font-semibold mb-2">
            <GraduationCap size={19} />
            Academic Intelligence
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            SyncFocus
          </h1>

          <p className="text-slate-500 mt-2">
            Focus on your exams while CampusSync
            helps plan your meals.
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

          Refresh plan
        </button>
      </div>

      {/* Student selector */}

      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-slate-800">
            Student profile
          </p>

          <p className="text-xs text-slate-500 mt-1">
            Demo student selection
          </p>
        </div>

        <select
          value={studentId}
          onChange={(event) =>
            setStudentId(
              Number(event.target.value)
            )
          }
          className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm"
        >
          {DEMO_STUDENTS.map((id) => (
            <option key={id} value={id}>
              Student #{id}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="flex items-start gap-3 bg-red-50 text-red-700 border border-red-100 rounded-xl p-4">
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          <p className="text-sm">{error}</p>
        </div>
      )}

      {loading && (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <Loader2 className="animate-spin mx-auto text-orange-500 mb-3" />

          <p className="text-slate-600">
            Analysing academic schedule...
          </p>
        </div>
      )}

      {!loading && focus && (
        <>
          {/* Focus mode */}

          <div
            className={`rounded-2xl p-7 ${
              focus.focus_mode
                ? "bg-gradient-to-br from-orange-500 to-orange-600 text-white"
                : "bg-white border border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {focus.focus_mode ? (
                    <Sparkles size={19} />
                  ) : (
                    <ShieldCheck
                      size={19}
                      className="text-emerald-600"
                    />
                  )}

                  Academic status
                </div>

                <h2 className="text-3xl font-bold mt-4">
                  Focus Mode{" "}
                  {focus.focus_mode
                    ? "Active"
                    : "Inactive"}
                </h2>

                <p
                  className={`text-sm mt-3 ${
                    focus.focus_mode
                      ? "text-orange-100"
                      : "text-slate-500"
                  }`}
                >
                  {focus.message}
                </p>

                <p
                  className={`text-xs mt-2 ${
                    focus.focus_mode
                      ? "text-orange-100"
                      : "text-slate-400"
                  }`}
                >
                  Automatically activates when an exam
                  is scheduled within seven days.
                </p>
              </div>

              {nextExam && (
                <div
                  className={`rounded-2xl p-5 min-w-36 text-center ${
                    focus.focus_mode
                      ? "bg-white/15"
                      : "bg-orange-50"
                  }`}
                >
                  <p className="text-sm">
                    Next exam
                  </p>

                  <p
                    className={`text-3xl font-bold mt-2 ${
                      focus.focus_mode
                        ? "text-white"
                        : "text-orange-600"
                    }`}
                  >
                    {countdown(
                      nextExam.days_remaining
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Next exam */}

          {nextExam && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <CalendarDays
                  size={20}
                  className="text-orange-500"
                />

                <h2 className="text-lg font-bold text-slate-900">
                  Next examination
                </h2>
              </div>

              <h3 className="text-2xl font-bold text-slate-800">
                {nextExam.subject ??
                  `Examination #${nextExam.exam_id}`}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-xs text-slate-500">
                    Examination date
                  </p>

                  <p className="font-semibold mt-1">
                    {formatDate(
                      nextExam.exam_date
                    )}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-xs text-slate-500">
                    Examination time
                  </p>

                  <p className="font-semibold mt-1">
                    {formatTime(
                      nextExam.start_time
                    )}
                    {" - "}
                    {formatTime(
                      nextExam.end_time
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Meal recommendations */}

          {focus.focus_mode && (
            <section className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Exam-day meal planning
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Ranked delivery options generated
                  by SyncPulse for your next exam date.
                </p>
              </div>

              {focus.meal_recommendations
                .length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
                  <Utensils
                    size={32}
                    className="mx-auto text-slate-300 mb-3"
                  />

                  <h3 className="font-semibold text-slate-800">
                    No compatible delivery options
                  </h3>

                  <p className="text-sm text-slate-500 mt-2">
                    Available slots may conflict with
                    your schedule or have insufficient
                    capacity.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                  {focus.meal_recommendations.map(
                    (recommendation) => (
                      <RecommendationCard
                        key={`${recommendation.restaurant_id}-${recommendation.delivery_slot.slot_id}`}
                        recommendation={
                          recommendation
                        }
                      />
                    )
                  )}
                </div>
              )}

              <div className="flex items-start gap-3 bg-amber-50 rounded-xl p-4">
                <Info
                  size={18}
                  className="text-amber-600 shrink-0"
                />

                <p className="text-xs text-amber-800 leading-relaxed">
                  Recommendations are not reservations.
                  Verify the delivery window against
                  your examination timing before ordering.
                </p>
              </div>
            </section>
          )}

          {/* Upcoming examinations */}

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Upcoming examinations
              </h2>

              <span className="text-xs text-slate-500">
                Next 14 days
              </span>
            </div>

            {focus.upcoming_exams.length > 0 ? (
              focus.upcoming_exams.map((exam) => (
                <ExamCard
                  key={exam.exam_id}
                  exam={exam}
                />
              ))
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
                <CalendarDays
                  size={32}
                  className="mx-auto text-slate-300 mb-3"
                />

                <p className="font-semibold text-slate-800">
                  No upcoming exams recorded
                </p>

                <p className="text-sm text-slate-500 mt-2">
                  No examinations were found in this
                  student's database schedule for the
                  next 14 days.
                </p>
              </div>
            )}
          </section>

          {/* Suggestions */}

          {!!focus.suggestions?.length && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-4">
                Smart preparation suggestions
              </h2>

              <div className="space-y-3">
                {focus.suggestions.map(
                  (suggestion, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 bg-slate-50 rounded-xl p-4"
                    >
                      <CheckCircle2
                        size={19}
                        className="text-emerald-600 shrink-0"
                      />

                      <p className="text-sm text-slate-700">
                        {suggestion}
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {/* Connected modules */}

          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              Your academic ecosystem
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  name: "SyncScan",
                  description:
                    "Review and update your timetable.",
                  path: "/syncscan",
                },
                {
                  name: "SyncPulse",
                  description:
                    "Find schedule-compatible deliveries.",
                  path: "/syncpulse",
                },
                {
                  name: "SyncCircles",
                  description:
                    "Explore shared delivery savings.",
                  path: "/synccircles",
                },
              ].map((item) => (
                <Link
                  key={item.name}
                  to={item.path}
                  className="border border-slate-200 rounded-xl p-4 hover:border-orange-300 transition"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-800">
                      {item.name}
                    </p>

                    <ArrowRight
                      size={16}
                      className="text-orange-500"
                    />
                  </div>

                  <p className="text-xs text-slate-500 mt-2">
                    {item.description}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}