import { useState } from "react";
import { useAcademic } from "../hooks/useAcademic";
import { useCurrentTime } from "../hooks/useCurrentTime";
import { deliverySlots, forecastSamples } from "../data/prototype";
import {
  ArrowUpRight,
  BadgePercent,
  Bell,
  Bookmark,
  CalendarDays,
  Check,
  CheckCheck,
  Clock3,
  MapPin,
  Megaphone,
  Tag,
  Utensils,
  type LucideIcon,
} from "lucide-react";

type FeedFilter = "All" | "Events" | "Food Deals" | "Announcements";
type Priority = "High" | "Medium" | "Low";

type CampusEvent = {
  id: string;
  title: string;
  date: Date;
  time: string;
  location: string;
  category: string;
  description: string;
};

type FoodDeal = {
  id: string;
  vendor: string;
  offer: string;
  description: string;
  location: string;
  validUntil: string;
};

type FoodSpecial = {
  id: string;
  name: string;
  vendor: string;
  description: string;
  price: number;
};

type Announcement = {
  id: string;
  title: string;
  message: string;
  createdAt: Date;
  priority: Priority;
};

type SampleData = {
  events: CampusEvent[];
  deals: FoodDeal[];
  specials: FoodSpecial[];
  announcements: Announcement[];
};

function createSampleData(): SampleData {
  const now = new Date();
  const dateInDays = (days: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12);

  return {
    events: [
      {
        id: "winter-market",
        title: "Winter Night Market",
        date: dateInDays(1),
        time: "5:00 PM – 9:00 PM",
        location: "Central Quadrangle",
        category: "Campus life",
        description:
          "Discover student makers, live music, and cozy bites from campus vendors.",
      },
      {
        id: "open-mic",
        title: "Open Mic on the Lawn",
        date: dateInDays(3),
        time: "6:30 PM – 8:00 PM",
        location: "Student Union Lawn",
        category: "Arts & culture",
        description:
          "Bring a song, poem, or just a friend for an evening of student performances.",
      },
      {
        id: "wellness-walk",
        title: "Finals Week Wellness Walk",
        date: dateInDays(5),
        time: "8:00 AM – 9:00 AM",
        location: "Meet at the Library Steps",
        category: "Wellness",
        description:
          "Take a study break and join a relaxed, guided walk around campus.",
      },
    ],
    deals: [
      {
        id: "noodle-combo",
        vendor: "The Noodle Bowl",
        offer: "20% off",
        description: "Save on any noodle bowl and drink combo.",
        location: "Student Union, Level 1",
        validUntil: "Today, 7:00 PM",
      },
      {
        id: "coffee-hour",
        vendor: "Grounds Coffee",
        offer: "Buy 1, get 1",
        description: "A second hot coffee is on the house.",
        location: "North Library",
        validUntil: "Today, 4:00 PM",
      },
      {
        id: "market-meal",
        vendor: "Green Market",
        offer: "₹50 off",
        description: "Get ₹50 off a fresh lunch bowl.",
        location: "Campus Market",
        validUntil: "Today, 3:00 PM",
      },
    ],
    specials: [
      {
        id: "paneer-wrap",
        name: "Paneer tikka wrap",
        vendor: "The Campus Kitchen",
        description: "Fresh off the grill, served with mint chutney.",
        price: 120,
      },
      {
        id: "masala-chai",
        name: "Ginger masala chai",
        vendor: "Grounds Coffee",
        description: "A warm cup brewed with fresh ginger and spices.",
        price: 35,
      },
    ],
    announcements: [
      {
        id: "library-hours",
        title: "Library hours extended for finals",
        message:
          "The main library will stay open until midnight from December 12 through December 20.",
        createdAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
        priority: "High",
      },
      {
        id: "shuttle-route",
        title: "Temporary shuttle route change",
        message:
          "The east gate stop is closed this afternoon. Shuttles will use the science block stop instead.",
        createdAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
        priority: "Medium",
      },
      {
        id: "club-registration",
        title: "Student club registrations are open",
        message:
          "Sign up for spring club activities at the Student Center desk before Friday.",
        createdAt: new Date(now.getTime() - 8 * 60 * 60 * 1000),
        priority: "Low",
      },
    ],
  };
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatEventDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

function formatRelativeTime(date: Date, now: Date) {
  const hoursAgo = Math.max(
    0,
    Math.floor((now.getTime() - date.getTime()) / (60 * 60 * 1000)),
  );
  const value = hoursAgo < 24 ? hoursAgo : Math.floor(hoursAgo / 24);
  const unit = hoursAgo < 24 ? "hour" : "day";
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
    -value,
    unit,
  );
}

