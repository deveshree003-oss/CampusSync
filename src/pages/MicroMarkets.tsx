import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  ArrowRight, BadgePercent, CheckCircle2, Clock3, Coffee, Cookie, GraduationCap,
  Minus, Package, Pencil, Plus, Search, ShoppingBag, ShoppingCart, Star, Store,
  Trash2, Users, X, type LucideIcon,
} from "lucide-react";

type Category = "Food & Snacks" | "Beverages" | "Stationery" | "Student Businesses";
type Product = {
  id: number; name: string; vendor: string; category: Category; price: number;
  rating: number; available: boolean; deal?: boolean;
};
type Vendor = { name: string; category: string; rating: number; hours: string; student?: boolean };

const categories: ("All" | Category)[] = ["All", "Food & Snacks", "Beverages", "Stationery", "Student Businesses"];
const categoryStyle: Record<Category, { icon: LucideIcon; gradient: string; tone: string }> = {
  "Food & Snacks": { icon: Cookie, gradient: "from-orange-100 via-amber-50 to-white", tone: "text-orange-600" },
  Beverages: { icon: Coffee, gradient: "from-sky-100 via-cyan-50 to-white", tone: "text-sky-700" },
  Stationery: { icon: Pencil, gradient: "from-violet-100 via-purple-50 to-white", tone: "text-violet-700" },
  "Student Businesses": { icon: GraduationCap, gradient: "from-emerald-100 via-lime-50 to-white", tone: "text-emerald-700" },
};
const vendors: Vendor[] = [
  { name: "Campus Cafe", category: "Food & Snacks", rating: 4.8, hours: "8:00 AM – 8:00 PM" },
  { name: "Grounds Coffee", category: "Beverages", rating: 4.7, hours: "9:00 AM – 7:00 PM" },
  { name: "The Study Shelf", category: "Stationery", rating: 4.6, hours: "10:00 AM – 6:00 PM" },
  { name: "The Student Oven", category: "Student-run bakery", rating: 4.9, hours: "11:00 AM – 5:00 PM", student: true },
];
const products: Product[] = [
  { id: 1, name: "Samosa Snack Box", vendor: "Campus Cafe", category: "Food & Snacks", price: 65, rating: 4.8, available: true, deal: true },
  { id: 2, name: "Paneer Wrap", vendor: "Campus Cafe", category: "Food & Snacks", price: 110, rating: 4.7, available: true },
  { id: 3, name: "Cold Coffee", vendor: "Grounds Coffee", category: "Beverages", price: 85, rating: 4.8, available: true, deal: true },
  { id: 4, name: "Masala Chai", vendor: "Grounds Coffee", category: "Beverages", price: 30, rating: 4.6, available: true },
  { id: 5, name: "A5 Study Notebook", vendor: "The Study Shelf", category: "Stationery", price: 90, rating: 4.7, available: true },
  { id: 6, name: "Highlighter Set", vendor: "The Study Shelf", category: "Stationery", price: 120, rating: 4.5, available: false },
  { id: 7, name: "Chocolate Brownie", vendor: "The Student Oven", category: "Student Businesses", price: 70, rating: 4.9, available: true, deal: true },
  { id: 8, name: "Banana Bread Slice", vendor: "The Student Oven", category: "Student Businesses", price: 60, rating: 4.8, available: true },
];
const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href]');
      if (!items.length) { event.preventDefault(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", handleKey);
    return () => { document.removeEventListener("keydown", handleKey); previous?.focus(); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="market-modal-title" tabIndex={-1} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl outline-none sm:p-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <h2 id="market-modal-title" className="text-xl font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function MicroMarkets() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | Category>("All");
  const [vendorFilter, setVendorFilter] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<number, number>>({});
  const [modal, setModal] = useState<"cart" | "seller" | null>(null);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const productSection = useRef<HTMLElement>(null);
  const normalizedQuery = query.trim().toLowerCase();
  const filteredProducts = products.filter((product) =>
    (category === "All" || product.category === category) &&
    (!vendorFilter || product.vendor === vendorFilter) &&
    (!normalizedQuery || `${product.name} ${product.vendor}`.toLowerCase().includes(normalizedQuery)),
  );
  const matchingVendors = vendors.filter((vendor) => !normalizedQuery || vendor.name.toLowerCase().includes(normalizedQuery));
  const cartItems = products.filter((product) => (cart[product.id] ?? 0) > 0);
  const cartCount = cartItems.reduce((sum, product) => sum + cart[product.id], 0);
  const total = cartItems.reduce((sum, product) => sum + product.price * cart[product.id], 0);
  const overview = [
    { title: "Active Vendors", value: vendors.length, note: "Across campus", icon: Store, tone: "bg-orange-100 text-orange-600" },
    { title: "Available Products", value: products.filter((product) => product.available).length, note: "Ready to shop", icon: Package, tone: "bg-sky-100 text-sky-700" },
    { title: "Student Businesses", value: vendors.filter((vendor) => vendor.student).length, note: "Made by students", icon: Users, tone: "bg-violet-100 text-violet-700" },
    { title: "Exclusive Deals", value: products.filter((product) => product.deal && product.available).length, note: "Campus-only finds", icon: BadgePercent, tone: "bg-emerald-100 text-emerald-700" },
  ];

  function changeQuantity(product: Product, change: number) {
    if (change > 0 && !product.available) return;
    setCart((current) => {
      const quantity = Math.max(0, (current[product.id] ?? 0) + change);
      const next = { ...current };
      if (quantity === 0) delete next[product.id]; else next[product.id] = quantity;
      return next;
    });
  }
  function placeOrder() {
    if (!cartItems.length || cartItems.some((product) => !product.available)) return;
    setCart({});
    setModal(null);
    setMessage(`Your sample order for ${money(total)} is confirmed. No payment was taken.`);
  }
  function submitSeller(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("business") ?? "").trim();
    const selectedCategory = String(form.get("category") ?? "").trim();
    const contact = String(form.get("contact") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    if (!name || !selectedCategory || !contact || !description) {
      setFormError("Please complete all fields with non-empty details.");
      return;
    }
    setFormError("");
    setModal(null);
    setMessage(`Thanks! The sample seller registration for ${name} has been submitted.`);
  }
  function viewStore(vendor: Vendor) {
    setVendorFilter(vendor.name);
    setCategory("All");
    setQuery("");
    productSection.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <header className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-medium text-orange-600">Your campus marketplace</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">MicroMarkets</h1>
          <p className="mt-2 text-sm text-slate-500">Discover local. Support students. Shop smarter.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => { setFormError(""); setModal("seller"); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"><Store size={17} className="text-orange-500" />Become a Seller</button>
          <button type="button" onClick={() => setModal("cart")} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"><ShoppingCart size={17} />Cart <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">{cartCount}</span></button>
        </div>
      </header>

      {message && <div role="status" className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"><span className="flex gap-2"><CheckCircle2 size={18} className="shrink-0" />{message}</span><button type="button" onClick={() => setMessage("")} aria-label="Dismiss confirmation"><X size={17} /></button></div>}

      <div className="relative">
        <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search products and vendors" placeholder="Search products and vendors..." className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm text-slate-800 shadow-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" />
      </div>

      <section aria-label="Marketplace overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {overview.map(({ title, value, note, icon: Icon, tone }) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><span className={`inline-flex rounded-xl p-3 ${tone}`}><Icon size={21} /></span><p className="mt-5 text-2xl font-bold text-slate-900">{value}</p><h2 className="mt-1 text-sm font-semibold text-slate-700">{title}</h2><p className="mt-1 text-xs text-slate-400">{note}</p></article>)}
      </section>

      <section ref={productSection} aria-labelledby="market-products" className="scroll-mt-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-medium text-orange-600">Find your next favourite</p><h2 id="market-products" className="mt-1 text-xl font-bold text-slate-900">Explore the marketplace</h2><p className="mt-1 text-sm text-slate-500">Everyday essentials and local finds, right on campus.</p></div><span className="text-sm text-slate-500">{filteredProducts.length} products</span></div>
        <div className="flex flex-wrap gap-2" aria-label="Product categories">
          {categories.map((item) => <button type="button" key={item} onClick={() => setCategory(item)} aria-pressed={category === item} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${category === item ? "bg-orange-500 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-orange-50 hover:text-orange-600"}`}>{item}</button>)}
        </div>
        {vendorFilter && <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">Showing products from <strong>{vendorFilter}</strong><button type="button" onClick={() => setVendorFilter(null)} className="font-semibold text-orange-600 underline">Clear store</button></div>}
        {filteredProducts.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No products match your search and filters. Try another search or category.</div> : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {filteredProducts.map((product) => {
            const { icon: Icon, gradient, tone } = categoryStyle[product.category];
            return <article key={product.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className={`relative flex h-36 items-center justify-center bg-gradient-to-br ${gradient}`}><span className={`rounded-2xl bg-white/80 p-4 shadow-sm ${tone}`}><Icon size={32} strokeWidth={1.7} aria-hidden="true" /></span>{product.deal && <span className="absolute left-4 top-4 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-orange-700">Campus deal</span>}<span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700"><Star size={13} className="fill-amber-400 text-amber-400" />{product.rating.toFixed(1)}</span></div>
              <div className="flex flex-1 flex-col p-5"><div className="flex items-start justify-between gap-2"><div><h3 className="font-bold text-slate-900">{product.name}</h3><p className="mt-1 text-sm text-slate-500">{product.vendor}</p></div><span className="shrink-0 font-bold text-slate-900">{money(product.price)}</span></div><p className={`mt-4 text-xs font-semibold ${product.available ? "text-emerald-700" : "text-slate-400"}`}>{product.available ? "● Available" : "● Unavailable"}</p><button type="button" disabled={!product.available} onClick={() => changeQuantity(product, 1)} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"><ShoppingBag size={16} />{product.available ? (cart[product.id] ? `Add another (${cart[product.id]} in cart)` : "Add to Cart") : "Unavailable"}</button></div>
            </article>;
          })}
        </div>}
      </section>

      <section aria-labelledby="featured-vendors" className="space-y-4"><div><p className="text-sm font-medium text-sky-700">Meet your neighbours</p><h2 id="featured-vendors" className="mt-1 text-xl font-bold text-slate-900">Featured vendors</h2><p className="mt-1 text-sm text-slate-500">Support the people behind your campus favourites.</p></div>
        {matchingVendors.length === 0 ? <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">No vendors match your search.</p> : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{matchingVendors.map((vendor) => <article key={vendor.name} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><span className="rounded-xl bg-orange-100 p-3 text-orange-600"><Store size={21} /></span><span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700"><Star size={14} className="fill-amber-400 text-amber-400" />{vendor.rating.toFixed(1)}</span></div><h3 className="mt-4 font-bold text-slate-900">{vendor.name}</h3><p className="mt-1 text-sm text-slate-500">{vendor.category}</p><p className="mt-4 flex flex-1 items-center gap-1.5 text-xs text-slate-500"><Clock3 size={14} />{vendor.hours}</p><button type="button" onClick={() => viewStore(vendor)} className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-orange-200 px-4 py-2.5 text-sm font-semibold text-orange-600 transition hover:bg-orange-50">View Store <ArrowRight size={16} /></button></article>)}</div>}
      </section>

      {modal === "cart" && <Modal title="Your cart" onClose={() => setModal(null)}>
        {cartItems.length === 0 ? <div className="py-10 text-center"><ShoppingCart size={30} className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-700">Your cart is empty</p><p className="mt-1 text-sm text-slate-500">Explore the marketplace to find something you like.</p></div> : <><div className="divide-y divide-slate-100">{cartItems.map((product) => <div key={product.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-semibold text-slate-900">{product.name}</p><p className="mt-1 text-xs text-slate-500">{product.vendor} · {money(product.price)} each</p></div><div className="flex items-center gap-2"><button type="button" onClick={() => changeQuantity(product, -1)} aria-label={`Decrease ${product.name} quantity`} className="rounded-lg border border-slate-200 p-1.5 text-slate-600"><Minus size={15} /></button><span className="min-w-5 text-center text-sm font-semibold">{cart[product.id]}</span><button type="button" onClick={() => changeQuantity(product, 1)} disabled={!product.available} aria-label={`Increase ${product.name} quantity`} className="rounded-lg border border-slate-200 p-1.5 text-slate-600"><Plus size={15} /></button><button type="button" onClick={() => changeQuantity(product, -cart[product.id])} aria-label={`Remove ${product.name}`} className="ml-1 rounded-lg p-1.5 text-slate-400 hover:text-rose-600"><Trash2 size={17} /></button></div></div>)}</div><div className="flex justify-between border-t border-slate-200 pt-4 font-bold text-slate-900"><span>Total</span><span>{money(total)}</span></div><button type="button" onClick={placeOrder} disabled={cartItems.some((product) => !product.available)} className="mt-5 w-full rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:bg-slate-200 disabled:text-slate-500">Place sample order</button><p className="mt-2 text-center text-xs text-slate-400">This is a simulation. No payment will be taken.</p></>}
      </Modal>}
      {modal === "seller" && <Modal title="Become a Seller" onClose={() => setModal(null)}><p className="mt-4 text-sm text-slate-500">Tell us about your student business.</p><form onSubmit={submitSeller} className="mt-4 space-y-4">
        <label className="block text-sm font-semibold text-slate-700">Business name<input name="business" required className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" placeholder="Your business name" /></label>
        <label className="block text-sm font-semibold text-slate-700">Category<select name="category" required defaultValue="" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"><option value="" disabled>Select a category</option>{categories.filter((item) => item !== "All").map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label className="block text-sm font-semibold text-slate-700">Contact details<input name="contact" required className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" placeholder="Email or phone number" /></label>
        <label className="block text-sm font-semibold text-slate-700">Description<textarea name="description" required rows={3} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" placeholder="What do you sell?" /></label>
        {formError && <p role="alert" className="text-sm font-medium text-rose-600">{formError}</p>}
        <button type="submit" className="w-full rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white hover:bg-orange-600">Submit registration</button>
        <p className="text-center text-xs text-slate-400">This registration is a simulation.</p>
      </form></Modal>}
    </div>
  );
}

export default MicroMarkets;
