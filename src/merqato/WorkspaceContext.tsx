/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { createDemoData, demoBusinessId } from "./demo";
import { CAYO_COCO_SLUG, resolveBusinessSlug } from "./cayoCoco";
import { BUILD_OPEN_ACCESS } from "./buildMode";
import * as live from "./live";
import type {
  Booking, Business, Feedback, InventoryItem, LoyaltyMember, MenuItem, NewBooking, NewCharge, NewFeedback,
  NewOrder, Order, OrderItem, Promotion, QrTag, RoomType, StaffInvitation, StaffMember, WorkspaceData,
} from "./types";
import { businessDateKey } from "./businessTime";
import { sampleProductById } from "./sampleLedger";
import { normalizeGoogleReviewUrl } from "./googleReviews";
import { asDataUrl, shrinkPhoto } from "./photos";
import { isGuestHost, makeId, slugify, uuid } from "./utils";

const STORAGE_KEY = "merqato-one-demo-v3";
/** Demo businesses created in this browser other than the open one, which lives in STORAGE_KEY. */
const OTHERS_KEY = `${STORAGE_KEY}-others`;
/** How often an open dashboard asks for new orders, bookings and feedback. */
const CHECK_EVERY_MS = 10_000;
type Mode = "demo" | "live";
type LoadState = "loading" | "ready" | "unauthenticated" | "onboarding" | "not-found" | "error";

type WorkspaceContextValue = {
  mode: Mode;
  data: WorkspaceData;
  ownerBusinesses: Business[];
  state: LoadState;
  error: string;
  authenticated: boolean;
  /** The person signed in to the dashboard. Nobody is, in the demo. */
  user: live.LiveUser | null;
  startDemo: () => void;
  startLive: () => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  updateBusiness: (patch: Partial<Business>) => Promise<void>;
  saveMenuItem: (item: MenuItem) => Promise<void>;
  createOrder: (input: NewOrder) => Promise<Order>;
  updateOrderStatus: (id: string, status: string) => Promise<void>;
  requestPaymentVerification: (id: string, reference: string, note: string) => Promise<void>;
  markOrderPaid: (id: string, reference?: string) => Promise<void>;
  refundOrder: (id: string) => Promise<void>;
  recordCharge: (input: NewCharge & { paid: boolean; roomNumber?: string }) => Promise<Order>;
  createBooking: (input: NewBooking) => Promise<Booking>;
  updateBookingStatus: (id: string, status: string) => Promise<void>;
  submitFeedback: (input: NewFeedback) => Promise<Feedback>;
  updateFeedbackStatus: (id: string, status: string) => Promise<void>;
  recordScan: (tagKey?: string, source?: "qr" | "nfc") => Promise<void>;
  savePromotion: (promotion: Promotion) => Promise<void>;
  saveTag: (tag: QrTag) => Promise<void>;
  inviteStaff: (member: StaffMember) => Promise<StaffInvitation>;
  saveLoyaltyMember: (member: LoyaltyMember) => Promise<void>;
  updateLoyaltyStamps: (id: string, stamps: number) => Promise<void>;
  saveInventoryItem: (item: InventoryItem) => Promise<void>;
  saveRoomType: (room: RoomType) => Promise<void>;
  /** Stores a photo from this device and gives back its address. */
  uploadPhoto: (file: File, logo?: boolean) => Promise<string>;
  createBusiness: (input: Partial<Business> & { name: string; slug: string; category: string }) => Promise<Business>;
  selectBusiness: (businessId: string) => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

/** The sample's activity is dated on the day it was made. On a later day make it again, and keep the visitor's own content edits. */
function renewSample(saved: WorkspaceData): WorkspaceData {
  if (saved.business?.id !== demoBusinessId) return saved;
  const newest = saved.orders.find((order) => /^order-\d+$/.test(order.id))?.createdAt;
  const fresh = createDemoData();
  if (newest && businessDateKey(newest) >= businessDateKey(fresh.orders[0].createdAt)) return saved;
  return {
    ...fresh, business: saved.business, menu: saved.menu, promotions: saved.promotions, staff: saved.staff, rooms: saved.rooms, inventory: saved.inventory,
    tags: saved.tags.map((tag) => ({ ...tag, scanCount: fresh.tags.find((item) => item.id === tag.id)?.scanCount ?? 0 })),
  };
}

function readDemo(): WorkspaceData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as WorkspaceData;
      if (parsed.business && Array.isArray(parsed.menu)) return renewSample(parsed);
    }
  } catch { /* Use a fresh sample if storage is unavailable or malformed. */ }
  return createDemoData();
}

