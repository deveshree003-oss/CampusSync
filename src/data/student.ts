import type { StudentProfile } from "../types/student";

export const campuses = [{ id: "central", name: "Central Campus" }, { id: "north", name: "North Campus" }, { id: "south", name: "South Campus" }] as const;
export const foodPreferences = ["Vegetarian", "Vegan", "Jain", "No nuts", "No dairy", "No preference"] as const;

export function validateStudent(profile: StudentProfile): string | null {
  if (!profile.displayName.trim() || profile.displayName.trim().length > 80) return "Enter a name of up to 80 characters.";
  if (!campuses.some((campus) => campus.id === profile.campusId)) return "Select a campus.";
  if (profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) return "Enter a valid email address or leave it blank.";
  if (!profile.foodPreferences.length || profile.foodPreferences.some((value) => !foodPreferences.some((item) => item === value)) || (profile.foodPreferences.includes("No preference") && profile.foodPreferences.length > 1)) return "Select at least one valid food preference; use No preference on its own.";
  return null;
}
