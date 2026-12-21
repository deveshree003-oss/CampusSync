import { useState } from "react";
import type { FormEvent } from "react";
import { collectiveSamples } from "../data/prototype";
import { useCurrentTime } from "../hooks/useCurrentTime";
import {
  ArrowUpRight,
  BadgePercent,
  Check,
  Clock3,
  Coffee,
  Group,
  MapPin,
  Plus,
  ShoppingBag,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";

type CircleStatus = "active" | "available" | "completed";
type FoodCategory = "Meals" | "Snacks" | "Beverages" | "Desserts" | "Mixed";
type ModalState =
  | { type: "create" }
  | { type: "details"; circleId: number }
  | null;

type Circle = {
  id: number;
  name: string;
  outlet: string;
  organizer: string;
  category: FoodCategory;
  maxParticipants: number;
  participants: string[];
  deadline: Date;
  orderValue: number;
  minimumOrderTarget: number;
  contribution: number;
  savingsRate: number;
  status: CircleStatus;
};

const foodCategories: FoodCategory[] = [
  "Meals",
  "Snacks",
  "Beverages",
  "Desserts",
  "Mixed",
];

function isFoodCategory(value: string): value is FoodCategory {
  return foodCategories.some((category) => category === value);
}

function dateInDays(days: number, hour: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

function createInitialCircles(): Circle[] {
  return [
    {
      id: 1,
      name: "Late Night Bites",
      outlet: "The Noodle Bowl",
      organizer: "Ananya Sharma",
      category: "Meals",
      maxParticipants: 8,
      participants: ["Ananya Sharma", "You", "Rohan Mehta", "Isha Kapoor"],
      deadline: dateInDays(0, 19),
      orderValue: 2400,
      minimumOrderTarget: 3000,
      contribution: 300,
      savingsRate: 12,
      status: "active",
    },
    {
      id: 2,
      name: "Breakfast Club",
      outlet: "Campus Cafe",
      organizer: "Kabir Patel",
      category: "Meals",
      maxParticipants: 6,
      participants: [
        "Kabir Patel",
        "You",
        "Meera Nair",
        "Arjun Rao",
        "Diya Sen",
      ],
      deadline: dateInDays(1, 8),
      orderValue: 2300,
      minimumOrderTarget: 2000,
      contribution: 250,
      savingsRate: 10,
      status: "active",
    },
    {
      id: 3,
      name: "Boba Break",
      outlet: "Tea House",
      organizer: "Tara Iyer",
      category: "Beverages",
      maxParticipants: 8,
      participants: ["Tara Iyer", "Dev Shah", "Nina Bose", "Aarav Das"],
      deadline: dateInDays(1, 16),
      orderValue: 1700,
      minimumOrderTarget: 2500,
      contribution: 250,
      savingsRate: 12,
      status: "available",
    },
    {
      id: 4,
      name: "Taco Tuesday",
      outlet: "Campus Cantina",
      organizer: "Sana Khan",
      category: "Meals",
      maxParticipants: 8,
      participants: ["Sana Khan", "Ira Joshi", "Neil Thomas", "Aditi Roy", "Om Verma"],
      deadline: dateInDays(2, 18),
      orderValue: 2200,
      minimumOrderTarget: 3200,
      contribution: 300,
      savingsRate: 15,
      status: "available",
    },
    {
      id: 5,
      name: "Sweet Study Session",
      outlet: "Sugar & Spice",
      organizer: "Maya Kapoor",
      category: "Desserts",
      maxParticipants: 6,
      participants: ["Maya Kapoor", "Ritvik Jain", "Leah George"],
      deadline: dateInDays(2, 15),
      orderValue: 1200,
      minimumOrderTarget: 1800,
      contribution: 200,
      savingsRate: 10,
      status: "available",
    },
    {
      id: 6,
      name: "Sunday Brunch Crew",
      outlet: "Green Market",
      organizer: "Rhea Malhotra",
      category: "Mixed",
      maxParticipants: 10,
      participants: ["Rhea Malhotra", "You", "Aarav Das", "Nina Bose"],
      deadline: dateInDays(-2, 11),
      orderValue: 4200,
      minimumOrderTarget: 3000,
      contribution: 300,
      savingsRate: 15,
      status: "completed",
    },
    {
      id: 7,
      name: "Post-class Smoothies",
      outlet: "Blend Lab",
      organizer: "Rohan Mehta",
      category: "Beverages",
      maxParticipants: 6,
      participants: ["Rohan Mehta", "You", "Isha Kapoor"],
      deadline: dateInDays(-4, 17),
      orderValue: 2100,
      minimumOrderTarget: 1800,
      contribution: 250,
      savingsRate: 12,
      status: "completed",
    },
  ];
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDeadline(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatDateTimeInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function calculateSavings(circle: Circle) {
  if (circle.orderValue < circle.minimumOrderTarget) return 0;
  return Math.round((circle.orderValue * circle.savingsRate) / 100);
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

function CircleProgress({ circle }: { circle: Circle }) {
  const progress = Math.min(
    100,
    Math.round((circle.orderValue / circle.minimumOrderTarget) * 100),
  );

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-slate-500">Order progress</span>
        <span className="font-semibold text-slate-700">{progress}%</span>
      </div>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label={`${circle.name} minimum order progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <div
          className={`h-full rounded-full transition-all ${
            progress >= 100 ? "bg-emerald-500" : "bg-orange-500"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="mt-2 flex justify-between gap-3 text-xs text-slate-500">
        <span>{formatCurrency(circle.orderValue)} ordered</span>
        <span>Goal {formatCurrency(circle.minimumOrderTarget)}</span>
      </div>
    </div>
  );
}

function SyncCircles() {
  const now = useCurrentTime();
  const [circles, setCircles] = useState(createInitialCircles);
  const [modal, setModal] = useState<ModalState>(null);
  const [formError, setFormError] = useState("");

  const activeCircles = circles.filter((circle) => circle.status === "active");
  const availableCircles = circles.filter(
    (circle) => circle.status === "available",
  );
  const completedOrders = circles.filter(
    (circle) => circle.status === "completed",
  ).length;
  const totalGroupSavings = circles
    .filter((circle) => circle.status !== "available")
    .reduce((total, circle) => total + calculateSavings(circle), 0);
  const selectedCircle =
    modal?.type === "details"
      ? circles.find((circle) => circle.id === modal.circleId)
      : undefined;
  const currentDate = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);

  function closeModal() {
    setModal(null);
    setFormError("");
  }

  function joinCircle(circleId: number) {
    setCircles((current) =>
      current.map((circle) => {
        if (
          circle.id !== circleId ||
          circle.status !== "available" ||
          circle.participants.includes("You") ||
          circle.participants.length >= circle.maxParticipants
        ) {
          return circle;
        }

        return {
          ...circle,
          status: "active",
          participants: [...circle.participants, "You"],
          orderValue: circle.orderValue + circle.contribution,
        };
      }),
    );
  }

  function handleCreateCircle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const outlet = String(formData.get("outlet") ?? "").trim();
    const categoryValue = String(formData.get("category") ?? "");
    const maxParticipantsValue = String(
      formData.get("maxParticipants") ?? "",
    ).trim();
    const maxParticipants = Number(maxParticipantsValue);
    const deadlineValue = String(formData.get("deadline") ?? "");

    if (!name || !outlet) {
      setFormError("Enter a circle name and food outlet.");
      return;
    }

    if (!isFoodCategory(categoryValue)) {
      setFormError("Choose a valid food category.");
      return;
    }

    if (
      !maxParticipantsValue ||
      !Number.isSafeInteger(maxParticipants) ||
      maxParticipants < 2 ||
      maxParticipants > 100
    ) {
      setFormError(
        "Maximum participants must be a whole number between 2 and 100.",
      );
      return;
    }

    const [dateValue, timeValue] = deadlineValue.split("T");
    const [year, month, day] = (dateValue ?? "").split("-").map(Number);
    const [hours, minutes] = (timeValue ?? "").split(":").map(Number);
    const deadline = new Date(year, month - 1, day, hours, minutes);
    if (
      !deadlineValue ||
      Number.isNaN(deadline.getTime()) ||
      deadline.getFullYear() !== year ||
      deadline.getMonth() !== month - 1 ||
      deadline.getDate() !== day ||
      deadline.getHours() !== hours ||
      deadline.getMinutes() !== minutes ||
      deadline.getTime() <= Date.now()
    ) {
      setFormError("Choose a valid future order deadline.");
      return;
    }

    setCircles((current) => [
      ...current,
      {
        id:
          current.reduce(
            (highestId, circle) => Math.max(highestId, circle.id),
            0,
          ) + 1,
        name,
        outlet,
        organizer: "You",
        category: categoryValue,
        maxParticipants,
        participants: ["You"],
        deadline,
        orderValue: 0,
        minimumOrderTarget: maxParticipants * 300,
        contribution: 300,
        savingsRate: 10,
        status: "active",
      },
    ]);
    closeModal();
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-medium text-slate-500">{currentDate}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            SyncCircles
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Eat together, order together, save together.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError("");
            setModal({ type: "create" });
          }}
          className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        >
          <Plus size={17} aria-hidden="true" />
          Create circle
        </button>
      </header>

      <section
        aria-label="Group ordering overview"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <OverviewCard
          title="Active Circles"
          value={String(activeCircles.length)}
          note="You are ordering with these groups"
          icon={Users}
          tone="bg-orange-100 text-orange-600"
        />
        <OverviewCard
          title="Available Circles"
          value={String(availableCircles.length)}
          note="Open for new members"
          icon={Group}
          tone="bg-sky-100 text-sky-700"
        />
        <OverviewCard
          title="Total Group Savings"
          value={formatCurrency(totalGroupSavings)}
          note="Unlocked by your circles"
          icon={BadgePercent}
          tone="bg-emerald-100 text-emerald-700"
        />
        <OverviewCard
          title="Orders Completed"
          value={String(completedOrders)}
          note="Successful group orders"
          icon={ShoppingBag}
          tone="bg-violet-100 text-violet-700"
        />
      </section>

      <section aria-labelledby="collective-heading" className="space-y-4">
        <div><p className="text-sm font-medium text-orange-600">Sample pricing · not live</p><h2 id="collective-heading" className="mt-1 text-xl font-bold text-slate-900">SyncCollective</h2><p className="mt-1 text-sm text-slate-500">Illustrative group pricing and participation thresholds; these snapshots do not change when you join a circle.</p></div>
        <div className="grid gap-4 md:grid-cols-2">{collectiveSamples.map((item) => { const progress = Math.min(100, Math.round(item.participants / item.threshold * 100)); return <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-bold text-slate-900">{item.product}</h3><p className="mt-1 text-sm text-slate-500">{item.vendor}</p></div><span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">Sample snapshot</span></div><div className="mt-4 flex gap-6 text-sm"><p className="text-slate-500">Current <strong className="block text-slate-900">{formatCurrency(item.currentPricePaise / 100)}</strong></p><p className="text-slate-500">Potential group price <strong className="block text-emerald-700">{formatCurrency(item.groupPricePaise / 100)}</strong></p></div><div className="mt-4 flex justify-between text-xs text-slate-500"><span>{item.participants} of {item.threshold} participants</span><span>{progress}%</span></div><div role="progressbar" aria-label={`${item.product} sample participation`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="mt-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-orange-500" style={{ width: `${progress}%` }} /></div></article>; })}</div>
      </section>

      <section aria-labelledby="active-circles-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-orange-600">
              Your group orders
            </p>
            <h2
              id="active-circles-heading"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              My Active Circles
            </h2>
          </div>
          <span className="text-sm text-slate-500">
            {activeCircles.length} active
          </span>
        </div>

        {activeCircles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Users size={24} className="mx-auto text-slate-400" aria-hidden="true" />
            <p className="mt-3 font-semibold text-slate-700">
              No active circles yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Join a circle below or create one with your friends.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {activeCircles.map((circle) => {
              const savings = calculateSavings(circle);
              const isFull = circle.participants.length >= circle.maxParticipants;

              return (
                <article
                  key={circle.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                        {circle.category}
                      </span>
                      <h3 className="mt-3 text-lg font-bold text-slate-900">
                        {circle.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                        <MapPin size={15} aria-hidden="true" />
                        {circle.outlet}
                      </p>
                    </div>
                    <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
                      <Coffee size={20} aria-hidden="true" />
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Users
                        size={16}
                        className="shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      <span>
                        {circle.participants.length} / {circle.maxParticipants}{" "}
                        participants
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <Clock3
                        size={16}
                        className="shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      <span>Order by {formatDeadline(circle.deadline)}</span>
                    </div>
                    <p className="text-slate-500 sm:col-span-2">
                      Organized by{" "}
                      <span className="font-semibold text-slate-700">
                        {circle.organizer}
                      </span>
                    </p>
                  </div>

                  <div className="mt-5">
                    <CircleProgress circle={circle} />
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div className="flex gap-5">
                      <div>
                        <p className="text-xs text-slate-500">Group order</p>
                        <p className="mt-1 font-bold text-slate-900">
                          {formatCurrency(circle.orderValue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Group savings</p>
                        <p className="mt-1 font-bold text-emerald-700">
                          {formatCurrency(savings)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setModal({ type: "details", circleId: circle.id })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-orange-600 transition hover:bg-orange-50"
                    >
                      View details
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                  {isFull && (
                    <p className="mt-3 text-xs font-medium text-slate-400">
                      This circle has reached its participant limit.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="discover-circles-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-sky-700">Find your food crew</p>
            <h2
              id="discover-circles-heading"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              Discover Circles
            </h2>
          </div>
          <span className="text-sm text-slate-500">
            {availableCircles.length} open to join
          </span>
        </div>

        {availableCircles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <Check size={24} className="mx-auto text-emerald-600" aria-hidden="true" />
            <p className="mt-3 font-semibold text-slate-700">
              You&apos;ve explored every available circle
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Create a new circle and invite your friends to order together.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {availableCircles.map((circle) => {
              const remaining = Math.max(
                0,
                circle.minimumOrderTarget - circle.orderValue,
              );
              const isFull = circle.participants.length >= circle.maxParticipants;

              return (
                <article
                  key={circle.id}
                  className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
                      {circle.category}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                      <Users size={13} aria-hidden="true" />
                      {circle.participants.length}/{circle.maxParticipants}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {circle.name}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                    <MapPin size={15} aria-hidden="true" />
                    {circle.outlet}
                  </p>
                  <p className="mt-3 text-sm text-slate-500">
                    Organized by{" "}
                    <span className="font-semibold text-slate-700">
                      {circle.organizer}
                    </span>
                  </p>

                  <div className="mt-5 flex-1 space-y-4">
                    <CircleProgress circle={circle} />
                    <div className="rounded-xl bg-orange-50/70 p-3.5">
                      <p className="text-xs font-medium text-slate-500">
                        Minimum order target
                      </p>
                      <p className="mt-1 font-bold text-slate-900">
                        {formatCurrency(circle.minimumOrderTarget)}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-orange-700">
                        {remaining > 0
                          ? `${formatCurrency(remaining)} more to unlock the group deal`
                          : "Group deal unlocked"}
                      </p>
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock3 size={14} aria-hidden="true" />
                      Order by {formatDeadline(circle.deadline)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isFull}
                    onClick={() => joinCircle(circle.id)}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    <Plus size={16} aria-hidden="true" />
                    {isFull ? "Circle is full" : "Join circle"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeModal();
          }}
        >
          {modal.type === "create" ? (
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="create-circle-title"
              className="max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="create-circle-title"
                    className="text-xl font-bold text-slate-900"
                  >
                    Create a circle
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Start a group order and invite your campus community.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close dialog"
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleCreateCircle} className="mt-6 space-y-4">
                <label className="block text-sm font-semibold text-slate-700">
                  Circle name
                  <input
                    required
                    maxLength={60}
                    name="name"
                    placeholder="e.g. Friday Lunch Crew"
                    className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </label>
                <label className="block text-sm font-semibold text-slate-700">
                  Food outlet
                  <input
                    required
                    maxLength={60}
                    name="outlet"
                    placeholder="e.g. Campus Cafe"
                    className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold text-slate-700">
                    Food category
                    <select
                      name="category"
                      defaultValue="Meals"
                      className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-800 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                    >
                      {foodCategories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-semibold text-slate-700">
                    Maximum participants
                    <input
                      required
                      type="number"
                      min="2"
                      max="100"
                      step="1"
                      name="maxParticipants"
                      defaultValue="6"
                      className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm font-normal text-slate-900 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                    />
                  </label>
                </div>
                <label className="block text-sm font-semibold text-slate-700">
                  Order deadline
                  <input
                    required
                    type="datetime-local"
                    min={formatDateTimeInput(now)}
                    name="deadline"
                    defaultValue={formatDateTimeInput(dateInDays(1, 18))}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-900 outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                  />
                </label>
                {formError && (
                  <p role="alert" className="text-sm font-medium text-rose-600">
                    {formError}
                  </p>
                )}
                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                  >
                    <Plus size={16} aria-hidden="true" />
                    Create circle
                  </button>
                </div>
              </form>
            </section>
          ) : (
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="circle-details-title"
              className="max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
            >
              {selectedCircle && (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                        {selectedCircle.category}
                      </span>
                      <h2
                        id="circle-details-title"
                        className="mt-3 text-xl font-bold text-slate-900"
                      >
                        {selectedCircle.name}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                        <MapPin size={15} aria-hidden="true" />
                        {selectedCircle.outlet}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={closeModal}
                      aria-label="Close dialog"
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X size={18} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-6 rounded-xl bg-slate-50 p-4">
                    <CircleProgress circle={selectedCircle} />
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-slate-500">Current order</p>
                        <p className="mt-1 font-bold text-slate-900">
                          {formatCurrency(selectedCircle.orderValue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Group target</p>
                        <p className="mt-1 font-bold text-slate-900">
                          {formatCurrency(selectedCircle.minimumOrderTarget)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Group savings</p>
                        <p className="mt-1 font-bold text-emerald-700">
                          {formatCurrency(calculateSavings(selectedCircle))}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Order deadline</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {formatDeadline(selectedCircle.deadline)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-bold text-slate-900">Participants</h3>
                      <span className="text-sm text-slate-500">
                        {selectedCircle.participants.length} of{" "}
                        {selectedCircle.maxParticipants}
                      </span>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {selectedCircle.participants.map((participant, index) => (
                        <li
                          key={`${selectedCircle.id}-${participant}-${index}`}
                          className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5"
                        >
                          <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                              {participant.slice(0, 1)}
                            </span>
                            {participant}
                          </span>
                          {participant === selectedCircle.organizer && (
                            <span className="text-xs font-medium text-slate-400">
                              Organizer
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 flex items-center gap-2 rounded-xl bg-orange-50 p-3.5 text-sm text-orange-900">
                    <Wallet
                      size={17}
                      className="shrink-0 text-orange-600"
                      aria-hidden="true"
                    />
                    <span>
                      Suggested contribution:{" "}
                      <strong>{formatCurrency(selectedCircle.contribution)}</strong>{" "}
                      per participant.
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={closeModal}
                    className="mt-5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    Close details
                  </button>
                </>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default SyncCircles;