function readOtherDemos(): Record<string, WorkspaceData> {
  try {
    const stored = JSON.parse(localStorage.getItem(OTHERS_KEY) || "[]") as WorkspaceData[];
    return Object.fromEntries(stored.filter((item) => item?.business && Array.isArray(item.menu)).map((item) => [item.business!.id, renewSample(item)]));
  } catch { return {}; }
}

function store(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* Storage is full or blocked: the workspace still works until the page is reloaded. */ }
}

/** Keeps every part that did not change as it was, so that reloading does not empty a form someone is filling in. */
function keepUnchanged(current: WorkspaceData, next: WorkspaceData): WorkspaceData {
  const parts = Object.entries(next).map(([key, value]) => {
    const before = current[key as keyof WorkspaceData];
    return [key, JSON.stringify(before) === JSON.stringify(value) ? before : value];
  });
  return Object.fromEntries(parts) as WorkspaceData;
}

/** The address decides: a page with ?demo=1 runs on the sample in this browser, any other page on the API. */
function isDemoAddress(search: string) {
  return BUILD_OPEN_ACCESS || new URLSearchParams(search).get("demo") === "1";
}

function emptyWorkspaceData(): WorkspaceData {
  return { business: null, menu: [], orders: [], bookings: [], feedback: [], tags: [], scans: [], promotions: [], staff: [], loyalty: [], inventory: [], rooms: [], metrics: { scans: 0, orders: 0, bookings: 0, reviews: 0 } };
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const demoRequested = isDemoAddress(location.search);
  const [mode, setMode] = useState<Mode>(demoRequested ? "demo" : "live");
  const [data, setData] = useState<WorkspaceData>(() => demoRequested ? readDemo() : emptyWorkspaceData());
  const [otherDemos] = useState(readOtherDemos);
  const [ownerBusinesses, setOwnerBusinesses] = useState<Business[]>(() => mode === "demo" ? Object.values(otherDemos).map((item) => item.business!) : []);
  const [state, setState] = useState<LoadState>(mode === "demo" ? "ready" : "loading");
  const [error, setError] = useState("");
  const [authenticated, setAuthenticated] = useState(mode === "demo");
  const [user, setUser] = useState<live.LiveUser | null>(null);
  const requestRef = useRef(0);
  const demoWorkspacesRef = useRef<Record<string, WorkspaceData>>(otherDemos);
  const ownerArea = location.pathname.startsWith("/dashboard");
  const rawSlug = location.pathname.match(/^\/g\/([^/]+)/)?.[1] || (isGuestHost() ? location.pathname.match(/^\/([^/]+)/)?.[1] : undefined);
  const slug = resolveBusinessSlug(rawSlug);
  const requestedBusinessId = new URLSearchParams(location.search).get("business") || undefined;
  const invitationToken = new URLSearchParams(location.search).get("invite") || undefined;
  // What the API loads for this address. Opening another one shows the loader; reloading after a save keeps the page up.
  const target = ownerArea ? `owner:${requestedBusinessId}:${invitationToken}` : slug ? `guest:${slug}` : "";
  const [loadedTarget, setLoadedTarget] = useState("");
  const shownRef = useRef({ data, target: loadedTarget });
  shownRef.current = { data, target: loadedTarget };

  const loadLive = useCallback(async () => {
    const request = ++requestRef.current;
    setError("");
    try {
      if (ownerArea) {
        const result = await live.getOwnerWorkspace(requestedBusinessId, invitationToken);
        if (request !== requestRef.current) return;
        setAuthenticated(result.authenticated);
        setUser(result.user ?? null);
        setOwnerBusinesses(result.businesses);
        setData((current) => keepUnchanged(current, result.data));
        setState(!result.authenticated ? "unauthenticated" : result.data.business ? "ready" : "onboarding");
      } else if (slug) {
        const result = await live.getPublicWorkspace(slug);
        if (request !== requestRef.current) return;
        setAuthenticated(false);
        setOwnerBusinesses([]);
        setData((current) => keepUnchanged(current, result || emptyWorkspaceData()));
        setState(result ? "ready" : "not-found");
      } else {
        setOwnerBusinesses([]);
        setState("ready");
      }
    } catch (cause) {
      if (request !== requestRef.current) return;
      if (shownRef.current.data.business && shownRef.current.target === target) return; // A reload that fails leaves the page as it is.
      setError(cause instanceof Error ? cause.message : "Unable to load this workspace.");
      setState("error");
    }
    setLoadedTarget(target);
  }, [ownerArea, slug, requestedBusinessId, invitationToken, target]);

  // Follow the address on every move, so someone who has looked at the demo still gets the real sign-up and sign-in.
  // Done while rendering: no page ever sees demo mode with a live workspace, or the reverse.
  if (demoRequested !== (mode === "demo")) {
    setMode(demoRequested ? "demo" : "live");
    setData(demoRequested ? readDemo() : emptyWorkspaceData());
    setOwnerBusinesses(demoRequested ? Object.values(readOtherDemos()).map((item) => item.business!) : []);
    setAuthenticated(demoRequested);
    setUser(null);
    setState(demoRequested ? "ready" : "loading");
  }

  useEffect(() => {
    if (mode !== "demo") {
      void loadLive();
      return;
    }
    requestRef.current += 1; // Drop any API response still on its way.
    setAuthenticated(true);
    setState("ready");
    setError("");
  }, [mode, loadLive]);

  const openBusinessId = data.business?.id;

  // What guests send appears in an open dashboard by itself, and what the team changed when a guest comes back to the page.
  useEffect(() => {
    if (mode !== "live" || !openBusinessId || target !== loadedTarget) return;
    const check = async () => {
      const newest = await live.getActivity(openBusinessId).catch(() => null);
      const shown = shownRef.current.data;
      if (newest && (["orders", "bookings", "feedback"] as const).some((kind) => newest[kind] !== (shown[kind][0]?.createdAt ?? null))) void loadLive();
    };
    const back = () => { if (!document.hidden) void loadLive(); };
    const timer = ownerArea ? window.setInterval(() => void check(), CHECK_EVERY_MS) : undefined;
    document.addEventListener("visibilitychange", back);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", back); };
  }, [mode, openBusinessId, target, loadedTarget, ownerArea, loadLive]);

  // The demo's guest page and dashboard are often open in two tabs: each follows what the other saves.
  useEffect(() => {
    if (mode !== "demo") return;
    const follow = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      const saved = JSON.parse(event.newValue) as WorkspaceData;
      setData((current) => saved.business?.id === current.business?.id ? keepUnchanged(current, saved) : current);
    };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, [mode]);

  useEffect(() => {
    if (mode !== "demo") return;
    const business = data.business;
    setOwnerBusinesses((current) => business
      ? [business, ...current.filter((item) => item.id !== business.id)]
      : []);
  }, [mode, data.business]);

  // A guest address opens the business it names, never whichever demo business happens to be open.
  useLayoutEffect(() => {
    if (mode !== "demo" || !slug || data.business?.slug === slug) return;
    const target = Object.values(demoWorkspacesRef.current).find((item) => item.business?.slug === slug)
      ?? (slug === CAYO_COCO_SLUG ? createDemoData() : undefined);
    if (target) setData(target);
  }, [mode, slug, data.business?.slug]);

  useEffect(() => {
    if (mode !== "demo" || !requestedBusinessId || data.business?.id === requestedBusinessId) return;
    const target = demoWorkspacesRef.current[requestedBusinessId];
    if (target) setData(target);
  }, [mode, requestedBusinessId, data.business?.id]);

  useEffect(() => {
    if (mode !== "demo") return;
    if (data.business) demoWorkspacesRef.current[data.business.id] = data;
    store(STORAGE_KEY, data);
  }, [data, mode]);

  useEffect(() => {
    if (mode !== "demo") return;
    store(OTHERS_KEY, Object.values(demoWorkspacesRef.current).filter((item) => item.business?.id !== openBusinessId));
  }, [mode, openBusinessId]);

  const refresh = useCallback(async () => {
    if (mode === "demo") return;
    await loadLive();
  }, [loadLive, mode]);

  const startDemo = useCallback(() => {
    const params = new URLSearchParams(location.search);
    params.set("demo", "1");
    navigate({ pathname: location.pathname, search: params.toString() });
  }, [location.pathname, location.search, navigate]);

  const startLive = useCallback(() => {
    if (BUILD_OPEN_ACCESS) return;
    const params = new URLSearchParams(location.search);
    params.delete("demo");
    params.delete("business"); // The id of a demo business means nothing to the API.
    navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
  }, [location.pathname, location.search, navigate]);

  const signOut = useCallback(async () => {
    if (BUILD_OPEN_ACCESS) return;
    await live.signOut();
    setAuthenticated(false);
    setUser(null);
    setOwnerBusinesses([]);
    setData(emptyWorkspaceData());
    setState("unauthenticated");
  }, []);

  const updateBusiness = useCallback(async (patch: Partial<Business>) => {
    if (!data.business) throw new Error("No business selected.");
    const cleanPatch = typeof patch.googleReviewUrl === "string"
      ? { ...patch, googleReviewUrl: normalizeGoogleReviewUrl(patch.googleReviewUrl) }
      : patch;
    if (mode === "demo") {
      setData((current) => ({ ...current, business: { ...current.business!, ...cleanPatch }, metrics: { ...current.metrics } }));
      return;
    }
    const updated = { ...data.business, ...cleanPatch };
    await live.saveBusiness(updated);
    if (cleanPatch.paymentMethods) await live.savePaymentMethods(updated.id, cleanPatch.paymentMethods);
    await loadLive();
  }, [data.business, loadLive, mode]);

  const saveMenuItem = useCallback(async (item: MenuItem) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, menu: current.menu.some((entry) => entry.id === item.id) ? current.menu.map((entry) => entry.id === item.id ? item : entry) : [...current.menu, item] }));
      return;
    }
    await live.saveMenuItem(item);
    await loadLive();
  }, [loadLive, mode]);

  const createOrder = useCallback(async (input: NewOrder) => {
    if (!data.business) throw new Error("This business is not available.");
    if (mode === "live") return live.createOrder(input, data.business.id);
    const items = input.items.map((item) => {
      const catalogueItem = data.menu?.find((menuItem) => menuItem.id === item.menuItemId && menuItem.businessId === data.business?.id);
      if (!catalogueItem?.available || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) throw new Error("One of the selected items is unavailable.");
      if (!(catalogueItem.price > 0)) throw new Error("Items without a set price cannot be ordered in the app.");
      const product = sampleProductById(catalogueItem.id);
      const line: OrderItem = { menuItemId: item.menuItemId, name: catalogueItem.name, price: catalogueItem.price, quantity: item.quantity, category: product?.category ?? catalogueItem.category };
      if (product) line.cost = product.cost;
      return line;
    });
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const nowIso = new Date().toISOString();
    const order: Order = { id: makeId("order"), businessId: data.business.id, reference: `MQ-${Date.now().toString().slice(-8)}`, ...input, items, total, paymentStatus: "pending", orderStatus: "pending", createdAt: nowIso, category: input.category ?? items[0]?.category, channel: input.channel ?? "qr", sample: data.business.id === demoBusinessId, updatedAt: nowIso };
    setData((current) => ({ ...current, orders: [order, ...current.orders], metrics: { ...current.metrics, orders: current.metrics.orders + 1 } }));
    return order;
  }, [data.business, data.menu, mode]);

  const updateOrderStatus = useCallback(async (id: string, status: string) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, orders: current.orders.map((order) => order.id === id ? { ...order, orderStatus: status as Order["orderStatus"], updatedAt: new Date().toISOString() } : order) }));
      return;
    }
    await live.updateOrderStatus(id, status);
    await loadLive();
  }, [loadLive, mode]);

  const requestPaymentVerification = useCallback(async (id: string, reference: string, note: string) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, orders: current.orders.map((order) => order.id === id ? { ...order, paymentStatus: "pending_verification", paymentReference: reference, paymentNote: note, updatedAt: new Date().toISOString() } : order) }));
      return;
    }
    await live.requestPaymentVerification(id, reference, note);
    await loadLive();
  }, [loadLive, mode]);

  const markOrderPaid = useCallback(async (id: string, reference?: string) => {
    if (mode === "live") {
      await live.markOrderPaid(id, reference);
      await loadLive();
      return;
    }
    const target = data.orders.find((order) => order.id === id);
    if (!target) throw new Error("That order could not be found.");
    if (target.orderStatus === "cancelled") throw new Error("Cancelled orders cannot be marked as paid.");
    if (target.paymentStatus === "refunded") throw new Error("Refunded orders cannot be marked as paid.");
    const nowIso = new Date().toISOString();
    setData((current) => ({
      ...current,
      orders: current.orders.map((order) => order.id === id
        ? { ...order, paymentStatus: "paid", paidAt: nowIso, paymentReference: reference?.trim() || order.paymentReference, updatedAt: nowIso }
        : order),
    }));
  }, [data.orders, loadLive, mode]);

  const refundOrder = useCallback(async (id: string) => {
    if (mode === "live") {
      await live.refundOrder(id);
      await loadLive();
      return;
    }
    const target = data.orders.find((order) => order.id === id);
    if (!target) throw new Error("That order could not be found.");
    if (target.paymentStatus !== "paid") throw new Error("Only paid orders can be refunded.");
    const nowIso = new Date().toISOString();
    setData((current) => ({
      ...current,
      orders: current.orders.map((order) => order.id === id
        ? { ...order, paymentStatus: "refunded", refundedAt: nowIso, refundedAmount: order.total, orderStatus: "cancelled", updatedAt: nowIso }
        : order),
    }));
  }, [data.orders, loadLive, mode]);

  const recordCharge = useCallback(async (input: NewCharge & { paid: boolean; roomNumber?: string }) => {
    if (!data.business) throw new Error("This business is not available.");
    if (mode === "live") {
      const created = await live.recordCharge(input, data.business.id);
      await loadLive();
      return created;
    }
    const customerName = input.customerName.trim();
    const customerPhone = input.customerPhone.trim();
    if (!customerName) throw new Error("Add a guest name for this charge.");
    if (!customerPhone) throw new Error("Add a phone number or room contact for this charge.");
    if (!input.items.length) throw new Error("Add at least one item to the charge.");
    const items = input.items.map((item) => {
      const name = item.name.trim();
      if (!name) throw new Error("Every charge line needs a description.");
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) throw new Error("Every charge line needs a whole quantity between 1 and 100.");
      if (!Number.isFinite(item.price) || item.price < 0) throw new Error("Prices cannot be negative.");
      const line: OrderItem = { menuItemId: item.menuItemId || `custom-${uuid().slice(0, 8)}`, name, price: item.price, quantity: item.quantity };
      if (typeof item.cost === "number" && Number.isFinite(item.cost)) line.cost = item.cost;
      if (item.category) line.category = item.category;
      return line;
    });
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const nowIso = new Date().toISOString();
    const order: Order = {
      id: makeId("order"),
      businessId: data.business.id,
      reference: `CHG-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      customerName,
      customerPhone,
      items,
      total,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paid ? "paid" : "pending",
      orderStatus: input.paid ? "completed" : "confirmed",
      paymentReference: input.paid ? "Recorded at front desk" : undefined,
      paidAt: input.paid ? nowIso : undefined,
      category: input.category ?? items[0]?.category,
      channel: input.channel ?? "front-desk",
      roomNumber: input.roomNumber?.trim() || undefined,
      note: input.note?.trim() || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
      sample: data.business.id === demoBusinessId,
    };
    setData((current) => ({ ...current, orders: [order, ...current.orders], metrics: { ...current.metrics, orders: current.metrics.orders + 1 } }));
    return order;
  }, [data.business, loadLive, mode]);

  const createBooking = useCallback(async (input: NewBooking) => {
    if (!data.business) throw new Error("This business is not available.");
    if (mode === "live") return live.createBooking(input, data.business.id);
    const booking: Booking = { id: makeId("booking"), businessId: data.business.id, ...input, status: "pending", createdAt: new Date().toISOString() };
    setData((current) => ({ ...current, bookings: [booking, ...current.bookings], metrics: { ...current.metrics, bookings: current.metrics.bookings + 1 } }));
    return booking;
  }, [data.business, mode]);

  const updateBookingStatus = useCallback(async (id: string, status: string) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, bookings: current.bookings.map((booking) => booking.id === id ? { ...booking, status: status as Booking["status"] } : booking) }));
      return;
    }
    await live.updateBookingStatus(id, status);
    await loadLive();
  }, [loadLive, mode]);

  const submitFeedback = useCallback(async (input: NewFeedback) => {
    if (!data.business) throw new Error("This business is not available.");
    if (mode === "live") return live.submitFeedback(input, data.business.id);
    const feedback: Feedback = { id: makeId("feedback"), businessId: data.business.id, ...input, status: "new", createdAt: new Date().toISOString() };
    setData((current) => ({ ...current, feedback: [feedback, ...current.feedback], metrics: { ...current.metrics, reviews: current.metrics.reviews + 1 } }));
    return feedback;
  }, [data.business, mode]);

  const updateFeedbackStatus = useCallback(async (id: string, status: string) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, feedback: current.feedback.map((item) => item.id === id ? { ...item, status: status as Feedback["status"] } : item) }));
      return;
    }
    await live.updateFeedbackStatus(id, status);
    await loadLive();
  }, [loadLive, mode]);

  const recordScan = useCallback(async (tagKey?: string, source: "qr" | "nfc" = "qr") => {
    if (!data.business) return;
    if (mode === "live") {
      if (data.business.published) await live.recordScan(data.business.id, tagKey, source); // The team checking its draft is not a guest.
      return;
    }
    const event = { id: makeId("scan"), businessId: data.business.id, tagKey, source, createdAt: new Date().toISOString() };
    setData((current) => ({
      ...current,
      scans: [{ ...event, tagId: current.tags.find((tag) => tag.tagKey === tagKey)?.id }, ...current.scans].slice(0, 2500),
      tags: current.tags.map((tag) => tag.tagKey === tagKey ? { ...tag, scanCount: tag.scanCount + 1 } : tag),
      metrics: { ...current.metrics, scans: current.metrics.scans + 1 },
    }));
  }, [data.business, mode]);

  const savePromotion = useCallback(async (promotion: Promotion) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, promotions: current.promotions.some((item) => item.id === promotion.id) ? current.promotions.map((item) => item.id === promotion.id ? promotion : item) : [...current.promotions, promotion] }));
      return;
    }
    await live.savePromotion(promotion);
    await loadLive();
  }, [loadLive, mode]);

  const saveTag = useCallback(async (tag: QrTag) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, tags: current.tags.some((item) => item.id === tag.id) ? current.tags.map((item) => item.id === tag.id ? tag : item) : [...current.tags, tag] }));
      return;
    }
    await live.saveTag(tag);
    await loadLive();
  }, [loadLive, mode]);

  const inviteStaff = useCallback(async (member: StaffMember) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, staff: [...current.staff, member] }));
      return { member };
    }
    const invitation = await live.inviteStaff(member);
    setData((current) => ({ ...current, staff: [...current.staff, invitation.member] }));
    return invitation;
  }, [mode]);

  const saveLoyaltyMember = useCallback(async (member: LoyaltyMember) => {
    if (mode === "demo") {
      if (data.loyalty.some((item) => item.phone === member.phone && item.id !== member.id)) throw new Error("This phone number already has a loyalty card.");
      setData((current) => ({ ...current, loyalty: current.loyalty.some((item) => item.id === member.id) ? current.loyalty.map((item) => item.id === member.id ? member : item) : [...current.loyalty, member] }));
      return;
    }
    await live.saveLoyaltyMember(member);
    await loadLive();
  }, [data.loyalty, loadLive, mode]);

  const updateLoyaltyStamps = useCallback(async (id: string, stamps: number) => {
    if (mode === "demo") {
      setData((current) => ({ ...current, loyalty: current.loyalty.map((member: LoyaltyMember) => member.id === id ? { ...member, stamps } : member) }));
      return;
    }
    await live.updateLoyaltyStamps(id, stamps);
    await loadLive();
  }, [loadLive, mode]);

  const saveInventoryItem = useCallback(async (item: InventoryItem) => {
    if (!item.name.trim()) throw new Error("Add a name for this stock item.");
    if (!Number.isFinite(item.quantity) || item.quantity < 0) throw new Error("Stock quantity cannot be negative.");
    if (!Number.isFinite(item.unitCost) || item.unitCost < 0) throw new Error("Unit cost cannot be negative.");
    if (mode === "live") {
      await live.saveInventoryItem({ ...item, name: item.name.trim(), category: item.category.trim() || "General", unit: item.unit.trim() || "units", quantity: Math.round(item.quantity), reorderLevel: Math.max(0, Math.round(item.reorderLevel)), unitCost: item.unitCost });
      await loadLive();
      return;
    }
    const clean: InventoryItem = { ...item, name: item.name.trim(), category: item.category.trim() || "General", unit: item.unit.trim() || "units", quantity: Math.round(item.quantity), reorderLevel: Math.max(0, Math.round(item.reorderLevel)), unitCost: item.unitCost };
    setData((current) => {
      const inventory = current.inventory ?? [];
      return { ...current, inventory: inventory.some((entry) => entry.id === clean.id) ? inventory.map((entry) => entry.id === clean.id ? clean : entry) : [...inventory, clean] };
    });
  }, [loadLive, mode]);

  const saveRoomType = useCallback(async (room: RoomType) => {
    if (!room.name.trim()) throw new Error("Add a name for this room type.");
    if (!Number.isFinite(room.units) || room.units < 1) throw new Error("A room type needs at least one unit.");
    if (!Number.isFinite(room.nightlyRate) || room.nightlyRate < 0 || !Number.isFinite(room.nightlyCost) || room.nightlyCost < 0) throw new Error("Rates and costs cannot be negative.");
    if (mode === "live") {
      await live.saveRoomType({ ...room, name: room.name.trim(), units: Math.round(room.units), nightlyRate: room.nightlyRate, nightlyCost: room.nightlyCost });
      await loadLive();
      return;
    }
    const clean: RoomType = { ...room, name: room.name.trim(), units: Math.round(room.units), nightlyRate: room.nightlyRate, nightlyCost: room.nightlyCost };
    setData((current) => {
      const rooms = current.rooms ?? [];
      return { ...current, rooms: rooms.some((entry) => entry.id === clean.id) ? rooms.map((entry) => entry.id === clean.id ? clean : entry) : [...rooms, clean] };
    });
  }, [loadLive, mode]);

  const uploadPhoto = useCallback(async (file: File, logo = false) => {
    if (!openBusinessId) throw new Error("No business selected.");
    if (mode === "demo") return asDataUrl(await shrinkPhoto(file, logo ? 256 : 800, logo)); // The demo has only this browser's small storage.
    return live.uploadPhoto(openBusinessId, await shrinkPhoto(file, logo ? 512 : 1600, logo));
  }, [mode, openBusinessId]);

  const selectBusiness = useCallback((businessId: string) => {
    if (mode === "live") {
      const params = new URLSearchParams(location.search);
      params.set("business", businessId);
      navigate({ pathname: location.pathname, search: params.toString() });
      return;
    }
    if (mode !== "demo") return;
    if (data.business) demoWorkspacesRef.current[data.business.id] = data;
    const target = demoWorkspacesRef.current[businessId];
    if (!target) return;
    setData(target);
    const params = new URLSearchParams(location.search);
    params.set("business", businessId);
    navigate({ pathname: location.pathname, search: params.toString() });
  }, [mode, data, location.pathname, location.search, navigate]);

  const createBusiness = useCallback(async (input: Partial<Business> & { name: string; slug: string; category: string }) => {
    const slug = slugify(input.slug || input.name);
    const business: Business = {
      id: uuid(), slug, name: input.name, category: input.category, location: input.location || "",
      tagline: input.tagline || "Everything your business needs, in one place.", description: input.description || "",
      heroImageUrl: input.heroImageUrl || "/images/merqato/resort-hero.jpg", accentColor: input.accentColor || "#d6a83e",
      headingFont: input.headingFont || "Playfair Display", bodyFont: input.bodyFont || "DM Sans", published: input.published ?? false,
      features: input.features || ["menu", "contact"], phone: input.phone || "", email: input.email || "", address: input.address || "",
      googleMapsUrl: input.googleMapsUrl || "", googleReviewUrl: input.googleReviewUrl || "", wifiName: input.wifiName || "",
      wifiPassword: input.wifiPassword || "", facebookUrl: input.facebookUrl || "", instagramUrl: input.instagramUrl || "",
      tripadvisorUrl: input.tripadvisorUrl || "", paymentMethods: input.paymentMethods || [], templateId: input.templateId,
    };
    if (mode === "live") {
      const created = await live.createBusiness(business);
      setOwnerBusinesses((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      return created;
    }
    if (data.business) demoWorkspacesRef.current[data.business.id] = data;
    const workspace: WorkspaceData = { business, menu: [], orders: [], bookings: [], feedback: [], tags: [], scans: [], promotions: [], staff: [{ id: makeId("staff"), businessId: business.id, name: "Business owner", email: input.email || "owner@example.com", role: "owner" as const, permissions: ["*"] }], loyalty: [], inventory: [], rooms: [], metrics: { scans: 0, orders: 0, bookings: 0, reviews: 0 } };
    demoWorkspacesRef.current[business.id] = workspace;
    setData(workspace);
    setOwnerBusinesses((current) => [business, ...current.filter((item) => item.id !== business.id)]);
    return business;
  }, [mode, data]);

  const pageState = mode === "live" && target !== loadedTarget ? "loading" : state;
  const value = useMemo<WorkspaceContextValue>(() => ({
    mode, data, ownerBusinesses, state: pageState, error, authenticated, user, startDemo, startLive, refresh, signOut,
    updateBusiness, saveMenuItem, createOrder, updateOrderStatus, requestPaymentVerification, markOrderPaid, refundOrder, recordCharge, createBooking,
    updateBookingStatus, submitFeedback, updateFeedbackStatus, recordScan, savePromotion, saveTag, inviteStaff,
    saveLoyaltyMember, updateLoyaltyStamps, saveInventoryItem, saveRoomType, uploadPhoto, createBusiness, selectBusiness,
  }), [mode, data, ownerBusinesses, pageState, error, authenticated, user, startDemo, startLive, refresh, signOut, updateBusiness, saveMenuItem, createOrder, updateOrderStatus, requestPaymentVerification, markOrderPaid, refundOrder, recordCharge, createBooking, updateBookingStatus, submitFeedback, updateFeedbackStatus, recordScan, savePromotion, saveTag, inviteStaff, saveLoyaltyMember, updateLoyaltyStamps, saveInventoryItem, saveRoomType, uploadPhoto, createBusiness, selectBusiness]);

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return context;
}
