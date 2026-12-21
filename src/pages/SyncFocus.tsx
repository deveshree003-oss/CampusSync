import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAcademic } from "../hooks/useAcademic";
import { useCurrentTime } from "../hooks/useCurrentTime";
import { createDemoId } from "../data/finance";
import type { TaskPriority } from "../types/academic";
import { classGaps, classesByWeekday, formatDuration } from "../selectors/academic";
import {
  AlarmClock,
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  Coffee,
  Flag,
  ListTodo,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Target,
  Timer,
  type LucideIcon,
} from "lucide-react";

type Priority = TaskPriority;
type TaskFilter = "All" | "Pending" | "Completed";
type TimerMode = "Focus" | "Short break";


const priorityStyles: Record<Priority, string> = {
  High: "bg-rose-50 text-rose-700 ring-rose-100",
  Medium: "bg-amber-50 text-amber-800 ring-amber-100",
  Low: "bg-slate-100 text-slate-600 ring-slate-200",
};


const timerDurations: Record<TimerMode, number> = {
  Focus: 25 * 60,
  "Short break": 5 * 60,
};

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function dateInDays(today: Date, days: number) {
  return new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + days,
    12,
  );
}

function formatDate(date: Date, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-IN", options ?? {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatInputDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}



function OverviewCard({
  title,
  value,
  note,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  note: string;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className={`rounded-xl p-3 ${tone}`}>
          <Icon size={21} aria-hidden="true" />
        </div>
        <ArrowUpRight
          className="text-slate-400"
          size={18}
          aria-hidden="true"
        />
      </div>
      <p className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </article>
  );
}

function SyncFocus() {
  const now = useCurrentTime();
  const [today] = useState(startOfToday);
  const academic = useAcademic();
  const tasks = academic.tasks.map((task) => ({ ...task, dueDate: new Date(`${task.dueDate}T12:00:00`), completed: task.status === "completed" }));
  const [activeFilter, setActiveFilter] = useState<TaskFilter>("All");
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [timerMode, setTimerMode] = useState<TimerMode>("Focus");
  const [timeLeft, setTimeLeft] = useState(timerDurations.Focus);
  const [timerRunning, setTimerRunning] = useState(false);
  const [examMode, setExamMode] = useState(false);
  const classGroups = classesByWeekday(academic.timetable);
  const gaps = classGaps(academic.timetable);

  useEffect(() => {
    if (!timerRunning) return;

    const timeoutId = window.setTimeout(() => {
      if (timeLeft <= 1) {
        setTimeLeft(0);
        setTimerRunning(false);
      } else {
        setTimeLeft(timeLeft - 1);
      }
    }, 1000);

    return () => window.clearTimeout(timeoutId);
  }, [timeLeft, timerRunning]);

  const completedTasks = tasks.filter((task) => task.completed).length;
  const pendingTasks = tasks.length - completedTasks;
  const studyHours = tasks
    .filter((task) => task.completed)
    .reduce((total, task) => total + task.studyHours, 0);
  const upcomingDeadlines = tasks
    .filter((task) => !task.completed && task.dueDate >= today)
    .sort((first, second) => first.dueDate.getTime() - second.dueDate.getTime());
  const filteredTasks = tasks.filter((task) => {
    if (activeFilter === "Pending") return !task.completed;
    if (activeFilter === "Completed") return task.completed;
    return true;
  });
  const currentDate = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
  const timerMinutes = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const timerSeconds = String(timeLeft % 60).padStart(2, "0");
  const timerProgress =
    ((timerDurations[timerMode] - timeLeft) / timerDurations[timerMode]) * 100;

  function toggleTask(taskId: string) {
    academic.toggleTask(taskId);
  }

  function handleAddTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const title = String(formData.get("title") ?? "").trim();
    const subject = String(formData.get("subject") ?? "").trim();
    const dueDateValue = String(formData.get("dueDate") ?? "");
    const priorityValue = String(formData.get("priority") ?? "");
    const deadlineTypeValue = String(formData.get("deadlineType") ?? "");

    if (!title || !subject || !dueDateValue) {
      setFormError("Add a task title, subject, and due date.");
      return;
    }

    if (
      priorityValue !== "High" &&
      priorityValue !== "Medium" &&
      priorityValue !== "Low"
    ) {
      setFormError("Choose a valid priority.");
      return;
    }

    if (
      deadlineTypeValue !== "Assignment" &&
      deadlineTypeValue !== "Test" &&
      deadlineTypeValue !== "Submission"
    ) {
      setFormError("Choose a valid deadline type.");
      return;
    }

    const [year, month, day] = dueDateValue.split("-").map(Number);
    const dueDate = new Date(year, month - 1, day, 12);
    if (
      Number.isNaN(dueDate.getTime()) ||
      dueDate.getFullYear() !== year ||
      dueDate.getMonth() !== month - 1 ||
      dueDate.getDate() !== day
    ) {
      setFormError("Choose a valid due date.");
      return;
    }

    academic.addTask({ id: createDemoId("task"), title, subject, dueDate: dueDateValue, priority: priorityValue, status: "pending", deadlineType: deadlineTypeValue, studyHours: 1 });
    setFormError("");
    setShowTaskForm(false);
  }

  function selectTimerMode(mode: TimerMode) {
    setTimerRunning(false);
    setTimerMode(mode);
    setTimeLeft(timerDurations[mode]);
  }

  function toggleTimer() {
    if (timeLeft === 0) setTimeLeft(timerDurations[timerMode]);
    setTimerRunning((running) => !running);
  }

  function resetTimer() {
    setTimerRunning(false);
    setTimeLeft(timerDurations[timerMode]);
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-medium text-slate-500">{currentDate}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            SyncFocus
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Plan smarter, stay focused and achieve your academic goals.
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm">
          <CalendarDays size={17} className="text-orange-500" aria-hidden="true" />
          Today&apos;s study plan
        </div>
      </header>

      <section className="rounded-2xl border border-orange-200 bg-orange-50 p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-medium text-orange-700">Study at your own pace</p><h2 className="mt-1 text-xl font-bold text-slate-900">Exam Survival Mode</h2><p className="mt-1 text-sm text-slate-600">A simple view of your high-priority pending tasks, alongside your existing timer.</p></div><button type="button" aria-pressed={examMode} onClick={() => setExamMode((active) => !active)} className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600">{examMode ? "Exit exam mode" : "Open exam mode"}</button></div>{examMode && <div className="mt-4 rounded-xl bg-white p-4"><p className="text-sm font-semibold text-slate-800">High-priority tasks</p>{tasks.filter((task) => !task.completed && task.priority === "High").length === 0 ? <p className="mt-2 text-sm text-slate-500">No high-priority tasks are pending.</p> : <ul className="mt-2 space-y-2 text-sm text-slate-600">{tasks.filter((task) => !task.completed && task.priority === "High").map((task) => <li key={task.id}>{task.title} · {task.subject} · Due {formatDate(task.dueDate)}</li>)}</ul>}<p className="mt-3 text-xs text-slate-400">Use the task manager and focus timer below when you’re ready.</p></div>}</section>

      <section
        aria-label="Study overview"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <OverviewCard
          title="Tasks Completed"
          value={String(completedTasks)}
          note={`Out of ${tasks.length} total tasks`}
          icon={CheckCircle2}
          tone="bg-emerald-100 text-emerald-700"
        />
        <OverviewCard
          title="Pending Tasks"
          value={String(pendingTasks)}
          note="Ready for your next study session"
          icon={ListTodo}
          tone="bg-orange-100 text-orange-600"
        />
        <OverviewCard
          title="Study Hours This Week"
          value={`${studyHours.toFixed(1)} hrs`}
          note="Estimated from completed tasks"
          icon={Clock3}
          tone="bg-sky-100 text-sky-700"
        />
        <OverviewCard
          title="Upcoming Deadlines"
          value={String(upcomingDeadlines.length)}
          note="Across assignments, tests, and submissions"
          icon={Flag}
          tone="bg-violet-100 text-violet-700"
        />
      </section>

      <section aria-labelledby="study-plan-heading" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-orange-600">Your weekly schedule</p>
            <h2 id="study-plan-heading" className="mt-1 text-xl font-bold text-slate-900">Confirmed classes</h2>
            <p className="mt-1 text-sm text-slate-500">Free time shows only gaps between confirmed classes; no college hours are assumed.</p>
          </div>
          {academic.timetable && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{academic.timetable.entries.length} classes · version {academic.timetable.version}</span>}
        </div>
        {!academic.timetable ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
            No confirmed timetable yet. Review or enter your classes in SyncScan.
            <Link to="/syncscan" className="ml-2 font-semibold text-orange-700 underline">Open SyncScan</Link>
          </div>
        ) : (
          <div className="space-y-5">
            {classGroups.map(({ day, classes }) => (
              <div key={day}>
                <h3 className="mb-2 text-sm font-bold text-slate-700">{day}</h3>
                <div className="space-y-2">
                  {classes.map((entry) => {
                    const gap = gaps.find((slot) => slot.day === day && slot.startTime === entry.endTime);
                    return (
                      <div key={entry.id}>
                        <article className="grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-4 sm:grid-cols-[minmax(140px,0.8fr)_minmax(0,2fr)] sm:items-center">
                          <p className="flex items-center gap-2 text-sm font-semibold text-slate-700"><Clock3 size={16} className="shrink-0 text-orange-500" aria-hidden="true" />{entry.startTime} – {entry.endTime}</p>
                          <p className="font-semibold text-slate-900">{entry.subject}</p>
                        </article>
                        {gap && <p className="mx-4 my-2 flex items-center gap-2 text-xs font-medium text-emerald-700"><Coffee size={14} aria-hidden="true" /> Free between classes: {gap.startTime} – {gap.endTime} ({formatDuration(gap.durationMinutes)})</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section
          aria-labelledby="task-manager-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <h2
                id="task-manager-heading"
                className="text-xl font-bold text-slate-900"
              >
                Task manager
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Keep your next steps clear and achievable.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFormError("");
                setShowTaskForm((visible) => !visible);
              }}
              className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              <Plus size={17} aria-hidden="true" />
              Add task
            </button>
          </div>

          {showTaskForm && (
            <form
              onSubmit={handleAddTask}
              className="mt-5 rounded-xl border border-orange-100 bg-orange-50/40 p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                  Task title
                  <input
                    required
                    maxLength={100}
                    name="title"
                    placeholder="e.g. Review lecture notes"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  Subject / category
                  <input
                    required
                    maxLength={50}
                    name="subject"
                    placeholder="e.g. Biology"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  Due date
                  <input
                    required
                    type="date"
                    min={formatInputDate(today)}
                    name="dueDate"
                    defaultValue={formatInputDate(dateInDays(today, 1))}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  Priority
                  <select
                    name="priority"
                    defaultValue="Medium"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  >
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </label>
                <label className="text-sm font-semibold text-slate-700">
                  Deadline type
                  <select
                    name="deadlineType"
                    defaultValue="Assignment"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  >
                    <option>Assignment</option>
                    <option>Test</option>
                    <option>Submission</option>
                  </select>
                </label>
              </div>
              {formError && (
                <p role="alert" className="mt-3 text-sm font-medium text-rose-600">
                  {formError}
                </p>
              )}
              <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowTaskForm(false);
                    setFormError("");
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
                >
                  <Plus size={16} aria-hidden="true" />
                  Create task
                </button>
              </div>
            </form>
          )}

          <div className="mt-5 flex flex-wrap gap-2" aria-label="Filter tasks">
            {(["All", "Pending", "Completed"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                aria-pressed={activeFilter === filter}
                onClick={() => setActiveFilter(filter)}
                className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                  activeFilter === filter
                    ? "bg-orange-500 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-orange-600"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {filteredTasks.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No {activeFilter.toLowerCase()} tasks right now.
              </p>
            ) : (
              filteredTasks.map((task) => (
                <article
                  key={task.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <label className="mt-0.5 flex shrink-0 cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => toggleTask(task.id)}
                        aria-label={`Mark ${task.title} ${
                          task.completed ? "pending" : "completed"
                        }`}
                        className="peer sr-only"
                      />
                      {task.completed ? (
                        <CheckCircle2
                          size={21}
                          className="text-emerald-600"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          size={21}
                          className="text-slate-300 transition peer-focus-visible:text-orange-500"
                          aria-hidden="true"
                        />
                      )}
                    </label>
                    <div className="min-w-0">
                      <p
                        className={`font-semibold ${
                          task.completed
                            ? "text-slate-400 line-through"
                            : "text-slate-900"
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {task.subject}
                        <span className="mx-1.5 text-slate-300">·</span>
                        Due {formatDate(task.dueDate)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pl-8 sm:pl-0">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                      {task.deadlineType}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${priorityStyles[task.priority]}`}
                    >
                      {task.priority}
                    </span>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        <section
          aria-labelledby="focus-timer-heading"
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-orange-100 p-3 text-orange-600">
                <Timer size={21} aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="focus-timer-heading"
                  className="text-lg font-bold text-slate-900"
                >
                  Focus timer
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  One session at a time.
                </p>
              </div>
            </div>
          </div>
          <div className="p-5 sm:p-6">
            <div
              className="grid grid-cols-2 rounded-xl bg-slate-100 p-1"
              role="group"
              aria-label="Timer mode"
            >
              {(["Focus", "Short break"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={timerMode === mode}
                  onClick={() => selectTimerMode(mode)}
                  className={`rounded-lg px-2 py-2.5 text-sm font-semibold transition ${
                    timerMode === mode
                      ? "bg-white text-orange-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {mode === "Focus" ? (
                    <Target
                      size={15}
                      className="mr-1.5 inline"
                      aria-hidden="true"
                    />
                  ) : (
                    <Coffee
                      size={15}
                      className="mr-1.5 inline"
                      aria-hidden="true"
                    />
                  )}
                  {mode}
                </button>
              ))}
            </div>

            <div className="py-7 text-center">
              <p className="text-sm font-medium text-slate-500">
                {timerMode === "Focus"
                  ? "Time to focus"
                  : "Take a breather"}
              </p>
              <p
                role="timer"
                aria-label={`${timerMinutes} minutes ${timerSeconds} seconds remaining`}
                className="mt-2 font-mono text-5xl font-bold tracking-tight text-slate-900 sm:text-6xl"
              >
                {timerMinutes}:{timerSeconds}
              </p>
              <div
                className="mx-auto mt-5 h-2 max-w-xs overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label={`${timerMode} timer progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(timerProgress)}
              >
                <div
                  className="h-full rounded-full bg-orange-500 transition-[width] duration-300"
                  style={{ width: `${timerProgress}%` }}
                />
              </div>
              {timeLeft === 0 && (
                <p className="mt-3 text-sm font-medium text-emerald-700">
                  {timerMode === "Focus"
                    ? "Focus session complete. Take a short break!"
                    : "Break complete. Ready to focus again?"}
                </p>
              )}
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={toggleTimer}
                className="inline-flex min-w-32 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
              >
                {timerRunning ? (
                  <>
                    <Pause size={17} aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play size={17} aria-hidden="true" />
                    Start
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                aria-label="Reset timer"
                className="rounded-xl border border-slate-200 p-3 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
              >
                <RotateCcw size={17} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-4 text-center text-xs text-slate-400">
              {timerMode === "Focus"
                ? "25-minute focus session"
                : "5-minute short break"}
            </p>
          </div>
        </section>
      </div>

      <section
        aria-labelledby="deadlines-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-violet-700">Plan ahead</p>
            <h2
              id="deadlines-heading"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              Upcoming deadlines
            </h2>
          </div>
          <span className="text-sm text-slate-500">
            {upcomingDeadlines.length} remaining
          </span>
        </div>
        {upcomingDeadlines.length === 0 ? (
          <div className="rounded-xl bg-slate-50 p-6 text-center">
            <Check size={20} className="mx-auto text-emerald-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-slate-600">
              You&apos;re all caught up on upcoming deadlines.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {upcomingDeadlines.slice(0, 4).map((task) => (
              <article
                key={task.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-lg bg-white p-2 text-violet-600">
                    <AlarmClock size={17} aria-hidden="true" />
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${priorityStyles[task.priority]}`}
                  >
                    {task.priority}
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-violet-700">
                  {task.deadlineType}
                </p>
                <h3 className="mt-1 font-semibold text-slate-900">
                  {task.title}
                </h3>
                <p className="mt-1 text-sm text-slate-500">{task.subject}</p>
                <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <CalendarDays size={14} aria-hidden="true" />
                  Due {formatDate(task.dueDate)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default SyncFocus;
