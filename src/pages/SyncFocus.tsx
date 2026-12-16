import { useEffect, useState } from "react";
import type { FormEvent } from "react";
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

type Priority = "High" | "Medium" | "Low";
type DeadlineType = "Assignment" | "Test" | "Submission";
type TaskFilter = "All" | "Pending" | "Completed";
type TimerMode = "Focus" | "Short break";

type StudyTask = {
  id: number;
  title: string;
  subject: string;
  dueDate: Date;
  priority: Priority;
  completed: boolean;
  deadlineType: DeadlineType;
  studyHours: number;
};

type StudySession = {
  id: string;
  subject: string;
  startTime: string;
  endTime: string;
  activity: string;
  status: "Completed" | "In progress" | "Upcoming";
};

const priorityStyles: Record<Priority, string> = {
  High: "bg-rose-50 text-rose-700 ring-rose-100",
  Medium: "bg-amber-50 text-amber-800 ring-amber-100",
  Low: "bg-slate-100 text-slate-600 ring-slate-200",
};

const scheduleStatusStyles: Record<StudySession["status"], string> = {
  Completed: "bg-emerald-50 text-emerald-700",
  "In progress": "bg-orange-50 text-orange-700",
  Upcoming: "bg-slate-100 text-slate-600",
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

function createInitialTasks(today: Date): StudyTask[] {
  return [
    {
      id: 1,
      title: "Review cell division notes",
      subject: "Biology",
      dueDate: dateInDays(today, 2),
      priority: "Medium",
      completed: true,
      deadlineType: "Assignment",
      studyHours: 1.5,
    },
    {
      id: 2,
      title: "Complete problem set 6",
      subject: "Calculus",
      dueDate: dateInDays(today, 1),
      priority: "High",
      completed: false,
      deadlineType: "Assignment",
      studyHours: 2,
    },
    {
      id: 3,
      title: "Prepare for modern history test",
      subject: "World History",
      dueDate: dateInDays(today, 3),
      priority: "High",
      completed: false,
      deadlineType: "Test",
      studyHours: 1.5,
    },
    {
      id: 4,
      title: "Finish lab report draft",
      subject: "Computer Science",
      dueDate: dateInDays(today, 5),
      priority: "Medium",
      completed: false,
      deadlineType: "Submission",
      studyHours: 2,
    },
    {
      id: 5,
      title: "Read chapters 8 and 9",
      subject: "Chemistry",
      dueDate: dateInDays(today, 7),
      priority: "Low",
      completed: false,
      deadlineType: "Assignment",
      studyHours: 1,
    },
    {
      id: 6,
      title: "Revise literary themes",
      subject: "English Literature",
      dueDate: dateInDays(today, 1),
      priority: "Low",
      completed: true,
      deadlineType: "Assignment",
      studyHours: 1,
    },
  ];
}

function createTodaySchedule(): StudySession[] {
  return [
    {
      id: "session-biology",
      subject: "Biology",
      startTime: "8:30 AM",
      endTime: "9:30 AM",
      activity: "Review lecture notes",
      status: "Completed",
    },
    {
      id: "session-calculus",
      subject: "Calculus",
      startTime: "10:00 AM",
      endTime: "11:30 AM",
      activity: "Problem set practice",
      status: "In progress",
    },
    {
      id: "session-lunch",
      subject: "Study break",
      startTime: "12:00 PM",
      endTime: "12:30 PM",
      activity: "Reset and recharge",
      status: "Upcoming",
    },
    {
      id: "session-history",
      subject: "World History",
      startTime: "2:00 PM",
      endTime: "3:00 PM",
      activity: "Prepare flashcards",
      status: "Upcoming",
    },
  ];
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
  const [today] = useState(startOfToday);
  const [tasks, setTasks] = useState<StudyTask[]>(() =>
    createInitialTasks(today),
  );
  const [activeFilter, setActiveFilter] = useState<TaskFilter>("All");
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [timerMode, setTimerMode] = useState<TimerMode>("Focus");
  const [timeLeft, setTimeLeft] = useState(timerDurations.Focus);
  const [timerRunning, setTimerRunning] = useState(false);
  const [schedule] = useState(createTodaySchedule);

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
  }).format(new Date());
  const timerMinutes = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const timerSeconds = String(timeLeft % 60).padStart(2, "0");
  const timerProgress =
    ((timerDurations[timerMode] - timeLeft) / timerDurations[timerMode]) * 100;

  function toggleTask(taskId: number) {
    setTasks((current) =>
      current.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task,
      ),
    );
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

    setTasks((current) => [
      ...current,
      {
        id:
          current.reduce(
            (highestId, task) => Math.max(highestId, task.id),
            0,
          ) + 1,
        title,
        subject,
        dueDate,
        priority: priorityValue,
        completed: false,
        deadlineType: deadlineTypeValue,
        studyHours: 1,
      },
    ]);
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

      <section
        aria-labelledby="study-plan-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-orange-600">Build a rhythm</p>
            <h2
              id="study-plan-heading"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              Today&apos;s Study Plan
            </h2>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {schedule.length} sessions
          </span>
        </div>
        <div className="space-y-3">
          {schedule.map((session) => (
            <article
              key={session.id}
              className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-[minmax(120px,0.8fr)_minmax(0,2fr)_auto] sm:items-center"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Clock3
                  size={16}
                  className="shrink-0 text-orange-500"
                  aria-hidden="true"
                />
                <span>
                  {session.startTime} – {session.endTime}
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{session.subject}</p>
                <p className="mt-0.5 text-sm text-slate-500">
                  {session.activity}
                </p>
              </div>
              <span
                className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${scheduleStatusStyles[session.status]}`}
              >
                {session.status}
              </span>
            </article>
          ))}
        </div>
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
