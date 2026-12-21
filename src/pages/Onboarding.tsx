import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GraduationCap, ArrowRight } from "lucide-react";
import { campuses, foodPreferences, validateStudent } from "../data/student";
import { useStudent } from "../hooks/useStudent";

function Onboarding() {
  const { profile, saveProfile } = useStudent();
  const navigate = useNavigate();
  const [name, setName] = useState(profile?.displayName ?? "");
  const [campusId, setCampusId] = useState(profile?.campusId ?? "");
  const [email, setEmail] = useState(profile?.email ?? "");
  const [preferences, setPreferences] = useState<string[]>(profile?.foodPreferences ?? []);
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = { id: "student-demo", displayName: name.trim(), campusId, email: email.trim() || null, foodPreferences: preferences };
    const validation = validateStudent(value);
    if (validation) { setError(validation); return; }
    if (saveProfile(value)) navigate("/");
  }
  function toggle(preference: string) {
    setPreferences((current) => preference === "No preference" ? (current.includes(preference) ? [] : [preference]) : current.includes(preference) ? current.filter((item) => item !== preference) : [...current.filter((item) => item !== "No preference"), preference]);
  }
  return <div className="mx-auto w-full max-w-3xl space-y-6"><header><p className="text-sm font-semibold text-orange-600">Welcome to CampusSync</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Set up your student profile</h1><p className="mt-2 text-sm text-slate-500">Choose a sample campus and tell us what you like. Your demo profile lasts for this session.</p></header>
    <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><span className="inline-flex rounded-xl bg-orange-100 p-3 text-orange-600"><GraduationCap size={23} /></span>
      <label className="block text-sm font-semibold text-slate-700">Name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 font-normal outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" placeholder="Your name" /></label>
      <label className="block text-sm font-semibold text-slate-700">Campus<select value={campusId} onChange={(e) => setCampusId(e.target.value)} required className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 font-normal outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"><option value="">Choose a sample campus</option>{campuses.map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}</select></label>
      <label className="block text-sm font-semibold text-slate-700">Email <span className="font-normal text-slate-400">(optional)</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 font-normal outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" placeholder="you@example.com" /></label>
      <fieldset><legend className="text-sm font-semibold text-slate-700">Food preferences</legend><p className="mt-1 text-xs text-slate-500">Select all that apply.</p><div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">{foodPreferences.map((item) => <label key={item} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-sm text-slate-700"><input type="checkbox" checked={preferences.includes(item)} onChange={() => toggle(item)} className="accent-orange-500" />{item}</label>)}</div></fieldset>
      {error && <p role="alert" className="text-sm font-semibold text-rose-600">{error}</p>}
      <div className="flex flex-wrap gap-3"><button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white hover:bg-orange-600">Save and view Dashboard <ArrowRight size={16} /></button><Link to="/" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-500 hover:bg-slate-50">Back to Dashboard</Link></div>
    </form></div>;
}
export default Onboarding;
