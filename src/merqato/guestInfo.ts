import type { Business, GuestInfo } from "./types";

const EMPTY: GuestInfo = {
  stayTitle: "", stayNotes: "", experiencesTitle: "", experiences: [], services: [], bookingNote: "",
  arrivalIntro: "", arrival: [], included: "", websiteUrl: "",
  googleScore: "", googleCount: "", bookingScore: "", bookingCount: "", bookingCategories: [],
};

export function guestInfo(business: Business): GuestInfo {
  return { ...EMPTY, ...business.guestInfo };
}

/** What a guest can ask for on the booking page. Until a business has its own list, what suits its kind. */
export function bookingServices(business: Business): string[] {
  const own = guestInfo(business).services.map((service) => service.name.trim()).filter(Boolean);
  if (own.length) return own;
  if (business.features.includes("spa")) return ["Spa treatment", "Dinner reservation", "Island tour"];
  if (business.features.includes("tours")) return ["Island tour", "Snorkelling", "Dinner reservation"];
  return ["Reservation", "Appointment", "Guest service"];
}
