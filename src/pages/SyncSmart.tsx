import { useState } from "react";
import {
  BadgePercent,
  Check,
  Cookie,
  Coffee,
  Leaf,
  Search,
  ShoppingBasket,
  ShoppingCart,
  Star,
  TrendingDown,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";

type FoodCategory = "Snacks" | "Meals" | "Beverages" | "Healthy" | "Combos";
type CategoryFilter = "All" | FoodCategory;

type FoodItem = {
  id: number;
  name: string;
  restaurant: string;
  category: FoodCategory;
  price: number;
  rating: number;
  estimatedSavings: number;
  recommendationReason: string;
  description: string;
  groupDiscountPercent: number | null;
  groupSize: number | null;
};

const categories: FoodCategory[] = [
  "Snacks",
  "Meals",
  "Beverages",
  "Healthy",
  "Combos",
];

const categoryStyles: Record<
  FoodCategory,
  { icon: LucideIcon; placeholder: string; iconTone: string }
> = {
  Snacks: {
    icon: Cookie,
    placeholder: "from-amber-100 via-orange-50 to-white",
    iconTone: "bg-white/80 text-amber-700",
  },
  Meals: {
    icon: Utensils,
    placeholder: "from-orange-100 via-rose-50 to-white",
    iconTone: "bg-white/80 text-orange-600",
  },
  Beverages: {
    icon: Coffee,
    placeholder: "from-sky-100 via-cyan-50 to-white",
    iconTone: "bg-white/80 text-sky-700",
  },
  Healthy: {
    icon: Leaf,
    placeholder: "from-emerald-100 via-lime-50 to-white",
    iconTone: "bg-white/80 text-emerald-700",
  },
  Combos: {
    icon: ShoppingBasket,
    placeholder: "from-violet-100 via-fuchsia-50 to-white",
    iconTone: "bg-white/80 text-violet-700",
  },
};

const foodItems: FoodItem[] = [
  {
    id: 1,
    name: "Masala Dosa",
    restaurant: "Campus Cafe",
    category: "Meals",
    price: 120,
    rating: 4.8,
    estimatedSavings: 35,
    recommendationReason: "Best value",
    description: "Crispy dosa with spiced potato, chutney, and sambar.",
    groupDiscountPercent: 15,
    groupSize: 3,
  },
  {
    id: 2,
    name: "Paneer Tikka Wrap",
    restaurant: "The Noodle Bowl",
    category: "Combos",
    price: 160,
    rating: 4.7,
    estimatedSavings: 25,
    recommendationReason: "Popular with students",
    description: "Smoky paneer, crunchy greens, and mint yogurt dressing.",
    groupDiscountPercent: 10,
    groupSize: 4,
  },
  {
    id: 3,
    name: "Garden Power Bowl",
    restaurant: "Green Market",
    category: "Healthy",
    price: 190,
    rating: 4.9,
    estimatedSavings: 40,
    recommendationReason: "Healthy pick",
    description: "Seasonal vegetables, grains, and house-made lemon dressing.",
    groupDiscountPercent: 12,
    groupSize: 3,
  },
  {
    id: 4,
    name: "Cold Coffee",
    restaurant: "Grounds Coffee",
    category: "Beverages",
    price: 95,
    rating: 4.6,
    estimatedSavings: 20,
    recommendationReason: "Student favorite",
    description: "Chilled coffee blended smooth, topped with a little foam.",
    groupDiscountPercent: null,
    groupSize: null,
  },
  {
    id: 5,
    name: "Samosa Snack Box",
    restaurant: "Campus Cafe",
    category: "Snacks",
    price: 75,
    rating: 4.5,
    estimatedSavings: 15,
    recommendationReason: "Under ₹100",
    description: "Two warm samosas served with tamarind and mint chutney.",
    groupDiscountPercent: null,
    groupSize: null,
  },
  {
    id: 6,
    name: "Thali + Chai Combo",
    restaurant: "The Campus Kitchen",
    category: "Combos",
    price: 220,
    rating: 4.8,
    estimatedSavings: 55,
    recommendationReason: "Great group deal",
    description: "A filling daily thali paired with freshly brewed masala chai.",
    groupDiscountPercent: 18,
    groupSize: 5,
  },
  {
    id: 7,
    name: "Fruit & Yogurt Cup",
    restaurant: "Green Market",
    category: "Healthy",
    price: 110,
    rating: 4.4,
    estimatedSavings: 18,
    recommendationReason: "Light and fresh",
    description: "Cut seasonal fruit with cool yogurt and a honey drizzle.",
    groupDiscountPercent: null,
    groupSize: null,
  },
  {
    id: 8,
    name: "Ginger Masala Chai",
    restaurant: "Grounds Coffee",
    category: "Beverages",
    price: 35,
    rating: 4.7,
    estimatedSavings: 10,
    recommendationReason: "Best under ₹50",
    description: "Fresh ginger and warming spices in a comforting cup of chai.",
    groupDiscountPercent: null,
    groupSize: null,
  },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function RecommendationCard({
  item,
  onAddToCart,
  cartQuantity,
}: {
  item: FoodItem;
  onAddToCart: (itemId: number) => void;
  cartQuantity: number;
}) {
  const { icon: Icon, placeholder, iconTone } = categoryStyles[item.category];

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div
        className={`relative flex h-40 items-center justify-center bg-gradient-to-br ${placeholder}`}
        aria-hidden="true"
      >
        <div className="absolute left-5 top-5 h-16 w-16 rounded-full border border-white/70 bg-white/30" />
        <div className="absolute bottom-4 right-8 h-10 w-10 rounded-full border border-white/80 bg-white/40" />
        <div className={`relative rounded-2xl p-5 shadow-sm ${iconTone}`}>
          <Icon size={34} strokeWidth={1.7} />
        </div>
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-sm">
          {item.category}
        </span>
        <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-xs font-semibold text-slate-700 shadow-sm">
          <Star size={13} className="fill-amber-400 text-amber-400" />
          {item.rating.toFixed(1)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold text-slate-900">
              {item.name}
            </h3>
            <p className="mt-1 text-sm text-slate-500">{item.restaurant}</p>
          </div>
          <span className="shrink-0 text-lg font-bold text-slate-900">
            {formatCurrency(item.price)}
          </span>
        </div>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-500">
          {item.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">
            {item.recommendationReason}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <TrendingDown size={14} aria-hidden="true" />
            Save {formatCurrency(item.estimatedSavings)}
          </span>
        </div>

        {item.groupDiscountPercent !== null && item.groupSize !== null && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-sky-50 px-3 py-2 text-xs font-medium text-sky-800">
            <BadgePercent size={15} className="shrink-0" aria-hidden="true" />
            {item.groupDiscountPercent}% off when {item.groupSize}+ order
            together
          </div>
        )}

        <button
          type="button"
          onClick={() => onAddToCart(item.id)}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        >
          {cartQuantity > 0 ? (
            <>
              <Check size={16} aria-hidden="true" />
              Add another ({cartQuantity} in cart)
            </>
          ) : (
            <>
              <ShoppingCart size={16} aria-hidden="true" />
              Add to cart
            </>
          )}
        </button>
      </div>
    </article>
  );
}

function SyncSmart() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("All");
  const [budgetInput, setBudgetInput] = useState("250");
  const [cart, setCart] = useState<Record<number, number>>({});

  const cartCount = Object.values(cart).reduce(
    (total, quantity) => total + quantity,
    0,
  );
  const budgetAmount = Number(budgetInput);
  const isBudgetValid =
    budgetInput.trim() !== "" &&
    Number.isSafeInteger(budgetAmount) &&
    budgetAmount >= 0;
  const normalizedSearch = search.trim().toLowerCase();
  const recommendations = foodItems.filter((item) => {
    const matchesSearch =
      !normalizedSearch ||
      `${item.name} ${item.restaurant} ${item.category} ${item.recommendationReason}`
        .toLowerCase()
        .includes(normalizedSearch);
    const matchesCategory =
      activeCategory === "All" || item.category === activeCategory;
    const matchesBudget = isBudgetValid && item.price <= budgetAmount;

    return matchesSearch && matchesCategory && matchesBudget;
  });
  const highestSavings = recommendations.reduce(
    (highest, item) => Math.max(highest, item.estimatedSavings),
    0,
  );
  const bestGroupDiscount = recommendations.reduce(
    (highest, item) =>
      Math.max(highest, item.groupDiscountPercent ?? 0),
    0,
  );

  function addToCart(itemId: number) {
    setCart((current) => ({
      ...current,
      [itemId]: (current[itemId] ?? 0) + 1,
    }));
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-medium text-slate-500">
            Smart picks for your campus
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            SyncSmart
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Smart food choices. Better savings.
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
          <label className="relative min-w-0 flex-1 lg:w-72 lg:flex-none">
            <span className="sr-only">Search food or restaurants</span>
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search food or restaurants"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
            />
          </label>
          <div
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm"
            aria-label={`${cartCount} items in cart`}
          >
            <ShoppingCart size={17} className="text-orange-500" aria-hidden="true" />
            Cart
            <span className="min-w-5 rounded-full bg-orange-100 px-1.5 py-0.5 text-center text-xs font-bold text-orange-700">
              {cartCount}
            </span>
          </div>
        </div>
      </header>

      <section
        aria-label="Budget suggestions and potential savings"
        className="grid grid-cols-1 gap-5 lg:grid-cols-3"
      >
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="max-w-lg">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-orange-100 p-2 text-orange-600">
                  <Wallet size={19} aria-hidden="true" />
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  Budget-based suggestions
                </h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Set what you can spend, and we&apos;ll find campus picks that
                fit your budget.
              </p>
            </div>
            <label className="block w-full text-sm font-semibold text-slate-700 sm:w-52">
              Available food budget
              <div className="relative mt-2">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                  ₹
                </span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={budgetInput}
                  onChange={(event) => setBudgetInput(event.target.value)}
                  aria-invalid={!isBudgetValid}
                  aria-describedby="budget-suggestion-note"
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-8 pr-3 text-base font-bold text-slate-900 outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-100"
                />
              </div>
            </label>
          </div>
          <p
            id="budget-suggestion-note"
            className={`mt-4 text-sm ${
              isBudgetValid ? "text-slate-500" : "font-medium text-rose-600"
            }`}
            role={isBudgetValid ? undefined : "alert"}
          >
            {isBudgetValid
              ? `${recommendations.length} recommendations fit within ${formatCurrency(
                  budgetAmount,
                )}.`
              : "Enter a non-negative whole-number budget to see suggestions."}
          </p>
        </article>

        <article className="rounded-2xl bg-orange-500 p-5 text-white shadow-sm sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-orange-100">
                Smart savings
              </p>
              <h2 className="mt-1 text-lg font-bold">Spend less, eat well</h2>
            </div>
            <div className="rounded-xl bg-white/15 p-3">
              <BadgePercent size={21} aria-hidden="true" />
            </div>
          </div>
          <p className="mt-5 text-sm text-orange-100">
            Potential savings on matching picks
          </p>
          <p className="mt-1 text-3xl font-bold">
            Up to {formatCurrency(highestSavings)}
          </p>
          <p className="mt-3 rounded-xl bg-white/15 px-3 py-2 text-sm text-white">
            {bestGroupDiscount > 0
              ? `Group orders unlock up to ${bestGroupDiscount}% off.`
              : "Adjust your budget or filters to find group-order deals."}
          </p>
        </article>
      </section>

      <section aria-label="Food category filters">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold text-slate-600">
            Categories
          </span>
          {(["All", ...categories] as const).map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={activeCategory === category}
              onClick={() => setActiveCategory(category)}
              className={`rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                activeCategory === category
                  ? "bg-orange-500 text-white shadow-sm"
                  : "bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 hover:bg-orange-50 hover:text-orange-600"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="recommendations-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-orange-600">
              Picked for your budget and taste
            </p>
            <h2
              id="recommendations-heading"
              className="mt-1 text-xl font-bold text-slate-900"
            >
              Smart recommendations
            </h2>
          </div>
          <span className="text-sm text-slate-500">
            {recommendations.length}{" "}
            {recommendations.length === 1 ? "option" : "options"}
          </span>
        </div>

        {recommendations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-500">
              <Search size={21} aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-bold text-slate-900">
              No matching food options
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              {isBudgetValid
                ? "Try a higher budget, another category, or a different search."
                : "Enter a valid budget to see affordable recommendations."}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setActiveCategory("All");
              }}
              className="mt-4 rounded-lg px-3 py-2 text-sm font-semibold text-orange-600 transition hover:bg-orange-50"
            >
              Clear search and category
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {recommendations.map((item) => (
              <RecommendationCard
                key={item.id}
                item={item}
                onAddToCart={addToCart}
                cartQuantity={cart[item.id] ?? 0}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default SyncSmart;
