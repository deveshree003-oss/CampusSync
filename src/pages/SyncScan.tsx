import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Upload,
  Sparkles,
  ScanLine,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
  Clock3,
  BookOpen,
  FileText,
  Loader2,
} from "lucide-react";

import {
  extractTimetable,
  saveNormalizedTimetable,
  type ExtractionResponse,
} from "../services/timetableApi";


const STUDENT_ID = 6;

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const FREE_TYPES = new Set([
  "break",
  "lunch",
  "free",
]);


function minutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}


function SyncScan() {

  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);

  const [preview, setPreview] = useState<string | null>(null);

  const [result, setResult] =
    useState<ExtractionResponse | null>(null);

  const [scanning, setScanning] = useState(false);

  const [saving, setSaving] = useState(false);

  const [saved, setSaved] = useState(false);

  const [error, setError] = useState("");

  const busy = scanning || saving;


  useEffect(() => {

    if (!file) {
      setPreview(null);
      return;
    }

    const url = URL.createObjectURL(file);

    setPreview(url);

    return () => URL.revokeObjectURL(url);

  }, [file]);


  function chooseFile(selected?: File) {

    if (!selected || busy) return;

    setError("");
    setResult(null);
    setSaved(false);
    setFile(null);

    if (!/\.(png|jpe?g|pdf)$/i.test(selected.name)) {

      setError("Please upload a PNG, JPEG or PDF file.");
      return;
    }

    if (selected.size > 10 * 1024 * 1024) {

      setError("Maximum supported file size is 10 MB.");
      return;
    }

    setFile(selected);
  }


  async function handleScan() {

    if (!file || busy) return;

    setScanning(true);
    setError("");
    setResult(null);
    setSaved(false);

    try {

      const response = await extractTimetable(file);

      if (
        response.validation_status !== "passed" ||
        !response.entries?.length
      ) {
        throw new Error(
          "No validated timetable entries received."
        );
      }

      setResult(response);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Timetable extraction failed."
      );

    } finally {

      setScanning(false);
    }
  }


  async function handleSave() {

    if (!result || busy || saved) return;

    if (!window.confirm(
      "Save this timetable? Your existing weekly schedule will be replaced."
    )) return;

    setSaving(true);
    setError("");

    try {

      await saveNormalizedTimetable(
        STUDENT_ID,
        result.entries
      );

      setSaved(true);

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : "Unable to save timetable."
      );

    } finally {

      setSaving(false);
    }
  }


  const entries = result?.entries ?? [];

  const classes = entries.filter(
    entry => !FREE_TYPES.has(entry.slot_type)
  );

  const breaks = entries.filter(
    entry => FREE_TYPES.has(entry.slot_type)
  );

  const longestBreak = breaks.reduce(
    (maximum, entry) => Math.max(
      maximum,
      minutes(entry.end_time) -
      minutes(entry.start_time)
    ),
    0
  );

  const activeDays = DAYS.map((name, index) => ({
    name,
    entries: entries
      .filter(entry => entry.day_of_week === index)
      .sort((a, b) =>
        a.start_time.localeCompare(b.start_time)
      ),
  })).filter(day => day.entries.length > 0);



  const bestBreak = [...breaks].sort(
    (a, b) =>
      (minutes(b.end_time) - minutes(b.start_time)) -
      (minutes(a.end_time) - minutes(a.start_time))
  )[0];

  const recurringBreakDays = bestBreak
    ? new Set(
        breaks
          .filter(entry =>
            entry.start_time === bestBreak.start_time &&
            entry.end_time === bestBreak.end_time
          )
          .map(entry => entry.day_of_week)
      ).size
    : 0;

  const academicDays = new Set(
    classes.map(entry => entry.day_of_week)
  ).size;

  const opportunities = [
    {
      title: "Smart Delivery Windows",
      description: bestBreak
        ? `${longestBreak}-minute scheduled break detected at ${bestBreak.start_time.slice(0, 5)}–${bestBreak.end_time.slice(0, 5)}. Discover suitable delivery slots around your academic schedule.`
        : "Discover suitable delivery windows around your classes.",
      icon: Clock3,
      action: "Explore SyncPulse",
      path: "/syncpulse",
    },
    {
      title: "Pool Your Meal Orders",
      description: recurringBreakDays > 0
        ? `A recurring break across ${recurringBreakDays} days creates potential group-ordering opportunities. Share delivery costs through compatible campus orders.`
        : "Discover compatible campus group orders.",
      icon: CalendarDays,
      action: "Explore SyncCircles",
      path: "/synccircles",
    },
    {
      title: "Plan Your Weekly Meals",
      description: `${academicDays} academic days detected. Explore flexible meal subscriptions and campus dining options.`,
      icon: BookOpen,
      action: "Explore SyncPass",
      path: "/syncpass",
    },
    {
      title: "Academic-Aware Meal Planning",
      description: `${classes.length} academic blocks detected. Plan your meals around lectures, practicals and upcoming exams.`,
      icon: Sparkles,
      action: "Explore SyncFocus",
      path: "/syncfocus",
    },
    {
      title: "Find the Best Meal Deal",
      description: "Compare individual orders, pooled orders and subscription credits to find better value.",
      icon: Sparkles,
      action: "Explore SyncSmart",
      path: "/syncsmart",
    },
    {
      title: "Optimize Your Food Budget",
      description: "Manage monthly food expenses and track your campus dining budget.",
      icon: BookOpen,
      action: "Explore SyncBudget",
      path: "/syncbudget",
    },
  ];

  return (

    <div className="mx-auto max-w-7xl space-y-7 pb-10">

      <header>

        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
          <Sparkles size={15} />
          AI-powered timetable intelligence
        </div>

        <h1 className="text-3xl font-bold text-slate-900">
          SyncScan
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Upload your college timetable. CampusSync
          automatically understands, standardizes and
          validates your academic schedule.
        </p>

      </header>


      <section className="grid gap-5 lg:grid-cols-3">

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">

          <h2 className="text-lg font-semibold">
            Upload Your Timetable
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            No predefined layout or manual formatting
            required for supported, readable timetables.
          </p>


          <label
            onDragOver={event => event.preventDefault()}
            onDrop={event => {
              event.preventDefault();
              chooseFile(event.dataTransfer.files[0]);
            }}
            className={`mt-5 flex flex-col items-center rounded-xl border-2 border-dashed border-orange-200 bg-orange-50/40 p-8 text-center ${
              busy
                ? "cursor-not-allowed opacity-60"
                : "cursor-pointer hover:bg-orange-50"
            }`}
          >

            <Upload className="mb-3 text-orange-500" />

            <span className="font-semibold text-slate-800">
              Drop timetable or browse files
            </span>

            <span className="mt-2 text-xs text-slate-500">
              PNG, JPG, JPEG or PDF · Maximum 10 MB
            </span>

            <input
              type="file"
              accept=".png,.jpg,.jpeg,.pdf"
              disabled={busy}
              className="sr-only"
              onChange={event => {
                chooseFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />

          </label>


          {file && (

            <div className="mt-4 space-y-4">

              <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm">
                <FileText
                  size={18}
                  className="text-orange-500"
                />
                <span className="break-all">
                  {file.name}
                </span>
              </div>

              {preview && (
                /\.pdf$/i.test(file.name) ? (
                  <iframe
                    src={preview}
                    title="Original timetable PDF"
                    className="h-64 w-full rounded-lg border"
                  />
                ) : (
                  <img
                    src={preview}
                    alt="Original timetable"
                    className="max-h-96 w-full rounded-lg border object-contain"
                  />
                )
              )}

            </div>
          )}


          <button
            onClick={handleScan}
            disabled={!file || busy}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
          >

            {scanning ? (
              <Loader2
                size={18}
                className="animate-spin"
              />
            ) : (
              <ScanLine size={18} />
            )}

            {scanning
              ? "Understanding your timetable..."
              : "Extract Timetable with AI"}

          </button>


          <p className="mt-3 text-xs leading-5 text-slate-500">
            Uploaded files are sent to the CampusSync
            backend and Google Gemini for AI processing.
            Use non-sensitive timetable documents.
            Only confirmed schedule entries are saved
            to the CampusSync database.
          </p>

        </div>


        <aside className="rounded-2xl border border-orange-100 bg-orange-50 p-6">

          <Sparkles className="text-orange-500" />

          <h2 className="mt-4 text-xl font-bold">
            Universal Timetable Intelligence
          </h2>

          <div className="mt-5 space-y-4 text-sm">

            {[
              "Understand different timetable layouts",
              "Recognize merged practical sessions",
              "Automatically standardize timings",
              "Consolidate parallel electives",
              "Validate academic occupancy windows",
              "Connect your schedule to SyncPulse",
            ].map(item => (

              <div
                key={item}
                className="flex items-start gap-2"
              >

                <CheckCircle2
                  size={17}
                  className="mt-0.5 shrink-0 text-emerald-600"
                />

                <span>{item}</span>

              </div>
            ))}

          </div>

          <p className="mt-6 text-xs leading-5 text-slate-600">
            Parallel batch sessions are conservatively
            treated as occupied time. Individual batch
            personalization is not enabled in this demo.
          </p>

        </aside>

      </section>


      {error && (

        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >

          <AlertCircle
            size={20}
            className="shrink-0"
          />

          <span>{error}</span>

        </div>
      )}


      {scanning && (

        <div
          role="status"
          className="rounded-xl border border-orange-200 bg-orange-50 p-5"
        >

          <div className="flex items-center gap-3">

            <Loader2
              className="animate-spin text-orange-500"
            />

            <div>

              <p className="font-semibold text-orange-900">
                AI extraction in progress
              </p>

              <p className="mt-1 text-xs text-orange-700">
                Understanding layout, normalizing
                academic events and checking conflicts.
              </p>

            </div>

          </div>

        </div>
      )}


      {result && (

        <>

          <section className="grid gap-4 sm:grid-cols-3">

            <div className="rounded-xl border bg-white p-5 shadow-sm">

              <BookOpen className="text-orange-500" />

              <p className="mt-3 text-sm text-slate-500">
                Academic blocks
              </p>

              <p className="text-2xl font-bold">
                {classes.length}
              </p>

            </div>

            <div className="rounded-xl border bg-white p-5 shadow-sm">

              <CalendarDays className="text-emerald-600" />

              <p className="mt-3 text-sm text-slate-500">
                Scheduled breaks / free blocks
              </p>

              <p className="text-2xl font-bold">
                {breaks.length}
              </p>

            </div>

            <div className="rounded-xl border bg-white p-5 shadow-sm">

              <Clock3 className="text-sky-600" />

              <p className="mt-3 text-sm text-slate-500">
                Longest explicit break
              </p>

              <p className="text-2xl font-bold">
                {longestBreak} min
              </p>

            </div>

          </section>


          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>

                <h2 className="text-xl font-bold">
                  Standardized Timetable
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {result.total_entries} entries ·
                  {" "}{result.extraction_attempts}
                  {" "}extraction attempt(s)
                </p>

              </div>

              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Structural validation passed
              </span>

            </div>

            <p className="mt-3 text-xs text-slate-500">
              Engine: {result.model}.
              Review against your original timetable
              before confirming.
            </p>


            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">

              {activeDays.map(day => (

                <article
                  key={day.name}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >

                  <h3 className="bg-orange-50 px-4 py-3 font-semibold text-orange-800">
                    {day.name}
                  </h3>

                  <div className="space-y-2 p-3">

                    {day.entries.map((entry, index) => (

                      <div
                        key={`${entry.start_time}-${index}`}
                        className={`rounded-lg border p-3 ${
                          FREE_TYPES.has(entry.slot_type)
                            ? "border-emerald-100 bg-emerald-50"
                            : entry.slot_type === "lab"
                              ? "border-blue-100 bg-blue-50"
                              : "border-slate-100 bg-slate-50"
                        }`}
                      >

                        <p className="text-xs font-medium text-slate-500">
                          {entry.start_time.slice(0, 5)}
                          {" – "}
                          {entry.end_time.slice(0, 5)}
                        </p>

                        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                          {entry.subject}
                        </p>

                        <p className="mt-1 text-xs capitalize text-slate-500">
                          {entry.slot_type}
                        </p>

                      </div>
                    ))}

                  </div>

                </article>
              ))}

            </div>


            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-5">

              <p className="text-xs text-slate-500">
                Automatically normalized and ready
                for CampusSync database storage.
              </p>

              <button
                onClick={handleSave}
                disabled={busy || saved}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
              >

                {saving ? (
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />
                ) : (
                  <CheckCircle2 size={18} />
                )}

                {saving
                  ? "Saving..."
                  : saved
                    ? "Timetable Saved"
                    : "Confirm & Save Timetable"}

              </button>

            </div>

          </section>


          {saved && (

            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800"
            >

              <div className="flex items-center gap-2 font-semibold">

                <CheckCircle2 size={20} />

                Timetable successfully saved!

              </div>

              <p className="mt-2 text-sm">
                Your academic schedule is now available
                to SyncPulse, SyncSmart and SyncFocus.
              </p>

            </div>
          )}


          {saved && (
            <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">

              <div className="flex items-center gap-2">
                <Sparkles className="text-orange-500" />

                <h2 className="text-xl font-bold text-slate-900">
                  Your CampusSync Opportunities
                </h2>
              </div>

              <p className="mt-2 text-sm text-slate-500">
                Discover intelligent food delivery, group ordering
                and meal planning opportunities based on your
                saved academic schedule.
              </p>

              <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">

                {opportunities.map(item => {

                  const Icon = item.icon;

                  return (
                    <article
                      key={item.title}
                      className="flex flex-col rounded-xl border border-orange-100 bg-orange-50/40 p-5 transition hover:border-orange-300 hover:shadow-md"
                    >

                      <div className="mb-3 w-fit rounded-xl bg-orange-100 p-3">
                        <Icon
                          size={22}
                          className="text-orange-600"
                        />
                      </div>

                      <h3 className="font-bold text-slate-900">
                        {item.title}
                      </h3>

                      <p className="mb-4 mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </p>

                      <button
                        onClick={() => navigate(item.path)}
                        className="w-fit rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
                      >
                        {item.action} →
                      </button>

                    </article>
                  );
                })}

              </div>

              <p className="mt-5 text-xs text-slate-500">
                Recommendations are based on conservative academic
                occupancy. Actual delivery slots, pooling availability
                and pricing are verified by the respective modules.
              </p>

            </section>
          )}

        </>
      )}

    </div>
  );
}

export default SyncScan;