function OverviewCard({
  title,
  value,
  note,
  icon: Icon,
  iconTone,
}: {
  title: string;
  value: number;
  note: string;
  icon: LucideIcon;
  iconTone: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className={`rounded-xl p-3 ${iconTone}`}>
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

const filters: FeedFilter[] = [
  "All",
  "Events",
  "Food Deals",
  "Announcements",
];

const priorityStyles: Record<Priority, string> = {
  High: "bg-rose-50 text-rose-700 ring-rose-100",
  Medium: "bg-amber-50 text-amber-800 ring-amber-100",
  Low: "bg-slate-100 text-slate-600 ring-slate-200",
};

function SyncPulse() {
  const now = useCurrentTime();
  const { timetable } = useAcademic();
  const [selectedSlot, setSelectedSlot] = useState("");
  const [confirmedSlot, setConfirmedSlot] = useState("");
  const [sampleData] = useState(createSampleData);
  const [activeFilter, setActiveFilter] = useState<FeedFilter>("All");
  const [savedEvents, setSavedEvents] = useState<Set<string>>(() => new Set());
  const [readAnnouncements, setReadAnnouncements] = useState<Set<string>>(
    () => new Set(),
  );
  const unreadCount = sampleData.announcements.filter(
    (announcement) => !readAnnouncements.has(announcement.id),
  ).length;
  const showEvents = activeFilter === "All" || activeFilter === "Events";
  const showFoodDeals =
    activeFilter === "All" || activeFilter === "Food Deals";
  const showAnnouncements =
    activeFilter === "All" || activeFilter === "Announcements";
  const currentDate = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(now);
  const todayClasses = (timetable?.entries ?? []).filter((entry) => entry.day === weekday).slice().sort((a, b) => a.startTime.localeCompare(b.startTime));

  function toggleSavedEvent(eventId: string) {
    setSavedEvents((current) => {
      const next = new Set(current);
      if (next.has(eventId)) {
        next.delete(eventId);
      } else {
        next.add(eventId);
      }
      return next;
    });
  }

  function markAnnouncementRead(announcementId: string) {
    setReadAnnouncements((current) => new Set(current).add(announcementId));
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-medium text-slate-500">{currentDate}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            SyncPulse
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            What&apos;s happening around your campus?
          </p>
        </div>
        <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm">
          <Bell size={17} className="text-orange-500" aria-hidden="true" />
          {unreadCount} unread announcement{unreadCount === 1 ? "" : "s"}
        </div>
      </header>

      <section aria-label="Forecast and delivery" className="grid gap-5 xl:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><p className="text-sm font-medium text-orange-600">Sample forecast · not live</p><h2 className="mt-1 text-xl font-bold text-slate-900">SyncPredict</h2><p className="mt-1 text-sm text-slate-500">Illustrative campus demand and ordering windows.</p><div className="mt-4 space-y-3">{forecastSamples.map((item) => <div key={item.period} className="rounded-xl bg-slate-50 p-3"><div className="flex flex-wrap justify-between gap-2 text-sm font-semibold text-slate-800"><span>{item.period}</span><span className="text-orange-700">{item.demand}</span></div><p className="mt-1 text-xs text-slate-500">{item.recommendation}</p></div>)}</div></article>
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><p className="text-sm font-medium text-sky-700">Sample availability · not a reservation</p><h2 className="mt-1 text-xl font-bold text-slate-900">Delivery slots</h2><p className="mt-1 text-sm text-slate-500">Choose a demo slot. Your timetable is shown for reference only.</p><div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Sample delivery slots">{deliverySlots.map((slot) => <button key={slot.id} type="button" disabled={!slot.available} aria-pressed={selectedSlot === slot.id} onClick={() => { setSelectedSlot(slot.id); setConfirmedSlot(""); }} className={`rounded-xl border px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${selectedSlot === slot.id ? "border-orange-400 bg-orange-50 text-orange-700" : "border-slate-200 text-slate-600"}`}>{slot.label}{!slot.available && " · Full"}</button>)}</div><button type="button" disabled={!selectedSlot} onClick={() => setConfirmedSlot(selectedSlot)} className="mt-4 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white disabled:bg-slate-200 disabled:text-slate-500">Select demo slot</button>{confirmedSlot && <p role="status" className="mt-2 text-sm text-emerald-700">Selected {deliverySlots.find((slot) => slot.id === confirmedSlot)?.label} for this session. No delivery was booked.</p>}<div className="mt-4 border-t border-slate-100 pt-4"><p className="text-sm font-semibold text-slate-700">Confirmed classes today</p>{!timetable ? <p className="mt-1 text-xs text-slate-500">Confirm a timetable in SyncScan to see it here.</p> : todayClasses.length === 0 ? <p className="mt-1 text-xs text-slate-500">No confirmed classes for {weekday}.</p> : <ul className="mt-2 space-y-1 text-xs text-slate-600">{todayClasses.map((entry) => <li key={entry.id}>{entry.startTime}–{entry.endTime} · {entry.subject}</li>)}</ul>}</div></article>
      </section>

      <section
        aria-label="Campus updates overview"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <OverviewCard
          title="Upcoming Events"
          value={sampleData.events.length}
          note="On the campus calendar"
          icon={CalendarDays}
          iconTone="bg-orange-100 text-orange-600"
        />
        <OverviewCard
          title="Active Food Deals"
          value={sampleData.deals.length}
          note="Available around campus today"
          icon={BadgePercent}
          iconTone="bg-emerald-100 text-emerald-700"
        />
        <OverviewCard
          title="Campus Announcements"
          value={sampleData.announcements.length}
          note={`${unreadCount} unread`}
          icon={Megaphone}
          iconTone="bg-sky-100 text-sky-700"
        />
      </section>

      <section
        aria-label="Filter campus updates"
        className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5"
      >
        <div>
          <h2 className="font-bold text-slate-900">Campus feed</h2>
          <p className="mt-1 text-sm text-slate-500">
            Find events, food updates, and announcements.
          </p>
        </div>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter updates by category"
        >
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              aria-pressed={activeFilter === filter}
              onClick={() => setActiveFilter(filter)}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                activeFilter === filter
                  ? "bg-orange-500 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-orange-600"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </section>

      {showEvents && (
        <section aria-labelledby="events-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-orange-600">
                Make plans
              </p>
              <h2
                id="events-heading"
                className="mt-1 text-xl font-bold text-slate-900"
              >
                Featured campus events
              </h2>
            </div>
            <span className="text-sm text-slate-500">
              {sampleData.events.length} upcoming
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sampleData.events.map((campusEvent) => {
              const isSaved = savedEvents.has(campusEvent.id);

              return (
                <article
                  key={campusEvent.id}
                  className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                      {campusEvent.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleSavedEvent(campusEvent.id)}
                      aria-pressed={isSaved}
                      aria-label={`${isSaved ? "Unsave" : "Save"} ${campusEvent.title}`}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        isSaved
                          ? "bg-orange-50 text-orange-700"
                          : "text-slate-500 hover:bg-orange-50 hover:text-orange-600"
                      }`}
                    >
                      {isSaved ? (
                        <Check size={14} aria-hidden="true" />
                      ) : (
                        <Bookmark size={14} aria-hidden="true" />
                      )}
                      {isSaved ? "Saved" : "Save event"}
                    </button>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">
                    {campusEvent.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-500">
                    {campusEvent.description}
                  </p>
                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
                    <p className="flex items-center gap-2">
                      <CalendarDays
                        size={16}
                        className="shrink-0 text-orange-500"
                        aria-hidden="true"
                      />
                      {formatEventDate(campusEvent.date)}
                      <span className="text-slate-300">·</span>
                      {campusEvent.time}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin
                        size={16}
                        className="shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      {campusEvent.location}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {showFoodDeals && (
        <section aria-labelledby="food-heading" className="space-y-4">
          <div>
            <p className="text-sm font-medium text-emerald-700">
              Good food, better value
            </p>
            <h2
              id="food-heading"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              Food updates
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-slate-900">Available food deals</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Offers available around campus today.
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {sampleData.deals.length} active
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {sampleData.deals.map((deal) => (
                  <div
                    key={deal.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                        <Tag size={17} aria-hidden="true" />
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-emerald-700">
                        {deal.offer}
                      </span>
                    </div>
                    <h4 className="mt-3 font-bold text-slate-900">
                      {deal.vendor}
                    </h4>
                    <p className="mt-1 text-sm text-slate-500">
                      {deal.description}
                    </p>
                    <div className="mt-3 space-y-1.5 text-xs text-slate-500">
                      <p className="flex items-center gap-1.5">
                        <MapPin size={14} aria-hidden="true" />
                        {deal.location}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock3 size={14} aria-hidden="true" />
                        Until {deal.validUntil}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
              <div className="mb-4">
                <h3 className="font-bold text-slate-900">Today&apos;s specials</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Fresh picks from campus kitchens.
                </p>
              </div>
              <div className="space-y-3">
                {sampleData.specials.map((special) => (
                  <div
                    key={special.id}
                    className="flex items-start gap-3 rounded-xl bg-orange-50/70 p-4"
                  >
                    <div className="rounded-lg bg-white p-2 text-orange-600">
                      <Utensils size={17} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-semibold text-slate-900">
                          {special.name}
                        </h4>
                        <span className="shrink-0 text-sm font-bold text-orange-700">
                          {formatCurrency(special.price)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        {special.vendor}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {special.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </section>
      )}

      {showAnnouncements && (
        <section aria-labelledby="announcements-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-sky-700">
                Stay in the loop
              </p>
              <h2
                id="announcements-heading"
                className="mt-1 text-xl font-bold text-slate-900"
              >
                Campus announcements
              </h2>
            </div>
            <span className="text-sm text-slate-500">
              {unreadCount} unread
            </span>
          </div>
          <div className="space-y-3">
            {sampleData.announcements.map((announcement) => {
              const isRead = readAnnouncements.has(announcement.id);

              return (
                <article
                  key={announcement.id}
                  className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                    isRead
                      ? "border-slate-200"
                      : "border-orange-200 ring-1 ring-orange-100"
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 gap-3">
                      <span
                        className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                          isRead ? "bg-slate-300" : "bg-orange-500"
                        }`}
                        aria-label={isRead ? "Read" : "Unread"}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900">
                            {announcement.title}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${priorityStyles[announcement.priority]}`}
                          >
                            {announcement.priority} priority
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {announcement.message}
                        </p>
                        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                          <Clock3 size={14} aria-hidden="true" />
                          {formatRelativeTime(announcement.createdAt, now)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        markAnnouncementRead(announcement.id)
                      }
                      disabled={isRead}
                      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition sm:ml-4 ${
                        isRead
                          ? "cursor-default text-slate-400"
                          : "text-orange-600 hover:bg-orange-50"
                      }`}
                    >
                      <CheckCheck size={16} aria-hidden="true" />
                      {isRead ? "Read" : "Mark as read"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export default SyncPulse;
