/**
 * Cayo Coco Island Glamping's real content: the demo shows it, and `npm run load:cayo-coco` puts it into the account.
 * After that the owner edits it in the dashboard, so changes here no longer reach the real account.
 * Facts, prices, contacts and photos come from https://cayococoisland.com/ and the supplied Booking.com listing.
 */
import type { GuestInfo, RoomType } from "./types";

export const CAYO_COCO_SLUG = "cayo-coco-island-glamping";
/** Short address for Cayo Coco's guest links and for its dedicated access page. */
export const CAYO_COCO_SHORT_SLUG = "cayo-coco";

/** The short Cayo Coco addresses and the old spelling all open the real Cayo Coco account. */
export function resolveBusinessSlug(slug?: string) {
  const clean = slug?.trim().toLowerCase();
  if (!clean) return clean;
  return clean === CAYO_COCO_SHORT_SLUG || clean === "cayococo" ? CAYO_COCO_SLUG : clean;
}

export function isCayoCoco(slug?: string) {
  return resolveBusinessSlug(slug) === CAYO_COCO_SLUG;
}

/** The words on the owner's design of the guest Wi-Fi page. */
export const CAYO_COCO_WIFI = {
  intro: "One-tap connection for guests at Cayo Coco — available resort-wide.",
  button: "Instant Starlink High-Speed Internet",
  status: "High-speed Starlink Wi-Fi active resort-wide",
  note: "No login forms or reception visit required. Tap Connect or scan the code to start browsing.",
  map: "Resort Map",
};

export type GuestCardImages = {
  menu: string;
  services: string;
  tours: string;
  spa: string;
};

const DEFAULT_GUEST_IMAGES: GuestCardImages = {
  menu: "/images/merqato/menu-lobster.jpg",
  services: "/images/merqato/guest-services.jpg",
  tours: "/images/merqato/tours-lagoon.jpg",
  spa: "/images/merqato/spa-service.jpg",
};

const CAYO_COCO_GUEST_IMAGES: GuestCardImages = {
  menu: "/images/cayo-coco/kingfisher-food.jpg",
  services: "/images/cayo-coco/ocean-suite.jpg",
  tours: "/images/cayo-coco/island-hopping.jpg",
  spa: "/images/cayo-coco/massage.jpg",
};

export function guestCardImages(slug?: string): GuestCardImages {
  return isCayoCoco(slug) ? CAYO_COCO_GUEST_IMAGES : DEFAULT_GUEST_IMAGES;
}

/** What guests read about each room, by name. */
export const cayoCocoRooms: Record<string, Pick<RoomType, "highlight" | "imageUrl" | "description" | "details">> = {
  "Ocean Suite": {
    highlight: "Most popular",
    imageUrl: "/images/cayo-coco/ocean-suite.jpg",
    description:
      "40 sqm semi-open-air suite with a custom king bed and mosquito net, sofa bed for an extra guest, private shower and toilet, and fresh ocean air with a fan instead of air-conditioning.",
    details: "2 guests + extra bed",
  },
  "Coconut Cottage": {
    highlight: "Ensuite or shared",
    imageUrl: "/images/cayo-coco/coconut-cottage.jpg",
    description:
      "Hand-built bamboo and palm-leaf cottage with a king bed and grove view. Choose the ensuite option with a private bathroom, or the cottage with clean shared restrooms a short walk away.",
    details: "King bed · grove view",
  },
  "Mango Bungalow": {
    highlight: "Ocean view",
    imageUrl: "/images/cayo-coco/mango-bungalow.jpg",
    description:
      "Cosy bungalow with a large double bed, ocean view, fan, included breakfast and a shared bathroom.",
    details: "Large double bed",
  },
  "Pitugo Village": {
    highlight: "Solo & groups",
    imageUrl: "/images/cayo-coco/pitugo-village.jpg",
    description:
      "Shared accommodation for solo travellers and groups, with breakfast, a fan and shared bathroom included. The resort welcomes up to 44 guests across six room types.",
    details: "Shared stay",
  },
};

/** Cayo Coco's listing on Google Maps, and the address that opens its review form in one tap. */
const PLACE_ID = "ChIJ-Zrrz34XtzMRJPi68T3jlIk";
export const cayoCocoGoogle = {
  reviewUrl: `https://search.google.com/local/writereview?placeid=${PLACE_ID}`,
  listingUrl: `https://www.google.com/maps/place/?q=place_id:${PLACE_ID}`,
};

