import type { CSSProperties } from "react";
import type { Business, QrTag } from "./types";

export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function formatPeso(value: number) {
  return `₱${new Intl.NumberFormat("en-PH", { maximumFractionDigits: 2 }).format(value)}`;
}

/** Short form for chart labels: ₱450, ₱12k, ₱1.4M. */
export function compactPeso(value: number) {
  if (!Number.isFinite(value) || value === 0) return "₱0";
  if (Math.abs(value) >= 1_000_000) return `₱${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}M`;
  if (Math.abs(value) >= 1_000) return `₱${(value / 1_000).toFixed(Math.abs(value) < 10_000 ? 1 : 0).replace(/\.0$/, "")}k`;
  return `₱${Math.round(value)}`;
}

/** "Maya Villanueva" becomes "MV", for the circle next to a person. */
export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return `${words[0]?.[0] ?? ""}${words.length > 1 ? words[words.length - 1][0] : ""}`.toUpperCase();
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-PH").format(value);
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function isValidSlug(value: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length >= 3;
}

export function withDemo(path: string, demo: boolean) {
  const selectedBusiness = typeof window !== "undefined" && path.startsWith("/dashboard")
    ? new URLSearchParams(window.location.search).get("business") : null;
  if (!demo && !selectedBusiness) return path;
  const [pathname, hash = ""] = path.split("#");
  const [urlPath, query = ""] = pathname.split("?");
  const params = new URLSearchParams(query);
  if (demo) params.set("demo", "1");
  if (selectedBusiness) params.set("business", selectedBusiness);
  const search = params.toString();
  return `${urlPath}${search ? `?${search}` : ""}${hash ? `#${hash}` : ""}`;
}

/** At the end of a dashboard address, it shows the guest page on top of that page. */
export const GUEST_PREVIEW = "#guest-page";

/** Permanent QR/NFC links live on this host; everywhere else the guest hub is at /g/:slug. */
export const GUEST_HOST = "go.merqato.digital";
/** Text form of the public guest link shown in the dashboard. */
export const GUEST_LINK_HOST = "x.merqato.digital/g";
/** The platform itself: homepage, sign-up, owner dashboard. */
export const APP_URL = "https://x.merqato.digital";

export function isGuestHost(hostname = window.location.hostname) {
  return hostname === GUEST_HOST || hostname.endsWith(`.${GUEST_HOST}`);
}

/** Public guest link on the platform domain: it resolves everywhere, including networks where go.merqato.digital is still cached as missing. */
export function guestUrl(slug: string) {
  return `${APP_URL}/g/${slug}`;
}

export function permanentGuestUrl(business: Business, tag?: QrTag, source: "qr" | "nfc" = "qr") {
  const params = new URLSearchParams();
  if (tag) params.set("tag", tag.tagKey);
  params.set("source", source);
  return `${guestUrl(business.slug)}?${params.toString()}`;
}

export function relativeTime(value: string) {
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return "recently";
  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

export function uuid() {
  const cryptoApi = typeof globalThis.crypto !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID();
  const bytes = new Uint8Array(16);
  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") cryptoApi.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function makeId(prefix: string) {
  return `${prefix}-${uuid()}`;
}

export function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return;
  } catch { /* Old browsers have no clipboard, and a site shown inside another page may not use it. Copying a selection still works. */ }
  const input = document.createElement("textarea");
  input.value = value;
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.appendChild(input);
  input.select();
  document.execCommand("copy");
  input.remove();
}

/** The business's own colour and fonts, under the names the guest styles use. */
export function guestTheme(business: Business) {
  return { "--guest-accent": business.accentColor, "--guest-heading": `"${business.headingFont}", Georgia, serif`, "--guest-body": `"${business.bodyFont}", sans-serif` } as CSSProperties;
}

/** Guests see Wi-Fi once it has a name and a password, so that nobody has to ask for one. */
export function hasWifi(business: Pick<Business, "wifiName" | "wifiPassword">) {
  return Boolean(business.wifiName.trim() && business.wifiPassword.trim());
}

/** What a phone's camera needs to join the network by itself. */
export function wifiJoinUri(name: string, password: string) {
  const escape = (value: string) => value.replace(/([\\;,:"])/g, "\\$1");
  return `WIFI:T:WPA;S:${escape(name)};P:${escape(password)};;`;
}
