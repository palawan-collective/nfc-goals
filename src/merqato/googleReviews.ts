import type { Business } from "./types";

/**
 * Google review link helpers shared by the guest review guide and owner Settings.
 *
 * Owners can paste:
 *  - a direct Google review form link (search.google.com/local/writereview?placeid=… or g.page/r/…/review)
 *  - a Google Maps place link containing a place ID (place_id:ChIJ… or /maps/place/ChIJ…), which is
 *    converted to the one-tap review form link automatically
 *  - any other Google link they copied from their Business Profile; it is kept as-is and the guide
 *    opens it as the listing link.
 * Empty input falls back to a real Google Maps search for the business name and address.
 */
export function googleMapsSearchUrl(business: Pick<Business, "name" | "address" | "location">) {
  const query = [business.name, business.address || business.location].filter(Boolean).join(" ").trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function writereviewUrl(placeId: string) {
  return `https://search.google.com/local/writereview?placeid=${placeId}`;
}

const PLACE_ID_IN_TEXT = /(?:place_id:|\/maps\/place\/|\/maps\/\?q=place_id:)(ChIJ[A-Za-z0-9_-]+)/;

export function normalizeGoogleReviewUrl(value: string): string {
  const raw = (value || "").trim();
  if (!raw) return "";
  const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withProto);
    const host = url.hostname.toLowerCase();
    if (!/(^|\.)(google\.[a-z.]+|g\.page|maps\.app\.goo\.gl|goo\.gl)$/.test(host)) return raw;
    const decoded = decodeURIComponent(withProto);
    const fromQuery = decoded.match(/[?&]placeid=(ChIJ[A-Za-z0-9_-]+)/);
    const place = decoded.match(PLACE_ID_IN_TEXT);
    const placeId = fromQuery?.[1] || place?.[1];
    if (placeId) return writereviewUrl(placeId);
    return withProto;
  } catch {
    return raw;
  }
}

/** True when the saved link opens Google's review form directly (one tap for a signed-in guest). */
export function isDirectGoogleReviewUrl(value: string): boolean {
  const url = (value || "").trim().toLowerCase();
  if (!url) return false;
  return (
    /search\.google\.[a-z.]+\/local\/writereview\?.*placeid=chij/.test(url) ||
    /g\.page\/r\/[^/]+\/review/.test(url) ||
    /(^|\/\/)(www\.)?google\.[a-z.]+\/maps\/.*writereview/.test(url)
  );
}

/** True when a link points at any Google property (review form, Maps listing or short link). */
export function isGoogleLink(value: string): boolean {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return /(^|\.)(google\.[a-z.]+|g\.page|maps\.app\.goo\.gl|goo\.gl)$/.test(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}