/** Everything else guests read, as it stands in the account. The owner edits it in My Digital Hub. */
export const cayoCocoGuestInfo: GuestInfo = {
  stayTitle: "Island rooms & cottages",
  stayNotes:
    "Check-in 1:00–2:00 PM · Check-out 9:00–10:00 AM\nAll rooms are hand built with the local fishing community. Fresh ocean air and fans instead of air-conditioning · pets on request · extra bed ₱5,000 per night · no parking on the island.",
  experiencesTitle: "Dining, reef & island life",
  experiences: [
    {
      title: "The Kingfisher Restaurant",
      description: "A daily-changing family-style menu blending seasonal Filipino dishes with European flavours, with vegetarian and pescatarian options. Full-board stays include three meals a day.",
      imageUrl: "/images/cayo-coco/kingfisher-dining.jpg",
    },
    {
      title: "Misty's Bar",
      description: "Cocktails made with local Filipino ingredients, enjoyed by the sea. The bar is open until 22:00, and one complimentary drink is included with lunch and dinner.",
      imageUrl: "/images/cayo-coco/misty-bar.jpg",
    },
    {
      title: "Kalachuchi Spa",
      description: "Massages in the beachfront spa with our island masseuse. One masseuse is on the island, so couple massages are not available; book on arrival, subject to availability.",
      imageUrl: "/images/cayo-coco/massage.jpg",
    },
    {
      title: "Home reef & activities",
      description: "Swim from the beach to our home reef for coral and turtles, go kayaking or hiking, visit the fishing village, or enjoy volleyball, billiards, table tennis, bonfires, stargazing and movie nights.",
      imageUrl: "/images/cayo-coco/kayaking.jpg",
    },
    {
      title: "Island hopping & diving",
      description: "Full-day island hopping starts at ₱2,500 for up to 12 guests with lunch included. Discover Scuba and certified fun dives are arranged with Mobula Divers (minimum 4 pax).",
      imageUrl: "/images/cayo-coco/island-hopping.jpg",
    },
    {
      title: "Fishing & village life",
      description: "Join local fishermen on a catch-and-cook fishing tour, or walk to the village and learn how the resort works with the local fishing community.",
      imageUrl: "/images/cayo-coco/village.jpg",
    },
  ],
  services: [
    "Island hopping tour — from ₱2,500 / 12 pax",
    "Discover Scuba Diving — from ₱5,500 / person",
    "Certified fun dives — from ₱5,000 / person",
    "Kalachuchi Spa massage",
    "Fishing tour with the locals",
    "Private dinner on the beach",
    "Laundry service",
    "The Golden Pearl Boutique",
    "Boat transfer / arrival question",
    "Room or guest request",
  ].map((name) => ({ name })),
  bookingNote:
    "Dives run with a minimum of 4 divers. Massages are subject to availability with one masseuse on the island, so couple massages are not available.",
  arrivalIntro:
    "Located between El Nido and Coron, we are on Barangonan Island in Linapacan, with our own beachfront and home reef — an 80-minute boat ride from San Fernando Port or about 2.5 hours from El Nido town.",
  arrival: [
    { title: "Pickup", description: "10:30 at TownSquare in El Nido — wait at the cafe on the beach next to the Cayo Coco sign." },
    { title: "Journey", description: "About 2 hours from El Nido TownSquare via the San Fernando transport terminal and shuttle boat. The return is usually 30–60 minutes faster." },
    { title: "Departure", description: "Return departure from the island is in the morning (9:30–10:00) back to El Nido TownSquare. Lio pickups can be arranged on request." },
    { title: "Good to know", description: "There is no phone signal on the island — message the team on WhatsApp before and during your transfer." },
  ],
  included:
    "Full-board meals, unlimited purified water, coffee and local teas, one complimentary drink with lunch and dinner, Starlink Wi-Fi, return transport from El Nido TownSquare, activities and the Linapacan government tax are included in your stay.",
  websiteUrl: "https://cayococoisland.com/",
  googleScore: "4.3",
  googleCount: "70",
  bookingScore: "7.8",
  bookingCount: "42",
  bookingCategories: [
    { label: "Staff", score: "9.2" },
    { label: "Location", score: "8.9" },
    { label: "Comfort", score: "8.2" },
    { label: "Cleanliness", score: "8.0" },
    { label: "Facilities", score: "7.2" },
    { label: "Value", score: "7.1" },
    { label: "Wi-Fi", score: "10.0" },
  ],
};
